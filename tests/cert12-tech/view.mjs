// The page's verdict, card choice and export logic (mirrors docs/app.js), for probes.
import { toCSV } from '../../src/parse.js';
import { verdict, chargeEvidence, chargesArePositive } from '../../src/verdict.js';
export function pageView(res, { kind, typedOpen, typedClose, choice } = {}) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = typedOpen !== undefined ? typedOpen : res.opening, closing = typedClose !== undefined ? typedClose : res.closing;
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res, typed: typedOpen !== undefined || typedClose !== undefined });
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today0) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  // the user answers the card question truthfully: a card -> charges negative (the QuickBooks/Xero convention); a bank -> "not a card"
  const cardChoice = res.looksLikeCard ? (choice || (kind === 'card' ? 'negative' : 'bank')) : null;
  if (v.kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, res.newestFirst).conflict) { v.kind = 'bad'; v.text = 'card conflict'; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates'; }
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : ((cardChoice === 'negative') === chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1);
  const warn = [];
  if (res.badDates) warn.push('badDates'); if (res.outOfPeriod) warn.push('outOfPeriod'); if (txns.some(x => x.date > today0)) warn.push('future');
  if (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today')) warn.push('yearGuessed');
  if (res.summarySkipped) warn.push('summarySkipped'); if (res.dateOrderGuessed) warn.push('orderGuessed'); if (res.pendingSkipped) warn.push('pending' + res.pendingSkipped);
  if (res.unread && res.unread.length) warn.push('unread' + res.unread.length);
  const exported = txns.map(t => ({ ...t, amount: Math.round(t.amount * cardSign * 100) / 100 }));
  const splitSign = res.looksLikeCard && cardChoice !== 'bank' ? (chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1) : cardSign;
  return { v, warn, cardChoice, cardSign, exported, splitSign, csv: toCSV(exported, 'quickbooks', 'MDY') };
}

