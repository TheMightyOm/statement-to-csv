#!/bin/zsh
# Prints every html/*.html to pdf/*.pdf with headless Chrome.
cd "${0:A:h}"; mkdir -p pdf
for f in html/*.html; do
  n=${f:t:r}
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --print-to-pdf="$PWD/pdf/$n.pdf" "file://$PWD/$f" >/dev/null 2>&1
done
ls pdf | wc -l
