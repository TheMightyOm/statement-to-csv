// Round 49 quality director: right rows, or a visible warning once the card question is answered.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargesArePositive } from '../src/verdict.js';
const want = { B1: 'bad', B2: 'bad', C1: 'bad', C2: 'bad', C3: [320.1, 60] };
let n = 0;
for (const f of fs.readdirSync(new URL('./cert49-director/', import.meta.url)).filter(x => x.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert49-director/' + f, import.meta.url)))));
  const positive = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst), card = r.looksLikeCard, cardSign = card && positive ? -1 : 1;
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: card ? 'negative' : null, cardSign, today: '2026-12-29' });
  const w = want[f.slice(0, 2)];
  if (w === 'bad') assert.equal(v.kind, 'bad', f); else { assert.equal(v.kind, 'good', f + ' ' + v.text); assert.deepEqual(r.txns.map(t => t.amount * cardSign), w, f); }
  n++;
}
assert.equal(n, 5); console.log(`${n} round-49 director tests passed`);
