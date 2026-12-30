// Round 68 director: balances labelled only by date are put in date order; an amount printed with a plus is never turned into money out; failed payments are pointed out.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert68-director/', import.meta.url), files = fs.readdirSync(dir);
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(files.find(x => x.startsWith(f + '-')), dir)))));
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
for (const f of ['D26', 'D31', 'D32', 'D39', 'D40', 'D45', 'E1', 'E2', 'E5', 'E6', 'E7']) { const r = await read(f); t(`${f}: money in stays money in`, () => { assert.ok(r.txns.length > 1 && r.txns.every(x => x.amount > 0), r.txns.map(x => x.amount).join(' ')); assert.ok(r.opening < r.closing, `${r.opening} ${r.closing}`); }); }
for (const f of ['D26', 'E4', 'E5']) { const r = await read(f); t(`${f}: a titled savings account`, () => assert.equal(verdict(r).kind, 'good', verdict(r).text)); }
const failed = await read('D16'); t('failed payments', () => { assert.notEqual(verdict(failed).kind, 'good'); assert.match(verdict(failed).text, /failed|declined/i); });
// Plus signs against balances that can only fit the other way round.
const plus = parseStatement([{ width: 612, height: 792, items: [[50, 740, 'Easy Access Savings Account'], [50, 724, 'Opening balance'], [300, 724, '1,260.00'], [50, 708, 'Closing balance'], [300, 708, '1,000.00'], [50, 680, 'Date'], [130, 680, 'Description'], [400, 680, 'Amount'],
  [50, 664, '02 Mar 2026'], [130, 664, 'A REYES'], [400, 664, '+200.00'], [50, 648, '14 Mar 2026'], [130, 648, 'A REYES'], [400, 648, '+60.00']].map(([x, y, str]) => ({ str, x, y, w: str.length * 5, h: 10 })) }]);
t('a plus is never reversed', () => { assert.deepEqual(plus.txns.map(x => x.amount), [200, 60]); assert.notEqual(verdict(plus).kind, 'good'); });
if (fails.length) process.exitCode = 1; else console.log('round-68 director: dated balances, printed plus signs, failed payments');
