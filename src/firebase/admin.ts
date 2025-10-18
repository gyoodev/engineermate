
import admin from 'firebase-admin';

// This is a singleton pattern to ensure we only initialize the app once.
if (!admin.apps.length) {
  try {
    // For local development, use the service account key from environment variables.
    const serviceAccount = {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // The private key from the environment variable needs to have its newlines restored.
        privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    };

    if (serviceAccount.projectId && serviceAccount.clientEmail && serviceAccount.privateKey) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    } else {
        // For production environments (like App Hosting), initialize without explicit credentials.
        // The SDK will automatically discover the service account credentials.
        admin.initializeApp();
    }
  } catch (error: any) {
    console.error('Firebase admin initialization error:', error);
    // This helps in diagnosing issues during deployment or local setup.
    // We don't re-throw here to avoid crashing the server on boot if credentials are in flux.
  }
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { adminDb, adminAuth };
