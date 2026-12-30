// Round 63 customer: a bank account that pays a card isn't taken for a card; Disbursements is money out; holders' names on page 2 end no section.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async p => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(p, import.meta.url)))));
const mca = await read('./cert63-customer/bank-export-pays-a-card-by-autopay.pdf');
assert.equal(mca.looksLikeCard, false);
assert.equal(mca.txns.find(t => /SQUARE/.test(t.description)).amount, 2140);
assert.equal(mca.txns.find(t => /CREDIT CRD AUTOPAY/.test(t.description)).amount, -1240.18);
const dis = await read('./cert61-tech/out/us-llc-checking-disbursements-and-receipts-columns-with-no-running-balance.pdf');
assert.deepEqual(dis.txns.map(t => t.amount), [800, -410, -289.5]);
const joint = await read('./cert62-tech/out/us-joint-checking-withdrawals-section-over-the-page-with-both-holders-names-above-the-repeated-headings.pdf');
assert.deepEqual(joint.txns.map(t => t.amount), [1822.4, 1822.4, -1150, -38.61, -121.07, -85, -104.33, -142.18]);
console.log('round-63 customer: 3 US bank layouts read right');
