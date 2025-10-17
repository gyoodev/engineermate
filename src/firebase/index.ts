
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore'

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): { firebaseApp: FirebaseApp, auth: Auth, firestore: Firestore } | { firebaseApp: null, auth: null, firestore: null } {
  // If the app is already initialized, return the existing services.
  if (getApps().length) {
    return getSdks(getApp());
  }

  // This try-catch block handles initialization in different environments.
  try {
    // This will succeed on Firebase App Hosting, which provides automatic configuration.
    const app = initializeApp();
    return getSdks(app);
  } catch (e: any) {
    // If automatic initialization fails (e.g., on Vercel), fall back to the config object.
    if (e.code === 'app/no-options') {
       if (!firebaseConfig.apiKey) {
        // This is a critical configuration error. Log it for debugging.
        // During a Vercel build, this might be expected if env vars aren't available.
        // We return null services to allow the build to pass. The client will try to init again.
        console.error("Firebase config is missing. Ensure NEXT_PUBLIC_FIREBASE_* environment variables are set in your hosting provider.");
        return { firebaseApp: null, auth: null, firestore: null };
      }
      // If we have a config, initialize the app with it.
      const app = initializeApp(firebaseConfig);
      return getSdks(app);
    }
    // Re-throw any other unexpected initialization errors.
    console.error("An unexpected error occurred during Firebase initialization:", e);
    throw e;
  }
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './errors';
export * from './error-emitter';
