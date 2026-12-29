// The date style preselected for Xero and QuickBooks, and "balance forward" as a closing balance.
import assert from 'assert'; import { parseStatement } from '../src/parse.js';
const row = (y, ...c) => c.map(([x, s]) => ({ str: s, x, y, w: s.length * 4.6, h: 9 }));
const make = (cur, dates, tail, head = 'Current Account') => parseStatement([{ items: [...row(760, [40, head]), ...row(745, [40, 'Statement for October 2026']),
  ...row(680, [40, 'Date'], [140, 'Description'], [330, 'Money out ' + cur], [420, 'Money in ' + cur], [510, 'Balance ' + cur]),
  ...row(666, [40, dates[0]], [140, 'BALANCE FORWARD'], [510, '100.00']), ...row(652, [40, dates[1]], [140, 'SHOP'], [330, '20.00'], [510, '80.00']),
  ...row(638, [40, dates[2]], [140, 'WAGES'], [420, '50.00'], [510, '130.00']), ...(tail ? row(624, [40, dates[3]], [140, 'BALANCE FORWARD'], [510, tail]) : [])] }]);
const D = ['1 Oct 2026', '2 Oct 2026', '6 Oct 2026', '31 Oct 2026'], M = ['Oct 1', 'Oct 2', 'Oct 6', 'Oct 31'], I = ['2026-10-01', '2026-10-02', '2026-10-06', '2026-10-31'];
const N = ['01/10/2026', '02/10/2026', '16/10/2026', '31/10/2026'], U = ['10/01/2026', '10/02/2026', '10/16/2026', '10/31/2026'];
let n = 0; const is = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
is(make('€', D).exportOrder, 'DMY', 'euro, 2 Oct 2026'); is(make('$', D).exportOrder, 'DMY', 'dollars, 2 Oct 2026');
is(make('$', M).exportOrder, 'MDY', 'dollars, Oct 2'); is(make('$', U).exportOrder, 'MDY', 'US numbers'); is(make('$', N).exportOrder, 'DMY', 'day-first numbers');
is(make('$', M, null, 'Chequing Account').exportOrder, 'DMY', 'Canadian chequing, Oct 2');
is(make('£', I).exportOrder, 'DMY', 'pounds, ISO dates'); is(make('€', I).exportOrder, 'DMY', 'euro, ISO dates'); is(make('$', I).exportOrder, 'MDY', 'dollars, ISO dates');
const t = make('€', D, '130.00'); is([t.opening, t.closing, t.txns.length], [100, 130, 2], 'closing read from the last balance forward');
is(make('€', D, '999.00').closing, null, 'a balance forward that disagrees is not taken as the closing balance');
is(make('€', D).closing, null, 'no closing printed');
console.log(`${n} export-order tests passed`);
