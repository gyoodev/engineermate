# EngineerMate rollout

Use Node 22.13+ and a test Firebase project first. Set the client environment fields listed in `src/firebase/config.ts`, server credentials in `src/firebase/admin.ts`, and ensure both refer to the same project. With no Firebase configuration the local workbench is available; cloud functions require setup.

1. Back up Firestore and Auth. Review privileged and premium accounts against trusted records before migration. Pause writes and checkout; reconcile outstanding PayPal orders. Legacy orders have no server checkout record.
2. With Application Default Credentials, set `FIREBASE_PROJECT_ID`, `TRUSTED_ADMINS` and `TRUSTED_MODERATORS` (comma-separated verified UIDs). Confirm each account exists in Auth and has a `users` document. Run `node scripts/migrate.mjs PROJECT_ID` with the actual matching project ID. The script replaces staff claims, copies only public settings and publishes profile names and role badges. Existing premium grants require independent review.
3. Replace previously exposed Gofile, SMTP and PayPal credentials. Set `GOFILE_API_TOKEN` on the server and clear the old Firestore token so it cannot override the environment. Configure a dedicated storage folder. Only PDF/JPEG/PNG up to 4 MiB are accepted. External hosting links are shareable; do not upload confidential files.
4. Configure `PAYPAL_WEBHOOK_ID` for `PAYMENT.CAPTURE.COMPLETED`, `CRON_SECRET` for scheduled jobs and Gemini credentials for Genkit. `ENGINEERING_MODEL` overrides the model used for the nameplate and review endpoints. Check provider retention policies before sending plant data.
5. Run `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Run `npm run test:rules` inside the Firestore emulator and `npm run test:ui` with Chromium and the site running on port 9002. See `.github/workflows/checks.yml`.
6. Publish rules and application together in the maintenance window. Sign in again to refresh claims. Check staff access, anonymous profiles, user isolation, uploads, PayPal sandbox purchases, duplicate events and revocation. Role edits require successful claim synchronization; existing Firestore tokens can remain valid until refresh. If a step fails, keep writes paused and reconcile claims and records before reopening.

## Local data

Workbench favorites, saved comparisons and control size are shared by users of the same browser profile. Shared links include input numbers. The production service worker caches public workbench HTML and static resources only. Open the workbench online after worker activation before testing offline. Private registers, AI and payments require connectivity.

Engineering calculations are preliminary. Test representative cases against trusted references and obtain professional review before using the results for design, protection, control or maintenance decisions.

## Daily Mate+ expiry

`vercel.json` schedules `GET /api/cron/check-subscriptions` daily at 00:00 UTC in production. Set `CRON_SECRET` to a random secret in Vercel's production environment and redeploy. Vercel attaches it as a bearer token. Other hosts need an equivalent scheduled HTTPS request. The admin subscriptions page can trigger a separate authenticated POST. No sign-in by the subscriber is necessary.

The private user's `subscriptionEndDate` controls access; subscription rows have individual `endDate` values. If an account has no expiry, the worker preserves it for manual review (including lifetime grants). Check logs for `Mate+ expiry` and the counts of accounts and records updated. Firebase Admin needs Firestore read/write access and permission to read Auth users for revocation checks. The browser and service account must belong to the same Firebase project.
