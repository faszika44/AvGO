#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -x ./gradlew ]]; then
  if ! command -v gradle >/dev/null 2>&1; then
    echo "Gradle 9.5.0 is required once to generate the Gradle wrapper." >&2
    exit 1
  fi
  gradle wrapper --gradle-version 9.5.0 --distribution-type bin
fi
./gradlew :app:assembleDebug
echo "APK: app/build/outputs/apk/debug/app-debug.apk"
