
'use client';

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider, initializeFirebase, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { AppLayout } from '@/components/app-layout';
import { LanguageProvider } from '@/hooks/use-translation';
import { doc } from 'firebase/firestore';

function LanguageLoader({ children }: { children: ReactNode }) {
    const { user } = useUser();
    const firestore = useMemo(() => {
        try {
            return initializeFirebase().firestore;
        } catch (e) {
            return null;
        }
    }, []);

    const userProfileRef = useMemoFirebase(() => {
        if (user && firestore) {
            return doc(firestore, "users", user.uid);
        }
        return null;
    }, [user, firestore]);
    
    const { data: userProfile } = useDoc(userProfileRef);

    return (
        <LanguageProvider userProfile={userProfile}>
            {children}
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
        <LanguageLoader>
            <AppLayout>
                {children}
            </AppLayout>
        </LanguageLoader>
    </FirebaseProvider>
  );
}

interface FirebaseClientProviderProps {
  children: ReactNode;
}
