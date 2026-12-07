#!/bin/sh
# Builds dist/glowup-<version>.zip for the Chrome Web Store (only the files the extension needs).
set -eu
cd "$(dirname "$0")/.."
VERSION=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
OUT="dist/glowup-$VERSION.zip"
mkdir -p dist
rm -f "$OUT"
zip -qr "$OUT" manifest.json background.js src icons -x '*.DS_Store'
echo "built $OUT"
unzip -l "$OUT"
