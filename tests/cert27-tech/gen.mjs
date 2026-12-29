// cert27: synthetic statements written as HTML, printed to PDF by headless Chrome.
// Each probe writes <name>.html, <name>.pdf and <name>.json (expected rows in import convention:
// money into the account positive; for cards, charges negative and payments/credits positive).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const DIR = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const d$ = v => '$' + m(v);
const sgn = v => (v < 0 ? '-' : '') + m(v);
const inr = v => { const [i, f] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + f; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mdy = (iso, yy) => { const [y, mo, d] = iso.split('-'); return yy === 'none' ? `${mo}/${d}` : yy === 2 ? `${mo}/${d}/${y.slice(2)}` : `${mo}/${d}/${y}`; };
const dmon = iso => { const [, mo, d] = iso.split('-'); return `${d} ${MON[+mo - 1]}`; };
const mond = iso => { const [, mo, d] = iso.split('-'); return `${MON[+mo - 1]} ${+d}`; };
const dmy2 = iso => { const [y, mo, d] = iso.split('-'); return `${d}/${mo}/${y.slice(2)}`; };
const sum = a => Math.round(a.reduce((s, x) => s + x, 0) * 100) / 100;
const r2 = v => Math.round(v * 100) / 100;

const CSS = `@page{size:Letter;margin:0.5in} body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#111}
table{border-collapse:collapse;margin:4px 0 10px} th{font-weight:bold;border-bottom:1px solid #444;padding:2px 5px;text-align:left}
td{padding:2px 5px;vertical-align:top} .r{text-align:right} h1{font-size:13pt;margin:0 0 4px} h2{font-size:10pt;margin:10px 0 2px} h3{font-size:9pt;margin:8px 0 2px}
.pb{page-break-after:always} .box{border:1px solid #999;padding:4px 8px;margin:4px 0} .small{font-size:7pt;color:#444}`;
const page = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
// cols: [header, widthPx, 'r'?]; rows: arrays of cell strings
const tbl = (cols, rows, head = true) => `<table>${head ? `<thead><tr>${cols.map(([h, w, a]) => `<th style="width:${w}px"${a ? ' class="r"' : ''}>${h}</th>`).join('')}</tr></thead>` : `<colgroup>${cols.map(([, w]) => `<col style="width:${w}px">`).join('')}</colgroup>`}<tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td${cols[i] && cols[i][2] ? ' class="r"' : ''}>${v ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const kv = rows => `<table>${rows.map(([k, v]) => `<tr><td style="width:220px">${k}</td><td class="r" style="width:110px">${v}</td></tr>`).join('')}</table>`;

const probes = [];
const add = (name, kind, html, rows, extra = {}) => probes.push({ name, kind, html, rows, ...extra });

// ---------------------------------------------------------------- P01 US checking, Chase-style sections, 2 pages, continued heading, checks, daily balance grid
{
  const open = 4102.33;
  const dep = [['2026-02-03', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2125.00], ['2026-02-13', 'Remote Online Deposit 1', 310.45], ['2026-02-17', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2125.00]];
  const chk = [['1041', '2026-02-09', 300.00], ['1042', '2026-02-17', 125.00], ['1044', '2026-02-24', 61.80]];
  const atm = [['2026-02-02', 'Card Purchase 01/31 Whole Foods Market Chicago IL Card 4417', 86.12], ['2026-02-04', 'Card Purchase 02/03 Shell Oil 57444 Evanston IL Card 4417', 41.07], ['2026-02-06', 'ATM Withdrawal 02/06 1200 N Clark St Chicago IL Card 4417', 100.00],
    ['2026-02-10', 'Card Purchase 02/09 Target T-1923 Chicago IL Card 4417', 54.38], ['2026-02-12', 'Card Purchase 02/11 Uber *Trip Help.Uber.Com CA Card 4417', 18.90], ['2026-02-15', 'Card Purchase 02/14 Trader Joe\'s #688 Chicago IL Card 4417', 72.44],
    ['2026-02-18', 'Card Purchase 02/17 Walgreens #4410 Chicago IL Card 4417', 12.99], ['2026-02-21', 'Card Purchase 02/20 Amazon.Com*Rt4Kd7 Amzn.Com/Bill WA Card 4417', 33.15], ['2026-02-25', 'Card Purchase 02/24 Total Wine & More Chicago IL Card 4417', 47.60]];
  const ele = [['2026-02-05', 'ComEd Pay Bill PPD ID: 2360938600', 112.40], ['2026-02-11', 'Zelle Payment To Maria Lopez Jpm99b1cxz', 250.00], ['2026-02-20', 'Nelnet Loan Payments PPD ID: 9102000001', 227.72], ['2026-02-26', 'Online Transfer To Sav ...8812 Transaction#: 1234567', 1050.00]];
  const fees = [['2026-02-27', 'Monthly Service Fee', 12.00]];
  const rows = [...dep.map(([d, s, a]) => ({ d, a })), ...chk.map(([, d, a]) => ({ d, a: -a })), ...atm.map(([d, s, a]) => ({ d, a: -a })), ...ele.map(([d, s, a]) => ({ d, a: -a })), ...fees.map(([d, s, a]) => ({ d, a: -a }))];
  const close = r2(open + sum(rows.map(r => r.a)));
  const all = [...rows].sort((a, b) => a.d.localeCompare(b.d)); let bal = open; const daily = new Map(); for (const r of all) { bal = r2(bal + r.a); daily.set(r.d, bal); }
  const grid = [...daily]; const gr = []; for (let i = 0; i < grid.length; i += 3) gr.push(grid.slice(i, i + 3).flatMap(([d, b]) => [mdy(d, 'none'), d$(b)]));
  const C = [['DATE', 60], ['DESCRIPTION', 400], ['AMOUNT', 90, 'r']];
  const html = page(`<h1>Lakeshore National Bank</h1><p>February 1, 2026 through February 27, 2026<br>Primary Account: 000000483921177</p>
  <h2>CHECKING SUMMARY &nbsp; Total Checking</h2><table><tr><th></th><th class="r">INSTANCES</th><th class="r">AMOUNT</th></tr>
  <tr><td style="width:240px">Beginning Balance</td><td></td><td class="r" style="width:100px">${d$(open)}</td></tr>
  <tr><td>Deposits and Additions</td><td class="r">3</td><td class="r">${m(sum(dep.map(x => x[2])))}</td></tr>
  <tr><td>Checks Paid</td><td class="r">3</td><td class="r">-${m(sum(chk.map(x => x[2])))}</td></tr>
  <tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">9</td><td class="r">-${m(sum(atm.map(x => x[2])))}</td></tr>
  <tr><td>Electronic Withdrawals</td><td class="r">4</td><td class="r">-${m(sum(ele.map(x => x[2])))}</td></tr>
  <tr><td>Fees</td><td class="r">1</td><td class="r">-12.00</td></tr>
  <tr><td>Ending Balance</td><td class="r">20</td><td class="r">${d$(close)}</td></tr></table>
  <h3>DEPOSITS AND ADDITIONS</h3>${tbl(C, [...dep.map(([d, s, a], i) => [mdy(d, 'none'), s, i ? m(a) : d$(a)]), ['', '<b>Total Deposits and Additions</b>', '<b>' + d$(sum(dep.map(x => x[2]))) + '</b>']])}
  <h3>CHECKS PAID</h3>${tbl([['CHECK NO.', 70], ['DESCRIPTION', 200], ['DATE PAID', 80], ['AMOUNT', 90, 'r']], [...chk.map(([n, d, a]) => [n + (n === '1044' ? ' *' : '') + ' ^', '', mdy(d, 'none'), d$(a)]), ['', '<b>Total Checks Paid</b>', '', '<b>' + d$(sum(chk.map(x => x[2]))) + '</b>']])}
  <p class="small">If you see a description in the Checks Paid section, it means that we received only electronic information about the check, not the original or an image of the check.<br>* All of your recent checks may not be on this statement, either because they haven't cleared yet or they were listed on one of your previous statements.</p>
  <h3>ATM &amp; DEBIT CARD WITHDRAWALS</h3>${tbl(C, atm.slice(0, 5).map(([d, s, a], i) => [mdy(d, 'none'), s, i ? m(a) : d$(a)]))}
  <p class="small">Page 1 of 2</p><div class="pb"></div>
  <p>February 1, 2026 through February 27, 2026 &nbsp; Account Number: 000000483921177</p>
  <h3>ATM &amp; DEBIT CARD WITHDRAWALS (continued)</h3>${tbl(C, [...atm.slice(5).map(([d, s, a]) => [mdy(d, 'none'), s, m(a)]), ['', '<b>Total ATM &amp; Debit Card Withdrawals</b>', '<b>' + d$(sum(atm.map(x => x[2]))) + '</b>']])}
  <h3>ELECTRONIC WITHDRAWALS</h3>${tbl(C, [...ele.map(([d, s, a], i) => [mdy(d, 'none'), s, i ? m(a) : d$(a)]), ['', '<b>Total Electronic Withdrawals</b>', '<b>' + d$(sum(ele.map(x => x[2]))) + '</b>']])}
  <h3>FEES</h3>${tbl(C, [...fees.map(([d, s, a]) => [mdy(d, 'none'), s, d$(a)]), ['', '<b>Total Fees</b>', '<b>$12.00</b>']])}
  <p class="small">Your Monthly Service Fee was not waived because your balance fell below $1,500.00.</p>
  <h3>DAILY ENDING BALANCE</h3>${tbl([['DATE', 50], ['AMOUNT', 80, 'r'], ['DATE', 50], ['AMOUNT', 80, 'r'], ['DATE', 50], ['AMOUNT', 80, 'r']], gr)}
  <p class="small">Page 2 of 2</p>`);
  add('p01-us-chase-sections-2pages', 'bank', html, rows);
}

// ---------------------------------------------------------------- P02 UK current account, date once per day, balance at end of day, carried/brought forward
{
  const open = 1204.18;
  const days = [
    ['2026-03-02', [['Card payment to TESCO STORES 3291', -42.17], ['Card payment to PRET A MANGER', -6.85]]],
    ['2026-03-03', [['Direct debit to THAMES WATER', -38.00]]],
    ['2026-03-05', [['Bank credit HARGREAVE SALARIES', 2450.00], ['Standing order to J SMITH RENT', -950.00]]],
    ['2026-03-09', [['Card payment to TFL TRAVEL CH', -14.30], ['Card payment to SAINSBURYS S/MKTS', -61.22], ['Cash machine withdrawal LINK 09MAR', -40.00]]],
    ['2026-03-12', [['Direct debit to OCTOPUS ENERGY', -96.50]]],
    ['2026-03-16', [['Card payment to AMAZON.CO.UK*RT3', -23.99], ['Refund from AMAZON.CO.UK', 23.99]]],
    ['2026-03-20', [['Transfer from MR A JONES SAVINGS', 300.00], ['Card payment to TOTAL ENERGIES 41', -55.10]]],
    ['2026-03-24', [['Direct debit to VODAFONE LTD', -32.00], ['Card payment to BOOTS 1182', -8.49]]],
    ['2026-03-27', [['Card payment to JOHN LEWIS', -129.00]]],
    ['2026-03-30', [['Monthly account fee', -5.00], ['Interest paid', 0.42]]]];
  const rows = []; let bal = open; const lines = [];
  for (const [d, list] of days) list.forEach(([s, a], i) => { bal = r2(bal + a); rows.push({ d, a }); lines.push({ d: i ? '' : dmon(d), s, out: a < 0 ? m(a) : '', inn: a > 0 ? m(a) : '', bal: i === list.length - 1 ? m(bal) : '' }); });
  const close = bal; const tin = sum(rows.filter(r => r.a > 0).map(r => r.a)), tout = -sum(rows.filter(r => r.a < 0).map(r => r.a));
  const C = [['Date', 55], ['Description', 300], ['Money out £', 80, 'r'], ['Money in £', 80, 'r'], ['Balance £', 80, 'r']];
  const cut = 9; let bcf = open; for (let i = 0; i < cut; i++) bcf = r2(bcf + rows[i].a);
  // carried forward balance at row cut: make sure the cut falls at a day end (rows[cut-1] has a balance)
  const r1 = lines.slice(0, cut), rr = lines.slice(cut);
  const html = page(`<h1>Northgate Bank plc</h1><p>Mr A Jones &nbsp; Sort code 20-45-77 &nbsp; Account number 41551890</p><p>Your statement &nbsp; 1 March 2026 to 31 March 2026</p>
  <div class="box">${kv([['Start balance', '£' + m(open)], ['Money in', '£' + m(tin)], ['Money out', '£' + m(tout)], ['End balance', '£' + m(close)]])}</div>
  <h2>Your transactions</h2>${tbl(C, [['01 Mar', 'Start balance', '', '', m(open)], ...r1.map(x => [x.d, x.s, x.out, x.inn, x.bal]), ['', 'Balance carried forward', '', '', m(bcf)]])}
  <p class="small">Northgate Bank plc is authorised by the Prudential Regulation Authority. Page 1 of 2</p><div class="pb"></div>
  <p>Mr A Jones &nbsp; Sort code 20-45-77 &nbsp; Account number 41551890 &nbsp; 1 March 2026 to 31 March 2026</p>
  ${tbl(C, [['', 'Balance brought forward', '', '', m(bcf)], ...rr.map(x => [x.d, x.s, x.out, x.inn, x.bal]), ['31 Mar', 'End balance', '', '', m(close)]])}<p class="small">Page 2 of 2</p>`);
  if (!lines[cut - 1].bal) throw new Error('p02 cut not at day end');
  add('p02-uk-once-per-day-cf-bf', 'bank', html, rows);
}

// ---------------------------------------------------------------- P03 Canada chequing, Mon d dates, opening/closing in table, date once per day
{
  const open = 3512.90;
  const days = [['2026-03-02', [['e-Transfer sent J Tremblay', -120.00], ['Interac purchase - 4410 METRO 112', -64.33]]], ['2026-03-04', [['Payroll deposit MAPLE LOGISTICS', 1430.00]]],
    ['2026-03-06', [['Online Banking payment - 4417 HYDRO QUEBEC', -88.21]]], ['2026-03-10', [['Visa Debit purchase - 2210 TIM HORTONS #3', -7.45], ['Monthly fee', -4.00]]],
    ['2026-03-13', [['Cheque - 088', -650.00]]], ['2026-03-18', [['Payroll deposit MAPLE LOGISTICS', 1430.00], ['Pre-authorized payment ROGERS', -95.40]]],
    ['2026-03-23', [['Interac purchase - 9921 COSTCO W512', -212.70], ['e-Transfer received K Singh', 45.00]]], ['2026-03-30', [['Insurance BELAIR DIRECT', -142.18]]]];
  const rows = []; let bal = open; const out = [];
  for (const [d, list] of days) list.forEach(([s, a], i) => { bal = r2(bal + a); rows.push({ d, a }); out.push([i ? '' : `${String(+d.slice(8)).padStart(2, '0')} ${MON[+d.slice(5, 7) - 1]}`, s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', i === list.length - 1 ? m(bal) : '']); });
  const close = bal;
  const html = page(`<h1>Royal Maple Bank</h1><p>Your account statement &nbsp; From March 1, 2026 to March 31, 2026</p><p>Your Day to Day Banking chequing account 01234-5098765</p>
  <div class="box">${kv([['Your opening balance on March 1, 2026', '$' + m(open)], ['Total deposits into your account', '+ ' + m(sum(rows.filter(r => r.a > 0).map(r => r.a)))], ['Total withdrawals from your account', '- ' + m(-sum(rows.filter(r => r.a < 0).map(r => r.a)))], ['Your closing balance on March 31, 2026', '= $' + m(close)]])}</div>
  <h2>Details of your account activity</h2>${tbl([['Date', 50], ['Description', 300], ['Cheques &amp; Debits ($)', 95, 'r'], ['Deposits &amp; Credits ($)', 95, 'r'], ['Balance ($)', 80, 'r']], [['01 Mar', 'Opening balance', '', '', m(open)], ...out, ['31 Mar', 'Closing balance', '', '', m(close)]])}`);
  add('p03-ca-chequing-mon-d', 'bank', html, rows);
}

// ---------------------------------------------------------------- P04 Australia, CR/DR balances, overdrawn, OPENING/CLOSING rows
{
  const open = 312.40;
  const tx = [['2026-04-01', 'Direct Debit 402211 TELSTRA', -89.00], ['2026-04-03', 'Wdl ATM CBA ATM PARRAMATTA', -260.00], ['2026-04-07', 'Transfer From J CITIZEN NetBank Rent share', 650.00], ['2026-04-09', 'COLES 0754 PARRAMATTA AUS Card xx8812', -118.42],
    ['2026-04-14', 'Salary ACME PTY LTD', 2210.55], ['2026-04-17', 'BPAY SYDNEY WATER', -132.80], ['2026-04-21', 'WOOLWORTHS 1233 PARRAMATTA Card xx8812', -76.05], ['2026-04-28', 'Account Fee', -4.00]];
  let bal = open; const out = []; const rows = [];
  for (const [d, s, a] of tx) { bal = r2(bal + a); rows.push({ d, a }); out.push([dmon(d) + ' 2026', s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', '$' + m(bal) + (bal < 0 ? ' DR' : ' CR')]); }
  const html = page(`<h1>Harbour Commonwealth Bank</h1><p>Statement Period 1 Apr 2026 - 30 Apr 2026 &nbsp; BSB 062-114 &nbsp; Account Number 1045 2231</p><p>Smart Access account</p>
  ${tbl([['Date', 75], ['Transaction', 290], ['Debit', 75, 'r'], ['Credit', 75, 'r'], ['Balance', 95, 'r']], [['01 Apr 2026', 'OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...out, ['30 Apr 2026', 'CLOSING BALANCE', '', '', '$' + m(bal) + ' CR']])}
  <p class="small">Opening balance - Total debits + Total credits = Closing balance</p>`);
  add('p04-au-cr-dr-balances-overdrawn', 'bank', html, rows);
}

// ---------------------------------------------------------------- P05 India HDFC-style, dd/mm/yy, wrapped narration, Value Dt, Indian grouping, summary at end
{
  const open = 45210.55;
  const tx = [['2026-03-01', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-', '608412345678-PAYMENT FROM PHONE', '0000608412345678', -486.00], ['2026-03-02', 'NEFT CR-HDFC0000240-ACME SOFTWARE PVT', 'LTD-SALARY MAR 2026', 'N061260123456789', 125000.00],
    ['2026-03-04', 'ACH D- TP ACH BAJAJ FINANCE-', 'P400H3KL0001', '0000004122211', -8420.00], ['2026-03-07', 'POS 416021XXXXXX1234 RELIANCE', 'SMART BAZAAR', '0000106621988', -3312.75], ['2026-03-11', 'ATW-416021XXXXXX1234-S1ACMU01-MUMBAI', '', '0000000004410', -10000.00],
    ['2026-03-15', 'IMPS-606512345678-RAHUL SHARMA-SBIN-', 'XXXXXXX4512-RENT SHARE', '0000606512345678', 15500.00], ['2026-03-20', 'UPI-ZEPTO MARKETPLACE PRIVAT-', 'ZEPTO.PAYU@AXISBANK-UTIB0000100-', '0000607912345611', -1201.30], ['2026-03-28', 'CREDIT INTEREST CAPITALISED', '', '000000000000000', 214.00]];
  let bal = open; const out = []; const rows = [];
  for (const [d, s1, s2, ref, a] of tx) { bal = r2(bal + a); rows.push({ d, a }); out.push([dmy2(d), s1 + (s2 ? '<br>' + s2 : ''), ref, dmy2(d), a < 0 ? inr(a) : '', a > 0 ? inr(a) : '', inr(bal)]); }
  const debits = -sum(rows.filter(r => r.a < 0).map(r => r.a)), credits = sum(rows.filter(r => r.a > 0).map(r => r.a));
  const html = page(`<h1>Hind Deposit Bank Ltd</h1><p>Account Branch: ANDHERI EAST &nbsp; IFSC: HDBK0000240 &nbsp; Account No: 50100123456789 &nbsp; Currency: INR</p><p>Statement From : 01/03/2026 To : 31/03/2026</p>
  ${tbl([['Date', 50], ['Narration', 230], ['Chq./Ref.No.', 105], ['Value Dt', 50], ['Withdrawal Amt.', 75, 'r'], ['Deposit Amt.', 75, 'r'], ['Closing Balance', 80, 'r']], out)}
  <h3>STATEMENT SUMMARY :-</h3>${tbl([['Opening Balance', 115, 'r'], ['Dr Count', 60, 'r'], ['Cr Count', 60, 'r'], ['Debits', 90, 'r'], ['Credits', 90, 'r'], ['Closing Bal', 100, 'r']], [[inr(open), '5', '3', inr(debits), inr(credits), inr(bal)]])}
  <p class="small">Generated On: 01-Apr-2026 &nbsp; Generated By: 50100123456789 &nbsp; Requesting Branch Code: NET</p>`);
  add('p05-in-hdfc-wrapped-valuedt', 'bank', html, rows);
}

// ---------------------------------------------------------------- P06 US credit card, Chase-style summary + sections + interest table + YTD box
{
  const prev = 1245.67;
  const pay = [['2026-02-15', 'Payment Thank You-Mobile', -1200.00], ['2026-02-20', 'AMAZON MKTPL*RT77 Amzn.com/bill WA', -100.00]];
  const pur = [['2026-02-05', 'STARBUCKS STORE 03341 SEATTLE WA', 6.45], ['2026-02-06', 'DELTA AIR 0062384122918 DELTA.COM GA', 412.30], ['2026-02-09', 'AMAZON MKTPL*RT1B2 Amzn.com/bill WA', 64.99], ['2026-02-12', 'COSTCO WHSE #0113 KIRKLAND WA', 233.18],
    ['2026-02-18', 'NETFLIX.COM NETFLIX.COM CA', 15.49], ['2026-02-22', 'SHELL OIL 57442211 SEATTLE WA', 48.20], ['2026-02-27', 'UBER *EATS PENDING.UBER.COM CA', 31.60], ['2026-03-01', 'SQ *BLUE BOTTLE COFFEE Oakland CA', 9.75]];
  const interest = [['2026-03-03', 'PURCHASE INTEREST CHARGE', 18.42]];
  const rows = [...pay, ...pur, ...interest].map(([d, s, a]) => ({ d, a: -a }));
  const newBal = r2(prev + sum([...pay, ...pur, ...interest].map(x => x[2])));
  const A = [['Date of Transaction', 85], ['Merchant Name or Transaction Description', 330], ['$ Amount', 80, 'r']];
  const html = page(`<h1>Evergreen Sapphire Card</h1><p>Manage your account online at www.evergreencard.example</p>
  <div class="box"><h3>ACCOUNT SUMMARY</h3>${kv([['Previous Balance', d$(prev)], ['Payment, Credits', '-' + d$(1300)], ['Purchases', '+' + d$(sum(pur.map(x => x[2])))], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '+' + d$(18.42)], ['New Balance', d$(newBal)], ['Opening/Closing Date', '02/04/26 - 03/03/26'], ['Credit Access Line', '$8,000'], ['Available Credit', d$(8000 - newBal)]])}</div>
  <div class="box"><h3>PAYMENT INFORMATION</h3>${kv([['New Balance', d$(newBal)], ['Payment Due Date', '03/31/26'], ['Minimum Payment Due', '$40.00']])}<p class="small">Late Payment Warning: If we do not receive your minimum payment by the date listed above, you may have to pay a late fee of up to $41.00.</p></div>
  <h2>ACCOUNT ACTIVITY</h2>${tbl(A, [[ '', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(([d, s, a]) => [mdy(d, 'none'), s, sgn(a)]), ['', '<b>PURCHASE</b>', ''], ...pur.map(([d, s, a]) => [mdy(d, 'none'), s, sgn(a)]), ['', '<b>INTEREST CHARGED</b>', ''], ...interest.map(([d, s, a]) => [mdy(d, 'none'), s, sgn(a)]), ['', 'TOTAL INTEREST FOR THIS PERIOD', d$(18.42)]])}
  <h3>2026 Totals Year-to-Date</h3>${kv([['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$31.07']])}
  <h3>INTEREST CHARGES</h3>${tbl([['Balance Type', 150], ['Annual Percentage Rate (APR)', 130, 'r'], ['Balance Subject To Interest Rate', 130, 'r'], ['Interest Charges', 90, 'r']], [['PURCHASES', '', '', ''], ['Purchases', '22.49%(v)(d)', '$982.10', '$18.42'], ['Cash Advances', '29.24%(v)(d)', '-0-', '-0-']])}`);
  add('p06-us-card-chase-sections', 'card', html, rows);
}

// ---------------------------------------------------------------- P07 Citi-style card, horizontal summary, Sale/Post date, payments negative
{
  const prev = 2013.45;
  const pay = [['2026-02-20', '2026-02-20', 'ONLINE PAYMENT, THANK YOU', -2013.45]], cred = [['2026-02-24', '2026-02-25', 'HOME DEPOT 0461 ATLANTA GA RETURN', -54.20]];
  const pur = [['2026-02-10', '2026-02-11', 'KROGER #412 ATLANTA GA', 143.18], ['2026-02-14', '2026-02-15', 'HOME DEPOT 0461 ATLANTA GA', 302.67], ['2026-02-19', '2026-02-20', 'SPOTIFY USA 877-778-1161 NY', 11.99], ['2026-02-27', '2026-02-28', 'MARRIOTT ORLANDO FL', 689.40], ['2026-03-04', '2026-03-05', 'CHEVRON 0207712 DECATUR GA', 52.11], ['2026-03-08', '2026-03-09', 'WHOLEFDS ATL 10233 ATLANTA GA', 287.98]];
  const P = sum(pur.map(x => x[3])), newBal = r2(prev - 2013.45 - 54.20 + P);
  const rows = [...pay, ...cred, ...pur].map(([d, , , a]) => ({ d, a: -a }));
  const T = [['Sale', 50], ['Post', 50], ['Description', 340], ['Amount', 80, 'r']];
  const html = page(`<h1>Peachtree Rewards+ Card</h1><p>Billing Period: 02/10/26-03/10/26 &nbsp; Account number ending in: 4417</p>
  <table><tr>${['Previous balance', 'Payments', 'Credits', 'Purchases', 'Cash advances', 'Fees', 'Interest', 'New balance'].map(h => `<td style="width:70px" class="r">${h}</td>`).join('')}</tr>
  <tr>${[d$(prev), '-' + d$(2013.45), '-' + d$(54.20), '+' + d$(P), '+$0.00', '+$0.00', '+$0.00', d$(newBal)].map(v => `<td class="r"><b>${v}</b></td>`).join('')}</tr></table>
  <div class="box">${kv([['Minimum payment due', '$41.00'], ['Payment due date', 'April 5, 2026'], ['Credit Limit', '$12,500'], ['Available credit', d$(12500 - newBal)]])}</div>
  <h2>Account Summary</h2><h3>Payments, Credits and Adjustments</h3>${tbl(T, [...pay, ...cred].map(([s, p, ds, a]) => [mdy(s, 'none'), mdy(p, 'none'), ds, '-' + d$(a)]))}
  <h3>Standard Purchases</h3>${tbl(T, pur.map(([s, p, ds, a]) => [mdy(s, 'none'), mdy(p, 'none'), ds, d$(a)]))}
  <h3>Fees Charged</h3>${tbl(T, [['', '', 'TOTAL FEES FOR THIS PERIOD', '$0.00']])}
  <h3>Interest Charged</h3>${tbl(T, [['', '', 'TOTAL INTEREST FOR THIS PERIOD', '$0.00']])}`);
  add('p07-us-card-horizontal-sale-post', 'card', html, rows);
}

// ---------------------------------------------------------------- P08 Amex-style business card, two cardmembers with subtotals
{
  const prev = 4560.12;
  const pays = [['2026-02-14', 'ONLINE PAYMENT - THANK YOU', -4560.12]], creds = [['2026-02-20', 'DELTA AIR LINES ATLANTA GA CREDIT', -50.00]];
  const c1 = [['2026-02-03', 'ADOBE *CREATIVE CLD SAN JOSE CA', 59.99], ['2026-02-09', 'UNITED AIRLINES HOUSTON TX', 640.20], ['2026-02-17', 'HILTON GARDEN INN CHICAGO IL', 512.84], ['2026-02-25', 'LYFT *RIDE SAN FRANCISCO CA', 27.37]];
  const c2 = [['2026-02-05', 'STAPLES 00112 BOSTON MA', 88.41], ['2026-02-11', 'ZOOM.US 888-799-9666 CA', 15.99], ['2026-02-19', 'FEDEX 77219922 MEMPHIS TN', 46.12], ['2026-02-27', 'GOOGLE *GSUITE CC@GOOGLE.COM CA', 72.00]];
  const nc = sum([...c1, ...c2].map(x => x[2])); const newBal = r2(prev - 4560.12 - 50 + nc);
  const rows = [...pays, ...creds, ...c1, ...c2].map(([d, s, a]) => ({ d, a: -a }));
  const T = [['Date', 75], ['Description', 360], ['Amount', 90, 'r']];
  const html = page(`<h1>Centurion Business Gold Card</h1><p>Closing Date 03/01/26 &nbsp; Next Closing Date 03/31/26 &nbsp; Account Ending 7-41005</p>
  <div class="box"><h3>Summary of Account Activity</h3>${kv([['Previous Balance', d$(prev)], ['Payments/Credits', '-' + d$(4610.12)], ['New Charges', '+' + d$(nc)], ['Fees', '+$0.00'], ['Interest Charged', '+$0.00'], ['New Balance', d$(newBal)], ['Minimum Payment Due', d$(newBal)], ['Payment Due Date', '03/26/26']])}</div>
  <h2>Detail</h2><p class="small">*Indicates posting date</p>
  <h3>Payments</h3>${tbl(T, [...pays.map(([d, s, a]) => [mdy(d, 2) + '*', s, '-' + d$(a)]), ['', '<b>Total Payments</b>', '<b>-' + d$(4560.12) + '</b>']])}
  <h3>Credits</h3>${tbl(T, [...creds.map(([d, s, a]) => [mdy(d, 2), s, '-' + d$(a)]), ['', '<b>Total Credits</b>', '<b>-$50.00</b>']])}
  <h3>New Charges</h3><p><b>MARK RIVERA</b> &nbsp; Card Ending 7-41005</p>${tbl(T, [...c1.map(([d, s, a]) => [mdy(d, 2), s, d$(a)]), ['', '<b>Total for MARK RIVERA</b>', '<b>' + d$(sum(c1.map(x => x[2]))) + '</b>']])}
  <p><b>JUNE PARK</b> &nbsp; Card Ending 7-42013</p>${tbl(T, [...c2.map(([d, s, a]) => [mdy(d, 2), s, d$(a)]), ['', '<b>Total for JUNE PARK</b>', '<b>' + d$(sum(c2.map(x => x[2]))) + '</b>']])}`);
  add('p08-amex-business-two-cardmembers', 'card', html, rows);
}

// ---------------------------------------------------------------- P09 store card, all amounts positive, payment row, undated interest line
{
  const prev = 612.40;
  const pay = [['2026-03-05', 'P92831A4 PAYMENT - THANK YOU', 200.00]];
  const pur = [['2026-03-08', 'F4412B0C HOMEGOODS STORE 0412 PLANO TX', 74.25], ['2026-03-16', 'F4412B9Q HOMEGOODS STORE 0412 PLANO TX', 112.98]];
  const intr = 9.87;
  const newBal = r2(prev - 200 + 74.25 + 112.98 + intr);
  const rows = [{ d: '2026-03-05', a: 200 }, { d: '2026-03-08', a: -74.25 }, { d: '2026-03-16', a: -112.98 }, { d: '2026-03-27', a: -intr }];
  const html = page(`<h1>HomeGoods Rewards Credit Card</h1><p>Statement Closing Date 03/27/2026 &nbsp; Account Number ending in 2219</p>
  <div class="box">${kv([['Previous Balance', d$(prev)], ['(-) Payments', d$(200)], ['(-) Other Credits', '$0.00'], ['(+) Purchases/Debits', d$(187.23)], ['(+) Fees Charged', '$0.00'], ['(+) Interest Charged', d$(intr)], ['New Balance', d$(newBal)], ['Total Credit Limit', '$2,000.00'], ['Total Available Credit', d$(2000 - newBal)]])}</div>
  <div class="box">${kv([['New Balance', d$(newBal)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '04/22/2026']])}</div>
  <h2>Transaction Detail</h2>${tbl([['Tran Date', 60], ['Reference #', 80], ['Description', 300], ['Amount', 80, 'r']], [...pay.map(([d, s, a]) => [mdy(d, 'none'), s.split(' ')[0], s.split(' ').slice(1).join(' '), d$(a)]), ...pur.map(([d, s, a]) => [mdy(d, 'none'), s.split(' ')[0], s.split(' ').slice(1).join(' '), d$(a)])])}
  <h3>Fees</h3>${tbl([['', 60], ['', 80], ['', 300], ['', 80, 'r']], [['', '', 'Total Fees Charged This Period', '$0.00']], false)}
  <h3>Interest Charged</h3>${tbl([['', 60], ['', 80], ['', 300], ['', 80, 'r']], [['', '', 'Interest Charge on Purchases', d$(intr)], ['', '', 'Total Interest Charged This Period', d$(intr)]], false)}
  <p>Billing Period: 02/28/2026 to 03/27/2026</p>`);
  add('p09-store-card-all-positive', 'card', html, rows);
}

// ---------------------------------------------------------------- P10 rewards card: cashback box first (with its own Opening balance), then account summary
{
  const prev = 885.10;
  const tx = [['2026-04-02', 'INTERNET PAYMENT - THANK YOU', -885.10], ['2026-04-03', 'TARGET 00012345 MINNEAPOLIS MN', 121.44], ['2026-04-09', 'CVS/PHARMACY #0821 ST PAUL MN', 23.18], ['2026-04-12', 'TARGET 00012345 MINNEAPOLIS MN RETURN', -18.99], ['2026-04-15', 'XCEL ENERGY 800-895-4999 MN', 102.77], ['2026-04-22', 'COSTCO GAS #0388 ST PAUL MN', 44.63]];
  const newBal = r2(prev + sum(tx.map(x => x[2])));
  const rows = tx.map(([d, s, a]) => ({ d, a: -a }));
  const html = page(`<h1>Northstar it Card</h1><p>Open to Close Date: 03/26/2026 - 04/25/2026 &nbsp; Account number ending in 6011</p>
  <div class="box"><h3>Cashback Bonus</h3>${kv([['Opening Balance', '$23.45'], ['Earned this Period', '+$3.98'], ['Redeemed this Period', '-$0.00'], ['Cashback Bonus Balance', '$27.43']])}</div>
  <div class="box"><h3>Account Summary</h3>${kv([['Previous Balance', d$(prev)], ['Payments and Credits', '-' + d$(904.09)], ['Purchases', '+' + d$(292.02)], ['Interest Charged', '+$0.00'], ['New Balance', d$(newBal)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', 'May 22, 2026'], ['Credit Line', '$9,000.00']])}</div>
  <h2>Transactions</h2>${tbl([['Trans. date', 70], ['Purchases, Payments and Credits', 360], ['Amount', 80, 'r']], tx.map(([d, s, a]) => [mond(d), s, a < 0 ? '-$' + m(a) : '$' + m(a)]))}
  <p>Total fees for this period $0.00<br>Total interest for this period $0.00</p>`);
  add('p10-rewards-card-cashback-box-first', 'card', html, rows);
}

// ---------------------------------------------------------------- P11 credit union savings: Beginning/Ending rows in table, dividends, YTD line
{
  const open = 5120.00;
  const tx = [['2026-05-01', 'Deposit Shared Branch #2211', 400.00], ['2026-05-08', 'Withdrawal Transfer To Share Draft 0009', -250.00], ['2026-05-15', 'Deposit ACH PAYROLL HIGHLAND MED', 600.00], ['2026-05-22', 'Withdrawal ATM 1100 MAIN ST', -60.00], ['2026-05-31', 'Deposit Dividend 3.000%', 12.37]];
  let bal = open; const out = []; const rows = [];
  for (const [d, s, a] of tx) { bal = r2(bal + a); rows.push({ d, a }); out.push([mdy(d, 4), s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', m(bal)]); }
  const html = page(`<h1>Highland Federal Credit Union</h1><p>Statement Period 05/01/2026 thru 05/31/2026 &nbsp; Member Number 0048812</p>
  <h2>REGULAR SHARE SAVINGS &nbsp; ID 0001</h2>${tbl([['Date', 70], ['Transaction Description', 300], ['Withdrawals', 80, 'r'], ['Deposits', 80, 'r'], ['Balance', 80, 'r']], [['05/01/2026', 'Beginning Balance', '', '', m(open)], ...out, ['05/31/2026', 'Ending Balance', '', '', m(bal)]])}
  <p>Dividends Paid Year to Date $47.62 &nbsp;&nbsp; Annual Percentage Yield Earned 3.05%</p>`);
  add('p11-cu-share-savings', 'bank', html, rows);
}

// ---------------------------------------------------------------- P12 combined statement: checking + savings (documented limit: expect a flag)
{
  const o1 = 1820.40, o2 = 9200.00;
  const t1 = [['2026-06-02', 'POS PURCHASE KWIK TRIP 744', -38.20], ['2026-06-05', 'ACH DEPOSIT STATE OF WI PAYROLL', 1912.33], ['2026-06-11', 'TRANSFER TO SAVINGS 0002', -500.00], ['2026-06-19', 'CHECK 2210', -145.00]];
  const t2 = [['2026-06-11', 'TRANSFER FROM CHECKING 0001', 500.00], ['2026-06-30', 'DIVIDEND', 22.81]];
  const bal = (o, t) => { let b = o; return t.map(([d, s, a]) => { b = r2(b + a); return [mdy(d, 4), s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', m(b)]; }); };
  const c1 = r2(o1 + sum(t1.map(x => x[2]))), c2 = r2(o2 + sum(t2.map(x => x[2])));
  const C = [['Date', 70], ['Description', 300], ['Withdrawals', 80, 'r'], ['Deposits', 80, 'r'], ['Balance', 80, 'r']];
  const html = page(`<h1>Badger State Credit Union</h1><p>Statement Period 06/01/2026 to 06/30/2026</p>
  <h2>SHARE DRAFT CHECKING 0001</h2><p>Beginning Balance ${d$(o1)} &nbsp; Ending Balance ${d$(c1)}</p>${tbl(C, bal(o1, t1))}
  <h2>SHARE SAVINGS 0002</h2><p>Beginning Balance ${d$(o2)} &nbsp; Ending Balance ${d$(c2)}</p>${tbl(C, bal(o2, t2))}`);
  add('p12-combined-checking-savings', 'bank', html, [...t1, ...t2].map(([d, s, a]) => ({ d, a })), { expectFlag: true });
}

// ---------------------------------------------------------------- P13 HELOC: Advances / Payments / Balance (owed rises with advances)
{
  const open = 25000.00;
  const tx = [['2026-07-03', 'ADVANCE - ONLINE TRANSFER TO CHK', 3000.00, 0], ['2026-07-15', 'PAYMENT RECEIVED', 0, 1250.00], ['2026-07-31', 'FINANCE CHARGE', 118.40, 0]];
  let bal = open; const out = []; const rows = [];
  for (const [d, s, adv, pay] of tx) { bal = r2(bal + adv - pay); rows.push({ d, a: pay - adv }); out.push([mdy(d, 4), s, adv ? m(adv) : '', pay ? m(pay) : '', m(bal)]); }
  const html = page(`<h1>Prairie Savings Bank</h1><p>Home Equity Line of Credit Statement &nbsp; Statement Period 07/01/2026 - 07/31/2026</p>
  <div class="box">${kv([['Previous Balance', d$(open)], ['Advances', '+' + d$(3000)], ['Payments', '-' + d$(1250)], ['Finance Charges', '+' + d$(118.40)], ['New Balance', d$(bal)], ['Credit Limit', '$50,000.00'], ['Minimum Payment Due', '$250.00'], ['Payment Due Date', '08/25/2026']])}</div>
  ${tbl([['Date', 70], ['Description', 280], ['Advances', 80, 'r'], ['Payments', 80, 'r'], ['Balance', 90, 'r']], out)}`);
  add('p13-heloc-advances-payments', 'liab', html, rows);
}

// ---------------------------------------------------------------- P14 personal loan: payment printed in parentheses, fee positive, balance owed
{
  const open = 8000.00;
  const tx = [['2026-08-05', 'PAYMENT - THANK YOU', -350.00], ['2026-08-05', 'INTEREST ACCRUED', 41.20], ['2026-08-20', 'LATE FEE', 25.00]];
  let bal = open; const out = []; const rows = [];
  for (const [d, s, a] of tx) { bal = r2(bal + a); rows.push({ d, a }); out.push([mdy(d, 4), s, a < 0 ? `(${m(a)})` : m(a), m(bal)]); }
  const html = page(`<h1>Summit Lending</h1><p>Personal Loan Statement &nbsp; Loan Number 77120044 &nbsp; Statement Date 08/31/2026</p>
  <div class="box">${kv([['Principal balance', d$(bal)], ['Amount due', '$350.00'], ['Payment due date', '09/05/2026']])}</div>
  ${tbl([['Date', 70], ['Description', 280], ['Amount', 90, 'r'], ['Balance', 90, 'r']], [['08/01/2026', 'BEGINNING BALANCE', '', m(open)], ...out])}`);
  add('p14-personal-loan-paren', 'liab', html, rows);
}

// ---------------------------------------------------------------- P15 three pages, headings NOT repeated, page header block repeated, signed amount + balance
{
  const open = 2215.00; const rows = []; const out = []; let bal = open;
  const merch = ['GROCERY OUTLET #118', 'CITY OF PORTLAND WATER', 'VENMO PAYMENT 1022871', 'PGE ONLINE PAYMENT', 'FRED MEYER #0661', 'ZELLE FROM A NGUYEN', 'NIKE FACTORY STORE', 'SAFEWAY #1488', 'PAYROLL ROSE CITY DENTAL', 'COMCAST CABLE', 'TRIMET TICKETS', 'POWELLS BOOKS', 'NEW SEASONS MARKET', 'ATM WITHDRAWAL 0911', 'CHASE CREDIT CRD AUTOPAY'];
  for (let i = 0; i < 45; i++) { const d = `2026-09-${String(1 + Math.floor(i * 29 / 45)).padStart(2, '0')}`; const s = merch[i % merch.length]; const a = /PAYROLL|ZELLE FROM/.test(s) ? r2(600 + i * 13.37) : -r2(9.99 + (i * 37.41) % 180); bal = r2(bal + a); rows.push({ d, a }); out.push([mdy(d, 4), s + (i % 7 === 3 ? '<br>REF ' + (880000 + i) : ''), sgn(a), m(bal)]); }
  const C = [['Date', 70], ['Description', 320], ['Amount', 90, 'r'], ['Balance', 90, 'r']];
  const hdr = n => `<p>Columbia River Bank &nbsp; Everyday Checking 4410022 &nbsp; Statement period 09/01/2026 - 09/30/2026 &nbsp; Page ${n} of 3</p>`;
  const html = page(`${hdr(1)}<div class="box">${kv([['Beginning balance', d$(open)], ['Ending balance', d$(bal)]])}</div><h2>Transaction history</h2>${tbl(C, out.slice(0, 15))}<p class="small">Continued on next page</p><div class="pb"></div>
  ${hdr(2)}${tbl(C, out.slice(15, 32), false)}<p class="small">Continued on next page</p><div class="pb"></div>${hdr(3)}${tbl(C, out.slice(32), false)}<p class="small">Member FDIC. Equal Housing Lender.</p>`);
  add('p15-three-pages-no-repeat-header', 'bank', html, rows);
}

// ---------------------------------------------------------------- P16 newest-first online print, signed amounts + balance, crosses New Year, no year on dates
{
  const open = 940.12; const tx = [['2025-12-16', 'PAYROLL BLUE RIDGE CO', 1650.00], ['2025-12-18', 'HARRIS TEETER 0112', -84.31], ['2025-12-22', 'DUKE ENERGY', -131.60], ['2025-12-29', 'AMAZON PRIME*2K3', -14.99], ['2025-12-31', 'PAYROLL BLUE RIDGE CO', 1650.00], ['2026-01-03', 'RENT ONLINE PMT', -1400.00], ['2026-01-08', 'TARGET 1022', -66.12], ['2026-01-12', 'VERIZON WIRELESS', -88.00]];
  let bal = open; const chron = tx.map(([d, s, a]) => { bal = r2(bal + a); return [d, s, a, bal]; });
  const html = page(`<h1>Blue Ridge Federal</h1><p>Account activity &nbsp; Statement period Dec 15, 2025 - Jan 14, 2026 &nbsp; Checking ...4410</p>
  <p>Beginning balance $${m(open)} &nbsp;&nbsp; Ending balance $${m(bal)}</p>
  ${tbl([['Date', 60], ['Description', 300], ['Amount', 80, 'r'], ['Balance', 80, 'r']], [...chron].reverse().map(([d, s, a, b]) => [mond(d), s, sgn(a), m(b)]))}`);
  add('p16-newest-first-new-year', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P17 transfers sections, no balances, only money in / out totals
{
  const tin = [['2026-10-02', 'TRANSFER FROM BROKERAGE ...2210', 2500.00], ['2026-10-16', 'TRANSFER FROM SAVINGS ...0091', 400.00]];
  const tout = [['2026-10-05', 'TRANSFER TO CREDIT CARD ...8841', 1200.00], ['2026-10-20', 'TRANSFER TO J DOE ...4412', 300.00]];
  const deps = [['2026-10-09', 'MOBILE DEPOSIT', 182.50]]; const card = [['2026-10-11', 'COSTCO WHSE 0412', 212.44], ['2026-10-23', 'SHELL 5571', 41.18]];
  const IN = sum([...tin, ...deps].map(x => x[2])), OUT = sum([...tout, ...card].map(x => x[2]));
  const C = [['Date', 70], ['Description', 320], ['Amount', 90, 'r']];
  const html = page(`<h1>Granite Bank</h1><p>Business Activity Summary &nbsp; Statement period October 1, 2026 to October 31, 2026</p>
  <div class="box">${kv([['Total deposits and other credits', d$(IN)], ['Total withdrawals and other debits', d$(OUT)]])}</div>
  <h3>Transfers In</h3>${tbl(C, tin.map(([d, s, a]) => [mdy(d, 4), s, m(a)]))}<h3>Deposits</h3>${tbl(C, deps.map(([d, s, a]) => [mdy(d, 4), s, m(a)]))}
  <h3>Transfers Out</h3>${tbl(C, tout.map(([d, s, a]) => [mdy(d, 4), s, m(a)]))}<h3>Card Purchases</h3>${tbl(C, card.map(([d, s, a]) => [mdy(d, 4), s, m(a)]))}`);
  add('p17-transfers-sections-inout-only', 'bank', html, [...tin, ...deps, ...tout.map(([d, s, a]) => [d, s, -a]), ...card.map(([d, s, a]) => [d, s, -a])].map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P18 pending table above posted table (bank, online statement)
{
  const open = 1300.00; const pend = [['2026-11-29', 'PENDING - SQ *JOES PIZZA', -24.50], ['2026-11-30', 'PENDING - LYFT RIDE', -13.20]];
  const post = [['2026-11-03', 'ACH CREDIT GUSTO PAYROLL', 1810.00], ['2026-11-07', 'POS DEBIT WEGMANS #77', -97.31], ['2026-11-14', 'ONLINE PMT NATIONAL GRID', -142.00], ['2026-11-21', 'POS DEBIT CVS 0412', -18.77], ['2026-11-26', 'ATM WITHDRAWAL', -80.00]];
  let bal = open; const out = post.map(([d, s, a]) => { bal = r2(bal + a); return [mdy(d, 4), s, sgn(a), m(bal)]; });
  const C = [['Date', 70], ['Description', 320], ['Amount', 90, 'r'], ['Balance', 90, 'r']];
  const html = page(`<h1>Empire Community Bank</h1><p>Statement period 11/01/2026 - 11/30/2026 &nbsp; Checking account ending 0218</p><p>Beginning balance ${d$(open)} &nbsp; Ending balance ${d$(bal)}</p>
  <h3>Pending transactions</h3>${tbl([['Date', 70], ['Description', 320], ['Amount', 90, 'r']], pend.map(([d, s, a]) => [mdy(d, 4), s, sgn(a)]))}
  <h3>Posted transactions</h3>${tbl(C, out)}`);
  add('p18-pending-above-posted', 'bank', html, post.map(([d, s, a]) => ({ d, a })), { expectPending: 2 });
}

// ---------------------------------------------------------------- P19 UK credit card, CR on credits, Balance from previous statement
{
  const prev = 845.20; const tx = [['2026-02-18', 'PAYMENT RECEIVED - THANK YOU', -845.20], ['2026-02-19', 'TESCO STORES 2291 LONDON', 54.12], ['2026-02-23', 'TRAINLINE.COM EDINBURGH', 88.40], ['2026-02-27', 'AMAZON.CO.UK*1A2 REFUND', -54.80], ['2026-03-02', 'DELIVEROO LONDON', 23.65], ['2026-03-08', 'BRITISH GAS', 72.00], ['2026-03-12', 'AMAZON.CO.UK*7Q1', 54.80]];
  const newBal = r2(prev + sum(tx.map(x => x[2])));
  const html = page(`<h1>Albion Platinum Card</h1><p>Statement date 15 March 2026 &nbsp; Period 16 February 2026 to 15 March 2026</p>
  <div class="box">${kv([['Balance from previous statement', '£' + m(prev)], ['Payments and credits', '£' + m(900) + ' CR'], ['New spending', '£' + m(sum(tx.filter(x => x[2] > 0).map(x => x[2])))], ['Interest', '£0.00'], ['New balance', '£' + m(newBal)], ['Minimum payment', '£25.00'], ['Credit limit', '£3,500.00']])}</div>
  ${tbl([['Date', 60], ['Description', 340], ['Amount £', 90, 'r']], tx.map(([d, s, a]) => [dmon(d), s, m(a) + (a < 0 ? ' CR' : '')]))}`);
  add('p19-uk-card-cr-credits', 'card', html, tx.map(([d, s, a]) => ({ d, a: -a })));
}

// ---------------------------------------------------------------- P20 India SBI-style: unsigned Amount + Dr/Cr column + balance with Cr
{
  const open = 18250.00; const tx = [['2026-04-02', 'BY TRANSFER-NEFT*ICIC0000004*CMS1234*ACME', 42000.00], ['2026-04-05', 'TO TRANSFER-UPI/DR/6091234/BIGBASKET', -2145.50], ['2026-04-09', 'ATM WDL-ATM CASH 4412 KORAMANGALA', -5000.00], ['2026-04-15', 'TO TRANSFER-INB IMPS/P2A/RENT', -18000.00], ['2026-04-30', 'BY INTEREST CREDIT', 96.00]];
  let bal = open; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [dmy2(d).replace(/\/(\d\d)$/, '/20$1'), s, inr(a), a < 0 ? 'Dr' : 'Cr', inr(bal) + ' Cr']; });
  const html = page(`<h1>State Union Bank</h1><p>Account Statement from 01/04/2026 to 30/04/2026 &nbsp; IFSC Code SUBN0004412 &nbsp; Savings Account 30098765432</p><p>Balance as on 01/04/2026 : ${inr(open)} Cr</p>
  ${tbl([['Txn Date', 70], ['Description', 300], ['Amount', 90, 'r'], ['Dr / Cr', 40], ['Balance', 100, 'r']], out)}<p>Balance as on 30/04/2026 : ${inr(bal)} Cr</p>`);
  add('p20-in-sbi-drcr-column', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P21 corporate card with no running balance and a refund that only says CREDIT VOUCHER, payments as "CR"
{
  const prev = 3110.55; const tx = [['2026-05-04', 'PAYMENT RECEIVED THANK YOU', -3110.55], ['2026-05-06', 'MARRIOTT DENVER CO', 845.10], ['2026-05-09', 'HERTZ RENT-A-CAR DENVER', 312.66], ['2026-05-12', 'MARRIOTT DENVER CO CREDIT VOUCHER', -120.00], ['2026-05-20', 'UNITED 0162 HOUSTON', 498.20], ['2026-05-28', 'ANNUAL MEMBERSHIP FEE', 95.00]];
  const newBal = r2(prev + sum(tx.map(x => x[2])));
  const html = page(`<h1>Meridian Corporate Card</h1><p>Statement Period 04/29/2026 - 05/28/2026 &nbsp; Corporate Account ACME HOLDINGS &nbsp; Cardholder ending 3391</p>
  <div class="box">${kv([['Previous Balance', d$(prev)], ['Payments', d$(3110.55) + ' CR'], ['Credits', '$120.00 CR'], ['Purchases', d$(1655.96)], ['Fees', '$95.00'], ['New Balance', d$(newBal)], ['Payment Due Date', '06/22/2026'], ['Minimum Payment Due', d$(newBal)]])}</div>
  ${tbl([['Posting Date', 70], ['Transaction Date', 70], ['Description', 300], ['Amount', 90, 'r']], tx.map(([d, s, a]) => [mdy(d, 2), mdy(d, 2), s, m(a) + (a < 0 ? ' CR' : '')]))}`);
  add('p21-corporate-card-cr-credit-voucher', 'card', html, tx.map(([d, s, a]) => ({ d, a: -a })));
}

// ---------------------------------------------------------------- P22 US checking, Wells-style: check number column, Deposits/Credits + Withdrawals/Debits + Ending daily balance; two-line descriptions
{
  const open = 3000.00; const tx = [['2026-06-01', '', 'Purchase authorized on 05/30 Safeway #1711', 'Oakland CA S386150724 Card 8812', -64.88], ['2026-06-01', '', 'Mobile Deposit : Ref Number :611250124', '', 420.00], ['2026-06-03', '1201', 'Check', '', -180.00],
    ['2026-06-08', '', 'Gusto Payroll 060826 Tx3h8 Jordan Lee', '', 2210.18], ['2026-06-08', '', 'Recurring Payment authorized on 06/07 Spotify', 'USA 877-7781161 NY S5861 Card 8812', -11.99], ['2026-06-15', '', 'Online Transfer to Lee J Way2Save Ref #Ib0R4', 'xxxxxx4410', -500.00], ['2026-06-22', '1203', 'Check', '', -75.00], ['2026-06-29', '', 'Monthly Service Fee', '', -10.00]];
  let bal = open; const out = []; const rows = [];
  tx.forEach(([d, n, s1, s2, a], i) => { bal = r2(bal + a); rows.push({ d, a }); const endDay = !tx[i + 1] || tx[i + 1][0] !== d; out.push([mdy(d, 'none').replace(/^0/, '').replace('/0', '/'), n, s1 + (s2 ? '<br>' + s2 : ''), a > 0 ? m(a) : '', a < 0 ? m(a) : '', endDay ? m(bal) : '']); });
  const html = page(`<h1>Golden Gate Bank</h1><p>Everyday Checking &nbsp; June 30, 2026 &nbsp; Page 1 of 2</p>
  <div class="box"><b>Activity summary</b>${kv([['Beginning balance on 6/1', d$(open)], ['Deposits/Credits', m(2630.18)], ['Withdrawals/Debits', '- ' + m(841.87)], ['Ending balance on 6/30', d$(bal)]])}</div>
  <h3>Transaction history</h3>${tbl([['Date', 40], ['Check Number', 55], ['Description', 280], ['Deposits/ Credits', 75, 'r'], ['Withdrawals/ Debits', 75, 'r'], ['Ending daily balance', 80, 'r']], [...out, ['', '', 'Ending balance on 6/30', '', '', m(bal)], ['', '', '<b>Totals</b>', '<b>$2,630.18</b>', '<b>$841.87</b>', '']])}
  <p class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</p>`);
  if (Math.abs(sum(rows.filter(r => r.a > 0).map(r => r.a)) - 2630.18) > 0.001 || Math.abs(-sum(rows.filter(r => r.a < 0).map(r => r.a)) - 841.87) > 0.001) throw new Error('p22 totals ' + sum(rows.filter(r => r.a > 0).map(r => r.a)) + ' ' + sum(rows.filter(r => r.a < 0).map(r => r.a)));
  add('p22-wells-two-line-checkno', 'bank', html, rows);
}

// ---------------------------------------------------------------- P23 card statement with a running balance column (store/charge card), payments negative
{
  const prev = 410.00; const tx = [['2026-07-02', 'PAYMENT - THANK YOU', -410.00], ['2026-07-06', 'PRO SHOP #12 FUEL', 62.50], ['2026-07-14', 'PRO SHOP #12 PARTS', 188.12], ['2026-07-21', 'RETURN PRO SHOP #12', -40.00], ['2026-07-28', 'FINANCE CHARGE', 3.11]];
  let bal = prev; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [mdy(d, 4), s, sgn(a), m(bal)]; });
  const html = page(`<h1>FleetPro Charge Account</h1><p>Statement Date 07/31/2026 &nbsp; Billing Period 07/01/2026 - 07/31/2026</p>
  <div class="box">${kv([['Previous Balance', d$(prev)], ['New Balance', d$(bal)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '08/25/2026'], ['Credit Limit', '$1,500.00']])}</div>
  ${tbl([['Date', 70], ['Description', 300], ['Amount', 90, 'r'], ['Balance', 90, 'r']], out)}`);
  add('p23-charge-card-running-balance', 'card', html, tx.map(([d, s, a]) => ({ d, a: -a })));
}

// ---------------------------------------------------------------- P24 bank checking with signed amounts where a reversal pair and an NSF fee appear, and a TOTAL merchant undated (once-per-day)
{
  const open = 210.00; const days = [['2026-08-03', [['ACH DEBIT GEICO AUTO', -142.30], ['ACH DEBIT GEICO AUTO REVERSAL', 142.30]]], ['2026-08-05', [['NSF RETURNED ITEM FEE', -35.00], ['TOTAL WINE & MORE 0441', -38.17]]], ['2026-08-10', [['DEPOSIT - THANK YOU', 500.00], ['TOTAL BY VERIZON 0412', -12.40]]], ['2026-08-18', [['SERVICE CHARGE REFUND', 35.00]]]];
  const rows = []; const out = []; let bal = open;
  for (const [d, list] of days) list.forEach(([s, a], i) => { bal = r2(bal + a); rows.push({ d, a }); out.push([i ? '' : mdy(d, 'none'), s, sgn(a), i === list.length - 1 ? m(bal) : '']); });
  const html = page(`<h1>Bayou Federal Savings</h1><p>Checking Account Statement &nbsp; Statement Period: August 1, 2026 - August 31, 2026</p><p>Previous Balance ${d$(open)} &nbsp;&nbsp; Ending Balance ${d$(bal)}</p>
  ${tbl([['Date', 50], ['Description', 300], ['Amount', 90, 'r'], ['Balance', 90, 'r']], out)}`);
  add('p24-reversal-pair-total-merchant', 'bank', html, rows);
}


// ---------------------------------------------------------------- P25 BofA-style: no "checking" word, signed withdrawals in sections, autopay rows, no running balance
{
  const open = 6240.18;
  const dep = [['2026-09-02', 'ZELLE PAYMENT FROM DANA WHITE Conf# 1kx9q2', 1200.00], ['2026-09-10', 'STRIPE DES:TRANSFER ID:ST-K4J9 INDN:LEE STUDIO CO ID:1800948598 CCD', 3412.75], ['2026-09-24', 'STRIPE DES:TRANSFER ID:ST-Q2M1 INDN:LEE STUDIO CO ID:1800948598 CCD', 2988.40], ['2026-09-29', 'WIRE TYPE:WIRE IN DATE:260929 TIME:1022 ET TRN:2026092900311 ORIG:NORTHWIND LLC', 5000.00]];
  const wd = [['2026-09-03', 'CHASE CREDIT CRD DES:AUTOPAY ID:4417 INDN:LEE STUDIO CO ID:4760039224 PPD', -2210.33], ['2026-09-08', 'GUSTO DES:NET 260908 ID:7xk1 INDN:LEE STUDIO CO CCD', -4120.00], ['2026-09-15', 'AMEX EPAYMENT DES:ACH PMT ID:W5512 INDN:LEE STUDIO CO PPD', -1688.10], ['2026-09-22', 'ADP PAYROLL FEES DES:ADP FEES ID:771', -86.40]];
  const card = [['2026-09-05', 'CHECKCARD 0904 ADOBE *ACROPRO SUBS 408-536-6000 CA', -29.99], ['2026-09-18', 'CHECKCARD 0917 STAPLES 00119 SEATTLE WA', -142.66]];
  const fees = [['2026-09-30', 'Monthly Fee Business Adv Fundamentals', -16.00]];
  const rows = [...dep, ...wd, ...card, ...fees]; const close = r2(open + sum(rows.map(x => x[2])));
  const C = [['Date', 60], ['Description', 400], ['Amount', 90, 'r']];
  const html = page(`<h1>Cascade Commerce Bank</h1><p>LEE STUDIO CO &nbsp; Your Business Advantage Fundamentals Banking &nbsp; for September 1, 2026 to September 30, 2026 &nbsp; Account number: 0000 4412 9910</p>
  <h3>Account summary</h3>${kv([['Beginning balance on September 1, 2026', d$(open)], ['Deposits and other credits', m(sum(dep.map(x => x[2])))], ['Withdrawals and other debits', '-' + m(-sum(wd.map(x => x[2])))], ['Checks', '-0.00'], ['Service fees', '-16.00'], ['Ending balance on September 30, 2026', d$(close)]])}
  <h3>Deposits and other credits</h3>${tbl(C, [...dep.map(([d, s, a]) => [mdy(d, 2), s, m(a)]), ['', 'Total deposits and other credits', d$(sum(dep.map(x => x[2])))]])}
  <h3>Withdrawals and other debits</h3>${tbl(C, [...wd.map(([d, s, a]) => [mdy(d, 2), s, sgn(a)]), ['', '<b>Card account # XXXX XXXX XXXX 1182</b>', ''], ...card.map(([d, s, a]) => [mdy(d, 2), s, sgn(a)]), ['', 'Total withdrawals and other debits', '-' + d$(-sum([...wd, ...card].map(x => x[2])))]])}
  <h3>Service fees</h3>${tbl(C, [...fees.map(([d, s, a]) => [mdy(d, 2), s, sgn(a)]), ['', 'Total service fees', '-$16.00']])}`);
  add('p25-bofa-business-no-checking-word', 'bank', html, rows.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P26 CBA-realistic: opening/closing rows carry the year, transactions don't
{
  const open = 1850.20; const tx = [['2026-05-02', 'Transfer to xx4410 CommBank app', -300.00], ['2026-05-06', 'Salary NORTHERN HEALTH', 2740.12], ['2026-05-11', 'ALDI STORES MARRICKVILLE AU', -96.18], ['2026-05-19', 'Direct Debit 112233 AGL SALES', -210.45], ['2026-05-27', 'Wdl ATM CBA ATM NEWTOWN', -100.00]];
  let bal = open; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [dmon(d), s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', '$' + m(bal) + ' CR']; });
  const html = page(`<h1>Harbour Commonwealth Bank</h1><p>Statement 14 (Page 1 of 1) &nbsp; Account Number 06 2114 10452231</p><p>Period 1 May 2026 - 31 May 2026 &nbsp; Closing Balance $${m(bal)} CR</p>
  ${tbl([['Date', 75], ['Transaction', 290], ['Debit', 75, 'r'], ['Credit', 75, 'r'], ['Balance', 95, 'r']], [['01 May 2026', 'OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...out, ['31 May 2026', 'CLOSING BALANCE', '', '', '$' + m(bal) + ' CR']])}
  <p class="small">Opening balance $${m(open)} CR - Total debits $${m(-sum(tx.filter(x => x[2] < 0).map(x => x[2])))} + Total credits $${m(sum(tx.filter(x => x[2] > 0).map(x => x[2])))} = Closing balance $${m(bal)} CR</p>`);
  add('p26-au-opening-row-with-year', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P27 card printed in the bank's own signs: charges negative, payments positive, no balance column
{
  const prev = 520.00; const tx = [['2026-06-03', 'PAYMENT RECEIVED THANK YOU', 520.00], ['2026-06-06', 'KWIK TRIP 0712 MADISON WI', -44.10], ['2026-06-12', 'TARGET 0811 MADISON WI', -133.27], ['2026-06-19', 'TARGET 0811 MADISON WI RETURN', 22.00], ['2026-06-25', 'MADISON GAS AND ELEC', -91.45]];
  const newBal = r2(prev - sum(tx.map(x => x[2])));
  const html = page(`<h1>Lakeland Credit Union Visa</h1><p>Statement Closing Date 06/30/2026 &nbsp; Billing Cycle 06/01/2026 - 06/30/2026</p>
  <div class="box">${kv([['Previous Balance', d$(prev)], ['New Balance', d$(newBal)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '07/25/2026'], ['Credit Limit', '$5,000.00']])}</div>
  ${tbl([['Trans Date', 70], ['Post Date', 70], ['Description', 300], ['Amount', 90, 'r']], tx.map(([d, s, a]) => [mdy(d, 2), mdy(d, 2), s, sgn(a)]))}`);
  add('p27-card-bank-perspective-signs', 'card', html, tx.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P28 card that starts in credit ("$25.00 CR") and ends owing, with fees and interest rows
{
  const prev = -25.00; const tx = [['2026-07-04', 'AIRBNB * HMQ2K1 SAN FRANCISCO CA', 412.00], ['2026-07-09', 'LATE FEE', 29.00], ['2026-07-12', 'PAYMENT - THANK YOU', -100.00], ['2026-07-30', 'INTEREST CHARGE ON PURCHASES', 4.12]];
  const newBal = r2(prev + sum(tx.map(x => x[2])));
  const html = page(`<h1>Sunrise Platinum Mastercard</h1><p>Statement Period 07/01/2026 - 07/31/2026</p>
  <div class="box">${kv([['Previous Balance', '$25.00 CR'], ['Payments', '-$100.00'], ['Purchases', '+$412.00'], ['Fees Charged', '+$29.00'], ['Interest Charged', '+$4.12'], ['New Balance', d$(newBal)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '08/25/2026']])}</div>
  ${tbl([['Date', 70], ['Description', 320], ['Amount', 90, 'r']], tx.map(([d, s, a]) => [mdy(d, 'none'), s, sgn(a)]))}`);
  add('p28-card-starts-in-credit', 'card', html, tx.map(([d, s, a]) => ({ d, a: -a })));
}

// ---------------------------------------------------------------- P29 "Prior Balance" wording in the summary and in the table
{
  const open = 2004.50; const tx = [['2026-08-03', 'POS WALGREENS 0331', -18.22], ['2026-08-07', 'ACH CREDIT SSA TREAS 310', 1520.00], ['2026-08-14', 'CHECK 5512', -600.00], ['2026-08-28', 'POS KROGER 0920', -141.06]];
  let bal = open; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [mdy(d, 'none'), s, a < 0 ? m(a) : '', a > 0 ? m(a) : '', m(bal)]; });
  const html = page(`<h1>Ohio Valley Bank</h1><p>Statement Date 08/31/2026 &nbsp; Statement Period 08/01/2026 - 08/31/2026 &nbsp; Personal Checking</p>
  <div class="box">${kv([['Prior Balance', d$(open)], ['Deposits', '+' + m(1520)], ['Withdrawals', '-' + m(759.28)], ['Current Balance', d$(bal)]])}</div>
  ${tbl([['Date', 60], ['Description', 300], ['Debits', 80, 'r'], ['Credits', 80, 'r'], ['Balance', 90, 'r']], [['08/01', 'PRIOR BALANCE', '', '', m(open)], ...out])}`);
  add('p29-prior-balance-wording', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}

// ---------------------------------------------------------------- P30 savings with interest-rate tier table and monthly summary after the transactions
{
  const open = 15000.00; const tx = [['2026-10-01', 'TRANSFER FROM CHECKING 4410', 2000.00], ['2026-10-15', 'TRANSFER TO CHECKING 4410', -750.00], ['2026-10-31', 'INTEREST PAID', 48.63]];
  let bal = open; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [mdy(d, 4), s, sgn(a), m(bal)]; });
  const html = page(`<h1>Pinnacle Online Savings</h1><p>Statement Period October 1, 2026 - October 31, 2026 &nbsp; High Yield Savings ...0091</p>
  <div class="box">${kv([['Beginning Balance', d$(open)], ['Ending Balance', d$(bal)], ['Interest Paid This Period', '$48.63'], ['Interest Paid Year to Date', '$402.18'], ['Annual Percentage Yield Earned', '3.80%']])}</div>
  ${tbl([['Date', 70], ['Description', 300], ['Amount', 90, 'r'], ['Balance', 90, 'r']], out)}
  <h3>Interest rate summary</h3>${tbl([['Date', 70], ['Balance Tier', 160], ['Interest Rate', 90, 'r'], ['APY', 70, 'r']], [['10/01/2026', '$0.00 - $9,999.99', '3.73%', '3.80%'], ['10/01/2026', '$10,000.00 and above', '3.73%', '3.80%']])}
  <h3>Monthly summary</h3>${tbl([['Date', 70], ['Description', 200], ['Amount', 90, 'r']], [['10/31/2026', 'Average daily balance', d$(16021.40)], ['10/31/2026', 'Interest earned', d$(48.63)]])}`);
  add('p30-savings-rate-tiers-monthly-summary', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}


// ---------------------------------------------------------------- P31 hostile description text: HTML and spreadsheet formulas
{
  const open = 100.00; const tx = [['2026-11-02', '&lt;img src=x onerror=alert(1)&gt; COFFEE', -4.50], ['2026-11-03', '=HYPERLINK("http://evil.example","click") REFUND', 12.00], ['2026-11-04', '@SUM(1+1) STORE', -3.00], ['2026-11-05', '+1-555-0100 PHONE PMT', -20.00], ['2026-11-06', '-2+3 ADJUSTMENT', 1.00]];
  let bal = open; const out = tx.map(([d, s, a]) => { bal = r2(bal + a); return [mdy(d, 4), s, sgn(a), m(bal)]; });
  const html = page(`<h1>Test Bank</h1><p>Statement period 11/01/2026 - 11/30/2026 &nbsp; Checking</p><p>Beginning balance ${d$(open)} &nbsp; Ending balance ${d$(bal)}</p>${tbl([['Date', 70], ['Description', 320], ['Amount', 90, 'r'], ['Balance', 90, 'r']], out)}`);
  add('p31-hostile-description-text', 'bank', html, tx.map(([d, s, a]) => ({ d, a })));
}
fs.mkdirSync(DIR, { recursive: true });
const only = process.argv[2];
for (const p of probes) {
  if (only && !p.name.includes(only)) continue;
  const h = path.join(DIR, p.name + '.html'), pdf = path.join(DIR, p.name + '.pdf');
  fs.writeFileSync(h, p.html);
  fs.writeFileSync(path.join(DIR, p.name + '.json'), JSON.stringify({ kind: p.kind, rows: p.rows.map(r => ({ date: r.d, amount: r2(r.a) })), expectFlag: !!p.expectFlag, expectPending: p.expectPending || 0 }, null, 1));
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${pdf}`, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
}
console.log('generated', probes.length);
