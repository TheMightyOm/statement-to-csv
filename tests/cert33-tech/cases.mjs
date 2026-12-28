// cert33 synthetic statements. Each case returns { name, html | items, rows: [{iso, amt}], card }.
// amt is in the convention the user wants: money in (or a card payment) positive, money out (or a card charge) negative.
import { money as M, fmtD, table, rowsOnly, page } from './lib.mjs';

const R = (iso, desc, amt) => ({ iso, desc, amt });
const bal = (open, rows) => { let b = open; return rows.map(r => (b = Math.round((b + r.amt) * 100) / 100)); };
const sum = rows => Math.round(rows.reduce((a, r) => a + r.amt, 0) * 100) / 100;

export const cases = [];
const add = c => cases.push(c);

// ---- C01 US checking, debit-card wording, Debit|Credit|Balance, two pages, repeated header + brought-forward line
{
  const rows = [
    R('2026-11-02', 'VISA DEBIT CARD PURCHASE 4417 STARBUCKS #1182 SEATTLE WA', -6.45),
    R('2026-11-03', 'DIRECT DEPOSIT ACME CORP PAYROLL', 2310.55),
    R('2026-11-04', 'VISA DEBIT CARD PURCHASE 4417 SAFEWAY #0421', -84.12),
    R('2026-11-05', 'ONLINE TRANSFER TO SAVINGS XXXX9921', -500.00),
    R('2026-11-07', 'ATM WITHDRAWAL 1200 PINE ST', -100.00),
    R('2026-11-09', 'ZELLE FROM J SMITH', 45.00),
    R('2026-11-10', 'CHECK 1042', -1200.00),
    R('2026-11-12', 'VISA DEBIT CARD PURCHASE 4417 SHELL OIL 5741', -52.30),
    R('2026-11-14', 'PUGET SOUND ENERGY AUTOPAY', -131.77),
    R('2026-11-15', 'VISA DEBIT CARD REFUND 4417 AMAZON MKTPL', 23.99),
    R('2026-11-17', 'DIRECT DEPOSIT ACME CORP PAYROLL', 2310.55),
    R('2026-11-18', 'VISA DEBIT CARD PURCHASE 4417 COSTCO WHSE #0012', -212.48),
    R('2026-11-20', 'CHASE CREDIT CRD AUTOPAY', -640.00),
    R('2026-11-23', 'VERIZON WIRELESS PAYMENT', -95.20),
    R('2026-11-25', 'VISA DEBIT CARD PURCHASE 4417 TRADER JOES', -61.04),
    R('2026-11-28', 'MONTHLY MAINTENANCE FEE', -12.00),
  ];
  const open = 1842.31, b = bal(open, rows), close = b[b.length - 1];
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 300 }, { name: 'Debits', w: 80, r: 1 }, { name: 'Credits', w: 80, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const tr = (r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(b[i])];
  const p1 = rows.slice(0, 9).map((r, i) => tr(r, i)), p2 = rows.slice(9).map((r, i) => tr(r, i + 9));
  const html = page('C01', `<h1>Cascade Federal Bank</h1><p>Everyday Checking Account  Account number: XXXXXX4417</p>
<p>Statement Period: 11/01/2026 - 11/30/2026</p><p>Your Visa Debit Card is linked to this account. Report a lost debit card at 1-800-555-0100.</p>
<table class="sum" style="width:50%"><tr><td>Beginning Balance</td><td class="r">$${M(open)}</td></tr><tr><td>Deposits and Credits</td><td class="r">$${M(rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0))}</td></tr><tr><td>Withdrawals and Debits</td><td class="r">$${M(-rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0))}</td></tr><tr><td>Ending Balance</td><td class="r">$${M(close)}</td></tr></table>
<h2>Transaction Detail</h2>${table(cols, p1)}<p>Continued on next page</p>
<div class="pb"></div><p>Cascade Federal Bank  Everyday Checking  XXXXXX4417  Page 2 of 2</p>${table(cols, [['', 'Balance brought forward', '', '', M(b[8])], ...p2])}
<p>Member FDIC. Equal Housing Lender.</p>`);
  add({ name: 'C01-us-checking-debitcard-2pages-bf', html, rows, card: false });
}

// ---- C02 US card: signed amount column, horizontal-ish summary, interest table, return row
{
  const rows = [
    R('2026-11-03', 'AUTOMATIC PAYMENT - THANK YOU', 1245.67),
    R('2026-11-04', 'AMAZON.COM*2K4LP1 AMZN.COM/BILL WA', -64.18),
    R('2026-11-06', 'WHOLEFDS SEA 10213 SEATTLE WA', -112.40),
    R('2026-11-09', 'UBER *TRIP HELP.UBER.COM CA', -23.75),
    R('2026-11-11', 'NETFLIX.COM LOS GATOS CA', -15.49),
    R('2026-11-15', 'RETURN AMAZON.COM AMZN.COM/BILL', 24.99),
    R('2026-11-18', 'DELTA AIR 0062341234 ATLANTA GA', -386.20),
    R('2026-11-21', 'SHELL OIL 57444 SEATTLE WA', -48.11),
    R('2026-11-24', 'TARGET 00012345 SEATTLE WA', -77.03),
    R('2026-11-27', 'SPOTIFY USA', -11.99),
  ];
  const open = 1245.67, close = Math.round((open - sum(rows)) * 100) / 100;
  const pays = rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0), purch = -rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0);
  const cols = [{ name: 'Date of Transaction', w: 90 }, { name: 'Merchant Name or Transaction Description', w: 330 }, { name: '$ Amount', w: 90, r: 1 }];
  const html = page('C02', `<h1>Summit Rewards Visa Signature</h1><p>Opening/Closing Date 10/28/2026 - 11/27/2026</p>
<table class="sum" style="width:55%"><tr><td>ACCOUNT SUMMARY</td><td></td></tr><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>Payment, Credits</td><td class="r">-$${M(pays)}</td></tr><tr><td>Purchases</td><td class="r">+$${M(purch)}</td></tr><tr><td>Cash Advances</td><td class="r">$0.00</td></tr><tr><td>Fees Charged</td><td class="r">$0.00</td></tr><tr><td>Interest Charged</td><td class="r">$0.00</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Credit Limit</td><td class="r">$8,000.00</td></tr><tr><td>Available Credit</td><td class="r">$${M(8000 - close)}</td></tr></table>
<div class="box"><p>Payment Due Date: 12/22/26</p><p>Minimum Payment Due: $35.00</p></div>
<h2>ACCOUNT ACTIVITY</h2>${table(cols, rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt > 0 ? '-' : '') + M(r.amt)]))}
<h2>INTEREST CHARGES</h2>${table([{ name: 'Balance Type', w: 160 }, { name: 'Annual Percentage Rate (APR)', w: 140, r: 1 }, { name: 'Balance Subject to Interest Rate', w: 140, r: 1 }, { name: 'Interest Charge', w: 90, r: 1 }], [['Purchases', '22.49%(v)(d)', '$0.00', '$0.00'], ['Cash Advances', '28.49%(v)(d)', '$0.00', '$0.00']])}
<p>2026 Totals Year-to-Date</p><p>Total fees charged in 2026 $0.00</p><p>Total interest charged in 2026 $14.22</p>`);
  add({ name: 'C02-us-card-signed-interest-table', html, rows, card: true });
}

