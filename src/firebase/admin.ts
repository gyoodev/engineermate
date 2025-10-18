
import admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

if (!admin.apps.length) {
  try {
    // Try service-account from env
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

    if (projectId && clientEmail && privateKeyRaw) {
      const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        } as any),
      });
      console.log('Firebase admin initialized with service account.');
    } else {
      // Fallback to ADC (useful when running on GCP with default service account)
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
      console.log('Firebase admin initialized with application default credentials.');
    }
  } catch (err: any) {
    console.error('Firebase admin initialization error:', err);
    if (err.code !== 'app/duplicate-app') {
      throw new Error(`Firebase admin initialization failed: ${err.message}`);
    }
  }
}

export const adminDb = getFirestore();
export const adminAuth = getAuth();
