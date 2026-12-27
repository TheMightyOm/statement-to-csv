// cert5-tech hand-placed edge cases fed straight to parseStatement. Prints classification per case.
import { parseStatement, toCSV } from '../../src/parse.js';
import { page } from './lib.mjs';
import { emulate, compare } from './run.mjs';
const cases = [];
const add = (name, pages, truth, note) => cases.push({ name, pages, truth, note });
const B = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const C = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];

// H1 opening not printed, closing printed; the last two rows carry no balance (balance printed once a day, last day's line missing it).
add('H1-no-opening-trailing-unbalanced', [page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Closing balance 1,450.00']], B,
  [[50, '11/03'], [120, 'Payroll'], [380, '1,000.00', 'r'], [470, '1,500.00', 'r']], [[50, '11/10'], [120, 'Grocer'], [380, '-100.00', 'r'], [470, '1,400.00', 'r']],
  [[50, '11/28'], [120, 'Refund ABC'], [380, '75.00', 'r']], [[50, '11/29'], [120, 'Fee'], [380, '-25.00', 'r']]])],
  { rows: [{ date: '2026-11-03', amount: 1000 }, { date: '2026-11-10', amount: -100 }, { date: '2026-11-28', amount: 75 }, { date: '2026-11-29', amount: -25 }] },
  'truth here is consistent; the variant H1b mis-signs row 3 to see whether it is caught');
add('H1b-no-opening-trailing-unbalanced-wrong-sign', [page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Closing balance 1,450.00']], B,
  [[50, '11/03'], [120, 'Payroll'], [380, '1,000.00', 'r'], [470, '1,500.00', 'r']], [[50, '11/10'], [120, 'Grocer'], [380, '-100.00', 'r'], [470, '1,400.00', 'r']],
  [[50, '11/28'], [120, 'Refund ABC'], [380, '-75.00', 'r']], [[50, '11/29'], [120, 'Fee'], [380, '-25.00', 'r']]])],
  { rows: [{ date: '2026-11-03', amount: 1000 }, { date: '2026-11-10', amount: -100 }, { date: '2026-11-28', amount: 75 }, { date: '2026-11-29', amount: -25 }] },
  'statement text itself has the wrong sign on row 3 (as a PDF extraction slip would); closing 1,450 disagrees with 1,400-75-25=1,300');

// H2 card in credit: previous balance printed as "50.00 CR".
add('H2-card-previous-balance-cr', [page([[[50, 'Visa Card statement']], [[50, 'Statement period Nov 15, 2026 - Dec 14, 2026']], [[50, 'Previous balance 50.00 CR']], [[50, 'New balance 120.00']], [[50, 'Minimum payment due 25.00']], C,
  [[50, '11/20'], [120, 'Shop'], [380, '100.00', 'r']], [[50, '12/02'], [120, 'Cafe'], [380, '70.00', 'r']]])],
  { card: true, rows: [{ date: '2026-11-20', amount: -100 }, { date: '2026-12-02', amount: -70 }] });
// H2b card ends in credit: new balance "200.00 CR" after an overpayment.
add('H2b-card-new-balance-cr', [page([[[50, 'Mastercard statement']], [[50, 'Statement period Nov 15, 2026 - Dec 14, 2026']], [[50, 'Previous balance 100.00']], [[50, 'New balance 200.00 CR']], [[50, 'Credit limit 2,000.00']], C,
  [[50, '11/20'], [120, 'PAYMENT THANK YOU'], [380, '-350.00', 'r']], [[50, '12/02'], [120, 'Cafe'], [380, '50.00', 'r']]])],
  { card: true, rows: [{ date: '2026-11-20', amount: 350 }, { date: '2026-12-02', amount: -50 }] });

// H3 date and description in one text run, description starts with digits, no statement period printed anywhere.
add('H3-merged-date-digit-desc-no-period', [page([[[50, 'Opening balance 500.00']], [[50, 'Closing balance 380.05']], [[50, 'Date'], [130, 'Details'], [380, 'Debit', 'r'], [450, 'Credit', 'r'], [530, 'Balance', 'r']],
  [[50, '03 Nov 24 HOUR FITNESS'], [380, '59.95', 'r'], [530, '440.05', 'r']], [[50, '09 Nov COLES 0712'], [380, '60.00', 'r'], [530, '380.05', 'r']]], 760)],
  { rows: [{ date: '2026-11-03', amount: -59.95 }, { date: '2026-11-09', amount: -60 }] }, 'year 2026 expected from the statement; no year printed except none');

// H4 undated interest line directly under a new section header on a card.
add('H4-card-interest-first-row-after-header', [page([[[50, 'Credit card statement']], [[50, 'Statement period Nov 15, 2026 - Dec 14, 2026']], [[50, 'Previous balance 0.00']], [[50, 'New balance 112.34']], C,
  [[50, '11/20'], [120, 'Shop'], [380, '100.00', 'r']], [[50, 'Interest charged']], C, [[120, 'Interest charge on purchases'], [380, '12.34', 'r']]])],
  { card: true, rows: [{ date: '2026-11-20', amount: -100 }, { date: '2026-12-14', amount: -12.34 }] });

