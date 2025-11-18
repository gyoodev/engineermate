
'use client';

import { useEffect, useMemo } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';

export function useUserRole() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading || !userProfile || !firestore || !userProfileRef) return;

    const checkSubscription = async () => {
      if (userProfile.roleId === 'mate+' && userProfile.subscriptionEndDate) {
        const endDate = (userProfile.subscriptionEndDate as Timestamp).toDate();
        if (new Date() > endDate) {
          try {
            await updateDoc(userProfileRef, { roleId: 'user' });
            console.log(`User ${userProfile.id}'s Mate+ subscription expired. Role reverted to 'user'.`);
          } catch (error) {
            console.error("Failed to revert user role after subscription expiry:", error);
          }
        }
      }
    };

    checkSubscription();
  }, [userProfile, firestore, isLoading, userProfileRef]);


  const isPremium = useMemo(() => {
    if (isLoading || !userProfile) return false;
    if (userProfile.roleId === 'admin' || userProfile.roleId === 'moderator') return true;

    if (userProfile.roleId === 'mate+') {
        if (userProfile.subscriptionEndDate) {
            const endDate = (userProfile.subscriptionEndDate as Timestamp).toDate();
            return new Date() < endDate;
        }
    }
    return false;
  }, [userProfile, isLoading]);

  return { isPremium, userProfile, isLoading };
}
