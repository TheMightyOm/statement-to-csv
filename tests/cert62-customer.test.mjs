// Round 62 customer: South African layouts with a charges, VAT or accrued-charges column, and dates printed after the amounts.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const want = {
  'cert60-tech/out/za-business-account-charges-column-between-credits-and-balance': [8000, -48, -3120, -6.5, -880.5, -1400, -6.5],
  'cert52-tech/out/za-business-account-with-vat-column': [12400, -74.75, -1299, -6100.5, -31.05],
  'cert47-tech/out/za-cheque-account-cr-suffix-accrued-charges-column': [-412.35, 1500, -2310, 21400],
  'cert55-tech/out/za-cheque-Cr-marks-only-money-in-accrued-charges-column-after-balance': [-412.9, 7800, -1980, 655.2, -655.2, -60],
  'cert56-tech/out/za-current-service-fee-column-marked-hash-and-debits-with-trailing-minus-month-day-digits': [-55, -1290.4, 1290.4, -850, 19400, -122.5],
};
for (const [f, amounts] of Object.entries(want)) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./${f}.pdf`, import.meta.url)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  assert.deepEqual(r.txns.map(t => t.amount), amounts, f); assert.equal(v.kind, 'good', f + ' ' + v.text);
  assert.ok(r.txns.every(t => t.date.startsWith('2026-11-')), f);
}
console.log('round-62 customer: 5 South African layouts read right');
