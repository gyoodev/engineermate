
import admin from 'firebase-admin';
import { App, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

  // In a deployed Google Cloud environment, credentials are discovered automatically.
  // For local development, it falls back to the service account environment variables.
  if (process.env.NODE_ENV === 'production' && !process.env.FIREBASE_PRIVATE_KEY) {
      try {
        return initializeApp();
      } catch (error: any) {
        console.error('Firebase admin initialization failed in production without explicit credentials:', error);
        throw new Error('Firebase Admin SDK initialization failed in production.');
      }
  } else {
    if (serviceAccount.projectId && serviceAccount.clientEmail && serviceAccount.privateKey) {
        return initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    } else {
        console.warn("Could not find explicit Firebase Admin credentials for non-production environment. Attempting default initialization.");
        try {
            return initializeApp();
        } catch(e) {
             console.error('Firebase admin initialization failed. Check your server environment and credentials (e.g. .env file).');
             throw new Error('Firebase Admin SDK initialization failed.');
        }
    }
  }
}

const adminApp = getFirebaseAdminApp();
const adminDb = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

export { adminDb, adminAuth };