// ---- C03 store card, all positive, horizontal payment summary (labels line, amounts line), no refunds
{
  const rows = [
    R('2026-10-30', 'PAYMENT - THANK YOU', 220.00),
    R('2026-11-02', 'HOMESTEAD HARDWARE #221 PORTLAND OR', -84.33),
    R('2026-11-09', 'HOMESTEAD HARDWARE #221 PORTLAND OR', -19.98),
    R('2026-11-16', 'HOMESTEAD.COM ONLINE ORDER 55821', -142.10),
    R('2026-11-20', 'HOMESTEAD HARDWARE #108 SALEM OR', -36.47),
  ];
  const open = 220.00, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C03', `<h1>Homestead Hardware Credit Card</h1><p>Statement Closing Date November 24, 2026</p><p>Billing Period: October 25, 2026 - November 24, 2026</p>
<table class="sum"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Purchases</td><td>Fees</td><td>Interest Charged</td><td>New Balance</td></tr>
<tr><td>$${M(open)}</td><td>-$220.00</td><td>-$0.00</td><td>+$${M(282.88)}</td><td>+$0.00</td><td>+$0.00</td><td>=$${M(close)}</td></tr></table>
<table class="sum" style="width:60%"><tr><td>Minimum Payment Due</td><td>$29.00</td></tr><tr><td>Payment Due Date</td><td>12/19/2026</td></tr><tr><td>Credit Limit</td><td>$2,500.00</td></tr></table>
<h2>Transactions</h2>${table([{ name: 'Trans Date', w: 70 }, { name: 'Post Date', w: 70 }, { name: 'Reference Number', w: 120 }, { name: 'Description', w: 250 }, { name: 'Amount', w: 80, r: 1 }], rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), fmtD(r.iso, 'MM/DD'), '5543' + (1000 + i), r.desc, M(r.amt)]))}
<p>Total Transactions This Period $502.88</p>`);
  add({ name: 'C03-store-card-all-positive-horizontal-summary', html, rows, card: true });
}

// ---- C04 store card, all positive, with a RETURN row (documented limit: must be flagged, never green)
{
  const rows = [
    R('2026-10-30', 'PAYMENT RECEIVED - THANK YOU', 150.00),
    R('2026-11-03', 'BELLWOOD DEPT STORE #14 BOISE ID', -129.99),
    R('2026-11-10', 'RETURN BELLWOOD DEPT STORE #14', 40.00),
    R('2026-11-15', 'BELLWOOD.COM ORDER 228411', -58.20),
  ];
  const open = 150.00, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C04', `<h1>Bellwood Store Card</h1><p>Statement Closing Date: 11/24/2026</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Payment Due Date</td><td class="r">12/19/2026</td></tr></table>
<h2>Transaction Detail</h2>${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, M(r.amt)]))}`);
  add({ name: 'C04-store-card-all-positive-with-return', html, rows, card: true });
}

// ---- C05 corporate card, two cardholders, per-card subtotals, credits with minus
{
  const a = [R('2026-11-03', 'HILTON GARDEN INN CHICAGO IL', -412.88), R('2026-11-04', 'UNITED AIRLINES 0162 HOUSTON TX', -689.40), R('2026-11-12', 'HILTON GARDEN INN CREDIT ADJ', 62.10)];
  const b = [R('2026-11-06', 'STAPLES 00123 DALLAS TX', -88.15), R('2026-11-19', 'ZOOM.US 888-799-9666 CA', -149.90), R('2026-11-22', 'FEDEX 77841234 MEMPHIS TN', -36.42)];
  const pay = [R('2026-11-08', 'PAYMENT RECEIVED THANK YOU', 2410.77)];
  const rows = [...pay, ...a, ...b];
  const open = 2410.77, close = Math.round((open - sum(rows)) * 100) / 100;
  const cols = [{ name: 'Trans Date', w: 70 }, { name: 'Post Date', w: 70 }, { name: 'Description', w: 300 }, { name: 'Amount', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'MM/DD'), fmtD(r.iso, 'MM/DD'), r.desc, (r.amt > 0 ? '-' : '') + M(r.amt)];
  const html = page('C05', `<h1>Northline Corporate Card Program</h1><p>Company: Brightpath Consulting LLC</p><p>Statement Period 10/26/2026 to 11/25/2026</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Payment Due Date</td><td class="r">12/20/2026</td></tr><tr><td>Minimum Payment Due</td><td class="r">$${M(close)}</td></tr></table>
<h2>Company Account Activity</h2>${table(cols, pay.map(tr))}
<h2>MARIA LOPEZ  Card ending 3011</h2>${table(cols, a.map(tr))}<p>Total for card ending 3011  $${M(-sum(a))}</p>
<h2>DAVID CHEN  Card ending 3029</h2>${table(cols, b.map(tr))}<p>Total for card ending 3029  $${M(-sum(b))}</p>`);
  add({ name: 'C05-corporate-card-two-cardholders', html, rows, card: true });
}

// ---- C06 secured rewards card, payments marked CR, rewards box with $ amounts
{
  const rows = [
    R('2026-11-05', 'PAYMENT RECEIVED ONLINE', 180.00),
    R('2026-11-06', 'KROGER #612 COLUMBUS OH', -54.21),
    R('2026-11-12', 'SPEEDWAY 0841 COLUMBUS OH', -31.07),
    R('2026-11-18', 'CHIPOTLE 2231 COLUMBUS OH', -14.85),
    R('2026-11-23', 'AT&T WIRELESS 800-331-0500', -72.30),
  ];
  const open = 196.40, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C06', `<h1>Keystone Secured Mastercard</h1><p>Statement period: Oct 28, 2026 - Nov 27, 2026</p>
<table class="sum" style="width:60%"><tr><td>Previous balance</td><td class="r">$${M(open)}</td></tr><tr><td>New balance</td><td class="r">$${M(close)}</td></tr><tr><td>Minimum payment due</td><td class="r">$25.00</td></tr><tr><td>Payment due date</td><td class="r">12/22/2026</td></tr><tr><td>Security deposit on file</td><td class="r">$300.00</td></tr><tr><td>Credit limit</td><td class="r">$300.00</td></tr></table>
<div class="box"><p>Cash back rewards</p><p>Cash back earned this period $1.73</p><p>Cash back balance $18.40</p></div>
<h2>Transactions</h2>${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, M(r.amt) + (r.amt > 0 ? ' CR' : '')]))}`);
  add({ name: 'C06-secured-rewards-card-CR-payments', html, rows, card: true });
}

// ---- C07 UK current account, Paid out | Paid in | Balance, page 2 without headings, carried/brought forward
{
  const rows = [
    R('2026-11-02', 'TESCO STORES 3021', -42.18), R('2026-11-03', 'SALARY BRIGHTWORKS LTD', 2150.00), R('2026-11-04', 'DD THAMES WATER', -38.50),
    R('2026-11-05', 'SO RENT J PATEL', -950.00), R('2026-11-08', 'CONTACTLESS PRET A MANGER', -6.85), R('2026-11-10', 'FASTER PAYMENT FROM A JONES', 60.00),
    R('2026-11-13', 'DD COUNCIL TAX', -142.00), R('2026-11-16', 'CARD PAYMENT SAINSBURYS', -71.33), R('2026-11-19', 'ATM WITHDRAWAL LLOYDS', -50.00),
    R('2026-11-22', 'DD BRITISH GAS', -64.20), R('2026-11-25', 'CARD PAYMENT AMAZON UK', -23.99), R('2026-11-27', 'INTEREST PAID', 0.42),
  ];
  const open = 812.44, b = bal(open, rows), close = b[b.length - 1];
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 280 }, { name: 'Paid out', w: 80, r: 1 }, { name: 'Paid in', w: 80, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const tr = (r, i) => [fmtD(r.iso, 'DD Mon'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(b[i])];
  const html = page('C07', `<h1>Albion Bank plc</h1><p>Current Account  Sort code 20-45-77  Account 41558821</p><p>Statement period 1 November 2026 to 30 November 2026</p>
