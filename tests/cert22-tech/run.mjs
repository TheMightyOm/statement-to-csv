// cert22 runner: prints each probe's HTML to PDF (headless Chrome, only when missing), extracts it with
// pdf.js as the page does, parses it, simulates the page's verdict, card choice and export, and classifies:
//   correct = every row, amount and sign right in the exported CSV
//   flagged = something wrong, but the page does not say plain green "Verified" without warnings
//   silent  = wrong amounts/signs or missing/duplicated rows shown as green "Verified" with no warning
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import { probes } from './probes.mjs';

const dir = path.dirname(new URL(import.meta.url).pathname), pdfDir = path.join(dir, 'pdf');
fs.mkdirSync(pdfDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];

// The page's own result logic (docs/app.js renderSummary + download), without the DOM.
export function pageView(res, { cardChoice, typed, flip } = {}) {
  let txns = res.txns.map(t => ({ ...t }));
  const opening = typed && typed.opening !== undefined ? typed.opening : res.opening;
  const closing = typed && typed.closing !== undefined ? typed.closing : res.closing;
  let checkSign = res.balanceSign || 1;
  if (flip) { for (const x of txns) x.amount = -x.amount; checkSign = -checkSign; }
  const choice = res.looksLikeCard ? cardChoice : null;
  const cardSign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: !!flip }, typed: !!typed });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && res.looksLikeCard && choice && choice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, res.newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign.`; }
  }
  if (v.kind === 'good' && res.looksLikeCard && choice && choice !== 'bank' && chargeEvidence(txns, opening, closing, res.newestFirst).conflict) { v.kind = 'bad'; v.text = 'Check the card charges (conflict).'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const w = [];
  if (res.badDates) w.push('bad dates'); if (res.outOfPeriod) w.push('out of period'); if (txns.some(x => x.date > today0)) w.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('year guessed');
  if (res.summarySkipped) w.push('summary rows skipped'); if (res.dateOrderGuessed) w.push('order ambiguous'); if (res.pendingSkipped) w.push('pending skipped');
  if (res.unread && res.unread.length) w.push(`${res.unread.length} unread`);
  const exported = txns.map(x => ({ ...x, amount: Math.round(x.amount * cardSign * 100) / 100 }));
  return { v, w, exported, cardSign, csv: toCSV(exported, 'standard') };
}

let correct = 0, flagged = 0, silent = 0; const lines = [];
for (const p of probes.filter(p => !only || p.id.includes(only))) {
  let pages = p.pages;
  if (!pages) {
    const h = path.join(dir, p.id + '.html'), pdf = path.join(pdfDir, p.id + '.pdf');
    if (!fs.existsSync(h) || fs.readFileSync(h, 'utf8') !== p.html) { fs.writeFileSync(h, p.html); if (fs.existsSync(pdf)) fs.unlinkSync(pdf); }
    if (!fs.existsSync(pdf)) execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
    pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  }
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { const ok = false; flagged++; lines.push(`FLAGGED  ${p.id}: kind ${res.kind}`); continue; }
  // A user answers the card question truthfully: "charges negative" (the recommended choice) on a card, "not a card" on a bank account.
  const choice = res.looksLikeCard ? (p.kind === 'card' ? 'negative' : 'bank') : null;
  const view = pageView(res, { cardChoice: choice });
  const got = view.exported, exp = p.rows;
  const errs = [];
  if (got.length !== exp.length) errs.push(`rows ${got.length} vs ${exp.length}`);
  const amtWrong = (sgn) => exp.some((e, i) => !got[i] || Math.abs(got[i].amount - sgn * e.amount) > 0.001);
  const wrongAmt = p.kind === 'loan' ? amtWrong(1) && amtWrong(-1) : amtWrong(1);
  if (wrongAmt) errs.push('amounts: ' + exp.map((e, i) => got[i] && Math.abs(got[i].amount - e.amount) > 0.001 ? `#${i + 1} ${got[i].amount} vs ${e.amount}` : '').filter(Boolean).slice(0, 5).join(', '));
  const dateErr = exp.filter((e, i) => got[i] && got[i].date !== e.date).length;
  const green = view.v.kind === 'good' && !view.w.length;
  const tag = !errs.length ? 'correct' : green ? 'SILENT' : 'flagged';
  if (tag === 'correct') correct++; else if (tag === 'SILENT') silent++; else flagged++;
  lines.push(`${tag.padEnd(8)} ${p.id}: ${got.length}/${exp.length} rows; verdict ${view.v.kind}: "${view.v.text.slice(0, 110)}"${view.w.length ? ' warnings[' + view.w.join('; ') + ']' : ''}${res.looksLikeCard ? ` card(${res.cardConfidence}) choice=${choice} sign=${view.cardSign}` : ''}${res.liabilityHint ? ' liabilityHint' : ''}${dateErr ? ` DATES WRONG x${dateErr}` : ''}${errs.length ? '\n         ' + errs.join(' | ') : ''}`);
}
console.log(lines.join('\n'));
console.log(`cert22: ${correct} correct, ${flagged} flagged, ${silent} silent`);
