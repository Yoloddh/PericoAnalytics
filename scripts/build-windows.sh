#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${API_ORIGIN:?Set deployed HTTPS origin}" "${ELECTRON_RUNTIME:?Set extracted Electron 45.6.1 Windows x64 folder}"
[[ "$API_ORIGIN" =~ ^https://[a-zA-Z0-9.-]+$ ]] || exit 2
mkdir -p release
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R "$ELECTRON_RUNTIME/." "$work/"
mv "$work/electron.exe" "$work/PericoAnalytics.exe"
rm -f "$work/resources/default_app.asar"
mkdir -p "$work/resources/app"
cp desktop/{main.cjs,package.json,icon.ico} "$work/resources/app/"
cp -R bundle/client "$work/resources/app/client"
printf '%s\n' "$API_ORIGIN" > "$work/resources/app/origin.txt"
"${MAKENSIS:-makensis}" -V2 "-DELECTRON_DIR=$work" "-DOUTPUT_FILE=$PWD/release/PericoAnalytics-Windows-x64.exe" desktop/installer.nsi
