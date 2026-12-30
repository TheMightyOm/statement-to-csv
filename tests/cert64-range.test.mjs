// The date range on the export: inclusive at both ends, open at either end, and rows without a date are never dropped silently.
import assert from 'node:assert/strict'; import { inRange } from '../src/parse.js';
const rows = ['2026-11-01', '2026-11-15', '', '2026-11-30', '2026-12-01'].map(date => ({ date })), got = (a, b) => inRange(rows, a, b).map(r => r.date);
assert.deepEqual(got('', ''), rows.map(r => r.date)); assert.deepEqual(got('2026-11-15', '2026-11-30'), ['2026-11-15', '', '2026-11-30']);
assert.deepEqual(got('2026-11-30', ''), ['', '2026-11-30', '2026-12-01']); assert.deepEqual(got('', '2026-11-01'), ['2026-11-01', '']); assert.deepEqual(got('2027-01-01', ''), ['']);
console.log('export date range: ok');
