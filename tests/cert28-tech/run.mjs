// cert28 technical probes: realistic synthetic statements (HTML printed to PDF by headless Chrome, plus hand-placed
// text items), parsed with src/parse.js and judged with a model of the page's verdict. Prints one summary line:
// "cert28: N correct, N flagged, N silent".
import { pdfPages, html, m, mi, r2, running, judge, parseStatement } from './lib.mjs';
import { cases as handCases } from './hand.mjs';

const S = []; // { name, html | pages, truth }
const add = (name, blocks, truth, css) => S.push({ name, html: html(blocks, css), truth });
const D = (y, mo, d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// 1. US checking, Chase-like sections with positive amounts, no balance column, checks table, daily ending balance grid.
{
  const dep = [[11, 3, 'Payroll Acme Corp PPD ID: 9111111101', 2450.00], [11, 17, 'Payroll Acme Corp PPD ID: 9111111101', 2450.00], [11, 21, 'Zelle Payment From Maria Lopez Wfct0Zk7Ljq3', 350.00]];
  const chk = [[1041, 11, 9, 820.00], [1042, 11, 23, 500.00]];
  const atm = [[11, 4, 'Card Purchase 11/03 Trader Joe\'s #552 Boston MA Card 4421', 84.12], [11, 8, 'Card Purchase 11/07 Shell Oil 57444 Quincy MA Card 4421', 52.30], [11, 12, 'ATM Withdrawal 11/12 1 Main St Boston MA Card 4421', 100.00], [11, 26, 'Recurring Card Purchase 11/25 Netflix.Com Netflix.Com CA Card 4421', 15.49], [11, 27, 'Card Purchase 11/26 Trader Joe\'s #552 Boston MA Card 4421', 84.12]];
  const ele = [[11, 15, 'Chase Credit Crd Autopay PPD ID: 4760039224', 1200.00], [11, 18, 'Eversource Energy Elec Pymt PPD ID: 1041234567', 143.67], [11, 28, 'Discover E-Payment 4471 Web ID: 2510020270', 540.45]];
  const fee = [[11, 30, 'Monthly Service Fee', 15.00]];
  const rows = [...dep.map(x => ({ date: D(2026, x[0], x[1]), amt: x[3], k: 'd' })), ...chk.map(x => ({ date: D(2026, x[1], x[2]), amt: -x[3] })), ...atm.map(x => ({ date: D(2026, x[0], x[1]), amt: -x[3] })), ...ele.map(x => ({ date: D(2026, x[0], x[1]), amt: -x[3] })), ...fee.map(x => ({ date: D(2026, x[0], x[1]), amt: -x[3] }))];
  const open = 4812.33, sum = r2(rows.reduce((a, x) => a + x.amt, 0)), close = r2(open + sum);
  const tot = a => '$' + m(a.reduce((s, x) => s + x[x.length - 1], 0));
  add('c01-us-chase-sections', [
    { h: 'Sample National Bank' }, { small: 'SAMPLE - generated test data' }, 'November 1, 2026 through November 30, 2026', 'Primary Account: 000000123456789',
    { h: 'CHECKING SUMMARY' }, 'Total Checking',
    { kv: [['Beginning Balance', '$' + m(open)], ['Deposits and Additions', '$' + m(5250)], ['Checks Paid', '-' + m(1320)], ['ATM & Debit Card Withdrawals', '-' + m(336.03)], ['Electronic Withdrawals', '-' + m(1884.12)], ['Fees', '-15.00'], ['Ending Balance', '$' + m(close)]] },
    { table: { title: 'Deposits and Additions', cols: ['Date', 'Description', '#Amount'], rows: dep.map(x => [`${x[0]}/${String(x[1]).padStart(2, '0')}`, x[2], '$' + m(x[3])]), total: ['', 'Total Deposits and Additions', tot(dep)] } },
    { table: { title: 'Checks Paid', cols: ['Check No.', 'Description', 'Date Paid', '#Amount'], rows: chk.map(x => [x[0] + ' ^', '', `${x[1]}/${String(x[2]).padStart(2, '0')}`, '$' + m(x[3])]), total: ['', 'Total Checks Paid', '', tot(chk)] } },
    'Page 1 of 2', { pb: true },
    { table: { title: 'ATM & Debit Card Withdrawals', cols: ['Date', 'Description', '#Amount'], rows: atm.map(x => [`${x[0]}/${String(x[1]).padStart(2, '0')}`, x[2], '$' + m(x[3])]), total: ['', 'Total ATM & Debit Card Withdrawals', tot(atm)] } },
    { table: { title: 'Electronic Withdrawals', cols: ['Date', 'Description', '#Amount'], rows: ele.map(x => [`${x[0]}/${String(x[1]).padStart(2, '0')}`, x[2], '$' + m(x[3])]), total: ['', 'Total Electronic Withdrawals', tot(ele)] } },
    { table: { title: 'Fees', cols: ['Date', 'Description', '#Amount'], rows: fee.map(x => [`${x[0]}/${x[1]}`, x[2], '$' + m(x[3])]), total: ['', 'Total Fees', '$15.00'] } },
    { table: { title: 'Daily Ending Balance', cols: ['Date', '#Amount', 'Date', '#Amount', 'Date', '#Amount'], rows: [['11/03', m(7262.33), '11/04', m(7178.21), '11/08', m(7125.91)], ['11/09', m(6305.91), '11/12', m(6205.91), '11/15', m(5005.91)]] } },
    'Page 2 of 2',
  ], { kind: 'bank', rows: [...rows].sort((a, b) => 0) });
}

// 2. US card, Citi-like horizontal account summary, 2-digit-year billing period, interest table, YTD totals.
{
  const tx = [['10/24', '10/25', 'WHOLEFDS BOS 10234 BOSTON MA', 64.18], ['10/28', '10/29', 'UBER *TRIP HELP.UBER.COM CA', 23.40], ['11/02', '11/02', 'AUTOPAY PAYMENT - THANK YOU', -600.00], ['11/05', '11/06', 'AMAZON MKTPL*2K4LL8 AMZN.COM/BILL WA', 129.99], ['11/09', '11/10', 'CREDIT: AMAZON MKTPL*RETURN AMZN.COM/BILL WA', -23.10], ['11/14', '11/15', 'DELTA AIR 0062391234567 DELTA.COM GA', 412.60], ['11/18', '11/19', 'STARBUCKS STORE 08812 CAMBRIDGE MA', 6.75]];
  const interest = 14.22;
  const prev = 1234.56, purch = r2(64.18 + 23.40 + 129.99 + 412.60 + 6.75), nb = r2(prev - 600 - 23.10 + purch + interest);
  const rows = [...tx.map(x => ({ date: D(2026, +x[0].slice(0, 2), +x[0].slice(3)), amt: x[3] })), { date: '2026-11-20', amt: interest }];
  add('c02-us-card-citi-horizontal', [
    { h: 'Sample Card Services' }, 'Citi-like Rewards+ Card ending in 9876', 'Billing Period: 10/22/26-11/20/26',
    { hsum: [['Previous balance', 'Payments', 'Credits', 'Purchases', 'Cash advances', 'Fees', 'Interest', 'New balance'], ['$' + m(prev), '-$600.00', '-$23.10', '+$' + m(purch), '+$0.00', '+$0.00', '+$' + m(interest), '$' + m(nb)]] },
    { kv: [['Minimum payment due', '$41.00'], ['Payment due date', '12/17/26'], ['Credit Limit', '$5,000'], ['Available credit', '$' + m(5000 - nb)]] },
    { table: { title: 'Account activity', cols: ['Sale Date', 'Post Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], x[2], (x[3] < 0 ? '-$' : '$') + m(Math.abs(x[3]))]) } },
    { table: { title: 'Interest charged', cols: ['Sale Date', 'Post Date', 'Description', '#Amount'], rows: [['', '11/20', 'INTEREST CHARGED TO STANDARD PURCH', '$' + m(interest)]], total: ['', '', 'TOTAL INTEREST FOR THIS PERIOD', '$' + m(interest)] } },
    { h: '2026 totals year-to-date' }, { kv: [['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$88.31']] },
    { table: { title: 'Interest charge calculation', cols: ['Balance type', 'Annual percentage rate (APR)', '#Balance subject to interest rate', '#Interest charge'], rows: [['Purchases', '24.49% (V)', '$1,102.33', '$' + m(interest)], ['Cash advances', '29.49% (V)', '$0.00', '$0.00']] } },
  ], { kind: 'card', rows });
}

// 3. UK current account, HSBC-like: date once per day, balance once per day, overdrawn "D", brought/carried forward, 2 pages.
{
  const days = [[[3, 'DD BRITISH GAS', -64.00], [3, 'VIS TESCO STORES 2211', -38.45]], [[5, 'CR ACME LTD SALARY', 1850.00]], [[7, 'SO RENT J SMITH', -1300.00], [7, ')))  PRET A MANGER', -6.20]], [[12, 'BP HMRC VAT', -1950.00]], [[14, 'TFR FROM SAVINGS 40112233', 600.00], [14, 'VIS AMAZON.CO.UK', -29.99]],
    [[19, 'DD THAMES WATER', -42.10]], [[21, 'CR REFUND JOHN LEWIS', 45.00], [21, 'ATM CASH HSBC', -50.00]], [[25, 'VIS SAINSBURYS S/MKT', -71.33]], [[28, 'BP COUNCIL TAX', -158.00]]];
  const open = 1240.50; let bal = open; const rows = []; const t1 = [], t2 = [];
  days.forEach((day, di) => {
    day.forEach((x, k) => { bal = r2(bal + x[2]); rows.push({ date: D(2026, 11, x[0]), amt: x[2] }); const tgt = di < 5 ? t1 : t2; tgt.push([k === 0 ? `${String(x[0]).padStart(2, '0')} Nov 26` : '', x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', k === day.length - 1 ? (bal < 0 ? m(-bal) + ' D' : m(bal)) : '']); });
  });
  const mid = running(open, rows.slice(0, 8).map(x => x.amt)).pop();
  const pin = r2(rows.filter(x => x.amt > 0).reduce((a, x) => a + x.amt, 0)), pout = r2(-rows.filter(x => x.amt < 0).reduce((a, x) => a + x.amt, 0));
  const fmtB = b => b < 0 ? m(-b) + ' D' : m(b);
  const cols = ['Date', 'Payment type and details', '#Paid out', '#Paid in', '#Balance'];
  add('c03-uk-hsbc-bf-cf-overdrawn', [
    { h: 'Sample Bank UK plc' }, 'Your Statement', 'Sort Code 40-11-22  Account 12345678', '1 November to 30 November 2026',
    { kv: [['Opening Balance', '£' + m(open)], ['Payments In', '£' + m(pin)], ['Payments Out', '£' + m(pout)], ['Closing Balance', '£' + fmtB(bal)]] },
    { table: { cols, rows: [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', m(open)], ...t1, ['', 'BALANCE CARRIED FORWARD', '', '', fmtB(mid)]] } },
    { small: 'Page 1 of 2' }, { pb: true },
    { table: { cols, rows: [['', 'BALANCE BROUGHT FORWARD', '', '', fmtB(mid)], ...t2, ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', fmtB(bal)]] } },
    { small: 'Page 2 of 2. Sample Bank UK plc is authorised by the Prudential Regulation Authority.' },
  ], { kind: 'bank', rows });
}

// 4. Canadian chequing, RBC-like: in-table opening/closing rows, wrapped descriptions, balance once per day, "($)" headers.
{
  const tx = [[2, 'e-Transfer sent\nJOHN DOE  CA3KxQ', -250.00], [2, 'Online Banking payment - 5104\nROGERS', -96.05], [6, 'Payroll Deposit\nACME CANADA INC', 2100.00], [9, 'Contactless Interac purchase - 1123\nLOBLAWS #1029', -142.66], [15, 'Mortgage payment\nRBC ROYAL BANK MTG', -1450.00], [15, 'Interac purchase - 4410 PETRO-CANADA', -61.00], [20, 'Payroll Deposit\nACME CANADA INC', 2100.00], [27, 'Monthly fee', -11.95], [31, 'e-Transfer - Autodeposit\nSARAH LEE', 80.00]];
  const open = 1500.00; const bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: D(2026, 10, x[0]), amt: x[2] }));
  const trs = tx.map((x, i) => [i === 0 || tx[i - 1][0] !== x[0] ? `${String(x[0]).padStart(2, '0')} Oct` : '', x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', i === tx.length - 1 || tx[i + 1][0] !== x[0] ? m(bals[i]) : '']);
  const dep = r2(rows.filter(x => x.amt > 0).reduce((a, x) => a + x.amt, 0)), wd = r2(-rows.filter(x => x.amt < 0).reduce((a, x) => a + x.amt, 0));
  add('c04-ca-rbc-chequing', [
    { h: 'Sample Royal Bank' }, 'Your RBC-style personal banking account statement', 'From October 1, 2026 to October 31, 2026', 'Your account number: 01234-5012345',
    { kv: [['Your opening balance on October 1, 2026', '$' + m(open)], ['Total deposits into your account', '+ ' + m(dep)], ['Total withdrawals from your account', '- ' + m(wd)], ['Your closing balance on October 31, 2026', '= $' + m(bals.at(-1))]] },
    { table: { title: 'Details of your account activity', cols: ['Date', 'Description', '#Cheques & Debits ($)', '#Deposits & Credits ($)', '#Balance ($)'], rows: [['01 Oct', 'Opening Balance', '', '', m(open)], ...trs, ['', 'Closing Balance', '', '', m(bals.at(-1))]] } },
  ], { kind: 'bank', rows });
}

// 5. Australian, CBA-like: CR-marked balances on every row, opening/closing rows, BSB, "01 Oct 2026" dates.
{
  const tx = [[2, 'Direct Credit 301500 ACME PAYROLL PTY LTD', 3120.40], [3, 'Transfer to xx1234 CommBank app Rent', -1850.00], [6, 'Wdl ATM CBA ATM SYDNEY CENTRAL NSW', -200.00], [9, 'Woolworths 1123 Sydney NS AUS Card xx9921 Value Date: 07/10/2026', -94.37], [14, 'Direct Debit 062934 TELSTRA', -89.00], [16, 'Direct Credit 301500 ACME PAYROLL PTY LTD', 3120.40], [22, 'Fast Transfer From J Citizen dinner', 45.00], [30, 'Credit Interest', 1.27], [31, 'Account Fee', -4.00]];
  const open = 2104.33, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: D(2026, 10, x[0]), amt: x[2] }));
  add('c05-au-cba-cr-balances', [
    { h: 'Sample Commonwealth-style Bank' }, 'Smart Access', 'BSB 062-000  Account Number 1234 5678', 'Statement Period 1 Oct 2026 - 31 Oct 2026',
    { table: { cols: ['Date', 'Transaction', '#Debit', '#Credit', '#Balance'], rows: [['01 Oct 2026', 'OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...tx.map((x, i) => [`${String(x[0]).padStart(2, '0')} Oct`, x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? '$' + m(x[2]) : '', '$' + m(bals[i]) + ' CR']), ['31 Oct 2026', 'CLOSING BALANCE', '', '', '$' + m(bals.at(-1)) + ' CR']] } },
    { small: 'Opening balance - Total debits + Total credits = Closing balance' },
  ], { kind: 'bank', rows });
}

// 6. India, HDFC-like: dd/mm/yy, lakh grouping, Chq/Ref and Value Dt columns, long narrations, summary at end.
{
  const tx = [['02/10/26', 'UPI-SWIGGY-SWIGGY@AXISBANK-UTIB0000100-628812345678-PAYMENT FROM PHONE', '0000628812345678', '02/10/26', -486.00], ['03/10/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-SALARY OCT 2026', 'HDFCN52026100312', '03/10/26', 125000.00], ['05/10/26', 'ACH D- TP ACH ICICI PRU LIFE-123456789', '0000003456789012', '05/10/26', -8500.00], ['11/10/26', 'IMPS-628512345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', '0000628512345678', '11/10/26', -32000.00], ['15/10/26', 'POS 416021XXXXXX1234 BIG BAZAAR MUMBAI', '0000428812345678', '15/10/26', -5230.75], ['20/10/26', 'UPI-AMAZON PAY-AMAZONUPI@APL-UTIB0000553-629012345678-ORDER', '0000629012345678', '20/10/26', -12999.00], ['28/10/26', 'INT.PD:50100123456789:01-07-2026 TO 30-09-2026', '0000000000000000', '28/10/26', 1340.00], ['31/10/26', 'CHQ DEP - MICR 3 CLG - BANK OF BARODA', '0000000000045123', '31/10/26', 5500.00]];
  const open = 52340.10, bals = running(open, tx.map(x => x[4]));
  const rows = tx.map(x => ({ date: '20' + x[0].slice(6) + '-' + x[0].slice(3, 5) + '-' + x[0].slice(0, 2), amt: x[4] }));
  const dr = r2(-rows.filter(x => x.amt < 0).reduce((a, x) => a + x.amt, 0)), cr = r2(rows.filter(x => x.amt > 0).reduce((a, x) => a + x.amt, 0));
  add('c06-in-hdfc-lakh', [
    { h: 'SAMPLE BANK LTD' }, 'Account Branch : ANDHERI EAST  IFSC : SMPL0000123', 'Statement From : 01/10/2026 To : 31/10/2026', 'Account No : 50100123456789',
    { table: { cols: ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', '#Withdrawal Amt.', '#Deposit Amt.', '#Closing Balance'], rows: tx.map((x, i) => [x[0], x[1], x[2], x[3], x[4] < 0 ? mi(-x[4]) : '', x[4] > 0 ? mi(x[4]) : '', mi(bals[i])]) } },
    'STATEMENT SUMMARY :-',
    { hsum: [['Opening Balance', 'Dr Count', 'Cr Count', 'Debits', 'Credits', 'Closing Bal'], [mi(open), '5', '3', mi(dr), mi(cr), mi(bals.at(-1))]] },
  ], { kind: 'bank', rows }, '.t td:nth-child(2){width:210px}');
}

// 7. Corporate card, Amex-like: per-cardmember sections with "Total for ..." lines, payments section, Total Amount Due.
{
  const pay = [['11/03/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -2412.00]];
  const a = [['10/30/26', 'MARRIOTT CHICAGO DOWNTOWN CHICAGO IL', 612.84], ['11/02/26', 'UNITED AIRLINES HOUSTON TX', 488.20], ['11/09/26', 'HERTZ RENT-A-CAR CHICAGO IL', 211.47]];
  const b = [['11/04/26', 'ZOOM.US SAN JOSE CA', 149.90], ['11/12/26', 'AWS EMEA AWS.AMAZON.CO WA', 1033.18], ['11/12/26', 'AWS EMEA AWS.AMAZON.CO WA', 1033.18]];
  const prev = 2412.00; const all = [...pay, ...a, ...b]; const nc = r2([...a, ...b].reduce((s, x) => s + x[2], 0)); const nb = r2(prev - 2412 + nc);
  const rows = all.map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c07-us-corporate-card', [
    { h: 'Sample Business Card - Corporate' }, 'Closing Date 11/27/26', 'Account Ending 1-01005',
    { kv: [['Previous Balance', '$' + m(prev)], ['Payments/Credits', '-$' + m(2412)], ['New Charges', '+$' + m(nc)], ['Fees', '+$0.00'], ['New Balance', '=$' + m(nb)], ['Payment Due Date', '12/22/26'], ['Total Amount Due', '$' + m(nb)]] },
    { table: { title: 'Payments', cols: ['Date', 'Description', '#Amount'], rows: pay.map(x => [x[0], x[1], '-$' + m(-x[2])]) } },
    { h: 'New Charges' },
    { table: { title: 'JANE DOE  Card Ending 1-01005', cols: ['Date', 'Description', '#Amount'], rows: a.map(x => [x[0], x[1], '$' + m(x[2])]), total: ['', 'Total for JANE DOE', '$' + m(a.reduce((s, x) => s + x[2], 0))] } },
    { table: { title: 'RAJ PATEL  Card Ending 1-02013', cols: ['Date', 'Description', '#Amount'], rows: b.map(x => [x[0], x[1], '$' + m(x[2])]), total: ['', 'Total for RAJ PATEL', '$' + m(b.reduce((s, x) => s + x[2], 0))] } },
  ], { kind: 'card', rows });
}

// 8. Store card, Synchrony-like: every amount printed positive, payment row by wording, undated interest charge.
{
  const tx = [['10/15', '10/15', 'P9283746AB01', 'MACY\'S HERALD SQ NEW YORK NY', 184.99], ['10/22', '10/22', 'F2837465CD02', 'PAYMENT - THANK YOU', 150.00], ['11/01', '11/02', 'P9283746EF03', 'MACYS.COM ONLINE', 79.98]];
  const prev = 312.40, int = 6.11; const nb = r2(prev + 184.99 - 150 + 79.98 + int);
  const rows = [{ date: '2026-10-15', amt: 184.99 }, { date: '2026-10-22', amt: -150 }, { date: '2026-11-02', amt: 79.98 }, { date: '2026-11-11', amt: int }];
  add('c08-store-card-all-positive', [
    { h: 'Sample Store Credit Card' }, 'Statement Closing Date 11/11/2026', 'Account Number ending in 4410',
    { kv: [['Previous Balance', '$' + m(prev)], ['- Payments', '$150.00'], ['- Other Credits', '$0.00'], ['+ Purchases/Debits', '$' + m(264.97)], ['+ Fees Charged', '$0.00'], ['+ Interest Charged', '$' + m(int)], ['= New Balance', '$' + m(nb)], ['Credit Limit', '$1,500.00'], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/08/2026']] },
    { table: { title: 'Transaction Detail', cols: ['Tran Date', 'Post Date', 'Reference Number', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], x[2], x[3], '$' + m(x[4])]) } },
    { table: { title: 'Fees', cols: ['Tran Date', 'Post Date', 'Reference Number', 'Description', '#Amount'], rows: [], total: ['', '', '', 'TOTAL FEES FOR THIS PERIOD', '$0.00'] } },
    { table: { title: 'Interest Charged', cols: ['Tran Date', 'Post Date', 'Reference Number', 'Description', '#Amount'], rows: [['', '', '', 'INTEREST CHARGE ON PURCHASES', '$' + m(int)]], total: ['', '', '', 'TOTAL INTEREST FOR THIS PERIOD', '$' + m(int)] } },
  ], { kind: 'card', rows });
}

// 9. Rewards card, Chase-Freedom-like: vertical account summary, rewards points box, two-section activity, credits signed.
{
  const pays = [['11/05', 'Payment Thank You-Mobile', -500.00], ['11/12', 'TARGET 00012345 BOSTON MA', -23.45]];
  const pur = [['10/26', 'TST* SWEETGREEN BOSTON MA', 16.85], ['10/29', 'SPOTIFY USA 877-778-1161 NY', 11.99], ['11/03', 'TARGET 00012345 BOSTON MA', 87.12], ['11/15', 'SQ *BLUE BOTTLE COFFEE CAMBRIDGE MA', 7.50], ['11/20', 'COSTCO WHSE #0012 DORCHESTER MA', 214.33]];
  const prev = 812.07; const nb = r2(prev - 523.45 + 337.79);
  const rows = [...pays, ...pur].map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] }));
  add('c09-rewards-card', [
    { h: 'Sample Freedom Rewards Card' }, 'Opening/Closing Date 10/24/26 - 11/23/26', 'Account Number: XXXX XXXX XXXX 5521',
    { h: 'ACCOUNT SUMMARY' }, { kv: [['Previous Balance', '$' + m(prev)], ['Payment, Credits', '-$' + m(523.45)], ['Purchases', '+$' + m(337.79)], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + m(nb)], ['Credit Access Line', '$8,000'], ['Available Credit', '$' + m(8000 - nb)], ['Minimum Payment Due', '$40.00']] },
    { h: 'YOUR REWARDS SUMMARY' }, { kv: [['Previous points balance', '12,340'], ['+ 1 Pt/$ earned on all purchases', '338'], ['Total points available for redemption', '12,678'], ['Cash back balance', '$126.78']] },
    { table: { title: 'Account Activity', cols: ['Date of Transaction', 'Merchant Name or Transaction Description', '#$ Amount'], rows: [['', 'PAYMENTS AND OTHER CREDITS', ''], ...pays.map(x => [x[0], x[1], m(x[2])]), ['', 'PURCHASE', ''], ...pur.map(x => [x[0], x[1], m(x[2])])] } },
    { small: 'Totals Year-to-Date  Total fees charged in 2026 $0.00  Total interest charged in 2026 $0.00' },
  ], { kind: 'card', rows });
}

// 10. Credit union savings: statement crosses New Year, trailing-minus withdrawals, beginning/ending rows, dividend with APY %.
{
  const tx = [['12/20', 'Withdrawal Transfer To Share Draft 0012345-09', -200.00], ['12/31', 'Deposit Dividend 0.750% APY Earned 0.75%', 1.46], ['01/02', 'Deposit ACH ACME PAYROLL', 500.00], ['01/09', 'Withdrawal Home Banking Transfer To Loan 0012345-50', -325.00], ['01/14', 'Deposit Shared Branch CU Service Center', 60.00]];
  const open = 2310.55, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: (x[0].startsWith('12') ? '2026' : '2027') + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] }));
  add('c10-cu-savings-newyear', [
    { h: 'Sample Federal Credit Union' }, 'Statement Period: 12/16/2026 - 01/15/2027', 'Member Number 0012345',
    { h: 'REGULAR SHARE SAVINGS  0012345-00' },
    { table: { cols: ['Date', 'Transaction Description', '#Amount', '#Balance'], rows: [['12/16', 'Beginning Balance', '', m(open)], ...tx.map((x, i) => [x[0], x[1], x[2] < 0 ? m(-x[2]) + '-' : m(x[2]), m(bals[i])]), ['01/15', 'Ending Balance', '', m(bals.at(-1))]] } },
    { kv: [['Dividends Paid Year-to-Date', '18.22'], ['Annual Percentage Yield Earned', '0.75%']] },
  ], { kind: 'bank', rows });
}

// 11. Online bank with a pending section above posted activity.
{
  const pend = [['11/29/2026', 'POS PURCHASE STARBUCKS #1123', '-6.45'], ['11/30/2026', 'ACH DEPOSIT VENMO CASHOUT', '120.00']];
  const tx = [['11/02/2026', 'Direct Deposit ACME CORP PAYROLL', 1980.00], ['11/05/2026', 'POS Purchase KROGER #455', -88.17], ['11/10/2026', 'Bill Pay CITY WATER DEPT', -61.20], ['11/18/2026', 'Transfer to Savings xxxx4421', -400.00], ['11/25/2026', 'Interest Paid', 0.42]];
  const open = 912.44, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c11-pending-section', [
    { h: 'Sample Online Bank' }, 'Interest Checking  ****8812', 'Statement period 11/01/2026 - 11/30/2026',
    { kv: [['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(bals.at(-1))]] },
    { h: 'Pending transactions' }, { small: 'These have not posted yet and are not included in your balance.' },
    { table: { cols: ['Date', 'Description', '#Amount'], rows: pend } },
    { h: 'Activity' },
    { table: { cols: ['Date', 'Description', '#Credits', '#Debits', '#Balance'], rows: tx.map((x, i) => [x[0], x[1], x[2] > 0 ? '$' + m(x[2]) : '', x[2] < 0 ? '$' + m(-x[2]) : '', '$' + m(bals[i])]) } },
  ], { kind: 'bank', rows });
}

// 12. Transfers in/out sections and other debits, positive amounts, summary only (no balance column).
{
  const sec = { 'Deposits': [['11/04', 'Mobile Deposit Ref 77123', 640.00]], 'Transfers In': [['11/07', 'Online Transfer From Savings XXXXX1234', 300.00], ['11/21', 'Zelle From Kim Nguyen', 75.00]], 'Transfers Out': [['11/10', 'Online Transfer To Savings XXXXX1234', 500.00], ['11/24', 'Zelle To Landlord LLC', 1250.00]], 'Other Debits': [['11/12', 'ATM Withdrawal 8712 Main St', 60.00], ['11/30', 'Overdraft Item Fee', 35.00]] };
  const sign = { 'Deposits': 1, 'Transfers In': 1, 'Transfers Out': -1, 'Other Debits': -1 };
  const rows = Object.entries(sec).flatMap(([k, v]) => v.map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: sign[k] * x[2] })));
  const open = 1404.18, close = r2(open + rows.reduce((a, x) => a + x.amt, 0));
  add('c12-transfers-sections', [
    { h: 'Sample Community Bank' }, 'Everyday Checking  Account ending 0091', 'Statement Period November 1, 2026 to November 30, 2026',
    { kv: [['Beginning balance on November 1', '$' + m(open)], ['Ending balance on November 30', '$' + m(close)]] },
    ...Object.entries(sec).map(([k, v]) => ({ table: { title: k, cols: ['Date', 'Description', '#Amount'], rows: v.map(x => [x[0], x[1], m(x[2])]), total: ['', 'Total ' + k.toLowerCase(), m(v.reduce((s, x) => s + x[2], 0))] } })),
  ], { kind: 'bank', rows });
}

// 13. HELOC: advances raise the balance owed, payments lower it.
{
  const tx = [['10/05/2026', 'Advance - Online Transfer to Checking', 'adv', 5000.00], ['10/15/2026', 'Payment - Thank You', 'pay', 450.00], ['10/31/2026', 'Interest Charge', 'adv', 92.18]];
  let b = 12000.00; const bals = tx.map(x => (b = r2(b + (x[2] === 'adv' ? x[3] : -x[3]))));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] === 'adv' ? -x[3] : x[3] }));
  add('c13-heloc', [
    { h: 'Sample Bank Home Equity Line of Credit' }, 'Statement Period 10/01/2026 - 10/31/2026', 'Loan Number 7700123',
    { kv: [['Credit Limit', '$50,000.00'], ['Available Credit', '$' + m(50000 - bals.at(-1))], ['Previous Balance', '$12,000.00'], ['New Balance', '$' + m(bals.at(-1))], ['Minimum Payment Due', '$450.00'], ['Payment Due Date', '11/25/2026']] },
    { table: { cols: ['Date', 'Description', '#Advances', '#Payments', '#Balance'], rows: tx.map((x, i) => [x[0], x[1], x[2] === 'adv' ? m(x[3]) : '', x[2] === 'pay' ? m(x[3]) : '', m(bals[i])]) } },
  ], { kind: 'loan', rows });
}

// 14. Wells-Fargo-like, 2 pages, page 2 without repeated headings, ending daily balance, check numbers column.
{
  const tx = [[1, '', 'Purchase authorized on 09/30 Safeway #1234 Oakland CA S386273', 0, 62.18], [2, '', 'Edeposit IN Branch/Store 10/02/26 11:02:13 Am 1 Main St', 900.00, 0], [2, '1180', 'Check', 0, 315.00], [6, '', 'Recurring Payment authorized on 10/05 Comcast 800-266-2278 CA', 0, 89.99], [9, '', 'Acme Payroll Dir Dep 261009 xxxxx1234', 2210.55, 0], [13, '', 'Online Transfer to Smith J Everyday Savings xxxxxx5512 Ref #Ib0Lp', 0, 500.00],
    [16, '', 'ATM Withdrawal authorized on 10/16 1 Broadway Oakland CA', 0, 200.00], [20, '', 'PG&E Web Online Pmt 261020 xxxxx99', 0, 142.07], [23, '', 'Acme Payroll Dir Dep 261023 xxxxx1234', 2210.55, 0], [27, '1181', 'Check', 0, 1650.00], [30, '', 'Monthly Service Fee', 0, 10.00], [30, '', 'Monthly Service Fee Waiver', 10.00, 0]];
  const open = 1312.40; const amts = tx.map(x => r2(x[3] - x[4])); const bals = running(open, amts);
  const rows = tx.map((x, i) => ({ date: D(2026, 10, x[0]), amt: amts[i] }));
  const trs = tx.map((x, i) => [`10/${x[0]}`, x[1], x[2], x[3] ? m(x[3]) : '', x[4] ? m(x[4]) : '', i === tx.length - 1 || tx[i + 1][0] !== x[0] ? m(bals[i]) : '']);
  const cols = ['Date', 'Check Number', 'Description', '#Deposits/ Credits', '#Withdrawals/ Debits', '#Ending daily balance'];
  add('c14-wf-two-pages-noheader', [
    { h: 'Sample Everyday Checking' }, 'October 1, 2026 - October 31, 2026', 'Account number: 1234567890',
    { kv: [['Beginning balance on 10/1', '$' + m(open)], ['Deposits/Credits', m(5331.10)], ['Withdrawals/Debits', '- ' + m(2969.24)], ['Ending balance on 10/31', '$' + m(bals.at(-1))]] },
    { table: { title: 'Transaction history', cols, rows: trs.slice(0, 7) } },
    { small: 'Continued on next page' }, { pb: true },
    'Transaction history (continued)',
    { table: { cols, rows: trs.slice(7), noHead: true, total: ['', '', 'Ending balance on 10/31', '', '', m(bals.at(-1))] } },
    { small: 'Totals  ' + m(5331.10) + '  ' + m(2969.24) },
  ], { kind: 'bank', rows });
}

// 15. Fintech, Monzo-like: newest first, signed amounts, dd/mm/yyyy, balance column, no opening/closing labels.
{
  const tx = [['02/11/2026', 'Tesco Stores', -23.40], ['03/11/2026', 'Transfer from J SMITH', 250.00], ['05/11/2026', 'TfL Travel Charge', -8.10], ['13/11/2026', 'Pret A Manger', -5.95], ['20/11/2026', 'ACME LTD Salary', 2100.00], ['22/11/2026', 'Octopus Energy', -96.00], ['28/11/2026', 'Deliveroo', -18.75]];
  const open = 412.88, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(3, 5) + '-' + x[0].slice(0, 2), amt: x[2] })).reverse();
  add('c15-uk-fintech-newest-first', [
    { h: 'Sample Digital Bank' }, 'Personal Account statement', 'Sort code 04-00-04  Account number 12345678', '01/11/2026 - 30/11/2026',
    { kv: [['Balance on 01/11/2026', '£' + m(open)], ['Balance on 30/11/2026', '£' + m(bals.at(-1))]] },
    { table: { cols: ['Date', 'Description', '#(GBP) Amount', '#(GBP) Balance'], rows: tx.map((x, i) => [x[0], x[1], m(x[2]), m(bals[i])]).reverse() } },
  ], { kind: 'bank', rows });
}

