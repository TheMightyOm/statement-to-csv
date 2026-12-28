// cert41 probe statements: each builds an HTML statement (printed to PDF by run.mjs) plus the expected rows.
// Expected amounts use the bank convention: money into the account positive. For cards, charges are
// negative and payments/credits positive ("Card charges as negative amounts"); p = sign as printed.
const r2 = v => Math.round(v * 100) / 100;
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const d$ = v => '$' + m(v);
const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const CSS = `@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#000}
table{border-collapse:collapse;width:100%;margin:4px 0}td,th{padding:2px 4px;text-align:left;vertical-align:top}th{font-weight:bold;border-bottom:1px solid #000}
.r{text-align:right}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}h2{font-size:10pt;margin:10px 0 3px}h1{font-size:13pt;margin:0 0 4px}
.box{border:1px solid #000;padding:5px;margin:6px 0}.sm{font-size:7pt}.two{display:flex;gap:20px}.two>div{flex:1}.kv td{padding:1px 4px}`;
const doc = pages => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.map(p => `<div class="pg">${p}</div>`).join('')}</body></html>`;
// table: cols = [{h, w, r}], rows = array of arrays
const T = (cols, rows) => `<table><colgroup>${cols.map(c => `<col style="width:${c.w || 'auto'}">`).join('')}</colgroup><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i] && cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const KV = pairs => `<table class="kv">${pairs.map(([k, v]) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`).join('')}</table>`;

export const statements = [];
const add = s => statements.push(s);

// 1. US checking, Chase-style sections with positive amounts, checks paid with ^ and * marks, daily balance grid.
{
  const open = 4210.33;
  const dep = [['11/02', 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 2150], ['11/16', 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 2150], ['11/20', 'Remote Online Deposit 1', 212]];
  const chk = [['1041 ^', '11/05', 150], ['1042 *', '11/12', 235]];
  const atm = [['11/04', 'Card Purchase 11/03 Shell Oil 57442 Houston TX Card 1234', 45.12], ['11/07', 'Card Purchase 11/06 H-E-B #123 Austin TX Card 1234', 132.40], ['11/10', 'ATM Withdrawal 11/10 1200 Main St Austin TX Card 1234', 100], ['11/18', 'Recurring Card Purchase 11/17 Netflix.Com Netflix.Com CA Card 1234', 15.49], ['11/24', 'Card Purchase With Pin 11/24 Target T-1234 Austin TX Card 1234', 119.76]];
  const ele = [['11/09', 'Online Payment 1234567 To Lakeside Card Ending IN 9876 11/09', 500], ['11/15', 'Zelle Payment To Maria 18231234567', 236.20], ['11/25', 'Lone Star Mortgage Mtg Pymt PPD ID: 1741234567', 1200]];
  const fee = [['11/30', 'Monthly Service Fee', 15]];
  const sum = a => r2(a.reduce((s, x) => s + x[x.length - 1], 0));
  const close = r2(open + sum(dep) - sum(chk) - sum(atm) - sum(ele) - sum(fee));
  const exp = [...dep.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), ...chk.map(x => ({ date: '2026-' + x[1].replace('/', '-'), a: -x[2] })), ...atm.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: -x[2] })), ...ele.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: -x[2] })), ...fee.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: -x[2] }))];
  const html = doc([`<h1>Lakeside National Bank</h1><div>November 1, 2026 through November 30, 2026</div><div>Primary Account: 000000123456789</div>
<h2>CHECKING SUMMARY</h2>${T([{ h: '' , w: '50%'}, { h: 'INSTANCES', r: 1 }, { h: 'AMOUNT', r: 1 }], [['Beginning Balance', '', d$(open)], ['Deposits and Additions', '3', m(sum(dep))], ['Checks Paid', '2', '-' + m(sum(chk))], ['ATM &amp; Debit Card Withdrawals', '5', '-' + m(sum(atm))], ['Electronic Withdrawals', '3', '-' + m(sum(ele))], ['Fees', '1', '-' + m(sum(fee))], ['Ending Balance', '14', d$(close)]])}
<h2>DEPOSITS AND ADDITIONS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1, w: '90px' }], [...dep.map(x => [x[0], x[1], d$(x[2])]), ['', '<b>Total Deposits and Additions</b>', '<b>' + d$(sum(dep)) + '</b>']])}
<h2>CHECKS PAID</h2>${T([{ h: 'CHECK NO.', w: '70px' }, { h: 'DESCRIPTION' }, { h: 'DATE PAID', w: '70px' }, { h: 'AMOUNT', r: 1, w: '90px' }], [...chk.map(x => [x[0], '', x[1], d$(x[2])]), ['', '<b>Total Checks Paid</b>', '', '<b>' + d$(sum(chk)) + '</b>']])}
<div class="sm">^ An image of this check may be available for you to view on lakeside.example. * All of your recent checks may not be on this statement, either because they haven't cleared yet or they were listed on a previous statement.</div>
<h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1, w: '90px' }], [...atm.map(x => [x[0], x[1], d$(x[2])]), ['', '<b>Total ATM &amp; Debit Card Withdrawals</b>', '<b>' + d$(sum(atm)) + '</b>']])}`,
  `<h2>ELECTRONIC WITHDRAWALS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1, w: '90px' }], [...ele.map(x => [x[0], x[1], d$(x[2])]), ['', '<b>Total Electronic Withdrawals</b>', '<b>' + d$(sum(ele)) + '</b>']])}
