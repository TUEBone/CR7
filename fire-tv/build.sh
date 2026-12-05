#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${BUILD_TOOLS:?Android Build Tools directory}" "${ANDROID_JAR:?Android platform android.jar}" "${KEYSTORE:?Signing keystore}" "${KS_PASS:?Keystore password}"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir "$out/classes"
if [[ -n ${ECJ_JAR:-} ]]; then
 java -jar "$ECJ_JAR" -proc:none -source 1.8 -target 1.8 -classpath "$ANDROID_JAR" -d "$out/classes" src/de/tuebone/cr7tv/*.java
else
 javac -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$out/classes" src/de/tuebone/cr7tv/*.java
fi
"$BUILD_TOOLS/d8" --min-api 22 --lib "$ANDROID_JAR" --output "$out" "$out"/classes/de/tuebone/cr7tv/*.class
"$BUILD_TOOLS/aapt" package -f -M AndroidManifest.xml -S res -A assets -I "$ANDROID_JAR" -F "$out/unsigned.apk"
(cd "$out" && zip -q unsigned.apk classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$out/unsigned.apk" "$out/aligned.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --out CR7-Fire-TV.apk "$out/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose CR7-Fire-TV.apk
