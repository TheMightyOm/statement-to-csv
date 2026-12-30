// Round 69 director: a table headed "Payments / Card Number / Amount" is read, starred dates are dates, and a lost line is never excused by an equal amount elsewhere.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async p => { const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(p, import.meta.url))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' }) }; };
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const rows = x => x.r.txns.map(y => `${+String(y.date).slice(5, 7)}-${+String(y.date).slice(8, 10)} ${y.amount}`).sort().join(', ');
const buys = ['11-2 6.75', '11-5 412.6', '11-14 128.77', '11-25 59.98', '11-28 18.31'];
for (const [f, want] of [['./cert69-director/amex-A.pdf', [...buys, '11-12 -2210.05', '11-19 2210.05']], ['./cert69-director/amex-B.pdf', [...buys, '11-12 -2210.05', '11-19 2210.05']], ['./cert12-tech/out/p05_us_amex_card.pdf', [...buys, '11-12 -2210.05', '11-19 -34.2']],
  ['./cert69-director/bounced-autopay-star.pdf', ['11-3 80', '11-8 40', '11-12 -500', '11-14 500']], ['./cert69-director/bounced-autopay-nostar.pdf', ['11-3 80', '11-8 40', '11-12 -500', '11-14 500']]]) {
  const x = await read(f); t(f, () => assert.equal(rows(x), [...want].sort().join(', ')));
}
// A payment and its return outside any table, for the same amount as a purchase in the table.
const page = parseStatement([{ width: 612, height: 792, items: [[50, 740, 'Harbor Credit Card'], [50, 724, 'Previous balance'], [300, 724, '$0.00'], [50, 708, 'New balance'], [300, 708, '$452.60'], [50, 680, 'Moved by the bank'], [50, 664, '11/16/26'], [130, 664, 'AUTOPAY PAYMENT'], [420, 664, '-$412.60'], [50, 648, '11/28/26'], [130, 648, 'RETURNED PAYMENT'], [420, 648, '$412.60'],
  [50, 600, 'Date'], [130, 600, 'Description'], [420, 600, 'Amount'], [50, 584, '11/13/26'], [130, 584, 'DELTA AIR LINES'], [420, 584, '$412.60'], [50, 568, '11/18/26'], [130, 568, 'SHELL OIL'], [420, 568, '$40.00']].map(([x, y, str]) => ({ str, x, y, w: str.length * 5, h: 10 })) }]);
t('a lost pair with an amount already in the table', () => assert.ok(page.txns.length === 4 || (page.lostDated || []).length === 2, `${page.txns.length} rows, ${(page.lostDated || []).length} listed`));
const ca = await read('./adversarial3/pdf/ca_date_after_amounts.pdf');
t('a 60.00 deposit before its date', () => assert.ok(rows(ca).includes('11-16 60'), rows(ca)));
if (fails.length) process.exitCode = 1; else console.log('round-69 director: headless payments table, starred dates, equal amounts, small deposits');
