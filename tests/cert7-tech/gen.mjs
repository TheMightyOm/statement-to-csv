// cert7 probes: realistic synthetic statements. node gen.mjs writes html/*.html and expected/*.json.
import fs from 'fs';
import { html, m2, inr, esc } from './lib.mjs';
const here = new URL('.', import.meta.url).pathname;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p = iso => iso.split('-').map(Number);
const mdS = iso => { const [, m, d] = p(iso); return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`; };
const dMon = iso => { const [, m, d] = p(iso); return `${String(d).padStart(2, '0')} ${MON[m - 1]}`; };
const monD = iso => { const [, m, d] = p(iso); return `${MON[m - 1]} ${d}`; };
const dmyy = iso => { const [y, m, d] = p(iso); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${String(y).slice(2)}`; };
const dmyyyy = iso => { const [y, m, d] = p(iso); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
function ledger(opening, rows) { let b = opening; return rows.map(([date, desc, amt, extra]) => { b = Math.round((b + amt) * 100) / 100; return { date, desc, amt, bal: b, extra }; }); }
const probes = [];
const add = (name, kind, doc, rows, extra = {}) => probes.push({ name, kind, doc, rows: rows.map(r => ({ date: r.date, desc: r.desc.split('\n')[0], amount: r.amt })), ...extra });

// P01 US checking, Withdrawals / Deposits / Balance, check numbers, two pages, beginning balance row in table.
{
  const open = 2412.18;
  const L = ledger(open, [
    ['2026-10-01', 'PAYROLL ACME CORP PPD ID 9912', 2150.00], ['2026-10-02', 'CHECK', -425.00, '1043'], ['2026-10-02', 'SHELL OIL 57442 HOUSTON TX', -48.12],
    ['2026-10-05', 'ZELLE PAYMENT TO J SMITH CONF# 8812', -120.00], ['2026-10-06', 'HEB #431 HOUSTON TX', -132.55], ['2026-10-07', 'ATM WITHDRAWAL 5512 MAIN ST', -200.00],
    ['2026-10-09', 'CHECK', -1250.00, '1044'], ['2026-10-12', 'VENMO CASHOUT', 85.00], ['2026-10-13', 'NETFLIX.COM 866-579-7172 CA', -15.49],
    ['2026-10-14', 'COMCAST CABLE 800-266-2278', -89.99], ['2026-10-15', 'PAYROLL ACME CORP PPD ID 9912', 2150.00], ['2026-10-16', '7-ELEVEN 34211 HOUSTON TX', -6.42],
    ['2026-10-19', 'TARGET T-1123 HOUSTON TX', -64.18], ['2026-10-20', 'STATE FARM INS 8004407233', -142.77], ['2026-10-21', 'ONLINE TRANSFER TO SAV ...4471', -500.00],
    ['2026-10-22', 'AMAZON MKTPL*2K4QZ1 AMZN.COM/BILL', -37.21], ['2026-10-23', 'CHECK', -60.00, '1045'], ['2026-10-26', 'DEPOSIT', 300.00],
    ['2026-10-27', 'CENTERPOINT ENERGY 7137', -118.40], ['2026-10-28', 'SPOTIFY USA', -11.99], ['2026-10-29', 'KROGER #322 HOUSTON TX', -88.03],
    ['2026-10-30', 'MONTHLY SERVICE FEE', -12.00], ['2026-10-30', 'SERVICE FEE REVERSAL', 12.00], ['2026-10-30', 'INTEREST PAYMENT', 0.42],
  ]);
  const row = r => [mdS(r.date), r.desc, r.extra || '', r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)];
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Check No.' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }];
  const close = L[L.length - 1].bal;
  const doc = html('', `<h1>Lone Star Community Bank</h1><p>Everyday Checking  Account number: ****4410</p><p>Statement period: October 1, 2026 through October 31, 2026</p>
    <table class="sum"><tr><td>Beginning balance</td><td class="r">$${m2(open)}</td></tr><tr><td>Ending balance</td><td class="r">$${m2(close)}</td></tr></table>`,
    [{ title: 'Transaction history', cols, rows: [['10/01', 'Beginning Balance', '', '', '', m2(open)], ...L.slice(0, 14).map(row)], after: '<p class="small">Continued on next page</p>' },
     { pageBreak: 1, title: 'Transaction history (continued)', cols, rows: [...L.slice(14).map(row), ['10/31', 'Ending Balance', '', '', '', m2(close)]] }],
    '<p class="small">Member FDIC. Equal Housing Lender.</p>');
  add('P01-us-checking-2page-checkno', 'bank', doc, L);
}

