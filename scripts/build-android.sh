#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${API_ORIGIN:?Set the deployed HTTPS origin}" "${ANDROID_JAR:?Set Android API 35 android.jar}" "${BUILD_TOOLS:?Set Android build-tools 35 path}" "${KEYSTORE:?Set release keystore path}" "${SIGN_PASS_FILE:?Set path to the signing password file}"
[[ "$API_ORIGIN" =~ ^https://[a-zA-Z0-9.-]+$ ]] || exit 2
mkdir -p release
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{classes,dex,assets}
cp -R bundle/client "$work/assets/client"
printf '%s\n' "$API_ORIGIN" > "$work/assets/origin.txt"
"$BUILD_TOOLS/aapt2" compile --dir android/res -o "$work/resources.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A "$work/assets" -o "$work/app.apk" "$work/resources.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d "$work/classes" android/src/mx/perico/analytics/MainActivity.java
mapfile -t classes < <(find "$work/classes" -name '*.class')
java -cp "$BUILD_TOOLS/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 28 --lib "$ANDROID_JAR" --output "$work/dex" "${classes[@]}"
(cd "$work/dex" && zip -q -0 "$work/app.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$work/app.apk" "$work/aligned.apk"
java -jar "$BUILD_TOOLS/lib/apksigner.jar" sign --ks "$KEYSTORE" --ks-key-alias perico --ks-pass "file:$SIGN_PASS_FILE" --out release/PericoAnalytics-Android.apk "$work/aligned.apk"
java -jar "$BUILD_TOOLS/lib/apksigner.jar" verify --verbose release/PericoAnalytics-Android.apk
"$BUILD_TOOLS/aapt" dump badging release/PericoAnalytics-Android.apk | sed -n "1,10p"
