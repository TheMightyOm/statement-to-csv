// Round 53 customer review (Singapore shop owner): the message must name the real reason.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const all = fs.readdirSync(new URL('.', import.meta.url), { recursive: true });
const judge = async name => { const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + all.find(f => f.endsWith(name)), import.meta.url))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }) }; };
const two = await judge('sg-multi-currency-account-sgd-and-usd-on-two-pages.pdf');
assert.equal(two.v.kind, 'bad'); assert.match(two.v.text, /accounts in SGD and USD/); assert.doesNotMatch(two.v.text, /Also found/);
const cards = await judge('sg-two-cards-one-bill-previous-balance-and-subtotal-each.pdf');
assert.equal(cards.r.closing, 1022); assert.equal(cards.r.opening, 1235); assert.equal(cards.v.kind, 'bad'); assert.match(cards.v.text, /more than one card/);
console.log('6 round-53 customer checks passed');
