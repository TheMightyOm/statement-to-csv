// Page logic mirrored from docs/app.js (verdict, date doubt, warnings, card choice "negative").
import { verdict, chargesArePositive } from '../../src/verdict.js';
const today = new Date().toISOString().slice(0, 10);
export function pageView(res, extra = {}) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = extra.opening !== undefined ? extra.opening : res.opening, closing = extra.closing !== undefined ? extra.closing : res.closing;
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res, typed: extra.opening !== undefined || extra.closing !== undefined });
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  let kind = v.kind, text = v.text;
  if (kind === 'good' && dateDoubt) { kind = 'amber'; text = 'Amounts verified, but check the dates'; }
  const warn = [];
  if (res.badDates) warn.push('badDates'); if (res.outOfPeriod) warn.push('outOfPeriod'); if (txns.some(x => x.date > today)) warn.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) warn.push('yearGuessed');
  if (res.summarySkipped) warn.push('summarySkipped'); if (res.dateOrderGuessed) warn.push('orderGuessed'); if (res.pendingSkipped) warn.push('pending');
  if (res.unread && res.unread.length) warn.push(`unread:${res.unread.length}`);
  let sign = 1;
  if (res.looksLikeCard) sign = chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1; // choice "negative"
  if (res.looksLikeCard && sign === -1) warn.push('cardSignNote');
  return { kind, text, warn, sign, out: txns.map(t => ({ ...t, amount: Math.round(t.amount * sign * 100) / 100 })) };
}