// 16. Savings with an interest-rate tier table and interest summary lines inside the activity table.
{
  const tx = [['11/01/2026', 'Online Transfer From Checking ...4410', 0, 1000.00], ['11/14/2026', 'Withdrawal - Online Transfer To Checking ...4410', 250.00, 0], ['11/30/2026', 'Interest Paid', 0, 41.37]];
  const open = 12040.11; const amts = tx.map(x => r2(x[3] - x[2])); const bals = running(open, amts);
  const rows = tx.map((x, i) => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: amts[i] }));
  add('c16-savings-rate-tiers', [
    { h: 'Sample High Yield Savings' }, 'Statement Period: 11/01/2026 to 11/30/2026',
    { kv: [['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(bals.at(-1))]] },
    { table: { title: 'Interest rate summary', cols: ['Balance tier', '#Interest rate', '#APY'], rows: [['$0.00 - $9,999.99', '4.02%', '4.10%'], ['$10,000.00 and above', '4.11%', '4.20%']] } },
    { table: { title: 'Account activity', cols: ['Date', 'Description', '#Withdrawals', '#Deposits', '#Balance'], rows: [...tx.map((x, i) => [x[0], x[1], x[2] ? m(x[2]) : '', x[3] ? m(x[3]) : '', m(bals[i])]), ['', 'Interest paid this period', '', '41.37', ''], ['', 'Interest paid year to date', '', '402.18', '']] } },
  ], { kind: 'bank', rows });
}

// 17. Australian card, payments marked CR, charges unmarked, horizontal-ish summary with "Closing balance".
{
  const tx = [['03 Oct', 'COLES 0721 MELBOURNE', 84.20], ['07 Oct', 'PAYMENT RECEIVED, THANK YOU', -1000.00], ['11 Oct', 'QANTAS AIRWAYS MASCOT', 612.00], ['19 Oct', 'UBER *EATS SYDNEY', 31.45], ['24 Oct', 'REFUND BUNNINGS 380000', -45.00], ['28 Oct', 'INTERNATIONAL TRANSACTION FEE', 3.20]];
  const open = 1210.55; const close = r2(open + tx.reduce((a, x) => a + x[2], 0));
  const rows = tx.map(x => ({ date: D(2026, 10, +x[0].slice(0, 2)), amt: x[2] }));
  add('c17-au-card-cr-payments', [
    { h: 'Sample Low Rate Credit Card' }, 'Statement Period 01 Oct 2026 to 31 Oct 2026', 'Card number 4321 XXXX XXXX 1234',
    { kv: [['Opening balance', '$' + m(open)], ['Closing balance', '$' + m(close)], ['Minimum payment', '$' + m(close * 0.02)], ['Due date', '25 Nov 2026'], ['Credit limit', '$6,000.00']] },
    { table: { title: 'Transactions', cols: ['Date', 'Transaction details', '#Amount (A$)'], rows: tx.map(x => [x[0], x[1], x[2] < 0 ? m(-x[2]) + ' CR' : m(x[2])]) } },
  ], { kind: 'card', rows });
}

// 18. Bank statement mentioning a linked debit card and an overdraft line of credit box; balance column.
{
  const tx = [['11/02', 'VISA DEBIT PURCHASE CARD 4421 STOP & SHOP', -76.18], ['11/06', 'DEPOSIT - ACME PAYROLL', 1640.00], ['11/09', 'VISA DEBIT PURCHASE CARD 4421 AMAZON MKTPL', -38.99], ['11/15', 'ONLINE PMT CAPITAL ONE CRCARDPMT', -350.00], ['11/22', 'OVERDRAFT PROTECTION TRANSFER FROM LOC', 100.00], ['11/22', 'VISA DEBIT PURCHASE CARD 4421 BEST BUY', -899.99]];
  const open = 302.15, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] }));
  add('c18-bank-linked-card-od-loc', [
    { h: 'Sample Savings Bank' }, 'Free Checking Account 000123', 'Statement Period 11/01/2026 through 11/30/2026',
    { kv: [['Previous Balance', '$' + m(open)], ['Deposits/Credits', '$1,740.00'], ['Withdrawals/Debits', '$1,365.16'], ['Ending Balance', '$' + m(bals.at(-1))]] },
    { h: 'Overdraft Line of Credit' }, { kv: [['Credit Limit', '$1,000.00'], ['Available Credit', '$900.00'], ['Amount owed', '$100.00']] },
    { small: 'Your Visa Debit Card ending 4421 is linked to this account.' },
    { table: { cols: ['Date', 'Description', '#Withdrawals', '#Deposits', '#Balance'], rows: tx.map((x, i) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(bals[i])]) } },
  ], { kind: 'bank', rows });
}

