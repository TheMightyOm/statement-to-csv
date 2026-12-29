// Round 48 customer: refunds in a credits section, two accounts named, loans asked about as loans.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { typedSign } from '../src/verdict.js';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url)))));
const refund = await read('cert13-tech/P04-us-capone-allpositive-refund.pdf');
assert.deepEqual(refund.txns.map(t => t.amount), [-812.4, -129.99, 212.33, 24.18, 129.99, 13.85]); assert(!refund.loan);
for (const f of ['cert26-tech/S12-us-combined-checking-savings.pdf', 'cert24-tech/S17-us-cu-combined-two-accounts.pdf']) assert.equal((await read(f)).multiAccount, true, f);
assert.equal((await read('cert47-tech/out/us-two-months-merged-in-one-pdf.pdf')).multiAccount, false);
assert.equal((await read('cert40-tech/pdf/S13-auto-loan-principal-balance.pdf')).loan, true);
const sg = await read('cert48-tech/out/sg-credit-card-previous-balance-row-instalment-summary-table.pdf');
assert.equal(typedSign(sg.txns, 420.55, 69.12, sg.newestFirst, 1, true), -1); assert.equal(typedSign(sg.txns, 420.55, 70, sg.newestFirst, 1, true), 1); assert.equal(typedSign(sg.txns, 420.55, 69.12, sg.newestFirst, 1, false), 1);
console.log('9 round-48 customer checks passed');
