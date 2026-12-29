// cert45 helpers: print invented statements with headless Chrome, read with pdf.js, judge with finalVerdict() as docs/app.js does.
import fs from 'fs'; import path from 'path'; import { execFile } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
const OUT = new URL('./out/', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TODAY = '2026-12-29';
export const f = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const s = v => (v < 0 ? '-' : '') + f(v);
export const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const a = i.slice(-3), b = i.slice(0, -3); return (b ? b.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + a + '.' + d; };
export const r2 = v => Math.round(v * 100) / 100;
export const sum = L => r2(L.reduce((a, x) => a + x[2], 0));
// L = [[iso date, text, holder-signed amount]]; owed: balance is money owed
export const bal = (o, L, owed) => { let b = o; return L.map(x => (b = r2(owed ? b - x[2] : b + x[2]))); };
export const page = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8"><title>s</title><style>
@page{size:Letter;margin:14mm} body{font:9.2pt/1.35 Arial,Helvetica,sans-serif;color:#222} h1{font-size:16pt;margin:0 0 6px} h3{font-size:10.5pt;margin:16px 0 3px} p{margin:3px 0}
table{border-collapse:collapse;margin:8px 0} td,th{padding:3px 8px;text-align:left;vertical-align:top} th{border-bottom:1px solid #777} .r{text-align:right;white-space:nowrap} .w{width:100%} .sum td{border-bottom:1px solid #ddd}${css}</style></head><body>${body}</body></html>`;
// heads: 'Text' or '>Text' for right aligned columns
export const tab = (heads, rows, cls = 'w') => { const R = heads.map(h => h[0] === '>'); return `<table class="${cls}"><thead><tr>${heads.map((h, i) => `<th class="${R[i] ? 'r' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${R[i] ? 'r' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
export const box = rows => `<table class="sum">${rows.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'r' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;

export function print(name, html) {
  const h = path.join(OUT, name + '.html'), p = path.join(OUT, name + '.pdf');
  if (fs.existsSync(p) && fs.existsSync(h) && fs.readFileSync(h, 'utf8') === html) return Promise.resolve(p);
  fs.writeFileSync(h, html);
  const prof = path.join(OUT, '.prof-' + name);
  return new Promise((ok, no) => execFile(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--user-data-dir=${prof}`, `--print-to-pdf=${p}`, 'file://' + h], { timeout: 60000, killSignal: 'SIGKILL' }, e => { fs.rmSync(prof, { recursive: true, force: true }); fs.existsSync(p) ? ok(p) : no(e || new Error('no pdf ' + name)); }));
}
export const read = async p => extractPages(new Uint8Array(fs.readFileSync(p)));

function path1(res, choice) {
  const t = res.txns, { opening: o, closing: c, newestFirst: nf } = res;
  const pos = chargesArePositive(t, o, c, nf), card = res.looksLikeCard && choice && choice !== 'bank';
  const cardSign = card ? ((choice === 'negative') === pos ? -1 : 1) : 1;
  const v = finalVerdict({ txns: t, opening: o, closing: c, newestFirst: nf, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: choice, cardSign, flipped: false, today: TODAY });
  const notes = [];
  if (res.unread?.length) notes.push('unread ' + res.unread.length); if (res.pendingSkipped) notes.push('pending ' + res.pendingSkipped); if (res.summarySkipped) notes.push('summarySkipped ' + res.summarySkipped);
  return { v, notes, one: t.map(x => r2(x.amount * cardSign)), split: t.map(x => r2(x.amount * (card ? (pos ? -1 : 1) : cardSign))) };
}
// type: 'bank' | 'card' | 'loan'. Honest answers: bank -> "not a card"; card -> negative or positive; loan -> "not a card" or negative or positive.
export function judge(name, res, L, type) {
  if (res.kind !== 'statement') return { status: 'flagged', detail: `kind=${res.kind}: page says no table/text found` };
  const want = L.map(x => x[2]), same = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.005);
  const asked = res.looksLikeCard, answers = asked ? ['negative', 'positive', 'bank'] : [null];
  const honest = asked ? (type === 'bank' ? ['bank'] : type === 'card' ? ['negative', 'positive'] : ['negative', 'positive', 'bank']) : [null];
  let silent = false, allOk = true; const out = [];
  for (const a of answers) {
    const p = path1(res, a), exp = a === 'positive' ? want.map(x => -x) : want;
    const ok = same(p.one, exp) && same(p.split, want), good = p.v.kind === 'good';
    if (honest.includes(a)) { if (good && !ok && !p.notes.length) silent = true; const main = type === 'bank' || !asked ? true : a === 'negative'; if (main && !(good && ok)) allOk = false; }
    out.push(`${a || 'no question'}${honest.includes(a) ? '' : ' (untrue answer)'}: ${p.v.kind}/${ok ? 'right' : 'WRONG'}${p.notes.length ? ' [' + p.notes + ']' : ''}`);
  }
  const p0 = path1(res, honest[honest.length - 1]);
  const dates = res.txns.length === L.length ? res.txns.filter((t, i) => t.date !== L[i][0]).length : 0;
  const status = silent ? 'silent' : allOk ? 'correct' : 'flagged';
  let detail = out.join('; ') + (dates ? `; ${dates} dates differ` : '') + (asked && type === 'bank' ? '; card question asked on a bank account' : '') + (res.liabilityHint ? '; loan note' : '');
  if (status !== 'correct') detail += `\n      open ${res.opening} close ${res.closing} flipped ${res.flipped} balanceSign ${res.balanceSign}\n      page: ${p0.v.text}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(p0.one)}` + (res.unread?.length ? `\n      unread ${JSON.stringify(res.unread.map(u => u.text).slice(0, 4))}` : '');
  return { status, detail, res };
}
export { parseStatement };
