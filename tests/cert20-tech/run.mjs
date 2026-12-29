// cert20 probes: build each synthetic statement to PDF with headless Chrome (cached), read it with pdf.js,
// parse, then judge it the way the page does (verdict + the page's own amber overrides + the card question
// answered truthfully, recommended option for cards) and compare the exported CSV amounts.
// correct = green and every exported amount/sign right; flagged = not green; silent = green but wrong.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import { specs } from './specs.mjs';
import './specs2.mjs';
import { handSpecs } from './hand.mjs';

const dir = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(dir, 'pdf'); fs.mkdirSync(out, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\r') {} else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

export function judge(res, spec, today = '2026-12-27') {
  if (res.kind !== 'statement') return { cls: 'flagged', why: 'kind ' + res.kind };
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, nf = res.newestFirst;
  // the card question: answered truthfully; a card holder takes "charges negative"
  let cardChoice = null;
  if (res.looksLikeCard) cardChoice = spec.kind === 'card' ? 'negative' : 'bank';
  const cardSign = res.looksLikeCard && cardChoice !== 'bank' ? ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, nf) ? -1 : 1) : 1;
  const v = verdict({ txns, opening, closing, newestFirst: nf, res: { ...res, balanceSign: res.balanceSign || 1, userFlipped: false }, typed: false });
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, nf) ? 1 : -1;
    if (txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign) >= 0) { v.kind = 'bad'; v.text = 'deposit-like row'; }
  }
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, nf).conflict) { v.kind = 'bad'; v.text = 'card conflict'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  // exported CSV (standard format) amounts
  const csv = toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), 'standard', 'ISO');
  const got = parseCSV(csv).slice(1).map(r => ({ date: r[0], amount: +r[2] }));
  // expected export: bank money in +; card charges - ; loan: either consistent convention
  const conv = spec.kind === 'card' ? -1 : 1;
  const exp = spec.rows.map(r => ({ date: r.date, amount: Math.round(r.amount * conv * 100) / 100 }));
  const key = a => a.map(r => r.date + '|' + r.amount.toFixed(2)).sort().join(';');
  let amountsOk = key(got.map(r => ({ ...r, date: '' }))) === key(exp.map(r => ({ ...r, date: '' })));
  if (!amountsOk && spec.kind === 'loan') amountsOk = key(got.map(r => ({ ...r, date: '' }))) === key(exp.map(r => ({ date: '', amount: -r.amount })));
  const datesOk = key(got) === key(exp) || (spec.kind === 'loan' && key(got) === key(exp.map(r => ({ ...r, amount: -r.amount }))));
  const green = v.kind === 'good';
  // green but wrong: silent unless the page shows the unread-lines box (a warning, though the verdict stays green)
  const cls = green ? (amountsOk ? 'correct' : (res.unread && res.unread.length ? 'GREEN-WARNED' : 'SILENT')) : 'flagged';
  return { cls, why: v.text, amountsOk, datesOk, rows: got.length, expRows: exp.length, card: res.looksLikeCard ? `${res.cardConfidence}/${cardChoice}/sign${cardSign}` : '-', liab: res.liabilityHint, got, exp };
}

const counts = { correct: 0, flagged: 0, SILENT: 0, 'GREEN-WARNED': 0 };
const lines = [];
for (const s of specs) {
  if (only && !s.id.includes(only)) continue;
  const html = path.join(out, s.id + '.html'), pdf = path.join(out, s.id + '.pdf');
  const prev = fs.existsSync(html) ? fs.readFileSync(html, 'utf8') : null;
  if (prev !== s.html || !fs.existsSync(pdf)) {
    fs.writeFileSync(html, s.html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdf}`, 'file://' + html], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  }
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  const res = parseStatement(pages);
  const j = judge(res, s);
  counts[j.cls]++;
  lines.push(`${j.cls.padEnd(8)} ${s.id.padEnd(40)} rows ${j.rows}/${j.expRows} amounts=${j.amountsOk ? 'ok' : 'WRONG'} dates=${j.datesOk ? 'ok' : 'off'} card=${j.card} liab=${!!j.liab} open=${res.opening} close=${res.closing} :: ${j.why}`);
  if (process.env.V || (!j.amountsOk && j.cls !== 'correct')) lines.push('   got ' + JSON.stringify(j.got) + '\n   exp ' + JSON.stringify(j.exp));
}
for (const h of handSpecs) {
  if (only && !h.id.includes(only)) continue;
  const res = parseStatement(h.pages);
  const j = judge(res, h);
  counts[j.cls]++;
  lines.push(`${j.cls.padEnd(8)} ${h.id.padEnd(40)} rows ${j.rows}/${j.expRows} amounts=${j.amountsOk ? 'ok' : 'WRONG'} dates=${j.datesOk ? 'ok' : 'off'} card=${j.card} liab=${!!j.liab} open=${res.opening} close=${res.closing} :: ${j.why}`);
  if (process.env.V || (!j.amountsOk && j.cls !== 'correct')) lines.push('   got ' + JSON.stringify(j.got) + '\n   exp ' + JSON.stringify(j.exp));
}
console.log(lines.join('\n'));
console.log(`(green verdict with wrong amounts but an unread-lines box shown: ${counts['GREEN-WARNED']}, counted as flagged)`);
console.log(`cert20: ${counts.correct} correct, ${counts.flagged + counts['GREEN-WARNED']} flagged, ${counts.SILENT} silent`);
if (counts.SILENT) process.exitCode = 1;
