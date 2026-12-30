// Round 57 quality director: a dated line with an amount that is in no row, a pot or holds table beside the account, corrections with
// swapped signs, and a line of text about prices that used to end the table.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert57-director/', import.meta.url), files = fs.readdirSync(dir).filter(f => f.endsWith('.pdf')); let n = 0;
const read = async p => { const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(files.find(f => f.startsWith(p + '-')), dir))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }) }; };
// Since round 58 a correction in a withdrawals section is read as money back.
for (const [p, amount] of [['T1', 64.2], ['T1b', 64.2], ['T7', 64.2], ['T15b', 60]]) { const { r, v } = await read(p); assert.deepEqual([v.kind, ...r.txns.slice(-2).map(t => t.amount)], ['good', -amount, amount], p); n++; }
for (const p of ['T2', 'T16', 'T12', 'T12b', 'T12c', 'T17a', 'T17b', 'T17c', 'T17d']) { assert.equal((await read(p)).v.kind, 'bad', p); n++; }
for (const p of ['T12', 'T17a']) { assert.match((await read(p)).v.text, /not in the table.*PAYMENT/, p); n++; }
const holds = await read('T6'); assert.deepEqual(holds.r.txns.map(t => t.amount), [-24.9, 1200, -750], 'card holds are not transactions'); n++;
for (const p of ['T4', 'T4b', 'T13', 'T14', 'T19']) { const { r, v } = await read(p); assert.ok(v.kind === 'good' && r.txns.length >= 3, p + ' ' + v.text); n++; }
console.log(n + ' round-57 director checks passed');
