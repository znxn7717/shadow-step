#!/bin/bash
# Fetch the minimal Android build toolchain (no full SDK / Gradle needed).
# Downloads into tools/ at the repo root. Requires curl + unzip + java (keytool for signing).
set -e
cd "$(dirname "$0")/.."
mkdir -p tools/build-tools/34.0.0 tools/platforms/android-34 tmp_dl

# --- Eclipse Compiler (ECJ): turns MainActivity.java into .class files ---
[ -f tools/ecj.jar ] || {
  echo "== ecj.jar =="
  curl -fL --retry 3 -o tools/ecj.jar \
    "https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.33.0/ecj-3.33.0.jar"
}

# --- Android build-tools 34.0.0 (aapt2, d8, zipalign, apksigner) ---
if [ ! -f tools/build-tools/34.0.0/aapt2 ]; then
  echo "== build-tools 34.0.0 =="
  curl -fL --retry 3 -o tmp_dl/bt.zip \
    "https://dl.google.com/android/repository/build-tools_r34-linux.zip"
  unzip -q tmp_dl/bt.zip -d tmp_dl
  mv tmp_dl/android-14/* tools/build-tools/34.0.0/
fi

# --- Android platform jar (compile target) ---
if [ ! -f tools/platforms/android-34/android.jar ]; then
  echo "== platform android-34 =="
  curl -fL --retry 3 -o tmp_dl/plat.zip \
    "https://dl.google.com/android/repository/platform-34-ext7_r03.zip"
  unzip -q tmp_dl/plat.zip -d tmp_dl
  mkdir -p tools/platforms/android-34
  cp tmp_dl/android-14/android.jar tools/platforms/android-34/android.jar
fi

rm -rf tmp_dl
echo ""
echo "OK. Toolchain layout:"
find tools -maxdepth 3 -name "aapt2" -o -maxdepth 3 -name "d8" -o -maxdepth 3 -name "ecj.jar" -o -maxdepth 3 -name "android.jar" -o -maxdepth 3 -name "apksigner" -o -maxdepth 3 -name "zipalign"
echo ""
echo "Now run: scripts/build_apk.sh"
