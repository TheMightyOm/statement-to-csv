// cert34 harness: HTML statement -> Chrome PDF -> pdf.js text -> parseStatement -> finalVerdict + simulated page exports.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
import { extractPages } from '../../src/extract-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const outDir = path.join(here, 'out');
fs.mkdirSync(outDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const usd = (v, opt = {}) => {
  const a = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (v >= 0) return (opt.cur || '') + a;
  if (opt.neg === 'paren') return '(' + (opt.cur || '') + a + ')';
  if (opt.neg === 'trail') return (opt.cur || '') + a + '-';
  if (opt.neg === 'cr') return a + ' CR';
  return '-' + (opt.cur || '') + a;
};
export const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (v < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
export const r2 = v => Math.round(v * 100) / 100;

export const CSS = `@page{size:Letter;margin:0.5in} body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111}
table{border-collapse:collapse;width:100%;margin:6px 0} td,th{padding:2px 4px;text-align:left;vertical-align:top} th{border-bottom:1px solid #444}
.n{text-align:right;white-space:nowrap} h1{font-size:14pt;margin:0 0 4px} h2{font-size:11pt;margin:10px 0 2px} .pb{page-break-after:always} .small{font-size:7.5pt;color:#444}`;

export function doc(body) { return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`; }

export async function toPages(name, html) {
  const hp = path.join(outDir, name + '.html'), pp = path.join(outDir, name + '.pdf');
  fs.writeFileSync(hp, html);
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pp}`, 'file://' + hp], { stdio: 'ignore', timeout: 60000 });
  return extractPages(new Uint8Array(fs.readFileSync(pp)));
}

// Truth rows: { date: 'YYYY-MM-DD', amount } in "money out negative" form (bank: withdrawals negative; card: charges negative).
// kind: 'bank' | 'card' | 'loan'. Card answers are simulated exactly as docs/app.js applies them.
export function judge(c, res) {
  const out = { name: c.name, kind: c.kind, notes: [], results: [] };
  if (res.kind !== 'statement') { out.status = 'flagged'; out.notes.push('no statement result: ' + res.kind); return out; }
  const txns = res.txns.map(t => ({ ...t }));
  const answers = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  const truthKey = rows => rows.map(t => t.date + '|' + r2(t.amount).toFixed(2)).sort().join(';');
  const absKey = rows => rows.map(t => t.date + '|' + Math.abs(r2(t.amount)).toFixed(2)).sort().join(';');
  for (const ans of answers) {
    const pos = chargesArePositive(txns, res.opening, res.closing, res.newestFirst);
    const cardSign = !res.looksLikeCard || !ans || ans === 'bank' ? 1 : ((ans === 'negative') === pos ? -1 : 1);
    const v = finalVerdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, checkSign: res.balanceSign || 1, cardChoice: ans, cardSign });
    const splitSign = res.looksLikeCard && ans && ans !== 'bank' ? (pos ? -1 : 1) : cardSign;
    for (const fmt of ['standard', 'split']) {
      const sgn = fmt === 'split' ? splitSign : cardSign;
      const exp = txns.map(x => ({ ...x, amount: x.amount * sgn }));
      const csv = toCSV(exp, fmt, 'ISO');
      // read the CSV back the way a spreadsheet would
      const rows = csv.trim().split('\r\n').slice(1).map(line => { const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, '').replace(/^"|"$/g, '')); return fmt === 'split' ? { date: cells[0], amount: (cells[3] ? +cells[3] : 0) - (cells[2] ? +cells[2] : 0) } : { date: cells[0], amount: +cells[2] }; });
      let expected = c.truth;
      if (ans === 'positive' && fmt === 'standard') expected = c.truth.map(t => ({ ...t, amount: -t.amount }));
      const absOnly = ans === 'bank' && c.kind !== 'bank';
      const ok = absOnly ? absKey(rows) === absKey(c.truth) : truthKey(rows) === truthKey(expected);
      out.results.push({ ans, fmt, kind: v.kind, text: v.text, ok, n: rows.length, nt: c.truth.length });
    }
  }
  out.looksLikeCard = res.looksLikeCard; out.conf = res.cardConfidence; out.opening = res.opening; out.closing = res.closing;
  out.warn = { pending: res.pendingSkipped, summary: res.summarySkipped, unread: (res.unread || []).length, liability: res.liabilityHint, multi: res.multiAccount, subst: res.balancesSubstituted };
  const silent = out.results.filter(r => !r.ok && r.kind === 'good');
  const wrong = out.results.filter(r => !r.ok);
  out.status = silent.length ? 'silent' : wrong.length ? 'flagged' : 'correct';
  out.green = out.results.some(r => r.kind === 'good');
  if (c.expectAmber && out.results.every(r => r.kind !== 'good')) out.amberAsExpected = true;
  return out;
}

export async function runCase(c) {
  const pages = c.pages || await toPages(c.name, c.html);
  const res = parseStatement(pages);
  const j = judge(c, res);
  j.rows = res.txns ? res.txns.length : 0;
  j.res = res;
  return j;
}
