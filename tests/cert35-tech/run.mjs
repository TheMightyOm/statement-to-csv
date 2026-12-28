// cert35 probes: one line per statement (correct / flagged / SILENT), then a summary line.
import { cases } from './cases.mjs';
import { judge } from './lib.mjs';
import { pdfCases } from './pdf-cases.mjs';
const out = { correct: 0, flagged: 0, silent: 0 };
const verbose = process.argv.includes('-v');
for (const mk of cases) {
  const c = mk();
  const j = judge(c.name, c.pages, c.truth);
  out[j.kind]++; console.log(j.line);
  if (verbose && j.res) for (const t of j.res.txns) console.log('    ', t.date, t.amount, t.balance, t.description.slice(0, 50));
}
for (const c of await pdfCases()) {
  const j = judge(c.name, c.pages, c.truth);
  out[j.kind]++; console.log(j.line);
  if (verbose && j.res) for (const t of j.res.txns) console.log('    ', t.date, t.amount, t.balance, t.description.slice(0, 50));
}
console.log(`cert35: ${out.correct} correct, ${out.flagged} flagged, ${out.silent} silent`);
