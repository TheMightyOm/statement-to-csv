// Round 49 customer review: a Lloyds-style header whose last balance wraps onto its own line.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js';
for (const [f, o, c] of [['cert26-tech/S21-uk-lloyds-money-in-first-type-codes.pdf', 1204.55, 2317.36], ['cert14-tech/pdf/P25-lloyds-in-before-out.pdf', 403.8, 1790.3]]) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url)))));
  assert.deepEqual([r.opening, r.closing], [o, c], f);
}
console.log('2 round-49 customer tests passed');
