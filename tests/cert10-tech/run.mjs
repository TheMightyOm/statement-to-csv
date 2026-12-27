// cert10 probe runner: HTML -> PDF (headless Chrome) -> pdf.js -> parseStatement -> what the page would show and export.
import fs from 'fs'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { verdict, chargesArePositive } from '../../src/verdict.js';
const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2], verbose = process.argv.includes('-v');
const today = new Date().toISOString().slice(0, 10);
let ok = 0, flagged = 0, silent = 0;
for (const f of fs.readdirSync(OUT).filter(f => f.endsWith('.html') && (!only || only === '-v' || f.includes(only))).sort()) {
  const id = f.replace('.html', ''), pdf = OUT + id + '.pdf';
  if (!fs.existsSync(pdf) || fs.statSync(pdf).mtimeMs < fs.statSync(OUT + f).mtimeMs)
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + OUT + f], { stdio: 'ignore', timeout: 60000 });
  const exp = JSON.parse(fs.readFileSync(OUT + id + '.json'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  const r = parseStatement(pages);
  if (r.kind !== 'statement') { console.log(`FLAGGED ${id}: kind=${r.kind}`); flagged++; continue; }
  const v = verdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, typed: false });
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || r.txns.some(x => x.date > today) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  let kind = v.kind, text = v.text; if (kind === 'good' && dateDoubt) { kind = 'amber'; text = 'Amounts verified, but check the dates'; }
  const warn = [];
  if (r.badDates) warn.push('badDates'); if (r.outOfPeriod) warn.push('outOfPeriod'); if (r.dateOrderGuessed) warn.push('orderGuessed'); if (r.summarySkipped) warn.push('summarySkipped');
  if (r.pendingSkipped) warn.push('pending'); if (r.unread?.length) warn.push(`unread${r.unread.length}`);
  if (r.year?.assumed && (r.year.source === 'text' || r.year.source === 'today')) warn.push('yearGuessed');
  // Card: follow the page's recommendation (charges negative) when it asks.
  let sign = 1;
  if (r.looksLikeCard) sign = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst) ? -1 : 1;
  const got = r.txns.map(t => ({ date: t.date, amount: Math.round(t.amount * sign * 100) / 100, d: t.description }));
  const errs = [];
  if (!!exp.card !== !!r.looksLikeCard) errs.push(`card detect ${r.looksLikeCard}/${r.cardConfidence} expected ${!!exp.card}`);
  if (got.length !== exp.rows.length) errs.push(`rows ${got.length}/${exp.rows.length}`);
  for (let i = 0; i < Math.min(got.length, exp.rows.length); i++) {
    if (got[i].date !== exp.rows[i].date) errs.push(`r${i + 1} date ${got[i].date}!=${exp.rows[i].date}`);
    if (Math.abs(got[i].amount - exp.rows[i].amount) > 0.001) errs.push(`r${i + 1} amt ${got[i].amount}!=${exp.rows[i].amount} (${got[i].d.slice(0, 30)})`);
  }
  const visible = kind !== 'good' || warn.length;
  const st = !errs.length ? 'PASS' : visible ? 'FLAGGED' : 'SILENT';
  if (st === 'PASS') ok++; else if (st === 'FLAGGED') flagged++; else silent++;
  console.log(`${st.padEnd(8)} ${id.padEnd(42)} rows ${got.length}/${exp.rows.length} card=${r.cardConfidence || '-'} sign=${sign} [${kind}] ${text.slice(0, 80)} ${warn.join(',')}`);
  if (errs.length) console.log('         ' + errs.slice(0, 8).join('; '));
  if (verbose) { for (const g of got) console.log('           ', g.date, g.amount, g.d); console.log('            open', r.opening, 'close', r.closing, 'period', JSON.stringify(r.period), 'year', JSON.stringify(r.year), 'unread', JSON.stringify(r.unread)); }
}
console.log(`cert10: ${ok} correct, ${flagged} flagged, ${silent} silent`);
