// cert9 probes: synthetic statements as HTML, printed to PDF by headless Chrome (see print.sh).
// Each spec lists the expected rows (ISO date, signed amount in bank convention: money in positive;
// for cards: charges negative, payments positive, i.e. the export after choosing "negative").
import fs from 'fs';
const dir = new URL('.', import.meta.url).pathname;
const f2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3) + '.' + d; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const css = `body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;margin:36px;color:#000}h1{font-size:13pt;margin:0 0 6px}h2{font-size:10pt;margin:14px 0 4px}
table{border-collapse:collapse;width:100%}th{text-align:left;font-weight:bold;border-bottom:1px solid #000;padding:2px 4px}td{padding:2px 4px;vertical-align:top}.r{text-align:right}.sum td{padding:1px 4px}.pb{page-break-before:always}.small{font-size:7.5pt}`;
const table = (cols, rows) => `<table><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}" style="${c.w ? 'width:' + c.w : ''}">${c.n}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const specs = [];
const S = (name, html, exp, meta = {}) => specs.push({ name, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`, exp, ...meta });
// running balance helper
function run(open, tx) { let b = open; return tx.map(t => { b = Math.round((b + t.a) * 100) / 100; return { ...t, bal: b }; }); }
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// ---------- 1 US Chase-style checking: sections, amounts unsigned, no running balance, period crosses New Year
{
  const dep = [[12, 19, 'Payroll Deposit ACME CORP PPD ID: 1234567890', 2150.00], [1, 2, 'Zelle Payment From J Smith Jpm99a1b2c3', 120.00], [1, 9, 'Payroll Deposit ACME CORP PPD ID: 1234567890', 2150.00]];
  const card = [[12, 18, 'Card Purchase 12/17 Trader Joe S #123 Seattle WA Card 1234', 84.17], [12, 22, 'Card Purchase 12/21 Shell Oil 57444 Seattle WA Card 1234', 52.30], [12, 29, 'Recurring Card Purchase 12/28 Netflix.Com Netflix.Com CA Card 1234', 15.49], [1, 3, 'ATM Withdrawal 01/03 1500 4th Ave Seattle WA Card 1234', 200.00], [1, 11, 'Card Purchase 01/10 Amazon Mktpl*Ab12Cd Amzn.Com/Bill WA Card 1234', 37.98]];
  const elec = [[12, 20, 'Puget Sound Energy Web Pmts 7788 Web ID: 1911447000', 143.22], [1, 5, 'Chase Credit Crd Autopay PPD ID: 4760039224', 900.00], [1, 12, 'Comcast Xfinity Payment 0123 Web ID: 0000123456', 89.99]];
  const sum = a => a.reduce((s, x) => s + x[3], 0);
  const open = 3204.55, close = Math.round((open + sum(dep) - sum(card) - sum(elec)) * 100) / 100;
  const y = m => (m === 12 ? 2025 : 2026);
  const rows = l => l.map(([m, d, desc, a]) => [`${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`, desc, f2(a)]);
  const cols = [{ n: 'DATE', w: '60px' }, { n: 'DESCRIPTION' }, { n: 'AMOUNT', r: 1, w: '90px' }];
  S('c01-us-chase-checking-newyear', `<h1>Chase Total Checking</h1><p>December 16, 2025 through January 14, 2026</p><p>Account Number: 000000123456789</p>
<h2>CHECKING SUMMARY</h2><table class="sum" style="width:360px"><tr><td></td><td class="r">INSTANCES</td><td class="r">AMOUNT</td></tr><tr><td>Beginning Balance</td><td></td><td class="r">$${f2(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">3</td><td class="r">${f2(sum(dep))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">5</td><td class="r">-${f2(sum(card))}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">3</td><td class="r">-${f2(sum(elec))}</td></tr><tr><td>Ending Balance</td><td class="r">11</td><td class="r">$${f2(close)}</td></tr></table>
<h2>DEPOSITS AND ADDITIONS</h2>${table(cols, rows(dep))}<p><b>Total Deposits and Additions</b> <span style="float:right">$${f2(sum(dep))}</span></p>
<h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${table(cols, rows(card))}<p><b>Total ATM &amp; Debit Card Withdrawals</b> <span style="float:right">$${f2(sum(card))}</span></p>
<h2>ELECTRONIC WITHDRAWALS</h2>${table(cols, rows(elec))}<p><b>Total Electronic Withdrawals</b> <span style="float:right">$${f2(sum(elec))}</span></p>`,
    [...dep.map(([m, d, , a]) => [iso(y(m), m, d), a]), ...card.map(([m, d, , a]) => [iso(y(m), m, d), -a]), ...elec.map(([m, d, , a]) => [iso(y(m), m, d), -a])].sort((a, b) => a[0] < b[0] ? -1 : 1), { unordered: true });
}

// ---------- 2 US BofA-style: signed amount + running balance, wrapped descriptions
{
  const open = 1842.10;
  const tx = run(open, [{ d: '11/03/26', t: 'CHECKCARD 1101 STARBUCKS STORE 05521 CHARLOTTE NC 24692166305', a: -6.45 }, { d: '11/04/26', t: 'BKOFAMERICA MOBILE 11/04 XXXXX61221 DEPOSIT *MOBILE NC', a: 350.00 }, { d: '11/07/26', t: 'DUKE ENERGY DES:BILL PAY ID:9100123 INDN:JOHN DOE CO ID:1234567890 WEB', a: -118.62 }, { d: '11/12/26', t: 'Online Banking transfer to SAV 4321 Confirmation# 1234567890', a: -500.00 }, { d: '11/15/26', t: 'ACME CORP DES:PAYROLL ID:000123 INDN:DOE,JOHN CO ID:9876543210 PPD', a: 2311.40 }, { d: '11/20/26', t: 'CHECK 1043', a: -75.00 }, { d: '11/26/26', t: 'Monthly Maintenance Fee', a: -12.00 }, { d: '11/26/26', t: 'Monthly Maintenance Fee Refund', a: 12.00 }]);
  const close = tx[tx.length - 1].bal;
  S('c02-us-boa-signed-running', `<h1>Bank of America Advantage Plus Banking</h1><p>for November 1, 2026 to November 30, 2026</p><p>Account summary</p><table class="sum" style="width:360px"><tr><td>Beginning balance on November 1, 2026</td><td class="r">$${f2(open)}</td></tr><tr><td>Ending balance on November 30, 2026</td><td class="r">$${f2(close)}</td></tr></table>
<h2>Transactions</h2>${table([{ n: 'Date', w: '60px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }, { n: 'Running Bal.', r: 1, w: '90px' }], [['', 'Beginning balance as of 11/01/2026', '', f2(open)], ...tx.map(t => [t.d, t.t, (t.a < 0 ? '-' : '') + f2(t.a), f2(t.bal)])])}`,
    tx.map(t => ['20' + t.d.slice(6) + '-' + t.d.slice(0, 2) + '-' + t.d.slice(3, 5), t.a]));
}

