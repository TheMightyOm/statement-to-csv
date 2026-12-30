// Round 56 quality director: left-out rows that cancel must be caught when only credits are marked, or when three or more cancel;
// and when the total is out by exactly what some left-out lines add up to, the page names them.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert56-director/', import.meta.url); let n = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  // D3's "Amount Subtracted / Amount Added" columns have been read since round 57.
  if (/^D3/.test(f)) { assert.deepEqual([v.kind, ...r.txns.map(t => t.amount)], ['good', -85.1, 1500], f); n++; continue; }
  assert.equal(v.kind, 'bad', f); n++;
  if (/^D[14567]/.test(f)) { assert.match(v.text, /cancel each other out/, f); n++; }
  if (/^D2/.test(f)) { assert.match(v.text, /would explain the difference.*AMAZON/, f); n++; }
}
assert.equal(n, 13); console.log(n + ' round-56 director checks passed');
