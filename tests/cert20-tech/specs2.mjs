// cert20 second wave: variants aimed at the checks themselves.
import { specs } from './specs.mjs';
const CSS = `@page{size:letter;margin:0.45in}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#111}
h1{font-size:14pt;margin:0 0 2px}h2{font-size:10pt;margin:12px 0 3px}h3{font-size:9pt;margin:10px 0 2px}
table{border-collapse:collapse;width:100%}th{text-align:left;border-bottom:1px solid #333;padding:2px 4px;font-size:8pt}
td{padding:2px 4px;vertical-align:top}.r{text-align:right;white-space:nowrap}.muted{color:#555;font-size:7.5pt}
.box{border:1px solid #888;padding:4px 6px;margin:6px 0}.pb{page-break-before:always}.foot{margin-top:14px;color:#555;font-size:7pt}`;
const page = b => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${b}</body></html>`;
const g3 = v => Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const usd = v => '$' + g3(v);
const r2 = v => Math.round(v * 100) / 100;
const sum = a => r2(a.reduce((s, x) => s + x, 0));
const mdy = d => d.slice(5, 7) + '/' + d.slice(8);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dMon = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
const run = (o, rows) => { let b = o; return rows.map(t => ({ ...t, bal: (b = r2(b + t.amount)) })); };
const add = s => specs.push(s);

// 21: 01's sectioned checking with the card ad worded as an ad ("Apply") -> should verify
{
  const base = specs.find(s => s.id === '01-us-checking-sections');
  add({ ...base, id: '21-us-checking-sections-ad-apply', html: base.html.replace('Credit limit subject to approval. See lakeshorenb.example/voyager.', 'Apply today at lakeshorenb.example/voyager.') });
  add({ ...base, id: '22-us-checking-sections-no-ad', html: base.html.replace(/<div class="box">Earn 60,000[^<]*<\/div>/, '') });
}

// 23: credit union, Debits/Credits columns, no balance column, unusual opening/closing labels, totals only for deposits
{
  const tx = [['2026-10-01', 'PAYROLL DEPOSIT MERCY HOSPITAL', 1900.00], ['2026-10-03', 'POS KWIK TRIP 712 EAU CLAIRE WI', -41.18], ['2026-10-08', 'CHECK 2210', -600.00], ['2026-10-15', 'PAYROLL DEPOSIT MERCY HOSPITAL', 1900.00],
    ['2026-10-19', 'ACH XCEL ENERGY', -133.72], ['2026-10-26', 'POS FESTIVAL FOODS', -96.55]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] }));
  const dep = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), wd = -sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  add({ id: '23-cu-deposit-total-only', kind: 'bank', rows, html: page(`<h1>Chippewa Valley Credit Union</h1><div>Statement Period 10/01/2026 - 10/31/2026 &nbsp; Account 88-1201 Regular Share Draft</div>
<table style="width:60%" class="box"><tr><td>Balance Last Statement</td><td class="r">1,012.40</td></tr><tr><td>Total Deposits &amp; Credits (2)</td><td class="r">${g3(dep)}</td></tr><tr><td>Total Checks &amp; Debits (4)</td><td class="r">${g3(wd)}</td></tr><tr><td>Balance This Statement</td><td class="r">${g3(1012.40 + dep - wd)}</td></tr></table>
<table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Debits</th><th class="r" style="width:90px">Credits</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td></tr>`).join('')}</table><div class="foot">Federally insured by NCUA</div>`) });
}