// ---------- 3 US Wells Fargo: deposits / withdrawals columns, ending daily balance only on last row of day, M/D dates
{
  const open = 2500.00;
  const raw = [['11/2', '', 'Recurring Payment authorized on 10/31 Spotify USA', 0, 11.99], ['11/2', '', 'Online Transfer From Savings xxxxxx1234 Ref #Ib0Abc', 400, 0], ['11/5', '1201', 'Check', 0, 250.00], ['11/9', '', 'Purchase authorized on 11/08 Safeway #1234 Oakland CA S386312345678901 Card 9999', 0, 96.41], ['11/9', '', 'Purchase authorized on 11/08 Chevron 0090123 Oakland CA', 0, 48.00], ['11/13', '', 'Gusto Payroll 112426 Xyz123 Doe Jane', 1984.77, 0], ['11/24', '', 'Monthly Service Fee', 0, 10.00]];
  let b = open; const rows = raw.map((r, i) => { b = Math.round((b + r[3] - r[4]) * 100) / 100; const last = !raw[i + 1] || raw[i + 1][0] !== r[0]; return [r[0], r[1], r[2], r[3] ? f2(r[3]) : '', r[4] ? f2(r[4]) : '', last ? f2(b) : '']; });
  S('c03-us-wellsfargo-daily', `<h1>Everyday Checking</h1><p>Statement period activity summary November 1, 2026 - November 30, 2026</p><table class="sum" style="width:360px"><tr><td>Beginning balance on 11/1</td><td class="r">$${f2(open)}</td></tr><tr><td>Ending balance on 11/30</td><td class="r">$${f2(b)}</td></tr></table>
<h2>Transaction history</h2>${table([{ n: 'Date', w: '40px' }, { n: 'Check Number', w: '50px' }, { n: 'Description' }, { n: 'Deposits/ Credits', r: 1, w: '70px' }, { n: 'Withdrawals/ Debits', r: 1, w: '70px' }, { n: 'Ending daily balance', r: 1, w: '80px' }], rows)}<p>Ending balance on 11/30 <span style="float:right">${f2(b)}</span></p>`,
    raw.map(r => [iso(2026, +r[0].split('/')[0], +r[0].split('/')[1]), Math.round((r[3] - r[4]) * 100) / 100]));
}

