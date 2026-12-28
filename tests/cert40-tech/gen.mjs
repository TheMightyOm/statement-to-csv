// cert40 probe generator: writes html/<name>.html and exp/<name>.json (expected rows, bank convention:
// money into the account positive; for cards payments/refunds positive, charges negative).
// Print with: node tests/cert40-tech/gen.mjs && zsh tests/cert40-tech/print.sh
import fs from 'fs';
const dir = new URL('./', import.meta.url).pathname;
fs.mkdirSync(dir + 'html', { recursive: true }); fs.mkdirSync(dir + 'exp', { recursive: true });

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const m = (v, loc = 'en-US') => Math.abs(v).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sm = v => (v < 0 ? '-' : '') + m(v);
const usd = v => (v < 0 ? '-$' : '$') + m(v);
const r2 = v => Math.round(v * 100) / 100;
function d(iso, f) {
  const [y, mo, dd] = iso.split('-').map(Number); const p = n => String(n).padStart(2, '0');
  return { MD: `${p(mo)}/${p(dd)}`, MDY2: `${p(mo)}/${p(dd)}/${String(y).slice(2)}`, MDY: `${p(mo)}/${p(dd)}/${y}`, DMon: `${dd} ${MON[mo - 1]}`,
    DDMon: `${p(dd)} ${MON[mo - 1]}`, MonD: `${MON[mo - 1]} ${dd}`, MonDD: `${MON[mo - 1]} ${p(dd)}`, DMonY: `${p(dd)} ${MON[mo - 1]} ${y}`, DMY2: `${p(dd)}/${p(mo)}/${String(y).slice(2)}`, DMY: `${p(dd)}/${p(mo)}/${y}` }[f];
}
const CSS = `@page{size:letter;margin:0.5in} body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111}
table{border-collapse:collapse;width:100%;margin:6px 0} td,th{padding:2px 5px;text-align:left;vertical-align:top} th{border-bottom:1px solid #000;font-weight:bold}
.r{text-align:right} .pb{page-break-before:always} .box{border:1px solid #888;padding:6px;margin:8px 0} h2{font-size:10.5pt;margin:10px 0 2px} h1{font-size:14pt;margin:0 0 4px}
.small{font-size:7.5pt;color:#444} .two{display:flex;gap:20px} .two>div{flex:1}`;
const page = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
function tbl(head, rows, right = []) {
  const c = (v, i, tag) => `<${tag}${right.includes(i) ? ' class="r"' : ''}>${v ?? ''}</${tag}>`;
  return `<table>${head ? `<tr>${head.map((h, i) => c(h, i, 'th')).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map((v, i) => c(v, i, 'td')).join('')}</tr>`).join('')}</table>`;
}
const chunks = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const withBal = (open, rows) => { let b = open; return rows.map(r => ({ ...r, bal: (b = r2(b + r.amt)) })); };
const sum = (rows, f = () => true) => r2(rows.filter(f).reduce((a, r) => a + r.amt, 0));
const out = [];
const add = (name, kind, html, rows, extra = {}) => out.push({ name, kind, html: page(html), expected: rows.map(r => ({ date: r.date, amt: r2(r.amt), desc: r.desc })), ...extra });

// ---------------------------------------------------------------- S01 Chase-style checking: sections with positive amounts, checks paid, fees, daily ending balance grid
{
  const dep = [['2026-11-01', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2100], ['2026-11-15', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2100], ['2026-11-20', 'Remote Online Deposit 1', 50]];
  const chk = [['2026-11-05', '1021', 400], ['2026-11-12', '1022', 250]];
  const card = [['2026-11-09', 'Card Purchase 11/08 Whole Foods #10234 Austin TX Card 4321', 134.57], ['2026-11-25', 'ATM Withdrawal 11/25 123 Main St Austin TX Card 4321', 200], ['2026-11-28', 'Card Purchase 11/27 Shell Oil 57432 Austin TX Card 4321', 47.6]];
  const ele = [['2026-11-02', 'Orig CO Name:Comcast Orig ID:0000123 Desc Date: CO Entry Descr:Cable Pmt', 89.99], ['2026-11-03', 'Zelle Payment To Mike Smith Jpm99a1b2c3', 150], ['2026-11-16', 'Payment To Chase Card Ending IN 9876 11/16', 500], ['2026-11-22', 'Orig CO Name:Geico Orig ID:9876543 CO Entry Descr:Prem Coll', 112.4]];
  const fee = [['2026-11-30', 'Monthly Service Fee', 12]];
  const rows = [...dep.map(([date, desc, a]) => ({ date, desc, amt: a })), ...chk.map(([date, n, a]) => ({ date, desc: 'Check ' + n, amt: -a })), ...card.map(([date, desc, a]) => ({ date, desc, amt: -a })), ...ele.map(([date, desc, a]) => ({ date, desc, amt: -a })), ...fee.map(([date, desc, a]) => ({ date, desc, amt: -a }))];
  const open = 3512.4, close = r2(open + sum(rows));
  const chrono = [...rows].sort((a, b) => a.date.localeCompare(b.date)); let b = open; const daily = new Map(); for (const r of chrono) { b = r2(b + r.amt); daily.set(r.date, b); }
  const dl = [...daily.entries()].map(([k, v]) => [d(k, 'MD'), usd(v)]);
  const grid = chunks(dl, 3).map(g => g.flat());
  const html = `<h1>CHASE</h1><div>November 01, 2026 through November 30, 2026</div><div>Primary Account: 000000123456789</div>
  <h2>CHECKING SUMMARY</h2><div>Chase Total Checking</div>${tbl(['', 'INSTANCES', 'AMOUNT'], [['Beginning Balance', '', usd(open)], ['Deposits and Additions', dep.length, m(2100 + 2100 + 50)], ['Checks Paid', chk.length, '-' + m(650)], ['ATM &amp; Debit Card Withdrawals', card.length, '-' + m(382.17)], ['Electronic Withdrawals', ele.length, '-' + m(852.39)], ['Fees', 1, '-12.00'], ['Ending Balance', 13, usd(close)]], [1, 2])}
  <h2>DEPOSITS AND ADDITIONS</h2>${tbl(['DATE', 'DESCRIPTION', 'AMOUNT'], [...dep.map(([dt, ds, a]) => [d(dt, 'MD'), ds, usd(a)]), ['', '<b>Total Deposits and Additions</b>', '<b>$4,250.00</b>']], [2])}
  <h2>CHECKS PAID</h2>${tbl(['CHECK NO.', 'DESCRIPTION', 'DATE PAID', 'AMOUNT'], [...chk.map(([dt, n, a]) => [n + ' ^', '', d(dt, 'MD'), usd(a)]), ['', '<b>Total Checks Paid</b>', '', '<b>$650.00</b>']], [3])}
  <div class="small">If you see a description in the Checks Paid section, it means that we received only electronic information about the check, not the original or an image of the check. ^ An image of this check may be available for you to view on Chase.com.</div>
  <h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${tbl(['DATE', 'DESCRIPTION', 'AMOUNT'], [...card.map(([dt, ds, a]) => [d(dt, 'MD'), ds, usd(a)]), ['', '<b>Total ATM &amp; Debit Card Withdrawals</b>', '<b>$382.17</b>']], [2])}
  <h2>ATM &amp; DEBIT CARD SUMMARY</h2>${tbl(null, [['Mike Smith Card 4321'], ['Total ATM Withdrawals &amp; Debits', '$200.00'], ['Total Card Purchases', '$182.17'], ['Total Card Deposits &amp; Credits', '$0.00']], [1])}
  <h2>ELECTRONIC WITHDRAWALS</h2>${tbl(['DATE', 'DESCRIPTION', 'AMOUNT'], [...ele.map(([dt, ds, a]) => [d(dt, 'MD'), ds, usd(a)]), ['', '<b>Total Electronic Withdrawals</b>', '<b>$852.39</b>']], [2])}
  <h2>FEES</h2>${tbl(['DATE', 'DESCRIPTION', 'AMOUNT'], [...fee.map(([dt, ds, a]) => [d(dt, 'MD'), ds, usd(a)]), ['', '<b>Total Fees</b>', '<b>$12.00</b>']], [2])}
  <div class="small">Your monthly service fee was not waived. You can avoid the $12.00 fee with a $1,500.00 minimum daily balance.</div>
  <h2>DAILY ENDING BALANCE</h2>${tbl(['DATE', 'AMOUNT', 'DATE', 'AMOUNT', 'DATE', 'AMOUNT'], grid, [1, 3, 5])}`;
  add('S01-us-chase-sections-checks-fees', 'bank', html, rows);
}

