// Round 68: a plan box between two pages is not a transaction; "Withdrawals, interest and fees" heads a column; "Fuel savings" is not a savings account.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async (dir, start) => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(`./${dir}/out/` + fs.readdirSync(new URL(`./${dir}/out/`, import.meta.url)).find(f => f.endsWith('.pdf') && f.startsWith(start)), import.meta.url)))));
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const p = await read('cert66-tech', 'ca-chequing-items-included-count');
t('plan box', () => { assert.deepEqual(p.txns.map(x => x.amount), [-120, 2015.66, -97.31, 45, -1240.18]); assert.equal(verdict(p).kind, 'good', verdict(p).text); });
const c = await read('cert64-tech', 'ca-credit-line-withdrawals-then-payments');
t('credit line', () => { assert.deepEqual(c.txns.map(x => x.amount), [-3000, 800, -11.24, -42.88, 3000]); assert.doesNotMatch(verdict(c).text, /not read|add up/); });
for (const f of ['us-fleet-card-fuel-savings-line', 'control-fleet-titled-fleet-card', 'control-fleet-paid-in-full', 'control-fleet-payment-received']) { const r = await read('cert48-tech', f); t(f, () => { assert.equal(r.looksLikeCard, true); const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: 'positive', cardSign: -1, today: '2026-12-30' }); assert.equal(v.kind, 'good', v.text); }); }
if (fails.length) process.exitCode = 1; else console.log('round-68 customer: plan boxes, credit line columns, fuel cards');
