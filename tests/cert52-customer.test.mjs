// Round 52 customer review (paralegal): hand edits that cancel out, foreign amounts, loans without balances.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const t = (amount, extra = {}) => ({ date: '2026-11-02', description: 'Check 1042', amount, balance: null, ...extra });
const judge = (txns, opening, closing, res = {}) => finalVerdict({ txns, opening, closing, newestFirst: false, res: { unread: [], dropped: [], ...res }, today: '2026-12-29' });
assert.equal(judge([t(-1850), t(-95.25)], 2000, 54.75).kind, 'good');
assert.equal(judge([t(-1805, { readAmount: -1850 }), t(-140.25, { readAmount: -95.25 })], 2000, 54.75).kind, 'bad'); // both wrong, same total
assert.equal(judge([t(-1850, { readAmount: -1580 }), t(-95.25)], 2000, 54.75).kind, 'good'); // one correction, proved by the total
assert.equal(judge([t(-1850, { readAmount: -1850 }), t(-95.25, { readAmount: -95.25 })], 2000, 54.75).kind, 'good'); // changed and changed back
assert.ok(/lenders often print/.test(judge([t(1912.4)], null, null, { loan: true }).text));
const dir = fs.readdirSync(new URL('.', import.meta.url), { recursive: true });
const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + dir.find(f => f.endsWith('a22_card_foreign_amount_column.pdf')), import.meta.url)))));
assert.equal(r.txns[1].description, 'HOTEL LE MARAIS PARIS 412.00 EUR 1.0874'); assert.equal(r.txns[1].amount, 448.01);
console.log('7 round-52 customer checks passed');
