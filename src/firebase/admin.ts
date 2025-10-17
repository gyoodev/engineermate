
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// This function ensures that the admin app is initialized only once.
function initializeAdminApp() {
    if (admin.apps.length > 0) {
        return admin.apps[0]!;
    }

    try {
        // First, try to initialize with App Hosting's built-in environment variables.
        return admin.initializeApp();
    } catch (e) {
        // If that fails, fall back to using explicit environment variables.
        console.log("Could not auto-initialize admin. Attempting to use provided env vars.");
        const serviceAccount = {
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        };

        if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
            console.error("Firebase admin credentials are not set in environment variables. Initialization failed.");
            throw new Error("Firebase admin credentials are not set.");
        }

        return admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    }
}

// Memoize the initialized app instance.
const adminApp = initializeAdminApp();

// Export functions that return the services from the initialized app.
export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
