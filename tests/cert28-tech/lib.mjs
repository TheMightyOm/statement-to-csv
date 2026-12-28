// cert28: helpers. HTML -> PDF with headless Chrome (cached by content hash), and a model of the page's
// verdict pipeline (docs/app.js renderSummary + download) so a result can be classed as green or not.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function pdfPages(name, html) {
  const dir = path.join(HERE, 'pdf'); fs.mkdirSync(dir, { recursive: true });
  const h = crypto.createHash('sha1').update(html).digest('hex').slice(0, 10);
  const htmlF = path.join(dir, `${name}.html`), pdfF = path.join(dir, `${name}.pdf`), hashF = path.join(dir, `${name}.hash`);
  if (!(fs.existsSync(pdfF) && fs.existsSync(hashF) && fs.readFileSync(hashF, 'utf8') === h)) {
    fs.writeFileSync(htmlF, html);
    execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdfF}`, 'file://' + htmlF], { stdio: 'ignore', timeout: 60000 });
    fs.writeFileSync(hashF, h);
  }
  return extractPages(new Uint8Array(fs.readFileSync(pdfF)));
}

// ---------------------------------------------------------------- HTML builder
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function html(blocks, css = '') {
  const out = [];
  for (const b of blocks) {
    if (typeof b === 'string') out.push(`<div>${esc(b)}</div>`);
    else if (b.h) out.push(`<h2>${esc(b.h)}</h2>`);
    else if (b.small) out.push(`<div class="small">${esc(b.small)}</div>`);
    else if (b.pb) out.push(`<div style="page-break-before:always"></div>`);
    else if (b.kv) out.push(`<table class="kv">${b.kv.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${esc(v)}</td></tr>`).join('')}</table>`);
    else if (b.hsum) out.push(`<table class="hs"><tr>${b.hsum[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr><tr>${b.hsum[1].map(x => `<td>${esc(x)}</td>`).join('')}</tr></table>`);
    else if (b.table) {
      const { cols, rows, title, total } = b.table;
      const num = cols.map(c => /^[#>]/.test(c));
      const names = cols.map(c => c.replace(/^[#>]/, ''));
      out.push((title ? `<h3>${esc(title)}</h3>` : '') + `<table class="t">${b.table.noHead ? '' : `<tr>${names.map((c, i) => `<th class="${num[i] ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr>`}` +
        rows.map(r => `<tr>${r.map((v, i) => `<td class="${num[i] ? 'n' : ''}">${String(v ?? '').split('\n').map(esc).join('<br>')}</td>`).join('')}</tr>`).join('') +
        (total ? `<tr class="tot">${total.map((v, i) => `<td class="${num[i] ? 'n' : ''}">${esc(v ?? '')}</td>`).join('')}</tr>` : '') + `</table>`);
    }
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:34px}
h2{font-size:13pt;margin:10px 0 4px} h3{font-size:10pt;margin:12px 0 2px;text-transform:uppercase}
.small{font-size:8pt;color:#444} table{border-collapse:collapse;margin-top:6px}
table.t{width:100%} .t th{text-align:left;border-bottom:1px solid #333;padding:3px 5px;font-size:8.5pt} .t td{padding:3px 5px;vertical-align:top}
.n{text-align:right;white-space:nowrap} .kv td{padding:1px 8px 1px 0} .hs th,.hs td{padding:2px 10px;text-align:center;font-size:8.5pt}
.tot td{border-top:1px solid #999;font-weight:bold} ${css}
</style></head><body>${out.join('\n')}</body></html>`;
}

export const m = v => v == null ? '' : (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mi = v => { // Indian grouping
  const s = Math.abs(v).toFixed(2); let [i, d] = s.split('.');
  if (i.length > 3) { const last = i.slice(-3); let rest = i.slice(0, -3); rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ','); i = rest + ',' + last; }
  return (v < 0 ? '-' : '') + i + '.' + d;
};
export const r2 = v => Math.round(v * 100) / 100;
export function running(opening, amts) { let b = opening; return amts.map(a => (b = r2(b + a))); }

// ---------------------------------------------------------------- page model
const today0 = new Date().toISOString().slice(0, 10);
// Returns { kind: 'good'|'bad'|'none', text, warnings[] , exportAmounts[] } for a card choice (null|negative|positive|bank).
export function pageView(res, cardChoice = null) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, newestFirst = res.newestFirst;
  const checkSign = res.balanceSign || 1;
  let cardSign = 1;
  if (res.looksLikeCard && cardChoice && cardChoice !== 'bank') cardSign = (cardChoice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1;
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: false }, typed: false });
  const r = res;
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > today0) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && (r.cardConfidence !== 'strong' || r.bankLike) && cardChoice && cardChoice !== 'bank' && cardSign === -1) { v.kind = 'bad'; v.text = 'Amounts verified, but your card answer reverses every sign (weak card)'; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && r.cardConfidence === 'strong' && !r.bankLike) { v.kind = 'bad'; v.text = 'Amounts verified as printed, but looks like a card (bank chosen)'; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = 'Check the card charges (conflict)'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const w = [];
  if (r.badDates) w.push('badDates');
  if (r.outOfPeriod) w.push('outOfPeriod');
  if (txns.some(x => x.date > today0)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('yearGuessed');
  if (r.summarySkipped) w.push(`summarySkipped ${r.summarySkipped}`);
  if (r.looksLikeCard && cardChoice && cardSign === -1) w.push('cardSignNote');
  if (r.dateOrderGuessed) w.push('dateOrderGuessed');
  if (r.pendingSkipped) w.push(`pendingSkipped ${r.pendingSkipped}`);
  if (r.unread && r.unread.length) w.push(`unread ${r.unread.length}`);
  const f = 'standard';
  const exportAmounts = txns.map(x => r2(x.amount * cardSign));
  const splitSign = r.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1) : cardSign;
  const split = toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split', 'ISO');
  return { kind: v.kind, text: v.text, warnings: w, exportAmounts, split, cardSign, csv: toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), f, 'ISO') };
}

// Compare. truth: { kind: 'bank'|'card'|'loan', rows: [{date, amt}] } where amt is money in + / out - for bank and loan,
// and charge + / payment-or-credit - for card. Returns a class and detail lines.
export function judge(name, res, truth) {
  const lines = [];
  if (res.kind !== 'statement') {
    return { cls: truth.expectNoTable ? 'correct' : 'flagged', lines: [`${name}: kind=${res.kind} (not a statement result)`] };
  }
  const exp = truth.rows;
  const rowIssues = (amts, want = exp.map(x => x.amt)) => {
    const iss = [];
    if (amts.length !== want.length) iss.push(`rows ${amts.length}/${want.length}`);
    // multiset compare of amounts (order-independent)
    const a = [...amts].map(r2).sort((p, q) => p - q), e = want.map(r2).sort((p, q) => p - q);
    if (JSON.stringify(a) !== JSON.stringify(e)) iss.push('amounts/signs differ');
    return iss;
  };
  const dateIss = [];
  const got = res.txns;
  for (let i = 0; i < Math.min(got.length, exp.length); i++) if (exp[i].date && got[i].date !== exp[i].date) { dateIss.push(`row ${i + 1} date ${got[i].date}!=${exp[i].date}`); }
  const choices = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  let worst = 'correct'; const rank = { correct: 0, 'correct-not-green': 0, flagged: 1, silent: 2 };
  for (const ch of choices) {
    const pv = pageView(res, ch);
    let expAmts;
    if (truth.kind === 'card') expAmts = ch === 'negative' ? exp.map(x => -x.amt) : ch === 'positive' ? exp.map(x => x.amt) : null;
    else expAmts = exp.map(x => x.amt);
    let iss;
    if (truth.kind === 'card' && ch === 'bank') {
      // "as printed": either convention is acceptable as long as it is consistent
      const a = rowIssues(pv.exportAmounts.map(x => x)), b = rowIssues(pv.exportAmounts.map(x => -x));
      iss = (a.length && b.length) ? (a.length <= b.length ? a : b) : [];
      // exp in charge-positive terms: compare with either sign
      const pos = JSON.stringify([...pv.exportAmounts].sort((p, q) => p - q)) === JSON.stringify(exp.map(x => r2(x.amt)).sort((p, q) => p - q));
      const neg = JSON.stringify([...pv.exportAmounts].map(x => r2(-x)).sort((p, q) => p - q)) === JSON.stringify(exp.map(x => r2(x.amt)).sort((p, q) => p - q));
      iss = pos || neg ? (pv.exportAmounts.length === exp.length ? [] : [`rows ${pv.exportAmounts.length}/${exp.length}`]) : ['amounts/signs differ'];
    } else if (truth.kind === 'loan') {
      const a = rowIssues(pv.exportAmounts), b = rowIssues(pv.exportAmounts.map(x => -x));
      iss = a.length && b.length ? a : [];
      if (!iss.length && a.length && pv.kind === 'good') iss = ['loan signs reversed vs payments-positive, shown green'];
    } else {
      // a bank statement asked the card question: only "bank" is the right answer; others reverse signs knowingly
      if (truth.kind !== 'card' && ch && ch !== 'bank') { const ii = rowIssues(pv.exportAmounts); lines.push(`${name} [${ch}] (wrong answer for a bank) ${pv.kind}: ${ii.join(', ') || 'same as bank'} | ${pv.text.slice(0, 90)}`); if (ii.length && pv.kind === 'good' && res.cardConfidence === 'strong' && ch === 'negative') { worst = 'silent'; lines.push(`   ^ SILENT: suggested answer on a strong-card bank statement gives wrong signs under green (notes: ${pv.warnings.join('; ') || 'none'}); documented in the page's limits list`); } continue; }
      iss = rowIssues(pv.exportAmounts, expAmts);
    }
    const splitOk = (() => { // split export: Debit column must hold money out (bank) / charges (card)
      const rows = pv.split.trim().split('\r\n').slice(1).map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, '')));
      if (rows.length !== exp.length) return false;
      const deb = rows.map(r => r[2] ? -parseFloat(r[2]) : parseFloat(r[3] || '0'));
      const want = truth.kind === 'card' ? (ch === 'bank' ? null : exp.map(x => -x.amt)) : exp.map(x => x.amt);
      if (!want) return true;
      return JSON.stringify(deb.map(r2).sort((p, q) => p - q)) === JSON.stringify(want.map(r2).sort((p, q) => p - q));
    })();
    const relevantWarn = pv.warnings.filter(x => !/^(future|yearGuessed|dateOrderGuessed|outOfPeriod|badDates|cardSignNote)$/.test(x)); // notes that don't say a sign or row is wrong
    let cls;
    if (!iss.length) cls = pv.kind === 'good' ? 'correct' : 'correct-not-green';
    else cls = pv.kind === 'good' && !relevantWarn.length ? 'silent' : 'flagged';
    if (iss.length && pv.kind === 'good' && relevantWarn.length) lines.push(`   (green with warnings ${relevantWarn.join('; ')} - judge relevance)`);
    lines.push(`${name}${ch ? ' [' + ch + ']' : ''} ${pv.kind}: ${iss.join(', ') || 'rows+amounts ok'}${splitOk ? '' : ' split-rows-bad'} | ${pv.text.slice(0, 110)}${pv.warnings.length ? ' | warn: ' + pv.warnings.join('; ') : ''}`);
    if (rank[cls] > rank[worst] || (worst === 'correct' && cls === 'correct-not-green')) worst = cls;
  }
  if (dateIss.length) lines.push(`   dates: ${dateIss.slice(0, 3).join('; ')}${dateIss.length > 3 ? ` (+${dateIss.length - 3})` : ''}`);
  lines.push(`   card=${res.looksLikeCard ? res.cardConfidence : 'no'} liab=${res.liabilityHint} flipped=${res.flipped} open=${res.opening} close=${res.closing} pending=${res.pendingSkipped} summ=${res.summarySkipped} unread=${res.unread.length} year=${JSON.stringify(res.year)}`);
  return { cls: worst, lines };
}

export { parseStatement };
