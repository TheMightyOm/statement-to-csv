// cert5-tech runner. Emulates the page (verdict, warnings, card-charge choice, CSV) and compares with truth.
//   PASS       rows, dates, amounts and signs right (card: CSV with "negative" choice matches truth)
//   VISIBLE    something is wrong, but the verdict isn't "Verified" or a warning/unread list is shown
//   SILENT     something is wrong while the verdict is "Verified" and nothing warns
//   FALSE-ALARM rows right, but the verdict says Check needed / Partly verified or a warning is shown
// Usage: node tests/cert5-tech/run.mjs [filter] [-v]
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const dir = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.find(a => !a.startsWith('-'));
const TODAY = '2026-12-27';

export function emulate(res, opts = {}) {
  if (res.kind !== 'statement') return { kind: res.kind };
  const txns = res.txns.map(t => ({ ...t }));
  const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false });
  const w = [];
  if (res.badDates) w.push(`badDates ${res.badDates}`);
  if (res.outOfPeriod) w.push(`outOfPeriod ${res.outOfPeriod}`);
  const fut = txns.filter(x => x.date > TODAY).length; if (fut) w.push(`future ${fut}`);
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('year guessed');
  if (res.summarySkipped) w.push(`summarySkipped ${res.summarySkipped}`);
  if (res.dateOrderGuessed) w.push('dateOrderGuessed');
  if (res.pendingSkipped) w.push(`pendingSkipped ${res.pendingSkipped}`);
  if (res.unread && res.unread.length) w.push(`unread ${res.unread.length}`);
  let sign = 1;
  if (res.looksLikeCard) sign = (opts.choice || 'negative') === 'negative' === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1;
  const out = txns.map(x => ({ ...x, amount: x.amount * sign }));
  return { kind: 'statement', verdict: v, warnings: w, card: res.looksLikeCard, out, csv: toCSV(out, 'quickbooks') };
}

export function compare(out, truth) {
  const errs = [];
  if (out.length !== truth.rows.length) errs.push(`rows ${out.length} vs ${truth.rows.length}`);
  const n = Math.min(out.length, truth.rows.length);
  for (let i = 0; i < n; i++) {
    const a = out[i], e = truth.rows[i];
    if (a.date !== e.date) errs.push(`row ${i + 1} date ${a.date} != ${e.date}`);
    if (Math.abs(a.amount - e.amount) > 0.001) errs.push(`row ${i + 1} amount ${a.amount} != ${e.amount}`);
  }
  return errs;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const tally = {};
  for (const f of fs.readdirSync(path.join(dir, 'pdf')).filter(f => f.endsWith('.pdf') && (!only || f.includes(only))).sort()) {
    const name = f.replace('.pdf', '');
    const truth = JSON.parse(fs.readFileSync(path.join(dir, 'expected', name + '.json')));
    const pages = await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, 'pdf', f))));
    const res = parseStatement(pages);
    const em = emulate(res);
    let cls, errs = [];
    if (em.kind !== 'statement') { cls = 'MISSING'; errs = [em.kind]; }
    else {
      errs = compare(em.out, truth);
      if (truth.card && !em.card) errs.push('not detected as a card (no charges choice offered)');
      const good = em.verdict.kind === 'good', quiet = !em.warnings.length;
      cls = errs.length ? (good && quiet ? 'SILENT' : 'VISIBLE') : (good && quiet ? 'PASS' : (good ? 'PASS (warn)' : 'FALSE-ALARM'));
      if (!errs.length && !good) cls = 'PASS-UNVERIFIED';
      if (!errs.length && em.verdict.kind === 'bad') cls = 'FALSE-ALARM';
    }
    tally[cls.split(' ')[0]] = (tally[cls.split(' ')[0]] || 0) + 1;
    console.log(`${cls.padEnd(16)} ${name}  rows ${em.out?.length ?? 0}/${truth.rows.length}  pages ${pages.length}  | ${em.verdict?.text ?? ''} ${em.warnings?.length ? '| warn: ' + em.warnings.join(', ') : ''}`);
    if (errs.length) console.log('    ' + errs.slice(0, 8).join('\n    '));
    if (verbose) { for (const t of em.out || []) console.log('     ', t.date, t.amount, t.balance, t.description); console.log('     opening', res.opening, 'closing', res.closing, 'card', res.looksLikeCard, 'unread', JSON.stringify(res.unread)); }
  }
  console.log(JSON.stringify(tally));
}
