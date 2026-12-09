#!/bin/sh
set -e
cd "$(dirname "$0")/.."
rm -rf dist
EXPO_NO_TELEMETRY=1 CI=1 npx expo export --platform web
node scripts/postexport.mjs dist