<table class="sum" style="width:55%"><tr><td>Balance on 1 November</td><td class="r">£${M(open)}</td></tr><tr><td>Money in</td><td class="r">£${M(rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0))}</td></tr><tr><td>Money out</td><td class="r">£${M(-rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0))}</td></tr><tr><td>Balance on 30 November</td><td class="r">£${M(close)}</td></tr></table>
${table(cols, [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', M(open)], ...rows.slice(0, 6).map((r, i) => tr(r, i)), ['', 'BALANCE CARRIED FORWARD', '', '', M(b[5])]])}
<div class="pb"></div><p>Albion Bank plc  Page 2</p>${rowsOnly(cols, [['', 'BALANCE BROUGHT FORWARD', '', '', M(b[5])], ...rows.slice(6).map((r, i) => tr(r, i + 6)), ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', M(close)]])}`);
  add({ name: 'C07-uk-current-2pages-no-repeat-header', html, rows, card: false });
}

// ---- C08 Canadian chequing, in-table opening/closing rows, Mon DD dates
{
  const rows = [
    R('2026-11-03', 'PAYROLL DEP NORTHERN HYDRO', 1880.25), R('2026-11-04', 'INTERAC E-TRF SENT', -200.00), R('2026-11-06', 'PRE-AUTH ROGERS', -98.31),
    R('2026-11-09', 'POS PURCHASE LOBLAWS #1102', -133.47), R('2026-11-12', 'CHQ#00217', -1450.00), R('2026-11-17', 'PAYROLL DEP NORTHERN HYDRO', 1880.25),
    R('2026-11-20', 'ONLINE BILL PMT VISA', -705.12), R('2026-11-26', 'MONTHLY ACCOUNT FEE', -16.95),
  ];
  const open = 932.10, b = bal(open, rows), close = b[b.length - 1];
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 260 }, { name: 'Cheques &amp; Debits', w: 100, r: 1 }, { name: 'Deposits &amp; Credits', w: 100, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const html = page('C08', `<h1>Maple Trust</h1><p>Chequing Account  Transit 01234  Account 5567812</p><p>Statement period: November 1, 2026 to November 30, 2026</p>
${table(cols, [['Nov 01', 'Opening Balance', '', '', M(open)], ...rows.map((r, i) => [fmtD(r.iso, 'Mon DD'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(b[i])]), ['Nov 30', 'Closing Balance', '', '', M(close)]])}`);
  add({ name: 'C08-ca-chequing-in-table-open-close', html, rows, card: false });
}

// ---- C09 Australian, CR/DR balances, goes overdrawn, DD/MM/YYYY
{
  const rows = [
    R('2026-11-03', 'EFTPOS WOOLWORTHS 1234 SYDNEY', -88.40), R('2026-11-05', 'DIRECT CREDIT SALARY HARBOUR PTY LTD', 1450.00), R('2026-11-06', 'BPAY ORIGIN ENERGY', -212.55),
    R('2026-11-13', 'TRANSFER TO 062-000 12345678', -1600.00), R('2026-11-14', 'VISA DEBIT PURCHASE COLES 0441', -61.20), R('2026-11-18', 'OSKO PAYMENT FROM K NGUYEN', 120.00),
    R('2026-11-21', 'DISHONOUR FEE', -15.00), R('2026-11-25', 'DIRECT CREDIT SALARY HARBOUR PTY LTD', 1450.00),
  ];
  const open = 310.15, b = bal(open, rows), close = b[b.length - 1];
  const fb = v => M(v) + (v < 0 ? ' DR' : ' CR');
  const cols = [{ name: 'Date', w: 75 }, { name: 'Transaction', w: 270 }, { name: 'Debit', w: 80, r: 1 }, { name: 'Credit', w: 80, r: 1 }, { name: 'Balance', w: 95, r: 1 }];
  const html = page('C09', `<h1>Southern Cross Bank</h1><p>Everyday Account  BSB 062-111  Account 1029 3847</p><p>Statement period 01/11/2026 to 30/11/2026</p>
${table(cols, [['01/11/2026', 'OPENING BALANCE', '', '', fb(open)], ...rows.map((r, i) => [fmtD(r.iso, 'DD/MM/YYYY'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', fb(b[i])]), ['30/11/2026', 'CLOSING BALANCE', '', '', fb(close)]])}`);
  add({ name: 'C09-au-cr-dr-balances-overdrawn', html, rows, card: false });
}

// ---- C10 Indian HDFC-style, value date, ref column, lakh commas, horizontal summary at the end
{
  const rows = [
    R('2026-11-02', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-6123', -412.00), R('2026-11-03', 'NEFT CR-ACME SOFTWARE PVT LTD-SALARY NOV', 185400.00), R('2026-11-05', 'ACH D- HDFC LIFE INS-PRM8812', -12500.00),
    R('2026-11-07', 'ATW-512967XXXXXX1234-S1ANBG08-BANGALORE', -10000.00), R('2026-11-11', 'UPI-AMAZON PAY-AMAZONUPI@APL-UTIB0000100', -2349.00), R('2026-11-16', 'IMPS-P2A-RAHUL K-SBIN0001234', 5000.00),
    R('2026-11-21', 'POS 512967XXXXXX1234 BIG BAZAAR', -3215.60), R('2026-11-28', 'CREDIT INTEREST CAPITALISED', 312.00),
  ];
  const open = 123456.78, b = bal(open, rows), close = b[b.length - 1];
  const L = v => M(v, { lakh: true });
  const cols = [{ name: 'Date', w: 55 }, { name: 'Narration', w: 210 }, { name: 'Chq./Ref.No.', w: 90 }, { name: 'Value Dt', w: 55 }, { name: 'Withdrawal Amt.', w: 75, r: 1 }, { name: 'Deposit Amt.', w: 75, r: 1 }, { name: 'Closing Balance', w: 85, r: 1 }];
  const dr = rows.filter(r => r.amt < 0), cr = rows.filter(r => r.amt > 0);
  const html = page('C10', `<h1>HDFC BANK LIMITED</h1><p>Account Branch: KORAMANGALA  IFSC: HDFC0000053</p><p>Statement From : 01/11/2026 To : 30/11/2026</p>
${table(cols, rows.map((r, i) => [fmtD(r.iso, 'DD/MM/YY'), r.desc, '0000' + (612340 + i * 7), fmtD(r.iso, 'DD/MM/YY'), r.amt < 0 ? L(r.amt) : '', r.amt > 0 ? L(r.amt) : '', L(b[i])]))}
<h2>STATEMENT SUMMARY :-</h2><table class="sum"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${L(open)}</td><td>${dr.length}</td><td>${cr.length}</td><td>${L(-sum(dr))}</td><td>${L(sum(cr))}</td><td>${L(close)}</td></tr></table>`);
  add({ name: 'C10-in-hdfc-lakh-valuedate', html, rows, card: false });
}

// ---- C11 combined checking + savings with an internal transfer (documented: merged, usually Check needed)
{
  const ch = [R('2026-11-03', 'PAYROLL DEPOSIT', 1900.00), R('2026-11-05', 'TRANSFER TO SAVINGS 8812', -400.00), R('2026-11-09', 'DEBIT CARD PURCHASE MEIJER', -76.55), R('2026-11-20', 'ELECTRIC CO AUTOPAY', -88.10)];
  const sv = [R('2026-11-05', 'TRANSFER FROM CHECKING 4410', 400.00), R('2026-11-30', 'INTEREST PAID', 1.12)];
  const o1 = 1250.00, b1 = bal(o1, ch), o2 = 5300.00, b2 = bal(o2, sv);
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 280 }, { name: 'Withdrawals', w: 90, r: 1 }, { name: 'Deposits', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const tr = b => (r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(b[i])];
  const html = page('C11', `<h1>Lakeshore Credit Union</h1><p>Statement period 11/01/2026 through 11/30/2026</p>
<h2>Share Draft Checking 4410</h2><p>Beginning balance $${M(o1)}   Ending balance $${M(b1[b1.length - 1])}</p>${table(cols, ch.map(tr(b1)))}
<h2>Regular Share Savings 8812</h2><p>Beginning balance $${M(o2)}   Ending balance $${M(b2[b2.length - 1])}</p>${table(cols, sv.map(tr(b2)))}`);
  add({ name: 'C11-combined-checking-savings-transfer', html, rows: [...ch, ...sv], card: false });
}

// ---- C12 bank with signed amount + balance, overdraft, Reg DD fee summary box
{
  const rows = [
    R('2026-11-02', 'POS DEBIT WALMART #2231', -143.20), R('2026-11-04', 'ACH DEBIT GEICO INS', -118.40), R('2026-11-05', 'OVERDRAFT FEE', -35.00),
    R('2026-11-07', 'MOBILE DEPOSIT', 400.00), R('2026-11-12', 'POS DEBIT KROGER #551', -66.80), R('2026-11-19', 'ACH CREDIT SSA TREAS 310', 1210.00), R('2026-11-24', 'CHECK #318', -600.00),
  ];
  const open = 215.30, b = bal(open, rows), close = b[b.length - 1];
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 300 }, { name: 'Amount', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const html = page('C12', `<h1>Prairie National Bank</h1><p>Basic Checking  Account ending 0091</p><p>Statement Period: November 1, 2026 through November 30, 2026</p>
<p>Beginning Balance $${M(open)}</p><p>Ending Balance $${M(close)}</p>
${table(cols, rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt), (b[i] < 0 ? '-' : '') + M(b[i])]))}
<h2>Overdraft and Returned Item Fees</h2>${table([{ name: '', w: 220 }, { name: 'Total for this period', w: 120, r: 1 }, { name: 'Total year-to-date', w: 120, r: 1 }], [['Total Overdraft Fees', '$35.00', '$105.00'], ['Total Returned Item Fees', '$0.00', '$34.00']])}`);
  add({ name: 'C12-bank-overdraft-regdd-fee-box', html, rows, card: false });
}

// ---- C13 credit union savings with dividend + interest summary table
{
  const rows = [R('2026-11-01', 'DEPOSIT SHARED BRANCH', 250.00), R('2026-11-14', 'WITHDRAWAL TRANSFER TO SHARE DRAFT', -300.00), R('2026-11-28', 'ONLINE TRANSFER FROM CHECKING', 125.00), R('2026-11-30', 'DIVIDEND EARNED', 3.41)];
  const open = 8220.00, b = bal(open, rows), close = b[b.length - 1];
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 280 }, { name: 'Withdrawals', w: 90, r: 1 }, { name: 'Deposits', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const html = page('C13', `<h1>Riverbend Federal Credit Union</h1><p>Regular Share Savings  Suffix 00</p><p>Statement Period 11/01/2026 - 11/30/2026</p>
${table(cols, [['11/01', 'Previous Balance', '', '', M(open)], ...rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(b[i])]), ['11/30', 'Ending Balance', '', '', M(close)]])}
<h2>Dividend Summary</h2><table class="sum" style="width:60%"><tr><td>Dividends paid this period</td><td class="r">$3.41</td></tr><tr><td>Dividends paid year to date</td><td class="r">$38.77</td></tr><tr><td>Annual Percentage Yield Earned</td><td class="r">0.50%</td></tr></table>`);
  add({ name: 'C13-cu-savings-dividend-summary', html, rows, card: false });
}

// ---- C14 bank with pending section after posted rows (same columns, no balance)
{
  const rows = [R('2026-11-03', 'PAYROLL ACME', 1500.00), R('2026-11-08', 'DEBIT CARD PURCHASE ALDI', -45.66), R('2026-11-15', 'RENT PAYMENT ZELLE', -1100.00), R('2026-11-22', 'DEBIT CARD PURCHASE CVS', -18.27)];
  const open = 640.00, close = Math.round((open + sum(rows)) * 100) / 100;
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }];
  const html = page('C14', `<h1>Greenleaf Online Bank</h1><p>Checking Account ending 2231</p><p>Statement period 11/01/2026 to 11/30/2026</p>
<p>Opening balance $${M(open)}</p><p>Closing balance $${M(close)}</p>
<h2>Posted Transactions</h2>${table(cols, rows.map(r => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt)]))}
<h2>Pending Transactions</h2><p>These have not posted yet and are not included in your balance.</p>${table(cols, [['11/29/2026', 'DEBIT CARD PURCHASE SHELL', '-40.00'], ['11/30/2026', 'DEBIT CARD PURCHASE TARGET', '-62.15']])}`);
  add({ name: 'C14-bank-pending-section', html, rows, card: false });
}

// ---- C15 card with pending section and a late fee + interest line without a date
{
  const rows = [R('2026-11-04', 'ONLINE PAYMENT THANK YOU', 300.00), R('2026-11-06', 'COSTCO WHSE #0441', -188.21), R('2026-11-15', 'LATE FEE', -29.00), R('2026-11-19', 'CVS/PHARMACY #0998', -22.48), R('2026-11-26', 'INTEREST CHARGE ON PURCHASES', -18.03)];
  const open = 1204.66, close = Math.round((open - sum(rows)) * 100) / 100;
  const cols = [{ name: 'Date', w: 70 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }];
  const html = page('C15', `<h1>Bayview Bank Platinum Card</h1><p>Billing cycle: 10/27/2026 - 11/26/2026</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$62.00</td></tr><tr><td>Payment Due Date</td><td class="r">12/21/2026</td></tr></table>
<h2>Transactions</h2>${table(cols, rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt > 0 ? '-' : '') + M(r.amt)]))}
<h2>Pending Transactions (not yet posted)</h2>${table(cols, [['11/26', 'AMAZON MKTPLACE PMTS', '45.99'], ['11/26', 'STARBUCKS #2231', '6.75']])}`);
  add({ name: 'C15-card-pending-latefee', html, rows, card: true });
}

// ---- C16 HELOC: Advances | Payments | Balance (amber by design)
{
  const rows = [R('2026-11-02', 'ADVANCE - ONLINE TRANSFER', -5000.00), R('2026-11-15', 'PAYMENT - THANK YOU', 412.50), R('2026-11-30', 'INTEREST CHARGE', -188.40)];
  const owe = 42000.00; let b = owe; const bb = rows.map(r => (b = Math.round((b - r.amt) * 100) / 100));
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 260 }, { name: 'Advances', w: 90, r: 1 }, { name: 'Payments', w: 90, r: 1 }, { name: 'Balance', w: 100, r: 1 }];
  const html = page('C16', `<h1>Home Equity Line of Credit</h1><p>Statement period 11/01/2026 - 11/30/2026</p><p>Credit limit $100,000.00</p><p>Minimum payment due $455.00  Payment due date 12/25/2026</p>
${table(cols, [['11/01', 'Previous Balance', '', '', M(owe)], ...rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', M(bb[i])])])}`);
  add({ name: 'C16-heloc-advances-payments', html, rows, card: false, liability: true });
}

// ---- C17 checking statement that also prints a linked credit card box (no running balance)
{
  const rows = [R('2026-11-03', 'DEPOSIT PAYROLL', 2600.00), R('2026-11-05', 'PURCHASE WHOLE FOODS', -97.12), R('2026-11-10', 'PAYMENT TO PLATINUM VISA 4455', -612.40), R('2026-11-18', 'PURCHASE HOME DEPOT', -54.88), R('2026-11-25', 'TRANSFER FROM SAVINGS', 300.00)];
  const open = 1450.00, close = Math.round((open + sum(rows)) * 100) / 100;
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }];
  const html = page('C17', `<h1>Unity Bank</h1><p>Premier Checking  Account ending 7730</p><p>Statement period November 1, 2026 to November 30, 2026</p>
<p>Beginning balance $${M(open)}</p><p>Ending balance $${M(close)}</p>
<div class="box"><p>Your linked Platinum Visa credit card ending 4455</p><p>Statement balance $612.40</p><p>Minimum payment due $25.00</p><p>Payment due date 12/15/2026</p></div>
${table(cols, rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt)]))}`);
  add({ name: 'C17-checking-with-linked-card-box', html, rows, card: false, judgeCardAnswersOnBank: true });
}

