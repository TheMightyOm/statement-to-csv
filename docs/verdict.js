// Statement to CSV - the verdict shown for every result. Pure functions, shared by the page and the tests.
import { checkBalances, PAY_RE, NOT_PAY_RE, namesNobody } from './parse.js?v=977fa38d';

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
// "Online payment Chase", "Payment from Checking 1182": money from the holder's bank, so most likely the card's own payment.
const BANK_NAMED = /\b(chase|citi(bank)?|wells fargo|bank|bofa|usaa|pnc|truist|ally|barclays|hsbc|lloyds|natwest|santander|nationwide|halifax|monzo|starling|revolut|aib|boi|anz|nab|westpac|commbank|rbc|td|bmo|cibc|scotiabank|checking|chequing|current|savings)\b/i;
export function chargeEvidence(txns, opening, closing, newestFirst) {
  const c = checkBalances(txns, opening, closing, newestFirst);
  const bal = c.totalCheck === true && opening != null && closing != null && opening >= 0 && closing >= 0 && !(opening === 0 && closing === 0) && Math.abs(c.sum) >= 0.005 ? closing + opening >= 0
    // The same sum with every sign the other way round: charges are the negative rows.
    : c.totalCheck === false && opening >= 0 && closing >= 0 && opening + closing > 0 && Math.abs(c.sum) >= 0.005 && checkBalances(txns, opening, closing, newestFirst, -1).totalCheck === true ? false : null;
  // The running balance shows it row by row: on a card that owes money, a charge is what makes the balance go up.
  const byRunning = () => {
    const rows = newestFirst ? [...txns].reverse() : txns; let last = null, sum = 0, up = 0, down = 0;
    for (const x of rows) {
      sum += x.amount; if (x.balance == null) continue;
      if (x.balance < 0) return null;
      if (last != null && Math.abs(sum) >= 0.005) { const d = x.balance - last; if (Math.abs(d - sum) < 0.005) up++; else if (Math.abs(d + sum) < 0.005) down++; else return null; }
      last = x.balance; sum = 0;
    }
    return up >= 2 && !down ? true : down >= 2 && !up ? false : null;
  };
  const inCredit = opening != null && closing != null && opening < 0 && closing < 0; // in credit at both ends: the balances say nothing about the sign
  const pays = txns.filter(x => isCardPayment(x.description));
  // "VERIZON WIRELESS AUTOPAY" may be a phone bill. A payment that names nobody ("PAYMENT - THANK YOU") says more, so it alone counts when there is one.
  const plainPays = pays.filter(x => namesNobody((x.description || '').replace(/thankyou/gi, 'thank you'))), told = plainPays.length ? plainPays : pays;
  const byPay = told.length ? told.filter(x => x.amount < 0).length >= told.length / 2 : null;
  const run = bal == null ? byRunning() : null;
  if (run != null) return { positive: run, conflict: plainPays.length > 0 && byPay !== run };
  if (bal != null) return { positive: bal, conflict: byPay != null && byPay !== bal };
  // Everything cancels out: only the rows' words can say which way charges go.
  const zeroNet = txns.length > 0 && Math.abs(c.sum) < 0.005;
  // A shop's own "autopay" (VERIZON WIRELESS AUTOPAY) is a charge as often as a payment: when all cancels out, a refund says more.
  const credits = zeroNet ? txns.filter(x => /refund|\breturn\b|revers|waive|rebate|\bcredit\b(?!\s+(card|union))/i.test(x.description) && !PAY.test(x.description)) : [];
  if (credits.length && pays.every(x => /autopay/i.test(x.description) && !/^autopay|thank|payment|pymt/i.test(x.description))) return { positive: credits.filter(x => x.amount < 0).length >= credits.length / 2, conflict: false, reason: 'zero' };
  // In credit at one end or both. A bill (T-MOBILE AUTOPAY, ONLINE PAYMENT GEICO) or a payment that bounced reads like the card's own payment. The
  // card's own names nobody. When the balance crosses zero, rows that add up show charges are positive, because cards print a credit with a minus or CR.
  const own = pays.filter(x => /^payment (received )?from\b/i.test(x.description || '') || namesNobody((x.description || '').replace(/thankyou/gi, 'thank you')) && !/\bt-mobile\b|returned|revers|bounced|dishono|\bnsf\b/i.test(x.description));
  if (byPay != null && !zeroNet && opening != null && closing != null && (opening < 0 || closing < 0)) {
    const byOwn = own.length ? own.filter(x => x.amount < 0).length >= own.length / 2 : null;
    if (byOwn != null) return { positive: byOwn, conflict: false };
    return { positive: true, conflict: inCredit || (opening <= 0 && closing <= 0 && byPay === false) || (byPay === false && pays.some(x => BANK_NAMED.test(x.description))) || c.totalCheck !== true || txns.filter(x => x.amount < 0).length > txns.filter(x => x.amount > 0).length, reason: 'credit' };
  }
  // Settled to zero, and the only "payment" names a company (COMCAST AUTOPAY): one row that clears all the others is the card's payment. Ask to be sure.
  if (byPay != null && zeroNet && !own.length && txns.length > 2) {
    const up = txns.filter(x => x.amount > 0), down = txns.filter(x => x.amount < 0);
    if (up.length === 1 || down.length === 1) return { positive: down.length === 1, conflict: byPay !== (down.length === 1), reason: 'zero' };
  }
  if (byPay != null) return { positive: byPay, conflict: zeroNet && pays.some(x => x.amount > 0) && pays.some(x => x.amount < 0), reason: 'zero' };
  if (inCredit) return { positive: txns.filter(x => x.amount > 0).length >= txns.filter(x => x.amount < 0).length, conflict: true, reason: 'credit' };
  // The balance went from money owed to a credit, or back, with no payment row. Cards print money owed as the plain number and a credit
  // with a minus or CR, so rows that add up make charges positive. If the rows' own look says otherwise, ask.
  const crossed = c.totalCheck === true && (opening * closing < 0 || (opening === 0 && closing < 0) || (opening < 0 && closing === 0));
  const refunds = txns.filter(x => REFUND.test(x.description) && !NOT_PAY.test(x.description));
  const look = refunds.length ? refunds.filter(x => x.amount < 0).length >= refunds.length / 2 : (n => n > 0 || (n === 0 && txns[newestFirst ? txns.length - 1 : 0]?.amount > 0))(txns.reduce((a, x) => a + Math.sign(x.amount), 0)); // a tie: the charge comes before its refund
  if (crossed && opening < 0 && (closing === 0 || txns.length < 2) && !refunds.length) return { positive: true, conflict: true, reason: 'crossed' }; // a debt paid off, or a credit used up: the page doesn't say
  return crossed && !look ? { positive: true, conflict: true, reason: 'crossed' } : { positive: look, conflict: zeroNet && !refunds.length, reason: 'zero' };
}
export const chargesArePositive = (txns, opening, closing, newestFirst) => chargeEvidence(txns, opening, closing, newestFirst).positive;

