// cert31 probe statements. Each case: html (printed to PDF by Chrome) or items (hand-placed text), plus truth.
// truth rows use bank convention: money into the account +, money out -. For cards: charges -, payments/refunds +.
// kind: 'bank' | 'card' | 'loan'. For cards, printedChargeSign is the sign the statement prints on charges (+1 or -1).

const Y = 2026;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const p2 = n => String(n).padStart(2, '0');
const D = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
export const dfmt = (s, f) => {
  const { y, m, d } = D(s);
  switch (f) {
    case 'MM/DD': return `${p2(m)}/${p2(d)}`;
    case 'MM/DD/YYYY': return `${p2(m)}/${p2(d)}/${y}`;
    case 'MM/DD/YY': return `${p2(m)}/${p2(d)}/${String(y).slice(2)}`;
    case 'DD/MM/YYYY': return `${p2(d)}/${p2(m)}/${y}`;
    case 'DD/MM/YY': return `${p2(d)}/${p2(m)}/${String(y).slice(2)}`;
    case 'DD Mon': return `${p2(d)} ${MON[m - 1]}`;
    case 'D Mon': return `${d} ${MON[m - 1]}`;
    case 'Mon DD': return `${MON[m - 1]} ${d}`;
    case 'DD Mon YYYY': return `${p2(d)} ${MON[m - 1]} ${y}`;
    case 'DD-Mon-YY': return `${p2(d)}-${MON[m - 1]}-${String(y).slice(2)}`;
    case 'long': return `${MONL[m - 1]} ${d}, ${y}`;
  }
};
export const money = (v, style = '-', cur = '', indian = false) => {
  const a = Math.abs(v);
  let s = indian ? indianGroup(a) : a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  s = cur + s;
  if (v >= 0 || style === 'abs') return s;
  if (style === '-') return '-' + s;
  if (style === '()') return '(' + s + ')';
  if (style === 'trail') return s + '-';
  if (style === 'DR') return s + ' DR';
  return s;
};
function indianGroup(a) {
  const [i, f] = a.toFixed(2).split('.');
  const last3 = i.slice(-3), rest = i.slice(0, -3);
  return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + f;
}
const bal = (open, rows) => { let b = open; return rows.map(r => (b = Math.round((b + r[2]) * 100) / 100)); };
const sum = rows => Math.round(rows.reduce((a, r) => a + r[2], 0) * 100) / 100;
const pos = rows => Math.round(rows.filter(r => r[2] > 0).reduce((a, r) => a + r[2], 0) * 100) / 100;
const neg = rows => Math.round(-rows.filter(r => r[2] < 0).reduce((a, r) => a + r[2], 0) * 100) / 100;

const CSS = `<style>
@page { size: letter; margin: 0.6in; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; color: #111; }
h1 { font-size: 14pt; margin: 0 0 4px; } h2 { font-size: 11pt; margin: 14px 0 4px; }
table { border-collapse: collapse; width: 100%; } th { text-align: left; font-weight: bold; border-bottom: 1px solid #444; padding: 3px 4px; }
td { padding: 3px 4px; vertical-align: top; } .r { text-align: right; } th.r { text-align: right; }
.box { border: 1px solid #888; padding: 6px; margin: 6px 0; } .small { font-size: 7.5pt; color: #444; }
.pb { page-break-before: always; } .kv td { padding: 1px 4px; }
</style>`;
const page = body => `<!doctype html><html><head><meta charset="utf-8">${CSS}</head><body>${body}</body></html>`;
// table: cols = [{h, r}] ; rows = array of cell arrays
const table = (cols, rows, thead = true) => `<table>${thead ? `<thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}" style="${c.w ? 'width:' + c.w : ''}">${c.h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}" style="${cols[i].w ? 'width:' + cols[i].w : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const kv = pairs => `<table class="kv" style="width:60%">${pairs.map(([k, v]) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`).join('')}</table>`;

export const cases = [];
const add = c => cases.push(c);

