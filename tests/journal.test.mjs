import assert from 'assert';
import { toJournal, currencyCode } from '../src/journal.js';
const T = [
  { date: '2026-11-05', description: 'PAYROLL; ACME | "West"', amount: 1500, ref: '' },
  { date: '2026-11-03', description: '(POS) COFFEE\\SHOP', amount: -4.5, ref: '' },
  { date: '2026-11-05', description: 'Check', amount: -20, ref: '1041' },
];
const h = toJournal(T, { format: 'hledger', currency: 'usd', opening: 100, closing: 1575.5, verified: true });
assert(h.includes('2026-11-03 * [POS) COFFEE\\SHOP\n    assets:bank  -4.50 USD\n    expenses:unknown\n'));
assert(h.includes('2026-11-05 * PAYROLL, ACME / "West"\n    assets:bank  1500.00 USD\n    income:unknown\n'));
assert(h.includes('2026-11-05 * (1041) Check\n'));
assert(h.indexOf('COFFEE') < h.indexOf('PAYROLL') && h.indexOf('PAYROLL') < h.indexOf('Check\n'), 'sorted by date, order kept within a day');
assert(!h.includes('NOT verified') && h.includes('Closing balance printed on the statement: 1575.50 USD'));
const b = toJournal(T, { format: 'beancount', currency: 'GBP' });
assert(b.includes('2026-11-05 * "PAYROLL; ACME | \\"West\\""\n  Assets:Bank  1500.00 GBP\n  Income:Unknown\n'));
assert(b.includes('"(POS) COFFEE\\\\SHOP"') && b.includes('  ref: "1041"'));
assert(b.includes('NOT verified') && b.includes('; 2026-11-03 open Assets:Bank'));
const c = toJournal([{ date: '2026-11-01', description: 'PAYMENT THANK YOU', amount: 50 }, { date: '2026-11-02', description: 'REFUND', amount: 9 }, { date: '2026-11-02', description: 'SHOP', amount: -30 }],
  { format: 'beancount', currency: 'USD', card: true, isPayment: d => /payment/i.test(d) });
assert(c.includes('Liabilities:Card  50.00 USD\n  Assets:Transfers') && c.includes('Liabilities:Card  9.00 USD\n  Expenses:Unknown') && !/Income/.test(c), 'card money in is never income');
assert(toJournal([{ date: '2026-11-01', description: 'a\nb\u0000', amount: -0 }], { format: 'hledger', currency: 'USD' }).includes('* a b\n    assets:bank  0.00 USD'));
assert.equal(currencyCode(' eur '), 'EUR'); assert.equal(currencyCode('$'), null);
assert.throws(() => toJournal(T, { format: 'hledger', currency: '' }));
console.log('journal: all passed');
