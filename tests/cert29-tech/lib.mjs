// cert29 probe helpers: HTML -> PDF via headless Chrome, hand-placed text items, judging with finalVerdict.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

const DIR = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TODAY = '2026-12-27';

export const money = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:34px}
h1{font-size:15pt;margin:0 0 4px} h2{font-size:10.5pt;margin:14px 0 2px;text-transform:uppercase} .m{color:#444;font-size:8.5pt}
table{border-collapse:collapse;width:100%;margin-top:6px} th{text-align:left;border-bottom:1px solid #333;padding:3px 5px;font-size:8.5pt}
td{padding:3px 5px;vertical-align:top} .n{text-align:right;white-space:nowrap} .pb{page-break-before:always} .box{border:1px solid #999;padding:6px;margin:6px 0}
.two{display:flex;gap:30px} .two>div{flex:1}`;
export const html = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
// cols: [{h, n:true for right-aligned}], rows: arrays of cell strings
export const table = (cols, rows, cls = '') => `<table class="${cls}"><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''}">${c.h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i] && cols[i].n ? 'n' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
export const kv = pairs => `<table style="width:340px">${pairs.map(([k, v]) => `<tr><td>${k}</td><td class="n">${v}</td></tr>`).join('')}</table>`;

export async function pdfPages(name, htmlText) {
  const hp = path.join(DIR, 'html', name + '.html'), pp = path.join(DIR, 'pdf', name + '.pdf');
  fs.mkdirSync(path.dirname(hp), { recursive: true }); fs.mkdirSync(path.dirname(pp), { recursive: true });
  const old = fs.existsSync(hp) ? fs.readFileSync(hp, 'utf8') : null;
  if (old !== htmlText || !fs.existsSync(pp)) {
    fs.writeFileSync(hp, htmlText);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pp}`, 'file://' + hp], { stdio: 'ignore', timeout: 60000 });
  }
  return extractPages(new Uint8Array(fs.readFileSync(pp)));
}

// Hand-placed items: lines = [{ y, s (font size), c: [[x, text, 'r' for right-aligned at x]] }] per page.
export function placed(pagesSpec) {
  return pagesSpec.map(lines => ({ items: lines.flatMap(l => l.c.map(([x, t, al]) => { const h = l.s || 9; const w = t.length * h * 0.52; return { str: t, x: al === 'r' ? x - w : x, y: l.y, w, h }; })) }));
}

// The page's export: amount * cardSign (standard) or the split rule (app.js download handler).
function cardSignFor(r, txns, opening, closing, nf, choice) {
  if (!r.looksLikeCard || !choice || choice === 'bank') return 1;
  return (choice === 'negative') === chargesArePositive(txns, opening, closing, nf) ? -1 : 1;
}
function exportAmounts(r, txns, choice, format) {
  const s = cardSignFor(r, txns, r.opening, r.closing, r.newestFirst, choice);
  const sign = format === 'split' && r.looksLikeCard && choice !== 'bank' ? (chargesArePositive(txns, r.opening, r.closing, r.newestFirst) ? -1 : 1) : s;
  const csv = toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), format, 'ISO');
  const rows = parseCSV(csv).slice(1);
  if (format === 'split') return rows.map(r => r[2] ? -(+r[2]) : +r[3]);
  return rows.map(r => +r[2]);
}

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\r') {} else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const near = (a, b) => Math.abs(a - b) < 0.005;
const sameList = (a, b) => a.length === b.length && a.every((v, i) => near(v, b[i]));
const sameBag = (a, b) => sameList([...a].sort((p, q) => p - q), [...b].sort((p, q) => p - q));

// truth: { kind: 'bank'|'card', amounts: [...] } in natural signs (bank: money in +; card: charges +).
export function judge(name, r, truth, log) {
  const out = [];
  if (r.kind !== 'statement') {
    out.push({ name, answer: '-', cls: truth.amounts.length ? 'flagged' : 'correct', verdict: r.kind, note: 'no statement parsed' });
    return out;
  }
  const txns = r.txns.map(t => ({ ...t }));
  const notes = [];
  if (r.pendingSkipped) notes.push(`pendingSkipped=${r.pendingSkipped}`);
  if (r.summarySkipped) notes.push(`summarySkipped=${r.summarySkipped}`);
  if (r.unread && r.unread.length) notes.push(`unread=${r.unread.length}`);
  const answers = r.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  for (const choice of answers) {
    const cardSign = cardSignFor(r, txns, r.opening, r.closing, r.newestFirst, choice);
    const v = finalVerdict({ txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, typed: false, checkSign: r.balanceSign || 1, cardChoice: choice, cardSign, flipped: false, today: TODAY });
    for (const format of ['standard', 'split']) {
      const got = exportAmounts(r, txns, choice, format);
      let want, ok;
      const T = truth.amounts;
      if (truth.kind === 'bank') { want = T; ok = sameList(got, want) || (r.newestFirst && sameList([...got].reverse(), want)); }
      else if (choice === 'negative' || format === 'split' && choice && choice !== 'bank') { want = T.map(x => -x); ok = sameList(got, want) || sameList([...got].reverse(), want); }
      else if (choice === 'positive') { want = T; ok = sameList(got, want) || sameList([...got].reverse(), want); }
      else { ok = sameList(got, T) || sameList(got, T.map(x => -x)) || sameList([...got].reverse(), T) || sameList([...got].reverse(), T.map(x => -x)); want = T; } // 'as shown': any one consistent convention
      if (!ok && sameBag(got.map(Math.abs), want.map(Math.abs)) === false && got.length === want.length) {} // fallthrough
      // 'positive' is neither the suggested answer (negative, 'Usual for QuickBooks and Xero') nor the documented one for bank
      // statements (It's not a card statement): a green wrong result there is recorded as 'silent-other'.
      const cls = ok ? 'correct' : v.kind !== 'good' ? 'flagged' : choice === 'positive' ? 'silent-other' : 'silent';
      out.push({ name, answer: choice || '-', format, cls, verdict: v.kind, text: v.text, notes: notes.join(' '), rows: `${got.length}/${want.length}`,
        diff: ok ? '' : diffText(got, want) });
    }
  }
  if (log) for (const o of out) log(o);
  return out;
}
function diffText(got, want) {
  const g = got.map(v => v.toFixed(2)), w = want.map(v => v.toFixed(2));
  const missing = w.filter(x => { const i = g.indexOf(x); if (i >= 0) { g.splice(i, 1); return false; } return true; });
  return `missing/wrong ${JSON.stringify(missing.slice(0, 6))} extra ${JSON.stringify(g.slice(0, 6))}`;
}

// Build a bank table with a running balance from rows [{d, desc, in|out}] and an opening balance.
export function bankRows(opening, rows) {
  let b = opening; const out = [];
  for (const r of rows) { b = Math.round((b + (r.in || 0) - (r.out || 0)) * 100) / 100; out.push({ ...r, bal: b }); }
  return { rows: out, closing: b, amounts: rows.map(r => r.in ? r.in : -r.out) };
}
export { parseStatement };