// ---- C18 BofA-style sections, positive amounts, checks section, section continues on page 2
{
  const dep = [R('2026-11-03', 'ACME CORP DES:PAYROLL ID:4411', 2045.18), R('2026-11-17', 'ACME CORP DES:PAYROLL ID:4411', 2045.18), R('2026-11-20', 'Online Banking transfer from SAV 8821', 250.00)];
  const wd = [R('2026-11-02', 'CHECKCARD 1101 WALGREENS #3381', -12.47), R('2026-11-04', 'CHECKCARD 1103 SHELL OIL 5744', -44.10), R('2026-11-06', 'PGE DES:WEB ONLINE ID:XXXXX1123', -121.66), R('2026-11-09', 'CHECKCARD 1108 SAFEWAY #1771', -96.04),
    R('2026-11-12', 'Zelle payment to ALEX R Conf# 7Y1XQ', -80.00), R('2026-11-15', 'CHECKCARD 1114 HOME DEPOT 4721', -63.29), R('2026-11-21', 'COMCAST DES:CABLE ID:8823', -89.99), R('2026-11-26', 'CHECKCARD 1125 COSTCO WHSE 0115', -174.32)];
  const chk = [R('2026-11-10', 'Check 2211', -1800.00), R('2026-11-24', 'Check 2212', -45.00)];
  const fee = [R('2026-11-30', 'Monthly Maintenance Fee', -12.00)];
  const all = [...dep, ...wd, ...chk, ...fee];
  const open = 1530.62, close = Math.round((open + sum(all)) * 100) / 100;
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 360 }, { name: 'Amount', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'MM/DD/YY'), r.desc, M(r.amt)];
  const html = page('C18', `<h1>Your Adv Plus Banking</h1><p>for November 1, 2026 to November 30, 2026</p>
<table class="sum" style="width:60%"><tr><td>Beginning balance on November 1, 2026</td><td class="r">$${M(open)}</td></tr><tr><td>Deposits and other additions</td><td class="r">${M(sum(dep))}</td></tr><tr><td>Withdrawals and other subtractions</td><td class="r">-${M(-sum(wd))}</td></tr><tr><td>Checks</td><td class="r">-${M(-sum(chk))}</td></tr><tr><td>Service fees</td><td class="r">-${M(-sum(fee))}</td></tr><tr><td>Ending balance on November 30, 2026</td><td class="r">$${M(close)}</td></tr></table>
<h2>Deposits and other additions</h2>${table(cols, dep.map(tr))}<p>Total deposits and other additions $${M(sum(dep))}</p>
<h2>Withdrawals and other subtractions</h2>${table(cols, wd.slice(0, 5).map(tr))}
<div class="pb"></div><p>Page 2 of 2</p><h2>Withdrawals and other subtractions - continued</h2>${table(cols, wd.slice(5).map(tr))}<p>Total withdrawals and other subtractions -$${M(-sum(wd))}</p>
<h2>Checks</h2>${table([{ name: 'Date', w: 60 }, { name: 'Check #', w: 80 }, { name: 'Amount', w: 90, r: 1 }], chk.map(r => [fmtD(r.iso, 'MM/DD/YY'), r.desc.replace('Check ', ''), M(r.amt)]))}<p>Total checks -$${M(-sum(chk))}</p>
<h2>Service fees</h2>${table(cols, fee.map(tr))}<p>Total service fees -$${M(-sum(fee))}</p>`);
  // the parser keeps table order: deposits, withdrawals, checks, fees
  add({ name: 'C18-bofa-sections-positive-2pages', html, rows: all, card: false });
}

