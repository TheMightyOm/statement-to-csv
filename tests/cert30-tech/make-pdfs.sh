#!/bin/sh
# Prints every pdf/*.html to pdf/*.pdf with headless Chrome.
cd "$(dirname "$0")" && node make-html.mjs
for f in pdf/*.html; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="$PWD/${f%.html}.pdf" "file://$PWD/$f" 2>/dev/null
done
ls pdf/*.pdf
