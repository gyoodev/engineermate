import admin from 'firebase-admin';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

interface FirebaseAdminServices {
    adminDb: Firestore;
    adminAuth: Auth;
}

// This function initializes and returns the Firebase Admin SDK services,
// ensuring it only happens once.
export function getFirebaseAdmin(): FirebaseAdminServices {
  if (admin.apps.length > 0) {
    const app = admin.apps[0]!;
    return {
      adminDb: getFirestore(app),
      adminAuth: getAuth(app),
    };
  }

  // If no app is initialized, create a new one.
  const credential =
    serviceAccount.projectId &&
    serviceAccount.clientEmail &&
    serviceAccount.privateKey
      ? admin.credential.cert(serviceAccount)
      // In a deployed Google Cloud environment (like App Hosting),
      // the SDK will automatically discover credentials.
      : admin.credential.applicationDefault();

  const app = admin.initializeApp({ credential });

  return {
    adminDb: getFirestore(app),
    adminAuth: getAuth(app),
  };
}
