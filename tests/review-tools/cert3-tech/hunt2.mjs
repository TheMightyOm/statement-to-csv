import { page, run } from './lib.mjs';
const H = [[50, 'Date'], [110, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const R = (d, s, a, b) => [...(d ? [[50, d]] : []), [110, s], ...(a ? [[380, a, 'r']] : []), ...(b ? [[470, b, 'r']] : [])];
// H3b: beginning balance in amount column, ending row undated
run('H3b begin bal in amount col, undated ending row', [page([
  [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
  H, R('12/01', 'Beginning Balance', '1,000.00', null), R('12/03', 'POS GROCERY', '-50.00', '950.00'), R('12/05', 'PAYROLL', '200.00', '1,150.00'), R(null, 'Ending Balance', null, '1,150.00'),
])], [['2026-12-03', , -50], ['2026-12-05', , 200]]);
// H3c: "Previous balance" in amount col w/o date at top of table (credit union)
run('H3c previous balance in amount col, no date', [page([
  [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
  H, R(null, 'Previous Balance', '1,000.00', null), R('12/03', 'POS GROCERY', '-50.00', '950.00'), R('12/05', 'PAYROLL', '200.00', '1,150.00'),
])], [['2026-12-03', , -50], ['2026-12-05', , 200]]);
// H13: Chase-like detail, begin/end rows in balance col
run('H13 chase-like', [page([
  [[50, 'December 01, 2026 through December 31, 2026']],
  [[50, 'TRANSACTION DETAIL']], H, R(null, 'Beginning Balance', null, '$1,000.00'), R('12/03', 'Card Purchase 12/02 Grocery Mart', '-50.00', '950.00'), R('12/05', 'Payroll Direct Dep', '200.00', '1,150.00'), R(null, 'Ending Balance', null, '$1,150.00'),
])], [['2026-12-03', , -50], ['2026-12-05', , 200]]);
// H21: Rows before first printed balance unchecked: debit/credit columns, no opening found, daily balance, first day has two rows
{
  const H2 = [[50, 'Date'], [110, 'Description'], [330, 'Withdrawals', 'r'], [400, 'Deposits', 'r'], [470, 'Balance', 'r']];
  const R2 = (d, s, o, i, b) => [[50, d], [110, s], ...(o ? [[330, o, 'r']] : []), ...(i ? [[400, i, 'r']] : []), ...(b ? [[470, b, 'r']] : [])];
  run('H21 no opening; first-day rows never checked (amount typo not detectable)', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']],
    H2, R2('12/01', 'ATM WITHDRAWAL', '60.00', null, null), R2('12/01', 'MOBILE DEPOSIT', null, '25.00', '465.00'), R2('12/04', 'PAYROLL', null, '500.00', '965.00'),
  ])], [['2026-12-01', , -60], ['2026-12-01', , 25], ['2026-12-04', , 500]]);
}
// H22: wrapped description below row, tight pitch (font 8, row pitch 10, wrap 9)
run('H22 tight wraps', [page([
  [[50, 'Statement Period 12/01/2026 through 12/31/2026']], [[50, 'Beginning balance 100.00']], [[50, 'Ending balance 240.00']],
  H, R('12/02', 'ACH DEBIT CITY WATER', '-10.00', '90.00'), [[110, 'UTIL ID 778812']], R('12/03', 'DEPOSIT', '200.00', '290.00'), R('12/04', 'CARD PURCHASE', '-50.00', '240.00'), [[110, 'BLUE BOTTLE OAKLAND CA']],
], { lh: 9.5, h: 8 })], [['2026-12-02', 'ACH DEBIT CITY WATER UTIL ID 778812', -10], ['2026-12-03', 'DEPOSIT', 200], ['2026-12-04', 'CARD PURCHASE BLUE BOTTLE OAKLAND CA', -50]]);
// H23: description that begins with a date-like token in the description column ("12/02 Card purchase")
run('H23 posted date + txn date in desc', [page([
  [[50, 'Statement Period 12/01/2026 through 12/31/2026']], [[50, 'Beginning balance 100.00']], [[50, 'Ending balance 240.00']],
  H, R('12/03', '12/02 CARD PURCHASE', '-10.00', '90.00'), R('12/04', 'DEPOSIT', '200.00', '290.00'), R('12/05', '12/04 CARD PURCHASE', '-50.00', '240.00'),
])], [['2026-12-03', , -10], ['2026-12-04', , 200], ['2026-12-05', , -50]]);
// H24: transaction whose description contains "Opening balance" wording with an amount (e.g. "Opening deposit")
run('H24 "Starting balance bonus" txn', [page([
  [[50, 'Statement Period 12/01/2026 through 12/31/2026']], [[50, 'Beginning balance 100.00']], [[50, 'Ending balance 140.00']],
  H, R('12/02', 'NEW BALANCE TRANSFER FEE', '-10.00', '90.00'), R('12/04', 'START BALANCE BONUS', '50.00', '140.00'),
])], [['2026-12-02', , -10], ['2026-12-04', , 50]]);
// H25: no running balance, opening/closing printed; a deposit and a withdrawal of same size both mis-signed? (sections w/o sign, unknown section title "Checks")
{
  const H3 = [[50, 'Date'], [110, 'Description'], [470, 'Amount', 'r']];
  const R3 = (d, s, a) => [[50, d], [110, s], [470, a, 'r']];
  run('H25 sections: Deposits / Checks (unknown title)', [page([
    [[50, 'Statement Period 12/01/2026 through 12/31/2026']], [[50, 'Beginning balance 1,000.00']], [[50, 'Ending balance 1,100.00']],
    [[50, 'Deposits']], H3, R3('12/02', 'PAYROLL', '300.00'),
    [[50, 'Checks']], H3, R3('12/05', 'CHECK 1001', '200.00'),
  ])], [['2026-12-02', , 300], ['2026-12-05', , -200]]);
}
// H26: Multi-page: header repeated on page 2, rows continue; last row on page 2 undated (once-per-day) - check date carry
{
  const H2 = [[50, 'Date'], [110, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const R2 = (d, s, o, i, b) => [...(d ? [[50, d]] : []), [110, s], ...(o ? [[330, o, 'r']] : []), ...(i ? [[400, i, 'r']] : []), ...(b ? [[470, b, 'r']] : [])];
  run('H26 UK 2 pages, date carried', [
    page([[[50, 'Sort code 20-00-00   1 March 2026 to 31 March 2026']], [[50, 'Balance brought forward 500.00']], H2, R2('03 Mar', 'TESCO', '30.00', null, '470.00'), R2('09 Mar', 'COSTA', '3.00', null, null), [[110, 'BALANCE CARRIED FORWARD'], [470, '467.00', 'r']]]),
    page([H2, [[110, 'BALANCE BROUGHT FORWARD'], [470, '467.00', 'r']], R2(null, 'BOOTS', '7.00', null, '460.00'), R2('12 Mar', 'SALARY', null, '1,000.00', '1,460.00'), [[50, 'Balance carried forward 1,460.00']]]),
  ], [['2026-03-03', , -30], ['2026-03-09', , -3], ['2026-03-09', , -7], ['2026-03-12', , 1000]]);
}
