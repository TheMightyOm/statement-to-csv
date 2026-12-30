// cert67 probe helpers (judging copied from tests/cert66-tech/lib.mjs after checking it against docs/app.js 10309455): HTML statement -> PDF (headless Chrome) -> pdf.js text -> parseStatement -> finalVerdict, on every
// path a user can take. The card-sign logic mirrors docs/app.js (cardSignFor and the split export).
import fs from 'fs'; import path from 'path'; import { execFile } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import * as V from '../../src/verdict.js';
const { finalVerdict, chargesArePositive, typedSign = (t, o, c, n, sign) => sign } = V; // older builds have no typedSign

export const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TODAY = '2026-12-30';
const r2 = v => Math.round(v * 100) / 100;

export const n2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sg = v => (v < 0 ? '-' : '') + n2(v);
export const comma = v => n2(v).replace(/[.,]/g, c => (c === '.' ? ',' : '.'));
export const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const a = i.slice(-3), b = i.slice(0, -3); return (b ? b.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + a + '.' + d; };

const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111;margin:30px}h1{font-size:15pt;margin:0 0 4px}h3{font-size:10.5pt;margin:12px 0 2px}
.m{color:#444;font-size:8.5pt;margin:1px 0}table{border-collapse:collapse;margin-top:8px}th{text-align:left;border-bottom:1px solid #444;padding:3px 6px;font-size:8.5pt}
td{padding:3px 6px;vertical-align:top}.n{text-align:right;white-space:nowrap}.t{width:100%}.pb{page-break-after:always}.box{border:1px solid #999;padding:6px;margin-top:8px}`;
export const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
export const kv = pairs => `<table>${pairs.map(p => `<tr>${p.map((c, i) => `<td class="${i ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
// headers: 'Text' for a text column, '>Text' for a right-aligned number column
export const tx = (headers, rows) => { const N = headers.map(h => h[0] === '>'); return `<table class="t"><tr>${headers.map((h, i) => `<th class="${N[i] ? 'n' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${N[i] ? 'n' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`; };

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
  const checkSign = typed ? typedSign(txns, o, c, res.newestFirst, res.balanceSign || 1, res.looksLikeCard) : res.balanceSign || 1; // as docs/app.js renderSummary
  const v = finalVerdict({ txns, opening: o, closing: c, newestFirst: res.newestFirst, res, typed: !!typed, checkSign, cardChoice: choice, cardSign, flipped: false, today: TODAY });
  const splitSign = asCard ? (pos ? -1 : 1) : cardSign;
  return { choice: choice || '-', kind: v.kind, text: v.text, single: txns.map(t => r2(t.amount * cardSign)), split: txns.map(t => r2(t.amount * splitSign)) };
}

// expect rows are in printed order, from the holder's view. o.card: it really is a credit card. o.bal: the true [opening, closing], for the typed path.
export function evaluate(name, res, expect, o = {}) {
  if (res.kind !== 'statement') return { status: 'flagged', detail: `kind=${res.kind}; the page says no transactions were read` };
  const exp = expect.map(e => e.v), rowsOk = res.txns.length === exp.length, notes = [];
  const eq = (a, b) => rowsOk && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
  const paths = !res.looksLikeCard ? [null] : ['negative', 'positive', 'bank'];
  let silent = false, main = null, typedSilent = false;
  const loud = (res.pendingSkipped || res.summarySkipped || (res.unread || []).length) > 0;
  const isDebt = o.card || (o.loan && res.loan); // the page words its question for a loan when it sees one
  const honest = c => !res.looksLikeCard || (isDebt ? c !== 'bank' : c === 'bank');
  for (const c of paths) {
    const check = p => eq(p.single, c === 'positive' ? exp.map(v => -v) : exp) && eq(p.split, exp);
    const p = judge(res, c), ok = check(p);
    if (honest(c) && p.kind === 'good' && !ok && !loud) silent = true;
    if (!main && honest(c)) main = { ok, green: p.kind === 'good' };
    let t = '';
    if (o.bal && honest(c) && p.kind !== 'good') { const q = judge(res, c, o.bal), okT = check(q); t = ` typed:${q.kind}${okT ? '' : ' WRONG'}`; if (q.kind === 'good' && !okT) typedSilent = true; }
    notes.push(`${p.choice}:${p.kind}${ok ? '' : ' WRONG'}${honest(c) ? '' : ' (untrue answer)'}${t}`);
  }
  if (!rowsOk) notes.push(`rows ${res.txns.length}/${exp.length}`);
  else { const d = res.txns.map((t, i) => (t.date !== expect[i].d ? `#${i + 1} ${t.date}!=${expect[i].d}` : '')).filter(Boolean); if (d.length) notes.push('dates differ: ' + d.slice(0, 3).join(' ')); }
  if (rowsOk) { const w = s => (s || '').toLowerCase().replace(/&[lg]t;/g, ' ').match(/[a-z0-9]{3,}/g) || []; const bad = res.txns.map((t, i) => { const have = new Set(w(t.description + ' ' + (t.ref || ''))); return w(expect[i].s).filter(x => !have.has(x)).length ? `#${i + 1} "${t.description.slice(0, 60)}" want "${expect[i].s.slice(0, 60)}"` : ''; }).filter(Boolean); if (bad.length) notes.push('descriptions differ: ' + bad.slice(0, 3).join(' ')); }
  if (typedSilent) notes.push('GREEN-BUT-WRONG after typing the true balances');
  const datesBad = rowsOk && res.txns.some((t, i) => t.date !== expect[i].d);
  const v0 = judge(res, res.looksLikeCard ? (isDebt ? 'negative' : 'bank') : null);
  // o.just: a note this statement deserves (decided before the run), so a right result that carries it is still correct
  const justified = main.ok && !main.green && o.just && o.just.test(v0.text);
  const status = silent ? 'silent' : main.ok && (main.green || justified) ? 'correct' : 'flagged';
  return { status, datesBad, rightButWarned: main.ok && !main.green && !justified, justified: !!justified, quiet: status !== 'silent' && main.green && !main.ok, text: v0.text, typedSilent, detail: `${notes.join('; ')} | card=${res.looksLikeCard ? res.cardConfidence : 'no'} liab=${!!res.liabilityHint} bs=${res.balanceSign} flip=${res.flipped} open=${res.opening} close=${res.closing} unread=${(res.unread || []).length} skipped=${res.pendingSkipped}/${res.summarySkipped}\n      "${v0.text.slice(0, 200)}"\n      got ${res.txns.map(t => t.date.slice(5) + ' ' + t.amount).join(', ').slice(0, 330)}` };
}

export async function runPdf(name, html, expect, o) {
  const p = await pdf(name, html);
  const res = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(p))));
  return { res, ...evaluate(name, res, expect, o) };
}
