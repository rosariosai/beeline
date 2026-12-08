---
source: claude
date: 2026-12-08
updated: 2026-12-08
status: active
type: reference
summary: How the Beeline Android app is built (Capacitor around the web build), signed and released; what differs from the extension; what is not tested yet.
tags: [beeline, android, capacitor, release]
---
# Beeline for Android

The Android app is the phone web app (`npm run build:web`, the PWA) wrapped with [Capacitor](https://capacitorjs.com). Same code, same dashboard; bookmarks live in the app's own private storage on the phone. App id: `io.github.rosariosai.beeline`. Android 8 (API 26) or newer. No iPhone version.

## What differs from the extension
- Hold a tile (350 ms, short vibration) and release without moving: its menu opens. Keep holding and move: reorder. Tap: open the link. The ⋯ buttons are hidden on touch screens (still there for screen readers).
- No service worker and no Install card (the app is already installed); `IS_NATIVE` in `src/browser/api.ts` is true only inside the Android app.
- Backups and exports are written to the cache and handed to the Android share sheet (`@capacitor/filesystem`, `@capacitor/share`), because browser-style downloads do not work in a WebView.
- Browser-only features (browser bookmark import, sync file, built-in browser links, Phone page) are hidden, as in the web app.

## Build
Needs Node 20+, JDK 21 (Capacitor 9) and the Android SDK (platform 37, build tools 36).

    npm install
    npm run android:apk    # android/app/build/outputs/apk/release/app-release.apk
    npm run android:aab    # android/app/build/outputs/bundle/release/app-release.aab (for Google Play)

On Windows set `JAVA_HOME` to the JDK 21 folder first. `android/local.properties` (git-ignored) must point `sdk.dir` to the SDK. The version comes from `package.json`: `2.9.0` gives versionCode `20900`.

## Signing
Release builds are signed when `android/keystore.properties` exists (git-ignored): `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Without it the build is unsigned. Keep the keystore outside the repository and back it up; never commit it. For Google Play use Play App Signing, so this key is only the upload key and can be reset by Google if lost.

## Release steps
1. Bump `version` in `package.json`, add a row to `docs/CHANGELOG.md`.
2. `npm run typecheck && npm test`, then `npm run android:apk` and `npm run android:aab`.
3. Install the APK on a real phone: `adb install -r app-release.apk` (on Xiaomi phones turn on *Install via USB* in Developer options).
4. GitHub release tagged `android-vX.Y.Z` with the APK attached.
5. Google Play: upload the `.aab` in the Play Console (see [PLAY-STORE.md](PLAY-STORE.md)).

## Checked and not checked
Checked: typecheck, unit tests, signed release build, Android 17 emulator, a physical Android phone (opens, import of a backup, long-press menu).
Not checked yet: backup export through the share sheet, adding an icon from an image address inside the app (the WebView may block the download), Play Store review.
