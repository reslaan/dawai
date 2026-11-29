#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
JAR=/home/claude/dl/android-34.jar
# the web app is built from ../src first, so the APK always carries the current sources
if [ -f ../src/build.mjs ]; then (cd .. && node src/build.mjs); fi
rm -rf build && mkdir -p build/gen build/obj build/apk
# the manifest has no ids or versions; add them from version.properties
prop() { grep -E "^$1=" version.properties | cut -d= -f2-; }
APPID=$(prop applicationId); VCODE=$(prop versionCode); VNAME=$(prop versionName); MINSDK=$(prop minSdk); TSDK=$(prop targetSdk)
python3 - "$APPID" "$VCODE" "$VNAME" "$MINSDK" "$TSDK" <<'PY'
import sys
a,c,n,mi,t=sys.argv[1:]
s=open('AndroidManifest.xml',encoding='utf-8').read().replace('${applicationId}',a)
s=s.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android">',
  f'<manifest xmlns:android="http://schemas.android.com/apk/res/android"\n    package="com.medtracker.app"\n    android:versionCode="{c}"\n    android:versionName="{n}">\n    <uses-sdk android:minSdkVersion="{mi}" android:targetSdkVersion="{t}" />',1)
open('build/AndroidManifest.xml','w',encoding='utf-8').write(s)
PY
MANI=build/AndroidManifest.xml
rm -rf assets && mkdir -p assets && cp -r ../www/* assets/ && cp -r ../ocr assets/ocr && cp ../legacy.html assets/legacy.html
aapt package -f -m -J build/gen -M $MANI -S res -I $JAR
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -classpath $JAR -d build/obj $(find src build/gen -name '*.java') 2>&1 | { grep -v "warning: \[options\]" || true; }
ls build/obj/com/medtracker/app/MainActivity.class >/dev/null
dalvik-exchange --dex --min-sdk-version=24 --output=build/apk/classes.dex build/obj
aapt package -f -M $MANI -S res -A assets -I $JAR --rename-manifest-package "$APPID" -F build/unsigned.apk
(cd build/apk && aapt add ../unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk
# signing: DAWAI_KS / DAWAI_KS_ALIAS / DAWAI_KS_PASS, or sideload.properties next to this script
# (ks=, alias=, pass=; not in git). A missing key is an error: a new key would stop the installed app from updating.
sl() { [ -f sideload.properties ] && grep -E "^$1=" sideload.properties | cut -d= -f2- || true; }
KS=${DAWAI_KS:-$(sl ks)}; KS=${KS:-release.keystore}; KS_ALIAS=${DAWAI_KS_ALIAS:-$(sl alias)}; export KS_PASS=${DAWAI_KS_PASS:-$(sl pass)}
[ -n "$KS_PASS" ] || { echo "Signing password missing: set DAWAI_KS_PASS or android/sideload.properties" >&2; exit 1; }
[ -f "$KS" ] || { echo "Signing key not found: $KS" >&2; exit 1; }
apksigner sign --ks "$KS" --ks-key-alias "$KS_ALIAS" --ks-pass env:KS_PASS --key-pass env:KS_PASS --out build/meds.apk build/aligned.apk
apksigner verify build/meds.apk
ls -la build/meds.apk
