// Round 61 director: "Dec 6 - Jan 5, 2026" crosses New Year, and two undated whole-pound rows that cancel out are never green.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const dir = new URL('./cert61-director/', import.meta.url), files = fs.readdirSync(dir).filter(f => f.endsWith('.pdf'));
assert.equal(files.length, 8);
for (const f of files) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, dir)))));
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: r.looksLikeCard ? 'positive' : null, today: '2026-12-29' });
  if (/^H01/.test(f)) { assert.equal(v.kind, 'bad', v.text); assert.match(v.text, /cancel each other out were not read/); assert.equal(r.unread.length, 2); continue; }
  assert.equal(v.kind, 'good', f + ' ' + v.text);
  const jan = r.txns.find(t => /-01-/.test(t.date)); assert.ok(jan, f);
  for (const t of r.txns) if (!/-01-/.test(t.date)) assert.equal(+t.date.slice(0, 4), +jan.date.slice(0, 4) - 1, `${f} ${t.date}`);
}
console.log('round-61 director: 8 statements read right or flagged');