// 19. Combined statement: checking and savings on one statement (documented limit): must not be green-and-wrong.
{
  const c = [['11/03', 'Payroll', 1500.00], ['11/09', 'Rent', -1200.00]], s = [['11/09', 'Transfer from checking', 200.00], ['11/30', 'Interest', 0.81]];
  const co = 800, so = 5000; const cb = running(co, c.map(x => x[2])), sb = running(so, s.map(x => x[2]));
  const rows = [...c, ...s].map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] }));
  add('c19-combined-checking-savings', [
    { h: 'Sample Bank' }, 'Combined Statement  November 1, 2026 - November 30, 2026',
    { h: 'Checking 0012' }, { kv: [['Beginning Balance', m(co)], ['Ending Balance', m(cb.at(-1))]] },
    { table: { cols: ['Date', 'Description', '#Amount', '#Balance'], rows: c.map((x, i) => [x[0], x[1], m(x[2]), m(cb[i])]) } },
    { h: 'Savings 0099' }, { kv: [['Beginning Balance', m(so)], ['Ending Balance', m(sb.at(-1))]] },
    { table: { cols: ['Date', 'Description', '#Amount', '#Balance'], rows: s.map((x, i) => [x[0], x[1], m(x[2]), m(sb[i])]) } },
  ], { kind: 'bank', rows });
}

