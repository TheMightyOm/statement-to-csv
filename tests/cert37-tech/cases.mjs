// cert37 probe statements: synthetic, generated test data only. Each case gives HTML (printed to PDF by
// gen.mjs) and the expected rows in bank convention: money into the account +, money out -.
// For cards, a charge is money out (-), a payment or refund is money in (+).
// truth: 'bank' | 'card' | 'liability' (loan / lease / credit line, either sign convention accepted).
const m = (v, o = {}) => v == null ? '' : (v < 0 ? (o.neg ?? '-') : (o.pos ?? '')) + (o.cur ?? '') + Math.abs(v).toLocaleString(o.loc || 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (v < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const r2 = v => Math.round(v * 100) / 100;
const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:34px}
h1{font-size:15pt;margin:0 0 2px} h2{font-size:11pt;margin:14px 0 4px} .muted{color:#555;font-size:8.5pt}
table{border-collapse:collapse;width:100%;margin-top:6px} th{text-align:left;border-bottom:1px solid #444;padding:3px 5px;font-size:8.5pt;vertical-align:bottom}
td{padding:3px 5px;vertical-align:top} td.n,th.n{text-align:right;white-space:nowrap} .box{border:1px solid #999;padding:6px 8px;margin:8px 0}
.pb{page-break-before:always} .w{width:260px} .bot td{vertical-align:bottom} .grid td{padding:1px 8px}`;
const page = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="muted">SAMPLE STATEMENT - generated test data - not a real bank</div>${body}</body></html>`;
// headers: array of [text, numeric?, width?]; rows: arrays of cell strings
const T = (headers, rows, cls = '') => `<table class="${cls}"><tr>${headers.map(([t, n, w]) => `<th class="${n ? 'n' : ''}"${w ? ` style="width:${w}px"` : ''}>${t}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${headers[i] && headers[i][1] ? 'n' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const lines = arr => arr.map(x => `<div>${x}</div>`).join('');
const sum = a => r2(a.reduce((s, x) => s + x, 0));
const runBal = (open, amts) => { let b = open; return amts.map(a => (b = r2(b + a))); };
const E = (rows) => rows.map(([date, amount]) => ({ date, amount: r2(amount) }));
export const cases = [];

// 1. US checking, positive amounts in sections, checks-paid with date on the right, daily ending balance grid.
{
  const open = 2450.10;
  const dep = [['11/03', 'Payroll ACME CORP PPD ID: 9000001234', 1850.00], ['11/17', 'Payroll ACME CORP PPD ID: 9000001234', 1850.00], ['11/20', 'Remote Online Deposit 1', 125.50]];
  const chk = [['1041', '11/09', 150.00], ['1042', '11/16', 82.75]];
  const card = [['11/05', 'Card Purchase 11/04 Shell Oil 57442 Houston TX Card 1234', 45.12], ['11/12', 'Card Purchase With Pin 11/12 Kroger #123 Houston TX Card 1234', 132.40], ['11/21', 'ATM Withdrawal 11/21 Main St Houston TX Card 1234', 200.00]];
  const ele = [['11/02', 'Comcast Cable Payment PPD ID: 0000123', 89.99], ['11/15', 'Citi Card Online Payment 1234567 Web ID: CITICARDAP', 640.00], ['11/25', 'Zelle Payment To J Smith Jpm99abc', 75.00]];
  const fee = [['11/30', 'Monthly Service Fee', 12.00]];
  const tD = sum(dep.map(x => x[2])), tC = sum(chk.map(x => x[2])), tA = sum(card.map(x => x[2])), tE = sum(ele.map(x => x[2])), tF = 12;
  const close = r2(open + tD - tC - tA - tE - tF);
  const html = page(`<h1>Sample National Bank</h1><div>November 1, 2026 through November 30, 2026</div><div>Primary Account: 000000123456789</div>
  <h2>CHECKING SUMMARY</h2>${T([['', 0, 300], ['INSTANCES', 1], ['AMOUNT', 1]], [['Beginning Balance', '', '$' + m(open)], ['Deposits and Additions', '3', m(tD)], ['Checks Paid', '2', '-' + m(tC)], ['ATM &amp; Debit Card Withdrawals', '3', '-' + m(tA)], ['Electronic Withdrawals', '3', '-' + m(tE)], ['Fees', '1', '-' + m(tF)], ['Ending Balance', '12', '$' + m(close)]])}
  <h2>DEPOSITS AND ADDITIONS</h2>${T([['DATE', 0, 60], ['DESCRIPTION'], ['AMOUNT', 1]], [...dep.map(x => [x[0], x[1], m(x[2])]), ['', 'Total Deposits and Additions', '$' + m(tD)]])}
  <h2>CHECKS PAID</h2>${T([['CHECK NO.', 0, 70], ['DESCRIPTION'], ['DATE PAID', 0, 70], ['AMOUNT', 1]], [...chk.map(x => [x[0], '^', x[1], '$' + m(x[2])]), ['', 'Total Checks Paid', '', '$' + m(tC)]])}
  <h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${T([['DATE', 0, 60], ['DESCRIPTION'], ['AMOUNT', 1]], [...card.map(x => [x[0], x[1], m(x[2])]), ['', 'Total ATM &amp; Debit Card Withdrawals', '$' + m(tA)]])}
  <h2>ELECTRONIC WITHDRAWALS</h2>${T([['DATE', 0, 60], ['DESCRIPTION'], ['AMOUNT', 1]], [...ele.map(x => [x[0], x[1], m(x[2])]), ['', 'Total Electronic Withdrawals', '$' + m(tE)]])}
  <h2>FEES</h2>${T([['DATE', 0, 60], ['DESCRIPTION'], ['AMOUNT', 1]], [...fee.map(x => [x[0], x[1], m(x[2])]), ['', 'Total Fees', '$' + m(tF)]])}
  <h2>DAILY ENDING BALANCE</h2>${T([['DATE'], ['AMOUNT', 1], ['DATE'], ['AMOUNT', 1], ['DATE'], ['AMOUNT', 1]], [['11/02', m(2360.11), '11/09', m(4032.59), '11/16', m(3309.84)], ['11/03', m(4210.11), '11/12', m(3900.19), '11/17', m(5159.84)]])}`);
  cases.push({ name: 'us-chase-sections', truth: 'bank', html, expected: E([...dep.map(x => ['2026-' + x[0].replace('/', '-'), x[2]]), ...chk.map(x => ['2026-' + x[1].replace('/', '-'), -x[2]]), ...card.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]]), ...ele.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]]), ...fee.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])]) });
}

