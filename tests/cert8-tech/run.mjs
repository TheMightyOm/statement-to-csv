// cert8 evaluator: parse each probe PDF, apply the page's verdict and warnings, simulate the card question
// (recommended option: charges negative), export QuickBooks CSV, and classify correct / flagged / SILENT.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const dir = new URL('./', import.meta.url).pathname;
const only = process.argv[2];
let nOk = 0, nFlag = 0, nSilent = 0;
export function warningsOf(r, txns) {
  const w = [];
  if (r.badDates) w.push('badDates');
  if (r.outOfPeriod) w.push('outOfPeriod');
  const today = new Date().toISOString().slice(0, 10);
  if (txns.some(x => x.date > today)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('yearGuessed');
  if (r.summarySkipped) w.push('summarySkipped');
  if (r.dateOrderGuessed) w.push('orderAmbiguous');
  if (r.pendingSkipped) w.push('pending');
  if (r.unread && r.unread.length) w.push(`unread${r.unread.length}`);
  return w;
}
export function evaluate(name, r, exp) {
  const out = { name };
  if (r.kind !== 'statement') { out.cls = 'FLAGGED'; out.msg = `kind=${r.kind} (visible error/generic table)`; return out; }
  const v = verdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, typed: false });
  let sign = 1, cardNote = '';
  if (r.looksLikeCard) { const pos = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst); sign = pos ? -1 : 1; cardNote = `card(${r.cardConfidence}) chargesPositive=${pos}`; }
  const shown = r.txns.map(t => ({ ...t, amount: Math.round(t.amount * sign * 100) / 100 }));
  const errs = [];
  if (shown.length !== exp.rows.length) errs.push(`rows ${shown.length} vs ${exp.rows.length}`);
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (let i = 0; i < Math.min(shown.length, exp.rows.length); i++) {
    const a = shown[i], e = exp.rows[i], b = [];
    if (a.date !== e.date) b.push(`date ${a.date}!=${e.date}`);
    if (Math.abs(a.amount - e.amt) > 0.001) b.push(`amt ${a.amount}!=${e.amt}`);
    if (norm(a.description) !== norm(e.desc)) b.push(`desc "${a.description}"!="${e.desc}"`);
    if (b.length) errs.push(`row ${i + 1}: ` + b.join('; '));
  }
  if (exp.card && !r.looksLikeCard) errs.push('card not detected (no question; signs as printed)');
  if (!exp.card && r.looksLikeCard) errs.push(`bank statement detected as card (${r.cardConfidence})`);
  const w = warningsOf(r, r.txns);
  const qb = toCSV(shown, 'quickbooks', 'MDY').split('\r\n').slice(1, 3).join(' | ');
  const numErrs = errs.filter(e => !/desc/.test(e) || /date|amt|rows/.test(e));
  out.verdict = v.text.slice(0, 70); out.kind = v.kind; out.warn = w; out.card = cardNote; out.errs = errs; out.qb = qb;
  out.opening = r.opening; out.closing = r.closing;
  if (!numErrs.length) out.cls = errs.length ? 'OK(desc)' : 'OK';
  else out.cls = (v.kind === 'good' && !w.length && !(r.looksLikeCard && /card not|as card/.test(errs.join()))) ? 'SILENT' : 'FLAGGED';
  if (r.looksLikeCard && !exp.card) out.cls = v.kind === 'good' && numErrs.length ? 'SILENT-if-negative-chosen' : out.cls;
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of fs.readdirSync(dir).filter(f => /^S\d+.*\.pdf$/.test(f) && (!only || f.includes(only))).sort()) {
    const exp = JSON.parse(fs.readFileSync(dir + f.replace('.pdf', '.json')));
    const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(dir + f))));
    const o = evaluate(f.replace('.pdf', ''), r, exp);
    if (/^OK/.test(o.cls)) nOk++; else if (/SILENT/.test(o.cls)) nSilent++; else nFlag++;
    console.log(`${o.cls.padEnd(9)} ${o.name}  [${o.kind}] ${o.verdict || o.msg} ${o.warn ? 'warn=' + o.warn.join(',') : ''} ${o.card || ''} open=${o.opening} close=${o.closing}`);
    for (const e of (o.errs || []).slice(0, 6)) console.log('     ' + e);
  }
  console.log(`cert8: ${nOk} correct, ${nFlag} flagged-wrong, ${nSilent} silent`);
}
