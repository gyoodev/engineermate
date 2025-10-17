
import * as admin from 'firebase-admin';

// This function is structured to avoid Next.js bundling issues with firebase-admin.
// It ensures that the admin app is initialized only once.
export function initializeAdminApp() {
    if (admin.apps.length > 0) {
        return admin.app();
    }

    //initializeApp is called with no arguments to leverage Firebase App Hosting's
    // ability to provide the configuration via environment variables.
    return admin.initializeApp();
}

// Separate functions to get the services, which also ensures the app is initialized.
export function getAdminAuth() {
    return admin.auth(initializeAdminApp());
}

export function getAdminFirestore() {
    return admin.firestore(initializeAdminApp());
}
