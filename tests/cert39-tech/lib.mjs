// cert39 probe helpers: HTML -> PDF (headless Chrome) -> pdf.js text -> parseStatement -> finalVerdict + exports.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import crypto from 'crypto';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

const here = path.dirname(new URL(import.meta.url).pathname);
const pdfDir = path.join(here, 'pdf');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(pdfDir, { recursive: true });

export const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:32px}
h1{font-size:14pt;margin:0 0 4px} h2{font-size:10.5pt;margin:14px 0 2px} .muted{color:#555;font-size:8.5pt}
table{border-collapse:collapse;width:100%;margin-top:6px} th{text-align:left;border-bottom:1px solid #444;padding:3px 5px;font-size:8.5pt}
td{padding:3px 5px;vertical-align:top} td.n,th.n{text-align:right;white-space:nowrap} .pb{page-break-before:always}
.box{border:1px solid #888;padding:6px;margin:6px 0;width:46%;display:inline-block;vertical-align:top} .tot td{font-weight:bold;border-top:1px solid #999}`;

export const doc = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${css}</style></head><body>${body}</body></html>`;
// headers: array of [text, numeric?]; rows: arrays of cells (strings); a row object {tot:true, cells} renders as a total line
export function tbl(headers, rows, attrs = '') {
  const h = '<tr>' + headers.map(([t, n]) => `<th${n ? ' class="n"' : ''}>${t}</th>`).join('') + '</tr>';
  const b = rows.map(r => { const cells = Array.isArray(r) ? r : r.cells; return `<tr${r.tot ? ' class="tot"' : ''}>` + cells.map((c, i) => `<td${headers[i] && headers[i][1] ? ' class="n"' : ''}${c && c.span ? ` colspan="${c.span}"` : ''}>${c && c.t != null ? c.t : (c ?? '')}</td>`).join('') + '</tr>'; }).join('');
  return `<table ${attrs}>${h}${b}</table>`;
}
export const money = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };

export async function pagesFromHtml(name, html) {
  const hp = path.join(pdfDir, name + '.html'), pp = path.join(pdfDir, name + '.pdf'), hashP = path.join(pdfDir, name + '.sha');
  const sha = crypto.createHash('sha1').update(html).digest('hex');
  if (!(fs.existsSync(pp) && fs.existsSync(hashP) && fs.readFileSync(hashP, 'utf8') === sha)) {
    fs.writeFileSync(hp, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pp}`, 'file://' + hp], { stdio: 'ignore', timeout: 60000 });
    fs.writeFileSync(hashP, sha);
  }
  return extractPages(new Uint8Array(fs.readFileSync(pp)));
}

// Hand-placed text: lines = [{ y, items: [[x, str, w?]] }] per page.
export function handPages(pagesSpec) {
  return pagesSpec.map(lines => ({ items: lines.flatMap(([y, ...cells]) => cells.map(([x, str, w]) => ({ str, x, y, w: w ?? str.length * 4.6, h: 9 }))) }));
}

const r2 = v => Math.round(v * 100) / 100;
const TODAY = '2026-12-28';

// Simulate the page for one card answer: table/single-column file sign, and split file sign (app.js cardSignFor / download).
function pageFor(res, answer) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, nf = res.newestFirst;
  let cardSign = 1;
  if (res.looksLikeCard && answer && answer !== 'bank') cardSign = (answer === 'negative') === chargesArePositive(txns, opening, closing, nf) ? -1 : 1;
  const v = finalVerdict({ txns, opening, closing, newestFirst: nf, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: res.looksLikeCard ? answer : null, cardSign, flipped: false, today: TODAY });
  const single = txns.map(t => r2(t.amount * cardSign));
  const splitSign = res.looksLikeCard && answer && answer !== 'bank' ? (chargesArePositive(txns, opening, closing, nf) ? -1 : 1) : cardSign;
  const split = txns.map(t => r2(t.amount * splitSign)); // negative = Debit column
  const csv = { std: toCSV(txns.map((t, i) => ({ ...t, amount: single[i] })), 'standard'), split: toCSV(txns.map((t, i) => ({ ...t, amount: split[i] })), 'split'), qb: toCSV(txns.map((t, i) => ({ ...t, amount: single[i] })), 'quickbooks', 'MDY') };
  return { v, single, split, csv, cardSign };
}

