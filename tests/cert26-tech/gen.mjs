// cert26: synthetic statements written as HTML, printed to PDF by headless Chrome (build.sh).
// Each statement records its ground truth (date, signed amount in "money into the account is positive" terms;
// for cards: charges negative, payments and refunds positive) in expected.json.
import fs from 'fs';
const DIR = new URL('.', import.meta.url).pathname;
const m2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = v => (v < 0 ? '-' : '') + '$' + m2(v);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const d = s => { const [y, m, dd] = s.split('-').map(Number); return { y, m, d: dd }; };
const mmdd = s => { const x = d(s); return `${String(x.m).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`; };
const mdy = s => { const x = d(s); return `${String(x.m).padStart(2, '0')}/${String(x.d).padStart(2, '0')}/${x.y}`; };
const ddmmyy = s => { const x = d(s); return `${String(x.d).padStart(2, '0')}/${String(x.m).padStart(2, '0')}/${String(x.y).slice(2)}`; };
const dMon = s => { const x = d(s); return `${String(x.d).padStart(2, '0')} ${MON[x.m - 1]}`; };
const monD = s => { const x = d(s); return `${MON[x.m - 1]} ${x.d}`; };
const CSS = `<style>@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#111}
table{border-collapse:collapse;width:100%;margin:4px 0 10px}th{text-align:left;font-weight:bold;border-bottom:1px solid #444;padding:3px 4px}
td{padding:3px 4px;vertical-align:top}.r{text-align:right}h1{font-size:14pt;margin:0 0 4px}h2{font-size:10.5pt;margin:12px 0 2px}
.box{border:1px solid #888;padding:6px;margin:6px 0}.pb{page-break-before:always}.small{font-size:7.5pt;color:#444}.flex{display:flex;gap:40px}</style>`;
const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>${CSS}</head><body>${body}</body></html>`;
// cols: [{h, r(ight)}]; rows: arrays of strings
const table = (cols, rows) => `<table><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const run = (open, rows) => { let b = open; return rows.map(r => ({ ...r, bal: (b = Math.round((b + r.a) * 100) / 100) })); };
const sum = rows => Math.round(rows.reduce((s, r) => s + r.a, 0) * 100) / 100;
const out = {};
function emit(name, html, rows, meta = {}) {
  fs.writeFileSync(DIR + name + '.html', html);
  out[name] = { rows: rows.map(r => ({ date: r.date, amount: r.a, desc: r.desc })), ...meta };
}

// ---------------------------------------------------------------- S01 US big bank checking, sections with positive amounts, transfers, daily ending balance
{
  const open = 4210.55;
  const dep = [{ date: '2026-11-03', desc: 'Payroll Deposit ACME CORP PPD ID: 1234567890', a: 2150.00 }, { date: '2026-11-17', desc: 'Payroll Deposit ACME CORP PPD ID: 1234567890', a: 2150.00 }, { date: '2026-11-20', desc: 'Online Transfer From Sav ...4471 Transaction#: 18833', a: 400.00 }, { date: '2026-11-24', desc: 'Zelle Payment From Maria Lopez Bacnh1a2b3', a: 85.00 }];
  const chk = [{ date: '2026-11-06', desc: 'Check 1041', a: -1450.00, no: '1041' }, { date: '2026-11-19', desc: 'Check 1042', a: -120.00, no: '1042' }];
  const card = [{ date: '2026-11-04', desc: 'Card Purchase 11/03 Whole Foods Mkt #10234 Austin TX Card 4471', a: -86.43 }, { date: '2026-11-08', desc: 'Card Purchase 11/07 New Balance Athletics #212 Austin TX Card 4471', a: -129.99 }, { date: '2026-11-12', desc: 'ATM Withdrawal 11/12 1200 S Congress Ave Austin TX Card 4471', a: -200.00 }, { date: '2026-11-21', desc: 'Card Purchase 11/20 Total Wine & More 0423 Austin TX Card 4471', a: -64.17 }];
  const elec = [{ date: '2026-11-05', desc: 'Austin Energy Utility Pymt PPD ID: 9000123', a: -142.88 }, { date: '2026-11-15', desc: 'Online Transfer To Sav ...4471 Transaction#: 18001', a: -500.00 }, { date: '2026-11-28', desc: 'Chase Credit Crd Autopay PPD ID: 4760039224', a: -1310.42 }];
  const fees = [{ date: '2026-11-30', desc: 'Monthly Service Fee', a: -12.00 }];
  const all = [...dep, ...chk, ...card, ...elec, ...fees].sort((a, b) => a.date.localeCompare(b.date));
  const close = Math.round((open + sum(all)) * 100) / 100;
  const daily = run(open, all).reduce((m, r) => (m[r.date] = r.bal, m), {});
  const sec = (t, rows, tot) => `<h2>${t}</h2>` + table([{ h: 'DATE' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1 }], [...rows.map(r => [mmdd(r.date), r.desc, '$' + m2(r.a)]), ['', `<b>Total ${t.replace(/^\w/, c => c.toUpperCase()).toLowerCase().replace(/^./, c => c.toUpperCase())}</b>`, '<b>$' + m2(sum(rows)) + '</b>']]);
  const html = page('S01', `<h1>Chase Total Checking</h1><p>November 1, 2026 through November 30, 2026<br>Account Number: 000000123456789</p>
<div class="box"><b>CHECKING SUMMARY</b>${table([{ h: '' }, { h: 'INSTANCES', r: 1 }, { h: 'AMOUNT', r: 1 }], [['Beginning Balance', '', '$' + m2(open)], ['Deposits and Additions', '4', m2(sum(dep))], ['Checks Paid', '2', '-' + m2(sum(chk))], ['ATM &amp; Debit Card Withdrawals', '4', '-' + m2(sum(card))], ['Electronic Withdrawals', '3', '-' + m2(sum(elec))], ['Fees', '1', '-' + m2(sum(fees))], ['Ending Balance', '14', '$' + m2(close)]])}</div>
${sec('DEPOSITS AND ADDITIONS', dep)}
<h2>CHECKS PAID</h2>${table([{ h: 'CHECK NO.' }, { h: 'DESCRIPTION' }, { h: 'DATE PAID' }, { h: 'AMOUNT', r: 1 }], [...chk.map(r => [r.no, '', mmdd(r.date), '$' + m2(r.a)]), ['', '<b>Total Checks Paid</b>', '', '<b>$' + m2(sum(chk)) + '</b>']])}
<div class="pb"></div>
${sec('ATM &amp; DEBIT CARD WITHDRAWALS', card)}
${sec('ELECTRONIC WITHDRAWALS', elec)}
${sec('FEES', fees)}
<h2>DAILY ENDING BALANCE</h2>${table([{ h: 'DATE' }, { h: 'AMOUNT', r: 1 }, { h: 'DATE' }, { h: 'AMOUNT', r: 1 }], (() => { const e = Object.entries(daily); const rr = []; for (let i = 0; i < e.length; i += 2) rr.push([mmdd(e[i][0]), m2(e[i][1]), e[i + 1] ? mmdd(e[i + 1][0]) : '', e[i + 1] ? m2(e[i + 1][1]) : '']); return rr; })())}
<p class="small">JPMorgan Chase Bank, N.A. Member FDIC</p>`);
  emit('S01-us-chase-sections-transfers', html, all);
}

