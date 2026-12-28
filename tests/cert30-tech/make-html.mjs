// Writes HTML statements + expectations to pdf/; make-pdfs.sh prints them with headless Chrome.
import fs from 'fs';
import { m, withBal, sum } from './lib.mjs';
const dir = new URL('./pdf/', import.meta.url).pathname; fs.mkdirSync(dir, { recursive: true });
const css = `body{font:10px Helvetica,Arial,sans-serif;margin:28px;color:#000} table{border-collapse:collapse;width:100%} th,td{padding:3px 6px;text-align:left;vertical-align:top} td.n,th.n{text-align:right;white-space:nowrap} thead{display:table-header-group} tr{page-break-inside:avoid} h1{font-size:15px} h2{font-size:12px;margin:14px 0 4px} .sum td{padding:1px 6px} .pb{page-break-before:always}`;
const doc = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;
const out = (name, html, spec) => { fs.writeFileSync(dir + name + '.html', doc(html)); fs.writeFileSync(dir + name + '.json', JSON.stringify(spec)); };

// H1 US checking, running balance, wrapped descriptions, 60 rows over 2+ pages with repeated thead
{
  const open = 4210.33; const list = [];
  const merch = ['CARD PURCHASE 11/0X WHOLE FOODS MARKET #10234 SEATTLE WA CARD 4410', 'ZELLE PAYMENT TO JANE DOE FOR "DINNER" CONF# XQ1234', 'ACH DEBIT PUGET SOUND ENERGY BILLPAY 0045123', 'ATM WITHDRAWAL 1500 4TH AVE SEATTLE WA', 'CARD PURCHASE AMAZON.COM*AB12CD AMZN.COM/BILL WA', 'RECURRING CARD PURCHASE SPOTIFY USA 877-7781161 NY'];
  for (let i = 0; i < 60; i++) { const d = `11/${String(1 + Math.floor(i / 2)).padStart(2, '0')}/2026`; if (i % 15 === 3) list.push([d, 'DIRECT DEPOSIT MICROSOFT EDIPAYMENT PPD ID 9111111101', 3120.45]); else list.push([d, merch[i % 6], -[61.20, 45.00, 112.37, 80.00, 23.99, 11.99][i % 6]]); }
  const rows = withBal(open, list), close = rows[rows.length - 1][3];
  const body = `<h1>Bank of the Pacific Northwest</h1><p>Premier Checking Account ...4410<br>Statement Period: November 1, 2026 through November 30, 2026</p>
<table class="sum" style="width:50%"><tr><td>Beginning Balance</td><td class="n">$${m(open)}</td></tr><tr><td>Deposits and Other Credits</td><td class="n">${m(sum(rows.filter(r => r[2] > 0)))}</td></tr><tr><td>Withdrawals and Other Debits</td><td class="n">-${m(-sum(rows.filter(r => r[2] < 0)))}</td></tr><tr><td>Ending Balance</td><td class="n">$${m(close)}</td></tr></table>
<h2>Account Activity</h2><table><thead><tr><th style="width:70px">Date</th><th>Description</th><th class="n">Withdrawals</th><th class="n">Deposits</th><th class="n">Balance</th></tr></thead><tbody>
${rows.map(r => `<tr><td>${r[0]}</td><td style="width:260px">${r[1]}</td><td class="n">${r[2] < 0 ? m(r[2]) : ''}</td><td class="n">${r[2] > 0 ? m(r[2]) : ''}</td><td class="n">${m(r[3])}</td></tr>`).join('\n')}</tbody></table>
<p>Member FDIC. Equal Housing Lender.</p>`;
  out('H1-us-checking-60rows-wrapped', body, { desc: 'HTML->PDF US checking, 60 rows, wrapped descriptions, repeated header across pages', kind: 'bank', exp: rows.map(r => [null, r[2]]) });
}
// H2 Citi-style card: summary table, payments negative, purchases, fees + interest lines, rewards box
{
  const pay = [['11/12', 'ONLINE PAYMENT, THANK YOU', -1500.00]];
  const pur = [['10/29', 'LYFT *RIDE TUE 10PM 855-865-9553 CA', 18.42], ['11/03', 'SAFEWAY #1612 SAN FRANCISCO CA', 76.31], ['11/08', 'PG&amp;E WEB ONLINE 800-743-5000 CA', 141.60], ['11/16', 'APPLE.COM/BILL 866-712-7753 CA', 2.99], ['11/22', 'REI #102 SAN FRANCISCO CA RETURN', -89.50], ['11/24', 'SFO PARKING SAN FRANCISCO CA', 54.00]];
  const fee = [['11/25', 'INTEREST CHARGED TO STANDARD PURCH', 9.88]];
  const open = 1500.00, close = Math.round((open + sum(pay) + sum(pur) + sum(fee)) * 100) / 100;
  const tr = r => `<tr><td>${r[0]}</td><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2] < 0 ? '-$' + m(r[2]) : '$' + m(r[2])}</td></tr>`;
  const body = `<h1>Citi Custom Cash&reg; Card</h1><p>Billing Period: 10/27/26-11/25/26<br>Account number ending in: 2291</p>
<table class="sum" style="width:55%"><tr><td>Previous balance</td><td class="n">$${m(open)}</td></tr><tr><td>Payments</td><td class="n">-$1,500.00</td></tr><tr><td>Credits</td><td class="n">-$89.50</td></tr><tr><td>Purchases</td><td class="n">+$293.32</td></tr><tr><td>Fees</td><td class="n">+$0.00</td></tr><tr><td>Interest</td><td class="n">+$9.88</td></tr><tr><td>New balance</td><td class="n">$${m(close)}</td></tr></table>
<table class="sum" style="width:55%"><tr><td>Minimum payment due</td><td class="n">$41.00</td></tr><tr><td>Payment due date</td><td class="n">12/22/26</td></tr><tr><td>Credit Limit</td><td class="n">$9,500</td></tr></table>
<h2>Citi Custom Cash Rewards</h2><table class="sum" style="width:55%"><tr><td>Rewards earned this period</td><td class="n">7 Points</td></tr></table>
<h2>Account Summary</h2><table><thead><tr><th>Sale date</th><th>Post date</th><th>Description</th><th class="n">Amount</th></tr></thead><tbody>
<tr><td colspan="4"><b>Payments, Credits and Adjustments</b></td></tr>${pay.map(tr).join('')}${pur.filter(r => r[2] < 0).map(tr).join('')}
<tr><td colspan="4"><b>Standard Purchases</b></td></tr>${pur.filter(r => r[2] > 0).map(tr).join('')}
<tr><td colspan="4"><b>Fees Charged</b></td></tr><tr><td colspan="3">Total fees charged this period</td><td class="n">$0.00</td></tr>
<tr><td colspan="4"><b>Interest Charged</b></td></tr>${fee.map(tr).join('')}<tr><td colspan="3">Total interest charged this period</td><td class="n">$9.88</td></tr></tbody></table>
<h2>Interest charge calculation</h2><table><tr><th>Balance type</th><th>Annual percentage rate (APR)</th><th class="n">Balance subject to interest rate</th><th class="n">Interest charge</th></tr><tr><td>Standard Purch</td><td>24.24% (V)</td><td class="n">$495.12</td><td class="n">$9.88</td></tr></table>`;
  out('H2-citi-card', body, { desc: 'HTML->PDF Citi-style card: payments/credits, purchases, interest, APR table', kind: 'card', exp: [...pay, ...pur.filter(r => r[2] < 0), ...pur.filter(r => r[2] > 0), ...fee].map(r => [null, r[2]]) });
}
// H3 Barclays-style UK: blank date cells after first row of a day, Money out / Money in / Balance, balance every row
{
  const open = 640.20;
  const raw = [['3 Nov', 'Card Payment to Tesco Stores 2041 On 01 Nov', -32.14], ['', 'Direct Debit to Bt Group Plc Ref: 8812345', -45.00], ['5 Nov', 'Received From Acme Ltd Ref: Salary Nov', 2240.00], ['', 'Bill Payment to J Smith Ref: Rent', -900.00], ['10 Nov', 'Card Payment to Uber *Trip On 09 Nov', -11.80], ['18 Nov', 'Cash Machine Withdrawal at Barclays Bank High St On 18 Nov', -50.00], ['27 Nov', 'Card Refund From Asos.com Ltd On 26 Nov', 24.00]];
  const rows = withBal(open, raw), close = rows[rows.length - 1][3];
  const body = `<h1>Barclays Bank UK PLC</h1><p>Barclays Bank Account<br>Sort Code 20-00-00 &nbsp; Account No 12345678<br>1 Nov - 30 Nov 2026</p>
<table class="sum" style="width:50%"><tr><td>Start balance</td><td class="n">£${m(open)}</td></tr><tr><td>Money in</td><td class="n">£${m(sum(rows.filter(r => r[2] > 0)))}</td></tr><tr><td>Money out</td><td class="n">£${m(-sum(rows.filter(r => r[2] < 0)))}</td></tr><tr><td>End balance</td><td class="n">£${m(close)}</td></tr></table>
<h2>Your transactions</h2><table><thead><tr><th>Date</th><th>Description</th><th class="n">Money out £</th><th class="n">Money in £</th><th class="n">Balance £</th></tr></thead><tbody>
<tr><td>1 Nov</td><td>Start Balance</td><td></td><td></td><td class="n">${m(open)}</td></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td style="width:270px">${r[1]}</td><td class="n">${r[2] < 0 ? m(r[2]) : ''}</td><td class="n">${r[2] > 0 ? m(r[2]) : ''}</td><td class="n">${m(r[3])}</td></tr>`).join('\n')}
<tr><td>30 Nov</td><td>End Balance</td><td></td><td></td><td class="n">${m(close)}</td></tr></tbody></table>`;
  out('H3-barclays-uk', body, { desc: 'HTML->PDF Barclays-style UK, blank dates, "Received From" credits, start/end balance rows', kind: 'bank', exp: rows.map(r => [null, r[2]]) });
}
// H4 SBI-style India: Txn Date / Value Date / Description / Ref No / Debit / Credit / Balance, dd Mon yyyy
{
  const open = 52340.75;
  const rows = withBal(open, [['1 Oct 2026', 'BY TRANSFER-NEFT*HDFC0000123*N27426*ACME SOFTWARE', 85000.00, 'TRANSFER FROM 3199'], ['3 Oct 2026', 'TO TRANSFER-UPI/DR/627612345678/ZOMATO/YESB/zomato@ybl', -645.00, 'TRANSFER TO 4897'], ['9 Oct 2026', 'ATM WDL-ATM CASH 4012 SBI ANDHERI WEST', -10000.00, ''], ['15 Oct 2026', 'TO TRANSFER-INB IMPS/P2A/628812345678/LANDLORD', -28000.00, 'TRANSFER TO 4897'], ['30 Oct 2026', 'CREDIT INTEREST', 312.00, '']]);
  const close = rows[rows.length - 1][3]; const I = v => m(v, { indian: true });
  const body = `<h1>State Bank of India</h1><p>Account Name : Mr. Rahul Sharma<br>Account Number : 00000031234567890<br>Account Description : SAVINGS ACCOUNT<br>IFS Code : SBIN0001234<br>Balance as on 1 Oct 2026 : ${I(open)}<br>Account Statement from 1 Oct 2026 to 31 Oct 2026</p>
