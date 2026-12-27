// Certifier 3 (technical): helpers to hand-place text items and classify results like the app's verdict.
import { parseStatement, checkBalances } from '../../src/parse.js';
export const CW = 4.6;
export function page(lines, { startY = 760, lh = 12, h = 9 } = {}) {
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
// Mirror of app.js verdictFor + warnings (pure, no DOM).
export function verdict(r, today = '2026-12-27') {
  if (r.kind !== 'statement') return { kind: r.kind, warnings: [] };
  const c = checkBalances(r.txns, r.opening, r.closing, r.newestFirst);
  const problems = [];
  if (c.mismatches.length) problems.push('mismatch');
  if (c.totalCheck === false) problems.push('total');
  if (r.inOutCheck === false) problems.push('inout');
  const checked = (c.hasBalance && c.checked > 0) || c.totalCheck === true || r.inOutCheck === true;
  const kind = problems.length ? 'CHECK NEEDED' : checked ? 'VERIFIED' : 'NOT VERIFIED';
  const w = [];
  if (r.badDates) w.push('badDates'); if (r.outOfPeriod) w.push('outOfPeriod');
  if (r.txns.some(t => t.date > today)) w.push('future');
  if (r.dateOrderGuessed) w.push('orderGuessed'); if (r.pendingSkipped) w.push('pending'); if (r.unread?.length) w.push('unread');
  return { kind, warnings: w, c };
}
export function run(name, pages, expect, opts = {}) {
  let r;
  try { r = parseStatement(pages, opts); } catch (e) { console.log(`\n=== ${name}: CRASH ${e.stack}`); return; }
  const v = verdict(r);
  const got = r.kind === 'statement' ? r.txns.map(t => [t.date, t.description, t.amount, t.balance]) : [];
  const wrong = [];
  if (expect) {
    if (got.length !== expect.length) wrong.push(`rows ${got.length} vs ${expect.length}`);
    expect.forEach((e, i) => {
      const g = got[i]; if (!g) return;
      if (e[0] !== undefined && g[0] !== e[0]) wrong.push(`row${i} date ${g[0]} vs ${e[0]}`);
      if (e[2] !== undefined && g[2] !== e[2]) wrong.push(`row${i} amt ${g[2]} vs ${e[2]}`);
      if (e[1] !== undefined && g[1] !== e[1]) wrong.push(`row${i} desc "${g[1]}" vs "${e[1]}"`);
    });
  }
  const moneyOrDateWrong = wrong.some(x => !/desc/.test(x));
  const cls = !wrong.length ? 'OK' : v.kind === 'VERIFIED' && !v.warnings.length ? (moneyOrDateWrong ? 'SILENT' : 'SILENT-desc') : 'VISIBLE';
  console.log(`\n=== ${name}: ${cls}  [${v.kind}${v.warnings.length ? ' + ' + v.warnings.join(',') : ''}]`);
  console.log(' kind', r.kind, 'open', r.opening, 'close', r.closing, 'order', r.dateOrder, 'year', JSON.stringify(r.year), 'card', r.looksLikeCard, 'inOut', r.inOutCheck);
  if (v.c) console.log(' check', JSON.stringify({ checked: v.c.checked, mism: v.c.mismatches, sum: v.c.sum, total: v.c.totalCheck }));
  for (const g of got) console.log('  ', JSON.stringify(g));
  if (wrong.length) console.log(' WRONG:', wrong.join('; '));
  if (r.unread?.length) console.log(' unread:', r.unread.map(u => u.text).join(' | '));
  return { r, v, cls };
}
