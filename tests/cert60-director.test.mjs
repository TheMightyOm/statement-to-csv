// Round 60 director: rows naming an "account no" or "drive thru" are kept; signs reversed to fit unmarked overdrawn balances are never green.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert60-director/', import.meta.url), files = fs.readdirSync(dir).filter(f => f.endsWith('.pdf'));
assert.equal(files.length, 8);
for (const f of files) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: r.looksLikeCard ? 'bank' : null, today: '2026-12-29' });
  if (/^N(49|50)/.test(f)) { assert.equal(v.kind, 'bad', f + ' ' + v.text); assert.match(v.text, /was reversed to match its balances.*press Flip signs/, f); continue; }
  assert.equal(v.kind, 'good', f + ' ' + v.text);
  if (/^N36/.test(f)) { assert.equal(r.txns.length, 2); assert.match(r.txns[1].description, /DUNKIN DRIVE THRU/); assert.match(r.txns[1].date, /-09-15$/); continue; }
  assert.deepEqual(r.txns.filter(t => Math.abs(t.amount) === 200).map(t => t.amount), [-200, 200], f);
}
console.log('round-60 director: 8 statements read right or flagged');
