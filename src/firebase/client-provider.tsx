
'use client';

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider, initializeFirebase } from '@/firebase';
import { LanguageProvider } from '@/hooks/use-translation';

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const firebaseServices = useMemo(() => {
    // This function will only run on the client side.
    return initializeFirebase();
  }, []); 

  // The provider will only render its children on the client,
  // where the firebaseServices are guaranteed to be available.
  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      <LanguageProvider>
        {children}
      </LanguageProvider>
    </FirebaseProvider>
  );
}
