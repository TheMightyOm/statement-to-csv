// cert8 hand-placed text-item probes fed straight to parseStatement.
import { parseStatement } from '../../src/parse.js';
import { evaluate } from './run.mjs';
const W = 4.4; // average glyph width at 9pt
const word = (s, x, y, h = 9) => ({ str: s, x, y, w: s.length * W, h });
const right = (s, xr, y) => word(s, xr - s.length * W, y);
const perChar = it => [...it.str].map((ch, i) => ({ str: ch, x: it.x + i * W, y: it.y, w: W, h: it.h }));
const r2 = v => Math.round(v * 100) / 100;
const m = v => Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const rows = [['2026-05-02', 'GROCERY OUTLET 112', -54.21], ['2026-05-04', 'PAYROLL ACME CORP', 1820.00], ['2026-05-07', 'PG&E WEB ONLINE', -133.90], ['2026-05-11', 'TRANSFER TO SAVINGS', -400.00], ['2026-05-19', 'CHECK 1201', -75.00], ['2026-05-27', 'INTEREST PAYMENT', 0.42]];
function statement({ split$ = false, chars = false, fakeBold = 0 } = {}) {
  const items = []; let y = 740; const open = 1000; let bal = open;
  items.push(word('Example Savings Bank', 40, y)); y -= 14;
  items.push(word('Statement period 05/01/2026 to 05/31/2026', 40, y)); y -= 14;
  items.push(word('Beginning balance', 40, y), right('$' + m(open), 300, y)); y -= 20;
  const hdr = [word('Date', 40, y), word('Description', 100, y), word('Withdrawals', 330, y), word('Deposits', 420, y), word('Balance', 500, y)];
  items.push(...hdr); y -= 14;
  for (const [d, desc, a] of rows) {
    bal = r2(bal + a);
    const cells = [word(d.slice(5, 7) + '/' + d.slice(8), 40, y), word(desc, 100, y)];
    const amtCell = (txt, xr) => split$ ? [word('$', xr - 70, y), right(txt, xr, y)] : [right(txt, xr, y)];
    if (a < 0) cells.push(...amtCell(m(a), 385)); else cells.push(...amtCell(m(a), 465));
    cells.push(...amtCell(m(bal), 545));
    items.push(...cells); y -= 13;
  }
  items.push(word('Ending balance', 40, y - 10), right('$' + m(bal), 300, y - 10));
  let out = items;
  if (chars) out = out.flatMap(perChar);
  if (fakeBold) out = out.flatMap(it => [it, { ...it, x: it.x + fakeBold, y: it.y + fakeBold / 2 }]);
  return { pages: [{ items: out }], exp: { rows: rows.map(([date, desc, amt]) => ({ date, desc, amt })), opening: open, closing: bal } };
}
const cases = { 'H1-plain': {}, 'H2-dollar-sign-separate': { split$: true }, 'H3-one-item-per-glyph': { chars: true }, 'H4-fake-bold-offset-0.4': { fakeBold: 0.4 }, 'H5-fake-bold-offset-0.8': { fakeBold: 0.8 } };
for (const [name, o] of Object.entries(cases)) {
  const { pages, exp } = statement(o);
  let res; try { res = evaluate(name, parseStatement(pages), exp); } catch (e) { console.log('CRASH', name, e.message); continue; }
  console.log(`${res.cls.padEnd(9)} ${name} [${res.kind}] ${res.verdict || res.msg} warn=${(res.warn || []).join(',')}`);
  for (const e of (res.errs || []).slice(0, 4)) console.log('     ' + e);
}
