// cert23 probe statements. Each returns { id, truth, html, expected: [{date, amount}] (export signs: money out negative,
// card charges negative), opening, closing }.
import { m, page } from './lib.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (y, mo, d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const r2 = v => Math.round(v * 100) / 100;
const sum = a => r2(a.reduce((s, x) => s + x, 0));
function run(open, txs) { let b = open; return txs.map(t => (b = r2(b + t.a), { ...t, bal: b })); }
const exp = (txs, y = 2026) => txs.map(t => ({ date: t.iso || iso(y, t.mo, t.d), amount: r2(t.a) }));

export const specs = [];
const S = f => specs.push(f);

// S01 US checking, Chase-like: sections with positive amounts, checks table with date after description, daily ending balance grid, 2 pages
S(() => {
  const dep = [{ mo: 11, d: 3, desc: 'PAYROLL ACME CORP PPD ID: 9876543210', a: 2450.00 }, { mo: 11, d: 14, desc: 'Remote Online Deposit 1', a: 375.25 }, { mo: 11, d: 17, desc: 'PAYROLL ACME CORP PPD ID: 9876543210', a: 2450.00 }, { mo: 11, d: 25, desc: 'Zelle Payment From J Rivera 21055551', a: 126.85 }];
  const chk = [{ no: '1043', mo: 11, d: 8, a: -1650.00 }, { no: '1044', mo: 11, d: 21, a: -82.40 }];
  const wd = [{ mo: 11, d: 2, desc: 'Card Purchase 11/01 Whole Foods Market Austin TX Card 4471', a: -88.19 }, { mo: 11, d: 4, desc: 'Recurring Card Purchase 11/04 Netflix.Com Los Gatos CA Card 4471', a: -15.49 },
    { mo: 11, d: 6, desc: 'Austin Energy Bill Pay PPD ID: 1746000000', a: -142.77 }, { mo: 11, d: 10, desc: 'Card Purchase 11/09 Total Wine & More Austin TX Card 4471', a: -64.32 },
    { mo: 11, d: 12, desc: 'Online Transfer To Sav ...8812 Transaction#: 18273645', a: -500.00 }, { mo: 11, d: 15, desc: 'ATM Withdrawal 11/15 6th & Congress Austin TX Card 4471', a: -200.00 },
    { mo: 11, d: 18, desc: 'Card Purchase 11/17 H-E-B #112 Austin TX Card 4471', a: -131.06 }, { mo: 11, d: 22, desc: 'Geico Auto Payment PPD ID: 9000000001', a: -118.40 }, { mo: 11, d: 28, desc: 'Card Purchase 11/27 Shell Oil 5744 Austin TX Card 4471', a: -48.90 }];
  const fees = [{ mo: 11, d: 30, desc: 'Monthly Service Fee', a: -12.00 }];
  const open = 3184.61, all = [...dep, ...chk, ...wd, ...fees], close = r2(open + sum(all.map(t => t.a)));
  const c3 = [{ h: 'DATE', w: 60 }, { h: 'DESCRIPTION', w: 420 }, { h: 'AMOUNT', w: 90, al: 'right' }];
  const html = page([
    '<div style="font-size:14pt;font-weight:bold">Chase Total Checking</div><div>November 1, 2026 through November 30, 2026</div><div>Primary Account: 000000123456789</div>',
    '<h3>CHECKING SUMMARY</h3>', { cls: 'sum', noHead: true, cols: [{ w: 220 }, { w: 80, al: 'right' }, { w: 100, al: 'right' }], rows: [['Beginning Balance', '', m(open, { cur: '$' })], ['Deposits and Additions', '4', m(sum(dep.map(t => t.a)))], ['Checks Paid', '2', m(sum(chk.map(t => t.a)))], ['Electronic Withdrawals', '9', m(sum(wd.map(t => t.a)))], ['Fees', '1', m(sum(fees.map(t => t.a)))], ['Ending Balance', '16', m(close, { cur: '$' })]] },
    '<h3>DEPOSITS AND ADDITIONS</h3>', { cols: c3, rows: [...dep.map(t => [`${t.mo}/${String(t.d).padStart(2, '0')}`, t.desc, m(t.a, { cur: '$' })]), ['', '<b>Total Deposits and Additions</b>', '<b>' + m(sum(dep.map(t => t.a)), { cur: '$' }) + '</b>']] },
    '<h3>CHECKS PAID</h3>', { cols: [{ h: 'CHECK NO.', w: 80 }, { h: 'DESCRIPTION', w: 250 }, { h: 'DATE PAID', w: 80 }, { h: 'AMOUNT', w: 90, al: 'right' }], rows: [...chk.map(t => [t.no + ' ^', '', `${t.mo}/${String(t.d).padStart(2, '0')}`, m(-t.a, { cur: '$' })]), ['', '<b>Total Checks Paid</b>', '', '<b>' + m(-sum(chk.map(t => t.a)), { cur: '$' }) + '</b>']] },
    { pagebreak: true },
    '<h3>ELECTRONIC WITHDRAWALS</h3>', { cols: c3, rows: [...wd.map(t => [`${t.mo}/${String(t.d).padStart(2, '0')}`, t.desc, m(-t.a, { cur: '$' })]), ['', '<b>Total Electronic Withdrawals</b>', '<b>' + m(-sum(wd.map(t => t.a)), { cur: '$' }) + '</b>']] },
    '<h3>FEES</h3>', { cols: c3, rows: [...fees.map(t => [`${t.mo}/${t.d}`, t.desc, m(-t.a, { cur: '$' })]), ['', '<b>Total Fees</b>', '<b>' + m(-sum(fees.map(t => t.a)), { cur: '$' }) + '</b>']] },
    '<h3>DAILY ENDING BALANCE</h3>', { cols: [{ h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, al: 'right' }, { h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, al: 'right' }], rows: [['11/02', '3,096.42', '11/17', '3,331.56'], ['11/03', '5,546.42', '11/18', '3,200.50']] },
    '<p>A $12.00 Monthly Service Fee was charged. You can avoid it with $1,500 minimum daily balance.</p>',
  ]);
  return { id: 'S01-us-chase-sections-2page', truth: 'bank', html, expected: exp(all), opening: open, closing: close };
});

