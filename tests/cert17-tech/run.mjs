// Certifier-17 probe runner. Simulates the page's verdict, warnings, card question and the recommended
// Flip, then compares the exported CSV amounts with the truth.
// correct = exported amounts and signs right; flagged = wrong but the page shows a non-green verdict or a warning;
// silent = wrong amounts/signs shown as green "Verified" with no warning.
import fs from 'fs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargeEvidence, chargesArePositive } from '../../src/verdict.js';
import { extractPages } from '../../src/extract-node.mjs';
import { probes } from './probes.mjs';

const pdfExpect = {
  'P15-us-overdraft-dollar-two-line': { kind: 'bank', expect: [['2026-11-02', -357.60], ['2026-11-02', -35], ['2026-11-04', 1500], ['2026-11-09', -250], ['2026-11-21', 41.85], ['2026-11-30', -140]] },
  'P16-uk-nationwide-pound-headers': { kind: 'bank', expect: [['2026-11-03', -23.17], ['2026-11-06', 1850], ['2026-11-10', -165], ['2026-11-18', -1500], ['2026-11-25', -80]] },
  'P17-ca-card-trans-post-activity': { kind: 'card', expect: [['2026-10-24', -4.56], ['2026-10-30', 1234.56], ['2026-11-02', -75.88], ['2026-11-05', 50], ['2026-11-15', -60], ['2026-11-20', -170]] },
  'P24-us-loc-split-columns': { kind: 'loan', expect: [['2026-11-03', -2000], ['2026-11-18', 500], ['2026-11-30', -23.18]] },
};
const all = [...probes];
for (const [id, p] of Object.entries(pdfExpect)) {
  const data = new Uint8Array(fs.readFileSync(new URL(`./pdf/${id}.pdf`, import.meta.url)));
  all.push({ id, ...p, pages: await extractPages(data) });
}

const today = new Date().toISOString().slice(0, 10);
function simulate(p) {
  const res = parseStatement(p.pages);
  if (res.kind !== 'statement') return { res, kind: 'none', text: res.kind, warn: [res.kind], csv: [] };
  let txns = res.txns.map(t => ({ ...t }));
  let checkSign = res.balanceSign || 1, flipped = false;
  const cardChoice = res.looksLikeCard ? (p.kind === 'card' ? 'negative' : 'bank') : null; // the user answers truthfully
  const page = () => {
    const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res: { ...res, balanceSign: checkSign }, typed: false });
    const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
    if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, res.opening, res.closing, res.newestFirst).conflict) { v.kind = 'bad'; v.text = 'Check the card charges (conflict)'; }
    if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
    return v;
  };
  let v = page();
  if (/press Flip signs/.test(v.text) && !/If the table shows the opposite/.test(v.text) && p.kind === 'loan') { // follow the page's advice on a loan / line of credit
    flipped = true; txns = txns.map(t => ({ ...t, amount: -t.amount })); checkSign = -checkSign; v = page(); v.followed = 'flip';
  }
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1);
  const w = [];
  if (res.badDates) w.push('badDates'); if (res.outOfPeriod) w.push('outOfPeriod'); if (txns.some(x => x.date > today)) w.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('year guessed');
  if (res.summarySkipped) w.push('summarySkipped ' + res.summarySkipped); if (res.dateOrderGuessed) w.push('order guessed');
  if (res.pendingSkipped) w.push('pending ' + res.pendingSkipped); if (res.unread && res.unread.length) w.push('unread ' + res.unread.length);
  const exp = txns.map(x => ({ ...x, amount: x.amount * cardSign }));
  const csvHead = toCSV(exp, 'standard', 'ISO').split('\r\n')[0]; // builds since v1.25 may add a Reference column at the end
  const csv = toCSV(exp, 'standard', 'ISO').trim().split('\r\n').slice(1).map(r => { const c = r.split(','); return [c[0], +c[c.length - (exp.some(t => t.balance != null) ? 2 : 1) - (csvHead.endsWith(',Reference') ? 1 : 0)]]; });
  // split format sign (as the page computes it) must agree with the standard export
  const splitSign = res.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1) : cardSign;
  const splitOk = txns.every(x => Math.sign(x.amount * splitSign) === Math.sign(x.amount * cardSign) || x.amount === 0);
  return { res, kind: v.kind, text: v.text, warn: w, csv, cardSign, flipped, splitOk, followed: v.followed };
}

const key = r => r[0] + '|' + r[1].toFixed(2);
let correct = 0, flagged = 0, silent = 0; const lines = [];
for (const p of all) {
  let s;
  try { s = simulate(p); } catch (e) { s = { kind: 'none', text: 'threw ' + e.message, warn: ['exception'], csv: [] }; }
  const got = s.csv.map(key).sort(), want = p.expect.map(key).sort();
  const amtsOk = got.length === want.length && got.every((g, i) => g.split('|')[1] === want[i].split('|')[1]) &&
    [...s.csv].map(r => r[1].toFixed(2)).sort().join() === p.expect.map(r => r[1].toFixed(2)).sort().join();
  const datesOk = got.join() === want.join();
  let cls;
  if (amtsOk && s.splitOk !== false) { cls = 'correct'; correct++; }
  else if (s.kind !== 'good' || s.warn.length) { cls = 'flagged'; flagged++; }
  else { cls = 'SILENT'; silent++; }
  lines.push(`${cls.padEnd(8)} ${p.id.padEnd(40)} rows ${s.csv.length}/${p.expect.length} dates ${datesOk ? 'ok' : 'DIFF'} verdict=${s.kind} card=${s.res && s.res.looksLikeCard ? s.res.cardConfidence : '-'}${s.followed ? ' followed=' + s.followed : ''} warn=[${s.warn.join('; ')}]\n         ${s.text}`);
  if (!amtsOk || !datesOk) lines.push(`         got  ${got.join(' ')}\n         want ${want.join(' ')}`);
}
console.log(lines.join('\n'));
console.log(`cert17: ${correct} correct, ${flagged} flagged, ${silent} silent`);
