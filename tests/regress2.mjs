// Regression tests from technical review 2 and customer review 2 (quality/reviews/technical-2.md, customer-2.md).
import assert from 'assert/strict';
import fs from 'fs';
import { parseStatement } from '../src/parse.js';
import { extractPages } from '../src/extract-node.mjs';

const CW = 5;
function page(lines, startY = 760) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= 14; continue; }
    for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); }
    y -= 14;
  }
  return { items };
}
const STD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const CARD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
const row = (d, desc, amt, bal) => [[50, d], [120, desc], [380, amt, 'r'], ...(bal != null ? [[470, bal, 'r']] : [])];
let n = 0, failed = 0;
async function t(name, f) { try { await f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', String(e.message).split('\n').slice(0, 4).join(' | ')); } }
const pdf = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./review2-tech/' + f, import.meta.url)))));

await t('T1 heading "Transaction details" above the table (R1)', async () => {
  const r = await pdf('R1-heading-small-balances.pdf');
  assert.equal(r.kind, 'statement'); assert.equal(r.txns.length, 6);
});
await t('T1b plain R1b and R1c still parse', async () => {
  for (const f of ['R1b-no-heading-small-balances.pdf', 'R1c-other-heading.pdf']) { const r = await pdf(f); assert.equal(r.kind, 'statement', f); assert.equal(r.txns.length, 6, f); }
});
await t('T2 balances under 100 (R1b): opening 45.20, closing 82.77', async () => {
  const r = await pdf('R1b-no-heading-small-balances.pdf');
  assert.equal(r.opening, 45.2); assert.equal(r.closing, 82.77);
});
await t('T2b both balances on one line', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Beginning balance $45.20   Ending balance $1,245.20']], CARD_HDR, row('11/03', 'Pay', '1,200.00')])]);
  assert.equal(r.opening, 45.2); assert.equal(r.closing, 1245.2);
});
await t('T2c previous balance $0.00', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Previous balance $0.00']], [[50, 'New balance $9.99']], CARD_HDR, row('11/03', 'Shop', '9.99')])]);
  assert.equal(r.opening, 0); assert.equal(r.closing, 9.99);
});
await t('T3 left-aligned Debit/Credit headers over right-aligned numbers (R3)', async () => {
  const r = await pdf('R3-left-headers-no-balances.pdf');
  const s = Math.round(r.txns.reduce((a, x) => a + x.amount, 0) * 100) / 100;
  assert.equal(s, 1249.54);
});
await t('T3b centred headers still right (R3b)', async () => {
  const r = await pdf('R3b-centered-headers-no-balances.pdf');
  const s = Math.round(r.txns.reduce((a, x) => a + x.amount, 0) * 100) / 100;
  assert.equal(s, 1249.54);
});
await t('T4 card summary box with due date on the period line (R2): years 2025/2026', async () => {
  const r = await pdf('R2-card-summary-box.pdf');
  assert.equal(r.txns[0].date.slice(0, 4), '2025');
  assert.equal(r.txns[r.txns.length - 1].date.slice(0, 4), '2026');
});
await t('T5 UK two-page carried forward (R4): closing is the last carried-forward', async () => {
  const r = await pdf('R4-uk-two-page-cf.pdf');
  assert.ok(r.check.totalCheck !== false, 'total check should not fail: closing=' + r.closing);
});
await t('T6 undated "TOTAL SERVICE STN" row on a once-per-day layout is a transaction', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([[[50, 'Statement period 01/03/2026 to 31/03/2026']], [[50, 'Opening balance 500.00']], HDR,
    [[50, '05/03/2026'], [120, 'TESCO'], [330, '20.00', 'r'], [470, '480.00', 'r']],
    [[120, 'TOTAL SERVICE STN'], [330, '45.00', 'r'], [470, '435.00', 'r']],
    [[120, 'COSTA'], [330, '3.00', 'r'], [470, '432.00', 'r']]])]);
  assert.equal(r.txns.length, 3); assert.deepEqual(r.txns.map(x => x.date), ['2026-03-05', '2026-03-05', '2026-03-05']);
});
await t('T6b real totals still skipped', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Withdrawals']], CARD_HDR,
    row('11/03', 'Shop', '20.00'), row('11/04', 'Cafe', '5.00'), [[120, 'Alex Sample #0000: Total Transactions'], [380, '25.00', 'r']]])]);
  assert.equal(r.txns.length, 2);
});
await t('T7 date order chosen by the statement period (US, all days <= 12, 24/7 footer)', () => {
  const r = parseStatement([page([[[50, 'Statement period March 1, 2026 - March 31, 2026']], CARD_HDR,
    row('03/02', 'Shop', '20.00'), row('03/05', 'Cafe', '5.00'), row('03/09', 'Fuel', '30.00'), [[50, '24/7 customer service: call us']]])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2026-03-02', '2026-03-05', '2026-03-09']);
});
await t('T7b UK period in words, days <= 12', () => {
  const r = parseStatement([page([[[50, 'Statement period 1 March 2026 to 31 March 2026']], CARD_HDR,
    row('02/03/2026', 'Shop', '20.00'), row('05/03/2026', 'Cafe', '5.00')])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2026-03-02', '2026-03-05']);
});
await t('T8 reversal printed negative in the Withdrawals column is money in', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [330, 'Withdrawals', 'r'], [400, 'Deposits', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Opening balance 100.00']], HDR,
    [[50, '11/02'], [120, 'Shop'], [330, '20.00', 'r'], [470, '80.00', 'r']],
    [[50, '11/03'], [120, 'Shop reversal'], [330, '-20.00', 'r'], [470, '100.00', 'r']]])]);
  assert.deepEqual(r.txns.map(x => x.amount), [-20, 20]);
});
await t('T9 weekday and ordinal dates', () => {
  const r = parseStatement([page([[[50, 'Statement period March 1, 2026 - March 31, 2026']], CARD_HDR,
    row('Mon, Mar 2', 'Shop', '20.00'), row('3rd Mar', 'Cafe', '5.00')])]);
  assert.deepEqual(r.txns.map(x => x.date), ['2026-03-02', '2026-03-03']);
});
await t('T10 wrong date order yields bad-date warning', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
  const r = parseStatement([page([[[50, 'Statement period 01/03/2026 to 31/03/2026']], HDR,
    row('14/03/2026', 'Shop', '20.00'), row('20/03/2026', 'Cafe', '5.00')])], { dateOrder: 'MDY' });
  assert.ok(r.badDates >= 2, 'badDates=' + r.badDates);
});
await t('T11 forced year moves period-end dated rows too', async () => {
  const p = [page([[[50, 'Billing cycle Dec 05, 2026 - Jan 04, 2027']], [[50, 'Transactions']], [[50, 'Trans Date'], [120, 'Description'], [380, 'Amount', 'r']],
    row('Dec 6', 'Shop', '20.00'), row('Jan 2', 'Cafe', '5.00'), [[50, 'Interest Charged']], [[120, 'Interest Charge on Purchases'], [380, '14.21', 'r']]])];
  const r = parseStatement(p, { year: 2025 });
  assert.deepEqual(r.txns.map(x => x.date.slice(0, 4)), ['2024', '2025', '2025']);
});
await t('T12 out-of-period dates are reported', () => {
  const r = parseStatement([page([[[50, 'Statement period March 1, 2026 - March 31, 2026']], CARD_HDR, row('03/02/2026', 'Shop', '20.00'), row('07/09/2026', 'Odd', '5.00')])]);
  assert.equal(r.outOfPeriod, 1);
});
await t('T13 card detection flag', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 3, 2026 - Dec 2, 2026']], [[50, 'Minimum payment due $25.00']], CARD_HDR, row('11/05', 'Shop', '45.00'), row('11/09', 'PAYMENT - THANK YOU', '-500.00')])]);
  assert.equal(r.looksLikeCard, true);
});
console.log(`${n} regression-2 tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
