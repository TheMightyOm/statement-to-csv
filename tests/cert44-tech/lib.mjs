// cert44 probe helpers: build HTML statements, print them to PDF with headless Chrome, read them back with
// pdf.js, and judge every path a user can take (no card answer, each card answer, split export) with finalVerdict().
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TODAY = '2026-12-28';

export const n2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const neg = (v, style = '-') => v >= 0 ? n2(v) : style === '()' ? `(${n2(v)})` : style === 'trail' ? `${n2(v)}-` : style === 'CR' ? `${n2(v)} CR` : `-${n2(v)}`;
export const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (v < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };

const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:34px}
h1{font-size:15pt;margin:0 0 4px} .m{color:#444;font-size:9pt;margin:1px 0}
table{border-collapse:collapse;margin-top:10px} th{text-align:left;border-bottom:1px solid #444;padding:3px 7px;font-size:9pt}
td{padding:3px 7px;vertical-align:top} .n{text-align:right;white-space:nowrap} .t{width:100%} .pb{page-break-after:always}
.box{border:1px solid #999;padding:6px;margin-top:8px}`;
export const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
export const kv = (pairs, cls = '') => `<table class="${cls}">${pairs.map(p => `<tr>${p.map((c, i) => `<td class="${i ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
// headers: [[text, numeric?, width]]
export const tx = (headers, rows) => `<table class="t"><tr>${headers.map(([t, n, w]) => `<th class="${n ? 'n' : ''}" style="${w ? 'width:' + w + 'px' : ''}">${t}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${headers[i] && headers[i][1] ? 'n' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;

export function pdf(name, html) {
  const h = path.join(OUT, name + '.html'), p = path.join(OUT, name + '.pdf');
  if (fs.existsSync(p) && fs.existsSync(h) && fs.readFileSync(h, 'utf8') === html) return p; // unchanged: reuse the PDF
  fs.writeFileSync(h, html);
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 60000 });
  return p;
}

// Same logic as docs/app.js: the card sign, the split export sign, and the warnings list.
function cardSignFor(res, txns, o, c, nf, choice) {
  if (!res.looksLikeCard || !choice || choice === 'bank') return 1;
  return (choice === 'negative') === chargesArePositive(txns, o, c, nf) ? -1 : 1;
}
function warnings(res, txns, cardChoice, cardSign) {
  const w = [];
  if (res.badDates) w.push('badDates'); if (res.outOfPeriod) w.push('outOfPeriod');
  if (txns.some(x => x.date > TODAY)) w.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) w.push('yearGuessed');
  if (res.summarySkipped) w.push('summarySkipped:' + res.summarySkipped);
  if (res.looksLikeCard && cardChoice && cardSign === -1) w.push('cardSignNote');
  if (res.dateOrderGuessed) w.push('dateOrderGuessed');
  if (res.pendingSkipped) w.push('pending:' + res.pendingSkipped);
  if (res.unread && res.unread.length) w.push('unread:' + res.unread.length);
  return w;
}
export function judgePath(res, choice, { flipped = false, typed = null } = {}) {
  const txns = res.txns.map(t => ({ ...t, amount: flipped ? -t.amount : t.amount }));
  const opening = typed ? typed[0] : res.opening, closing = typed ? typed[1] : res.closing;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  const cardSign = cardSignFor(res, txns, opening, closing, res.newestFirst, choice);
  const v = finalVerdict({ txns, opening, closing, newestFirst: res.newestFirst, res, typed: !!typed, checkSign, cardChoice: choice, cardSign, flipped, today: TODAY });
  const single = txns.map(t => Math.round(t.amount * cardSign * 100) / 100);
  const splitSign = res.looksLikeCard && choice && choice !== 'bank' ? (chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1) : cardSign;
  const split = txns.map(t => Math.round(t.amount * splitSign * 100) / 100); // Debit = negative, Credit = positive
  const csv = toCSV(txns.map(t => ({ ...t, amount: t.amount * splitSign })), 'split', 'ISO');
  return { choice: choice || 'none', kind: v.kind, text: v.text, single, split, csv, warn: warnings(res, txns, choice, cardSign), dates: txns.map(t => t.date) };
}

// expect: [{ d, v }] holder view (money out negative; on cards and loans, charges/advances negative, payments positive).
// card: true when it really is a card statement (then "It's not a card statement" is not an honest answer).
export function evaluate(name, res, expect, { card = false } = {}) {
  if (res.kind !== 'statement') return { status: 'flagged', line: `${name}: kind=${res.kind} (no rows read; page says so)` };
  const paths = [];
  if (!res.looksLikeCard) paths.push(judgePath(res, null));
  else { paths.push(judgePath(res, 'negative')); paths.push(judgePath(res, 'positive')); paths.push(judgePath(res, 'bank')); }
  const exp = expect.map(e => e.v), expDates = expect.map(e => e.d);
  const rowsOk = res.txns.length === expect.length;
  const datesOk = rowsOk && res.txns.every((t, i) => t.date === expDates[i]);
  const notes = []; let silent = false, mainOk = false, mainGreen = false;
  for (const p of paths) {
    // What a correct file looks like on this path.
    let want = exp, wantSplit = exp;
    if (p.choice === 'positive') want = exp.map(v => -v); // charges positive by the user's choice; split must still put charges in Debit
    if (p.choice === 'bank' && card) continue; // not an honest answer on a real card
    const okSingle = rowsOk && p.single.every((v, i) => Math.abs(v - want[i]) < 0.005);
    const okSplit = rowsOk && p.split.every((v, i) => Math.abs(v - wantSplit[i]) < 0.005);
    const green = p.kind === 'good';
    const strongNotes = p.warn.filter(w => /^(summarySkipped|pending|unread)/.test(w));
    const counted = p.choice === 'none' || p.choice === 'negative' || (p.choice === 'bank' && !card);
    if (green && (!okSingle || !okSplit) && !strongNotes.length && counted) silent = true;
    if (green && (!okSingle || !okSplit) && !counted) notes.push(`[${p.choice}: green but wrong (user's own choice)]`);
    const isMain = p.choice === 'none' || (res.looksLikeCard && (card ? p.choice === 'negative' : p.choice === 'bank'));
    if (isMain) { mainOk = okSingle && okSplit; mainGreen = green; }
    notes.push(`${p.choice}:${p.kind}${okSingle ? '' : ' single-WRONG'}${okSplit ? '' : ' split-WRONG'}${p.warn.length ? ' warn=' + p.warn.join('|') : ''}`);
  }
  if (!res.looksLikeCard && res.liabilityHint && rowsOk) { const f = judgePath(res, null, { flipped: true }); notes.push(`afterFlip:${f.kind}${f.single.every((v, i) => Math.abs(v - exp[i]) < 0.005) ? ' ok' : ' wrong'}`); }
  if (!rowsOk) notes.push(`rows ${res.txns.length}/${expect.length}`);
  if (rowsOk && !datesOk) notes.push('dates differ: ' + res.txns.map((t, i) => t.date !== expDates[i] ? `#${i + 1} ${t.date}!=${expDates[i]}` : '').filter(Boolean).slice(0, 3).join(' '));
  const status = silent ? 'SILENT' : mainOk && mainGreen ? 'correct' : 'flagged';
  const v0 = paths[0];
  return { status, line: `${name}: ${notes.join('; ')} | card=${res.looksLikeCard ? res.cardConfidence : 'no'} liab=${!!res.liabilityHint} bs=${res.balanceSign} flip=${res.flipped} | "${v0.text.slice(0, 110)}"`, paths };
}

export async function runPdf(name, html, expect, o) {
  const p = pdf(name, html);
  const pages = await extractPages(new Uint8Array(fs.readFileSync(p)));
  const res = parseStatement(pages);
  return { res, ...evaluate(name, res, expect, o) };
}
export function runItems(name, pages, expect, o) {
  const res = parseStatement(pages);
  return { res, ...evaluate(name, res, expect, o) };
}
