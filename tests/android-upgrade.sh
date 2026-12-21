#!/usr/bin/env bash
set -euo pipefail

package=com.freevibeclickers.game
version_code() {
  adb shell dumpsys package "$package" | sed -n 's/.*versionCode=\([0-9]*\).*/\1/p' | head -n 1
}

# A fresh emulator puts Android's first-use fullscreen tutorial over the HUD.
adb shell settings put secure immersive_mode_confirmations confirmed
adb install "$RUNNER_TEMP/previous/app-debug.apk"
before=$(version_code)
adb shell run-as "$package" mkdir -p files
adb shell run-as "$package" touch files/upgrade-probe
node tests/browser/android-webview.mjs before
adb install -r "$RUNNER_TEMP/phone/app-debug.apk"
after=$(version_code)
test "$after" -gt "$before"
adb shell run-as "$package" ls files/upgrade-probe
node tests/browser/android-webview.mjs "$after"
echo "Verified Android update from versionCode $before to $after with app data retained."
