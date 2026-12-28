// cert39 probes: one line per statement (correct / flagged / SILENT), then a summary line.
import { statements } from './statements.mjs';
import { pagesFromHtml, evaluate } from './lib.mjs';
const verbose = process.argv.includes('-v');
let n = { correct: 0, flagged: 0, SILENT: 0 };
for (const s of statements) {
  const pages = s.pages || await pagesFromHtml(s.name, s.html);
  let r;
  try { r = evaluate({ ...s, pages }); } catch (e) { r = { status: 'flagged', note: 'parser threw: ' + e.message }; }
  n[r.status]++;
  console.log(`${r.status} ${s.name}${verbose ? ' | ' + r.note : ''}`);
  if (verbose && r.res && r.res.txns) for (const t of r.res.txns) console.log(`    ${t.date} ${String(t.amount).padStart(10)} ${t.balance ?? ''}  ${t.description}`);
  if (verbose && r.res && r.res.unread && r.res.unread.length) console.log('    unread: ' + r.res.unread.map(u => u.text).join(' / '));
}
console.log(`cert39: ${n.correct} correct, ${n.flagged} flagged, ${n.SILENT} silent`);
