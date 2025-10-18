
import admin from 'firebase-admin';

// This is a singleton pattern to ensure we only initialize the app once.
if (!admin.apps.length) {
  try {
    // First, try to initialize without explicit credentials.
    // This is the recommended approach for Google Cloud environments (like App Hosting),
    // where credentials are automatically discovered.
    admin.initializeApp();
  } catch (e) {
    // If the above fails (e.g., in a local dev environment), fall back to using service account keys
    // from environment variables.
    console.log('Default initialization failed, falling back to service account credentials from environment variables.');
    try {
        const serviceAccount = {
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            // The private key from the environment variable needs to have its newlines restored.
            privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
        };

        if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
            throw new Error("Firebase admin credentials are not set in environment variables. Please ensure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY are set for local development.");
        }
        
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });

    } catch (error: any) {
        console.error('Firebase admin initialization error:', error);
        // Throwing an error here can help diagnose issues during deployment or local setup.
        throw new Error(`Firebase admin initialization failed: ${error.message}`);
    }
  }
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { adminDb, adminAuth };
