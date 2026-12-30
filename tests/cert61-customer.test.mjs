// Round 61 customer: repeated summary tables aren't rows, euro and pound sections are named, "until" is a period, and the optional Account column.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement, toCSV } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async f => { const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }) }; };
const two = await read('./cert55-tech/out/eu-app-account-euro-and-pound-tables-with-a-balance-summary-each.pdf');
assert.deepEqual(two.r.txns.map(t => t.amount), [-22.4, -100, 60, 86.4, -7.85]); assert.match(two.v.text, /accounts in EUR and GBP/);
const berlin = await read('./cert58-tech/out/eu-berlin-app-bank-english-booking-date-value-date-line-under-each-row-euro-suffix.pdf');
assert.equal(berlin.r.outOfPeriod, 0); assert.equal(berlin.v.kind, 'good');
const rows = [{ date: '2026-11-03', description: 'Rent', amount: -5, balance: 10, ref: '' }];
assert.equal(toCSV(rows), 'Date,Description,Amount,Balance\r\n2026-11-03,Rent,-5.00,10.00\r\n');
assert.equal(toCSV(rows, 'standard', 'ISO', ' Savings, EUR '), 'Date,Description,Amount,Balance,Account\r\n2026-11-03,Rent,-5.00,10.00,"Savings, EUR"\r\n');
assert.match(toCSV(rows, 'split', 'ISO', '=1+1'), /Account\r\n.*'=1\+1/);
for (const f of ['quickbooks', 'xero']) assert.equal(toCSV(rows, f, 'DMY', 'X'), toCSV(rows, f, 'DMY'));
console.log('9 round-61 customer checks passed');
