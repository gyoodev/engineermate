import {
  FieldPath,
  FieldValue,
  Filter,
  Timestamp,
  type Query,
  type Transaction,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminDb } from "@/firebase/admin";
import { requestUser } from "@/lib/request-user";
import { isDue, shouldDowngrade } from "@/lib/subscription-expiry";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Read and write each page in one transaction. Concurrent renewals must be
// observed before a downgrade can commit. Keep writes below 200 per page.
async function processPages(
  query: Query,
  apply: (tx: Transaction, row: QueryDocumentSnapshot) => boolean,
) {
  const size = 100;
  const ordered = query.orderBy(FieldPath.documentId()).limit(size);
  let cursor: string | undefined;
  let scanned = 0,
    changed = 0;
  for (;;) {
    const page: Query = cursor ? ordered.startAfter(cursor) : ordered;
    const result = await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(page);
      const updates = snap.docs.filter((row) => apply(tx, row)).length;
      return { count: snap.size, updates, last: snap.docs.at(-1)?.id };
    });
    scanned += result.count;
    changed += result.updates;
    if (result.count < size) return { scanned, changed };
    cursor = result.last;
  }
}

async function run() {
  try {
    const now = Date.now();
    const users = await processPages(
      adminDb
        .collection("users")
        .where(
          Filter.or(
            Filter.where("roleId", "==", "mate+"),
            Filter.where("isMatePlus", "==", true),
          ),
        ),
      (tx, row) => {
        // The account expiry includes extensions. An old subscription record
        // expiring by itself must never remove a renewed or lifetime plan.
        if (!shouldDowngrade(row.data(), now)) return false;
        tx.update(row.ref, {
          roleId: "user",
          isMatePlus: false,
          subscriptionStatus: "expired",
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(
          adminDb.collection("public_profiles").doc(row.id),
          { roleId: "user" },
          { merge: true },
        );
        return true;
      },
    );
    const subscriptions = await processPages(
      adminDb.collection("subscriptions").where("status", "==", "active"),
      (tx, row) => {
        if (!isDue(row.get("endDate"), now)) return false;
        tx.update(row.ref, {
          status: "expired",
          expiredAt: Timestamp.fromMillis(now),
          updatedDate: FieldValue.serverTimestamp(),
        });
        return true;
      },
    );
    const summary = {
      success: true,
      timestamp: new Date(now).toISOString(),
      checkedActiveSubscriptions: subscriptions.scanned,
      expiredSubscriptionsUpdated: subscriptions.changed,
      totalUsersScanned: users.scanned,
      revertedUsersCount: users.changed,
    };
    console.info("Mate+ expiry", summary);
    return Response.json(summary);
  } catch (error) {
    console.error("Mate+ expiry failed", error);
    return Response.json(
      { success: false, error: "Expiry check failed. Check server logs." },
      { status: 500 },
    );
  }
}

// Vercel Cron sends the configured CRON_SECRET as a bearer token.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json(
      { error: "Unauthorized cron trigger" },
      { status: 401 },
    );
  return run();
}

export async function POST(req: Request) {
  if ((await requestUser(req))?.admin !== true)
    return Response.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  return run();
}