// P02 US checking with sections and no balance column; amounts positive in deposits, negative in withdrawals (BoA style).
{
  const open = 3804.66;
  const dep = [['2026-09-02', 'ACME PAYROLL DES:DIR DEP ID:00921', 1980.55], ['2026-09-16', 'ACME PAYROLL DES:DIR DEP ID:00921', 1980.55], ['2026-09-21', 'Zelle payment from MARIA LOPEZ Conf# a81k2', 250.00]];
  const wd = [['2026-09-03', 'CHECKCARD 0902 WHOLEFDS AUS 10219 AUSTIN TX', -86.31], ['2026-09-04', 'Online Banking payment to CRD 3321 Confirmation# 22918', -650.00],
    ['2026-09-08', 'AUSTIN ENERGY DES:BILL PAY ID:772', -144.90], ['2026-09-12', 'CHECKCARD 0911 H-E-B #612 AUSTIN TX', -12.50], ['2026-09-18', 'ATT DES:Payment ID:338211', -95.00],
    ['2026-09-25', 'CHECKCARD 0924 TOTAL WINE & MORE AUSTIN TX', -54.12], ['2026-09-29', 'Zelle payment to LANDLORD LLC Conf# k2l9', -1650.00]];
  const chk = [['2026-09-10', 'Check 2201', -300.00], ['2026-09-22', 'Check 2202', -75.25]];
  const fee = [['2026-09-30', 'Monthly Maintenance Fee', -12.00]];
  const all = [...dep, ...wd, ...chk, ...fee];
  const sum = v => all.filter(x => v(x[2])).reduce((a, x) => a + x[2], 0);
  const close = Math.round((open + sum(() => true)) * 100) / 100;
  const sec = (t, rows, totalLbl) => ({ title: t, cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: [...rows.map(r => [dmyMD(r[0]), r[1], (r[2] < 0 ? '-' : '') + m2(r[2])]), ['', totalLbl, (rows[0][2] < 0 ? '-' : '') + m2(rows.reduce((a, r) => a + r[2], 0))]] });
  function dmyMD(iso) { const [y, m, d] = p(iso); return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${String(y).slice(2)}`; }
  const doc = html('', `<h1>Bank of the Hills</h1><p>Your Adv Plus Banking  for September 1, 2026 to September 30, 2026</p>
    <table class="sum"><tr><td>Beginning balance on September 1, 2026</td><td class="r">$${m2(open)}</td></tr><tr><td>Deposits and other additions</td><td class="r">${m2(sum(v => v > 0))}</td></tr>
    <tr><td>Withdrawals and other subtractions</td><td class="r">-${m2(wd.reduce((a, x) => a + x[2], 0))}</td></tr><tr><td>Checks</td><td class="r">-${m2(chk.reduce((a, x) => a + x[2], 0))}</td></tr><tr><td>Service fees</td><td class="r">-12.00</td></tr>
    <tr><td>Ending balance on September 30, 2026</td><td class="r">$${m2(close)}</td></tr></table>`,
    [sec('Deposits and other additions', dep, 'Total deposits and other additions'), sec('Withdrawals and other subtractions', wd, 'Total withdrawals and other subtractions'), sec('Checks', chk, 'Total checks'), sec('Service fees', fee, 'Total service fees')]);
  const rows = [...dep, ...wd, ...chk, ...fee].map(([date, desc, amt]) => ({ date, desc, amt }));
  add('P02-us-sections-signed-no-balance', 'bank', doc, rows);
}

// P03 US card (Chase style): payments negative, purchases positive, interest calc table after the activity.
function cardChase(name, opts = {}) {
  const prev = 1234.56;
  const act = [['2026-10-04', 'Payment Thank You-Mobile', -500.00], ['2026-09-29', 'STARBUCKS STORE 08812 SEATTLE WA', 6.45], ['2026-10-01', 'UBER   *TRIP HELP.UBER.COM CA', 23.18],
    ['2026-10-03', opts.merch1 || 'SAFEWAY #1442 SEATTLE WA', 84.20], ['2026-10-07', 'AMAZON.COM*RT4Y21 AMZN.COM/BILL WA', 129.99], ['2026-10-11', opts.merch2 || 'SHELL OIL 574420 SEATTLE WA', 52.10],
    ['2026-10-15', 'AMAZON.COM*RT4Y21 AMZN.COM/BILL WA', -29.99], ['2026-10-18', 'COSTCO WHSE #0001 SEATTLE WA', 211.47], ['2026-10-22', 'SPOTIFY USA 877-778-1161 NY', 11.99]];
  const sum = act.reduce((a, x) => a + x[2], 0);
  const neu = Math.round((prev + sum) * 100) / 100;
  const pay = act.filter(x => x[2] < 0).reduce((a, x) => a + x[2], 0), pur = act.filter(x => x[2] > 0).reduce((a, x) => a + x[2], 0);
  const fmtA = v => (v < 0 ? '-' : '') + m2(v);
  const doc = html('', `<h1>Evergreen Rewards Visa</h1><p>Opening/Closing Date 09/26/26 - 10/25/26</p>
    <table class="sum"><tr><td>Previous Balance</td><td class="r">$${m2(prev)}</td></tr><tr><td>Payment, Credits</td><td class="r">-$${m2(pay)}</td></tr><tr><td>Purchases</td><td class="r">+$${m2(pur)}</td></tr>
    <tr><td>Cash Advances</td><td class="r">$0.00</td></tr><tr><td>Fees Charged</td><td class="r">$0.00</td></tr><tr><td>Interest Charged</td><td class="r">$0.00</td></tr><tr><td>New Balance</td><td class="r">$${m2(neu)}</td></tr>
    <tr><td>Payment Due Date</td><td class="r">11/22/26</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Credit Access Line</td><td class="r">$8,000</td></tr></table>`,
    [{ title: 'ACCOUNT ACTIVITY', cols: [{ h: 'Date of Transaction' }, { h: 'Merchant Name or Transaction Description' }, { h: '$ Amount', r: 1 }],
       rows: [['', 'PAYMENTS AND OTHER CREDITS', ''], ...act.filter(x => x[2] < 0).map(x => [mdS(x[0]), x[1], fmtA(x[2])]), ['', 'PURCHASE', ''], ...act.filter(x => x[2] > 0).map(x => [mdS(x[0]), x[1], fmtA(x[2])])] },
     { title: 'INTEREST CHARGES', cols: [{ h: 'Balance Type' }, { h: 'Annual Percentage Rate (APR)', r: 1 }, { h: 'Balance Subject To Interest Rate', r: 1 }, { h: 'Interest Charges', r: 1 }],
       rows: [['Purchases', '24.99%(v)(d)', '- 0 -', '- 0 -'], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -']] }],
    '<p class="small">2026 Totals Year-to-Date: Total fees charged in 2026 $0.00  Total interest charged in 2026 $0.00</p>');
  const order = [...act.filter(x => x[2] < 0), ...act.filter(x => x[2] > 0)];
  add(name, 'card', doc, order.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}
cardChase('P03-us-card-chase-interest-table');
// P04 same card, but merchants whose names look like balance and total lines.
cardChase('P04-us-card-new-balance-merchant', { merch1: 'NEW BALANCE STORE #0423 SEATTLE', merch2: 'TOTAL WINE & MORE 1102 BELLEVUE WA' });

// P05 card, Discover style: every amount positive, payments in their own section.
{
  const prev = 640.10;
  const pays = [['2026-10-09', 'INTERNET PAYMENT - THANK YOU', 640.10]];
  const pur = [['2026-09-28', 'TRADER JOE S #145 PORTLAND OR', 45.67], ['2026-10-02', 'CHEVRON 0091 PORTLAND OR', 41.20], ['2026-10-12', 'PORTLAND GENERAL ELECTRIC', 98.33], ['2026-10-19', 'DELTA AIR LINES ATLANTA', 412.80]];
  const sp = pur.reduce((a, x) => a + x[2], 0);
  const neu = Math.round((prev - 640.10 + sp) * 100) / 100;
  const doc = html('', `<h1>Columbia Card</h1><p>Account ending 7781  Open to Close Date: 09/24/2026 - 10/23/2026</p>
    <table class="sum"><tr><td>Previous Balance</td><td class="r">$${m2(prev)}</td></tr><tr><td>Payments and Credits</td><td class="r">-$640.10</td></tr><tr><td>Purchases</td><td class="r">+$${m2(sp)}</td></tr>
    <tr><td>New Balance</td><td class="r">$${m2(neu)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$35.00</td></tr><tr><td>Payment Due Date</td><td class="r">11/20/2026</td></tr></table>`,
    [{ title: 'Payments and Credits', cols: [{ h: 'Trans. Date' }, { h: 'Post Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: pays.map(x => [mdS(x[0]), mdS(x[0]), x[1], '$' + m2(x[2])]) },
     { title: 'Purchases', cols: [{ h: 'Trans. Date' }, { h: 'Post Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: pur.map(x => [mdS(x[0]), mdS(x[0]), x[1], '$' + m2(x[2])]) }]);
  add('P05-card-all-positive-sections', 'card', doc, [...pays.map(([date, desc, a]) => ({ date, desc, amt: a })), ...pur.map(([date, desc, a]) => ({ date, desc, amt: -a }))]);
}

// P06 UK current account: date printed once per day, balance once per day, overdrawn shown as OD.
{
  const open = 182.40;
  const raw = [['2026-11-02', 'CARD PAYMENT TO TESCO STORES 2231', -64.30], ['2026-11-02', 'CARD PAYMENT TO TFL TRAVEL CH', -8.10], ['2026-11-03', 'DIRECT DEBIT COUNCIL TAX', -152.00],
    ['2026-11-05', 'FASTER PAYMENT FROM J BROWN RENT SHARE', 450.00], ['2026-11-09', 'STANDING ORDER TO SAVINGS', -300.00], ['2026-11-09', 'CARD PAYMENT TO PRET A MANGER', -6.85],
    ['2026-11-13', 'DIRECT DEBIT OCTOPUS ENERGY', -96.00], ['2026-11-25', 'BANK GIRO CREDIT ACME LTD SALARY', 2140.00], ['2026-11-27', 'CARD PAYMENT TO SAINSBURYS S/MKT', -41.27]];
  const L = ledger(open, raw);
  const bal = v => v < 0 ? m2(v) + ' OD' : m2(v);
  const rows = [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', bal(open)]];
  L.forEach((r, i) => { const first = i === 0 || L[i - 1].date !== r.date, last = i === L.length - 1 || L[i + 1].date !== r.date; rows.push([first ? dMon(r.date) : '', r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', last ? bal(r.bal) : '']); });
  rows.push(['30 Nov', 'BALANCE CARRIED FORWARD', '', '', bal(L[L.length - 1].bal)]);
  const doc = html('', `<h1>Thames &amp; Severn Bank plc</h1><p>Current Account  Sort code 20-11-44  Account 30018822</p><p>Your statement: 1 November to 30 November 2026</p>`,
    [{ title: 'Your transactions', cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }], rows }]);
  add('P06-uk-current-od-once-per-day', 'bank', doc, L);
}

// P07 UK credit card: payments marked CR, charges unmarked.
{
  const prev = 512.30;
  const act = [['2026-10-14', 'PAYMENT RECEIVED - THANK YOU', 200.00], ['2026-10-03', 'AMAZON.CO.UK*HJ21K', -23.99], ['2026-10-06', 'WAITROSE 812 KINGSTON', -58.40], ['2026-10-17', 'TRAINLINE.COM', -84.60], ['2026-10-21', 'NETFLIX.COM', -10.99], ['2026-10-24', 'BOOTS 1123 KINGSTON', -12.75]];
  const byDate = [...act].sort((a, b) => a[0] < b[0] ? -1 : 1);
  const neu = Math.round((prev - act.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const doc = html('', `<h1>Kestrel Credit Card</h1><p>Statement date 26 October 2026</p>
    <table class="sum"><tr><td>Previous balance</td><td class="r">£${m2(prev)}</td></tr><tr><td>New balance</td><td class="r">£${m2(neu)}</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Credit limit</td><td class="r">£3,500.00</td></tr></table>`,
    [{ title: 'Your transactions', cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: byDate.map(x => [dMon(x[0]), x[1], x[2] > 0 ? m2(x[2]) + ' CR' : m2(x[2])]) }]);
  add('P07-uk-card-cr-payments', 'card', doc, byDate.map(([date, desc, amt]) => ({ date, desc, amt })));
}

// P08 Canada chequing, period crosses New Year, "Jan 3" style dates, opening and closing rows.
{
  const open = 1530.00;
  const L = ledger(open, [['2025-12-16', 'Payroll Deposit MAPLE CO', 1875.40], ['2025-12-19', 'Interac e-Transfer Sent', -200.00], ['2025-12-23', 'Online Banking payment - HYDRO ONE', -112.34],
    ['2025-12-29', 'Contactless Interac purchase - LOBLAWS 1123', -76.10], ['2026-01-02', 'Online transfer to deposit account-4471', -500.00], ['2026-01-05', 'Monthly fee', -4.00],
    ['2026-01-09', 'Payroll Deposit MAPLE CO', 1875.40], ['2026-01-12', 'Visa Debit purchase - TIM HORTONS #2231', -3.85]]);
  const close = L[L.length - 1].bal;
  const doc = html('', `<h1>Northern Shield Bank</h1><p>Your account statement From December 15, 2025 to January 14, 2026</p><p>Your opening balance on December 15, 2025 $${m2(open)}</p><p>Your closing balance on January 14, 2026 = $${m2(close)}</p>`,
    [{ title: 'Details of your account activity', cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals ($)', r: 1 }, { h: 'Deposits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }],
       rows: [['15 Dec', 'Opening Balance', '', '', m2(open)], ...L.map(r => [dMon(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)]), ['14 Jan', 'Closing Balance', '', '', m2(close)]] }]);
  add('P08-ca-chequing-new-year', 'bank', doc, L);
}

// P09 Australia: balances with CR / DR suffix, goes overdrawn, opening and closing rows.
{
  const open = 420.00;
  const L = ledger(open, [['2026-10-02', 'Direct Credit 301500 ACME PTY SALARY', 2380.15], ['2026-10-03', 'Transfer To J Citizen NetBank Rent', -2600.00], ['2026-10-06', 'Wdl ATM CBA ATM SYDNEY', -100.00],
    ['2026-10-08', 'Card xx4412 WOOLWORTHS 1123 SYDNEY AU', -142.61], ['2026-10-16', 'Direct Credit 301500 ACME PTY SALARY', 2380.15], ['2026-10-20', 'Direct Debit 112233 AGL SALES', -188.40], ['2026-10-28', 'Account Fee', -4.00]]);
  const b = v => '$' + m2(v) + (v < 0 ? ' DR' : ' CR');
  const close = L[L.length - 1].bal;
  const doc = html('', `<h1>Southern Cross Bank</h1><p>Smart Access  BSB 062-000  Account 1122 3344</p><p>Statement Period 1 Oct 2026 - 31 Oct 2026</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Transaction' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }],
       rows: [['01 Oct 2026', 'OPENING BALANCE', '', '', b(open)], ...L.map(r => [dMon(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', b(r.bal)]), ['31 Oct 2026', 'CLOSING BALANCE', '', '', b(close)]] }]);
  add('P09-au-cr-dr-balances-overdrawn', 'bank', doc, L);
}

// P10 India (HDFC style): dd/mm/yy, value date column, lakh grouping, summary block at the end.
{
  const open = 145230.50;
  const L = ledger(open, [['2026-10-01', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-627512', -456.00, 'UPI-627512'], ['2026-10-03', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-SALARY OCT', 182500.00, 'N2761234'],
    ['2026-10-05', 'ACH D- TP ACH ICICI PRU-LIC 9912', -12500.00, '0000004412'], ['2026-10-09', 'POS 416021XXXXXX4412 BIG BAZAAR', -3215.75, '0000004413'], ['2026-10-14', 'ATW-416021XXXXXX4412-S1AW0123-MUMBAI', -10000.00, '0000004414'],
    ['2026-10-21', 'IMPS-628811-R SHARMA-RENT', -35000.00, '628811'], ['2026-10-30', 'CREDIT INTEREST CAPITALISED', 812.00, '0000000000']]);
  const close = L[L.length - 1].bal;
  const dr = L.filter(r => r.amt < 0), cr = L.filter(r => r.amt > 0);
  const doc = html('', `<h1>Deccan Bank Ltd</h1><p>Account Branch : ANDHERI EAST  Account No : 50100223344556</p><p>Statement From : 01/10/2026 To : 31/10/2026</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Narration' }, { h: 'Chq./Ref.No.' }, { h: 'Value Dt' }, { h: 'Withdrawal Amt.', r: 1 }, { h: 'Deposit Amt.', r: 1 }, { h: 'Closing Balance', r: 1 }],
       rows: L.map(r => [dmyy(r.date), r.desc, r.extra, dmyy(r.date), r.amt < 0 ? inr(r.amt) : '', r.amt > 0 ? inr(r.amt) : '', inr(r.bal)]),
       after: `<h2>STATEMENT SUMMARY</h2><table><tr><th>Opening Balance</th><th>Dr Count</th><th>Cr Count</th><th>Debits</th><th>Credits</th><th>Closing Bal</th></tr><tr><td>${inr(open)}</td><td>${dr.length}</td><td>${cr.length}</td><td>${inr(dr.reduce((a, r) => a + r.amt, 0))}</td><td>${inr(cr.reduce((a, r) => a + r.amt, 0))}</td><td>${inr(close)}</td></tr></table>` }]);
  add('P10-in-hdfc-value-date-summary-end', 'bank', doc, L);
}

// P11 US fintech: newest first, signed amounts with $ and +, balance column.
{
  const open = 310.25;
  const L = ledger(open, [['2026-11-01', 'Direct deposit ACME INC', 1450.00], ['2026-11-03', 'Debit card purchase CHIPOTLE 2231', -14.85], ['2026-11-07', 'Transfer to Savings', -200.00],
    ['2026-11-12', 'Debit card purchase LYFT *RIDE', -22.40], ['2026-11-15', 'Direct deposit ACME INC', 1450.00], ['2026-11-21', 'ATM withdrawal', -60.00], ['2026-11-28', 'Debit card purchase APPLE.COM/BILL', -2.99]]);
  const close = L[L.length - 1].bal;
  const desc = [...L].reverse();
  const doc = html('', `<h1>Pebble</h1><p>Checking Account Statement  November 1, 2026 - November 30, 2026</p><p>Beginning balance $${m2(open)}  Ending balance $${m2(close)}</p>`,
    [{ title: 'Transactions', cols: [{ h: 'Transaction Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows: desc.map(r => [`${MON[p(r.date)[1] - 1]} ${p(r.date)[2]}, 2026`, r.desc, (r.amt < 0 ? '-$' : '+$') + m2(r.amt), '$' + m2(r.bal)]) }]);
  add('P11-us-fintech-newest-first-signed', 'bank', doc, desc);
}

// P12 Australia, numeric dd/mm/yyyy dates all with day <= 12 (only the period shows the order).
{
  const open = 5000.00;
  const L = ledger(open, [['2026-11-01', 'EFTPOS COLES 0771 MELBOURNE', -88.12], ['2026-11-03', 'SALARY ACME PTY LTD', 3100.00], ['2026-11-04', 'BPAY TELSTRA', -79.00], ['2026-11-06', 'TRANSFER TO 063-111 SAVINGS', -1000.00],
    ['2026-11-09', 'EFTPOS BUNNINGS 3321', -152.90], ['2026-11-10', 'DIRECT DEBIT ORIGIN ENERGY', -201.45], ['2026-11-12', 'VISA PURCHASE UBER EATS', -38.60]]);
  const close = L[L.length - 1].bal;
  const doc = html('', `<h1>Wattle Mutual</h1><p>Everyday Account  BSB 633-000</p><p>Statement period 01/11/2026 to 30/11/2026</p><p>Opening balance $${m2(open)}  Closing balance $${m2(close)}</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], rows: L.map(r => [dmyyyy(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)]) }]);
  add('P12-au-numeric-dmy-days-le-12', 'bank', doc, L);
}

// P13 US card crossing New Year, MM/DD dates, only a closing date printed.
{
  const prev = 880.00;
  const act = [['2025-12-09', 'HOME DEPOT #6612 DENVER CO', 143.22], ['2025-12-14', 'PAYMENT - THANK YOU', -880.00], ['2025-12-20', 'KING SOOPERS #12 DENVER', 96.45], ['2025-12-31', 'XCEL ENERGY', 77.10], ['2026-01-03', 'REI #22 DENVER CO', 64.99]];
  const neu = Math.round((prev + act.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const doc = html('', `<h1>Front Range Credit Union Visa</h1><p>Statement Closing Date: 01/06/2026</p>
    <table class="sum"><tr><td>Previous Balance</td><td class="r">$${m2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${m2(neu)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Credit Limit</td><td class="r">$5,000.00</td></tr></table>`,
    [{ title: 'Transactions', cols: [{ h: 'Trans Date' }, { h: 'Post Date' }, { h: 'Reference Number' }, { h: 'Description' }, { h: 'Amount', r: 1 }],
       rows: act.map((x, i) => [mdS(x[0]), mdS(x[0]), '2469216' + (5550 + i) + '0012', x[1], (x[2] < 0 ? '-' : '') + m2(x[2])]) }]);
  add('P13-us-card-new-year-closing-date-only', 'card', doc, act.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}

// P14 US card with foreign-currency detail lines under some rows.
{
  const prev = 0;
  const act = [['2026-10-02', 'HOTEL LUTETIA PARIS FR', 287.45, 'EURO\n245.67 X 1.170065 (EXCHG RATE)'], ['2026-10-03', 'RATP PARIS FR', 12.87, 'EURO\n11.00 X 1.170000 (EXCHG RATE)'], ['2026-10-05', 'FOREIGN TRANSACTION FEE', 9.01, ''], ['2026-10-10', 'WHOLE FOODS #10 BOSTON MA', 66.20, '']];
  const neu = Math.round(act.reduce((a, x) => a + x[2], 0) * 100) / 100;
  const rows = []; for (const x of act) { rows.push([mdS(x[0]), x[1], m2(x[2])]); if (x[3]) rows.push(['', x[3].replace('\n', ' '), '']); }
  const doc = html('', `<h1>Harbor Bank World Mastercard</h1><p>Opening/Closing Date 09/28/26 - 10/27/26</p>
    <table class="sum"><tr><td>Previous Balance</td><td class="r">$0.00</td></tr><tr><td>Purchases</td><td class="r">+$${m2(neu)}</td></tr><tr><td>New Balance</td><td class="r">$${m2(neu)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$35.00</td></tr></table>`,
    [{ title: 'ACCOUNT ACTIVITY', cols: [{ h: 'Date of Transaction' }, { h: 'Merchant Name or Transaction Description' }, { h: '$ Amount', r: 1 }], rows }]);
  add('P14-us-card-fx-detail-lines', 'card', doc, act.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}

// P15 UK statement, two pages, dd/mm/yy, brought/carried forward, signed balance, money in/out totals.
{
  const open = 1210.00;
  const raw = []; const descs = ['CARD PAYMENT ASDA SUPERSTORE', 'DD THAMES WATER', 'FPI ACME LTD WAGES', 'CARD PAYMENT COSTA COFFEE', 'SO MR K PATEL', 'DD VODAFONE LTD', 'CASH MACHINE HIGH ST', 'CARD PAYMENT DELIVEROO'];
  const amts = [-62.18, -38.50, 1650.00, -4.35, -250.00, -27.00, -80.00, -21.48];
  for (let i = 0; i < 16; i++) raw.push([`2026-09-${String(i + 2).padStart(2, '0')}`, descs[i % 8] + (i >= 8 ? ' 2' : ''), amts[i % 8]]);
  const L = ledger(open, raw);
  const close = L[L.length - 1].bal;
  const row = r => [dmyy(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)];
  const cols = [{ h: 'Date' }, { h: 'Details' }, { h: 'Money out £', r: 1 }, { h: 'Money in £', r: 1 }, { h: 'Balance £', r: 1 }];
  const tin = L.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0), tout = -L.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0);
  const doc = html('', `<h1>Pennine Building Society</h1><p>Statement period 01/09/26 to 30/09/26</p><p>Total money in £${m2(tin)}   Total money out £${m2(tout)}</p>`,
    [{ cols, rows: [['01/09/26', 'BALANCE BROUGHT FORWARD', '', '', m2(open)], ...L.slice(0, 9).map(row), ['', 'BALANCE CARRIED FORWARD', '', '', m2(L[8].bal)]] },
     { pageBreak: 1, cols, rows: [['', 'BALANCE BROUGHT FORWARD', '', '', m2(L[8].bal)], ...L.slice(9).map(row), ['30/09/26', 'BALANCE CARRIED FORWARD', '', '', m2(close)]] }]);
  add('P15-uk-bs-two-page-bf-cf-ddmmyy', 'bank', doc, L);
}

// P16 card statement with weak clues only (business Visa, "Statement of account").
{
  const prev = 2045.00;
  const act = [['2026-10-02', 'DELL MARKETING LP', 1299.00], ['2026-10-06', 'PAYMENT RECEIVED', -2045.00], ['2026-10-09', 'OFFICE DEPOT #221', 84.17], ['2026-10-15', 'GOOGLE *GSUITE', 72.00], ['2026-10-20', 'ADOBE *CREATIVE CLD', 59.99]];
  const neu = Math.round((prev + act.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const doc = html('', `<h1>Visa Business Statement of Account</h1><p>Billing period 09/26/2026 - 10/25/2026</p>
    <table class="sum"><tr><td>Previous balance</td><td class="r">${m2(prev)}</td></tr><tr><td>New balance</td><td class="r">${m2(neu)}</td></tr></table>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: act.map(x => [mdS(x[0]), x[1], x[2] < 0 ? m2(x[2]) + ' CR' : m2(x[2])]) }]);
  add('P16-card-weak-clues-cr', 'card', doc, act.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}

// P17 US checking with a daily balance summary table after transactions (no balance column in transactions).
{
  const open = 1000.00;
  const raw = [['2026-10-01', 'MOBILE DEPOSIT', 500.00], ['2026-10-01', 'POS DEBIT WALGREENS #1121', -23.45], ['2026-10-04', 'ACH DEBIT GEICO AUTO', -131.20], ['2026-10-08', 'POS DEBIT 24 HOUR FITNESS', -39.99],
    ['2026-10-12', 'ACH CREDIT IRS TREAS 310 TAX REF', 812.00], ['2026-10-19', 'POS DEBIT 99 CENTS ONLY #12', -7.61], ['2026-10-26', 'CHECK 0311', -95.00]];
  const L = ledger(open, raw);
  const close = L[L.length - 1].bal;
  const days = [...new Set(L.map(r => r.date))].map(d => [mdS(d), m2(L.filter(r => r.date === d).slice(-1)[0].bal)]);
  const doc = html('', `<h1>Golden Gate Savings</h1><p>Statement Period 10/01/2026 - 10/31/2026</p><p>Beginning Balance $${m2(open)}</p><p>Ending Balance $${m2(close)}</p>`,
    [{ title: 'Transactions', cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Debits', r: 1 }, { h: 'Credits', r: 1 }], rows: L.map(r => [mdS(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '']) },
     { title: 'Daily Balance Summary', cols: [{ h: 'Date' }, { h: 'Balance', r: 1 }], rows: days }]);
  add('P17-us-daily-balance-summary-numeric-desc', 'bank', doc, L);
}

// P18 US checking, signed Amount column, no balances printed at all except summary totals in/out.
{
  const raw = [['2026-11-03', 'DEPOSIT REF 88123', 1200.00], ['2026-11-05', 'POS PURCHASE BEST BUY 00112', -349.99], ['2026-11-10', 'ACH PMT VERIZON WIRELESS', -88.00], ['2026-11-17', 'POS PURCHASE ALDI 4471', -52.33]];
  const tin = 1200.00, tout = 349.99 + 88 + 52.33;
  const doc = html('', `<h1>Prairie State Bank</h1><p>Statement Period 11/01/2026 - 11/30/2026</p><p>Total Deposits ${m2(tin)}</p><p>Total Withdrawals ${m2(tout)}</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows: raw.map(x => [mdS(x[0]), x[1], (x[2] < 0 ? '-' : '') + m2(x[2])]) }]);
  add('P18-us-inout-totals-only', 'bank', doc, raw.map(([date, desc, amt]) => ({ date, desc, amt })));
}

for (const pr of probes) {
  fs.writeFileSync(here + 'html/' + pr.name + '.html', pr.doc);
  fs.writeFileSync(here + 'expected/' + pr.name + '.json', JSON.stringify({ kind: pr.kind, rows: pr.rows }, null, 1));
}
console.log(probes.length + ' probes written');
// P25 (added after first run) same card with two utility charges paid through Paymentus, whose names contain "payment".
{ const before = probes.length; cardChase('P25-us-card-paymentus-utility-charges', { merch1: 'PAYMENTUS*AUSTIN ENERGY 877-3107', merch2: 'PAYMENTUS*CITY OF AUSTIN UTIL' });
  const pr = probes[before]; fs.writeFileSync(here + 'html/' + pr.name + '.html', pr.doc); fs.writeFileSync(here + 'expected/' + pr.name + '.json', JSON.stringify({ kind: pr.kind, rows: pr.rows }, null, 1)); }