// 24: two-page UK statement, balance carried/brought forward, page 1 table narrowed by a sidebar, page 2 without a repeated header
{
  const opening = 950.00;
  const tx = [['2026-10-01', 'DD THAMES WATER', -38.50], ['2026-10-02', 'CR ACME LTD SALARY', 2200.00], ['2026-10-04', 'CARD WAITROSE 412', -61.24], ['2026-10-06', 'SO RENT J SMITH', -900.00], ['2026-10-09', 'CARD BOOTS 1142', -8.99],
    ['2026-10-14', 'DD VODAFONE', -32.00], ['2026-10-17', 'CARD SHELL 7731', -55.10], ['2026-10-21', 'FPI FROM A JONES', 40.00], ['2026-10-25', 'CARD TESCO 3021', -73.80], ['2026-10-29', 'DD SKY UK', -49.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const p1 = tx.slice(0, 5), p2 = tx.slice(5);
  const tr = (x, i) => `<tr><td>${dMon(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`;
  const cf1 = rr[4].bal;
  add({ id: '24-uk-two-page-sidebar-no-repeat-header', kind: 'bank', opening, closing, rows, html: page(`<h1>Kingsmead Bank</h1><div>Classic Current Account &nbsp; Sort code 30-12-44 &nbsp; Account 01234567</div><div>Statement period 1 October 2026 to 31 October 2026</div>
<div style="display:flex;gap:14px"><div style="flex:0 0 66%"><table><tr><th style="width:45px">Date</th><th>Details</th><th class="r" style="width:60px">Paid out</th><th class="r" style="width:60px">Paid in</th><th class="r" style="width:65px">Balance</th></tr>
<tr><td>1 Oct</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="r">${g3(opening)}</td></tr>${p1.map((x, i) => tr(x, i)).join('')}<tr><td></td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="r">${g3(cf1)}</td></tr></table></div>
<div class="box" style="flex:1">Your account summary<br>Opening balance £${g3(opening)}<br>Closing balance £${g3(closing)}<br><br>Arranged overdraft limit £250</div></div>
<div class="pb"></div><div class="muted">Kingsmead Bank &middot; Classic Current Account &middot; page 2 of 2</div><table style="margin-top:20px"><tr><td style="width:45px"></td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="r" style="width:80px">${g3(cf1)}</td></tr>
${p2.map((x, i) => `<tr><td style="width:45px">${dMon(x[0])}</td><td>${x[1]}</td><td class="r" style="width:80px">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r" style="width:80px">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r" style="width:80px">${g3(rr[i + 5].bal)}</td></tr>`).join('')}
<tr><td></td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="r">${g3(closing)}</td></tr></table><div class="foot">Kingsmead Bank plc. Authorised by the Prudential Regulation Authority.</div>`) });
}

// 25: US card, "Payments" positive with no thank-you wording: AUTOMATIC PAYMENT (every amount positive)
{
  const previous = 455.00;
  const tx = [['2026-10-02', 'AUTOMATIC PAYMENT', -455.00], ['2026-09-28', 'KROGER #411', 77.21], ['2026-10-05', 'SHELL OIL 5744', 41.00], ['2026-10-11', 'AMAZON.COM*AB12', 19.99], ['2026-10-20', 'HOME DEPOT 1102', 133.40]];
  tx.sort((a, b) => a[0].localeCompare(b[0]));
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const nb = r2(previous + sum(rows.map(r => r.amount)));
  add({ id: '25-us-card-automatic-payment-unsigned', kind: 'card', opening: previous, closing: nb, rows, html: page(`<h1>Buckeye Card Services</h1><div>Statement Closing Date 10/24/2026 &nbsp; Billing period 09/25/2026 - 10/24/2026</div>
<div class="box"><table><tr><td>Previous Balance</td><td class="r">${usd(previous)}</td></tr><tr><td>New Balance</td><td class="r">${usd(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Payment Due Date</td><td class="r">11/18/2026</td></tr><tr><td>Credit Limit</td><td class="r">$3,000.00</td></tr></table></div>
<table><tr><th style="width:60px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${g3(x[2])}</td></tr>`).join('')}</table>`) });
}

// 26: US card, payment exactly equals previous balance; refund marked with minus; card in credit at start
{
  const previous = -25.00; // in credit
  const tx = [['2026-10-03', 'WALGREENS #3321', 18.40], ['2026-10-09', 'REFUND BEST BUY 0412', -60.00], ['2026-10-14', 'TARGET 1889', 92.75], ['2026-10-22', 'STARBUCKS 2231', 6.45]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const nb = r2(previous + sum(rows.map(r => r.amount)));
  add({ id: '26-us-card-starts-in-credit', kind: 'card', opening: previous, closing: nb, rows, html: page(`<h1>Buckeye Card Services</h1><div>Statement Closing Date 10/24/2026 &nbsp; Billing period 09/25/2026 - 10/24/2026</div>
<div class="box"><table><tr><td>Previous Balance</td><td class="r">-${usd(previous)}</td></tr><tr><td>New Balance</td><td class="r">${usd(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Payment Due Date</td><td class="r">11/18/2026</td></tr></table></div>
<table><tr><th style="width:60px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' : ''}${g3(x[2])}</td></tr>`).join('')}</table>`) });
}

// 27: US checking with a "Pending" style table not labelled pending ("Holds and authorizations")
{
  const opening = 500.00;
  const tx = [['2026-11-03', 'DEPOSIT', 1200.00], ['2026-11-10', 'POS SAFEWAY', -62.10], ['2026-11-21', 'ACH PGE', -88.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  add({ id: '27-us-checking-holds-table', kind: 'bank', opening, closing, rows, html: page(`<h1>Granite Peak Bank</h1><div>Everyday Checking ...6612</div><div>Statement period 11/01/2026 - 11/30/2026</div>
<div>Beginning balance $${g3(opening)} &nbsp; Ending balance $${g3(closing)}</div>
<table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th><th class="r" style="width:90px">Balance</th></tr>${tx.map((x, i) => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' : ''}${g3(x[2])}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('')}</table>
<h2>Holds and authorizations</h2><table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr><tr><td>11/29</td><td>AUTH UBER TRIP</td><td class="r">-24.10</td></tr></table>`) });
}

// 28: US checking, sections with headings "Card Activity" and "Other Debits", unsigned, no balance column
{
  const opening = 2200.00;
  const dep = [['2026-10-01', 'ACH CREDIT ACME PAYROLL', 1500.00]];
  const card = [['2026-10-04', 'POS PURCHASE KROGER', 80.00], ['2026-10-09', 'POS PURCHASE SHELL', 40.00]];
  const oth = [['2026-10-15', 'ACH DEBIT CITY WATER', 55.00]];
  const rows = [...dep.map(x => ({ date: x[0], amount: x[2] })), ...card.map(x => ({ date: x[0], amount: -x[2] })), ...oth.map(x => ({ date: x[0], amount: -x[2] }))];
  const closing = r2(opening + sum(rows.map(r => r.amount)));
  const sec = (t, l) => `<h2>${t}</h2><table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>${l.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${g3(x[2])}</td></tr>`).join('')}</table>`;
  add({ id: '28-us-checking-card-activity-heading', kind: 'bank', opening, closing, rows, html: page(`<h1>Heartland Savings Bank</h1><div>Personal Checking &nbsp; Statement period 10/01/2026 - 10/31/2026</div>
<div class="box">Beginning balance ${usd(opening)} &nbsp; Ending balance ${usd(closing)}</div>${sec('Deposits', dep)}${sec('Card Activity', card)}${sec('Other Debits', oth)}`) });
}

// 29: UK credit card, horizontal one-line summary with CR on the payments figure
{
  const previous = 300.00;
  const tx = [['2026-09-20', 'PAYMENT RECEIVED THANK YOU', -300.00], ['2026-09-22', 'ASDA SUPERSTORE', 45.10], ['2026-10-01', 'GREGGS 1102', 4.85], ['2026-10-09', 'ARGOS LTD', 59.99]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const nb = r2(previous + sum(rows.map(r => r.amount)));
  add({ id: '29-uk-card-one-line-summary-cr', kind: 'card', opening: previous, closing: nb, rows, html: page(`<h1>Thistle Card</h1><div>Statement period 15 September 2026 - 14 October 2026</div>
<div class="box">Previous balance £${g3(previous)} &nbsp; Payments £${g3(300)} CR &nbsp; New spending £${g3(sum(rows.filter(r => r.amount > 0).map(r => r.amount)))} &nbsp; New balance £${g3(nb)}</div>
<div>Minimum payment £25.00 &nbsp; Credit limit £2,500.00</div>
<table><tr><th style="width:60px">Date</th><th>Description</th><th class="r" style="width:90px">Amount £</th></tr>${tx.map(x => `<tr><td>${dMon(x[0])}</td><td>${x[1]}</td><td class="r">${g3(x[2])}${x[2] < 0 ? ' CR' : ''}</td></tr>`).join('')}</table>`) });
}

// 30: US checking, single signed column, no balance column, opening/closing present, a row with a merchant named "TOTAL ..."
{
  const opening = 1000.00;
  const tx = [['2026-10-02', 'DIRECT DEP ACME', 800.00], ['2026-10-05', 'TOTAL WINE & MORE 1123', -64.20], ['2026-10-12', 'TOTAL CHARGES REFUND ADJ', 12.00], ['2026-10-18', 'NETFLIX.COM', -15.49]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const closing = r2(opening + sum(rows.map(r => r.amount)));
  add({ id: '30-us-checking-total-merchants', kind: 'bank', opening, closing, rows, html: page(`<h1>Heartland Savings Bank</h1><div>Personal Checking &nbsp; Statement period 10/01/2026 - 10/31/2026</div>
<div class="box">Beginning balance ${usd(opening)} &nbsp; Ending balance ${usd(closing)}</div><table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' : ''}${g3(x[2])}</td></tr>`).join('')}</table>`) });
}

// 31: 23 plus a "Checks Cleared" summary table that repeats the check (no balance column anywhere)
{
  const base = specs.find(s => s.id === '23-cu-deposit-total-only');
  add({ ...base, id: '31-cu-deposit-total-only-checks-cleared', html: base.html.replace('<div class="foot">', `<h3>Checks Cleared</h3><table style="width:50%"><tr><th>Check #</th><th>Date</th><th class="r">Amount</th></tr><tr><td>2210</td><td>10/08</td><td class="r">600.00</td></tr></table><div class="foot">`) });
}

// 32: two-page statement: page 1 table narrow, page 2 continues full width without repeating the header
{
  const base = specs.find(s => s.id === '24-uk-two-page-sidebar-no-repeat-header');
  const html = base.html.replace(/<div class="box" style="flex:1">[\s\S]*?<\/div><\/div>/, '</div>');
  add({ ...base, id: '32-uk-two-page-no-repeat-header', html });
}

// 33: credit union: Previous Balance / Current Balance summary, Debits/Credits table without balances, Checks Cleared list
{
  const tx = [['2026-10-01', 'PAYROLL DEPOSIT MERCY HOSPITAL', 1900.00], ['2026-10-03', 'POS KWIK TRIP 712 EAU CLAIRE WI', -41.18], ['2026-10-08', 'SHARE DRAFT 2210', -600.00], ['2026-10-15', 'PAYROLL DEPOSIT MERCY HOSPITAL', 1900.00],
    ['2026-10-19', 'ACH XCEL ENERGY', -133.72], ['2026-10-23', 'SHARE DRAFT 2211', -45.00], ['2026-10-26', 'POS FESTIVAL FOODS', -96.55]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] }));
  const dep = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), wd = -sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  const opening = 1012.40, closing = r2(opening + dep - wd);
  add({ id: '33-cu-current-balance-checks-cleared', kind: 'bank', opening, closing, rows, html: page(`<h1>Chippewa Valley Credit Union</h1><div>Statement Period 10/01/2026 - 10/31/2026 &nbsp; Member 88-1201</div>
<h2>Share Draft Account</h2><table style="width:60%" class="box"><tr><td>Previous Balance</td><td class="r">${g3(opening)}</td></tr><tr><td>Deposits (2)</td><td class="r">${g3(dep)}</td></tr><tr><td>Withdrawals (5)</td><td class="r">${g3(wd)}</td></tr><tr><td>Current Balance</td><td class="r">${g3(closing)}</td></tr></table>
<table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:90px">Debits</th><th class="r" style="width:90px">Credits</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td></tr>`).join('')}
<tr><td></td><td>Total Deposits</td><td></td><td class="r">${g3(dep)}</td></tr><tr><td></td><td>Total Checks and Withdrawals</td><td class="r">${g3(wd)}</td><td></td></tr></table>
<h3>Share Drafts Cleared</h3><table style="width:50%"><tr><th>Draft #</th><th>Date</th><th class="r">Amount</th></tr><tr><td>2210</td><td>10/08</td><td class="r">600.00</td></tr><tr><td>2211</td><td>10/23</td><td class="r">45.00</td></tr></table><div class="foot">Federally insured by NCUA</div>`) });
}

// 34: 33 with the cleared list headed "Checks Cleared" and check-numbered rows
{
  const base = specs.find(s => s.id === '33-cu-current-balance-checks-cleared');
  add({ ...base, id: '34-cu-current-balance-checks-cleared-heading', html: base.html.replace('Share Drafts Cleared', 'Checks Cleared').replace('Draft #', 'Check #').replaceAll('SHARE DRAFT 22', 'CHECK 22').replace('Share Draft Account', 'Checking Account') });
}
