
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore'

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (getApps().length) {
    return getSdks(getApp());
  }

  // When deploying to Firebase App Hosting, it is automatically initialized.
  // When deploying to other environments (like Vercel), we must use the config object.
  try {
    // This will succeed on App Hosting.
    const app = initializeApp();
    return getSdks(app);
  } catch (e: any) {
    // This will fail on other environments, so we fall back to the config object.
    if (e.code === 'app/no-options') {
       if (!firebaseConfig.apiKey) {
        console.error("Firebase config is missing. Ensure NEXT_PUBLIC_FIREBASE_* environment variables are set in your hosting provider.");
        // Return null services to allow the build to pass, but the app will not function correctly.
        return { firebaseApp: null, auth: null, firestore: null };
      }
      const app = initializeApp(firebaseConfig);
      return getSdks(app);
    }
    // Re-throw other initialization errors.
    throw e;
  }
}

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './errors';
export * from './error-emitter';
