
import admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

if (!admin.apps.length) {
  try {
    // Check for explicit service account credentials in environment variables
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
      ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
      : null;

    if (serviceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      console.log('Firebase admin initialized with service account from env.');
    } else {
      // Fallback to Application Default Credentials
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
      console.log('Firebase admin initialized with Application Default Credentials.');
    }
  } catch (err: any) {
    if (err.code !== 'app/duplicate-app') {
      console.error('Firebase admin initialization error:', err);
    }
  }
}

export const adminDb = getFirestore();
export const adminAuth = getAuth();
