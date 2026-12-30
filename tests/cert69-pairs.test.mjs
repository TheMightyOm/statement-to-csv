// Found by the random testers after round 69: left-out lines that cancel under a "Withdrawals" or "Fees" heading are named, and a payment to a card is not that card's subtotal.
import assert from 'node:assert/strict'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const page = (open, close, rows) => parseStatement([{ width: 612, height: 792, items: [['Checking account', 50, 740], ['Opening balance', 50, 724], [open, 300, 724], ['Closing balance', 50, 708], [close, 300, 708],
  ...rows.flatMap((r, i) => { const y = 680 - i * 16; return r.length === 1 ? [[r[0], 50, y]] : [...(r[0] ? [[r[0], 50, y]] : []), [r[1], 130, y], [r[2], 420, y]]; })].map(([str, x, y]) => ({ str, x, y, w: str.length * 5, h: 10 })) }]);
const judge = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const H = ['Date', 'Description', 'Amount'], fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const total = page('1,000.00', '930.90', [['Deposits'], H, ['10/13/2026', 'Zelle from Ann', '50.00'], ['', 'CREDIT TOTAL', '185.79'], ['Withdrawals'], H, ['10/14/2026', 'CHEQUE 100234', '-59.10'], ['10/16/2026', 'OPENING BELL DELI', '-60.00'], ['', 'TOTAL', '-185.79']]);
t('a refund and a purchase at a shop called TOTAL', () => assert.ok(judge(total).kind !== 'good' || total.txns.length === 5, judge(total).text));
const card = page('1,000.00', '763.72', [['Fees and charges'], H, ['10/14/2026', 'CITY WATER', '-59.10'], ['', 'CREDIT CARD PAYMENT TO CARD ENDING 4412', '-$177.18']]);
t('a payment to a card is a row', () => { assert.deepEqual(card.txns.map(x => x.amount), [-59.1, -177.18]); assert.equal(judge(card).kind, 'good', judge(card).text); });
const sub = page('1,000.00', '880.90', [['Card purchases'], H, ['10/14/2026', 'CITY WATER', '-59.10'], ['10/15/2026', 'OPENING BELL DELI', '-60.00'], ['', 'J SMITH PURCHASES CARD ENDING 4412', '-119.10']]);
t("a card's subtotal is not a row", () => assert.deepEqual(sub.txns.map(x => x.amount), [-59.1, -60]));
if (fails.length) process.exitCode = 1; else console.log('after round 69: cancelling left-out lines, payments to a card');
