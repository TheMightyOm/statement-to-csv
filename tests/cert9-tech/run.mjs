// cert9 harness: parse each probe PDF like the page does, apply the page's verdict / date-doubt / warning
// logic and the card choice "negative" (the page's recommendation for QuickBooks and Xero), then compare
// with the expected rows. SILENT = wrong rows/dates/amounts/signs shown green with no warning.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { pageView } from './run-lib.mjs';
const dir = new URL('.', import.meta.url).pathname;
const specs = JSON.parse(fs.readFileSync(dir + 'expected.json', 'utf8'));
const only = process.argv[2];
function compare(out, exp, unordered) {
  const a = out.map(t => [t.date, t.amount]), b = exp.map(x => [x[0], Math.round(x[1] * 100) / 100]);
  const key = x => x[0] + '|' + x[1].toFixed(2);
  const A = unordered ? a.map(key).sort() : a.map(key), B = unordered ? b.map(key).sort() : b.map(key);
  const diffs = [];
  for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) diffs.push(`#${i + 1} got ${A[i] ?? '-'} want ${B[i] ?? '-'}`);
  return diffs;
}
let silent = 0, correct = 0, flagged = 0, results = [];
for (const s of specs) {
  if (only && !s.name.includes(only)) continue;
  const pages = await extractPages(new Uint8Array(fs.readFileSync(dir + 'pdf/' + s.name + '.pdf')));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { console.log(`FLAGGED  ${s.name}: kind=${res.kind}`); flagged++; results.push({ name: s.name, status: 'flagged', kind: res.kind }); continue; }
  const pv = pageView(res, s.opening !== undefined && res.opening == null ? { opening: s.opening } : {});
  const diffs = compare(pv.out, s.exp, s.unordered);
  const ok = !diffs.length;
  const isSilent = !ok && pv.kind === 'good' && !pv.warn.length;
  const status = ok ? (pv.kind === 'good' ? 'CORRECT-green' : `CORRECT-${pv.kind}`) : isSilent ? 'SILENT' : `WRONG-flagged(${pv.kind})`;
  if (ok) correct++; else if (isSilent) silent++; else flagged++;
  results.push({ name: s.name, status, verdict: pv.text, warn: pv.warn, diffs: diffs.slice(0, 6), card: res.looksLikeCard ? res.cardConfidence : null, sign: pv.sign, open: res.opening, close: res.closing, order: res.dateOrder, year: res.year });
  console.log(`${status.padEnd(22)} ${s.name}  rows ${pv.out.length}/${s.exp.length} card=${res.looksLikeCard ? res.cardConfidence : '-'} | ${pv.text.slice(0, 110)} | warn=${pv.warn.join(',')}`);
  if (diffs.length) console.log('      ' + diffs.slice(0, 6).join('; '));
  if (process.env.CSV) console.log(toCSV(pv.out, process.env.CSV));
}
fs.writeFileSync(dir + '../.out/cert9-results.json', JSON.stringify(results, null, 1));
console.log(`cert9: ${correct} correct, ${flagged} flagged/wrong-visible, ${silent} silent`);