// 2. US corporate card, horizontal account summary, rewards box, interest table, YTD totals.
{
  const rows = [['10/30', '10/31', 'ONLINE PAYMENT - THANK YOU', -1200.00], ['11/02', '11/03', 'DELTA AIR LINES ATLANTA GA', 412.60], ['11/05', '11/06', 'MARRIOTT HOTELS BOSTON MA', 289.14], ['11/09', '11/10', 'UBER *TRIP HELP.UBER.COM CA', 23.45], ['11/12', '11/13', 'STAPLES 00123 BOSTON MA', 64.98], ['11/14', '11/15', 'STAPLES 00123 BOSTON MA RETURN', -45.00], ['11/20', '11/21', 'AWS EMEA AWS.AMAZON.COM', 100.16]];
  const open = 1200.00, close = r2(open + sum(rows.map(x => x[3])));
  const html = page(`<h1>Sample Business Card Services</h1><div>Corporate Card Statement</div><div>Company: Test Company LLC &nbsp; Cardmember: Test User &nbsp; Account ending 4321</div><div>Billing period: 10/29/2026 - 11/28/2026</div>
  <h2>Account Summary</h2>${T([['Previous Balance', 1], ['Payments/Credits', 1], ['Purchases', 1], ['Fees Charged', 1], ['Interest Charged', 1], ['New Balance', 1]], [['$' + m(open), '-$' + m(1245), '+$' + m(890.33), '+$0.00', '+$0.00', '=$' + m(close)]])}
  <div class="box">${lines(['Payment Due Date: 12/23/2026', 'Minimum Payment Due: $25.00', 'Credit Limit: $10,000.00 &nbsp; Available Credit: $' + m(10000 - close)])}</div>
  <div class="box">${lines(['Cash Back Rewards', 'Earned this period: $8.45 &nbsp;&nbsp; Total available: $56.10'])}</div>
  <h2>Account Activity</h2>${T([['Trans Date', 0, 60], ['Post Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], x[2], x[3] < 0 ? '-' + m(-x[3]) : m(x[3])]))}
  <h2>Fees Charged</h2>${lines(['Total fees for this period &nbsp;&nbsp; $0.00'])}
  <h2>Interest Charged</h2>${lines(['Total interest for this period &nbsp;&nbsp; $0.00'])}
  <h2>2026 Totals Year-to-Date</h2>${lines(['Total fees charged in 2026 &nbsp; $39.00', 'Total interest charged in 2026 &nbsp; $12.88'])}
  <h2>Interest Charge Calculation</h2>${T([['Type of Balance'], ['Annual Percentage Rate (APR)', 1], ['Balance Subject to Interest Rate', 1], ['Interest Charge', 1]], [['Purchases', '21.49% (v)', '$0.00', '$0.00'], ['Cash Advances', '29.49% (v)', '$0.00', '$0.00']])}`);
  cases.push({ name: 'us-corporate-card-horizontal', truth: 'card', html, expected: E(rows.map(x => [(x[0].startsWith('10') ? '2026-' : '2026-') + x[0].replace('/', '-'), -x[3]])) });
}

// 3. Store card printing every amount positive, with a return (documented limit: must not be green).
{
  const rows = [['11/04', 'PAYMENT RECEIVED - THANK YOU', 300.00, 1], ['11/06', 'STORE #0412 PURCHASE', 112.48, -1], ['11/13', 'STORE #0412 PURCHASE', 100.00, -1], ['11/18', 'RETURN STORE #0412', 25.00, 1]];
  const open = 300, close = r2(open - 300 + 212.48 - 25);
  const html = page(`<h1>Sample Home Store Credit Card</h1><div>Statement Closing Date: November 28, 2026 &nbsp; Billing cycle 10/29/2026 to 11/28/2026</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'Payments $300.00', 'Other Credits $25.00', 'Purchases/Debits $212.48', 'New Balance $' + m(close), 'Minimum Payment Due $27.00', 'Payment Due Date 12/22/2026', 'Credit Limit $2,500.00'])}</div>
  <h2>Transactions</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], m(x[2])]))}`);
  cases.push({ name: 'store-card-all-positive-return', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2] * x[3]])) });
}

// 4. Secured card: credits marked CR, charges unmarked, security deposit line.
{
  const rows = [['11/03', 'PAYMENT THANK YOU', 150.00, 'CR'], ['11/05', 'NETFLIX.COM LOS GATOS CA', 15.49], ['11/08', 'SHELL OIL 12345678 DALLAS TX', 38.20], ['11/15', 'TARGET 00012345 DALLAS TX', 64.33], ['11/16', 'TARGET 00012345 REFUND', 12.50, 'CR'], ['11/22', 'SPOTIFY USA NEW YORK NY', 10.99]];
  const open = 150, close = r2(open - 150 + 15.49 + 38.20 + 64.33 - 12.50 + 10.99);
  const html = page(`<h1>Sample Secured Credit Card</h1><div>Statement period 10/26/2026 - 11/25/2026</div>
  <div class="box">${lines(['Security deposit on file: $500.00', 'Credit Limit: $500.00', 'Previous Balance: $' + m(open), 'New Balance: $' + m(close), 'Minimum Payment Due: $25.00 by 12/20/2026'])}</div>
  <h2>Transactions</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], m(x[2]) + (x[3] ? ' CR' : '')]))}`);
  cases.push({ name: 'secured-card-cr-marks', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[3] ? x[2] : -x[2]])) });
}

// 5. Card with an installment plan summary table (dated, several amounts) after the transactions.
{
  const rows = [['11/01', 'AUTOMATIC PAYMENT - THANK YOU', -250.00], ['11/03', 'COSTCO WHSE #0123 SEATTLE WA', 187.42], ['11/07', 'MY PLAN FEE - PLAN 1', 1.72], ['11/10', 'APPLE.COM/BILL 866-712-7753 CA', 9.99], ['11/18', 'HOME DEPOT 4567 SEATTLE WA', 76.10]];
  const open = 1050, close = r2(open + sum(rows.map(x => x[2])));
  const html = page(`<h1>Sample Rewards Card</h1><div>Opening/Closing Date 10/25/26 - 11/24/26</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'Payment, Credits -$250.00', 'Purchases +$273.51', 'Fees Charged +$1.72', 'Interest Charged +$0.00', 'New Balance $' + m(close), 'Minimum Payment Due $135.00', 'Payment Due Date 12/22/26'])}</div>
  <h2>ACCOUNT ACTIVITY</h2>${T([['Date of Transaction', 0, 80], ['Merchant Name or Transaction Description'], ['$ Amount', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2])]))}
  <h2>MY PLAN SUMMARY</h2>${T([['Plan'], ['Plan created'], ['Original principal', 1], ['Remaining plan balance', 1], ['Monthly plan payment', 1], ['Fee', 1]], [['My Plan 1', '09/14/2026', '$600.00', '$400.00', '$100.00', '$1.72']])}
  <div class="muted">Your New Balance includes $400.00 in plan balances.</div>`);
  cases.push({ name: 'card-installment-plan-table', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])) });
}

// 6. UK current account, two pages, carried / brought forward, repeated headings.
{
  const p1 = [['3 Nov', 'Card payment to TESCO STORES 2041', -23.45], ['4 Nov', 'Direct debit to BRITISH GAS', -65.00], ['5 Nov', 'Bank Giro Credit SALARY ACME LTD', 2150.00], ['7 Nov', 'Card payment to AMAZON.CO.UK', -18.99], ['10 Nov', 'Standing order to J SMITH RENT', -850.00]];
  const p2 = [['12 Nov', 'Cash machine withdrawal LLOYDS BANK', -40.00], ['15 Nov', 'Refund from AMAZON.CO.UK', 18.99], ['18 Nov', 'Card payment to COSTA COFFEE', -3.85], ['22 Nov', 'Transfer from savings 20-00-00 87654321', 200.00]];
  const open = 1234.56; const b1 = runBal(open, p1.map(x => x[2])), cf = b1[b1.length - 1]; const b2 = runBal(cf, p2.map(x => x[2])), close = b2[b2.length - 1];
  const H = [['Date', 0, 55], ['Description'], ['Money out', 1], ['Money in', 1], ['Balance', 1]];
  const row = (x, b) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)];
  const html = page(`<h1>Sample Bank UK PLC</h1><div>Current Account &nbsp; Sort code 20-00-00 &nbsp; Account 12345678</div><div>Statement period 1 Nov 2026 - 30 Nov 2026</div>
  <h2>Your transactions</h2>${T(H, [['1 Nov', 'Start balance', '', '', m(open)], ...p1.map((x, i) => row(x, b1[i])), ['', 'Balance carried forward', '', '', m(cf)]])}
  <div class="pb"></div><div>Page 2 of 2</div>${T(H, [['', 'Balance brought forward', '', '', m(cf)], ...p2.map((x, i) => row(x, b2[i])), ['30 Nov', 'End balance', '', '', m(close)]])}`);
  const d = s => { const [dd] = s.split(' '); return '2026-11-' + dd.padStart(2, '0'); };
  cases.push({ name: 'uk-current-two-pages-bf-cf', truth: 'bank', html, expected: E([...p1, ...p2].map(x => [d(x[0]), x[2]])) });
}

