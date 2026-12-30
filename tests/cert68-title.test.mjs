// Round 68 technical: only a title that names a deposit account, or rows that fit nobody but the account holder, prove whose side the signs are on.
import assert from 'node:assert/strict'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const page = (title, open, close, rows) => [{ width: 612, height: 792, items: [[50, 740, title], [50, 724, 'Statement period 11/01/2026 - 11/30/2026'], [50, 708, 'Opening balance'], [300, 708, open], [50, 692, 'Closing balance'], [300, 692, close], [50, 664, 'Date'], [130, 664, 'Description'], [420, 664, 'Amount'],
  ...rows.flatMap(([d, w, a], i) => [[50, 648 - i * 16, d], [130, 648 - i * 16, w], [420, 648 - i * 16, a]])].map(([x, y, str]) => ({ str, x, y, w: str.length * 5, h: 10 })) }];
const kind = p => { const r = parseStatement(p); return [finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' }).kind, r.looksLikeCard]; };
const debt = [['11/03', 'LINEAR SOFTWARE', '96.00'], ['11/08', 'STAPLES 0331', '461.27'], ['11/12', 'HILTON GARDEN INN', '-212.18'], ['11/14', 'DELTA AIR 006229', '-88.40'], ['11/20', 'FEDEX 8812', '38.90']];
for (const title of ['Marlowe Home Account Statement', 'The One Account', 'Harbour Bank Invoice Finance', 'Statement of Account', 'Go Account transactions']) assert.notEqual(kind(page(title, '100.00', '395.59', debt))[0], 'good', title);
for (const title of ['Company Card Account Statement', 'Business Card Account Statement']) assert.equal(kind(page(title, '100.00', '395.59', debt))[1], true, title);
const own = [['11/03', 'CASH DEPOSIT BRANCH 12', '300.00'], ['11/08', 'ATM WITHDRAWAL 0331', '-60.00'], ['11/12', 'HARBOR DENTAL', '-20.00']];
for (const title of ['Statement of Account', 'MyMo Account Statement', 'Everyday Account']) assert.equal(kind(page(title, '100.00', '320.00', own))[0], 'good', title);
assert.notEqual(kind(page('MyMo Account Statement', '100.00', '360.00', [['11/03', 'TESCO STORES 3318', '300.00'], ['11/05', 'BRITISH GAS', '60.00'], ['11/12', 'J SMITH', '-100.00']]))[0], 'good', 'shops as money in');
assert.notEqual(kind(page('Business Account', '100.00', '360.00', [['11/03', 'ALDER RENT', '300.00'], ['11/05', 'GUSTO 1102', '60.00'], ['11/12', 'Payment from checking 4410', '-100.00']]))[0], 'good', 'a repayment from checking');
console.log('round-68 technical: named deposit accounts, holder-side rows, shops as money in, repayments');
