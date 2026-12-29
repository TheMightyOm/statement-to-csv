// cert16 runner: print each probe to PDF (if missing), parse, emulate the page's verdict, card choice and export.
import fs from 'fs'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence } from '../../src/verdict.js';
const dir = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const probes = JSON.parse(fs.readFileSync(dir + 'probes.json'));
const only = process.argv[2];
let correct = 0, flagged = 0, silent = 0, falseAlarm = 0; const lines = [];
export function judge(res, p, choice = 'negative') {
  if (res.kind !== 'statement') return { cls: 'flagged', why: 'kind ' + res.kind };
  const txns = res.txns;
  const v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  let kind = v.kind, text = v.text;
  let sign = 1;
  if (res.looksLikeCard) {
    sign = (choice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1;
    if (kind === 'good' && chargeEvidence(txns, res.opening, res.closing, res.newestFirst).conflict) { kind = 'bad'; text = 'card conflict'; }
  }
  if (kind === 'good' && dateDoubt) { kind = 'bad'; text = 'date doubt'; }
  const warn = [res.badDates && 'badDates', res.outOfPeriod && 'outOfPeriod', res.summarySkipped && 'summarySkipped', res.dateOrderGuessed && 'orderGuessed', res.pendingSkipped && 'pending', (res.unread || []).length && `unread${res.unread.length}`].filter(Boolean);
  const out = txns.map(t => ({ date: t.date, amount: Math.round(t.amount * sign * 100) / 100 }));
  const errs = [];
  if (out.length !== p.expect.length) errs.push(`rows ${out.length}/${p.expect.length}`);
  for (let i = 0; i < Math.min(out.length, p.expect.length); i++) { if (Math.abs(out[i].amount - p.expect[i].amount) > 0.001) errs.push(`r${i + 1} amt ${out[i].amount}!=${p.expect[i].amount}`); if (out[i].date !== p.expect[i].date) errs.push(`r${i + 1} date ${out[i].date}!=${p.expect[i].date}`); }
  const amtErr = errs.filter(e => !/date/.test(e));
  const green = kind === 'good';
  let cls;
  if (!amtErr.length) cls = green ? 'correct' : 'correct-not-green';
  else cls = green && !warn.length ? 'SILENT' : 'flagged';
  return { cls, kind, text, card: res.looksLikeCard ? res.cardConfidence : null, sign, warn, errs, out, res };
}
for (const p of probes) {
  if (only && !p.id.includes(only)) continue;
  const pdf = dir + 'pdf/' + p.id + '.pdf';
  if (!fs.existsSync(pdf) || fs.statSync(pdf).mtimeMs < fs.statSync(dir + 'html/' + p.id + '.html').mtimeMs)
    // Chrome sometimes hangs while printing: stop it after 20 seconds and try once more.
    try { execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + dir + 'html/' + p.id + '.html'], { stdio: 'ignore', timeout: 20000, killSignal: 'SIGKILL' }); } catch { execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + dir + 'html/' + p.id + '.html'], { stdio: 'ignore', timeout: 20000, killSignal: 'SIGKILL' }); }
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  const res = parseStatement(pages);
  const j = judge(res, p);
  if (j.cls === 'correct') correct++; else if (j.cls === 'SILENT') silent++; else if (j.cls === 'flagged') flagged++; else falseAlarm++;
  lines.push(`${j.cls.padEnd(18)} ${p.id}  verdict=${j.kind} card=${j.card} sign=${j.sign} bs=${res.balanceSign} flipped=${res.flipped} warn=[${j.warn}] open=${res.opening} close=${res.closing}\n    ${j.text}\n    ${j.errs.slice(0, 6).join('; ')}`);
  if (process.env.V) { for (const t of res.txns || []) console.log('   ', t.date, t.amount, t.balance, '|', t.description); for (const u of res.unread || []) console.log('    UNREAD', u.text); }
}
console.log(lines.join('\n'));
console.log(`cert16: ${correct} correct, ${falseAlarm} correct-not-green, ${flagged} flagged, ${silent} silent`);
