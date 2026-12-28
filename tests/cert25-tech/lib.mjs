// cert25 helpers: hand-placed text items, and an emulation of the page's verdict/export logic (docs/app.js).
import { parseStatement, checkBalances, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence, isCardPayment } from '../../src/verdict.js';

// A page is a list of lines; a line is a list of tokens [x, text] (left-aligned at x) or [x, text, 'r'] (right edge at x).
// Lines go down the page 12 units apart unless a line starts with {gap:n}.
export function page(lines, { size = 9, top = 760 } = {}) {
  const items = []; let y = top;
  for (const ln of lines) {
    let toks = ln;
    if (ln && !Array.isArray(ln) && ln.gap) { y -= ln.gap; continue; }
    for (const [x, str, al] of toks) {
      const w = str.length * size * 0.5;
      items.push({ str, x: al === 'r' ? x - w : x, y, w, h: size });
    }
    y -= size * 1.35;
  }
  return { items };
}

const fmtISO = () => new Date().toISOString().slice(0, 10);
// Emulates renderSummary + download in docs/app.js for a given user state.
export function view(res, { cardChoice = null, flipped = false, typedOpen, typedClose, format = 'standard' } = {}) {
  if (res.kind !== 'statement') return { kind: res.kind, text: res.kind, warnings: [], csv: [], txns: [] };
  let txns = res.txns.map(t => ({ ...t }));
  const opening = typedOpen !== undefined ? typedOpen : res.opening, closing = typedClose !== undefined ? typedClose : res.closing;
  const newestFirst = res.newestFirst;
  const checkSign = (res.balanceSign || 1) * (flipped ? -1 : 1);
  if (flipped) for (const x of txns) x.amount = -x.amount;
  const cardSign = (!res.looksLikeCard || !cardChoice || cardChoice === 'bank') ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: flipped }, typed: typedOpen !== undefined || typedClose !== undefined });
  const r = res;
  const today0 = fmtISO();
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > today0) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && r.cardConfidence === 'strong') { v.kind = 'bad'; v.text = 'card-as-bank amber'; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign.`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = 'card conflict amber'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates.'; }
  const w = [];
  if (r.badDates) w.push('badDates ' + r.badDates);
  if (r.outOfPeriod) w.push('outOfPeriod ' + r.outOfPeriod);
  if (r.summarySkipped) w.push('summarySkipped ' + r.summarySkipped);
  if (r.dateOrderGuessed) w.push('dateOrderGuessed');
  if (r.pendingSkipped) w.push('pendingSkipped ' + r.pendingSkipped);
  if (r.unread && r.unread.length) w.push('unread: ' + r.unread.map(u => u.text).join(' | '));
  const splitSign = format === 'split' && r.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1) : cardSign;
  const out = txns.map(x => ({ ...x, amount: x.amount * splitSign }));
  return { kind: v.kind, text: v.text, warnings: w, csvText: toCSV(out, format, format === 'standard' || format === 'split' ? 'ISO' : 'MDY'), csv: txns.map(x => ({ date: x.date, amount: Math.round(x.amount * cardSign * 100) / 100, description: x.description })), card: r.looksLikeCard ? r.cardConfidence : null, liability: r.liabilityHint, check: v.check };
}

// Compare a view's export with the expected rows [[isoDate, amount, descStart?], ...] (money in positive).
export function compare(vw, exp) {
  const got = vw.csv;
  const probs = [];
  if (got.length !== exp.length) probs.push(`rows ${got.length} vs ${exp.length}`);
  const key = (d, a) => d + '|' + a.toFixed(2);
  const gk = got.map(g => key(g.date, g.amount)), ek = exp.map(e => key(e[0], e[1]));
  const ga = got.map(g => g.amount.toFixed(2)).sort(), ea = exp.map(e => e[1].toFixed(2)).sort();
  if (JSON.stringify(ga) !== JSON.stringify(ea)) {
    const miss = ea.filter(x => { const i = ga.indexOf(x); if (i >= 0) { ga.splice(i, 1); return false; } return true; });
    probs.push(`amounts differ: missing/wrong ${miss.slice(0, 6).join(',')}; extra ${ga.slice(0, 6).join(',')}`);
  }
  const dateProbs = [];
  { const g2 = [...gk]; for (const k of ek) { const i = g2.indexOf(k); if (i >= 0) g2.splice(i, 1); else dateProbs.push(k); } }
  const descProbs = [];
  exp.forEach((e, i) => { if (e[2] && got[i] && !got[i].description.toLowerCase().startsWith(e[2].toLowerCase())) descProbs.push(`row ${i + 1} "${got[i].description}" vs "${e[2]}"`); });
  return { amountsOK: !probs.length, probs, dateProbs: probs.length ? [] : dateProbs, descProbs };
}

export { parseStatement };
