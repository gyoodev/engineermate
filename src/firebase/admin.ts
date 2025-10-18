
import admin from 'firebase-admin';

// This is a singleton pattern to ensure we only initialize the app once.
if (!admin.apps.length) {
  try {
    // For production environments (like App Hosting), initialize without explicit credentials.
    // The SDK will automatically discover the service account credentials from the environment.
    admin.initializeApp();
  } catch (error: any) {
    // If the above fails (e.g., in a local environment without Application Default Credentials),
    // fall back to using environment variables from a service account key.
    if (error.code === 'GOOGLE_APPLICATION_CREDENTIALS_NOT_SET') {
      console.warn("Could not find default credentials, falling back to environment variables.");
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
        console.error('Firebase admin initialization failed: Default credentials not found and environment variables are incomplete.');
      }
    } else {
        console.error('Firebase admin initialization error:', error);
    }
  }
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { adminDb, adminAuth };
