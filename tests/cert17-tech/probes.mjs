// Certifier-17 probes: hand-placed text items, as pdf.js would give them (y grows upwards).
// Each probe: { id, kind: 'bank'|'card'|'loan', pages, expect: [[isoDate, amount], ...] } where
// amount is what the exported CSV should hold after following the page's own flow:
// bank: money in +, money out -; card (answering "negative"): charges -, payments/credits +;
// loan / line of credit: advances, interest, fees -, payments + (bank-feed convention).
const SZ = 9;
const W = s => s.length * SZ * 0.5;
const L = (x, s) => ({ x, s });
const R = (xr, s) => ({ x: xr - W(s), s });
function pg(rows, top = 770, pitch = 13) {
  const items = []; let y = top;
  for (const r of rows) {
    if (typeof r === 'number') { y -= r; continue; }
    for (const c of r) if (c) items.push({ str: c.s, x: c.x, y, w: W(c.s), h: SZ });
    y -= pitch;
  }
  return { items };
}
const one = s => [L(40, s)];
// date | desc | amount (right edge 560)
const r3 = (d, desc, a) => [d ? L(40, d) : null, L(100, desc), R(560, a)];

export const probes = [];

// 1. PNC-style sectioned checking, all positive amounts, sub-section headings with varied wording.
probes.push({ id: 'P01-us-sections-deductions-wording', kind: 'bank', pages: [pg([
  one('Virtual Wallet Spend Statement'), one('For the period 11/01/2026 to 11/30/2026'), one('Primary account number: XX-XXXX-1234'), 6,
  one('Balance Summary'),
  [L(40, 'Beginning balance'), L(160, 'Deposits and other additions'), L(320, 'Checks and other deductions'), L(480, 'Ending balance')],
  [R(110, '2,104.55'), R(280, '3,250.00'), R(440, '1,987.31'), R(560, '3,367.24')], 6,
  one('Activity Detail'), one('Deposits and Other Additions'),
  [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('11/05', 'Direct Deposit - Acme Payroll', '1,625.00'), r3('11/19', 'Direct Deposit - Acme Payroll', '1,625.00'),
  one('There were 2 Deposits and Other Additions totaling $3,250.00'), 6,
  one('Checks and Other Deductions'), one('Banking/Debit Card Withdrawals and Purchases'),
  [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('11/03', 'POS Purchase Giant Eagle #45', '84.12'), r3('11/10', 'ATM Withdrawal 5th Ave', '100.00'), r3('11/22', 'POS Purchase Shell Oil 57441', '46.19'),
  one('Online and Electronic Banking Deductions'),
  [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('11/06', 'Web Pmt - Verizon Wireless', '112.40'), r3('11/15', 'ACH Debit Comcast Cable', '89.99'), r3('11/28', 'Online Transfer To Savings 0099', '1,500.00'),
  one('Other Deductions'),
  [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('11/30', 'Service Charge Period Ending 11/30', '54.61'),
])], expect: [['2026-11-05', 1625], ['2026-11-19', 1625], ['2026-11-03', -84.12], ['2026-11-10', -100], ['2026-11-22', -46.19], ['2026-11-06', -112.40], ['2026-11-15', -89.99], ['2026-11-28', -1500], ['2026-11-30', -54.61]] });

// 2. Credit union share draft, trailing minus, begin/end rows inside the table, 2-digit-year period "thru".
probes.push({ id: 'P02-cu-trailing-minus', kind: 'bank', pages: [pg([
  one('Statement Period 11/01/26 thru 11/30/26'), one('MEMBER NUMBER 55512'), 6,
  [L(40, 'Previous Balance 1,402.17'), L(190, 'Deposits 3 1,510.42'), L(320, 'Withdrawals 3 444.58'), L(450, 'New Balance 2,468.01')], 6,
  one('SHARE DRAFT CHECKING  ACCOUNT 0012-09'),
  [L(40, 'Date'), L(100, 'Transaction Description'), R(470, 'Amount'), R(560, 'Balance')],
  [L(40, '11/01'), L(100, 'Beginning Balance'), R(560, '1,402.17')],
  [L(40, '11/02'), L(100, 'POS DEBIT WALMART #1123'), R(470, '63.18-'), R(560, '1,338.99')],
  [L(40, '11/04'), L(100, 'DEPOSIT PAYROLL ACME'), R(470, '1,210.00'), R(560, '2,548.99')],
  [L(40, '11/07'), L(100, 'CHECK 1043'), R(470, '250.00-'), R(560, '2,298.99')],
  [L(40, '11/12'), L(100, 'ACH DEBIT GEICO AUTO'), R(470, '131.40-'), R(560, '2,167.59')],
  [L(40, '11/20'), L(100, 'TRANSFER FROM SHARE 01'), R(470, '300.00'), R(560, '2,467.59')],
  [L(40, '11/30'), L(100, 'DIVIDEND .35% APY'), R(470, '0.42'), R(560, '2,468.01')],
  [L(40, '11/30'), L(100, 'Ending Balance'), R(560, '2,468.01')], 6,
  one('YTD DIVIDENDS 4.12'),
])], expect: [['2026-11-02', -63.18], ['2026-11-04', 1210], ['2026-11-07', -250], ['2026-11-12', -131.40], ['2026-11-20', 300], ['2026-11-30', 0.42]] });

// 3. US card with sale/post dates, unicode minus in the summary, signed rows.
const cardRow = (sd, pd, d, a) => [L(40, sd), L(80, pd), L(130, d), R(560, a)];
probes.push({ id: 'P03-us-card-sale-post', kind: 'card', pages: [pg([
  one('Rewards Visa Signature Card Statement'), one('Billing Period: 10/28/26-11/27/26'),
  [L(40, 'Minimum payment due: $35.00'), L(300, 'Payment due date: 12/24/26')], 6,
  one('Account Summary'),
  [L(40, 'Previous balance'), R(300, '$1,245.10')], [L(40, 'Payments'), R(300, '\u2212$1,245.10')], [L(40, 'Credits'), R(300, '\u2212$32.00')],
  [L(40, 'Purchases'), R(300, '+$812.44')], [L(40, 'Cash advances'), R(300, '+$0.00')], [L(40, 'Fees'), R(300, '+$0.00')], [L(40, 'Interest'), R(300, '+$0.00')],
  [L(40, 'New balance'), R(300, '$780.44')], [L(40, 'Credit limit $6,500.00'), L(300, 'Available credit $5,719.56')], 6,
  [L(40, 'Sale'), L(80, 'Post'), L(130, 'Description'), R(560, 'Amount')], [L(40, 'date'), L(80, 'date')],
  one('Payments, Credits and Adjustments'),
  cardRow('11/12', '11/12', 'ONLINE PAYMENT, THANK YOU', '-$1,245.10'), cardRow('11/03', '11/04', 'TARGET 00012345 MINNEAPOLIS MN', '-$32.00'),
  one('Standard Purchases'),
  cardRow('10/29', '10/30', 'STARBUCKS STORE 12345 SEATTLE WA', '$6.45'), cardRow('11/02', '11/03', 'AMAZON.COM*AB12CD AMZN.COM/BILLWA', '$129.99'),
  cardRow('11/09', '11/10', 'SHELL OIL 57444 HOUSTON TX', '$48.00'), cardRow('11/18', '11/19', 'COSTCO WHSE #0412', '$528.00'),
  cardRow('11/25', '11/26', 'NETFLIX.COM 866-579-7172 CA', '$15.49'), cardRow('11/26', '11/27', 'UBER *TRIP HELP.UBER.COM CA', '$84.51'), 6,
  [L(40, 'Total fees charged in 2026'), R(560, '$0.00')], [L(40, 'Total interest charged in 2026'), R(560, '$0.00')],
])], expect: [['2026-11-12', 1245.10], ['2026-11-03', 32], ['2026-10-29', -6.45], ['2026-11-02', -129.99], ['2026-11-09', -48], ['2026-11-18', -528], ['2026-11-25', -15.49], ['2026-11-26', -84.51]] });

// 4. UK card: charges unmarked, credits "CR", single statement date.
probes.push({ id: 'P04-uk-card-cr-credits', kind: 'card', pages: [pg([
  one('Platinum Visa'), one('Statement date 21 November 2026'), 6,
  [L(40, 'Previous balance'), R(300, '\u00a3512.30')], [L(40, 'Payments and credits'), R(300, '\u00a3537.30')], [L(40, 'New transactions'), R(300, '\u00a3665.75')],
  [L(40, 'New balance'), R(300, '\u00a3640.75')], [L(40, 'Minimum payment \u00a325.00 by 15 December 2026')], [L(40, 'Credit limit \u00a33,000.00')], 6,
  one('Your transactions'),
  [L(40, 'Date'), L(100, 'Transaction details'), R(560, 'Amount')],
  r3('23 Oct', 'SAINSBURYS S/MKTS LONDON', '42.18'), r3('25 Oct', 'TFL TRAVEL CH', '6.80'), r3('28 Oct', 'PAYMENT RECEIVED - THANK YOU', '512.30 CR'),
  r3('02 Nov', 'ASOS.COM REFUND', '25.00 CR'), r3('04 Nov', 'AMAZON.CO.UK*AB1C2', '89.99'), r3('09 Nov', 'BOOTS 1234 LONDON', '14.25'),
  r3('14 Nov', 'EASYJET 0123456', '412.53'), r3('19 Nov', 'PRET A MANGER', '100.00'),
])], expect: [['2026-10-23', -42.18], ['2026-10-25', -6.80], ['2026-10-28', 512.30], ['2026-11-02', 25], ['2026-11-04', -89.99], ['2026-11-09', -14.25], ['2026-11-14', -412.53], ['2026-11-19', -100]] });

// 5. TD-style Canadian chequing: description first, date column right of the amounts, "OCT31" dates, "From OCT 31/26 To NOV 30/26".
const td = (d, w, dep, dt, b) => [L(40, d), w ? R(330, w) : null, dep ? R(410, dep) : null, L(430, dt), R(560, b)];
probes.push({ id: 'P05-ca-td-date-right', kind: 'bank', pages: [pg([
  one('EVERY DAY CHEQUING ACCOUNT'), one('Statement From OCT 31/26 To NOV 30/26'), one('Branch No. 1234  Account No. 5012345'), 6,
  [L(40, 'DESCRIPTION'), R(330, 'WITHDRAWALS'), R(410, 'DEPOSITS'), L(430, 'DATE'), R(560, 'BALANCE')],
  td('BALANCE FORWARD', '', '', 'OCT31', '2,315.40'), td('MOBILE DEPOSIT', '', '450.00', 'NOV03', '2,765.40'), td('GC 1234-WITHDRAW', '200.00', '', 'NOV04', '2,565.40'),
  td('TIM HORTONS #0123', '4.85', '', 'NOV05', '2,560.55'), td('PAYROLL DEP ACME CORP', '', '2,100.00', 'NOV15', '4,660.55'),
  td('HYDRO ONE _V', '142.17', '', 'NOV17', '4,518.38'), td('MONTHLY ACCOUNT FEE', '16.95', '', 'NOV30', '4,501.43'),
])], expect: [['2026-11-03', 450], ['2026-11-04', -200], ['2026-11-05', -4.85], ['2026-11-15', 2100], ['2026-11-17', -142.17], ['2026-11-30', -16.95]] });

// 6. CommBank-style: CR/DR balances, overdrawn mid-period, equation footer in one text run.
const cb = (d, desc, db, cr, b) => [L(40, d), L(100, desc), db ? R(370, db) : null, cr ? R(450, cr) : null, R(560, b)];
probes.push({ id: 'P06-au-cr-dr-balances-equation', kind: 'bank', pages: [pg([
  one('Smart Access'), one('Statement Period 1 Nov 2026 - 30 Nov 2026'), one('BSB 062-000  Account Number 1234 5678'), 6,
  [L(40, 'Date'), L(100, 'Transaction'), R(370, 'Debit'), R(450, 'Credit'), R(560, 'Balance')],
  cb('01 Nov', 'OPENING BALANCE', '', '', '$2,000.00 CR'), cb('03 Nov', 'Wdl ATM CBA ATM SYDNEY', '200.00', '', '$1,800.00 CR'),
  cb('05 Nov', 'Direct Credit 012345 ACME PAYROLL', '', '1,850.00', '$3,650.00 CR'), cb('08 Nov', 'Transfer To J SMITH NetBank Rent', '3,700.00', '', '$50.00 DR'),
  cb('10 Nov', 'Direct Credit 0991 ATO REFUND', '', '420.00', '$370.00 CR'), cb('15 Nov', 'Card xx1234 WOOLWORTHS 1234', '95.37', '', '$274.63 CR'),
  cb('30 Nov', 'Credit Interest', '', '0.08', '$274.71 CR'), cb('30 Nov', 'CLOSING BALANCE', '', '', '$274.71 CR'), 8,
  one('Opening balance - Total debits + Total credits = Closing balance'),
  [L(40, '$2,000.00 CR'), L(150, '$3,995.37'), L(260, '$2,270.08'), L(370, '$274.71 CR')],
])], expect: [['2026-11-03', -200], ['2026-11-05', 1850], ['2026-11-08', -3700], ['2026-11-10', 420], ['2026-11-15', -95.37], ['2026-11-30', 0.08]] });

// 7. SBI-style India: txn date + value date, ref column, lakh grouping, "Balance as on" lines.
const sbi = (d, desc, ref, db, cr, b) => [L(30, d), L(90, d), L(150, desc), ref ? L(330, ref) : null, db ? R(450, db) : null, cr ? R(510, cr) : null, R(580, b)];
probes.push({ id: 'P07-in-sbi-value-date-lakh', kind: 'bank', pages: [pg([
  one('Account Statement from 1 Nov 2026 to 30 Nov 2026'), one('IFSC SBIN0001234  Account No 00000012345678'),
  one('Balance as on 1 Nov 2026 : 1,23,456.78'), 6,
  [L(30, 'Txn Date'), L(90, 'Value Date'), L(150, 'Description'), L(330, 'Ref No./Cheque No.'), R(450, 'Debit'), R(510, 'Credit'), R(580, 'Balance')],
  sbi('3 Nov 2026', 'BY TRANSFER-NEFT*HDFC0001234', 'TRANSFER FROM 4897', '', '85,000.00', '2,08,456.78'),
  sbi('5 Nov 2026', 'TO TRANSFER-UPI/DR/330912/RELIANCE', 'TRANSFER TO 4897', '2,499.00', '', '2,05,957.78'),
  sbi('7 Nov 2026', 'ATM WDL-ATM CASH 4521 MG ROAD', '4521', '10,000.00', '', '1,95,957.78'),
  sbi('12 Nov 2026', 'TO TRANSFER-INB Rent November', '', '25,000.00', '', '1,70,957.78'),
  sbi('20 Nov 2026', 'BY TRANSFER-IMPS/P2A/3301/SURESH', '', '', '1,500.00', '1,72,457.78'),
  sbi('28 Nov 2026', 'DEBIT-ATMCard AMC 1234', '', '236.00', '', '1,72,221.78'), 6,
  one('Balance as on 30 Nov 2026 : 1,72,221.78'),
])], expect: [['2026-11-03', 85000], ['2026-11-05', -2499], ['2026-11-07', -10000], ['2026-11-12', -25000], ['2026-11-20', 1500], ['2026-11-28', -236]] });

// 8. HELOC, single signed amount column, balance owed.
const ab = (d, desc, a, b) => [L(40, d), L(100, desc), R(470, a), R(560, b)];
probes.push({ id: 'P08-us-heloc-signed', kind: 'loan', pages: [pg([
  one('HOME EQUITY LINE OF CREDIT'), one('Billing cycle 11/01/2026 - 11/30/2026'), 6,
  [L(40, 'Credit Limit'), R(300, '$50,000.00')], [L(40, 'Previous Balance'), R(300, '$18,250.00')], [L(40, 'New Balance'), R(300, '$22,912.35')], [L(40, 'Minimum Payment Due'), R(300, '$412.00')], 6,
  [L(40, 'Date'), L(100, 'Description'), R(470, 'Amount'), R(560, 'Balance')],
  ab('11/04', 'ADVANCE ONLINE TRANSFER TO CHK', '5,000.00', '23,250.00'), ab('11/15', 'PAYMENT RECEIVED THANK YOU', '-450.00', '22,800.00'), ab('11/30', 'INTEREST CHARGE', '112.35', '22,912.35'),
])], expect: [['2026-11-04', -5000], ['2026-11-15', 450], ['2026-11-30', -112.35]] });

// 9. Personal loan, debit/credit columns, balance owed falls with credits.
probes.push({ id: 'P09-loan-split-owed', kind: 'loan', pages: [pg([
  one('PERSONAL LOAN STATEMENT'), one('Statement period: November 1, 2026 to November 30, 2026'),
  [L(40, 'Opening balance'), R(300, '$12,480.22')], [L(40, 'Closing balance'), R(300, '$12,135.66')], 6,
  [L(40, 'Date'), L(100, 'Description'), R(370, 'Debit'), R(450, 'Credit'), R(560, 'Balance')],
  cb('11/01', 'Opening balance', '', '', '12,480.22'), cb('11/05', 'Interest charged', '61.22', '', '12,541.44'),
  cb('11/05', 'Repayment - thank you', '', '420.00', '12,121.44'), cb('11/20', 'Account keeping fee', '14.22', '', '12,135.66'),
])], expect: [['2026-11-05', -61.22], ['2026-11-05', 420], ['2026-11-20', -14.22]] });

// 10. HSBC-style UK: date once per day, balance at end of day, page 2 continues a day with an undated "DD TOTAL FITNESS" row.
const hs = (d, desc, o, i, b) => [d ? L(40, d) : null, L(100, desc), o ? R(370, o) : null, i ? R(450, i) : null, b ? R(560, b) : null];
const hsHead = [L(40, 'Date'), L(100, 'Payment type and details'), R(370, 'Paid out'), R(450, 'Paid in'), R(560, 'Balance')];
probes.push({ id: 'P10-uk-total-fitness-page2', kind: 'bank', pages: [pg([
  one('Your Statement'), one('1 November to 30 November 2026'), one('Sortcode 40-11-22  Account Number 12345678'), 6,
  [L(40, 'Opening Balance'), R(300, '\u00a31,250.00')], [L(40, 'Payments In'), R(300, '\u00a32,400.00')], [L(40, 'Payments Out'), R(300, '\u00a31,019.47')], [L(40, 'Closing Balance'), R(300, '\u00a32,630.53')], 6,
  hsHead,
  hs('01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', '1,250.00'), hs('03 Nov 26', 'DD BRITISH GAS', '64.00', '', ''), hs('', 'VIS TESCO STORES 2041', '38.45', '', '1,147.55'),
  hs('07 Nov 26', 'CR ACME LTD SALARY', '', '2,400.00', '3,547.55'), hs('10 Nov 26', 'SO LANDLORD RENT', '850.00', '', ''), hs('', 'VIS PRET A MANGER', '6.20', '', '2,691.35'),
  hs('', 'BALANCE CARRIED FORWARD', '', '', '2,691.35'),
]), pg([
  one('Your Statement  Page 2 of 2'), 6, hsHead,
  hs('', 'BALANCE BROUGHT FORWARD', '', '', '2,691.35'), hs('', 'DD TOTAL FITNESS', '35.00', '', '2,656.35'),
  hs('15 Nov 26', '))) CONTACTLESS COSTA', '3.10', '', ''), hs('', 'ATM CASH NOTEMAC 15NOV', '20.00', '', '2,633.25'),
  hs('28 Nov 26', 'DD VODAFONE', '2.72', '', '2,630.53'), hs('30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', '2,630.53'),
])], expect: [['2026-11-03', -64], ['2026-11-03', -38.45], ['2026-11-07', 2400], ['2026-11-10', -850], ['2026-11-10', -6.20], ['2026-11-10', -35], ['2026-11-15', -3.10], ['2026-11-15', -20], ['2026-11-28', -2.72]] });

// 11. Amex-style card, "Payments and Credits" / "New Charges" sections, signed credits, full dates.
probes.push({ id: 'P11-us-amex-sections', kind: 'card', pages: [pg([
  one('Prepared for J SMITH'), [L(40, 'Closing Date 11/27/26'), L(300, 'Account Ending 1-23456')], 6,
  [L(40, 'Previous Balance'), R(300, '$2,103.88')], [L(40, 'Payments/Credits'), R(300, '-$2,153.88')], [L(40, 'New Charges'), R(300, '+$1,377.15')],
  [L(40, 'Fees'), R(300, '+$0.00')], [L(40, 'Interest Charged'), R(300, '+$0.00')], [L(40, 'New Balance'), R(300, '$1,327.15')],
  [L(40, 'Minimum Payment Due'), R(300, '$40.00')], [L(40, 'Payment Due Date 12/22/26')], 6,
  one('Payments and Credits'), [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('11/14/26', 'ONLINE PAYMENT - THANK YOU', '-$2,103.88'), r3('11/02/26', 'DELTA AIR LINES ATLANTA', '-$50.00'),
  [L(40, 'Total Payments and Credits'), R(560, '-$2,153.88')], 6,
  one('New Charges'), [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
  r3('10/30/26', 'UBER EATS 800-253-9377 CA', '$23.15'), r3('11/05/26', 'WHOLE FOODS MARKET #10233', '$210.44'),
  r3('11/12/26', 'DELTA AIR LINES ATLANTA', '$612.80'), r3('11/20/26', 'HILTON HOTELS', '$530.76'),
  [L(40, 'Total New Charges'), R(560, '$1,377.15')],
])], expect: [['2026-11-14', 2103.88], ['2026-11-02', 50], ['2026-10-30', -23.15], ['2026-11-05', -210.44], ['2026-11-12', -612.80], ['2026-11-20', -530.76]] });

// 12. Wells-Fargo-style: two-line header, check number column, ending daily balance on last row of a day, "Total Wine" merchant.
const wf = (d, ck, desc, dep, wd, b) => [L(40, d), ck ? L(75, ck) : null, L(120, desc), dep ? R(400, dep) : null, wd ? R(480, wd) : null, b ? R(560, b) : null];
probes.push({ id: 'P12-us-wf-two-line-header', kind: 'bank', pages: [pg([
  one('Everyday Checking'), one('November 1, 2026 - November 30, 2026'), one('Statement period activity summary'),
  [L(40, 'Beginning balance on 11/1'), R(300, '$1,234.56')], [L(40, 'Deposits/Additions'), R(300, '2,345.00')], [L(40, 'Withdrawals/Subtractions'), R(300, '- 1,111.11')],
  [L(40, 'Ending balance on 11/30'), R(300, '$2,468.45')], 6, one('Transaction history'),
  [L(75, 'Check'), R(400, 'Deposits/'), R(480, 'Withdrawals/'), R(560, 'Ending daily')],
  [L(40, 'Date'), L(75, 'Number'), L(120, 'Description'), R(400, 'Additions'), R(480, 'Subtractions'), R(560, 'balance')],
  wf('11/2', '', 'Mobile Deposit : Ref Number :012345', '345.00', '', '1,579.56'),
  wf('11/3', '', 'Purchase authorized on 11/01 Total Wine', '', '89.41', ''),
  wf('11/3', '', 'Purchase authorized on 11/02 Chevron 0099', '', '52.30', '1,437.85'),
  wf('11/7', '1234', 'Check', '', '600.00', '837.85'),
  wf('11/15', '', 'Acme Corp Payroll 111526', '2,000.00', '', '2,837.85'),
  wf('11/22', '', 'Recurring Payment Netflix.Com', '', '15.49', ''),
  wf('11/22', '', 'Online Transfer to Smith J Savings', '', '353.91', '2,468.45'),
  [L(40, 'Ending balance on 11/30'), R(560, '2,468.45')], [L(40, 'Totals'), R(400, '$2,345.00'), R(480, '$1,111.11')],
])], expect: [['2026-11-02', 345], ['2026-11-03', -89.41], ['2026-11-03', -52.30], ['2026-11-07', -600], ['2026-11-15', 2000], ['2026-11-22', -15.49], ['2026-11-22', -353.91]] });

// 13. Revolut-style: balance summary as a small table (labels row, values row), continuation line.
probes.push({ id: 'P13-uk-fintech-summary-table', kind: 'bank', pages: [pg([
  one('GBP Statement'), one('Generated on 1 December 2026'), 6, one('Balance summary'),
  [L(40, 'Product'), L(170, 'Opening balance'), L(270, 'Money out'), L(360, 'Money in'), L(450, 'Closing balance')],
  [L(40, 'Account (Current)'), L(170, '\u00a31,000.00'), L(270, '\u00a3512.40'), L(360, '\u00a3200.00'), L(450, '\u00a3687.60')],
  [L(40, 'Total'), L(170, '\u00a31,000.00'), L(270, '\u00a3512.40'), L(360, '\u00a3200.00'), L(450, '\u00a3687.60')], 6,
  one('Account transactions from 1 November 2026 to 30 November 2026'),
  [L(40, 'Date'), L(110, 'Description'), R(400, 'Money out'), R(480, 'Money in'), R(560, 'Balance')],
  [L(40, '2 Nov 2026'), L(110, 'Tesco'), R(400, '\u00a345.20'), R(560, '\u00a3954.80')],
  [L(40, '5 Nov 2026'), L(110, 'Transfer from JOHN SMITH'), R(480, '\u00a3200.00'), R(560, '\u00a31,154.80')], [L(110, 'Reference: rent share')],
  [L(40, '9 Nov 2026'), L(110, 'Netflix'), R(400, '\u00a310.99'), R(560, '\u00a31,143.81')],
  [L(40, '15 Nov 2026'), L(110, 'To SAVINGS VAULT'), R(400, '\u00a3400.00'), R(560, '\u00a3743.81')],
  [L(40, '28 Nov 2026'), L(110, 'Uber'), R(400, '\u00a356.21'), R(560, '\u00a3687.60')],
])], expect: [['2026-11-02', -45.20], ['2026-11-05', 200], ['2026-11-09', -10.99], ['2026-11-15', -400], ['2026-11-28', -56.21]] });

// 14. Chase-style card: "NEW BALANCE" and "TOTAL WINE" merchants, undated interest line, YTD totals.
probes.push({ id: 'P14-us-card-new-balance-merchant', kind: 'card', pages: [pg([
  one('ACCOUNT SUMMARY'),
  [L(40, 'Previous Balance'), R(300, '$1,500.00')], [L(40, 'Payment, Credits'), R(300, '-$1,000.00')], [L(40, 'Purchases'), R(300, '+$598.72')],
  [L(40, 'Cash Advances'), R(300, '$0.00')], [L(40, 'Balance Transfers'), R(300, '$0.00')], [L(40, 'Fees Charged'), R(300, '$0.00')],
  [L(40, 'Interest Charged'), R(300, '+$18.20')], [L(40, 'New Balance'), R(300, '$1,116.92')],
  [L(40, 'Opening/Closing Date 10/29/26 - 11/28/26')], [L(40, 'Credit Access Line $8,000'), L(300, 'Available Credit $6,883')],
  [L(40, 'Payment Due Date 12/25/26'), L(300, 'Minimum Payment Due $40.00')], 6,
  one('ACCOUNT ACTIVITY'),
  [L(40, 'Date of'), L(100, 'Merchant Name or Transaction Description'), R(560, '$ Amount')], [L(40, 'Transaction')],
  one('PAYMENTS AND OTHER CREDITS'), r3('11/10', 'Payment Thank You-Mobile', '-1,000.00'),
  one('PURCHASE'), r3('10/31', 'NEW BALANCE #0045 BOSTON MA', '129.95'), r3('11/04', 'TOTAL WINE & MORE 0910', '87.33'),
  r3('11/12', "TRADER JOE'S #552", '64.10'), r3('11/19', 'NEW BALANCE ATHLETICS WWW.NEWBALANC', '317.34'),
  one('INTEREST CHARGED'), r3('', 'PURCHASE INTEREST CHARGE', '18.20'), r3('', 'TOTAL INTEREST FOR THIS PERIOD', '$18.20'), 6,
  one('2026 Totals Year-to-Date'), [L(40, 'Total fees charged in 2026'), R(300, '$0.00')], [L(40, 'Total interest charged in 2026'), R(300, '$187.40')],
])], expect: [['2026-11-10', 1000], ['2026-10-31', -129.95], ['2026-11-04', -87.33], ['2026-11-12', -64.10], ['2026-11-19', -317.34], ['2026-11-28', -18.20]] });

// 18. Checking with signed amounts and a home-equity-loan advert in the footer.
probes.push({ id: 'P18-us-checking-loan-advert', kind: 'bank', pages: [pg([
  one('Basic Checking Statement'), one('Statement Period 11/01/2026 - 11/30/2026'),
  [L(40, 'Beginning Balance'), R(300, '$820.00')], [L(40, 'Ending Balance'), R(300, '$1,102.53')], 6,
  [L(40, 'Date'), L(100, 'Description'), R(470, 'Amount'), R(560, 'Balance')],
  ab('11/03', 'DEBIT CARD KROGER #412', '-54.12', '765.88'), ab('11/06', 'PAYROLL ACME', '1,100.00', '1,865.88'), ab('11/10', 'CHECK 221', '-700.00', '1,165.88'),
  ab('11/18', 'ATM WITHDRAWAL', '-60.00', '1,105.88'), ab('11/30', 'MONTHLY SERVICE FEE', '-3.35', '1,102.53'), 8,
  one('Planning a project? Ask about our Home Equity Loans'), one('Rates as low as 6.24% APR. Member FDIC.'),
])], expect: [['2026-11-03', -54.12], ['2026-11-06', 1100], ['2026-11-10', -700], ['2026-11-18', -60], ['2026-11-30', -3.35]] });

// 19. ANZ-style AU: "($)" headers, totals at end of page / period, two pages, blank balances on same-day rows.
const anzHead = [L(40, 'Date'), L(100, 'Transaction Details'), R(370, 'Withdrawals ($)'), R(450, 'Deposits ($)'), R(560, 'Balance ($)')];
probes.push({ id: 'P19-au-anz-page-totals', kind: 'bank', pages: [pg([
  one('ANZ ACCESS ADVANTAGE STATEMENT'), one('Statement Period 01 NOV 2026 TO 30 NOV 2026'), one('BSB Number 012-345  Account Number 1234-56789'), 6,
  anzHead,
  hs('01 NOV', 'OPENING BALANCE', '', '', '1,020.00'), hs('02 NOV', 'EFTPOS COLES 0456 MELBOURNE', '76.45', '', ''), hs('02 NOV', 'VISA DEBIT PURCHASE CARD 1234 MYKI', '20.00', '', '923.55'),
  hs('09 NOV', 'PAY/SALARY FROM ACME PTY LTD', '', '2,250.00', '3,173.55'),
  hs('', 'TOTALS AT END OF PAGE', '$96.45', '$2,250.00', ''),
]), pg([
  one('ANZ ACCESS ADVANTAGE STATEMENT  Page 2 of 2'), 6, anzHead,
  hs('12 NOV', 'TRANSFER TO REAL ESTATE AGENT RENT', '1,600.00', '', '1,573.55'), hs('20 NOV', 'ANZ INTERNET BANKING BPAY AGL', '187.20', '', '1,386.35'),
  hs('30 NOV', 'ACCOUNT SERVICE FEE', '5.00', '', '1,381.35'),
  hs('', 'TOTALS AT END OF PERIOD', '$1,888.65', '$2,250.00', '$1,381.35'),
])], expect: [['2026-11-02', -76.45], ['2026-11-02', -20], ['2026-11-09', 2250], ['2026-11-12', -1600], ['2026-11-20', -187.20], ['2026-11-30', -5]] });

// 20. Online-banking transaction history printed to PDF: newest first, no balances, only money in/out totals.
probes.push({ id: 'P20-uk-history-inout-only', kind: 'bank', pages: [pg([
  one('Transaction history  Current Account  Sort code 20-00-00'), one('Showing transactions 1 November 2026 to 30 November 2026'), 6,
  [L(40, 'Total money in'), R(300, '\u00a31,900.00')], [L(40, 'Total money out'), R(300, '\u00a3612.47')], 6,
  [L(40, 'Date'), L(110, 'Description'), R(560, 'Amount')],
  r3('28/11/2026', 'CARD PAYMENT TO WAITROSE 1234', '-62.47'), r3('20/11/2026', 'FASTER PAYMENT FROM J BLOGGS', '400.00'),
  r3('14/11/2026', 'DIRECT DEBIT SKY DIGITAL', '-50.00'), r3('05/11/2026', 'STANDING ORDER RENT', '-500.00'), r3('01/11/2026', 'BANK GIRO CREDIT ACME LTD', '1,500.00'),
])], expect: [['2026-11-28', -62.47], ['2026-11-20', 400], ['2026-11-14', -50], ['2026-11-05', -500], ['2026-11-01', 1500]] });

// 21. HDFC-style India: dd/mm/yy, Chq./Ref.No. and Value Dt columns, horizontal summary after the table.
const hd = (d, desc, ref, db, cr, b) => [L(30, d), L(80, desc), L(250, ref), L(330, d), db ? R(440, db) : null, cr ? R(510, cr) : null, R(580, b)];
probes.push({ id: 'P21-in-hdfc-summary-after', kind: 'bank', pages: [pg([
  one('Statement of account'), one('From : 01/11/2026  To : 30/11/2026'), one('Account Branch : MG ROAD  IFSC : HDFC0000123'), 6,
  [L(30, 'Date'), L(80, 'Narration'), L(250, 'Chq./Ref.No.'), L(330, 'Value Dt'), R(440, 'Withdrawal Amt.'), R(510, 'Deposit Amt.'), R(580, 'Closing Balance')],
  hd('02/11/26', 'UPI-SWIGGY-SWIGGY@ICICI', '0000330612345678', '412.00', '', '48,588.00'),
  hd('05/11/26', 'NEFT CR-ACME INDIA PVT LTD', 'N309261234567', '', '1,25,000.00', '1,73,588.00'),
  hd('09/11/26', 'ATW-512345XXXXXX1234-S1AW0123', '0000000123', '5,000.00', '', '1,68,588.00'),
  hd('15/11/26', 'ACH D- HDFCLIFE-1234567', '0000000456', '12,499.00', '', '1,56,089.00'),
  hd('30/11/26', 'CREDIT INTEREST CAPITALISED', '000000000000000', '', '511.00', '1,56,600.00'), 8,
  one('STATEMENT SUMMARY :-'),
  [L(30, 'Opening Balance'), L(130, 'Dr Count'), L(200, 'Cr Count'), L(270, 'Debits'), L(360, 'Credits'), L(460, 'Closing Bal')],
  [L(30, '49,000.00'), L(130, '3'), L(200, '2'), L(270, '17,911.00'), L(360, '1,25,511.00'), L(460, '1,56,600.00')],
])], expect: [['2026-11-02', -412], ['2026-11-05', 125000], ['2026-11-09', -5000], ['2026-11-15', -12499], ['2026-11-30', 511]] });

// 22. Store card, every amount printed positive, payments in their own section, a refund in purchases.
probes.push({ id: 'P22-us-storecard-all-positive', kind: 'card', pages: [pg([
  one('Home Store Credit Card'), one('Statement Closing Date 11/25/2026'), [L(40, 'Credit Limit $2,000.00'), L(300, 'Available Credit $1,612.04')], 6,
  [L(40, 'Previous Balance'), R(300, '$410.00')], [L(40, 'Payments'), R(300, '$410.00')], [L(40, 'Other Credits'), R(300, '$39.99')],
  [L(40, 'Purchases/Debits'), R(300, '$427.95')], [L(40, 'New Balance'), R(300, '$387.96')], [L(40, 'Minimum Payment Due $29.00')], 6,
  [L(40, 'Tran Date'), L(100, 'Description'), R(560, 'Amount')],
  one('Payments'), r3('11/08', 'PAYMENT - THANK YOU', '410.00'),
  one('Purchases and Other Debits'), r3('10/28', 'HOME STORE #1123 SPRINGFIELD', '212.40'), r3('11/03', 'HOME STORE ONLINE', '215.55'),
  one('Other Credits'), r3('11/12', 'RETURN HOME STORE #1123', '39.99'),
])], expect: [['2026-11-08', 410], ['2026-10-28', -212.40], ['2026-11-03', -215.55], ['2026-11-12', 39.99]] });

// 23. US checking, single amount column with "-" debits, NO opening/closing anywhere but a running balance; a
//     check printed twice (once in the register, once in a later "Checks paid" summary without balances).
probes.push({ id: 'P23-us-register-plus-checks-summary', kind: 'bank', pages: [pg([
  one('Small Business Checking'), one('Statement Period: November 1, 2026 through November 30, 2026'), 6,
  [L(40, 'Date'), L(100, 'Description'), R(470, 'Amount'), R(560, 'Balance')],
  ab('11/01', 'Beginning Balance', '', '5,000.00'),
  ab('11/04', 'Check 5011', '-1,200.00', '3,800.00'), ab('11/09', 'Deposit Square Inc', '2,315.18', '6,115.18'),
  ab('11/16', 'Check 5012', '-845.00', '5,270.18'), ab('11/30', 'Analysis Service Charge', '-25.00', '5,245.18'),
  ab('11/30', 'Ending Balance', '', '5,245.18'), 8,
  one('Checks Paid'), [L(40, 'Date'), L(100, 'Check Number'), R(470, 'Amount')],
  [L(40, '11/04'), L(100, '5011'), R(470, '1,200.00')], [L(40, '11/16'), L(100, '5012'), R(470, '845.00')],
])], expect: [['2026-11-04', -1200], ['2026-11-09', 2315.18], ['2026-11-16', -845], ['2026-11-30', -25]] });

// 25. UK card in credit at both ends ("CR" balances): a refund last month left a credit, two small purchases since.
probes.push({ id: 'P25-uk-card-in-credit-both-ends', kind: 'card', pages: [pg([
  one('Classic Mastercard'), one('Statement date 21 November 2026'), 6,
  [L(40, 'Previous balance'), R(300, '\u00a3100.00 CR')], [L(40, 'New transactions'), R(300, '\u00a330.00')], [L(40, 'New balance'), R(300, '\u00a370.00 CR')],
  [L(40, 'Minimum payment \u00a30.00')], [L(40, 'Credit limit \u00a32,500.00')], 6,
  [L(40, 'Date'), L(100, 'Transaction details'), R(560, 'Amount')],
  r3('03 Nov', 'TESCO STORES 3011', '18.40'), r3('10 Nov', 'AMAZON.CO.UK*ZX81B', '11.60'),
])], expect: [['2026-11-03', -18.40], ['2026-11-10', -11.60]] });

// 26. US card with a credit balance printed with a minus sign at both ends.
probes.push({ id: 'P26-us-card-credit-balance-minus', kind: 'card', pages: [pg([
  one('ACCOUNT SUMMARY'), [L(40, 'Previous Balance'), R(300, '-$245.00')], [L(40, 'Payment, Credits'), R(300, '$0.00')], [L(40, 'Purchases'), R(300, '+$96.17')],
  [L(40, 'New Balance'), R(300, '-$148.83')], [L(40, 'Opening/Closing Date 10/29/26 - 11/28/26')], [L(40, 'Credit Access Line $5,000'), L(300, 'Minimum Payment Due $0.00')], 6,
  one('ACCOUNT ACTIVITY'), [L(40, 'Date of Transaction'), L(150, 'Merchant Name or Transaction Description'), R(560, '$ Amount')],
  one('PURCHASE'), [L(40, '11/03'), L(150, 'SAFEWAY #1234'), R(560, '61.22')], [L(40, '11/17'), L(150, 'SPOTIFY USA'), R(560, '34.95')],
])], expect: [['2026-11-03', -61.22], ['2026-11-17', -34.95]] });

// 27. Interest-free instalment loan: payments printed positive, balance owed falls by each payment.
probes.push({ id: 'P27-loan-0pct-payments-positive', kind: 'loan', pages: [pg([
  one('Interest Free Finance Agreement - Loan Statement'), one('Statement period 1 November 2026 to 30 November 2026'),
  [L(40, 'Opening balance'), R(300, '\u00a31,350.00')], [L(40, 'Closing balance'), R(300, '\u00a31,050.00')], 6,
  [L(40, 'Date'), L(100, 'Description'), R(470, 'Amount'), R(560, 'Balance')],
  ab('02 Nov', 'DIRECT DEBIT PAYMENT RECEIVED', '150.00', '1,200.00'), ab('16 Nov', 'ADDITIONAL PAYMENT - THANK YOU', '150.00', '1,050.00'),
])], expect: [['2026-11-02', 150], ['2026-11-16', 150]] });
