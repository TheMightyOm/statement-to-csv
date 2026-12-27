// Independent technical review 2: hand-placed synthetic inputs fed to parseStatement.
// Each case prints what came out and classifies it: OK / VISIBLE (a check flags it) / SILENT (wrong, nothing flags it).
import { parseStatement, checkBalances, toCSV } from '../../src/parse.js';
const CW = 5;
function page(lines, startY = 760, lh = 14) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= lh; continue; }
    for (const [x, text, align, dy = 0] of line) {
      const w = text.length * CW;
      items.push({ str: text, x: align === 'r' ? x - w : x, y: y + dy, w, h: 10 });
    }
    y -= lh;
  }
  return { items };
}
const show = (name, r, expect) => {
  const c = r.kind === 'statement' ? checkBalances(r.txns, r.opening, r.closing, r.newestFirst) : null;
  const got = r.kind === 'statement' ? r.txns.map(t => [t.date, t.description, t.amount, t.balance]) : [];
  let wrong = [];
  if (expect) {
    if (got.length !== expect.length) wrong.push(`rows ${got.length} vs ${expect.length}`);
    expect.forEach((e, i) => { const g = got[i]; if (!g) return; for (const k of [0, 2]) if (e[k] !== undefined && g[k] !== e[k]) wrong.push(`row${i} ${k === 0 ? 'date' : 'amt'} ${g[k]} vs ${e[k]}`); if (e[1] !== undefined && g[1] !== e[1]) wrong.push(`row${i} desc "${g[1]}" vs "${e[1]}"`); });
  }
  const flagged = c && (c.mismatches.length > 0 || c.totalCheck === false);
  const warned = r.unread?.length || r.dateOrderGuessed;
  const cls = !wrong.length ? 'OK' : flagged ? 'VISIBLE' : warned ? 'WARNED' : 'SILENT';
  console.log(`\n=== ${name}: ${cls}`);
  console.log(' kind', r.kind, 'open', r.opening, 'close', r.closing, 'order', r.dateOrder, 'guessed', r.dateOrderGuessed, 'year', JSON.stringify(r.year), 'unread', (r.unread || []).length);
  if (c) console.log(' check', JSON.stringify({ hasBalance: c.hasBalance, checked: c.checked, mism: c.mismatches, sum: c.sum, total: c.totalCheck }));
  for (const g of got) console.log('  ', JSON.stringify(g));
  if (wrong.length) console.log(' WRONG:', wrong.join('; '));
  if (r.unread?.length) console.log(' unread:', r.unread.map(u => u.text).join(' | '));
};
const HDR = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
const row = (d, desc, amt, bal) => [[50, d], [120, desc], [380, amt, 'r'], ...(bal != null ? [[470, bal, 'r']] : [])];

