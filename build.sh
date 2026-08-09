#!/bin/sh
# Zet de gedeelde bron in dist/chrome en dist/firefox, elk met het juiste
# manifest. Beide mappen zijn direct laadbaar als uitgepakte extensie.
#
#   ./build.sh            bouwt beide varianten
#   ./build.sh --zip      maakt er ook zips van (Web Store / AMO-inzending)
#   ./build.sh --crx      ondertekent de Chrome-variant tot een .crx
#
# Vlaggen zijn te combineren. De ondertekensleutel komt in key/chrome.pem en
# bepaalt het extensie-ID; bewaar hem, dan houdt de extensie hetzelfde ID.

set -eu

cd "$(dirname "$0")"

NAAM="pricewatch-zonder-refurbished"

zip_gevraagd=0
crx_gevraagd=0
for arg in "$@"; do
  case "$arg" in
    --zip) zip_gevraagd=1 ;;
    --crx) crx_gevraagd=1 ;;
    *) echo "onbekende optie: $arg" >&2; exit 1 ;;
  esac
done

rm -rf dist

for target in chrome firefox; do
  out="dist/$target"
  mkdir -p "$out"
  cp -R src icons "$out/"
  cp "manifest.$target.json" "$out/manifest.json"
  echo "gebouwd: $out"
done

if [ "$zip_gevraagd" = 1 ]; then
  command -v zip >/dev/null || { echo "zip is niet geïnstalleerd" >&2; exit 1; }
  for target in chrome firefox; do
    (cd "dist/$target" && zip -qr "../$NAAM-$target.zip" .)
    echo "gebouwd: dist/$NAAM-$target.zip"
  done
fi

if [ "$crx_gevraagd" = 1 ]; then
  browser=""
  for kandidaat in chromium-browser chromium google-chrome google-chrome-stable; do
    if command -v "$kandidaat" >/dev/null; then browser="$kandidaat"; break; fi
  done
  [ -n "$browser" ] || { echo "geen chromium/chrome gevonden om mee te packen" >&2; exit 1; }

  mkdir -p key
  if [ -f key/chrome.pem ]; then
    "$browser" --pack-extension=dist/chrome --pack-extension-key=key/chrome.pem >/dev/null 2>&1
  else
    "$browser" --pack-extension=dist/chrome >/dev/null 2>&1
    mv dist/chrome.pem key/chrome.pem
    chmod 600 key/chrome.pem
    echo "nieuwe sleutel aangemaakt: key/chrome.pem (bewaren — bepaalt het extensie-ID)"
  fi

  mv dist/chrome.crx "dist/$NAAM.crx"
  echo "gebouwd: dist/$NAAM.crx  (met $browser)"

  if command -v openssl >/dev/null && command -v python3 >/dev/null; then
    openssl rsa -in key/chrome.pem -pubout -outform DER 2>/dev/null | python3 -c '
import hashlib, sys
h = hashlib.sha256(sys.stdin.buffer.read()).hexdigest()[:32]
print("extensie-ID:", "".join(chr(ord("a") + int(c, 16)) for c in h))'
  fi
fi
