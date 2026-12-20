import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';
import { requestUser } from '@/lib/request-user';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Daily cron worker to synchronize and verify subscription statuses and isMatePlus flags.
 * - If expired: atomically sets status: 'expired', roleId: 'user', isMatePlus: false.
 * - If active: ensures roleId: 'mate+', isMatePlus: true, status: 'active'.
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

    if ((!cronSecret || authHeader !== `Bearer ${cronSecret}`) && (await requestUser(req))?.admin !== true) {
      return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
    }

    const now = new Date();
    const currentTimestamp = Timestamp.fromDate(now);

    let expiredSubscriptionsCount = 0;
    let revertedUsersCount = 0;
    let synchronizedUsersCount = 0;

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

    // 2. Process Users collection for Mate+ role holders and isMatePlus flags
    const usersSnapshot = await adminDb.collection('users').get();

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const isStaff = userData.roleId === 'admin' || userData.roleId === 'moderator';

      if (isStaff) {
        // Staff always have premium access
        if (userData.isMatePlus !== true) {
          batch.update(userDoc.ref, {
            isMatePlus: true,
            updatedDate: FieldValue.serverTimestamp(),
          });
          batchOperationsCount++;
          synchronizedUsersCount++;
        }
        continue;
      }

      if (userData.subscriptionEndDate) {
        const subEndDate = userData.subscriptionEndDate.toDate
          ? userData.subscriptionEndDate.toDate()
          : new Date(userData.subscriptionEndDate.seconds * 1000);

        if (subEndDate < now) {
          // EXPIRED: downgrade to user, isMatePlus = false
          if (userData.roleId === 'mate+' || userData.isMatePlus === true || userData.subscriptionStatus === 'active') {
            batch.update(userDoc.ref, {
              roleId: 'user',
              isMatePlus: false,
              subscriptionStatus: 'expired',
              updatedDate: FieldValue.serverTimestamp(),
            });
            batch.set(adminDb.collection('public_profiles').doc(userDoc.id),{roleId:'user'},{merge:true});
            revertedUsersCount++;
            batchOperationsCount++;
          }
        } else {
          // ACTIVE: ensure isMatePlus = true, roleId = 'mate+'
          if (userData.roleId !== 'mate+' || userData.isMatePlus !== true || userData.subscriptionStatus !== 'active') {
            batch.update(userDoc.ref, {
              roleId: 'mate+',
              isMatePlus: true,
              subscriptionStatus: 'active',
              updatedDate: FieldValue.serverTimestamp(),
            });
            batch.set(adminDb.collection('public_profiles').doc(userDoc.id),{roleId:'mate+'},{merge:true});
            synchronizedUsersCount++;
            batchOperationsCount++;
          }
        }
      } else if (userData.roleId === 'mate+') {
        // Lifetime or administrative grant without end date
        if (userData.isMatePlus !== true || userData.subscriptionStatus !== 'active') {
          batch.update(userDoc.ref, {
            isMatePlus: true,
            subscriptionStatus: 'active',
            updatedDate: FieldValue.serverTimestamp(),
          });
          synchronizedUsersCount++;
          batchOperationsCount++;
        }
      } else if (userData.roleId === 'user' && userData.isMatePlus === true) {
        // Inconsistent user state with no end date
        batch.update(userDoc.ref, {
          isMatePlus: false,
          subscriptionStatus: 'inactive',
          updatedDate: FieldValue.serverTimestamp(),
        });
        revertedUsersCount++;
        batchOperationsCount++;
      }
    }

    // Commit batch if changes were made
    if (batchOperationsCount > 0) {
      await batch.commit();
    }

    const result = {
      success: true,
      message: 'Subscription expiry and isMatePlus synchronization worker completed successfully.',
      timestamp: now.toISOString(),
      checkedActiveSubscriptions: activeSubsSnapshot.size,
      expiredSubscriptionsUpdated: expiredSubscriptionsCount,
      totalUsersScanned: usersSnapshot.size,
      revertedUsersCount: revertedUsersCount,
      synchronizedUsersCount: synchronizedUsersCount,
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
