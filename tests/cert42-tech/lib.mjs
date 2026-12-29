// cert42 probe helpers: HTML statement builder, Chrome PDF printing, page simulation.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const DIR = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const m = (v, o = {}) => { // money
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cur = o.cur || '';
  if (v < 0 && o.neg === 'paren') return `(${cur}${s})`;
  if (v < 0 && o.neg === 'trail') return `${cur}${s}-`;
  if (v < 0 && o.neg === 'none') return `${cur}${s}`;
  return (v < 0 ? '-' : '') + cur + s;
};
export const r2 = v => Math.round(v * 100) / 100;

const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:34px}
h1{font-size:15pt;margin:0} h2{font-size:11pt;margin:14px 0 2px} .muted{color:#555;font-size:8.5pt}
table{border-collapse:collapse;width:100%;margin-top:8px} th{text-align:left;border-bottom:1px solid #444;padding:3px 5px;font-size:8.5pt;vertical-align:bottom}
td{padding:3px 5px;vertical-align:top} td.n,th.n{text-align:right;white-space:nowrap} .box{border:1px solid #999;padding:6px;margin-top:10px}
.pb{page-break-before:always} .small{font-size:8pt}`;
export const doc = body => `<!doctype html><html><head><meta charset='utf-8'><style>${CSS}</style></head><body>${body}</body></html>`;
// headers: [['Date'],['Description'],['Amount','n']]; rows: arrays of cell strings
export const table = (headers, rows, cls = '') => `<table class='${cls}'><tr>${headers.map(([t, c]) => `<th class='${c || ''}'>${t}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class='${headers[i] && headers[i][1] || ''}'>${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
export const kv = pairs => `<table>${pairs.map(([k, v]) => `<tr><td>${k}</td><td class='n'>${v}</td></tr>`).join('')}</table>`;

export function pdfFor(name, html) {
  const h = path.join(DIR, 'pdf', name + '.html'), p = path.join(DIR, 'pdf', name + '.pdf');
  const old = fs.existsSync(h) ? fs.readFileSync(h, 'utf8') : null;
  if (old !== html || !fs.existsSync(p)) {
    fs.writeFileSync(h, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  }
  return p;
}

// Page simulation: the same steps app.js takes for a card answer and for downloads.
export function simulate(res, choice) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, nf = res.newestFirst;
  const cp = chargesArePositive(txns, opening, closing, nf);
  const cardSign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === cp ? -1 : 1);
  const v = finalVerdict({ txns, opening, closing, newestFirst: nf, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: res.looksLikeCard ? choice : null, cardSign, flipped: false });
  const std = txns.map(t => r2(t.amount * cardSign));
  const splitSign = res.looksLikeCard && choice && choice !== 'bank' ? (cp ? -1 : 1) : cardSign;
  const split = txns.map(t => r2(t.amount * splitSign)); // negative = Debit column
  const csv = toCSV(txns.map(t => ({ ...t, amount: t.amount * splitSign })), 'split', 'ISO');
  return { v, std, split, cardSign, csv };
}

export function warnings(res, txns) {
  const w = [];
  if (res.badDates) w.push('badDates');
  if (res.outOfPeriod) w.push('outOfPeriod ' + res.outOfPeriod);
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('year guessed');
  if (res.summarySkipped) w.push('summarySkipped ' + res.summarySkipped);
  if (res.dateOrderGuessed) w.push('dateOrderGuessed');
  if (res.pendingSkipped) w.push('pending ' + res.pendingSkipped);
  if (res.unread && res.unread.length) w.push('unread ' + res.unread.length);
  return w;
}

export async function parseFile(p) {
  const pages = await extractPages(new Uint8Array(fs.readFileSync(p)));
  return { pages, res: parseStatement(pages) };
}
