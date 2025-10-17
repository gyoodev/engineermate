
import admin from 'firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

let app: admin.app.App | undefined = undefined;

function initializeAdminApp(): admin.app.App {
    if (admin.apps.length > 0) {
        return admin.app();
    }
    
    const serviceAccount = {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    };

    if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
        console.error("Firebase admin credentials are not set in environment variables. Initialization failed.");
        throw new Error("Firebase admin credentials are not set.");
    }
    
    app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    
    return app;
}


/**
 * Gets the initialized Firebase Admin Auth instance.
 * The app is initialized lazily on the first call.
 * @returns {Auth} The Firebase Admin Auth instance.
 */
export function getAdminAuth(): Auth {
    if (!app) {
        initializeAdminApp();
    }
    return admin.auth();
}

/**
 * Gets the initialized Firebase Admin Firestore instance.
 * The app is initialized lazily on the first call.
 * @returns {Firestore} The Firebase Admin Firestore instance.
 */
export function getAdminDb(): Firestore {
    if (!app) {
        initializeAdminApp();
    }
    return admin.firestore();
}
