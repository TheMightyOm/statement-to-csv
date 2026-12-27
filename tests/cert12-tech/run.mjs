// cert12 runner: parse each probe PDF like the page does, apply the page's verdict logic and the
// recommended card choice, then compare the exported amounts and signs with the expected ones.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { pageView } from './view.mjs';
const DIR = new URL('./out/', import.meta.url).pathname;
const only = process.argv[2];
const names = fs.readdirSync(DIR).filter(f => f.endsWith('.pdf')).map(f => f.slice(0, -4)).filter(n => !only || n.includes(only)).sort();

const key = a => a.map(x => x.toFixed(2)).sort().join(',');
let ok = 0, flagged = 0, greenWarn = 0, silent = 0; const lines = [];
for (const n of names) {
  const exp = JSON.parse(fs.readFileSync(DIR + n + '.json', 'utf8'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(DIR + n + '.pdf')));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { flagged++; lines.push(`FLAGGED  ${n}: kind=${res.kind}`); continue; }
  const view = pageView(res, { kind: exp.kind });
  const got = view.exported.map(t => t.amount), want = exp.txns.map(t => t.amt);
  const amountsOk = got.length === want.length && key(got) === key(want);
  const dGot = view.exported.map(t => t.date + ' ' + t.amount.toFixed(2)).sort().join('|'), dWant = exp.txns.map(t => t.date + ' ' + t.amt.toFixed(2)).sort().join('|');
  const datesOk = dGot === dWant;
  const tag = amountsOk ? 'OK' : view.v.kind === 'good' ? (view.warn.length ? 'GREEN+WARN' : 'SILENT') : 'FLAGGED';
  if (amountsOk) ok++; else if (tag === 'SILENT') silent++; else if (tag === 'GREEN+WARN') greenWarn++; else flagged++;
  lines.push(`${tag.padEnd(10)} ${n}: rows ${got.length}/${want.length} verdict=${view.v.kind} "${view.v.text.slice(0, 90)}" card=${res.looksLikeCard ? res.cardConfidence : '-'} sign=${view.cardSign} warn=[${view.warn}] dates=${datesOk ? 'ok' : 'DIFF'} open=${res.opening} close=${res.closing}`);
  if (!amountsOk || !datesOk || process.env.V) {
    lines.push('   got : ' + view.exported.map(t => t.date + ' ' + t.amount.toFixed(2)).join(' | '));
    lines.push('   want: ' + exp.txns.map(t => t.date + ' ' + t.amt.toFixed(2)).join(' | '));
    if (res.unread && res.unread.length) lines.push('   unread: ' + res.unread.map(u => u.text).join(' || '));
  }
}
console.log(lines.join('\n'));
console.log(`cert12: ${ok} correct, ${flagged} flagged, ${greenWarn} green-with-warning, ${silent} silent (of ${names.length})`);
