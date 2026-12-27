import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { verdict } from './lib.mjs';
for (const f of process.argv.slice(2)) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(f))));
  const v = verdict(r);
  console.log('\n==', f, r.kind, v.kind, v.warnings.join(','), 'open', r.opening, 'close', r.closing, 'card', r.looksLikeCard, 'year', JSON.stringify(r.year));
  for (const t of r.txns || []) console.log('  ', t.date, t.description, t.amount, t.balance);
}
