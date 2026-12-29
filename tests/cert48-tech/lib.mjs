// cert48 helpers: HTML statement -> PDF (headless Chrome) -> pdf.js text -> parseStatement -> finalVerdict, on every
// path a user can take. The card-sign logic mirrors docs/app.js (cardSignFor and the split export).
import fs from 'fs'; import path from 'path'; import { execFile } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TODAY = '2026-12-29';
export const r2 = v => Math.round(v * 100) / 100;
export const n2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sg = v => (v < 0 ? '-' : '') + n2(v);
export const comma = v => n2(v).replace(/[.,]/g, c => (c === '.' ? ',' : '.'));
export const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const a = i.slice(-3), b = i.slice(0, -3); return (b ? b.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + a + '.' + d; };

const CSS = `body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#111;margin:26px 34px}h1{font-size:14pt;margin:0 0 4px}h3{font-size:10pt;margin:14px 0 2px}
.m{color:#333;font-size:8pt;margin:2px 0}table{border-collapse:collapse;margin-top:8px}th{text-align:left;border-bottom:1px solid #555;padding:3px 7px;font-size:8pt;vertical-align:bottom}
td{padding:3px 7px;vertical-align:top}.n{text-align:right;white-space:nowrap}.t{width:100%}.pb{page-break-after:always}.w{max-width:190px}td:first-child{white-space:nowrap}`;
export const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
export const kv = pairs => `<table>${pairs.map(p => `<tr>${p.map((c, i) => `<td class="${i ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
// a summary box: labels on one line, figures under them
export const box = (labels, vals) => `<table class="t"><tr>${labels.map(l => `<td>${l}</td>`).join('')}</tr><tr>${vals.map(l => `<td>${l}</td>`).join('')}</tr></table>`;
// headers: 'Text' for a text column, '>Text' for a right-aligned number column
export const tx = (headers, rows) => { const N = headers.map(h => h[0] === '>'); return `<table class="t"><tr>${headers.map((h, i) => `<th class="${N[i] ? 'n' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${N[i] ? 'n' : 'w'}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`; };

export async function pdf(name, html) {
  const h = path.join(OUT, name + '.html'), p = path.join(OUT, name + '.pdf');
  if (fs.existsSync(p) && fs.existsSync(h) && fs.readFileSync(h, 'utf8') === html) return p;
  fs.rmSync(p, { force: true }); fs.writeFileSync(h, html);
  const prof = path.join(OUT, '.prof-' + name);
  await new Promise((ok, no) => execFile(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--user-data-dir=${prof}`, `--print-to-pdf=${p}`, 'file://' + h], { timeout: 60000 }, e => (fs.existsSync(p) ? ok() : no(e || new Error('no pdf')))));
  fs.rmSync(prof, { recursive: true, force: true });
  return p;
}

function judge(res, choice, typed) {
  const txns = res.txns.map(t => ({ ...t }));
  const [o, c] = typed || [res.opening, res.closing];
  const pos = chargesArePositive(txns, o, c, res.newestFirst);
  const asCard = res.looksLikeCard && choice && choice !== 'bank';
  const cardSign = asCard && (choice === 'negative') === pos ? -1 : 1;
  const v = finalVerdict({ txns, opening: o, closing: c, newestFirst: res.newestFirst, res, typed: !!typed, checkSign: res.balanceSign || 1, cardChoice: choice, cardSign, flipped: false, today: TODAY });
  const splitSign = asCard ? (pos ? -1 : 1) : cardSign;
  return { kind: v.kind, text: v.text, single: txns.map(t => r2(t.amount * cardSign)), split: txns.map(t => r2(t.amount * splitSign)) };
}

// expect: rows in printed order, holder's view. o.card: a real credit card. o.bal: the true [opening, closing] a user would type.
// o.note: a warning that is justified on this statement (a loan, two accounts, no balances printed), as a regex decided before running.
export function evaluate(res, expect, o = {}) {
  if (res.kind !== 'statement') return { status: 'flagged', right: false, detail: `kind=${res.kind}: the page says no transaction table was found` };
  const exp = expect.map(e => e.v), rowsOk = res.txns.length === exp.length, notes = [];
  const eq = (a, b) => rowsOk && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
  const honest = c => !res.looksLikeCard || (o.card ? c !== 'bank' : c === 'bank');
  let silent = false, main = null, why = '';
  for (const c of res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null]) {
    const check = p => eq(p.single, c === 'positive' ? exp.map(v => -v) : exp) && eq(p.split, exp);
    const p = judge(res, c), ok = check(p);
    if (honest(c) && p.kind === 'good' && !ok) silent = true;
    if (!main && honest(c)) { main = { ok, green: p.kind === 'good', justified: !!(o.note && o.note.test(p.text)) }; why = p.text; }
    let t = '';
    if (o.bal && honest(c) && p.kind !== 'good') { const q = judge(res, c, o.bal), okT = check(q); t = `, after typing balances: ${q.kind}${okT ? '' : ' WRONG'}`; if (q.kind === 'good' && !okT) silent = true; }
    notes.push(`${c || 'no question'}: ${p.kind}${ok ? '' : ' WRONG'}${honest(c) ? '' : ' (untrue answer)'}${t}`);
  }
  if (!rowsOk) notes.push(`rows ${res.txns.length}/${exp.length}`);
  const badDates = rowsOk ? res.txns.map((t, i) => (t.date !== expect[i].d ? `#${i + 1} ${t.date}, printed ${expect[i].d}` : '')).filter(Boolean) : [];
  const badText = rowsOk ? res.txns.map((t, i) => (t.description.replace(/\W+/g, '').toLowerCase().includes(expect[i].s.split(' ')[0].replace(/\W+/g, '').toLowerCase()) ? '' : `#${i + 1} "${t.description}"`)).filter(Boolean) : [];
  if (badDates.length) notes.push('DATES: ' + badDates.slice(0, 3).join('; '));
  if (badText.length) notes.push('DESCRIPTIONS: ' + badText.slice(0, 3).join('; '));
  const status = silent ? 'silent' : main.ok && (main.green || main.justified) ? 'correct' : 'flagged';
  return { status, right: main.ok, green: main.green, badDates: badDates.length, badText: badText.length, why, detail: `${notes.join(' | ')}\n    "${why.slice(0, 230)}"\n    card=${res.looksLikeCard ? res.cardConfidence : 'no'} loan=${!!res.liabilityHint} open=${res.opening} close=${res.closing} unread=${(res.unread || []).length} left-out=${res.pendingSkipped}/${res.summarySkipped}\n    got ${res.txns.map(t => t.date.slice(5) + ' ' + t.amount).join(', ').slice(0, 400)}` };
}

export async function runPdf(name, html, expect, o) {
  const res = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(await pdf(name, html)))));
  return { res, ...evaluate(res, expect, o) };
}
