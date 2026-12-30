// Round 58 simulated customer: a checking account with wages paid in is not asked whether it's a credit card; a real card still is.
import fs from 'node:fs'; import assert from 'node:assert/strict'; import { execSync } from 'node:child_process';
import { parseStatement } from '../src/parse.js'; import { extractPages } from '../src/extract-node.mjs';
const all = execSync('find ' + new URL('.', import.meta.url).pathname + ' -name "*.pdf"').toString().split('\n');
const read = async n => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(all.find(f => f.endsWith('/' + n + '.pdf'))))));
for (const n of ['us-neobank-pending-creditbuilder', 'us-neobank-credit-builder-box', 'C24-neobank-visa-debit-inout-totals']) { const r = await read(n); assert.equal(!!r.looksLikeCard, false, n); assert.ok(r.txns.some(t => t.amount > 0 && /payroll|deposit/i.test(t.description)), n); }
for (const n of ['us-store-card-allpos-return', 'c07-store-card-all-unsigned', 'L4-credit-card-paren']) assert.equal((await read(n)).looksLikeCard, true, n);
console.log('9 round-58 customer checks passed');
