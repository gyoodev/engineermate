
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// This function ensures that the admin app is initialized only once.
function initializeAdminApp() {
    if (admin.apps.length > 0) {
        return admin.app();
    }

    // initializeApp is called with no arguments to leverage Firebase App Hosting's
    // ability to provide the configuration via environment variables.
    return admin.initializeApp();
}

// Initialize the app and export the services.
// This structure ensures initialization happens only once.
const adminApp = initializeAdminApp();
const adminAuth = getAuth(adminApp);
const adminFirestore = getFirestore(adminApp);

export { adminApp, adminAuth, adminFirestore };

// Export simple getter functions for convenience.
export function getAdminAuth() {
    return adminAuth;
}

export function getAdminFirestore() {
    return adminFirestore;
}
