// cert23 helpers: HTML statement rendering, Chrome print-to-PDF, and a copy of the page's verdict and export logic.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV, checkBalances } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';

export const DIR = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// money formatting: neg styles '-', '()', 'trail', 'crdr' (suffix CR for +), 'dr' (suffix DR for -), 'none' (abs)
export function m(v, o = {}) {
  if (v == null || v === '') return '';
  const cur = o.cur || '', lakh = o.lakh;
  const a = Math.abs(v);
  let s;
  if (lakh) { const [i, d] = a.toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); s = (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; }
  else s = a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const neg = o.neg || '-';
  if (neg === 'none') return cur + s;
  if (neg === 'crdr') return cur + s + (v < 0 ? ' DR' : ' CR');
  if (neg === 'cr') return cur + s + (v < 0 ? '' : ' CR');
  if (neg === 'dr') return cur + s + (v < 0 ? ' DR' : '');
  if (neg === 'd') return cur + s + (v < 0 ? ' D' : '');
  if (v >= 0) return cur + s;
  if (neg === '()') return '(' + cur + s + ')';
  if (neg === 'trail') return cur + s + '-';
  if (neg === '-$') return '-' + cur + s;
  return '-' + cur + s;
}

// html page: blocks are strings (html) or tables {cols:[{h,w,al}], rows:[[...]], cls}
export function page(blocks, css = '') {
  const body = blocks.map(b => {
    if (typeof b === 'string') return b;
    if (b.pagebreak) return '<div style="page-break-after:always"></div>';
    const head = b.noHead ? '' : '<tr>' + b.cols.map(c => `<th style="width:${c.w}px;text-align:${c.al || 'left'}">${c.h}</th>`).join('') + '</tr>';
    const rows = b.rows.map(r => '<tr>' + r.map((v, i) => `<td style="text-align:${b.cols[i].al || 'left'};width:${b.cols[i].w}px">${v ?? ''}</td>`).join('') + '</tr>').join('');
    return `<table class="${b.cls || ''}" style="table-layout:fixed;border-collapse:collapse">${head}${rows}</table>`;
  }).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: letter; margin: 0.5in; } body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#111}
  td,th{padding:2px 4px;vertical-align:top} th{font-weight:bold;border-bottom:1px solid #999} h2{font-size:11pt;margin:10px 0 4px} h3{font-size:10pt;margin:8px 0 3px}
  .sum td{padding:1px 6px} ${css}</style></head><body>${body}</body></html>`;
}

export async function pdfFor(id, html) {
  const h = path.join(DIR, 'pdf', id + '.html'), p = path.join(DIR, 'pdf', id + '.pdf');
  fs.mkdirSync(path.join(DIR, 'pdf'), { recursive: true });
  const old = fs.existsSync(h) ? fs.readFileSync(h, 'utf8') : null;
  if (old !== html || !fs.existsSync(p)) {
    fs.writeFileSync(h, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 60000 });
  }
  return extractPages(new Uint8Array(fs.readFileSync(p)));
}

export const TODAY = '2026-12-27';
// The page's result: verdict plus the renderSummary overrides, warnings and the card question.
export function pageView(res, { cardChoice = null, flipped = false, opening, closing, txns } = {}) {
  txns = (txns || res.txns).map(t => ({ ...t }));
  if (flipped) for (const t of txns) t.amount = -t.amount;
  const op = opening !== undefined ? opening : res.opening, cl = closing !== undefined ? closing : res.closing;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  const v = verdict({ txns, opening: op, closing: cl, newestFirst: res.newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: flipped }, typed: opening !== undefined || closing !== undefined });
  const r = res;
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > TODAY) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && r.cardConfidence === 'strong') v.kind = 'bad';
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, op, cl, r.newestFirst) ? 1 : -1;
    if (txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign) >= 0) v.kind = 'bad';
  }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, op, cl, r.newestFirst).conflict) v.kind = 'bad';
  if (v.kind === 'good' && dateDoubt) v.kind = 'bad', v.text = 'Amounts verified, but check the dates';
  const w = [];
  if (r.summarySkipped) w.push('summarySkipped ' + r.summarySkipped);
  if (r.pendingSkipped) w.push('pendingSkipped ' + r.pendingSkipped);
  if (r.unread && r.unread.length) w.push('unread ' + r.unread.length);
  // export, as the Download button does
  let cardSign = 1;
  if (r.looksLikeCard && cardChoice && cardChoice !== 'bank') cardSign = (cardChoice === 'negative') === chargesArePositive(txns, op, cl, r.newestFirst) ? -1 : 1;
  const exportFor = (f, df = 'ISO') => {
    const splitSign = f === 'split' && r.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, op, cl, r.newestFirst) ? -1 : 1) : cardSign;
    return toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), f, df);
  };
  const csv = exportFor('standard');
  const exported = csv.trim().split('\r\n').slice(1).map(line => { const cells = parseCSVLine(line); return { date: cells[0], description: cells[1], amount: +cells[2] }; });
  return { kind: v.kind, text: v.text, warnings: w, cardQ: !!r.looksLikeCard, cardConfidence: r.cardConfidence, exported, exportFor, txns };
}
export function parseCSVLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out;
}

// Compare exported rows against expected [{date, amount}] as multisets (order-insensitive) and in count.
export function compare(exported, expected, { checkDates = true } = {}) {
  const key = x => (checkDates ? x.date + '|' : '') + x.amount.toFixed(2);
  const a = exported.map(key).sort(), b = expected.map(key).sort();
  const missing = [], extra = [];
  const ca = new Map(); for (const k of a) ca.set(k, (ca.get(k) || 0) + 1);
  for (const k of b) { if (ca.get(k)) ca.set(k, ca.get(k) - 1); else missing.push(k); }
  for (const [k, n] of ca) for (let i = 0; i < n; i++) extra.push(k);
  return { ok: !missing.length && !extra.length, missing, extra };
}

export { parseStatement, checkBalances };
