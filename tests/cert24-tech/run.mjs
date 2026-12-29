// cert24 probe runner: renders each synthetic statement to PDF with headless Chrome (cached), extracts
// text with pdf.js, parses it, applies the page's verdict logic (as in docs/app.js renderSummary), and
// compares the exported amounts with the statement's own data.
//   correct = every row present once with the right amount and sign (after the page's recommended card choice)
//   flagged = something is wrong but the page says so (verdict not green, or a related warning)
//   silent  = wrong rows/amounts/signs under a green "Verified" with no related warning
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import statements from './statements.mjs';
import hand from './hand.mjs';

const dir = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];

export function pageView(res, choice) {
  // mirrors docs/app.js show() + renderSummary() for a fresh load
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, newestFirst = res.newestFirst, checkSign = res.balanceSign || 1;
  const cardChoice = res.looksLikeCard ? choice : null;
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: false }, typed: false });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && res.looksLikeCard && cardChoice === 'bank' && res.cardConfidence === 'strong') { v.kind = 'bad'; v.text = 'card+bank'; }
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit`; }
  }
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = 'card conflict'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const w = [];
  if (res.badDates) w.push('bad dates'); if (res.outOfPeriod) w.push('out of period');
  if (txns.some(x => x.date > today0)) w.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('year guessed');
  if (res.summarySkipped) w.push(`${res.summarySkipped} rows left out as repeats`);
  if (res.dateOrderGuessed) w.push('date order ambiguous');
  if (res.pendingSkipped) w.push(`${res.pendingSkipped} pending left out`);
  const exported = txns.map(x => ({ date: x.date, amount: Math.round(x.amount * cardSign * 100) / 100, description: x.description }));
  return { v, w, exported, cardSign, unread: res.unread || [], csv: toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), 'standard') };
}

function compare(exp, got) {
  const errs = [];
  const key = r => r.date + ' ' + r.amt.toFixed(2);
  const e = exp.map(key), g = got.map(r => r.date + ' ' + r.amount.toFixed(2));
  const left = [...g];
  const missing = []; for (const k of e) { const i = left.indexOf(k); if (i >= 0) left.splice(i, 1); else missing.push(k); }
  if (missing.length) errs.push('missing/wrong: ' + missing.join(', '));
  if (left.length) errs.push('extra/wrong: ' + left.join(', '));
  // amounts-only view (dates aren't checked by the page): what matters for "silent"
  const ea = exp.map(r => r.amt.toFixed(2)).sort(), ga = got.map(r => r.amount.toFixed(2)).sort();
  const amountsOk = ea.join() === ga.join();
  return { errs, amountsOk };
}

async function pdfFor(s) {
  const h = crypto.createHash('sha1').update(s.html).digest('hex').slice(0, 10);
  const htmlP = path.join(dir, s.name + '.html'), pdfP = path.join(dir, s.name + '.pdf'), stamp = path.join(dir, '.' + s.name + '.hash');
  fs.writeFileSync(htmlP, s.html);
  if (!fs.existsSync(pdfP) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== h) {
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdfP}`, 'file://' + htmlP], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
    fs.writeFileSync(stamp, h);
  }
  return extractPages(new Uint8Array(fs.readFileSync(pdfP)));
}

let correct = 0, flagged = 0, silent = 0; const lines = [];
const cases = [...statements.map(s => ({ ...s, src: 'pdf' })), ...hand.map(s => ({ ...s, src: 'items' }))];
for (const s of cases) {
  if (only && !s.name.includes(only)) continue;
  const pages = s.src === 'pdf' ? await pdfFor(s) : s.pages;
  let res; try { res = parseStatement(pages); } catch (e) { lines.push(`FLAGGED ${s.name}: parser threw ${e.message}`); flagged++; continue; }
  if (res.kind !== 'statement') { lines.push(`FLAGGED ${s.name}: kind=${res.kind} (visible)`); flagged++; continue; }
  const pv = pageView(res, 'negative');
  const { errs, amountsOk } = compare(s.rows, pv.exported);
  const green = pv.v.kind === 'good';
  const info = `verdict=${pv.v.kind} "${pv.v.text.slice(0, 90)}" warnings=[${pv.w.join('; ')}] card=${res.looksLikeCard ? res.cardConfidence : 'no'} sign=${pv.cardSign} rows=${pv.exported.length}/${s.rows.length} open=${res.opening} close=${res.closing} unread=${pv.unread.length}`;
  let cls;
  if (!errs.length) cls = 'CORRECT';
  else if (!green || (pv.w.length && !amountsOk && pv.w.some(x => /left out|pending/.test(x)))) cls = 'FLAGGED';
  else if (amountsOk) cls = 'FLAGGED'; // only dates differ (dates aren't checked; recorded below)
  else cls = 'SILENT';
  if (s.liability && green) cls = 'SILENT'; // a loan must carry the sign note
  if (cls === 'CORRECT') correct++; else if (cls === 'FLAGGED') flagged++; else silent++;
  lines.push(`${cls} ${s.name}: ${info}${errs.length ? '\n     ' + errs.join('\n     ') : ''}${s.limit ? ' [documented limit: ' + s.limit + ']' : ''}`);
}
console.log(lines.join('\n'));
console.log(`cert24: ${correct} correct, ${flagged} flagged, ${silent} silent`);
