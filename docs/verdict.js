// Statement to CSV - the verdict shown for every result. Pure functions, shared by the page and the tests.
import { checkBalances } from './parse.js';

const fmt = v => v == null ? '' : (v < 0 ? '\u2212' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Rows that no printed number covers: before the first printed balance when there is no opening balance,
// and after the last printed balance when there is no closing balance. Counted in date order.
export function uncoveredRows(txns, opening, closing, newestFirst, c) {
  if (!c.hasBalance || c.totalCheck === true) return 0;
  const idx = txns.map((x, i) => (x.balance != null ? i : -1)).filter(i => i >= 0);
  if (!idx.length) return 0;
  const chrono = newestFirst ? [...idx].reverse().map(i => txns.length - 1 - i) : idx; // positions in date order
  let n = 0;
  if (opening == null) n += chrono[0] + 1;
  if (closing == null) n += txns.length - 1 - chrono[chrono.length - 1];
  return n;
}

// Which rows of a card statement are charges? Evidence first, row counts last.
// Payment rows on a card statement: strict phrases only ("PAYMENTUS" is a merchant; a late payment fee is a charge).
const PAY = /payment\s*[-–]?\s*thank\s*you|thank\s*you|\bautopay\b|payment\s+received|(online|internet|mobile|electronic|direct\s+debit)\s+payment\b|^payment\b|\bpymt\b/i;
const NOT_PAY = /\bfee\b|charge|interest|protection|insurance|paymentus/i;
const REFUND = /\brefund\b|\breturn(ed)?\b|credit\s+adjustment|\breversal\b/i;
export const isCardPayment = d => PAY.test(d) && !NOT_PAY.test(d);

// Which rows of a card statement are charges? Strongest evidence first.
export function chargesArePositive(txns, opening, closing, newestFirst) {
  const pays = txns.filter(x => isCardPayment(x.description));
  if (pays.length) return pays.filter(x => x.amount < 0).length >= pays.length / 2;
  const c = checkBalances(txns, opening, closing, newestFirst);
  if (c.totalCheck === true) {
    const ref = opening != null && closing != null && Math.sign(opening) !== Math.sign(closing) && opening !== 0 ? opening : (closing ?? opening ?? 0);
    return ref >= 0;
  }
  const refunds = txns.filter(x => REFUND.test(x.description) && !NOT_PAY.test(x.description));
  if (refunds.length) return refunds.filter(x => x.amount < 0).length >= refunds.length / 2;
  return txns.filter(x => x.amount > 0).length >= txns.filter(x => x.amount < 0).length;
}

export function verdict({ txns, opening, closing, newestFirst, res, typed }) {
  const c = checkBalances(txns, opening, closing, newestFirst);
  const source = typed ? 'the balances you entered' : 'the balances printed on the statement';
  let inOut = null;
  if (res.inOut && (res.inOut.in != null || res.inOut.out != null) && !(c.hasBalance && c.checked) && c.totalCheck == null) {
    const pos = txns.filter(x => x.amount > 0).reduce((a, x) => a + x.amount, 0), neg = -txns.filter(x => x.amount < 0).reduce((a, x) => a + x.amount, 0);
    inOut = (res.inOut.in == null || Math.abs(pos - res.inOut.in) < 0.005) && (res.inOut.out == null || Math.abs(neg - res.inOut.out) < 0.005);
  }
  const unreadAmounts = (res.unread || []).filter(u => /\d[.,]\d{2}\b/.test(u.text)).length;
  const problems = [];
  if (c.mismatches.length) problems.push(`${c.mismatches.length} row${c.mismatches.length === 1 ? " doesn't" : "s don't"} match the running balance`);
  if (c.totalCheck === false) problems.push("the rows don't add up to the closing balance");
  if (inOut === false) problems.push(`money in and out don't match the statement's totals (in ${fmt(res.inOut.in)}, out ${fmt(res.inOut.out)})`);
  if (unreadAmounts && c.totalCheck !== true) problems.push(`${unreadAmounts} table line${unreadAmounts === 1 ? ' with an amount was' : 's with amounts were'} not read`);
  if (problems.length) return { kind: 'bad', text: 'Check needed: ' + problems.join('; ') + '.', check: c };
  const unc = uncoveredRows(txns, opening, closing, newestFirst, c);
  if (c.hasBalance && c.checked && unc > 0) {
    const missing = opening == null && closing == null ? 'opening and closing balances' : opening == null ? 'opening balance' : 'closing balance';
    return { kind: 'bad', text: `Partly verified: ${unc} row${unc === 1 ? " can't" : "s can't"} be checked because the ${missing} ${opening == null && closing == null ? "weren't" : "wasn't"} found. Enter ${opening == null && closing == null ? 'them' : 'it'} below to check every row.`, check: c };
  }
  if ((c.hasBalance && c.checked) || c.totalCheck === true) return { kind: 'good', text: `Verified: the amounts agree with ${source}.`, check: c };
  if (inOut === true) return { kind: 'good', text: 'Verified: money in and money out match the totals printed on the statement.', check: c };
  return { kind: 'none', text: "Not verified: this statement doesn't print balances or totals that could be found, so the amounts can't be checked. Enter its opening and closing balance below, or compare the total by hand.", check: c };
}