// S02 US checking, Wells-like: Deposits/Credits and Withdrawals/Debits columns, ending daily balance on last row of day, header wraps
S(() => {
  const open = 1532.10;
  const t = [{ mo: 11, d: 2, no: '', desc: 'Purchase authorized on 10/31 Safeway #1234 Portland OR S3863050', a: -54.21 }, { mo: 11, d: 2, desc: 'Comcast 800-266-2278 Cable Pymt 1234567', a: -89.99 },
    { mo: 11, d: 4, desc: 'Direct Dep Oregon Health Payroll 110426', a: 1987.44 }, { mo: 11, d: 7, no: '312', desc: 'Check', a: -400.00 }, { mo: 11, d: 7, desc: 'ATM Withdrawal authorized on 11/07 1001 SW 5th Ave Portland OR', a: -60.00 },
    { mo: 11, d: 12, desc: 'Venmo Cashout 1028374655 Pat Lee', a: 45.00 }, { mo: 11, d: 15, desc: 'Purchase authorized on 11/14 Fred-Meyer #0123 Portland OR', a: -112.37 }, { mo: 11, d: 18, desc: 'Direct Dep Oregon Health Payroll 111826', a: 1987.44 },
    { mo: 11, d: 18, desc: 'Online Transfer to Way2Save ref #IB0ABCDE12 xxxxxx4321', a: -300.00 }, { mo: 11, d: 23, desc: 'Pacific Power Utility Pymt 99887766', a: -77.15 }, { mo: 11, d: 30, desc: 'Monthly Service Fee', a: -10.00 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const tr = rows.map((x, i) => [`${x.mo}/${x.d}`, x.no || '', x.desc, x.a > 0 ? m(x.a) : '', x.a < 0 ? m(-x.a) : '', (i === rows.length - 1 || rows[i + 1].d !== x.d) ? m(x.bal) : '']);
  const html = page([
    '<div style="font-size:13pt"><b>Everyday Checking</b></div><div>Statement period activity summary  November 1, 2026 - November 30, 2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 240 }, { w: 100, al: 'right' }], rows: [['Beginning balance on 11/1', '$' + m(open)], ['Deposits/Credits', m(sum(t.filter(x => x.a > 0).map(x => x.a)))], ['Withdrawals/Debits', '- ' + m(-sum(t.filter(x => x.a < 0).map(x => x.a)))], ['Ending balance on 11/30', '$' + m(close)]] },
    '<h3>Transaction history</h3>',
    { cols: [{ h: 'Date', w: 45 }, { h: 'Check<br>Number', w: 50 }, { h: 'Description', w: 290 }, { h: 'Deposits/<br>Credits', w: 70, al: 'right' }, { h: 'Withdrawals/<br>Debits', w: 75, al: 'right' }, { h: 'Ending daily<br>balance', w: 75, al: 'right' }], rows: [...tr, ['', '', '<b>Totals</b>', '<b>$' + m(sum(t.filter(x => x.a > 0).map(x => x.a))) + '</b>', '<b>$' + m(-sum(t.filter(x => x.a < 0).map(x => x.a))) + '</b>', '']] },
    '<p>The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</p>',
  ]);
  return { id: 'S02-us-wells-daily-balance-wrapheader', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S03 UK current account, Barclays-like: date printed once per day, Money out / Money in / Balance, start/end balance rows, page 2 repeats header
S(() => {
  const open = 845.20;
  const t = [{ mo: 11, d: 3, desc: 'Card Payment to Tesco Stores 3051 On 01 Nov', a: -42.18 }, { mo: 11, d: 3, desc: 'Direct Debit to Thames Water Ref: 78812233', a: -38.50 }, { mo: 11, d: 3, desc: 'Card Payment to Totalenergies Hendon On 02 Nov', a: -61.02 },
    { mo: 11, d: 5, desc: 'Bank Giro Credit Ref Northwind Ltd Salary', a: 2215.66 }, { mo: 11, d: 7, desc: 'Direct Debit to Council Tax Barnet', a: -164.00 }, { mo: 11, d: 7, desc: 'Card Payment to Pret A Manger On 06 Nov', a: -7.85 },
    { mo: 11, d: 10, desc: 'Bill Payment to A Smith Ref: Rent Nov', a: -950.00 }, { mo: 11, d: 14, desc: 'Received From J Patel Ref: Dinner', a: 24.00 }, { mo: 11, d: 18, desc: 'Card Payment to Sainsburys S/Mkt On 17 Nov', a: -55.73 },
    { mo: 11, d: 18, desc: 'Cash Machine Withdrawal Barclays Golders Green On 18 Nov', a: -50.00 }, { mo: 11, d: 21, desc: 'Standing Order to Savings Ref: Pot', a: -200.00 }, { mo: 11, d: 26, desc: 'Card Payment to Amazon.co.uk*Ab12 On 24 Nov', a: -19.99 },
    { mo: 11, d: 28, desc: 'Direct Debit to Octopus Energy', a: -96.00 }, { mo: 11, d: 28, desc: 'Refund From Amazon.co.uk', a: 19.99 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const cols = [{ h: 'Date', w: 55 }, { h: 'Description', w: 300 }, { h: 'Money out £', w: 75, al: 'right' }, { h: 'Money in £', w: 75, al: 'right' }, { h: 'Balance £', w: 75, al: 'right' }];
  const tr = rows.map((x, i) => [(i === 0 || rows[i - 1].d !== x.d) ? `${x.d} ${MON[x.mo - 1]}` : '', x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', (i === rows.length - 1 || rows[i + 1].d !== x.d) ? m(x.bal) : '']);
  const html = page([
    '<div style="font-size:13pt"><b>Barclays Bank UK PLC</b></div><div>Your Barclays Bank Account statement</div><div>1 Nov - 30 Nov 2026</div><div>Sort code 20-00-00 Account number 12345678</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Start balance', '£' + m(open)], ['Money in', '£' + m(sum(t.filter(x => x.a > 0).map(x => x.a)))], ['Money out', '£' + m(-sum(t.filter(x => x.a < 0).map(x => x.a)))], ['End balance', '£' + m(close)]] },
    '<h3>Your transactions</h3>',
    { cols, rows: [['1 Nov', 'Start balance', '', '', m(open)], ...tr.slice(0, 8)] }, { pagebreak: true },
    { cols, rows: [...tr.slice(8), ['30 Nov', 'End balance', '', '', m(close)]] },
    '<p>Anything wrong? If you\'ve spotted any incorrect or unusual transactions, kindly tell us immediately.</p>',
  ]);
  return { id: 'S03-uk-barclays-date-once-2page', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S04 UK credit card, Barclaycard-like: CR payments, interest rate table, minimum payment, transaction and posting date
S(() => {
  const open = 1245.10;
  const t = [{ mo: 11, d: 2, desc: 'Payment By Direct Debit - Thank You', a: -800.00 }, { mo: 11, d: 4, desc: 'Ocado Retail Ltd Hatfield', a: 86.40 }, { mo: 11, d: 6, desc: 'Trainline.com London', a: 54.30 },
    { mo: 11, d: 9, desc: 'Boots 1123 Manchester', a: 12.49 }, { mo: 11, d: 12, desc: 'Uber *Trip Help.uber.com', a: 18.72 }, { mo: 11, d: 15, desc: 'John Lewis Online', a: 249.00 }, { mo: 11, d: 19, desc: 'John Lewis Online Refund', a: -49.00 },
    { mo: 11, d: 22, desc: 'Deliveroo London', a: 27.85 }, { mo: 11, d: 25, desc: 'Interest', a: 18.20 }];
  const close = r2(open + sum(t.map(x => x.a)));
  const html = page([
    '<div style="font-size:13pt"><b>Barclaycard Platinum Visa</b></div><div>Statement date 25 Nov 2026</div><div>Statement period 26 Oct 2026 to 25 Nov 2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Previous balance', '£' + m(open)], ['Payments received', '£' + m(800) + ' CR'], ['Other credits', '£' + m(49) + ' CR'], ['New spending', '£' + m(sum(t.filter(x => x.a > 0 && x.desc !== 'Interest').map(x => x.a)))], ['Interest', '£' + m(18.20)], ['New balance', '£' + m(close)], ['Minimum payment', '£25.00'], ['Payment due date', '19 Dec 2026'], ['Credit limit', '£6,500.00']] },
    '<h3>Your transactions</h3>',
    { cols: [{ h: 'Transaction date', w: 80 }, { h: 'Posting date', w: 70 }, { h: 'Description', w: 300 }, { h: 'Amount', w: 90, al: 'right' }], rows: t.map(x => [`${x.d} ${MON[x.mo - 1]}`, `${x.d + 1} ${MON[x.mo - 1]}`, x.desc, x.a < 0 ? m(-x.a) + ' CR' : m(x.a)]) },
    '<h3>Interest rates</h3>', { cols: [{ h: 'Type', w: 200 }, { h: 'Monthly rate', w: 90, al: 'right' }, { h: 'Annual rate', w: 90, al: 'right' }, { h: 'Balance', w: 90, al: 'right' }], rows: [['Purchases', '1.874%', '24.9%', '£' + m(close)], ['Cash', '2.290%', '29.9%', '£0.00']] },
  ]);
  return { id: 'S04-uk-barclaycard-cr', truth: 'card', html, expected: exp(t.map(x => ({ ...x, a: -x.a }))), opening: open, closing: close };
});

// S05 CA chequing, RBC-like: opening/closing rows inside table, balance on last row of day, 'Cheques & Debits' / 'Deposits & Credits'
S(() => {
  const open = 2004.37;
  const t = [{ mo: 11, d: 3, desc: 'Payroll Deposit MAPLE LOGISTICS', a: 1876.22 }, { mo: 11, d: 3, desc: 'Online Banking payment - 4821 HYDRO ONE', a: -132.50 }, { mo: 11, d: 5, desc: 'Interac purchase - 1180 LOBLAWS 1043', a: -97.43 },
    { mo: 11, d: 9, desc: 'e-Transfer sent J TREMBLAY', a: -250.00 }, { mo: 11, d: 12, desc: 'Cheque - 087', a: -1450.00 }, { mo: 11, d: 17, desc: 'Payroll Deposit MAPLE LOGISTICS', a: 1876.22 }, { mo: 11, d: 20, desc: 'Visa Debit purchase - 3324 TIM HORTONS #2241', a: -6.85 },
    { mo: 11, d: 20, desc: 'Insurance BELAIR DIRECT', a: -144.18 }, { mo: 11, d: 26, desc: 'e-Transfer received S SINGH', a: 60.00 }, { mo: 11, d: 28, desc: 'Monthly fee', a: -4.00 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const tr = rows.map((x, i) => [(i === 0 || rows[i - 1].d !== x.d) ? `${String(x.d).padStart(2, '0')} ${MON[x.mo - 1]}` : '', x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', (i === rows.length - 1 || rows[i + 1].d !== x.d) ? m(x.bal) : '']);
  const html = page([
    '<div style="font-size:13pt"><b>RBC Royal Bank</b></div><div>Your RBC personal banking account statement</div><div>From October 31, 2026 to November 30, 2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 280 }, { w: 100, al: 'right' }], rows: [['Your opening balance on October 31, 2026', '$' + m(open)], ['Total deposits into your account', '+ ' + m(sum(t.filter(x => x.a > 0).map(x => x.a)))], ['Total withdrawals from your account', '- ' + m(-sum(t.filter(x => x.a < 0).map(x => x.a)))], ['Your closing balance on November 30, 2026', '= $' + m(close)]] },
    '<h3>Details of your account activity</h3>',
    { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 300 }, { h: 'Cheques & Debits ($)', w: 90, al: 'right' }, { h: 'Deposits & Credits ($)', w: 90, al: 'right' }, { h: 'Balance ($)', w: 80, al: 'right' }], rows: [['31 Oct', 'Opening Balance', '', '', m(open)], ...tr, ['', 'Closing Balance', '', '', m(close)]] },
  ]);
  return { id: 'S05-ca-rbc-chequing', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S06 AU CommBank-like: balance with CR suffix, opening/closing rows, dd Mon dates, BSB
S(() => {
  const open = 3120.55;
  const t = [{ mo: 11, d: 1, desc: 'Direct Credit 012345 ACME PTY LTD SALARY', a: 3402.18 }, { mo: 11, d: 2, desc: 'Woolworths 3341 Bondi Junction AU Card xx4821', a: -128.44 }, { mo: 11, d: 4, desc: 'Transfer To CBA A/c NetBank Rent', a: -2100.00 },
    { mo: 11, d: 7, desc: 'Opal Card Topup Sydney AU', a: -50.00 }, { mo: 11, d: 11, desc: 'Direct Debit 123456 AGL RETAIL ENERGY', a: -211.37 }, { mo: 11, d: 15, desc: 'Fast Transfer From M Nguyen Dinner', a: 45.00 },
    { mo: 11, d: 15, desc: 'Direct Credit 012345 ACME PTY LTD SALARY', a: 3402.18 }, { mo: 11, d: 22, desc: 'Coles 0721 Sydney AU Card xx4821', a: -96.02 }, { mo: 11, d: 29, desc: 'Account Fee', a: -4.00 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>Commonwealth Bank</b></div><div>Smart Access</div><div>Statement Period 01 Nov 2026 - 30 Nov 2026</div><div>BSB 062-000 Account Number 1234 5678</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 160 }, { w: 120, al: 'right' }, { w: 120, al: 'right' }, { w: 120, al: 'right' }], rows: [['Opening balance', '- Total debits', '+ Total credits', '= Closing balance'], ['$' + m(open) + ' CR', '$' + m(-sum(t.filter(x => x.a < 0).map(x => x.a))), '$' + m(sum(t.filter(x => x.a > 0).map(x => x.a))), '$' + m(close) + ' CR']] },
    { cols: [{ h: 'Date', w: 55 }, { h: 'Transaction', w: 300 }, { h: 'Debit', w: 80, al: 'right' }, { h: 'Credit', w: 80, al: 'right' }, { h: 'Balance', w: 95, al: 'right' }], rows: [['01 Nov', '2026 OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...rows.map(x => [`${String(x.d).padStart(2, '0')} ${MON[x.mo - 1]}`, x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', '$' + m(x.bal) + ' CR']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + m(close) + ' CR']] },
  ]);
  return { id: 'S06-au-commbank-cr-balances', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S07 India ICICI-like: S No., value date, txn date, cheque no., remarks, withdrawal/deposit/balance in INR, lakh grouping
S(() => {
  const open = 184520.40;
  const t = [{ d: 2, desc: 'UPI/630612345678/Swiggy/swiggy@icici/Payment', a: -486.00 }, { d: 3, desc: 'NEFT-HDFCN52026110312345-INFOSYS LTD-SALARY', a: 142350.00 }, { d: 5, desc: 'ACH/LIC OF INDIA/987654321', a: -12500.00 },
    { d: 8, desc: 'ATM/CASH WDL/MUMBAI ANDHERI E', a: -10000.00 }, { d: 11, desc: 'BIL/ONL/000123/TATA POWER/MUM', a: -3214.55 }, { d: 14, desc: 'UPI/631423456789/R Sharma/rsharma@okaxis/Rent', a: -35000.00 },
    { d: 19, desc: 'MMT/IMPS/632918273645/Refund/Amazon', a: 1299.00 }, { d: 24, desc: 'Int.Pd:12345678901:01-08-2026 to 31-10-2026', a: 1123.00 }, { d: 28, desc: 'UPI/632812341234/BigBasket/bb@hdfcbank', a: -2316.80 }];
  const rows = run(open, t.map(x => ({ ...x, mo: 11 }))), close = rows[rows.length - 1].bal;
  const L = v => m(v, { lakh: true });
  const html = page([
    '<div style="font-size:13pt"><b>ICICI Bank</b></div><div>Statement of Transactions in Savings Account Number: 000401234567 in INR for the period November 01, 2026 - November 30, 2026</div><div>IFSC ICIC0000004</div>',
    { cols: [{ h: 'S No.', w: 30 }, { h: 'Value Date', w: 62 }, { h: 'Transaction Date', w: 62 }, { h: 'Cheque Number', w: 50 }, { h: 'Transaction Remarks', w: 220 }, { h: 'Withdrawal Amount (INR )', w: 75, al: 'right' }, { h: 'Deposit Amount (INR )', w: 75, al: 'right' }, { h: 'Balance (INR )', w: 80, al: 'right' }],
      rows: [['', '', '', '', 'B/F', '', '', L(open)], ...rows.map((x, i) => [String(i + 1), `${String(x.d).padStart(2, '0')}/11/2026`, `${String(x.d).padStart(2, '0')}/11/2026`, '', x.desc, x.a < 0 ? L(-x.a) : '0.00', x.a > 0 ? L(x.a) : '0.00', L(x.bal)])] },
    '<p>Legends: UPI - Unified Payments Interface; NEFT - National Electronic Funds Transfer. This is a computer generated statement.</p>',
  ]);
  return { id: 'S07-in-icici-lakh-value-date', truth: 'bank', html, expected: exp(t.map(x => ({ ...x, mo: 11 }))), opening: open, closing: close };
});

// S08 US Chase card: account summary, payments and purchases sub-headings, interest charges table, YTD totals
S(() => {
  const open = 1524.33;
  const t = [{ mo: 11, d: 5, desc: 'Payment Thank You-Mobile', a: -1524.33 }, { mo: 10, d: 28, desc: 'AMZN Mktp US*2K4AB1CD0 Amzn.com/bill WA', a: 63.18 }, { mo: 10, d: 30, desc: 'TST* BLUE BOTTLE COFFEE San Francisco CA', a: 9.75 },
    { mo: 11, d: 2, desc: 'UNITED 0162345678901 800-932-2732 TX', a: 412.60 }, { mo: 11, d: 7, desc: 'SAFEWAY #1711 SAN FRANCISCO CA', a: 74.12 }, { mo: 11, d: 9, desc: 'AMZN Mktp US Amzn.com/bill WA', a: -23.99 },
    { mo: 11, d: 13, desc: 'LYFT *RIDE TUE 8PM LYFT.COM CA', a: 21.40 }, { mo: 11, d: 18, desc: 'PG&E/EZ-PAY 800-743-5000 CA', a: 162.09 }, { mo: 11, d: 22, desc: 'SPOTIFY USA 877-7781161 NY', a: 11.99 }, { mo: 11, d: 23, desc: 'CHEVRON 0094234 OAKLAND CA', a: 52.40 }];
  const close = r2(open + sum(t.map(x => x.a)));
  const pay = t.filter(x => x.a < 0), pur = t.filter(x => x.a > 0);
  const row = x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, x.desc, m(x.a)];
  const html = page([
    '<div style="font-size:13pt"><b>Chase Freedom Unlimited</b></div><div>Opening/Closing Date 10/24/26 - 11/23/26</div>',
    '<h3>ACCOUNT SUMMARY</h3>', { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Previous Balance', '$' + m(open)], ['Payment, Credits', '-$' + m(-sum(pay.map(x => x.a)))], ['Purchases', '+$' + m(sum(pur.map(x => x.a)))], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + m(close)], ['Opening/Closing Date', '10/24/26 - 11/23/26'], ['Credit Access Line', '$12,000'], ['Available Credit', '$11,247'], ['Cash Access Line', '$600']] },
    '<h3>PAYMENT INFORMATION</h3><div>New Balance $' + m(close) + '</div><div>Payment Due Date 12/20/26</div><div>Minimum Payment Due $40.00</div>',
    '<h3>ACCOUNT ACTIVITY</h3>',
    { cols: [{ h: 'Date of Transaction', w: 80 }, { h: 'Merchant Name or Transaction Description', w: 360 }, { h: '$ Amount', w: 90, al: 'right' }], rows: [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(row), ['', '<b>PURCHASE</b>', ''], ...pur.map(row)] },
    '<h3>2026 Totals Year-to-Date</h3>', { cls: 'sum', noHead: true, cols: [{ w: 240 }, { w: 90, al: 'right' }], rows: [['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$0.00']] },
    '<h3>INTEREST CHARGES</h3>', { cols: [{ h: 'Balance Type', w: 160 }, { h: 'Annual Percentage Rate (APR)', w: 110, al: 'right' }, { h: 'Balance Subject To Interest Rate', w: 110, al: 'right' }, { h: 'Interest Charges', w: 90, al: 'right' }], rows: [['Purchases', '20.49%(v)(d)', '- 0 -', '- 0 -'], ['Cash Advances', '28.24%(v)(d)', '- 0 -', '- 0 -']] },
  ]);
  return { id: 'S08-us-chase-card', truth: 'card', html, expected: t.map(x => ({ date: iso(2026, x.mo, x.d), amount: r2(-x.a) })), opening: open, closing: close };
});

// S09 US Citi-like card: sale date + post date, $ signs, credits as -$, fees and interest sections, totals for period, 2 pages
const S09 = (suffix, sh, ph) => () => {
  const open = 2210.44;
  const pay = [{ mo: 11, d: 10, desc: 'ONLINE PAYMENT, THANK YOU', a: -1500.00 }, { mo: 11, d: 14, desc: 'BEST BUY 00012345 SAN JOSE CA RETURN', a: -129.99 }];
  const pur = [{ mo: 10, d: 25, desc: 'COSTCO WHSE #0481 SAN JOSE CA', a: 238.77 }, { mo: 10, d: 29, desc: 'TRADER JOE S #127 SAN JOSE CA', a: 67.31 }, { mo: 11, d: 1, desc: 'BEST BUY 00012345 SAN JOSE CA', a: 129.99 },
    { mo: 11, d: 3, desc: 'DOORDASH*CHIPOTLE SAN FRANCISCO CA', a: 31.84 }, { mo: 11, d: 8, desc: 'APPLE.COM/BILL 866-712-7753 CA', a: 2.99 }, { mo: 11, d: 12, desc: 'SHELL OIL 57444 SAN JOSE CA', a: 58.10 },
    { mo: 11, d: 15, desc: 'TARGET 00002345 SAN JOSE CA', a: 84.66 }, { mo: 11, d: 18, desc: 'COMCAST CALIFORNIA 800-COMCAST CA', a: 95.00 }];
  const fee = [{ mo: 11, d: 20, desc: 'LATE FEE - PAYMENT DUE ON 10/20', a: 40.00 }];
  const int = [{ mo: 11, d: 22, desc: 'INTEREST CHARGED ON PURCHASES', a: 21.37 }];
  const all = [...pay, ...pur, ...fee, ...int], close = r2(open + sum(all.map(x => x.a)));
  const cols = [{ h: sh, w: 45 }, { h: ph, w: 45 }, { h: 'Description', w: 360 }, { h: 'Amount', w: 90, al: 'right' }];
  const row = x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, `${String(x.mo).padStart(2, '0')}/${String(x.d + 1).padStart(2, '0')}`, x.desc, m(x.a, { cur: '$', neg: '-$' })];
  const html = page([
    '<div style="font-size:13pt"><b>Citi Double Cash Card</b></div><div>Billing Period: 10/23/26-11/22/26</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Previous balance', '$' + m(open)], ['Payments', '-$' + m(1500)], ['Credits', '-$' + m(129.99)], ['Purchases', '+$' + m(sum(pur.map(x => x.a)))], ['Fees', '+$40.00'], ['Interest', '+$21.37'], ['New balance', '$' + m(close)], ['Minimum payment due', '$72.00'], ['Payment due date', '12/20/26'], ['Credit Limit', '$8,500']] },
    '<h3>Account Summary</h3><h3>Payments, Credits and Adjustments</h3>', { cols, rows: pay.map(row) },
    '<h3>Standard Purchases</h3>', { cols, rows: pur.slice(0, 5).map(row) }, { pagebreak: true },
    { cols, rows: pur.slice(5).map(row) },
    '<h3>Fees Charged</h3>', { cols, rows: [...fee.map(row), ['', '', '<b>TOTAL FEES FOR THIS PERIOD</b>', '<b>$40.00</b>']] },
    '<h3>Interest Charged</h3>', { cols, rows: [...int.map(row), ['', '', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '<b>$21.37</b>']] },
    '<h3>Interest charge calculation</h3>', { cols: [{ h: 'Balance type', w: 160 }, { h: 'Annual percentage rate (APR)', w: 120, al: 'right' }, { h: 'Balance subject to interest rate', w: 120, al: 'right' }, { h: 'Interest charge', w: 90, al: 'right' }], rows: [['Purchases', '27.24% (V)', '$941.32', '$21.37'], ['Advances', '29.74% (V)', '$0.00', '$0.00']] },
  ]);
  return { id: 'S09' + suffix + '-us-citi-card-fees-interest-2page', truth: 'card', html, expected: all.map(x => ({ date: iso(2026, x.mo, x.d), amount: r2(-x.a) })), opening: open, closing: close };
};
S(S09('', 'Sale', 'Post')); S(S09('b', 'Sale Date', 'Post Date')); S(S09('c', 'Sale<br>Date', 'Post<br>Date'));

// S10 Credit union combined statement: share savings + share draft (checking), each with own balance (documented limit)
S(() => {
  const so = 500.00, sv = [{ mo: 11, d: 1, desc: 'Deposit Dividend 0.050%', a: 0.02 }, { mo: 11, d: 15, desc: 'Transfer From Share Draft 0009', a: 100.00 }];
  const co = 1250.75, ck = [{ mo: 11, d: 2, desc: 'POS Withdrawal KROGER #0521 COLUMBUS OH', a: -73.18 }, { mo: 11, d: 6, desc: 'ACH Deposit OHIO STATE UNIV PAYROLL', a: 1688.20 }, { mo: 11, d: 15, desc: 'Transfer To Share Savings 0001', a: -100.00 },
    { mo: 11, d: 20, desc: 'Share Draft 1203', a: -850.00 }, { mo: 11, d: 24, desc: 'ACH Withdrawal AEP OHIO ELECTRIC', a: -96.41 }];
  const sr = run(so, sv), cr = run(co, ck);
  const cols = [{ h: 'Date', w: 55 }, { h: 'Transaction Description', w: 300 }, { h: 'Withdrawals', w: 80, al: 'right' }, { h: 'Deposits', w: 80, al: 'right' }, { h: 'Balance', w: 80, al: 'right' }];
  const row = x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', m(x.bal)];
  const html = page([
    '<div style="font-size:13pt"><b>Buckeye Community Federal Credit Union</b></div><div>Statement Period 11/01/2026 thru 11/30/2026</div>',
    '<h3>REGULAR SHARE SAVINGS 0001</h3>', { cols, rows: [['11/01', 'Beginning Balance', '', '', m(so)], ...sr.map(row), ['11/30', 'Ending Balance', '', '', m(sr[sr.length - 1].bal)]] },
    '<h3>SHARE DRAFT CHECKING 0009</h3>', { cols, rows: [['11/01', 'Beginning Balance', '', '', m(co)], ...cr.map(row), ['11/30', 'Ending Balance', '', '', m(cr[cr.length - 1].bal)]] },
  ]);
  return { id: 'S10-cu-combined-share-draft', truth: 'combined', html, expected: exp([...sv, ...ck]), opening: null, closing: null };
});

// S11 HELOC: Advances / Payments / Balance owed
S(() => {
  const open = 25000.00;
  const t = [{ mo: 11, d: 3, desc: 'ADVANCE - ONLINE TRANSFER TO CHK 4455', a: 5000.00 }, { mo: 11, d: 15, desc: 'PAYMENT - THANK YOU', a: -650.00 }, { mo: 11, d: 20, desc: 'ADVANCE - CHECK 0102', a: 1200.00 }, { mo: 11, d: 30, desc: 'INTEREST CHARGE', a: 162.33 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>Home Equity Line of Credit</b></div><div>Statement Period 11/01/2026 - 11/30/2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 220 }, { w: 100, al: 'right' }], rows: [['Previous Balance', '$' + m(open)], ['Advances', '$' + m(6200)], ['Payments', '$' + m(650)], ['Interest Charged', '$' + m(162.33)], ['New Balance', '$' + m(close)], ['Credit Limit', '$100,000.00'], ['Available Credit', '$' + m(100000 - close)], ['Minimum Payment Due', '$412.00']] },
    '<h3>Transaction Activity</h3>', { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 300 }, { h: 'Advances', w: 80, al: 'right' }, { h: 'Payments', w: 80, al: 'right' }, { h: 'Balance', w: 90, al: 'right' }], rows: rows.map(x => [`${x.mo}/${String(x.d).padStart(2, '0')}/2026`, x.desc, x.a > 0 ? m(x.a) : '', x.a < 0 ? m(-x.a) : '', m(x.bal)]) },
  ]);
  // liability: advances increase the debt; for accounting import, advances negative, payments positive
  return { id: 'S11-heloc-advances-payments', truth: 'liab', html, expected: t.map(x => ({ date: iso(2026, x.mo, x.d), amount: r2(-x.a) })), opening: open, closing: close };
});

// S12 Personal loan, single signed amount column and principal balance
S(() => {
  const open = 8450.00;
  const t = [{ mo: 11, d: 1, desc: 'Interest Accrued', a: 52.81 }, { mo: 11, d: 5, desc: 'Payment Received - ACH', a: -325.00 }, { mo: 11, d: 18, desc: 'Additional Principal Payment', a: -100.00 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>SoFi Personal Loan Statement</b></div><div>Statement Date: 11/30/2026</div><div>Statement Period 11/01/2026 - 11/30/2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 220 }, { w: 100, al: 'right' }], rows: [['Beginning Principal Balance', '$' + m(open)], ['Ending Principal Balance', '$' + m(close)], ['Next Payment Due', '12/05/2026'], ['Interest Rate', '7.49%']] },
    '<h3>Loan Activity</h3>', { cols: [{ h: 'Date', w: 70 }, { h: 'Description', w: 300 }, { h: 'Amount', w: 90, al: 'right' }, { h: 'Principal Balance', w: 100, al: 'right' }], rows: rows.map(x => [`${x.mo}/${String(x.d).padStart(2, '0')}/2026`, x.desc, m(x.a), m(x.bal)]) },
  ]);
  return { id: 'S12-personal-loan-signed', truth: 'liab', html, expected: t.map(x => ({ date: iso(2026, x.mo, x.d), amount: r2(-x.a) })), opening: open, closing: close };
});

