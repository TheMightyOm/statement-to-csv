// Round 58 technical: an ordinary card whose only autopay row is a phone bill must not verify with its charges as money in.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargeEvidence } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert58-tech/out/', import.meta.url), f = fs.readdirSync(dir).find(x => x.startsWith('sg-live-fresh') && x.endsWith('.pdf'));
const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
assert.equal(chargeEvidence(r.txns, r.opening, 93.3, r.newestFirst).positive, false, 'charges are the negative rows');
for (const cardChoice of ['negative', 'positive']) assert.equal(finalVerdict({ txns: r.txns, opening: r.opening, closing: 93.3, newestFirst: r.newestFirst, res: r, typed: true, checkSign: -1, cardChoice, today: '2026-12-29' }).kind, 'bad', cardChoice);
console.log('3 round-58 technical checks passed');