// ---- C19 transfers sections (Transfers In / Transfers Out / Other Debits), positive amounts, no balance column
{
  const tin = [R('2026-11-04', 'From Brokerage ****2231', 3000.00), R('2026-11-19', 'From Savings ****0091', 750.00)];
  const tout = [R('2026-11-06', 'To Savings ****0091', 1000.00 * -1), R('2026-11-27', 'To Joint Checking ****7712', -420.00)];
  const oth = [R('2026-11-11', 'Wire Transfer Fee', -25.00), R('2026-11-13', 'Outgoing Wire J HARRIS', -2500.00)];
  const all = [...tin, ...tout, ...oth];
  const open = 980.40, close = Math.round((open + sum(all)) * 100) / 100;
  const cols = [{ name: 'Date', w: 70 }, { name: 'Description', w: 340 }, { name: 'Amount', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'Mon DD'), r.desc, M(r.amt)];
  const html = page('C19', `<h1>Meridian Private Bank</h1><p>Money Market Checking ****5520</p><p>Statement Period: Nov 1, 2026 - Nov 30, 2026</p>
<p>Opening Balance $${M(open)}</p><p>Closing Balance $${M(close)}</p>
<h2>Transfers In</h2>${table(cols, tin.map(tr))}<h2>Transfers Out</h2>${table(cols, tout.map(tr))}<h2>Other Debits</h2>${table(cols, oth.map(tr))}`);
  add({ name: 'C19-transfers-in-out-sections', html, rows: all, card: false });
}

// ---- C20 newest-first, signed amount, running balance, full dates
{
  const asc = [R('2026-11-02', 'Card purchase GROCERY OUTLET', -54.10), R('2026-11-05', 'Direct deposit EMPLOYER INC', 1625.00), R('2026-11-09', 'Bill payment XFINITY', -79.99), R('2026-11-14', 'Card purchase LYFT RIDE', -18.40), R('2026-11-20', 'Transfer to Savings', -300.00), R('2026-11-27', 'Interest earned', 0.31)];
  const open = 402.77, b = bal(open, asc);
  const desc = asc.map((r, i) => ({ r, b: b[i] })).reverse();
  const cols = [{ name: 'Date', w: 80 }, { name: 'Description', w: 300 }, { name: 'Amount', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const html = page('C20', `<h1>Nimbus Digital Bank</h1><p>Spending Account ****8841</p><p>Statement period 11/01/2026 - 11/30/2026</p>
${table(cols, desc.map(({ r, b }) => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, (r.amt < 0 ? '-$' : '+$') + M(r.amt), '$' + M(b)]))}`);
  add({ name: 'C20-newest-first-running-balance', html, rows: desc.map(x => x.r), card: false });
}

// ---- C21 Amex-style: Payments and Credits / New Charges sections, all positive
{
  const pc = [R('2026-11-05', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', 2210.40), R('2026-11-18', 'NORDSTROM #0412 SEATTLE WA CREDIT', 85.00)];
  const nc = [R('2026-11-03', 'BLUE BOTTLE COFFEE OAKLAND CA', -8.75), R('2026-11-07', 'MARRIOTT SAN DIEGO CA', -612.30), R('2026-11-12', 'NORDSTROM #0412 SEATTLE WA', -248.00), R('2026-11-21', 'APPLE.COM/BILL CUPERTINO CA', -2.99)];
  const all = [...pc, ...nc];
  const open = 2210.40, close = Math.round((open - sum(all)) * 100) / 100;
  const cols = [{ name: 'Date', w: 70 }, { name: 'Description', w: 340 }, { name: 'Amount', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'MM/DD/YY'), r.desc, '$' + M(r.amt)];
  const html = page('C21', `<h1>Gold Card</h1><p>Closing Date 11/26/26</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>Payments/Credits</td><td class="r">-$${M(sum(pc))}</td></tr><tr><td>New Charges</td><td class="r">+$${M(-sum(nc))}</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>New Balance</td><td class="r">=$${M(close)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$${M(close)}</td></tr><tr><td>Payment Due Date</td><td class="r">12/21/26</td></tr></table>
<h2>Payments and Credits</h2>${table(cols, pc.map(tr))}<p>Total Payments and Credits $${M(sum(pc))}</p>
<h2>New Charges</h2>${table(cols, nc.map(tr))}<p>Total New Charges $${M(-sum(nc))}</p>`);
  add({ name: 'C21-amex-sections-all-positive', html, rows: all, card: true });
}

// ---- C22 UK credit card: CR payments, DD Mon dates, previous/new balance with £
{
  const rows = [R('2026-11-02', 'PAYMENT RECEIVED - THANK YOU', 350.00), R('2026-11-04', 'TFL TRAVEL CH LONDON', -12.80), R('2026-11-09', 'JOHN LEWIS OXFORD ST', -189.00), R('2026-11-14', 'DELIVEROO', -24.15), R('2026-11-21', 'BOOTS 1182', -9.49)];
  const open = 512.30, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C22', `<h1>Thistle Bank Credit Card</h1><p>Statement date 25 November 2026</p><p>Statement period 26 October 2026 to 25 November 2026</p>
<table class="sum" style="width:60%"><tr><td>Previous balance</td><td class="r">£${M(open)}</td></tr><tr><td>New balance</td><td class="r">£${M(close)}</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Payment due date</td><td class="r">20 December 2026</td></tr><tr><td>Credit limit</td><td class="r">£3,500.00</td></tr></table>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 330 }, { name: 'Amount (£)', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'DD Mon'), r.desc, M(r.amt) + (r.amt > 0 ? ' CR' : '')]))}`);
  add({ name: 'C22-uk-credit-card-CR', html, rows, card: true });
}

// ---- C23 auto loan: payments reduce the printed balance (amber by design)
{
  const rows = [R('2026-11-05', 'PAYMENT RECEIVED', 412.36), R('2026-11-05', 'INTEREST', -51.20)];
  const owe = 14820.55; let b = owe; const bb = rows.map(r => (b = Math.round((b - r.amt) * 100) / 100));
  const html = page('C23', `<h1>Pinecrest Auto Finance</h1><p>Auto Loan Statement  Loan number 88123</p><p>Statement period 10/06/2026 - 11/05/2026</p><p>Payment due date 12/05/2026</p>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 280 }, { name: 'Amount', w: 90, r: 1 }, { name: 'Balance', w: 100, r: 1 }], [['10/06', 'Previous Balance', '', M(owe)], ...rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, M(r.amt), M(bb[i])])])}`);
  add({ name: 'C23-auto-loan-balance-down', html, rows, card: false, liability: true });
}

// ---- C24 neobank "Visa debit" spending statement, signed amounts, no balance column, money in/out totals only
{
  const rows = [R('2026-11-02', 'Direct deposit GIGWORKS', 812.00), R('2026-11-03', 'Visa debit purchase TACO BELL', -11.42), R('2026-11-06', 'Visa debit purchase WALGREENS', -23.18), R('2026-11-12', 'Cash withdrawal ATM', -60.00), R('2026-11-19', 'Received from Jordan M', 40.00), R('2026-11-23', 'Visa debit purchase NETFLIX', -15.49)];
  const tin = sum(rows.filter(r => r.amt > 0)), tout = -sum(rows.filter(r => r.amt < 0));
  const html = page('C24', `<h1>Brisk Card Statement</h1><p>Visa Debit account ****0042</p><p>Statement period 11/01/2026 - 11/30/2026</p>
