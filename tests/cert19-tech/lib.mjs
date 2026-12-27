// cert19 probe helpers: hand-placed text items, and an emulation of what the live page shows and exports.
// C19_SRC=<dir> runs the probes against another copy of parse.js/verdict.js (e.g. the live site's files).
const SRC = process.env.C19_SRC ? new URL('file://' + process.env.C19_SRC.replace(/\/?$/, '/')) : new URL('../../src/', import.meta.url);
const { verdict, chargesArePositive, chargeEvidence, isCardPayment } = await import(new URL('verdict.js', SRC));
const { toCSV } = await import(new URL('parse.js', SRC));

const CW = 0.5; // Helvetica-ish average glyph width / font size
export function item(str, x, y, size = 9, align = 'l') {
  const w = str.length * size * CW;
  return { str, x: align === 'r' ? x - w : x, y, w, h: size };
}
// A page from lines: each line is an array of [text, x, align?, size?]; null = small gap; {gap:n} = custom gap.
export function page(lines, top = 770, pitch = 13) {
  const items = []; let y = top;
  for (const ln of lines) {
    if (ln === null) { y -= 8; continue; }
    if (ln.gap) { y -= ln.gap; continue; }
    for (const [s, x, a = 'l', sz = 9] of ln) items.push(item(s, x, y, sz, a));
    y -= pitch;
  }
  return { items };
}
export const money = (v, style = 'plain') => {
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (style === 'plain') return (v < 0 ? '-' : '') + s;
  if (style === 'dollar') return (v < 0 ? '-$' : '$') + s;
  if (style === 'pound') return (v < 0 ? '-£' : '£') + s;
  if (style === 'abs') return s;
  if (style === 'cr') return s + (v < 0 ? ' DR' : ' CR');
  if (style === 'od') return s + (v < 0 ? 'OD' : '');
  if (style === 'D') return s + (v < 0 ? 'D' : '');
  if (style === 'paren') return v < 0 ? `(${s})` : s;
  if (style === 'trail') return s + (v < 0 ? '-' : '');
  throw new Error(style);
};

// What the page shows: verdict colour (after the page's own overrides) and the exported amounts,
// following the page's recommendation on card statements (the user knows whether it is a card).
export function emulate(res, truthKind, { flipAfterHint = false, format = 'standard' } = {}) {
  if (res.kind !== 'statement') return { kind: 'none', text: 'kind=' + res.kind, amounts: [] };
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, newestFirst = res.newestFirst;
  let checkSign = res.balanceSign || 1, flipped = false;
  if (flipAfterHint) { flipped = true; for (const t of txns) t.amount = -t.amount; checkSign = -checkSign; }
  const cardChoice = res.looksLikeCard ? (truthKind === 'card' || truthKind === 'loan' ? 'negative' : 'bank') : null;
  const cardSign = !res.looksLikeCard || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1);
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: flipped }, typed: false });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = 'deposit-like row ' + (bad + 1); }
  }
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = 'card conflict'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const sign = format === 'split' && res.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1) : cardSign;
  const exported = txns.map(x => ({ ...x, amount: Math.round(x.amount * sign * 100) / 100 }));
  return { kind: v.kind, text: v.text, amounts: exported.map(x => x.amount), dates: exported.map(x => x.date), csv: toCSV(exported, format, 'ISO'), looksLikeCard: res.looksLikeCard, cardConfidence: res.cardConfidence, liabilityHint: res.liabilityHint, unread: (res.unread || []).length };
}

// Compare with the truth. Returns 'correct' | 'flagged' | 'silent' and details.
export function classify(name, res, truth, opts = {}) {
  const e = emulate(res, truth.kind, opts);
  const exp = truth.amounts;
  const errs = [];
  if (e.amounts.length !== exp.length) errs.push(`rows ${e.amounts.length} vs ${exp.length}`);
  for (let i = 0; i < Math.min(exp.length, e.amounts.length); i++) if (Math.abs(e.amounts[i] - exp[i]) > 0.005) errs.push(`row ${i + 1}: ${e.amounts[i]} vs ${exp[i]}`);
  const dateErrs = [];
  if (truth.dates) for (let i = 0; i < Math.min(truth.dates.length, e.dates?.length || 0); i++) if (truth.dates[i] !== e.dates[i]) dateErrs.push(`row ${i + 1}: ${e.dates[i]} vs ${truth.dates[i]}`);
  const wrong = errs.length > 0;
  const cls = e.kind === 'good' ? (wrong ? 'silent' : 'correct') : 'flagged';
  return { name, cls, verdict: e.kind, text: e.text, wrong, errs: errs.slice(0, 5), dateErrs: dateErrs.slice(0, 3), card: e.looksLikeCard ? e.cardConfidence : null, hint: e.liabilityHint, unread: e.unread };
}
