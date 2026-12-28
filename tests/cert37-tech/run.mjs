// cert37: parse each probe PDF, judge it with finalVerdict (exactly what the page shows), and check every export
// the user could make: the default file, split Debit/Credit, and after each card answer.
// correct = every checked export has the right rows and signs; flagged = wrong somewhere but never under green;
// SILENT = a wrong export (rows or signs) while the verdict is green "Verified".
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
import { cases } from './cases.mjs';
const dir = new URL('.', import.meta.url).pathname;
const TODAY = '2026-12-28';
const verbose = process.argv.includes('-v');
let nc = 0, nf = 0, ns = 0;

// Export amounts exactly as docs/app.js computes them.
function exportsFor(res, choice) {
  const txns = res.txns;
  const pos = chargesArePositive(txns, res.opening, res.closing, res.newestFirst);
  const cardSign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === pos ? -1 : 1);
  const splitSign = res.looksLikeCard && choice && choice !== 'bank' ? (pos ? -1 : 1) : cardSign;
  const single = txns.map(t => Math.round(t.amount * cardSign * 100) / 100);
  // split export: parse the CSV back so the test sees the real file
  const csv = toCSV(txns.map(t => ({ ...t, amount: t.amount * splitSign })), 'split', 'ISO').trim().split('\r\n').slice(1);
  const split = csv.map(line => { const cols = splitCsv(line); return cols[3] ? +cols[3] : -cols[2]; });
  return { cardSign, single, split };
}
function splitCsv(line) { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }

const same = (got, exp) => got.length === exp.length && got.every((v, i) => Math.abs(v - exp[i]) < 0.005);
const describe = (got, exp) => { if (got.length !== exp.length) return `${got.length} rows, expected ${exp.length}`; const bad = got.map((v, i) => Math.abs(v - exp[i]) < 0.005 ? null : `row ${i + 1}: ${v} vs ${exp[i]}`).filter(Boolean); return bad.slice(0, 4).join('; ') + (bad.length > 4 ? ` (+${bad.length - 4})` : ''); };

for (const c of cases) {
  const pdf = `${dir}pdf/${c.name}.pdf`;
  if (!fs.existsSync(pdf)) { console.log(`SILENT ${c.name}: missing PDF (run gen.mjs)`); ns++; continue; }
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { console.log(`flagged ${c.name}: page says no table (${res.kind})`); nf++; continue; }
  const exp = c.expected.map(x => x.amount);
  const neg = exp.map(v => -v);
  const okFor = (got, kind) => c.truth === 'liability' ? (same(got, exp) || same(got, neg)) : same(got, kind === 'reversed' ? neg : exp);
  const dateNote = res.txns.length === c.expected.length && res.txns.some((t, i) => t.date !== c.expected[i].date) ? ' [dates differ: ' + res.txns.map((t, i) => t.date !== c.expected[i].date ? `${i + 1}:${t.date}` : null).filter(Boolean).slice(0, 3).join(',') + ']' : '';
  // Scenarios: default (no card answer) for non-card results; each card answer otherwise.
  const scen = [];
  if (!res.looksLikeCard) scen.push({ label: 'default', choice: null, want: 'bank' });
  else {
    if (c.truth === 'bank') { scen.push({ label: 'bank', choice: 'bank', want: 'bank' }); scen.push({ label: 'negative(suggested)', choice: 'negative', want: 'bank' }); }
    else { scen.push({ label: 'negative(suggested)', choice: 'negative', want: 'bank' }); scen.push({ label: 'positive', choice: 'positive', want: 'reversed' }); scen.push({ label: 'bank', choice: 'bank', want: 'info' }); }
  }
  let status = 'correct'; const notes = [];
  for (const s of scen) {
    const v = finalVerdict({ txns: res.txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, checkSign: res.balanceSign || 1, cardChoice: s.choice, cardSign: exportsFor(res, s.choice).cardSign, today: TODAY });
    const ex = exportsFor(res, s.choice);
    const green = v.kind === 'good';
    if (s.want === 'info') { notes.push(`${s.label}:${v.kind}`); continue; }
    const singleOk = okFor(ex.single, s.want);
    const splitOk = okFor(ex.split, 'bank'); // split columns always put money out / charges in Debit
    const ok = singleOk && splitOk;
    notes.push(`${s.label}:${v.kind}${ok ? '' : ' WRONG ' + (!singleOk ? 'single[' + describe(ex.single, s.want === 'reversed' ? neg : exp) + ']' : '') + (!splitOk ? ' split[' + describe(ex.split, exp) + ']' : '')}`);
    if (!ok && green) status = 'SILENT';
    else if (!ok && status !== 'SILENT') status = 'flagged';
    if (verbose) notes.push(`  "${v.text}"`);
  }
  if (status === 'correct') nc++; else if (status === 'flagged') nf++; else ns++;
  console.log(`${status} ${c.name}: ${res.txns.length}/${c.expected.length} rows, card=${res.looksLikeCard ? res.cardConfidence : 'no'}, ${notes.join(' | ')}${dateNote}`);
}
console.log(`cert37: ${nc} correct, ${nf} flagged, ${ns} silent`);
