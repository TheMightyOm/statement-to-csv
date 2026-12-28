// Statement to CSV - the verdict shown for every result. Pure functions, shared by the page and the tests.
import { checkBalances, PAY_RE, NOT_PAY_RE } from './parse.js?v=f07346fd';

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

// Payment rows on a card statement: strict phrases only ("PAYMENTUS" is a merchant; a late payment fee is a charge).
const PAY = PAY_RE, NOT_PAY = NOT_PAY_RE;
const REFUND = /\brefund\b|\breturn(ed)?\b|credit\s+adjustment|\breversal\b/i;
export const isCardPayment = d => PAY.test(d) && !NOT_PAY.test(d);

// Which rows of a card statement are charges? Returns { positive, conflict }.
// The statement's own arithmetic comes first when the card stays on one side of zero; payment wording is next.
export function chargeEvidence(txns, opening, closing, newestFirst) {
  const c = checkBalances(txns, opening, closing, newestFirst);
  const bal = c.totalCheck === true && opening != null && closing != null && opening >= 0 && closing >= 0 && !(opening === 0 && closing === 0) ? closing + opening >= 0 : null;
  const inCredit = opening != null && closing != null && opening < 0 && closing < 0; // in credit at both ends: the balances say nothing about the sign
  const pays = txns.filter(x => isCardPayment(x.description));
  const byPay = pays.length ? pays.filter(x => x.amount < 0).length >= pays.length / 2 : null;
  if (bal != null) return { positive: bal, conflict: byPay != null && byPay !== bal };
  if (byPay != null) return { positive: byPay, conflict: false };
  if (inCredit) return { positive: txns.filter(x => x.amount > 0).length >= txns.filter(x => x.amount < 0).length, conflict: true, reason: 'credit' };
  const refunds = txns.filter(x => REFUND.test(x.description) && !NOT_PAY.test(x.description));
  if (refunds.length) return { positive: refunds.filter(x => x.amount < 0).length >= refunds.length / 2, conflict: false };
  return { positive: txns.filter(x => x.amount > 0).length >= txns.filter(x => x.amount < 0).length, conflict: false };
}
export const chargesArePositive = (txns, opening, closing, newestFirst) => chargeEvidence(txns, opening, closing, newestFirst).positive;

export function verdict({ txns, opening, closing, newestFirst, res, typed }) {
  const c = checkBalances(txns, opening, closing, newestFirst, res.balanceSign || 1);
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
  if (inOut === false) problems.push(`money in and out don't match the statement's totals (${[res.inOut.in != null ? `in ${fmt(res.inOut.in)}` : '', res.inOut.out != null ? `out ${fmt(res.inOut.out)}` : ''].filter(Boolean).join(', ')})`);
  // When the total reconciles, a stray amount (a footnote) is harmless, but an unread line that starts with a date is a missed row.
  const DATED = /^\s*(\d{1,2}[\/.\-]\d{1,2}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3}|[A-Za-z]{3}\.?\s+\d{1,2}\b)/;
  const unreadDated = (res.unread || []).filter(u => /\d[.,]\d{2}\b/.test(u.text) && DATED.test(u.text)).length;
  if (c.totalCheck === true ? unreadDated : unreadAmounts) problems.push(`${c.totalCheck === true ? unreadDated : unreadAmounts} table line${(c.totalCheck === true ? unreadDated : unreadAmounts) === 1 ? ' with an amount was' : 's with amounts were'} not read`);
  if (problems.length) return { kind: 'bad', text: 'Check needed: ' + problems.join('; ') + '.', check: c };
  const unc = uncoveredRows(txns, opening, closing, newestFirst, c);
  if (c.hasBalance && c.checked && unc > 0) {
    const missing = opening == null && closing == null ? 'opening and closing balances' : opening == null ? 'opening balance' : 'closing balance';
    return { kind: 'bad', text: `Partly verified: ${unc} row${unc === 1 ? " can't" : "s can't"} be checked because the ${missing} ${opening == null && closing == null ? "weren't" : "wasn't"} found. Enter ${opening == null && closing == null ? 'them' : 'it'} below to check every row.`, check: c };
  }
  const ok = (c.hasBalance && c.checked) || c.totalCheck === true;
  if (ok && res.balancesSubstituted && !typed) return { kind: 'bad', text: "Amounts add up, but only with balances printed later in the statement (such as a page's brought-forward figure), so some rows may be missing. Compare the number of rows with your statement, or type the opening and closing balances below.", check: c };
  if (ok && res.liabilityHint) return { kind: 'bad', text: 'Amounts verified, but this may be a loan, line of credit or card account, where software differs on signs. Check one payment and one advance or charge in the table before importing; Flip signs swaps them.', check: c };
  if (ok && res.userFlipped && !res.liabilityHint) return { kind: 'bad', text: 'Amounts verified, but you flipped the signs: money in is now negative and money out positive. Press Flip signs again to undo.', check: c };
  if ((c.hasBalance && c.checked) || c.totalCheck === true) return { kind: 'good', text: `Verified: the amounts agree with ${source}. Dates and descriptions aren't checked.`, check: c };
  if (inOut === true && res.inOut.in != null && res.inOut.out != null) return { kind: 'good', text: 'Verified: money in and money out match the totals printed on the statement.', check: c };
  if (inOut === true) return { kind: 'bad', text: `Partly verified: money ${res.inOut.in != null ? 'in' : 'out'} matches the statement's total, but no money-${res.inOut.in != null ? 'out' : 'in'} total was found, so the other rows can't be checked. Enter the opening and closing balance below to check everything.`, check: c };
  return { kind: 'none', text: "Not verified: this statement doesn't print balances or totals that could be found, so the amounts can't be checked. Enter its opening and closing balance below, or compare the total by hand.", check: c };
}
