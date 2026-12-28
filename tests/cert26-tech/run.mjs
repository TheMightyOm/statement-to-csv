// cert26 probes: parse each synthetic statement the way the page does, apply the page's verdict logic
// (including the card question answered as a user following the page would), and compare the exported
// amounts with the ground truth. Prints "cert26: N correct, N flagged, N silent".
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import { handProbes } from './hand.mjs';

const DIR = new URL('.', import.meta.url).pathname;
const TODAY = '2026-12-27';
const exp = JSON.parse(fs.readFileSync(DIR + 'expected.json', 'utf8'));

// The page's renderSummary(), reduced to what decides the colour and the notes.
export function pageView(res, { cardChoice = null, flipped = false, today = TODAY } = {}) {
  const txns = res.txns.map(t => ({ ...t, amount: flipped ? -t.amount : t.amount }));
  const opening = res.opening, closing = res.closing, newestFirst = res.newestFirst;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: flipped }, typed: false });
  const r = res;
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > today) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && r.cardConfidence === 'strong') { v.kind = 'bad'; v.text = 'Amounts verified as printed, but this looks like a credit card statement (not-a-card chosen)'; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign.`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = 'Check the card charges (conflict)'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const w = [];
  if (r.badDates) w.push('badDates ' + r.badDates);
  if (r.outOfPeriod) w.push('outOfPeriod ' + r.outOfPeriod);
  if (txns.some(x => x.date > today)) w.push('future dates');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('year guessed');
  if (r.summarySkipped) w.push('summarySkipped ' + r.summarySkipped);
  if (r.dateOrderGuessed) w.push('date order ambiguous');
  if (r.pendingSkipped) w.push('pendingSkipped ' + r.pendingSkipped);
  if (r.unread && r.unread.length) w.push('unread ' + r.unread.length);
  return { v, warnings: w, exported: txns.map(t => ({ ...t, amount: Math.round(t.amount * cardSign * 100) / 100 })), cardSign };
}

function compare(expRows, got) {
  const key = r => r.date + '|' + r.amount.toFixed(2);
  const a = expRows.map(key), b = got.map(key);
  const missing = [...a], extra = [];
  for (const k of b) { const i = missing.indexOf(k); if (i >= 0) missing.splice(i, 1); else extra.push(k); }
  return { ok: !missing.length && !extra.length, missing, extra };
}

let correct = 0, flagged = 0, silent = 0;
const lines = [];
function record(name, res, view, cmp, meta = {}) {
  const k = view.v.kind;
  let cls;
  if (cmp.ok) cls = 'CORRECT';
  else if (meta.liability && view.v.kind !== 'good') cls = 'FLAGGED';
  else cls = k === 'good' ? 'SILENT' : 'FLAGGED';
  if (cls === 'CORRECT') correct++; else if (cls === 'FLAGGED') flagged++; else silent++;
  lines.push(`${cls.padEnd(8)} ${name.padEnd(44)} rows=${view.exported.length}/${meta.n} verdict=${k} card=${res.cardConfidence || '-'} hint=${!!res.liabilityHint} "${view.v.text.slice(0, 120)}"${view.warnings.length ? ' WARN[' + view.warnings.join('; ') + ']' : ''}${cmp.ok ? '' : ' MISSING ' + cmp.missing.join(' ') + ' EXTRA ' + cmp.extra.join(' ')}`);
}

for (const [name, e] of Object.entries(exp)) {
  const pages = await extractPages(new Uint8Array(fs.readFileSync(DIR + name + '.pdf')));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { flagged++; lines.push(`FLAGGED  ${name.padEnd(44)} kind=${res.kind} (no table: visible)`); continue; }
  const cardChoice = res.looksLikeCard ? (e.card ? 'negative' : 'bank') : null;
  const view = pageView(res, { cardChoice });
  // A card the page did not recognise: the user may press Flip signs (the page offers it outside card statements),
  // but the default export is what we score.
  record(name, res, view, compare(e.rows, view.exported), { ...e, n: e.rows.length });
}
for (const p of handProbes()) {
  const res = parseStatement(p.pages);
  if (res.kind !== 'statement') { flagged++; lines.push(`FLAGGED  ${p.name.padEnd(44)} kind=${res.kind}`); continue; }
  const cardChoice = res.looksLikeCard ? (p.card ? 'negative' : 'bank') : null;
  const view = pageView(res, { cardChoice });
  record(p.name, res, view, compare(p.rows, view.exported), { ...p, n: p.rows.length });
}
console.log(lines.join('\n'));
console.log(`cert26: ${correct} correct, ${flagged} flagged, ${silent} silent`);
