import admin from 'firebase-admin';

// This is a singleton pattern to ensure we only initialize the app once.
let app: admin.app.App;

function initializeAdminApp() {
  if (admin.apps.length > 0 && app) {
    return app;
  }
  
  const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // The private key from the environment variable needs to have its newlines restored.
    privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
  };

  if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
    throw new Error("Firebase admin credentials are not set in environment variables.");
  }
  
  try {
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    return app;
  } catch (error: any) {
    console.error('Firebase admin initialization error', error);
    // Re-throw the error to fail fast if initialization is not possible.
    throw new Error(`Firebase admin initialization failed: ${error.message}`);
  }
}

// Export getter functions to ensure the app is initialized before accessing services.
export function getAdminDb() {
  initializeAdminApp();
  return admin.firestore();
}

export function getAdminAuth() {
  initializeAdminApp();
  return admin.auth();
}
