// Parse the review-2 PDFs (printed from the .html files next to them) and print what the tool would show.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances } from '../../src/parse.js';
const dir = new URL('./', import.meta.url).pathname;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf') && (!process.argv[2] || f.includes(process.argv[2]))).sort()) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(dir + f))));
  console.log('\n=== ' + f, r.kind);
  if (r.kind !== 'statement') { console.log(' unread', (r.unread || []).map(u => u.text)); console.log(' lines', r.lines.map(l => l.text).slice(0, 14)); continue; }
  const c = checkBalances(r.txns, r.opening, r.closing, r.newestFirst);
  console.log(' open', r.opening, 'close', r.closing, 'order', r.dateOrder, 'guessed', r.dateOrderGuessed, 'year', JSON.stringify(r.year), 'unread', (r.unread || []).map(u => u.text));
  console.log(' check', JSON.stringify({ hasBalance: c.hasBalance, checked: c.checked, mism: c.mismatches, sum: c.sum, total: c.totalCheck }));
  for (const t of r.txns) console.log('  ', t.date, t.amount, t.balance, t.description);
}
