// Regression tests from certification round 3 (quality/reviews/cert3-*.md).
import assert from 'assert/strict';
import fs from 'fs';
import { parseStatement } from '../src/parse.js';
import { extractPages } from '../src/extract-node.mjs';
const CW = 5;
function page(lines, startY = 760) {
  const items = []; let y = startY;
  for (const line of lines) { for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); } y -= 14; }
  return { items };
}
const CARD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
const STD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const row = (d, desc, amt, bal) => [[50, d], [120, desc], [380, amt, 'r'], ...(bal != null ? [[470, bal, 'r']] : [])];
let n = 0, failed = 0;
async function t(name, f) { try { await f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', String(e.message).split('\n').slice(0, 4).join(' | ')); } }
const pdf = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url)))));

await t('U1 "Beginning Balance" row printed in the Amount column is the opening balance', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], STD_HDR,
    [[50, '11/01'], [120, 'Beginning Balance'], [380, '1,000.00', 'r']], row('11/03', 'Shop', '-40.00', '960.00')])]);
  assert.equal(r.txns.length, 1); assert.equal(r.opening, 1000); assert.equal(r.check.mismatches.length, 0); assert.equal(r.check.checked, 1);
});
await t('U2 "Cardmember since 2019" does not set the year', async () => {
  const r = await pdf('./cert3-tech/member-since.pdf');
  assert.ok(!r.txns.some(x => x.date.startsWith('2019')), r.txns.map(x => x.date).join(' '));
});
await t('U2b member since text, synthetic', () => {
  const r = parseStatement([page([[[50, 'Cardmember since March 2019']], [[50, 'Closing date 12/14/26']], CARD_HDR, row('11/20', 'Shop', '20.00'), row('12/02', 'Cafe', '5.00')])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2026-11-20', '2026-12-02']);
});
await t('U3 a one-row section that mirrors another row is kept', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Opening balance 500.00']], [[50, 'Checking']], STD_HDR,
    row('11/03', 'Transfer to savings', '-100.00', '400.00'), [[50, 'Savings']], CARD_HDR, row('11/03', 'Transfer from checking', '100.00')])]);
  assert.equal(r.txns.length, 2);
});
await t('U4 one stray dd/mm date in the text does not hide the ambiguity', () => {
  const r = parseStatement([page([[[50, 'Account opened 25/06/2019 at branch']], CARD_HDR, row('03/02', 'Shop', '20.00'), row('03/05', 'Cafe', '5.00')])]);
  assert.equal(r.dateOrderGuessed, true);
});
await t('U5 a note sentence mentioning "pending" above the main table does not hide it', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Pending transactions are not shown on this statement.']], CARD_HDR, row('11/03', 'Shop', '20.00'), row('11/04', 'Cafe', '5.00')])]);
  assert.equal(r.kind, 'statement'); assert.equal(r.txns.length, 2);
});
await t('U6 R2 card summary box: previous balance $0.00 is found', async () => {
  const r = await pdf('./review2-tech/R2-card-summary-box.pdf');
  assert.equal(r.opening, 0, 'opening=' + r.opening);
});
await t('U7 a section titled "Checks" is money out', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Beginning balance 1,000.00']], [[50, 'Ending balance 880.00']],
    [[50, 'Deposits']], CARD_HDR, row('11/02', 'Payroll', '100.00'), [[50, 'Checks']], CARD_HDR, row('11/05', 'Check 101', '220.00')])]);
  assert.deepEqual(r.txns.map(x => x.amount), [100, -220]);
});
await t('U8 in/out totals are read only from summary lines, not transaction descriptions', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Beginning balance 100.00']], [[50, 'Ending balance 60.00']], STD_HDR,
    row('11/02', 'CHEQUE PAID IN 1,200.00 RETURNED', '-40.00', '60.00')])]);
  assert.ok(r.inOut.in == null, 'in=' + r.inOut.in);
});
console.log(`${n} regression-3 tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
