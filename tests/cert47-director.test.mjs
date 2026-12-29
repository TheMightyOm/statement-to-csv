// Round 47 quality director: a wrong or missing row must not be green.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const right = { d04_space_thousands_blocked: [-1500, -120.5, -80, 2400], f1_space_thousands_footer: [-1250, -86.4, -212.75, -45, 3400, -64.3, -389.9, -120] };
let n = 0;
for (const f of fs.readdirSync(new URL('./cert47-director/', import.meta.url)).filter(x => x.endsWith('.pdf')).map(x => x.slice(0, -4))) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./cert47-director/${f}.pdf`, import.meta.url)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  if (right[f]) assert.deepEqual(r.txns.map(t => t.amount), right[f], f);
  assert.equal(v.kind, right[f] ? 'good' : 'bad', f); n++;
}
console.log(`${n} round-47 director tests passed`);
