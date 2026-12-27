// cert6 probe runner: parses each PDF the way docs/app.js does, applies the page's verdict, warnings and
// card choice ("charges as negative amounts", the recommended option), and compares the exported rows.
// PASS / VISIBLE (wrong, but the verdict or a warning says so) / SILENT (wrong, shown as Verified, no warning) / MISSING
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const dir = path.dirname(new URL(import.meta.url).pathname);
const TODAY = '2026-12-27', verbose = process.argv.includes('-v'), only = process.argv.slice(2).find(a => !a.startsWith('-'));
const eq = (a, b) => Math.abs(a - b) < 0.005;
function warnings(r, txns) {
  const w = [];
  if (r.badDates) w.push('badDates'); if (r.outOfPeriod) w.push('outOfPeriod');
  if (txns.some(x => x.date > TODAY)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('yearGuessed');
  if (r.summarySkipped) w.push('summarySkipped'); if (r.dateOrderGuessed) w.push('dateOrderGuessed'); if (r.pendingSkipped) w.push('pendingSkipped=' + r.pendingSkipped);
  if (r.unread?.length) w.push('unread=' + r.unread.length);
  return w;
}
let silent = 0;
for (const f of fs.readdirSync(path.join(dir, 'pdf')).filter(f => f.endsWith('.pdf')).sort()) {
  const name = f.replace('.pdf', ''); if (only && !name.includes(only)) continue;
  const exp = JSON.parse(fs.readFileSync(path.join(dir, 'expected', name + '.json')));
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, 'pdf', f)))));
  if (r.kind !== 'statement') { console.log(`MISSING  ${name} kind=${r.kind}`); continue; }
  const v = verdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, typed: false });
  const cp = r.looksLikeCard ? chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst) : null;
  const choice = !r.looksLikeCard ? null : exp.card ? 'negative' : 'bank';
  const sign = choice === 'negative' ? (cp ? -1 : 1) : 1;
  const out = r.txns.map(x => ({ date: x.date, amount: Math.round(x.amount * sign * 100) / 100, description: x.description }));
  const key = x => x.date + ' ' + x.amount.toFixed(2);
  let got = out.map(key), want = exp.rows.map(key);
  if (exp.unordered) { got = [...got].sort(); want = [...want].sort(); }
  const diffs = [];
  if (got.length !== want.length) diffs.push(`rows ${got.length}/${want.length}`);
  for (let i = 0; i < Math.max(got.length, want.length); i++) if (got[i] !== want[i]) diffs.push(`#${i + 1} got ${got[i]} want ${want[i]}`);
  const w = warnings(r, r.txns);
  const cls = !diffs.length ? 'PASS' : (v.kind === 'good' && !w.length) ? 'SILENT' : 'VISIBLE';
  if (cls === 'SILENT') silent++;
  console.log(`${cls.padEnd(8)} ${name.padEnd(36)} ${r.txns.length} rows | ${v.text.split(':')[0]} | card=${r.looksLikeCard ? r.cardConfidence : 'no'}${r.looksLikeCard ? ' chargesPositive=' + cp + ' choice=' + choice : ''} | open=${r.opening} close=${r.closing} | warn=[${w.join(',')}]`);
  if (diffs.length) console.log('         ' + diffs.slice(0, 6).join('; '));
  if (verbose) { for (const x of out) console.log('           ', x.date, x.amount.toFixed(2), x.description.slice(0, 60)); if (r.unread?.length) console.log('          unread:', r.unread.map(u => u.text)); console.log('          verdict:', v.text); console.log(toCSV(out, 'quickbooks').split('\r\n').slice(0, 3).join(' | ')); }
}
console.log(`silent: ${silent}`);
process.exitCode = silent ? 1 : 0;
