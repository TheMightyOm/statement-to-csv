// cert43 probes: one line per statement (correct / flagged / SILENT), then a summary line.
import { cases } from './cases.mjs';
import { runCase } from './lib.mjs';
const only = process.argv[2]; const verbose = process.argv.includes('-v');
const n = { correct: 0, flagged: 0, SILENT: 0 };
for (const c of cases.filter(c => !only || only === '-v' || c.name.includes(only))) {
  let res;
  try { res = await runCase(c); } catch (e) { res = { cls: 'flagged', line: 'crash ' + e.message }; }
  n[res.cls]++;
  console.log(`${res.cls} ${c.name}: ${res.line}`);
  if (verbose && res.r && res.r.txns) for (const t of res.r.txns) console.log(`   ${t.date} ${String(t.amount).padStart(10)} ${t.balance ?? ''}  ${t.description}`);
  if (verbose && res.r) console.log(`   open=${res.r.opening} close=${res.r.closing} sign=${res.r.balanceSign} liab=${res.r.liabilityHint} card=${res.r.looksLikeCard} unread=${JSON.stringify((res.r.unread || []).map(u => u.text))}`);
}
console.log(`cert43: ${n.correct} correct, ${n.flagged} flagged, ${n.SILENT} silent`);
