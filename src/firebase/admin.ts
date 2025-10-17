
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// This function ensures that the admin app is initialized only once.
function initializeAdminApp() {
    // If the admin app is already initialized, return it.
    if (admin.apps.length > 0) {
        return admin.app();
    }

    // Otherwise, initialize the app.
    // `initializeApp` is called with no arguments to leverage Firebase App Hosting's
    // built-in environment variables.
    return admin.initializeApp();
}

// Initialize the app right away.
initializeAdminApp();

// Export simple getter functions for convenience.
// These will use the already-initialized app.
export function getAdminAuth() {
    return getAuth();
}

export function getAdminFirestore() {
    return getFirestore();
}
