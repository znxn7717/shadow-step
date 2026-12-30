#!/bin/bash
# APK without Gradle: ECJ -> d8 -> aapt2 -> zipalign -> apksigner.
# Toolchain: scripts/fetch_android_tools.sh once, or set ANDROID_TOOLS.
# Keystore: android/keystore/shadowstep.keystore is COMMITTED on purpose —
# every build signs with the same key, so any new APK installs over any
# previous one like an update. Do NOT delete or regenerate it.
# Override: SHADOWSTEP_KS / SHADOWSTEP_KS_PASS.
# PRIVATE=1 packages the private edition instead (dist/shadow-step-private.apk, built by build.sh with
# the series 2 level data embedded, so every stage plays without the server).
set -e
cd "$(dirname "$0")/.."

PRIVATE="${PRIVATE:-}"
HTML="shadow-step${PRIVATE:+-private}.html"
APK="shadow-step${PRIVATE:+-private}.apk"

TOOLS="${ANDROID_TOOLS:-tools}"
BT="$TOOLS/build-tools/34.0.0"
PLAT="$TOOLS/platforms/android-34/android.jar"
ECJ="$TOOLS/ecj.jar"
OUT=build
APP=android/app
DL="${1:-dist}"

for f in "$BT/d8" "$BT/aapt2" "$BT/zipalign" "$BT/apksigner" "$PLAT" "$ECJ"; do
  [ -f "$f" ] || { echo "MISSING: $f — run scripts/fetch_android_tools.sh or set ANDROID_TOOLS"; exit 1; }
done

# fresh web build is part of the APK asset
bash scripts/build.sh >/dev/null
mkdir -p "$DL" "$APP/assets" android/keystore "$OUT/classes" "$OUT/dex"
cp "$DL/$HTML" "$APP/assets/index.html"

echo "== 1/6 compile (ECJ) =="
java -jar "$ECJ" -source 8 -target 8 \
  -bootclasspath "$PLAT" -classpath "$PLAT" \
  -d "$OUT/classes" \
  "$APP/src/com/zai/shadowstep/MainActivity.java" 2>&1 | grep -v "^$" | head -5 || true
[ -f "$OUT/classes/com/zai/shadowstep/MainActivity.class" ] || { echo "COMPILE FAILED"; exit 1; }
echo "   classes OK"

echo "== 2/6 dex (d8) =="
"$BT/d8" --release --min-api 21 --lib "$PLAT" \
  --output "$OUT/dex" "$OUT/classes"/com/zai/shadowstep/*.class 2>&1 | head -3 || true
[ -f "$OUT/dex/classes.dex" ] || { echo "DEX FAILED"; exit 1; }
echo "   classes.dex OK ($(du -h "$OUT/dex/classes.dex" | cut -f1))"

echo "== 3/6 package resources (aapt2) =="
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" \
  -I "$PLAT" \
  --manifest "$APP/AndroidManifest.xml" \
  --version-code "$(grep -o 'versionCode="[0-9]*"' "$APP/AndroidManifest.xml" | grep -o '[0-9]*')" \
  --version-name "$(grep -o 'versionName="[0-9.]*"' "$APP/AndroidManifest.xml" | grep -o '"[0-9.]*"' | tr -d '"')" \
  -A "$APP/assets" \
  "$OUT/res.zip" --auto-add-overlay
[ -f "$OUT/unsigned.apk" ] || { echo "AAPT2 FAILED"; exit 1; }
echo "   unsigned base OK ($(du -h "$OUT/unsigned.apk" | cut -f1))"

echo "== 4/6 add classes.dex =="
cp "$OUT/dex/classes.dex" "$OUT/classes.dex"
( cd "$OUT" && zip -q unsigned.apk classes.dex )
echo "   dex added"

echo "== 5/6 zipalign =="
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
echo "   aligned"

echo "== 6/6 sign (v1+v2+v3) =="
KS="${SHADOWSTEP_KS:-android/keystore/shadowstep.keystore}"
KSPASS="${SHADOWSTEP_KS_PASS:-shadowstep}"
if [ ! -f "$KS" ]; then
  echo "   creating new keystore at $KS (keep it for future updates!)"
  keytool -genkeypair -keystore "$KS" -storepass "$KSPASS" -keypass "$KSPASS" \
    -alias shadowstep -keyalg RSA -keysize 2048 -validity 10950 \
    -dname "CN=Shadow Step, OU=Games, O=ZAI, L=Tehran, C=IR" >/dev/null 2>&1
fi
# v1 for old installers, v2+v3 full-file signatures for modern Android.
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KSPASS" --key-pass "pass:$KSPASS" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$OUT/ShadowStep.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --print-certs "$OUT/ShadowStep.apk" | head -3
cp "$OUT/ShadowStep.apk" "$DL/$APK"
echo ""
echo "DONE: $DL/$APK ($(du -h "$DL/$APK" | cut -f1))"
echo "Note: first install of any sideloaded APK triggers a Google Play Protect"
echo "'unknown developer' warning — normal for every sideloaded APK (see README)."
