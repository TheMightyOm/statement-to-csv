// Certifier-15 runner: parse each probe PDF, compute the page's verdict as app.js does, compare amounts and export signs.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargeEvidence, chargesArePositive } from '../../src/verdict.js';
const dir = new URL('./', import.meta.url).pathname;
const probes = JSON.parse(fs.readFileSync(dir + 'probes.json'));
const only = process.argv[2];
export function pageVerdict(res, txns, opening, closing, cardChoice) {
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res, typed: false });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, res.newestFirst).conflict) return { kind: 'bad', text: 'card conflict' };
  if (v.kind === 'good' && dateDoubt) return { kind: 'amber', text: 'Amounts verified, but check the dates' };
  return v;
}
export function exportAmounts(res, txns, opening, closing, choice) {
  if (!res.looksLikeCard || !choice || choice === 'bank') return txns.map(t => t.amount);
  const pos = chargesArePositive(txns, opening, closing, res.newestFirst);
  const sign = (choice === 'negative') === pos ? -1 : 1;
  return txns.map(t => t.amount * sign);
}
let correct = 0, flagged = 0, silent = 0; const lines = [];
for (const p of probes) {
  if (only && !p.id.includes(only)) continue;
  const pages = await extractPages(new Uint8Array(fs.readFileSync(dir + `pdf/${p.id}.pdf`)));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { lines.push(`FLAGGED ${p.id}: kind=${res.kind}`); flagged++; continue; }
  const txns = res.txns, v = pageVerdict(res, txns, res.opening, res.closing, null);
  // What the user exports: cards -> "negative" (charges as money out); bank / loc -> as shown.
  const choice = res.looksLikeCard ? (p.kind === 'card' ? 'negative' : 'bank') : null;
  const vAfter = pageVerdict(res, txns, res.opening, res.closing, choice);
  const exp = p.kind === 'card' ? p.rows.map(r => ({ ...r, amount: -r.amount })) : p.rows;
  let got = exportAmounts(res, txns, res.opening, res.closing, choice).map((a, i) => ({ date: txns[i].date, amount: Math.round(a * 100) / 100, d: txns[i].description }));
  const key = r => r.date + '|' + r.amount.toFixed(2);
  let ok = got.length === exp.length;
  if (ok) {
    const A = got.map(key), B = exp.map(key);
    ok = p.unordered ? JSON.stringify([...A].sort()) === JSON.stringify([...B].sort()) : JSON.stringify(A) === JSON.stringify(B);
  }
  // Amount-only comparison (dates aren't checked by the tool; only report them).
  const amtKey = r => r.amount.toFixed(2);
  const amtOk = got.length === exp.length && JSON.stringify(got.map(amtKey).sort()) === JSON.stringify(exp.map(amtKey).sort()) && (p.unordered || JSON.stringify(got.map(amtKey)) === JSON.stringify(exp.map(amtKey)));
  const green = vAfter.kind === 'good';
  const card = res.looksLikeCard ? `card(${res.cardConfidence})` : (p.kind === 'card' ? 'CARD-NOT-DETECTED' : 'bank');
  let cls;
  if (amtOk) { cls = ok ? 'CORRECT' : 'CORRECT-AMOUNTS (date diff)'; correct++; }
  else if (green) { cls = 'SILENT'; silent++; }
  else { cls = 'FLAGGED'; flagged++; }
  lines.push(`${cls} ${p.id}: rows ${got.length}/${exp.length} verdict=${vAfter.kind} "${vAfter.text.slice(0, 90)}" ${card} open=${res.opening} close=${res.closing} flipped=${res.flipped} balSign=${res.balanceSign} unread=${res.unread.length}`);
  if (!ok) {
    for (let i = 0; i < Math.max(got.length, exp.length); i++) { const g = got[i], e = exp[i]; if (!g || !e || key(g) !== key(e)) lines.push(`   row ${i}: got ${g ? key(g) + ' ' + g.d : '-'} | exp ${e ? key(e) : '-'}`); }
    if (res.unread.length) lines.push('   unread: ' + res.unread.map(u => u.text).join(' || ').slice(0, 300));
  }
}
lines.push(`cert15: ${correct} correct, ${flagged} flagged, ${silent} silent`);
console.log(lines.join('\n'));
