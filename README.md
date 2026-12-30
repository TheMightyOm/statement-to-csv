# Statement to CSV

Convert text-based PDF bank and credit card statements to CSV, entirely in your browser.

**Use it:** https://themightyom.github.io/statement-to-csv/

- Your file never leaves your computer. There is no server, no upload, no analytics, and the page's security policy blocks connections to other sites.
- When the statement prints a running balance, each row is checked against it, and the total is checked against the opening and closing balances. Rows that don't match, and table lines that couldn't be read, are shown so you can fix them before importing. Lines that read like totals or balances are left out; if leaving them out is what makes the total disagree, they are named.
- The year used for dates without a year comes from the statement period and can be changed; ambiguous US/UK date order is flagged with a switch.
- Exports for Excel and Google Sheets, separate debit and credit columns, QuickBooks Online (3-column bank upload) and Xero.
- Handles separate debit/credit columns or one signed amount column; negatives as -12.00, (12.00), 12.00- or 12.00 DR, and statements that mark only credits with CR; US and UK dates; dates without a year and statements that cross New Year; wrapped descriptions; multi-page statements; newest-first ordering; balances printed only once a day; password-protected PDFs.

## Limits

Doesn't work with (the page lists these too, plus a note on QuickBooks Desktop):

- Scanned paper statements or photos. These have no text to read.
- Statements that show money out only by colour, with no minus sign or column.
- Amounts written without decimals (for example yen), or with apostrophes as thousands separators.
- Deposits and withdrawals printed as two tables side by side, and side-by-side "checks paid" grids.
- Wallet and payment-app exports with gross, fee and net columns.
- Amount columns printed to the left of the description, and brokerage or investment statements.
- Statements that mix several currencies in one table.
- Combined statements that list several accounts (for example checking and savings): their rows are merged into one file, and the check usually says Check needed. If a bank statement also prints a credit card's summary box and the card question appears, choose "It's not a card statement".
- Layouts with the date column printed after the amounts (some Canadian banks) are read, but unusual ones may lose rows; the check will flag it.
- Long descriptions that wrap over several lines in some Indian bank layouts may be split between rows; amounts and balances are still checked, but read the descriptions before importing.
- Some credit card layouts that print every amount as positive: refunds may get the charge sign, and the verdict will say Check needed or Not verified, so check refunds by hand.
- Card statements with a rewards column beside the amount, such as Apple Card's Daily Cash: the check usually says Check needed.
- Loan statements with separate principal and interest columns.
- Online statements that group rows under day headings instead of printing a date on each row (the page says no table was found).
- Card statements whose transaction list has no column heading row (the page says no table was found).
- Statements in languages other than English (not tested yet).

- Every result carries a verdict: Verified (the amounts agree with the running balance, or with the opening and closing balances or money-in/out totals printed on the statement, or with opening and closing balances you type; descriptions aren't checked), Partly verified (some rows can't be checked because the opening or closing balance wasn't found), Check needed (something disagrees, or a table line that matters to the total couldn't be read; lines that weren't read are listed either way), or Not verified (nothing printed to check against).

The tool was built and tested against more than 550 synthetic statements that mimic common layouts (everything under `tests/`: `fixtures`, the `adversarial` sets and one probe folder per review round, not counting near-duplicate copies, scans and deliberately broken files), written partly by separate tester agents working from their own knowledge of statement layouts. Real statements vary. If one doesn't convert, please [describe the layout](https://github.com/TheMightyOm/statement-to-csv/issues/new?template=layout-request.yml), without attaching the statement or any personal details.

## Run it locally

```
npm install
npm test          # unit tests and fixture tests
npm run build     # copies the scripts in src/ into docs/
python3 -m http.server 8765 --directory docs
```

## How it works

`docs/vendor` holds Mozilla's [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0), which extracts positioned text. `src/parse.js` groups text into lines, finds the transaction table header, assigns amounts to columns by position, infers years and signs, and checks running balances.

## License

MIT. This is a conversion tool, not accounting or tax advice. Check totals against your statement before importing.
