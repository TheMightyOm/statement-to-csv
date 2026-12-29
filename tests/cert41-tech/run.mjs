// cert41 probes: print each statement to PDF with headless Chrome, read it like the page does, and judge
// the page's final verdict plus the exported CSV signs after each card answer.
// Prints one line per statement: correct / flagged / SILENT, then "cert41: N correct, N flagged, N silent".
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
import { statements } from './statements.mjs';
import { handStatements } from './hand.mjs';
import { statements2 } from './statements2.mjs';

const dir = path.dirname(new URL(import.meta.url).pathname), out = path.join(dir, 'pdf');
fs.mkdirSync(out, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TODAY = '2026-12-28';
const verbose = process.argv.includes('-v');
const r2 = v => Math.round(v * 100) / 100;

async function pagesFor(s) {
  if (s.pages) return s.pages;
  const html = path.join(out, s.name + '.html'), pdf = path.join(out, s.name + '.pdf');
  const old = fs.existsSync(html) ? fs.readFileSync(html, 'utf8') : null;
  if (old !== s.html || !fs.existsSync(pdf)) {
    fs.writeFileSync(html, s.html);
    if (fs.existsSync(CHROME)) execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'cert41-chrome')}`, `--print-to-pdf=${pdf}`, 'file://' + html], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  }
  if (!fs.existsSync(pdf)) throw new Error('no PDF for ' + s.name + ' (Chrome missing?)');
  return extractPages(new Uint8Array(fs.readFileSync(pdf)));
}

// Compare exported amounts (in table order) with the expected list: same count, same multiset of signed amounts.
function compare(got, exp) {
  const a = got.map(r2).sort((x, y) => x - y), b = exp.map(r2).sort((x, y) => x - y);
  if (a.length !== b.length) return `rows ${a.length} vs expected ${b.length}`;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.005) return `amounts differ: got [${got.map(r2).join(', ')}] expected [${exp.map(r2).join(', ')}]`;
  return null;
}
// Split Debit/Credit export: read the CSV the page would build and turn it back into signed amounts.
function splitAmounts(txns) {
  const lines = toCSV(txns, 'split', 'ISO').trim().split('\r\n').slice(1);
  return lines.map(l => { const c = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, '')); const deb = c[2], cred = c[3]; return deb ? -+deb : +cred; });
}

const all = [...statements, ...statements2, ...handStatements];
let nc = 0, nf = 0, ns = 0;
for (const s of all) {
  let res;
  try { res = parseStatement(await pagesFor(s)); } catch (e) { console.log(`flagged ${s.name}: error ${e.message}`); nf++; continue; }
  if (res.kind !== 'statement') { console.log(`flagged ${s.name}: page shows "${res.kind}" (no conversion)`); nf++; continue; }
  const txns = res.txns.map(t => ({ ...t }));
  const base = { txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, checkSign: res.balanceSign || 1, today: TODAY };
  const E = s.exp.map(x => x.a);
  const scen = [];
  const dateDiff = (() => { const g = txns.map(t => t.date).sort().join(), e = s.exp.map(x => x.date).sort().join(); return g === e ? null : 'dates differ'; })();
  if (!res.looksLikeCard) {
    const v = finalVerdict(base);
    // A card the page did not recognise: no card question, so the file keeps the table's signs.
    scen.push({ label: s.kind === 'card' ? 'no card question' : 'as read', v, err: compare(txns.map(t => t.amount), E) || compare(splitAmounts(txns), E) });
  } else {
    const pos = chargesArePositive(txns, res.opening, res.closing, res.newestFirst);
    for (const choice of ['negative', 'positive', 'bank']) {
      const cardSign = choice === 'bank' ? 1 : ((choice === 'negative') === pos ? -1 : 1);
      const v = finalVerdict({ ...base, cardChoice: choice, cardSign });
      const single = txns.map(t => t.amount * cardSign);
      const splitSign = choice === 'bank' ? 1 : (pos ? -1 : 1);
      const split = splitAmounts(txns.map(t => ({ ...t, amount: t.amount * splitSign })));
      let err;
      if (s.kind === 'card') {
        if (choice === 'bank') err = null; // "keep every amount as shown": the user's own choice, judged by the verdict only
        else err = compare(single, choice === 'negative' ? E : E.map(x => -x)) || compare(split, E);
      } else err = compare(single, E) || compare(split, E); // a bank statement: every answer must still export bank signs, or not be green
      scen.push({ label: 'card answer ' + choice, v, err });
    }
  }
  const silent = scen.filter(x => x.v.kind === 'good' && x.err);
  const main = scen[0].label.startsWith('card') ? (s.kind === 'card' ? scen[0] : scen[2]) : scen[0];
  const tag = silent.length ? 'SILENT' : main.v.kind === 'good' && !main.err ? 'correct' : 'flagged';
  if (tag === 'SILENT') ns++; else if (tag === 'correct') nc++; else nf++;
  const notes = [res.looksLikeCard ? `card question (${res.cardConfidence}${res.bankLike ? ', bank-like' : ''})` : '', res.multiAccount ? 'multi-account note' : '', res.liabilityHint ? 'liability hint' : '', dateDiff || '', s.documented ? 'documented limit: ' + s.documented : ''].filter(Boolean).join('; ');
  console.log(`${tag} ${s.name}: ${txns.length}/${s.exp.length} rows; ${main.label}: [${main.v.kind}] ${main.v.text}${main.err ? ' | ' + main.err : ''}${notes ? ' | ' + notes : ''}`);
  for (const x of silent) console.log(`   silent under "${x.label}": ${x.err}`);
  if (verbose) for (const x of scen) console.log(`   ${x.label}: [${x.v.kind}] ${x.v.text}${x.err ? ' | ' + x.err : ''}`);
  if (verbose && res.unread.length) console.log('   unread: ' + res.unread.map(u => u.text).join(' || '));
}
console.log(`cert41: ${nc} correct, ${nf} flagged, ${ns} silent`);
