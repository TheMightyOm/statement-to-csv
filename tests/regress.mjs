// Regression tests from independent technical review 1 (quality/reviews/technical-1.md).
// Lines are built from hand-placed text items: [x, text] pairs; numbers are right-aligned at the given x (x = right edge).
import assert from 'assert/strict';
import { parseStatement, tableToCSV } from '../src/parse.js';

const CW = 5; // approx char width
function page(lines, startY = 760) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= 14; continue; }
    for (const [x, text, align] of line) {
      const w = text.length * CW;
      items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 });
    }
    y -= 14;
  }
  return { items };
}
const H = (...cols) => cols; // header helper
const STD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const row = (d, desc, amt, bal) => [[50, d], [120, desc], [380, amt, 'r'], ...(bal != null ? [[470, bal, 'r']] : [])];
const CARD_HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];

let n = 0, failed = 0;
function t(name, f) { try { f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message.split('\n').slice(0, 3).join(' | ')); } }
const dates = r => r.txns.map(x => x.date);
const amts = r => r.txns.map(x => x.amount);

t('R1 statement date printed before period: years from period end', () => {
  const r = parseStatement([page([
    [[50, 'Statement Date: January 14, 2026']],
    [[50, 'Statement period December 15, 2025 to January 14, 2026']],
    [[50, 'Previous balance 1,000.00']],
    STD_HDR,
    row('12/20', 'Grocery', '-20.00', '980.00'),
    row('01/05', 'Fuel', '-30.00', '950.00'),
  ])]);
  assert.deepEqual(dates(r), ['2025-12-20', '2026-01-05']);
});

t('R2 ZIP+4 in address must not set the year', () => {
  const r = parseStatement([page([
    [[50, 'Test Customer']], [[50, 'SPRINGFIELD IL 62704-2019']], [[50, '2045 Stockton St to the north']],
    [[50, 'Statement period March 1 - March 31, 2026']],
    STD_HDR, row('03/02', 'Grocery', '-20.00', '980.00'), row('03/09', 'Fuel', '-30.00', '950.00'),
  ])]);
  assert.deepEqual(dates(r), ['2026-03-02', '2026-03-09']);
});

t('R3 newest-first across New Year', () => {
  const r = parseStatement([page([
    [[50, 'Statement period December 1, 2025 - January 10, 2026']],
    STD_HDR, row('01/05', 'Fuel', '-30.00', '950.00'), row('12/20', 'Grocery', '-20.00', '980.00'), row('12/16', 'Pay', '500.00', '1,000.00'),
  ])]);
  assert.deepEqual(dates(r), ['2026-01-05', '2025-12-20', '2025-12-16']);
});

t('R4 card summary row with "Purchases" above table must not flip charges', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 3, 2026 - Dec 2, 2026']],
    [[50, 'Previous Balance'], [160, 'Payments'], [260, 'Purchases'], [360, 'New Balance']],
    [[50, '100.00'], [160, '-500.00'], [260, '45.00'], [360, '-355.00']],
    CARD_HDR, row('11/05', 'Amazon', '45.00'), row('11/09', 'PAYMENT THANK YOU', '-500.00'),
  ])]);
  assert.deepEqual(amts(r), [45, -500]);
});

t('R5 "Late fees" row before a repeated page header must not flip page 2', () => {
  const r = parseStatement([
    page([[[50, 'Statement period Nov 3, 2026 - Dec 2, 2026']], CARD_HDR, row('11/05', 'Shop', '20.00'), row('11/06', 'Late fees', '25.00')]),
    page([CARD_HDR, row('11/07', 'Gas station', '50.00')]),
  ]);
  assert.deepEqual(amts(r), [20, 25, 50]);
});

t('R6 withdrawals section then deposits section', () => {
  const r = parseStatement([page([
    [[50, 'Statement period April 1, 2026 to April 30, 2026']],
    [[50, 'Beginning balance 1,000.00']], [[50, 'Ending balance 1,470.00']],
    [[50, 'ATM & Debit Card Withdrawals']],
    CARD_HDR, row('04/02', 'Coffee', '30.00'),
    [[120, 'Total ATM & Debit Card Withdrawals'], [380, '30.00', 'r']],
    [[50, 'Deposits and Additions']],
    CARD_HDR, row('04/03', 'Payroll', '500.00'),
  ])]);
  assert.deepEqual(amts(r), [-30, 500]);
  assert.equal(r.check.totalCheck, true);
});

t('R7 date order: amounts like 45.00 are not date evidence', () => {
  const r = parseStatement([page([
    [[50, 'Statement period May 1, 2026 - May 31, 2026']],
    CARD_HDR, row('05/03', 'Shop', '45.00'), row('05/10', 'Cafe', '5.45'),
  ])]);
  assert.deepEqual(dates(r), ['2026-05-03', '2026-05-10']);
});

t('R7b US dates 11/02-11/04 with a 45.00 row', () => {
  const r = parseStatement([page([
    [[50, 'Statement period November 1, 2026 - November 30, 2026']],
    CARD_HDR, row('11/02', 'Shop', '45.00'), row('11/04', 'Cafe', '12.00'),
  ])]);
  assert.deepEqual(dates(r), ['2026-11-02', '2026-11-04']);
});

