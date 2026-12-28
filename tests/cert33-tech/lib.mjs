// cert33 helpers: build statement HTML, print to PDF with headless Chrome, judge results the way the page does.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV, checkBalances } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const DIR = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TODAY = '2026-12-27';

export const money = (v, opt = {}) => {
  const s = Math.abs(v).toFixed(2);
  let [i, d] = s.split('.');
  if (opt.lakh) { const last3 = i.slice(-3), rest = i.slice(0, -3); i = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3; }
  else i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (opt.cur || '') + i + '.' + d;
};
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtD(iso, f) {
  const [y, m, d] = iso.split('-');
  switch (f) {
    case 'MM/DD': return `${m}/${d}`;
    case 'MM/DD/YYYY': return `${m}/${d}/${y}`;
    case 'MM/DD/YY': return `${m}/${d}/${y.slice(2)}`;
    case 'DD/MM/YY': return `${d}/${m}/${y.slice(2)}`;
    case 'DD/MM/YYYY': return `${d}/${m}/${y}`;
    case 'DD Mon': return `${d} ${MON[+m - 1]}`;
    case 'DD Mon YYYY': return `${d} ${MON[+m - 1]} ${y}`;
    case 'Mon DD': return `${MON[+m - 1]} ${d}`;
    case 'DD-Mon-YYYY': return `${d}-${MON[+m - 1]}-${y}`;
    default: return iso;
  }
}

