
import * as admin from 'firebase-admin';

export function initializeAdminApp() {
    if (admin.apps.length === 0) {
        admin.initializeApp();
    }
}
