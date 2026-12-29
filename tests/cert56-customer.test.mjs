// Round 56 simulated customer: name the checks that weren't read, say when a bill holds several cards, and QuickBooks Desktop is a stated limit.
import fs from 'node:fs'; import assert from 'node:assert/strict'; import { execSync } from 'node:child_process';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const all = execSync('find ' + new URL('.', import.meta.url).pathname + ' -name "*.pdf"').toString().split('\n');
const read = async n => { const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(all.find(f => f.endsWith('/' + n)))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }) }; };
const g = await read('us-checks-paid-grid-three-across.pdf'); assert.equal(g.v.kind, 'bad'); assert.match(g.v.text, /side by side/);
assert.deepEqual((await read('us-corporate-card-two-cardmembers.pdf')).r.cards, ['1001', '1002']);
for (const f of ['index.html', 'quickbooks/index.html']) assert.match(fs.readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8'), /QuickBooks Desktop/);
console.log('5 round-56 customer checks passed');
