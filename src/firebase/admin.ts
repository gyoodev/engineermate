
import * as admin from 'firebase-admin';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let app: admin.app.App;

function initializeAdminApp() {
    if (admin.apps.length > 0) {
        return admin.apps[0]!;
    }

    const serviceAccount = {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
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

// Initialize the app right away to catch configuration errors early.
initializeAdminApp();

const adminAuth: Auth = getAuth(app);
const adminDb: Firestore = getFirestore(app);

export { adminAuth, adminDb };
