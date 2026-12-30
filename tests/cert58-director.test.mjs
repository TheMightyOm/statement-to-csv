// Round 58 director: an overdrawn account whose balances carry no mark we know must not verify reversed; bounced deposits are money out, unpaid checks money in.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert58-director/', import.meta.url); let n = 0;
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.pdf')).sort()) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  if (/^(E05|F08)/.test(f)) {
    assert.equal(r.txns.find(t => /NSF/.test(t.description)).amount, -250, f); assert.equal(r.txns.find(t => /STOP/.test(t.description)).amount, 250, f); assert.equal(v.kind, 'good', f + ' ' + v.text); n += 3;
  } else { assert.notEqual(v.kind, 'good', f + ' ' + v.text); n++; }
}
console.log(n + ' round-58 director checks passed');
// After the flip the page asks for, it must not ask for another one.
const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('G02-od-prefix.pdf', dir)))));
const flipped = r.txns.map(t => ({ ...t, amount: -t.amount }));
const v = finalVerdict({ txns: flipped, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: -(r.balanceSign || 1), flipped: true, today: '2026-12-29' });
assert.match(v.text, /^Amounts verified, with the signs flipped/); assert.doesNotMatch(v.text, /press Flip signs if/);
console.log('flip advice check passed');
