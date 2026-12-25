#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out="$PWD/dist"
mkdir -p "$out"
temp="$(mktemp -d)"
trap 'rm -rf -- "$temp"' EXIT
mkdir "$temp/build"
cp -r source packaging/{win,template,*.py} "$temp/build/"
cd "$temp/build"
(cd win && python3 simulate.py && python3 make.py)
python3 sign.py
python3 check.py
openssl smime -verify -binary -inform DER -in signature.der -content content.der -noverify -out /dev/null
openssl dgst -sha256 -verify pub.pem -signature signature.bin attributes.der
node source/make-preview.cjs "$out/CodexGlass-Preview-0.1.9.html"
cp ../CodexGlass-Setup-0.1.9-x64.msi "$out/"
cd "$out"
sha256sum CodexGlass-Preview-0.1.9.html CodexGlass-Setup-0.1.9-x64.msi > SHA256SUMS.txt
