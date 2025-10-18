
import admin from 'firebase-admin';
import { App, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// This is the recommended approach for initializing the Firebase Admin SDK in a Next.js app.
// It ensures that the app is initialized only once, even in a serverless environment
// where the module might be re-evaluated on different requests.

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

const getFirebaseAdminApp = (): App => {
  // If the app is already initialized, return it.
  if (getApps().length > 0) {
    return getApp();
  }

  // Otherwise, initialize the app.
  // In a deployed Google Cloud environment (like App Hosting), credentials are discovered automatically.
  // For local development, it falls back to the service account environment variables.
  try {
    return initializeApp();
  } catch (error: any) {
     if (error.code === 'GOOGLE_APPLICATION_CREDENTIALS_NOT_SET') {
        console.warn("Could not find default credentials for Firebase Admin, falling back to environment variables. This is expected for local development.");
         if (serviceAccount.projectId && serviceAccount.clientEmail && serviceAccount.privateKey) {
            return initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
        }
     }
    console.error('Firebase admin initialization error:', error);
    // If we reach here, it's a critical configuration error.
    throw new Error('Firebase Admin SDK initialization failed. Check your server environment and credentials.');
  }
};

const adminApp = getFirebaseAdminApp();
const adminDb = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

export { adminDb, adminAuth };
