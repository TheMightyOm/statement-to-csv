#!/bin/sh
# Print every cert9 HTML probe to PDF with headless Chrome.
cd "$(dirname "$0")"
for f in c*.html; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="pdf/${f%.html}.pdf" "file://$PWD/$f" >/dev/null 2>&1
done
ls pdf | wc -l
