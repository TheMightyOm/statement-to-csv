# Statement to CSV

Convert text-based PDF bank and credit card statements to CSV, entirely in your browser.

**Use it:** https://themightyom.github.io/statement-to-csv/

- Your file never leaves your computer. There is no server, no upload, no analytics, and the page's security policy blocks connections to other sites.
- When the statement prints a running balance, each row is checked against it, and the total is checked against the opening and closing balances. Rows that don't match, and table lines that couldn't be read, are shown so you can fix them before importing.
- The year used for dates without a year comes from the statement period and can be changed; ambiguous US/UK date order is flagged with a switch.
- Exports for Excel and Google Sheets, separate debit and credit columns, QuickBooks Online (3-column bank upload) and Xero.
- Handles separate debit/credit columns or one signed amount column; negatives as -12.00, (12.00), 12.00- or 12.00 DR, and statements that mark only credits with CR; US and UK dates; dates without a year and statements that cross New Year; wrapped descriptions; multi-page statements; newest-first ordering; balances printed only once a day; password-protected PDFs.

## Limits

- Scanned or photographed statements have no text layer and are not supported.
- Side-by-side "checks paid" grids are not read.
- Only English-language statements have been tested.

The tool was built and tested against synthetic statements that mimic common layouts (see `tests/fixtures`). Real statements vary. If one doesn't convert, please [describe the layout](https://github.com/TheMightyOm/statement-to-csv/issues/new?template=layout-request.yml), without attaching the statement or any personal details.

## Run it locally

```
npm install
npm test          # unit tests and fixture tests
npm run build     # copies src/parse.js into docs/
python3 -m http.server 8765 --directory docs
```

## How it works

`docs/vendor` holds Mozilla's [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0), which extracts positioned text. `src/parse.js` groups text into lines, finds the transaction table header, assigns amounts to columns by position, infers years and signs, and checks running balances.

## License

MIT. This is a conversion tool, not accounting or tax advice. Check totals against your statement before importing.
