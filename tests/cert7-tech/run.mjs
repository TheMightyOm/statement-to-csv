// cert7 runner: parse each probe PDF as the page does, apply the page's card recommendation (negative charges),
// export CSV, and compare with the expected rows. SILENT = wrong output shown as Verified with no warning.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const here = new URL('.', import.meta.url).pathname;
const only = process.argv[2];
const out = [];
export function pageView(res, cardChoice = 'negative', today = '2026-12-27') {
  const txns = res.txns.map(t => ({ ...t }));
  const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false });
  const w = [];
  if (res.badDates) w.push('badDates'); if (res.outOfPeriod) w.push('outOfPeriod');
  if (txns.some(x => x.date > today)) w.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('yearGuessed');
  if (res.summarySkipped) w.push('summarySkipped'); if (res.dateOrderGuessed) w.push('dateOrderAmbiguous'); if (res.pendingSkipped) w.push('pending');
  if (res.unread && res.unread.length) w.push(`unread:${res.unread.length}`);
  let sign = 1;
  if (res.looksLikeCard && cardChoice !== 'bank') sign = (cardChoice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1;
  const exported = txns.map(x => ({ ...x, amount: Math.round(x.amount * sign * 100) / 100 }));
  return { v, w, sign, exported };
}
for (const f of fs.readdirSync(here + 'pdf').filter(f => f.endsWith('.pdf') && (!only || f.includes(only))).sort()) {
  const name = f.replace('.pdf', '');
  const exp = JSON.parse(fs.readFileSync(here + 'expected/' + name + '.json'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(here + 'pdf/' + f)));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { out.push({ name, cls: 'FLAGGED (no statement: ' + res.kind + ')' }); console.log(name, res.kind); continue; }
  // a bank statement shown with the card question: the user would pick "not a card statement"
  const choice = exp.kind === 'card' ? 'negative' : 'bank';
  const { v, w, sign, exported } = pageView(res, choice);
  const errs = [];
  if (exported.length !== exp.rows.length) errs.push(`rows ${exported.length} vs ${exp.rows.length}`);
  for (let i = 0; i < Math.min(exported.length, exp.rows.length); i++) {
    const a = exported[i], e = exp.rows[i];
    if (a.date !== e.date) errs.push(`row ${i + 1} date ${a.date} != ${e.date}`);
    if (Math.abs(a.amount - e.amount) > 0.001) errs.push(`row ${i + 1} amount ${a.amount} != ${e.amount} (${a.description})`);
    const nd = s => s.toUpperCase().replace(/\s+/g, " "); if (!nd(a.description).startsWith(nd(e.desc).slice(0, 12))) errs.push(`row ${i + 1} desc "${a.description}" != "${e.desc}"`);
  }
  const csv = toCSV(exported, 'quickbooks', res.dateOrder === 'DMY' ? 'DMY' : 'MDY');
  const warned = v.kind !== 'good' || w.length > 0;
  const cls = !errs.length ? (v.kind === 'good' ? 'PASS' : `PASS (verdict ${v.kind})`) : warned ? 'FLAGGED' : 'SILENT';
  out.push({ name, cls, verdict: v.text, warnings: w, card: res.looksLikeCard ? res.cardConfidence : null, sign, opening: res.opening, closing: res.closing, errs: errs.slice(0, 8), rows: exported.length, csvHead: csv.split('\r\n').slice(0, 3) });
  console.log(`${cls.padEnd(22)} ${name}  rows ${exported.length}/${exp.rows.length}  card=${res.looksLikeCard ? res.cardConfidence : '-'} sign=${sign}  ${v.text.slice(0, 90)}  ${w.join(',')}`);
  for (const e of errs.slice(0, 6)) console.log('     ', e);
}
fs.writeFileSync(here + '../.out/cert7-results.json', JSON.stringify(out, null, 1));
const silent = out.filter(x => x.cls === 'SILENT').length;
console.log(`cert7: ${out.filter(x => x.cls.startsWith('PASS')).length}/${out.length} correct, ${silent} silent`);
process.exitCode = silent ? 1 : 0;