t('R8 CR-only marking with balance', () => {
  const r = parseStatement([page([
    [[50, 'Statement period 01 Mar 2026 to 31 Mar 2026']], [[50, 'Opening balance 1,000.00']],
    STD_HDR, row('02/03/2026', 'Salary', '500.00 CR', '1,500.00'), row('03/03/2026', 'Rent', '700.00', '800.00'), row('04/03/2026', 'Shop', '50.00', '750.00'),
  ])]);
  assert.deepEqual(amts(r), [500, -700, -50]);
  assert.equal(r.check.mismatches.length, 0);
});

t('R8b CR-only marking on a card (no balance): CR is a payment', () => {
  const r = parseStatement([page([
    [[50, 'Statement period 01 Mar 2026 to 31 Mar 2026']],
    CARD_HDR, row('02/03/2026', 'Shop', '50.00'), row('05/03/2026', 'Payment received', '200.00 CR'),
  ])]);
  assert.equal(Math.sign(r.txns[0].amount) === -Math.sign(r.txns[1].amount), true);
});

t('R9 leading + accepted', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 3, 2026 - Dec 2, 2026']], CARD_HDR, row('11/05', 'Shop', '45.00'), row('11/09', 'Payment', '+ $500.00'),
  ])]);
  assert.equal(r.txns.length, 2);
  assert.equal(r.txns[1].amount, 500);
});

t('R10 opening/closing next to dates', () => {
  const r = parseStatement([page([
    [[50, 'Statement period November 1, 2026 to November 30, 2026']],
    [[50, 'Opening balance 11/01 1,000.00']], [[50, 'Ending balance on 11/30/2026 900.00']],
    STD_HDR, row('11/03', 'Shop', '-100.00', '900.00'),
  ])]);
  assert.equal(r.opening, 1000); assert.equal(r.closing, 900);
  assert.equal(r.check.mismatches.length, 0);
});

t('R11 same-day row after repeated page header keeps the date', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([
    page([[[50, 'Statement period 01/03/2026 to 31/03/2026']], [[50, 'Opening balance 100.00']], HDR,
      [[50, '14/03/2026'], [120, 'Shop'], [330, '10.00', 'r'], [470, '90.00', 'r']]]),
    page([HDR, [[120, 'Cafe'], [330, '5.00', 'r'], [470, '85.00', 'r']]]),
  ]);
  assert.equal(r.txns.length, 2);
  assert.equal(r.txns[1].date, '2026-03-14');
});

t('R12 description starting with TOTAL is a transaction', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Beginning balance 100.00']],
    STD_HDR, row('11/03', 'TOTAL WINE & MORE', '-40.00', '60.00'), row('11/04', 'Total Fitness', '-20.00', '40.00'),
  ])]);
  assert.equal(r.txns.length, 2);
});

t('R13 amounts like -.50 and 10.00 USD', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], CARD_HDR, row('11/03', 'Fee', '-.50'), row('11/04', 'Shop', '10.00 USD'),
  ])]);
  assert.deepEqual(amts(r), [-0.5, 10]);
});

t('R14 left-aligned headers over right-aligned numbers', () => {
  const HDR = [[50, 'Date'], [120, 'Description'], [300, 'Withdrawals'], [370, 'Deposits'], [440, 'Balance']];
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Beginning balance 100.00']], HDR,
    [[50, '11/03'], [120, 'Payroll'], [425, '500.00', 'r'], [500, '600.00', 'r']],
    [[50, '11/04'], [120, 'Shop'], [355, '50.00', 'r'], [500, '550.00', 'r']],
  ])]);
  assert.deepEqual(amts(r), [500, -50]);
  assert.equal(r.check.mismatches.length, 0);
});

t('R15 unread table lines are reported', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], STD_HDR, row('11/03', 'Shop', '-40.00', '60.00'),
    [[50, '11/04'], [120, 'Mystery line with no amount at all']],
  ])]);
  assert.ok(r.unread && r.unread.length >= 1);
});

t('R16 header with only "Posting Date"', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Posting Date'], [120, 'Description'], [380, 'Amount', 'r']],
    row('11/03', 'Shop', '40.00'),
  ])]);
  assert.equal(r.kind, 'statement'); assert.equal(r.txns.length, 1);
});

t('R17 £Out / £In / £Balance headers', () => {
  const r = parseStatement([page([
    [[50, 'Statement period 01/03/2026 to 31/03/2026']], [[50, 'Opening balance £100.00']],
    [[50, 'Date'], [120, 'Description'], [330, '£Out', 'r'], [400, '£In', 'r'], [470, '£Balance', 'r']],
    [[50, '14/03/2026'], [120, 'Shop'], [330, '10.00', 'r'], [470, '90.00', 'r']],
  ])]);
  assert.equal(r.kind, 'statement'); assert.deepEqual(amts(r), [-10]);
});

t('R18 footer text is not appended to the last description', () => {
  const r = parseStatement([page([
    [[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], STD_HDR, row('11/03', 'Amazon', '-40.00', '60.00'),
    [[120, 'Member FDIC. Equal Housing Lender']],
  ])]);
  assert.equal(r.txns[0].description, 'Amazon');
});

t('R19 generic export keeps negative numbers numeric', () => {
  assert.equal(tableToCSV([['Item', '-45.00'], ['=cmd', '3']]), "Item,-45.00\r\n'=cmd,3\r\n");
});

t('R20 date order ambiguous is flagged', () => {
  const r = parseStatement([page([[[50, 'Statement for account']], CARD_HDR, row('05/03', 'Shop', '45.00')])]);
  assert.equal(r.dateOrderGuessed, true);
});

console.log(`${n} regression tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