// A card's typed balances are money owed, so the rows may have to be subtracted: use the direction in which they add up.
export function typedSign(txns, opening, closing, newestFirst, sign, isCard) {
  if (!isCard || txns.some(t => t.balance != null)) return sign;
  return checkBalances(txns, opening, closing, newestFirst, sign).totalCheck === false && checkBalances(txns, opening, closing, newestFirst, -sign).totalCheck === true ? -sign : sign;
}

// `typed` is either balance typed by hand; only a typed closing balance (`typedClosing`) says anything about rows missing at the end.
export function verdict({ txns, opening, closing, newestFirst, res, typed, typedClosing = typed }) {
  const c = checkBalances(txns, opening, closing, newestFirst, res.balanceSign || 1);
  const source = typed ? 'the balances you entered' : 'the balances printed on the statement';
  let inOut = null;
  if (res.inOut && (res.inOut.in != null || res.inOut.out != null) && !(c.hasBalance && c.checked) && c.totalCheck == null) {
    const pos = txns.filter(x => x.amount > 0).reduce((a, x) => a + x.amount, 0), neg = -txns.filter(x => x.amount < 0).reduce((a, x) => a + x.amount, 0);
    inOut = (res.inOut.in == null || Math.abs(pos - res.inOut.in) < 0.005) && (res.inOut.out == null || Math.abs(neg - res.inOut.out) < 0.005);
  }
  const unreadAmounts = (res.unread || []).filter(u => /\d[.,]\d{2}\b(?!\s*%)/.test(u.text)).length; // percentages are rates, not amounts
  const problems = [];
  if (c.mismatches.length) problems.push(`${c.mismatches.length} row${c.mismatches.length === 1 ? " doesn't" : "s don't"} match the running balance`);
  if (c.totalCheck === false) problems.push("the rows don't add up to the closing balance");
  if (c.totalCheck === false && res.checksGrid?.length) problems.push(`the checks printed side by side weren't read (the line "${res.checksGrid[0].slice(0, 60)}"${res.checksGrid.length > 1 ? ` and ${res.checksGrid.length - 1} more` : ''}). Add them with "Add a missing row"`);
  if (inOut === false) problems.push(`money in and out don't match the statement's totals (${[res.inOut.in != null ? `in ${fmt(res.inOut.in)}` : '', res.inOut.out != null ? `out ${fmt(res.inOut.out)}` : ''].filter(Boolean).join(', ')})${res.inOut.in > 0 && res.inOut.out > 0 && txns.length > 1 && (txns.every(t => t.amount > 0) || txns.every(t => t.amount < 0)) ? `, because every amount came out as money ${txns[0].amount > 0 ? 'in' : 'out'}. The statement may show the difference only by colour, which can't be read: type a minus in front of each amount that is money out` : ''}`);
  // When the total reconciles, a stray amount (a footnote) is harmless, but an unread line that starts with a date is a missed row.
  const DATED = /^\s*(\d{1,2}[\/.\-]\d{1,2}|\d{4}-\d{2}-\d{2}|\d{1,2}(st|nd|rd|th)?[\s\-]*[A-Za-z]{3}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s\-]*\d{1,2}\b)/i;
  const unreadDated = (res.unread || []).filter(u => /\d[.,]\d{2}\b(?!\s*%)/.test(u.text) && (u.cheque || DATED.test(u.text))).length;
  // Two unread lines with the same amount (a fee and its refund) cancel out, so a matching total can't rule them out.
  const seenAmounts = new Set(); let pairs = 0;
  for (const u of res.unread || []) {
    const a = ((u.text.match(/(?<!\d)(?:\d{1,3}(?:[,. ]\d{3})+|\d+)[.,]\d{2}\b(?!\s*%)/) || [])[0] || '').replace(/\D/g, '') || ((u.whole || DATED.test(u.text)) && (u.text.match(/\s{2}[-+(]?[$£€]?(\d{1,3}(?:,\d{3})*|\d+)\)?$/) || [])[1]) || '';
    if (parseInt(a.replace(/\D/g, ''), 10) && seenAmounts.has(a)) pairs++; seenAmounts.add(a);
  }
  if (c.totalCheck === true && !unreadDated && pairs) problems.push('some table lines with amounts that cancel each other out were not read');
  // On a statement that marks only credits ("38.00 CR", "+15.00"), an unmarked amount is money out.
  const creditMark = d => d.mark === 'CR' || /(^|\s)\+\s?[$\u00a3\u20ac]?\d|\d\s*(CR|\+)\s*$/i.test(d.text), all = (res.dropped || []).filter(d => d.amount), onlyCredits = all.some(creditMark) && !all.some(d => d.amount < 0);
  const lost = onlyCredits ? all.map(d => ({ ...d, amount: creditMark(d) ? d.amount : -d.amount })) : all, pairsLost = lost.filter(d => lost.some(e => e !== d && (Math.abs(e.amount + d.amount) < 0.005 || (e.printed != null && d.printed != null && Math.abs(e.printed + d.printed) < 0.005)))); // cancelling by their section's sign or by the signs printed on them
  // Two purchases and one refund of both cancel out as well, not only equal pairs.
  const left = pairsLost.length ? pairsLost : lost.length > 2 && lost.length <= 12 && cancels(lost.map(d => d.amount)) ? lost : [];
  const datedOnly = (res.unread || []).filter(u => !/\d[.,]\d{2}\b/.test(u.text) && DATED.test(u.text));
  const lostRows = (res.lostDated || []).filter(x => !(res.unread || []).some(u => u.text === x) && !lost.some(d => d.text === x));
  if (lostRows.length) problems.push(`${lostRows.length === 1 ? 'a line with a date and an amount is' : lostRows.length + ' lines with a date and an amount are'} not in the table (${lostRows.slice(0, 3).map(x => `"${x.replace(/\s+/g, ' ').slice(0, 60)}"`).join(', ')}${lostRows.length > 3 ? ' and more' : ''})`);
  if (datedOnly.length) problems.push(`${datedOnly.length === 1 ? 'a line that starts with a date was' : datedOnly.length + ' lines that start with a date were'} not read ("${datedOnly[0].text.slice(0, 50)}"), so a row may be missing or have the wrong date`);
  if (res.wrongWay && !res.userFlipped) problems.push(res.wrongWay === 'OD' ? 'the balances look overdrawn, so money in and money out may be the wrong way round. Compare one row with the statement, and press Flip signs if they are' : `"${res.wrongWay.replace(/\s+/g, ' ').slice(0, 50)}" reads like money out but comes out as money in, so the signs may be the wrong way round (this can happen when an account is overdrawn). Press Flip signs if they are`);
  if (res.inOutShort && c.totalCheck === true && !res.userFlipped) problems.push('the money in or money out adds up to less than the total printed on the statement, so rows may be missing');
  if (res.doubled) problems.push('every row is in the table twice, so this file may hold the same statement twice');
  if (res.totalRefund) problems.push(`"${res.totalRefund}" reads like a refund but was left out as a total, and so may be the fee it refunds`);
  if (res.cardCredit && !res.userFlipped) problems.push('this card looks to be in credit, so payments and refunds are printed with a minus here: use Flip signs if you want money in to be positive');
  if (res.twoAmounts) problems.push('two amount columns stand side by side and their headings don\'t say which one your account paid, so check the amounts');
  if (res.reversedMix && !res.userFlipped) problems.push("every plus and minus printed on the statement was reversed to match its balances, which happens when an overdrawn balance is printed without a minus. If the account was overdrawn, press Flip signs");
  if (res.closeConflict != null && !typedClosing) problems.push(`the closing balance printed after the last row (${res.closeConflict.toFixed(2)}) doesn't match the rows, so a row may be missing`);
  if (res.payRisk) problems.push('a row that reads like a card payment is cancelled out by an equal row, so their signs may be swapped');
  // A blank back page is normal, so an unreadable page matters only when no printed closing balance proves that nothing is missing.
  if (res.emptyPages?.length && (closing == null || res.carriedOnly) && !typedClosing) problems.push(`page ${res.emptyPages.join(', ')} has no readable text (it may be a picture), and no closing balance was found to show that nothing is missing`);
  if (res.failedRows) problems.push(`${res.failedRows} row${res.failedRows === 1 ? ' is' : 's are'} marked failed or declined. If ${res.failedRows === 1 ? 'that payment' : 'those payments'} never happened, remove ${res.failedRows === 1 ? 'it' : 'them'}`);
  if (res.emptyPages?.length && res.broughtOnly && !typedClosing) problems.push(`page ${res.emptyPages.join(', ')} has no readable text (it may be a picture), so its transactions are missing`);
  if (res.mergedWithGap && !typedClosing) problems.push(`this file holds more than one statement, and page ${res.emptyPages.join(', ')} has no readable text (it may be a picture), so its transactions may be missing`);
  if (res.cancelledBox) problems.push(`${res.cancelledBox.rows} rows under "${res.cancelledBox.title.slice(0, 40)}" cancel each other out, so the totals can't show whether they are real transactions or only a summary box`);
  if (res.signRisk) problems.push('a section has as much money in as out, so nothing confirms which way its signs go');
  // The total is out by exactly what some left-out lines add up to: name them.
  if (c.totalCheck === false && !left.length && opening != null && closing != null) {
    const gap = Math.round((closing - opening) * 100) - txns.reduce((a, t) => a + Math.round(t.amount * 100), 0), named = gap && explains(lost, gap);
    if (named) problems.push(`${named.length === 1 ? 'a table line that would explain the difference was' : named.length + ' table lines that would explain the difference were'} left out (${named.slice(0, 3).map(d => `"${d.text.replace(/\s+/g, ' ').slice(0, 60)}"`).join(', ')}${named.length > 3 ? ' and more' : ''}). If ${named.length === 1 ? "it's a transaction, add it" : 'they are transactions, add them'} with "Add a missing row"`);
  }
  if (left.length) problems.push(`${left.length} table lines that cancel each other out were left out because they read like balances or totals (${left.slice(0, 4).map(d => `"${d.text.replace(/\s+/g, ' ').slice(0, 60)}"`).join(', ')}${left.length > 4 ? ' and more' : ''}). If they are transactions, add them with "Add a missing row"`);
  if (res.repeatRisk) problems.push(`a later table lists ${res.repeatRisk} rows with the same dates and amounts as earlier rows, so they may be counted twice`);
  if (res.mixedThousands) problems.push('some amounts group thousands with a space (1 234.56) and others don\'t, so thousands may be missing');
  if (c.totalCheck === true ? unreadDated : unreadAmounts) problems.push(`${c.totalCheck === true ? unreadDated : unreadAmounts} table line${(c.totalCheck === true ? unreadDated : unreadAmounts) === 1 ? ' with an amount was' : 's with amounts were'} not read`);
  const others = problems.filter(p => !/running balance|add up to the closing/.test(p)); // the currencies explain those two
  if (res.currencies?.length > 1 && !typedClosing) return { kind: 'bad', text: `Check needed: this statement has accounts in ${res.currencies.join(' and ')}, merged into one table. A balance in one currency doesn't carry over to the next, so they can't be checked together. To check one currency, remove the other currency's rows with the \u00d7 button, then type its opening and closing balance.${others.length ? ' Also found: ' + others.join('; ') + '.' : ''}`, check: c };
  if (problems.length) return { kind: 'bad', text: 'Check needed: ' + problems.join('; ') + '.' + (res.multiAccount ? " This statement lists more than one account, and that may be the only reason: balances don't carry over from one account to the next. For one file per account, remove the other account's rows with the \u00d7 button, then type this account's opening and closing balances." : ''), check: c };
  const unc = uncoveredRows(txns, opening, closing, newestFirst, c);
  if (c.hasBalance && c.checked && unc > 0) {
    // With a balance printed on every row, only the opening one is needed to check the first row.
    const both = opening == null && closing == null && !txns.every(t => t.balance != null);
    const missing = both ? 'opening and closing balances' : opening == null ? 'opening balance' : 'closing balance';
    return { kind: 'bad', text: `Partly verified: ${unc} row${unc === 1 ? " can't" : "s can't"} be checked because the ${missing} ${both ? "weren't" : "wasn't"} found. Enter ${both ? 'them' : 'it'} below to check every row.`, check: c };
  }
  const ok = (c.hasBalance && c.checked) || c.totalCheck === true;
  if (ok && res.cardsAdded && !typedClosing) return { kind: 'bad', text: `Amounts add up, but this bill covers more than one card. It prints ${res.cardsAdded} previous balances (${res.openings.map(v => v.toFixed(2)).join(' and ')}), and together with every row they come to the total on the bill. All the cards' rows are in one table: remove one card's rows with the \u00d7 button if you want them apart.`, check: c };
  if (ok && res.multiAccount && !typedClosing) return { kind: 'bad', text: 'Amounts add up, but this statement lists more than one account. Their rows are merged into one file: remove the other account\'s rows with the \u00d7 button before downloading if you want only one account.', check: c };
  if (ok && res.balancesSubstituted && !typedClosing) return { kind: 'bad', text: "Amounts add up, but only with balances printed later in the statement (such as a page's brought-forward figure), so some rows may be missing. Compare the number of rows with your statement, or type the opening and closing balances below.", check: c };
  if (ok && res.liabilityHint && !(res.cardProven && !res.userFlipped)) return { kind: 'bad', text: 'Amounts verified, but this may be a loan, line of credit or card account, and lenders print signs from their own side. Accounting software wants charges, interest and money borrowed as negative, and the payments you made as positive. ' + (res.looksLikeCard ? 'If the table shows the opposite, change the answer to the question above the format box.' : 'If the table shows the opposite, press Flip signs. Only listing what you spent? Then your payments should be the negative ones.'), check: c };
  if (ok && res.userFlipped && res.wrongWay) return { kind: 'bad', text: 'Amounts verified, with the signs flipped. Check one payment you made: it should be negative.', check: c };
  if (ok && res.userFlipped && res.reversedMix) return { kind: 'bad', text: 'Amounts verified, and every plus and minus is now the one printed on the statement. Check one payment you made: it should be negative.', check: c };
  if (ok && res.userFlipped && !res.liabilityHint) return { kind: 'bad', text: 'Amounts verified, but you flipped the signs: money in is now negative and money out positive. Press Flip signs again to undo.', check: c };
  if ((c.hasBalance && c.checked) || c.totalCheck === true) return { kind: 'good', text: `Verified: the amounts agree with ${source}. Dates and descriptions aren't checked.${closing == null && !res.looksLikeCard ? ' No closing balance was found, so check that the last row here is the last one on the statement.' : ''}`, check: c };
  if (inOut === true && res.liabilityHint) return { kind: 'bad', text: 'The totals match, but this may be a loan, store or credit account, and those print signs from their own side. Most software and spreadsheets want what you bought or borrowed as negative, and the payments you made as positive. If the table shows the opposite, press Flip signs.', check: c };
  if (inOut === true && res.inOut.in != null && res.inOut.out != null) return { kind: 'good', text: 'Verified: money in and money out match the totals printed on the statement.', check: c };
  if (inOut === true) return { kind: 'bad', text: `Partly verified: money ${res.inOut.in != null ? 'in' : 'out'} matches the statement's total, but no money-${res.inOut.in != null ? 'out' : 'in'} total was found, so the other rows can't be checked. Enter the opening and closing balance below to check everything.`, check: c };
  return { kind: 'none', text: "Not verified: this statement doesn't print balances or totals that could be found, so the amounts can't be checked. Enter its opening and closing balance below, or compare the total by hand." + (res.loan ? ' This looks like a loan or mortgage: lenders often print payments as money in, so check the signs of one payment too.' : ''), check: c };
}

