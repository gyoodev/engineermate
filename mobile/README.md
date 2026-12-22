# TechMate offline

The Capacitor projects bundle a Vite entry point that reuses the site's React
calculators, Tailwind styles and translations. The offline catalog is an explicit
list in `main.tsx`, limited to default free plans. It does not read live Firestore
overrides. Review the list before distributing each build. Online services and
Mate+ are excluded. The app ID is `app.techmate.offline`.

From the repository root with Node 22:

```sh
npm ci
npm ci --prefix mobile
npm run mobile:sync
```

Re-run sync after changing the web code. Use `npm run mobile:build` to create
just `mobile/dist` for browser testing.

- Android: use JDK 21 and Android SDK 35. In `mobile/android`, run
  `gradlew.bat assembleDebug` on Windows or `bash gradlew assembleDebug` on Unix.
  The APK is at `app/build/outputs/apk/debug/app-debug.apk`.
- iOS: use macOS with Xcode 16+ and Swift Package Manager. Run
  `npm --prefix mobile run ios` for `mobile/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`.
  For physical devices, open `mobile/ios/App/App.xcodeproj`, select your Apple
  team, verify the bundle ID and signing profile, then build for your device.

The **TechMate offline builds** workflow builds the Android debug APK, iOS
Simulator bundle and an unsigned IPA. Physical iPhones require signing and
provisioning. Manual runs only upload workflow artifacts. Pushing a `mobile-v*`
tag publishes a GitHub prerelease with all three packages and SHA-256 checksums.