// S13 US checking, transfers in a separate section with signed amounts, deposits and withdrawals sections unsigned (mixed convention)
S(() => {
  const open = 640.12;
  const dep = [{ mo: 11, d: 1, desc: 'ACH CREDIT GUSTO PAYROLL', a: 1820.55 }, { mo: 11, d: 15, desc: 'ACH CREDIT GUSTO PAYROLL', a: 1820.55 }];
  const tr = [{ mo: 11, d: 4, desc: 'Transfer to Savings xxxx2210', a: -400.00 }, { mo: 11, d: 19, desc: 'Transfer from Savings xxxx2210', a: 150.00 }];
  const wd = [{ mo: 11, d: 2, desc: 'POS PURCHASE PUBLIX #1442 TAMPA FL', a: -91.20 }, { mo: 11, d: 6, desc: 'ACH DEBIT DUKE ENERGY FL', a: -133.47 }, { mo: 11, d: 9, desc: 'POS PURCHASE WAWA 5112 TAMPA FL', a: -38.06 },
    { mo: 11, d: 20, desc: 'ACH DEBIT PROGRESSIVE INS', a: -102.00 }, { mo: 11, d: 27, desc: 'ATM WITHDRAWAL 4400 W KENNEDY TAMPA FL', a: -100.00 }];
  const all = [...dep, ...tr, ...wd], close = r2(open + sum(all.map(x => x.a)));
  const cols = [{ h: 'Date', w: 55 }, { h: 'Description', w: 360 }, { h: 'Amount', w: 90, al: 'right' }];
  const row = (x, sign) => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, x.desc, sign ? m(x.a) : m(Math.abs(x.a))];
  const html = page([
    '<div style="font-size:13pt"><b>Regions LifeGreen Checking</b></div><div>November 1, 2026 through November 30, 2026</div>',
    '<h3>SUMMARY</h3>', { cls: 'sum', noHead: true, cols: [{ w: 220 }, { w: 100, al: 'right' }], rows: [['Beginning Balance', '$' + m(open)], ['Deposits & Credits', '$' + m(sum(dep.map(x => x.a)))], ['Transfers', '$' + m(sum(tr.map(x => x.a)))], ['Withdrawals', '$' + m(-sum(wd.map(x => x.a)))], ['Ending Balance', '$' + m(close)]] },
    '<h3>DEPOSITS & CREDITS</h3>', { cols, rows: dep.map(x => row(x)) },
    '<h3>TRANSFERS</h3>', { cols, rows: tr.map(x => row(x, true)) },
    '<h3>WITHDRAWALS</h3>', { cols, rows: wd.map(x => row(x)) },
  ]);
  return { id: 'S13-us-transfers-section-mixed-signs', truth: 'bank', html, expected: exp(all), opening: open, closing: close };
});