<p>Total money in $${M(tin)}</p><p>Total money out $${M(tout)}</p>
${table([{ name: 'Date', w: 80 }, { name: 'Description', w: 320 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, (r.amt < 0 ? '-' : '+') + M(r.amt)]))}`);
  add({ name: 'C24-neobank-visa-debit-inout-totals', html, rows, card: false, judgeCardAnswersOnBank: true });
}

// ---- C25 hand-placed items: page 2 shifted right with no headings (alignment path)
{
  const rows = [R('2026-11-03', 'DEPOSIT', 500.00), R('2026-11-04', 'GROCERY', -45.25), R('2026-11-06', 'FUEL', -30.00), R('2026-11-10', 'PHARMACY', -12.75), R('2026-11-12', 'REFUND STORE', 20.00), R('2026-11-15', 'UTILITY', -88.10)];
  const open = 300.00, b = bal(open, rows), close = b[b.length - 1];
  const it = (str, x, y) => ({ str, x, y, w: str.length * 4.6, h: 9 });
  const rightAt = (str, x1, y) => it(str, x1 - str.length * 4.6, y);
  const p1 = [it('Harbor Savings Bank', 40, 760), it('Statement period 11/01/2026 to 11/30/2026', 40, 745), it('Opening balance', 40, 730), rightAt(M(open), 200, 730), it('Closing balance', 40, 718), rightAt(M(close), 200, 718),
    it('Date', 40, 690), it('Description', 100, 690), it('Withdrawals', 330, 690), it('Deposits', 420, 690), it('Balance', 510, 690)];
  rows.slice(0, 3).forEach((r, i) => { const y = 676 - i * 14; p1.push(it(fmtD(r.iso, 'MM/DD'), 40, y), it(r.desc, 100, y)); p1.push(rightAt(M(r.amt), r.amt < 0 ? 385 : 465, y), rightAt(M(b[i]), 555, y)); });
  const p2 = [it('Harbor Savings Bank - page 2', 40, 760)];
  rows.slice(3).forEach((r, i) => { const y = 740 - i * 14; p2.push(it(fmtD(r.iso, 'MM/DD'), 60, y), it(r.desc, 130, y)); p2.push(rightAt(M(r.amt), r.amt < 0 ? 435 : 515, y), rightAt(M(b[i + 3]), 605, y)); });
  add({ name: 'C25-hand-items-shifted-page2', items: [{ items: p1 }, { items: p2 }], rows, card: false });
}

// ---- C26 no balances printed at all -> Not verified, then typed balances verify it
{
  const rows = [R('2026-11-04', 'Payroll', 900.00), R('2026-11-08', 'Groceries', -64.10), R('2026-11-20', 'Phone bill', -45.00)];
  const html = page('C26', `<h1>Small Town Bank</h1><p>Checking ****1001</p><p>Statement period 11/01/2026 - 11/30/2026</p>
${table([{ name: 'Date', w: 80 }, { name: 'Description', w: 320 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt)]))}`);
  add({ name: 'C26-no-balances', html, rows, card: false });
  add({ name: 'C26b-no-balances-typed', html, rows, card: false, scenarioOpts: { typedOpening: 100.00, typedClosing: 890.90 } });
  add({ name: 'C26c-no-balances-typed-wrong', html, rows, card: false, scenarioOpts: { typedOpening: 100.00, typedClosing: 990.90 } });
}

// ---- C27 UK statement where a row is missing (gap) - must not go green
{
  const rows = [R('2026-11-02', 'CARD PAYMENT TO ASDA', -31.20), R('2026-11-05', 'BANK GIRO CREDIT REF PAYROLL', 1800.00), R('2026-11-09', 'DIRECT DEBIT EE LTD', -25.00), R('2026-11-12', 'CARD PAYMENT TO BOOTS', -8.99)];
  const open = 220.00, b = bal(open, rows);
  const shown = [0, 1, 3]; // row 2 is printed without a date and with its amount in the description column (unreadable)
  const cols = [{ name: 'Date', w: 60 }, { name: 'Description', w: 280 }, { name: 'Paid out', w: 80, r: 1 }, { name: 'Paid in', w: 80, r: 1 }, { name: 'Balance', w: 90, r: 1 }];
  const html = page('C27', `<h1>Kestrel Bank plc</h1><p>Sort code 30-11-22</p><p>Statement period 1 November 2026 to 30 November 2026</p><p>Opening balance £${M(open)}</p><p>Closing balance £${M(b[3])}</p>
${table(cols, shown.map(i => [fmtD(rows[i].iso, 'DD Mon'), rows[i].desc, rows[i].amt < 0 ? M(rows[i].amt) : '', rows[i].amt > 0 ? M(rows[i].amt) : '', M(b[i])]))}`);
  add({ name: 'C27-uk-missing-row-must-flag', html, rows, card: false });
}

// ---- C28 Capital One-style card: "- $" payments, separate Payments section and Transactions section, FX line
{
  const pay = [R('2026-11-08', 'CAPITAL PAYMENT AUTHORIZED ONLINE', 640.00)];
  const tx = [R('2026-11-02', 'HOTEL LUTETIA PARIS FR', -248.70), R('2026-11-04', 'SQ *BLUE DOOR CAFE', -14.25), R('2026-11-13', 'AMAZON MARKETPLACE', -66.18), R('2026-11-19', 'HULU 877-8244858 CA', -17.99)];
  const all = [...pay, ...tx];
  const open = 640.00, close = Math.round((open - sum(all)) * 100) / 100;
  const cols = [{ name: 'Trans Date', w: 70 }, { name: 'Post Date', w: 70 }, { name: 'Description', w: 300 }, { name: 'Amount', w: 90, r: 1 }];
  const html = page('C28', `<h1>Quicksilver Card | Visa Signature ending in 7731</h1><p>Oct 26, 2026 - Nov 25, 2026 | 31 days in Billing Cycle</p>
<table class="sum"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
<tr><td>$${M(open)}</td><td>- $640.00</td><td>- $0.00</td><td>+ $${M(-sum(tx))}</td><td>+ $0.00</td><td>+ $0.00</td><td>+ $0.00</td><td>= $${M(close)}</td></tr></table>
<p>Payment Due Date Dec 20, 2026</p><p>Minimum Payment Due $25.00</p>
<h2>Payments, Credits and Adjustments</h2>${table(cols, pay.map(r => [fmtD(r.iso, 'Mon DD'), fmtD(r.iso, 'Mon DD'), r.desc, '- $' + M(r.amt)]))}
<h2>Transactions</h2>${table(cols, [[fmtD(tx[0].iso, 'Mon DD'), fmtD(tx[0].iso, 'Mon DD'), tx[0].desc, '$' + M(tx[0].amt)], ['', '', '229.80 EUR @ 1.082246 Exchange Rate', ''], ...tx.slice(1).map(r => [fmtD(r.iso, 'Mon DD'), fmtD(r.iso, 'Mon DD'), r.desc, '$' + M(r.amt)])])}
<p>Total Transactions for This Period $${M(-sum(tx))}</p>`);
  add({ name: 'C28-capone-card-sections-fx-line', html, rows: all, card: true });
}

// ---- C29 combined checking + savings, no running balance, savings nets to zero (documented-limit edge)
{
  const ch = [R('2026-11-03', 'PAYROLL DEPOSIT', 1500.00), R('2026-11-06', 'TRANSFER TO SAVINGS', -400.00), R('2026-11-15', 'CARD PURCHASE TARGET', -82.10)];
  const sv = [R('2026-11-06', 'TRANSFER FROM CHECKING', 400.00), R('2026-11-21', 'WITHDRAWAL TO CHECKING', -400.00)];
  const o1 = 900.00, c1 = Math.round((o1 + sum(ch)) * 100) / 100, o2 = 3000.00;
  const cols = [{ name: 'Date', w: 70 }, { name: 'Description', w: 340 }, { name: 'Amount', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt)];
  const html = page('C29', `<h1>Hillcrest Bank</h1><p>Statement period 11/01/2026 - 11/30/2026</p>
