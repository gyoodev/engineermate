import { it, expect } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";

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
