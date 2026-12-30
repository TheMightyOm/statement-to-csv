// Round 59 director: undated purchases and refunds on pages that mark only money in, and foreign-amount lines, must be neither lost nor invented.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const want = { D01: [1840, -88.2, -149.13, 149.13, -164], D02: [1840, -88.2, -149.13, 149.13, -164], D14: [-412.9, 7800, -655.2, 655.2, -1980], D16: [900, -31.4, -15, 15],
  D05: [-310, 88.31, -88.31, 64.2], F2: [-310, 88.31, -88.31, 64.2], F3: [1310, -88.31, 88.31, -64.2], F4: [1310, -88.31, 88.31, -64.2], F5: [-310, 88.31, -88.31, 64.2] };
for (const [f, amounts] of Object.entries(want)) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./cert59-director/${f}.pdf`, import.meta.url)))));
  const at = (res, txns) => finalVerdict({ txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res, checkSign: r.balanceSign, today: '2026-12-29' });
  assert.deepEqual(r.txns.map(t => t.amount), amounts, f); assert.equal(at(r, r.txns).kind, 'good', f);
  if (f === 'D02') assert.equal(at({ ...r, inOutShort: true }, r.txns).kind, 'bad', 'less than the printed totals is never Verified');
  if (/^[DF][25]$/.test(f)) assert.ok(r.txns.some(t => /102\.50/.test(t.description)), 'the foreign amount stays readable');
}
console.log('round-59 director: ' + Object.keys(want).length + ' statements read right');
