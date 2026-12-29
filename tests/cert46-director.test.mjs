// Round 46 quality director: five statements that showed a green "Verified" over wrong content.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const want = { 'd1-footnoted-pair': [1200, -25, 25, -370], 'd2-day-grouped-card-ending': [1000, -30.5, -45, 45, -5, -60], 'd3-checking-savings': null, 'd4-returned-payment': [2140, 96.44, -96.44, -1650], 'd5-repeated-fee-table': [-25, 25, -370] };
let n = 0;
for (const [f, rows] of Object.entries(want)) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./cert46-director/${f}.pdf`, import.meta.url)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  if (rows) { assert.deepEqual(r.txns.map(t => t.amount), rows, f); assert.equal(v.kind, 'good', f); } else { assert.equal(r.txns.length, 6, f); assert.equal(v.kind, 'bad', f); assert.equal(r.multiAccount, true, f); }
  n++;
}
console.log(`${n} round-46 director tests passed`);
