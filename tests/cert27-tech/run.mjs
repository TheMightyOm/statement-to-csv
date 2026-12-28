// cert27 runner: extract each probe PDF (and hand-placed item probes), parse, apply the page's verdict
// logic as docs/app.js does (card question answered "negative", the recommended choice), export every
// CSV format and compare with the expected rows. Prints "cert27: N correct, N flagged, N silent".
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV, checkBalances } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';
import { handProbes } from './hand.mjs';
const DIR = path.dirname(new URL(import.meta.url).pathname);
const TODAY = '2026-12-27';

// The page's result for a parse, following docs/app.js show()/renderSummary()/download.
export function pageView(res, { cardChoice = 'negative', flipped = false, userOpening, userClosing } = {}) {
  if (res.kind !== 'statement') return { kind: res.kind, verdict: 'none', text: res.kind, warnings: [], exported: [] };
  const txns = res.txns.map(t => ({ ...t, amount: flipped ? -t.amount : t.amount }));
  const opening = userOpening !== undefined ? userOpening : res.opening, closing = userClosing !== undefined ? userClosing : res.closing;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  const choice = res.looksLikeCard ? cardChoice : null;
  const cardSign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: flipped }, typed: userOpening !== undefined || userClosing !== undefined });
  const r = res;
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > TODAY) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && choice === 'bank' && r.cardConfidence === 'strong') { v.kind = 'bad'; v.text = 'card-as-bank amber'; }
  if (v.kind === 'good' && r.looksLikeCard && choice && choice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, res.newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && choice && choice !== 'bank' && chargeEvidence(txns, opening, closing, res.newestFirst).conflict) { v.kind = 'bad'; v.text = 'Check the card charges (conflict)'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const w = [];
  if (r.badDates) w.push('badDates ' + r.badDates);
  if (r.outOfPeriod) w.push('outOfPeriod ' + r.outOfPeriod);
  if (txns.some(x => x.date > TODAY)) w.push('future dates');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('year guessed');
  if (r.summarySkipped) w.push('summarySkipped ' + r.summarySkipped);
  if (r.dateOrderGuessed) w.push('date order ambiguous');
  if (r.pendingSkipped) w.push('pendingSkipped ' + r.pendingSkipped);
  if (r.looksLikeCard && choice && cardSign === -1) w.push('note: summary uses statement signs, table/file use your card choice');
  if (r.unread && r.unread.length) w.push(`unread ${r.unread.length}`);
  const c = checkBalances(txns, opening, closing, res.newestFirst, checkSign);
  if (c.mismatches.length) w.push('mismatch rows ' + c.mismatches.length);
  // exports
  const splitSign = res.looksLikeCard && choice !== 'bank' ? (chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1) : cardSign;
  const csvAmounts = (fmt, sign) => {
    const out = toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), fmt, fmt === 'xero' || fmt === 'quickbooks' ? 'MDY' : 'ISO').trim().split('\r\n').slice(1);
    return out.map(line => { const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, '')); if (fmt === 'xero') return +cells[1]; if (fmt === 'split') return (cells[3] ? +cells[3] : 0) - (cells[2] ? +cells[2] : 0); return +cells[2]; });
  };
  const exp = { standard: csvAmounts('standard', cardSign), quickbooks: csvAmounts('quickbooks', cardSign), xero: csvAmounts('xero', cardSign), split: csvAmounts('split', splitSign) };
  return { kind: 'statement', verdict: v.kind, text: v.text, warnings: w, exported: exp.standard, exports: exp, card: !!res.looksLikeCard, conf: res.cardConfidence, liability: !!res.liabilityHint, rows: txns.length, dates: txns.map(t => t.date) };
}

const sortNum = a => [...a].map(x => Math.round(x * 100)).sort((p, q) => p - q).join(',');
function classify(name, exp, view) {
  const want = exp.rows.map(r => r.amount);
  const got = view.exported || [];
  const same = a => sortNum(a) === sortNum(want);
  let dataOk = view.kind === 'statement' && same(got);
  if (!dataOk && exp.kind === 'liab' && view.kind === 'statement' && same(got.map(x => -x))) dataOk = true; // either sign convention, amber note expected
  const formatsOk = view.kind === 'statement' && Object.entries(view.exports).every(([, a]) => sortNum(a) === sortNum(got));
  const datesOff = view.kind === 'statement' ? exp.rows.filter(r => !view.dates.includes(r.date)).length : 0;
  let cls;
  if (dataOk && formatsOk) cls = view.verdict === 'good' ? 'correct' : 'correct-not-green';
  else if (view.verdict !== 'good' || view.warnings.length) cls = 'flagged';
  else cls = 'SILENT';
  return { name, cls, verdict: view.verdict, text: view.text, warnings: view.warnings, rows: `${view.rows ?? 0}/${exp.rows.length}`, card: view.card, conf: view.conf, liability: view.liability, datesOff, formatsOk,
    diff: dataOk ? '' : `got [${sortNum(got)}] want [${sortNum(want)}]` };
}

const results = [];
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.pdf')).sort()) {
  const exp = JSON.parse(fs.readFileSync(path.join(DIR, f.replace('.pdf', '.json'))));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(path.join(DIR, f))));
  run(f.replace('.pdf', ''), exp, parseStatement(pages));
}
for (const h of handProbes) run(h.name, h.exp, parseStatement(h.pages));
// The truthful answer to the card question: a card option for a card, "not a card" for a bank account.
// For a bank statement that gets the card question, also record what "negative" (labelled usual for QuickBooks and Xero) would export.
function run(name, exp, res) {
  const truthful = exp.kind === 'card' ? 'negative' : 'bank';
  const r = classify(name, exp, pageView(res, { cardChoice: truthful }));
  if (res.looksLikeCard && exp.kind !== 'card') { const alt = classify(name, exp, pageView(res, { cardChoice: 'negative' })); r.alt = `if "negative" is picked on this bank statement: ${alt.cls}, ${alt.verdict}: ${alt.text}${alt.warnings.length ? ' | ' + alt.warnings.join('; ') : ''}`; }
  results.push(r);
}
for (const r of results) {
  console.log(`${r.cls.padEnd(18)} ${r.name.padEnd(42)} rows ${r.rows} ${r.verdict}${r.card ? ' card:' + r.conf : ''}${r.liability ? ' liability' : ''}${r.datesOff ? ' datesOff=' + r.datesOff : ''}`);
  console.log(`   ${r.text}${r.warnings.length ? ' | warnings: ' + r.warnings.join('; ') : ''}${r.diff ? '\n   ' + r.diff : ''}${r.alt ? '\n   ' + r.alt : ''}`);
}
const n = k => results.filter(r => r.cls === k).length;
console.log(`cert27: ${n('correct') + n('correct-not-green')} correct, ${n('flagged')} flagged, ${n('SILENT')} silent`);
