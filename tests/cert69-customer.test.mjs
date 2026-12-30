// Round 69 customer: a savings account paid by standing order is not a loan; "OD" printed in its own column belongs to the balance, not the description.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async p => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(p)))), here = n => new URL(n, import.meta.url);
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const find = (d, s) => here(d + fs.readdirSync(here(d)).find(x => x.startsWith(s)));
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
for (const f of ['D26-', 'D31-', 'D32-']) { const r = await read(find('./cert68-director/', f)); t(`${f} a savings account paid by standing order`, () => { assert.ok(r.txns.every(x => x.amount > 0)); assert.equal(verdict(r).kind, 'good', verdict(r).text.slice(0, 90)); }); }
const od = await read(find('./cert69-customer/', 'uk-current'));
t('overdrawn balances', () => assert.deepEqual([od.opening, od.closing], [-318.9, -476.62]));
t('no OD in descriptions', () => assert.deepEqual(od.txns.map(x => x.description).filter(d => /\bOD$/.test(d)), []));
t('overdrawn amounts', () => assert.deepEqual(od.txns.map(x => x.amount), [-38, -6.35, -6.35, 38, -141, -4.02]));
t('overdrawn verdict', () => assert.equal(verdict(od).kind, 'good', verdict(od).text.slice(0, 90)));
// The same page from the lender's side: a store's "savings" line must not hide a debt.
const page = (title, extra) => parseStatement([{ width: 612, height: 792, items: [[50, 740, title], [50, 724, extra], [50, 708, 'Opening balance'], [300, 708, '1,000.00'], [50, 692, 'Closing balance'], [300, 692, '1,260.00'], [50, 664, 'Date'], [130, 664, 'Description'], [420, 664, 'Amount'],
  [50, 648, '02 Mar 2026'], [130, 648, 'Standing order A REYES'], [420, 648, '200.00'], [50, 632, '14 Mar 2026'], [130, 632, 'Direct debit CITY WATER'], [420, 632, '60.00']].map(([x, y, str]) => ({ str, x, y, w: str.length * 5, h: 10 })) }]);
t('a store account is still warned about', () => { for (const x of ['Total savings', 'Loyalty savings', 'Fuel savings']) assert.notEqual(verdict(page('Marlowe Home Account Statement', x)).kind, 'good', x); });
if (fails.length) process.exitCode = 1; else console.log('round-69 customer: savings by standing order, OD in its own column');
