// Regression tests from certification round 5 (quality/reviews/cert5-*.md).
import assert from 'assert/strict';
import { parseStatement } from '../src/parse.js';
const CW = 5;
function page(lines, startY = 760) { const items = []; let y = startY; for (const line of lines) { for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); } y -= 14; } return { items }; }
const CARD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
const row = (d, desc, amt) => [[50, d], [120, desc], [380, amt, 'r']];
let n = 0, failed = 0;
function t(name, f) { try { f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', String(e.message).split('\n').slice(0, 3).join(' | ')); } }
t('W1 a checking statement with card merchants in its rows is not a card statement', () => {
  const r = parseStatement([page([[[50, 'Example Checking']], [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], CARD_HDR,
    row('11/02', 'AMERICAN EXPRESS AUTOPAY', '-120.00'), row('11/05', 'Card Ending 4410 VISA PURCHASE', '-20.00'), row('11/09', 'Payroll', '900.00')])]);
  assert.equal(r.looksLikeCard, false);
});
t('W2 a card statement with only a network name asks (weak)', () => {
  const r = parseStatement([page([[[50, 'Frontier Bank Visa Signature']], [[50, 'Statement Period 10/29/2026 to 11/28/2026']], [[50, 'Previous Balance $455.10']], CARD_HDR, row('11/02', 'Shop', '20.00')])]);
  assert.equal(r.looksLikeCard, true); assert.equal(r.cardConfidence, 'weak');
});
t('W3 "15 Oct 24 HOUR FITNESS" keeps 24 in the description', () => {
  const r = parseStatement([page([[[50, 'Statement period October 1, 2026 to October 31, 2026']], [[50, 'Date Description'], [380, 'Amount', 'r']], [[50, '15 Oct 24 HOUR FITNESS'], [380, '-39.99', 'r']]])]);
  assert.equal(r.txns[0].date, '2026-10-15'); assert.match(r.txns[0].description, /^24 HOUR FITNESS/);
});
t('W4 a date + balance only table is ignored', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], CARD_HDR, row('11/02', 'Shop', '-20.00'),
    [[50, 'Date'], [380, 'Balance', 'r']], [[50, '11/02'], [380, '480.00', 'r']], [[50, '11/05'], [380, '460.00', 'r']]])]);
  assert.equal(r.txns.length, 1);
});
t('W5 rows dated only on the brought-forward line take its date', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([[[50, 'Statement period 01/11/2026 to 30/11/2026']], HDR,
    [[50, '01/11/2026'], [120, 'BALANCE BROUGHT FORWARD'], [470, '500.00', 'r']],
    [[120, 'TESCO'], [330, '20.00', 'r'], [470, '480.00', 'r']]])]);
  assert.equal(r.txns.length, 1); assert.equal(r.txns[0].date, '2026-11-01'); assert.equal(r.opening, 500);
});
t('W6 "Previous Statement Balance" is the opening balance', () => {
  const r = parseStatement([page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Previous Statement Balance $300.00']], CARD_HDR, row('11/02', 'Shop', '20.00')])]);
  assert.equal(r.opening, 300);
});
console.log(`${n} regression-5 tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
