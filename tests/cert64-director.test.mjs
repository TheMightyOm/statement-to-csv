// Round 64 director: two accounts on one statement are never merged under a plain Verified, however the second one is titled.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert64-director/', import.meta.url);
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-29' });
  if (f.startsWith('D01')) { assert.equal(v.kind, 'bad'); assert.match(v.text, /more than one account/); } else assert.equal(v.kind, 'good', f + ': ' + v.text);
}
console.log('round-64 director: merged accounts are named, plain statements stay verified');