// ---------------------------------------------------------------- S02 Wells-style: single written-out date header, two pages, daily balance, wrapped descriptions
{
  const raw = [['11/17', '', 'Purchase authorized on 11/15 Starbucks Store 0412 Seattle WA S386320000 Card 1122', -6.45], ['11/17', '', 'ATM Withdrawal authorized on 11/16 1500 4th Ave Seattle WA 0003961 ATM ID 0089N Card 1122', -100],
    ['11/18', '', 'Gusto Payroll 112026 Xxxxx4831 Jane Doe', 1625], ['11/19', '1205', 'Check', -450], ['11/20', '', 'Puget Sound Ener Bill Pay 112026 Xxxxx0921', -134.22], ['11/21', '', 'Recurring Payment authorized on 11/20 Netflix.Com Netflix.Com CA S586325000 Card 1122', -15.49],
    ['11/24', '', 'Online Transfer to Way2Save Savings Xxxxxx4455 Ref #Ib0Lmt3Cxz', -300], ['11/24', '', 'Zelle From Robert Lee on 11/24 Ref # Wfct0Xmnq2Pr Dinner', 42.5], ['11/26', '', 'Purchase authorized on 11/25 Safeway #1551 Seattle WA P00000000123456 Card 1122', -187.31],
    ['11/28', '', 'Amazon.com*Rt4Pq Amzn.com/Bill WA', -63.18], ['12/01', '', 'Rent Pay 120126 Xxxxx Avalon Bay', -1650], ['12/02', '', 'Gusto Payroll 120226 Xxxxx4831 Jane Doe', 1625],
    ['12/03', '1206', 'Check', -75], ['12/05', '', 'Verizon Wireless Payments 120526 Xxxxxxxx3301', -89.12], ['12/08', '', 'Purchase authorized on 12/06 Shell Service Station Seattle WA S306340001 Card 1122', -52.4],
    ['12/09', '', 'Venmo Cashout 120926 Xxxxx Jane Doe', 210], ['12/10', '', 'Purchase Return authorized on 12/09 Target T-0581 Seattle WA S626344000 Card 1122', 24.99], ['12/12', '', 'Chase Credit Crd Epay 121226 Xxxxxx8810', -400],
    ['12/12', '', 'Monthly Service Fee', -10], ['12/15', '', 'Interest Payment', 0.08]];
  const rows = raw.map(([md, ck, desc, amt]) => ({ date: '2026-' + md.replace('/', '-'), ck, desc, amt }));
  const open = 2104.33; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const depT = sum(rows, r => r.amt > 0), wdT = -sum(rows, r => r.amt < 0);
  const trs = wb.map((r, i) => [r.date.slice(5).replace('-', '/'), r.ck, r.desc, r.amt > 0 ? m(r.amt) : '', r.amt < 0 ? m(r.amt) : '', (wb[i + 1] && wb[i + 1].date === r.date) ? '' : m(r.bal)]);
  const H = ['Date', 'Check Number', 'Description', 'Deposits/ Additions', 'Withdrawals/ Subtractions', 'Ending daily balance'];
  const [p1, p2] = [trs.slice(0, 11), trs.slice(11)];
  const html = `<h1>Everyday Checking</h1><div style="text-align:right">December 15, 2026 &#9632; Page 1 of 2</div><div>JANE DOE<br>123 PINE ST APT 4<br>SEATTLE WA 98101</div>
  <h2>Activity summary</h2>${tbl(null, [['Beginning balance on 11/16', usd(open)], ['Deposits/Additions', m(depT)], ['Withdrawals/Subtractions', '- ' + m(wdT)], ['<b>Ending balance on 12/15</b>', '<b>' + usd(close) + '</b>']], [1])}
  <div>Account number: 1234567890 &nbsp; JANE DOE &nbsp; Washington account terms and conditions apply</div>
  <div class="box">Overdraft Protection: Your account is linked to the following for Overdraft Protection: Savings - 000004455</div>
  <h2>Transaction history</h2>${tbl(H, p1, [3, 4, 5])}
  <div class="pb"><div style="text-align:right">December 15, 2026 &#9632; Page 2 of 2</div><h2>Transaction history (continued)</h2>${tbl(H, [...p2, ['', '', 'Ending balance on 12/15', '', '', m(close)], ['', '', '<b>Totals</b>', '<b>' + usd(depT) + '</b>', '<b>' + usd(wdT) + '</b>', '']], [3, 4, 5])}
  <div class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>
  <h2>Monthly service fee summary</h2>${tbl(['Fee period 11/17/2026 - 12/15/2026', 'Standard monthly service fee $10.00', 'You paid $10.00'], [['Minimum daily balance', '$500.00', '$221.57'], ['Total amount of qualifying direct deposits', '$500.00', '$0.00']], [1, 2])}</div>`;
  add('S02-us-wells-single-date-2page', 'bank', html, rows);
}

