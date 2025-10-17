
import admin from 'firebase-admin';

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error: any) {
    console.error('Firebase admin initialization error', error);
    // Throwing an error here is important to know if the initialization failed
    // for reasons other than missing variables.
    if (error.code !== 'app/duplicate-app') {
       throw new Error(`Firebase admin initialization failed: ${error.message}`);
    }
  }
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { adminAuth, adminDb };