// Which left-out lines add up to this gap (in cents)? The fewest that do, or null.
function explains(lines, gap) {
  if (!lines.length || lines.length > 12) return null;
  let best = null;
  for (let m = 1; m < 1 << lines.length; m++) {
    const pick = lines.filter((_, i) => m >> i & 1);
    if ((!best || pick.length < best.length) && Math.abs(pick.reduce((a, d) => a + Math.round(d.amount * 100), 0)) === Math.abs(gap)) best = pick;
  }
  return best;
}

// Do any of these amounts add up to nothing? Too many to try every mix: assume they might.
function cancels(amounts) {
  if (amounts.length > 12) return true;
  let sums = [0];
  for (const a of amounts.map(x => Math.round(x * 100))) { if (sums.includes(-a)) return true; sums = [...new Set([...sums, ...sums.map(s => s + a)])]; }
  return false;
}

// The final verdict the page shows: the balance checks above plus the page-level safety rules
// (blank added rows, card answers, date doubts, flipped signs). Test runners use this too, so they
// always judge exactly what users see.
export function finalVerdict({ txns, opening, closing, newestFirst, res: r, typed = false, typedClosing = typed, checkSign = 1, cardChoice = null, cardSign = 1, flipped = false, today = null, removed = [] }) {
  const v = verdict({ txns, opening, closing, newestFirst, res: { ...r, balanceSign: checkSign || 1, userFlipped: !!flipped, reversedMix: r.reversedMix || (!!r.sumReversed && cardChoice === 'bank') }, typed, typedClosing });
  const blank = txns.filter(x => x.added && (x.description === 'New row' || !x.description || x.amount === 0)).length;
  if (blank && v.kind !== 'bad') { v.kind = 'bad'; v.text = `Check needed: ${blank === 1 ? 'the row you added is' : blank + ' rows you added are'} still blank.`; }
  // Balances can't check dates: if the dates are in doubt, the result is not shown as green.
  const today0 = today || new Date().toISOString().slice(0, 10);
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || txns.some(x => x.date > today0) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  // A card answer that reverses every sign is suspicious when the statement looks like a bank account, or when its
  // running balance already checks out with the signs as printed (card statements rarely print a running balance).
  // An uncertain card match: the answer is the user's, but say plainly that it reversed every sign.
  const changesSigns = cardChoice && cardChoice !== 'bank' && ((cardSign || 1) === -1 || (cardChoice === 'positive' && chargesArePositive(txns, opening, closing, newestFirst)));
  // A card with no payment row has only charges and refunds; money coming in that is neither a payment nor a refund is a bank deposit.
  if (v.kind === 'good' && r.looksLikeCard && changesSigns && !txns.some(x => isCardPayment(x.description || ''))) {
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1;
    const inflow = txns.findIndex(x => Math.sign(x.amount) === -chargeSign && !REFUND.test(x.description || ''));
    if (inflow >= 0) { v.kind = 'bad'; v.text = `Amounts verified, but this may not be a card: it has no card payment row, and row ${inflow + 1} looks like money paid in. Your card answer changes the signs; if it's a bank account, choose "It's not a card statement".`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && r.cardConfidence !== 'strong' && !r.bankLike && !txns.some(x => x.balance != null) && changesSigns) { v.kind = 'bad'; v.text = (cardSign || 1) === -1 ? "Amounts verified. Your card answer makes charges negative and payments positive: check one charge and one payment in the table. If this is a bank account, choose \"It's not a card statement\"." : "Amounts verified. Your card answer makes charges positive and payments negative, with charges in the Debit column of the split export: check one charge and one payment in the table. If this is a bank account, choose \"It's not a card statement\"."; }
  // Either card answer changes signs somewhere (single-column when reversed, split columns when charges print positive).
  const answerChangesSigns = cardChoice && cardChoice !== 'bank' && ((cardSign || 1) === -1 || (cardChoice === 'positive' && chargesArePositive(txns, opening, closing, newestFirst)));
  if (v.kind === 'good' && r.looksLikeCard && (r.bankLike || txns.some(x => x.balance != null)) && answerChangesSigns && (cardSign || 1) !== -1) { v.kind = 'bad'; v.text = "Amounts verified, but this statement may not be a card: your card answer changes the signs in the split Debit/Credit export. If it's a bank account, choose \"It's not a card statement\"."; }
  if (v.kind === 'good' && r.looksLikeCard && (r.bankLike || txns.some(x => x.balance != null)) && answerChangesSigns) { v.kind = 'bad'; v.text = "Amounts verified, but your card answer makes charges negative and payments positive, and this statement may not be a card. If it's a bank account, choose \"It's not a card statement\"."; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && (r.lenderVotes || r.debtShape)) { v.kind = 'bad'; v.text = "Amounts verified as printed, but charges look positive and payments negative, the way a lender prints them. Check one payment in the table: if it should be money in, change your answer to the card question above."; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice === 'bank' && r.cardConfidence === 'strong' && !r.bankLike) { v.kind = 'bad'; v.text = "Amounts verified as printed, but this looks like a credit card statement: with \"It's not a card statement\" chosen, charges keep the statement's sign. Check that suits your software."; }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank') {
    // Safety net: a row that reads like a deposit should never carry the charge sign.
    const DEP = /\b(deposit|payroll|salary|direct dep|dir dep|interest (paid|earned)|dividend|(?<!balance\s)transfer from|mobile deposit|zelle from|cash app|ach credit|credit from|received from|transfer in|treas 310|tax ref|cash ?out|ppd|autodeposit|incoming wire|edi pymnts|bank credit|direct credit)\b/i;
    const chargeSign = chargesArePositive(txns, opening, closing, newestFirst) ? 1 : -1; // in the table's own signs
    const bad = txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign. Check this really is a card statement; if it isn't, choose "It's not a card statement".`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, newestFirst).conflict) { v.kind = 'bad'; v.text = chargeEvidence(txns, opening, closing, newestFirst).reason === 'zero' ? 'Check the card charges: everything on this statement cancels out, so nothing confirms which way charges go. Compare a charge in the table with your statement.' : chargeEvidence(txns, opening, closing, newestFirst).reason === 'crossed' ? 'Check the card charges: the balance went from owing to in credit, or back, and no payment row confirms which way charges go. Compare a charge in the table with your statement.' : chargeEvidence(txns, opening, closing, newestFirst).reason === 'credit' ? 'Check the card charges: both balances are printed as negative, which can mean in credit or money owed, so they can\'t show which way charges go. Compare a charge in the table with your statement.' : "Check the card charges: the statement's balances and its payment rows point different ways. Compare a charge in the table with your statement."; }
  if (r.looksLikeCard && r.liabilityHint && cardChoice && cardChoice !== 'bank' && /^Amounts verified, but this may be a loan/.test(v.text)) v.text = `Amounts verified. With your answer, ${cardChoice === 'positive' ? 'charges and borrowing should be positive and your payments negative' : 'charges and borrowing should be negative and your payments positive'}. Check one payment in the table; if it's the other way round, change your answer.`;
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates: see the notes below.'; }
  // One changed amount is proved by the total. Two can cancel each other out.
  const changed = txns.filter(x => x.readAmount != null && Math.abs(x.readAmount - x.amount) >= 0.005 && x.balance == null).length;
  if (v.kind === 'good' && changed >= 2) { v.kind = 'bad'; v.text = `Amounts add up, but you changed ${changed} of them by hand, and changes that cancel each other out can't be seen in the total. Compare the rows marked "edited" with the statement.`; }
  // The same for rows removed or added by hand: if any of the changes add up to nothing, no total or balance can see them.
  const byHand = [...txns.filter(x => x.readAmount != null && Math.abs(x.readAmount - x.amount) >= 0.005).map(x => x.amount - x.readAmount), ...txns.filter(x => x.added).map(x => x.amount), ...removed.map(x => -x.amount)].filter(a => Math.abs(a) >= 0.005);
  if (v.kind === 'good' && byHand.length >= 2 && !(typedClosing && (r.multiAccount || r.cardsAdded || r.currencies?.length > 1)) && cancels(byHand)) { v.kind = 'bad'; v.text = `Amounts add up, but ${removed.length ? `you removed ${removed.length} row${removed.length === 1 ? '' : 's'} by hand` : 'you changed rows by hand'}, and changes that cancel each other out can't be seen in the total. Compare the table with the statement${removed.length ? ', or press Undo to put rows back' : ''}.`; }
  // A refund and its charge cancel out, so the totals agree even if their signs are swapped. A refund that leaves the account is the sign of it.
  if (v.kind === 'good' && !(r.looksLikeCard && !cardChoice)) {
    const own = x => x.amount * (cardSign || 1) * (cardChoice === 'positive' ? -1 : 1), says = x => x.description || '';
    const back = x => /refund|\breturn\b|revers|waive|rebate|adjustment|correct(ion|ed)|\bvoid(ed)?\b|\bcredit\b(?!\s+(card|union|interest))/i.test(says(x)) && !/payment|transfer|deposit|payroll|salary|received/i.test(says(x));
    const i = txns.findIndex(x => back(x) && own(x) < 0 && x.balance == null && txns.some(y => y !== x && y.balance == null && Math.abs(y.amount + x.amount) < 0.005 && !back(y) && !/deposit|payroll|salary|received|transfer from|interest|refund|credit/i.test(says(y))));
    if (i >= 0) { v.kind = 'bad'; v.text = `Check needed: row ${i + 1} reads like a refund but comes out as money leaving, and an equal row cancels it, so the two signs may be swapped. Compare both with the statement.`; }
  }
  if (flipped && v.kind !== 'good' && !/flipped/i.test(v.text)) v.text += r.liabilityHint ? ' Signs are flipped from the statement.' : ' Signs are flipped: press Flip signs again to undo.';
  return v;
}