// 7. Canadian chequing: balance once a day, wrapped descriptions, page 2 without repeated headings.
{
  const days = [
    ['Nov 3', [['e-Transfer sent<br>JOHN SMITH CA4f3kX9', -120.00], ['Interac purchase - 4521<br>TIM HORTONS #1234', -4.75]]],
    ['Nov 5', [['Payroll Deposit ACME INC', 1900.00]]],
    ['Nov 8', [['Misc Payment ROGERS', -95.40], ['Online Banking payment - 4410<br>VISA CARD', -600.00]]],
    ['Nov 14', [['Mortgage payment<br>SAMPLE MORTGAGE CO', -1250.00]]],
    ['Nov 20', [['e-Transfer received<br>JANE DOE', 60.00], ['Monthly fee', -4.00]]],
    ['Nov 28', [['Interac purchase - 9901<br>LOBLAWS #1022', -143.26]]],
  ];
  const open = 1500.00; let b = open; const rowsP1 = [], rowsP2 = []; const exp = [];
  days.forEach(([d, list], di) => list.forEach(([desc, a], i) => { b = r2(b + a); const r = [i === 0 ? d : '', desc, a < 0 ? m(-a) : '', a > 0 ? m(a) : '', i === list.length - 1 ? m(b) : '']; (di < 3 ? rowsP1 : rowsP2).push(r); exp.push(['2026-11-' + d.split(' ')[1].padStart(2, '0'), a]); }));
  const close = b; const dep = sum(exp.filter(x => x[1] > 0).map(x => x[1])), wd = -sum(exp.filter(x => x[1] < 0).map(x => x[1]));
  const H = [['Date', 0, 50], ['Description', 0, 250], ['Withdrawals ($)', 1], ['Deposits ($)', 1], ['Balance ($)', 1]];
  const html = page(`<h1>Sample Royal Bank of Canada-style Statement</h1><div>Day to Day Banking &nbsp; Chequing account 12345-1234567</div><div>From November 1, 2026 to November 30, 2026</div>
  <div class="box">${lines(['Your opening balance on November 1, 2026 &nbsp; $' + m(open), 'Total deposits into your account &nbsp; + ' + m(dep), 'Total withdrawals from your account &nbsp; - ' + m(wd), 'Your closing balance on November 30, 2026 &nbsp; = $' + m(close)])}</div>
  <h2>Details of your account activity</h2>${T(H, [['', 'Opening Balance', '', '', m(open)], ...rowsP1])}
  <div class="pb"></div><div>2 of 2</div>${T([['', 0, 50], ['', 0, 250], ['', 1], ['', 1], ['', 1]], [...rowsP2, ['', 'Closing Balance', '', '', m(close)]])}`);
  cases.push({ name: 'ca-chequing-daily-balance-no-repeat-heading', truth: 'bank', html, expected: E(exp) });
}

// 8. Australian account: balances with CR, three-line descriptions with a value date.
{
  const rows = [['02 Nov', 'Direct Credit 123456 ACME PTY LTD<br>SALARY', 0, 3100.00], ['04 Nov', 'Woolworths 1234 Sydney AU<br>Card xx1234<br>Value Date: 02/11/2026', 87.45, 0], ['06 Nov', 'Transfer To J Smith<br>NetBank Rent', 1600.00, 0], ['10 Nov', 'Transfer from xx5678<br>CommBank app Savings', 0, 250.00], ['15 Nov', 'Account Fee', 4.00, 0], ['21 Nov', 'BPAY Origin Energy', 212.30, 0]];
  const open = 1000; const bals = runBal(open, rows.map(x => x[3] - x[2])); const close = bals[bals.length - 1];
  const html = page(`<h1>Sample Bank of Australia</h1><div>Smart Access &nbsp; BSB 062-000 &nbsp; Account Number 1234 5678</div><div>Statement Period 1 Nov 2026 - 30 Nov 2026</div>
  ${T([['Date', 0, 55], ['Transaction', 0, 240], ['Debit', 1], ['Credit', 1], ['Balance', 1]], [['01 Nov 2026', 'OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...rows.map((x, i) => [x[0], x[1], x[2] ? m(x[2]) : '', x[3] ? m(x[3]) : '', '$' + m(bals[i]) + ' CR']), ['30 Nov 2026', 'CLOSING BALANCE', '', '', '$' + m(close) + ' CR']])}`);
  cases.push({ name: 'au-cr-balances-value-date-wrap', truth: 'bank', html, expected: E(rows.map(x => ['2026-11-' + x[0].slice(0, 2), x[3] - x[2]])) });
}

// 9. Indian account: dd/mm/yy, Indian digit grouping, long narrations wrapping, summary at the end.
{
  const rows = [['01/11/26', 'UPI-RAHUL SHARMA-rahul@okhdfc-HDFC0001234-631234567890-PAYMENT FOR RENT', '0000631234567890', 25000.00, 0], ['03/11/26', 'NEFT CR-ICIC0000123-ACME TECHNOLOGIES PVT LTD-SALARY NOV 2026', 'N307260012345678', 0, 85000.00], ['05/11/26', 'POS 4XXXXXX1234 BIGBASKET BANGALORE', '0000530912345678', 3450.00, 0], ['12/11/26', 'ACH D- TP ACH HDFCLTD-LOAN EMI 1234567', '0000000000012345', 22000.00, 0], ['20/11/26', 'ATW-4XXXXXX1234-S1ACBL12-BANGALORE', '0000000000004521', 10000.00, 0], ['25/11/26', 'IMPS-631234567-PRIYA-SBIN0001234-XXXXXXX1234-GIFT', '0000631234567999', 3000.00, 0]];
  const open = 125000; const bals = runBal(open, rows.map(x => x[4] - x[3])); const close = bals[bals.length - 1];
  const html = page(`<h1>Sample Bank India Ltd</h1><div>Savings Account &nbsp; Account No : 50100123456789 &nbsp; IFSC : SMPL0001234</div><div>Statement From : 01/11/2026 To : 30/11/2026</div>
  ${T([['Date', 0, 50], ['Narration', 0, 190], ['Chq./Ref.No.', 0, 100], ['Value Dt', 0, 50], ['Withdrawal Amt.', 1], ['Deposit Amt.', 1], ['Closing Balance', 1]], rows.map((x, i) => [x[0], x[1], x[2], x[0], x[3] ? inr(x[3]) : '', x[4] ? inr(x[4]) : '', inr(bals[i])]))}
  <h2>STATEMENT SUMMARY :-</h2>${T([['Opening Balance', 1], ['Dr Count', 1], ['Cr Count', 1], ['Debits', 1], ['Credits', 1], ['Closing Bal', 1]], [[inr(open), '5', '1', inr(63450), inr(85000), inr(close)]])}`);
  cases.push({ name: 'in-narration-wrap-indian-grouping', truth: 'bank', html, expected: E(rows.map(x => ['2026-11-' + x[0].slice(0, 2), x[4] - x[3]])) });
}