const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;margin:28px;color:#000}
h1{font-size:13pt;margin:0 0 4px} h2{font-size:10pt;margin:14px 0 4px} p{margin:2px 0}
table{border-collapse:collapse;table-layout:fixed;width:100%;margin:4px 0}
td,th{padding:2px 4px;text-align:left;vertical-align:top;font-weight:normal}
th{font-weight:bold;border-bottom:1px solid #000}
.r{text-align:right} .pb{page-break-before:always}
.box{border:1px solid #000;padding:4px;margin:6px 0;width:60%}
.sum td{padding:1px 4px}`;

// A table: cols [{name, w, r}], rows: array of arrays of cell strings (or {html}).
export function table(cols, rows) {
  const head = '<tr>' + cols.map(c => `<th style="width:${c.w}px" class="${c.r ? 'r' : ''}">${c.name}</th>`).join('') + '</tr>';
  const body = rows.map(r => '<tr>' + r.map((v, i) => `<td class="${cols[i] && cols[i].r ? 'r' : ''}">${v == null ? '' : v}</td>`).join('') + '</tr>').join('\n');
  return `<table>${head}\n${body}</table>`;
}
export function rowsOnly(cols, rows) { // a table without a heading row (page continues)
  const cg = '<colgroup>' + cols.map(c => `<col style="width:${c.w}px">`).join('') + '</colgroup>';
  const body = rows.map(r => '<tr>' + r.map((v, i) => `<td class="${cols[i] && cols[i].r ? 'r' : ''}">${v == null ? '' : v}</td>`).join('') + '</tr>').join('\n');
  return `<table>${cg}${body}</table>`;
}
export const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;

export function printPdf(name, html) {
  const h = path.join(DIR, 'pdf', name + '.html'), p = path.join(DIR, 'pdf', name + '.pdf');
  fs.mkdirSync(path.join(DIR, 'pdf'), { recursive: true });
  const old = fs.existsSync(h) ? fs.readFileSync(h, 'utf8') : null;
  if (old !== html || !fs.existsSync(p)) {
    fs.writeFileSync(h, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 60000 });
  }
  return p;
}

// Warnings the page lists under the verdict (mirrors renderSummary in docs/app.js).
export function pageWarnings(r, txns, cardChoice, cardSign) {
  const w = [];
  if (r.badDates) w.push('bad dates');
  if (r.outOfPeriod) w.push('outside period');
  if (txns.some(x => x.date > TODAY)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('year guessed');
  if (r.summarySkipped) w.push(`summarySkipped ${r.summarySkipped}`);
  if (r.looksLikeCard && cardChoice && cardSign === -1) w.push('(card signs note)');
  if (r.dateOrderGuessed) w.push('date order guessed');
  if (r.pendingSkipped) w.push(`pending ${r.pendingSkipped}`);
  if (r.unread && r.unread.length) w.push(`unread ${r.unread.length}`);
  return w;
}

// Every scenario a user can reach from the first read: the card answers (if asked) and the export formats.
export function scenarios(res, opts = {}) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = opts.typedOpening !== undefined ? opts.typedOpening : res.opening;
  const closing = opts.typedClosing !== undefined ? opts.typedClosing : res.closing;
  const typed = opts.typedOpening !== undefined || opts.typedClosing !== undefined;
  const flipped = !!opts.flip;
  if (flipped) for (const x of txns) x.amount = -x.amount;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  const answers = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  const out = [];
  for (const choice of answers) {
    let cardSign = 1;
    if (res.looksLikeCard && choice && choice !== 'bank') cardSign = (choice === 'negative') === chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1;
    const v = finalVerdict({ txns, opening, closing, newestFirst: res.newestFirst, res, typed, checkSign, cardChoice: choice, cardSign, flipped, today: TODAY });
    const single = txns.map(x => +(x.amount * cardSign).toFixed(2));
    const splitSign = res.looksLikeCard && choice && choice !== 'bank' ? (chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1) : cardSign;
    const csvSplit = toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split', 'ISO');
    const split = csvSplit.trim().split('\r\n').slice(1).map(l => { const c = parseCsvLine(l); return +((c[3] ? +c[3] : 0) - (c[2] ? +c[2] : 0)).toFixed(2); });
    const qb = toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), 'quickbooks', 'MDY').trim().split('\r\n').slice(1).map(l => +parseCsvLine(l)[2]);
    const xero = toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), 'xero', 'DMY').trim().split('\r\n').slice(1).map(l => +parseCsvLine(l)[1]);
    out.push({ choice, cardSign, verdict: v, warnings: pageWarnings(res, txns, choice, cardSign), single, split, qb, xero, dates: txns.map(x => x.date) });
  }
  return out;
}

export function parseCsvLine(l) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < l.length; i++) {
    const ch = l[i];
    if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out;
}

const key = a => a.map(v => v.toFixed(2)).sort().join('|');
// Judge one case. exp: { rows: [{iso, amt}] in the user's wanted convention (money in / payments positive),
// card: true if it really is a card, wantAnswers: which card answers to judge (default by kind).
export async function judge(c) {
  const file = c.pdf;
  const pages = c.items ? c.items : await extractPages(new Uint8Array(fs.readFileSync(file)));
  const res = parseStatement(pages, c.parseOpts || {});
  const lines = [];
  if (res.kind !== 'statement') {
    const ok = c.expectKind === res.kind;
    return { name: c.name, cls: ok ? 'correct' : 'flagged', lines: [`kind=${res.kind} (visible message, not a table)`] };
  }
  const exp = c.rows.map(r => +r.amt.toFixed(2));
  const sc = scenarios(res, c.scenarioOpts || {});
  let cls = 'correct';
  const rank = { correct: 0, flagged: 1, silent: 2 };
  lines.push(`rows ${res.txns.length}/${exp.length} card=${res.looksLikeCard ? res.cardConfidence : 'no'} bankLike=${res.bankLike} open=${res.opening} close=${res.closing} liab=${res.liabilityHint} flipped=${res.flipped} nf=${res.newestFirst} pending=${res.pendingSkipped} summ=${res.summarySkipped} unread=${res.unread.length}`);
  const dateWrong = res.txns.length === c.rows.length ? res.txns.filter((t, i) => t.date !== c.rows[i].iso).length : null;
  for (const s of sc) {
    // what the user wants for this answer
    let want = exp;
    if (res.looksLikeCard) {
      if (c.card && s.choice === 'positive') want = exp.map(v => -v);
      if (c.card && s.choice === 'bank') continue; // the user keeps the printed signs on purpose (page warns when strong)
      if (!c.card && s.choice !== 'bank') { // bank statement, but the user chose a card answer
        if (!c.judgeCardAnswersOnBank) continue;
      }
    }
    const wantSplit = res.looksLikeCard && c.card ? exp : want;
    const okS = key(s.single) === key(want), okSp = key(s.split) === key(wantSplit), okQ = key(s.qb) === key(want), okX = key(s.xero) === key(want);
    let ok = okS && okSp && okQ && okX && res.txns.length === exp.length;
    // loans and lines of credit: software differs on signs; the page always shows an amber note, so either global sign is accepted
    if (!ok && c.liability && res.liabilityHint && s.verdict.kind !== 'good' && key(s.single) === key(want.map(v => -v)) && res.txns.length === exp.length) ok = true;
    const green = s.verdict.kind === 'good' && !s.warnings.filter(w => !w.startsWith('(')).length; // the card-sign note is informational, not a warning
    const k = ok ? 'correct' : green ? 'silent' : 'flagged';
    if (rank[k] > rank[cls]) cls = k;
    lines.push(`  [${s.choice || 'n/a'}] ${s.verdict.kind}: ${s.verdict.text}${s.warnings.length ? ' | warn: ' + s.warnings.join('; ') : ''} => ${k}${ok ? '' : ` (single ${okS ? 'ok' : 'WRONG'}, split ${okSp ? 'ok' : 'WRONG'}, qb ${okQ ? 'ok' : 'WRONG'}, xero ${okX ? 'ok' : 'WRONG'})`}`);
    if (!ok && c.debug) { lines.push('    got  ' + s.single.join(' ')); lines.push('    want ' + want.join(' ')); }
  }
  if (dateWrong) lines.push(`  note: ${dateWrong} date(s) differ from the statement`);
  return { name: c.name, cls, lines, res };
}