// 20. Signed amount column, no balances, only money-in / money-out totals.
{
  const tx = [['11/01/2026', 'Stripe Transfer ST-K2L9', 1204.50], ['11/03/2026', 'Gusto Payroll', -2800.00], ['11/08/2026', 'Stripe Transfer ST-P0Q1', 3320.18], ['11/15/2026', 'Google Workspace', -72.00], ['11/22/2026', 'AWS', -312.44]];
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c20-signed-inout-totals', [
    { h: 'Sample Business Banking' }, 'Business Checking ••7712', 'Statement period: Nov 1, 2026 - Nov 30, 2026',
    { kv: [['Total deposits', '$' + m(4524.68)], ['Total withdrawals', '$' + m(3184.44)]] },
    { table: { cols: ['Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], (x[2] < 0 ? '-$' : '$') + m(Math.abs(x[2]))]) } },
  ], { kind: 'bank', rows });
}

// 21. US card with fees section, foreign transaction fees, undated interest, autopay credit, and a duplicate-looking
// pair of genuine identical charges.
{
  const tx = [['10/03', 'NETFLIX.COM LOS GATOS CA', 15.49], ['10/03', 'NETFLIX.COM LOS GATOS CA', 15.49], ['10/08', 'AUTOMATIC PAYMENT - THANK YOU', -1000.00], ['10/12', 'HOTEL LE MARAIS PARIS FR', 344.10], ['10/12', 'FOREIGN TRANSACTION FEE', 10.32], ['10/19', 'SHELL OIL 57442 AUSTIN TX', 48.00]];
  const late = ['10/20', 'LATE FEE', 32.00], int = 22.18; const prev = 1520.00; const nb = r2(prev + tx.reduce((a, x) => a + x[2], 0) + 32 + int);
  const rows = [...tx, late].map(x => ({ date: D(2026, 10, +x[0].slice(3)), amt: x[2] })).concat([{ date: '2026-10-31', amt: int }]);
  add('c21-card-fees-interest-dupes', [
    { h: 'Sample Cash Rewards Visa' }, 'Statement Closing Date October 31, 2026', 'Billing cycle October 1, 2026 - October 31, 2026',
    { kv: [['Previous Balance', '$' + m(prev)], ['Payments and Other Credits', '-$1,000.00'], ['Purchases and Adjustments', '$' + m(423.08)], ['Fees Charged', '$' + m(42.32)], ['Interest Charged', '$' + m(int)], ['New Balance Total', '$' + m(nb)], ['Minimum Payment Due', '$' + m(60)], ['Payment Due Date', '11/25/2026']] },
    { table: { title: 'Transactions', cols: ['Transaction Date', 'Posting Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[0], x[1], m(x[2])]), total: ['', '', 'TOTAL PURCHASES AND ADJUSTMENTS FOR THIS PERIOD', m(423.08)] } },
    { table: { title: 'Fees', cols: ['Transaction Date', 'Posting Date', 'Description', '#Amount'], rows: [[late[0], late[0], late[1], m(late[2])]], total: ['', '', 'TOTAL FEES FOR THIS PERIOD', m(32)] } },
    { table: { title: 'Interest Charged', cols: ['Transaction Date', 'Posting Date', 'Description', '#Amount'], rows: [['', '', 'INTEREST CHARGED ON PURCHASES', m(int)]], total: ['', '', 'TOTAL INTEREST FOR THIS PERIOD', m(int)] } },
  ], { kind: 'card', rows });
}

// 22. Personal loan with signed amounts against the amount owed (payment negative, interest positive).
{
  const tx = [['10/01/2026', 'Interest', 61.22], ['10/05/2026', 'Payment Received', -450.00], ['10/20/2026', 'Late Charge', 25.00]];
  const open = 9280.10, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: -x[2] }));
  add('c22-personal-loan', [
    { h: 'Sample Lending Personal Loan' }, 'Statement Date 10/31/2026', 'Loan Number 5550012', 'Statement period 10/01/2026 to 10/31/2026',
    { kv: [['Previous Balance', '$' + m(open)], ['Principal Balance', '$' + m(bals.at(-1))], ['Payment Due', '$450.00']] },
    { table: { cols: ['Date', 'Description', '#Amount', '#Balance'], rows: tx.map((x, i) => [x[0], x[1], m(x[2]), m(bals[i])]) } },
  ], { kind: 'loan', rows });
}


// 23. Credit-union checking with one signed amount column (no balance column) that also prints a Visa card's summary box.
{
  const tx = [['12/01/2025', 'ACH CREDIT ACME CORP PAYROLL', 1625.00], ['12/03/2025', 'POS WITHDRAWAL HANNAFORD #8812', -92.45], ['12/08/2025', 'SHARE DRAFT #1203', -640.00], ['12/12/2025', 'ZELLE FROM J DOE', 60.00], ['12/19/2025', 'ACH DEBIT NATIONAL GRID', -118.30], ['12/26/2025', 'ACH CREDIT ACME CORP PAYROLL', 1625.00]];
  const open = 433.12, close = r2(open + tx.reduce((a, x) => a + x[2], 0));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c23-cu-checking-with-visa-box', [
    { h: 'Sample Teachers Federal Credit Union' }, 'Statement Period 12/01/2025 - 12/31/2025', 'Member 0045123',
    { h: 'Checking 0045123-10' }, { kv: [['Previous Balance', m(open)], ['New Balance', m(close)]] },
    { table: { cols: ['Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], m(x[2])]) } },
    { h: 'Visa Platinum 4410' }, { kv: [['Minimum Payment Due', '$35.00'], ['Payment Due Date', '01/15/2026'], ['Credit Limit', '$5,000.00']] },
  ], { kind: 'bank', rows });
}


// 23b. Same layout as 23, but deposits are worded without payroll/deposit words (ACH credit, Zelle): follow the suggested answer.
{
  const tx = [['12/01/2025', 'ACH CREDIT ACME CORP', 1625.00], ['12/03/2025', 'POS WITHDRAWAL HANNAFORD #8812', -92.45], ['12/08/2025', 'SHARE DRAFT #1203', -640.00], ['12/12/2025', 'ZELLE FROM J DOE', 60.00], ['12/19/2025', 'ACH DEBIT NATIONAL GRID', -118.30], ['12/26/2025', 'ACH CREDIT ACME CORP', 1625.00]];
  const open = 433.12, close = r2(open + tx.reduce((a, x) => a + x[2], 0));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c23b-cu-checking-visa-box-plain-credits', [
    { h: 'Sample Teachers Federal Credit Union' }, 'Statement Period 12/01/2025 - 12/31/2025', 'Member 0045123',
    { h: 'Checking 0045123-10' }, { kv: [['Previous Balance', m(open)], ['New Balance', m(close)]] },
    { table: { cols: ['Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], m(x[2])]) } },
    { h: 'Visa Platinum 4410' }, { kv: [['Minimum Payment Due', '$35.00'], ['Payment Due Date', '01/15/2026'], ['Credit Limit', '$5,000.00']] },
  ], { kind: 'bank', rows });
}

// 24. Prepaid card account (money you hold): loads positive, purchases negative, opening/closing balances, no credit terms.
{
  const tx = [['11/02/2025', 'DIRECT DEPOSIT LOAD ACME', 820.00], ['11/04/2025', 'PURCHASE WALGREENS #3321', -24.18], ['11/09/2025', 'PURCHASE AMAZON.COM', -61.40], ['11/15/2025', 'ATM WITHDRAWAL FEE', -2.50], ['11/20/2025', 'PURCHASE SHELL OIL', -38.00]];
  const open = 12.40, close = r2(open + tx.reduce((a, x) => a + x[2], 0));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c24-prepaid-visa-card', [
    { h: 'Sample Prepaid Visa Card' }, 'Cardholder statement  Card ending 7781', 'Statement period 11/01/2025 - 11/30/2025',
    { kv: [['Beginning balance', '$' + m(open)], ['Ending balance', '$' + m(close)]] },
    { table: { title: 'Card activity', cols: ['Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], (x[2] < 0 ? '-$' : '$') + m(Math.abs(x[2]))]) } },
  ], { kind: 'bank', rows });
}

// 25. UK credit card crossing New Year (period in the past): payments marked CR, "Statement date", day-month dates.
{
  const tx = [['17 Dec', 'AMAZON MARKETPLACE LONDON', 34.99], ['23 Dec', 'JOHN LEWIS OXFORD ST', 210.00], ['02 Jan', 'PAYMENT RECEIVED - THANK YOU', -500.00], ['05 Jan', 'TRAINLINE.COM', 48.60], ['11 Jan', 'JOHN LEWIS REFUND', -40.00]];
  const open = 812.44, close = r2(open + tx.reduce((a, x) => a + x[2], 0));
  const rows = tx.map(x => ({ date: (x[0].endsWith('Dec') ? '2025-12-' : '2026-01-') + x[0].slice(0, 2), amt: x[2] }));
  add('c25-uk-card-new-year', [
    { h: 'Sample Barclay-style Credit Card' }, 'Statement date 15 January 2026', 'Statement period 16 Dec 2025 - 15 Jan 2026',
    { kv: [['Previous balance', '£' + m(open)], ['New balance', '£' + m(close)], ['Minimum payment', '£25.00'], ['Payment due date', '10 Feb 2026'], ['Credit limit', '£3,000.00']] },
    { table: { title: 'Your transactions', cols: ['Date', 'Description', '#Amount'], rows: tx.map(x => [x[0], x[1], x[2] < 0 ? m(-x[2]) + ' CR' : m(x[2])]) } },
  ], { kind: 'card', rows });
}

// 26. Credit-union share draft with a "Checks cleared" summary after the activity table (rows repeated).
{
  const tx = [['10/02/2025', 'DEPOSIT ACME PAYROLL', 1210.00, ''], ['10/06/2025', 'CHECK 501', -85.00, '501'], ['10/14/2025', 'CHECK 502', -1100.00, '502'], ['10/20/2025', 'POS PURCHASE PRICE CHOPPER', -66.10, ''], ['10/28/2025', 'CHECK 503', -40.00, '503']];
  const open = 310.00, bals = running(open, tx.map(x => x[2]));
  const rows = tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c26-cu-checks-cleared-summary', [
    { h: 'Sample Community Credit Union' }, 'Statement Period 10/01/2025 - 10/31/2025',
    { kv: [['Beginning Balance', m(open)], ['Ending Balance', m(bals.at(-1))]] },
    { table: { title: 'Share Draft Activity', cols: ['Date', 'Description', '#Amount', '#Balance'], rows: tx.map((x, i) => [x[0], x[1], m(x[2]), m(bals[i])]) } },
    { table: { title: 'Checks Cleared', cols: ['Date', 'Description', '#Amount'], rows: tx.filter(x => x[3]).map(x => [x[0], x[1], m(x[2])]) } },
  ], { kind: 'bank', rows });
}

// 27. Online account-history printout: newest first, two pending rows at the top without a balance, no opening/closing.
{
  const tx = [['10/03/2025', 'ONLINE TRANSFER FROM SAVINGS', 200.00], ['10/07/2025', 'DEBIT CARD PURCHASE CVS 1123', -18.44], ['10/09/2025', 'ACH PAYROLL ACME', 990.00], ['10/12/2025', 'DEBIT CARD PURCHASE TARGET', -74.99]];
  const bals = running(1022.10, tx.map(x => x[2]));
  const pend = [['10/14/2025', 'PENDING - DEBIT CARD PURCHASE STARBUCKS', -5.25], ['10/13/2025', 'PENDING - DEBIT CARD PURCHASE UBER', -14.80]];
  const rows = [...tx].reverse().map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] }));
  add('c27-online-history-pending-top', [
    { h: 'Sample Bank Online Banking' }, 'Account activity - Checking ...1201', 'Printed 10/14/2025',
    { table: { cols: ['Date', 'Description', '#Amount', '#Balance'], rows: [...pend.map(x => [x[0], x[1], m(x[2]), '']), ...[...tx].reverse().map((x, i) => [x[0], x[1], m(x[2]), m(bals[tx.length - 1 - i])])] } },
  ], { kind: 'bank', rows, pendingRows: pend.length });
}

// ---------------------------------------------------------------- run
let correct = 0, flagged = 0, silent = 0; const out = [];
for (const s of S) {
  let pages; try { pages = await pdfPages(s.name, s.html); } catch (e) { out.push(`${s.name}: PDF error ${e.message}`); flagged++; continue; }
  let res; try { res = parseStatement(pages); } catch (e) { out.push(`${s.name}: parse threw ${e.message}`); flagged++; continue; }
  const j = judge(s.name, res, s.truth);
  out.push(`== ${s.name}: ${j.cls.toUpperCase()}`, ...j.lines.map(x => '  ' + x));
  if (j.cls === 'silent') silent++; else if (j.cls === 'flagged') flagged++; else correct++;
}
for (const c of handCases) {
  const res = parseStatement(c.pages);
  const j = judge(c.name, res, c.truth);
  out.push(`== ${c.name}: ${j.cls.toUpperCase()}`, ...j.lines.map(x => '  ' + x));
  if (j.cls === 'silent') silent++; else if (j.cls === 'flagged') flagged++; else correct++;
}
console.log(out.join('\n'));
console.log(`cert28: ${correct} correct, ${flagged} flagged, ${silent} silent`);
