// cert14 probes: realistic synthetic statements as HTML, expected rows in JSON.
import fs from 'fs';
const OUT = new URL('./pdf/', import.meta.url);
const f2 = (v, opt = {}) => { const s = Math.abs(v).toLocaleString(opt.lakh ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (opt.cur || '') + s; };
const css = `body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;margin:36px;color:#111}
table{border-collapse:collapse;width:100%;table-layout:fixed;margin-top:6px}th{text-align:left;font-weight:bold;border-bottom:1px solid #444;padding:3px 4px}
td{padding:3px 4px;vertical-align:top}.n{text-align:right}.h{font-weight:bold;margin-top:12px}.sum td{padding:1px 4px}.pb{page-break-before:always}`;
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;
const table = (cols, rows) => `<table><colgroup>${cols.map(c => `<col style="width:${c.w}px">`).join('')}</colgroup><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''}">${c.h}</th>`).join('')}</tr>${rows.map(r => `<tr>${cols.map((c, i) => `<td class="${c.n ? 'n' : ''}">${r[i] ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const probes = [];
const add = (id, kind, html, expect, note = '') => probes.push({ id, kind, html, expect, note });

// helper: running balances
function run(open, txns) { let b = open; return txns.map(t => { b = Math.round((b + t.amt) * 100) / 100; return { ...t, bal: b }; }); }

// P01 Chase-style checking: sections, positive amounts, totals, daily ending balance grid
{
  const dep = [['11/03', 'Payroll Deposit ACME CORP PPD ID: 9000123', 2100.00], ['11/17', 'Zelle Payment From Maria Lopez Jpm99ab', 350.00]];
  const atm = [['11/04', 'Card Purchase 11/02 Trader Joe S #552 Austin TX Card 4410', 84.17], ['11/09', 'Card Purchase 11/08 Shell Oil 5744 Austin TX Card 4410', 41.20], ['11/21', 'ATM Withdrawal 11/21 1200 Congress Ave Austin TX Card 4410', 200.00], ['11/25', 'Card Purchase With Pin 11/25 HEB #102 Austin TX', 286.96]];
  const el = [['11/01', 'Austin Energy Pmt PPD ID: 1746001', 132.50], ['11/15', 'Discover E-Payment 4521 Web ID: 2510020270', 600.00], ['11/28', 'Zelle Payment To Landlord LLC 18832', 372.00]];
  const open = 3512.40, sum = s => s.reduce((a, x) => a + x[2], 0);
  const close = Math.round((open + sum(dep) - sum(atm) - sum(el)) * 100) / 100;
  const cols = [{ h: 'DATE', w: 60 }, { h: 'DESCRIPTION', w: 380 }, { h: 'AMOUNT', w: 90, n: 1 }];
  const html = page(`<div><b>JPMorgan Chase Bank, N.A.</b><br>November 01, 2026 through November 30, 2026<br>Primary Account: 000000123456789</div>
<div class="h">CHECKING SUMMARY</div><table class="sum" style="width:60%"><tr><td></td><td class="n">AMOUNT</td></tr><tr><td>Beginning Balance</td><td class="n">$${f2(open)}</td></tr><tr><td>Deposits and Additions</td><td class="n">${f2(sum(dep))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="n">-${f2(sum(atm))}</td></tr><tr><td>Electronic Withdrawals</td><td class="n">-${f2(sum(el))}</td></tr><tr><td>Ending Balance</td><td class="n">$${f2(close)}</td></tr></table>
<div class="h">DEPOSITS AND ADDITIONS</div>${table(cols, [...dep.map(r => [r[0], r[1], '$' + f2(r[2])]), ['', '<b>Total Deposits and Additions</b>', '<b>$' + f2(sum(dep)) + '</b>']])}
<div class="h">ATM &amp; DEBIT CARD WITHDRAWALS</div>${table(cols, [...atm.map(r => [r[0], r[1], '$' + f2(r[2])]), ['', '<b>Total ATM &amp; Debit Card Withdrawals</b>', '<b>$' + f2(sum(atm)) + '</b>']])}
<div class="h">ELECTRONIC WITHDRAWALS</div>${table(cols, [...el.map(r => [r[0], r[1], '$' + f2(r[2])]), ['', '<b>Total Electronic Withdrawals</b>', '<b>$' + f2(sum(el)) + '</b>']])}
<div class="h">DAILY ENDING BALANCE</div>${table([{ h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, n: 1 }, { h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, n: 1 }], [['11/01', f2(open - 132.5), '11/17', '4,000.00'], ['11/03', '5,479.90', '11/30', f2(close)]])}`);
  const all = [...dep.map(r => [r[0], r[2]]), ...atm.map(r => [r[0], -r[2]]), ...el.map(r => [r[0], -r[2]])];
  add('P01-chase-sections', 'bank', html, all);
}
// P02 Wells Fargo-style: check number col, deposits/withdrawals, ending daily balance on last row of day only
{
  const tx = [['11/2', '', 'Online Transfer From Savings Ref #Ib0Kx2', 500, 0], ['11/2', '', 'Purchase authorized on 10/31 Costco Whse #1022 Seattle WA S386', 0, 212.48], ['11/5', '1043', 'Check', 0, 1250.00], ['11/9', '', 'Puget Sound Energy Bill Pay 112233', 0, 98.12], ['11/9', '', 'Recurring Payment authorized on 11/08 Netflix.Com', 0, 15.49], ['11/14', '', 'Direct Deposit Boeing Payroll', 3105.77, 0], ['11/20', '1044', 'Check', 0, 80.00], ['11/27', '', 'Monthly Service Fee', 0, 10.00]];
  const open = 1234.56; let b = open; const rows = tx.map((t, i) => { b = Math.round((b + t[3] - t[4]) * 100) / 100; const lastOfDay = i === tx.length - 1 || tx[i + 1][0] !== t[0]; return [t[0], t[1], t[2], t[3] ? f2(t[3]) : '', t[4] ? f2(t[4]) : '', lastOfDay ? f2(b) : '']; });
  const html = page(`<div><b>Wells Fargo Everyday Checking</b><br>November 30, 2026  Page 1 of 2</div><div class="h">Activity summary</div><table class="sum" style="width:55%"><tr><td>Beginning balance on 11/1</td><td class="n">$${f2(open)}</td></tr><tr><td>Deposits/Additions</td><td class="n">${f2(3605.77)}</td></tr><tr><td>Withdrawals/Subtractions</td><td class="n">- ${f2(1666.09)}</td></tr><tr><td><b>Ending balance on 11/30</b></td><td class="n"><b>$${f2(b)}</b></td></tr></table>
<div class="h">Transaction history</div>${table([{ h: 'Date', w: 45 }, { h: 'Check Number', w: 55 }, { h: 'Description', w: 250 }, { h: 'Deposits/ Credits', w: 75, n: 1 }, { h: 'Withdrawals/ Debits', w: 75, n: 1 }, { h: 'Ending daily balance', w: 80, n: 1 }], rows)}
<p>Ending balance on 11/30 &nbsp; ${f2(b)}</p>`);
  add('P02-wells-check-daily', 'bank', html, tx.map(t => [t[0], t[3] - t[4]]));
}
// P03 BofA-style: signed withdrawals with minus, checks section, summary with dates in words
{
  const dep = [['11/06/26', 'MICROSOFT DES:PAYROLL ID:XXXXX4821 INDN:SMITH J CO ID:XXXXX', 2875.20], ['11/20/26', 'Online Banking transfer from SAV 8812 Confirmation# 2201', 400.00]];
  const wd = [['11/02/26', 'CHECKCARD 1031 WHOLEFDS SEA 10235 SEATTLE WA', -63.18], ['11/10/26', 'COMCAST DES:CABLE PAY ID:9912 INDN:J SMITH', -89.99], ['11/16/26', 'Zelle payment to KEVIN Conf# k8t2', -120.00], ['11/24/26', 'BKOFAMERICA ATM 11/24 #000123 WITHDRWL SEATTLE', -100.00]];
  const ck = [['11/12/26', '2205', -450.00]];
  const open = 845.33; const tot = [...dep, ...wd, ...ck].reduce((a, x) => a + x[x.length - 1], 0); const close = Math.round((open + tot) * 100) / 100;
  const html = page(`<div><b>Bank of America Adv Plus Banking</b><br>for November 1, 2026 to November 30, 2026</div>
<div class="h">Account summary</div><table class="sum" style="width:60%"><tr><td>Beginning balance on November 1, 2026</td><td class="n">$${f2(open)}</td></tr><tr><td>Deposits and other additions</td><td class="n">${f2(3275.20)}</td></tr><tr><td>Withdrawals and other subtractions</td><td class="n">-${f2(373.17)}</td></tr><tr><td>Checks</td><td class="n">-450.00</td></tr><tr><td>Service fees</td><td class="n">-0.00</td></tr><tr><td><b>Ending balance on November 30, 2026</b></td><td class="n"><b>$${f2(close)}</b></td></tr></table>
<div class="h">Deposits and other additions</div>${table([{ h: 'Date', w: 60 }, { h: 'Description', w: 400 }, { h: 'Amount', w: 80, n: 1 }], [...dep.map(r => [r[0], r[1], f2(r[2])]), ['', '<b>Total deposits and other additions</b>', '<b>$3,275.20</b>']])}
<div class="h">Withdrawals and other subtractions</div>${table([{ h: 'Date', w: 60 }, { h: 'Description', w: 400 }, { h: 'Amount', w: 80, n: 1 }], [...wd.map(r => [r[0], r[1], '-' + f2(r[2])]), ['', '<b>Total withdrawals and other subtractions</b>', '<b>-$373.17</b>']])}
<div class="h">Checks</div>${table([{ h: 'Date', w: 60 }, { h: 'Check #', w: 80 }, { h: 'Amount', w: 80, n: 1 }, { h: '', w: 320 }], [...ck.map(r => [r[0], r[1], '-' + f2(r[2])]), ['', '<b>Total checks</b>', '<b>-$450.00</b>']])}`);
  add('P03-bofa-signed-checks', 'bank', html, [...dep.map(r => [r[0], r[2]]), ...wd.map(r => [r[0], r[2]]), ...ck.map(r => [r[0], r[2]])]);
}
// P04 Barclays-style UK: Start balance row, dates once per day, balance at end of day, £ headers
{
  const tx = [['3 Nov', 'Card Payment to Tesco Stores 3121 On 01 Nov', -42.18], ['', 'Direct Debit to Thames Water Ref: 8812345', -38.00], ['7 Nov', 'Received From J Smith Ref: Rent Share', 450.00], ['12 Nov', 'Bill Payment to Barclaycard Ref: 4929', -300.00], ['', 'Card Payment to Pret A Manger On 11 Nov', -6.45], ['', 'Card Payment to TFL Travel Ch On 11 Nov', -2.80], ['28 Nov', 'Bank Giro Credit Ref: Acme Ltd Salary', 2310.55]];
  const open = 512.07; let b = open; const rows = [['1 Nov', 'Start balance', '', '', f2(open)]];
  tx.forEach((t, i) => { b = Math.round((b + t[2]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][0] !== ''; rows.push([t[0], t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', last ? f2(b) : '']); });
  rows.push(['30 Nov', 'End balance', '', '', f2(b)]);
  const html = page(`<div><b>Barclays Bank UK PLC</b><br>Your Barclays Bank Account statement<br>1 Nov - 30 Nov 2026<br>Sort Code 20-00-00 Account No 12345678</div>
<div class="h">Your transactions</div>${table([{ h: 'Date', w: 50 }, { h: 'Description', w: 300 }, { h: 'Money out £', w: 80, n: 1 }, { h: 'Money in £', w: 80, n: 1 }, { h: 'Balance £', w: 80, n: 1 }], rows)}`);
  let d = ''; add('P04-barclays-uk', 'bank', html, tx.map(t => { if (t[0]) d = t[0]; return [d, t[2]]; }));
}
// P05 HSBC-style: payment type codes incl CR/DD/VIS, overdrawn balances with D, brought forward D
{
  const tx = [['04 Nov 26', 'VIS', 'SAINSBURYS S/MKTS LONDON', -54.30], ['04 Nov 26', 'DD', 'EE LIMITED', -25.00], ['10 Nov 26', 'CR', 'ACME PAYROLL LTD SALARY', 1850.00], ['15 Nov 26', ')))', 'COSTA COFFEE', -3.40], ['15 Nov 26', 'BP', 'J BLOGGS RENT', -700.00], ['22 Nov 26', 'ATM', 'CASH NOTEMACHINE 22NOV', -40.00]];
  const open = -312.40; let b = open; const rows = [['01 Nov 26', '', 'BALANCE BROUGHT FORWARD', '', '', f2(open) + ' D']];
  tx.forEach((t, i) => { b = Math.round((b + t[3]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; rows.push([i && tx[i - 1][0] === t[0] ? '' : t[0], t[1], t[2], t[3] < 0 ? f2(t[3]) : '', t[3] > 0 ? f2(t[3]) : '', last ? f2(b) + (b < 0 ? ' D' : '') : '']); });
  rows.push(['30 Nov 26', '', 'BALANCE CARRIED FORWARD', '', '', f2(b) + (b < 0 ? ' D' : '')]);
  const html = page(`<div><b>HSBC UK Bank plc</b><br>Your Statement<br>1 November to 30 November 2026<br>Sortcode 40-11-62  Account Number 71234567</div>
<div class="h">Your Bank Account details</div>${table([{ h: 'Date', w: 60 }, { h: 'Payment type and details', w: 40 }, { h: '', w: 230 }, { h: 'Paid out', w: 70, n: 1 }, { h: 'Paid in', w: 70, n: 1 }, { h: 'Balance', w: 80, n: 1 }], rows)}`);
  add('P05-hsbc-codes-overdrawn', 'bank', html, tx.map(t => [t[0], t[3]]));
}
// P06 RBC-style Canada: opening balance row, dates once per day, two-line e-Transfer descriptions
{
  const tx = [['03 Nov', 'e-Transfer sent<br>JOHN DOE 9KQ2', -150.00], ['', 'Contactless Interac purchase - 4410<br>TIM HORTONS #2291', -4.35], ['06 Nov', 'Payroll Deposit<br>SHOPIFY INC', 2650.00], ['14 Nov', 'Online Banking payment - 5521<br>ROGERS', -95.40], ['', 'Monthly fee', -4.00], ['27 Nov', 'Online transfer to Deposit Account-0145', -500.00]];
  const open = 1820.15; let b = open; const rows = [['', 'Opening Balance', '', '', f2(open)]];
  tx.forEach((t, i) => { b = Math.round((b + t[2]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][0] !== ''; rows.push([t[0], t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', last ? f2(b) : '']); });
  rows.push(['', 'Closing Balance', '', '', f2(b)]);
  const html = page(`<div><b>RBC Royal Bank</b><br>Your RBC personal banking account statement<br>From October 31, 2026 to November 30, 2026<br>RBC Day to Day Banking 01234-5678901</div>
<div class="h">Details of your account activity</div>${table([{ h: 'Date', w: 50 }, { h: 'Description', w: 290 }, { h: 'Withdrawals ($)', w: 85, n: 1 }, { h: 'Deposits ($)', w: 85, n: 1 }, { h: 'Balance ($)', w: 85, n: 1 }], rows)}`);
  let d = ''; add('P06-rbc-canada', 'bank', html, tx.map(t => { if (t[0]) d = t[0]; return [d, t[2]]; }));
}
// P07 TD-style Canada: date column after amounts (documented limit) - must not be silent
{
  const tx = [['NOV03', 'TIM HORTONS #22', -3.89], ['NOV05', 'PAYROLL ACME', 1900.00], ['NOV05', 'ROGERS BPY', -85.00], ['NOV18', 'SEND E-TFR ***Ab2', -200.00], ['NOV30', 'MONTHLY ACCOUNT FEE', -16.95]];
  const open = 2004.11; let b = open; const rows = [['BALANCE FORWARD', '', '', 'NOV01', f2(open)]];
  tx.forEach(t => { b = Math.round((b + t[2]) * 100) / 100; rows.push([t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', t[0], f2(b)]); });
  const html = page(`<div><b>TD Canada Trust</b><br>STATEMENT OF ACCOUNT<br>NOV 01/26 - NOV 30/26<br>Account Type: TD EVERY DAY CHEQUING ACCOUNT</div>
${table([{ h: 'DESCRIPTION', w: 230 }, { h: 'WITHDRAWALS', w: 85, n: 1 }, { h: 'DEPOSITS', w: 85, n: 1 }, { h: 'DATE', w: 55 }, { h: 'BALANCE', w: 85, n: 1 }], rows)}`);
  add('P07-td-date-after', 'bank', html, tx.map(t => [t[0], t[2]]));
}
// P08 CommBank AU: balances with CR, opening/closing rows, $ signs in amounts
{
  const tx = [['02 Nov', 'Transfer To J Citizen CommBank App Rent', -620.00], ['05 Nov', 'Wdl ATM CBA ATM Sydney Central NSW', -100.00], ['09 Nov', 'Salary Acme Pty Ltd 0041', 2984.50], ['15 Nov', 'Woolworths 1234 Sydney NS AUS Card xx1234 Value Date: 13/11/2026', -88.65], ['28 Nov', 'Direct Debit 123456 ORIGIN ENERGY', -142.30]];
  const open = 731.22; let b = open; const rows = [['01 Nov', '2026 OPENING BALANCE', '', '', '$' + f2(open) + ' CR']];
  tx.forEach(t => { b = Math.round((b + t[2]) * 100) / 100; rows.push([t[0], t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', '$' + f2(b) + ' CR']); });
  rows.push(['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + f2(b) + ' CR']);
  const html = page(`<div><b>Commonwealth Bank of Australia</b><br>Smart Access<br>Statement Period 1 Nov 2026 - 30 Nov 2026<br>BSB 062-000 Account Number 1234 5678</div>
${table([{ h: 'Date', w: 50 }, { h: 'Transaction', w: 300 }, { h: 'Debit', w: 80, n: 1 }, { h: 'Credit', w: 80, n: 1 }, { h: 'Balance', w: 100, n: 1 }], rows)}`);
  add('P08-commbank-au', 'bank', html, tx.map(t => [t[0], t[2]]));
}
// P09 HDFC India: dd/mm/yy, Value Dt, lakh grouping, wrapped narration
{
  const tx = [['02/11/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-<br>630612345678-PAYMENT FROM PHONE', '0000630612345678', '02/11/26', -456.00], ['05/11/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT<br>LTD-SALARY NOV', 'HDFCN52026110512', '05/11/26', 145230.00], ['07/11/26', 'ATW-416021XXXXXX1234-S1ANMU01-MUMBAI', '0000000004321', '07/11/26', -10000.00], ['19/11/26', 'ACH D- TP ACH ICICIPRULIFE-12345678', '0000003344556', '19/11/26', -25118.40], ['25/11/26', 'IMPS-632912345678-RAHUL S-SBIN-XXXXX', '0000632912345678', '25/11/26', -7500.00]];
  const open = 123456.78; let b = open; const rows = tx.map(t => { b = Math.round((b + t[4]) * 100) / 100; return [t[0], t[1], t[2], t[3], t[4] < 0 ? f2(t[4], { lakh: 1 }) : '', t[4] > 0 ? f2(t[4], { lakh: 1 }) : '', f2(b, { lakh: 1 })]; });
  const html = page(`<div><b>HDFC BANK LIMITED</b><br>Statement of account<br>From : 01/11/2026 To : 30/11/2026<br>IFSC : HDFC0000123</div>
<p>Opening Balance ${f2(open, { lakh: 1 })} &nbsp; Closing Bal ${f2(b, { lakh: 1 })}</p>
${table([{ h: 'Date', w: 50 }, { h: 'Narration', w: 190 }, { h: 'Chq./Ref.No.', w: 75 }, { h: 'Value Dt', w: 45 }, { h: 'Withdrawal Amt.', w: 65, n: 1 }, { h: 'Deposit Amt.', w: 65, n: 1 }, { h: 'Closing Balance', w: 70, n: 1 }], rows)}`);
  add('P09-hdfc-india', 'bank', html, tx.map(t => [t[0], t[4]]));
}
// P10 Chase card: sub-headings, payments negative, interest line, minimum payment etc
{
  const pay = [['11/05', 'Payment Thank You-Mobile', -850.00]];
  const pur = [['10/16', 'AMAZON MKTPL*BZ12P3 Amzn.com/bill WA', 34.99], ['10/18', 'UBER *EATS HELP.UBER.COM CA', 27.45], ['10/24', 'AMAZON MKTPL*RETURN Amzn.com/bill WA', -12.99], ['11/02', 'SPOTIFY USA 877-7781161 NY', 11.99], ['11/09', 'COSTCO GAS #1022 SEATTLE WA', 52.10]];
  const intr = [['11/13', 'PURCHASE INTEREST CHARGE', 18.42]];
  const prev = 1450.00; const all = [...pay, ...pur, ...intr]; const nb = Math.round((prev + all.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const cols = [{ h: 'Date of Transaction', w: 80 }, { h: 'Merchant Name or Transaction Description', w: 380 }, { h: '$ Amount', w: 80, n: 1 }];
  const html = page(`<div><b>Chase Freedom Unlimited</b><br>Opening/Closing Date 10/14/26 - 11/13/26<br>Account Number: XXXX XXXX XXXX 4521</div>
<div class="h">ACCOUNT SUMMARY</div><table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="n">$${f2(prev)}</td></tr><tr><td>Payment, Credits</td><td class="n">-$862.99</td></tr><tr><td>Purchases</td><td class="n">+$126.53</td></tr><tr><td>Interest Charged</td><td class="n">+$18.42</td></tr><tr><td>New Balance</td><td class="n">$${f2(nb)}</td></tr><tr><td>Credit Limit</td><td class="n">$10,000</td></tr><tr><td>Minimum Payment Due</td><td class="n">$40.00</td></tr><tr><td>Payment Due Date</td><td class="n">12/10/26</td></tr></table>
<div class="h">ACCOUNT ACTIVITY</div>${table(cols, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(r => [r[0], r[1], f2(r[2]).replace(/^/, '-')]), ['', '<b>PURCHASE</b>', ''], ...pur.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + f2(r[2])]), ['', '<b>INTEREST CHARGED</b>', ''], ...intr.map(r => [r[0], r[1], f2(r[2])]), ['', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '$18.42']])}`);
  add('P10-chase-card', 'card', html, all.map(r => [r[0], -r[2]]));
}
// P11 Capital One-style card: Trans Date | Post Date, "- $500.00" credits with a space, $ amounts
{
  const tx = [['Oct 22', 'Oct 23', 'CAPITAL ONE MOBILE PYMT', -500.00], ['Oct 25', 'Oct 26', 'TARGET 00012345 MINNEAPOLIS MN', 63.12], ['Nov 1', 'Nov 2', 'WALGREENS #4411 CHICAGO IL', 18.07], ['Nov 3', 'Nov 4', 'TARGET 00012345 MINNEAPOLIS MN', -20.00], ['Nov 12', 'Nov 13', 'DELTA AIR LINES ATLANTA', 412.60]];
  const prev = 980.20; const nb = Math.round((prev + tx.reduce((a, x) => a + x[3], 0)) * 100) / 100;
  const html = page(`<div><b>Capital One Quicksilver Card</b><br>Oct 18, 2026 - Nov 17, 2026 | 31 days in Billing Cycle</div>
<table class="sum" style="width:70%"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr><tr><td>$${f2(prev)}</td><td>- $500.00</td><td>- $20.00</td><td>+ $493.79</td><td>+ $0.00</td><td>+ $0.00</td><td>+ $0.00</td><td>= $${f2(nb)}</td></tr></table>
<p>Credit Limit $5,000.00 &nbsp; Minimum Payment Due $35.00</p>
<div class="h">Transactions</div>${table([{ h: 'Trans Date', w: 55 }, { h: 'Post Date', w: 55 }, { h: 'Description', w: 340 }, { h: 'Amount', w: 80, n: 1 }], tx.map(t => [t[0], t[1], t[2], (t[3] < 0 ? '- ' : '') + '$' + f2(t[3])]))}`);
  add('P11-capone-card', 'card', html, tx.map(t => [t[0], -t[3]]));
}
// P12 Barclaycard UK: credits marked CR, DMY words
{
  const tx = [['12 Oct', 'Payment By Direct Debit - Thank You', -230.00], ['14 Oct', 'ASDA SUPERSTORE LEEDS', 72.15], ['21 Oct', 'TRAINLINE.COM LONDON', 48.30], ['30 Oct', 'AMAZON.CO.UK REFUND', -15.99], ['02 Nov', 'SHELL KIRKSTALL LEEDS', 61.04]];
  const prev = 1203.44; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const html = page(`<div><b>Barclaycard Platinum</b><br>Statement date 08 Nov 2026<br>Statement period 09 Oct 2026 to 08 Nov 2026</div>
<p>Previous balance £${f2(prev)}</p><p>New balance £${f2(nb)}</p><p>Minimum payment £25.00 &nbsp; Credit limit £4,000.00</p>
<div class="h">Your transactions</div>${table([{ h: 'Date', w: 60 }, { h: 'Description', w: 380 }, { h: 'Amount', w: 90, n: 1 }], tx.map(t => [t[0], t[1], '£' + f2(t[2]) + (t[2] < 0 ? ' CR' : '')]))}`);
  add('P12-barclaycard-cr', 'card', html, tx.map(t => [t[0], -t[2]]));
}
// P13 AU card with trailing minus for credits and closing balance
{
  const tx = [['04 Nov', 'BPAY PAYMENT RECEIVED', -1000.00], ['06 Nov', 'COLES 0456 MELBOURNE', 112.40], ['11 Nov', 'JB HI FI ONLINE', 349.00], ['18 Nov', 'JB HI FI ONLINE', -349.00], ['25 Nov', 'QANTAS AIRWAYS MASCOT', 588.20], ['30 Nov', 'INTEREST CHARGED ON PURCHASES', 21.08]];
  const open = 2140.00; const close = Math.round((open + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const html = page(`<div><b>Westpac Low Rate Card</b><br>Statement Period 01/11/2026 - 30/11/2026</div><p>Opening balance $${f2(open)} &nbsp;&nbsp; Closing balance $${f2(close)}</p><p>Credit limit $8,000.00 &nbsp; Minimum payment $${f2(close * 0.02)}</p>
${table([{ h: 'Date', w: 60 }, { h: 'Transaction details', w: 380 }, { h: 'Amount (A$)', w: 90, n: 1 }], tx.map(t => [t[0], t[1], f2(t[2]) + (t[2] < 0 ? '-' : '')]))}`);
  add('P13-au-card-trailing-minus', 'card', html, tx.map(t => [t[0], -t[2]]));
}
// P14 HELOC with single signed amount column and balance owed
{
  const tx = [['11/03/2026', 'ADVANCE - ONLINE TRANSFER TO CHECKING', 5000.00], ['11/15/2026', 'PAYMENT - THANK YOU', -650.00], ['11/30/2026', 'INTEREST CHARGE', 212.17]];
  const open = 42000.00; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], amt: t[2] })));
  const html = page(`<div><b>First Community Credit Union</b><br>Home Equity Line of Credit Statement<br>Statement Period 11/01/2026 - 11/30/2026<br>Credit Limit $75,000.00 &nbsp; Available Credit $${f2(75000 - rows[rows.length - 1].bal)}</div>
<p>Previous Balance $${f2(open)} &nbsp; New Balance $${f2(rows[rows.length - 1].bal)} &nbsp; Minimum Payment Due $650.00</p>
${table([{ h: 'Date', w: 70 }, { h: 'Description', w: 300 }, { h: 'Amount', w: 90, n: 1 }, { h: 'Balance', w: 90, n: 1 }], rows.map(r => [r.d, r.s, (r.amt < 0 ? '-' : '') + f2(r.amt), f2(r.bal)]))}`);
  add('P14-heloc-signed', 'loc', html, tx.map(t => [t[0], -t[2]]), 'liability: by the page convention, advances/interest negative');
}
// P15 LOC with advances/payments columns and balance owed
{
  const tx = [['11/03/2026', 'ADVANCE ONLINE TRANSFER', 5000.00], ['11/15/2026', 'PAYMENT RECEIVED', -650.00], ['11/30/2026', 'INTEREST CHARGE', 212.17]];
  const open = 42000.00; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], amt: t[2] })));
  const html = page(`<div><b>First Community Credit Union</b><br>Personal Line of Credit Statement<br>Statement Period 11/01/2026 - 11/30/2026<br>Credit Limit $75,000.00</div>
<p>Previous Balance $${f2(open)} &nbsp; New Balance $${f2(rows[rows.length - 1].bal)}</p>
${table([{ h: 'Date', w: 70 }, { h: 'Description', w: 260 }, { h: 'Advances', w: 80, n: 1 }, { h: 'Payments', w: 80, n: 1 }, { h: 'Balance', w: 90, n: 1 }], rows.map(r => [r.d, r.s, r.amt > 0 ? f2(r.amt) : '', r.amt < 0 ? f2(r.amt) : '', f2(r.bal)]))}`);
  add('P15-loc-columns', 'loc', html, tx.map(t => [t[0], -t[2]]), 'liability');
}
// P16 Credit-union newest-first with running balance, withdrawals/deposits columns, multi-page
{
  const base = [['11/02/2026', 'POS PURCHASE KROGER #455', -61.22], ['11/04/2026', 'ACH DEPOSIT STATE OF OHIO PAYROLL', 1822.40], ['11/06/2026', 'SHARE DRAFT #1201', -95.00], ['11/09/2026', 'ACH DEBIT AEP OHIO', -144.18], ['11/12/2026', 'TRANSFER TO SHARE 0001', -300.00], ['11/15/2026', 'POS PURCHASE SPEEDWAY', -38.50], ['11/18/2026', 'DIVIDEND', 0.42], ['11/20/2026', 'ACH DEPOSIT STATE OF OHIO PAYROLL', 1822.40], ['11/23/2026', 'POS PURCHASE MEIJER', -122.09], ['11/24/2026', 'ATM WITHDRAWAL', -60.00], ['11/27/2026', 'VISA PAYMENT ONLINE', -400.00], ['11/29/2026', 'ACH DEBIT NETFLIX', -15.49]];
  const open = 640.10; const rows = run(open, base.map(t => ({ d: t[0], s: t[1], amt: t[2] }))).reverse();
  const tr = r => [r.d, r.s, r.amt < 0 ? f2(r.amt) : '', r.amt > 0 ? f2(r.amt) : '', f2(r.bal)];
  const cols = [{ h: 'Date', w: 70 }, { h: 'Description', w: 280 }, { h: 'Withdrawals', w: 80, n: 1 }, { h: 'Deposits', w: 80, n: 1 }, { h: 'Balance', w: 90, n: 1 }];
  const html = page(`<div><b>Buckeye Community Credit Union</b><br>Checking 0010 &nbsp; Statement Period 11/01/2026 - 11/30/2026</div><p>Beginning Balance $${f2(open)} &nbsp; Ending Balance $${f2(rows[0].bal)}</p>
${table(cols, rows.slice(0, 7).map(tr))}<p>Continued on next page</p><div class="pb"></div><div>Buckeye Community Credit Union &nbsp; Page 2 of 2</div>${table(cols, rows.slice(7).map(tr))}`);
  add('P16-cu-newest-first', 'bank', html, [...base].reverse().map(t => [t[0], t[2]]));
}
// P17 Card with credit closing balance (CR) after overpayment
{
  const tx = [['11/02', 'ONLINE PAYMENT - THANK YOU', -400.00], ['11/08', 'STARBUCKS STORE 1123', 6.75], ['11/19', 'APPLE.COM/BILL', 2.99], ['11/25', 'HOME DEPOT 4410', 54.10]];
  const prev = 210.50; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const html = page(`<div><b>US Bank Visa Signature</b><br>Statement Period: 10/28/2026 to 11/27/2026</div><p>Previous Balance $${f2(prev)} &nbsp; New Balance $${f2(nb)} CR</p><p>Credit Limit $6,500 &nbsp; Minimum Payment Due $0.00</p>
${table([{ h: 'Post Date', w: 60 }, { h: 'Trans Date', w: 60 }, { h: 'Description', w: 330 }, { h: 'Amount', w: 90, n: 1 }], tx.map(t => [t[0], t[0], t[1], f2(t[2]) + (t[2] < 0 ? ' CR' : '')]))}`);
  add('P17-card-credit-balance', 'card', html, tx.map(t => [t[0], -t[2]]));
}
// P18 Monzo/Starling-style UK app statement: signed amounts, balance, ISO-ish "02/11/2026"
{
  const tx = [['02/11/2026', 'Pret A Manger', -4.75], ['03/11/2026', 'Salary from ACME LTD', 2100.00], ['05/11/2026', 'Octopus Energy', -88.00], ['13/11/2026', 'Transfer to Savings Pot', -250.00], ['24/11/2026', 'Refund from ASOS', 32.00], ['29/11/2026', 'Uber Trip', -12.40]];
  const open = 205.61; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], amt: t[2] })));
  const html = page(`<div><b>Monzo Bank Limited</b><br>Personal Account statement<br>01/11/2026 - 30/11/2026<br>Sort code 04-00-04 Account number 12345678</div>
<p>Balance on 01/11/2026 £${f2(open)}</p>${table([{ h: 'Date', w: 70 }, { h: 'Description', w: 300 }, { h: '(GBP) Amount', w: 90, n: 1 }, { h: '(GBP) Balance', w: 90, n: 1 }], rows.map(r => [r.d, r.s, (r.amt < 0 ? '-' : '') + f2(r.amt), f2(r.bal)]))}<p>Balance on 30/11/2026 £${f2(rows[rows.length - 1].bal)}</p>`);
  add('P18-monzo-signed', 'bank', html, tx.map(t => [t[0], t[2]]));
}
// P19 Discover-style card: all amounts positive, payments in a section; previous balance, new balance
{
  const pay = [['Nov 08', 'INTERNET PAYMENT - THANK YOU', 300.00]];
  const pur = [['Oct 20', 'SAFEWAY #1189 DENVER CO', 76.30], ['Oct 29', 'NETFLIX.COM LOS GATOS CA', 15.49], ['Nov 03', 'CHEVRON 0098812 DENVER CO', 44.01]];
  const prev = 612.55; const nb = Math.round((prev - 300 + 76.30 + 15.49 + 44.01) * 100) / 100;
  const cols = [{ h: 'Trans. date', w: 70 }, { h: 'Purchases, Payments and Credits', w: 360 }, { h: 'Amount', w: 90, n: 1 }];
  const html = page(`<div><b>Discover it Card</b><br>Open Date: Oct 17, 2026 - Close Date: Nov 16, 2026</div><p>Previous Balance $${f2(prev)}</p><p>New Balance $${f2(nb)}</p><p>Minimum Payment Due $35.00 &nbsp; Credit Line $7,500</p>
<div class="h">Transactions</div>${table(cols, [['', '<b>PAYMENTS AND CREDITS</b>', ''], ...pay.map(r => [r[0], r[1], '$' + f2(r[2])]), ['', '<b>PURCHASES</b>', ''], ...pur.map(r => [r[0], r[1], '$' + f2(r[2])])])}`);
  add('P19-discover-all-positive', 'card', html, [...pay.map(r => [r[0], r[2]]), ...pur.map(r => [r[0], -r[2]])]);
}
// P20 NAB AU bank: Particulars | Debits | Credits | Balance with "Cr"/"Dr" balance suffixes going overdrawn
{
  const tx = [['3 Nov 2026', 'EFTPOS ALDI STORES 41', -120.55], ['6 Nov 2026', 'TRANSFER FROM ACME PTY LTD WAGES', 1500.00], ['12 Nov 2026', 'DIRECT DEBIT AGL SALES', -310.00], ['17 Nov 2026', 'INTERNET BPAY TELSTRA', -89.00], ['26 Nov 2026', 'ONLINE TRANSFER TO 4432 RENT', -1200.00]];
  const open = 150.25; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], amt: t[2] })));
  const bs = v => f2(v) + (v < 0 ? ' Dr' : ' Cr');
  const html = page(`<div><b>National Australia Bank</b><br>NAB Classic Banking<br>Statement starts 1 November 2026 Statement ends 30 November 2026<br>BSB 083-004</div>
<p>Opening balance $${bs(open)} &nbsp; Closing balance $${bs(rows[rows.length - 1].bal)}</p>
${table([{ h: 'Date', w: 75 }, { h: 'Particulars', w: 270 }, { h: 'Debits', w: 75, n: 1 }, { h: 'Credits', w: 75, n: 1 }, { h: 'Balance', w: 90, n: 1 }], [['1 Nov 2026', 'Brought forward', '', '', bs(open)], ...rows.map(r => [r.d, r.s, r.amt < 0 ? f2(r.amt) : '', r.amt > 0 ? f2(r.amt) : '', bs(r.bal)])])}`);
  add('P20-nab-au-overdrawn', 'bank', html, tx.map(t => [t[0], t[2]]));
}

// P14b LOC (Canadian style) with withdrawals/deposits columns and balance owed
{
  const tx = [['Nov 03', 'LOC ADVANCE TO CHEQUING', 5000.00], ['Nov 15', 'PAYMENT FROM CHEQUING', -650.00], ['Nov 30', 'INTEREST', 212.17]];
  const open = 42000.00; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], amt: t[2] })));
  const html = page(`<div><b>Scotiabank</b><br>ScotiaLine Personal Line of Credit<br>Statement Period Nov 1, 2026 to Nov 30, 2026<br>Credit Limit $75,000.00</div>
${table([{ h: 'Date', w: 60 }, { h: 'Transactions', w: 260 }, { h: 'Withdrawals', w: 85, n: 1 }, { h: 'Deposits', w: 85, n: 1 }, { h: 'Balance', w: 90, n: 1 }], [['Nov 01', 'Opening Balance', '', '', f2(open)], ...rows.map(r => [r.d, r.s, r.amt > 0 ? f2(r.amt) : '', r.amt < 0 ? f2(r.amt) : '', f2(r.bal)]), ['Nov 30', 'Closing Balance', '', '', f2(rows[rows.length - 1].bal)]])}`);
  add('P14b-loc-wd-dep-cols', 'loc', html, tx.map(t => [t[0], -t[2]]), 'liability');
}
// P21 Amex: =$ new balance, card-ending sub-headings, * dates, -$ credits, YTD totals
{
  const pay = [['11/05/26*', 'ONLINE PAYMENT - THANK YOU', -1200.00]];
  const cred = [['11/09/26', 'DELTA AIR LINES REFUND ATLANTA GA', -89.00]];
  const chg = [['10/18/26', 'WHOLE FOODS MARKET #10235 SEATTLE WA', 112.43], ['10/27/26', 'UBER TRIP HELP.UBER.COM CA', 23.18], ['11/02/26', 'DELTA AIR LINES ATLANTA GA', 389.00], ['11/11/26', 'AMAZON WEB SERVICES AWS.AMAZON.CO WA', 41.27]];
  const prev = 1544.10; const all = [...pay, ...cred, ...chg]; const nb = Math.round((prev + all.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const c3 = [{ h: '', w: 70 }, { h: '', w: 380 }, { h: 'Amount', w: 90, n: 1 }];
  const html = page(`<div><b>Blue Cash Preferred® Card</b><br>Closing Date 11/14/26 &nbsp; Account Ending 1-41002</div>
<table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${f2(prev)}</td></tr><tr><td>Payments/Credits</td><td class="n">-$${f2(1289)}</td></tr><tr><td>New Charges</td><td class="n">+$${f2(565.88)}</td></tr><tr><td>Fees</td><td class="n">+$0.00</td></tr><tr><td>Interest Charged</td><td class="n">+$0.00</td></tr><tr><td><b>New Balance</b></td><td class="n"><b>=$${f2(nb)}</b></td></tr><tr><td>Minimum Payment Due</td><td class="n">$40.00</td></tr></table>
<div class="h">Detail &nbsp; *Indicates posting date</div>
${table([{ h: 'Date', w: 70 }, { h: 'Description', w: 380 }, { h: 'Amount', w: 90, n: 1 }], [['', '<b>Payments</b>', ''], ...pay.map(r => [r[0], r[1], '-$' + f2(r[2])]), ['', '<b>Credits</b>', ''], ...cred.map(r => [r[0], r[1], '-$' + f2(r[2])]), ['', '<b>Total Payments and Credits</b>', '<b>-$1,289.00</b>'], ['', '<b>New Charges</b>', ''], ['', 'JOHN Q PUBLIC Card Ending 1-41002', ''], ...chg.map(r => [r[0], r[1], '$' + f2(r[2])]), ['', '<b>Total New Charges</b>', '<b>$565.88</b>']])}
<div class="h">2026 Fees and Interest Totals Year-to-Date</div>${table([{ h: '', w: 450 }, { h: 'Amount', w: 90, n: 1 }], [['Total Fees in 2026', '$0.00'], ['Total Interest in 2026', '$57.12']])}`);
  add('P21-amex-card', 'card', html, all.map(r => [r[0], -r[2]]));
}
// P22 Apple Card style: Daily Cash column beside Amount
{
  const pay = [['11/04/2026', 'ACH Deposit Internet transfer from account ending in 1234', -350.00]];
  const tx = [['10/31/2026', 'TRADER JOE S #552 AUSTIN TX', '2%', '$1.68', 84.17], ['11/07/2026', 'APPLE.COM/BILL', '3%', '$0.30', 9.99], ['11/19/2026', 'UBER *TRIP', '2%', '$0.36', 18.20]];
  const prev = 420.55; const nb = Math.round((prev - 350 + 84.17 + 9.99 + 18.20) * 100) / 100;
  const html = page(`<div><b>Apple Card</b><br>Statement November 2026 &nbsp; Oct 31 — Nov 30, 2026</div>
<table class="sum" style="width:55%"><tr><td>Previous Monthly Balance</td><td class="n">$${f2(prev)}</td></tr><tr><td>Payments &amp; Credits</td><td class="n">-$350.00</td></tr><tr><td>New Charges</td><td class="n">$112.36</td></tr><tr><td>Interest Charged</td><td class="n">$0.00</td></tr><tr><td>Total Balance</td><td class="n">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="n">$25.00</td></tr></table>
<div class="h">Payments</div>${table([{ h: 'Date', w: 80 }, { h: 'Description', w: 380 }, { h: 'Amount', w: 90, n: 1 }], [...pay.map(r => [r[0], r[1], '-$' + f2(r[2])]), ['', 'Total payments for this period', '-$350.00']])}
<div class="h">Transactions</div>${table([{ h: 'Date', w: 80 }, { h: 'Description', w: 290 }, { h: 'Daily Cash', w: 90, n: 1 }, { h: 'Amount', w: 90, n: 1 }], [...tx.map(r => [r[0], r[1], r[2] + ' &nbsp; ' + r[3], '$' + f2(r[4])]), ['', 'Total charges, credits and returns', '$2.34', '$112.36']])}`);
  add('P22-apple-card-daily-cash', 'card', html, [[pay[0][0], 350], ...tx.map(r => [r[0], -r[4]])]);
}
// P23 HDFC credit card India: Cr suffix, horizontal summary with Total Dues
{
  const tx = [['03/11/2026', 'PAYMENT RECEIVED THANK YOU', -15000.00], ['06/11/2026', 'AMAZON PAY INDIA PVT LTD BANGALORE', 2499.00], ['12/11/2026', 'SWIGGY BANGALORE', 643.50], ['20/11/2026', 'IRCTC WWW.IRCTC.CO.IN', 1820.00], ['24/11/2026', 'FINANCE CHARGES', 412.36]];
  const open = 18760.25; const close = Math.round((open + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const html = page(`<div><b>HDFC Bank Credit Card</b><br>Statement for HDFC Bank Regalia Credit Card<br>Statement Date: 28/11/2026 &nbsp; Billing Period 29/10/2026 - 28/11/2026</div>
<table class="sum" style="width:90%"><tr><td>Opening Balance</td><td>Payment/Credits</td><td>Purchase/Debits</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${f2(open, { lakh: 1 })}</td><td>15,000.00</td><td>4,962.50</td><td>412.36</td><td>${f2(close, { lakh: 1 })}</td></tr></table>
<p>Minimum Amount Due 1,000.00 &nbsp; Credit Limit 3,00,000</p>
<div class="h">Domestic Transactions</div>${table([{ h: 'Date', w: 80 }, { h: 'Transaction Description', w: 360 }, { h: 'Amount (in Rs.)', w: 100, n: 1 }], tx.map(t => [t[0], t[1], f2(t[2], { lakh: 1 }) + (t[2] < 0 ? ' Cr' : '')]))}`);
  add('P23-hdfc-card-cr', 'card', html, tx.map(t => [t[0], -t[2]]));
}
// P24 TD Visa Canada: previous balance and new balance printed as rows inside the table
{
  const tx = [['OCT 20', 'OCT 21', 'LOBLAWS #1023 TORONTO', 96.44], ['OCT 28', 'OCT 29', 'PAYMENT - THANK YOU', -700.00], ['NOV 02', 'NOV 03', 'PRESTO AUTL TORONTO', 40.00], ['NOV 11', 'NOV 12', 'AMZN Mktp CA WWW.AMAZON.CA', 54.23], ['NOV 14', 'NOV 14', 'INTEREST ON PURCHASES', 11.08]];
  const prev = 1210.37; const nb = Math.round((prev + tx.reduce((a, x) => a + x[3], 0)) * 100) / 100;
  const html = page(`<div><b>TD Cash Back Visa Infinite* Card</b><br>STATEMENT PERIOD: October 17, 2026 to November 16, 2026<br>Credit Limit $8,000.00 &nbsp; Minimum Payment $${f2(nb * 0.03)}</div>
${table([{ h: 'TRANSACTION DATE', w: 70 }, { h: 'POSTING DATE', w: 70 }, { h: 'ACTIVITY DESCRIPTION', w: 300 }, { h: 'AMOUNT($)', w: 90, n: 1 }], [['', '', 'PREVIOUS STATEMENT BALANCE', '$' + f2(prev)], ...tx.map(t => [t[0], t[1], t[2], (t[3] < 0 ? '-' : '') + '$' + f2(t[3])]), ['', '', 'NEW BALANCE', '$' + f2(nb)]])}`);
  add('P24-td-visa-rows', 'card', html, tx.map(t => [t[0], -t[3]]));
}
// P25 Lloyds UK multi-page: Money In before Money Out, Type codes, brought/carried forward
{
  const tx = [['01 Nov 26', 'CARD PAYMENT TESCO STORES 2041', 'DEB', -31.50], ['02 Nov 26', 'ACME LTD SALARY', 'BGC', 2250.00], ['03 Nov 26', 'BRITISH GAS', 'DD', -64.00], ['05 Nov 26', 'J SMITH RENT', 'FPO', -825.00], ['08 Nov 26', 'CASH HALIFAX 08NOV', 'CPT', -50.00], ['11 Nov 26', 'AMAZON.CO.UK', 'DEB', -19.99], ['14 Nov 26', 'REFUND AMAZON.CO.UK', 'DEB', 19.99], ['19 Nov 26', 'SKY DIGITAL', 'DD', -42.00], ['23 Nov 26', 'TRANSFER FROM SAVINGS', 'TFR', 300.00], ['28 Nov 26', 'COUNCIL TAX', 'DD', -151.00]];
  const open = 403.80; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], ty: t[2], amt: t[3] })));
  const cols = [{ h: 'Date', w: 60 }, { h: 'Description', w: 230 }, { h: 'Type', w: 40 }, { h: 'Money In (£)', w: 75, n: 1 }, { h: 'Money Out (£)', w: 75, n: 1 }, { h: 'Balance (£)', w: 80, n: 1 }];
  const tr = r => [r.d, r.s, r.ty, r.amt > 0 ? f2(r.amt) : 'blank', r.amt < 0 ? f2(r.amt) : 'blank', f2(r.bal)];
  const html = page(`<div><b>Lloyds Bank</b><br>Classic Account<br>01 November 2026 to 30 November 2026<br>Sort Code 30-00-00 Account Number 12345678</div>
<p>Balance on 01 November 2026 £${f2(open)} &nbsp; Money In £2,569.99 &nbsp; Money Out £1,183.49 &nbsp; Balance on 30 November 2026 £${f2(rows[rows.length - 1].bal)}</p>
<div class="h">Your Transactions</div>${table(cols, [...rows.slice(0, 5).map(tr), ['', 'Balance carried forward', '', '', '', f2(rows[4].bal)]])}<div class="pb"></div><div>Lloyds Bank &nbsp; Page 2 of 2</div>
${table(cols, [['', 'Balance brought forward', '', '', '', f2(rows[4].bal)], ...rows.slice(5).map(tr)])}`);
  add('P25-lloyds-in-before-out', 'bank', html, tx.map(t => [t[0], t[3]]));
}
// P26 SBI India: Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance, "2 Nov 2026"
{
  const tx = [['2 Nov 2026', 'BY TRANSFER-NEFT*HDFC0000240*N3062*ACME SOFTWARE', 'TRANSFER FROM 4897', 85000.00], ['4 Nov 2026', 'TO TRANSFER-UPI/DR/630811/BIGBASKET/YESB', 'TRANSFER TO 4897', -2312.75], ['10 Nov 2026', 'ATM WDL-ATM CASH 3120 SBI KORAMANGALA', '', -5000.00], ['17 Nov 2026', 'TO CLEARING-CHQ 000412 PAID', '000412', -15500.00], ['30 Nov 2026', 'CREDIT INTEREST', '', 412.00]];
  const open = 210345.60; const rows = run(open, tx.map(t => ({ d: t[0], s: t[1], r: t[2], amt: t[3] })));
  const html = page(`<div><b>STATE BANK OF INDIA</b><br>Account Statement from 1 Nov 2026 to 30 Nov 2026<br>IFSC Code SBIN0001234</div><p>Balance as on 1 Nov 2026 : ${f2(open, { lakh: 1 })}</p>
${table([{ h: 'Txn Date', w: 60 }, { h: 'Value Date', w: 60 }, { h: 'Description', w: 180 }, { h: 'Ref No./Cheque No.', w: 80 }, { h: 'Debit', w: 60, n: 1 }, { h: 'Credit', w: 65, n: 1 }, { h: 'Balance', w: 70, n: 1 }], rows.map(r => [r.d, r.d, r.s, r.r, r.amt < 0 ? f2(r.amt, { lakh: 1 }) : '', r.amt > 0 ? f2(r.amt, { lakh: 1 }) : '', f2(r.bal, { lakh: 1 })]))}
<p>Balance as on 30 Nov 2026 : ${f2(rows[rows.length - 1].bal, { lakh: 1 })}</p>`);
  add('P26-sbi-india', 'bank', html, tx.map(t => [t[0], t[3]]));
}
// P27 Chase card with interest-calculation table and YTD totals after activity
{
  const tx = [['10/21', 'Payment Thank You - Web', -300.00], ['10/22', 'STARBUCKS STORE 03311 SEATTLE WA', 5.85], ['11/01', 'COMCAST CABLE COMM 800-COMCAST WA', 89.99], ['11/13', 'PURCHASE INTEREST CHARGE', 22.31]];
  const prev = 1300.00; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const html = page(`<div><b>Chase Sapphire Preferred</b><br>Opening/Closing Date 10/14/26 - 11/13/26</div><p>Previous Balance $${f2(prev)}</p><p>New Balance $${f2(nb)}</p><p>Minimum Payment Due $${f2(40)} &nbsp; Credit Access Line $12,000</p>
<div class="h">ACCOUNT ACTIVITY</div>${table([{ h: 'Date of Transaction', w: 80 }, { h: 'Merchant Name or Transaction Description', w: 380 }, { h: '$ Amount', w: 80, n: 1 }], tx.map(t => [t[0], t[1], (t[2] < 0 ? '-' : '') + f2(t[2])]))}
<div class="h">2026 Totals Year-to-Date</div><p>Total fees charged in 2026 $0.00<br>Total interest charged in 2026 $57.12</p>
<div class="h">INTEREST CHARGES</div>${table([{ h: 'Balance Type', w: 160 }, { h: 'Annual Percentage Rate (APR)', w: 120 }, { h: 'Balance Subject To Interest Rate', w: 130, n: 1 }, { h: 'Interest Charges', w: 110, n: 1 }], [['PURCHASES', '', '', ''], ['Purchases', '24.99%(v)(d)', '$1,071.31', '$22.31'], ['CASH ADVANCES', '', '', ''], ['Cash Advances', '29.99%(v)(d)', '-0-', '-0-']])}`);
  add('P27-chase-card-interest-table', 'card', html, tx.map(t => [t[0], -t[2]]));
}

for (const p of probes) { fs.writeFileSync(new URL(p.id + '.html', OUT), p.html); }
fs.writeFileSync(new URL('./probes.json', import.meta.url), JSON.stringify(probes.map(({ html, ...p }) => p), null, 1));
console.log(probes.length, 'probes written');