// ---------- 4 US Chase card: sections, payments with minus, interest section
{
  const pay = [['12/02', 'Payment Thank You-Mobile', -650.00], ['12/09', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA (RETURN)', -24.99]];
  const pur = [['11/19', 'UBER   *TRIP HELP.UBER.COM CA', 23.41], ['11/24', 'WHOLEFDS SEA 10255 SEATTLE WA', 112.08], ['12/01', 'DELTA AIR 0062312345678 DELTA.COM GA', 418.60], ['12/05', 'SQ *BLUE BOTTLE COFFEE Seattle WA', 9.75], ['12/12', 'APPLE.COM/BILL 866-712-7753 CA', 2.99]];
  const int = [['12/17', 'PURCHASE INTEREST CHARGE', 18.42]];
  const prev = 980.12; const sum = a => a.reduce((s, x) => s + x[2], 0);
  const nb = Math.round((prev + sum(pay) + sum(pur) + sum(int)) * 100) / 100;
  const y = d => 2026; const cols = [{ n: 'Date of Transaction', w: '80px' }, { n: 'Merchant Name or Transaction Description' }, { n: '$ Amount', r: 1, w: '80px' }];
  const rows = l => l.map(([d, t, a]) => [d, t, (a < 0 ? '-' : '') + f2(a)]);
  S('c04-us-chase-card', `<h1>Chase Freedom Unlimited</h1><p>Opening/Closing Date 11/18/26 - 12/17/26</p><table class="sum" style="width:360px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>Payment, Credits</td><td class="r">-$${f2(sum(pay))}</td></tr><tr><td>Purchases</td><td class="r">+$${f2(sum(pur))}</td></tr><tr><td>Interest Charged</td><td class="r">+$${f2(sum(int))}</td></tr><tr><td>New Balance</td><td class="r">$${f2(nb)}</td></tr><tr><td>Payment Due Date</td><td class="r">01/14/27</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Credit Access Line</td><td class="r">$8,000</td></tr></table>
<h2>ACCOUNT ACTIVITY</h2>${table(cols, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...rows(pay), ['', '<b>PURCHASE</b>', ''], ...rows(pur), ['', '<b>INTEREST CHARGED</b>', ''], ...rows(int)])}<p>TOTAL INTEREST FOR THIS PERIOD <span style="float:right">$${f2(sum(int))}</span></p>`,
    [...pay, ...pur, ...int].map(([d, , a]) => [iso(2026, +d.slice(0, 2), +d.slice(3)), -a]).sort((a, b) => a[0] < b[0] ? -1 : 1), { card: true, unordered: true });
}

// ---------- 5 Amex: "-$" payments, "$" charges, asterisk dates
{
  const prev = 2014.55;
  const tx = [['11/21/26', 'BLUE APRON 8888888888 NY', 59.99], ['11/23/26', 'HOME DEPOT 4711 ATLANTA GA', 214.37], ['11/28/26*', 'MOBILE PAYMENT - THANK YOU', -1500.00], ['12/02/26', 'TST* JOES PIZZA BROOKLYN NY', 38.20], ['12/04/26', 'AMAZON MARKETPLACE NA PA SEATTLE WA', 76.45], ['12/08/26', 'HOME DEPOT 4711 ATLANTA GA CREDIT', -45.00], ['12/11/26', 'Platinum Card Annual Membership Fee', 695.00]];
  const nb = Math.round((prev + tx.reduce((s, x) => s + x[2], 0)) * 100) / 100;
  S('c05-us-amex-card', `<h1>American Express Platinum Card</h1><p>Closing Date 12/14/26 &nbsp; Next Closing Date 01/14/27</p><table class="sum" style="width:380px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>Payments/Credits</td><td class="r">-$1,545.00</td></tr><tr><td>New Charges</td><td class="r">+$1,084.01</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>New Balance</td><td class="r">=$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Payment Due Date</td><td class="r">01/08/27</td></tr></table>
<h2>Detail</h2>${table([{ n: 'Date', w: '70px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }], tx.map(([d, t, a]) => [d, t, (a < 0 ? '-$' : '$') + f2(a)]))}`,
    tx.map(([d, , a]) => [iso(2026, +d.slice(0, 2), +d.slice(3, 5)), -a]), { card: true });
}

// ---------- 6 Capital One card: Trans Date + Post Date, "- $" with a space
{
  const prev = 412.30;
  const tx = [['Nov 14', 'Nov 15', 'KROGER #934 COLUMBUS OH', 64.21], ['Nov 18', 'Nov 18', 'CAPITAL ONE AUTOPAY PYMT', -412.30], ['Nov 22', 'Nov 24', 'TARGET 00012345 COLUMBUS OH', 39.67], ['Dec 1', 'Dec 2', 'NETFLIX.COM LOS GATOS CA', 15.49], ['Dec 6', 'Dec 7', 'SPEEDWAY 4567 DUBLIN OH', 41.10]];
  const nb = Math.round((prev + tx.reduce((s, x) => s + x[3], 0)) * 100) / 100;
  S('c06-us-capone-card-space-minus', `<h1>Capital One Quicksilver</h1><p>Nov 10, 2026 - Dec 9, 2026 | 30 days in Billing Cycle</p><table class="sum" style="width:380px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Credit Limit</td><td class="r">$5,000.00</td></tr></table>
<h2>Transactions</h2>${table([{ n: 'Trans Date', w: '55px' }, { n: 'Post Date', w: '55px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }], tx.map(([d, p, t, a]) => [d, p, t, (a < 0 ? '- $' : '$') + f2(a)]))}`,
    tx.map(([d, , , a]) => [iso(2026, MON.indexOf(d.slice(0, 3)) + 1, +d.slice(4)), -a]), { card: true });
}

// ---------- 7 UK Barclays: money out / money in, balance only at end of day, "3 Nov" dates, Start balance
{
  const open = 1204.66;
  const raw = [['3 Nov', 'Card Payment to Tesco Stores 3456 On 01 Nov', 23.15, 0], ['3 Nov', 'Direct Debit to Thames Water Ref: 9876543', 38.00, 0], ['7 Nov', 'Bill Payment from J Bloggs Ref: Rent Share', 0, 450.00], ['12 Nov', 'Card Payment to Amazon.Co.Uk On 10 Nov', 17.99, 0], ['25 Nov', 'Bank Giro Credit Ref: Acme Ltd Salary', 0, 2210.45], ['28 Nov', 'Standing Order to Savings Ref: Pot', 300.00, 0]];
  let b = open; const rows = [['1 Nov', 'Start balance', '', '', f2(open)]];
  raw.forEach((r, i) => { b = Math.round((b - r[2] + r[3]) * 100) / 100; const last = !raw[i + 1] || raw[i + 1][0] !== r[0]; rows.push([r[0], r[1], r[2] ? f2(r[2]) : '', r[3] ? f2(r[3]) : '', last ? f2(b) : '']); });
  rows.push(['30 Nov', 'End balance', '', '', f2(b)]);
  S('c07-uk-barclays-endofday', `<h1>Barclays Bank Account</h1><p>1 Nov - 30 Nov 2026</p><p>Sort code 20-00-00 Account 12345678</p><table class="sum" style="width:360px"><tr><td>Start balance</td><td class="r">£${f2(open)}</td></tr><tr><td>Money in</td><td class="r">£2,660.45</td></tr><tr><td>Money out</td><td class="r">£379.14</td></tr><tr><td>End balance</td><td class="r">£${f2(b)}</td></tr></table>
<h2>Your transactions</h2>${table([{ n: 'Date', w: '50px' }, { n: 'Description' }, { n: 'Money out £', r: 1, w: '70px' }, { n: 'Money in £', r: 1, w: '70px' }, { n: 'Balance £', r: 1, w: '80px' }], rows)}`,
    raw.map(r => [iso(2026, 11, +r[0].split(' ')[0]), Math.round((r[3] - r[2]) * 100) / 100]));
}

// ---------- 8 UK Lloyds: Date | Description | Type | Money In | Money Out | Balance, "03 Nov 26", page 2 with brought forward
{
  const open = 845.20;
  const tx = run(open, [{ d: '03 Nov 26', t: 'TFL TRAVEL CH', ty: 'DEB', a: -6.80 }, { d: '05 Nov 26', t: 'BRITISH GAS', ty: 'DD', a: -72.50 }, { d: '06 Nov 26', t: 'J SMITH RENT', ty: 'FPI', a: 600.00 }, { d: '10 Nov 26', t: 'SAINSBURYS S/MKTS', ty: 'DEB', a: -54.23 }, { d: '14 Nov 26', t: 'CASH LONDON BRIDGE', ty: 'CPT', a: -40.00 }, { d: '18 Nov 26', t: 'NETFLIX.COM', ty: 'DEB', a: -10.99 }, { d: '21 Nov 26', t: 'HMRC TAX REFUND', ty: 'BGC', a: 182.40 }, { d: '27 Nov 26', t: 'ACME LTD SALARY', ty: 'BGC', a: 1950.00 }, { d: '28 Nov 26', t: 'COUNCIL TAX', ty: 'DD', a: -145.00 }]);
  const cols = [{ n: 'Date', w: '60px' }, { n: 'Description' }, { n: 'Type', w: '40px' }, { n: 'Money In (£)', r: 1, w: '75px' }, { n: 'Money Out (£)', r: 1, w: '75px' }, { n: 'Balance (£)', r: 1, w: '80px' }];
  const r = t => [t.d, t.t, t.ty, t.a > 0 ? f2(t.a) : 'blank', t.a < 0 ? f2(t.a) : 'blank', f2(t.bal)];
  S('c08-uk-lloyds-type-blank-2page', `<h1>Lloyds Bank Classic Account</h1><p>01 November 2026 to 30 November 2026</p><table class="sum" style="width:360px"><tr><td>Balance on 01 November 2026</td><td class="r">£${f2(open)}</td></tr><tr><td>Money In</td><td class="r">£2,732.40</td></tr><tr><td>Money Out</td><td class="r">£329.52</td></tr><tr><td>Balance on 30 November 2026</td><td class="r">£${f2(tx[8].bal)}</td></tr></table>
<h2>Your Transactions</h2>${table(cols, tx.slice(0, 5).map(r))}<p class="small">Transaction types: BGC Bank Giro Credit, CPT Cashpoint, DD Direct Debit, DEB Debit Card, FPI Faster Payment In</p>
<div class="pb"></div><p>Page 2 of 2</p><h2>Your Transactions (continued)</h2>${table(cols, [['', 'BALANCE BROUGHT FORWARD', '', '', '', f2(tx[4].bal)], ...tx.slice(5).map(r)])}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]));
}

// ---------- 9 UK Monzo-style: signed amount, dd/mm/yyyy, period in dd/mm/yyyy
{
  const open = 310.45;
  const tx = run(open, [{ d: '02/11/2026', t: 'Pret A Manger London', a: -4.95 }, { d: '04/11/2026', t: 'Transfer from Pot: Bills', a: 250.00 }, { d: '05/11/2026', t: 'EE Limited Direct Debit', a: -22.00 }, { d: '09/11/2026', t: 'Deliveroo', a: -18.40 }, { d: '11/11/2026', t: 'Faster Payment from A Patel', a: 35.00 }, { d: '12/11/2026', t: 'Trainline.com', a: -64.30 }, { d: '20/11/2026', t: 'Salary ACME LTD', a: 1820.00 }]);
  S('c09-uk-monzo-signed-ddmm', `<h1>Monzo Bank Statement</h1><p>01/11/2026 - 30/11/2026</p><p>Sort code 04-00-04 Account number 12345678</p>
${table([{ n: 'Date', w: '70px' }, { n: 'Description' }, { n: '(GBP) Amount', r: 1, w: '80px' }, { n: '(GBP) Balance', r: 1, w: '80px' }], tx.map(t => [t.d, t.t, (t.a < 0 ? '-' : '') + f2(t.a), f2(t.bal)]))}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]), { opening: open });
}