// 10. Credit union: two accounts on one statement, each with previous/new balance rows, plus an all-accounts total.
{
  const sv = [['11/15', 'Dividend', 0.42], ['11/20', 'Transfer from Share Draft ****1002', 100.00]];
  const ck = [['11/02', 'ACH Deposit EMPLOYER PAYROLL', 1400.00], ['11/05', 'POS Debit WALMART #1234', -85.23], ['11/20', 'Transfer to Share Savings ****1001', -100.00], ['11/25', 'Share Draft #1205', -300.00]];
  const so = 500, co = 1200; const sb = runBal(so, sv.map(x => x[2])), cb = runBal(co, ck.map(x => x[2]));
  const H = [['Date', 0, 55], ['Transaction Description'], ['Withdrawals', 1], ['Deposits', 1], ['Balance', 1]];
  const row = (x, b) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)];
  const html = page(`<h1>Sample Community Credit Union</h1><div>Statement Period: 11/01/2026 - 11/30/2026 &nbsp; Member Number 445566</div>
  <h2>Share Savings ****1001</h2>${T(H, [['11/01', 'Previous Balance', '', '', m(so)], ...sv.map((x, i) => row(x, sb[i])), ['11/30', 'New Balance', '', '', m(sb[sb.length - 1])]])}
  <h2>Share Draft Checking ****1002</h2>${T(H, [['11/01', 'Previous Balance', '', '', m(co)], ...ck.map((x, i) => row(x, cb[i])), ['11/30', 'New Balance', '', '', m(cb[cb.length - 1])]])}
  <div class="box">Total of all accounts &nbsp; $${m(r2(sb[sb.length - 1] + cb[cb.length - 1]))}</div>`);
  cases.push({ name: 'cu-two-accounts-combined', truth: 'bank', multi: true, html, expected: E([...sv, ...ck].map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 11. Auto finance (loan) statement: single amount column with a balance owed.
{
  const html = page(`<h1>Sample Auto Finance</h1><div>Account number ****7788 &nbsp; Statement date 11/30/2026</div>
  <div class="box">${lines(['Principal balance $14,150.00', 'Payment due date 12/15/2026', 'Amount due $389.00', 'Interest rate 3.25%'])}</div>
  <h2>Transaction history</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1], ['Balance', 1]], [['11/01', 'Beginning balance', '', m(14500)], ['11/01', 'Interest charged', m(39), m(14539)], ['11/15', 'Payment received - thank you', '-' + m(389), m(14150)]])}`);
  cases.push({ name: 'auto-loan-single-column', truth: 'liability', html, expected: E([['2026-11-01', -39], ['2026-11-15', 389]]) });
}

// 12. Checking with a reserve line box (credit limit, available credit, minimum payment due $0.00).
{
  const rows = [['11/04', 'DEBIT CARD PURCHASE SAFEWAY #1234 OAKLAND CA', -64.10], ['11/06', 'MOBILE DEPOSIT', 250.00], ['11/12', 'ACH DEBIT PG&amp;E WEB ONLINE', -132.55], ['11/19', 'DEBIT CARD REFUND SAFEWAY #1234', 12.00], ['11/27', 'CHECK 2041', -400.00]];
  const open = 800; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Bank of the West Coast</h1><div>Statement period 11/01/2026 to 11/30/2026</div><div>Easy Checking ****2233</div>
  <div class="box">${lines(['Reserve Line ****2299', 'Credit limit $2,000.00', 'Available credit $2,000.00', 'Amount owed $0.00', 'Minimum payment due $0.00'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1], ['Balance', 1]], [['11/01', 'Beginning balance', '', m(open)], ...rows.map((x, i) => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2]), m(bals[i])]), ['11/30', 'Ending balance', '', m(bals[bals.length - 1])]])}`);
  cases.push({ name: 'checking-with-reserve-line-box', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 13. Savings: Deposits before Withdrawals, APY/interest lines, a pending section after the table.
{
  const rows = [['11/05', 'Transfer from Checking ****1234', 500.00], ['11/18', 'Transfer to Checking ****1234', -300.00], ['11/30', 'Interest Paid', 5.87]];
  const open = 1700; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Online Bank</h1><div>Online Savings Account ****3344</div><div>Statement Period: November 1, 2026 - November 30, 2026</div>
  <div class="box">${lines(['Annual Percentage Yield Earned 4.10%', 'Interest paid this statement period $5.87', 'Interest paid year-to-date $52.31'])}</div>
  <h2>Activity</h2>${T([['Date', 0, 60], ['Description'], ['Deposits', 1], ['Withdrawals', 1], ['Balance', 1]], [['11/01', 'Beginning Balance', '', '', m(open)], ...rows.map((x, i) => [x[0], x[1], x[2] > 0 ? m(x[2]) : '', x[2] < 0 ? m(-x[2]) : '', m(bals[i])]), ['11/30', 'Ending Balance', '', '', m(bals[bals.length - 1])]])}
  <h2>Pending Transactions</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], [['12/01', 'Transfer from Checking ****1234', '200.00'], ['12/01', 'Transfer to Checking ****1234', '-50.00']])}`);
  cases.push({ name: 'savings-pending-and-interest', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 14. Checking with debit-card rows, a card ad and an overdraft fee summary table.
{
  const rows = [['11/03', 'Debit Card Purchase 11/02 TRADER JOES #123', -54.32], ['11/06', 'Direct Deposit ACME PAYROLL', 2400.00], ['11/09', 'Debit Card Purchase 11/08 NETFLIX.COM', -15.49], ['11/14', 'Online Transfer to Credit Card ending 9876', -500.00], ['11/21', 'Debit Card Credit 11/20 AMAZON RETURN', 29.99], ['11/28', 'Check #1203', -120.00]];
  const open = 3210; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Regional Bank</h1><div>Statement period: 11/01/2026 - 11/30/2026</div><div>Advantage Checking ****6677</div>
  <div class="box">Get 3% cash back with the Sample Rewards Visa credit card. No annual fee. Apply today at www.example.com/card</div>
  <div>Beginning balance on November 1 &nbsp; $${m(open)} &nbsp;&nbsp; Ending balance on November 30 &nbsp; $${m(bals[bals.length - 1])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Debits', 1], ['Credits', 1], ['Balance', 1]], rows.map((x, i) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(bals[i])]))}
  <h2>Overdraft and Returned Item Fees</h2>${T([[''], ['Total for this period', 1], ['Total year-to-date', 1]], [['Total Overdraft Fees', '$0.00', '$35.00'], ['Total Returned Item Fees', '$0.00', '$0.00']])}`);
  cases.push({ name: 'checking-card-ad-fee-summary', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 15. Rewards card: cash back redemption credit, points box, bonus offer text with amounts under the table.
{
  const rows = [['11/02', 'PAYMENT - THANK YOU', -980.00], ['11/04', 'WHOLE FOODS #10234 AUSTIN TX', 132.18], ['11/09', 'CASH BACK REDEMPTION STATEMENT CREDIT', -25.00], ['11/11', 'SHELL OIL 57392 AUSTIN TX', 48.02], ['11/19', 'DELTA 0062345678901 DELTA.COM', 865.00]];
  const open = 980, close = r2(open + sum(rows.map(x => x[2])));
  const html = page(`<h1>Sample Rewards Visa Signature</h1><div>Statement Closing Date 11/25/2026 &nbsp; Account ending 5566</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'Payments -$980.00', 'Other Credits -$25.00', 'Purchases +$1,045.20', 'New Balance $' + m(close), 'Statement balance $' + m(close) + ' is due 12/20/2026', 'Minimum Payment Due $35.00'])}</div>
  <div class="box">${lines(['Points summary', 'Previous points balance 12,340', 'Points earned this period 1,045', 'New points balance 13,385'])}</div>
  <h2>Transactions</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2])]))}
  <div class="box">Limited time offer: earn a $200.00 bonus after you spend $500.00 on purchases in the first 3 months. Terms apply.</div>`);
  cases.push({ name: 'rewards-card-redemption-offer-box', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])) });
}

// 16. Card, two cardmembers, per-card totals, page 2 without headings, reference numbers.
{
  const pay = [['11/05', '11/05', '2469216ABC1', 'AUTOPAY PAYMENT - THANK YOU', -410.00]];
  const c1 = [['11/03', '11/04', '2413746D2F7', 'CHEVRON 0012345 SAN JOSE CA', 41.20], ['11/07', '11/08', '2443106E9A1', 'COSTCO GAS #0123 SAN JOSE CA', 52.10], ['11/15', '11/16', '2469216FF22', 'RESTAURANT ABC SAN JOSE CA', 88.45]];
  const c2 = [['11/09', '11/10', '2427335AB10', 'TARGET T-1234 SAN JOSE CA', 77.77], ['11/22', '11/23', '2445500CC77', 'CVS PHARMACY 0123 SAN JOSE CA', 23.18]];
  const open = 410, close = r2(open + sum([...pay, ...c1, ...c2].map(x => x[4])));
  const H = [['Trans Date', 0, 55], ['Post Date', 0, 55], ['Reference Number', 0, 95], ['Description'], ['Amount', 1]];
  const row = x => [x[0], x[1], x[2], x[3], x[4] < 0 ? '-' + m(-x[4]) : m(x[4])];
  const blank = [['', 0, 55], ['', 0, 55], ['', 0, 95], [''], ['', 1]];
  const html = page(`<h1>Sample Card Company</h1><div>Statement Closing Date 11/26/2026 &nbsp; Account ending 1111</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'Payments and Other Credits -$410.00', 'Purchases and Adjustments +$282.70', 'New Balance $' + m(close), 'Payment Due Date 12/21/2026', 'Minimum Payment Due $35.00'])}</div>
  <h2>Transactions</h2>${T(H, [['', '', '', '<b>Payments and Other Credits</b>', ''], ...pay.map(row), ['', '', '', '<b>TEST USER Card ending 1111</b>', ''], ...c1.map(row), ['', '', '', 'Total for TEST USER card ending 1111', '$' + m(181.75)]])}
  <div>Continued on next page</div><div class="pb"></div><div>Page 2 of 2</div>
  ${T(blank, [['', '', '', '<b>SECOND USER Card ending 2222</b>', ''], ...c2.map(row), ['', '', '', 'Transactions this cycle (Card 2222) $' + m(100.95), '']])}`);
  cases.push({ name: 'card-two-members-page2-no-heading', truth: 'card', html, expected: E([...pay, ...c1, ...c2].map(x => ['2026-' + x[0].replace('/', '-'), -x[4]])) });
}

// 17. Online-banking printout: newest first, Type column (Debit/Credit) with unsigned amounts, no opening/closing.
{
  const chrono = [['11/03/2026', 'ATM WITHDRAWAL 1234 MAIN ST', -100.00], ['11/10/2026', 'POS PURCHASE KROGER #567', -62.40], ['11/18/2026', 'CHECK 1001', -300.00], ['11/20/2026', 'DIRECT DEP ACME CORP PAYROLL', 1500.00], ['11/25/2026', 'VENMO PAYMENT 1023456789', -45.00], ['11/28/2026', 'ZELLE FROM J SMITH', 200.00]];
  const bals = runBal(2257.50, chrono.map(x => x[2]));
  const rows = chrono.map((x, i) => [...x, bals[i]]).reverse();
  const html = page(`<h1>Sample Online Banking</h1><div>Account Activity - Checking ...4455</div><div>Printed 12/01/2026</div>
  ${T([['Date', 0, 75], ['Description'], ['Type', 0, 55], ['Amount', 1], ['Balance', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? 'Debit' : 'Credit', m(Math.abs(x[2])), m(x[3])]))}`);
  cases.push({ name: 'online-newest-first-type-column', truth: 'bank', html, expected: E(rows.map(x => [x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), x[2]])) });
}

// 18. Checking with a credit-builder loan box.
{
  const rows = [['11/03', 'PAYROLL DEPOSIT ACME', 980.00], ['11/05', 'CREDIT BUILDER LOAN PMT', -40.00], ['11/09', 'DEBIT CARD PURCHASE ALDI 123', -71.32], ['11/16', 'ATM CASH WITHDRAWAL', -60.00], ['11/24', 'DEBIT CARD PURCHASE SHELL', -38.90]];
  const open = 640; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Neighborhood Bank</h1><div>Statement period 11/01/2026 - 11/30/2026</div>
  <div class="box">${lines(['Everyday Checking ****5678', 'Credit Builder Loan ****9012 &nbsp; Loan balance $480.00 &nbsp; Next payment due 12/05/2026'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1], ['Balance', 1]], [['11/01', 'Beginning balance', '', m(open)], ...rows.map((x, i) => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2]), m(bals[i])]), ['11/30', 'Ending balance', '', m(bals[bals.length - 1])]])}`);
  cases.push({ name: 'checking-credit-builder-box', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 19. BofA-style sections with signed amounts, card-account subheadings, wrapped ACH descriptions, checks table.
{
  const dep = [['11/03/26', 'ACME CORP DES:PAYROLL ID:1234567 INDN:TEST USER CO ID:XXXXXXXXX PPD', 2300.00], ['11/14/26', 'Online Banking transfer from SAV 5678 Confirmation# 1234567890', 200.00]];
  const wd = [['11/04/26', 'CHECKCARD 1103 STARBUCKS STORE 12345 SEATTLE WA', -6.45], ['11/07/26', 'PURCHASE 1107 AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', -54.99], ['11/20/26', 'BANK OF SAMPLE CREDIT CARD Bill Payment', -300.00], ['11/26/26', 'ATM WITHDRAWAL 11/26 1234 MAIN ST SEATTLE WA', -100.00]];
  const chk = [['11/10/26', '1205', -150.00]];
  const fee = [['11/30/26', 'Monthly Maintenance Fee', -12.00]];
  const open = 1000; const all = [...dep, ...wd, ...chk, ...fee]; const close = r2(open + sum(all.map(x => x[2])));
  const sg = v => v < 0 ? '-' + m(-v) : m(v);
  const html = page(`<h1>Sample Bank of America-style Statement</h1><div>Your Adv Plus Banking &nbsp; for November 1, 2026 to November 30, 2026 &nbsp; Account number: 0000 1234 5678</div>
  <h2>Account summary</h2>${T([['', 0, 320], ['', 1]], [['Beginning balance on November 1, 2026', '$' + m(open)], ['Deposits and other additions', m(2500)], ['Withdrawals and other subtractions', '-' + m(461.44)], ['Checks', '-' + m(150)], ['Service fees', '-' + m(12)], ['Ending balance on November 30, 2026', '$' + m(close)]])}
  <h2>Deposits and other additions</h2>${T([['Date', 0, 60], ['Description', 0, 330], ['Amount', 1]], [...dep.map(x => [x[0], x[1], sg(x[2])]), ['', 'Total deposits and other additions', '$' + m(2500)]])}
  <h2>Withdrawals and other subtractions</h2>${T([['Date', 0, 60], ['Description', 0, 330], ['Amount', 1]], [['', 'Card account # XXXX XXXX XXXX 1234', ''], ...wd.map(x => [x[0], x[1], sg(x[2])]), ['', 'Total withdrawals and other subtractions', '-$' + m(461.44)]])}
  <h2>Checks</h2>${T([['Date', 0, 60], ['Check #', 0, 330], ['Amount', 1]], [...chk.map(x => [x[0], x[1], sg(x[2])]), ['', 'Total checks', '-$' + m(150)]])}
  <h2>Service fees</h2>${T([['Date', 0, 60], ['Transaction description', 0, 330], ['Amount', 1]], [...fee.map(x => [x[0], x[1], sg(x[2])]), ['', 'Total service fees', '-$' + m(12)]])}`);
  cases.push({ name: 'boa-signed-sections-wrapped-ach', truth: 'bank', html, expected: E(all.map(x => ['20' + x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), x[2]])) });
}

// 20. Vehicle lease account: Charges / Payments / Balance (amount owed).
{
  const rows = [['11/05', 'Payment - Thank you', 0, 389.00], ['11/10', 'Monthly lease charge', 389.00, 0], ['11/10', 'Sales tax', 27.23, 0], ['11/20', 'Toll violation admin fee', 25.00, 0]];
  const bals = runBal(389, rows.map(x => x[2] - x[3]));
  const html = page(`<h1>Sample Auto Leasing</h1><div>Vehicle Lease Account Statement &nbsp; Lease account ****4455 &nbsp; Statement date 11/30/2026</div>
  <div class="box">${lines(['Monthly lease payment $389.00', 'Payment due date 12/10/2026', 'Total amount due $' + m(bals[bals.length - 1])])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Charges', 1], ['Payments', 1], ['Balance', 1]], [['11/01', 'Previous balance', '', '', m(389)], ...rows.map((x, i) => [x[0], x[1], x[2] ? m(x[2]) : '', x[3] ? m(x[3]) : '', m(bals[i])])])}`);
  cases.push({ name: 'vehicle-lease-charges-payments', truth: 'liability', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[3] - x[2]])) });
}

