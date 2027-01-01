# Taps through the first screens of Okoshko by their position in the page (the emulator is 1080x2400, 420 dpi).
PKG=$1; OUT=$2; W=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); echo "screen $W"
adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > $OUT/ui.xml
# The emulator's own "isn't responding" window can cover the app: press Wait.
calm() { for k in 1 2 3; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | grep -q "responding" || return 0; adb shell input tap $(adb exec-out cat /sdcard/u.xml | python3 tools/android/find.py "Wait|Close app"); sleep 4; done; }
calm
tap() {
  for try in 1 2 3; do
    [ $try = 1 ] || calm
    adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
    if P=$(adb exec-out cat /sdcard/u.xml | python3 tools/android/find.py "$1"); then adb shell input tap $P; sleep 2; return; fi
    sleep 2
  done
  echo "NOT FOUND: $1"; echo "$1" >> $OUT/not-found.txt; adb exec-out cat /sdcard/u.xml > $OUT/ui-missing.xml
}
for t in "$(cat tools/android/taps.txt)"; do while IFS= read -r line <&3; do case "$line" in shot:*) adb exec-out screencap -p > $OUT/${line#shot:}.png;; type:*) adb shell input text "${line#type:}"; sleep 1;; key:*) adb shell input keyevent ${line#key:}; sleep 2;; wait:*) sleep ${line#wait:};; sideways) adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4;; upright) adb shell settings put system user_rotation 0; sleep 3;; share:*) adb shell "am start -W -n $PKG/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '${line#share:}'"; sleep 4;; restart) sleep 1; adb shell am force-stop $PKG; adb shell am start -W -n $PKG/.MainActivity; sleep 8;; alarms) adb shell dumpsys alarm | grep -A4 $PKG > $OUT/alarms.txt; wc -l $OUT/alarms.txt;; ?*) tap "$line";; esac; done 3< tools/android/taps.txt; done
