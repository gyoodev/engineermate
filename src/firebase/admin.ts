import admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.FIREBASE_PROJECT_ID ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'engineermate-app';

// Ensure Google Auth Library and gRPC environment variables are explicitly configured
if (!process.env.GCLOUD_PROJECT) process.env.GCLOUD_PROJECT = projectId;
if (!process.env.GOOGLE_CLOUD_PROJECT) process.env.GOOGLE_CLOUD_PROJECT = projectId;
if (!process.env.FIREBASE_PROJECT_ID) process.env.FIREBASE_PROJECT_ID = projectId;

function initializeFirebaseAdmin(): admin.app.App {
  if (admin.apps.length > 0 && admin.apps[0]) {
    return admin.apps[0];
  }

  // 1. Check for explicit JSON service account string or base64
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
      const parsed = raw.startsWith('{')
        ? JSON.parse(raw)
        : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));

      if (typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      return admin.initializeApp({
        credential: admin.credential.cert(parsed),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || parsed.project_id || projectId,
      });
    } catch (e: any) {
      console.warn('[Firebase Admin]: Failed to parse FIREBASE_SERVICE_ACCOUNT from env:', e.message);
    }
  }

  // 2. Check for individual private key & client email env vars
  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    try {
      return admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
        projectId,
      });
    } catch (e: any) {
      console.warn('[Firebase Admin]: Failed to initialize with private key & client email:', e.message);
    }
  }

  // 3. Fallback with explicit Project ID
  try {
    return admin.initializeApp({
      projectId,
    });
  } catch (err: any) {
    if (err.code === 'app/duplicate-app' && admin.apps[0]) {
      return admin.apps[0];
    }
    console.warn('[Firebase Admin]: Fallback initialization with projectId:', err.message);
    return admin.initializeApp({ projectId });
  }
}

const adminApp = initializeFirebaseAdmin();

export const adminDb = getFirestore(adminApp);
export const adminAuth = getAuth(adminApp);
export default admin;
