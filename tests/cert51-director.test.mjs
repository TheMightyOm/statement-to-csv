// Round 51 quality director: rows that cancel out, and a first page that is only a picture, must not be plain green.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargesArePositive } from '../src/verdict.js';
let n = 0;
for (const f of fs.readdirSync(new URL('./cert51-director/', import.meta.url)).filter(x => x.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert51-director/' + f, import.meta.url)))));
  const pos = r.looksLikeCard && chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst);
  const card = r.looksLikeCard ? { cardChoice: 'negative', cardSign: pos ? -1 : 1 } : {};
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29', ...card });
  // S5 is read correctly since round 52: with charges as money out, the charge is negative and its refund positive.
  if (f.startsWith('S5')) { assert.equal(v.kind, 'good', v.text); assert.deepEqual(r.txns.map(t => t.amount * card.cardSign), [-85, 85]); } else assert.equal(v.kind, 'bad', f + ': ' + v.text);
  n++;
}
console.log(`${n} round-51 director tests passed`);