<h2>FEES</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1, w: '90px' }], [...fee.map(x => [x[0], x[1], d$(x[2])]), ['', '<b>Total Fees</b>', '<b>' + d$(sum(fee)) + '</b>']])}
<h2>DAILY ENDING BALANCE</h2>${T([{ h: 'DATE' }, { h: 'AMOUNT', r: 1 }, { h: 'DATE' }, { h: 'AMOUNT', r: 1 }, { h: 'DATE' }, { h: 'AMOUNT', r: 1 }], [['11/02', '6,360.33', '11/09', '5,312.81', '11/18', '6,876.12'], ['11/04', '6,315.21', '11/10', '5,212.81', '11/20', '7,088.12'], ['11/05', '6,165.21', '11/12', '4,977.81', '11/24', '6,968.36'], ['11/07', '6,032.81', '11/15', '4,741.61', '11/25', '5,768.36']])}
<div class="sm">This Page Intentionally Left Blank. Member FDIC. Page 2 of 2</div>`]);
  add({ name: 'us-chase-sections-checks', kind: 'bank', html, exp, open, close });
}

// 2. US checking, Wells-style: single written-out date, ending daily balance, wrapped descriptions, two pages with repeated heading.
{
  const open = 2014.55;
  const rows = [
    ['11/2', '', 'Purchase authorized on 10/31 Safeway #1234 Seattle WA S386304567891234 Card 4321', -64.18, 0],
    ['11/2', '', 'Recurring Payment authorized on 11/01 Spotify USA 877-778-1161 NY S586305123456789 Card 4321', -11.99, 1],
    ['11/3', '', 'Acme Payroll Dir Dep 110326 xxxxx1234 Doe Jane Q', 1625, 1],
    ['11/6', '1043', 'Check', -300, 1],
    ['11/9', '', 'Online Transfer to Doe J Way2Save Savings xxxxxx5678 Ref #Ib0Abc123 on 11/09/26', -200, 1],
    ['11/12', '', 'Zelle to Smith Robert on 11/12 Ref # Pp0Ab12Cd3', -85, 0],
    ['11/12', '', 'Purchase authorized on 11/11 Amazon.com*Ab12C Amzn.com/bill WA S306315987654321 Card 4321', -42.37, 1],
    ['11/17', '', 'Acme Payroll Dir Dep 111726 xxxxx1234 Doe Jane Q', 1625, 0],
    ['11/17', '', 'ATM Withdrawal authorized on 11/17 1st Ave Seattle WA 0001234 ATM ID 0123A Card 4321', -100, 1],
    ['11/20', '', 'Puget Energy Bill Pay 112026 xxxxx9 Doe', -142.88, 1],
    ['11/24', '1044', 'Check', -1950, 1],
    ['11/30', '', 'Monthly Service Fee', -10, 1],
  ];
  let b = open; const cells = rows.map(x => { b = r2(b + x[3]); return [x[0], x[1], x[2], x[3] > 0 ? m(x[3]) : '', x[3] < 0 ? m(x[3]) : '', x[4] ? m(b) : '']; });
  const close = b, din = r2(rows.filter(x => x[3] > 0).reduce((s, x) => s + x[3], 0)), dout = r2(-rows.filter(x => x[3] < 0).reduce((s, x) => s + x[3], 0));
  const cols = [{ h: 'Date', w: '40px' }, { h: 'Check<br>Number', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Deposits/<br>Credits', r: 1 }, { h: 'Withdrawals/<br>Debits', r: 1 }, { h: 'Ending daily<br>balance', r: 1 }];
  const html = doc([`<div class="two"><div><h1>Everyday Checking</h1><div>November 30, 2026 &nbsp;■&nbsp; Page 1 of 2</div></div><div>Questions? Call 1-800-555-0100</div></div>
<div>Account number: 1234567890</div><h2>Activity summary</h2>${KV([['Beginning balance on 11/1', d$(open)], ['Deposits/Credits', m(din)], ['Withdrawals/Debits', '- ' + m(dout)], ['Ending balance on 11/30', d$(close)]])}
<h2>Transaction history</h2>${T(cols, cells.slice(0, 7))}`,
  `<div>November 30, 2026 &nbsp;■&nbsp; Page 2 of 2</div><h2>Transaction history (continued)</h2>${T(cols, [...cells.slice(7), ['', '', '<b>Ending balance on 11/30</b>', '', '', '<b>' + m(close) + '</b>'], ['', '', '<b>Totals</b>', '<b>' + d$(din) + '</b>', '<b>' + d$(dout) + '</b>', '']])}
<div class="sm">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>`]);
  add({ name: 'us-wells-ending-daily-2pages', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].split('/')[1].padStart(2, '0'), a: x[3] })), open, close });
}

// 3. UK current account: date once per day, Start balance, carried/brought forward across pages, overdraft limit.
{
  const open = 1250.40;
  const rows = [['3 Nov', 'Card payment to TESCO STORES 3021 On 02 Nov', -54.20, 0], ['', 'Direct debit to THAMES WATER Ref: 1234567', -38, 1], ['5 Nov', 'Received from J SMITH Ref: Rent share', 410, 1], ['7 Nov', 'Card payment to TFL TRAVEL CH On 06 Nov', -12.80, 0], ['', 'Contactless payment PRET A MANGER', -6.45, 1], ['10 Nov', 'Standing order to LANDLORD LTD Ref: Flat 2', -950, 1],
    ['14 Nov', 'Bill payment to BRITISH GAS Ref: 8812', -64, 1], ['25 Nov', 'Bank Giro Credit ACME LTD SALARY', 2000, 1], ['28 Nov', 'Direct debit to VODAFONE LTD', -24.50, 0], ['', 'Card payment to AMAZON* MK1AB2 On 27 Nov', -29.99, 1]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', x[3] ? m(b) : '', b]; });
  const cf = cells[5][5], close = b;
  const cols = [{ h: 'Date', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Money out £', r: 1 }, { h: 'Money in £', r: 1 }, { h: 'Balance £', r: 1 }];
  const tin = r2(rows.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0)), tout = r2(-rows.filter(x => x[2] < 0).reduce((s, x) => s + x[2], 0));
  const html = doc([`<h1>Northgate Bank PLC</h1><div>Current Account statement</div><div>1 November - 30 November 2026</div><div>Sort code 20-45-67 &nbsp; Account no. 41234567</div>
<h2>Your balances</h2>${KV([['Start balance', '£' + m(open)], ['Money in', '£' + m(tin)], ['Money out', '£' + m(tout)], ['End balance', '£' + m(close)]])}<div>Arranged overdraft limit £500.00</div>
<h2>Your transactions</h2>${T(cols, [['1 Nov', 'Start balance', '', '', m(open)], ...cells.slice(0, 6).map(c => c.slice(0, 5)), ['', 'Balance carried forward', '', '', m(cf)]])}<div class="sm">Continued overleaf. Page 1 of 2</div>`,
  `<h2>Your transactions (continued)</h2>${T(cols, [['', 'Balance brought forward', '', '', m(cf)], ...cells.slice(6).map(c => c.slice(0, 5)), ['30 Nov', 'End balance', '', '', m(close)]])}<div class="sm">Northgate Bank PLC is authorised by the Prudential Regulation Authority. Page 2 of 2</div>`]);
  const dates = ['03', '03', '05', '07', '07', '10', '14', '25', '28', '28'];
  add({ name: 'uk-current-bf-cf-dates-once', kind: 'bank', html, exp: rows.map((x, i) => ({ date: '2026-11-' + dates[i], a: x[2] })), open, close });
}

// 4. UK savings with "INTEREST 2.75% AER" row and a rate line in the header.
{
  const open = 8420;
  const rows = [['04 Nov 26', 'TFR FROM CURRENT A/C 40-11-22 61234567', 500], ['12 Nov 26', 'TFR TO CURRENT A/C 40-11-22 61234567', -1200], ['19 Nov 26', 'BP ONLINE SAVER DEPOSIT REF HOLIDAY', 250], ['30 Nov 26', 'INTEREST 2.75% AER', 17.42]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)]; });
  const close = b;
  const html = doc([`<h1>Kingsway Bank plc</h1><div>Flexible Saver</div><div>Your Statement 01 November to 30 November 2026</div><div>Sort Code 40-11-22 &nbsp; Account Number 71234567</div><div>Interest rate 2.75% AER (2.72% gross)</div>