<table><thead><tr><th>Txn Date</th><th>Value Date</th><th>Description</th><th>Ref No./Cheque No.</th><th class="n">Debit</th><th class="n">Credit</th><th class="n">Balance</th></tr></thead><tbody>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[0]}</td><td style="width:200px">${r[1]}</td><td>${r[4]}</td><td class="n">${r[2] < 0 ? I(r[2]) : ''}</td><td class="n">${r[2] > 0 ? I(r[2]) : ''}</td><td class="n">${I(r[3])}</td></tr>`).join('\n')}</tbody></table>
<p>Balance as on 31 Oct 2026 : ${I(close)}</p><p>**This is a computer generated statement and does not require a signature.</p>`;
  out('H4-sbi-india', body, { desc: 'HTML->PDF SBI-style India: txn/value dates, wrapped descriptions, lakh grouping, "Balance as on"', kind: 'bank', exp: rows.map(r => [null, r[2]]) });
}
// H5 Canadian credit union chequing, newest first, single Amount column with parentheses for debits
{
  const open = 3005.90;
  const chron = withBal(open, [['2026-11-02', 'Payroll Deposit - ACME LTD', 2210.40], ['2026-11-04', 'Interac Purchase - SOBEYS #812', -97.13], ['2026-11-09', 'Bill Payment - HYDRO ONE', -164.20], ['2026-11-15', 'Interac e-Transfer Sent - K LEE', -60.00], ['2026-11-21', 'Pre-Authorized Debit - TD INSURANCE', -88.55], ['2026-11-28', 'Service Charge', -4.95]]);
  const close = chron[chron.length - 1][3], rows = [...chron].reverse();
  const body = `<h1>Meridian Credit Union</h1><p>Chequing Account 0123-4567<br>Statement period: 2026-11-01 to 2026-11-30</p>
<table class="sum" style="width:45%"><tr><td>Opening balance</td><td class="n">$${m(open)}</td></tr><tr><td>Closing balance</td><td class="n">$${m(close)}</td></tr></table>
<h2>Transactions (most recent first)</h2><table><thead><tr><th>Date</th><th>Description</th><th class="n">Amount</th><th class="n">Balance</th></tr></thead><tbody>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2] < 0 ? '(' + m(r[2]) + ')' : m(r[2])}</td><td class="n">${m(r[3])}</td></tr>`).join('\n')}</tbody></table>`;
  out('H5-ca-cu-newest-first-paren', body, { desc: 'HTML->PDF Canadian credit union chequing, newest first, (debits) in parentheses', kind: 'bank', exp: rows.map(r => [null, r[2]]) });
}
// H6 US fintech spending account: no running balance, Visa debit card line, benefit/app deposits (weak card question)
{
  const tx = [['11/03/2026', 'SSA TREAS 310 XXSOC SEC', 1432.00], ['11/04/2026', 'DOLLAR GENERAL #4412', -23.17], ['11/06/2026', 'VENMO CASHOUT', 120.00], ['11/09/2026', 'SPEEDWAY 3321', -40.00], ['11/14/2026', 'WALGREENS #10221', -18.66], ['11/20/2026', 'ATM WITHDRAWAL MONEYPASS', -100.00]];
  const open = 82.40, close = Math.round((open + sum(tx)) * 100) / 100;
  const body = `<h1>Current</h1><p>Spending Account Statement<br>Statement Period: 11/01/2026 - 11/30/2026<br>Visa Debit Card ending in 3317</p>
<table class="sum" style="width:45%"><tr><td>Beginning Balance</td><td class="n">$${m(open)}</td></tr><tr><td>Ending Balance</td><td class="n">$${m(close)}</td></tr></table>
<h2>Transactions</h2><table><thead><tr><th>Date</th><th>Description</th><th class="n">Amount</th></tr></thead><tbody>
${tx.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2] < 0 ? '-$' + m(r[2]) : '$' + m(r[2])}</td></tr>`).join('\n')}</tbody></table>`;
  out('H6-us-spending-account', body, { desc: 'HTML->PDF US spending account, Visa debit card line, no running balance (weak card question)', kind: 'bank', exp: tx.map(r => [null, r[2]]) });
}
console.log('wrote', fs.readdirSync(dir).length, 'files');
