import admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, initializeFirestore } from 'firebase-admin/firestore';

const projectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'engineermate-app';

// Ensure Google Auth Library and gRPC environment variables are explicitly configured
if (!process.env.GCLOUD_PROJECT) process.env.GCLOUD_PROJECT = projectId;
if (!process.env.GOOGLE_CLOUD_PROJECT) process.env.GOOGLE_CLOUD_PROJECT = projectId;
if (!process.env.FIREBASE_PROJECT_ID) process.env.FIREBASE_PROJECT_ID = projectId;

function normalizePrivateKey(value: string) {
  let key = value.trim().replace(/^["']|["']$/g, "");
  // Vercel may receive either the JSON escaped form (\\n) or a value with
  // literal newlines. Accept both, including a doubly escaped copied value.
  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\r/g, "\r");
  if (!key.includes("-----BEGIN PRIVATE KEY-----") || !key.includes("-----END PRIVATE KEY-----")) {
    throw new Error("FIREBASE_PRIVATE_KEY is not a valid PEM private key");
  }
  return key;
}

function initializeFirebaseAdmin(): admin.app.App {
  if (admin.apps.length > 0 && admin.apps[0]) {
    return admin.apps[0];
  }

  // 1. Check for explicit JSON service account string or base64
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT;
  if (serviceAccount) {
    try {
      const raw = serviceAccount.trim().replace(/^'|'$/g, '');
      const parsed = raw.startsWith('{')
        ? JSON.parse(raw)
        : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));

      if (typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      const serviceProjectId =
        typeof parsed.project_id === 'string' && parsed.project_id.trim()
          ? parsed.project_id.trim()
          : projectId;
      return admin.initializeApp({
        credential: admin.credential.cert(parsed),
        // The service account is authoritative for server-side Firebase. A
        // stale NEXT_PUBLIC project ID must not make every browser token look
        // like it belongs to a different project.
        projectId: serviceProjectId,
      });
    } catch (e: any) {
      console.warn('[Firebase Admin]: Invalid service account JSON or private key.');
    }
  }

  // 2. Check for individual private key & client email env vars
  const email=process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey=process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (email && privateKey) {
    try {
      return admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail: email.trim(),
          privateKey: normalizePrivateKey(privateKey),
        }),
        projectId,
      });
    } catch (e: any) {
      throw new Error(`[Firebase Admin]: Failed to initialize with private key & client email: ${e.message}`);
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

// Serverless hosts benefit from the REST transport, but an already initialized
// Firestore instance must not be reconfigured with different options.
function createAdminDb() {
  if (process.env.VERCEL === '1' || process.env.VERCEL_ENV) {
    try {
      return initializeFirestore(adminApp, { preferRest: true });
    } catch (error) {
      console.warn('[Firebase Admin]: Firestore REST transport unavailable, using default transport.');
    }
  }
  return getFirestore(adminApp);
}
export const adminDb = createAdminDb();
export const adminAuth = getAuth(adminApp);
export default admin;
