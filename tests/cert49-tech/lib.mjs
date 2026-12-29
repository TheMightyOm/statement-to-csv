// cert49 probe helpers: HTML statement -> PDF (headless Chrome) -> pdf.js text -> parseStatement -> finalVerdict.
// The card-sign, typed-balance and split-column logic mirrors docs/app.js.
import fs from 'fs'; import path from 'path'; import { execFile } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import * as V from '../../src/verdict.js';
const { finalVerdict, chargesArePositive, typedSign = (t, o, c, n, sign) => sign } = V; // older builds have no typedSign

export const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TODAY = '2026-12-29';
export const r2 = v => Math.round(v * 100) / 100;
export const n2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sg = v => (v < 0 ? '-' : '') + n2(v);
export const comma = v => n2(v).replace(/[.,]/g, c => (c === '.' ? ',' : '.'));
export const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const a = i.slice(-3), b = i.slice(0, -3); return (b ? b.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + a + '.' + d; };

const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111;margin:30px}h1{font-size:15pt;margin:0 0 4px}h3{font-size:10.5pt;margin:12px 0 2px}
.m{color:#444;font-size:8.5pt;margin:1px 0}table{border-collapse:collapse;margin-top:8px}th{text-align:left;border-bottom:1px solid #444;padding:3px 6px;font-size:8.5pt}
td{padding:3px 6px;vertical-align:top}.n{text-align:right;white-space:nowrap}.t{width:100%}.pb{page-break-after:always}`;
export const doc = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${css}</style></head><body>${body}</body></html>`;
export const kv = pairs => `<table>${pairs.map(p => `<tr>${p.map((c, i) => `<td class="${i ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
// headers: 'Text' = text column, '>Text' = right-aligned number column; pass null for a page that repeats no headings
export const tx = (headers, rows, cols) => { const H = headers || cols, N = H.map(h => h[0] === '>'); return `<table class="t">${headers ? `<tr>${headers.map((h, i) => `<th class="${N[i] ? 'n' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map((c, i) => `<td class="${N[i] ? 'n' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`; };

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
  const txns = res.txns.map(t => ({ ...t })), [o, c] = typed || [res.opening, res.closing];
  const pos = chargesArePositive(txns, o, c, res.newestFirst), asCard = res.looksLikeCard && choice && choice !== 'bank';
  const cardSign = asCard && (choice === 'negative') === pos ? -1 : 1;
  const checkSign = typed ? typedSign(txns, o, c, res.newestFirst, res.balanceSign || 1, res.looksLikeCard) : res.balanceSign || 1;
  const v = finalVerdict({ txns, opening: o, closing: c, newestFirst: res.newestFirst, res, typed: !!typed, checkSign, cardChoice: choice, cardSign, flipped: false, today: TODAY });
  const splitSign = asCard ? (pos ? -1 : 1) : cardSign;
  return { choice: choice || '-', kind: v.kind, text: v.text, single: txns.map(t => r2(t.amount * cardSign)), split: txns.map(t => r2(t.amount * splitSign)) };
}

// L: expected rows in printed order, holder's view. o.card: it really is a card. o.loan: it really is money owed, so the "may be a loan"
// note is justified. o.bal: true [opening, closing] for the typed path.
export function evaluate(res, L, o = {}) {
  if (res.kind !== 'statement') return { status: L.length ? 'flagged' : 'correct', needless: false, detail: `kind=${res.kind}: the page says no transactions were read` };
  const exp = L.map(e => e.v), rowsOk = res.txns.length === exp.length, notes = [];
  const eq = (a, b) => rowsOk && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
  const loud = res.pendingSkipped || res.summarySkipped || (res.unread || []).length;
  const honest = c => !res.looksLikeCard || (o.card ? c !== 'bank' : c === 'bank');
  let silent = false, main = null, typedSilent = false;
  for (const c of res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null]) {
    const check = p => eq(p.single, c === 'positive' ? exp.map(v => -v) : exp) && eq(p.split, exp);
    const p = judge(res, c), ok = check(p), h = honest(c);
    if (h && p.kind === 'good' && !ok && !loud) silent = true;
    const justified = o.loan && /may be a loan/.test(p.text);
    if (h && !main) main = { ok, fine: p.kind === 'good' || justified, text: p.text };
    let t = '';
    if (o.bal && h && p.kind !== 'good') { const q = judge(res, c, o.bal), okT = check(q); t = ` typed:${q.kind}${okT ? '' : ' WRONG'}`; if (q.kind === 'good' && !okT) typedSilent = true; }
    notes.push(`${p.choice}:${p.kind}${ok ? '' : ' WRONG'}${h ? '' : ' (untrue answer)'}${t}`);
  }
  if (!rowsOk) notes.push(`rows ${res.txns.length}/${exp.length}`);
  const datesBad = rowsOk && res.txns.some((t, i) => t.date !== L[i].d);
  if (datesBad) notes.push('DATES ' + res.txns.map((t, i) => (t.date !== L[i].d ? `#${i + 1} ${t.date}!=${L[i].d}` : '')).filter(Boolean).slice(0, 3).join(' '));
  if (typedSilent) notes.push('GREEN-BUT-WRONG after typing the true balances');
  return { status: silent ? 'silent' : main.ok && main.fine ? 'correct' : 'flagged', needless: !silent && main.ok && !main.fine, datesBad, typedSilent,
    detail: `${notes.join('; ')} | card=${res.looksLikeCard ? res.cardConfidence : 'no'} liab=${!!res.liabilityHint} bs=${res.balanceSign} flip=${res.flipped} open=${res.opening} close=${res.closing} unread=${(res.unread || []).length} skipped=${res.pendingSkipped}/${res.summarySkipped}\n      "${main.text.slice(0, 230)}"\n      got ${res.txns.map(t => t.date.slice(5) + ' ' + t.amount).join(', ').slice(0, 330)}` };
}

export async function runPdf(name, html, L, o) {
  const p = await pdf(name, html);
  const res = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(p))));
  return { res, ...evaluate(res, L, o) };
}
