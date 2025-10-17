
import * as admin from 'firebase-admin';

// This function ensures that the admin app is initialized only once.
if (!admin.apps.length) {
    // When deployed to App Hosting, the SDK is automatically initialized.
    // In other environments, we need to provide the credentials manually.
    try {
        admin.initializeApp();
    } catch (e) {
        console.log("Could not auto-initialize admin. Attempting to use env vars.");
        const serviceAccount = {
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }

        if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
            console.error("Firebase admin credentials are not set in environment variables. Initialization failed.");
        } else {
             admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        }
    }
}

const adminAuth = admin.auth();
const adminDb = admin.firestore();

export { adminAuth, adminDb };
