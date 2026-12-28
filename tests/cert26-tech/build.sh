#!/bin/sh
# Print every HTML statement in this folder to PDF with headless Chrome.
cd "$(dirname "$0")"
for f in S*.html; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="${f%.html}.pdf" "file://$PWD/$f" >/dev/null 2>&1
done
ls S*.pdf | wc -l