// 21. Wells-style: two-line headings, check number column, daily balance, dates inside descriptions, Totals row.
{
  const days = [['11/3', [['', 'Purchase authorized on 11/01 Shell Oil 12345678 Houston TX S386305123456 Card 1234', -42.10], ['', 'ACME Inc Payroll 261103 xxxxx1234 Test User', 1750.00]]], ['11/7', [['1001', 'Check', -200.00]]], ['11/12', [['', 'Online Transfer to Test User Way2Save Savings xxxxxx5678 Ref #Ib0abcdef on 11/12/26', -100.00], ['', 'Recurring Payment authorized on 11/11 Spotify USA 877-778-1161 NY S586316123456 Card 1234', -10.99]]], ['11/21', [['', 'Zelle From Jane Doe on 11/21 Ref # Bacabc123', 60.00]]], ['11/30', [['', 'Monthly Service Fee', -10.00]]]];
  const open = 1234.00; let b = open; const rows = [], exp = [];
  for (const [d, list] of days) list.forEach(([cn, desc, a], i) => { b = r2(b + a); rows.push([i === 0 ? d : '', cn, desc, a > 0 ? m(a) : '', a < 0 ? m(-a) : '', i === list.length - 1 ? m(b) : '']); exp.push(['2026-11-' + d.split('/')[1].padStart(2, '0'), a]); });
  const din = sum(exp.filter(x => x[1] > 0).map(x => x[1])), dout = -sum(exp.filter(x => x[1] < 0).map(x => x[1]));
  const html = page(`<h1>Sample Wells-style Bank</h1><div>Everyday Checking &nbsp; Account number: 1234567890 &nbsp; November 1, 2026 - November 30, 2026</div>
  <div class="box">${lines(['Beginning balance on 11/1 &nbsp; $' + m(open), 'Deposits/Additions &nbsp; ' + m(din), 'Withdrawals/Subtractions &nbsp; - ' + m(dout), 'Ending balance on 11/30 &nbsp; $' + m(b)])}</div>
  <h2>Transaction history</h2>${T([['Date', 0, 40], ['Check<br>Number', 0, 50], ['Description', 0, 260], ['Deposits/<br>Credits', 1], ['Withdrawals/<br>Debits', 1], ['Ending daily<br>balance', 1]], [...rows, ['', '', 'Ending balance on 11/30', '', '', m(b)], ['', '', 'Totals', '$' + m(din), '$' + m(dout), '']])}`);
  cases.push({ name: 'wells-two-line-heading-totals-row', truth: 'bank', html, expected: E(exp) });
}

