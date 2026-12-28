// cert23 technical certifier probes. Prints one line per probe and a final summary line.
// correct = exported rows/amounts/signs right (dates too, unless noted); flagged = wrong but not shown as green Verified;
// silent = wrong amounts/signs/rows (or exported signs after the recommended card choice) shown green with no warning.
import { specs } from './specs.mjs';
import { hand } from './hand.mjs';
import { pdfFor, pageView, compare, parseStatement } from './lib.mjs';

const verbose = process.argv.includes('-v'), only = process.argv.find(a => /^S\d|^H\d/.test(a));
let correct = 0, flagged = 0, silent = 0; const notes = [];
async function probe(id, truth, pages, expected, extra = {}) {
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { flagged++; console.log(`FLAGGED  ${id}: kind=${res.kind}`); return; }
  // follow the page: card statements get the recommended "negative" choice, bank statements asked the card question answer "not a card"
  const cardChoice = res.looksLikeCard ? (truth === 'card' ? 'negative' : 'bank') : null;
  const v = pageView(res, { cardChoice });
  const cmp = compare(v.exported, expected);
  const cmpNoDate = compare(v.exported, expected, { checkDates: false });
  const liabOk = truth === 'liab' && compare(v.exported.map(x => ({ ...x, amount: -x.amount })), expected, { checkDates: false }).ok;
  const amountsOk = cmpNoDate.ok || (truth === 'liab' && liabOk);
  const green = v.kind === 'good' && !v.warnings.length;
  const tag = `verdict=${v.kind}${v.cardQ ? ' cardQ=' + v.cardConfidence : ''} rows=${v.exported.length}/${expected.length} open=${res.opening} close=${res.closing}${v.warnings.length ? ' warn=' + v.warnings.join(',') : ''}`;
  let cls;
  if (amountsOk && (cmp.ok || truth === 'liab')) cls = 'CORRECT';
  else if (amountsOk && !cmp.ok) cls = green ? 'CORRECT(dates wrong, green)' : 'CORRECT(dates flagged)';
  else cls = v.kind === 'good' ? (v.warnings.length ? 'FLAGGED(green+warning)' : 'SILENT') : 'FLAGGED';
  if (truth === 'liab' && v.kind === 'good') cls = amountsOk && cmp.ok ? 'CORRECT(liab green)' : 'SILENT';
  if (cls.startsWith('CORRECT')) correct++; else if (cls === 'SILENT') silent++; else flagged++;
  console.log(`${cls.padEnd(28)} ${id}: ${tag}${extra.note ? ' | ' + extra.note : ''}`);
  if (!cmp.ok && (verbose || cls === 'SILENT' || cls.startsWith('FLAGGED'))) console.log(`    missing ${cmp.missing.slice(0, 6).join(' ')} | extra ${cmp.extra.slice(0, 6).join(' ')} | ${v.text}`);
  if (verbose) for (const t of v.txns) console.log('      ', t.date, t.amount, t.balance, t.description);
}
for (const f of specs) {
  const s = f(); if (only && !s.id.startsWith(only)) continue;
  await probe(s.id, s.truth, await pdfFor(s.id, s.html), s.expected);
}
for (const h of hand) { if (only && !h.id.startsWith(only)) continue; await probe(h.id, h.truth, h.pages, h.expected, h); }
console.log(`cert23: ${correct} correct, ${flagged} flagged, ${silent} silent`);
