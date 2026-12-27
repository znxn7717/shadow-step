# Installing Shadow Step on Android

## The short version

1. Copy `dist/shadow-step.apk` to your phone.
2. Tap it in your file manager → allow "install unknown apps" for that
   app if asked → install.
3. A **Google Play Protect** screen may appear:
   *"Play Protect hasn't seen an app from this developer before. It may be unsafe."*
   This is **normal for every sideloaded APK** — not a defect in this file.
   Choose **"Install anyway"** (or **"More details" → "Install anyway"** on some
   Android versions) to continue.

## Why the warning appears

Google Play Protect flags any APK that did not come from the Play Store and
whose signing certificate is unknown to Google. It cannot verify who published
the app, so it warns. This happens for hobby apps, company-internal builds and
open-source releases alike. The app itself is a 2 KB Java wrapper around a
single self-contained HTML file — you can read all of its code in this
repository (`android/app/src/` and `src/`).

The APK is signed with all three modern Android signature schemes
(v1 JAR + v2 + v3) and verifies cleanly:

```
apksigner verify --verbose dist/shadow-step.apk
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme (APK Signature Scheme v3): true
```

Strong, correct signing does **not** remove the warning — Play Protect's
message is about *developer identity*, not about file integrity. There are
only two ways for a sideloaded app to stop triggering it:

- **Publish on Google Play** (one-time $25 fee; Play Store then vouches for
  the developer account and the warning disappears), or
- **"More details" → "Install anyway" (anyway)"** on the first install, and
  let Play Protect learn the certificate: it typically scans the app, then
  remembers it and does not warn again for updates signed with the same key.

So if you plan to keep updating the app on your device, install it once with
"Install anyway"; later versions signed with the same keystore
(`android/keystore/shadowstep.keystore`) will update in place quietly.

## Updating an existing install

Keep using the **same keystore** for every build. The build script reuses
`android/keystore/shadowstep.keystore` automatically; if you lose it, the new
APK will refuse to install over the old app until you uninstall first
(losing saved best times). Back the keystore up — its pass is `shadowstep`,
override with `SHADOWSTEP_KS` / `SHADOWSTEP_KS_PASS`.

## Alternative: no install at all

The entire game is one HTML file. If sideloading is not your thing:

- copy `dist/shadow-step.html` to the phone and open it in Chrome, or
- host it anywhere (GitHub Pages, any static host) — it is fully offline
  and has no server dependency.

The APK exists only for the proper full-screen experience, the launcher icon
and the adaptive-icon treatment on Android 8+.
