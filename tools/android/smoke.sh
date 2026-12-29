#!/usr/bin/env bash
# Installs the release build on the emulator, opens it and checks that it draws and does not crash.
set -u; PKG=$1; OUT=out/emulator; mkdir -p $OUT
adb shell settings put global hide_error_dialogs 1
adb install -r test.apk || exit 1
adb logcat -c; adb shell am start -W -n $PKG/.MainActivity; sleep 25
adb exec-out screencap -p > $OUT/1-start.png
bash tools/android/steps.sh $PKG $OUT || true
adb logcat -d > $OUT/log.txt
[ ! -s $OUT/not-found.txt ] || FAIL=1
adb shell pidof $PKG > /dev/null || { echo "App is not running"; tail -80 $OUT/log.txt; exit 1; }
if grep -E "FATAL EXCEPTION|E/Capacitor(/Console)?:|Capacitor/Console.*(Uncaught|SyntaxError)" $OUT/log.txt; then echo "Errors in the log"; exit 1; fi
adb shell dumpsys package $PKG | grep -E "permission\.|versionName|targetSdk" | sort -u > $OUT/package.txt; cat $OUT/package.txt
grep -E "Capacitor|chromium|$PKG" $OUT/log.txt | tail -200 > $OUT/log-short.txt; rm $OUT/log.txt

[ -z "${FAIL:-}" ] || { echo "Some taps did not find their button:"; cat $OUT/not-found.txt; exit 1; }
