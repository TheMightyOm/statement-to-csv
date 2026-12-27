// cert21 technical probes. Builds each synthetic statement as HTML, prints it to PDF with headless Chrome
// (cached in pdf/), extracts text with pdf.js, parses, and applies the page's verdict logic the way app.js does.
// Prints one line per probe and a final line: "cert21: N correct, N flagged, N silent".
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import { specs } from './specs.mjs';
import { handSpecs } from './hand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pdfDir = path.join(here, 'pdf'); fs.mkdirSync(pdfDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TODAY = process.env.CERT_TODAY || '2026-12-27';

async function pagesFor(s) {
  if (s.pages) return s.pages; // hand-placed text items
  const html = path.join(pdfDir, s.name + '.html'), pdf = path.join(pdfDir, s.name + '.pdf');
  const prev = fs.existsSync(html) ? fs.readFileSync(html, 'utf8') : null;
  if (prev !== s.html || !fs.existsSync(pdf)) {
    fs.writeFileSync(html, s.html);
    const r = spawnSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdf}`, 'file://' + html], { stdio: 'ignore', timeout: 60000 });
    if (!fs.existsSync(pdf)) throw new Error('Chrome did not write ' + pdf + ' (status ' + r.status + ')');
  }
  return extractPages(new Uint8Array(fs.readFileSync(pdf)));
}

// What the page shows, following app.js renderSummary(); for card-like results the user takes the recommended answer.
export function pageView(res, s) {
  const txns = res.txns.map(t => ({ ...t }));
  const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res: { ...res, balanceSign: res.balanceSign || 1, userFlipped: false }, typed: false });
  let choice = null, cardSign = 1;
  if (res.looksLikeCard) {
    // strong: "negative" is listed first and marked usual; weak: the page asks whether it is a card, so a user answers truthfully
    choice = res.cardConfidence === 'strong' ? 'negative' : (s.kind === 'card' ? 'negative' : 'bank');
    if (choice !== 'bank') cardSign = (choice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1;
  }
  const r = res;
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > TODAY) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && choice && choice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = 'deposit-like row on card'; }
  }
  if (v.kind === 'good' && r.looksLikeCard && choice && choice !== 'bank' && chargeEvidence(txns, res.opening, res.closing, res.newestFirst).conflict) { v.kind = 'bad'; v.text = 'card evidence conflict'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const warnings = [];
  if (r.badDates) warnings.push('badDates'); if (r.outOfPeriod) warnings.push('outOfPeriod'); if (txns.some(x => x.date > TODAY)) warnings.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) warnings.push('year guessed');
  if (r.summarySkipped) warnings.push('summarySkipped ' + r.summarySkipped); if (r.dateOrderGuessed) warnings.push('order guessed'); if (r.pendingSkipped) warnings.push('pending ' + r.pendingSkipped);
  if (r.unread && r.unread.length) warnings.push('unread ' + r.unread.length);
  const exported = txns.map(t => ({ date: t.date, amount: Math.round(t.amount * cardSign * 100) / 100, description: t.description }));
  return { v, choice, cardSign, warnings, exported };
}

function compare(got, want) {
  const key = x => x.date + '|' + x.amount.toFixed(2);
  const g = got.map(key), w = want.map(key);
  const amt = x => x.amount.toFixed(2);
  const missing = [...w], extra = [];
  for (const k of g) { const i = missing.indexOf(k); if (i >= 0) missing.splice(i, 1); else extra.push(k); }
  // amounts-and-signs view ignoring dates (dates are not checked by the tool)
  const ga = got.map(amt).sort(), wa = want.map(amt).sort();
  const amountsOk = ga.length === wa.length && ga.every((x, i) => x === wa[i]);
  // a loan may legitimately use the lender's view: every sign reversed
  const wf = want.map(x => (-x.amount).toFixed(2)).sort();
  const reversedOk = ga.length === wf.length && ga.every((x, i) => x === wf[i]);
  return { exact: !missing.length && !extra.length, amountsOk, reversedOk, missing, extra };
}

const all = [...specs, ...handSpecs];
let correct = 0, flagged = 0, silent = 0; const lines = [];
for (const s of all) {
  let res;
  try { res = parseStatement(await pagesFor(s), s.opts || {}); } catch (e) { lines.push(`ERROR  ${s.name}: ${e.message}`); flagged++; continue; }
  if (res.kind !== 'statement') { lines.push(`FLAGGED ${s.name}: kind=${res.kind} (no transactions shown${res.generic && res.generic.length ? ', generic table offered' : ''})`); flagged++; continue; }
  const view = pageView(res, s);
  const cmp = compare(view.exported, s.expect);
  const green = view.v.kind === 'good';
  const okAmounts = cmp.amountsOk || (s.kind === 'loan' && cmp.reversedOk);
  const tag = okAmounts && (cmp.exact || cmp.amountsOk) ? (cmp.exact ? 'CORRECT' : 'CORRECT(dates differ)') : green && !view.warnings.length ? 'SILENT' : 'FLAGGED';
  if (tag.startsWith('CORRECT')) correct++; else if (tag === 'SILENT') silent++; else flagged++;
  lines.push(`${tag.padEnd(21)} ${s.name}  rows ${view.exported.length}/${s.expect.length}  verdict=${view.v.kind} "${view.v.text.slice(0, 90)}"  card=${res.looksLikeCard ? res.cardConfidence + '/' + view.choice : '-'} liab=${res.liabilityHint} flipped=${res.flipped} open=${res.opening} close=${res.closing}${view.warnings.length ? '  warn=[' + view.warnings.join('; ') + ']' : ''}${!cmp.exact ? '  missing=' + JSON.stringify(cmp.missing.slice(0, 6)) + ' extra=' + JSON.stringify(cmp.extra.slice(0, 6)) : ''}`);
}
console.log(lines.join('\n'));
console.log(`cert21: ${correct} correct, ${flagged} flagged, ${silent} silent`);
