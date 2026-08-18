'use client';

import { useEffect, useMemo } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';

export function useUserRole() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading || !userProfile || !firestore || !userProfileRef) return;

    const checkSubscription = async () => {
      // Revert if subscriptionEndDate is in the past
      if (userProfile.roleId === 'mate+' && userProfile.subscriptionEndDate) {
        const endDate = userProfile.subscriptionEndDate.toDate
          ? userProfile.subscriptionEndDate.toDate()
          : new Date(userProfile.subscriptionEndDate.seconds * 1000);

        if (new Date() > endDate) {
          try {
            await updateDoc(userProfileRef, {
              roleId: 'user',
              isMatePlus: false,
              subscriptionStatus: 'expired',
            });
            console.log(`User ${userProfile.id}'s Mate+ subscription expired. isMatePlus set to false.`);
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

    if (userProfile.roleId === 'mate+' || userProfile.isMatePlus === true) {
      if (!userProfile.subscriptionEndDate) return true; // Managed or lifetime role
      const endDate = userProfile.subscriptionEndDate.toDate
        ? userProfile.subscriptionEndDate.toDate()
        : new Date(userProfile.subscriptionEndDate.seconds * 1000);
      return new Date() < endDate;
    }
    return false;
  }, [userProfile, isLoading]);

  const isAdmin = useMemo(() => {
    if (isLoading || !userProfile) return false;
    return userProfile.roleId === 'admin';
  }, [userProfile, isLoading]);

  const isModerator = useMemo(() => {
    if (isLoading || !userProfile) return false;
    return userProfile.roleId === 'admin' || userProfile.roleId === 'moderator';
  }, [userProfile, isLoading]);

  return {
    isPremium,
    isMatePlus: isPremium,
    isAdmin,
    isModerator,
    userProfile,
    isLoading
  };
}
