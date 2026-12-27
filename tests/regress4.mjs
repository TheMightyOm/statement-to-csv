// Regression tests from certification round 4 (quality/reviews/cert4-*.md).
import assert from 'assert/strict';
import { parseStatement, parseDate } from '../src/parse.js';
const CW = 5;
function page(lines, startY = 760) { const items = []; let y = startY; for (const line of lines) { for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); } y -= 14; } return { items }; }
const CARD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
const row = (d, desc, amt) => [[50, d], [120, desc], [380, amt, 'r']];
let n = 0, failed = 0;
function t(name, f) { try { f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', String(e.message).split('\n').slice(0, 3).join(' | ')); } }
t('V1 promo APR date range does not move the year', () => {
  const r = parseStatement([page([[[50, 'Promotional APR 0% through 06/30/2027']], [[50, 'Statement period 11/15/2026 - 12/14/2026']], CARD_HDR, row('11/20', 'Shop', '20.00'), row('12/02', 'Cafe', '5.00')])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2026-11-20', '2026-12-02']);
});
t('V2 period written 12/15/25-01/14/26', () => {
  const r = parseStatement([page([[[50, 'Billing period 12/15/25-01/14/26']], CARD_HDR, row('12/20', 'Shop', '20.00'), row('01/05', 'Cafe', '5.00')])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2025-12-20', '2026-01-05']); assert.equal(r.outOfPeriod, 0);
});
t('V3 31 Nov is not a date', () => assert.equal(parseDate('11/31/2026'), null));
t('V4 "Posted" header alone is the date column', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Posted'], [120, 'Description'], [380, 'Amount', 'r']], row('11/03', 'Shop', '20.00')])]);
  assert.equal(r.kind, 'statement'); assert.equal(r.txns.length, 1);
});
t('V5 a later table with the same dates and amounts but different descriptions is kept', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Opening balance 500.00']], [[50, 'Checking']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']],
    [[50, '11/03'], [120, 'Transfer to savings'], [380, '-100.00', 'r'], [470, '400.00', 'r']], [[50, '11/09'], [120, 'Transfer to savings'], [380, '-50.00', 'r'], [470, '350.00', 'r']],
    [[50, 'Savings']], CARD_HDR, row('11/03', 'Transfer from checking', '100.00'), row('11/09', 'Transfer from checking', '50.00')])]);
  assert.equal(r.txns.length, 4);
});
console.log(`${n} regression-4 tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