// 22. Canadian credit card: uppercase month dates, -$ credits, interest row, cash back box.
{
  const rows = [['NOV 3', 'NOV 4', 'PAYMENT - THANK YOU', -500.00], ['NOV 5', 'NOV 6', 'TIM HORTONS #1234 TORONTO ON', 4.25], ['NOV 8', 'NOV 9', 'AMAZON.CA*1A2B3C AMAZON.CA ON', 54.30], ['NOV 12', 'NOV 13', 'AMAZON.CA REFUND AMAZON.CA ON', -20.00], ['NOV 20', 'NOV 21', 'PETRO-CANADA 12345 TORONTO ON', 61.12], ['NOV 30', 'NOV 30', 'PURCHASE INTEREST', 3.21]];
  const open = 500, close = r2(open + sum(rows.map(x => x[3])));
  const html = page(`<h1>Sample Cash Back Visa Card</h1><div>STATEMENT PERIOD: NOVEMBER 1, 2026 TO NOVEMBER 30, 2026</div>
  <div class="box">${lines(['Previous Statement Balance $' + m(open), 'Payments &amp; Credits -$520.00', 'Purchases &amp; Debits $119.67', 'Interest $3.21', 'Fees $0.00', 'NEW BALANCE $' + m(close), 'Minimum Payment $10.00', 'Payment Due Date DEC 22, 2026', 'Credit Limit $5,000.00', 'Cash Back Dollars earned this statement $1.20'])}</div>
  ${T([['TRANSACTION DATE', 0, 80], ['POSTING DATE', 0, 80], ['ACTIVITY DESCRIPTION'], ['AMOUNT($)', 1]], rows.map(x => [x[0], x[1], x[2], x[3] < 0 ? '-$' + m(-x[3]) : '$' + m(x[3])]))}`);
  cases.push({ name: 'ca-card-month-dates-dollar-minus', truth: 'card', html, expected: E(rows.map(x => ['2026-11-' + x[0].split(' ')[1].padStart(2, '0'), -x[3]])) });
}

// 23. UK credit card: credits marked CR, foreign-currency note inside a description.
{
  const rows = [['02 Nov', 'TESCO STORES 2041 LONDON', 32.10], ['05 Nov', 'PAYMENT RECEIVED - THANK YOU', 245.10, 'CR'], ['09 Nov', 'TFL TRAVEL CH TFL.GOV.UK/CP', 12.40], ['14 Nov', 'ASOS.COM REFUND', 30.00, 'CR'], ['18 Nov', 'AMAZON.COM 23.50 USD @ 1.2700', 18.50], ['18 Nov', 'NON-STERLING TRANSACTION FEE', 0.99]];
  const open = 245.10, close = r2(open - 245.10 + 32.10 + 12.40 - 30 + 18.50 + 0.99);
  const html = page(`<h1>Sample Card UK</h1><div>Statement date 25 November 2026 &nbsp; Card number ending 4455</div>
  <div class="box">${lines(['Previous balance £' + m(open), 'New balance £' + m(close), 'Minimum payment £25.00', 'Payment due 20 December 2026', 'Credit limit £3,000.00'])}</div>
  ${T([['Date', 0, 55], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], m(x[2]) + (x[3] ? ' CR' : '')]))}`);
  cases.push({ name: 'uk-card-cr-credits-fx-note', truth: 'card', html, expected: E(rows.map(x => ['2026-11-' + x[0].slice(0, 2), x[3] ? x[2] : -x[2]])) });
}

// 24. Bank with positive-amount sections: Transfers In / Transfers Out / Card Transactions / Other Debits.
{
  const sec = [['Deposits', 1, [['11/02', 'ACH CREDIT ACME PAYROLL', 1600.00]]], ['Transfers In', 1, [['11/08', 'TRANSFER FROM SAVINGS XXXX9988', 300.00]]], ['Transfers Out', -1, [['11/10', 'TRANSFER TO SAVINGS XXXX9988', 150.00], ['11/24', 'TRANSFER TO J SMITH XXXX1111', 75.00]]], ['Card Transactions', -1, [['11/04', 'POS DEBIT CHIPOTLE 1234', 12.85], ['11/17', 'POS DEBIT HOME DEPOT 0456', 220.40]]], ['Other Debits', -1, [['11/30', 'SERVICE CHARGE', 5.00]]]];
  const open = 950; const all = sec.flatMap(([, s, list]) => list.map(x => [x[0], s * x[2]])); const close = r2(open + sum(all.map(x => x[1])));
  const html = page(`<h1>Sample Federal Credit Union</h1><div>Statement Period 11/01/2026 thru 11/30/2026</div><div>Free Checking ****3030</div>
  <div class="box">${lines(['Beginning Balance $' + m(open), 'Ending Balance $' + m(close)])}</div>
  ${sec.map(([t, , list]) => `<h2>${t}</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], [...list.map(x => [x[0], x[1], m(x[2])]), ['', 'Total ' + t, '$' + m(sum(list.map(x => x[2])))]])}`).join('')}`);
  cases.push({ name: 'cu-positive-sections-transfers', truth: 'bank', html, expected: E(all.map(x => ['2026-' + x[0].replace('/', '-'), x[1]])) });
}