<h2>Your Flexible Saver details</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Payment type and details', w: '300px' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }], [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', m(open)], ...cells, ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', m(close)]])}
<div class="sm">AER stands for Annual Equivalent Rate. Gross is the rate of interest without tax deducted.</div>`]);
  add({ name: 'uk-savings-interest-aer', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open, close });
}

// 5. US credit card, Chase-style: summary, min-payment warning with Savings line, rewards, APR table, YTD totals, subheadings.
{
  const prev = 1523.40;
  const rows = [['11/08', 'Payment Thank You-Mobile', 1200, 'PAYMENTS AND OTHER CREDITS'], ['11/14', 'AMAZON MKTPL*RT5Y2 RETURN Amzn.com/bill WA', 45.99], ['10/29', 'UBER *TRIP HELP.UBER.COM CA', -23.17, 'PURCHASE'], ['11/02', "TRADER JOE'S #123 SEATTLE WA", -86.40], ['11/05', 'SHELL OIL 57444 SEATTLE WA', -52.10], ['11/11', 'DELTA AIR 0062345678901 DELTA.COM GA', -412.60], ['11/19', 'STARBUCKS STORE 05123 SEATTLE WA', -6.85], ['11/23', 'COSTCO WHSE #0001 ISSAQUAH WA', -231.08], ['11/27', 'PURCHASE INTEREST CHARGE', -18.42, 'INTEREST CHARGED']];
  const newBal = r2(prev - rows.reduce((s, x) => s + x[2], 0));
  const body = []; for (const x of rows) { if (x[3]) body.push(['', `<b>${x[3]}</b>`, '']); body.push([x[0], x[1], (x[2] > 0 ? '-' : '') + m(x[2])]); if (x[3] === 'INTEREST CHARGED') {} }
  body.push(['', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '<b>$18.42</b>']);
  const html = doc([`<h1>Cascade Sapphire Visa</h1><div class="two"><div><h2>ACCOUNT SUMMARY</h2>${KV([['Previous Balance', d$(prev)], ['Payment, Credits', '-$1,245.99'], ['Purchases', '+$812.20'], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '+$18.42'], ['New Balance', d$(newBal)], ['Opening/Closing Date', '10/28/26 - 11/27/26'], ['Credit Access Line', '$10,000'], ['Available Credit', '$8,891'], ['Cash Access Line', '$2,000']])}</div>
<div><h2>PAYMENT INFORMATION</h2>${KV([['New Balance', d$(newBal)], ['Payment Due Date', '12/22/26'], ['Minimum Payment Due', '$40.00']])}
<div class="sm"><b>Late Payment Warning:</b> If we do not receive your minimum payment by the date listed above, you may have to pay a late fee of up to $40.00.</div>
<div class="box sm"><b>Minimum Payment Warning:</b> If you make only the minimum payment each period, you will pay more in interest and it will take you longer to pay off your balance.
${T([{ h: 'If you make no additional charges using this card and each month you pay...' }, { h: 'You will pay off the balance shown on this statement in about...' }, { h: 'And you will end up paying an estimated total of...', r: 1 }], [['Only the minimum payment', '3 years', '$1,421'], ['$40', '3 years', '$1,385 (Savings=$36)'], ['$75', '17 months', '$1,262 (Savings=$159)']])}</div></div></div>
<div class="box"><b>ULTIMATE REWARDS SUMMARY</b>${KV([['Previous points balance', '24,600'], ['+ Points earned on purchases', '812'], ['Total points available for redemption', '25,412']])}</div>
<h2>ACCOUNT ACTIVITY</h2>${T([{ h: 'Date of<br>Transaction', w: '70px' }, { h: 'Merchant Name or Transaction Description', w: '380px' }, { h: '$ Amount', r: 1 }], body)}
<h2>2026 Totals Year-to-Date</h2>${KV([['Total fees charged in 2026', '$39.00'], ['Total interest charged in 2026', '$142.10']])}
<h2>INTEREST CHARGES</h2>${T([{ h: 'Balance Type' }, { h: 'Annual<br>Percentage<br>Rate (APR)', r: 1 }, { h: 'Balance<br>Subject To<br>Interest Rate', r: 1 }, { h: 'Interest<br>Charges', r: 1 }], [['Purchases', '21.49%(v)(d)', '$1,034.12', '$18.42'], ['Cash Advances', '29.24%(v)(d)', '- 0 -', '- 0 -'], ['Balance Transfers', '21.49%(v)(d)', '- 0 -', '- 0 -']])}
<div class="sm">31 Days in Billing Period. (v) = Variable Rate. (d) = Daily Balance Method (including new transactions).</div>`]);
  add({ name: 'us-card-full-chase-like', kind: 'card', html, exp: rows.map(x => ({ date: (x[0].startsWith('10') ? '2026-10-' : '2026-11-') + x[0].split('/')[1], a: x[2], p: -Math.sign(x[2]) })), open: prev, close: newBal });
}

// 6. Store card printing every amount positive with a separate payments/credits section, including a RETURN (documented limit).
// 6b. Same without the return.
for (const withReturn of [true, false]) {
  const prev = 412;
  const credits = [['11/10', 'PAYMENT - THANK YOU', 150], ...(withReturn ? [['11/15', 'RETURN TARGET 00012345 AUSTIN TX', 23.99]] : [])];
  const buys = [['11/03', 'TARGET 00012345 AUSTIN TX', 64.18], ['11/09', 'TARGET.COM 800-591-3869 MN', 38.47], ['11/18', 'TARGET 00012345 AUSTIN TX', 112.03], ['11/26', 'TARGET 00012345 AUSTIN TX', 27.50]];
  const newBal = r2(prev - credits.reduce((s, x) => s + x[2], 0) + buys.reduce((s, x) => s + x[2], 0));
  const cols = [{ h: 'Trans Date', w: '60px' }, { h: 'Description', w: '380px' }, { h: 'Amount', r: 1 }];
  const html = doc([`<h1>Bullseye Store Card</h1><div>Statement closing date 11/27/2026 &nbsp; Billing period 10/28/2026 - 11/27/2026</div>
