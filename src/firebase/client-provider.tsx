
'use client';

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider, useUser, useFirestore, useDoc, useMemoFirebase, initializeFirebase } from '@/firebase';
import { LanguageProvider } from '@/hooks/use-translation';
import { AppLayout } from '@/components/app-layout';
import { doc } from 'firebase/firestore';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

function AppProviders({ children }: { children: React.ReactNode }) {
    const { user } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return doc(firestore, 'users', user.uid);
    }, [user, firestore]);
    
    const { data: userProfile } = useDoc(userProfileRef);

    return (
        <LanguageProvider userProfile={userProfile}>
            <AppLayout>
                {children}
            </AppLayout>
        </LanguageProvider>
    );
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    return initializeFirebase();
  }, []); 

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
        <AppProviders>
            {children}
        </AppProviders>
    </FirebaseProvider>
  );
}
