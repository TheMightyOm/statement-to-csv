// An account overdrawn at both ends, no running balance: however the overdrawn mark is printed, wages stay money in.
import assert from 'assert'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const row = (y, ...c) => c.map(([x, s]) => ({ str: s, x, y, w: s.length * 4.6, h: 9 }));
let n = 0;
for (const mark of ['£#   DR', '£# overdrawn', '\u2013£#', '£# O/D', '£# OD', '-£#']) for (const gap of [40, 14]) {
  const items = [...row(760, [40, 'Current Account']), ...row(745, [40, '1 October 2026 to 31 October 2026']),
    ...row(700 + gap, [40, 'Opening balance'], [200, mark.replace('#', '310.20')]), ...row(686 + gap, [40, 'Closing balance'], [200, mark.replace('#', '441.70')]),
    ...row(680, [40, 'Date'], [110, 'Description'], [380, 'Money out'], [470, 'Money in']),
    ...row(666, [40, '02 Oct'], [110, 'RENT'], [380, '200.00']), ...row(652, [40, '09 Oct'], [110, 'ACME WAGES'], [470, '100.00']), ...row(638, [40, '20 Oct'], [110, 'TESCO'], [380, '31.50'])];
  const r = parseStatement([{ items }]);
  assert.deepEqual(r.txns.map(t => t.amount), [-200, 100, -31.5], mark);
  assert.equal(finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }).kind, 'good', mark); n++;
}
console.log(`${n} overdrawn tests passed`);
