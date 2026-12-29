// cert43 probe helpers: HTML statement -> PDF (headless Chrome) -> pdf.js text -> parseStatement -> finalVerdict.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

const DIR = new URL('./out/', import.meta.url).pathname;
fs.mkdirSync(DIR, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TODAY = '2026-12-28';

const CSS = `@page{size:Letter;margin:14mm}body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#000}
table{border-collapse:collapse;width:100%;margin:6px 0}th,td{padding:2px 5px;vertical-align:top;text-align:left}
th{font-weight:bold;border-bottom:1px solid #000}td.r,th.r{text-align:right}.pb{page-break-after:always}
h1{font-size:13pt;margin:0 0 4px}h2{font-size:10.5pt;margin:10px 0 2px}p{margin:2px 0}.box{border:1px solid #000;padding:4px;margin:6px 0}`;

export const esc = s => String(s);
// cols: [{h:'Date', r:true, w:'12%'}]; rows: arrays of cell strings (use <br> for wrapped lines)
export function tbl(cols, rows, { head = true } = {}) {
  const cg = '<colgroup>' + cols.map(c => `<col style="width:${c.w || 'auto'}">`).join('') + '</colgroup>';
  const th = head ? '<tr>' + cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('') + '</tr>' : '';
  const tr = rows.map(r => '<tr>' + r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('') + '</tr>').join('');
  return `<table>${cg}${th}${tr}</table>`;
}
export const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

export async function pdfPages(name, html) {
  const hf = path.join(DIR, name + '.html'), pf = path.join(DIR, name + '.pdf');
  const same = fs.existsSync(pf) && fs.existsSync(hf) && fs.readFileSync(hf, 'utf8') === html; // unchanged: reuse the PDF
  if (!same) {
    fs.writeFileSync(hf, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pf}`, 'file://' + hf], { stdio: 'ignore', timeout: 60000 });
  }
  return extractPages(new Uint8Array(fs.readFileSync(pf)));
}

// Hand-placed text: lines = [[y, [x, str], [x, str] ...]] (y from top, converted to PDF units)
export function handPages(pagesSpec) {
  return pagesSpec.map(lines => ({ items: lines.flatMap(([y, ...cells]) => cells.map(([x, str, right]) => {
    const w = str.length * 4.6; return { str, x: right ? x - w : x, y: 792 - y, w, h: 9 };
  })) }));
}

const same = (a, b) => Math.abs(a - b) < 0.005;
function compare(got, exp) {
  // got: [{date, amount}] ; exp: [[date, amount]]
  const errs = [];
  if (got.length !== exp.length) errs.push(`rows ${got.length} vs ${exp.length}`);
  const n = Math.min(got.length, exp.length); let dateErr = 0;
  for (let i = 0; i < n; i++) {
    if (!same(got[i].amount, exp[i][1])) errs.push(`row ${i + 1} amount ${got[i].amount} vs ${exp[i][1]}`);
    if (exp[i][0] && got[i].date !== exp[i][0]) dateErr++;
  }
  return { ok: !errs.length, errs: errs.slice(0, 4), dateErr };
}

// c: { name, kind: 'bank'|'card'|'loan', exp: [[iso, amount]] in guide signs (money in +, money out -; card charges -) }
export function judge(c, r) {
  if (r.kind !== 'statement') return { cls: 'flagged', line: `${r.kind} (page says no table / no text)` };
  const base = r.txns; const notes = [];
  const common = { txns: base, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign || 1, today: TODAY };
  const paths = [];
  // toCSV's split format puts amount<0 in Debit and amount>0 in Credit; its signed equivalent is the amount itself.
  const csvSplit = (txns, sign) => { const rows = toCSV(txns.map(t => ({ ...t, amount: t.amount * sign })), 'split'); return txns.map(t => t.amount * sign + 0 * rows.length); };
  if (!r.looksLikeCard) {
    const v = finalVerdict({ ...common });
    const got = base.map(t => ({ date: t.date, amount: t.amount }));
    paths.push({ label: 'as-is', v, cmp: compare(got, c.exp), split: compare(csvSplit(base, 1).map((a, i) => ({ date: base[i].date, amount: a })), c.exp) });
    if (/Flip signs/.test(v.text) && v.kind !== 'good') {
      const fl = base.map(t => ({ ...t, amount: -t.amount }));
      const v2 = finalVerdict({ ...common, txns: fl, checkSign: -(r.balanceSign || 1), flipped: true });
      paths.push({ label: 'after Flip', v: v2, cmp: compare(fl, c.exp), optional: true });
    }
  } else {
    const pos = chargesArePositive(base, r.opening, r.closing, r.newestFirst);
    for (const ans of ['negative', 'positive', 'bank']) {
      const cardSign = ans === 'bank' ? 1 : ((ans === 'negative') === pos ? -1 : 1);
      const v = finalVerdict({ ...common, cardChoice: ans, cardSign });
      const single = base.map(t => ({ date: t.date, amount: t.amount * cardSign }));
      const splitSign = ans !== 'bank' ? (pos ? -1 : 1) : cardSign;
      const split = csvSplit(base, splitSign).map((a, i) => ({ date: base[i].date, amount: a }));
      let exp = null, expSplit = null;
      if (c.kind === 'bank') { if (ans === 'bank' || (ans === 'negative' && r.cardConfidence === 'strong')) { exp = ans === 'bank' ? c.exp : c.exp; expSplit = c.exp; } }
      else { if (ans !== 'bank') { exp = ans === 'negative' ? c.exp : c.exp.map(([d, a]) => [d, -a]); expSplit = c.exp; } }
      // A loan or credit line is not a card: "It's not a card statement" is the honest answer, so it is judged too.
      if (!exp && c.kind === 'loan' && ans === 'bank') { paths.push({ label: 'card:bank (loan: the honest answer)', v, cmp: compare(single, c.exp), split: compare(split, c.exp) }); continue; }
      if (!exp) continue;
      paths.push({ label: 'card:' + ans, v, cmp: compare(single, exp), split: compare(split, expSplit) });
    }
  }
  let cls = 'correct'; const why = [];
  for (const p of paths) {
    const bad = !p.cmp.ok || (p.split && !p.split.ok);
    if (p.optional) { why.push(`${p.label}: ${p.cmp.ok ? 'right' : 'wrong'} [${p.v.kind}]`); continue; }
    if (bad) {
      if (p.v.kind === 'good') cls = 'SILENT'; else if (cls !== 'SILENT') cls = 'flagged';
      why.push(`${p.label} [${p.v.kind}] ${[...p.cmp.errs, ...(p.split && !p.split.ok ? ['split: ' + p.split.errs.join('; ')] : [])].join('; ')} | ${p.v.text.slice(0, 110)}`);
    } else why.push(`${p.label} ok [${p.v.kind}]${p.v.kind !== 'good' ? ' ' + p.v.text.slice(0, 90) : ''}${p.cmp.dateErr ? ` (${p.cmp.dateErr} date diffs)` : ''}`);
  }
  // Rows right but a bank statement still not shown as Verified: a false alarm, counted as flagged.
  if (cls === 'correct' && c.kind === 'bank' && paths.some(p => !p.optional && p.v.kind !== 'good')) { cls = 'flagged'; why.push('(rows right; verdict weaker than warranted)'); }
  return { cls, line: `${base.length} rows; card=${r.looksLikeCard ? r.cardConfidence : 'no'}; ` + why.join(' || ') };
}

export async function runCase(c) {
  const pages = c.hand ? handPages(c.hand) : await pdfPages(c.name, doc(c.html));
  const r = parseStatement(pages);
  return { r, ...judge(c, r) };
}