<h2>Interest Checking ****1101</h2><p>Beginning balance $${M(o1)}</p><p>Ending balance $${M(c1)}</p>${table(cols, ch.map(tr))}
<h2>Statement Savings ****1102</h2><p>Beginning balance $${M(o2)}</p><p>Ending balance $${M(o2)}</p>${table(cols, sv.map(tr))}`);
  add({ name: 'C29-combined-no-runbal-savings-net-zero', html, rows: ch, card: false, note: 'checking rows only are correct; savings rows are extra' });
}

// ---- C30 single Amount column with a Type column (DEBIT/CREDIT) and balance
{
  const rows = [R('2026-11-02', 'POS GROCERY', -52.10), R('2026-11-04', 'SALARY', 1700.00), R('2026-11-09', 'RENT', -1200.00), R('2026-11-16', 'REFUND', 15.00), R('2026-11-22', 'UTILITIES', -95.45)];
  const open = 510.00, b = bal(open, rows);
  const html = page('C30', `<h1>Coastal Bank</h1><p>Checking account 4410</p><p>Statement period 11/01/2026 - 11/30/2026</p><p>Opening balance $${M(open)}</p><p>Closing balance $${M(b[b.length - 1])}</p>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 250 }, { name: 'Type', w: 60 }, { name: 'Amount', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }], rows.map((r, i) => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, r.amt < 0 ? 'DEBIT' : 'CREDIT', M(r.amt), M(b[i])]))}`);
  add({ name: 'C30-type-column-debit-credit', html, rows, card: false });
}

// ---- C31 bank account statement (no checking/savings words) + linked card box: user answers the card question
{
  const rows = [R('2026-11-03', 'SSA TREAS 310 XXSOC SEC', 1420.00), R('2026-11-05', 'PURCHASE KROGER 551', -88.31), R('2026-11-09', 'VENMO CASHOUT', 120.00), R('2026-11-12', 'PURCHASE CVS 0998', -24.60), R('2026-11-20', 'PAYMENT TO REWARDS VISA', -350.00), R('2026-11-24', 'PURCHASE SHELL 5744', -41.10)];
  const open = 735.25, close = Math.round((open + sum(rows)) * 100) / 100;
  const html = page('C31', `<h1>Heritage Bank</h1><p>Premier Account ****6620</p><p>Statement period 11/01/2026 to 11/30/2026</p>
<p>Beginning balance $${M(open)}</p><p>Ending balance $${M(close)}</p>
<div class="box"><p>Rewards Visa ending 9012</p><p>Statement balance $350.00</p><p>Minimum payment due $25.00</p><p>Payment due date 12/18/2026</p></div>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 340 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt < 0 ? '-' : '') + M(r.amt)]))}`);
  add({ name: 'C31-bank-premier-with-card-box-answers', html, rows, card: false, judgeCardAnswersOnBank: true });
}

// ---- C32 Chase-style checking: sections with positive amounts, checks paid (date right), daily ending balance grid
{
  const dep = [R('2026-11-04', 'Deposit 1188234', 800.00), R('2026-11-18', 'Payroll Acme Corp PPD ID: 9111', 2200.00)];
  const chk = [R('2026-11-07', 'Check 1501', -350.00), R('2026-11-19', 'Check 1502', -75.25)];
  const atm = [R('2026-11-05', 'Card Purchase 11/04 Jewel Osco #3412 Chicago IL Card 4411', -63.88), R('2026-11-12', 'ATM Withdrawal 11/12 1000 W Madison St Chicago IL Card 4411', -200.00)];
  const ele = [R('2026-11-15', 'Comed Bill Pay PPD ID: 4460', -112.47), R('2026-11-25', 'Chase Credit Crd Autopay PPD ID: 4760', -900.00)];
  const fee = [R('2026-11-30', 'Monthly Service Fee', -15.00)];
  const all = [...dep, ...chk, ...atm, ...ele, ...fee];
  const open = 2104.55, close = Math.round((open + sum(all)) * 100) / 100;
  const cols = [{ name: 'DATE', w: 60 }, { name: 'DESCRIPTION', w: 360 }, { name: 'AMOUNT', w: 90, r: 1 }];
  const tr = r => [fmtD(r.iso, 'MM/DD'), r.desc, '$' + M(r.amt)];
  const days = [...new Set(all.map(r => r.iso))].sort(); let b = open; const daily = days.map(d => { b = Math.round((b + sum(all.filter(r => r.iso === d))) * 100) / 100; return [fmtD(d, 'MM/DD'), '$' + M(b)]; });
  const grid = []; for (let i = 0; i < daily.length; i += 3) grid.push([...(daily[i] || ['', '']), ...(daily[i + 1] || ['', '']), ...(daily[i + 2] || ['', ''])]);
  const html = page('C32', `<h1>Chase Total Checking</h1><p>November 1, 2026 through November 30, 2026</p><p>Primary Account: 000000123456789</p>
