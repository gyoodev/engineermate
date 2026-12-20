'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export function useUserRole() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isLoading = isUserLoading || isProfileLoading;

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