// ---------------------------------------------------------------- S03 UK Barclays-style: money out / money in / balance, once-per-day dates, brought/carried forward
{
  const raw = [['2026-10-01', 'Card Payment to Tesco Stores 3412 On 29 Sep', -34.12], ['2026-10-01', 'Direct Debit to Thames Water Ref 99887766', -42.5], ['2026-10-02', 'Bill Payment from J Smith Ref Rent Share', 450], ['2026-10-03', 'Card Payment to Pret A Manger On 02 Oct', -6.85], ['2026-10-05', 'Direct Debit to EE Limited Ref Q1234567', -28],
    ['2026-10-07', 'Card Payment to Amazon.co.uk On 06 Oct', -19.99], ['2026-10-09', 'Cash Machine Withdrawal Barclays Bank 09 Oct', -60], ['2026-10-12', 'Standing Order to Mrs A Smith Ref Pocket Money', -20], ['2026-10-14', 'Card Payment to Sainsburys S/Mkts On 13 Oct', -71.33], ['2026-10-15', 'Refund from Amazon.co.uk', 19.99],
    ['2026-10-19', 'Direct Debit to British Gas Ref 8500112233', -65], ['2026-10-23', 'Card Payment to Trainline.com On 22 Oct', -54.2], ['2026-10-26', 'Transfer to Barclays Savings 20-11-33 41526374', -200], ['2026-10-28', 'Direct Credit from ACME UK LTD Salary', 2315.4], ['2026-10-29', 'Direct Debit to Council Tax Ref 77001122', -156],
    ['2026-10-30', 'Card Payment to Uber Trip On 29 Oct', -12.4], ['2026-10-30', 'Interest Paid', 0.41]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 1245.67; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const tr = (r, i, arr) => [i > 0 && arr[i - 1].date === r.date ? '' : d(r.date, 'DMon'), r.desc, r.amt < 0 ? m(r.amt) : '', r.amt > 0 ? m(r.amt) : '', m(r.bal)];
  const p1 = wb.slice(0, 9), p2 = wb.slice(9);
  const H = ['Date', 'Description', 'Money out £', 'Money in £', 'Balance £'];
  const html = `<h1>Barclays</h1><div>Your Barclays Bank Account statement</div><div>Mr J Smith &nbsp; Sort Code 20-11-33 &nbsp; Account No 12345678</div><div>1 Oct - 31 Oct 2026</div>
  <div class="box">${tbl(null, [['Start balance', '£' + m(open)], ['Money in', '£' + m(sum(rows, r => r.amt > 0))], ['Money out', '£' + m(-sum(rows, r => r.amt < 0))], ['End balance', '£' + m(close)]], [1])}<div class="small">Your deposit is eligible for protection by the Financial Services Compensation Scheme up to £85,000.</div></div>
  <h2>Your transactions</h2>${tbl(H, [[d('2026-10-01', 'DMon'), 'Start balance', '', '', m(open)], ...p1.map((r, i) => tr(r, i, p1)), ['', 'Balance carried forward', '', '', m(p1[p1.length - 1].bal)]], [2, 3, 4])}
  <div class="pb"><div>Page 2 &nbsp; 1 Oct - 31 Oct 2026 &nbsp; Sort Code 20-11-33 Account No 12345678</div>${tbl(H, [['', 'Balance brought forward', '', '', m(p1[p1.length - 1].bal)], ...p2.map((r, i) => tr(r, i, p2)), [d('2026-10-31', 'DMon'), 'End balance', '', '', m(close)]], [2, 3, 4])}
  <div class="box">Interest rates: Credit interest 0.01% AER. Arranged overdraft 35.0% EAR variable. Overdraft limit £500.00.</div></div>`;
  add('S03-uk-barclays-bf-cf', 'bank', html, rows);
}

// ---------------------------------------------------------------- S04 UK credit card: CR credits, minimum payment warning, interest box
{
  const raw = [['2026-10-16', 'TESCO STORES 2231 LONDON', 45.62], ['2026-10-18', 'NETFLIX.COM 866-579-7172', 10.99], ['2026-10-21', 'DIRECT DEBIT PAYMENT - THANK YOU', -500], ['2026-10-22', 'JOHN LEWIS 0412 OXFORD ST', 189], ['2026-10-25', 'SHELL KINGS CROSS', 62.18],
    ['2026-10-29', 'JOHN LEWIS 0412 OXFORD ST REFUND', -45], ['2026-11-02', 'DELIVEROO LONDON', 23.4], ['2026-11-05', 'TFL TRAVEL CH TFL.GOV.UK/CP', 38.6], ['2026-11-09', 'AMAZON MARKETPLACE AMAZON.CO.UK', 64.3], ['2026-11-13', 'INTEREST ON PURCHASES', 14.87]];
  const rows = raw.map(([date, desc, a]) => ({ date, desc, amt: -a }));
  const prev = 812.4, newb = r2(prev - sum(rows));
  const html = `<h1>Barclaycard Platinum</h1><div>Statement date 14 Nov 2026 &nbsp; Account number ending 4417</div><div>Statement period 15 Oct 2026 to 14 Nov 2026</div>
  <div class="two"><div class="box">${tbl(null, [['Previous balance', '£' + m(prev)], ['Payments and refunds', '£' + m(545) + ' CR'], ['New spending', '£' + m(-sum(rows, r => r.amt < 0) - 14.87)], ['Interest and charges', '£14.87'], ['<b>New balance</b>', '<b>£' + m(newb) + '</b>']], [1])}</div>
  <div class="box">${tbl(null, [['Minimum payment', '£25.00'], ['Pay by', '9 Dec 2026'], ['Credit limit', '£3,500.00'], ['Available to spend', '£' + m(3500 - newb)]], [1])}</div></div>
  <div class="box"><b>Minimum payment warning:</b> If you make only the minimum payment each month, it will take you longer and cost you more to clear your balance. Paying £25.00 a month would take 5 years and 3 months and cost £612.40 in interest.</div>
  <h2>Your transactions</h2>${tbl(['Date', 'Description', 'Amount £'], rows.map(r => [d(r.date, 'DMon'), r.desc, r.amt > 0 ? m(r.amt) + ' CR' : m(r.amt)]), [2])}
  <h2>Interest rates</h2>${tbl(['', 'Monthly rate', 'Annual rate', 'Balance'], [['Purchases', '1.920%', '25.9%', '£' + m(newb - 14.87)], ['Cash', '2.250%', '30.6%', '£0.00']], [1, 2, 3])}
  <div class="small">Estimated interest next month if you pay the minimum: £18.20</div>`;
  add('S04-uk-card-cr-minpay', 'card', html, rows);
}

// ---------------------------------------------------------------- S05 US card: horizontal payment summary, rewards box, marketing box, min-payment table, interest table
{
  const pay = [['2026-11-05', 'Payment Thank You-Mobile', 1250], ['2026-11-10', 'AMAZON MKTPL RETURN AMZN.COM/BILL WA', 23.45]];
  const pur = [['2026-10-23', 'UBER *EATS HELP.UBER.COM CA', 31.27], ['2026-10-26', 'TRADER JOE S #552 AUSTIN TX', 88.14], ['2026-10-30', 'SPOTIFY USA 877-7781161 NY', 11.99], ['2026-11-02', 'DELTA AIR 0062345678901 DELTA.COM GA', 412.6],
    ['2026-11-07', 'HEB #022 AUSTIN TX', 126.48], ['2026-11-12', 'AMAZON MKTPL*ZX12AB34 AMZN.COM/BILL WA', 46.88], ['2026-11-18', 'SHELL OIL 57444221 AUSTIN TX', 52.1], ['2026-11-20', 'STARBUCKS STORE 05532 AUSTIN TX', 7.45]];
  const rows = [...pay.map(([date, desc, a]) => ({ date, desc, amt: a })), ...pur.map(([date, desc, a]) => ({ date, desc, amt: -a }))];
  const prev = 1250, purT = -sum(rows, r => r.amt < 0), newb = r2(prev - 1250 - 23.45 + purT);
  const html = `<h1>Chase Freedom Unlimited</h1><div>Opening/Closing Date 10/22/26 - 11/21/26</div><div>Account Number: XXXX XXXX XXXX 4417</div>
  <h2>ACCOUNT SUMMARY</h2>${tbl(['Previous Balance', 'Payment, Credits', 'Purchases', 'Cash Advances', 'Balance Transfers', 'Fees Charged', 'Interest Charged', 'New Balance'], [[usd(prev), '-' + usd(1273.45), '+' + usd(purT), '+$0.00', '+$0.00', '+$0.00', '+$0.00', usd(newb)]], [0, 1, 2, 3, 4, 5, 6, 7])}
  <div class="two"><div class="box">${tbl(null, [['Payment Due Date', '12/18/26'], ['Minimum Payment Due', '$40.00'], ['Credit Access Line', '$12,000'], ['Available Credit', '$11,223']], [1])}</div>
  <div class="box"><b>Late Payment Warning:</b> If we do not receive your minimum payment by the date listed above, you may have to pay a late fee of up to $40.00.<br><b>Minimum Payment Warning:</b>${tbl(['If you make...', 'You will pay off the balance shown in about...', 'And you will end up paying an estimated total of...'], [['Only the minimum payment', '3 years', '$1,034.12'], ['$27', '3 years', '$968.40<br>(Savings=$65.72)']], [2])}</div></div>
  <div class="box"><b>YOUR ULTIMATE REWARDS&reg; SUMMARY</b>${tbl(null, [['Previous points balance', '12,345'], ['+ 1.5 points per $1 earned on all purchases', '1,166'], ['Total points available for redemption', '13,511']], [1])}<div>Get 5% cash back on Lyft rides through 03/2027. Earn up to $50.00 in statement credits on DoorDash orders.</div></div>
  <h2>ACCOUNT ACTIVITY</h2>${tbl(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(([dt, ds, a]) => [d(dt, 'MD'), ds, '-' + m(a)]), ['', '<b>PURCHASE</b>', ''], ...pur.map(([dt, ds, a]) => [d(dt, 'MD'), ds, m(a)])], [2])}
  <h2>2026 Totals Year-to-Date</h2>${tbl(null, [['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$12.18']], [1])}
  <h2>INTEREST CHARGES</h2>${tbl(['Balance Type', 'Annual Percentage Rate (APR)', 'Balance Subject To Interest Rate', 'Interest Charges'], [['PURCHASES', '', '', ''], ['Purchases', '20.49%(v)(d)', '- 0 -', '- 0 -'], ['CASH ADVANCES', '', '', ''], ['Cash Advances', '29.24%(v)(d)', '- 0 -', '- 0 -']], [1, 2, 3])}
  <div class="small">31 Days in Billing Period</div>`;
  add('S05-us-card-horizontal-rewards-minpay', 'card', html, rows);
}

// ---------------------------------------------------------------- S06 Canadian RBC-style chequing: Withdrawals ($) / Deposits ($) / Balance ($), opening & closing rows
{
  const raw = [['2026-10-02', 'e-Transfer sent Mike T 8XKQ2P', -120], ['2026-10-02', 'Online Banking payment - 5521 BELL CANADA', -95.4], ['2026-10-06', 'Payroll Deposit ACME LTD', 1840.22], ['2026-10-09', 'Interac purchase - 3341 METRO 712 TORONTO', -84.31], ['2026-10-14', 'Misc Payment RBC CREDIT CARD', -600],
    ['2026-10-16', 'e-Transfer received Sarah K', 45], ['2026-10-20', 'Contactless Interac purchase - 1129 TIM HORTONS #2', -4.89], ['2026-10-20', 'Monthly fee', -4], ['2026-10-23', 'Online transfer to deposit account-4412', -250], ['2026-10-27', 'Insurance TD INS AUTO', -142.65]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 1820.55; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>RBC Royal Bank</h1><div>Your RBC personal banking account statement</div><div>From October 1, 2026 to October 31, 2026</div><div>RBC Day to Day Banking 01234-5012345</div>
  <h2>Summary of your account for this period</h2>${tbl(null, [['Your opening balance on October 1, 2026', '$' + m(open)], ['Total deposits into your account', '+ ' + m(sum(rows, r => r.amt > 0))], ['Total withdrawals from your account', '- ' + m(-sum(rows, r => r.amt < 0))], ['Your closing balance on October 31, 2026', '= $' + m(close)]], [1])}
  <h2>Details of your account activity</h2>${tbl(['Date', 'Description', 'Withdrawals ($)', 'Deposits ($)', 'Balance ($)'], [[d('2026-10-01', 'DDMon'), 'Opening Balance', '', '', m(open)], ...wb.map((r, i) => [i && wb[i - 1].date === r.date ? '' : d(r.date, 'DDMon'), r.desc, r.amt < 0 ? m(r.amt) : '', r.amt > 0 ? m(r.amt) : '', (wb[i + 1] && wb[i + 1].date === r.date) ? '' : m(r.bal)]), [d('2026-10-31', 'DDMon'), 'Closing Balance', '', '', m(close)]], [2, 3, 4])}
  <div class="small">Please check this Account Statement without delay and advise us of any error or omission within 45 days of the statement date.</div>`;
  add('S06-ca-rbc-chequing', 'bank', html, rows);
}

// ---------------------------------------------------------------- S07 Australian CommBank-style: balance with CR/DR suffix, goes overdrawn
{
  const raw = [['2026-09-02', 'Direct Debit 062934 TELSTRA 1234567', -89], ['2026-09-04', 'Wdl ATM CBA ATM SYDNEY 2000', -200], ['2026-09-08', 'Transfer To J Citizen NetBank Rent', -1200], ['2026-09-10', 'Woolworths 1234 Sydney AU Card xx4417 Value Date: 08/09/2026', -156.72],
    ['2026-09-12', 'Salary ACME PTY LTD 1209', 2650.4], ['2026-09-15', 'Fast Transfer From M Citizen Groceries', 60], ['2026-09-19', 'Opal Travel Sydney AU Card xx4417', -50], ['2026-09-23', 'Account Fee', -4], ['2026-09-27', 'Transfer to xx8812 CommBank app Savings', -500], ['2026-09-29', 'Credit Interest', 0.12]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 1034.5; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const bal = v => '$' + m(v) + (v < 0 ? ' DR' : ' CR');
  const html = `<h1>CommBank</h1><div>Your Statement &nbsp; Statement 14 (Page 1 of 1)</div><div>Account Number 06 2000 12345678</div><div>Statement Period 1 Sep 2026 - 30 Sep 2026</div>
  <div class="box">${tbl(['Opening balance', 'Total debits', 'Total credits', 'Closing balance'], [[bal(open), '$' + m(-sum(rows, r => r.amt < 0)), '$' + m(sum(rows, r => r.amt > 0)), bal(close)]], [0, 1, 2, 3])}</div>
  ${tbl(['Date', 'Transaction', 'Debit', 'Credit', 'Balance'], [[d('2026-09-01', 'DDMon'), '2026 OPENING BALANCE', '', '', bal(open)], ...wb.map(r => [d(r.date, 'DDMon'), r.desc, r.amt < 0 ? m(r.amt) : '', r.amt > 0 ? m(r.amt) : '', bal(r.bal)]), [d('2026-09-30', 'DDMon'), '2026 CLOSING BALANCE', '', '', bal(close)]], [2, 3, 4])}
  <div class="small">Opening balance - Total debits + Total credits = Closing balance. Please check your statement entries promptly.</div>`;
  add('S07-au-commbank-crdr-overdrawn', 'bank', html, rows);
}

// ---------------------------------------------------------------- S08 Indian HDFC-style: DD/MM/YY, lakh grouping, value date, summary at end
{
  const raw = [['2026-10-01', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-627401234567-PAYMENT', '0000627401234567', -486], ['2026-10-03', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-SALARY OCT', 'N276260123456789', 125000], ['2026-10-04', 'ACH D- TP ACH ICICIPRU-1234567', '0000001234567', -5000],
    ['2026-10-07', 'POS 416021XXXXXX1234 RELIANCE SMART', '0000628012345678', -3245.5], ['2026-10-10', 'IMPS-628312345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', '0000628312345678', -22000], ['2026-10-15', 'ATW-416021XXXXXX1234-S1ACMU12-MUMBAI', '0000004321', -10000],
    ['2026-10-18', 'UPI-AMAZON PAY-AMAZONUPI@APL-UTIB0000100-628712345678-REFUND', '0000628712345678', 1299], ['2026-10-22', 'EMI 41234567 CHQ S412345670001 1026412345', '0000412345670001', -18432.75], ['2026-10-28', 'CREDIT INTEREST CAPITALISED', '000000000000000', 412.33]];
  const rows = raw.map(([date, desc, ref, amt]) => ({ date, desc, ref, amt }));
  const open = 184520.4; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const IN = v => m(v, 'en-IN');
  const html = `<h1>HDFC BANK</h1><div>Statement of account</div><div>Account Branch : ANDHERI EAST &nbsp; Account No : 50100123456789 &nbsp; A/C Open Date : 12/04/2019</div><div>Statement From : 01/10/2026 To : 31/10/2026</div>
  ${tbl(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], wb.map(r => [d(r.date, 'DMY2'), r.desc, r.ref, d(r.date, 'DMY2'), r.amt < 0 ? IN(r.amt) : '', r.amt > 0 ? IN(r.amt) : '', IN(r.bal)]), [4, 5, 6])}
  <h2>STATEMENT SUMMARY :-</h2>${tbl(['Opening Balance', 'Dr Count', 'Cr Count', 'Debits', 'Credits', 'Closing Bal'], [[IN(open), rows.filter(r => r.amt < 0).length, rows.filter(r => r.amt > 0).length, IN(-sum(rows, r => r.amt < 0)), IN(sum(rows, r => r.amt > 0)), IN(close)]], [0, 1, 2, 3, 4, 5])}
  <div class="small">Generated On: 01-Nov-2026 10:12:44. This is a computer generated statement and does not require signature.</div>`;
  add('S08-in-hdfc-lakh-grouping', 'bank', html, rows);
}

// ---------------------------------------------------------------- S09 Store card (Synchrony-style) with promotional financing / installment table
{
  const raw = [['2026-10-22', 'P9281734RX', 'PAYMENT - THANK YOU', -150], ['2026-10-25', 'F5632001AB', 'BEST BUY 00012 AUSTIN TX', 499], ['2026-10-25', 'F5632002AB', 'BEST BUY 00012 AUSTIN TX', 64.98], ['2026-11-03', 'F5632871AB', 'BESTBUY.COM 800-369-7564', 129.99], ['2026-11-08', 'F5633011AB', 'RETURN BESTBUY.COM 800-369-7564', -129.99], ['2026-11-17', '', 'INTEREST CHARGE ON PURCHASES', 9.12]];
  const rows = raw.map(([date, ref, desc, a]) => ({ date, ref, desc, amt: -a }));
  const prev = 640, newb = r2(prev - sum(rows));
  const html = `<h1>My Best Buy&reg; Credit Card</h1><div>Account Number ending in: 7781 &nbsp; Statement Closing Date: 11/18/2026 &nbsp; Days in Billing Cycle: 30</div>
  <div class="box">${tbl(null, [['Previous Balance', usd(prev)], ['(-) Payments', '$150.00'], ['(-) Other Credits', '$129.99'], ['(+) Purchases/Debits', '$693.97'], ['(+) Fees Charged', '$0.00'], ['(+) Interest Charged', '$9.12'], ['<b>New Balance</b>', '<b>' + usd(newb) + '</b>']], [1])}</div>
  <div class="box">${tbl(null, [['Total Minimum Payment Due', '$47.00'], ['Payment Due Date', '12/15/2026']], [1])}<div><b>Minimum Payment Warning:</b> If you make only the minimum payment each period, you will pay more in interest and it will take you longer to pay off your balance. For example: Only the minimum payment: 4 years, $1,412.00. $45: 3 years, $1,318.00 (Savings = $94.00)</div></div>
  <h2>Promotional Financing Summary</h2>${tbl(['Promotion', 'Expires', 'Original Amount', 'Promo Balance', 'Deferred Interest'], [['No interest if paid in full within 12 months', '10/25/2027', '$499.00', '$499.00', '$8.41'], ['18 Equal Payment Plan (month 2 of 18)', '04/25/2028', '$720.00', '$640.00', '$0.00']], [2, 3, 4])}
  <h2>Transaction Detail</h2>${tbl(['Tran Date', 'Reference #', 'Description', 'Amount'], rows.map(r => [d(r.date, 'MD'), r.ref, r.desc, r.amt > 0 ? '-$' + m(r.amt) : '$' + m(r.amt)]), [3])}
  ${tbl(null, [['Total Fees Charged This Period', '$0.00'], ['Total Interest Charged This Period', '$9.12']], [1])}
  <h2>Interest Charge Calculation</h2>${tbl(['Type of Balance', 'Annual Percentage Rate (APR)', 'Balance Subject to Interest Rate', 'Interest Charge'], [['Regular Purchases', '30.74% (V)', '$355.80', '$9.12'], ['Promotional Purchases', '30.74% (V)', '$499.00', '$0.00']], [1, 2, 3])}`;
  add('S09-store-card-promo-installments', 'card', html, rows);
}

// ---------------------------------------------------------------- S10 Corporate card (Amex-style) with cardmember sections and subtotals
{
  const pays = [['2026-11-03', 'PAYMENT RECEIVED - THANK YOU', 5230.1]];
  const a = [['2026-10-30', 'DELTA AIR LINES ATLANTA GA', 612.4], ['2026-11-04', 'MARRIOTT BOSTON COPLEY BOSTON MA', 845.22], ['2026-11-05', 'UBER TRIP HELP.UBER.COM CA', 38.7], ['2026-11-11', 'DELTA AIR LINES ATLANTA GA CREDIT', -612.4]];
  const b = [['2026-11-02', 'AMAZON WEB SERVICES AWS.AMAZON.CO WA', 1288.41], ['2026-11-09', 'ZOOM.US 888-799-9666 CA', 149.9], ['2026-11-15', 'STAPLES 00123 CHICAGO IL', 212.68], ['2026-11-21', 'OPENTABLE*CHICAGO STEAK CHICAGO IL', 377.86], ['2026-11-24', 'LATE PAYMENT FEE', 0]].filter(x => x[2]);
  const rows = [...pays.map(([date, desc, v]) => ({ date, desc, amt: v })), ...a.map(([date, desc, v]) => ({ date, desc, amt: -v })), ...b.map(([date, desc, v]) => ({ date, desc, amt: -v }))];
  const charges = -sum(rows, r => r.amt < 0), prev = 5230.1, newb = r2(prev - sum(rows));
  const sec = (who, end, xs) => [[`<b>${who}</b>`, `Card Ending ${end}`, ''], ...xs.map(([dt, ds, v]) => [d(dt, 'MDY2'), ds, v < 0 ? '-$' + m(v) : '$' + m(v)]), ['', `<b>Total for ${who}</b>`, '<b>$' + m(xs.reduce((s, x) => s + x[2], 0)) + '</b>']];
  const html = `<h1>American Express&reg; Corporate Card</h1><div>ACME HOLDINGS INC &nbsp; Account Ending 9-91003 &nbsp; Closing Date 11/27/26</div>
  <div class="box">${tbl(null, [['Previous Balance', usd(prev)], ['Payments/Credits', '-$' + m(5230.1 + 612.4)], ['New Charges', '+$' + m(charges)], ['Fees', '+$0.00'], ['<b>New Balance</b>', '<b>' + usd(newb) + '</b>'], ['Payment Due Date', '12/22/26']], [1])}</div>
  <div class="box">Membership Rewards&reg; Points Available 48,210. Earn 2X points on flights booked through amextravel.com. Offer ends 12/31/26.</div>
  <h2>Payments</h2>${tbl(['Date', 'Description', 'Amount'], [...pays.map(([dt, ds, v]) => [d(dt, 'MDY2'), ds, '-$' + m(v)]), ['', '<b>Total Payments</b>', '<b>-$' + m(5230.1) + '</b>']], [2])}
  <h2>New Charges</h2>${tbl(['Date', 'Description', 'Amount'], [...sec('JOHN Q SAMPLE', '1-01004', a), ...sec('MARIA R LOPEZ', '1-01012', b)], [2])}
  <h2>Fees</h2>${tbl(null, [['Total Fees for this Period', '$0.00']], [1])}`;
  add('S10-corp-card-cardmembers', 'card', html, rows);
}

// ---------------------------------------------------------------- S11 Secured card (Capital One-style): "- $" with space, trans/post dates, "Total Transactions for" line
{
  const raw = [['2026-11-07', '2026-11-08', 'SPOTIFY USA 877-7781161NY', 10.99], ['2026-11-10', '2026-11-11', 'KROGER #412 COLUMBUS OH', 48.22], ['2026-11-14', '2026-11-14', 'CAPITAL ONE MOBILE PYMT AuthDate 14-Nov', -182.4], ['2026-11-19', '2026-11-20', 'SPEEDWAY 0441 COLUMBUS OH', 36.92]];
  const rows = raw.map(([date, , desc, a]) => ({ date, desc, amt: -a }));
  const prev = 182.4, newb = r2(prev - sum(rows));
  const html = `<h1>Capital One Platinum Secured</h1><div>Nov 3, 2026 - Dec 2, 2026 | 30 days in Billing Cycle</div><div>Platinum Secured Card | Visa ending in 1234</div>
  ${tbl(['Previous Balance', '', 'Payments', '', 'Other Credits', '', 'Transactions', '', 'Cash Advances', '', 'Fees Charged', '', 'Interest Charged', '', 'New Balance'], [[usd(prev), '-', '$182.40', '-', '$0.00', '+', '$96.13', '+', '$0.00', '+', '$0.00', '+', '$0.00', '=', usd(newb)]], [0, 2, 4, 6, 8, 10, 12, 14])}
  <div class="box">${tbl(null, [['Credit Limit', '$300.00'], ['Available Credit', '$203.87'], ['Security deposit on file', '$200.00']], [1])}</div>
  <h2>Transactions</h2><div>Visit capitalone.com to see detailed transactions.</div>
  ${tbl(['Trans Date', 'Post Date', 'Description', 'Amount'], [['', '', '<b>Payments, Credits and Adjustments</b>', ''], ...raw.filter(x => x[3] < 0).map(x => [d(x[0], 'MonD'), d(x[1], 'MonD'), x[2], '- $' + m(x[3])]), ['', '', '<b>JANE DOE #1234: Transactions</b>', ''], ...raw.filter(x => x[3] > 0).map(x => [d(x[0], 'MonD'), d(x[1], 'MonD'), x[2], '$' + m(x[3])]), ['', '', '<b>Total Transactions for This Period</b>', '<b>$96.13</b>']], [3])}
  <h2>Fees</h2>${tbl(null, [['Total Fees for This Period', '$0.00']], [1])}<h2>Interest Charged</h2>${tbl(null, [['Interest Charge on Purchases', '$0.00'], ['Total Interest for This Period', '$0.00']], [1])}
  ${tbl(['Totals Year-to-Date', ''], [['Total Fees charged in 2026', '$0.00'], ['Total Interest charged in 2026', '$0.00']], [1])}`;
  add('S11-secured-card-capone', 'card', html, rows);
}

// ---------------------------------------------------------------- S12 Credit union combined statement: savings + checking, total lines
{
  const sav = [['2026-11-01', 'Deposit Transfer From Share Draft 0009', 100], ['2026-11-30', 'Dividend Earned', 0.84]];
  const chk = [['2026-11-03', 'Withdrawal ACH AMEX EPAYMENT', -320.5], ['2026-11-05', 'Deposit ACH STATE OF OHIO PAYROLL', 1984.12], ['2026-11-01', 'Withdrawal Transfer To Share 0001', -100], ['2026-11-12', 'Withdrawal Debit Card KROGER #412', -76.4], ['2026-11-20', 'Check 2041', -125]].sort((a, b) => a[0].localeCompare(b[0]));
  const sRows = sav.map(([date, desc, amt]) => ({ date, desc, amt })), cRows = chk.map(([date, desc, amt]) => ({ date, desc, amt }));
  const so = 2500, co = 845.2; const sb = withBal(so, sRows), cb = withBal(co, cRows);
  const blk = (title, open, wb) => `<h2>${title}</h2>${tbl(['Date', 'Transaction Description', 'Amount', 'Balance'], [['11/01', 'Previous Balance', '', m(open)], ...wb.map(r => [d(r.date, 'MD'), r.desc, sm(r.amt), m(r.bal)]), ['11/30', 'New Balance', '', m(wb[wb.length - 1].bal)]], [2, 3])}${tbl(null, [['Total Deposits', m(wb.filter(r => r.amt > 0).reduce((s, r) => s + r.amt, 0))], ['Total Withdrawals', m(-wb.filter(r => r.amt < 0).reduce((s, r) => s + r.amt, 0))]], [1])}`;
  const html = `<h1>Buckeye Community Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Member Number 4412</div>
  ${tbl(['Account', 'Previous Balance', 'Deposits', 'Withdrawals', 'New Balance'], [['Regular Share 0001', m(so), '100.84', '0.00', m(sb[sb.length - 1].bal)], ['Share Draft 0009', m(co), '1,984.12', '621.90', m(cb[cb.length - 1].bal)], ['<b>Total</b>', m(so + co), '2,084.96', '621.90', m(sb[sb.length - 1].bal + cb[cb.length - 1].bal)]], [1, 2, 3, 4])}
  ${blk('Regular Share 0001', so, sb)}<div>Dividend Rate 0.40% &nbsp; Annual Percentage Yield Earned 0.40% &nbsp; Year-to-date dividends $9.12</div>${blk('Share Draft 0009', co, cb)}`;
  add('S12-cu-combined-share-draft', 'multi', html, [...sRows, ...cRows]);
}

// ---------------------------------------------------------------- S13 Auto finance: payment / interest rows with principal balance
{
  const raw = [['2026-10-25', 'Payment - Thank You', -412.55], ['2026-11-01', 'Late Charge Reversal', -15], ['2026-11-20', 'Interest Accrued', 61.38]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 14812.33; const wb = withBal(open, rows);
  const html = `<h1>Ally Auto</h1><div>Statement Date 11/20/2026 &nbsp; Account Number 222-1234-56789 &nbsp; 2023 TOYOTA RAV4</div>
  <div class="box">${tbl(null, [['Amount Due', '$412.55'], ['Payment Due Date', '12/25/2026'], ['Principal Balance', usd(wb[wb.length - 1].bal)], ['Interest Rate', '4.99%'], ['Payments Remaining', '38']], [1])}</div>
  <h2>Account Activity Since Last Statement</h2>${tbl(['Date', 'Description', 'Amount', 'Principal Balance'], [['10/21', 'Previous Principal Balance', '', m(open)], ...wb.map(r => [d(r.date, 'MD'), r.desc, sm(r.amt), m(r.bal)])], [2, 3])}
  <div class="small">Statement period 10/21/2026 - 11/20/2026. Payments received after 5 p.m. ET are credited the next business day.</div>`;
  add('S13-auto-loan-principal-balance', 'loan', html, rows);
}

// ---------------------------------------------------------------- S14 BofA-style checking with signed amounts, credit-card summary box and transfer rows
{
  const dep = [['2026-11-02', 'ACME CORP DES:PAYROLL ID:XXXXX12345 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2410.66], ['2026-11-13', 'Online Banking transfer from SAV 4567 Confirmation# 2299114455', 300], ['2026-11-16', 'ACME CORP DES:PAYROLL ID:XXXXX12345 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2410.66]];
  const wd = [['2026-11-03', 'Online Banking transfer to SAV 4567 Confirmation# 2210443322', -500], ['2026-11-05', 'BANK OF AMERICA CREDIT CARD Bill Payment', -850], ['2026-11-07', 'CHECKCARD 1106 COSTCO WHSE #0123 SAN JOSE CA 24431056310', -212.47], ['2026-11-10', 'PGANDE DES:WEB ONLINE ID:XXXXX44 INDN:JANE DOE CO ID:XXXXX WEB', -143.2],
    ['2026-11-18', 'Zelle payment to ROOMMATE ALEX Conf# T0ABCD123', -975], ['2026-11-21', 'CHASE CREDIT CRD DES:EPAY ID:XXXXX55 INDN:JANE DOE CO ID:XXXXX WEB', -1200], ['2026-11-26', 'CHECKCARD 1125 SAFEWAY #1205 SAN JOSE CA 24692166', -98.13]];
  const rows = [...dep, ...wd].map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 4120.18, close = r2(open + sum(rows));
  const html = `<h1>Bank of America</h1><div>Your Adv Plus Banking for November 1, 2026 to November 30, 2026 &nbsp; Account number: 0012 3456 7890</div>
  <h2>Account summary</h2>${tbl(null, [['Beginning balance on November 1, 2026', usd(open)], ['Deposits and other additions', m(sum(rows, r => r.amt > 0))], ['Withdrawals and other subtractions', '-' + m(-sum(rows, r => r.amt < 0))], ['Checks', '-0.00'], ['Service fees', '-0.00'], ['<b>Ending balance on November 30, 2026</b>', '<b>' + usd(close) + '</b>']], [1])}
  <div class="box"><b>Your BankAmericard&reg; Customized Cash Rewards credit card</b>${tbl(null, [['Statement balance', '$1,284.39'], ['Minimum payment due', '$35.00'], ['Payment due date', '12/18/2026'], ['Cash rewards earned this period', '$18.41']], [1])}</div>
  <h2>Deposits and other additions</h2>${tbl(['Date', 'Description', 'Amount'], [...dep.map(([dt, ds, a]) => [d(dt, 'MDY2'), ds, m(a)]), ['', '<b>Total deposits and other additions</b>', '<b>$' + m(sum(rows, r => r.amt > 0)) + '</b>']], [2])}
  <h2>Withdrawals and other subtractions</h2>${tbl(['Date', 'Description', 'Amount'], [...wd.map(([dt, ds, a]) => [d(dt, 'MDY2'), ds, sm(a)]), ['', '<b>Total withdrawals and other subtractions</b>', '<b>-$' + m(-sum(rows, r => r.amt < 0)) + '</b>']], [2])}
  <h2>Daily ledger balances</h2>${tbl(['Date', 'Balance ($)', 'Date', 'Balance ($)'], [['11/02', m(open + 2410.66), '11/13', '4,515.04'], ['11/30', m(close), '', '']], [1, 3])}`;
  add('S14-us-bofa-cardbox-transfers', 'bank', html, rows);
}

// ---------------------------------------------------------------- S15 Credit union checking with a pending section before posted rows
{
  const pend = [['2026-11-29', 'POS PENDING AMAZON.COM', -42.18], ['2026-11-30', 'PENDING ACH NETFLIX', -15.49]];
  const raw = [['2026-11-02', 'ACH DEPOSIT EMPLOYER PAYROLL', 1500], ['2026-11-04', 'POS PURCHASE MEIJER #212 GRAND RAPIDS MI', -88.41], ['2026-11-09', 'SHARE DRAFT 1123', -60], ['2026-11-14', 'ACH WITHDRAWAL CONSUMERS ENERGY', -121.77], ['2026-11-16', 'ACH DEPOSIT EMPLOYER PAYROLL', 1500], ['2026-11-22', 'POS PURCHASE COSTCO GAS', -41.2], ['2026-11-27', 'TRANSFER TO LOAN 0140 AUTO', -355]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 612.08; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>Lake Michigan Credit Union</h1><div>Statement Period: 11/01/2026 thru 11/30/2026</div><div>Checking 0009</div>
  <div class="box">${tbl(null, [['Beginning Balance', usd(open)], ['Ending Balance', usd(close)]], [1])}</div>
  <h2>Pending Transactions</h2>${tbl(['Date', 'Description', 'Amount'], pend.map(([dt, ds, a]) => [d(dt, 'MDY'), ds, sm(a)]), [2])}<div class="small">Pending transactions are not included in your balance and may change.</div>
  <h2>Posted Transactions</h2>${tbl(['Date', 'Description', 'Amount', 'Balance'], wb.map(r => [d(r.date, 'MDY'), r.desc, sm(r.amt), m(r.bal)]), [2, 3])}`;
  add('S15-cu-pending-then-posted', 'bank', html, rows);
}

// ---------------------------------------------------------------- S16 Savings with an interest summary table and running balance
{
  const raw = [['2026-11-03', 'Transfer from Checking ...4412', 500], ['2026-11-10', 'Withdrawal to Checking ...4412', -250], ['2026-11-19', 'Transfer from Checking ...4412', 500], ['2026-11-30', 'Interest Paid', 12.34]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 3412.4; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>Marcus by Goldman Sachs</h1><div>Online Savings Account Statement &nbsp; November 1, 2026 - November 30, 2026</div>
  ${tbl(['Beginning Balance', 'Deposits', 'Withdrawals', 'Interest Paid', 'Ending Balance'], [[usd(open), '$1,000.00', '$250.00', '$12.34', usd(close)]], [0, 1, 2, 3, 4])}
  <h2>Interest Summary</h2>${tbl(null, [['Annual Percentage Yield Earned', '4.15%'], ['Interest Earned This Period', '$12.34'], ['Interest Paid Year-to-Date', '$123.45'], ['Average Daily Balance', '$3,612.40'], ['Days in Period', '30']], [1])}
  <h2>Account Activity</h2>${tbl(['Date', 'Description', 'Credits', 'Debits', 'Balance'], [['11/01/2026', 'Beginning Balance', '', '', usd(open)], ...wb.map(r => [d(r.date, 'MDY'), r.desc, r.amt > 0 ? usd(r.amt) : '', r.amt < 0 ? usd(-r.amt) : '', usd(r.bal)]), ['11/30/2026', 'Ending Balance', '', '', usd(close)]], [2, 3, 4])}`;
  add('S16-us-savings-interest-table', 'bank', html, rows);
}

// ---------------------------------------------------------------- S17 Newest-first online statement with +$ / -$ signed amounts
{
  const raw = [['2026-11-02', 'Direct Deposit - ACME INC', 1000], ['2026-11-04', 'Debit Card Purchase - KROGER', -45.12], ['2026-11-08', 'ACH Debit - DUKE ENERGY', -132.07], ['2026-11-12', 'Zelle Transfer from SAM JONES', 75], ['2026-11-16', 'Direct Deposit - ACME INC', 1000],
    ['2026-11-19', 'Debit Card Purchase - TARGET', -63.5], ['2026-11-23', 'ATM Withdrawal', -100], ['2026-11-25', 'Debit Card Refund - TARGET', 12.99], ['2026-11-30', 'Interest Paid', 0.42]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 1250; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>Ally Bank</h1><div>Spending Account Statement &nbsp; Statement Period Nov 1, 2026 - Nov 30, 2026</div>
  ${tbl(null, [['Beginning Balance', usd(open)], ['Ending Balance', usd(close)]], [1])}
  <h2>Activity</h2>${tbl(['Date', 'Description', 'Amount', 'Balance'], [...wb].reverse().map(r => [d(r.date, 'MDY'), r.desc, (r.amt < 0 ? '-$' : '+$') + m(r.amt), usd(r.bal)]), [2, 3])}`;
  add('S17-us-ally-newest-first-signed', 'bank', html, rows);
}

// ---------------------------------------------------------------- S18 Reserve line of credit: advances / payments columns, no running balance
{
  const raw = [['2026-11-04', 'Overdraft Protection Advance to Checking 1234', 300], ['2026-11-15', 'Automatic Payment - Thank You', -250], ['2026-11-30', 'Interest Charge', 18.32]];
  const rows = raw.map(([date, desc, a]) => ({ date, desc, amt: -a }));
  const prev = 1200, newb = r2(prev - sum(rows));
  const html = `<h1>Wells Fargo Personal Line of Credit</h1><div>Statement Period 11/01/2026 to 11/30/2026 &nbsp; Account ending 7710</div>
  <div class="box">${tbl(null, [['Previous balance', usd(prev)], ['+ Advances', '$300.00'], ['- Payments', '$250.00'], ['+ Interest charged', '$18.32'], ['<b>New balance</b>', '<b>' + usd(newb) + '</b>'], ['Credit limit', '$5,000.00'], ['Minimum payment', '$50.00']], [1])}</div>
  <h2>Transactions</h2>${tbl(['Trans Date', 'Description', 'Advances &amp; Debits', 'Payments &amp; Credits'], raw.map(([dt, ds, a]) => [d(dt, 'MD'), ds, a > 0 ? m(a) : '', a < 0 ? m(a) : '']), [2, 3])}
  ${tbl(['Type of Balance', 'Annual Percentage Rate', 'Balance Subject to Interest Rate', 'Interest Charge'], [['Line of credit', '17.24%', '$1,281.40', '$18.32']], [1, 2, 3])}`;
  add('S18-reserve-line-of-credit', 'loan', html, rows);
}

// ---------------------------------------------------------------- S19 Chime-style checking with a credit-builder box and transfers to it
{
  const raw = [['2026-11-01', 'Direct Deposit from ACME PAYROLL', 1210.55], ['2026-11-02', 'Transfer to Credit Builder', -200], ['2026-11-05', 'Walmart Supercenter', -84.23], ['2026-11-09', 'Round Up Transfer to Savings', -3.77], ['2026-11-15', 'Direct Deposit from ACME PAYROLL', 1210.55], ['2026-11-18', 'Cash App*Mike', -40], ['2026-11-21', 'Transfer from Savings', 25], ['2026-11-28', 'Uber Eats', -27.18]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 88.12; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>Chime</h1><div>Checking Account Statement &nbsp; Statement period Nov 1, 2026 to Nov 30, 2026</div>
  ${tbl(['Beginning balance', 'Deposits', 'Purchases', 'Transfers', 'Ending balance'], [[usd(open), '$2,421.10', '-$151.41', '-$178.77', usd(close)]], [0, 1, 2, 3, 4])}
  <div class="box"><b>Credit Builder</b>${tbl(null, [['Secured account balance', '$200.00'], ['Credit Builder card spending this period', '$112.40'], ['Paid from secured account', '$112.40']], [1])}<div>Use Credit Builder for everyday purchases and build credit with on-time payments.</div></div>
  <h2>Transactions</h2>${tbl(['Transaction Date', 'Description', 'Type', 'Amount', 'Net Amount', 'Settlement Date'], wb.map(r => [d(r.date, 'MDY'), r.desc, r.amt > 0 ? (r.desc.startsWith('Transfer') ? 'Transfer' : 'Deposit') : (/Transfer/.test(r.desc) ? 'Transfer' : 'Purchase'), (r.amt < 0 ? '-$' : '$') + m(r.amt), (r.amt < 0 ? '-$' : '$') + m(r.amt), d(r.date, 'MDY')]), [3, 4])}`;
  add('S19-chime-credit-builder-net-col', 'bank', html, rows, { note: 'Amount and Net Amount columns duplicate each other' });
}

// ---------------------------------------------------------------- S20 Apple Card-style: Daily Cash column with % and $ amounts, installments box
{
  const pays = [['2026-11-05', 'ACH Deposit Internet transfer from account ending in 4412', 500]];
  const tx = [['2026-10-31', 'UBER *EATS 8005928996 CA', 2, 0.83, 41.27], ['2026-11-03', 'APPLE.COM/BILL ONE APPLE PARK WAY CUPERTINO CA', 3, 0.3, 9.99], ['2026-11-09', 'WALGREENS #4412 AUSTIN TX', 1, 0.23, 22.64], ['2026-11-14', 'CHIPOTLE 2210 AUSTIN TX', 2, 0.29, 14.35], ['2026-11-22', 'AMAZON.COM AMZN.COM/BILL WA', 1, 0.57, 57.12]];
  const inst = [['2026-11-30', 'iPhone 16 Pro (Monthly Installment 3 of 24)', 0, 0, 41.62]];
  const rows = [...pays.map(([date, desc, a]) => ({ date, desc, amt: a })), ...tx.map(([date, desc, , , a]) => ({ date, desc, amt: -a })), ...inst.map(([date, desc, , , a]) => ({ date, desc, amt: -a }))];
  const prev = 612.4, newb = r2(prev - sum(rows));
  const html = `<h1>Apple Card</h1><div>Statement Nov 1 &ndash; Nov 30, 2026</div>
  ${tbl(['Previous Monthly Balance', 'Payments &amp; Credits', 'Charges', 'Installments', 'Interest', 'Total Balance'], [[usd(prev), '-$500.00', '$145.37', '$41.62', '$0.00', usd(newb)]], [0, 1, 2, 3, 4, 5])}
  <div class="box"><b>Daily Cash</b> ${tbl(null, [['Daily Cash earned this month', '$2.22'], ['Total Daily Cash earned this year', '$41.18']], [1])}</div>
  <h2>Payments</h2>${tbl(['Date', 'Description', 'Amount'], [...pays.map(([dt, ds, a]) => [d(dt, 'MDY'), ds, '-$' + m(a)]), ['', 'Total payments for this period', '-$500.00']], [2])}
  <h2>Transactions</h2>${tbl(['Date', 'Description', 'Daily Cash', '', 'Amount'], [...tx.map(([dt, ds, p, c, a]) => [d(dt, 'MDY'), ds, p + '%', '$' + m(c), '$' + m(a)]), ['', 'Total Daily Cash this month', '', '$2.22', ''], ['', 'Total charges, credits and returns', '', '', '$145.37']], [2, 3, 4])}
  <h2>Apple Card Monthly Installments</h2>${tbl(['Date', 'Description', 'Daily Cash', '', 'Amount'], [...inst.map(([dt, ds]) => [d(dt, 'MDY'), ds, '3%', '$1.25', '$41.62']), ['', 'Remaining balance: $832.40', '', '', ''], ['', 'Total installments for this period', '', '', '$41.62']], [2, 3, 4])}`;
  add('S20-apple-card-daily-cash-installments', 'card', html, rows);
}


// ================================================================ batch 2: targeted probes
// S21 US Bank-style card: Previous Balance and New Balance printed as dated rows inside the table
{
  const raw = [['2026-10-12', 'PREVIOUS BALANCE', null], ['2026-10-14', 'WALGREENS #1234 MINNEAPOLIS MN', 23.18], ['2026-10-19', 'PAYMENT THANK YOU', -480], ['2026-10-21', 'TARGET 00012345 ROSEVILLE MN', 76.4], ['2026-10-30', 'XCEL ENERGY 800-895-4999 MN', 112.07], ['2026-11-04', 'COSTCO WHSE #0378 EDEN PRAIRIE MN', 201.55], ['2026-11-10', 'INTEREST CHARGE ON PURCHASES', 4.11]];
  const rows = raw.filter(r => r[2] != null).map(([date, desc, a]) => ({ date, desc, amt: -a }));
  const prev = 480, newb = r2(prev - sum(rows));
  const html = `<h1>U.S. Bank Visa&reg; Platinum Card</h1><div>Statement Period: 10/12/2026 to 11/11/2026 &nbsp; Account Number ending in 5521</div>
  <div class="box">${tbl(null, [['New Balance', usd(newb)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/08/2026'], ['Credit Line', '$6,000.00'], ['Available Credit', usd(6000 - newb)]], [1])}</div>
  <h2>Transactions</h2>${tbl(['Post Date', 'Trans Date', 'Ref #', 'Transaction Description', 'Amount'], raw.map(([dt, ds, a], i) => [d(dt, 'MD'), a == null ? '' : d(dt, 'MD'), a == null ? '' : '2469216' + (1000 + i), ds, a == null ? usd(prev) : a < 0 ? usd(-a) + ' CR' : usd(a)]).concat([[d('2026-11-11', 'MD'), '', '', 'NEW BALANCE', usd(newb)]]), [4])}`;
  add('S21-us-card-prev-new-balance-rows', 'card', html, rows);
}
// S22 Amex-style card: foreign-currency detail lines under charges, payments as -$
{
  const raw = [['2026-11-01', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1820.45, ''], ['2026-11-03', 'HOTEL LUTETIA PARIS', 548.92, 'Foreign Spend Amount: 505.00 Euros Commission Amount: 0.00 Currency Exchange Rate: 1.0870'], ['2026-11-04', 'RATP PARIS', 21.74, 'Foreign Spend Amount: 20.00 Euros Commission Amount: 0.00 Currency Exchange Rate: 1.0870'],
    ['2026-11-09', 'WHOLE FOODS MARKET NEW YORK NY', 96.33, ''], ['2026-11-12', 'AMAZON MARKETPLACE NA PA SEATTLE WA', 38.99, ''], ['2026-11-15', 'AMAZON MARKETPLACE NA PA SEATTLE WA CREDIT', -38.99, '']];
  const rows = raw.map(([date, desc, a]) => ({ date, desc, amt: -a }));
  const prev = 1820.45, newb = r2(prev - sum(rows));
  const html = `<h1>Blue Cash Preferred&reg;</h1><div>Closing Date 11/22/26 &nbsp; Account Ending 7-41005</div>
  <div class="box">${tbl(null, [['Previous Balance', usd(prev)], ['Payments/Credits', '-$' + m(1859.44)], ['New Charges', '+$' + m(705.98)], ['Fees', '+$0.00'], ['Interest Charged', '+$0.00'], ['<b>New Balance</b>', '<b>' + usd(newb) + '</b>'], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/17/26']], [1])}</div>
  <h2>Detail</h2>${tbl(['Date', 'Description', 'Amount'], raw.flatMap(([dt, ds, a, fx]) => [[d(dt, 'MDY2'), ds, a < 0 ? '-$' + m(a) : '$' + m(a)], ...(fx ? [['', '<span class="small">' + fx + '</span>', '']] : [])]), [2])}
  ${tbl(null, [['Total New Charges', '$705.98'], ['Total Payments and Credits', '-$1,859.44']], [1])}`;
  add('S22-amex-foreign-currency-lines', 'card', html, rows);
}
// S23 Fintech card that prints charges negative and payments positive, balances positive (owed)
{
  const raw = [['2026-11-02', 'Spotify', -11.99], ['2026-11-04', 'Payment from Checking', 300], ['2026-11-06', 'Trader Joes', -64.12], ['2026-11-11', 'Lyft', -18.4], ['2026-11-19', 'Refund - Lyft', 6.2], ['2026-11-24', 'Chevron', -41.07]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const prev = 412.5, newb = r2(prev - sum(rows));
  const html = `<h1>Mission Lane Visa&reg; Credit Card</h1><div>Billing period Nov 1, 2026 - Nov 30, 2026</div>
  <div class="box">${tbl(null, [['Previous balance', usd(prev)], ['New balance', usd(newb)], ['Minimum payment due', '$25.00'], ['Payment due date', 'Dec 25, 2026'], ['Credit limit', '$1,500.00']], [1])}</div>
  <h2>Transactions</h2>${tbl(['Date', 'Description', 'Amount'], rows.map(r => [d(r.date, 'MonD') + ', 2026', r.desc, (r.amt < 0 ? '-$' : '+$') + m(r.amt)]), [2])}`;
  add('S23-fintech-card-charges-negative', 'card', html, rows);
}
// S24 UK card that prints the balance owed as negative (Monzo Flex-style)
{
  const raw = [['2026-11-03', 'Waitrose', -54.3], ['2026-11-07', 'Repayment from current account', 200], ['2026-11-10', 'Apple.com/bill', -2.99], ['2026-11-18', 'Booking.com', -318.4], ['2026-11-22', 'Booking.com refund', 45]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const prev = -260.75; const wb = withBal(prev, rows); const newb = wb[wb.length - 1].bal;
  const html = `<h1>Monzo Flex</h1><div>Statement 1 Nov 2026 - 30 Nov 2026</div>
  <div class="box">${tbl(null, [['Opening balance', '-£' + m(prev)], ['Closing balance', '-£' + m(newb)], ['Minimum payment', '£25.00'], ['Payment due date', '15 Dec 2026'], ['Credit limit', '£2,000.00']], [1])}</div>
  ${tbl(['Date', 'Description', 'Amount (GBP)', 'Balance (GBP)'], wb.map(r => [d(r.date, 'DMY'), r.desc, sm(r.amt), sm(r.bal)]), [2, 3])}`;
  add('S24-uk-card-negative-balance-owed', 'card', html, rows);
}
// S25 Checking with identical same-day subway fares on both sides of a page break, daily balance only
{
  const raw = [['2026-11-02', 'ACH CREDIT EMPLOYER PAYROLL', 1850], ['2026-11-03', 'POS DEBIT MTA*NYCT PAYGO NEW YORK NY', -2.9], ['2026-11-05', 'POS DEBIT DUANE READE #14301', -12.49], ['2026-11-09', 'CHECK 0412', -300], ['2026-11-12', 'ACH DEBIT CON ED OF NY', -94.6], ['2026-11-14', 'POS DEBIT MTA*NYCT PAYGO NEW YORK NY', -2.9],
    ['2026-11-14', 'POS DEBIT MTA*NYCT PAYGO NEW YORK NY', -2.9], ['2026-11-16', 'ACH CREDIT EMPLOYER PAYROLL', 1850], ['2026-11-20', 'ATM WITHDRAWAL 0442 BROADWAY', -60], ['2026-11-25', 'POS DEBIT MTA*NYCT PAYGO NEW YORK NY', -2.9]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 640.12; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const H = ['Date', 'Description', 'Debits', 'Credits', 'Daily Balance'];
  const tr = (r, i, arr, all) => [d(r.date, 'MD'), r.desc, r.amt < 0 ? m(r.amt) : '', r.amt > 0 ? m(r.amt) : '', (all[all.indexOf(r) + 1] && all[all.indexOf(r) + 1].date === r.date) ? '' : m(r.bal)];
  const p1 = wb.slice(0, 6), p2 = wb.slice(6);
  const html = `<h1>Apple Bank</h1><div>Statement Period 11/01/2026 to 11/30/2026 &nbsp; Checking Account 1234567</div>${tbl(null, [['Beginning Balance', usd(open)], ['Ending Balance', usd(close)]], [1])}
  <h2>Account Activity</h2>${tbl(H, p1.map((r, i) => tr(r, i, p1, wb)), [2, 3, 4])}<div class="pb"><div>Page 2 of 2</div><h2>Account Activity (continued)</h2>${tbl(H, p2.map((r, i) => tr(r, i, p2, wb)), [2, 3, 4])}</div>`;
  add('S25-us-same-day-fares-page-break', 'bank', html, rows);
}
// S26 Corporate card: two employees with the same subscription on the same date, card subtotals
{
  const a = [['2026-11-09', 'ZOOM.US 888-799-9666 CA', 149.9], ['2026-11-12', 'UNITED AIRLINES HOUSTON TX', 388.2]];
  const b = [['2026-11-09', 'ZOOM.US 888-799-9666 CA', 149.9], ['2026-11-17', 'HILTON GARDEN INN DENVER CO', 214.36]];
  const pays = [['2026-11-05', 'PAYMENT RECEIVED THANK YOU', 2015.4]];
  const rows = [...pays.map(([date, desc, v]) => ({ date, desc, amt: v })), ...a.map(([date, desc, v]) => ({ date, desc, amt: -v })), ...b.map(([date, desc, v]) => ({ date, desc, amt: -v }))];
  const prev = 2015.4, newb = r2(prev - sum(rows));
  const sec = (who, xs) => [[`<b>${who}</b>`, '', ''], ...xs.map(([dt, ds, v]) => [d(dt, 'MD'), ds, m(v)]), ['', `Transactions this cycle (Card ${who.slice(-4)})`, '$' + m(xs.reduce((s, x) => s + x[2], 0))]];
  const html = `<h1>Ink Business Preferred&reg;</h1><div>Opening/Closing Date 10/24/26 - 11/23/26</div>
  ${tbl(['Previous Balance', 'Payment, Credits', 'Purchases', 'Cash Advances', 'Balance Transfers', 'Fees Charged', 'Interest Charged', 'New Balance'], [[usd(prev), '-' + usd(2015.4), '+' + usd(902.36), '$0.00', '$0.00', '$0.00', '$0.00', usd(newb)]], [0, 1, 2, 3, 4, 5, 6, 7])}
  <div class="box">${tbl(null, [['Payment Due Date', '12/20/26'], ['Minimum Payment Due', '$40.00']], [1])}</div>
  <h2>ACCOUNT ACTIVITY</h2>${tbl(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pays.map(([dt, ds, v]) => [d(dt, 'MD'), ds, '-' + m(v)]), ['', '<b>PURCHASE</b>', ''], ...sec('ALEX KIM 4417', a), ...sec('PRIYA RAO 8830', b)], [2])}`;
  add('S26-corp-card-same-charge-two-employees', 'card', html, rows);
}
// S27 Card crossing New Year with cash advance, fees and interest as rows
{
  const raw = [['2025-12-12', 'NORDSTROM #0412 SEATTLE WA', 212.4], ['2025-12-18', 'PAYMENT - THANK YOU', -600], ['2025-12-23', 'CASH ADVANCE ATM 0921 SEATTLE WA', 200], ['2025-12-23', 'CASH ADVANCE FEE', 10], ['2025-12-30', 'ALASKA AIR 0272345 SEATTLE WA', 318.6], ['2026-01-03', 'QFC #5832 SEATTLE WA', 54.19], ['2026-01-08', 'INTEREST CHARGE ON CASH ADVANCES', 3.42], ['2026-01-09', 'INTEREST CHARGE ON PURCHASES', 9.87]];
  const rows = raw.map(([date, desc, a]) => ({ date, desc, amt: -a }));
  const prev = 820.33, newb = r2(prev - sum(rows));
  const html = `<h1>Citi Double Cash&reg; Card</h1><div>Billing Period: 12/10/25-01/09/26</div>
  <div class="box">${tbl(null, [['Previous balance', usd(prev)], ['Payments', '-$600.00'], ['Credits', '-$0.00'], ['Purchases', '+$585.19'], ['Cash advances', '+$200.00'], ['Fees', '+$10.00'], ['Interest', '+$13.29'], ['<b>New balance</b>', '<b>' + usd(newb) + '</b>'], ['Minimum payment due', '$41.00'], ['Payment due date', '02/04/26']], [1])}</div>
  <h2>Account Summary</h2>${tbl(['Sale Date', 'Post Date', 'Description', 'Amount'], [['', '', '<b>Payments, Credits and Adjustments</b>', ''], ...raw.filter(r => r[2] < 0).map(r => [d(r[0], 'MD'), d(r[0], 'MD'), r[1], '-$' + m(r[2])]), ['', '', '<b>Standard Purchases</b>', ''], ...raw.filter(r => r[2] > 0 && !/CASH ADVANCE|INTEREST|FEE/.test(r[1])).map(r => [d(r[0], 'MD'), d(r[0], 'MD'), r[1], '$' + m(r[2])]),
    ['', '', '<b>Cash Advances</b>', ''], ...raw.filter(r => /^CASH ADVANCE ATM/.test(r[1])).map(r => [d(r[0], 'MD'), d(r[0], 'MD'), r[1], '$' + m(r[2])]), ['', '', '<b>Fees Charged</b>', ''], ...raw.filter(r => /FEE/.test(r[1])).map(r => [d(r[0], 'MD'), d(r[0], 'MD'), r[1], '$' + m(r[2])]), ['', '', '<b>Interest Charged</b>', ''], ...raw.filter(r => /INTEREST/.test(r[1])).map(r => [d(r[0], 'MD'), d(r[0], 'MD'), r[1], '$' + m(r[2])])], [3])}
  ${tbl(null, [['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$13.29']], [1])}`;
  add('S27-citi-card-new-year-cash-advance', 'card', html, rows);
}
// S28 HSBC UK-style: Paid out / Paid in / Balance, BALANCE BROUGHT FORWARD row, D suffix overdrawn, dates once per day
{
  const raw = [['2026-10-02', 'DD BRITISH GAS', -88], ['2026-10-02', 'VIS TESCO STORES 6122', -41.2], ['2026-10-06', 'CR ACME UK LTD', 1850], ['2026-10-07', 'SO LANDLORD RENT', -1400], ['2026-10-09', ')))) PRET A MANGER', -7.45], ['2026-10-15', 'ATM CASH HSBC OCT15', -100], ['2026-10-21', 'BP J SMITH', 60], ['2026-10-28', 'DD VODAFONE LTD', -32.5], ['2026-10-30', 'OD INTEREST', -1.18]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = -120.4; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const bal = v => m(v) + (v < 0 ? ' D' : '');
  const html = `<h1>HSBC UK</h1><div>Your Statement &nbsp; 1 October to 31 October 2026 &nbsp; Account Name MR J SMITH</div><div>Sortcode 40-11-22 Account Number 41234567</div>
  ${tbl(['Opening Balance', 'Payments In', 'Payments Out', 'Closing Balance'], [['£' + bal(open), '£' + m(sum(rows, r => r.amt > 0)), '£' + m(-sum(rows, r => r.amt < 0)), '£' + bal(close)]], [0, 1, 2, 3])}
  <div>Arranged Overdraft Limit 26 Mar 2025 £500.00</div>
  <h2>Your Bank Account details</h2>${tbl(['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'], [[d('2026-10-01', 'DDMon') + ' 26', 'BALANCE BROUGHT FORWARD', '', '', bal(open)], ...wb.map((r, i) => [i && wb[i - 1].date === r.date ? '' : d(r.date, 'DDMon') + ' 26', r.desc, r.amt < 0 ? m(r.amt) : '', r.amt > 0 ? m(r.amt) : '', (wb[i + 1] && wb[i + 1].date === r.date) ? '' : bal(r.bal)]), [d('2026-10-31', 'DDMon') + ' 26', 'BALANCE CARRIED FORWARD', '', '', bal(close)]], [2, 3, 4])}`;
  add('S28-uk-hsbc-bf-d-suffix', 'bank', html, rows);
}
// S29 Online bank with a Transfers section printing both directions as positive amounts
{
  const dep = [['2026-11-01', 'Direct Deposit ACME CORP', 2200]], wd = [['2026-11-04', 'Debit Card Purchase KROGER #522', 77.31], ['2026-11-18', 'Bill Pay AT&T', 85]];
  const tr = [['2026-11-06', 'Transfer to Savings ...0917', -500], ['2026-11-21', 'Transfer from Savings ...0917', 150], ['2026-11-26', 'Transfer to Brokerage ...3321', -1000]];
  const rows = [...dep.map(([date, desc, a]) => ({ date, desc, amt: a })), ...wd.map(([date, desc, a]) => ({ date, desc, amt: -a })), ...tr.map(([date, desc, a]) => ({ date, desc, amt: a }))];
  const open = 1210.4, close = r2(open + sum(rows));
  const html = `<h1>Discover Bank</h1><div>Cashback Debit Checking &nbsp; Statement Period November 1, 2026 - November 30, 2026</div>
  ${tbl(null, [['Beginning Balance', usd(open)], ['Deposits', '+' + usd(2200)], ['Withdrawals', '-' + usd(162.31)], ['Transfers', '-' + usd(1350)], ['Ending Balance', usd(close)]], [1])}
  <h2>Deposits</h2>${tbl(['Date', 'Description', 'Amount'], dep.map(([dt, ds, a]) => [d(dt, 'MDY'), ds, usd(a)]), [2])}
  <h2>Withdrawals</h2>${tbl(['Date', 'Description', 'Amount'], wd.map(([dt, ds, a]) => [d(dt, 'MDY'), ds, usd(a)]), [2])}
  <h2>Transfers</h2>${tbl(['Date', 'Description', 'Amount'], tr.map(([dt, ds, a]) => [d(dt, 'MDY'), ds, usd(Math.abs(a))]), [2])}`;
  add('S29-discover-transfers-section-positive', 'bank', html, rows);
}
// S30 Savings statement with dated interest-rate change rows after the activity table
{
  const raw = [['2026-11-02', 'Deposit Online Transfer', 1000], ['2026-11-15', 'Withdrawal Online Transfer', -400], ['2026-11-30', 'Interest Paid', 8.21]];
  const rows = raw.map(([date, desc, amt]) => ({ date, desc, amt }));
  const open = 2400; const wb = withBal(open, rows); const close = wb[wb.length - 1].bal;
  const html = `<h1>Capital One 360 Performance Savings</h1><div>Statement period Nov 1 - Nov 30, 2026 &nbsp; Account ...0917</div>
  ${tbl(['Opening Balance', 'Closing Balance'], [[usd(open), usd(close)]], [0, 1])}
  <h2>Account activity</h2>${tbl(['Date', 'Description', 'Category', 'Amount', 'Balance'], [['Nov 1', 'Opening Balance', '', '', usd(open)], ...wb.map(r => [d(r.date, 'MonD'), r.desc, r.amt > 0 ? 'Credit' : 'Debit', (r.amt < 0 ? '- ' : '+ ') + usd(Math.abs(r.amt)), usd(r.bal)]), ['Nov 30', 'Closing Balance', '', '', usd(close)]], [3, 4])}
  <h2>Interest rate history</h2>${tbl(['Date', 'Description', 'Rate', 'Balance tier'], [['Nov 1', 'Annual Percentage Yield', '3.80%', '$0.00 and up'], ['Nov 14', 'Rate change', '3.60%', '$0.00 and up']], [2, 3])}
  <div>Annual Percentage Yield Earned 3.71% &nbsp; Interest earned this period $8.21 &nbsp; Year to date interest $96.40</div>`;
  add('S30-capone360-savings-rate-history', 'bank', html, rows);
}


// ================================================================ batch 3: isolate the two flagged common layouts
{ const w = out.find(x => x.name.startsWith('S02')); const h = w.html.replace(/<h2>Monthly service fee summary<\/h2>.*?<\/table>/s, '');
  out.push({ ...w, name: 'S02b-us-wells-no-fee-summary', html: h }); }
{ const w = out.find(x => x.name.startsWith('S03')); const h = w.html.replace(/<div class="box">Interest rates:.*?<\/div>/s, '');
  out.push({ ...w, name: 'S03b-uk-barclays-no-rates-box', html: h }); }

for (const s of out) { fs.writeFileSync(`${dir}html/${s.name}.html`, s.html); fs.writeFileSync(`${dir}exp/${s.name}.json`, JSON.stringify({ name: s.name, kind: s.kind, note: s.note || '', expected: s.expected }, null, 1)); }
console.log(out.length + ' statements written');
