// cert36 probe helpers: hand-placed text items, and a judge that mimics what the page shows and exports.
import fs from 'fs';
import { execFileSync } from 'child_process';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
import { extractPages } from '../../src/extract-node.mjs';

const CW = 4.7; // average glyph width at 9pt
// A row: array of [x, text, 'r'?]; 'r' means x is the right edge. null = blank gap.
export function page(rows, { top = 760, pitch = 13, size = 9 } = {}) {
  const items = []; let y = top;
  for (const r of rows) {
    if (r === null) { y -= pitch; continue; }
    if (typeof r === 'number') { y -= r; continue; }
    for (const [x, text, al] of r) {
      if (text == null || text === '') continue;
      const w = String(text).length * CW * (size / 9);
      items.push({ str: String(text), x: al === 'r' ? x - w : x, y, w, h: size });
    }
    y -= pitch;
  }
  return { items };
}
// Column helper: cols = [[x,'r'?],...]; vals = strings (blank skipped).
export const row = (cols, vals) => cols.map((c, i) => [c[0], vals[i], c[1]]).filter(c => c[1]);

export async function pdfPages(name, html) {
  const dir = new URL('./pdf/', import.meta.url).pathname; fs.mkdirSync(dir, { recursive: true });
  const h = dir + name + '.html', p = dir + name + '.pdf';
  fs.writeFileSync(h, html);
  if (!fs.existsSync(p) || fs.statSync(p).mtimeMs < fs.statSync(h).mtimeMs) {
    const print = () => execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + p, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
    try { print(); } catch { print(); } // a slow Chrome gets one more try
  }
  return extractPages(new Uint8Array(fs.readFileSync(p)));
}

const TODAY = '2026-12-28';
const amts = t => t.map(x => Math.round(x.amount * 100) / 100);
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.005);

// truth: { kind: 'bank' | 'card', amounts: [...] } in statement order.
//   bank: money in positive, money out negative.   card: charges positive, payments and refunds negative.
export function judge(name, pages, truth, opts = {}) {
  const res = parseStatement(pages, opts.parse || {});
  const out = { name, lines: [] };
  if (res.kind !== 'statement') return { name, status: 'flagged', note: `kind=${res.kind} (page says no table / no text)` };
  const base = { txns: res.txns, opening: opts.opening !== undefined ? opts.opening : res.opening, closing: opts.closing !== undefined ? opts.closing : res.closing, newestFirst: res.newestFirst, res, typed: opts.opening !== undefined || opts.closing !== undefined, checkSign: res.balanceSign || 1, today: TODAY };
  const got = amts(res.txns);
  if (process.env.DBG && name.includes(process.env.DBG)) { for (const t of res.txns) console.error('  ', t.date, t.amount, t.balance, '|', t.description); console.error('  unread:', JSON.stringify(res.unread), 'open', res.opening, 'close', res.closing, 'card', res.looksLikeCard, res.cardConfidence, 'bankLike', res.bankLike, 'liab', res.liabilityHint, 'subst', res.balancesSubstituted, 'multi', res.multiAccount, 'period', JSON.stringify(res.period), 'year', JSON.stringify(res.year), 'guessed', res.dateOrderGuessed); }
  const results = [];
  if (!res.looksLikeCard) {
    const v = finalVerdict({ ...base });
    const want = truth.kind === 'card' ? truth.amounts.map(a => -a) : truth.amounts; // a card read as a bank: payments in, charges out
    const ok = same(got, want);
    // split export: Debit column = money out
    const csv = toCSV(res.txns, 'split');
    results.push({ choice: '-', v, ok, detail: ok ? '' : diff(got, want) });
  } else {
    for (const choice of ['negative', 'positive', 'bank']) {
      const pos = chargesArePositive(res.txns, base.opening, base.closing, res.newestFirst);
      const cardSign = choice === 'bank' ? 1 : ((choice === 'negative') === pos ? -1 : 1);
      const v = finalVerdict({ ...base, cardChoice: choice, cardSign });
      const exported = got.map(a => a * cardSign);
      let want;
      if (truth.kind === 'card') {
        if (choice === 'bank') { results.push({ choice, v, ok: null, detail: 'user says not a card' }); continue; }
        want = truth.amounts.map(a => choice === 'positive' ? a : -a);
      } else want = choice === 'negative' || choice === 'bank' ? truth.amounts : truth.amounts.map(a => -a);
      let ok = same(exported, want);
      // split export after this answer: charges must land in Debit
      const splitSign = choice !== 'bank' ? (pos ? -1 : 1) : cardSign;
      const split = got.map(a => a * splitSign);
      const wantSplit = truth.kind === 'card' ? truth.amounts.map(a => -a) : truth.amounts;
      const splitOk = same(split, wantSplit);
      results.push({ choice, v, ok: ok && splitOk, detail: (ok ? '' : 'single-column ' + diff(exported, want) + '; ') + (splitOk ? '' : 'split ' + diff(split, wantSplit)) });
    }
  }
  let status = 'correct';
  for (const r of results) {
    if (r.ok === null) continue;
    // A bank statement mistaken for a card: only the suggested answer (charges negative) and "not a card" count as silent;
    // a wrong result after the other, non-suggested card answer is reported but not counted as silent.
    if (!r.ok && r.v.kind === 'good' && truth.kind === 'bank' && r.choice === 'positive') { r.nonSuggested = true; if (status === 'correct') status = 'flagged'; }
    else if (!r.ok && r.v.kind === 'good') status = 'SILENT';
    else if (!r.ok && status !== 'SILENT') status = 'flagged';
  }
  const summary = results.map(r => `[${r.choice}] ${r.v.kind}${r.ok === false ? (r.nonSuggested ? ' GREEN-WRONG(non-suggested answer) ' : ' WRONG ') + r.detail : ''}: ${r.v.text.slice(0, 110)}`).join(' | ');
  return { name, status, res, note: `rows ${got.length}/${truth.amounts.length} card=${res.looksLikeCard ? res.cardConfidence : 'no'} ${summary}` };
}
function diff(g, w) {
  if (g.length !== w.length) return `rows ${g.length} vs ${w.length}`;
  const i = g.findIndex((v, k) => Math.abs(v - w[k]) >= 0.005);
  return `row ${i + 1}: ${g[i]} vs ${w[i]}`;
}
