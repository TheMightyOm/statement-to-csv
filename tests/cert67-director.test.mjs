// Round 67 director: "Checks Paid" on a page titled "Credit Card" doesn't make it a bank account; an undated interest line keeps its day on a statement that
// prints each date once; plain amounts take their direction from a running balance, and only a page that names a deposit account may then be Verified.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url)))));
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const c = await read('./cert67-director/C-nopay-checks.pdf'); t('card with a checks box', () => assert.equal(c.looksLikeCard, true));
const g = await read('./cert67-director/G-interest-last-day.pdf'); t('interest day', () => assert.equal(g.txns.find(x => /INTEREST CHARGE/.test(x.description)).date, '2026-04-17'));
// One page of text lines, given as [x, text] cells.
const page = rows => [{ width: 612, height: 792, items: rows.flatMap((cells, i) => cells.map(([x, str, right]) => ({ str, x: right ? x - str.length * 5 : x, y: 740 - i * 16, w: str.length * 5, h: 10 }))) }];
const list = (title, rows, open, close, order = 1) => page([[[50, title]], [[50, 'Statement Period 08/01/2026 - 08/31/2026']], [[50, 'Beginning Balance'], [500, open, 1]], [[50, 'Ending Balance'], [500, close, 1]],
  [[50, 'Date'], [120, 'Description'], [420, 'Amount', 1], [500, 'Balance', 1]], ...(order > 0 ? rows : [...rows].reverse()).map(([d, w, a, b]) => [[50, d], [120, w], [420, a, 1], [500, b, 1]])]);
const rows = [['08/03', 'DEPOSIT', '900.00', '1,000.00'], ['08/05', 'WALGREENS 0213', '30.00', '970.00'], ['08/07', 'WALGREENS 0213 RETURN', '40.00', '1,010.00'], ['08/12', 'CITY WATER DEPT', '61.20', '948.80']];
for (const order of [1, -1]) { const r = parseStatement(list('Everyday Checking Account', rows, '100.00', '948.80', order));
  t(`plain amounts ${order}`, () => { assert.deepEqual(r.txns.map(x => x.amount).sort((a, b) => a - b), [-61.2, -30, 40, 900]); assert.equal(verdict(r).kind, 'good', verdict(r).text); }); }
const debt = parseStatement(list('Harbor Funding Activity', rows, '100.00', '948.80')); t('no account named', () => assert.notEqual(verdict(debt).kind, 'good', verdict(debt).text));
for (const [title, note] of [['Harbor Funding Activity', 'Payments are drawn from your checking account ending 2210'], ['Merchant Advance Statement', 'Autopay: First Bank checking 2210'], ['Fuel Account Activity', 'Paid from savings account 881']]) {
  const p = list(title, [['08/03', 'SHELL 5521', '900.00', '1,000.00'], ['08/05', 'ONLINE PAYMENT', '30.00', '970.00'], ['08/07', 'CHEVRON 0213', '40.00', '1,010.00'], ['08/12', 'ONLINE PAYMENT', '61.20', '948.80']], '100.00', '948.80');
  p[0].items.push({ str: note, x: 50, y: 500, w: 200, h: 10 }); const r = parseStatement(p); t(`lender page: ${note}`, () => assert.notEqual(verdict(r).kind, 'good', verdict(r).text));
}
// A running balance alone doesn't say whose side the signs are on: the page has to name an account, and a title that names a debt outranks its rows.
const signed = [['08/03', 'GUSTO PAYROLL', '900.00', '1,000.00'], ['08/05', 'VISA DEBIT 4417', '-30.00', '970.00'], ['08/07', 'NIKE LONDON', '40.00', '1,010.00'], ['08/12', 'VISA DEBIT 4417', '-61.20', '948.80']];
for (const title of ['Pay Later statement', 'Business FlexLoan', 'Business Overdraft Statement', 'Harbor Activity']) { const r = parseStatement(list(title, signed, '100.00', '948.80')); t(`debt or unnamed: ${title}`, () => assert.notEqual(verdict(r).kind, 'good', verdict(r).text)); }
for (const title of ['Harbor National Bank', 'Everyday Checking Account', 'Riverside Credit Union']) { const r = parseStatement(list(title, [['08/03', 'DIRECT DEPOSIT ACME', '900.00', '1,000.00'], ['08/05', 'TARGET 0213', '-30.00', '970.00'], ['08/12', 'CITY WATER', '-21.20', '948.80']], '100.00', '948.80')); t(`named: ${title}`, () => assert.equal(verdict(r).kind, 'good', verdict(r).text)); }
const loan = parseStatement(list('Interest Free Finance Agreement - Loan Statement', [['08/02', 'DIRECT DEBIT PAYMENT RECEIVED', '150.00', '1,200.00'], ['08/16', 'ADDITIONAL PAYMENT - THANK YOU', '150.00', '1,050.00']], '1,350.00', '1,050.00'));
t('a loan with payments only', () => assert.deepEqual(loan.txns.map(x => x.amount), [150, 150]));
const off = parseStatement(list('Everyday Checking Account', rows.map((x, i) => i === 2 ? [x[0], x[1], '41.00', x[3]] : x), '100.00', '948.80')); t('one amount off', () => assert.notEqual(verdict(off).kind, 'good'));
if (fails.length) process.exitCode = 1; else console.log('round-67 director: cards with a checks box, interest days, plain amounts beside a running balance');
