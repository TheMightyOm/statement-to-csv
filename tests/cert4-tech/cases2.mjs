// Certifier 4: past-dated variants (so the "future date" warning cannot mask a wrong year) and targeted probes.
import { page, run } from './lib.mjs';
const R = (x, t) => [x, t, 'r'], L = (x, t) => [x, t, 'l'];
const p2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m2 = v => (v < 0 ? '-' : '') + p2(v);
const out = [];
const yr = (md, y1, y2) => (md < '06' ? y2 : y1) + '-' + md.replace('/', '-');

// D01 Citi-style "Billing Period: 12/05/25-01/04/26" (no spaces), crossing New Year, interest line without date
{
  const tx = [['12/06', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', 63.18], ['12/14', 'PAYMENT THANK YOU', -500.00], ['12/20', 'COSTCO WHSE #0681 AUSTIN TX', 212.47], ['01/02', 'SPOTIFY USA 877-778-1161 NY', 11.99]];
  const interest = 18.42, prev = 1310.55; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0) + interest) * 100) / 100;
  const pg = page([[L(40, 'Citi Custom Cash Card'), L(360, 'Billing Period: 12/05/25-01/04/26')], [L(40, 'Account number ending in: 4417')], null,
    [L(40, 'Previous balance'), R(300, '$' + p2(prev))], [L(40, 'New balance'), R(300, '$' + p2(nb))], [L(40, 'Payment due date: 01/31/26')], null,
    [L(40, 'Trans. date'), L(100, 'Post date'), L(160, 'Description'), R(560, 'Amount')],
    ...tx.map(t => [L(40, t[0]), L(100, t[0]), L(160, t[1]), R(560, t[2] < 0 ? '-$' + p2(t[2]) : '$' + p2(t[2]))]), null,
    [L(40, 'Interest charged')], [L(160, 'INTEREST CHARGED TO STANDARD PURCH'), R(560, '$' + p2(interest))], [L(40, 'Total interest charged in this billing period'), R(560, '$' + p2(interest))]]);
  out.push(['D01', run('D01 Citi billing period no spaces, past', [pg], { rows: [...tx.map(t => [yr(t[0], '2025', '2026'), t[2]]), ['2026-01-04', interest]], charges: [1, 3, 4, 5] })]);
}
// D02 promo APR date range printed above the statement period, past dates
{
  const tx = [['12/08', 'TRADER JOE S #552 AUSTIN TX', 58.33], ['12/15', 'AUTOPAY PAYMENT - THANK YOU', -350.00], ['12/24', 'BEST BUY 00011 AUSTIN TX', 299.99], ['01/02', 'H-E-B #592 AUSTIN TX', 71.20], ['01/04', 'CHEVRON 0091234 ROUND ROCK TX', 38.15]];
  const prev = 640.00; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const pg = page([[L(40, 'Discover it Card'), L(330, 'Intro APR 0% from 01/15/2025 to 12/31/2025')], [L(40, 'Account ending 6011')],
    [L(40, 'Statement Period: Dec 06, 2025 - Jan 05, 2026')], null,
    [L(40, 'Previous Balance'), R(300, '$' + p2(prev))], [L(40, 'New Balance'), R(300, '$' + p2(nb))], null,
    [L(40, 'Trans. Date'), L(110, 'Purchases, Payments and Credits'), R(560, 'Amount')], ...tx.map(t => [L(40, t[0]), L(110, t[1]), R(560, m2(t[2]))])]);
  out.push(['D02', run('D02 promo APR range above period, past', [pg], { rows: tx.map(t => [yr(t[0], '2025', '2026'), t[2]]), charges: [1, 3, 4, 5] })]);
}
// D03 Chase-like checking sections crossing New Year, past
{
  const dep = [['12/15', 'Payroll ACME CORP PPD ID 9912', 2450.00], ['01/09', 'Payroll ACME CORP PPD ID 9912', 2450.00]];
  const wd = [['12/16', 'Card Purchase 12/14 Whole Foods Market Austin TX', 84.12], ['01/03', 'Recurring Card Purchase 01/02 Netflix.com', 15.49]];
  const open = 3204.18, close = Math.round((open + 4900 - 99.61) * 100) / 100;
  const sec = (t, rows, tot) => [[L(40, t)], [L(40, 'DATE'), L(90, 'DESCRIPTION'), R(560, 'AMOUNT')], ...rows.map(r => [L(40, r[0]), L(90, r[1]), R(560, p2(r[2]))]), [L(40, tot), R(560, '$' + p2(rows.reduce((a, x) => a + x[2], 0)))], null];
  const pg = page([[L(40, 'JPMorgan Chase Bank, N.A.'), L(380, 'December 13, 2025 through January 12, 2026')], null,
    [L(40, 'Beginning Balance'), R(560, '$' + p2(open))], [L(40, 'Ending Balance'), R(560, '$' + p2(close))], null,
    ...sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions'), ...sec('ATM & DEBIT CARD WITHDRAWALS', wd, 'Total ATM & Debit Card Withdrawals')]);
  out.push(['D03', run('D03 Chase-like sections New Year, past', [pg], { rows: [...dep.map(r => [yr(r[0], '2025', '2026'), r[2]]), ...wd.map(r => [yr(r[0], '2025', '2026'), -r[2]])] })]);
}
// D04 UK card, DD Mon dates, statement date only, crossing New Year, past
{
  const tx = [['02 Dec', 'SAINSBURYS S/MKTS LONDON', '42.10', 42.10], ['11 Dec', 'PAYMENT RECEIVED - THANK YOU', '250.00 CR', -250.00], ['19 Dec', 'AMAZON.CO.UK*ZX12', '64.99', 64.99], ['02 Jan', 'NETFLIX.COM AMSTERDAM', '10.99', 10.99]];
  const prev = 903.20; const nb = Math.round((prev + tx.reduce((a, x) => a + x[3], 0)) * 100) / 100;
  const pg = page([[L(40, 'Barclaycard Platinum'), L(360, 'Statement date 6 January 2026')], null,
    [L(40, 'Previous balance'), R(300, '£' + p2(prev))], [L(40, 'New balance'), R(300, '£' + p2(nb))], null,
    [L(40, 'Transaction date'), L(122, 'Posted'), L(170, 'Description'), R(560, 'Amount £')],
    ...tx.map(t => [L(40, t[0]), L(122, t[0]), L(170, t[1]), R(560, t[2])])]);
  out.push(['D04', run('D04 UK card statement date only, New Year, past', [pg], { rows: tx.map((t, i) => [(i < 3 ? '2025-12-' : '2026-01-') + t[0].slice(0, 2), t[3]]), charges: [1, 3, 4] })]);
}
// D05 Card with balances printed "DR" (money owed) and payments "CR" (UK/AU/IN style)
{
  const tx = [['04 Nov', 'WOOLWORTHS 1234 SYDNEY', '54.20', 54.20], ['10 Nov', 'PAYMENT THANKYOU', '600.00 CR', -600.00], ['18 Nov', 'QANTAS AIRWAYS', '412.00', 412.00]];
  const prev = 1022.50; const nb = Math.round((prev + tx.reduce((a, x) => a + x[3], 0)) * 100) / 100;
  const pg = page([[L(40, 'Example Bank Low Rate Mastercard'), L(360, 'Statement period 01 Nov 2026 - 30 Nov 2026')], null,
    [L(40, 'Opening balance'), R(300, '$' + p2(prev) + ' DR')], [L(40, 'Closing balance'), R(300, '$' + p2(nb) + ' DR')], [L(40, 'Credit limit'), R(300, '$6,000.00')], null,
    [L(40, 'Date'), L(110, 'Transaction details'), R(560, 'Amount')], ...tx.map(t => [L(40, t[0]), L(110, t[1]), R(560, t[2])])]);
  out.push(['D05', run('D05 card balances DR, payments CR', [pg], { rows: tx.map(t => ['2026-11-' + t[0].slice(0, 2), t[3]]), charges: [1, 3] })]);
}
// D06 Running-balance table, opening found, closing label unrecognised, then an unsigned "Other activity" table
{
  const tx = [['12/02', 'MOBILE DEPOSIT', null, 400.00], ['12/09', 'POS PURCHASE KROGER #331', 61.28, null]];
  let bal = 950; const rows = [];
  for (const t of tx) { bal = Math.round((bal - (t[2] || 0) + (t[3] || 0)) * 100) / 100; rows.push([L(40, t[0]), L(100, t[1]), ...(t[2] ? [R(420, p2(t[2]))] : []), ...(t[3] ? [R(490, p2(t[3]))] : []), R(570, p2(bal))]); }
  const pg = page([[L(40, 'Heartland Savings Bank'), L(360, 'Statement Period 12/01/2025 - 12/31/2025')], null,
    [L(40, 'Beginning Balance'), R(300, '$950.00')], [L(40, 'Balance at end of period'), R(300, '$' + p2(bal - 17.5))], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Debits'), R(490, 'Credits'), R(570, 'Balance')], ...rows, null,
    [L(40, 'Other Activity')], [L(40, 'Date'), L(100, 'Description'), R(490, 'Amount')], [L(40, '12/31'), L(100, 'Overdraft Protection Transfer Fee'), R(490, '15.00')], [L(40, '12/31'), L(100, 'Paper Statement Fee'), R(490, '2.50')]]);
  out.push(['D06', run('D06 opening only + unsigned trailing table', [pg], { rows: [['2025-12-02', 400], ['2025-12-09', -61.28], ['2025-12-31', -15], ['2025-12-31', -2.5]] })]);
}
// D07 Capital One-style card: "- $500.00" with a space, sections Payments/Transactions, past
{
  const pg = page([[L(40, 'Capital One Quicksilver'), L(360, 'Oct 12, 2026 - Nov 11, 2026 | 31 days in Billing Cycle')], null,
    [L(40, 'Previous Balance'), R(300, '$812.40')], [L(40, 'New Balance'), R(300, '$537.13')], null,
    [L(40, 'Payments, Credits and Adjustments')], [L(40, 'Trans Date'), L(100, 'Post Date'), L(160, 'Description'), R(560, 'Amount')],
    [L(40, 'Oct 20'), L(100, 'Oct 20'), L(160, 'CAPITAL ONE AUTOPAY PYMT'), R(560, '- $400.00')], null,
    [L(40, 'Transactions')], [L(40, 'Trans Date'), L(100, 'Post Date'), L(160, 'Description'), R(560, 'Amount')],
    [L(40, 'Oct 14'), L(100, 'Oct 15'), L(160, 'KINDLE SVCS*1A2B3C888-802-3080WA'), R(560, '$9.99')],
    [L(40, 'Nov 2'), L(100, 'Nov 3'), L(160, 'SQ *BLUE BOTTLE COFFEOakland CA'), R(560, '$114.74')]]);
  out.push(['D07', run('D07 Capital One "- $400.00"', [pg], { rows: [['2026-10-20', -400], ['2026-10-14', 9.99], ['2026-11-02', 114.74]], charges: [2, 3] })]);
}
// D08 US checking (Wells Fargo-like) with "Ending daily balance", descriptions with dates inside, totals row, past
{
  const tx = [['11/3', 'Purchase authorized on 11/01 Starbucks Store 0451 Seattle WA S386306', null, 6.45, null], ['11/3', 'ATM Withdrawal authorized on 11/02 1200 Main St Seattle WA', null, 100.00, 2343.55], ['11/14', 'Online Transfer From Savings Ref #Ib0Kxyz12 Everyday Checking', 500.00, null, 2843.55], ['11/28', 'Monthly Service Fee', null, 10.00, 2833.55]];
  const pg = page([[L(40, 'Wells Fargo Everyday Checking'), L(360, 'November 30, 2026')], [L(40, 'Beginning balance on 11/1'), R(300, '$2,450.00')], [L(40, 'Ending balance on 11/30'), R(300, '$2,833.55')], null,
    [L(40, 'Transaction history')], [L(40, 'Date'), L(80, 'Description'), R(410, 'Deposits/'), R(480, 'Withdrawals/'), R(560, 'Ending daily')], [R(410, 'Additions'), R(480, 'Subtractions'), R(560, 'balance')],
    ...tx.map(t => [L(40, t[0]), L(80, t[1].slice(0, 56)), ...(t[2] ? [R(410, p2(t[2]))] : []), ...(t[3] ? [R(480, p2(t[3]))] : []), ...(t[4] ? [R(560, p2(t[4]))] : [])]),
    [L(40, 'Ending balance on 11/30'), R(560, '2,833.55')], [L(40, 'Totals'), R(410, '$500.00'), R(480, '$116.45')]]);
  out.push(['D08', run('D08 Wells Fargo-like daily balance', [pg], { rows: [['2026-11-03', -6.45], ['2026-11-03', -100], ['2026-11-14', 500], ['2026-11-28', -10]] })]);
}
// D09 India SBI-like: Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance, dates "3 Nov 2026"
{
  const tx = [['3 Nov 2026', 'BY TRANSFER-NEFT*HDFC0000001*N307*ACME', 'TRANSFER FROM 3199', null, 45000.00], ['9 Nov 2026', 'TO TRANSFER-UPI/DR/6312/SWIGGY/YESB', 'TRANSFER TO 4897', 520.00, null], ['20 Nov 2026', 'ATM WDL-ATM CASH 1234 MUMBAI', '', 5000.00, null]];
  let bal = 1234.56; const rows = [];
  const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
  for (const t of tx) { bal = Math.round((bal - (t[3] || 0) + (t[4] || 0)) * 100) / 100; rows.push([L(30, t[0]), L(90, t[0]), L(150, t[1].slice(0, 22)), ...(t[2] ? [L(290, t[2].slice(0, 12))] : []), ...(t[3] ? [R(440, lakh(t[3]))] : []), ...(t[4] ? [R(505, lakh(t[4]))] : []), R(575, lakh(bal))]); rows.push([L(150, t[1].slice(22)), ...(t[2] ? [L(290, t[2].slice(12))] : [])]); }
  const pg = page([[L(30, 'State Bank of India'), L(360, 'Account Statement from 1 Nov 2026 to 30 Nov 2026')], [L(30, 'Balance as on 1 Nov 2026 :'), L(200, '1,234.56')], null,
    [L(30, 'Txn Date'), L(90, 'Value Date'), L(150, 'Description'), L(290, 'Ref No./Cheque No.'), R(440, 'Debit'), R(505, 'Credit'), R(575, 'Balance')], ...rows]);
  out.push(['D09', run('D09 SBI-like', [pg], { rows: [['2026-11-03', 45000], ['2026-11-09', -520], ['2026-11-20', -5000]] })]);
}
// D10 UK Nationwide-like: "Date | Description | £Out | £In | £Balance", year rows "2026" inside table, balance on every row
{
  const pg = page([[L(40, 'Nationwide Building Society'), L(360, 'Statement date: 30 November 2026')], [L(40, 'FlexAccount  Sort code 07-01-16')], null,
    [L(40, 'Date'), L(100, 'Description'), R(430, '£Out'), R(500, '£In'), R(570, '£Balance')],
    [L(40, '2026')], [L(40, '01 Nov'), L(100, 'Balance from statement 41'), R(570, '1,045.20')],
    [L(40, '03 Nov'), L(100, 'Contactless Payment COSTA COFFEE'), R(430, '3.40'), R(570, '1,041.80')],
    [L(40, '12 Nov'), L(100, 'Bank credit EMPLOYER LTD'), R(500, '1,850.00'), R(570, '2,891.80')],
    [L(40, '28 Nov'), L(100, 'Direct debit COUNCIL TAX'), R(430, '142.00'), R(570, '2,749.80')],
    [L(40, '30 Nov'), L(100, 'Balance to statement 43'), R(570, '2,749.80')]]);
  out.push(['D10', run('D10 Nationwide-like', [pg], { rows: [['2026-11-03', -3.4], ['2026-11-12', 1850], ['2026-11-28', -142]] })]);
}
// D11 credit-union share draft with check numbers + "Withdrawals" "Deposits" and negative balance (overdrawn) shown with "-"
{
  const pg = page([[L(40, 'Members First Credit Union'), L(360, 'Statement Period: 10/01/26 - 10/31/26')], null,
    [L(40, 'SHARE DRAFT CHECKING 0012')], [L(40, 'Date'), L(90, 'Chk #'), L(130, 'Description'), R(420, 'Withdrawals'), R(490, 'Deposits'), R(570, 'Balance')],
    [L(40, '10/01'), L(130, 'Previous Balance'), R(570, '82.15')],
    [L(40, '10/03'), L(90, '1188'), L(130, 'Check'), R(420, '120.00'), R(570, '-37.85')],
    [L(40, '10/03'), L(130, 'Overdraft Fee'), R(420, '25.00'), R(570, '-62.85')],
    [L(40, '10/15'), L(130, 'ACH Deposit STATE OF TX PAYROLL'), R(490, '1,402.66'), R(570, '1,339.81')],
    [L(40, '10/31'), L(130, 'Ending Balance'), R(570, '1,339.81')]]);
  out.push(['D11', run('D11 CU share draft overdrawn', [pg], { rows: [['2026-10-03', -120], ['2026-10-03', -25], ['2026-10-15', 1402.66]] })]);
}
console.log('\nSUMMARY');
for (const [n, x] of out) console.log(n, x.cls, x.v ? x.v.kind + (x.v.warnings.length ? ' + ' + x.v.warnings.join(',') : '') : '');