// 25. Bottom-aligned wrapped descriptions (amount on the last line of the description) in a debit/credit/balance table.
{
  const rows = [['11/02', 'POINT OF SALE WITHDRAWAL<br>WALGREENS #1234 CHICAGO IL', -18.76], ['11/06', 'EXTERNAL DEPOSIT<br>ACME CORP - DIRECT DEP', 2100.00], ['11/13', 'EXTERNAL WITHDRAWAL<br>CITY OF CHICAGO - UTILITY', -84.20], ['11/19', 'POINT OF SALE WITHDRAWAL<br>JEWEL OSCO 0123 CHICAGO IL', -96.15], ['11/27', 'ATM WITHDRAWAL<br>123 N STATE ST CHICAGO IL', -60.00]];
  const open = 512.34; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Midwest Bank</h1><div>Statement Period 11/01/2026 to 11/30/2026</div><div>Personal Checking Account ****7070</div>
  ${T([['Date', 0, 60], ['Description', 0, 260], ['Withdrawals', 1], ['Deposits', 1], ['Balance', 1]], [['11/01', 'Beginning Balance', '', '', m(open)], ...rows.map((x, i) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(bals[i])]), ['11/30', 'Ending Balance', '', '', m(bals[bals.length - 1])]], 'bot')}`);
  cases.push({ name: 'bottom-aligned-wraps', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// ---------------------------------------------------------------- second batch: aimed at weak spots
// 26. Card with positive amounts by section: "Payments and Credits" and "Purchases".
{
  const pc = [['11/04', 'PAYMENT RECEIVED - THANK YOU', 640.00], ['11/12', 'BEST BUY 00123 RETURN', 59.99]];
  const pu = [['11/02', 'WALGREENS #4521', 23.10], ['11/08', 'BEST BUY 00123', 59.99], ['11/15', 'EXXONMOBIL 4455', 44.80], ['11/21', 'NETFLIX.COM', 15.49]];
  const open = 640, close = r2(open - 640 - 59.99 + 23.10 + 59.99 + 44.80 + 15.49);
  const html = page(`<h1>Sample Card Bank</h1><div>Statement period 10/27/2026 - 11/26/2026</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'Payments and Credits $' + m(699.99), 'Purchases $' + m(143.38), 'New Balance $' + m(close), 'Minimum Payment Due $25.00', 'Payment Due Date 12/21/2026'])}</div>
  <h2>Payments and Credits</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], [...pc.map(x => [x[0], x[1], m(x[2])]), ['', 'Total Payments and Credits', '$' + m(699.99)]])}
  <h2>Purchases</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], [...pu.map(x => [x[0], x[1], m(x[2])]), ['', 'Total Purchases', '$' + m(143.38)]])}`);
  cases.push({ name: 'card-positive-sections', truth: 'card', html, expected: E([...pc.map(x => ['2026-' + x[0].replace('/', '-'), x[2]]), ...pu.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])]) });
}

// 27/28. UK account overdrawn all month: balances marked D (a) in the same cell, (b) in a separate narrow column.
for (const sep of [false, true]) {
  const rows = [['3 Nov', 'CARD PAYMENT TESCO', -20.00], ['6 Nov', 'DD COUNCIL TAX', -112.00], ['10 Nov', 'CR SALARY ACME LTD', 300.00], ['14 Nov', 'CARD PAYMENT SHELL', -45.50], ['20 Nov', 'ATM CASH', -30.00]];
  const open = -500; const bals = runBal(open, rows.map(x => x[2]));
  const bcell = v => sep ? [m(Math.abs(v)), v < 0 ? 'D' : ''] : [m(Math.abs(v)) + (v < 0 ? ' D' : '')];
  const H = [['Date', 0, 55], ['Payment type and details'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1], ...(sep ? [['', 0, 12]] : [])];
  const html = page(`<h1>Sample High Street Bank plc</h1><div>Your Statement &nbsp; Sort Code 40-00-00 &nbsp; Account Number 11223344</div><div>1 November to 30 November 2026</div>
  <div class="box">Arranged overdraft limit £1,000.00</div>
  ${T(H, [['1 Nov', 'BALANCE BROUGHT FORWARD', '', '', ...bcell(open)], ...rows.map((x, i) => [x[0], x[1], x[2] < 0 ? m(-x[2]) : '', x[2] > 0 ? m(x[2]) : '', ...bcell(bals[i])]), ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', ...bcell(bals[bals.length - 1])]])}`);
  cases.push({ name: 'uk-overdrawn-D-' + (sep ? 'separate-column' : 'same-cell'), truth: 'bank', html, expected: E(rows.map(x => ['2026-11-' + x[0].split(' ')[0].padStart(2, '0'), x[2]])) });
}

// 29. Newest-first register over two pages with repeated headings, opening and closing printed.
{
  const chrono = [['11/02/2026', 'DEPOSIT BRANCH 0123', 400.00], ['11/04/2026', 'POS DEBIT SAFEWAY', -82.11], ['11/09/2026', 'ACH DEBIT VERIZON WIRELESS', -95.00], ['11/13/2026', 'ACH CREDIT IRS TREAS 310 TAX REF', 612.00], ['11/18/2026', 'POS DEBIT TARGET', -41.27], ['11/22/2026', 'CHECK 3301', -250.00], ['11/26/2026', 'ATM WITHDRAWAL', -60.00], ['11/29/2026', 'POS DEBIT COSTCO', -133.48]];
  const open = 1000; const bals = runBal(open, chrono.map(x => x[2])); const close = bals[bals.length - 1];
  const rows = chrono.map((x, i) => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2]), m(bals[i])]).reverse();
  const H = [['Posted Date', 0, 75], ['Description'], ['Amount', 1], ['Balance', 1]];
  const html = page(`<h1>Sample Savings Bank</h1><div>Checking Account ****8080 &nbsp; Statement Period 11/01/2026 - 11/30/2026</div>
  <div class="box">${lines(['Beginning Balance $' + m(open), 'Ending Balance $' + m(close)])}</div>
  ${T(H, rows.slice(0, 4))}<div class="pb"></div><div>Page 2 of 2</div>${T(H, rows.slice(4))}`);
  cases.push({ name: 'newest-first-two-pages', truth: 'bank', html, expected: E([...chrono].reverse().map(x => [x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), x[2]])) });
}

// 30. Bank statement with a linked credit card summary box; signed amounts, no running balance, previous/new balance labels.
{
  const rows = [['11/01', 'ACME CORP PPD 9988', 1250.00], ['11/03', 'AMAZON MKTPLACE PMTS', -38.20], ['11/07', 'ONLINE PAYMENT TO CARD ****4321', -300.00], ['11/12', 'SHELL OIL 1234', -41.00], ['11/15', 'ACME CORP PPD 9988', 1250.00], ['11/24', 'RENT PAYMENT ZELLE', -1400.00]];
  const open = 820.55, close = r2(open + sum(rows.map(x => x[2])));
  const html = page(`<h1>Sample Direct Bank</h1><div>Statement period: November 1 - November 30, 2026</div><div>Account ****1188</div>
  <div class="box">${lines(['Previous balance $' + m(open), 'New balance $' + m(close)])}</div>
  <div class="box">${lines(['Your linked Sample Rewards card ****4321', 'Statement balance $1,402.10', 'Minimum payment due $35.00', 'Payment due date 12/18/2026'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2])]))}`);
  cases.push({ name: 'bank-with-linked-card-box', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 31. Register with a later "Checks paid" summary table (no balance column) and a genuine duplicate pair.
{
  const rows = [['11/02', 'COFFEE HOUSE #12', -4.50], ['11/02', 'COFFEE HOUSE #12', -4.50], ['11/05', 'CHECK 1501', -125.00], ['11/09', 'PAYROLL ACME', 900.00], ['11/16', 'CHECK 1502', -60.00], ['11/23', 'UTILITY CO WEB PMT', -88.10]];
  const open = 300; const bals = runBal(open, rows.map(x => x[2]));
  const html = page(`<h1>Sample Thrift Bank</h1><div>Statement period 11/01/2026 - 11/30/2026 &nbsp; Checking ****5151</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1], ['Balance', 1]], [['11/01', 'Beginning balance', '', m(open)], ...rows.map((x, i) => [x[0], x[1], '-' === String(x[2])[0] ? '-' + m(-x[2]) : m(x[2]), m(bals[i])]), ['11/30', 'Ending balance', '', m(bals[bals.length - 1])]])}
  <h2>Checks paid</h2>${T([['Date', 0, 60], ['Description'], ['Amount', 1]], [['11/05', 'CHECK 1501', '125.00'], ['11/16', 'CHECK 1502', '60.00']])}`);
  cases.push({ name: 'register-dup-rows-checks-summary', truth: 'bank', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[2]])) });
}

