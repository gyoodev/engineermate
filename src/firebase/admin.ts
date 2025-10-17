
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export function initializeAdminApp() {
    if (admin.apps.length > 0) {
        return {
            auth: getAuth(admin.app()),
            firestore: getFirestore(admin.app())
        }
    }
    
    // This will use the GOOGLE_APPLICATION_CREDENTIALS environment variable
    // for authentication, which is the standard way for server-side environments.
    const app = admin.initializeApp();
    
    return {
        auth: getAuth(app),
        firestore: getFirestore(app)
    };
}