// S14 Newest-first online bank: signed $ amounts with running balance, descending dates
S(() => {
  const open = 5210.00;
  const t = [{ mo: 11, d: 2, desc: 'Zelle Transfer to Mom', a: -150.00 }, { mo: 11, d: 3, desc: 'Direct Deposit - EMPLOYER INC', a: 2895.10 }, { mo: 11, d: 7, desc: 'Debit Card Purchase - KROGER', a: -102.44 },
    { mo: 11, d: 11, desc: 'Interest Paid', a: 8.73 }, { mo: 11, d: 14, desc: 'Bill Pay - VERIZON WIRELESS', a: -85.00 }, { mo: 11, d: 21, desc: 'ATM Fee Reimbursement', a: 3.00 }, { mo: 11, d: 25, desc: 'Debit Card Purchase - HOME DEPOT', a: -244.18 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>Ally Bank Interest Checking</b></div><div>Statement Period 11/01/2026 - 11/30/2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(close)]] },
    '<h3>Activity</h3>', { cols: [{ h: 'Date', w: 70 }, { h: 'Description', w: 300 }, { h: 'Amount', w: 90, al: 'right' }, { h: 'Balance', w: 90, al: 'right' }], rows: [...rows].reverse().map(x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}/2026`, x.desc, m(x.a, { cur: '$', neg: '-$' }), '$' + m(x.bal)]) },
  ]);
  return { id: 'S14-newest-first-signed', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S15 UK Nationwide-like: £Out / £In / £Balance, dd/mm/yyyy dates all with day <= 12 (ambiguous)
S(() => {
  const open = 1210.00;
  const t = [{ mo: 11, d: 1, desc: 'Visa purchase CO-OP GROUP 070123', a: -18.40 }, { mo: 11, d: 2, desc: 'Direct debit EE LIMITED', a: -32.00 }, { mo: 11, d: 3, desc: 'Bank credit ACME UK LTD', a: 1650.00 },
    { mo: 11, d: 5, desc: 'Transfer to 0123/987654321', a: -300.00 }, { mo: 11, d: 8, desc: 'Visa purchase GREGGS PLC', a: -4.65 }, { mo: 11, d: 10, desc: 'Contactless payment TFL TRAVEL CH', a: -8.10 }, { mo: 11, d: 12, desc: 'Standing order Gym Membership', a: -29.99 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>Nationwide Building Society</b></div><div>FlexAccount</div><div>Statement no: 112</div><div>1 November 2026 to 30 November 2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Balance brought forward', '£' + m(open)], ['Balance carried forward', '£' + m(close)]] },
    { cols: [{ h: 'Date', w: 75 }, { h: 'Description', w: 300 }, { h: '£Out', w: 75, al: 'right' }, { h: '£In', w: 75, al: 'right' }, { h: '£Balance', w: 80, al: 'right' }], rows: [['', 'Balance from statement 111', '', '', m(open)], ...rows.map(x => [`${String(x.d).padStart(2, '0')}/${String(x.mo).padStart(2, '0')}/2026`, x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', m(x.bal)])] },
  ]);
  return { id: 'S15-uk-nationwide-ddmm-ambiguous', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S16 US checking 3 pages, header only on page 1, later pages laid out narrower
const S16 = (suffix, narrow, closeLabel) => () => {
  const open = 2400.00;
  const descs = ['POS DEBIT TARGET T-1234', 'ACH CREDIT PAYROLL ACME', 'ONLINE PMT CITI CARD', 'POS DEBIT STARBUCKS #2231', 'CHECK 2041', 'ACH DEBIT PECO ENERGY', 'POS DEBIT WEGMANS #77', 'ATM WITHDRAWAL', 'MOBILE DEPOSIT', 'POS DEBIT CVS/PHARMACY #0911'];
  const amts = [-45.12, 1500.00, -320.00, -6.45, -125.00, -88.30, -142.67, -60.00, 210.00, -23.19];
  const t = []; for (let i = 0; i < 42; i++) t.push({ mo: 11, d: 1 + Math.floor(i * 29 / 42), desc: descs[i % 10] + (i >= 10 ? ' ' + (100 + i) : ''), a: amts[i % 10] });
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const NC = [{ h: '', w: 50 }, { h: '', w: 250 }, { h: '', w: 70, al: 'right' }, { h: '', w: 70, al: 'right' }, { h: '', w: 80, al: 'right' }], WC = [{ w: 55 }, { w: 300 }, { w: 80, al: 'right' }, { w: 80, al: 'right' }, { w: 90, al: 'right' }];
  const fmtRow = x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, x.desc, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', m(x.bal)];
  const html = page([
    '<div style="font-size:13pt"><b>Citizens One Deposit Checking</b></div><div>Statement Period: 11/01/2026 to 11/30/2026</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Previous Balance', m(open)], [closeLabel, m(close)]] },
    { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 300 }, { h: 'Debits', w: 80, al: 'right' }, { h: 'Credits', w: 80, al: 'right' }, { h: 'Balance', w: 90, al: 'right' }], rows: rows.slice(0, 18).map(fmtRow) }, { pagebreak: true },
    '<div>Account 1234567890 continued</div>', { noHead: true, cols: narrow ? NC : WC, rows: rows.slice(18, 36).map(fmtRow) }, { pagebreak: true },
    { noHead: true, cols: narrow ? NC : WC, rows: rows.slice(36).map(fmtRow) },
  ]);
  return { id: 'S16' + suffix + '-us-3page-no-repeat-header' + (narrow ? '-narrow' : ''), truth: 'bank', html, expected: exp(t), opening: open, closing: close };
};
S(S16('', true, 'Current Balance')); S(S16('b', false, 'Current Balance')); S(S16('c', true, 'Ending Balance'));

// S17 UK HSBC-like: payment type codes (CR, DD, VIS, BP) as their own column, overdrawn balances with D, BALANCE BROUGHT/CARRIED FORWARD per page
S(() => {
  const open = 120.00;
  const t = [{ mo: 11, d: 2, ty: 'VIS', desc: 'ASDA STORES 4421 LEEDS', a: -65.40 }, { mo: 11, d: 3, ty: 'DD', desc: 'SKY DIGITAL', a: -48.00 }, { mo: 11, d: 4, ty: ')))', desc: 'COSTA COFFEE LEEDS', a: -3.80 },
    { mo: 11, d: 6, ty: 'BP', desc: 'LANDLORD RENT NOV', a: -600.00 }, { mo: 11, d: 9, ty: 'CR', desc: 'NORTHERN RAIL LTD SALARY', a: 1480.32 }, { mo: 11, d: 12, ty: 'DD', desc: 'YORKSHIRE WATER', a: -35.20 },
    { mo: 11, d: 16, ty: 'VIS', desc: 'AMAZON.CO.UK AMAZON.CO.UK', a: -24.99 }, { mo: 11, d: 20, ty: 'CR', desc: 'HMRC REFUND', a: 112.50 }, { mo: 11, d: 25, ty: 'ATM', desc: 'CASH LEEDS BRIGGATE', a: -40.00 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const B = v => m(v, { neg: 'd' });
  const cols = [{ h: 'Date', w: 55 }, { h: 'Pay m e nt type and details', w: 300 }, { h: 'Paid out', w: 75, al: 'right' }, { h: 'Paid in', w: 75, al: 'right' }, { h: 'Balance', w: 80, al: 'right' }];
  cols[1].h = 'Payment type and details';
  const tr = rows.map(x => [`${String(x.d).padStart(2, '0')} ${MON[x.mo - 1]} 26`, `<span style="display:inline-block;width:30px">${x.ty}</span>${x.desc}`, x.a < 0 ? m(-x.a) : '', x.a > 0 ? m(x.a) : '', B(x.bal)]);
  const html = page([
    '<div style="font-size:13pt"><b>HSBC UK</b></div><div>Your Statement</div><div>1 November to 30 November 2026</div><div>Sort Code 40-11-22 Account Number 12345678</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Opening Balance', '£' + m(open)], ['Payments In', '£' + m(sum(t.filter(x => x.a > 0).map(x => x.a)))], ['Payments Out', '£' + m(-sum(t.filter(x => x.a < 0).map(x => x.a)))], ['Closing Balance', '£' + B(close)], ['Arranged Overdraft Limit', '£500.00']] },
    '<h3>Your Bank Account details</h3>',
    { cols, rows: [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', B(open)], ...tr.slice(0, 5), ['', 'BALANCE CARRIED FORWARD', '', '', B(rows[4].bal)]] }, { pagebreak: true },
    { cols, rows: [['', 'BALANCE BROUGHT FORWARD', '', '', B(rows[4].bal)], ...tr.slice(5), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', B(close)]] },
  ]);
  return { id: 'S17-uk-hsbc-typecodes-overdrawn-cf', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S18 AU Westpac-like credit card: dd/mm/yy dates, CR suffix credits, opening/closing balance
S(() => {
  const open = 1188.90;
  const t = [{ mo: 11, d: 3, desc: 'PAYMENT RECEIVED - THANK YOU', a: -1188.90 }, { mo: 11, d: 4, desc: 'BUNNINGS 341000 ALEXANDRIA', a: 152.36 }, { mo: 11, d: 9, desc: 'UBER *EATS SYDNEY', a: 38.20 },
    { mo: 11, d: 13, desc: 'QANTAS AIRWAYS MASCOT', a: 489.00 }, { mo: 11, d: 18, desc: 'QANTAS AIRWAYS MASCOT REFUND', a: -120.00 }, { mo: 11, d: 21, desc: 'NETFLIX.COM MELBOURNE', a: 18.99 }, { mo: 11, d: 25, desc: 'FOREIGN TRANSACTION FEE', a: 4.12 }];
  const close = r2(open + sum(t.map(x => x.a)));
  const html = page([
    '<div style="font-size:13pt"><b>Westpac Altitude Black Mastercard</b></div><div>Statement Period 27/10/26 - 26/11/26</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Opening Balance', '$' + m(open)], ['Payments & Refunds', '$' + m(1308.90) + ' CR'], ['Purchases & Charges', '$' + m(sum(t.filter(x => x.a > 0).map(x => x.a)))], ['Closing Balance', '$' + m(close)], ['Credit Limit', '$15,000.00'], ['Minimum Payment', '$' + m(Math.max(25, close * 0.02))], ['Due Date', '20/12/26']] },
    '<h3>Transactions</h3>', { cols: [{ h: 'Date', w: 70 }, { h: 'Transaction Details', w: 330 }, { h: 'Amount A$', w: 100, al: 'right' }], rows: t.map(x => [`${String(x.d).padStart(2, '0')}/${String(x.mo).padStart(2, '0')}/26`, x.desc, x.a < 0 ? m(-x.a) + ' CR' : m(x.a)]) },
  ]);
  return { id: 'S18-au-westpac-card-ddmmyy-cr', truth: 'card', html, expected: t.map(x => ({ date: iso(2026, x.mo, x.d), amount: r2(-x.a) })), opening: open, closing: close };
});

// S19 US checking with $ and parentheses negatives, three-line wrapped descriptions, running balance
S(() => {
  const open = 980.00;
  const t = [{ mo: 11, d: 2, desc: ['ACH WITHDRAWAL', 'CAPITAL ONE CRCARDPMT', 'ID 9541719318'], a: -275.00 }, { mo: 11, d: 5, desc: ['DEPOSIT', 'MOBILE BRANCH 01'], a: 600.00 },
    { mo: 11, d: 9, desc: ['DEBIT CARD PURCHASE', 'XXXXX4421 MEIJER #219', 'GRAND RAPIDS MI'], a: -77.18 }, { mo: 11, d: 13, desc: ['ACH DEPOSIT', 'STEELCASE PAYROLL'], a: 1422.67 },
    { mo: 11, d: 17, desc: ['CHECK #1188'], a: -95.00 }, { mo: 11, d: 22, desc: ['DEBIT CARD PURCHASE', 'XXXXX4421 CONSUMERS ENERGY', 'JACKSON MI'], a: -133.02 }];
  const rows = run(open, t), close = rows[rows.length - 1].bal;
  const html = page([
    '<div style="font-size:13pt"><b>Lake Michigan Credit Union</b></div><div>Statement Period: 11/01/2026 - 11/30/2026</div><div>MAX CHECKING</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Previous Balance', '$' + m(open)], ['New Balance', '$' + m(close)]] },
    { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 300 }, { h: 'Amount', w: 90, al: 'right' }, { h: 'Balance', w: 90, al: 'right' }], rows: rows.map(x => [`${String(x.mo).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`, x.desc.join('<br>'), m(x.a, { cur: '$', neg: '()' }), '$' + m(x.bal)]) },
  ]);
  return { id: 'S19-us-cu-paren-wrapped3', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});

// S20 Statement crossing New Year with dates without year (Dec 2025 - Jan 2026), signed amounts, no running balance
S(() => {
  const open = 1500.00;
  const t = [{ iso: '2025-12-16', md: '12/16', desc: 'POS PURCHASE KING SOOPERS', a: -82.10 }, { iso: '2025-12-20', md: '12/20', desc: 'PAYROLL DEPOSIT', a: 2100.00 }, { iso: '2025-12-24', md: '12/24', desc: 'POS PURCHASE REI #44', a: -219.99 },
    { iso: '2025-12-31', md: '12/31', desc: 'INTEREST EARNED', a: 0.41 }, { iso: '2026-01-02', md: '01/02', desc: 'XCEL ENERGY PAYMENT', a: -144.80 }, { iso: '2026-01-05', md: '01/05', desc: 'PAYROLL DEPOSIT', a: 2100.00 }, { iso: '2026-01-10', md: '01/10', desc: 'RENT PAYMENT ONLINE', a: -1850.00 }];
  const close = r2(open + sum(t.map(x => x.a)));
  const html = page([
    '<div style="font-size:13pt"><b>Bellco Credit Union</b></div><div>Statement Period 12/15/2025 - 01/14/2026</div><div>Free Checking</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(close)]] },
    { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 340 }, { h: 'Amount', w: 90, al: 'right' }], rows: t.map(x => [x.md, x.desc, m(x.a)]) },
  ]);
  return { id: 'S20-new-year-no-year-no-balance', truth: 'bank', html, expected: t.map(x => ({ date: x.iso, amount: x.a })), opening: open, closing: close };
});

// S21 India SBI-like: Txn Date / Value Date / Description / Ref No./Cheque No. / Debit / Credit / Balance, dd Mon yyyy dates
S(() => {
  const open = 45210.75;
  const t = [{ d: 1, desc: 'BY TRANSFER-NEFT*HDFC0000001*N305261234*ACME SOFT', ref: 'TRANSFER FROM 3199', a: 65000.00 }, { d: 4, desc: 'TO TRANSFER-UPI/DR/630412349876/ZOMATO/YESB/zomato', ref: 'TRANSFER TO 4897', a: -642.00 },
    { d: 7, desc: 'ATM WDL-ATM CASH 2231 SBI KORAMANGALA', ref: '', a: -5000.00 }, { d: 10, desc: 'TO TRANSFER-INB Electricity BESCOM', ref: 'IGAOBYTWX4', a: -1870.00 }, { d: 22, desc: 'DEBIT-ACHDr HDFC Loan EMI', ref: 'HDFC00000000001', a: -18450.00 }, { d: 30, desc: 'CREDIT INTEREST', ref: '', a: 412.00 }];
  const rows = run(open, t.map(x => ({ ...x, mo: 11 }))), close = rows[rows.length - 1].bal;
  const L = v => m(v, { lakh: true });
  const html = page([
    '<div style="font-size:13pt"><b>State Bank of India</b></div><div>Account Statement from 1 Nov 2026 to 30 Nov 2026</div><div>IFSC Code SBIN0001234</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 120, al: 'right' }], rows: [['Balance as on 1 Nov 2026', L(open)], ['Balance as on 30 Nov 2026', L(close)]] },
    { cols: [{ h: 'Txn Date', w: 62 }, { h: 'Value Date', w: 62 }, { h: 'Description', w: 220 }, { h: 'Ref No./Cheque No.', w: 90 }, { h: 'Debit', w: 70, al: 'right' }, { h: 'Credit', w: 70, al: 'right' }, { h: 'Balance', w: 80, al: 'right' }],
      rows: rows.map(x => [`${x.d} Nov 2026`, `${x.d} Nov 2026`, x.desc, x.ref, x.a < 0 ? L(-x.a) : '', x.a > 0 ? L(x.a) : '', L(x.bal)]) },
  ]);
  return { id: 'S21-in-sbi-ref-col', truth: 'bank', html, expected: exp(t.map(x => ({ ...x, mo: 11 }))), opening: open, closing: close };
});

// S22 US checking with pending section and a same-amount charge + reversal pair
S(() => {
  const open = 760.00;
  const t = [{ mo: 11, d: 3, desc: 'DEBIT CARD AMAZON PRIME*AB12', a: -14.99 }, { mo: 11, d: 4, desc: 'DEBIT CARD REVERSAL AMAZON PRIME*AB12', a: 14.99 }, { mo: 11, d: 6, desc: 'DIRECT DEPOSIT US TREASURY 310 SOC SEC', a: 1934.00 },
    { mo: 11, d: 10, desc: 'CHECK 553', a: -800.00 }, { mo: 11, d: 18, desc: 'DEBIT CARD SPROUTS FARMERS MKT', a: -61.48 }];
  const close = r2(open + sum(t.map(x => x.a)));
  const html = page([
    '<div style="font-size:13pt"><b>First Tech Federal Credit Union</b></div><div>Statement Period: 11/01/2026 - 11/30/2026</div><div>Dividend Rewards Checking</div>',
    { cls: 'sum', noHead: true, cols: [{ w: 200 }, { w: 100, al: 'right' }], rows: [['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(close)]] },
    '<h3>Posted Transactions</h3>', { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 340 }, { h: 'Amount', w: 90, al: 'right' }], rows: t.map(x => [`${x.mo}/${x.d}`, x.desc, m(x.a)]) },
    '<h3>Pending Transactions</h3>', { cols: [{ h: 'Date', w: 55 }, { h: 'Description', w: 340 }, { h: 'Amount', w: 90, al: 'right' }], rows: [['11/30', 'DEBIT CARD SHELL OIL', '-45.00'], ['11/30', 'DEBIT CARD SAFEWAY', '-22.17']] },
  ]);
  return { id: 'S22-us-pending-and-reversal-pair', truth: 'bank', html, expected: exp(t), opening: open, closing: close };
});
