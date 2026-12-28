#!/bin/sh
# Regenerate the PDF probes: node make-html.mjs, then print each HTML file with headless Chrome.
cd "$(dirname "$0")" && node make-html.mjs && for f in pdf/src/*.html; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="pdf/$(basename "$f" .html).pdf" "file://$PWD/$f" 2>/dev/null
done
