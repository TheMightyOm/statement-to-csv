// Round 63 director: a later table that relists a charge and its refund is never counted twice under Verified, whatever its dates and wording.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement, toCSV } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert63-director/', import.meta.url); let n = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: r.looksLikeCard ? 'positive' : null, today: '2026-12-29' });
  if (f.startsWith('q01')) { assert.equal(v.kind, 'bad', f); assert.match(v.text, /cancel each other out|counted twice/, f); }
  else assert.equal(v.kind, 'good', f + ': ' + v.text);
  if (f.startsWith('12-')) assert.equal(r.opening, 500);
  n++;
}
assert.match(toCSV([{ date: '2026-11-03', description: 'a;=1+1', ref: '', amount: -1, balance: null }], 'standard'), /"a;=1\+1"/);
console.log(`round-63 director: ${n} statements`);