// 32. Card with split Charges / Credits columns and no balance column.
{
  const rows = [['11/03', 'PAYMENT - THANK YOU', 0, 210.00], ['11/06', 'HOTEL SAMPLE INN', 189.00, 0], ['11/08', 'HOTEL SAMPLE INN ADJUSTMENT', 0, 20.00], ['11/14', 'GROCERY OUTLET', 66.42, 0], ['11/25', 'LATE FEE', 29.00, 0]];
  const open = 210, close = r2(open + sum(rows.map(x => x[2] - x[3])));
  const html = page(`<h1>Sample Travel Card</h1><div>Billing cycle 10/28/2026 - 11/27/2026</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'New Balance $' + m(close), 'Minimum Payment Due $40.00', 'Payment Due Date 12/22/2026', 'Credit Limit $4,000.00'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Charges', 1], ['Credits', 1]], rows.map(x => [x[0], x[1], x[2] ? m(x[2]) : '', x[3] ? m(x[3]) : '']))}`);
  cases.push({ name: 'card-split-charges-credits', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), x[3] - x[2]])) });
}

// 33. Page 2 printed at a different width without repeated headings.
{
  const p1 = [['11/02', 'DEPOSIT PAYROLL', 0, 1500.00], ['11/05', 'GROCERY STORE 123', 76.45, 0], ['11/08', 'GAS STATION 9', 40.00, 0]];
  const p2 = [['11/15', 'ELECTRIC CO', 120.33, 0], ['11/18', 'REFUND STORE 44', 0, 15.00], ['11/27', 'CABLE TV', 89.99, 0]];
  const open = 600; const b1 = runBal(open, p1.map(x => x[3] - x[2])); const b2 = runBal(b1[b1.length - 1], p2.map(x => x[3] - x[2]));
  const row = (x, b) => [x[0], x[1], x[2] ? m(x[2]) : '', x[3] ? m(x[3]) : '', m(b)];
  const html = page(`<h1>Sample Valley Bank</h1><div>Statement period 11/01/2026 - 11/30/2026 &nbsp; Checking ****2020</div>
  <div class="box">${lines(['Beginning balance $' + m(open), 'Ending balance $' + m(b2[b2.length - 1])])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Withdrawals', 1], ['Deposits', 1], ['Balance', 1]], p1.map((x, i) => row(x, b1[i])))}
  <div class="pb"></div><div>Page 2</div><div style="width:430px;margin-left:40px"><table>${p2.map((x, i) => `<tr>${row(x, b2[i]).map((c, j) => `<td class="${j > 1 ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table></div>`);
  cases.push({ name: 'page2-narrower-no-heading', truth: 'bank', html, expected: E([...p1, ...p2].map(x => ['2026-' + x[0].replace('/', '-'), x[3] - x[2]])) });
}

// 34. Indian credit card: horizontal dues summary, Cr marks on credits, DD/MM/YYYY.
{
  const rows = [['02/11/2026', 'SWIGGY BANGALORE', 456.00], ['05/11/2026', 'PAYMENT RECEIVED - NETBANKING', 12000.00, 'Cr'], ['09/11/2026', 'AMAZON PAY INDIA', 2399.00], ['15/11/2026', 'AMAZON PAY INDIA REFUND', 499.00, 'Cr'], ['21/11/2026', 'IGST-VPS2611210123-RATE 18.0 -18 (Ref# 01234)', 54.00]];
  const open = 12000, close = r2(open - 12000 + 456 + 2399 - 499 + 54);
  const html = page(`<h1>Sample Bank India Credit Card</h1><div>Statement Date: 25/11/2026 &nbsp; Statement period: 26/10/2026 to 25/11/2026</div>
  ${T([['Previous Statement Dues', 1], ['Payments/Credits', 1], ['Purchases/Debits', 1], ['Finance Charges', 1], ['Total Dues', 1]], [[inr(open), inr(12499), inr(2909), '0.00', inr(close)]])}
  <div class="box">${lines(['Minimum Amount Due ₹ 120.00', 'Payment Due Date 15/12/2026', 'Credit Limit ₹ 1,50,000.00'])}</div>
  <h2>Domestic Transactions</h2>${T([['Date', 0, 75], ['Transaction Description'], ['Amount (in Rs.)', 1]], rows.map(x => [x[0], x[1], inr(x[2]) + (x[3] ? ' Cr' : '')]))}`);
  cases.push({ name: 'in-card-horizontal-dues-cr', truth: 'card', html, expected: E(rows.map(x => [x[0].slice(6) + '-' + x[0].slice(3, 5) + '-' + x[0].slice(0, 2), x[3] ? x[2] : -x[2]])) });
}

// 35. Card that ends in credit: "New Balance 25.00 CR", previous balance positive.
{
  const rows = [['11/03', 'PAYMENT THANK YOU', -300.00], ['11/10', 'GROCERY MART', 45.00], ['11/19', 'ELECTRONICS RETURN', -95.00]];
  const open = 325, close = r2(open + sum(rows.map(x => x[2]))); // -25.00: in credit
  const html = page(`<h1>Sample Bank Card</h1><div>Statement period 10/26/2026 - 11/25/2026</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'New Balance $' + m(-close) + ' CR', 'Minimum Payment Due $0.00', 'Payment Due Date 12/20/2026'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2])]))}`);
  cases.push({ name: 'card-ends-in-credit-CR', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])) });
}

// 36. Card whose payment-warning table sits under the transactions (dated-looking rows with amounts).
{
  const rows = [['11/02', 'ONLINE PAYMENT THANK YOU', -150.00], ['11/06', 'PIZZA PLACE 22', 31.40], ['11/13', 'BOOKSTORE 5', 22.95], ['11/24', 'PHARMACY 9', 12.60]];
  const open = 2150, close = r2(open + sum(rows.map(x => x[2])));
  const html = page(`<h1>Sample Card Issuer</h1><div>Statement period 10/26/2026 - 11/25/2026</div>
  <div class="box">${lines(['Previous Balance $' + m(open), 'New Balance $' + m(close), 'Minimum Payment Due $45.00', 'Payment Due Date 12/20/2026'])}</div>
  ${T([['Date', 0, 60], ['Description'], ['Amount', 1]], rows.map(x => [x[0], x[1], x[2] < 0 ? '-' + m(-x[2]) : m(x[2])]))}
  <h2>Minimum Payment Warning</h2>${T([['If you make no additional charges and each month you pay...'], ['You will pay off the balance in about...'], ['And you will pay an estimated total of...', 1]], [['Only the minimum payment', '11 years', '$4,210.00'], ['$79.00', '3 years', '$2,844.00']])}`);
  cases.push({ name: 'card-min-payment-warning-table', truth: 'card', html, expected: E(rows.map(x => ['2026-' + x[0].replace('/', '-'), -x[2]])) });
}
