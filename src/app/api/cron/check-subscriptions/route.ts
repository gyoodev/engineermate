import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Daily cron worker to check for expired Mate+ subscriptions.
 * If expired, it atomically updates subscription status to 'expired' and reverts user role to 'user' with isMatePlus = false.
 *
 * Triggered automatically by daily cron schedule or manually from the Admin Panel.
 */
export async function GET(req: NextRequest) {
  return handleSubscriptionExpiryCheck(req);
}

export async function POST(req: NextRequest) {
  return handleSubscriptionExpiryCheck(req);
}

async function handleSubscriptionExpiryCheck(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // If CRON_SECRET is configured, verify header if provided
    if (cronSecret && authHeader && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
    }

    const now = new Date();
    const currentTimestamp = Timestamp.fromDate(now);

    let expiredSubscriptionsCount = 0;
    let revertedUsersCount = 0;

    // 1. Process Subscriptions collection
    const activeSubsSnapshot = await adminDb
      .collection('subscriptions')
      .where('status', '==', 'active')
      .get();

    const batch = adminDb.batch();
    let batchOperationsCount = 0;

    for (const subDoc of activeSubsSnapshot.docs) {
      const data = subDoc.data();
      const endDate = data.endDate ? (data.endDate.toDate ? data.endDate.toDate() : new Date(data.endDate.seconds * 1000)) : null;

      if (endDate && endDate < now) {
        batch.update(subDoc.ref, {
          status: 'expired',
          expiredAt: currentTimestamp,
          updatedDate: FieldValue.serverTimestamp(),
        });
        expiredSubscriptionsCount++;
        batchOperationsCount++;
      }
    }

    // 2. Process Users collection for Mate+ role holders
    const matePlusUsersSnapshot = await adminDb
      .collection('users')
      .where('roleId', '==', 'mate+')
      .get();

    for (const userDoc of matePlusUsersSnapshot.docs) {
      const userData = userDoc.data();
      // Skip root admins and moderators
      if (userData.roleId === 'admin' || userData.roleId === 'moderator') {
        continue;
      }

      if (userData.subscriptionEndDate) {
        const subEndDate = userData.subscriptionEndDate.toDate
          ? userData.subscriptionEndDate.toDate()
          : new Date(userData.subscriptionEndDate.seconds * 1000);

        if (subEndDate < now) {
          batch.update(userDoc.ref, {
            roleId: 'user',
            isMatePlus: false,
            subscriptionStatus: 'expired',
            updatedDate: FieldValue.serverTimestamp(),
          });
          revertedUsersCount++;
          batchOperationsCount++;
        }
      }
    }

    // Commit batch if changes were made
    if (batchOperationsCount > 0) {
      await batch.commit();
    }

    const result = {
      success: true,
      message: 'Subscription expiry check completed successfully.',
      timestamp: now.toISOString(),
      checkedActiveSubscriptions: activeSubsSnapshot.size,
      expiredSubscriptionsUpdated: expiredSubscriptionsCount,
      checkedMatePlusUsers: matePlusUsersSnapshot.size,
      revertedUsersCount: revertedUsersCount,
    };

    console.log('[Subscription Expiry Worker]:', result);

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error('[Subscription Expiry Worker Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to execute subscription expiry check worker.',
      },
      { status: 500 }
    );
  }
}
