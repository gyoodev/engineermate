# EngineerMate rollout

Use Node 22.13+ and a test Firebase project first. Set the client environment fields listed in `src/firebase/config.ts`, server credentials in `src/firebase/admin.ts`, and ensure both refer to the same project. With no Firebase configuration the local workbench is available; cloud functions require setup.

1. Back up Firestore and Auth. Review privileged and premium accounts against trusted records before migration. Pause writes and checkout; reconcile outstanding PayPal orders. Legacy orders have no server checkout record.
2. With Application Default Credentials, set `FIREBASE_PROJECT_ID`, `TRUSTED_ADMINS` and `TRUSTED_MODERATORS` (comma-separated verified UIDs). Confirm each account exists in Auth and has a `users` document. Run `node scripts/migrate.mjs PROJECT_ID` with the actual matching project ID. The script replaces staff claims, copies only public settings and publishes profile names and role badges. Existing premium grants require independent review.
3. Replace previously exposed Gofile, SMTP and PayPal credentials. Set `GOFILE_API_TOKEN` on the server and clear the old Firestore token so it cannot override the environment. Configure a dedicated storage folder. Only PDF/JPEG/PNG up to 4 MiB are accepted. External hosting links are shareable; do not upload confidential files.
4. PayPal can be configured in Admin → Settings or with server-only `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENVIRONMENT` (`sandbox`/`live`), `PAYPAL_CURRENCY` and `PAYPAL_WEBHOOK_ID` variables. Settings values take precedence. Configure the webhook for `PAYMENT.CAPTURE.COMPLETED`, `CRON_SECRET` for scheduled jobs and Gemini credentials for Genkit. `ENGINEERING_MODEL` overrides the model used for the nameplate and review endpoints. Check provider retention policies before sending plant data.
5. Run `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Run `npm run test:rules` inside the Firestore emulator and `npm run test:ui` with Chromium and the site running on port 9002. See `.github/workflows/checks.yml`.
6. Publish rules and application together in the maintenance window. Sign in again to refresh claims. Check staff access, anonymous profiles, user isolation, uploads, PayPal sandbox purchases, duplicate events and revocation. Role edits require successful claim synchronization; existing Firestore tokens can remain valid until refresh. If a step fails, keep writes paused and reconcile claims and records before reopening.

## Administrator role

Administrator access is determined by the private Firestore profile `users/{uid}` with `roleId: "admin"`. The admin layout reads the signed-in user's own profile in real time, and server routes verify the role with the Admin SDK before authorizing `/api/admin/*`, reference review, role synchronization and the manual subscription job. `firestore.rules` accepts either that profile role or an `admin` custom claim, so existing sessions keep working. Deploy `firestore.rules` together with the app; otherwise the database still expects only the custom claim. Do not allow users to edit their own `roleId`. Promote or demote staff from Admin → Users, which also calls `/api/admin/sync-role` to keep custom claims aligned. To bootstrap a missing claim, set `TRUSTED_ADMINS` in Vercel **Production** to verified Firebase UIDs, provide `FIREBASE_SERVICE_ACCOUNT` with Firestore read/write plus `firebaseauth.users.get` and `firebaseauth.users.update`, redeploy, and sign in. Remove the bootstrap UID after recovery. Never expose the service account in a `NEXT_PUBLIC_` variable.

## Reference Library

Deploy `firestore.rules` with the app. Library uploads use `/api/reference`, independent of Gofile. Community attachments still use Gofile. Signed-in users can submit PDF, JPEG and PNG files up to 4 MiB. Check files before publishing from Admin → Content. Approved documents are publicly downloadable at `/library/reference/<id>.<extension>`. Existing external links remain unchanged.

On a Node host, mount persistent writable storage at `.reference-review/` (private) and `public/library/reference/` (approved), shared by all instances. Back up both directories. Never expose the review directory via the web server. On Vercel (`VERCEL=1`), the same routes use private Firestore collections `library_review` and `library_public` with `parts` subcollections because deployed files are read-only. This incurs Firestore storage and read costs. Keep the storage mode stable across deployments. Rejected files stay private until deleted. Deleting a submission after publication preserves its public copy.

## Checkout authentication

Set `NEXT_PUBLIC_FIREBASE_PROJECT_ID` at build time and use the same Firebase project on the server. Provide `FIREBASE_SERVICE_ACCOUNT` as JSON or base64, or use Application Default Credentials. Grant Firestore read/write access and `firebaseauth.users.get`. If privileged account lookup fails, checkout can verify the signed ID token and check the matching account's revocation time through Firebase Auth. Set `FIREBASE_AUTH_API_KEY` for server use if the browser key has HTTP referrer restrictions. Restrict that key to the Identity Toolkit API. A project mismatch or unavailable revocation check blocks payments. Look for Firebase verification errors in the server logs.

## Local data

Workbench favorites, saved comparisons and control size are shared by users of the same browser profile. Shared links include input numbers. The production service worker caches public workbench HTML and static resources only. Open the workbench online after worker activation before testing offline. Private registers, AI and payments require connectivity.

Engineering calculations are preliminary. Test representative cases against trusted references and obtain professional review before using the results for design, protection, control or maintenance decisions.

## Daily Mate+ expiry

`vercel.json` schedules `GET /api/cron/check-subscriptions` daily at 00:00 UTC in production. Set `CRON_SECRET` to a random secret in Vercel's production environment and redeploy. Vercel attaches it as a bearer token. Other hosts need an equivalent scheduled HTTPS request. The admin subscriptions page can trigger a separate authenticated POST. No sign-in by the subscriber is necessary.

The private user's `subscriptionEndDate` controls access; subscription rows have individual `endDate` values. If an account has no expiry, the worker preserves it for manual review (including lifetime grants). Check logs for `Mate+ expiry` and the counts of accounts and records updated. Firebase Admin needs Firestore read/write access and permission to read Auth users for revocation checks. The browser and service account must belong to the same Firebase project.
