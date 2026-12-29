// Round 57 simulated customer: no loan warning when the account holder's own income is money in, or fees are money out;
// a lender's statement still gets it, a fee paid to a lender proves nothing, and every left-out line is named.
import fs from 'node:fs'; import assert from 'node:assert/strict'; import { execSync } from 'node:child_process';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const all = execSync('find ' + new URL('.', import.meta.url).pathname + ' -name "*.pdf"').toString().split('\n');
const pagesOf = async n => extractPages(new Uint8Array(fs.readFileSync(all.find(f => f.endsWith('/' + n + '.pdf')))));
const run = pages => { const r = parseStatement(pages); return finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }); };
const swap = (pages, from, to) => { let n = 0; const p = pages.map(q => ({ ...q, items: q.items.map(i => from.test(i.str) ? (n++, { ...i, str: i.str.replace(from, to) }) : i) })); assert.ok(n, 'nothing replaced: ' + from); return p; };
const agent = await pagesOf('edge-letting-agent-client-account-nets-to-zero-signed');
assert.equal(run(agent).kind, 'good', 'client account');
assert.equal(run(await pagesOf('eu-business-account-returned-sepa-transfer')).kind, 'good', 'business account');
// A payment plan whose payment is worded as a fee being paid: still the lender's side.
const plan = await pagesOf('uk-dental-zero-percent-plan-direct-debit-names-nobody');
assert.equal(run(plan).kind, 'bad', 'payment plan');
assert.equal(run(swap(plan, /^Direct Debit$/, 'Late fee payment')).kind, 'bad', 'a fee that was paid is no proof');
for (const n of ['uk-secured-loan-direct-debits-in-the-customers-name-and-a-giro-credit-no-running', 'uk-hire-purchase-instalments-no-running', 'us-fuel-account-lender-signed']) assert.equal(run(await pagesOf(n)).kind, 'bad', n);
assert.match(run(await pagesOf('D4-uk-overdraft-limit-fees-three-way')).text, /OCT.*NOV.*REFUND.*Add a missing row/);
console.log('8 round-57 customer checks passed');
