// cert34 technical probes. Prints one line per case and a final summary line.
// correct = every export (all card answers, standard and split) matches the truth;
// flagged = something is wrong but never under a green "Verified"; silent = wrong under green.
import { cases } from './cases.mjs';
import { runCase } from './lib.mjs';

const only = process.argv[2];
let nc = 0, nf = 0, ns = 0;
for (const c of cases) {
  if (only && !c.name.includes(only)) continue;
  let j;
  try { j = await runCase(c); } catch (e) { console.log('ERROR', c.name, e.message); nf++; continue; }
  if (j.status === 'correct') nc++; else if (j.status === 'flagged') nf++; else ns++;
  const verdicts = [...new Set(j.results.map(r => `${r.ans || '-'}:${r.kind}${r.ok ? '' : '(WRONG ' + r.fmt + ' ' + r.n + '/' + r.nt + ')'}`))].join(' ');
  console.log(`${j.status.toUpperCase().padEnd(8)} ${c.name.padEnd(40)} rows ${j.rows}/${c.truth.length} card=${j.looksLikeCard ? j.conf : 'no'} ${verdicts}`);
  if (process.env.V) { for (const r of j.results) console.log('   ', r.ans, r.fmt, r.kind, r.ok, r.text); console.log('   ', JSON.stringify(j.warn), 'open', j.opening, 'close', j.closing); if (process.env.V === '2') for (const t of j.res.txns || []) console.log('     ', t.date, t.amount, t.balance, t.description); }
}
console.log(`cert34: ${nc} correct, ${nf} flagged, ${ns} silent`);
