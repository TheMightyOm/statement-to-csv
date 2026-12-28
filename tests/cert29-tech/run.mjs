// cert29: independent probes. Prints one line per case/answer/format and a final summary line.
import { cases } from './cases.mjs';
import { judge, parseStatement } from './lib.mjs';
const only = process.argv[2], verbose = process.argv.includes('-v');
let correct = 0, flagged = 0, silent = 0; const other = [];
for (const [name, make] of Object.entries(cases)) {
  if (only && only !== '-v' && !name.includes(only)) continue;
  let res;
  try { const c = await make(); const r = parseStatement(c.pages); res = { c, r }; }
  catch (e) { console.log(`ERROR ${name}: ${e.stack}`); flagged++; continue; }
  const { c, r } = res;
  const outs = judge(name, r, c.truth);
  // A case counts once: silent if any answer/format is silent, else flagged if any is wrong, else correct.
  // mustNotBeGreen cases (no single right sign) are correct only when never green.
  let cls = outs.some(o => o.cls === 'silent') ? 'silent' : outs.some(o => o.cls === 'flagged') ? 'flagged' : 'correct';
  if (outs.some(o => o.cls === 'silent-other')) other.push(name);
  if (c.truth.mustNotBeGreen) cls = outs.some(o => o.verdict === 'good') ? 'silent' : 'correct';
  if (cls === 'correct') correct++; else if (cls === 'flagged') flagged++; else silent++;
  const head = `${cls.toUpperCase().padEnd(8)} ${name}  rows=${r.txns ? r.txns.length : 0} card=${r.looksLikeCard ? r.cardConfidence : 'no'} open=${r.opening} close=${r.closing}`;
  console.log(head);
  for (const o of outs) if (verbose || o.cls !== 'correct' || o.format === 'standard') console.log(`    [${o.answer}/${o.format}] ${o.cls} ${o.verdict}: ${o.text || ''} ${o.notes ? '{' + o.notes + '}' : ''} ${o.diff || ''}`);
  if (c.truth.dates && r.txns) { const got = r.txns.map(t => t.date); if (JSON.stringify(got) !== JSON.stringify(c.truth.dates)) console.log('    dates differ: ' + got.join(' ')); }
  if (verbose && r.txns) for (const t of r.txns) console.log(`      ${t.date} ${t.amount.toFixed(2).padStart(10)} ${t.balance ?? ''}  ${t.description}`);
}
if (other.length) console.log('green but wrong only after the "positive" card answer: ' + other.join(', '));
console.log(`cert29: ${correct} correct, ${flagged} flagged, ${silent} silent`);
