// cert32 technical certification probes. Prints one line per statement and a final summary line.
import cases from './cases.mjs';
import { judge } from './lib.mjs';
import fs from 'fs';
const extra = [];
if (fs.existsSync(new URL('./pdf-cases.mjs', import.meta.url))) extra.push(...(await import('./pdf-cases.mjs')).default());
const all = [...cases, ...(await Promise.all(extra))];
let correct = 0, flagged = 0, silent = 0;
const verbose = process.argv.includes('-v');
for (const c of all) {
  const r = judge(c);
  if (r.cls === 'correct') correct++; else if (r.cls === 'flagged') flagged++; else silent++;
  console.log(`${r.cls.toUpperCase().padEnd(8)} ${r.id.padEnd(5)} ${r.title}`);
  for (const x of r.results) console.log(`           [${x.answer}] ${x.verdict || x.kind}${x.ok === false ? ' WRONG(' + x.issues + ')' : ''}${x.dateBad ? ' dates-off:' + x.dateBad : ''}  ${x.text}`);
  if (r.notes.length) console.log('           notes: ' + [...new Set(r.notes)].join('; '));
  if (verbose && r.res) { console.log('           ' + JSON.stringify(r.res)); for (const t of r.txns) console.log(`             ${t.date} ${String(t.amount).padStart(10)} ${t.balance ?? ''} | ${t.description}`); }
}
console.log(`cert32: ${correct} correct, ${flagged} flagged, ${silent} silent`);
