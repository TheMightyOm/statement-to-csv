import { statements } from './statements.mjs';
import { pagesFromHtml } from './lib.mjs';
import { parseStatement } from '../../src/parse.js';
const want = process.argv[2];
for (const s of statements.filter(s => s.name.includes(want))) {
  const pages = s.pages || await pagesFromHtml(s.name, s.html);
  const r = parseStatement(pages);
  const { lines, txns, check, ...rest } = r;
  console.log(s.name, JSON.stringify(rest, (k, v) => k === 'unread' ? v.map(u => u.text) : v).slice(0, 1500));
  for (const t of txns || []) console.log('  ', t.date, t.amount, t.balance, t.description);
  if (process.argv[3]) for (const l of lines) console.log('   L', l.page, Math.round(l.y), l.cells.map(c => `[${Math.round(c.x0)}-${Math.round(c.x1)}]${c.text}`).join(' '));
}
