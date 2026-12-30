// Round 62 director: a "Foreign / Original / GST amount" column to the right of "Amount" is never exported as the amount.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const want = { D1: [30, 110, -110, -80], D2: [30, 110, -80], D3: [30, 110, -110, -80], D4: [-30, -110, 110, 1000] };
const dir = new URL('./cert62-director/', import.meta.url);
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  assert.deepEqual(r.txns.map(t => t.amount), want[f.slice(0, 2)], f);
  assert.equal(finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: r.looksLikeCard ? 'positive' : null, today: '2026-12-29' }).kind, 'good', f);
}
console.log('round-62 director: 4 statements with a second amount column read right');