${KV([['Previous Balance', d$(prev)], ['Payments and Credits', m(credits.reduce((s, x) => s + x[2], 0))], ['Purchases', m(buys.reduce((s, x) => s + x[2], 0))], ['New Balance', d$(newBal)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/23/2026'], ['Credit Limit', '$1,500.00']])}
<h2>Payments and Credits</h2>${T(cols, credits.map(x => [x[0], x[1], m(x[2])]))}
<h2>Purchases</h2>${T(cols, buys.map(x => [x[0], x[1], m(x[2])]))}`]);
  add({ name: withReturn ? 'us-store-card-allpos-return' : 'us-store-card-allpos', kind: 'card', html, exp: [...credits.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2], p: 1 })), ...buys.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: -x[2], p: 1 }))], open: prev, close: newBal, documented: withReturn ? 'all-positive card refunds' : null });
}

// 7. Canadian chequing (RBC-style): date once per day, wrapped descriptions, Opening/Closing Balance rows, totals in summary.
{
  const open = 1804.22;
  const rows = [['3 Nov', 'e-Transfer sent J SMITH 8HJ2K', -150, 0], ['', 'Interac purchase - 1234 LOBLAWS #1023', -87.45, 1], ['5 Nov', 'Payroll Deposit ACME INC', 1550, 1], ['8 Nov', 'Online Banking transfer - 5521<br>TO SAVINGS 01234-5678901', -300, 1], ['12 Nov', 'Visa Debit purchase - 4412<br>AMAZON.CA', -64.99, 0], ['', 'Monthly fee', -4, 1],
    ['15 Nov', 'Online Banking payment - 7788<br>TORONTO HYDRO', -112.40, 1], ['19 Nov', 'Payroll Deposit ACME INC', 1550, 1], ['21 Nov', 'Cheque - 012', -1450, 1], ['26 Nov', 'e-Transfer received MARIA L', 60, 0], ['', 'Utility bill pmt ENBRIDGE GAS', -98.31, 1]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', x[3] ? m(b) : '']; });
  const close = b, tin = r2(rows.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0)), tout = r2(-rows.filter(x => x[2] < 0).reduce((s, x) => s + x[2], 0));
  const html = doc([`<h1>Maple Royal Bank</h1><div>Your Day to Day Banking account statement</div><div>From October 31, 2026 to November 30, 2026</div><div>Your account number: 01234-5012345</div>
<h2>Summary of your account for this period</h2>${KV([['Your opening balance on October 31, 2026', d$(open)], ['Total deposits into your account', '+ ' + m(tin)], ['Total withdrawals from your account', '- ' + m(tout)], ['Your closing balance on November 30, 2026', '= ' + d$(close)]])}
<h2>Details of your account activity</h2>${T([{ h: 'Date', w: '50px' }, { h: 'Description', w: '280px' }, { h: 'Cheques &amp; Debits ($)', r: 1 }, { h: 'Deposits &amp; Credits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }], [['31 Oct', 'Opening Balance', '', '', m(open)], ...cells, ['30 Nov', 'Closing Balance', '', '', m(close)]])}`]);
  const dates = ['03', '03', '05', '08', '12', '12', '15', '19', '21', '26', '26'];
  add({ name: 'ca-chequing-wrapped-dates-once', kind: 'bank', html, exp: rows.map((x, i) => ({ date: '2026-11-' + dates[i], a: x[2] })), open, close });
}

// 8. Australian (CommBank-style): $ amounts, CR balances, OPENING/CLOSING BALANCE rows, a value date inside a description.
{
  const open = 3210.55;
  const rows = [['02 Nov', 'Transfer To J Citizen NetBank Rent', -1100], ['05 Nov', 'Direct Credit 301500 ACME PTY LTD PAY 12345', 2480], ['07 Nov', 'Wdl ATM CBA ATM GEORGE ST NSW 123456', -200], ['14 Nov', 'Woolworths 1234 Sydney AU Card xx1234 Value Date: 13/11/2026', -143.27], ['18 Nov', 'Direct Debit 123456 TELSTRA 99887766', -89], ['20 Nov', 'Transfer from xx5678 CommBank app Savings', 300], ['28 Nov', 'Account Fee', -4]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', d$(b) + ' CR']; });
  const close = b;
  const html = doc([`<h1>Southern Cross Bank</h1><div>Smart Access</div><div>Statement Period 1 Nov 2026 - 30 Nov 2026</div><div>BSB 062-123 &nbsp; Account Number 1234 5678</div>${KV([['Opening balance', d$(open) + ' CR'], ['Total debits', m(rows.filter(x => x[2] < 0).reduce((s, x) => s - x[2], 0))], ['Total credits', m(rows.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0))], ['Closing balance', d$(close) + ' CR']])}
<h2>Transactions</h2>${T([{ h: 'Date', w: '50px' }, { h: 'Transaction', w: '300px' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], [['01 Nov', '2026 OPENING BALANCE', '', '', d$(open) + ' CR'], ...cells, ['30 Nov', '2026 CLOSING BALANCE', '', '', d$(close) + ' CR']])}`]);
  add({ name: 'au-crbalances-opening-row', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open, close });
}

// 9. Indian (HDFC-style): DD/MM/YY, value date and Chq/Ref columns, Indian digit grouping, wrapped narration, horizontal summary at the end.
{
  const open = 45210.50;
  const rows = [['03/11/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-<br>431234567890-PAYMENT FROM PHONE', '0000431234567890', -456], ['05/11/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES<br>PVT LTD-SALARY NOV 2026-N309261234567', 'N309261234567', 125000], ['07/11/26', 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', '0000000012345', -10000], ['10/11/26', 'ACH D- TP ACH BAJAJ FINANCE-123456789', '0000123456789', -12450], ['15/11/26', 'IMPS-431512345678-RAHUL SHARMA-SBIN-<br>XXXXXXX1234-RENT', '0000431512345678', -25000], ['20/11/26', 'UPI-AMAZON PAY-AMAZONUPI@APL-<br>UTIB0000100-432012345678-ORDER', '0000432012345678', -2349], ['25/11/26', 'CREDIT INTEREST CAPITALISED', '000000000000000', 312], ['28/11/26', 'POS 512345XXXXXX1234 BIGBAZAAR MUMBAI', '0000000098765', -3210.75]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[3]); return [x[0], x[1], x[2], x[0], x[3] < 0 ? inr(x[3]) : '', x[3] > 0 ? inr(x[3]) : '', inr(b)]; });
  const close = b, dr = r2(-rows.filter(x => x[3] < 0).reduce((s, x) => s + x[3], 0)), cr = r2(rows.filter(x => x[3] > 0).reduce((s, x) => s + x[3], 0));
  const html = doc([`<h1>Konkan Bank Ltd</h1><div>Statement of account</div><div>Account No : 50100123456789 &nbsp; IFSC : KONK0001234</div><div>From : 01/11/2026 To : 30/11/2026</div>
${T([{ h: 'Date', w: '55px' }, { h: 'Narration', w: '230px' }, { h: 'Chq./Ref.No.', w: '95px' }, { h: 'Value Dt', w: '55px' }, { h: 'Withdrawal Amt.', r: 1 }, { h: 'Deposit Amt.', r: 1 }, { h: 'Closing Balance', r: 1 }], cells)}
<div><b>STATEMENT SUMMARY :-</b></div>${T([{ h: 'Opening Balance', r: 1 }, { h: 'Dr Count', r: 1 }, { h: 'Cr Count', r: 1 }, { h: 'Debits', r: 1 }, { h: 'Credits', r: 1 }, { h: 'Closing Bal', r: 1 }], [[inr(open), '6', '2', inr(dr), inr(cr), inr(close)]])}
<div class="sm">Generated On: 01-Dec-2026. This is a computer generated statement and does not require signature.</div>`]);
  add({ name: 'in-hdfc-wrapped-summary', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[3] })), open, close });
}

// 10. Credit union combined statement: savings and checking with their own beginning/ending balances and transfers between them.
{
  const sv = { open: 525, rows: [['11/05', 'Transfer to Share Draft 0009', -100], ['11/30', 'Dividend Earned 0.25% APY', 0.11]] };
  const ck = { open: 1210.40, rows: [['11/05', 'Transfer from Share Savings 0001', 100], ['11/06', 'POS DEBIT FRED MEYER #0123 PORTLAND OR', -76.12], ['11/15', 'ACH DEPOSIT ACME CORP PAYROLL', 1480], ['11/20', 'Share Draft #210', -600]] };
  const tbl = a => { let b = a.open; const c = a.rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)]; }); a.close = b; return T([{ h: 'Date', w: '50px' }, { h: 'Transaction Description', w: '300px' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Beginning Balance', '', '', m(a.open)], ...c, ['11/30', 'Ending Balance', '', '', m(b)]]); };
  const t1 = tbl(sv), t2 = tbl(ck);
  const html = doc([`<h1>Evergreen Federal Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><div>Member Number 123456</div>
<h2>PRIMARY SHARE SAVINGS ****0001</h2>${t1}<div>Dividends paid year to date $1.32</div>
<h2>SHARE DRAFT CHECKING ****0009</h2>${t2}
<h2>Account Totals</h2>${KV([['Total Beginning Balance', m(sv.open + ck.open)], ['Total Ending Balance', m(r2(sv.close + ck.close))]])}`]);
  add({ name: 'cu-combined-savings-checking', kind: 'bank', html, exp: [...sv.rows, ...ck.rows].map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), multi: true });
}

// 11. Auto finance: Charges / Payments / Balance owed.
{
  const open = 14602.48;
  const rows = [['11/05', 'Interest charge', -56.25], ['11/14', 'Payment received - thank you', 412.35], ['11/20', 'GAP insurance premium', -18.00]];
  let b = open; const cells = rows.map(x => { b = r2(b - x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)]; });
  const html = doc([`<h1>Riverbend Auto Finance</h1><div>Statement Date November 30, 2026</div><div>Account Number 7012345 &nbsp; 2024 Honda CR-V</div>
${KV([['Amount financed', '$24,500.00'], ['Payment due date', '12/15/2026'], ['Amount due', '$412.35'], ['Principal balance', d$(b)]])}
<h2>Account activity</h2>${T([{ h: 'Date', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Charges', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Previous balance', '', '', m(open)], ...cells])}`]);
  add({ name: 'us-auto-finance-charges-payments', kind: 'loan', html, exp: rows.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), open, close: b });
}

// 12. HELOC: Advances / Payments / Balance.
{
  const open = 12000;
  const rows = [['11/03', 'Advance - online transfer to checking', -2000], ['11/15', 'Payment - thank you', 600], ['11/30', 'Finance charge', -85.40]];
  let b = open; const cells = rows.map(x => { b = r2(b - x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', m(b)]; });
  const html = doc([`<h1>Lakeside National Bank</h1><div>Home Equity Line of Credit statement</div><div>Statement period 11/01/2026 - 11/30/2026</div>
${KV([['Credit limit', '$50,000.00'], ['Available credit', d$(50000 - b)], ['Minimum payment due', '$142.10'], ['Payment due date', '12/20/2026']])}
<h2>Transactions</h2>${T([{ h: 'Date', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Beginning balance', '', '', m(open)], ...cells])}`]);
  add({ name: 'us-heloc-advances-payments', kind: 'loan', html, exp: rows.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), open, close: b });
}

// 13. US checking (BofA-style) with signed amounts, linked credit card box, transfers, card payment, checks with marks.
{
  const open = 3120;
  const dep = [['11/03/26', 'ACME CORP DES:PAYROLL ID:1234 INDN:DOE,JANE CO ID:12345 PPD', 1300], ['11/17/26', 'ACME CORP DES:PAYROLL ID:1234 INDN:DOE,JANE CO ID:12345 PPD', 1300]];
  const wd = [['11/04/26', 'CHECKCARD 1103 SAFEWAY #1234 SAN JOSE CA 24431234567890123', -82.15], ['11/09/26', 'Online Banking transfer to SAV 4567 Confirmation# 1234567890', -500], ['11/12/26', 'Online Banking payment to CRD 4321 Confirmation# 2233445566', -642.18], ['11/20/26', 'PG&amp;E DES:WEB ONLINE ID:12345 INDN:DOE JANE CO ID:9876 WEB', -121.32], ['11/25/26', 'Zelle payment to SMITH ROBERT Conf# abc123', -700]];
  const ch = [['11/08/26', '1041 ^', -150], ['11/14/26', '1042 *', -235]];
  const s = a => r2(a.reduce((t, x) => t + x[2], 0)); const close = r2(open + s(dep) + s(wd) + s(ch));
  const sg = v => (v < 0 ? '-' : '') + m(v);
  const html = doc([`<h1>Lakeside Advantage Checking</h1><div>for November 1, 2026 to November 30, 2026</div><div>Account number: 0001 2345 6789</div>
<div class="two"><div><h2>Account summary</h2>${KV([['Beginning balance on November 1, 2026', d$(open)], ['Deposits and other additions', m(s(dep))], ['Withdrawals and other subtractions', sg(s(wd))], ['Checks', sg(s(ch))], ['Service fees', '-0.00'], ['Ending balance on November 30, 2026', d$(close)]])}</div>
<div class="box"><b>Your linked credit card ending 4321</b>${KV([['Statement balance', '$642.18'], ['Minimum payment due', '$25.00'], ['Payment due date', '12/18/2026']])}</div></div>
<h2>Deposits and other additions</h2>${T([{ h: 'Date', w: '60px' }, { h: 'Description', w: '400px' }, { h: 'Amount', r: 1 }], [...dep.map(x => [x[0], x[1], sg(x[2])]), ['', '<b>Total deposits and other additions</b>', '<b>' + d$(s(dep)) + '</b>']])}
<h2>Withdrawals and other subtractions</h2>${T([{ h: 'Date', w: '60px' }, { h: 'Description', w: '400px' }, { h: 'Amount', r: 1 }], [...wd.map(x => [x[0], x[1], sg(x[2])]), ['', '<b>Total withdrawals and other subtractions</b>', '<b>-' + d$(s(wd)) + '</b>']])}
<h2>Checks</h2>${T([{ h: 'Date', w: '60px' }, { h: 'Check #', w: '80px' }, { h: 'Amount', r: 1 }], [...ch.map(x => [x[0], x[1], sg(x[2])]), ['', '<b>Total checks</b>', '<b>-' + d$(s(ch)) + '</b>']])}
<div class="sm">^ Check image available online. * There is a gap in sequential check numbers.</div>`]);
  add({ name: 'us-checking-linked-card-box-checks', kind: 'bank', html, exp: [...dep, ...wd, ...ch].map(x => ({ date: '2026-' + x[0].slice(0, 5).replace('/', '-'), a: x[2] })), open, close });
}

// 14. Neobank checking with Pending section, Type and Settlement Date columns, and a Credit Builder box.
{
  const open = 230.10;
  const rows = [['11/02/2026', 'PAYROLL ACME INC', 'Direct Deposit', 925], ['11/03/2026', 'Walmart Supercenter', 'Purchase', -64.21], ['11/05/2026', 'Transfer to Credit Builder', 'Transfer', -100], ['11/10/2026', 'Shell Oil 12345', 'Purchase', -38.50], ['11/16/2026', 'PAYROLL ACME INC', 'Direct Deposit', 925], ['11/18/2026', 'Netflix.com', 'Purchase', -15.49], ['11/22/2026', 'ATM Withdrawal 7-Eleven', 'ATM Withdrawal', -103.50], ['11/25/2026', 'Round Up Transfer to Savings', 'Transfer', -4.30]];
  const close = r2(open + rows.reduce((s, x) => s + x[3], 0)), dIn = r2(rows.filter(x => x[3] > 0).reduce((s, x) => s + x[3], 0)), dOut = r2(-rows.filter(x => x[3] < 0).reduce((s, x) => s + x[3], 0));
  const sg = v => (v < 0 ? '-$' : '$') + m(v);
  const html = doc([`<h1>Spruce Checking Account Statement</h1><div>Account number ****1234</div><div>Statement period Nov 1, 2026 - Nov 30, 2026</div>
<div class="two"><div><h2>Summary</h2>${KV([['Beginning balance', d$(open)], ['Deposits', d$(dIn)], ['Withdrawals', '-' + d$(dOut)], ['Ending balance', d$(close)]])}</div>
<div class="box"><b>Spruce Credit Builder</b>${KV([['Statement balance', '$100.00'], ['Minimum payment due', '$0.00'], ['Payment due date', 'Dec 5, 2026']])}</div></div>
<h2>Pending Transactions</h2>${T([{ h: 'Transaction Date', w: '80px' }, { h: 'Description', w: '250px' }, { h: 'Type' }, { h: 'Amount', r: 1 }], [['11/30/2026', 'UBER EATS', 'Purchase', '-$24.18']])}
<h2>Posted Transactions</h2>${T([{ h: 'Transaction Date', w: '80px' }, { h: 'Description', w: '220px' }, { h: 'Type' }, { h: 'Amount', r: 1 }, { h: 'Settlement Date', r: 1 }], rows.map(x => [x[0], x[1], x[2], sg(x[3]), x[0]]))}`]);
  add({ name: 'us-neobank-pending-creditbuilder', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-' + x[0].slice(0, 5).replace('/', '-'), a: x[3] })), open, close });
}

// 15. Corporate card: company payment, two cardmembers with "Total for card ending" lines and a credit.
{
  const prev = 8412.50;
  const pay = [['11/10', '11/10', '', 'PAYMENT RECEIVED - THANK YOU', 8412.50]];
  const c1 = [['10/30', '10/31', '24692166301000123456789', 'HILTON GARDEN INN DENVER CO', -412.88], ['11/04', '11/05', '24692166305000223456789', 'UNITED AIRLINES 0162345 HOUSTON TX', -689.40], ['11/12', '11/13', '24692166312000323456789', 'UBER *TRIP SAN FRANCISCO CA', -38.12]];
  const c2 = [['11/06', '11/07', '24431066306000423456789', 'MARRIOTT CHICAGO IL', -523.10], ['11/08', '11/09', '24431066308000523456789', 'MARRIOTT ROOM ADJUSTMENT CREDIT', 45.00], ['11/21', '11/22', '24431066321000623456789', 'DELTA AIR 0062345678 ATLANTA GA', -312.45]];
  const all = [...pay, ...c1, ...c2]; const newBal = r2(prev - all.reduce((s, x) => s + x[4], 0));
  const amt = v => (v > 0 ? '-' : '') + d$(v);
  const tot = a => d$(-r2(a.reduce((s, x) => s + x[4], 0)));
  const cols = [{ h: 'Trans Date', w: '50px' }, { h: 'Post Date', w: '50px' }, { h: 'Reference', w: '160px' }, { h: 'Description', w: '240px' }, { h: 'Amount', r: 1 }];
  const html = doc([`<h1>Northwind Logistics LLC</h1><div>Corporate Card Statement</div><div>Statement period 10/28/26 - 11/27/26 &nbsp; Closing Date 11/27/26</div>
${KV([['Previous Balance', d$(prev)], ['Payments', '-' + d$(8412.50)], ['New Charges', '+' + d$(r2(newBal))], ['Fees', '$0.00'], ['New Balance', d$(newBal)], ['Total amount due', d$(newBal)], ['Payment Due Date', '12/22/26']])}
<h2>Transactions</h2>${T(cols, [...pay.map(x => [x[0], x[1], x[2], x[3], amt(x[4])]), ['', '', '', '<b>Card ending 1001 - JANE DOE</b>', ''], ...c1.map(x => [x[0], x[1], x[2], x[3], amt(x[4])]), ['', '', '', '<b>Total for card ending 1001</b>', '<b>' + tot(c1) + '</b>'], ['', '', '', '<b>Card ending 1002 - RAJ PATEL</b>', ''], ...c2.map(x => [x[0], x[1], x[2], x[3], amt(x[4])]), ['', '', '', '<b>Total for card ending 1002</b>', '<b>' + tot(c2) + '</b>']])}`]);
  add({ name: 'us-corporate-card-two-cardmembers', kind: 'card', html, exp: all.map(x => ({ date: (x[0].startsWith('10') ? '2026-10-' : '2026-11-') + x[0].split('/')[1], a: x[4], p: -Math.sign(x[4]) })), open: prev, close: newBal });
}

// 16. Secured card (Capital One-style): month-name dates, "- $100.00" payments, fee and interest sections, YTD totals, APR table.
{
  const prev = 185;
  const pay = [['Nov 12', 'Nov 12', 'LAKESIDE MOBILE PYMT Authdate 12-Nov', 100]];
  const tx = [['Nov 3', 'Nov 4', 'SPOTIFY USA 877-7781161 NY', -11.99], ['Nov 9', 'Nov 10', 'KROGER #432 COLUMBUS OH', -67.12], ['Nov 21', 'Nov 22', 'SHELL OIL 1234 COLUMBUS OH', -44.25]];
  const newBal = r2(prev - 100 + 123.36 + 4.12);
  const cols = [{ h: 'Trans Date', w: '50px' }, { h: 'Post Date', w: '50px' }, { h: 'Description', w: '360px' }, { h: 'Amount', r: 1 }];
  const html = doc([`<h1>Platinum Secured Mastercard</h1><div>Nov 01, 2026 - Nov 30, 2026 | 30 days in Billing Cycle</div>
<div class="two"><div>${KV([['New Balance', d$(newBal)], ['Minimum Payment Due', '$25.00'], ['Due Date', 'Dec 25, 2026']])}</div><div>${KV([['Previous Balance', d$(prev)], ['Payments', '- $100.00'], ['Other Credits', '- $0.00'], ['Transactions', '+ $123.36'], ['Cash Advances', '+ $0.00'], ['Fees Charged', '+ $0.00'], ['Interest Charged', '+ $4.12'], ['New Balance', '= ' + d$(newBal)], ['Credit Limit', '$500.00'], ['Available Credit', d$(500 - newBal)], ['Cash Advance Credit Limit', '$100.00']])}</div></div>
<h2>Transactions</h2>${T(cols, [['', '', '<b>Payments, Credits and Adjustments</b>', ''], ...pay.map(x => [x[0], x[1], x[2], '- ' + d$(x[3])]), ['', '', '<b>JANE DOE #4321: Transactions</b>', ''], ...tx.map(x => [x[0], x[1], x[2], d$(x[3])]), ['', '', '<b>JANE DOE #4321: Total Transactions</b>', '<b>$123.36</b>']])}
<h2>Fees</h2>${KV([['Total Fees for This Period', '$0.00']])}
<h2>Interest Charged</h2>${KV([['Interest Charge on Purchases', '$4.12'], ['Interest Charge on Cash Advances', '$0.00'], ['Interest Charge on Other Balances', '$0.00'], ['Total Interest for This Period', '$4.12']])}
<h2>Totals Year-to-Date</h2>${KV([['Total Fees charged in 2026', '$0.00'], ['Total Interest charged in 2026', '$31.40']])}
<h2>Interest Charge Calculation</h2>${T([{ h: 'Type of Balance' }, { h: 'Annual Percentage Rate (APR)', r: 1 }, { h: 'Balance Subject to Interest Rate', r: 1 }, { h: 'Interest Charge', r: 1 }], [['Purchases', '29.99%', '$167.28', '$4.12'], ['Cash Advances', '29.99%', '$0.00', '$0.00']])}`]);
  const dd = s => '2026-11-' + s.split(' ')[1].padStart(2, '0');
  add({ name: 'us-secured-card-fee-interest-sections', kind: 'card', html, exp: [...pay.map(x => ({ date: dd(x[0]), a: x[3], p: -1 })), ...tx.map(x => ({ date: dd(x[0]), a: x[3], p: 1 })), { date: '2026-11-30', a: -4.12, p: 1 }], open: prev, close: newBal });
}

// 17. Installment-plan card (Apple-style): Daily Cash column beside Amount, installments section, plans table.
{
  const prev = 1042.10;
  const pays = [['11/05/2026', 'ACH Deposit Internet transfer from account ending in 1234', 1042.10]];
  const inst = [['11/01/2026', 'iPhone 17 Pro Monthly installment 3 of 24', -41.62]];
  const tx = [['11/03/2026', 'BLUE BOTTLE COFFEE OAKLAND CA', -6.50, '2%', '$0.13'], ['11/08/2026', 'APPLE.COM/BILL INFINITE LOOP CA', -9.99, '3%', '$0.30'], ['11/14/2026', 'SAFEWAY #1234 OAKLAND CA', -84.20, '2%', '$1.68'], ['11/20/2026', 'UBER *EATS SAN FRANCISCO CA', -32.45, '2%', '$0.65']];
  const all = [...pays, ...inst, ...tx]; const newBal = r2(prev - all.reduce((s, x) => s + x[2], 0));
  const html = doc([`<h1>Orchard Card</h1><div>Statement Nov 1 - Nov 30, 2026</div>${KV([['Previous Monthly Balance', d$(prev)], ['Payments &amp; Credits', '-' + d$(1042.10)], ['New Charges', d$(133.14)], ['Monthly Installments', d$(41.62)], ['Interest Charged', '$0.00'], ['Total Balance', d$(newBal)], ['Minimum Payment Due', '$25.00'], ['Payment Due by', 'Dec 31, 2026']])}
<h2>Payments</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Description', w: '400px' }, { h: 'Amount', r: 1 }], pays.map(x => [x[0], x[1], '-' + d$(x[2])]))}
<h2>Monthly Installments</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Description', w: '400px' }, { h: 'Amount', r: 1 }], inst.map(x => [x[0], x[1], d$(x[2])]))}
<h2>Transactions</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Description', w: '320px' }, { h: 'Daily Cash', r: 1, w: '80px' }, { h: 'Amount', r: 1 }], tx.map(x => [x[0], x[1], x[3] + ' &nbsp; ' + x[4], d$(x[2])]))}
<h2>Your installment plans</h2>${T([{ h: 'Plan' }, { h: 'Purchase date' }, { h: 'Plan amount', r: 1 }, { h: 'Remaining balance', r: 1 }, { h: 'Monthly installment', r: 1 }], [['iPhone 17 Pro', '08/30/2026', '$998.88', '$874.02', '$41.62']])}`]);
  add({ name: 'us-installment-card-daily-cash', kind: 'card', html, exp: all.map(x => ({ date: '2026-' + x[0].slice(0, 5).replace('/', '-'), a: x[2], p: -Math.sign(x[2]) })), open: prev, close: newBal });
}

// 18. Rewards card with horizontal payment summary (labels on one line, values below), cashback box, min-payment warning.
{
  const prev = 1104.55;
  const pay = [['11/08', '11/08', 'INTERNET PAYMENT - THANK YOU', 600]];
  const buys = [['10/25', '10/25', 'WHOLE FOODS MKT #10234 AUSTIN TX', -92.18], ['11/02', '11/03', 'HULU 877-8244858 CA', -17.99], ['11/13', '11/14', 'HOME DEPOT #6543 AUSTIN TX', -164.27], ['11/19', '11/20', 'CHEVRON 0098765 AUSTIN TX', -43.98]];
  const ps = r2(-buys.reduce((s, x) => s + x[3], 0)), newBal = r2(prev - 600 + ps);
  const cols = [{ h: 'Trans. Date', w: '55px' }, { h: 'Post Date', w: '55px' }, { h: 'Description', w: '360px' }, { h: 'Amount', r: 1 }];
  const html = doc([`<h1>Trailhead it Card</h1><div>Open to Close Date: 10/23/2026 - 11/22/2026</div>
<table><tr><th>Previous Balance</th><th>Payments and Credits</th><th>Purchases</th><th>Balance Transfers</th><th>Cash Advances</th><th>Fees Charged</th><th>Interest Charged</th><th>New Balance</th></tr>
<tr><td>${d$(prev)}</td><td>-$600.00</td><td>+${d$(ps)}</td><td>+$0.00</td><td>+$0.00</td><td>+$0.00</td><td>+$0.00</td><td>=${d$(newBal)}</td></tr></table>
<div class="two"><div>${KV([['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/19/2026'], ['Credit Line', '$6,000.00'], ['Credit Line Available', d$(6000 - newBal)]])}</div>
<div class="box">${KV([['Cashback Bonus earned this period', '$3.18'], ['Cashback Bonus balance', '$41.22']])}</div></div>
<div class="box sm"><b>Minimum Payment Warning:</b> If you make only the minimum payment each period, you will pay more in interest.${T([{ h: 'If you make no additional charges and each month you pay' }, { h: 'You will pay off the balance shown on this statement in about' }, { h: 'And you will end up paying an estimated total of', r: 1 }], [['Only the minimum payment', '2 years', '$905'], ['$33', '2 years', '$861 (Savings=$44)']])}</div>
<h2>Transactions</h2>${T(cols, [['', '', '<b>PAYMENTS AND CREDITS</b>', ''], ...pay.map(x => [x[0], x[1], x[2], '-$600.00']), ['', '', '<b>PURCHASES</b>', ''], ...buys.map(x => [x[0], x[1], x[2], d$(x[3])]), ['', '', '<b>TOTAL FEES FOR THIS PERIOD</b>', '$0.00'], ['', '', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '$0.00']])}`]);
  add({ name: 'us-rewards-card-horizontal-summary', kind: 'card', html, exp: [...pay.map(x => ({ date: '2026-11-08', a: 600, p: -1 })), ...buys.map(x => ({ date: (x[0].startsWith('10') ? '2026-10-' : '2026-11-') + x[0].split('/')[1], a: x[3], p: 1 }))], open: prev, close: newBal });
}

// 19. UK (NatWest-style): BROUGHT FORWARD, dates once per day, page 2 continues WITHOUT repeating the column headings.
{
  const open = 612.30;
  const rows = [['03 Nov 2026', 'Card Transaction 1234 03NOV26 CD 5678 SAINSBURYS LONDON GB', -42.18, 0], ['', 'OnLine Transaction PAYPAL PAYMENT FP 03/11/26 1234', -15, 1], ['07 Nov 2026', 'Automated Credit ACME LTD SALARY FP 07/11/26', 1840, 1], ['10 Nov 2026', 'Direct Debit COUNCIL TAX', -142, 0], ['', 'Direct Debit EE LIMITED', -32, 1], ['13 Nov 2026', 'Cash Withdrawal LLOYDS BANK 13NOV', -50, 1],
    ['18 Nov 2026', 'Standing Order MR LANDLORD RENT', -825, 1], ['22 Nov 2026', 'Card Transaction 1234 21NOV26 TESCO STORES', -63.44, 1], ['27 Nov 2026', 'Automated Credit HMRC CHILD BENEFIT', 102.40, 1]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] > 0 ? m(x[2]) : '', x[2] < 0 ? m(x[2]) : '', x[3] ? m(b) : '']; });
  const close = b;
  const cw = [{ h: 'Date', w: '75px' }, { h: 'Description', w: '300px' }, { h: 'Paid In(£)', r: 1 }, { h: 'Withdrawn(£)', r: 1 }, { h: 'Balance(£)', r: 1 }];
  const noHead = rows2 => `<table><colgroup>${cw.map(c => `<col style="width:${c.w || 'auto'}">`).join('')}</colgroup><tbody>${rows2.map(r => `<tr>${r.map((v, i) => `<td class="${cw[i].r ? 'r' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const html = doc([`<h1>Westminster Bank</h1><div>Select Account</div><div>Period 01 Nov 2026 to 30 Nov 2026</div><div>Sort Code 60-01-02 &nbsp; Account No 12345678</div>
${KV([['Previous Balance', '£' + m(open)], ['Paid In', '£' + m(rows.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0))], ['Withdrawn', '£' + m(-rows.filter(x => x[2] < 0).reduce((s, x) => s + x[2], 0))], ['New Balance', '£' + m(close)]])}
${T(cw, [['01 Nov 2026', 'BROUGHT FORWARD', '', '', m(open)], ...cells.slice(0, 6)])}`,
  `<div>Statement continued &nbsp; Page 2 of 2</div>${noHead([...cells.slice(6)])}<div class="sm">Westminster Bank plc. Registered in England No. 929027.</div>`]);
  add({ name: 'uk-p2-no-heading-dates-once', kind: 'bank', html, exp: rows.map((x, i) => ({ date: '2026-11-' + ['03', '03', '07', '10', '10', '13', '18', '22', '27'][i], a: x[2] })), open, close });
}

// 20. Online savings newest first with Beginning Balance at the bottom and Interest Paid on top.
{
  const open = 9768.62;
  const asc = [['11/02/2026', 'Internet transfer from Interest Checking', 250], ['11/05/2026', 'ACH Deposit ACME PAYROLL', 1000], ['11/18/2026', 'ACH Withdrawal LAKESIDE BANK TRANSFER', -500], ['11/30/2026', 'Interest Paid', 14.22]];
  let b = open; const withBal = asc.map(x => { b = r2(b + x[2]); return [...x, b]; }); const close = b;
  const desc = [...withBal].reverse();
  const html = doc([`<h1>Harbor Online Savings Account</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><div>Account ****5678</div>
${KV([['Beginning Balance', d$(open)], ['Total Credits', d$(1264.22)], ['Total Debits', '-$500.00'], ['Ending Balance', d$(close)], ['Annual Percentage Yield Earned', '1.75%'], ['Interest Paid Year to Date', '$160.12']])}
<h2>Activity</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Description', w: '300px' }, { h: 'Credits', r: 1 }, { h: 'Debits', r: 1 }, { h: 'Balance', r: 1 }], [...desc.map(x => [x[0], x[1], x[2] > 0 ? d$(x[2]) : '', x[2] < 0 ? '-' + d$(x[2]) : '', d$(x[3])]), ['11/01/2026', 'Beginning Balance', '', '', d$(open)]])}`]);
  add({ name: 'us-savings-newest-first', kind: 'bank', html, exp: desc.map(x => ({ date: '2026-' + x[0].slice(0, 5).replace('/', '-'), a: x[2] })), open, close });
}

// 21. US checking with a Reserve Line box, Reg DD fee-summary table and a Total line inside the table.
{
  const open = 842.17;
  const rows = [['11/03', 'DEPOSIT MOBILE CHECK 4412', 650, 1], ['11/06', 'POS PURCHASE KROGER #0456 CINCINNATI OH', -73.18, 1], ['11/11', 'ACH DEBIT DUKE ENERGY PAYMENT', -138.64, 1], ['11/14', 'CHECK 1088', -400, 1], ['11/20', 'TRANSFER TO RESERVE LINE 7788', -50, 1], ['11/26', 'ACH CREDIT ACME CORP PAYROLL', 1210.55, 1]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] > 0 ? m(x[2]) : '', x[2] < 0 ? m(x[2]) : '', m(b)]; }); const close = b;
  const html = doc([`<h1>Buckeye Savings Bank</h1><div>Free Checking &nbsp; Account 4455667788</div><div>Statement Period 11/01/2026 through 11/30/2026</div>
<div class="two"><div>${KV([['Beginning Balance', d$(open)], ['Ending Balance', d$(close)]])}</div><div class="box"><b>Reserve Line</b>${KV([['Credit limit', '$2,000.00'], ['Available credit', '$2,000.00'], ['Minimum payment due', '$0.00'], ['Payment due date', '12/25/26']])}</div></div>
<h2>Account Activity</h2>${T([{ h: 'Date', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Additions', r: 1 }, { h: 'Subtractions', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Beginning Balance', '', '', m(open)], ...cells, ['', 'Totals', m(1860.55), m(661.82), '']])}
${T([{ h: '' }, { h: 'Total for this period', r: 1 }, { h: 'Total year-to-date', r: 1 }], [['Total Overdraft Fees', '$0.00', '$35.00'], ['Total Returned Item Fees', '$0.00', '$0.00']])}`]);
  add({ name: 'us-checking-reserve-line-regdd', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), open, close });
}

// 22. Australian credit card with CR on payments and a closing balance (Westpac-style), month-name dates.
{
  const prev = 2210.40;
  const rows = [['04 Nov', 'PAYMENT RECEIVED - THANK YOU', 2210.40], ['06 Nov', 'COLES 0456 MELBOURNE AUS', -132.55], ['12 Nov', 'QANTAS AIRWAYS MASCOT AUS', -489.00], ['15 Nov', 'REFUND - MYER MELBOURNE AUS', 59.95], ['22 Nov', 'BP CONNECT RICHMOND AUS', -71.30], ['30 Nov', 'INTEREST CHARGED ON PURCHASES', -0.00 - 12.18]];
  const close = r2(prev - rows.reduce((s, x) => s + x[2], 0));
  const html = doc([`<h1>Coral Bank Low Rate Mastercard</h1><div>Statement period 01 Nov 2026 to 30 Nov 2026</div><div>Card number 5163 XXXX XXXX 1234</div>
${KV([['Opening balance', d$(prev)], ['Payments &amp; credits', d$(2270.35) + ' CR'], ['Purchases', d$(692.85)], ['Interest', d$(12.18)], ['Closing balance', d$(close)], ['Minimum payment due', '$25.00'], ['Payment due date', '15 Dec 2026'], ['Credit limit', '$8,000.00']])}
<h2>Transactions</h2>${T([{ h: 'Date', w: '55px' }, { h: 'Transaction details', w: '380px' }, { h: 'Amount', r: 1 }], rows.map(x => [x[0], x[1], d$(x[2]) + (x[2] > 0 ? ' CR' : '')]))}`]);
  add({ name: 'au-card-cr-payments', kind: 'card', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2], p: -Math.sign(x[2]) })), open: prev, close });
}
