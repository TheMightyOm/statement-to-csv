import { page, run } from './lib.mjs';

// H1. Card statement, dates w/o year, no period line; only full date is "Member since March 2019" + a due date
{
  const H = [[50, 'Trans Date'], [110, 'Description'], [470, 'Amount', 'r']];
  const R = (d, s, a) => [[50, d], [110, s], [470, a, 'r']];
  run('H1 card, no period, member-since year', [page([
    [[50, 'NORTHSTAR REWARDS VISA']], [[50, 'Cardmember since March 2019']],
    [[50, 'Previous Balance $820.00']], [[50, 'New Balance $1,022.40']],
    H, R('11/28', 'SHELL OIL 5742', '45.10'), R('12/02', 'PAYMENT THANK YOU', '-500.00'), R('12/09', 'AMAZON MKTPL', '657.30'),
  ])], [['2026-11-28', , 45.1], ['2026-12-02', , -500], ['2026-12-09', , 657.3]]);
}
// H2. Same with a "Payment Due Date January 12, 2027" line only
{
  const H = [[50, 'Trans Date'], [110, 'Description'], [470, 'Amount', 'r']];
  const R = (d, s, a) => [[50, d], [110, s], [470, a, 'r']];
  run('H2 card, only due date full', [page([
    [[50, 'NORTHSTAR REWARDS VISA']], [[50, 'Payment Due Date January 12, 2027']],
    [[50, 'Previous Balance $820.00']], [[50, 'New Balance $1,022.40']],
    H, R('11/28', 'SHELL OIL 5742', '45.10'), R('12/02', 'PAYMENT THANK YOU', '-500.00'), R('12/09', 'AMAZON MKTPL', '657.30'),
  ])], [['2026-11-28', , 45.1], ['2026-12-02', , -500], ['2026-12-09', , 657.3]]);
}
// H3. Beginning balance row printed in the Amount column (in-table), with a running balance
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], ...(a ? [[380, a, 'r']] : []), ...(b ? [[470, b, 'r']] : [])];
  run('H3 beginning balance in amount column', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
    H, R('12/01', 'Beginning Balance', '1,000.00', null), R('12/03', 'POS GROCERY', '-50.00', '950.00'), R('12/05', 'PAYROLL', '200.00', '1,150.00'), R('12/31', 'Ending Balance', null, '1,150.00'),
  ])], [['2026-12-03', , -50], ['2026-12-05', , 200]]);
}
// H4. Running balance; no opening printed; first row sign ambiguous single column w/o signs, mixed? (first row unchecked)
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H4 no opening, first row is a 1,000.00 typo-read (balance check skips row 1)', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
    H, R('12/01', 'TRANSFER IN', '1,000.00', '1,250.00'), R('12/03', 'POS GROCERY', '-50.00', '1,200.00'), R('12/05', 'PAYROLL', '200.00', '1,400.00'),
  ])], [['2026-12-01', , 1000], ['2026-12-03', , -50], ['2026-12-05', , 200]]);
}
// H5. Pending note above the main table header
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H5 note mentioning pending directly above header', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']], [[50, 'Beginning balance $250.00']], [[50, 'Ending balance $400.00']],
    [[50, 'Transactions still pending on 12/31 are not included']],
    H, R('12/02', 'POS GROCERY', '-50.00', '200.00'), R('12/05', 'PAYROLL', '200.00', '400.00'),
  ])], [['2026-12-02', , -50], ['2026-12-05', , 200]]);
}
// H6. Same-amount sign swap that cancels (no balance col, only opening/closing) - inherent limit
// H7. "a16" removal: savings section without balance col whose only row mirrors a checking row
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  const H2 = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r']];
  run('H7 savings mirror row deleted', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
    [[50, 'CHECKING 4410']], H, R('12/02', 'POS GROCERY', '-50.00', '200.00'), R('12/05', 'TRANSFER TO SAVINGS', '-100.00', '100.00'),
    null, [[50, 'SAVINGS 9921']], H2, [[50, '12/05'], [110, 'TRANSFER FROM CHECKING'], [380, '100.00', 'r']],
  ])], [['2026-12-02', , -50], ['2026-12-05', , -100], ['2026-12-05', , 100]]);
}
// H8. DMY statement w/o UK words, all days <= 12, period in words
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H8 AU DMY all days<=12, period in words', [page([
    [[50, 'Statement period 1 March 2026 to 12 March 2026']], [[50, 'Opening balance 300.00']], [[50, 'Closing balance 1,170.00']],
    H, R('02/03/2026', 'EFTPOS COLES', '-30.00', '270.00'), R('05/03/2026', 'SALARY', '1,000.00', '1,270.00'), R('11/03/2026', 'BPAY TELSTRA', '-100.00', '1,170.00'),
  ])], [['2026-03-02', , -30], ['2026-03-05', , 1000], ['2026-03-11', , -100]]);
}
// H9. Same w/o period at all: should be flagged as ambiguous
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H9 AU DMY all days<=12, no period', [page([
    [[50, 'Opening balance 300.00']], [[50, 'Closing balance 1,170.00']],
    H, R('02/03/2026', 'EFTPOS COLES', '-30.00', '270.00'), R('05/03/2026', 'SALARY', '1,000.00', '1,270.00'), R('11/03/2026', 'BPAY TELSTRA', '-100.00', '1,170.00'),
  ])], [['2026-03-02', , -30], ['2026-03-05', , 1000], ['2026-03-11', , -100]]);
}
// H10. US MDY statement with a form revision code "Rev. 13.01.2024"-like footer? use a UK-looking footer line with dd/mm/yyyy (e.g. "Effective 15/01/2026 fees change") in a US statement
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H10 US MDY days<=12 + one DMY-looking footer date', [page([
    [[50, 'Beginning balance 300.00']], [[50, 'Ending balance 1,170.00']],
    H, R('03/02', 'POS GROCERY', '-30.00', '270.00'), R('03/05', 'PAYROLL', '1,000.00', '1,270.00'), R('03/11', 'ONLINE PMT', '-100.00', '1,170.00'),
    null, [[50, 'Form 7781 printed 23/02/2026']],
  ])], [['2026-03-02', , -30], ['2026-03-05', , 1000], ['2026-03-11', , -100]]);
}
// H11. Newest-first, no year, crossing New Year, no period text but a "Statement date" in words
{
  const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, a, b) => [[50, d], [110, s], [380, a, 'r'], [470, b, 'r']];
  run('H11 newest-first across new year', [page([
    [[50, 'Statement date: January 10, 2027']],
    H, R('Jan 08', 'PAYROLL', '1,000.00', '1,170.00'), R('Jan 02', 'ONLINE PMT', '-100.00', '170.00'), R('Dec 28', 'POS GROCERY', '-30.00', '270.00'), R('Dec 20', 'DEPOSIT', '100.00', '300.00'),
  ])], [['2027-01-08', , 1000], ['2027-01-02', , -100], ['2026-12-28', , -30], ['2026-12-20', , 100]]);
}
// H12. Two rows on same day, second row's description begins with "Total" and amount equals first row amount (UK once-per-day)
{
  const H = [[50, 'Date'], [110, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const R = (d, s, o, i, b) => [...(d ? [[50, d]] : []), [110, s], ...(o ? [[330, o, 'r']] : []), ...(i ? [[400, i, 'r']] : []), ...(b ? [[470, b, 'r']] : [])];
  run('H12 UK undated "Total Fitness" equal to previous amount, daily balance only', [page([
    [[50, 'Sort code 20-00-00   1 March 2026 to 31 March 2026']], [[50, 'Balance brought forward 500.00']], [[50, 'Balance carried forward 1,440.00']],
    H, R('03 Mar', 'TESCO STORES', '30.00', null, null), R(null, 'TOTAL FITNESS', '30.00', null, '440.00'), R('05 Mar', 'SALARY', null, '1,000.00', '1,440.00'),
  ])], [['2026-03-03', , -30], ['2026-03-03', , -30], ['2026-03-05', , 1000]]);
}
