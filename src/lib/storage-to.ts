import { randomUUID } from "node:crypto";

const API_BASE = "https://storage.to/api";

export type StorageToUpload = {
  url: string;
  id: string;
  filename: string;
  size: number;
  contentType: string;
  expiresAt?: string | null;
};

function apiKey() {
  return (
    process.env.STORAGE_TO_API_KEY ||
    process.env.STORAGE_TO_TOKEN ||
    ""
  ).trim();
}

function authHeaders(): Record<string, string> {
  const key = apiKey();
  return key ? { Authorization: `Bearer ${key}` } : {};
}

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(
      typeof body?.error === "string"
        ? body.error
        : `storage.to returned HTTP ${response.status}`,
    );
  }
  return body;
}

/**
 * Uploads through storage.to's presigned URL flow. The API token remains on
 * the server; file bytes go directly from this route to the storage edge.
 */
export async function uploadToStorageTo(
  bytes: Buffer,
  filename: string,
  contentType: string,
): Promise<StorageToUpload> {
  const safeName =
    filename.replace(/[\r\n\t"]/g, "_").trim().slice(0, 255) || "upload.bin";
  const type = contentType || "application/octet-stream";
  const headers = authHeaders();

  const initResponse = await fetch(`${API_BASE}/upload/init`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({
      filename: safeName,
      content_type: type,
      size: bytes.length,
    }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  const init = await jsonResponse(initResponse);

  if (init.type !== "single" || typeof init.upload_url !== "string") {
    throw new Error("storage.to did not return a single upload URL");
  }

  const signedHeaders: Record<string, string> = {};
  if (init.headers && typeof init.headers === "object") {
    for (const [name, value] of Object.entries(init.headers)) {
      if (name.toLowerCase() === "host") continue;
      signedHeaders[name] = Array.isArray(value)
        ? String(value[0] ?? "")
        : String(value);
    }
  }
  const uploadResponse = await fetch(init.upload_url, {
    method: "PUT",
    headers: signedHeaders,
    body: new Uint8Array(bytes),
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  if (!uploadResponse.ok) {
    throw new Error(`storage.to byte upload failed (${uploadResponse.status})`);
  }

  const confirmResponse = await fetch(`${API_BASE}/upload/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({
      filename: safeName,
      size: bytes.length,
      content_type: type,
      r2_key: init.r2_key,
    }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  const confirmed = await jsonResponse(confirmResponse);
  const file = confirmed.file;
  if (!file?.id || !file?.url) throw new Error("storage.to returned no file link");

  return {
    url: String(file.url),
    id: String(file.id),
    filename: String(file.filename || safeName),
    size: Number(file.size || bytes.length),
    contentType: type,
    expiresAt: file.expires_at ? String(file.expires_at) : null,
  };
}

export function newUploadId() {
  return randomUUID();
}
