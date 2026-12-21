import { Storage } from "megajs";
import { adminDb } from "@/firebase/admin";
import { megaFolderId } from "./mega-folder";

type Login = { email: string; password: string; secondFactorCode?: string };
type Session = Pick<ReturnType<Storage["toJSON"]>, "key" | "sid" | "name" | "user">;
type UploadedFile = { fileId: string; fileName: string; url: string; downloadPage: string };
type UploadOptions =
  | { test: { folderId?: string; connect?: Login } }
  | { record: (file: UploadedFile) => Promise<void> };

export class MegaError extends Error {}

const sessionRef = () => adminDb.collection("private_integrations").doc("mega");

// Only the server can read this session. Never persist SDK options: they
// can include a one-time code, and must not control the API gateway.
function resume(session: Session, request: typeof fetch) {
  return Storage.fromJSON({
    key: session.key, sid: session.sid, name: session.name, user: session.user,
    options: { email: "", password: "", keepalive: false, fetch: request },
  });
}

export async function uploadToMega(
  bytes: Buffer,
  filename: string,
  operation: UploadOptions,
) {
  const test = "test" in operation ? operation.test : undefined;
  const settings = (await adminDb.collection("app_settings").doc("general").get()).data();
  if (!test && settings?.megaEnabled === false) {
    throw new MegaError("Community uploads are disabled.");
  }
  const folderId = megaFolderId(test?.folderId ?? settings?.megaFolderId ?? "");
  if (folderId === null) throw new MegaError("Invalid MEGA folder ID.");

  const session = !test?.connect ? (await sessionRef().get()).data() as Session | undefined : undefined;
  const login = test?.connect ?? {
    email: process.env.MEGA_EMAIL?.trim(), password: process.env.MEGA_PASSWORD,
  };
  const signal = AbortSignal.timeout(45000);
  const request: typeof fetch = (url, init) => fetch(url, {
    ...init, signal, cache: "no-store", redirect: "error",
  });
  let storage: Storage;
  if (session) {
    storage = resume(session, request);
  } else {
    if (!login.email || !login.password) throw new MegaError("Connect a MEGA account in Admin Settings.");
    storage = new Storage({
      ...login, email: login.email, password: login.password, keepalive: false, fetch: request,
    });
  }

  let keepSession = Boolean(session);
  try {
    try {
      await storage.ready;
      if (session) await storage.reload();
    } catch {
      throw new MegaError(session
        ? "MEGA session unavailable. Check your connection or reconnect the account."
        : "MEGA login failed. Check the email, password and two-factor code.");
    }

    const folder = folderId ? storage.files[folderId] : storage.root;
    if (!folder?.directory || (folder !== storage.root && folder.type !== 1)) {
      throw new MegaError("MEGA destination folder not found. Use its Cloud Drive ID.");
    }
    const name = filename.replace(/[\r\n\t"\\/]/g, "_").trim().slice(-255);
    const options = {
      name, size: bytes.length, forceHttps: true,
      handleRetries(tries: number, error: Error, retry: (error?: Error) => void) {
        if (tries >= 3 || signal.aborted) retry(error);
        else setTimeout(retry, tries * 500);
      },
    };
    // The SDK types folder uploads as Writable, but it returns the same
    // UploadStream as Storage.upload. Chunk failures use the error event.
    const stream = folder.upload(options, bytes) as ReturnType<Storage["upload"]>;
    const file = await new Promise<Storage["root"]>((resolve, reject) => {
      stream.on("error", reject);
      stream.complete.then(resolve, reject);
    });
    try {
      const url = await file.link({ noKey: false });
      if (!file.nodeId || !/^https:\/\/mega\.nz\/file\/[\w-]+#[\w-]+$/.test(url)) {
        throw new MegaError("MEGA did not return a usable file link.");
      }
      if (test?.connect) {
        const { key, sid, name, user } = storage.toJSON();
        await sessionRef().set({ key, sid, name, user });
        keepSession = true;
      }
      const uploaded = { fileId: file.nodeId, fileName: name, downloadPage: url, url };
      // Keep the session open until the profile write succeeds so a failed
      // write can be rolled back on MEGA as well.
      if ("record" in operation) await operation.record(uploaded);
      return uploaded;
    } catch (error) {
      await file.delete(true).catch(() => undefined);
      throw error;
    }
  } finally {
    // Storage.close() logs the session out at MEGA. A saved session must
    // survive subsequent requests; keepalive is disabled for both paths.
    if (!keepSession && storage.sid) await storage.close().catch(() => undefined);
  }
}
