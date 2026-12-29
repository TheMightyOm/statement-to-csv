// Certifier-13: build each probe to PDF with headless Chrome, read it like the page does, and classify.
// correct = rows, dates and exported amounts all right; flagged = wrong but not shown green; SILENT = wrong and green.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargeEvidence, chargesArePositive } from '../../src/verdict.js';
import probes from './probes.mjs';

const dir = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];
const today = new Date().toISOString().slice(0, 10);

export function pageView(res, choice = 'negative') {
  const st = { txns: res.txns.map(t => ({ ...t })), opening: res.opening, closing: res.closing, newestFirst: res.newestFirst };
  const v = verdict({ ...st, res, typed: false });
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || st.txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  const cardChoice = res.looksLikeCard ? choice : null;
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(st.txns, st.opening, st.closing, st.newestFirst).conflict) v.kind = 'bad';
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(st.txns, st.opening, st.closing, st.newestFirst) ? -1 : 1);
  const exported = st.txns.map(x => ({ ...x, amount: Math.round(x.amount * cardSign * 100) / 100 }));
  const splitSign = res.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(st.txns, st.opening, st.closing, st.newestFirst) ? -1 : 1) : cardSign;
  const split = toCSV(st.txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split', 'ISO');
  const qb = toCSV(exported, 'quickbooks', 'MDY');
  const xero = toCSV(exported, 'xero', 'DMY');
  const warnings = [];
  if (res.unread && res.unread.length) warnings.push(`${res.unread.length} unread`);
  if (res.summarySkipped) warnings.push(`${res.summarySkipped} summary-skipped`);
  if (res.pendingSkipped) warnings.push(`${res.pendingSkipped} pending`);
  return { v, exported, split, qb, xero, warnings, cardSign };
}

function compare(got, exp, unordered) {
  const key = x => x.date + '|' + x.amount.toFixed(2);
  const errs = [];
  if (got.length !== exp.length) errs.push(`rows ${got.length} vs ${exp.length}`);
  if (unordered) {
    const a = got.map(key).sort(), b = exp.map(key).sort();
    const miss = b.filter(k => !a.includes(k)), extra = a.filter(k => !b.includes(k));
    if (miss.length) errs.push('missing ' + miss.join(', '));
    if (extra.length) errs.push('extra ' + extra.join(', '));
  } else {
    for (let i = 0; i < Math.max(got.length, exp.length); i++) if (!got[i] || !exp[i] || key(got[i]) !== key(exp[i])) { errs.push(`row ${i + 1}: got ${got[i] ? key(got[i]) : '-'} exp ${exp[i] ? key(exp[i]) : '-'}`); if (errs.length > 5) break; }
  }
  return errs;
}

let correct = 0, flagged = 0, silent = 0, conv = 0;
for (const p of probes) {
  if (only && !p.name.includes(only)) continue;
  const htmlPath = path.join(dir, p.name + '.html'), pdfPath = path.join(dir, p.name + '.pdf');
  // Write and print only when something changed, so test runs never rewrite committed files.
  const htmlChanged = !fs.existsSync(htmlPath) || fs.readFileSync(htmlPath, 'utf8') !== p.html;
  if (htmlChanged) fs.writeFileSync(htmlPath, p.html);
  if (!fs.existsSync(pdfPath) || htmlChanged || process.env.REBUILD) {
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdfPath}`, 'file://' + htmlPath], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  }
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdfPath)));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { console.log(`FLAGGED ${p.name}: kind ${res.kind}`); flagged++; continue; }
  const pv = pageView(res);
  const errs = compare(pv.exported, p.expected, p.unordered);
  const green = pv.v.kind === 'good';
  const cardNote = res.looksLikeCard ? ` card=${res.cardConfidence}` : '';
  const info = `[${pv.v.kind}] ${pv.v.text.slice(0, 90)}${cardNote}${pv.warnings.length ? ' warn=' + pv.warnings.join(',') : ''} o=${res.opening} c=${res.closing}`;
  if (!errs.length) { correct++; console.log(`OK      ${p.name} ${info}`); }
  else if (p.conventionOnly && green) { conv++; console.log(`CONVENTION ${p.name} ${info}\n    ${errs.join('\n    ')}`); }
  else if (green) { silent++; console.log(`SILENT  ${p.name} ${info}\n    ${errs.join('\n    ')}`); }
  else { flagged++; console.log(`FLAGGED ${p.name} ${info}\n    ${errs.join('\n    ')}`); }
  if (process.env.SHOW) { for (const t of res.txns) console.log('   ', t.date, t.amount, t.balance, '|', t.description); console.log('    unread:', JSON.stringify(res.unread)); }
}
console.log(`cert13: ${correct} correct, ${flagged} flagged, ${silent} silent, ${conv} sign-convention`);
