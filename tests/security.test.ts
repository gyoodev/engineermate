import { it, expect } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";

it("authorizes administrators from the Firestore profile role", async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toBeTruthy();
  const env = await initializeTestEnvironment({
    projectId: "demo-engineermate",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  try {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/admin-user"), {
        userId: "admin-user",
        name: "Admin",
        roleId: "admin",
      });
      await setDoc(doc(db, "users/member"), {
        userId: "member",
        name: "Member",
        roleId: "user",
      });
      await setDoc(doc(db, "app_settings/general"), { token: "private" });
      await setDoc(doc(db, "private_integrations/mega"), { sid: "private" });
      await setDoc(doc(db, "user_uploads/attachment"), { userId: "member", storage: "mega" });
    });
    const admin = env.authenticatedContext("admin-user").firestore();
    const member = env.authenticatedContext("member").firestore();
    for (const name of ['checkout', 'payment_security', 'payment_security_events']) {
      for (const db of [admin, member, env.authenticatedContext('staff', { moderator: true }).firestore()]) {
        await assertFails(getDoc(doc(db, name, 'test')));
        await assertFails(setDoc(doc(db, name, 'test'), { userId: 'member' }));
      }
    }
    await assertSucceeds(getDoc(doc(admin, "app_settings/general")));
    await assertFails(getDoc(doc(member, "app_settings/general")));
    await assertFails(getDoc(doc(admin, "private_integrations/mega")));
    await assertFails(getDoc(doc(member, "private_integrations/mega")));
    await assertFails(setDoc(doc(admin, "private_integrations/mega"), { sid: "new" }));
    await assertSucceeds(getDoc(doc(member, "user_uploads/attachment")));
    await assertFails(getDoc(doc(env.authenticatedContext("stranger").firestore(), "user_uploads/attachment")));
    await assertFails(setDoc(doc(member, "user_uploads/forged"), { userId: "member", storage: "mega" }));
    await assertSucceeds(
      updateDoc(doc(admin, "users/member"), { roleId: "moderator" }),
    );
    await assertFails(updateDoc(doc(member, "users/member"), { roleId: "admin" }));
  } finally {
    await env.cleanup();
  }
}, 90000);

it("isolates private records, entitlements and infrastructure settings", async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toBeTruthy();
  const env = await initializeTestEnvironment({
    projectId: "demo-engineermate",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  try {
    const owner = env
      .authenticatedContext("owner", { email: "owner@example.org" })
      .firestore();
    const guest = env.unauthenticatedContext().firestore();
    const other = env.authenticatedContext("other").firestore();
    const profile = doc(owner, "users/owner");
    await assertSucceeds(
      setDoc(profile, {
        name: "Test",
        userId: "owner",
        roleId: "user",
        email: "owner@example.org",
      }),
    );
    await assertSucceeds(updateDoc(profile, { language: "bg" }));
    await assertFails(updateDoc(profile, { roleId: "admin" }));
    await assertFails(updateDoc(profile, { isMatePlus: true }));
    await assertFails(getDoc(doc(other, "users/owner")));
    await assertFails(getDoc(doc(guest, "app_settings/general")));
    await assertSucceeds(getDoc(doc(guest, "public_settings/general")));
    await assertSucceeds(
      setDoc(doc(owner, "users/owner/workOrders/a"), { title: "Inspect" }),
    );
    await assertFails(getDoc(doc(other, "users/owner/workOrders/a")));
  } finally {
    await env.cleanup();
  }
}, 30000);