// 1. Left-aligned Debit/Credit headers over right-aligned amounts, no balance column, opening/closing printed
{
  const H = [[50, 'Date'], [120, 'Description'], [300, 'Debit'], [380, 'Credit']];
  const r2 = (d, desc, deb, cred) => [[50, d], [120, desc], ...(deb ? [[370, deb, 'r']] : []), ...(cred ? [[450, cred, 'r']] : [])];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    [[50, 'Opening balance 1,000.00']], [[50, 'Closing balance 1,083.00']],
    H,
    r2('03/02', 'Coffee', '5.00', null), r2('03/03', 'Payroll', null, '100.00'), r2('03/04', 'Parking', '2.00', null), r2('03/05', 'Rent share', '10.00', null),
  ])]);
  show('1 left-aligned debit/credit headers, small amounts', r, [['2026-03-02', , -5], ['2026-03-03', , 100], ['2026-03-04', , -2], ['2026-03-05', , -10]]);
}
// 1b. same but no opening/closing printed (many card/fintech exports)
{
  const H = [[50, 'Date'], [120, 'Description'], [300, 'Debit'], [380, 'Credit']];
  const r2 = (d, desc, deb, cred) => [[50, d], [120, desc], ...(deb ? [[370, deb, 'r']] : []), ...(cred ? [[450, cred, 'r']] : [])];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    H,
    r2('03/02', 'Coffee', '5.00', null), r2('03/03', 'Payroll', null, '100.00'), r2('03/04', 'Parking', '2.00', null), r2('03/05', 'Rent share', '1,210.00', null),
  ])]);
  show('1b left-aligned debit/credit, no balances anywhere', r, [['2026-03-02', , -5], ['2026-03-03', , 100], ['2026-03-04', , -2], ['2026-03-05', , -1210]]);
}
// 2. UK once-per-day dates with a TOTAL fuel station row (no date on that row)
{
  const H = [[50, 'Date'], [120, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
  const r3 = (d, desc, out, inn, bal) => [...(d ? [[50, d]] : []), [120, desc], ...(out ? [[330, out, 'r']] : []), ...(inn ? [[400, inn, 'r']] : []), ...(bal ? [[470, bal, 'r']] : [])];
  const r = parseStatement([page([
    [[50, 'Sort code 20-00-00   Statement 1 March 2026 to 31 March 2026']],
    [[50, 'Balance brought forward 500.00']],
    H,
    r3('03 Mar 26', 'TESCO STORES', '20.00', null, null),
    r3(null, 'TOTAL SERVICE STN', '45.00', null, null),
    r3(null, 'COSTA', '3.00', null, '432.00'),
    r3('05 Mar 26', 'SALARY', null, '1,000.00', '1,432.00'),
    [[50, 'Balance carried forward 1,432.00']],
  ])]);
  show('2 UK undated TOTAL fuel row', r, [['2026-03-03', , -20], ['2026-03-03', 'TOTAL SERVICE STN', -45], ['2026-03-03', , -3], ['2026-03-05', , 1000]]);
}
// 2b. same, no balance column, a credit card that prints dates on all rows but merchant is "Total Wine" with a date - should be fine
{
  const r = parseStatement([page([
    [[50, 'Statement closing date 03/31/2026']],
    [[50, 'Previous balance $100.00']], [[50, 'New balance $172.00']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    [[50, '03/02'], [120, 'TOTAL WINE & MORE'], [380, '42.00', 'r']],
    [[50, '03/09'], [120, 'TOTAL FEES WAIVED REFUND'], [380, '30.00', 'r']],
  ])]);
  show('2b card dated "TOTAL ..." merchants', r, [['2026-03-02', , 42], ['2026-03-09', , 30]]);
}
// 3. Space as thousands separator in amount column ("1 234.56")
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    HDR.slice(0, 3),
    row('03/02', 'Rent', '-1 200.00'), row('03/03', 'Salary', '2 500.00'), row('03/16', 'Food', '-30.00'),
  ])]);
  show('3 space thousands, no balance', r, [['2026-03-02', , -1200], ['2026-03-03', , 2500], ['2026-03-16', , -30]]);
}
// 4. Browser-printed web activity page: header line with print timestamp, Mon dd dates, no year, printed months later
{
  const r = parseStatement([page([
    [[20, '12/27/26, 10:31 AM'], [250, 'Bank Statement - Account Activity']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']],
    row('Jan 05', 'Coffee', '-4.00', '996.00'), row('Jan 09', 'Salary', '100.00', '1,096.00'), row('Jan 20', 'Gas', '-40.00', '1,056.00'),
  ])]);
  show('4 printed-later web page, Mon dd without year', r, [['2026-01-05', , -4], ['2026-01-09', , 100], ['2026-01-20', , -40]]);
}
// 5. US statement, all transaction days <= 12, numeric dates, but a full date in the header with day>12 votes MDY
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 through 03/12/2026']],
    HDR, row('03/02', 'A', '-1.00', '99.00'), row('03/05', 'B', '-1.00', '98.00'), row('03/11', 'C', '-1.00', '97.00'),
  ])]);
  show('5 short period, days<=12', r, [['2026-03-02'], ['2026-03-05'], ['2026-03-11']]);
}
// 6. UK statement, numeric DD/MM dates all <=12, header has "Account number 12345678" and phone number, no £ sign, no sort code text
{
  const r = parseStatement([page([
    [[50, 'Your statement 01/03/2026 to 31/03/2026']],
    HDR, row('02/03', 'Tesco', '-10.00', '90.00'), row('05/03', 'Pay', '100.00', '190.00'), row('11/03', 'Boots', '-5.00', '185.00'),
  ])]);
  show('6 UK numeric dates <=12 with DMY period line', r, [['2026-03-02'], ['2026-03-05'], ['2026-03-11']]);
}
// 6b. UK statement without any full date (period in words), dd/mm <=12, mentions "Ltd" not plc/sort code/£
{
  const r = parseStatement([page([
    [[50, 'Northshire Bank Ltd    Statement period 1 March 2026 to 31 March 2026']],
    HDR, row('02/03', 'Tesco', '-10.00', '90.00'), row('05/03', 'Pay', '100.00', '190.00'), row('11/03', 'Boots', '-5.00', '185.00'),
  ])]);
  show('6b UK dd/mm <=12, period in words', r, [['2026-03-02'], ['2026-03-05'], ['2026-03-11']]);
}
// 7. Balance column with "CR"/"DR" suffix on balance, overdrawn mid-statement, single signed amount column
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    [[50, 'Opening balance 50.00 CR']],
    HDR, row('03/02', 'Rent', '-100.00', '50.00 DR'), row('03/03', 'Pay', '200.00', '150.00 CR'),
  ])]);
  show('7 CR/DR balance suffix, overdrawn', r, [['2026-03-02', , -100, -50], ['2026-03-03', , 200, 150]]);
}
// 8. Amount with currency code column (Amount | Currency), multi-currency fintech export
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    [[50, 'Date'], [120, 'Description'], [330, 'Amount', 'r'], [400, 'Fee', 'r'], [470, 'Balance', 'r']],
    [[50, '03/02'], [120, 'Card payment'], [330, '-20.00', 'r'], [400, '-0.50', 'r'], [470, '79.50', 'r']],
    [[50, '03/03'], [120, 'Top up'], [330, '50.00', 'r'], [400, '0.00', 'r'], [470, '129.50', 'r']],
  ])]);
  show('8 extra Fee column (not a known role)', r, [['2026-03-02', , -20.5], ['2026-03-03', , 50]]);
}
// 9. Card statement: "Payments and credits" and "Purchases" sections, positive amounts, no balance column, only Previous/New balance
{
  const r = parseStatement([page([
    [[50, 'Statement closing date March 31, 2026']],
    [[50, 'Previous Balance'], [200, '$500.00']], [[50, 'New Balance'], [200, '$560.00']],
    [[50, 'Payments and Credits']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    [[50, '03/05'], [120, 'PAYMENT THANK YOU'], [380, '200.00', 'r']],
    [[50, 'Purchases']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    [[50, '03/07'], [120, 'GROCERY'], [380, '160.00', 'r']],
    [[50, '03/09'], [120, 'FUEL'], [380, '100.00', 'r']],
  ])]);
  show('9 card sections all positive', r, [['2026-03-05', , -200], ['2026-03-07', , 160], ['2026-03-09', , 100]]);
}
// 10. Debit/credit columns where a refund appears in the debit column as a negative ("-5.00" in Withdrawals)
{
  const H = [[50, 'Date'], [120, 'Description'], [330, 'Withdrawals', 'r'], [400, 'Deposits', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Beginning balance 100.00']],
    H,
    [[50, '03/02'], [120, 'Shop'], [330, '20.00', 'r'], [470, '80.00', 'r']],
    [[50, '03/03'], [120, 'Shop reversal'], [330, '-20.00', 'r'], [470, '100.00', 'r']],
  ])]);
  show('10 negative in withdrawals column (reversal)', r, [['2026-03-02', , -20], ['2026-03-03', , 20]]);
}
// 11. Two transactions on one visual line? no. Instead: description containing an amount-like token right next to amount column
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']], [[50, 'Closing balance 50.00']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    [[50, '03/02'], [120, 'HOTEL PARIS EUR'], [320, '45.00', 'r'], [380, '-50.00', 'r']],
  ])]);
  show('11 foreign amount printed in the description area near the amount column', r, [['2026-03-02', , -50]]);
}
// 12. Newest-first with no balance column but opening/closing present
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']], [[50, 'Closing balance 150.00']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    row('03/20', 'C', '-50.00'), row('03/10', 'B', '200.00'), row('03/02', 'A', '-100.00'),
  ])]);
  show('12 newest-first no balance', r, [['2026-03-20', , -50], ['2026-03-10', , 200], ['2026-03-02', , -100]]);
}
// 13. Period line with "Payment due date" on same line as statement period (EXCL kills the whole line)
{
  const r = parseStatement([page([
    [[50, 'Statement period 12/15/2025 - 01/14/2026'], [300, 'Payment due date 02/08/2026']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    row('12/20', 'Gift', '40.00'), row('01/05', 'Fuel', '30.00'),
  ])]);
  show('13 period and due date on one line', r, [['2025-12-20'], ['2026-01-05']]);
}
// 14. Balance only (no amount columns visible) row like "Interest rate change" with date and balance - ignored? 
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']],
    HDR, row('03/02', 'A', '-10.00', '90.00'), [[50, '03/03'], [120, 'Rate change notice'], [470, '90.00', 'r']], row('03/04', 'B', '-10.00', '80.00'),
  ])]);
  show('14 dated balance-only line', r, [['2026-03-02', , -10], ['2026-03-04', , -10]]);
}
// 15. Amount with trailing "*" footnote marker
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']],
    HDR, row('03/02', 'A', '-10.00*', '90.00'), row('03/04', 'B', '-10.00', '80.00'),
  ])]);
  show('15 amount with footnote star', r, [['2026-03-02', , -10], ['2026-03-04', , -10]]);
}
// 16. Description starting with '-' or '+' (CSV guard), and '@' handles
{
  const csv = toCSV([{ date: '2026-03-02', description: '-ATM fee', amount: -2, balance: null }, { date: '2026-03-02', description: '@home', amount: -2, balance: null }, { date: '2026-03-02', description: ' =1+1', amount: -2, balance: null }, { date: '2026-03-02', description: '\uFF1D1+1', amount: -2, balance: null }]);
  console.log('\n=== 16 CSV guard\n' + csv);
}
// 17. Daily-balance pitfalls: a running balance column where the balance is printed only on the last row of the day,
// and a row in the middle of the day has its sign wrong (debit printed in credit column) but a compensating error elsewhere same day.
// (Can two errors cancel? e.g. two rows swapped between debit/credit with equal amounts) 
{
  const H = [[50, 'Date'], [120, 'Description'], [330, 'Debits', 'r'], [400, 'Credits', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Beginning balance 100.00']],
    H,
    [[50, '03/02'], [120, 'Refund A'], [400, '10.00', 'r']],
    [[50, '03/02'], [120, 'Purchase B'], [330, '10.00', 'r'], [470, '100.00', 'r']],
  ])]);
  show('17 equal debit+credit same day (control)', r, [['2026-03-02', , 10], ['2026-03-02', , -10]]);
}
// 18. Header with "Money out" "Money in" but amounts right-aligned well to the right of header text (centre far)
{
  const H = [[50, 'Date'], [120, 'Description'], [300, 'Money out'], [360, 'Money in'], [430, 'Balance']];
  const r = parseStatement([page([
    [[50, 'Statement 1 March 2026 to 31 March 2026']], [[50, 'Opening balance 100.00']], [[50, 'Closing balance 98.00']],
    H,
    [[50, '02 Mar'], [120, 'Shop'], [355, '1.00', 'r'], [480, '99.00', 'r']],
    [[50, '03 Mar'], [120, 'Shop'], [355, '1.00', 'r'], [480, '98.00', 'r']],
  ])]);
  show('18 left-aligned headers, numbers right-aligned beyond', r, [['2026-03-02', , -1], ['2026-03-03', , -1]]);
}
// 19. Description wraps onto a line that starts with a number like "1234 MAIN ST" or a date-like "12/05 PURCHASE"
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']],
    HDR, row('03/02', 'POS PURCHASE', '-10.00', '90.00'), [[120, '03/01 SHELL OIL 1234']], row('03/04', 'B', '-10.00', '80.00'),
  ])]);
  show('19 wrap line beginning with a date (card auth date)', r, [['2026-03-02', 'POS PURCHASE 03/01 SHELL OIL 1234', -10], ['2026-03-04', , -10]]);
}
// 20. Same as 19 but continuation in date column position (some banks print "Card 03/01" under date)
// 21. Balances with no opening found: first row's balance seeds; if first row's amount sign is wrong it's not checked
{
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']],
    HDR, row('03/02', 'Wrong sign first row', '10.00', '90.00'), row('03/04', 'B', '-10.00', '80.00'), row('03/05', 'C', '-10.00', '70.00'),
  ])]);
  show('21 no opening, first row sign error unverifiable', r, [['2026-03-02', , -10], ['2026-03-04', , -10], ['2026-03-05', , -10]]);
}
