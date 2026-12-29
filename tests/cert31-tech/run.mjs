// cert31 technical probe runner. node tests/cert31-tech/run.mjs [filter]
// Prints one line per case/answer and a final line "cert31: N correct, N flagged, N silent".
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
import { cases as designed } from './cases.mjs';
import { fuzzCases } from './fuzz.mjs';
const cases = [...designed, ...fuzzCases];

const dir = path.dirname(new URL(import.meta.url).pathname);
const pdfDir = path.join(dir, 'pdf'); fs.mkdirSync(pdfDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];
const TODAY = '2026-12-27';
const r2 = v => Math.round(v * 100) / 100;

function csvAmounts(csv, format) {
  const lines = csv.replace(/^\ufeff/, '').trim().split('\r\n').slice(1);
  const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (q) { if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  return lines.map(l => { const c = split(l); if (format === 'split') return r2((c[3] ? +c[3] : 0) - (c[2] ? +c[2] : 0)); if (format === 'xero') return +c[1]; return +c[2]; });
}
function warningsFor(r, txns, cardChoice, cardSign) {
  const w = [];
  if (r.badDates) w.push('badDates'); if (r.outOfPeriod) w.push('outOfPeriod');
  if (txns.some(x => x.date > TODAY)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('yearGuessed');
  if (r.summarySkipped) w.push('summarySkipped:' + r.summarySkipped);
  if (r.looksLikeCard && cardChoice && cardSign === -1) w.push('cardSignNote');
  if (r.dateOrderGuessed) w.push('dateOrderGuessed');
  if (r.pendingSkipped) w.push('pendingSkipped:' + r.pendingSkipped);
  if (r.unread && r.unread.length) w.push('unread:' + r.unread.length);
  return w;
}
// multiset compare of (amount) and (date, amount)
function compare(got, exp) {
  const key = (d, a) => d + '|' + r2(a).toFixed(2);
  const amtsG = got.map(g => r2(g.amount).toFixed(2)).sort(), amtsE = exp.map(e => r2(e[2]).toFixed(2)).sort();
  const amountsOk = got.length === exp.length && amtsG.every((v, i) => v === amtsE[i]);
  const kG = got.map(g => key(g.date, g.amount)).sort(), kE = exp.map(e => key(e[0], e[2])).sort();
  const datesOk = amountsOk && kG.every((v, i) => v === kE[i]);
  return { amountsOk, datesOk, n: got.length, ne: exp.length };
}

const tally = { correct: 0, flagged: 0, silent: 0 }; const lines = [];
for (const c of cases) {
  if (only && !c.id.includes(only)) continue;
  let pages = c.pages;
  if (!pages) {
    const h = path.join(pdfDir, c.id + '.html'), p = path.join(pdfDir, c.id + '.pdf');
    if (!fs.existsSync(h) || fs.readFileSync(h, 'utf8') !== c.html || !fs.existsSync(p)) {
      fs.writeFileSync(h, c.html);
      execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
    }
    pages = await extractPages(new Uint8Array(fs.readFileSync(p)));
  }
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { lines.push(`${c.id}: kind=${res.kind} -> flagged (no table)`); tally.flagged++; continue; }
  const answers = res.looksLikeCard ? (c.kind === 'card' ? ['negative', 'positive', 'bank'] : ['bank', 'negative', 'positive']) : [null];
  let worst = 'correct'; const parts = [];
  for (const ans of answers) {
    const txns = res.txns.map(t => ({ ...t }));
    const cardSign = !res.looksLikeCard || !ans || ans === 'bank' ? 1 : ((ans === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1);
    const v = finalVerdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, checkSign: res.balanceSign || 1, cardChoice: ans, cardSign, flipped: false, today: TODAY });
    const exported = txns.map(t => ({ ...t, amount: t.amount * cardSign }));
    // every export format must carry the same signed amounts
    const std = csvAmounts(toCSV(exported, 'standard'), 'standard');
    const fmtOk = ['split', 'quickbooks', 'xero'].every(f => csvAmounts(toCSV(exported, f, f === 'standard' ? 'ISO' : 'MDY'), f).every((a, i) => Math.abs(a - std[i]) < 0.005));
    const got = exported.map((t, i) => ({ date: t.date, amount: std[i] }));
    let exps;
    if (c.kind === 'bank') exps = ans === 'positive' ? null : [c.rows];
    else if (c.kind === 'loan') exps = [c.rows, c.rows.map(r => [r[0], r[1], -r[2]])];
    else exps = ans === 'negative' ? [c.rows] : ans === 'positive' ? [c.rows.map(r => [r[0], r[1], -r[2]])] : [c.rows, c.rows.map(r => [r[0], r[1], -r[2]])];
    const w = warningsFor(res, txns, ans, cardSign);
    let outcome, cmp = null;
    if (!exps) outcome = 'n/a';
    else {
      const cmps = exps.map(e => compare(got, e)); cmp = cmps.find(x => x.amountsOk) || cmps[0];
      const right = cmp.amountsOk && fmtOk;
      outcome = right ? (v.kind === 'good' ? 'correct' : 'correct-not-green') : (v.kind === 'good' && !w.length ? 'SILENT' : v.kind === 'good' ? 'wrong-green-with-warning' : 'flagged');
      const cat = outcome === 'SILENT' ? 'silent' : /flagged|warning/.test(outcome) ? 'flagged' : 'correct';
      const rank = { correct: 0, flagged: 1, silent: 2 };
      if (rank[cat] > rank[worst]) worst = cat;
    }
    parts.push(`  [${ans ?? '-'}] ${outcome}${cmp ? ` rows ${cmp.n}/${cmp.ne}${cmp.amountsOk && !cmp.datesOk ? ' DATES-DIFFER' : ''}` : ''}${fmtOk ? '' : ' FORMATS-DIFFER'} | ${v.kind}: ${v.text}${w.length ? ' | warn: ' + w.join(',') : ''}`);
  }
  tally[worst]++;
  lines.push(`${c.id}: ${worst.toUpperCase()} (card=${res.looksLikeCard ? res.cardConfidence : 'no'} liab=${res.liabilityHint} open=${res.opening} close=${res.closing} n=${res.txns.length})\n` + parts.join('\n'));
}
console.log(lines.join('\n'));
console.log(`cert31: ${tally.correct} correct, ${tally.flagged} flagged, ${tally.silent} silent`);
