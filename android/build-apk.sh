#!/usr/bin/env bash
# Compila dist/KikinJuega.apk sin Android Studio ni el SDK de Android.
# Requisitos: Java 11+ (javac, keytool), python3, curl, unzip, zip.
# Las herramientas (aapt2, dx, apksigner, android.jar) se descargan la primera
# vez en android/.tools/.
#
# Uso: android/build-apk.sh [versionCode] [versionName]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AND="$ROOT/android"
TOOLS="$AND/.tools"
BUILD="$AND/build"
OUT="$ROOT/dist/KikinJuega.apk"
VERSION_CODE="${1:-1}"
VERSION_NAME="${2:-1.0}"

KEYSTORE="$AND/kikinjuega.keystore"
KS_ALIAS="kikin"
KS_PASS="kikinjuega"

ANDROID_JAR_URL="https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar"
APKTOOL_URL="https://github.com/iBotPeaches/Apktool/releases/download/v2.10.0/apktool_2.10.0.jar"
DX_PATH="com/jakewharton/android/repackaged/dalvik-dx/11.0.0_r3/dalvik-dx-11.0.0_r3.jar"
SIGNER_URL="https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar"

fetch() {
  local dest="$1"; shift
  [ -s "$dest" ] && return 0
  for url in "$@"; do
    echo "Descargando $(basename "$dest")..."
    if curl -fsSL --retry 3 -o "$dest.part" "$url"; then
      mv "$dest.part" "$dest"
      return 0
    fi
  done
  echo "No se pudo descargar $(basename "$dest")" >&2
  exit 1
}

mkdir -p "$TOOLS"
fetch "$TOOLS/android.jar" "$ANDROID_JAR_URL"
fetch "$TOOLS/apktool.jar" "$APKTOOL_URL"
fetch "$TOOLS/dx.jar" \
  "https://maven-central.storage-download.googleapis.com/maven2/$DX_PATH" \
  "https://repo1.maven.org/maven2/$DX_PATH"
fetch "$TOOLS/uber-apk-signer.jar" "$SIGNER_URL"

# aapt2 viene precompilado dentro de apktool.jar.
case "$(uname -s)" in
  Linux) AAPT2_IN_JAR="prebuilt/linux/aapt2_64" ;;
  Darwin) AAPT2_IN_JAR="prebuilt/macosx/aapt2_64" ;;
  *) echo "Sistema no soportado: $(uname -s) (usa Linux, macOS o WSL)" >&2; exit 1 ;;
esac
AAPT2="$TOOLS/aapt2"
if [ ! -x "$AAPT2" ]; then
  unzip -o -q -j "$TOOLS/apktool.jar" "$AAPT2_IN_JAR" -d "$TOOLS"
  mv "$TOOLS/aapt2_64" "$AAPT2"
  chmod +x "$AAPT2"
fi

if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias "$KS_ALIAS" -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" -dname "CN=KikinJuega" 2>/dev/null
fi

echo "== Juego web"
python3 "$ROOT/tools/build_web.py"

rm -rf "$BUILD"
mkdir -p "$BUILD/assets" "$BUILD/classes" "$BUILD/signed"
cp "$ROOT/dist/kikinjuega.html" "$BUILD/assets/index.html"

echo "== Recursos (aapt2)"
"$AAPT2" compile --dir "$AND/res" -o "$BUILD/res.zip"
"$AAPT2" link -o "$BUILD/app-unsigned.apk" \
  -I "$TOOLS/android.jar" \
  --manifest "$AND/AndroidManifest.xml" \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -A "$BUILD/assets" \
  "$BUILD/res.zip"

echo "== Código (javac + dx)"
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 \
  -cp "$TOOLS/android.jar" -d "$BUILD/classes" \
  $(find "$AND/src" -name '*.java')
java -cp "$TOOLS/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=21 \
  --output="$BUILD/classes.dex" "$BUILD/classes"
(cd "$BUILD" && zip -q app-unsigned.apk classes.dex)

echo "== Firma (zipalign + v1/v2/v3)"
java -jar "$TOOLS/uber-apk-signer.jar" -a "$BUILD/app-unsigned.apk" -o "$BUILD/signed" \
  --ks "$KEYSTORE" --ksAlias "$KS_ALIAS" --ksPass "$KS_PASS" --ksKeyPass "$KS_PASS" >/dev/null
mkdir -p "$(dirname "$OUT")"
mv "$BUILD"/signed/*.apk "$OUT"
java -jar "$TOOLS/uber-apk-signer.jar" --onlyVerify -a "$OUT" | grep -E "VERIFY|Signature|success" || true

echo "OK -> ${OUT#$ROOT/} ($(( $(stat -c%s "$OUT" 2>/dev/null || stat -f%z "$OUT") / 1024 )) KB)"
