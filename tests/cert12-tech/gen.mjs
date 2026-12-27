// cert12 probes: 20 realistic synthetic statements (US/UK/CA/AU/IN, bank and card).
// Expected amounts use the accounting convention: money out negative; for cards, charges negative and payments/credits positive.
import { page, tr, th, N, build, money as M, r2 } from './lib.mjs';
const P = [];
const add = (name, kind, html, txns, extra = {}) => P.push({ name, kind, html, txns, ...extra });
const mdy = d => { const [y, m, dd] = d.split('-'); return `${m}/${dd}`; };
const mdyy = d => { const [y, m, dd] = d.split('-'); return `${m}/${dd}/${y.slice(2)}`; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmon = d => { const [y, m, dd] = d.split('-'); return `${dd} ${MON[+m - 1]}`; };
const mond = d => { const [y, m, dd] = d.split('-'); return `${MON[+m - 1]} ${+dd}`; };
const ddmmyy = d => { const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y.slice(2)}`; };
const ddmmyyyy = d => { const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}`; };
const sum = a => r2(a.reduce((s, x) => s + x.amt, 0));
function withBal(open, txns, sign = 1) { let b = open; return txns.map(t => { b = r2(b + sign * t.amt); return { ...t, bal: b }; }); }

// ---------- P01 US Chase-style checking: sectioned positive amounts, no running balance, daily ending balance grid
{
  const dep = [['2026-11-18', 'Payroll ACME CORP PPD ID: 9000111', 2450.00], ['2026-12-02', 'Remote Online Deposit 1', 310.25]];
  const atm = [['2026-11-16', 'Card Purchase 11/14 Trader Joes #552 Brooklyn NY Card 1234', 86.41], ['2026-11-21', 'ATM Withdrawal 11/21 1 Main St Brooklyn NY Card 1234', 200.00], ['2026-11-29', 'Card Purchase 11/27 Amazon Mktplace Amzn.com/Bill WA Card 1234', 54.99], ['2026-12-08', 'Recurring Card Purchase 12/07 Netflix.com Los Gatos CA Card 1234', 15.49]];
  const ele = [['2026-11-20', 'Con Ed of NY Intell Ck PPD ID: 2131111', 132.77], ['2026-12-01', 'Zelle Payment To John Smith JPM99a1b2c3', 400.00], ['2026-12-05', 'Chase Credit Crd Autopay PPD ID: 4760039', 1200.00]];
  const fee = [['2026-12-14', 'Monthly Service Fee', 12.00]];
  const open = 3204.18;
  const all = [...dep.map(x => ({ date: x[0], desc: x[1], amt: x[2] })), ...atm.map(x => ({ date: x[0], desc: x[1], amt: -x[2] })), ...ele.map(x => ({ date: x[0], desc: x[1], amt: -x[2] })), ...fee.map(x => ({ date: x[0], desc: x[1], amt: -x[2] }))];
  const close = r2(open + sum(all));
  const sec = (title, rows, tot) => `<h2>${title}</h2><table>${th(['DATE', 'DESCRIPTION', N('AMOUNT')])}${rows.map(r => tr([mdy(r[0]), r[1], N('$' + M(r[2]))])).join('')}${tr(['', `<b>Total ${title.replace(/^\w/, c => c)}</b>`, N('<b>$' + M(rows.reduce((s, r) => s + r[2], 0)) + '</b>')])}</table>`;
  const sorted = [...all].sort((a, b) => a.date < b.date ? -1 : 1); let b = open; const daily = []; for (const t of sorted) { b = r2(b + t.amt); const l = daily.find(d => d[0] === t.date); if (l) l[1] = b; else daily.push([t.date, b]); }
  let grid = ''; for (let i = 0; i < daily.length; i += 3) grid += tr(daily.slice(i, i + 3).flatMap(d => [mdy(d[0]), N('$' + M(d[1]))]));
  const html = page(`<h1>CHASE-LIKE BANK, N.A.</h1><div>November 15, 2026 through December 14, 2026</div><div class="muted">Primary Account: 000000123456789</div>
<h2>Checking Summary</h2><table class="sum" style="width:60%">${tr(['', N('INSTANCES'), N('AMOUNT')])}${tr(['Beginning Balance', '', N('$' + M(open))])}${tr(['Deposits and Additions', N(dep.length), N(M(dep.reduce((s, r) => s + r[2], 0)))])}${tr(['ATM &amp; Debit Card Withdrawals', N(atm.length), N('-' + M(atm.reduce((s, r) => s + r[2], 0)))])}${tr(['Electronic Withdrawals', N(ele.length), N('-' + M(ele.reduce((s, r) => s + r[2], 0)))])}${tr(['Fees', N(1), N('-12.00')])}${tr(['Ending Balance', N(10), N('$' + M(close))])}</table>
${sec('Deposits and Additions', dep)}${sec('ATM &amp; Debit Card Withdrawals', atm)}${sec('Electronic Withdrawals', ele)}${sec('Fees', fee)}
<h2>Daily Ending Balance</h2><table style="width:70%">${th(['DATE', N('AMOUNT'), 'DATE', N('AMOUNT'), 'DATE', N('AMOUNT')])}${grid}</table>`);
  add('p01_us_chase_sections', 'bank', html, all.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// ---------- P02 US BoA-style: withdrawals negative in sections, checks table, MM/DD/YY
{
  const open = 5120.44;
  const dep = [['2026-11-03', 'ACME PAYROLL DES:PAYROLL ID:XXXXX4421 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2876.12], ['2026-11-17', 'ACME PAYROLL DES:PAYROLL ID:XXXXX4421 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2876.12], ['2026-11-20', 'Counter Credit', 150.00]];
  const wd = [['2026-11-04', 'CHECKCARD 1102 SHELL OIL 57444 CHARLOTTE NC', -48.20], ['2026-11-06', 'DUKE ENERGY DES:BILL PAY ID:2208 INDN:JANE DOE CO ID:XXXXX PPD', -161.09], ['2026-11-12', 'Online Banking transfer to SAV 7781 Confirmation# 4417762', -500.00], ['2026-11-25', 'BKOFAMERICA ATM 11/25 #000004417 WITHDRWL SOUTHPARK', -100.00]];
  const chk = [['2026-11-09', '1041', -1450.00], ['2026-11-23', '1042', -75.00]];
  const fee = [['2026-11-30', 'Monthly Maintenance Fee', -12.00]];
  const all = [...dep.map(x => ({ date: x[0], desc: x[1], amt: x[2] })), ...wd.map(x => ({ date: x[0], desc: x[1], amt: x[2] })), ...chk.map(x => ({ date: x[0], desc: 'Check ' + x[1], amt: x[2] })), ...fee.map(x => ({ date: x[0], desc: x[1], amt: x[2] }))];
  const close = r2(open + sum(all));
  const t = (rows, s) => rows.reduce((a, r) => a + r[2], 0);
  const sgn = v => (v < 0 ? '-' : '') + M(v);
  const html = page(`<h1>Bank of Somewhere</h1><div>Your Adv Plus Banking</div><div>for November 1, 2026 to November 30, 2026</div><div class="muted">Account number: 0000 1111 2222</div>
<h2>Account summary</h2><table class="sum" style="width:55%">${tr(['Beginning balance on November 1, 2026', N('$' + M(open))])}${tr(['Deposits and other additions', N(M(t(dep)))])}${tr(['Withdrawals and other subtractions', N(sgn(t(wd)))])}${tr(['Checks', N(sgn(t(chk)))])}${tr(['Service fees', N('-12.00')])}${tr(['Ending balance on November 30, 2026', N('$' + M(close))])}</table>
<h2>Deposits and other additions</h2><table>${th(['Date', 'Description', N('Amount')])}${dep.map(r => tr([mdyy(r[0]), r[1], N(M(r[2]))])).join('')}${tr(['', '<b>Total deposits and other additions</b>', N('<b>$' + M(t(dep)) + '</b>')])}</table>
<h2>Withdrawals and other subtractions</h2><table>${th(['Date', 'Description', N('Amount')])}${wd.map(r => tr([mdyy(r[0]), r[1], N(sgn(r[2]))])).join('')}${tr(['', '<b>Total withdrawals and other subtractions</b>', N('<b>-$' + M(t(wd)) + '</b>')])}</table>
<h2>Checks</h2><table style="width:60%">${th(['Date', 'Check #', N('Amount')])}${chk.map(r => tr([mdyy(r[0]), r[1], N(sgn(r[2]))])).join('')}${tr(['', '<b>Total checks</b>', N('<b>-$' + M(t(chk)) + '</b>')])}</table>
<h2>Service fees</h2><table>${th(['Date', 'Transaction description', N('Amount')])}${fee.map(r => tr([mdyy(r[0]), r[1], N(sgn(r[2]))])).join('')}${tr(['', '<b>Total service fees</b>', N('<b>-$12.00</b>')])}</table>`);
  add('p02_us_boa_signed_sections', 'bank', html, all.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// ---------- P03 US Wells-style: check number col, deposits/credits, withdrawals/debits, ending daily balance (last row of day only)
{
  const open = 1842.67;
  const tx = [
    { date: '2026-12-01', ck: '', desc: 'Purchase authorized on 11/29 Safeway #1234 Oakland CA S386334 Card 9999', amt: -64.18 },
    { date: '2026-12-01', ck: '', desc: 'Online Transfer From Way2Save Savings xxxxxx1234 Ref #Ib0Ttxzz', amt: 300.00 },
    { date: '2026-12-03', ck: '2215', desc: 'Check', amt: -925.00 },
    { date: '2026-12-08', ck: '', desc: 'Gusto Pay 123456 Net Pay ACME LLC', amt: 1987.55 },
    { date: '2026-12-08', ck: '', desc: 'PG&amp;E Web Online 120726 0012345 Jane Doe', amt: -118.32 },
    { date: '2026-12-08', ck: '', desc: 'Venmo Payment 1023456789 Web ID: 3264681992', amt: -45.00 },
    { date: '2026-12-15', ck: '', desc: 'ATM Withdrawal authorized on 12/15 1200 Broadway Oakland CA 0005912 ATM ID 0317F Card 9999', amt: -80.00 },
    { date: '2026-12-22', ck: '2216', desc: 'Check', amt: -60.00 },
    { date: '2026-12-22', ck: '', desc: 'Gusto Pay 123456 Net Pay ACME LLC', amt: 1987.55 },
    { date: '2026-12-29', ck: '', desc: 'Monthly Service Fee', amt: -10.00 },
  ];
  let b = open; const rows = tx.map((t, i) => { b = r2(b + t.amt); const last = i === tx.length - 1 || tx[i + 1].date !== t.date; return tr([mdy(t.date), t.ck, t.desc, N(t.amt > 0 ? M(t.amt) : ''), N(t.amt < 0 ? M(t.amt) : ''), N(last ? M(b) : '')]); });
  const close = b;
  const html = page(`<h1>Wells-ish Fargo</h1><div>Everyday Checking</div><div>Statement period activity summary &nbsp; December 1, 2026 - December 31, 2026</div>
<table class="sum" style="width:50%">${tr(['Beginning balance on 12/1', N('$' + M(open))])}${tr(['Deposits/Additions', N(M(tx.filter(t => t.amt > 0).reduce((s, t) => s + t.amt, 0)))])}${tr(['Withdrawals/Subtractions', N('- ' + M(-tx.filter(t => t.amt < 0).reduce((s, t) => s + t.amt, 0)))])}${tr(['Ending balance on 12/31', N('$' + M(close))])}</table>
<h2>Transaction history</h2><table>${th(['Date', 'Check<br>Number', 'Description', N('Deposits/<br>Credits'), N('Withdrawals/<br>Debits'), N('Ending daily<br>balance')])}${rows.join('')}${tr(['', '', '<b>Ending balance on 12/31</b>', '', '', N('<b>' + M(close) + '</b>')])}${tr(['', '', '<b>Totals</b>', N('<b>$' + M(tx.filter(t => t.amt > 0).reduce((s, t) => s + t.amt, 0)) + '</b>'), N('<b>$' + M(-tx.filter(t => t.amt < 0).reduce((s, t) => s + t.amt, 0)) + '</b>'), ''])}</table>`, '.n{min-width:60px}');
  add('p03_us_wells_daily_balance', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P04 US Capital One-style card: trans/post dates, signed $ amounts, interest section
{
  const prev = 1234.56;
  const tx = [
    { date: '2026-11-07', post: 'Nov 8', desc: 'CAPITAL ONE MOBILE PYMT AuthDate 07-Nov', amt: 500.00, pay: true },
    { date: '2026-11-03', post: 'Nov 4', desc: 'WHOLEFDS HAR 10155 CAMBRIDGE MA', amt: -82.14 },
    { date: '2026-11-09', post: 'Nov 10', desc: 'UBER *TRIP HELP.UBER.COMCA', amt: -23.70 },
    { date: '2026-11-15', post: 'Nov 16', desc: 'SPOTIFY USA 877-7781234 NY', amt: -11.99 },
    { date: '2026-11-21', post: 'Nov 23', desc: 'TARGET 00012345 SOMERVILLE MA', amt: -146.33 },
    { date: '2026-11-22', post: 'Nov 23', desc: 'TARGET 00012345 SOMERVILLE MA RETURN', amt: 19.99 },
  ];
  const interest = -18.42;
  const all = [...tx, { date: '2026-12-02', desc: 'INTEREST CHARGE:PURCHASES', amt: interest }];
  const newBal = r2(prev - sum(all));
  const pay = tx.filter(t => t.pay), cr = tx.filter(t => !t.pay && t.amt > 0), ch = tx.filter(t => t.amt < 0);
  const html = page(`<h1>Capital Two</h1><div>Platinum Card | Account ending in 4321</div><div>Nov 03, 2026 - Dec 02, 2026 | 30 days in Billing Cycle</div>
<table class="sum" style="width:100%">${tr(['Previous Balance', 'Payments', 'Other Credits', 'Transactions', 'Cash Advances', 'Fees Charged', 'Interest Charged', 'New Balance'])}${tr([N('$' + M(prev)), N('- $' + M(sum(pay))), N('- $' + M(sum(cr))), N('+ $' + M(-sum(ch))), N('+ $0.00'), N('+ $0.00'), N('+ $' + M(-interest)), N('= $' + M(newBal))])}</table>
<div>Payment Due Date: Dec 28, 2026 &nbsp; Minimum Payment Due: $35.00 &nbsp; Credit Limit: $5,000.00 &nbsp; Available Credit: $3,900.00</div>
<h2>Transactions</h2><table>${th(['Trans Date', 'Post Date', 'Description', N('Amount')])}
<tr><td colspan="4"><b>JANE DOE #4321: Payments, Credits and Adjustments</b></td></tr>${[...pay, ...cr].map(t => tr([mond(t.date), t.post, t.desc, N('- $' + M(t.amt))])).join('')}
<tr><td colspan="4"><b>JANE DOE #4321: Transactions</b></td></tr>${ch.map(t => tr([mond(t.date), t.post, t.desc, N('$' + M(t.amt))])).join('')}
${tr(['', '', '<b>Total Transactions for This Period</b>', N('<b>$' + M(-sum(ch)) + '</b>')])}</table>
<h2>Interest Charge Calculation</h2><table>${th(['Type of Balance', 'Annual Percentage Rate (APR)', N('Balance Subject to Interest Rate'), N('Interest Charge')])}${tr(['Purchases', '24.99% V', N('$1,109.21'), N('$18.42')])}</table>
<h2>Fees and Interest</h2><table>${th(['Trans Date', 'Post Date', 'Description', N('Amount')])}${tr(['', 'Dec 2', 'INTEREST CHARGE:PURCHASES', N('$18.42')])}${tr(['', '', '<b>Total Interest for This Period</b>', N('<b>$18.42</b>')])}</table>`);
  add('p04_us_capone_card', 'card', html, [...pay, ...cr, ...ch, all[all.length - 1]].map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P05 US Amex-style card: payments negative, credits negative, new charges positive with 2-line descriptions
{
  const prev = 2210.05;
  const pays = [{ date: '2026-11-12', desc: 'AUTOPAY PAYMENT RECEIVED - THANK YOU', amt: 2210.05 }];
  const credits = [{ date: '2026-11-19', desc: 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA', amt: 34.20 }];
  const charges = [
    { date: '2026-11-02', desc: 'BLUE BOTTLE COFFEE SAN FRANCISCO CA', sub: '+14155550100 RESTAURANT', amt: -6.75 },
    { date: '2026-11-05', desc: 'DELTA AIR LINES ATLANTA GA', sub: 'DELTA AIR LINES From: SFO To: JFK Ticket Number: 00612345678901', amt: -412.60 },
    { date: '2026-11-14', desc: 'WHOLE FOODS MARKET SAN FRANCISCO CA', sub: 'GROCERY STORES', amt: -128.77 },
    { date: '2026-11-25', desc: 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA', sub: 'MERCHANDISE', amt: -59.98 },
    { date: '2026-11-28', desc: 'LYFT *RIDE SUN 8PM SAN FRANCISCO CA', sub: 'TAXI SERVICES', amt: -18.31 },
  ];
  const all = [...pays, ...credits, ...charges];
  const nb = r2(prev - sum(all));
  const html = page(`<h1>Blue Cash Everyday-like Card</h1><div>Prepared for JANE DOE &nbsp; Account Ending 1-01005</div><div>Closing Date 12/01/26</div>
<table class="sum" style="width:55%">${tr(['Previous Balance', N('$' + M(prev))])}${tr(['Payments/Credits', N('-$' + M(sum([...pays, ...credits]))) ])}${tr(['New Charges', N('+$' + M(-sum(charges)))])}${tr(['Fees', N('+$0.00')])}${tr(['Interest Charged', N('+$0.00')])}${tr(['<b>New Balance</b>', N('<b>$' + M(nb) + '</b>')])}${tr(['Minimum Payment Due', N('$40.00')])}${tr(['Payment Due Date', N('12/26/26')])}</table>
<h2>Payments and Credits</h2><h2>Summary</h2><table style="width:60%">${tr(['', N('Total')])}${tr(['Payments', N('-$' + M(sum(pays)))])}${tr(['Credits', N('-$' + M(sum(credits)))])}${tr(['Total Payments and Credits', N('-$' + M(sum([...pays, ...credits])))])}</table>
<h2>Detail</h2><div class="small">*Indicates posting date</div>
<table>${th(['Payments', 'Card Number', N('Amount')])}${pays.map(t => tr([mdyy(t.date) + '*', t.desc, N('-$' + M(t.amt))])).join('')}</table>
<table>${th(['Credits', '', N('Amount')])}${credits.map(t => tr([mdyy(t.date), t.desc, N('-$' + M(t.amt))])).join('')}</table>
<h2>New Charges</h2><h2>Detail</h2><table>${th(['Date', 'Description', N('Amount')])}${charges.map(t => tr([mdyy(t.date), t.desc + '<br>' + t.sub, N('$' + M(t.amt))])).join('')}${tr(['', '<b>Total New Charges</b>', N('<b>$' + M(-sum(charges)) + '</b>')])}</table>`);
  add('p05_us_amex_card', 'card', html, all.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P06 UK Barclays-style current account: start balance row, money out/in/balance, overdrawn negative
{
  const open = 412.30;
  const tx = [
    { date: '2026-11-02', desc: 'Card Payment to TESCO STORES 3297 On 31 Oct', amt: -54.12 },
    { date: '2026-11-03', desc: 'Direct Debit to COUNCIL TAX Ref: 6123456', amt: -168.00 },
    { date: '2026-11-05', desc: 'Card Payment to TFL TRAVEL CH On 04 Nov', amt: -8.10 },
    { date: '2026-11-07', desc: 'Direct Debit to OCTOPUS ENERGY Ref: A-1B2C3D4E', amt: -212.45 },
    { date: '2026-11-10', desc: 'Standing Order to J SMITH Ref: RENT NOV', amt: -650.00 },
    { date: '2026-11-25', desc: 'Bank Giro Credit Ref: ACME LTD SALARY', amt: 2105.66 },
    { date: '2026-11-28', desc: 'Bill Payment to BARCLAYCARD Ref: 4929******1234', amt: -300.00 },
  ];
  const rows = withBal(open, tx);
  const close = rows[rows.length - 1].bal;
  const sb = v => (v < 0 ? '-' : '') + '£' + M(v);
  const html = page(`<h1>Barclays-like Bank UK PLC</h1><div>Sort Code 20-00-00 &nbsp; Account No 12345678</div><div>1 Nov - 30 Nov 2026</div>
<table class="sum" style="width:50%">${tr(['Start balance', N('£' + M(open))])}${tr(['Money in', N('£' + M(sum(tx.filter(t => t.amt > 0))))])}${tr(['Money out', N('£' + M(-sum(tx.filter(t => t.amt < 0))))])}${tr(['End balance', N(sb(close))])}</table>
<h2>Your transactions</h2><table>${th(['Date', 'Description', N('Money out £'), N('Money in £'), N('Balance £')])}${tr(['1 Nov', 'Start balance', '', '', N(M(open))])}${rows.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N((t.bal < 0 ? '-' : '') + M(t.bal))])).join('')}${tr(['30 Nov', 'End balance', '', '', N((close < 0 ? '-' : '') + M(close))])}</table>`);
  add('p06_uk_barclays_overdrawn', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P07 UK HSBC-style: date on first row of day, balance on last row of day, D suffix overdrawn, two pages with c/f b/f
{
  const open = 120.50;
  const tx = [
    { date: '2026-10-03', type: 'DD', desc: 'THAMES WATER', amt: -38.00 },
    { date: '2026-10-03', type: 'VIS', desc: 'SAINSBURYS S/MKTS LONDON', amt: -61.27 },
    { date: '2026-10-03', type: ')))', desc: 'PRET A MANGER', amt: -4.95 },
    { date: '2026-10-06', type: 'BP', desc: 'MR J BLOGGS RENT SHARE', amt: -250.00 },
    { date: '2026-10-09', type: 'CR', desc: 'HMRC TAX REFUND', amt: 412.00 },
    { date: '2026-10-09', type: 'VIS', desc: 'AMAZON.CO.UK AMAZON.CO.UK', amt: -19.99 },
    { date: '2026-10-14', type: 'ATM', desc: 'CASH HSBC OCT14 HIGH ST', amt: -40.00 },
    { date: '2026-10-20', type: 'DD', desc: 'VODAFONE LTD', amt: -27.50 },
    { date: '2026-10-20', type: 'DD', desc: 'NETFLIX.COM', amt: -10.99 },
    { date: '2026-10-28', type: 'CR', desc: 'ACME UK LTD SALARY', amt: 1890.25 },
    { date: '2026-10-29', type: 'SO', desc: 'SAVINGS ACCOUNT', amt: -200.00 },
  ];
  let b = open; const rowsHtml = []; tx.forEach((t, i) => { b = r2(b + t.amt); t.bal = b; });
  const bal = v => M(v) + (v < 0 ? 'D' : '');
  const fmtRows = (list, startIdx) => list.map((t, j) => { const i = startIdx + j; const firstOfDay = i === 0 || tx[i - 1].date !== t.date; const lastOfDay = i === tx.length - 1 || tx[i + 1].date !== t.date; return tr([firstOfDay ? dmon(t.date) + ' 26' : '', t.type, t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(lastOfDay ? bal(t.bal) : '')]); }).join('');
  const cut = 6; const cfBal = tx[cut - 1].bal; const close = tx[tx.length - 1].bal;
  const hdr = th(['Date', 'Pay m', 'Details', N('Paid out'), N('Paid in'), N('Balance')]);
  const html = page(`<h1>HSBC-like UK</h1><div>Your Statement &nbsp; 1 October to 31 October 2026</div><div>Sort Code 40-00-00 Account Number 11223344</div>
<table class="sum" style="width:50%">${tr(['Opening Balance', N(bal(open))])}${tr(['Payments In', N(M(sum(tx.filter(t => t.amt > 0))))])}${tr(['Payments Out', N(M(-sum(tx.filter(t => t.amt < 0))))])}${tr(['Closing Balance', N(bal(close))])}</table>
<h2>Your Bank Account details</h2><table>${hdr}${tr(['01 Oct 26', '', 'BALANCE BROUGHT FORWARD', '', '', N(bal(open))])}${fmtRows(tx.slice(0, cut), 0)}${tr(['', '', 'BALANCE CARRIED FORWARD', '', '', N(bal(cfBal))])}</table>
<div class="pb"></div><h1>HSBC-like UK</h1><div>Your Statement &nbsp; 1 October to 31 October 2026</div><h2>Your Bank Account details</h2><table>${hdr}${tr(['', '', 'BALANCE BROUGHT FORWARD', '', '', N(bal(cfBal))])}${fmtRows(tx.slice(cut), cut)}${tr(['31 Oct 26', '', 'BALANCE CARRIED FORWARD', '', '', N(bal(close))])}</table>`);
  add('p07_uk_hsbc_bf_cf_D', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P08 UK credit card: payments CR, previous/new balance, dd Mon
{
  const prev = 845.20;
  const tx = [
    { date: '2026-11-04', desc: 'PAYMENT RECEIVED - THANK YOU', amt: 845.20, cr: true },
    { date: '2026-11-02', desc: 'ASDA SUPERSTORE LEEDS', amt: -73.40 },
    { date: '2026-11-08', desc: 'TRAINLINE.COM LONDON', amt: -46.90 },
    { date: '2026-11-12', desc: 'JOHN LEWIS REFUND', amt: 25.00, cr: true },
    { date: '2026-11-15', desc: 'DELIVEROO LONDON', amt: -22.35 },
    { date: '2026-11-21', desc: 'SHELL KIRKSTALL LEEDS', amt: -61.02 },
  ];
  const nb = r2(prev - sum(tx));
  const html = page(`<h1>Barclaycard-like Platinum</h1><div>Statement date 26 Nov 2026 &nbsp; Account number 4929 **** **** 1234</div><div>Statement period 27 Oct 2026 - 26 Nov 2026</div>
<table class="sum" style="width:55%">${tr(['Previous balance', N('£' + M(prev))])}${tr(['Payments and credits', N('£' + M(sum(tx.filter(t => t.cr))) + ' CR')])}${tr(['New spending', N('£' + M(-sum(tx.filter(t => !t.cr))))])}${tr(['New balance', N('£' + M(nb))])}${tr(['Minimum payment', N('£25.00')])}${tr(['Credit limit', N('£3,500.00')])}</table>
<h2>Your transactions</h2><table>${th(['Date', 'Description', N('Amount')])}${tx.map(t => tr([dmon(t.date), t.desc, N(M(t.amt) + (t.cr ? ' CR' : ''))])).join('')}</table>`);
  add('p08_uk_card_cr_payments', 'card', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P09 CA RBC-style chequing crossing New Year
{
  const open = 2318.04;
  const tx = [
    { date: '2026-12-16', desc: 'Interac purchase - 1234 LOBLAWS 1080', amt: -92.17 },
    { date: '2026-12-19', desc: 'Payroll Deposit ACME CANADA INC', amt: 2140.80 },
    { date: '2026-12-22', desc: 'Online Banking payment - 5678 HYDRO ONE', amt: -144.60 },
    { date: '2026-12-29', desc: 'e-Transfer sent J SMITH', amt: -250.00 },
    { date: '2027-01-02', desc: 'Contactless Interac purchase - 4471 TIM HORTONS #2218', amt: -6.45 },
    { date: '2027-01-05', desc: 'Monthly fee', amt: -16.95 },
    { date: '2027-01-09', desc: 'e-Transfer received ALEX TREMBLAY', amt: 75.00 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const html = page(`<h1>Royal-ish Bank</h1><div>Your RBC-like personal banking account statement</div><div>From December 15, 2026 to January 14, 2027</div>
<table class="sum" style="width:55%">${tr(['Your opening balance on December 15, 2026', N('$' + M(open))])}${tr(['Total deposits into your account', N('+ ' + M(sum(tx.filter(t => t.amt > 0))))])}${tr(['Total withdrawals from your account', N('- ' + M(-sum(tx.filter(t => t.amt < 0))))])}${tr(['Your closing balance on January 14, 2027', N('= $' + M(close))])}</table>
<h2>Details of your account activity</h2><table>${th(['Date', 'Description', N('Withdrawals ($)'), N('Deposits ($)'), N('Balance ($)')])}${tr(['15 Dec', 'Opening Balance', '', '', N(M(open))])}${rows.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(M(t.bal))])).join('')}${tr(['14 Jan', 'Closing Balance', '', '', N(M(close))])}</table>`);
  add('p09_ca_rbc_newyear', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P10 CA CIBC-style Visa: trans/post date, spend category column, payments negative
{
  const prev = 615.33;
  const tx = [
    { date: '2026-11-24', post: 'Nov 25', desc: 'PAYMENT THANK YOU/PAIEMENT MERCI', cat: '', amt: 615.33 },
    { date: '2026-11-20', post: 'Nov 22', desc: 'METRO 512 TORONTO ON', cat: 'Retail and Grocery', amt: -88.12 },
    { date: '2026-11-28', post: 'Nov 29', desc: 'PETRO-CANADA 0123 TORONTO ON', cat: 'Transportation', amt: -54.00 },
    { date: '2026-12-03', post: 'Dec 4', desc: 'NETFLIX.COM 866-579-7172 ON', cat: 'Personal and Household Expenses', amt: -18.99 },
    { date: '2026-12-09', post: 'Dec 10', desc: 'CANADIAN TIRE #123 TORONTO ON', cat: 'Home and Office Improvement', amt: -212.48 },
    { date: '2026-12-11', post: 'Dec 12', desc: 'CANADIAN TIRE #123 TORONTO ON', cat: 'Home and Office Improvement', amt: 40.00 },
  ];
  const nb = r2(prev - sum(tx));
  const html = page(`<h1>CIBC-like Dividend Visa Card</h1><div>Statement Date December 18, 2026 &nbsp; Statement period November 19 to December 18, 2026</div>
<table class="sum" style="width:55%">${tr(['Previous balance', N('$' + M(prev))])}${tr(['Payments', N('-' + M(615.33))])}${tr(['Other credits', N('-40.00')])}${tr(['Purchases', N(M(-sum(tx.filter(t => t.amt < 0))))])}${tr(['Interest', N('0.00')])}${tr(['Total balance', N('$' + M(nb))])}${tr(['Minimum payment', N('$10.00')])}${tr(['Credit limit', N('$4,000.00')])}</table>
<h2>Your payments</h2><table>${th(['Trans date', 'Post date', 'Description', N('Amount($)')])}${tr([mond(tx[0].date), tx[0].post, tx[0].desc, N('-' + M(tx[0].amt))])}${tr(['', '', '<b>Total payments</b>', N('<b>-$615.33</b>')])}</table>
<h2>Your new charges and credits</h2><table>${th(['Trans date', 'Post date', 'Description', 'Spend Categories', N('Amount($)')])}${tx.slice(1).map(t => tr([mond(t.date), t.post, t.desc, t.cat, N((t.amt > 0 ? '-' : '') + M(t.amt))])).join('')}${tr(['', '', '<b>Total for 4500 XXXX XXXX 1234</b>', '', N('<b>$' + M(-sum(tx.slice(1))) + '</b>')])}</table>`);
  add('p10_ca_cibc_card_category', 'card', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P11 AU CBA-style: Debit/Credit/Balance with CR/DR suffix balances, opening/closing rows
{
  const open = 154.20;
  const tx = [
    { date: '2026-12-01', desc: 'Direct Debit 123456 AGL SALES PTY LTD', amt: -189.55 },
    { date: '2026-12-03', desc: 'Card xx1234 Woolworths 1234 Sydney AU', amt: -64.80 },
    { date: '2026-12-05', desc: 'Salary ACME PTY LTD Ref 77781', amt: 2410.00 },
    { date: '2026-12-11', desc: 'Transfer to xx5566 CommBank app Rent', amt: -1100.00 },
    { date: '2026-12-18', desc: 'Card xx1234 Opal Transport Sydney', amt: -50.00 },
    { date: '2026-12-24', desc: 'Fast Transfer From J Citizen dinner', amt: 42.50 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const crdr = v => '$' + M(v) + (v < 0 ? ' DR' : ' CR');
  const html = page(`<h1>CommonBank-like Australia</h1><div>Smart Access &nbsp; BSB 062-000 Account 1234 5678</div><div>Statement Period 1 Dec 2026 - 31 Dec 2026</div>
<table class="sum" style="width:100%">${tr(['Opening balance', '-', 'Total debits', '+', 'Total credits', '=', 'Closing balance'])}${tr([crdr(open), '', '$' + M(-sum(tx.filter(t => t.amt < 0))), '', '$' + M(sum(tx.filter(t => t.amt > 0))), '', crdr(close)])}</table>
<h2>Transactions</h2><table>${th(['Date', 'Transaction', N('Debit'), N('Credit'), N('Balance')])}${tr(['01 Dec 2026', 'OPENING BALANCE', '', '', N(crdr(open))])}${rows.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(crdr(t.bal))])).join('')}${tr(['31 Dec', 'CLOSING BALANCE', '', '', N(crdr(close))])}</table>`);
  add('p11_au_cba_crdr', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P12 IN HDFC-style: narration wraps, chq/ref, value date, lakh grouping, summary at end
{
  const open = 145230.55;
  const tx = [
    { date: '2026-11-02', desc: 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-630612345678-PAYMENT FROM PHONE', ref: '0000630612345678', amt: -486.00 },
    { date: '2026-11-03', desc: 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-SALARY NOV 2026', ref: 'HDFCN26307123456', amt: 185000.00 },
    { date: '2026-11-05', desc: 'ATW-512345XXXXXX1234-S1ANMU01-MUMBAI', ref: '0000000004412', amt: -10000.00 },
    { date: '2026-11-10', desc: 'ACH D- TP ACH ICICIPRULIFE-1234567', ref: '0000001234567', amt: -12500.00 },
    { date: '2026-11-14', desc: 'IMPS-631812345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', ref: '0000631812345678', amt: -35000.00 },
    { date: '2026-11-22', desc: 'CREDIT INTEREST CAPITALISED', ref: '000000000000000', amt: 1204.00 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const L = v => M(v, { lakh: true });
  const html = page(`<h1>HDFC-like BANK LTD</h1><div>Statement of account &nbsp; From : 01/11/2026 To : 30/11/2026</div><div>Account No : 50100012345678 &nbsp; IFSC : HDFC0000001</div>
<table>${th(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', N('Withdrawal Amt.'), N('Deposit Amt.'), N('Closing Balance')])}${rows.map(t => tr([ddmmyy(t.date), `<div style="width:190px;word-break:break-all">${t.desc}</div>`, t.ref, ddmmyy(t.date), N(t.amt < 0 ? L(t.amt) : ''), N(t.amt > 0 ? L(t.amt) : ''), N(L(t.bal))])).join('')}</table>
<h2>STATEMENT SUMMARY :-</h2><table>${tr(['Opening Balance', 'Dr Count', 'Cr Count', 'Debits', 'Credits', 'Closing Bal'])}${tr([L(open), '4', '2', L(-sum(tx.filter(t => t.amt < 0))), L(sum(tx.filter(t => t.amt > 0))), L(close)])}</table>`);
  add('p12_in_hdfc_wrap_lakh', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P13 IN ICICI-style: S No., Value Date, Transaction Date, Cheque Number, Remarks, Withdrawal/Deposit/Balance (INR)
{
  const open = 52340.10;
  const tx = [
    { date: '2026-12-01', desc: 'UPI/634512345678/Zomato/zomato.pay@icici/Payment', amt: -612.40 },
    { date: '2026-12-04', desc: 'BIL/ONL/002245678/Airtel Postpaid', amt: -1179.00 },
    { date: '2026-12-07', desc: 'NEFT-SBIN0001234-PRIYA PATEL-GIFT', amt: 5000.00 },
    { date: '2026-12-15', desc: 'MMT/IMPS/634912345678/Rent Dec/AMIT KUMAR', amt: -18000.00 },
    { date: '2026-12-20', desc: 'ATM/CASH/S1CN1234/MUMBAI', amt: -2000.00 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const L = v => M(v, { lakh: true });
  const html = page(`<h1>ICICI-like Bank</h1><div>Detailed Statement &nbsp; Transaction Date from 01/12/2026 to 31/12/2026</div><div>Account Number 000401234567 (INR)</div><div>Opening Balance : INR ${L(open)} &nbsp; Closing Balance : INR ${L(close)}</div>
<table>${th(['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', N('Withdrawal Amount (INR )'), N('Deposit Amount (INR )'), N('Balance (INR )')])}${rows.map((t, i) => tr([String(i + 1), ddmmyyyy(t.date), ddmmyyyy(t.date), '-', t.desc, N(t.amt < 0 ? L(t.amt) : '0.00'), N(t.amt > 0 ? L(t.amt) : '0.00'), N(L(t.bal))])).join('')}</table>`);
  add('p13_in_icici_zero_cols', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P14 US credit union: single amount col with trailing minus, balance, share savings sub-account only
{
  const open = 812.66;
  const tx = [
    { date: '2026-11-01', desc: 'ACH DEBIT GEICO INS PREM', amt: -142.30 },
    { date: '2026-11-04', desc: 'POS PURCHASE KROGER #0441 COLUMBUS OH', amt: -73.19 },
    { date: '2026-11-07', desc: 'ACH CREDIT STATE OF OHIO PAYROLL', amt: 1622.45 },
    { date: '2026-11-12', desc: 'SHARE DRAFT 000318', amt: -400.00 },
    { date: '2026-11-15', desc: 'TRANSFER TO SHARE 0001', amt: -100.00 },
    { date: '2026-11-30', desc: 'DIVIDEND', amt: 0.41 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const tm = v => M(v) + (v < 0 ? '-' : '');
  const html = page(`<h1>Buckeye-ish Federal Credit Union</h1><div>Statement Period: 11/01/2026 - 11/30/2026</div><div>Member Number: 00012345</div>
<h2>Share Draft Checking 0009</h2><table>${th(['Date', 'Transaction Description', N('Amount'), N('Balance')])}${tr(['11/01', 'Previous Balance', '', N(M(open))])}${rows.map(t => tr([mdy(t.date), t.desc, N(tm(t.amt)), N(M(t.bal))])).join('')}${tr(['11/30', 'New Balance', '', N(M(close))])}</table>
<div>Dividends paid year to date 4.92 &nbsp; Annual Percentage Yield Earned 0.05%</div>`);
  add('p14_us_cu_trailing_minus', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P15 US online printout, newest first, signed amounts, no opening/closing printed
{
  const tx = [
    { date: '2026-12-01', desc: 'DEBIT CARD PURCHASE STARBUCKS 800-782-7282', amt: -5.45 },
    { date: '2026-12-02', desc: 'ONLINE TRANSFER FROM SAVINGS', amt: 250.00 },
    { date: '2026-12-04', desc: 'DEBIT CARD PURCHASE COSTCO WHSE #0123', amt: -187.20 },
    { date: '2026-12-06', desc: 'ACH WITHDRAWAL VERIZON WIRELESS', amt: -85.00 },
    { date: '2026-12-09', desc: 'DIRECT DEPOSIT ACME INC PAYROLL', amt: 1980.11 },
    { date: '2026-12-10', desc: 'CHECK 1180', amt: -120.00 },
  ];
  const open = 640.00; const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const s = v => (v < 0 ? '-$' : '$') + M(v);
  const html = page(`<h1>Account Activity</h1><div>Everyday Checking ...5521 &nbsp; Printed 12/11/2026</div><div>Showing transactions from 12/01/2026 to 12/10/2026</div>
<table>${th(['Date', 'Description', 'Type', N('Amount'), N('Balance')])}${[...rows].reverse().map(t => tr([mdyy(t.date).replace(/\/(\d\d)$/, '/20$1'), t.desc, t.amt < 0 ? 'Debit' : 'Credit', N(s(t.amt)), N(s(t.bal))])).join('')}</table>`);
  add('p15_us_online_newest_first', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })), { open, close });
}

// ---------- P16 UK card that ends in credit (CR) balance
{
  const prev = 120.00;
  const tx = [
    { date: '2026-12-02', desc: 'BOOTS 1123 MANCHESTER', amt: -18.50 },
    { date: '2026-12-05', desc: 'DIRECT DEBIT PAYMENT - THANK YOU', amt: 120.00, cr: true },
    { date: '2026-12-09', desc: 'CURRYS ONLINE REFUND', amt: 349.00, cr: true },
    { date: '2026-12-12', desc: 'GREGGS MANCHESTER', amt: -6.20 },
  ];
  const nb = r2(prev - sum(tx)); // negative = in credit
  const html = page(`<h1>Northern-ish Credit Card</h1><div>Statement period 20 Nov 2026 to 19 Dec 2026</div>
<table class="sum" style="width:55%">${tr(['Previous balance', N('£' + M(prev))])}${tr(['New balance', N('£' + M(nb) + (nb < 0 ? ' CR' : ''))])}${tr(['Minimum payment', N('£0.00')])}${tr(['Credit limit', N('£1,200.00')])}</table>
<table>${th(['Date', 'Description', N('Amount')])}${tx.map(t => tr([dmon(t.date), t.desc, N('£' + M(t.amt) + (t.cr ? ' CR' : ''))])).join('')}</table>`);
  add('p16_uk_card_credit_balance', 'card', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P17 US card all positive: payments section + purchases section, refund in credits (documented weak spot)
{
  const prev = 980.00;
  const pc = [{ date: '2026-11-10', desc: 'PAYMENT RECEIVED - THANK YOU', amt: 980.00 }, { date: '2026-11-18', desc: 'BEST BUY 00012 RETURN', amt: 64.99 }];
  const pur = [{ date: '2026-11-05', desc: 'KROGER #441', amt: -54.20 }, { date: '2026-11-12', desc: 'SHELL OIL 5744', amt: -41.00 }, { date: '2026-11-20', desc: 'BEST BUY 00012', amt: -64.99 }, { date: '2026-11-26', desc: 'HOME DEPOT #2211', amt: -132.18 }];
  const all = [...pc, ...pur]; const nb = r2(prev - sum(all));
  const html = page(`<h1>Discover-ish Card</h1><div>Open to Close Date: 11/03/2026 - 12/02/2026</div>
<table class="sum" style="width:55%">${tr(['Previous Balance', N('$' + M(prev))])}${tr(['Payments and Credits', N('$' + M(sum(pc)))])}${tr(['Purchases', N('$' + M(-sum(pur)))])}${tr(['New Balance', N('$' + M(nb))])}${tr(['Minimum Payment Due', N('$35.00')])}</table>
<h2>Payments and Credits</h2><table>${th(['Trans. date', 'Description', N('Amount')])}${pc.map(t => tr([mond(t.date), t.desc, N('$' + M(t.amt))])).join('')}</table>
<h2>Purchases</h2><table>${th(['Trans. date', 'Description', N('Amount')])}${pur.map(t => tr([mond(t.date), t.desc, N('$' + M(t.amt))])).join('')}</table>`);
  add('p17_us_card_all_positive_refund', 'card', html, all.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P18 US Citi-style checking: debits/credits/balance, multiple accounts? no: single, with Pending section to skip
{
  const open = 4312.00;
  const tx = [
    { date: '2026-11-02', desc: 'ACH DEBIT AMERICAN EXPRESS ACH PMT', amt: -812.44 },
    { date: '2026-11-05', desc: 'DEBIT CARD PURCHASE CVS/PHARMACY #02214', amt: -21.07 },
    { date: '2026-11-15', desc: 'ACH CREDIT ACME PAYROLL', amt: 3001.10 },
    { date: '2026-11-21', desc: 'WIRE TRANSFER OUT REF 20261121-0001 BENEFICIARY LANDLORD LLC', amt: -2400.00 },
    { date: '2026-11-28', desc: 'INTEREST', amt: 0.88 },
  ];
  const rows = withBal(open, tx); const close = rows[rows.length - 1].bal;
  const html = page(`<h1>Citi-ish Bank</h1><div>Statement Period Nov 1 - Nov 30, 2026</div>
<table class="sum" style="width:55%">${tr(['Beginning Balance', N('$' + M(open))])}${tr(['Ending Balance', N('$' + M(close))])}</table>
<h2>Checking Activity</h2><table>${th(['Date', 'Description', N('Debits'), N('Credits'), N('Balance')])}${tr(['11/01', 'Beginning Balance', '', '', N(M(open))])}${rows.map(t => tr([mdy(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(M(t.bal))])).join('')}${tr(['', 'Total Debits/Credits', N(M(-sum(tx.filter(t => t.amt < 0)))), N(M(sum(tx.filter(t => t.amt > 0)))), ''])}</table>
<h2>Pending Transactions</h2><div class="small">Pending transactions are not yet posted and are not included in your balance.</div><table>${th(['Date', 'Description', N('Debits'), N('Credits')])}${tr(['11/30', 'DEBIT CARD PURCHASE UBER EATS', N('31.20'), ''])}</table>`);
  add('p18_us_citi_pending', 'bank', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P19 AU Westpac-ish credit card: debit/credit columns on card, no running balance
{
  const prev = 1530.00;
  const tx = [
    { date: '2026-12-03', desc: 'COLES 0412 MELBOURNE', amt: -112.40 },
    { date: '2026-12-08', desc: 'PAYMENT - THANK YOU', amt: 1530.00 },
    { date: '2026-12-10', desc: 'QANTAS AIRWAYS MASCOT', amt: -642.00 },
    { date: '2026-12-14', desc: 'BUNNINGS 3021 HAWTHORN', amt: -88.35 },
    { date: '2026-12-20', desc: 'QANTAS AIRWAYS MASCOT REFUND', amt: 120.00 },
  ];
  const nb = r2(prev - sum(tx));
  const html = page(`<h1>Westpac-ish Altitude Card</h1><div>Statement period 01/12/2026 - 31/12/2026</div>
<table class="sum" style="width:55%">${tr(['Opening balance', N('$' + M(prev))])}${tr(['Closing balance', N('$' + M(nb))])}${tr(['Credit limit', N('$10,000.00')])}${tr(['Minimum payment', N('$' + M(nb * 0.02))])}</table>
<table>${th(['Date', 'Transaction details', N('Debits'), N('Credits')])}${tx.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : '')])).join('')}</table>`);
  add('p19_au_card_debit_credit_cols', 'card', html, tx.map(t => ({ date: t.date, amt: t.amt })));
}

// ---------- P20 US checking: two equal-and-opposite amounts in sections with an unrecognised section title (sign trap)
{
  const open = 1000.00;
  const dep = [{ date: '2026-11-03', desc: 'DEPOSIT', amt: 500.00 }, { date: '2026-11-10', desc: 'ZELLE FROM M JONES', amt: 75.00 }];
  const ach = [{ date: '2026-11-05', desc: 'XCEL ENERGY ONLINE PMT', amt: -75.00 }, { date: '2026-11-20', desc: 'ALLY AUTO LOAN PMT', amt: -310.25 }];
  const all = [...dep, ...ach]; const close = r2(open + sum(all));
  const html = page(`<h1>Midwest-ish Bank</h1><div>Statement Period 11/01/2026 through 11/30/2026</div>
<table class="sum" style="width:55%">${tr(['Beginning Balance', N(M(open))])}${tr(['Ending Balance', N(M(close))])}</table>
<h2>Deposits</h2><table>${th(['Date', 'Description', N('Amount')])}${dep.map(t => tr([mdy(t.date), t.desc, N(M(t.amt))])).join('')}</table>
<h2>Electronic Payments</h2><table>${th(['Date', 'Description', N('Amount')])}${ach.map(t => tr([mdy(t.date), t.desc, N(M(t.amt))])).join('')}</table>`);
  add('p20_us_unrecognised_section_title', 'bank', html, all.map(t => ({ date: t.date, amt: t.amt })));
}

export default P;
if (process.argv[1] && process.argv[1].endsWith('gen.mjs')) {
  for (const p of P) { build(p.name, p.html, { kind: p.kind, txns: p.txns, open: p.open, close: p.close }); console.log('built', p.name); }
}
