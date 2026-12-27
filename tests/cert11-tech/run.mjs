// cert11 probes: parse each synthetic PDF the way the page does and classify correct / flagged / SILENT.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const DIR = new URL('./cases/', import.meta.url).pathname;
const only = process.argv[2];
const ids = JSON.parse(fs.readFileSync(DIR + 'index.json', 'utf8')).map(c => c.id).filter(id => !only || id.includes(only));
const today = new Date().toISOString().slice(0, 10);
function csvCells(l) { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
// what the page shows (mirrors docs/app.js renderSummary + cardSignFor + download)
export function pageView(res, choice) {
  if (res.kind !== 'statement') return { kind: res.kind, verdict: 'none', text: res.kind, rows: [] };
  const txns = res.txns.map(t => ({ ...t }));
  const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false });
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const warn = [];
  if (res.badDates) warn.push('badDates'); if (res.outOfPeriod) warn.push('outOfPeriod'); if (txns.some(x => x.date > today)) warn.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) warn.push('yearGuessed');
  if (res.summarySkipped) warn.push('summarySkipped'); if (res.dateOrderGuessed) warn.push('orderGuessed'); if (res.pendingSkipped) warn.push('pending');
  if (res.unread && res.unread.length) warn.push(`unread:${res.unread.length}`);
  let sign = 1;
  if (res.looksLikeCard && choice && choice !== 'bank') sign = (choice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1;
  const csv = toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), 'standard', 'ISO');
  const rows = csv.trim().split('\r\n').slice(1).map(l => { const c = csvCells(l); return { date: c[0], amount: +c[2], desc: c[1] }; });
  return { kind: res.kind, verdict: v.kind, text: v.text, warn, rows, card: res.looksLikeCard ? res.cardConfidence : null, sign };
}
let correct = 0, flagged = 0, silent = 0, greenWarn = 0; const lines = [];
for (const id of ids) {
  const exp = JSON.parse(fs.readFileSync(DIR + id + '.json', 'utf8'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(DIR + id + '.pdf')));
  const res = parseStatement(pages);
  // follow the page's recommendation: cards -> "negative" charges (QuickBooks/Xero), bank -> as shown
  const choice = res.looksLikeCard ? (exp.kind === 'card' ? 'negative' : 'bank') : null;
  const pv = pageView(res, choice);
  const want = exp.rows.map(r => ({ date: r.date, amount: exp.kind === 'card' ? -r.amount : r.amount }));
  const diffs = [];
  if (pv.rows.length !== want.length) diffs.push(`rows ${pv.rows.length}/${want.length}`);
  for (let i = 0; i < Math.max(pv.rows.length, want.length); i++) {
    const a = pv.rows[i], b = want[i];
    if (!a || !b || a.date !== b.date || Math.abs(a.amount - b.amount) > 0.005) diffs.push(`#${i + 1} got ${a ? a.date + ' ' + a.amount : '-'} want ${b ? b.date + ' ' + b.amount : '-'}`);
  }
  const ok = !diffs.length;
  let cls;
  if (ok) { cls = 'CORRECT'; correct++; }
  else if (pv.verdict === 'good' && !pv.warn.length) { cls = 'SILENT'; silent++; }
  else if (pv.verdict === 'good') { cls = 'WRONG-GREEN-WITH-WARNING'; greenWarn++; }
  else { cls = 'FLAGGED'; flagged++; }
  lines.push(`${cls.padEnd(26)} ${id.padEnd(34)} verdict=${pv.verdict} card=${pv.card} sign=${pv.sign} warn=[${pv.warn}] "${(pv.text || '').slice(0, 90)}"` + (diffs.length ? '\n      ' + diffs.slice(0, 6).join('; ') : ''));
}
console.log(lines.join('\n'));
console.log(`cert11: ${correct} correct, ${flagged} flagged, ${greenWarn} green-with-warning, ${silent} silent`);
if (silent) process.exitCode = 1;