// H5 summary values line after the table with small integer counts under a reference column.
add('H5-summary-counts-under-ref-column', [page([[[50, 'Statement From : 01/10/2026 To : 31/10/2026']], [[50, 'Date'], [110, 'Narration'], [300, 'Chq./Ref.No.'], [420, 'Withdrawal', 'r'], [500, 'Deposit', 'r'], [580, 'Balance', 'r']],
  [[50, '01/10/26'], [110, 'UPI-SHOP'], [300, '0000427401234567'], [420, '456.00', 'r'], [580, '9,544.00', 'r']], [[50, '05/10/26'], [110, 'NEFT CR-SALARY'], [300, '0000427401234568'], [500, '1,000.00', 'r'], [580, '10,544.00', 'r']],
  [[50, 'STATEMENT SUMMARY :-']], [[50, 'Opening Balance'], [200, 'Dr Count'], [300, 'Cr Count'], [380, 'Debits'], [460, 'Credits'], [540, 'Closing Bal']],
  [[50, '10,000.00'], [200, '1'], [300, '1'], [420, '456.00', 'r'], [500, '1,000.00', 'r'], [580, '10,544.00', 'r']]])],
  { rows: [{ date: '2026-10-01', amount: -456 }, { date: '2026-10-05', amount: 1000 }] });

// H6 CSV injection in descriptions.
add('H6-csv-injection', [page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Opening balance 100.00']], [[50, 'Closing balance 70.00']], B,
  [[50, '11/03'], [120, '=HYPERLINK("http://x.test","click")'], [380, '-10.00', 'r'], [470, '90.00', 'r']], [[50, '11/04'], [120, '@SUM(A1:A9)'], [380, '-10.00', 'r'], [470, '80.00', 'r']],
  [[50, '11/05'], [120, '+cmd|\' /C calc\'!A0'], [380, '-10.00', 'r'], [470, '70.00', 'r']]])],
  { rows: [{ date: '2026-11-03', amount: -10 }, { date: '2026-11-04', amount: -10 }, { date: '2026-11-05', amount: -10 }] });

// H7 two rows swapped in sign that cancel: deposit 50 read as -50 and withdrawal 50 read as +50, no running balance.
add('H7-no-balance-compensating', [page([[[50, 'Statement period Nov 1, 2026 - Nov 30, 2026']], [[50, 'Opening balance 100.00']], [[50, 'Closing balance 100.00']], [[50, 'Date'], [120, 'Description'], [380, 'Withdrawals', 'r'], [470, 'Deposits', 'r']],
  [[50, '11/03'], [120, 'Refund'], [470, '50.00', 'r']], [[50, '11/04'], [120, 'Shop'], [380, '50.00', 'r']]])],
  { rows: [{ date: '2026-11-03', amount: 50 }, { date: '2026-11-04', amount: -50 }] }, 'control: should PASS');

// H8 UK interim statement, numeric DD/MM, no £ and no sort code, all days <= 12.
add('H8-interim-ddmm-all-small', [page([[[50, 'Interim statement']], [[50, 'Opening balance 500.00']], [[50, 'Closing balance 400.00']], B,
  [[50, '03/11'], [120, 'Shop'], [380, '-50.00', 'r'], [470, '450.00', 'r']], [[50, '05/11'], [120, 'Cafe'], [380, '-50.00', 'r'], [470, '400.00', 'r']]])],
  { rows: [{ date: '2026-11-03', amount: -50 }, { date: '2026-11-05', amount: -50 }] }, 'truth is UK day/month; expect a date-order warning, not silence');

for (const c of cases) {
  const res = parseStatement(c.pages);
  const em = emulate(res);
  if (em.kind !== 'statement') { console.log('MISSING', c.name, res.kind); continue; }
  const errs = compare(em.out, c.truth);
  if (c.truth.card && !em.card) errs.push('not detected as card');
  const good = em.verdict.kind === 'good', quiet = !em.warnings.length;
  const cls = errs.length ? (good && quiet ? 'SILENT' : 'VISIBLE') : em.verdict.kind === 'bad' ? 'FALSE-ALARM' : good ? (quiet ? 'PASS' : 'PASS (warn)') : 'PASS-UNVERIFIED';
  console.log(cls.padEnd(16), c.name, '|', em.verdict.text, em.warnings.length ? '| warn: ' + em.warnings.join(', ') : '');
  if (errs.length) console.log('    ' + errs.join('\n    '));
  if (process.argv.includes('-v') || c.name.startsWith('H6')) { for (const t of em.out) console.log('     ', t.date, t.amount, t.balance, JSON.stringify(t.description)); console.log('     opening', res.opening, 'closing', res.closing); }
  if (c.name.startsWith('H6')) console.log(toCSV(em.out, 'standard') + toCSV(em.out, 'xero') + toCSV(em.out, 'quickbooks'));
}
