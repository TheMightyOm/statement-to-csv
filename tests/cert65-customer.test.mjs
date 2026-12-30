// Round 65 customer: rows that were added, lost or given the wrong sign on US statements, though all were flagged.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { extractPages } from '../src/extract-node.mjs';
const amounts = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url))))).txns.map(t => t.amount);
const find = (dir, start) => dir + fs.readdirSync(new URL(dir, import.meta.url)).find(f => f.startsWith(start) && f.endsWith('.pdf'));
const cases = {
  'a second account\'s printed summary is not three deposits': ['./cert39-tech/pdf/us-combined-checking-savings.pdf', [2100, -200, -76.3, -144.18, 200, 0.42]],
  'a promotional plan table adds no purchase and hides no interest': [find('./cert61-tech/out/', 'us-furniture-store-card-undated-interest'), [-89, 1299, 79, -79, 14.02]],
  'a "This month" recap of fees already listed adds no rows': [find('./cert64-tech/out/', 'us-checking-signed-amounts-then-an-undated-recap'), [1420.6, -34, 34, -88.15]],
  'a section whose printed total is negative takes money out': [find('./cert51-tech/out/', 'us-restaurant-business-checking-deposit-correction'), [1320.55, 980.2, -20, -744.18, -61.7]],
};
let bad = 0;
for (const [name, [f, want]] of Object.entries(cases)) { try { assert.deepEqual(await amounts(f), want); } catch { bad++; console.log('FAIL', name, JSON.stringify(await amounts(f))); } }
if (bad) process.exit(1); console.log('round-65 customer: 4 layouts read right');