// ---------------------------------------------------------------- 1 US checking, signed amount + balance, 2 pages with repeated thead, debit-card wording
{
  const open = 4210.55;
  const rows = [
    ['2026-11-02', 'Card Purchase 10/31 Kroger #512 Columbus OH Chase Visa Debit Card 4417', -86.41],
    ['2026-11-02', 'Zelle Payment From J Morales', 150.00],
    ['2026-11-03', 'Payroll Direct Deposit Acme Logistics PPD ID: 9000123', 2315.62],
    ['2026-11-04', 'Payment To Chase Card Ending In 8812', -640.00],
    ['2026-11-05', 'Card Purchase 11/04 Shell Oil 5744 Dublin OH Card 4417', -48.20],
    ['2026-11-06', 'Recurring Card Purchase Netflix.Com Card 4417', -15.49],
    ['2026-11-09', 'ATM Withdrawal 11/09 1600 W Lane Ave', -200.00],
    ['2026-11-10', 'Check # 1043', -1250.00],
    ['2026-11-12', 'Online Transfer To Sav ...3301', -300.00],
    ['2026-11-13', 'Card Purchase 11/12 Target T-1234 Card 4417', -63.77],
    ['2026-11-16', 'Payroll Direct Deposit Acme Logistics PPD ID: 9000123', 2315.62],
    ['2026-11-17', 'Duke Energy Bill Pay', -142.33],
    ['2026-11-18', 'Card Purchase 11/17 Kroger #512 Columbus OH Card 4417', -86.41],
    ['2026-11-18', 'Card Purchase 11/17 Kroger #512 Columbus OH Card 4417', -86.41],
    ['2026-11-20', 'Venmo Cashout', 75.00],
    ['2026-11-23', 'Card Purchase 11/21 Home Depot 3801 Card 4417', -219.06],
    ['2026-11-24', 'Monthly Service Fee', -12.00],
    ['2026-11-24', 'Monthly Service Fee Reversal', 12.00],
    ['2026-11-25', 'Geico Auto Insurance', -131.90],
    ['2026-11-27', 'Card Purchase 11/26 Chipotle 2231 Card 4417', -14.85],
    ['2026-11-30', 'Interest Payment', 0.21],
  ];
  // Pad to two pages with more rows.
  for (let i = 0; i < 18; i++) rows.push([`2026-11-${p2(10 + (i % 18))}`, `Card Purchase Starbucks Store ${1000 + i} Card 4417`, -(4.25 + i * 0.35)]);
  rows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const b = bal(open, rows);
  const html = page(`<h1>Total Checking</h1><p>Statement period November 1, 2026 through November 30, 2026<br>Account Number: 000000123456789</p>
<div class="box"><b>CHECKING SUMMARY</b>${kv([['Beginning Balance', '$' + money(open)], ['Deposits and Additions', money(pos(rows))], ['ATM &amp; Debit Card Withdrawals', money(-neg(rows))], ['Ending Balance', '$' + money(open + sum(rows))]])}</div>
<h2>TRANSACTION DETAIL</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], [['', 'Beginning Balance', '', '$' + money(open)], ...rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b[i])])])}
<p class="small">Your Chase Visa debit card can be used anywhere Visa is accepted. Member FDIC.</p>`);
  add({ id: 'c01-us-checking-2page-thead', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 2 US checking: sections with unsigned amounts, no balance column, totals per section
{
  const open = 1832.10;
  const dep = [['2026-10-03', 'Mobile Deposit', 420.00], ['2026-10-15', 'Direct Dep Cityof Austin Payroll', 1984.33], ['2026-10-29', 'Direct Dep Cityof Austin Payroll', 1984.33]];
  const wd = [['2026-10-02', 'POS Debit HEB #455 Austin TX', -122.18], ['2026-10-06', 'ACH Debit Austin Energy', -97.40], ['2026-10-09', 'ATM Withdrawal 6th St', -60.00], ['2026-10-14', 'ACH Debit Capital One Crcardpmt', -350.00], ['2026-10-20', 'POS Debit Costco Whse #681', -241.66], ['2026-10-27', 'Online Transfer To Savings', -500.00]];
  const chk = [['2026-10-08', 'Check 2201', -1450.00], ['2026-10-22', 'Check 2202', -75.00]];
  const fees = [['2026-10-31', 'Overdraft Protection Transfer Fee', -12.50]];
  const all = [...dep, ...wd, ...chk, ...fees];
  const sec = (title, rs) => `<h2>${title}</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '68%' }, { h: 'Amount', r: 1 }], rs.map(r => [dfmt(r[0], 'MM/DD'), r[1], money(Math.abs(r[2]))]))}<table><tr><td><b>Total ${title}</b></td><td class="r"><b>$${money(Math.abs(sum(rs)))}</b></td></tr></table>`;
  const html = page(`<h1>Frost Bank</h1><p>Statement Period: 10/01/2026 - 10/31/2026<br>Personal Checking Account</p>
<div class="box">${kv([['Beginning Balance', money(open)], ['Deposits/Credits (3)', money(pos(all))], ['Withdrawals/Debits (9)', money(neg(all))], ['Ending Balance', money(open + sum(all))]])}</div>
${sec('Deposits and Other Credits', dep)}${sec('Withdrawals and Other Debits', wd)}${sec('Checks Paid', chk)}${sec('Fees', fees)}`);
  add({ id: 'c02-us-sections-unsigned', kind: 'bank', html, rows: all, opening: open });
}

// ---------------------------------------------------------------- 3 UK current account: Money out | Money in | Balance, brought/carried forward, 2 pages, page 2 no column headings
{
  const open = 1204.37;
  const rows = [
    ['2026-11-01', 'Card Payment To Tesco Stores 3021', -42.18], ['2026-11-02', 'Direct Debit To Thames Water', -38.50], ['2026-11-03', 'Faster Payment From A Smith Rent Share', 450.00],
    ['2026-11-04', 'Card Payment To Pret A Manger', -6.95], ['2026-11-05', 'Standing Order To Landlord Ltd', -950.00], ['2026-11-06', 'Card Payment To TfL Travel Charge', -8.10],
    ['2026-11-07', 'Bill Payment To Barclaycard', -200.00], ['2026-11-10', 'Card Payment To Sainsburys', -61.32], ['2026-11-11', 'Direct Debit To Council Tax', -142.00],
    ['2026-11-12', 'Cash Machine Withdrawal', -40.00], ['2026-11-13', 'Card Payment To Amazon UK', -23.99], ['2026-11-14', 'Refund From Amazon UK', 23.99],
  ];
  const rows2 = [
    ['2026-11-17', 'Card Payment To Boots', -12.40], ['2026-11-18', 'Direct Debit To EE Limited', -35.00], ['2026-11-20', 'Faster Payment To J Patel', -25.00],
    ['2026-11-25', 'Salary Northwind Ltd', 2630.11], ['2026-11-26', 'Card Payment To Tesco Stores 3021', -55.07], ['2026-11-28', 'Direct Debit To British Gas', -88.00],
  ];
  const all = [...rows, ...rows2];
  const b = bal(open, all);
  const cf = b[rows.length - 1];
  const cols = [{ h: 'Date', w: '13%' }, { h: 'Description', w: '47%' }, { h: 'Money out', r: 1 }, { h: 'Money in', r: 1 }, { h: 'Balance', r: 1 }];
  const line = (r, i) => [dfmt(r[0], 'DD Mon'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(b[i])];
  const html = page(`<h1>Your current account</h1><p>Statement 1 November 2026 to 30 November 2026<br>Sort code 20-45-77 Account 43218765</p>
<div class="box">${kv([['Start balance', '£' + money(open)], ['Money in', '£' + money(pos(all))], ['Money out', '£' + money(neg(all))], ['End balance', '£' + money(open + sum(all))]])}</div>
<h2>Your transactions</h2>${table(cols, [['01 Nov', 'Balance brought forward', '', '', money(open)], ...rows.map(line), ['', 'Balance carried forward', '', '', money(cf)]])}
<div class="pb"></div><p>Sort code 20-45-77 Account 43218765 &nbsp; Page 2</p>${table(cols, [['', 'Balance brought forward', '', '', money(cf)], ...rows2.map((r, i) => line(r, i + rows.length))], false)}
<p class="small">Barclays Bank UK PLC. Authorised by the Prudential Regulation Authority.</p>`);
  add({ id: 'c03-uk-current-bf-cf-noheader-p2', kind: 'bank', html, rows: all, opening: open });
}

// ---------------------------------------------------------------- 4 US rewards credit card, horizontal payment summary, payments printed negative, interest table
{
  const prev = 1843.22;
  const rows = [
    ['2026-11-03', 'ONLINE PAYMENT - THANK YOU', 1843.22], ['2026-11-04', 'WHOLEFDS MKT 10234 SEATTLE WA', -132.48], ['2026-11-06', 'UBER *TRIP HELP.UBER.COM CA', -23.17],
    ['2026-11-08', 'ALASKA AIR 0272345566 SEATTLE WA', -389.60], ['2026-11-11', 'AMAZON MKTPL*2K4L1 AMZN.COM/BILL WA', -45.99], ['2026-11-12', 'AMAZON MKTPL*2K4L1 AMZN.COM/BILL WA', 45.99],
    ['2026-11-15', 'SAFEWAY #1552 SEATTLE WA', -76.12], ['2026-11-19', 'COMCAST CABLE COMM 800-COMCAST WA', -89.99], ['2026-11-22', 'SHELL OIL 57444 BELLEVUE WA', -51.30],
    ['2026-11-25', 'PCC COMMUNITY MARKETS', -38.44],
  ];
  const fee = [['2026-11-28', 'PURCHASE INTEREST CHARGE', -0.00]]; // none this month
  const purchases = neg(rows), payments = 1843.22, credits = 45.99;
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const html = page(`<h1>Rewards Visa Signature</h1><p>Statement Closing Date 11/28/2026 &nbsp; Billing Period: 10/29/26-11/28/26</p>
<table><tr><th>Previous Balance</th><th>Payments</th><th>Other Credits</th><th>Purchases</th><th>Fees Charged</th><th>Interest Charged</th><th>New Balance</th></tr>
<tr><td>$${money(prev)}</td><td>-$${money(payments)}</td><td>-$${money(credits)}</td><td>+$${money(purchases)}</td><td>+$0.00</td><td>+$0.00</td><td>=$${money(newb)}</td></tr></table>
<div class="box">${kv([['Payment Due Date', '12/25/2026'], ['Minimum Payment Due', '$35.00'], ['Credit Limit', '$12,000.00'], ['Available Credit', '$' + money(12000 - newb)]])}</div>
<h2>Account Activity</h2>${table([{ h: 'Trans Date', w: '11%' }, { h: 'Post Date', w: '11%' }, { h: 'Description', w: '58%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD'), dfmt(r[0], 'MM/DD'), r[1], money(-r[2])]))}
<table><tr><td><b>TOTAL INTEREST FOR THIS PERIOD</b></td><td class="r">$0.00</td></tr></table>
<h2>Interest Charge Calculation</h2>${table([{ h: 'Type of Balance' }, { h: 'Annual Percentage Rate (APR)', r: 1 }, { h: 'Balance Subject to Interest Rate', r: 1 }, { h: 'Interest Charge', r: 1 }], [['Purchases', '24.49%(v)', '$0.00', '$0.00'], ['Cash Advances', '29.99%(v)', '$0.00', '$0.00']])}
<h2>Rewards</h2>${kv([['Points earned this period', '1,123'], ['Rewards balance', '18,402']])}`);
  add({ id: 'c04-us-rewards-card-horizontal', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// ---------------------------------------------------------------- 5 Amex-style: all positive, "Payments and Credits" and "New Charges" sections
{
  const prev = 2210.00;
  const pay = [['2026-10-09', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', 2210.00], ['2026-10-18', 'NORDSTROM #0427 CREDIT', 64.00]];
  const ch = [['2026-10-02', 'DELTA AIR LINES ATLANTA', -512.40], ['2026-10-05', 'THE CHEESECAKE FACTORY', -88.15], ['2026-10-12', 'NORDSTROM #0427', -128.00], ['2026-10-21', 'APPLE.COM/BILL', -9.99], ['2026-10-26', 'HILTON GARDEN INN', -301.77]];
  const all = [...pay, ...ch];
  const newb = Math.round((prev - sum(all)) * 100) / 100;
  const cols = [{ h: 'Date', w: '12%' }, { h: 'Description', w: '68%' }, { h: 'Amount', r: 1 }];
  const html = page(`<h1>Blue Cash Preferred Card</h1><p>Closing Date 10/31/26 &nbsp; Account Ending 7-41005</p>
<div class="box">${kv([['Previous Balance', '$' + money(prev)], ['Payments/Credits', '-$' + money(pos(all))], ['New Charges', '+$' + money(neg(all))], ['Fees', '+$0.00'], ['Interest Charged', '+$0.00'], ['New Balance', '$' + money(newb)], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '11/25/26']])}</div>
<h2>Payments and Credits</h2>${table(cols, pay.map(r => [dfmt(r[0], 'MM/DD/YY'), r[1], '$' + money(r[2])]))}<table><tr><td>Total Payments and Credits</td><td class="r">$${money(pos(all))}</td></tr></table>
<h2>New Charges</h2>${table(cols, ch.map(r => [dfmt(r[0], 'MM/DD/YY'), r[1], '$' + money(-r[2])]))}<table><tr><td>Total New Charges</td><td class="r">$${money(neg(all))}</td></tr></table>`);
  add({ id: 'c05-amex-sections-all-positive', kind: 'card', printedChargeSign: 1, html, rows: all, opening: prev });
}

// ---------------------------------------------------------------- 6 Secured card: payments marked CR, charges plain, previous/new balance
{
  const prev = 312.45;
  const rows = [['2026-11-02', 'PAYMENT RECEIVED', 312.45], ['2026-11-05', 'DOLLAR GENERAL #1132', -18.62], ['2026-11-09', 'SPOTIFY USA', -11.99], ['2026-11-14', 'CIRCLE K 2735', -40.00], ['2026-11-20', 'WALMART SUPERCENTER 512', -67.31], ['2026-11-26', 'ANNUAL MEMBERSHIP FEE', -35.00]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const html = page(`<h1>Secured Mastercard</h1><p>Statement Date: November 28, 2026 &nbsp; Billing cycle 10/29/2026 to 11/28/2026</p>
<div class="box">${kv([['Previous Balance', money(prev)], ['Payments and Credits', money(pos(rows)) + ' CR'], ['Purchases', money(neg(rows) - 35)], ['Fees', '35.00'], ['New Balance', money(newb)], ['Minimum Payment Due', '25.00'], ['Credit Limit', '500.00'], ['Security Deposit', '500.00']])}</div>
${table([{ h: 'Tran Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD'), r[1], r[2] > 0 ? money(r[2]) + ' CR' : money(-r[2])]))}`);
  add({ id: 'c06-secured-card-cr-payments', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// ---------------------------------------------------------------- 7 Store card: all printed positive except none; payment and a return, no signs at all
{
  const prev = 145.80;
  const rows = [['2026-11-01', 'PAYMENT - THANK YOU', 145.80], ['2026-11-04', 'TARGET 00012345 MINNEAPOLIS MN', -84.33], ['2026-11-11', 'TARGET.COM 800-591-3869', -29.99], ['2026-11-19', 'TARGET 00012345 MINNEAPOLIS MN', -112.07]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const html = page(`<h1>Target Circle Card</h1><p>Statement closing date November 28, 2026</p>
<div class="box">${kv([['Previous Balance', '$' + money(prev)], ['Payments', '$' + money(145.80)], ['Purchases', '$' + money(neg(rows))], ['New Balance', '$' + money(newb)], ['Minimum Payment Due', '$27.00'], ['Payment Due Date', 'December 23, 2026'], ['Credit Limit', '$1,500.00']])}</div>
<h2>Transactions</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD'), r[1], '$' + money(Math.abs(r[2]))]))}`);
  add({ id: 'c07-store-card-all-unsigned', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// ---------------------------------------------------------------- 8 Corporate card: two cardholders with subtotals, payments negative
{
  const prev = 5120.66;
  const a = [['2026-11-03', 'MARRIOTT DENVER TECH CTR', -684.12], ['2026-11-04', 'UNITED 0162345 HOUSTON TX', -455.80], ['2026-11-09', 'HERTZ RENT-A-CAR', -212.44]];
  const bb = [['2026-11-06', 'STAPLES 00123', -88.19], ['2026-11-12', 'ZOOM.US 888-799-9666', -149.90], ['2026-11-12', 'ZOOM.US 888-799-9666', 149.90]];
  const pay = [['2026-11-15', 'PAYMENT RECEIVED - THANK YOU', 5120.66]];
  const all = [...pay, ...a, ...bb];
  const newb = Math.round((prev - sum(all)) * 100) / 100;
  const cols = [{ h: 'Trans Date', w: '12%' }, { h: 'Post Date', w: '12%' }, { h: 'Description', w: '56%' }, { h: 'Amount', r: 1 }];
  const r4 = r => [dfmt(r[0], 'MM/DD'), dfmt(r[0], 'MM/DD'), r[1], money(-r[2])];
  const html = page(`<h1>Corporate Card Statement</h1><p>Company: Brightline Analytics LLC &nbsp; Statement Period 10/29/2026 - 11/28/2026</p>
<div class="box">${kv([['Previous Balance', money(prev)], ['Payments', '-' + money(5120.66)], ['Credits', '-' + money(149.90)], ['Purchases', money(neg(all))], ['New Balance', money(newb)], ['Payment Due Date', '12/20/2026']])}</div>
<h2>Payments</h2>${table(cols, pay.map(r4))}
<h2>DANA REYES - Card ending 4012</h2>${table(cols, a.map(r4))}<table><tr><td>Transactions this cycle (card 4012)</td><td class="r">${money(-sum(a))}</td></tr></table>
<h2>LEE CHO - Card ending 7731</h2>${table(cols, bb.map(r4))}<table><tr><td>Transactions this cycle (card 7731)</td><td class="r">${money(-sum(bb))}</td></tr></table>`);
  add({ id: 'c08-corporate-card-cardholders', kind: 'card', printedChargeSign: 1, html, rows: all, opening: prev });
}

// ---------------------------------------------------------------- 9 Canadian chequing: Withdrawals ($) | Deposits ($) | Balance ($), "Mon DD" dates, opening row
{
  const open = 3108.20;
  const rows = [['2026-11-01', 'Interac purchase - 4421 LOBLAWS 1014', -96.43], ['2026-11-03', 'Payroll deposit SHOPIFY INC', 2875.00], ['2026-11-03', 'Bill payment ROGERS', -110.74], ['2026-11-06', 'e-Transfer sent M Tremblay', -60.00],
    ['2026-11-10', 'Pre-authorized debit TD INSURANCE', -142.18], ['2026-11-14', 'Interac e-Transfer received K Singh', 220.00], ['2026-11-17', 'Mortgage payment RBC', -1640.32], ['2026-11-20', 'Interac purchase - 7741 TIM HORTONS', -7.85], ['2026-11-28', 'Monthly fee', -16.95]];
  const b = bal(open, rows);
  const html = page(`<h1>Royal Bank of Canada</h1><p>Your account statement From November 1, 2026 to November 30, 2026<br>RBC Day to Day Banking 01234-5678901</p>
<div class="box">${kv([['Opening balance on November 1, 2026', '$' + money(open)], ['Total deposits into your account', '+ ' + money(pos(rows))], ['Total withdrawals from your account', '- ' + money(neg(rows))], ['Closing balance on November 30, 2026', '= $' + money(open + sum(rows))]])}</div>
<h2>Details of your account activity</h2>${table([{ h: 'Date', w: '10%' }, { h: 'Description', w: '48%' }, { h: 'Withdrawals ($)', r: 1 }, { h: 'Deposits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }], [['Nov 1', 'Opening Balance', '', '', money(open)], ...rows.map((r, i) => [dfmt(r[0], 'Mon DD'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(b[i])]), ['Nov 30', 'Closing Balance', '', '', money(b[b.length - 1])]])}`);
  add({ id: 'c09-ca-chequing', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 10 Australian: Debit | Credit | Balance with CR suffix, opening/closing rows
{
  const open = 2501.13;
  const rows = [['2026-11-02', 'Wdl ATM CBA ATM Bondi Junction', -100.00], ['2026-11-03', 'Transfer from xx4412 Salary', 3120.55], ['2026-11-05', 'Direct Debit 123456 Origin Energy', -184.20], ['2026-11-08', 'Woolworths 1234 Bondi', -77.65],
    ['2026-11-12', 'Transfer to other Bank NetBank Rent', -2200.00], ['2026-11-19', 'Visa Purchase Coles 0567 Sydney', -54.10], ['2026-11-25', 'Account Fee', -4.00]];
  const b = bal(open, rows);
  const html = page(`<h1>Commonwealth Bank</h1><p>Statement Period 1 Nov 2026 - 30 Nov 2026<br>Smart Access BSB 062-000 Account 1234 5678</p>
<h2>Transactions</h2>${table([{ h: 'Date', w: '10%' }, { h: 'Transaction', w: '48%' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], [['01 Nov', 'OPENING BALANCE', '', '', '$' + money(open) + ' CR'], ...rows.map((r, i) => [dfmt(r[0], 'DD Mon'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', '$' + money(b[i]) + ' CR']), ['30 Nov', 'CLOSING BALANCE', '', '', '$' + money(b[b.length - 1]) + ' CR']])}`);
  add({ id: 'c10-au-cba-cr-balances', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 11 India HDFC-like: Narration | Chq./Ref.No. | Value Dt | Withdrawal Amt. | Deposit Amt. | Closing Balance, Indian grouping
{
  const open = 184520.40;
  const rows = [['2026-11-01', 'UPI-SWIGGY-swiggy@icici-ICIC0DC0099-6301', -486.00], ['2026-11-02', 'NEFT CR-HDFC0000001-INFOSYS LTD-SALARY NOV', 142350.00], ['2026-11-04', 'ACH D- BAJAJ FINANCE LTD-P400', -12840.00],
    ['2026-11-07', 'POS 416021XXXXXX1234 BIG BAZAAR', -3215.75], ['2026-11-12', 'IMPS-6312-RAHUL K-SBIN-XXXX', -25000.00], ['2026-11-18', 'UPI-ZOMATO-zomato@kotak', -612.00], ['2026-11-25', 'ATW-416021XXXXXX1234-S1ACMU12', -10000.00]];
  const b = bal(open, rows);
  const html = page(`<h1>HDFC BANK</h1><p>Statement of account From : 01/11/2026 To : 30/11/2026<br>A/C No 50100123456789 &nbsp; IFSC HDFC0001234</p>
${table([{ h: 'Date', w: '9%' }, { h: 'Narration', w: '35%' }, { h: 'Chq./Ref.No.', w: '12%' }, { h: 'Value Dt', w: '9%' }, { h: 'Withdrawal Amt.', r: 1 }, { h: 'Deposit Amt.', r: 1 }, { h: 'Closing Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'DD/MM/YY'), r[1], '0000' + (612340 + i), dfmt(r[0], 'DD/MM/YY'), r[2] < 0 ? money(-r[2], '-', '', true) : '', r[2] > 0 ? money(r[2], '-', '', true) : '', money(b[i], '-', '', true)]))}
<h2>STATEMENT SUMMARY</h2><table><tr><th>Opening Balance</th><th>Dr Count</th><th>Cr Count</th><th>Debits</th><th>Credits</th><th>Closing Bal</th></tr><tr><td>${money(open, '-', '', true)}</td><td>6</td><td>1</td><td>${money(neg(rows), '-', '', true)}</td><td>${money(pos(rows), '-', '', true)}</td><td>${money(b[b.length - 1], '-', '', true)}</td></tr></table>`);
  add({ id: 'c11-in-hdfc', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 12 Savings account with interest summary and pending section
{
  const open = 15204.88;
  const rows = [['2026-11-05', 'Transfer from Checking ...4410', 500.00], ['2026-11-14', 'Withdrawal Transfer to Checking ...4410', -1200.00], ['2026-11-30', 'Interest Paid', 18.47]];
  const b = bal(open, rows);
  const html = page(`<h1>High Yield Savings</h1><p>Statement Period: 11/01/2026 to 11/30/2026</p>
<div class="box">${kv([['Beginning Balance', '$' + money(open)], ['Deposits', '$' + money(pos(rows))], ['Withdrawals', '$' + money(neg(rows))], ['Ending Balance', '$' + money(open + sum(rows))], ['Annual Percentage Yield Earned', '1.45%'], ['Interest Paid Year to Date', '$201.12']])}</div>
<h2>Account Activity</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD/YYYY'), r[1], money(r[2]), money(b[i])]))}
<h2>Pending Transactions</h2><p class="small">These have not posted yet and are not included in your balance.</p>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', r: 1 }], [['12/01/2026', 'Transfer from Checking ...4410', '250.00']])}
<h2>Interest Summary</h2>${kv([['Interest earned this period', '$18.47'], ['Interest paid year to date', '$201.12']])}`);
  add({ id: 'c12-savings-interest-pending', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 13 HELOC: Advances | Payments | Balance (balance = amount owed)
{
  const open = 41250.00;
  const rows = [['2026-11-02', 'Advance - Online Transfer', 5000.00], ['2026-11-15', 'Payment - Thank You', -612.40], ['2026-11-30', 'Interest Charge', 245.33]]; // here + = more owed
  const b = bal(open, rows);
  const html = page(`<h1>Home Equity Line of Credit</h1><p>Statement Period 11/01/2026 - 11/30/2026<br>Credit Limit $100,000.00 &nbsp; Payment Due Date 12/25/2026 &nbsp; Minimum Payment Due $612.40</p>
<div class="box">${kv([['Previous Balance', money(open)], ['Advances', money(5000)], ['Payments', money(612.40)], ['Interest Charged', money(245.33)], ['New Balance', money(b[2])]])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '46%' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD/YYYY'), r[1], r[2] > 0 ? money(r[2]) : '', r[2] < 0 ? money(-r[2]) : '', money(b[i])]))}`);
  // truth from borrower's cash view: advance = money in (+), payment = money out (-), interest = charge (-). Many tools use the reverse; liability -> amber expected.
  add({ id: 'c13-heloc-advances-payments', kind: 'loan', html, rows: rows.map(r => [r[0], r[1], -r[2]]), opening: open });
}

// ---------------------------------------------------------------- 14 Bank statement printing a linked credit card summary box
{
  const open = 912.04;
  const rows = [['2026-11-03', 'DEPOSIT', 1500.00], ['2026-11-05', 'VISA PURCHASE AMAZON', -59.12], ['2026-11-07', 'TRANSFER TO CREDIT CARD', -400.00], ['2026-11-15', 'ACH DEBIT XCEL ENERGY', -88.80], ['2026-11-21', 'POS PURCHASE CUB FOODS', -133.45]];
  const b = bal(open, rows);
  const html = page(`<h1>Community First Credit Union</h1><p>Statement Period 11/01/2026 - 11/30/2026</p>
<h2>Share Draft Checking 0042</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Previous Balance', '', '', money(open)], ...rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(b[i])]), ['11/30', 'Ending Balance', '', '', money(b[b.length - 1])]])}
<div class="box"><b>Your Visa Credit Card ending 5521</b>${kv([['New Balance', '$1,240.18'], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/18/2026'], ['Credit Limit', '$5,000.00']])}</div>`);
  add({ id: 'c14-cu-checking-with-card-box', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 15 Newest-first online statement PDF with signed amounts and balances
{
  const open = 640.10;
  const rows = [['2026-11-01', 'Grocery Outlet', -54.20], ['2026-11-04', 'Paycheck Gusto', 1820.00], ['2026-11-06', 'PG&E Autopay', -121.45], ['2026-11-09', 'Rent Zelle To Prop Mgmt', -1450.00], ['2026-11-12', 'Trader Joes', -61.18], ['2026-11-19', 'Paycheck Gusto', 1820.00], ['2026-11-21', 'Costco Gas', -48.02]];
  const b = bal(open, rows);
  const idx = [...rows.keys()].reverse();
  const html = page(`<h1>Account Activity</h1><p>Statement Period November 1 - November 30, 2026<br>Everyday Checking ...8810</p>
<div class="box">${kv([['Beginning balance on 11/1', '$' + money(open)], ['Ending balance on 11/30', '$' + money(b[b.length - 1])]])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], idx.map(i => [dfmt(rows[i][0], 'MM/DD/YYYY'), rows[i][1], money(rows[i][2]), money(b[i])]))}`);
  add({ id: 'c15-newest-first', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 16 Transfers In / Transfers Out sections, unsigned, total lines, no balance col
{
  const open = 5000.00;
  const tin = [['2026-11-03', 'Transfer From Checking 1234', 750.00], ['2026-11-17', 'Transfer From Checking 1234', 750.00]];
  const tout = [['2026-11-10', 'Transfer To Brokerage 9921', -2000.00], ['2026-11-24', 'Transfer To Checking 1234', -125.00]];
  const div = [['2026-11-30', 'Dividend Earned', 4.12]];
  const all = [...tin, ...tout, ...div];
  const cols = [{ h: 'Date', w: '14%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  const sec = (t, rs) => `<h2>${t}</h2>${table(cols, rs.map(r => [dfmt(r[0], 'MM/DD/YYYY'), r[1], money(Math.abs(r[2]))]))}`;
  const html = page(`<h1>Money Market Savings</h1><p>Statement Period 11/01/2026 through 11/30/2026</p>
<div class="box">${kv([['Beginning Balance', money(open)], ['Ending Balance', money(open + sum(all))]])}</div>
${sec('Transfers In', tin)}${sec('Transfers Out', tout)}${sec('Dividends', div)}`);
  add({ id: 'c16-transfers-sections', kind: 'bank', html, rows: all, opening: open });
}

// ---------------------------------------------------------------- 17 Multi-page with brought-forward only (no summary box), daily balance only once a day
{
  const open = 802.66;
  const rows = [['2026-11-02', 'POS TESCO EXPRESS', -12.40], ['2026-11-02', 'POS COSTA COFFEE', -3.60], ['2026-11-04', 'BACS NHS PAYROLL', 2105.33], ['2026-11-04', 'DD VODAFONE', -22.00], ['2026-11-06', 'DD OCTOPUS ENERGY', -96.00],
    ['2026-11-09', 'POS ALDI 223', -41.18], ['2026-11-11', 'SO RENT MR K OBI', -775.00]];
  const rows2 = [['2026-11-16', 'POS ARGOS', -29.99], ['2026-11-16', 'POS GREGGS', -4.35], ['2026-11-20', 'TFR FROM ISA', 300.00], ['2026-11-24', 'POS ASDA STORES', -88.21], ['2026-11-27', 'ATM HSBC HIGH ST', -50.00]];
  const all = [...rows, ...rows2];
  const b = bal(open, all);
  const lastOfDay = i => i === all.length - 1 || all[i + 1][0] !== all[i][0];
  const cols = [{ h: 'Date', w: '13%' }, { h: 'Details', w: '47%' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }];
  const line = (r, i) => [i > 0 && all[i - 1][0] === r[0] ? '' : dfmt(r[0], 'DD Mon YYYY'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', lastOfDay(i) ? money(b[i]) : ''];
  const cf = b[rows.length - 1];
  const html = page(`<h1>HSBC Advance</h1><p>Your Statement 1 November to 30 November 2026<br>Sort Code 40-11-62 Account Number 71234567</p>
${table(cols, [['01 Nov 2026', 'BALANCE BROUGHT FORWARD', '', '', money(open)], ...rows.map(line), ['', 'BALANCE CARRIED FORWARD', '', '', money(cf)]])}
<div class="pb"></div><p>Page 2 of 2</p>${table(cols, [['', 'BALANCE BROUGHT FORWARD', '', '', money(cf)], ...rows2.map((r, i) => line(r, i + rows.length)), ['', 'BALANCE CARRIED FORWARD', '', '', money(b[b.length - 1])]])}`);
  add({ id: 'c17-uk-bf-only-daily-bal', kind: 'bank', html, rows: all, opening: open });
}

// ---------------------------------------------------------------- 18 Combined statement: checking + savings (documented limit; must not be green-wrong)
{
  const o1 = 1500.00, o2 = 8000.00;
  const r1 = [['2026-11-03', 'Deposit', 900.00], ['2026-11-08', 'Debit Card Purchase Meijer', -120.50], ['2026-11-12', 'Transfer to Savings', -200.00]];
  const r2 = [['2026-11-12', 'Transfer from Checking', 200.00], ['2026-11-30', 'Dividend', 6.66]];
  const b1 = bal(o1, r1), b2 = bal(o2, r2);
  const cols = [{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }];
  const html = page(`<h1>Lake Michigan Credit Union</h1><p>Statement Period 11/01/2026 - 11/30/2026</p>
<h2>Free Checking 0101</h2>${kv([['Beginning Balance', money(o1)], ['Ending Balance', money(b1[2])]])}${table(cols, r1.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b1[i])]))}
<h2>Share Savings 0001</h2>${kv([['Beginning Balance', money(o2)], ['Ending Balance', money(b2[1])]])}${table(cols, r2.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b2[i])]))}`);
  add({ id: 'c18-combined-checking-savings', kind: 'bank', html, rows: [...r1, ...r2], opening: o1, documentedLimit: 'combined statements' });
}

// ---------------------------------------------------------------- 19 Card with payments in "Payments, Credits and Adjustments" section printed with minus, purchases section, fees and interest sections
{
  const prev = 980.12;
  const pay = [['2026-11-07', 'PAYMENT THANK YOU', 500.00], ['2026-11-13', 'RETURN BEST BUY 00412', 129.99]];
  const pur = [['2026-11-02', 'BEST BUY 00412', -129.99], ['2026-11-05', 'CHEVRON 0091234', -44.10], ['2026-11-18', 'PANERA BREAD #601', -15.62]];
  const fees = [['2026-11-20', 'LATE FEE', -29.00]];
  const intr = [['2026-11-28', 'INTEREST CHARGE ON PURCHASES', -13.44]];
  const all = [...pay, ...pur, ...fees, ...intr];
  const newb = Math.round((prev - sum(all)) * 100) / 100;
  const cols = [{ h: 'Trans Date', w: '12%' }, { h: 'Post Date', w: '12%' }, { h: 'Description', w: '56%' }, { h: 'Amount', r: 1 }];
  const r4 = r => [dfmt(r[0], 'MM/DD'), dfmt(r[0], 'MM/DD'), r[1], (r[2] > 0 ? '-' : '') + '$' + money(Math.abs(r[2]))];
  const html = page(`<h1>Platinum Mastercard</h1><p>Opening/Closing Date 10/29/26 - 11/28/26</p>
<div class="box">${kv([['Previous Balance', '$' + money(prev)], ['Payment, Credits', '-$' + money(pos(all))], ['Purchases', '+$' + money(neg(pur))], ['Fees Charged', '+$29.00'], ['Interest Charged', '+$13.44'], ['New Balance', '$' + money(newb)], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/25/26']])}</div>
<h2>ACCOUNT ACTIVITY</h2><p><b>PAYMENTS, CREDITS AND ADJUSTMENTS</b></p>${table(cols, pay.map(r4))}<p><b>PURCHASES</b></p>${table(cols, pur.map(r4), false)}
<p><b>FEES</b></p>${table(cols, fees.map(r4), false)}<table><tr><td>TOTAL FEES FOR THIS PERIOD</td><td class="r">$29.00</td></tr></table>
<p><b>INTEREST CHARGED</b></p>${table(cols, intr.map(r4), false)}<table><tr><td>TOTAL INTEREST FOR THIS PERIOD</td><td class="r">$13.44</td></tr></table>`);
  add({ id: 'c19-capone-sections-fees-interest', kind: 'card', printedChargeSign: 1, html, rows: all, opening: prev });
}

// ---------------------------------------------------------------- 20 Bank statement with daily balance summary table after transactions and a "Checks paid" summary repeating checks
{
  const open = 2600.00;
  const rows = [['2026-11-02', 'Check 501', -300.00], ['2026-11-05', 'Deposit', 1200.00], ['2026-11-09', 'Check 502', -85.25], ['2026-11-16', 'POS Walgreens', -23.45], ['2026-11-23', 'Check 503', -410.00]];
  const b = bal(open, rows);
  const html = page(`<h1>First National Bank</h1><p>Statement Period: 11/01/2026 - 11/30/2026</p>
<div class="box">${kv([['Previous Balance', money(open)], ['Deposits', money(pos(rows))], ['Withdrawals', money(neg(rows))], ['Current Balance', money(b[b.length - 1])]])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b[i])]))}
<h2>Checks Paid</h2>${table([{ h: 'Date', w: '12%' }, { h: 'Check No.', w: '20%' }, { h: 'Amount', r: 1 }], [['11/02', '501', '300.00'], ['11/09', '502', '85.25'], ['11/23', '503', '410.00']])}
<h2>Daily Balance Summary</h2>${table([{ h: 'Date' }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD'), money(b[i])]))}`);
  add({ id: 'c20-checks-paid-and-daily-summary', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- 21 US checking: deposits and withdrawals as separate columns, no balance column, total in/out only, no opening/closing
{
  const rows = [['2026-11-01', 'ACH Credit Square Inc', 845.20], ['2026-11-04', 'Debit Card Purchase Sysco', -1210.44], ['2026-11-08', 'ACH Credit Square Inc', 912.75], ['2026-11-12', 'Wire Out Acme Supply', -2500.00], ['2026-11-19', 'ACH Credit Square Inc', 1033.00], ['2026-11-26', 'ADP Payroll', -1785.60]];
  const html = page(`<h1>Business Checking</h1><p>Statement Period 11/01/2026 - 11/30/2026</p>
<div class="box">${kv([['Total Deposits', money(pos(rows))], ['Total Withdrawals', money(neg(rows))]])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD/YYYY'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '']))}`);
  add({ id: 'c21-inout-totals-only', kind: 'bank', html, rows });
}

// ---------------------------------------------------------------- 22 UK credit card: charges plain, payments with CR, DD/MM/YYYY, "Previous balance"/"New balance"
{
  const prev = 640.00;
  const rows = [['2026-11-03', 'PAYMENT RECEIVED - THANK YOU', 640.00], ['2026-11-04', 'WAITROSE 812 LONDON', -54.21], ['2026-11-08', 'TRAINLINE.COM', -88.40], ['2026-11-15', 'DELIVEROO', -21.35], ['2026-11-22', 'JOHN LEWIS REFUND', 35.00], ['2026-11-22', 'JOHN LEWIS', -135.00]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const html = page(`<h1>Barclaycard Platinum</h1><p>Statement date 28/11/2026 &nbsp; Period 29/10/2026 to 28/11/2026</p>
<div class="box">${kv([['Previous balance', '£' + money(prev)], ['Payments and credits', '£' + money(pos(rows))], ['New transactions', '£' + money(neg(rows))], ['New balance', '£' + money(newb)], ['Minimum payment', '£25.00'], ['Payment due date', '23/12/2026'], ['Credit limit', '£4,000.00']])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'DD/MM/YYYY'), r[1], r[2] > 0 ? money(r[2]) + ' CR' : money(-r[2])]))}`);
  add({ id: 'c22-uk-card-cr', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// ---------------------------------------------------------------- 23 Personal loan statement (amortising): Date | Description | Amount | Principal Balance
{
  const open = 12400.00;
  const rows = [['2026-11-15', 'Payment Received', -412.50], ['2026-11-15', 'Interest Charged', 71.30]]; // + = owed more
  const b = bal(open, rows);
  const html = page(`<h1>Personal Loan Statement</h1><p>Statement Period 10/16/2026 - 11/15/2026<br>Loan Number 88123</p>
<div class="box">${kv([['Previous Principal Balance', money(open)], ['New Principal Balance', money(b[1])], ['Payment Due Date', '12/15/2026'], ['Amount Due', '412.50']])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD/YYYY'), r[1], money(r[2]), money(b[i])]))}`);
  add({ id: 'c23-personal-loan', kind: 'loan', html, rows: rows.map(r => [r[0], r[1], -r[2]]), opening: open });
}

// ---------------------------------------------------------------- 24 Indian SBI-like: Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance, DD Mon YYYY
{
  const open = 52310.00;
  const rows = [['2026-11-02', 'BY TRANSFER-NEFT*HDFC0000240*N3062*ACME PVT', 64000.00], ['2026-11-05', 'TO TRANSFER-UPI/DR/6301/AMAZON/YESB', -1249.00], ['2026-11-09', 'ATM WDL-ATM CASH 1234 MUMBAI', -5000.00], ['2026-11-20', 'TO TRANSFER-INB IMPS/P2A/9922/LIC', -18450.00]];
  const b = bal(open, rows);
  const html = page(`<h1>State Bank of India</h1><p>Account Statement from 1 Nov 2026 to 30 Nov 2026<br>IFSC Code SBIN0001234 &nbsp; Balance as on 1 Nov 2026 : ${money(open, '-', '', true)}</p>
${table([{ h: 'Txn Date', w: '11%' }, { h: 'Value Date', w: '11%' }, { h: 'Description', w: '34%' }, { h: 'Ref No./Cheque No.', w: '12%' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'DD Mon YYYY'), dfmt(r[0], 'DD Mon YYYY'), r[1], 'TRF' + (4400 + i), r[2] < 0 ? money(-r[2], '-', '', true) : '', r[2] > 0 ? money(r[2], '-', '', true) : '', money(b[i], '-', '', true)]))}
<p>Balance as on 30 Nov 2026 : ${money(b[b.length - 1], '-', '', true)}</p>`);
  add({ id: 'c24-in-sbi', kind: 'bank', html, rows, opening: open });
}

// ---------------------------------------------------------------- Hand-placed text items (no Chrome): exercise run-splitting and placement
function items(lines) { // lines: [[y, [[x, str], ...]], ...] ; one page
  const out = [];
  for (const [y, cells] of lines) for (const [x, s] of cells) out.push({ str: s, x, y, w: s.length * 4.4, h: 9 });
  return out;
}
const R = (xr, s) => [xr - s.length * 4.4, s]; // right-aligned at xr

// 25 hand: signed amount column, separate "CR" runs, balance column, last row's balance missing (closing printed)
{
  const open = 300.00;
  const rows = [['2026-11-03', 'GROCERY MART', -45.10], ['2026-11-04', 'SALARY ACME', 1200.00], ['2026-11-08', 'RENT', -800.00], ['2026-11-12', 'COFFEE HUT', -4.50], ['2026-11-12', 'COFFEE HUT', -4.50]];
  const b = bal(open, rows);
  const L = [[760, [[40, 'Everyday Account Statement']]], [745, [[40, 'Statement period 01/11/2026 to 30/11/2026']]], [730, [[40, 'Opening balance'], R(300, money(open))]], [718, [[40, 'Closing balance'], R(300, money(b[b.length - 1]))]],
    [690, [[40, 'Date'], [100, 'Description'], [360, 'Debit'], [430, 'Credit'], [500, 'Balance']]]];
  rows.forEach((r, i) => { const y = 676 - i * 14; const c = [[40, dfmt(r[0], 'DD/MM/YYYY')], [100, r[1]]]; if (r[2] < 0) c.push(R(395, money(-r[2]))); else c.push(R(465, money(r[2]))); if (i < rows.length - 1) { c.push(R(530, money(b[i]))); c.push([533, 'CR']); } c.sort((p, q) => p[0] - q[0]); L.push([y, c]); });
  add({ id: 'c25-hand-cr-runs-last-bal-missing', kind: 'bank', pages: [{ items: items(L) }], rows, opening: open });
}

// 26 hand: card statement, amounts printed negative for charges (some banks), payments positive; no running balance
{
  const prev = -0; const rows = [['2026-11-02', 'SQ *BLUE BOTTLE', -6.75], ['2026-11-05', 'LYFT *RIDE', -18.40], ['2026-11-10', 'PAYMENT RECEIVED THANK YOU', 25.15]];
  const L = [[760, [[40, 'Credit Card Statement']]], [745, [[40, 'Statement Closing Date 11/28/2026']]], [730, [[40, 'Previous Balance'], R(300, '0.00')]], [718, [[40, 'New Balance'], R(300, '0.00')]], [706, [[40, 'Minimum Payment Due'], R(300, '0.00')]], [694, [[40, 'Payment Due Date 12/22/2026']]],
    [670, [[40, 'Date'], [100, 'Description'], [480, 'Amount']]]];
  rows.forEach((r, i) => L.push([656 - i * 14, [[40, dfmt(r[0], 'MM/DD')], [100, r[1]], R(515, money(r[2]))]]));
  add({ id: 'c26-hand-card-charges-negative-zero-bal', kind: 'card', printedChargeSign: -1, pages: [{ items: items(L) }], rows, opening: 0 });
}

// ================================================================ round 2: harder layouts
// 27 Wells Fargo style: Check Number column, Deposits/Additions, Withdrawals/Subtractions, Ending daily balance on the last row of each day, wrapped descriptions
{
  const open = 1288.40;
  const rows = [
    ['2026-11-03', 'Purchase authorized on 11/01 Safeway #1932 Oakland CA S386305728120 Card 9912', -64.18], ['2026-11-03', 'Mobile Deposit : Ref Number :613170412345', 300.00],
    ['2026-11-04', 'Check', -410.00, '1187'], ['2026-11-06', 'Recurring Payment authorized on 11/05 Netflix.Com Netflix.Com CA S586310089977 Card 9912', -15.49],
    ['2026-11-06', 'Purchase authorized on 11/05 Chevron 0204 Berkeley CA P000000671233 Card 9912', -52.11], ['2026-11-10', 'Gusto Pay 123456 Net Pay 112026 Lopez Maria', 1950.55],
    ['2026-11-13', 'Online Transfer to Lopez M Way2Save Savings xxxxxx4471 Ref #Ib0Lsh8F2K', -250.00], ['2026-11-17', 'Check', -95.00, '1188'],
    ['2026-11-20', 'PG&E Web Online Nov 26 4411229013 Maria Lopez', -133.27], ['2026-11-24', 'Gusto Pay 123456 Net Pay 112426 Lopez Maria', 1950.55], ['2026-11-24', 'Monthly Service Fee', -10.00],
  ];
  const b = bal(open, rows);
  const last = i => i === rows.length - 1 || rows[i + 1][0] !== rows[i][0];
  const html = page(`<h1>Everyday Checking</h1><p>November 30, 2026 &nbsp; Page 1 of 2<br>Statement period activity summary</p>
<div class="box">${kv([['Beginning balance on 11/1', '$' + money(open)], ['Deposits/Additions', money(pos(rows))], ['Withdrawals/Subtractions', '- ' + money(neg(rows))], ['Ending balance on 11/30', '$' + money(b[b.length - 1])]])}</div>
<h2>Transaction history</h2>${table([{ h: 'Date', w: '8%' }, { h: 'Check Number', w: '9%' }, { h: 'Description', w: '45%' }, { h: 'Deposits/ Additions', r: 1 }, { h: 'Withdrawals/ Subtractions', r: 1 }, { h: 'Ending daily balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD').replace(/^0/, ''), r[3] || '', r[1], r[2] > 0 ? money(r[2]) : '', r[2] < 0 ? money(-r[2]) : '', last(i) ? money(b[i]) : '']))}
<table><tr><td>Ending balance on 11/30</td><td class="r">${money(b[b.length - 1])}</td></tr><tr><td>Totals</td><td class="r">$${money(pos(rows))} &nbsp; $${money(neg(rows))}</td></tr></table>
<p class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</p>`);
  add({ id: 'c27-wf-ending-daily-balance', kind: 'bank', html, rows, opening: open });
}

// 28 Chase card: PAYMENTS AND OTHER CREDITS / PURCHASE headings, YTD totals box, interest table, dates without year crossing nothing
{
  const prev = 2045.77;
  const pay = [['2026-11-10', 'Payment Thank You-Mobile', 2045.77], ['2026-11-14', 'AMZN Mktp US Refund', 22.49]];
  const pur = [['2026-10-30', 'TST* BLUE PLATE SF CA', -48.60], ['2026-11-02', 'AMZN Mktp US*2X91 Amzn.com/bill WA', -22.49], ['2026-11-07', 'UNITED 0162301234567 800-932-2732 TX', -612.30], ['2026-11-18', 'WALGREENS #3021 SAN FRANCISCO CA', -17.85], ['2026-11-25', 'SQ *SIGHTGLASS COFFEE San Francisco CA', -5.75]];
  const all = [...pay, ...pur];
  const newb = Math.round((prev - sum(all)) * 100) / 100;
  const cols = [{ h: 'Date of Transaction', w: '14%' }, { h: 'Merchant Name or Transaction Description', w: '66%' }, { h: '$ Amount', r: 1 }];
  const html = page(`<h1>Chase Sapphire Preferred</h1><p>Opening/Closing Date 10/29/26 - 11/28/26</p>
<div class="box"><b>ACCOUNT SUMMARY</b>${kv([['Previous Balance', '$' + money(prev)], ['Payment, Credits', '-$' + money(pos(all))], ['Purchases', '+$' + money(neg(all))], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + money(newb)], ['Credit Access Line', '$15,000'], ['Available Credit', '$' + money(15000 - newb)]])}</div>
<div class="box"><b>PAYMENT INFORMATION</b>${kv([['New Balance', '$' + money(newb)], ['Payment Due Date', '12/25/26'], ['Minimum Payment Due', '$40.00']])}</div>
<h2>ACCOUNT ACTIVITY</h2>${table(cols, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(r => [dfmt(r[0], 'MM/DD'), r[1], '-' + money(r[2])]), ['', '<b>PURCHASE</b>', ''], ...pur.map(r => [dfmt(r[0], 'MM/DD'), r[1], money(-r[2])])])}
<h2>2026 Totals Year-to-Date</h2>${kv([['Total fees charged in 2026', '$95.00'], ['Total interest charged in 2026', '$12.34']])}
<h2>INTEREST CHARGES</h2>${table([{ h: 'Balance Type' }, { h: 'Annual Percentage Rate (APR)', r: 1 }, { h: 'Balance Subject To Interest Rate', r: 1 }, { h: 'Interest Charges', r: 1 }], [['PURCHASES', '', '', ''], ['Purchases', '21.49%(v)(d)', '- 0 -', '- 0 -'], ['CASH ADVANCES', '', '', ''], ['Cash Advances', '28.24%(v)(d)', '- 0 -', '- 0 -']])}`);
  add({ id: 'c28-chase-card-ytd-interest', kind: 'card', printedChargeSign: 1, html, rows: all, opening: prev });
}

// 29 Card with previous balance in credit (CR), charges plain, refund CR, new balance owed
{
  const prev = -25.00; // in credit: the bank owes the cardholder 25.00
  const rows = [['2026-11-04', 'COSTCO WHSE #0112', -210.44], ['2026-11-09', 'COSTCO WHSE #0112 RETURN', 39.99], ['2026-11-15', 'NETFLIX.COM', -15.49]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100; // owed after starting in credit
  const html = page(`<h1>Citi Costco Anywhere Visa Card</h1><p>Billing Period: 10/29/26-11/28/26</p>
<div class="box">${kv([['Previous balance', money(25) + ' CR'], ['Payments', '0.00'], ['Credits', money(39.99)], ['Purchases', money(225.93)], ['New balance', money(newb)], ['Minimum payment due', '$41.00'], ['Payment due date', '12/24/2026']])}</div>
${table([{ h: 'Sale Date', w: '10%' }, { h: 'Post Date', w: '10%' }, { h: 'Description', w: '60%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD'), dfmt(r[0], 'MM/DD'), r[1], r[2] > 0 ? money(r[2]) + ' CR' : money(-r[2])]))}`);
  add({ id: 'c29-card-prev-credit-cr', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// 30 Bank statement crossing New Year, dates without year, period Dec 2025 - Jan 2026
{
  const open = 932.15;
  const rows = [['2025-12-18', 'POS PURCHASE AMAZON PRIME', -14.99], ['2025-12-24', 'PAYROLL DEP BLUE CROSS', 2210.00], ['2025-12-29', 'ATM WITHDRAWAL', -120.00], ['2026-01-02', 'ACH DEBIT MORTGAGE PMT', -1680.22], ['2026-01-09', 'POS PURCHASE PUBLIX #1189', -93.41], ['2026-01-12', 'PAYROLL DEP BLUE CROSS', 2210.00]];
  const b = bal(open, rows);
  const html = page(`<h1>Truist Checking</h1><p>Statement period 12/15/2025 to 01/14/2026</p>
<div class="box">${kv([['Your previous balance as of 12/14/2025', '$' + money(open)], ['Your new balance as of 01/14/2026', '= $' + money(b[b.length - 1])]])}</div>
${table([{ h: 'DATE', w: '10%' }, { h: 'DESCRIPTION', w: '54%' }, { h: 'AMOUNT($)', r: 1 }, { h: 'BALANCE($)', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b[i])]))}`);
  add({ id: 'c30-new-year-crossing', kind: 'bank', html, rows, opening: open });
}

// 31 Credit union: trailing-minus amounts, overdrawn balance with trailing minus
{
  const open = 120.50;
  const rows = [['2026-11-02', 'ACH WITHDRAWAL VERIZON WIRELESS', -142.80], ['2026-11-03', 'COURTESY PAY FEE', -25.00], ['2026-11-05', 'SHARE TRANSFER FROM 0001', 200.00], ['2026-11-12', 'POS WITHDRAWAL KWIK TRIP 712', -38.17], ['2026-11-19', 'DEPOSIT PAYROLL MENARDS', 812.45]];
  const b = bal(open, rows);
  const html = page(`<h1>Royal Credit Union</h1><p>Statement Period 11/01/2026 thru 11/30/2026</p><h2>Share Draft Checking</h2>
${kv([['Previous Balance', money(open)], ['New Balance', money(b[b.length - 1], 'trail')]])}
${table([{ h: 'Date', w: '10%' }, { h: 'Transaction Description', w: '54%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2], 'trail'), money(b[i], 'trail')]))}`);
  add({ id: 'c31-cu-trailing-minus-overdrawn', kind: 'bank', html, rows, opening: open });
}

// 32 Overdrawn account with balances in parentheses and amounts in separate columns
{
  const open = 45.10;
  const rows = [['2026-11-03', 'DEBIT CARD SHEETZ 0412', -62.33], ['2026-11-04', 'OVERDRAFT ITEM FEE', -36.00], ['2026-11-06', 'DIRECT DEPOSIT US TREASURY 310', 1100.00], ['2026-11-11', 'DEBIT CARD WALMART 2231', -201.18]];
  const b = bal(open, rows);
  const html = page(`<h1>PNC Virtual Wallet Spend</h1><p>For the period 11/01/2026 to 11/30/2026</p>
${kv([['Beginning balance', money(open)], ['Ending balance', money(b[b.length - 1], '()')]])}
${table([{ h: 'Date', w: '10%' }, { h: 'Description', w: '46%' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(b[i], '()')]))}`);
  add({ id: 'c32-overdrawn-parens', kind: 'bank', html, rows, opening: open });
}

// 33 TD Canada style: Description | Withdrawals | Deposits | Date | Balance (documented: may lose rows, must be flagged)
{
  const open = 1450.00;
  const rows = [['2026-11-03', 'TIM HORTONS #2241', -4.35], ['2026-11-05', 'PAYROLL DEP', 1650.00], ['2026-11-10', 'BELL CANADA BPY', -95.40], ['2026-11-18', 'SEND E-TFR ***Qx2', -300.00]];
  const b = bal(open, rows);
  const MONU = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const td = s => { const { m, d } = D(s); return MONU[m - 1] + p2(d); };
  const html = page(`<h1>TD Canada Trust</h1><p>Statement Period: OCT31/26 - NOV30/26</p>
${table([{ h: 'Description', w: '44%' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Date', w: '10%' }, { h: 'Balance', r: 1 }], [['BALANCE FORWARD', '', '', 'OCT31', money(open)], ...rows.map((r, i) => [r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', td(r[0]), money(b[i])])])}`);
  add({ id: 'c33-td-date-after-amounts', kind: 'bank', html, rows, opening: open, documentedLimit: 'date column after amounts' });
}

// 34 Monzo/Starling style: unicode minus amounts, GBP headers, balance column
{
  const open = 412.09;
  const rows = [['2026-11-01', 'Pret A Manger', -4.75], ['2026-11-02', 'Transfer from Savings Pot', 100.00], ['2026-11-03', 'Uber Eats', -23.40], ['2026-11-05', 'Salary NHS England', 2240.18], ['2026-11-06', 'Rent Standing Order', -1100.00]];
  const b = bal(open, rows);
  const um = v => (v < 0 ? '\u2212' : '+') + money(Math.abs(v));
  const html = page(`<h1>Monzo Bank</h1><p>1 November 2026 - 30 November 2026<br>Sort code 04-00-04 Account number 12345678</p>
${kv([['Balance at start', '£' + money(open)], ['Balance at end', '£' + money(b[b.length - 1])]])}
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: '(GBP) Amount', r: 1 }, { h: '(GBP) Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'DD/MM/YYYY'), r[1], um(r[2]), money(b[i])]))}`);
  add({ id: 'c34-monzo-unicode-minus', kind: 'bank', html, rows, opening: open });
}

// 35 Card with foreign-currency detail lines under rows (FX amount printed in description area)
{
  const prev = 0.00;
  const rows = [['2026-11-04', 'HOTEL LUTETIA PARIS', -324.62], ['2026-11-05', 'SNCF INTERNET PARIS', -97.40], ['2026-11-06', 'FOREIGN TRANSACTION FEE', -12.66], ['2026-11-20', 'PAYMENT - THANK YOU', 200.00]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const fx = { 'HOTEL LUTETIA PARIS': 'EURO 300.00 X 1.082066667 (EXCHANGE RATE)', 'SNCF INTERNET PARIS': 'EURO 90.00 X 1.082222222 (EXCHANGE RATE)' };
  const html = page(`<h1>Travel Rewards Visa</h1><p>Statement Closing Date 11/28/2026</p>
<div class="box">${kv([['Previous Balance', '$0.00'], ['Payments and Credits', '-$200.00'], ['Purchases and Adjustments', '+$' + money(neg(rows))], ['New Balance', '$' + money(newb)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/23/2026']])}</div>
${table([{ h: 'Trans Date', w: '10%' }, { h: 'Post Date', w: '10%' }, { h: 'Description', w: '60%' }, { h: 'Amount', r: 1 }], rows.flatMap(r => [[dfmt(r[0], 'MM/DD'), dfmt(r[0], 'MM/DD'), r[1], money(-r[2])], ...(fx[r[1]] ? [['', '', fx[r[1]], '']] : [])]))}`);
  add({ id: 'c35-card-fx-detail-lines', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// 36 Card with legit duplicate charges, no balances; payment negative
{
  const prev = 60.00;
  const rows = [['2026-11-02', 'PAYMENT RECEIVED THANK YOU', 60.00], ['2026-11-03', 'MTA*NYCT PAYGO NEW YORK', -2.90], ['2026-11-03', 'MTA*NYCT PAYGO NEW YORK', -2.90], ['2026-11-03', 'MTA*NYCT PAYGO NEW YORK', -2.90], ['2026-11-08', 'DUANE READE #14108', -11.27]];
  const newb = Math.round((prev - sum(rows)) * 100) / 100;
  const html = page(`<h1>Freedom Unlimited</h1><p>Opening/Closing Date 10/29/26 - 11/28/26</p>
<div class="box">${kv([['Previous Balance', '$' + money(prev)], ['New Balance', '$' + money(newb)], ['Minimum Payment Due', '$19.97'], ['Payment Due Date', '12/25/26']])}</div>
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '68%' }, { h: 'Amount', r: 1 }], rows.map(r => [dfmt(r[0], 'MM/DD'), r[1], money(-r[2])]))}`);
  add({ id: 'c36-card-legit-duplicates', kind: 'card', printedChargeSign: 1, html, rows, opening: prev });
}

// 37 Personal line of credit (Canada) single amount column with running balance owed
{
  const open = 8200.00;
  const rows = [['2026-11-04', 'ADVANCE TO CHEQUING', 1500.00], ['2026-11-15', 'PAYMENT RECEIVED', -350.00], ['2026-11-30', 'INTEREST', 61.44]]; // + = owed more
  const b = bal(open, rows);
  const html = page(`<h1>Personal Line of Credit</h1><p>Statement period November 1, 2026 to November 30, 2026</p>
${kv([['Credit limit', '$15,000.00'], ['Minimum payment', '$350.00'], ['Previous balance', '$' + money(open)], ['New balance', '$' + money(b[2])]])}
${table([{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'Mon DD'), r[1], money(r[2]), money(b[i])]))}`);
  add({ id: 'c37-ca-loc-running-owed', kind: 'loan', html, rows: rows.map(r => [r[0], r[1], -r[2]]), opening: open });
}

// 38 Bank statement: no description header word ("Transaction" for description), "Debit Amount" / "Credit Amount", DD-Mon-YY dates (Indian ICICI-like)
{
  const open = 23410.55;
  const rows = [['2026-11-01', 'UPI/630512345678/PHONEPE/merchant', -350.00], ['2026-11-03', 'NEFT-ICIC0000104-ACME TECH-SAL', 85500.00], ['2026-11-08', 'BIL/ONL/001234/AIRTEL', -799.00], ['2026-11-19', 'ATM/CASH WDL/MUMBAI', -4000.00]];
  const b = bal(open, rows);
  const html = page(`<h1>ICICI Bank</h1><p>Statement period 01-Nov-2026 to 30-Nov-2026<br>IFSC ICIC0000104</p>
${kv([['Opening Balance', money(open, '-', '', true)], ['Closing Balance', money(b[b.length - 1], '-', '', true)]])}
${table([{ h: 'Value Date', w: '11%' }, { h: 'Transaction Date', w: '11%' }, { h: 'Transaction Remarks', w: '38%' }, { h: 'Withdrawal Amount (INR)', r: 1 }, { h: 'Deposit Amount (INR)', r: 1 }, { h: 'Balance (INR)', r: 1 }], rows.map((r, i) => [dfmt(r[0], 'DD-Mon-YY'), dfmt(r[0], 'DD-Mon-YY'), r[1], r[2] < 0 ? money(-r[2], '-', '', true) : '', r[2] > 0 ? money(r[2], '-', '', true) : '', money(b[i], '-', '', true)]))}`);
  add({ id: 'c38-icici-inr-headers', kind: 'bank', html, rows, opening: open });
}

// 39 Multi-page checking WITHOUT repeated headings, page 2 rows shifted right, no brought-forward line
{
  const open = 2000.00;
  const rows = [];
  for (let i = 0; i < 46; i++) rows.push([`2026-11-${p2(1 + Math.floor(i / 2))}`, `${i % 3 ? 'DEBIT CARD PURCHASE' : 'ACH CREDIT'} REF${7000 + i}`, i % 3 ? -(10 + i * 1.37) : 55 + i]);
  for (const r of rows) r[2] = Math.round(r[2] * 100) / 100;
  const b = bal(open, rows);
  const first = rows.slice(0, 30), second = rows.slice(30);
  const cols = [{ h: 'Date', w: '12%' }, { h: 'Description', w: '52%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }];
  const html = page(`<h1>Checking Statement</h1><p>Statement Period 11/01/2026 - 11/30/2026</p>${kv([['Beginning Balance', money(open)], ['Ending Balance', money(b[b.length - 1])]])}
${table(cols, first.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b[i])]))}<div class="pb"></div><div style="margin-left:40px">${table(cols, second.map((r, i) => [dfmt(r[0], 'MM/DD'), r[1], money(r[2]), money(b[i + 30])]), false)}</div>`);
  add({ id: 'c39-multipage-no-header-shifted', kind: 'bank', html, rows, opening: open });
}

// 40 Hand: missing row in the middle (statement printed it but the PDF item is absent) - must be flagged
{
  const open = 1000.00;
  const rows = [['2026-11-02', 'SHOP A', -10.00], ['2026-11-03', 'SHOP B', -20.00], ['2026-11-04', 'SHOP C', -30.00], ['2026-11-05', 'SALARY', 500.00]];
  const b = bal(open, rows);
  const L = [[760, [[40, 'Statement period 01/11/2026 to 30/11/2026  Sort code 11-22-33']]], [740, [[40, 'Opening balance'], R(300, money(open))]], [728, [[40, 'Closing balance'], R(300, money(b[3]))]], [700, [[40, 'Date'], [100, 'Description'], [430, 'Amount'], [500, 'Balance']]]];
  rows.forEach((r, i) => { if (i === 1) return; L.push([686 - i * 14, [[40, dfmt(r[0], 'DD/MM/YYYY')], [100, r[1]], R(465, money(r[2])), R(535, money(b[i]))]]); });
  add({ id: 'c40-hand-missing-row', kind: 'bank', pages: [{ items: items(L) }], rows, opening: open, expectMissing: true });
}

// 41 c17 variant: first brought-forward row undated (control for the c17 false alarm)
{
  const c17 = cases.find(c => c.id === 'c17-uk-bf-only-daily-bal');
  add({ id: 'c41-uk-bf-first-undated', kind: 'bank', html: c17.html.replace("['01 Nov 2026', 'BALANCE BROUGHT FORWARD'", "").replace(/<td class="" style="width:13%">01 Nov 2026<\/td><td class="" style="width:47%">BALANCE BROUGHT FORWARD/, '<td class="" style="width:13%"></td><td class="" style="width:47%">BALANCE BROUGHT FORWARD'), rows: c17.rows, opening: c17.opening });
}
// 42 UK business: Payments | Receipts | Balance headings (unrecognised column names) - must not be silent
{
  const open = 5400.00;
  const rows = [['2026-11-03', 'BACS ACME SUPPLIES', -1200.00], ['2026-11-06', 'CREDIT CLIENT 0042', 3600.00], ['2026-11-12', 'DD HMRC VAT', -2210.55]];
  const b = bal(open, rows);
  const html = page(`<h1>Business Current Account</h1><p>Statement period 1 November 2026 to 30 November 2026<br>Sort code 60-02-11</p>
${table([{ h: 'Date', w: '12%' }, { h: 'Details', w: '46%' }, { h: 'Payments', r: 1 }, { h: 'Receipts', r: 1 }, { h: 'Balance', r: 1 }], [['01 Nov', 'Balance brought forward', '', '', money(open)], ...rows.map((r, i) => [dfmt(r[0], 'DD Mon'), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(b[i])])])}`);
  add({ id: 'c42-uk-payments-receipts-headers', kind: 'bank', html, rows, opening: open });
}
