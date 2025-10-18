
import admin from 'firebase-admin';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

interface FirebaseAdminServices {
    adminDb: Firestore;
    adminAuth: Auth;
}

let adminInstance: FirebaseAdminServices | null = null;

// This singleton pattern ensures that the Firebase Admin SDK is initialized only once.
function initializeAdmin() {
  if (admin.apps.length > 0) {
    const app = admin.apps[0]!;
    return {
      adminDb: getFirestore(app),
      adminAuth: getAuth(app),
    };
  }

  // If no app is initialized, initialize one.
  // In a deployed Google Cloud environment (like App Hosting), the SDK will automatically
  // discover credentials. For local development, it relies on GOOGLE_APPLICATION_CREDENTIALS
  // or the Firebase Admin config environment variables.
  const app = admin.initializeApp();
  
  return {
    adminDb: getFirestore(app),
    adminAuth: getAuth(app),
  };
}

export function getFirebaseAdmin(): FirebaseAdminServices {
  if (!adminInstance) {
    adminInstance = initializeAdmin();
  }
  return adminInstance;
}
