// Round 52 quality director: small boxes that cancel out, a savings-pot table, and a scanned month in a merged file must not be plain green.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
let n = 0;
for (const f of fs.readdirSync(new URL('./cert52-director/', import.meta.url)).filter(x => x.endsWith('.pdf'))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert52-director/' + f, import.meta.url)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  assert.equal(v.kind, 'bad', f + ': ' + v.text); n++;
}
assert.equal(n, 5); console.log(`${n} round-52 director tests passed`);