// Multiset compare of signed amounts; also returns date/row-count notes.
function compare(got, exp) {
  const a = [...got].map(r2).sort((x, y) => x - y), b = [...exp].map(r2).sort((x, y) => x - y);
  if (a.length !== b.length) return `rows ${a.length} vs expected ${b.length}`;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.001) return `amounts differ (got ${a.join(',')} | exp ${b.join(',')})`.slice(0, 260);
  return null;
}

// c = { name, type: 'bank'|'card'|'liability', pages, rows: [[date, amount]] in the account's own convention
//       (bank: money in +; card/liability: charges/advances +, payments -), expectAmber?: bool }
export function evaluate(c) {
  const res = parseStatement(c.pages);
  if (res.kind !== 'statement') return { status: 'flagged', note: `no statement (${res.kind}) - page says no table/no text` };
  const exp = c.rows.map(r => r[1]);
  const dates = c.rows.map(r => r[0]);
  const dateNote = (() => { const g = res.txns.map(t => t.date).sort().join(), e = [...dates].sort().join(); return g === e ? '' : ' [dates differ]'; })();
  const meta = `card=${res.looksLikeCard ? res.cardConfidence : 'no'} bankLike=${res.bankLike} liab=${res.liabilityHint} open=${res.opening} close=${res.closing}`;
  const answers = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  const out = [];
  let silent = false, anyGood = false, allRight = true; const per = [];
  for (const ans of answers) {
    const p = pageFor(res, ans);
    let expSingle, expSplit;
    if (c.type === 'bank') { expSingle = exp; expSplit = exp; }
    else if (c.type === 'liability') { expSingle = null; expSplit = null; } // loan sign conventions differ by software: magnitudes and rows only
    else if (c.type === 'card') {
      if (!res.looksLikeCard) { expSingle = exp.map(v => -v); expSplit = exp.map(v => -v); } // treated as a bank account: money out (charges) should be negative
      else if (ans === 'negative') { expSingle = exp.map(v => -v); expSplit = exp.map(v => -v); }
      else if (ans === 'positive') { expSingle = exp; expSplit = exp.map(v => -v); }
      else { expSingle = null; expSplit = null; } // "not a card": as printed, user's call; only magnitudes and rows matter
    }
    const magErr = compare(p.single.map(Math.abs), exp.map(Math.abs));
    const sErr = magErr || (expSingle ? compare(p.single, expSingle) : null);
    const spErr = magErr || (expSplit ? compare(p.split, expSplit) : null);
    const good = p.v.kind === 'good';
    if (good) anyGood = true;
    const wrong = sErr || spErr;
    if (wrong) allRight = false;
    if (good && wrong && !(c.type === 'liability' && !magErr)) silent = true;
    per.push({ ans, good, wrong: !!wrong });
    out.push(`${ans || 'n/a'}:${p.v.kind}${wrong ? '(WRONG ' + (sErr || 'split ' + spErr) + ')' : ''} "${p.v.text.slice(0, 120)}"`);
  }
  // The answers that matter: a bank account must come out right with no question or with "It's not a card statement";
  // a card must come out right with both card answers. Wrong answers may be amber, never green.
  const key = c.type === 'bank' ? (res.looksLikeCard ? ['bank'] : [null]) : c.type === 'card' ? (res.looksLikeCard ? ['negative', 'positive'] : [null]) : answers;
  const keyOk = key.every(k => { const x = per.find(p => p.ans === k); return x && !x.wrong && (x.good || c.expectAmber); });
  const status = silent ? 'SILENT' : keyOk ? 'correct' : 'flagged';
  return { status, note: `${meta}${dateNote} | ${out.join(' || ')}`, res };
}
