// Round 55 simulated customer: a price list of the month's fees below the table must not add rows.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert51-tech/out/au-transaction-type-fee-summary-table-after-statement.pdf', import.meta.url)))));
assert.deepEqual(r.txns.map(t => t.amount), [-100, -2.5, 702.1, -46.35, -61.8]);
assert.equal(finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }).kind, 'good');
console.log('2 round-55 customer checks passed');
