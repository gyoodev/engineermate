# TechMate mobile

## Install on iPhone without Apple signing

Open [TechMate](https://engineermate.vercel.app/) in Safari, tap Share, choose
**Add to Home Screen**, leave **Open as Web App** enabled if shown, then tap
**Add**. Launch the new TechMate icon and sign in with your existing account.
The web app needs an internet connection for accounts and Mate+. This installation
does not use the unsigned IPA or require an Apple Developer membership.

The manifest retains `/workbench` as its `id` to keep the previous app identity
for browsers that used the old start URL as the default ID. `start_url` is `/`.

## Native builds

The Android and iOS apps start at the live HTTPS site specified by the single
host in `capacitor.config.json`. Keep that host under the project's control:
it is trusted by both WebViews. Never use a wildcard or a deployment preview.
Android uses `com.techmate.gkdev` in Gradle. iOS retains `app.techmate.offline`.

Login, account data, Mate+ permissions and server routes use the website's
Firebase and Next.js configuration. App and browser sessions are separate.

Android uses Play Billing for two consumable passes: `techmate_1m`
(one month) and `techmate_12m` (twelve months, no automatic renewal).
For Android 1.0.2 and later, open this app in Play Console and find **Licensing**
under Monetization setup. Copy the Base64 RSA public key into the Vercel
production variable `GOOGLE_PLAY_LICENSE_KEY` and deploy the Next.js site and
API. This is the app licensing key, distinct from the upload certificate.
`GET /api/google-play` should return a nonempty public `key`. Keep Firebase
Admin configured. Only older token-only clients require
`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` and Publisher API permissions.

Android verifies the original signed purchase, then the account API independently
checks the same signature and account/checkout binding before granting access.
Android consumes after the grant. An interruption before consumption is retried
when the buyer signs in and reopens the app. A `granted` checkout records the
account credit; check Play Console for consumption, totals and refunds.
Signed receipts cannot establish current refund status or settlement amounts.
Reconcile refunds, test purchases and revenue manually. Never count missing
amounts as verified zero-price purchases. Test both products through a Play
internal track, including cancel, pending, restart and repeat purchase. Website PayPal
checkout offers both passes; the yearly website price is the current monthly
price × 12 (including any active discount before multiplying). Configure the
matching yearly price in Play Console because Play Billing charges the price
defined there and returns its localized price to the app. Each purchase uses
a server-created pending `checkout/{id}` record tied to the app's account and
profile IDs, then verifies and settles through the same `activateUserMatePlus`
path as PayPal. iOS retains browser checkout.
The `TechMateApp/` user-agent marker only changes the UI, never authorization.

On a disconnected launch or navigation failure, `offline.html` loads the bundled
16 free calculators. This fallback does not read Firestore overrides. Retry
opens the live site without sending credentials or local calculator data.

From the repository root with Node 22:

```sh
npm ci
npm ci --prefix mobile
npm run mobile:sync
```

Re-run sync after changing the web code. Use `npm run mobile:build` to create
just `mobile/dist` for browser testing. Run `npm run test:mobile` with Chromium
installed to check startup, retry and the offline tools.

- Android: use JDK 21 and Android SDK 36. In `mobile/android`, run
  `gradlew.bat assembleDebug` on Windows or `bash gradlew assembleDebug` on Unix.
  The APK is at `app/build/outputs/apk/debug/app-debug.apk`.
  For signed releases, set `TECHMATE_UPLOAD_STORE` to an absolute private
  keystore path (alias `techmate-upload`) and provide `TECHMATE_UPLOAD_PASSWORD`
  only in the build process environment. Run `gradlew.bat --no-daemon
  :app:bundleRelease :app:assembleRelease :app:lintRelease`. Without the
  keystore these builds are unsigned. Increment versionCode before every new
  Play upload. Verify both signatures against the original upload certificate.
- iOS: use macOS with Xcode 16+ and Swift Package Manager. Run
  `npm --prefix mobile run ios` for `mobile/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`.
  For physical devices, open `mobile/ios/App/App.xcodeproj`, select your Apple
  team, verify the bundle ID and signing profile, then build for your device.

The **TechMate mobile builds** workflow builds the Android debug APK, iOS
Simulator bundle and an unsigned IPA. Physical iPhones require signing and
provisioning. Manual runs only upload workflow artifacts. Pushing a `mobile-v*`
tag publishes a GitHub prerelease with all three packages and SHA-256 checksums.
