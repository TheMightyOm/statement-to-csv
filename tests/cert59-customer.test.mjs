// Round 59 customer: a joint bills account is not a loan; the card answers claim nothing about what is printed; loan advice also serves someone listing spending.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert57-tech/out/', import.meta.url);
const read = async start => { const f = fs.readdirSync(dir).find(x => x.startsWith(start) && x.endsWith('.pdf')); const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }) }; };
const bills = await read('uk-joint-bills-account');
assert.equal(bills.v.kind, 'good', bills.v.text); assert.deepEqual(bills.r.txns.map(t => t.amount), [-41.3, -164, -97.25, 1.86]);
for (const f of ['app.js', 'index.html']) assert.doesNotMatch(fs.readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8'), /positive amounts, as printed/, f);
assert.match(fs.readFileSync(new URL('../src/verdict.js', import.meta.url), 'utf8'), /Only listing what you spent\?/);
console.log('5 round-59 customer checks passed');
