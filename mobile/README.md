# TechMate mobile

The Android and iOS apps start at the live HTTPS site specified by the single
host in `capacitor.config.json`. Keep that host under the project's control:
it is trusted by both WebViews. Never use a wildcard or a deployment preview.
The installed app ID remains `app.techmate.offline` for compatibility.

Login, account data, Mate+ permissions and server routes use the website's
Firebase and Next.js configuration. App and browser sessions are separate.
PayPal checkout opens in the system browser; sign in there with the same account.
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

- Android: use JDK 21 and Android SDK 35. In `mobile/android`, run
  `gradlew.bat assembleDebug` on Windows or `bash gradlew assembleDebug` on Unix.
  The APK is at `app/build/outputs/apk/debug/app-debug.apk`.
- iOS: use macOS with Xcode 16+ and Swift Package Manager. Run
  `npm --prefix mobile run ios` for `mobile/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`.
  For physical devices, open `mobile/ios/App/App.xcodeproj`, select your Apple
  team, verify the bundle ID and signing profile, then build for your device.

The **TechMate mobile builds** workflow builds the Android debug APK, iOS
Simulator bundle and an unsigned IPA. Physical iPhones require signing and
provisioning. Manual runs only upload workflow artifacts. Pushing a `mobile-v*`
tag publishes a GitHub prerelease with all three packages and SHA-256 checksums.
