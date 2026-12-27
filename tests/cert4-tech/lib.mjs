// Certifier 4 (technical): hand-placed text items, and an exact mirror of app.js verdictFor + warnings
// + card-charge sign logic, so a result can be classified as OK / VISIBLE / SILENT.
import { parseStatement, checkBalances, toCSV } from '../../src/parse.js';
export const CW = 4.6;
// lines: array of line arrays [[x, text, align('l'|'r'), dy]], null = blank line, number = extra gap.
export function page(lines, { startY = 770, lh = 12, h = 9 } = {}) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= lh; continue; }
    if (typeof line === 'number') { y -= line; continue; }
    for (const [x, text, align, dy = 0] of line) {
      const w = text.length * CW;
      items.push({ str: text, x: align === 'r' ? x - w : x, y: y + dy, w, h });
    }
    y -= lh;
  }
  return { items };
}

// ---- mirror of docs/app.js (state after a fresh load, no user input unless given)
export function appVerdict(r, { opening, closing, typed = false, today = '2026-12-27', txns } = {}) {
  if (r.kind !== 'statement') return { kind: r.kind, text: r.kind, warnings: [] };
  const T = txns || r.txns;
  const op = opening !== undefined ? opening : r.opening, cl = closing !== undefined ? closing : r.closing;
  const c = checkBalances(T, op, cl, r.newestFirst);
  let inOut = null;
  if (r.inOut && (r.inOut.in != null || r.inOut.out != null) && !(c.hasBalance && c.checked) && c.totalCheck == null) {
    const pos = T.filter(x => x.amount > 0).reduce((a, x) => a + x.amount, 0), neg = -T.filter(x => x.amount < 0).reduce((a, x) => a + x.amount, 0);
    inOut = (r.inOut.in == null || Math.abs(pos - r.inOut.in) < 0.005) && (r.inOut.out == null || Math.abs(neg - r.inOut.out) < 0.005);
  }
  const problems = [];
  if (c.mismatches.length) problems.push('mismatch');
  if (c.totalCheck === false) problems.push('total');
  if (inOut === false) problems.push('inout');
  let kind;
  if (problems.length) kind = 'CHECK NEEDED';
  else {
    const withBal = T.map((x, i) => (x.balance != null ? i : -1)).filter(i => i >= 0);
    let uncovered = 0;
    if (c.hasBalance && op == null && c.totalCheck !== true && withBal.length) uncovered = r.newestFirst ? T.length - withBal[withBal.length - 1] : withBal[0] + 1;
    if (c.hasBalance && c.checked && uncovered > 0) kind = 'PARTLY';
    else if ((c.hasBalance && c.checked) || c.totalCheck === true) kind = 'VERIFIED';
    else if (inOut === true) kind = 'VERIFIED';
    else kind = 'NOT VERIFIED';
  }
  const w = [];
  if (r.badDates) w.push('badDates');
  if (r.outOfPeriod) w.push('outOfPeriod');
  if (T.some(x => x.date > today)) w.push('future');
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push('yearGuessed');
  if (r.summarySkipped) w.push('summarySkipped');
  if (r.dateOrderGuessed) w.push('orderGuessed');
  if (r.pendingSkipped) w.push('pending');
  if (r.unread?.length) w.push('unread');
  return { kind, warnings: w, c, problems };
}
// app.js chargesArePositive / cardSignFor
export function cardSign(r, choice, txns = r.txns) {
  if (!r.looksLikeCard || !choice) return 1;
  const c = checkBalances(txns, r.opening, r.closing, r.newestFirst);
  let pos;
  if (c.totalCheck === true) pos = true;
  else {
    const pays = txns.filter(x => /payment|thank you|autopay|credit|refund|return/i.test(x.description));
    if (pays.length) pos = pays.filter(x => x.amount < 0).length >= pays.length / 2;
    else pos = txns.filter(x => x.amount > 0).length >= txns.filter(x => x.amount < 0).length;
  }
  return (choice === 'negative') === pos ? -1 : 1;
}

// expect: { rows: [[date, amount, desc?]], card?: { chargesPositiveInStatement: bool } }
export function run(name, pages, expect, opts = {}) {
  let r;
  try { r = parseStatement(pages, opts); } catch (e) { console.log(`\n=== ${name}: CRASH ${e.stack}`); return { cls: 'CRASH' }; }
  const v = appVerdict(r);
  const got = r.kind === 'statement' ? r.txns : [];
  const wrong = [];
  if (got.length !== expect.rows.length) wrong.push(`rows ${got.length} vs ${expect.rows.length}`);
  const n = Math.min(got.length, expect.rows.length);
  for (let i = 0; i < n; i++) {
    const [d, a, desc] = expect.rows[i], g = got[i];
    if (g.date !== d) wrong.push(`row${i + 1} date ${g.date} vs ${d}`);
    if (Math.abs(g.amount - a) > 0.004) wrong.push(`row${i + 1} amount ${g.amount} vs ${a}`);
    if (desc !== undefined && g.description !== desc) wrong.push(`row${i + 1} desc "${g.description}" vs "${desc}"`);
  }
  // card charge sign: with "negative" chosen, charges (expect.charges = row numbers, 1-based) must export negative
  let cardWrong = [];
  if (expect.charges && r.kind === 'statement') {
    if (!r.looksLikeCard) cardWrong.push('not detected as card');
    const s = cardSign(r, 'negative');
    const csv = toCSV(got.map(x => ({ ...x, amount: x.amount * s })), 'quickbooks');
    const lines = csv.trim().split('\r\n').slice(1);
    for (const k of expect.charges) { const amt = +lines[k - 1]?.split(',').pop(); if (!(amt < 0)) cardWrong.push(`charge row${k} exported ${amt} with "negative" chosen`); }
  }
  const all = [...wrong, ...cardWrong];
  const moneyWrong = all.some(x => !/desc/.test(x));
  const clean = v.kind === 'VERIFIED' && !v.warnings.length;
  const cls = !all.length ? 'OK' : clean ? (moneyWrong ? 'SILENT' : 'SILENT-desc') : 'VISIBLE';
  console.log(`\n=== ${name}: ${cls}  [${v.kind}${v.warnings.length ? ' + ' + v.warnings.join(',') : ''}]`);
  if (r.kind === 'statement') {
    console.log(`  open ${r.opening} close ${r.closing} order ${r.dateOrder} year ${JSON.stringify(r.year)} card ${r.looksLikeCard} newestFirst ${r.newestFirst} inOut ${r.inOutCheck} period ${r.period ? JSON.stringify(r.period) : null}`);
    console.log(`  check ${JSON.stringify({ checked: v.c.checked, mism: v.c.mismatches, sum: v.c.sum, total: v.c.totalCheck })}`);
    if (process.env.V) for (const g of got) console.log('   ', g.date, JSON.stringify(g.description), g.amount, g.balance);
  } else console.log('  kind', r.kind, r.generic ? `generic ${r.generic.length} rows` : '');
  if (all.length) console.log('  WRONG:', all.join('; '));
  if (r.unread?.length) console.log('  unread:', r.unread.map(u => u.text).join(' | '));
  return { r, v, cls };
}