// ---------------------------------------------------------------- S02 UK current account, 2 pages, carried/brought forward, balance once a day, overdrawn "D"
{
  const open = 312.40;
  const rows = [
    { date: '2026-11-02', desc: 'DD THAMES WATER', a: -38.50 }, { date: '2026-11-02', desc: 'CARD PAYMENT TO TESCO STORES 2041', a: -54.12 },
    { date: '2026-11-04', desc: 'BACS SALARY NORTHWIND LTD', a: 2410.00 }, { date: '2026-11-05', desc: 'SO RENT MR J SMITH', a: -950.00 },
    { date: '2026-11-07', desc: 'CARD PAYMENT TO NEW BALANCE LONDON', a: -89.99 }, { date: '2026-11-09', desc: 'CASH MACHINE HSBC HIGH ST', a: -60.00 },
    { date: '2026-11-12', desc: 'FASTER PAYMENT RECEIVED FROM A JONES', a: 25.00 }, { date: '2026-11-12', desc: 'DD COUNCIL TAX LEEDS CC', a: -142.00 },
    { date: '2026-11-16', desc: 'CARD PAYMENT TO SAINSBURYS', a: -77.31 }, { date: '2026-11-18', desc: 'DD BRITISH GAS', a: -96.00 },
    { date: '2026-11-20', desc: 'TRANSFER TO SAVINGS 40-11-22 31926819', a: -1200.00 }, { date: '2026-11-23', desc: 'CARD PAYMENT TO AMAZON.CO.UK', a: -34.99 },
    { date: '2026-11-25', desc: 'DD VODAFONE LTD', a: -32.00 }, { date: '2026-11-27', desc: 'CARD PAYMENT TO PRET A MANGER', a: -8.45 },
    { date: '2026-11-28', desc: 'OVERDRAFT INTEREST', a: -0.00 + -3.10 },
  ];
  const r = run(open, rows);
  const fmtB = b => m2(b) + (b < 0 ? ' D' : '');
  const lines = (list) => list.map((x, i) => [i > 0 && list[i - 1].date === x.date ? '' : dMon(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', i + 1 < list.length && list[i + 1].date === x.date ? '' : fmtB(x.bal)]);
  const cols = [{ h: 'Date' }, { h: 'Payment type and details' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }];
  const p1 = r.slice(0, 8), p2 = r.slice(8);
  const close = r[r.length - 1].bal;
  const html = page('S02', `<h1>HSBC UK Bank plc</h1><p>Your Statement &nbsp; 1 November to 30 November 2026<br>Sort Code 40-11-22 &nbsp; Account Number 21907364</p>
<div class="box">${table([{ h: 'Opening Balance', r: 1 }, { h: 'Payments In', r: 1 }, { h: 'Payments Out', r: 1 }, { h: 'Closing Balance', r: 1 }], [['£' + m2(open), '£' + m2(sum(rows.filter(x => x.a > 0))), '£' + m2(sum(rows.filter(x => x.a < 0))), '£' + fmtB(close)]])}</div>
<h2>Your Bank Account details</h2>${table(cols, [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', m2(open)], ...lines(p1), ['', 'BALANCE CARRIED FORWARD', '', '', fmtB(p1[p1.length - 1].bal)]])}
<div class="pb"></div><h2>Your Bank Account details</h2>${table(cols, [['', 'BALANCE BROUGHT FORWARD', '', '', fmtB(p1[p1.length - 1].bal)], ...lines(p2), ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', fmtB(close)]])}
<p class="small">HSBC UK Bank plc. Registered in England and Wales. Authorised by the Prudential Regulation Authority.</p>`);
  emit('S02-uk-hsbc-2page-cf-bf-overdrawn', html, rows);
}

// ---------------------------------------------------------------- S03 Canadian chequing, 3 pages, page 2 no headings, opening/closing rows in table
{
  const open = 1820.15;
  const descs = [['Payroll Deposit NORTHERN LIGHTS INC', 1985.40], ['Interac e-Transfer Sent J. TREMBLAY', -250], ['Point of Sale - Interac RETAIL PURCHASE LOBLAWS 1094', -112.67], ['Pre-Authorized Debit HYDRO ONE', -164.20], ['Online Banking transfer - 3341', -600], ['e-Transfer received MIKE CHEN', 40], ['Monthly fee', -16.95], ['Point of Sale - Visa Debit TIM HORTONS #4410', -7.85], ['Pre-Authorized Debit ROGERS WIRELESS', -95.99], ['ATM withdrawal - PR021355', -100], ['Bill Payment TORONTO HYDRO', -88.10], ['Point of Sale - Interac RETAIL PURCHASE SHOPPERS DRUG MART', -43.21]];
  const rows = [];
  for (let i = 0; i < 27; i++) { const [desc, a] = descs[i % descs.length]; rows.push({ date: `2026-10-${String(2 + i).padStart(2, '0')}`, desc, a: Math.round((a + (a < 0 ? -(i % 5) * 0.37 : 0)) * 100) / 100 }); }
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals ($)', r: 1 }, { h: 'Deposits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }];
  const line = x => [monD(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)];
  const t1 = table(cols, [['Oct 1', 'Opening balance', '', '', m2(open)], ...r.slice(0, 12).map(line)]);
  // page 2: same column widths but no heading row
  const t2 = `<table>${'<tr>' + cols.map(c => `<th style="visibility:hidden" class="${c.r ? 'r' : ''}">${c.h}</th>`).join('') + '</tr>'}${r.slice(12, 22).map(line).map(v => `<tr>${v.map((x, i) => `<td class="${cols[i].r ? 'r' : ''}">${x}</td>`).join('')}</tr>`).join('')}</table>`;
  const t3 = table(cols, [...r.slice(22).map(line), ['Oct 31', 'Closing balance', '', '', m2(close)]]);
  const html = page('S03', `<h1>RBC Royal Bank</h1><p>Your account statement<br>From October 1, 2026 to October 31, 2026<br>RBC Day to Day Banking 06702-5123456</p>
<div class="box">Summary of your account for this period<br>${table([{ h: '' }, { h: '', r: 1 }], [['Opening balance on October 1, 2026', '$' + m2(open)], ['Total deposits into your account', '+ ' + m2(sum(rows.filter(x => x.a > 0)))], ['Total withdrawals from your account', '- ' + m2(sum(rows.filter(x => x.a < 0)))], ['Closing balance on October 31, 2026', '= $' + m2(close)]])}</div>
<h2>Details of your account activity</h2>${t1}<p class="small">Continued on next page</p><div class="pb"></div><p>Details of your account activity - continued</p>${t2}<div class="pb"></div><h2>Details of your account activity - continued</h2>${t3}`);
  emit('S03-ca-rbc-3page-no-heading-p2', html, rows);
}

// ---------------------------------------------------------------- S04 AU CommBank, balance with CR, Debit/Credit columns
{
  const open = 2004.10;
  const rows = [{ date: '2026-11-01', desc: 'Direct Credit 301500 WOOLWORTHS PAY', a: 1688.20 }, { date: '2026-11-02', desc: 'Card xx4410 COLES 0745 SYDNEY NS AUS', a: -123.45 }, { date: '2026-11-04', desc: 'Transfer to xx2211 NetBank Rent', a: -1350.00 }, { date: '2026-11-06', desc: 'Direct Debit 062934 ORIGIN ENERGY', a: -211.90 }, { date: '2026-11-09', desc: 'Fast Transfer From J NGUYEN dinner', a: 45.00 }, { date: '2026-11-13', desc: 'Card xx4410 OPAL TRANSPORT SYDNEY', a: -50.00 }, { date: '2026-11-15', desc: 'Direct Credit 301500 WOOLWORTHS PAY', a: 1688.20 }, { date: '2026-11-21', desc: 'Card xx4410 JB HI FI BROADWAY', a: -399.00 }, { date: '2026-11-28', desc: 'Account Fee', a: -4.00 }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const cr = v => '$' + m2(v) + (v >= 0 ? ' CR' : ' DR');
  const html = page('S04', `<h1>Commonwealth Bank</h1><p>Smart Access<br>Statement Period 1 Nov 2026 - 30 Nov 2026<br>BSB 062-000 Account Number 1234 5678</p>
<div class="box">Opening balance ${cr(open)} &nbsp; Total credits $${m2(sum(rows.filter(x => x.a > 0)))} &nbsp; Total debits $${m2(-sum(rows.filter(x => x.a < 0)))} &nbsp; Closing balance ${cr(close)}</div>
${table([{ h: 'Date' }, { h: 'Transaction' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], [['01 Nov', 'OPENING BALANCE', '', '', cr(open)], ...r.map(x => [dMon(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', cr(x.bal)]), ['30 Nov', 'CLOSING BALANCE', '', '', cr(close)]])}`);
  emit('S04-au-commbank-cr-balances', html, rows);
}

// ---------------------------------------------------------------- S05 AU credit card, horizontal payment summary, CR credits
{
  const open = 812.40;
  const rows = [{ date: '2026-10-29', desc: 'PAYMENT RECEIVED, THANK YOU', a: 812.40 }, { date: '2026-10-30', desc: 'WOOLWORTHS 1234 BONDI JUNCTION', a: -88.15 }, { date: '2026-11-02', desc: 'UBER *TRIP HELP.UBER.COM', a: -23.60 }, { date: '2026-11-05', desc: 'QANTAS AIRWAYS MASCOT', a: -642.00 }, { date: '2026-11-08', desc: 'REFUND - MYER SYDNEY CITY', a: 59.95 }, { date: '2026-11-12', desc: 'BUNNINGS 445000 ALEXANDRIA', a: -147.32 }, { date: '2026-11-19', desc: 'NETFLIX.COM MELBOURNE', a: -18.99 }, { date: '2026-11-24', desc: 'INTERNATIONAL TRANSACTION FEE', a: -3.10 }];
  const close = Math.round((open - sum(rows)) * 100) / 100; // owed
  const html = page('S05', `<h1>Westpac Altitude Black Mastercard</h1><p>Statement period 28/10/2026 - 27/11/2026<br>Card number 5163 xxxx xxxx 2210</p>
<table><tr><th>Closing balance</th><th>Minimum payment</th><th>Payment due date</th><th>Credit limit</th></tr><tr><td>$${m2(close)}</td><td>$${m2(Math.max(25, close * 0.02))}</td><td>22/12/2026</td><td>$15,000.00</td></tr></table>
<div class="box">${table([{ h: 'Account summary' }, { h: '', r: 1 }], [['Opening balance', '$' + m2(open)], ['Payments and credits', '$' + m2(sum(rows.filter(x => x.a > 0))) + ' CR'], ['Purchases and charges', '$' + m2(-sum(rows.filter(x => x.a < 0)))], ['Closing balance', '$' + m2(close)]])}</div>
<h2>Transactions</h2>${table([{ h: 'Date' }, { h: 'Transaction details' }, { h: 'Amount (A$)', r: 1 }], rows.map(x => [ddmmyy(x.date).slice(0, 5) + '/' + x.date.slice(2, 4), x.desc, m2(x.a) + (x.a > 0 ? ' CR' : '')]))}
<p class="small">Westpac Banking Corporation ABN 33 007 457 141. Please pay the closing balance by the due date to avoid interest.</p>`);
  emit('S05-au-westpac-card-horizontal-cr', html, rows, { card: true });
}

// ---------------------------------------------------------------- S06 US store card, rewards box, post/trans dates, reference numbers
{
  const open = 245.10;
  const rows = [{ date: '2026-10-28', desc: 'PAYMENT - THANK YOU', a: 245.10 }, { date: '2026-11-02', desc: 'TARGET 00012345 AUSTIN TX', a: -84.21 }, { date: '2026-11-06', desc: 'TARGET.COM * 800-591-3869 MN', a: -112.48 }, { date: '2026-11-09', desc: 'RETURN TARGET 00012345 AUSTIN TX', a: 32.99 }, { date: '2026-11-15', desc: 'TARGET 00045678 ROUND ROCK TX', a: -56.77 }, { date: '2026-11-21', desc: 'TARGET 00012345 AUSTIN TX', a: -64.96 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S06', `<h1>Target Circle Card</h1><p>Statement Closing Date 11/24/2026 &nbsp; Billing Cycle 10/25/2026 - 11/24/2026<br>Account ending in 3341</p>
<div class="flex"><div class="box"><b>Summary of Account Activity</b>${table([{ h: '' }, { h: '', r: 1 }], [['Previous Balance', '$' + m2(open)], ['Payments', '- $' + m2(245.10)], ['Other Credits', '- $' + m2(32.99)], ['Purchases/Debits', '+ $' + m2(84.21 + 112.48 + 56.77 + 64.96)], ['Fees Charged', '+ $0.00'], ['Interest Charged', '+ $0.00'], ['New Balance', '$' + m2(close)]])}</div>
<div class="box"><b>Payment Information</b>${table([{ h: '' }, { h: '', r: 1 }], [['New Balance', '$' + m2(close)], ['Minimum Payment Due', '$29.00'], ['Payment Due Date', '12/20/2026']])}</div>
<div class="box"><b>Your Target Circle Card Savings</b><br>5% savings this period $15.92<br>You saved $187.40 this year</div></div>
<h2>Transaction Detail</h2>${table([{ h: 'Trans Date' }, { h: 'Post Date' }, { h: 'Reference Number' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows.map((x, i) => [mmdd(x.date), mmdd(x.date.slice(0, 8) + String(Math.min(30, +x.date.slice(8) + 1)).padStart(2, '0')), '2469216' + (4410 + i * 37) + 'A7Q', x.desc, x.a > 0 ? '-$' + m2(x.a) : '$' + m2(x.a)]))}
${table([{ h: '' }, { h: '', r: 1 }], [['Total Fees Charged This Period', '$0.00'], ['Total Interest Charged This Period', '$0.00']])}
<h2>Interest Charge Calculation</h2>${table([{ h: 'Type of Balance' }, { h: 'Annual Percentage Rate (APR)' }, { h: 'Balance Subject to Interest Rate', r: 1 }, { h: 'Interest Charge', r: 1 }], [['Purchases', '29.95% (v)', '$0.00', '$0.00']])}`);
  emit('S06-us-store-card-rewards-box', html, rows, { card: true });
}

// ---------------------------------------------------------------- S07 US card with interest table, pending section, horizontal payment box, two cardholders
{
  const open = 1532.10;
  const a = [{ date: '2026-11-03', desc: 'PAYMENT THANK YOU-MOBILE', a: 1200.00 }, { date: '2026-11-02', desc: 'SHELL OIL 57444221 HOUSTON TX', a: -48.22 }, { date: '2026-11-07', desc: 'HEB #412 HOUSTON TX', a: -156.30 }, { date: '2026-11-14', desc: 'AMZN Mktp US*2K4L19 Amzn.com/bill WA', a: -39.99 }, { date: '2026-11-18', desc: 'AMZN Mktp US Refund Amzn.com/bill WA', a: 19.99 }];
  const b = [{ date: '2026-11-05', desc: 'STARBUCKS STORE 08812 HOUSTON TX', a: -6.45 }, { date: '2026-11-11', desc: 'TARGET 00011232 HOUSTON TX', a: -73.18 }, { date: '2026-11-22', desc: 'SPOTIFY USA 877-778-1161 NY', a: -11.99 }];
  const fees = [{ date: '2026-11-24', desc: 'INTEREST CHARGE ON PURCHASES', a: -31.47 }];
  const rows = [...a, ...b, ...fees];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const t = list => list.map(x => [mmdd(x.date), x.desc, x.a > 0 ? '-' + m2(x.a) : m2(x.a)]);
  const html = page('S07', `<h1>Chase Freedom Unlimited</h1><p>Opening/Closing Date 10/25/26 - 11/24/26<br>Account Number: XXXX XXXX XXXX 8812</p>
<table><tr><th>New Balance</th><th>Minimum Payment Due</th><th>Payment Due Date</th></tr><tr><td>$${m2(close)}</td><td>$40.00</td><td>12/21/26</td></tr></table>
<div class="box"><b>ACCOUNT SUMMARY</b>${table([{ h: '' }, { h: '', r: 1 }], [['Previous Balance', '$' + m2(open)], ['Payment, Credits', '-$' + m2(1219.99)], ['Purchases', '+$' + m2(48.22 + 156.30 + 39.99 + 6.45 + 73.18 + 11.99)], ['Interest Charged', '+$31.47'], ['New Balance', '$' + m2(close)], ['Credit Access Line', '$12,000'], ['Available Credit', '$' + m2(12000 - close)]])}</div>
<div class="box"><b>YOUR ULTIMATE REWARDS&reg; SUMMARY</b><br>Previous points balance 12,412<br>+ 1.5% (1.5 Pts)/$1 earned on all purchases 503<br>Total points available for redemption 12,915</div>
<h2>ACCOUNT ACTIVITY</h2>${table([{ h: 'Date of Transaction' }, { h: 'Merchant Name or Transaction Description' }, { h: '$ Amount', r: 1 }], [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...t(a.filter(x => x.a > 0)), ['', '<b>PURCHASE</b>', ''], ['', 'JOHN Q SAMPLE', ''], ...t(a.filter(x => x.a < 0)), ['', '<b>TRANSACTIONS THIS CYCLE (CARD 8812) $' + m2(-sum(a)) + '</b>', ''], ['', 'MARY SAMPLE', ''], ...t(b), ['', '<b>TRANSACTIONS THIS CYCLE (CARD 2093) $' + m2(-sum(b)) + '</b>', ''], ['', '<b>INTEREST CHARGED</b>', ''], ...t(fees), ['', 'TOTAL INTEREST FOR THIS PERIOD', '$31.47']])}
<h2>2026 Totals Year-to-Date</h2>Total fees charged in 2026 $0.00<br>Total interest charged in 2026 $214.66
<h2>INTEREST CHARGES</h2>${table([{ h: 'Balance Type' }, { h: 'Annual Percentage Rate (APR)' }, { h: 'Balance Subject To Interest Rate', r: 1 }, { h: 'Interest Charges', r: 1 }], [['Purchases', '24.99%(v)(d)', '$1,532.10', '$31.47'], ['Cash Advances', '29.99%(v)(d)', '$0.00', '$0.00']])}
<h2>PENDING TRANSACTIONS</h2><p class="small">These transactions have not yet posted and are not included in your balance.</p>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], [['11/23', 'UBER EATS SAN FRANCISCO CA', '24.18'], ['11/24', 'COSTCO WHSE #1104 HOUSTON TX', '212.55']])}`);
  emit('S07-us-card-two-holders-interest-pending', html, rows, { card: true });
}

// ---------------------------------------------------------------- S08 Credit union share savings + dividends, APY lines
{
  const open = 5120.00;
  const rows = [{ date: '2026-11-01', desc: 'Deposit Transfer From Share Draft 0010', a: 250.00 }, { date: '2026-11-09', desc: 'Withdrawal Transfer To Share Draft 0010', a: -400.00 }, { date: '2026-11-15', desc: 'Deposit ACH NAVY FEDERAL PAYROLL', a: 300.00 }, { date: '2026-11-22', desc: 'Withdrawal Home Banking Transfer To Loan 0040', a: -175.35 }, { date: '2026-11-30', desc: 'Dividend Earned', a: 2.14 }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S08', `<h1>Greenway Federal Credit Union</h1><p>Statement Period: 11/01/2026 - 11/30/2026<br>Member Number 448812</p>
<h2>Regular Share Savings 0001</h2>${table([{ h: 'Date' }, { h: 'Transaction Description' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Beginning Balance', '', '', m2(open)], ...r.map(x => [mmdd(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)]), ['11/30', 'Ending Balance', '', '', m2(close)]])}
${table([{ h: '' }, { h: '', r: 1 }], [['Dividends Paid Year to Date', '24.61'], ['Annual Percentage Yield Earned 0.50% from 11/01/2026 through 11/30/2026', '']])}
<p class="small">Federally insured by NCUA.</p>`);
  emit('S08-cu-share-savings-dividends', html, rows);
}

// ---------------------------------------------------------------- S09 India HDFC-like, DD/MM/YY, value dates, ref numbers, summary at bottom
{
  const open = 48210.55;
  const rows = [{ date: '2026-11-01', desc: 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-430512345678-PAYMENT', a: -456.00, ref: '0000430512345678' }, { date: '2026-11-03', desc: 'NEFT CR-HDFC0000001-INFOSYS LIMITED-SALARY NOV', a: 85400.00, ref: 'N307260012345' }, { date: '2026-11-05', desc: 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', a: -5000.00, ref: '0000004521' }, { date: '2026-11-08', desc: 'ACH D- TP ACH ICICI PRUDENTIAL-12345678', a: -12500.00, ref: '0000003300812' }, { date: '2026-11-12', desc: 'POS 512345XXXXXX1234 RELIANCE SMART', a: -2318.40, ref: '0000613212345' }, { date: '2026-11-19', desc: 'IMPS-432112345678-RAHUL SHARMA-SBIN-XXXX1122-RENT', a: -22000.00, ref: '0000432112345678' }, { date: '2026-11-25', desc: 'CREDIT INTEREST CAPITALISED', a: 211.30, ref: '000000000000000' }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S09', `<h1>HDFC BANK LIMITED</h1><p>Statement of account &nbsp; From : 01/11/26 To : 30/11/26<br>Account No : 50100123456789 &nbsp; A/C Open Date : 12/04/2019 &nbsp; IFSC : HDFC0001234<br>Account Type : SAVINGS ACCOUNT - REGULAR</p>
${table([{ h: 'Date' }, { h: 'Narration' }, { h: 'Chq./Ref.No.' }, { h: 'Value Dt' }, { h: 'Withdrawal Amt.', r: 1 }, { h: 'Deposit Amt.', r: 1 }, { h: 'Closing Balance', r: 1 }], r.map(x => [ddmmyy(x.date), x.desc, x.ref, ddmmyy(x.date), x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)]))}
<b>STATEMENT SUMMARY :-</b>${table([{ h: 'Opening Balance', r: 1 }, { h: 'Dr Count', r: 1 }, { h: 'Cr Count', r: 1 }, { h: 'Debits', r: 1 }, { h: 'Credits', r: 1 }, { h: 'Closing Bal', r: 1 }], [[m2(open), '5', '2', m2(-sum(rows.filter(x => x.a < 0))), m2(sum(rows.filter(x => x.a > 0))), m2(close)]])}
<p class="small">Generated On: 01/12/2026. This is a computer generated statement and does not require signature.</p>`);
  emit('S09-in-hdfc-value-dates', html, rows);
}

// ---------------------------------------------------------------- S10 HELOC / line of credit: Advances / Payments / Balance owed
{
  const open = 18250.00; // owed
  const rows = [{ date: '2026-11-04', desc: 'ADVANCE - ONLINE TRANSFER TO CHECKING', a: -3000.00 }, { date: '2026-11-15', desc: 'PAYMENT - THANK YOU', a: 650.00 }, { date: '2026-11-30', desc: 'INTEREST CHARGE', a: -112.45 }];
  let b = open; const rr = rows.map(x => ({ ...x, bal: (b = Math.round((b - x.a) * 100) / 100) })); const close = b;
  const html = page('S10', `<h1>Truist Home Equity Line of Credit</h1><p>Statement period 11/01/2026 - 11/30/2026<br>Account number ****5521 &nbsp; Credit limit $50,000.00</p>
<div class="box">Previous balance $${m2(open)} &nbsp; New balance $${m2(close)} &nbsp; Minimum payment due $412.00 &nbsp; Payment due date 12/25/2026</div>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Previous balance', '', '', m2(open)], ...rr.map(x => [mmdd(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)])])}`);
  emit('S10-us-heloc-advances-payments', html, rows, { liability: true });
}

// ---------------------------------------------------------------- S11 Credit union checking, newest first, single signed Amount column, multi-page with repeated heading
{
  const open = 940.00;
  const base = [['POS DEBIT KROGER #512 COLUMBUS OH', -67.32], ['ACH DEPOSIT OHIO STATE UNIV PAYROLL', 1412.88], ['SHARE DRAFT #2231', -125.00], ['ACH DEBIT AEP OHIO ELECTRIC', -88.04], ['TRANSFER TO SHARE 01', -100.00], ['ATM WITHDRAWAL 4410 N HIGH ST', -60.00], ['POS DEBIT NEW BALANCE STORE 88', -94.99], ['ACH DEBIT GEICO AUTO', -131.20]];
  const rows = []; for (let i = 0; i < 26; i++) { const [desc, a] = base[i % base.length]; rows.push({ date: `2026-11-${String(2 + i).padStart(2, '0')}`, desc, a }); }
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const desc = [...r].reverse();
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }];
  const line = x => [mdy(x.date), x.desc, x.a < 0 ? '-' + m2(x.a) : m2(x.a), m2(x.bal)];
  const html = page('S11', `<h1>Buckeye Community Credit Union</h1><p>Statement Period 11/01/2026 to 11/30/2026<br>Share Draft Checking 0010</p>
<div class="box">Previous Balance ${m2(open)} &nbsp; Deposits ${m2(sum(rows.filter(x => x.a > 0)))} &nbsp; Withdrawals ${m2(-sum(rows.filter(x => x.a < 0)))} &nbsp; New Balance ${m2(close)}</div>
<h2>Transactions (most recent first)</h2>${table(cols, desc.slice(0, 13).map(line))}<div class="pb"></div><h2>Transactions (most recent first)</h2>${table(cols, desc.slice(13).map(line))}`);
  emit('S11-cu-newest-first-signed-2page', html, rows);
}

// ---------------------------------------------------------------- S12 Combined checking + savings (documented limit: must not be green)
{
  const o1 = 1500, o2 = 8000;
  const c = [{ date: '2026-11-02', desc: 'Direct Deposit EMPLOYER INC', a: 1800 }, { date: '2026-11-05', desc: 'Transfer to Savings xx9912', a: -500 }, { date: '2026-11-11', desc: 'Debit Card Purchase SAFEWAY 1123', a: -92.33 }];
  const s = [{ date: '2026-11-05', desc: 'Transfer from Checking xx4410', a: 500 }, { date: '2026-11-30', desc: 'Interest Paid', a: 3.12 }];
  const rc = run(o1, c), rs = run(o2, s);
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }];
  const line = x => [mmdd(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)];
  const html = page('S12', `<h1>Wells Fargo Combined Statement of Accounts</h1><p>Statement period activity summary November 1, 2026 - November 30, 2026</p>
<h2>Everyday Checking 4410</h2><p>Beginning balance on 11/1 $${m2(o1)} &nbsp; Ending balance on 11/30 $${m2(rc[rc.length - 1].bal)}</p>${table(cols, rc.map(line))}
<h2>Way2Save Savings 9912</h2><p>Beginning balance on 11/1 $${m2(o2)} &nbsp; Ending balance on 11/30 $${m2(rs[rs.length - 1].bal)}</p>${table(cols, rs.map(line))}`);
  emit('S12-us-combined-checking-savings', html, [...c, ...s], { combined: true });
}

// ---------------------------------------------------------------- S13 US checking, no running balance, parentheses negatives, charge + reversal of same amount, "Total" merchant
{
  const open = 1000.00;
  const rows = [{ date: '2026-11-02', desc: 'POS PURCHASE BEST BUY 00412', a: -45.00 }, { date: '2026-11-03', desc: 'POS REVERSAL BEST BUY 00412', a: 45.00 }, { date: '2026-11-04', desc: 'TOTAL WINE & MORE 0423', a: -38.70 }, { date: '2026-11-10', desc: 'DIRECT DEP CITY OF DENVER', a: 1622.10 }, { date: '2026-11-12', desc: 'ONLINE TRANSFER TO SAVINGS', a: -300.00 }, { date: '2026-11-18', desc: 'CHECK 2210', a: -75.00 }, { date: '2026-11-25', desc: 'XCEL ENERGY ONLINE PMT', a: -96.40 }, { date: '2026-11-26', desc: 'NEW BALANCE DENVER 210', a: -79.99 }];
  const close = Math.round((open + sum(rows)) * 100) / 100;
  const html = page('S13', `<h1>FirstBank</h1><p>Free Checking &nbsp; Statement period Nov 1, 2026 - Nov 30, 2026</p>
<div class="box">Beginning balance on Nov 1, 2026 $${m2(open)}<br>Ending balance on Nov 30, 2026 $${m2(close)}</div>
${table([{ h: 'Posted' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows.map(x => [monD(x.date), x.desc, x.a < 0 ? '(' + m2(x.a) + ')' : m2(x.a)]))}`);
  emit('S13-us-parens-no-balance-reversal-pair', html, rows);
}

// ---------------------------------------------------------------- S14 UK credit card (Barclaycard-like), minus payments, crossing New Year
{
  const open = 512.30;
  const rows = [{ date: '2025-12-18', desc: 'Payment, thank you', a: 512.30 }, { date: '2025-12-20', desc: 'JOHN LEWIS OXFORD ST LONDON', a: -249.00 }, { date: '2025-12-23', desc: 'TFL TRAVEL CH TFL.GOV.UK/CP', a: -14.40 }, { date: '2025-12-29', desc: 'DELIVEROO LONDON', a: -27.85 }, { date: '2026-01-03', desc: 'NEXT RETAIL LTD REFUND', a: 45.00 }, { date: '2026-01-08', desc: 'BOOTS 1182 LEEDS', a: -12.60 }, { date: '2026-01-12', desc: 'Interest', a: -6.21 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S14', `<h1>Barclaycard Platinum</h1><p>Your statement 15 Dec 2025 - 14 Jan 2026</p>
<div class="box">${table([{ h: '' }, { h: '', r: 1 }], [['Previous balance', '£' + m2(open)], ['Payments and credits', '-£' + m2(557.30)], ['New spending', '£' + m2(249 + 14.4 + 27.85 + 12.6)], ['Interest', '£6.21'], ['New balance', '£' + m2(close)]])}</div>
<div class="box">Minimum payment £25.00 &nbsp; Pay by 08 Feb 2026 &nbsp; Credit limit £4,500.00</div>
<h2>Your transactions</h2>${table([{ h: 'Transaction date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows.map(x => [dMon(x.date), x.desc, x.a > 0 ? '-£' + m2(x.a) : '£' + m2(x.a)]))}`);
  emit('S14-uk-barclaycard-new-year', html, rows, { card: true });
}

// ---------------------------------------------------------------- S15 Capital One 360 style: "+ $" / "- $" amounts, Category column, balance
{
  const open = 3305.42;
  const rows = [{ date: '2026-11-01', desc: 'Deposit from ACME PAYROLL', a: 1250.00, cat: 'Credit' }, { date: '2026-11-03', desc: 'Withdrawal to CHASE CARD PMT', a: -410.22, cat: 'Debit' }, { date: '2026-11-08', desc: 'Debit Card Purchase - TRADER JOES 552', a: -61.38, cat: 'Debit' }, { date: '2026-11-15', desc: 'Deposit from ACME PAYROLL', a: 1250.00, cat: 'Credit' }, { date: '2026-11-17', desc: 'Withdrawal to 360 Performance Savings', a: -1000.00, cat: 'Debit' }, { date: '2026-11-30', desc: 'Monthly Interest Paid', a: 0.27, cat: 'Credit' }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S15', `<h1>Capital One 360 Checking</h1><p>NOV 1 - NOV 30, 2026<br>360 Checking...4410</p>
<div class="box">${table([{ h: 'Opening Balance', r: 1 }, { h: 'Deposits &amp; Credits', r: 1 }, { h: 'Withdrawals &amp; Debits', r: 1 }, { h: 'Closing Balance', r: 1 }], [['$' + m2(open), '+ $' + m2(sum(rows.filter(x => x.a > 0))), '- $' + m2(-sum(rows.filter(x => x.a < 0))), '$' + m2(close)]])}</div>
${table([{ h: 'DATE' }, { h: 'DESCRIPTION' }, { h: 'CATEGORY' }, { h: 'AMOUNT', r: 1 }, { h: 'BALANCE', r: 1 }], [['Nov 1', 'Opening Balance', '', '', '$' + m2(open)], ...r.map(x => [monD(x.date), x.desc, x.cat, (x.a < 0 ? '- $' : '+ $') + m2(x.a), '$' + m2(x.bal)]), ['Nov 30', 'Closing Balance', '', '', '$' + m2(close)]])}`);
  emit('S15-us-capone360-plusminus-category', html, rows);
}

// ---------------------------------------------------------------- S16 Discover-style card: category sub-headings inline, payments with minus, cashback box
{
  const open = 1000.00;
  const rows = [{ date: '2026-11-01', desc: 'INTERNET PAYMENT - THANK YOU', a: 1000.00 }, { date: '2026-11-03', desc: 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', a: 25.00 }, { date: '2026-11-04', desc: 'KROGER #0512 COLUMBUS OH', a: -132.18 }, { date: '2026-11-09', desc: 'SHELL OIL 1244 COLUMBUS OH', a: -41.02 }, { date: '2026-11-12', desc: 'DELTA AIR 0062391827 ATLANTA GA', a: -388.60 }, { date: '2026-11-20', desc: 'AMC THEATRES 0412 COLUMBUS OH', a: -31.50 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const t = list => list.map(x => [monD(x.date), x.desc, x.a > 0 ? '-$' + m2(x.a) : '$' + m2(x.a)]);
  const html = page('S16', `<h1>Discover it Card</h1><p>Open Date: Oct 24, 2026 - Close Date: Nov 23, 2026<br>Account ending in 6011</p>
<div class="flex"><div class="box">${table([{ h: 'ACCOUNT SUMMARY' }, { h: '', r: 1 }], [['Previous Balance', '$' + m2(open)], ['Payments and Credits', '-$' + m2(1025)], ['Purchases', '+$' + m2(132.18 + 41.02 + 388.6 + 31.5)], ['Interest Charged', '+$0.00'], ['New Balance', '$' + m2(close)]])}</div>
<div class="box">Minimum Payment Due $35.00<br>Payment Due Date Dec 18, 2026<br>Credit Line $9,500</div>
<div class="box"><b>Cashback Bonus</b><br>Opening Balance $25.00<br>Earned this period $9.34<br>Redeemed this period -$25.00<br>Cashback Bonus Balance $9.34</div></div>
<h2>Transactions</h2>${table([{ h: 'Trans. date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], [['', '<b>PAYMENTS AND CREDITS</b>', ''], ...t(rows.slice(0, 2)), ['', '<b>Supermarkets</b>', ''], ...t(rows.slice(2, 3)), ['', '<b>Gasoline</b>', ''], ...t(rows.slice(3, 4)), ['', '<b>Travel/Entertainment</b>', ''], ...t(rows.slice(4))])}
<p class="small">TOTAL FEES FOR THIS PERIOD $0.00 &nbsp; TOTAL INTEREST FOR THIS PERIOD $0.00</p>`);
  emit('S16-us-discover-category-cashback', html, rows, { card: true });
}

// ---------------------------------------------------------------- S17 UK building society savings, no headings on page 2, brought forward, interest
{
  const open = 10250.00;
  const rows = []; const ds = [['Transfer in from current account', 200], ['Withdrawal to current account', -150], ['Standing order receipt M SMITH', 50]];
  for (let i = 0; i < 22; i++) { const [desc, a] = ds[i % 3]; rows.push({ date: `2026-10-${String(1 + i).padStart(2, '0')}`, desc, a }); }
  rows.push({ date: '2026-10-31', desc: 'Interest', a: 18.42 });
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Money out', r: 1 }, { h: 'Money in', r: 1 }, { h: 'Balance', r: 1 }];
  const line = x => [ddmmyy(x.date).slice(0, 6) + '2026', x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', m2(x.bal)];
  const html = page('S17', `<h1>Nationwide Building Society</h1><p>Flex Instant Saver<br>Statement date 31 October 2026 &nbsp; Statement period 01/10/2026 to 31/10/2026</p>
${table(cols, [['', 'Balance brought forward', '', '', m2(open)], ...r.slice(0, 12).map(line)])}<div class="pb"></div>
<table>${r.slice(12).map(line).map(v => `<tr>${v.map((x, i) => `<td class="${cols[i].r ? 'r' : ''}" style="width:${[12, 48, 13, 13, 14][i]}%">${x}</td>`).join('')}</tr>`).join('')}<tr><td></td><td>Balance carried forward</td><td></td><td></td><td class="r">${m2(close)}</td></tr></table>`);
  emit('S17-uk-building-society-p2-no-heading', html, rows);
}

// ---------------------------------------------------------------- S18 Card statement where every amount is positive with a payments section and a purchases section (sectioned card)
{
  const open = 640.00;
  const pays = [{ date: '2026-11-06', desc: 'ONLINE PAYMENT RECEIVED', a: 640.00 }, { date: '2026-11-14', desc: 'CREDIT - RETURNED MERCHANDISE MACYS', a: 54.00 }];
  const purch = [{ date: '2026-11-02', desc: 'MACYS 0412 KING OF PRUSSIA PA', a: -210.40 }, { date: '2026-11-09', desc: 'MACYS.COM 800-289-6229 OH', a: -88.00 }, { date: '2026-11-21', desc: 'MACYS 0412 KING OF PRUSSIA PA', a: -45.25 }];
  const rows = [...pays, ...purch];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const sec = (t, list) => `<h2>${t}</h2>` + table([{ h: 'Trans Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], [...list.map(x => [mmdd(x.date), x.desc, '$' + m2(x.a)]), ['', 'Total ' + t, '$' + m2(-sum(list) * -1)]]);
  const html = page('S18', `<h1>Macy's Credit Card</h1><p>Billing Period 10/26/2026 to 11/25/2026</p>
<div class="box">Previous Balance $${m2(open)} &nbsp; Payments $${m2(640)} &nbsp; Credits $${m2(54)} &nbsp; Purchases $${m2(343.65)} &nbsp; New Balance $${m2(close)}<br>Minimum Payment Due $27.00 &nbsp; Payment Due Date 12/20/2026</div>
${sec('Payments and Credits', pays)}${sec('Purchases and Adjustments', purch)}`);
  emit('S18-us-store-card-sectioned-positive', html, rows, { card: true });
}

fs.writeFileSync(DIR + 'expected.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length + ' statements written');
