// Round 60 customer: a fee box under a fully matching table is not a missing row; a green result without a closing balance says so.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
for (const f of ['ca-chequing-plan-fee-and-rebate-box', 'us-fee-waiver-box-below-the-table']) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./cert47-tech/out/${f}.pdf`, import.meta.url)))));
  const say = closing => finalVerdict({ txns: r.txns, opening: r.opening, closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' });
  assert.equal(say(r.closing).kind, 'good', f + ' ' + say(r.closing).text); assert.equal(r.unread.length, 0, f);
  assert.doesNotMatch(say(r.closing).text, /No closing balance/); assert.match(say(null).text, /No closing balance was found/);
}
console.log('8 round-60 customer checks passed');
