
import admin from 'firebase-admin';

// Ensure the app is not already initialized
if (!admin.apps.length) {
  // Check for the required environment variables
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    throw new Error("Firebase admin credentials are not set in environment variables.");
  }
  
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { adminAuth, adminDb };