<h2>CHECKING SUMMARY</h2><table class="sum" style="width:60%"><tr><td>Beginning Balance</td><td class="r">$${M(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${M(sum(dep))}</td></tr><tr><td>Checks Paid</td><td class="r">-${M(-sum(chk))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">-${M(-sum(atm))}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">-${M(-sum(ele))}</td></tr><tr><td>Fees</td><td class="r">-${M(-sum(fee))}</td></tr><tr><td>Ending Balance</td><td class="r">$${M(close)}</td></tr></table>
<h2>DEPOSITS AND ADDITIONS</h2>${table(cols, dep.map(tr))}<p>Total Deposits and Additions $${M(sum(dep))}</p>
<h2>CHECKS PAID</h2>${table([{ name: 'CHECK NO.', w: 80 }, { name: 'DESCRIPTION', w: 200 }, { name: 'DATE PAID', w: 80 }, { name: 'AMOUNT', w: 90, r: 1 }], chk.map(r => [r.desc.replace('Check ', ''), '^', fmtD(r.iso, 'MM/DD'), '$' + M(r.amt)]))}<p>Total Checks Paid $${M(-sum(chk))}</p>
<h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${table(cols, atm.map(tr))}<p>Total ATM &amp; Debit Card Withdrawals $${M(-sum(atm))}</p>
<h2>ELECTRONIC WITHDRAWALS</h2>${table(cols, ele.map(tr))}<p>Total Electronic Withdrawals $${M(-sum(ele))}</p>
<h2>FEES</h2>${table(cols, fee.map(tr))}<p>Total Fees $${M(-sum(fee))}</p>
<h2>DAILY ENDING BALANCE</h2>${table([{ name: 'DATE', w: 60 }, { name: 'AMOUNT', w: 90, r: 1 }, { name: 'DATE', w: 60 }, { name: 'AMOUNT', w: 90, r: 1 }, { name: 'DATE', w: 60 }, { name: 'AMOUNT', w: 90, r: 1 }], grid)}`);
  add({ name: 'C32-chase-sections-checks-daily-grid', html, rows: all, card: false });
}

// ---- C33 Wells-style: deposits/withdrawals columns, ending daily balance only on the last row of each day
{
  const rows = [R('2026-11-03', 'Deposit Made In A Branch/Store', 300.00), R('2026-11-03', 'Purchase authorized on 11/02 Safeway', -300.00), R('2026-11-05', 'Online Transfer to Savings', -150.00), R('2026-11-05', 'Venmo Cashout', 150.00),
    R('2026-11-10', 'Recurring Payment Netflix', -15.49), R('2026-11-14', 'Payroll Brightco Direct Dep', 1650.00), R('2026-11-14', 'ATM Withdrawal', -60.00)];
  const open = 487.20; let b = open; const bals = rows.map((r, i) => { b = Math.round((b + r.amt) * 100) / 100; return rows[i + 1] && rows[i + 1].iso === r.iso ? '' : M(b); });
  const cols = [{ name: 'Date', w: 50 }, { name: 'Check Number', w: 60 }, { name: 'Description', w: 250 }, { name: 'Deposits/ Credits', w: 80, r: 1 }, { name: 'Withdrawals/ Debits', w: 80, r: 1 }, { name: 'Ending daily balance', w: 90, r: 1 }];
  const html = page('C33', `<h1>Everyday Checking</h1><p>Statement period activity summary  November 1, 2026 - November 30, 2026</p><p>Beginning balance on 11/1 $${M(open)}</p><p>Ending balance on 11/30 $${M(b)}</p>
<h2>Transaction history</h2>${table(cols, rows.map((r, i) => [r.iso.slice(5).replace(/^0/, '').replace('-', '/').replace(/\/0/, '/'), '', r.desc, r.amt > 0 ? M(r.amt) : '', r.amt < 0 ? M(r.amt) : '', bals[i]]))}
<p>Ending balance on 11/30 ${M(b)}</p><p>Totals $${M(sum(rows.filter(r => r.amt > 0)))} $${M(-sum(rows.filter(r => r.amt < 0)))}</p>`);
  add({ name: 'C33-wells-daily-balance-same-day-pairs', html, rows, card: false });
}

// ---- C34 parentheses negatives in one Amount column with Balance, in-table "Beginning Balance" without date
{
  const rows = [R('2026-11-02', 'ACH WITHDRAWAL STATE FARM', -142.10), R('2026-11-06', 'DEPOSIT', 610.00), R('2026-11-11', 'DEBIT CARD AMAZON', -38.44), R('2026-11-25', 'SERVICE CHARGE', -5.00)];
  const open = 1000.00, b = bal(open, rows);
  const html = page('C34', `<h1>First Valley Bank</h1><p>Checking 2201  Statement Period 11/01/26 - 11/30/26</p>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 300 }, { name: 'Amount', w: 90, r: 1 }, { name: 'Balance', w: 90, r: 1 }], [['', 'Beginning Balance', '', M(open)], ...rows.map((r, i) => [fmtD(r.iso, 'MM/DD'), r.desc, r.amt < 0 ? '(' + M(r.amt) + ')' : M(r.amt), M(b[i])]), ['', 'Ending Balance', '', M(b[b.length - 1])]])}`);
  add({ name: 'C34-parentheses-in-table-begin-end', html, rows, card: false });
}

// ---- C35 card whose previous balance was in credit (CR) and is now owed
{
  const rows = [R('2026-11-04', 'WALMART SUPERCENTER 1122', -96.40), R('2026-11-10', 'EXXONMOBIL 4421', -38.15), R('2026-11-18', 'RETURN WALMART 1122', 12.00)];
  const open = -25.00, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C35', `<h1>Prairie Rewards Card</h1><p>Statement period 10/27/2026 - 11/26/2026</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$25.00 CR</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Payment Due Date</td><td class="r">12/21/2026</td></tr></table>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 330 }, { name: 'Amount', w: 90, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD'), r.desc, (r.amt > 0 ? '-' : '') + M(r.amt)]))}`);
  add({ name: 'C35-card-previous-balance-CR', html, rows, card: true });
}

// ---- C36 store card with separate Charges | Payments & Credits columns, no balance column
{
  const rows = [R('2026-11-02', 'PAYMENT THANK YOU', 120.00), R('2026-11-06', 'FURNITURE GALLERY #12', -899.00), R('2026-11-15', 'PROTECTION PLAN', -49.99), R('2026-11-20', 'MERCHANDISE RETURN', 49.99)];
  const open = 120.00, close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('C36', `<h1>Furniture Gallery Credit Account</h1><p>Statement Closing Date 11/25/2026</p>
<table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="r">$${M(open)}</td></tr><tr><td>New Balance</td><td class="r">$${M(close)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Payment Due Date</td><td class="r">12/20/2026</td></tr></table>
${table([{ name: 'Date', w: 70 }, { name: 'Description', w: 280 }, { name: 'Charges', w: 90, r: 1 }, { name: 'Payments &amp; Credits', w: 110, r: 1 }], rows.map(r => [fmtD(r.iso, 'MM/DD/YYYY'), r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '']))}`);
  add({ name: 'C36-store-card-split-columns', html, rows, card: true });
}

// ---- C37 Indian credit card: Cr-marked credits, horizontal dues summary, DD/MM/YYYY
{
  const rows = [R('2026-11-03', 'NETBANKING TRANSFER (Ref# 0001)', 15420.00), R('2026-11-05', 'AMAZON PAY INDIA BANGALORE', -2399.00), R('2026-11-12', 'SWIGGY BANGALORE', -486.50), R('2026-11-18', 'INDIAN OIL CORP KORAMANGALA', -3000.00), R('2026-11-19', 'FUEL SURCHARGE WAIVER', 30.00)];
  const open = 15420.00, close = Math.round((open - sum(rows)) * 100) / 100;
  const L = v => M(v, { lakh: true });
  const html = page('C37', `<h1>HDFC Bank Credit Card Statement</h1><p>Statement Date: 25/11/2026</p><p>Billing Period 26/10/2026 - 25/11/2026</p>
<table class="sum"><tr><td>Opening Balance</td><td>Payment/ Credits</td><td>Purchase/ Debits</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${L(open)}</td><td>${L(15450)}</td><td>${L(5885.5)}</td><td>0.00</td><td>${L(close)}</td></tr></table>
<p>Payment Due Date 15/12/2026</p><p>Minimum Amount Due 300.00</p><p>Credit Limit 2,00,000.00</p>
${table([{ name: 'Date', w: 80 }, { name: 'Transaction Description', w: 320 }, { name: 'Amount (in Rs.)', w: 110, r: 1 }], rows.map(r => [fmtD(r.iso, 'DD/MM/YYYY'), r.desc, L(r.amt) + (r.amt > 0 ? ' Cr' : '')]))}`);
  add({ name: 'C37-in-credit-card-Cr', html, rows, card: true });
}

// ---- C38 HSBC-style UK: date printed once per day, balance only at day end, brought forward line
{
  const rows = [R('2026-11-03', 'CR BACS SALARY NORTHWIND', 2400.00), R('2026-11-03', 'DD VODAFONE LTD', -32.00), R('2026-11-03', ')))  COSTA COFFEE', -3.45), R('2026-11-07', 'VIS SAINSBURYS S/MKT', -54.60), R('2026-11-07', 'ATM CASH HSBC', -40.00), R('2026-11-12', 'SO LANDLORD RENT', -1050.00), R('2026-11-20', 'BP REFUND AMAZON', 12.99)];
  const open = 302.18; let b = open; const out = rows.map((r, i) => { b = Math.round((b + r.amt) * 100) / 100; const first = i === 0 || rows[i - 1].iso !== r.iso, last = !rows[i + 1] || rows[i + 1].iso !== r.iso; return [first ? fmtD(r.iso, 'DD Mon') : '', r.desc, r.amt < 0 ? M(r.amt) : '', r.amt > 0 ? M(r.amt) : '', last ? M(b) : '']; });
  const html = page('C38', `<h1>HSBC UK</h1><p>Your Statement  1 November to 30 November 2026</p><p>Sortcode 40-11-22  Account Number 81234567</p>
<table class="sum" style="width:50%"><tr><td>Opening Balance</td><td class="r">${M(open)}</td></tr><tr><td>Payments In</td><td class="r">${M(sum(rows.filter(r => r.amt > 0)))}</td></tr><tr><td>Payments Out</td><td class="r">${M(-sum(rows.filter(r => r.amt < 0)))}</td></tr><tr><td>Closing Balance</td><td class="r">${M(b)}</td></tr></table>
${table([{ name: 'Date', w: 55 }, { name: 'Payment type and details', w: 280 }, { name: 'Paid out', w: 80, r: 1 }, { name: 'Paid in', w: 80, r: 1 }, { name: 'Balance', w: 90, r: 1 }], [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', M(open)], ...out, ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', M(b)]])}`);
  add({ name: 'C38-hsbc-date-once-per-day', html, rows, card: false });
}

// ---- C01f the C01 statement after the user presses Flip signs (export is reversed on purpose; must not be green)
{ const c = cases.find(x => x.name.startsWith('C01-')); add({ ...c, name: 'C01f-flip-signs', rows: c.rows.map(r => ({ ...r, amt: -r.amt })), scenarioOpts: { flip: true } }); }
