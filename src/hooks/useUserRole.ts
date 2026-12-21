'use client';

import { useEffect, useMemo, useState } from 'react';
import { hasMatePlus, subscriptionExpiry } from '@/lib/tool-access';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export function useUserRole() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: profile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  const userProfile = user && profile?.id === user.uid ? profile : null;

  const isLoading = isUserLoading || isProfileLoading;

  // Re-evaluate an open calculator when the subscription reaches its end.
  const expiry = subscriptionExpiry(userProfile?.subscriptionEndDate);
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!Number.isFinite(expiry) || expiry <= Date.now()) return;
    let timer: number;
    function schedule() {
      const remaining = expiry - Date.now();
      if (remaining <= 0) refresh(n => n + 1);
      else timer = window.setTimeout(schedule, Math.min(remaining, 2147483647));
    }
    schedule();
    return () => window.clearTimeout(timer);
  }, [expiry]);
  const isPremium = !isLoading && hasMatePlus(userProfile);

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
