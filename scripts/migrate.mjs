import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const admins = (process.env.TRUSTED_ADMINS || "").split(",").filter(Boolean);
const moderators = (process.env.TRUSTED_MODERATORS || "")
  .split(",")
  .filter(Boolean);
if (!projectId || !admins.length || process.argv[2] !== projectId)
  throw Error("Confirm project ID and trusted UIDs first");
initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore(),
  auth = getAuth();
const settings = (await db.doc("app_settings/general").get()).data() || {};
const fields = [
  "siteName",
  "contactChannels",
  "maintenanceMode",
  "showNotification",
  "notificationMessage",
  "matePlusPrice",
  "matePlusDiscountEnabled",
  "matePlusDiscountPrice",
];
await db
  .doc("public_settings/general")
  .set(
    {
      ...Object.fromEntries(fields.filter((k) => k in settings).map((k) => [k, settings[k]])),
      storeLinks: Object.fromEntries(['googlePlay', 'appStore'].flatMap(key => {
        const link = settings.storeLinks?.[key];
        return link?.visible === true && typeof link.url === 'string'
          ? [[key, { visible: true, url: link.url }]] : [];
      })),
    },
  );
for await (const doc of db.collection("users").stream()) {
  const uid = doc.id,
    profile = doc.data();
  const admin = admins.includes(uid),
    moderator = moderators.includes(uid);
  const account = await auth.getUser(uid).catch((e) => {
    if (e.code !== "auth/user-not-found") throw e;
  });
  if (!account) continue;
  await auth.setCustomUserClaims(uid, {
    ...account.customClaims,
    admin,
    moderator,
  });
  const roleId = admin
    ? "admin"
    : moderator
      ? "moderator"
      : profile.roleId === "mate+"
        ? "mate+"
        : "user";
  if (roleId !== profile.roleId) await doc.ref.update({ roleId });
  await db
    .collection("public_profiles")
    .doc(uid)
    .set({ name: profile.name || "", roleId });
}