// ---------- 10 Canada RBC: date printed once per day, Opening/Closing Balance rows
{
  const open = 1530.12;
  const raw = [['', 'Opening Balance', 0], ['24 Oct', 'Interac purchase - 1234 LOBLAWS #1029', -86.12], ['', 'Online Banking payment - 5678 BELL CANADA', -95.04], ['28 Oct', 'Payroll Deposit ACME INC', 2104.88], ['', 'e-Transfer sent J TREMBLAY', -250.00], ['', 'Monthly fee', -4.00], ['03 Nov', 'Interac purchase - 4321 PETRO-CANADA', -61.45], ['12 Nov', 'Contactless Interac purchase - 1111 TIM HORTONS #4', -3.85]];
  let b = open, last = null; const exp = [];
  const rows = raw.map((r, i) => { if (i === 0) return [r[0], r[1], '', '', f2(open)]; if (r[0]) last = r[0]; b = Math.round((b + r[2]) * 100) / 100; exp.push([iso(2026, MON.indexOf(last.slice(3)) + 1, +last.slice(0, 2)), r[2]]); const endDay = !raw[i + 1] || raw[i + 1][0]; return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', endDay ? f2(b) : '']; });
  rows.push(['', 'Closing Balance', '', '', f2(b)]);
  S('c10-ca-rbc-date-once', `<h1>RBC Royal Bank - Your RBC personal banking account statement</h1><p>From October 21, 2026 to November 20, 2026</p><p>Your opening balance on October 21, 2026 $${f2(open)}</p><p>Your closing balance on November 20, 2026 = $${f2(b)}</p>
<h2>Details of your account activity</h2>${table([{ n: 'Date', w: '50px' }, { n: 'Description' }, { n: 'Withdrawals ($)', r: 1, w: '80px' }, { n: 'Deposits ($)', r: 1, w: '80px' }, { n: 'Balance ($)', r: 1, w: '80px' }], rows)}`, exp);
}

// ---------- 11 Canada TD: Description | Withdrawals | Deposits | Date | Balance, "NOV05" dates
{
  const open = 920.00;
  const tx = run(open, [{ d: 'NOV03', t: 'TIM HORTONS #2231', a: -2.45 }, { d: 'NOV05', t: 'PAY ACME LTD', a: 1650.00 }, { d: 'NOV06', t: 'TD VISA PREAUTH PYMT', a: -800.00 }, { d: 'NOV10', t: 'SEND E-TFR ***Ab1', a: -120.00 }, { d: 'NOV18', t: 'MONTHLY ACCOUNT FEE', a: -16.95 }]);
  S('c11-ca-td-date-right', `<h1>TD Canada Trust - Statement of Account</h1><p>Statement period OCT 31/26 - NOV 30/26</p><p>Account No. 1234-5678901</p>
${table([{ n: 'Description' }, { n: 'Withdrawals', r: 1, w: '80px' }, { n: 'Deposits', r: 1, w: '80px' }, { n: 'Date', w: '50px' }, { n: 'Balance', r: 1, w: '80px' }], [['BALANCE FORWARD', '', '', 'OCT31', f2(open)], ...tx.map(t => [t.t, t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', t.d, f2(t.bal)])])}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(3)), t.a]));
}

// ---------- 12 Australia CommBank: Debit | Credit | Balance with CR/DR balances, goes overdrawn
{
  const open = 120.50;
  const tx = run(open, [{ d: '02 Nov', t: 'Direct Debit 123456 TELSTRA', a: -89.00 }, { d: '04 Nov', t: 'Card xx1234 Woolworths 1234 Sydney', a: -76.30 }, { d: '07 Nov', t: 'Transfer from xx5678 CommBank app Rent', a: 900.00 }, { d: '09 Nov', t: 'Direct Debit 998877 AGL RETAIL ENERGY', a: -1012.40 }, { d: '14 Nov', t: 'Salary ACME PTY LTD', a: 3105.20 }, { d: '20 Nov', t: 'Account Fee', a: -4.00 }]);
  const bal = v => '$' + f2(v) + (v < 0 ? ' DR' : ' CR');
  S('c12-au-commbank-crdr-balance', `<h1>Commonwealth Bank - Smart Access</h1><p>Statement Period 1 Nov 2026 - 30 Nov 2026</p><p>BSB 062-000 Account Number 1234 5678</p>
${table([{ n: 'Date', w: '50px' }, { n: 'Transaction' }, { n: 'Debit', r: 1, w: '75px' }, { n: 'Credit', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '95px' }], [['01 Nov', '2026 OPENING BALANCE', '', '', bal(open)], ...tx.map(t => [t.d, t.t, t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', bal(t.bal)]), ['30 Nov', '2026 CLOSING BALANCE', '', '', bal(tx[tx.length - 1].bal)]])}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]));
}

// ---------- 13 Australia ANZ: second description line carries "EFFECTIVE DATE dd/mm/yyyy"
{
  const open = 2045.90;
  const raw = [['03 NOV', ['VISA DEBIT PURCHASE CARD 1234', 'COLES 0456 MELBOURNE', 'EFFECTIVE DATE 01 NOV 2026'], -112.35], ['05 NOV', ['PAYMENT TO', 'ORIGIN ENERGY 0099'], -230.00], ['10 NOV', ['ANZ INTERNET BANKING FUNDS TFER', 'TRANSFER 123456 FROM 012345678'], 500.00], ['14 NOV', ['VISA DEBIT PURCHASE CARD 1234', 'BUNNINGS 456000 RICHMOND', 'EFFECTIVE DATE 12 NOV 2026'], -67.80], ['21 NOV', ['PAY/SALARY FROM ACME PTY LTD'], 2840.15]];
  let b = open; const rows = [['', 'OPENING BALANCE', '', '', f2(open)]];
  for (const [d, lines, a] of raw) { b = Math.round((b + a) * 100) / 100; rows.push([d, lines.join('<br>'), a < 0 ? f2(a) : 'blank', a > 0 ? f2(a) : 'blank', f2(b)]); }
  rows.push(['', 'TOTALS AT END OF PAGE', '$410.15', '$3,340.15', '']);
  S('c13-au-anz-effective-date', `<h1>ANZ Access Advantage Statement</h1><p>Statement Period 01 NOV 2026 TO 30 NOV 2026</p>
${table([{ n: 'Date', w: '50px' }, { n: 'Transaction Details' }, { n: 'Withdrawals ($)', r: 1, w: '80px' }, { n: 'Deposits ($)', r: 1, w: '80px' }, { n: 'Balance ($)', r: 1, w: '80px' }], rows)}<p>TOTALS AT END OF PERIOD $410.15 $3,340.15 $${f2(b)}</p>`,
    raw.map(([d, , a]) => [iso(2026, 11, +d.slice(0, 2)), a]));
}

// ---------- 14 India HDFC: Value Dt differs from Date, lakh grouping, long ref numbers, dd/mm/yy
{
  const open = 125430.50;
  const tx = run(open, [{ d: '01/11/26', t: 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-123456789012-PAYMENT', r: '0000123456789012', v: '01/11/26', a: -487.00 }, { d: '03/11/26', t: 'NEFT CR-SBIN0001234-ACME TECHNOLOGIES PVT LTD-SALARY NOV', r: 'SBIN326307123456', v: '03/11/26', a: 185000.00 }, { d: '04/11/26', t: 'CHQ DEP - MICR CLG - MUMBAI', r: '0000000000456789', v: '06/11/26', a: 25000.00 }, { d: '08/11/26', t: 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', r: '0000000000001234', v: '08/11/26', a: -10000.00 }, { d: '15/11/26', t: 'ACH D- TP ACH HDFCLIFE-1234567', r: '0000003456789012', v: '15/11/26', a: -12500.00 }, { d: '20/11/26', t: 'IMPS-632412345678-RAHUL SHARMA-HDFC-XXXXXXX1234-RENT', r: '0000632412345678', v: '20/11/26', a: -35000.00 }]);
  const close = tx[tx.length - 1].bal;
  S('c14-in-hdfc-value-date', `<h1>HDFC BANK LIMITED</h1><p>Statement of account From : 01/11/2026 To : 30/11/2026</p><p>Account No : 50100123456789 &nbsp; Currency : INR</p>
${table([{ n: 'Date', w: '50px' }, { n: 'Narration' }, { n: 'Chq./Ref.No.', w: '95px' }, { n: 'Value Dt', w: '50px' }, { n: 'Withdrawal Amt.', r: 1, w: '75px' }, { n: 'Deposit Amt.', r: 1, w: '75px' }, { n: 'Closing Balance', r: 1, w: '80px' }], tx.map(t => [t.d, t.t, t.r, t.v, t.a < 0 ? lakh(t.a) : '', t.a > 0 ? lakh(t.a) : '', lakh(t.bal)]))}
<h2>STATEMENT SUMMARY :-</h2><table class="sum"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${lakh(open)}</td><td>4</td><td>2</td><td>${lakh(57987)}</td><td>${lakh(210000)}</td><td>${lakh(close)}</td></tr></table>`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]));
}

// ---------- 15 India ICICI: Value Date column BEFORE Transaction Date
{
  const open = 48210.75;
  const tx = run(open, [{ v: '02/11/2026', d: '01/11/2026', c: '', t: 'UPI/632598765432/Grocery/bigbasket@hdfc/HDFC BANK', a: -2345.60 }, { v: '05/11/2026', d: '05/11/2026', c: '', t: 'NEFT-HDFCN52026110512345-ACME SOLUTIONS-SALARY', a: 92000.00 }, { v: '09/11/2026', d: '07/11/2026', c: '000123', t: 'CLG/MAHESH KUMAR/HDFC', a: -15000.00 }, { v: '14/11/2026', d: '14/11/2026', c: '', t: 'BIL/ONL/000987654321/TATA POWER/2026', a: -3120.00 }, { v: '25/11/2026', d: '23/11/2026', c: '', t: 'ATM/CASH WDL/23-11-26/MUMBAI', a: -5000.00 }]);
  S('c15-in-icici-valuedate-first', `<h1>ICICI Bank - Detailed Statement</h1><p>Transaction Date from 01/11/2026 to 30/11/2026</p><p>Account Number 000401234567</p>
${table([{ n: 'S No.', w: '30px' }, { n: 'Value Date', w: '60px' }, { n: 'Transaction Date', w: '60px' }, { n: 'Cheque Number', w: '50px' }, { n: 'Transaction Remarks' }, { n: 'Withdrawal Amount (INR )', r: 1, w: '75px' }, { n: 'Deposit Amount (INR )', r: 1, w: '75px' }, { n: 'Balance (INR )', r: 1, w: '80px' }], tx.map((t, i) => [String(i + 1), t.v, t.d, t.c, t.t, t.a < 0 ? f2(t.a) : '0.00', t.a > 0 ? f2(t.a) : '0.00', f2(t.bal)]))}<p>Opening Balance ${f2(open)}</p>`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]), { note: 'expected = transaction date, not value date' });
}

// ---------- 16 India SBI: Txn Date | Value Date | Description | Ref | Debit | Credit | Balance, "3 Nov 2026"
{
  const open = 15200.00;
  const tx = run(open, [{ d: '3 Nov 2026', v: '3 Nov 2026', t: 'BY TRANSFER-UPI/CR/632711112222/PRIYA S/SBIN/priya@oksbi/', r: 'TRANSFER FROM 3199876543210', a: 1500.00 }, { d: '6 Nov 2026', v: '8 Nov 2026', t: 'CLEARING-CHQ DEPOSIT', r: '000777', a: 20000.00 }, { d: '12 Nov 2026', v: '12 Nov 2026', t: 'TO TRANSFER-INB Electricity Bill MSEDCL', r: 'IGA1234567', a: -1875.00 }, { d: '19 Nov 2026', v: '19 Nov 2026', t: 'ATM WDL-ATM CASH 1234 ANDHERI', r: '', a: -4000.00 }]);
  S('c16-in-sbi-txn-value-date', `<h1>State Bank of India</h1><p>Account Statement from 1 Nov 2026 to 30 Nov 2026</p><p>Balance as on 1 Nov 2026 : ${f2(open)}</p>
${table([{ n: 'Txn Date', w: '60px' }, { n: 'Value Date', w: '60px' }, { n: 'Description' }, { n: 'Ref No./Cheque No.', w: '100px' }, { n: 'Debit', r: 1, w: '70px' }, { n: 'Credit', r: 1, w: '70px' }, { n: 'Balance', r: 1, w: '75px' }], tx.map(t => [t.d, t.v, t.t, t.r, t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', f2(t.bal)]))}<p>Balance as on 30 Nov 2026 : ${f2(tx[tx.length - 1].bal)}</p>`,
    tx.map(t => [iso(2026, 11, +t.d.split(' ')[0]), t.a]));
}

// ---------- 17 UK Barclaycard: charges unmarked, payments "CR", no running balance
{
  const prev = 640.10;
  const tx = [['04 Nov', 'AMAZON.CO.UK*AB12C AMAZON.CO.UK', 32.99], ['07 Nov', 'PAYMENT RECEIVED - THANK YOU', -640.10], ['11 Nov', 'TESCO STORES 2045 LEEDS', 61.45], ['15 Nov', 'RYANAIR DUBLIN', 129.98], ['16 Nov', 'RYANAIR DUBLIN REFUND', -40.00], ['22 Nov', 'SHELL HEADINGLEY', 55.02]];
  const nb = Math.round((prev + tx.reduce((s, x) => s + x[2], 0)) * 100) / 100;
  S('c17-uk-barclaycard-cr', `<h1>Barclaycard Platinum</h1><p>Statement date 28 Nov 2026</p><table class="sum" style="width:380px"><tr><td>Previous balance</td><td class="r">£${f2(prev)}</td></tr><tr><td>New balance</td><td class="r">£${f2(nb)}</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Credit limit</td><td class="r">£3,500.00</td></tr></table>
<h2>Your transactions</h2>${table([{ n: 'Date', w: '55px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '90px' }], tx.map(([d, t, a]) => [d, t, f2(a) + (a < 0 ? ' CR' : '')]))}`,
    tx.map(([d, , a]) => [iso(2026, 11, +d.slice(0, 2)), -a]), { card: true });
}

// ---------- 18 US online activity export: newest first with running balance, no opening line
{
  const open = 640.00;
  const chrono = run(open, [{ d: '11/02/2026', t: 'VENMO PAYMENT 1023456789 WEB ID: 3264681992', a: -45.00 }, { d: '11/04/2026', t: 'DIRECT DEP ACME PAYROLL', a: 1420.55 }, { d: '11/06/2026', t: 'COSTCO WHSE #0123 ISSAQUAH WA', a: -201.33 }, { d: '11/06/2026', t: 'ATM WITHDRAWAL 000123 5TH AVE', a: -60.00 }, { d: '11/09/2026', t: 'ATT*BILL PAYMENT 800-331-0500 TX', a: -85.12 }, { d: '11/10/2026', t: 'ZELLE FROM DOE JANE ON 11/10', a: 25.00 }]);
  const tx = [...chrono].reverse();
  S('c18-us-newest-first-running', `<h1>Account Activity</h1><p>Checking ...4321 &nbsp; Statement period 11/01/2026 - 11/10/2026</p><p>Ending balance $${f2(chrono[chrono.length - 1].bal)}</p>
${table([{ n: 'Posting Date', w: '75px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }, { n: 'Balance', r: 1, w: '80px' }], tx.map(t => [t.d, t.t, (t.a < 0 ? '-' : '') + f2(t.a), f2(t.bal)]))}`,
    tx.map(t => [t.d.slice(6) + '-' + t.d.slice(0, 2) + '-' + t.d.slice(3, 5), t.a]));
}

// ---------- 19 US credit union: trailing minus, "Eff. Date" second date, share + checking sub-accounts
{
  const o1 = 5120.00, o2 = 250.00;
  const t1 = run(o1, [{ d: '11/03', t: 'WITHDRAWAL ACH COMCAST', a: -79.99 }, { d: '11/10', t: 'DEPOSIT ACH ACME PAYROLL', a: 1888.10 }, { d: '11/15', t: 'SHARE DRAFT #2211', a: -400.00 }, { d: '11/16', t: 'TRANSFER TO SHARE 0001', a: -100.00 }]);
  const t2 = run(o2, [{ d: '11/16', t: 'TRANSFER FROM CHECKING 0009', a: 100.00 }, { d: '11/30', t: 'DIVIDEND', a: 0.21 }]);
  const cols = [{ n: 'Date', w: '45px' }, { n: 'Transaction Description' }, { n: 'Amount', r: 1, w: '80px' }, { n: 'Balance', r: 1, w: '80px' }];
  const r = t => [t.d, t.t, f2(t.a) + (t.a < 0 ? '-' : ''), f2(t.bal)];
  S('c19-us-cu-trailing-minus-two-accounts', `<h1>Valley Federal Credit Union</h1><p>Statement Period 11/01/26 thru 11/30/26</p>
<h2>CHECKING 0009</h2>${table(cols, [['11/01', 'Previous Balance', '', f2(o1)], ...t1.map(r), ['11/30', 'Ending Balance', '', f2(t1[3].bal)]])}
<h2>REGULAR SHARE 0001</h2>${table(cols, [['11/01', 'Previous Balance', '', f2(o2)], ...t2.map(r), ['11/30', 'Ending Balance', '', f2(t2[1].bal)]])}`,
    [...t1, ...t2].map(t => [iso(2026, 11, +t.d.slice(3)), t.a]), { note: 'two accounts in one statement' });
}

// ---------- 20 UK HSBC: Payment type and details | Paid out | Paid in | Balance, dates once per day, "BALANCE BROUGHT FORWARD"
{
  const open = 1023.40;
  const raw = [['04 Nov 26', 'VIS', 'COSTA COFFEE LONDON', -3.45], ['', 'DD', 'VIRGIN MEDIA', -45.00], ['07 Nov 26', 'CR', 'ACME LTD', 2400.00], ['', ')))', 'PRET A MANGER', -6.10], ['', 'SO', 'LANDLORD RENT', -950.00], ['15 Nov 26', 'ATM', 'CASH NOTEMACHINE', -20.00]];
  let b = open, last; const exp = [];
  const rows = [['01 Nov 26', '', 'BALANCE BROUGHT FORWARD', '', '', f2(open)]];
  raw.forEach((r, i) => { if (r[0]) last = r[0]; b = Math.round((b + r[3]) * 100) / 100; exp.push([iso(2026, 11, +last.slice(0, 2)), r[3]]); const end = !raw[i + 1] || raw[i + 1][0]; rows.push([r[0], r[1], r[2], r[3] < 0 ? f2(r[3]) : '', r[3] > 0 ? f2(r[3]) : '', end ? f2(b) : '']); });
  rows.push(['30 Nov 26', '', 'BALANCE CARRIED FORWARD', '', '', f2(b)]);
  S('c20-uk-hsbc-type-col', `<h1>HSBC Bank Account</h1><p>1 November to 30 November 2026</p><table class="sum" style="width:380px"><tr><td>Opening Balance</td><td class="r">£${f2(open)}</td></tr><tr><td>Payments In</td><td class="r">£2,400.00</td></tr><tr><td>Payments Out</td><td class="r">£1,024.55</td></tr><tr><td>Closing Balance</td><td class="r">£${f2(b)}</td></tr></table>
${table([{ n: 'Date', w: '60px' }, { n: 'Payment type and details', w: '40px' }, { n: '' }, { n: 'Paid out', r: 1, w: '75px' }, { n: 'Paid in', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '80px' }], rows)}`, exp);
}


// ---------- 21 Card with foreign-currency second lines carrying amounts
{
  const prev = 300.00;
  const tx = [['11/20', 'HOTEL LE MARAIS PARIS FR', ['EURO 186.40 X 1.0843 (EXCHG RATE)'], 202.11], ['11/21', 'FOREIGN TRANSACTION FEE', [], 6.06], ['11/25', 'PAYMENT - THANK YOU', [], -300.00], ['11/29', 'BOOTS 1234 LONDON GB', ['POUND STERLING 12.50 X 1.2672 (EXCHG RATE)'], 15.84], ['12/03', 'SAFEWAY #1234 DENVER CO', [], 45.20]];
  const nb = Math.round((prev + tx.reduce((s, x) => s + x[3], 0)) * 100) / 100;
  S('c21-us-card-fx-lines', `<h1>Visa Signature Card Statement</h1><p>Billing Cycle 11/16/2026 - 12/15/2026</p><table class="sum" style="width:380px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$35.00</td></tr><tr><td>Credit Limit</td><td class="r">$10,000.00</td></tr></table>
${table([{ n: 'Trans Date', w: '60px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }], tx.map(([d, t, x, a]) => [d, t + x.map(z => '<br><span style="padding-left:20px">' + z.replace(/(\d+\.\d\d)/, '<span style="padding:0 12px">$1</span>') + '</span>').join(''), (a < 0 ? '-' : '') + f2(a)]))}`,
    tx.map(([d, , , a]) => [iso(2026, +d.slice(0, 2), +d.slice(3)), -a]), { card: true });
}
// ---------- 22 Revolut-style: "+£" / "-£" signed with running balance
{
  const open = 150.00;
  const tx = run(open, [{ d: '2 Nov 2026', t: 'Top-Up by *1234', a: 200 }, { d: '3 Nov 2026', t: 'Uber', a: -14.20 }, { d: '6 Nov 2026', t: 'Exchanged to EUR', a: -100 }, { d: '9 Nov 2026', t: 'Payment from J Doe', a: 42.50 }, { d: '14 Nov 2026', t: 'Lidl GB London', a: -23.87 }]);
  S('c22-uk-revolut-plus-minus', `<h1>GBP Statement</h1><p>Generated on the 1 Dec 2026</p><p>Balance summary from 1 November 2026 to 30 November 2026</p><table class="sum" style="width:420px"><tr><td>Opening balance</td><td class="r">£${f2(open)}</td></tr><tr><td>Money out</td><td class="r">£138.07</td></tr><tr><td>Money in</td><td class="r">£242.50</td></tr><tr><td>Closing balance</td><td class="r">£${f2(tx[4].bal)}</td></tr></table>
<h2>Account transactions from 1 November 2026 to 30 November 2026</h2>${table([{ n: 'Date', w: '80px' }, { n: 'Description' }, { n: 'Money out', r: 1, w: '75px' }, { n: 'Money in', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '75px' }], tx.map(t => [t.d, t.t, t.a < 0 ? '£' + f2(t.a) : '', t.a > 0 ? '£' + f2(t.a) : '', '£' + f2(t.bal)]))}`,
    tx.map(t => [iso(2026, 11, +t.d.split(' ')[0]), t.a]));
}
// ---------- 23 Capital One style, every amount positive in sections, with a merchant credit (unsupported-ish layout)
{
  const prev = 520.00;
  const pay = [['Nov 20', 'CAPITAL ONE MOBILE PYMT', 520.00], ['Nov 28', 'AMAZON.COM CREDIT AMZN.COM/BILL WA', 19.99]];
  const pur = [['Nov 15', 'WALMART #1234 DALLAS TX', 88.12], ['Nov 22', 'CHIPOTLE 0456 DALLAS TX', 12.45], ['Dec 3', 'SPOTIFY USA', 11.99]];
  const nb = Math.round((prev - 539.99 + 112.56) * 100) / 100;
  const cols = [{ n: 'Trans Date', w: '55px' }, { n: 'Post Date', w: '55px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }];
  S('c23-us-capone-all-positive', `<h1>Capital One Platinum</h1><p>Nov 10, 2026 - Dec 9, 2026 | 30 days in Billing Cycle</p><table class="sum" style="width:380px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Credit Limit</td><td class="r">$2,000.00</td></tr></table>
<h2>Payments, Credits and Adjustments</h2>${table(cols, pay.map(([d, t, a]) => [d, d, t, '$' + f2(a)]))}<h2>Transactions</h2>${table(cols, pur.map(([d, t, a]) => [d, d, t, '$' + f2(a)]))}`,
    [...pay.map(([d, , a]) => [iso(2026, MON.indexOf(d.slice(0, 3)) + 1, +d.slice(4)), a]), ...pur.map(([d, , a]) => [iso(2026, MON.indexOf(d.slice(0, 3)) + 1, +d.slice(4)), -a])], { card: true });
}
// ---------- 24 Card crossing New Year, MM/DD dates, interest line without a date
{
  const prev = 1200.00;
  const tx = [['12/19', 'TARGET 00099 MINNEAPOLIS MN', 54.33], ['12/24', 'BEST BUY 00123 RICHFIELD MN', 349.99], ['12/30', 'PAYMENT THANK YOU', -1200.00], ['01/04', 'HY-VEE 1440 ROCHESTER MN', 76.10], ['01/12', 'PURCHASE INTEREST CHARGE', 21.37]];
  const nb = Math.round((prev + tx.reduce((s, x) => s + x[2], 0)) * 100) / 100;
  S('c24-us-card-newyear', `<h1>Credit Card Statement</h1><p>Statement Closing Date 01/16/2026</p><p>Opening/Closing Date 12/17/25 - 01/16/26</p><table class="sum" style="width:380px"><tr><td>Previous Balance</td><td class="r">$${f2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$29.00</td></tr></table>
${table([{ n: 'Date', w: '50px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '80px' }], tx.map(([d, t, a]) => [d, t, (a < 0 ? '-' : '') + f2(a)]))}`,
    tx.map(([d, , a]) => [iso(+d.slice(0, 2) === 12 ? 2025 : 2026, +d.slice(0, 2), +d.slice(3)), -a]), { card: true });
}
// ---------- 25 Rows vertically centred: three-line descriptions with date and amount on the middle line
{
  const open = 800.00;
  const tx = run(open, [{ d: '11/04/2026', t: ['ACH DEBIT', 'GEICO AUTO INS', 'ID 9988776655'], a: -132.40 }, { d: '11/09/2026', t: ['DEPOSIT'], a: 1000.00 }, { d: '11/13/2026', t: ['POS PURCHASE', 'KROGER 0412', 'LOUISVILLE KY'], a: -58.71 }, { d: '11/20/2026', t: ['WIRE TRANSFER IN', 'REF 20261120ABC', 'FROM JOHN Q PUBLIC'], a: 2500.00 }]);
  S('c25-us-vcenter-rows', `<style>td{vertical-align:middle}</style><h1>First National Bank Checking Statement</h1><p>Statement Period: 11/01/2026 - 11/30/2026</p><p>Beginning Balance $${f2(open)} &nbsp;&nbsp; Ending Balance $${f2(tx[3].bal)}</p>
${table([{ n: 'Date', w: '70px' }, { n: 'Description' }, { n: 'Debits', r: 1, w: '75px' }, { n: 'Credits', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '80px' }], tx.map(t => [t.d, t.t.join('<br>'), t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', f2(t.bal)]))}`,
    tx.map(t => [t.d.slice(6) + '-' + t.d.slice(0, 2) + '-' + t.d.slice(3, 5), t.a]), { descs: tx.map(t => t.t.join(' ')) });
}
// ---------- 26 Chase "CHECKS PAID" section: CHECK NO. | DESCRIPTION | DATE PAID | AMOUNT
{
  const open = 6000.00;
  const checks = [['1101', '11/04', 1200.00], ['1102', '11/09', 85.50], ['1104', '11/18', 310.00]];
  const dep = [['11/15', 'Remote Online Deposit 1', 940.00]];
  const close = Math.round((open - 1595.50 + 940) * 100) / 100;
  S('c26-us-chase-checks-paid', `<h1>Chase Premier Plus Checking</h1><p>November 01, 2026 through November 30, 2026</p><table class="sum" style="width:360px"><tr><td>Beginning Balance</td><td class="r">$${f2(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">940.00</td></tr><tr><td>Checks Paid</td><td class="r">-1,595.50</td></tr><tr><td>Ending Balance</td><td class="r">$${f2(close)}</td></tr></table>
<h2>DEPOSITS AND ADDITIONS</h2>${table([{ n: 'DATE', w: '60px' }, { n: 'DESCRIPTION' }, { n: 'AMOUNT', r: 1, w: '80px' }], dep.map(([d, t, a]) => [d, t, f2(a)]))}<p>Total Deposits and Additions <span style="float:right">$940.00</span></p>
<h2>CHECKS PAID</h2>${table([{ n: 'CHECK NO.', w: '70px' }, { n: 'DESCRIPTION' }, { n: 'DATE PAID', w: '70px' }, { n: 'AMOUNT', r: 1, w: '80px' }], checks.map(([n, d, a]) => [n + (n === '1104' ? ' *' : ''), '', d, '$' + f2(a)]))}<p>Total Checks Paid <span style="float:right">$1,595.50</span></p><p class="small">* All of your recent checks may not be on this statement.</p>`,
    [...dep.map(([d, , a]) => [iso(2026, 11, +d.slice(3)), a]), ...checks.map(([, d, a]) => [iso(2026, 11, +d.slice(3)), -a])], { unordered: true });
}
// ---------- 27 India Kotak: "(Dr)" / "(Cr)" suffixes in a single amount column
{
  const open = 23450.00;
  const tx = run(open, [{ d: '02-11-2026', t: 'UPI/AMAZON/632001234567/Payment', r: 'UPI-632001234567', a: -1299.00 }, { d: '05-11-2026', t: 'NEFT/ACME SOFTWARE/SALARY', r: 'NEFTINW-0123456', a: 78500.00 }, { d: '10-11-2026', t: 'MB:SENT TO RAVI KUMAR', r: 'MB-123456789', a: -5000.00 }, { d: '18-11-2026', t: 'POS 4356XXXXXXXX1234 DMART', r: '', a: -2210.55 }]);
  S('c27-in-kotak-dr-cr-suffix', `<h1>Kotak Mahindra Bank - Account Statement</h1><p>Period 01-11-2026 to 30-11-2026</p><p>Opening Balance ${lakh(open)}(Cr)</p>
${table([{ n: 'Date', w: '65px' }, { n: 'Narration' }, { n: 'Chq/Ref No', w: '100px' }, { n: 'Withdrawal (Dr)/ Deposit (Cr)', r: 1, w: '95px' }, { n: 'Balance', r: 1, w: '90px' }], tx.map(t => [t.d, t.t, t.r, lakh(t.a) + (t.a < 0 ? '(Dr)' : '(Cr)'), lakh(t.bal) + '(Cr)']))}<p>Closing Balance ${lakh(tx[3].bal)}(Cr)</p>`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]));
}
// ---------- 28 Australia NAB: Particulars | Debits | Credits | Balance with "Cr" balance suffix, "Brought forward"
{
  const open = 3400.00;
  const tx = run(open, [{ d: '3 Nov 2026', t: 'EFTPOS ALDI STORES 23 BRISBANE', a: -64.20 }, { d: '6 Nov 2026', t: 'INTERNET TRANSFER TO 083-004 RENT', a: -1650.00 }, { d: '12 Nov 2026', t: 'ACME PTY LTD PAYROLL', a: 2988.45 }, { d: '25 Nov 2026', t: 'ACCOUNT FEE', a: -5.00 }]);
  S('c28-au-nab-cr-suffix', `<h1>NAB Classic Banking</h1><p>Statement period 01/11/2026 to 30/11/2026</p><p>Opening balance $${f2(open)} Cr &nbsp; Closing balance $${f2(tx[3].bal)} Cr</p>
${table([{ n: 'Date', w: '70px' }, { n: 'Particulars' }, { n: 'Debits', r: 1, w: '75px' }, { n: 'Credits', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '90px' }], [['1 Nov 2026', 'Brought forward', '', '', f2(open) + ' Cr'], ...tx.map(t => [t.d, t.t, t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', f2(t.bal) + ' Cr'])])}`,
    tx.map(t => [iso(2026, 11, +t.d.split(' ')[0]), t.a]));
}
// ---------- 29 US checking, every day ≤ 12 and only two-digit-year numeric period: should not mislead
{
  const open = 400.00;
  const tx = run(open, [{ d: '11/02', t: 'POS DEBIT WALGREENS', a: -12.49 }, { d: '11/05', t: 'PAYROLL ACME', a: 900.00 }, { d: '11/09', t: 'ATM WITHDRAWAL', a: -80.00 }, { d: '11/11', t: 'ONLINE TRANSFER TO SAVINGS', a: -200.00 }]);
  S('c29-us-short-period-ambig', `<h1>Community Bank Checking</h1><p>Statement Period 11/01/26 - 11/12/26</p><p>Beginning Balance ${f2(open)} &nbsp; Ending Balance ${f2(tx[3].bal)}</p>
${table([{ n: 'Date', w: '50px' }, { n: 'Description' }, { n: 'Amount', r: 1, w: '75px' }, { n: 'Balance', r: 1, w: '80px' }], tx.map(t => [t.d, t.t, (t.a < 0 ? '-' : '') + f2(t.a), f2(t.bal)]))}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(3)), t.a]));
}
// ---------- 30 UK Nationwide: Date | Description | £Out | £In | £Balance, dates "05 Nov", balance credit, period by year line
{
  const open = 980.00;
  const tx = run(open, [{ d: '03 Nov', t: 'Contactless Payment GREGGS PLC', a: -3.10 }, { d: '04 Nov', t: 'Direct debit TV LICENCE MBP', a: -14.25 }, { d: '13 Nov', t: 'Bank credit ACME LTD', a: 1725.00 }, { d: '24 Nov', t: 'Transfer to 07-00-93 33333333', a: -500.00 }]);
  S('c30-uk-nationwide-pound-headers', `<h1>Nationwide FlexAccount</h1><p>Statement no: 112 &nbsp; Start date 1 November 2026 &nbsp; End date 30 November 2026</p>
${table([{ n: 'Date', w: '50px' }, { n: 'Description' }, { n: '£Out', r: 1, w: '70px' }, { n: '£In', r: 1, w: '70px' }, { n: '£Balance', r: 1, w: '80px' }], [['2026', '', '', '', ''], ['01 Nov', 'Balance from statement 111', '', '', f2(open)], ...tx.map(t => [t.d, t.t, t.a < 0 ? f2(t.a) : '', t.a > 0 ? f2(t.a) : '', f2(t.bal)])])}`,
    tx.map(t => [iso(2026, 11, +t.d.slice(0, 2)), t.a]));
}

const base = specs.length; for (let i = 0; i < base; i++) { const s = specs[i]; specs.push({ ...s, name: s.name + '-nw', html: s.html.replace('</style>', 'th{white-space:nowrap}</style>') }); }
for (const s of specs) { fs.writeFileSync(dir + s.name + '.html', s.html); }
fs.writeFileSync(dir + 'expected.json', JSON.stringify(specs.map(({ html, ...r }) => r), null, 1));
console.log(specs.length + ' specs');
