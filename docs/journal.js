// Plain-text accounting output: hledger journal and Beancount.
// Amounts arrive signed from the account's point of view: money out (or a card charge) negative, money in positive.
const CONTROL = /[\u0000-\u001f\u007f]+/g;
const clean = s => String(s ?? '').replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
const cents = v => (Math.round(v * 100) / 100 || 0).toFixed(2); // "|| 0" turns -0 into 0
export const currencyCode = s => { const c = clean(s).toUpperCase(); return /^[A-Z]{3}$/.test(c) ? c : null; };

const NAMES = {
  hledger: { bank: 'assets:bank', card: 'liabilities:card', out: 'expenses:unknown', in: 'income:unknown', pay: 'assets:transfers' },
  beancount: { bank: 'Assets:Bank', card: 'Liabilities:Card', out: 'Expenses:Unknown', in: 'Income:Unknown', pay: 'Assets:Transfers' },
};

// On a card, money in is a payment (a transfer from the bank) or a refund (a smaller expense), never income.
function otherSide(t, n, card, isPayment) {
  if (t.amount < 0) return n.out;
  if (!card) return n.in;
  return isPayment(t.description || '') ? n.pay : n.out;
}

export function toJournal(txns, { format, currency, card = false, opening = null, closing = null, verified = false, isPayment = () => false }) {
  const n = NAMES[format], cur = currencyCode(currency);
  if (!n) throw new Error('unknown journal format: ' + format);
  if (!cur) throw new Error('currency must be a three-letter code');
  const own = card ? n.card : n.bank;
  const rows = txns.map((t, i) => [t, i]).sort((a, b) => (a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1])).map(r => r[0]);
  const used = [...new Set([own, ...rows.map(t => otherSide(t, n, card, isPayment))])];
  const out = ['; Made by Statement to CSV from a PDF statement. Rename the accounts below to match your own.'];
  if (!verified) out.push('; The amounts were NOT verified against the statement balances. Check them before importing.');
  // Balances are comments, not assertions: an assertion fails unless every earlier statement is already in the journal.
  if (opening != null) out.push(`; Opening balance printed on the statement: ${cents(opening)} ${cur}`);
  if (closing != null) out.push(`; Closing balance printed on the statement: ${cents(closing)} ${cur}`);
  if (format === 'beancount' && rows.length) {
    out.push('; Beancount needs each account opened once. If yours are not open yet, add:');
    for (const a of used) out.push(`; ${rows[0].date} open ${a}`);
  }
  out.push('');
  for (const t of rows) {
    const desc = clean(t.description) || 'No description', ref = clean(t.ref), other = otherSide(t, n, card, isPayment);
    if (format === 'hledger') {
      // In hledger ";" starts a comment, "|" splits payee from note, and a leading "(" would be read as a code.
      const code = ref.replace(/[();]/g, '');
      const d = desc.replace(/;/g, ',').replace(/\|/g, '/');
      out.push(`${t.date} * ${code ? `(${code}) ` : ''}${code ? d : d.replace(/^\(/, '[')}`);
    } else {
      const q = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
      out.push(`${t.date} * ${q(desc)}`);
      if (ref) out.push(`  ref: ${q(ref)}`);
    }
    const ind = format === 'hledger' ? '    ' : '  ';
    out.push(`${ind}${own}  ${cents(t.amount)} ${cur}`, `${ind}${other}`, '');
  }
  return out.join('\n');
}
