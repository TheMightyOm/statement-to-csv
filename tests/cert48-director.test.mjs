// Round 48 quality director: right rows, or a visible warning. null = only the warning is expected.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargesArePositive } from '../src/verdict.js';
const want = { c01: [-42.15, -31, 1850, -5, 1.25], c02: [1200, -60, -19.99, 60], c03: [-400, 82.5, 310, -310, 14.99], e01: [-42.15, -31, 1850, -900, -5, 1.25], e02: [-42.15, 1850, -156, -250], e03: null, e04: [1450, -1450], e05: [-10, -60, 100, -30], e06: null, e07: [-10, -20, 100, -60], e08: null, e09: [-60, 60] };
let n = 0;
for (const f of fs.readdirSync(new URL('./cert48-director/', import.meta.url)).filter(x => x.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert48-director/' + f, import.meta.url)))));
  const positive = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst);
  for (const cardChoice of r.looksLikeCard ? ['negative', 'positive'] : [null]) {
    const cardSign = cardChoice ? ((cardChoice === 'negative') === positive ? -1 : 1) : 1;
    const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice, cardSign, today: '2026-12-29' });
    const w = want[f.slice(0, 3)];
    if (w) assert.deepEqual(r.txns.map(t => t.amount), w, f); else assert.equal(v.kind, 'bad', f);
    if (w) assert.equal(v.kind, 'good', f + ' ' + v.text);
  }
  if (f.startsWith('e09')) assert.equal(positive, false); if (f.startsWith('c03')) assert.equal(positive, true);
  n++;
}
assert.equal(n, 12); console.log(`${n} round-48 director tests passed`);
