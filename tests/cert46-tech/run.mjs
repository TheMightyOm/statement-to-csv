// cert46 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps extracted text of names given.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => cases.push({ name, real, expect: L, html, o });
const r2 = v => Math.round(v * 100) / 100;
// 'MM-DD|description|holder-signed amount', one per line, in printed order
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: (d.length > 5 ? d : '2026-' + d), s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };
const last = R => R[R.length - 1].b;
const sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, dot = d => `${D(d).d}.${D(d).m}.${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`;
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, PB = '<div class="pb"></div>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };

// ================================================================ United States
{ const L = rows(`11-02|Direct Deposit ACME CORP PAYROLL|2450
 11-05|Bill Payment CITY WATER DEPT|-88.14
 11-12|Debit Card Purchase TRADER JOES #512|-61.27
 11-16|Check Paid #1044|-900
 11-30|Dividend Received GOVERNMENT CASH RESERVES|7.31`), R = bank(5120.4, L);
add('us-cash-management-brokerage', 1, L, doc(`${h1('Cash Management Account')}${m('November 1, 2026 - November 30, 2026')}${kv([['Beginning Balance', '$5,120.40'], ['Ending Balance', '$' + n2(last(R))]])}
<h3>Activity</h3>${tx(['Settlement Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const L = rows(`11-03|Express Checkout Payment|116.21
 11-09|Express Checkout Payment|46.05
 11-15|General Withdrawal to bank|-150
 11-21|Payment Refund|-12.5`); const gross = [120, 47.7, -150, -12.5], fee = [-3.79, -1.65, 0, 0];
add('us-payment-processor-gross-fee-net', 1, L, doc(`${h1('Merchant Account Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '200.00'], ['Ending balance', n2(200 + sum(L))]])}
${tx(['Date', 'Description', 'Currency', '>Gross', '>Fee', '>Net'], L.map((r, i) => [us(r.d), r.s, 'USD', sg(gross[i]), sg(fee[i]), sg(r.v)]))}`), { bal: [200, r2(200 + sum(L))] }); }
{ const L = rows(`11-02|Employer Contribution|150
 11-02|Employee Contribution|125
 11-11|CVS PHARMACY 0231|-34.88
 11-20|DR SMITH DENTAL|-210
 11-30|Interest|0.42`), R = bank(1830.05, L);
add('us-hsa-contributions-distributions', 1, L, doc(`${h1('Health Savings Account Statement')}${m('Statement Period: 11/01/2026 to 11/30/2026')}${kv([['Beginning Balance', '$1,830.05'], ['Ending Balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Contributions', '>Distributions', '>Balance'], R.map(r => [us(r.d), r.s, inn(r), out(r), n2(r.b)]))}`)); }
{ const L = rows(`11-24|Transfer from checking ...4410|100
 11-17|Transfer from checking ...4410|100
 11-10|Transfer from checking ...4410|100
 11-03|Transfer from checking ...4410|100`); const b = [1400, 1300, 1200, 1100];
add('us-savings-equal-transfers-newest-first', 1, L, doc(`${h1('Online Savings')}${m('Transactions from 11/01/2026 to 11/30/2026')}${m('Current balance $1,400.00')}
${tx(['Date', 'Description', '>Amount', '>Balance'], L.map((r, i) => [us(r.d), r.s, '$' + n2(r.v), '$' + n2(b[i])]))}`), { bal: [1000, 1400] }); }
{ const L = rows(`11-01|Payment Due - Principal, Interest and Escrow|-1912.4
 11-09|Payment Received - Thank You|1912.4
 11-17|Late Charge|-47.81
 11-20|Late Charge Payment|47.81`);
add('us-mortgage-charges-payments', 1, L, doc(`${h1('Mortgage Statement')}${m('Statement Date: 11/30/2026')}${kv([['Outstanding Principal', '$241,204.18'], ['Interest Rate', '6.125%'], ['Escrow Balance', '$3,120.77'], ['Amount Due 12/01/2026', '$1,912.40']])}
<h3>Transaction Activity (11/01/2026 to 11/30/2026)</h3>${tx(['Date', 'Description', '>Charges', '>Payments'], L.map(r => [us(r.d), r.s, r.v < 0 ? '$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '']))}`)); }
{ const L = rows(`11-10|PAYMENT|162.5
 11-10|INTEREST|-21.17
 11-25|EXTRA PAYMENT|50`), R = owed(4200, L);
add('us-savings-secured-loan-lender-signed', 1, L, doc(`${h1('Savings Secured Loan Statement')}${m('Statement Period 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$4,200.00'], ['New Balance', '$' + n2(last(R))], ['Next Payment 12/10/2026', '$162.50']])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(-r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-05|LOAN PAYMENT|310
 11-05|INTEREST|-44.02
 11-19|LOAN PAYMENT|310`), R = owed(9875.6, L);
add('us-credit-union-loan-with-share-balance-line', 1, L, doc(`${h1('Member Loan Statement')}${m('Member 118204 &nbsp; Statement period 11/01/2026 - 11/30/2026')}${kv([['Regular Shares 0001 available', '$25.00'], ['Vehicle Loan 0070 previous balance', '$9,875.60'], ['Vehicle Loan 0070 new balance', '$' + n2(last(R))]])}
<h3>Vehicle Loan 0070</h3>${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(-r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-28|BLUE BOTTLE COFFEE|-6.5
 11-26|DELTA AIR 0062341|-318.2
 11-20|AUTOMATIC PAYMENT - THANK YOU|540.11
 11-14|WHOLE FOODS MKT|-92.33
 11-04|NETFLIX.COM|-15.49`); const o = 540.11;
add('us-card-online-activity-category-type-newest-first', 1, L, doc(`${h1('Freedom Card Activity')}${m('Nov 1, 2026 - Nov 30, 2026')}${kv([['Previous balance', '$540.11'], ['New balance', '$' + n2(o - sum(L))], ['Available credit', '$7,200.00']])}
${tx(['Transaction Date', 'Post Date', 'Description', 'Category', 'Type', '>Amount'], L.map(r => [us(r.d), us(r.d), r.s, r.v > 0 ? '' : 'Shopping', r.v > 0 ? 'Payment' : 'Sale', sg(r.v)]))}`), { card: true }); }
{ const L = rows(`11-15|Autopay Payment|285.4
 11-15|Autopay Payment|114.6`); const pr = [201.1, 80.35], it = [84.3, 34.25];
add('us-student-loan-principal-interest-total', 1, L, doc(`${h1('Student Loan Billing Statement')}${m('Statement Date 11/30/2026')}${kv([['Current Balance', '$28,114.02'], ['Regular Monthly Payment', '$400.00']])}
<h3>Payment History</h3>${tx(['Date', 'Description', '>Principal', '>Interest', '>Fees', '>Total'], L.map((r, i) => [us(r.d), r.s, '$' + n2(pr[i]), '$' + n2(it[i]), '$0.00', '$' + n2(r.v)]))}`)); }
{ const L = rows(`11-02|DIRECT DEPOSIT STAFFMARK|612.08
 11-03|PURCHASE QUIKTRIP 0412 TULSA OK|-31.4
 11-05|ATM WITHDRAWAL 7-ELEVEN TULSA OK|-60
 11-05|ATM FEE|-2.5
 11-19|MERCHANT REFUND TARGET|18.76`), R = bank(14.22, L);
add('us-payroll-card-plus-minus-dollar', 1, L, doc(`${h1('Payroll Card Statement')}${m('Statement Period 11/01/2026 - 11/30/2026')}${kv([['Starting Balance', '$14.22'], ['Ending Balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, (r.v < 0 ? '-$' : '+$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const A = rows(`11-04|REMOTE DEPOSIT|8450
 11-18|WIRE IN GLOBEX LLC|12000`), B = rows(`11-06|ACH PAYROLL SERVICE|-9120.44
 11-20|ACH STATE TAX|-1310`), C = rows(`11-10|Check 2051|-640
 11-23|Check 2053|-75.25`), L = [...A, ...B, ...C]; const t = (c, l) => tx(['Date', '>Amount', 'Description', 'Bank Reference'], l.map((r, i) => [usS(r.d), n2(r.v), r.s, '8801' + (4410 + i * 7 + c)]));
add('us-business-analyzed-amount-before-description', 1, L, doc(`${h1('Business Analyzed Checking')}${m('Statement Period 11/01/2026 through 11/30/2026')}${kv([['Beginning Ledger Balance', '$22,310.00'], ['Ending Ledger Balance', '$' + n2(22310 + sum(L))]])}
<h3>Deposits and Other Credits</h3>${t(0, A)}<h3>Withdrawals and Other Debits</h3>${t(40, B)}<h3>Checks Paid</h3>${tx(['Date', '>Amount', 'Check Number'], C.map(r => [usS(r.d), n2(r.v), r.s.slice(6)]))}`), { bal: [22310, r2(22310 + sum(L))] }); }
{ const L = rows(`11-02|Interest Credit|18.44
 11-09|Withdrawal of Interest|-18.44
 11-30|Interest Credit|17.86`), R = bank(5000, L);
add('us-certificate-interest-in-and-out', 1, L, doc(`${h1('Certificate of Deposit Statement')}${m('Statement Period 11/01/2026 - 11/30/2026 &nbsp; Matures 08/14/2027 &nbsp; APY 4.30%')}${kv([['Opening Balance', '5,000.00'], ['Closing Balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|HOME DEPOT 0451|-212.6
 11-08|LOWES 1182|-88
 11-12|PAYMENT - THANK YOU|400
 11-21|SHERWIN WILLIAMS|-134.9`), o = 655.1;
const half = l => tx(['Date', 'Description', '>Amount'], l.map(r => [usS(r.d), r.s, sg(-r.v)]));
add('us-card-two-columns-side-by-side', 0, L, doc(`${h1('Costco-style Rewards Card')}${m('Billing Period 11/01/26-11/30/26')}${kv([['Previous balance', '$655.10'], ['New balance', '$' + n2(o - sum(L))], ['Minimum payment due', '$41.00'], ['Payment due date', '12/25/26']])}
<div style="display:flex;gap:26px"><div style="flex:1">${half(L.slice(0, 2))}</div><div style="flex:1">${half(L.slice(2))}</div></div>`), { card: true }); }
{ const L = rows(`11-01|Service Charge|-35
 11-01|Service Charge Waived|35
 11-06|Merchant Bankcard Deposit|1840.5
 11-13|ADP Payroll Fees|-64.18
 11-27|Square Inc Deposit|902.11`), R = bank(-120.75, L);
add('us-business-starts-overdrawn-angle-negative', 1, L, doc(`${h1('Small Business Checking')}${m('Statement period November 1 - November 30, 2026')}${kv([['Beginning balance on November 1', '-$120.75'], ['Ending balance on November 30', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Additions', '>Subtractions', '>Balance'], R.map(r => [usS(r.d), r.s, inn(r), out(r), sg(r.b)]))}`)); }

// ================================================================ United Kingdom
{ const L = rows(`11-27|Invoice 118 Harrow Ltd|1250
 11-24|Amazon.co.uk|-43.99
 11-18|HMRC VAT|-612
 11-11|Tide Card Fuel Shell|-55.1
 11-03|Invoice 117 Harrow Ltd|800`); let b = r2(2000 + sum(L)); const R = L.map(r => { const x = { ...r, b }; b = r2(b - r.v); return x; });
add('uk-business-app-paid-in-first-newest-first', 1, L, doc(`${h1('Business Current Account')}${m('Sort code 04-06-05 &nbsp; Statement 1 Nov 2026 - 30 Nov 2026')}${kv([['Balance on 1 Nov 2026', '£2,000.00'], ['Balance on 30 Nov 2026', '£' + n2(R[0].b)]])}
${tx(['Date', 'Transaction type', 'Details', '>Paid in (£)', '>Paid out (£)', '>Balance (£)'], R.map(r => [dMy(r.d), r.v > 0 ? 'Domestic Transfer' : 'Card Transaction', r.s, inn(r), out(r), n2(r.b)]))}`)); }
{ const L = rows(`11-01|Monthly payment|850
 11-15|Overpayment|200
 11-30|Interest|-512.33`), R = owed(148200, L);
add('uk-offset-mortgage-lender-signed', 1, L, doc(`${h1('Offset Mortgage Statement')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Offset savings balance', '£12,400.00'], ['Opening balance', '£148,200.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount (£)', '>Balance (£)'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-02|CONTACTLESS TESCO CARD ENDING 4821|-23.1
 11-02|PURCHASE BOOTS CARD ENDING 4821|-11.45
 11-05|BGC SALARY NORTHGATE|1900
 11-05|PURCHASE TFL CARD ENDING 4821|-8.2
 11-19|DD THAMES WATER|-41`), R = bank(640.3, L), f = once(dM);
add('uk-date-once-card-ending-in-description', 1, L, doc(`${h1('Current Account Statement')}${m('1 November 2026 to 30 November 2026 &nbsp; Sort code 20-11-02')}${kv([['Opening balance', '£640.30'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1] && R[i + 1].d === r.d ? '' : n2(r.b)]))}`)); }
{ const L = rows(`11-02|DD COUNCIL TAX|-142
 11-02|PURCHASE CURRYS CARD ENDING 4821|-59.99
 11-02|REFUND CURRYS CARD ENDING 4821|59.99
 11-05|BGC SALARY NORTHGATE|1900
 11-19|DD THAMES WATER|-41`), R = bank(640.3, L), f = once(dM);
add('uk-date-once-same-day-refund-card-ending', 0, L, doc(`${h1('Current Account Statement')}${m('1 November 2026 to 30 November 2026 &nbsp; Sort code 20-11-02')}${kv([['Opening balance', '£640.30'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1] && R[i + 1].d === r.d ? '' : n2(r.b)]))}`)); }
{ const L = rows(`11-02|Top-up by *4410|200
 11-04|Pret A Manger<br>To: Pret A Manger, London<br>Card: 4165**2210|-7.85
 11-09|Hotel Lisboa<br>Rate £1.00 = €1.17 (ECB rate £1.00 = €1.18)<br>To: Hotel Lisboa, Lisbon &nbsp; €140.40|-120
 11-21|Transfer to MR J PATEL|-35.5`), R = bank(61.2, L);
add('uk-fintech-app-fx-sublines-product-summary', 1, L, doc(`${h1('GBP Statement')}${m('Generated on the 1 Dec 2026')}<h3>Balance summary</h3>${tx(['Product', '>Opening balance', '>Money out', '>Money in', '>Closing balance'], [['Account (Current Account)', '£61.20', '£163.35', '£200.00', '£' + n2(last(R))], ['Total', '£61.20', '£163.35', '£200.00', '£' + n2(last(R))]])}
<h3>Account transactions from 1 November 2026 to 30 November 2026</h3>${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [`${+D(r.d).d} ${D(r.d).mon} 2026`, r.s, r.v < 0 ? '£' + n2(r.v) : '', r.v > 0 ? '£' + n2(r.v) : '', '£' + n2(r.b)]))}`)); }
{ const L = rows(`11-03|Cheque 000412|500
 11-10|Cash withdrawal, Leeds branch|-120
 11-30|Interest|3.18`), R = bank(8120, L);
add('uk-building-society-invested-withdrawn', 1, L, doc(`${h1('Building Society Branch Saver')}${m('Statement period 01/11/2026 - 30/11/2026')}${kv([['Balance brought forward', '8,120.00'], ['Balance carried forward', n2(last(R))]])}
${tx(['Date', 'Details', '>Withdrawn', '>Invested', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|MR A KHAN AND MRS S KHAN<br>FASTER PAYMENT FROM S KHAN<br>REF HOUSEHOLD|750
 11-03|DIRECT DEBIT OCTOPUS ENERGY<br>A-7712BD14<br>MANDATE 0019|-131.2
 11-09|STANDING ORDER NURSERY FEES|-420
 11-13|CARD PAYMENT SAINSBURYS<br>LEEDS GB|-88.76
 11-20|FASTER PAYMENT FROM A KHAN|750
 11-27|CASH MACHINE LEEDS STN|-60`), R = bank(212.09, L), H = ['Date', 'Description', '>Money Out', '>Money In', '>Balance'], f = r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)];
add('uk-joint-two-pages-three-line-wraps', 1, L, doc(`${h1('Joint Current Account')}${m('Mr A Khan &amp; Mrs S Khan')}${m('01 November 2026 to 30 November 2026')}${kv([['Start balance', '£212.09'], ['End balance', '£' + n2(last(R))]])}
${tx(H, R.slice(0, 3).map(f))}${m('Continued')}${PB}${h1('Joint Current Account')}${m('Page 2 of 2')}${tx(H, R.slice(3).map(f))}`)); }
{ const L = rows(`11-05|MARKS AND SPENCER|-54.2
 11-11|PAYMENT RECEIVED|180
 11-17|TRAINLINE|-73.6
 11-29|INTEREST|-3.05`), o = 310.44;
add('uk-credit-card-money-in-out-columns', 1, L, doc(`${h1('Credit Card Statement')}${m('Statement date 30 November 2026')}${kv([['Previous balance', '£310.44'], ['New balance', '£' + n2(o - sum(L))], ['Minimum payment', '£25.00'], ['Credit limit', '£4,000.00']])}
${tx(['Date', 'Description', '>Money in', '>Money out'], L.map(r => [dM(r.d), r.s, inn(r), out(r)]))}`), { card: true }); }
{ const L = rows(`11-02|Subs - Member 14|25
 11-06|Hall hire November|-180
 11-14|Grant - Borough Council|1500
 11-25|Insurance premium|-212.4`), R = bank(934.18, L);
add('uk-charity-payments-deposits-columns', 1, L, doc(`${h1("Treasurer's Account")}${m('Period 01/11/2026 to 30/11/2026 &nbsp; Sort code 30-90-12')}${kv([['Opening balance', '934.18'], ['Closing balance', n2(last(R))]])}
${tx(['Date', 'Details', '>Payments', '>Deposits', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

// ================================================================ Canada
{ const L = rows(`11-03|LOBLAWS 1029 TORONTO ON|-84.6
 11-07|B&H PHOTO NEW YORK NY|-171.33
 11-12|PAYMENT - THANK YOU|300
 11-24|UBER CANADA|-22.15`), o = 402.77, fx = ['', '122.50 USD', '', ''];
add('ca-card-foreign-amount-column', 1, L, doc(`${h1('Travel Mastercard')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', '$402.77'], ['New balance', '$' + n2(o - sum(L))], ['Minimum payment', '$10.00'], ['Credit limit', '$6,000.00']])}
${tx(['Trans Date', 'Post Date', 'Description', '>Foreign Amount', '>Amount ($)'], L.map((r, i) => [Md(r.d), Md(r.d), r.s, fx[i], sg(-r.v)]))}`), { card: true }); }
{ const L = rows(`11-04|TRANSFER TO CHQ|-2000
 11-16|PYMT FROM CHQ|650
 11-30|INTEREST|-71.88`), R = bank(-14250.1, L), od = v => n2(v) + ' OD';
add('ca-line-of-credit-od-balances-date-after', 1, L, doc(`${h1('Personal Line of Credit')}${m('Statement From - To: OCT 31/26 - NOV 30/26')}
${tx(['Description', '>Withdrawals', '>Deposits', 'Date', '>Balance'], [['STARTING BALANCE', '', '', 'OCT 31', od(14250.1)], ...R.map(r => [r.s, out(r), inn(r), `${D(r.d).mon.toUpperCase()} ${D(r.d).d}`, od(r.b)])])}`)); }
{ const L = rows(`11-02|Direct deposit from NORTHWIND INC|1820.4
 11-05|Interac e-Transfer® Out to J. Roy|-250
 11-15|Purchase METRO 221 MONTREAL|-64.09
 11-30|Interest earned|2.11`), R = bank(905.5, L);
add('ca-cash-account-iso-dates-cad-headings', 1, L, doc(`${h1('Chequing statement')}${m('2026-11-01 - 2026-11-30')}${kv([['Opening balance', '$905.50'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Posted date', 'Description', '>Amount (CAD)', '>Balance (CAD)'], R.map(r => [r.d, r.d, r.s, (r.v < 0 ? '–$' : '$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const L = rows(`11-06|WIRE TSF FROM ORION TRADING|4200
 11-13|CHEQUE 0031|-1150
 11-30|MONTHLY FEE|-6`), R = bank(3010.25, L);
add('ca-us-dollar-account-usd-headings', 1, L, doc(`${h1('U.S. Dollar Chequing Account')}${m('For the period November 1, 2026 to November 30, 2026')}${kv([['Opening balance', 'US$3,010.25'], ['Closing balance', 'US$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Withdrawals (US$)', '>Deposits (US$)', '>Balance (US$)'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const A = rows(`11-05|PAYROLL DEP|1200
 11-12|POS PURCHASE SOBEYS|-77.3`), B = rows(`11-30|DIVIDEND|1.25`), RA = bank(300, A), RB = bank(500, B);
add('ca-credit-union-chequing-and-member-shares', 1, [...A, ...B], doc(`${h1('Member Statement')}${m('November 1, 2026 to November 30, 2026')}
<h3>Chequing Account 100-2214</h3>${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Nov 1', 'Opening Balance', '', '', '300.00'], ...RA.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)])])}
<h3>Member Shares 100-0001</h3>${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Nov 1', 'Opening Balance', '', '', '500.00'], ...RB.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)])])}`)); }
{ const L = rows(`11-01|Regular payment|1105.6
 11-15|Regular payment|1105.6
 11-15|Property tax instalment|-310
 11-30|Interest|-988.14`), R = owed(312400, L);
add('ca-mortgage-debit-credit-owed-balance', 1, L, doc(`${h1('Mortgage Account Statement')}${m('November 1, 2026 to November 30, 2026')}${kv([['Opening principal balance', '$312,400.00'], ['Closing principal balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-02|VISA DEBIT PURCHASE CARD 9921<br>WOOLWORTHS 1420 NEWTOWN<br>EFFECTIVE DATE 31 OCT 2026|-96.35
 11-04|PAY/SALARY FROM BRIGHTWATER PTY|2210.44
 11-10|ANZ INTERNET BANKING BPAY AGL ENERGY {41220}|-184.2
 11-30|CREDIT INTEREST PAID|1.02`), R = bank(1402.88, L);
add('au-everyday-effective-date-lines-blank-cells', 1, L, doc(`${h1('Everyday Account Statement')}${m('Branch Number (BSB) 012-345 &nbsp; 01 NOVEMBER 2026 TO 30 NOVEMBER 2026')}${kv([['Opening Balance:', '$1,402.88'], ['Closing Balance:', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction Details', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['2026', '', '', '', ''], ['01 NOV', 'OPENING BALANCE', '', '', '1,402.88'], ...R.map(r => [dM(r.d).toUpperCase(), r.s, r.v < 0 ? n2(r.v) : 'blank', r.v > 0 ? n2(r.v) : 'blank', n2(r.b)]), ['', 'TOTALS AT END OF PERIOD', '$280.55', '$2,211.46', '$' + n2(last(R))]])}`)); }
{ const L = rows(`11-03|Coles|-54.1
 11-03|Myki top up|-20
 11-05|Salary Acme|1500
 11-21|Rent|-900`), R = bank(820, L), days = [['Tuesday, 3 November 2026', R.slice(0, 2)], ['Thursday, 5 November 2026', R.slice(2, 3)], ['Saturday, 21 November 2026', R.slice(3)]];
add('au-app-bank-date-as-heading-row', 1, L, doc(`${h1('Transaction Account Statement')}${m('1 November 2026 to 30 November 2026 &nbsp; BSB 633-123')}${kv([['Opening balance', '$820.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Time', 'Description', '>Amount', '>Balance'], days.flatMap(([d, l]) => [[`<b>${d}</b>`, '', '', ''], ...l.map(r => ['10:24am', r.s, (r.v < 0 ? '-$' : '+$') + n2(r.v), '$' + n2(r.b)])]))}`)); }
{ const L = rows(`11-04|QANTAS AIRWAYS MASCOT|-412
 11-08|BUNNINGS 6421|-61.9
 11-18|PAYMENT RECEIVED, THANK YOU|700
 11-22|OFFICEWORKS REFUND|24.95`), o = 830.05;
add('au-credit-card-amount-A-dollar-heading', 1, L, doc(`${h1('Low Rate Credit Card')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$830.05'], ['Closing balance', '$' + n2(o - sum(L))], ['Minimum payment due', '$25.00'], ['Payment due date', '24 Dec 2026']])}
${tx(['Date', 'Transaction details', '>Amount (A$)'], L.map(r => [dM(r.d), r.s, r.v > 0 ? n2(r.v) + '-' : n2(r.v)]))}`), { card: true }); }
{ const L = rows(`11-05|Direct Debit Repayment|412
 11-30|Interest Charged|-96.2
 11-30|Loan Service Fee|-10`), R = bank(-15230.6, L);
add('au-car-loan-dr-balances-debit-credit', 1, L, doc(`${h1('Car Loan Statement')}${m('Statement Period 1/11/2026 - 30/11/2026')}${kv([['Opening Balance', '$15,230.60 DR'], ['Closing Balance', '$' + n2(last(R)) + ' DR']])}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR']))}`)); }
{ const L = rows(`11-02|Automatic Payment Rent J SMITH|-420
 11-05|Direct Credit WAGES KIWI FREIGHT|1180.5
 11-05|EFTPOS PAK N SAVE PETONE|-133.27
 11-16|EFTPOS Z ENERGY|-74
 11-30|Unarranged Overdraft Fee|-3`), R = bank(251.77, L), f = once(dM);
add('nz-everyday-type-and-details-overdrawn', 1, L, doc(`${h1('Everyday Account Statement')}${m('Account number 06-0501-0123456-00 &nbsp; 1 November 2026 - 30 November 2026')}
${tx(['Date', 'Type &amp; details', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'Opening balance', '', '', '251.77'], ...R.map(r => [f(r.d), r.s, out(r), inn(r), r.b < 0 ? n2(r.b) + ' OD' : n2(r.b)]), ['30 Nov', 'Closing balance', '', '', n2(last(R))]])}`)); }
{ const L = rows(`11-06|Loan repayment|890
 11-20|Loan repayment|890
 11-30|Interest|-1204.55`), R = owed(389000, L);
add('nz-home-loan-repayment-account-named', 1, L, doc(`${h1('Home Loan Statement')}${m('Loan account 38-9011-0456789-01 &nbsp; 1 November 2026 to 30 November 2026')}${kv([['Repayment account', 'Everyday Account 38-9011-0456789-00'], ['Interest rate', '5.49% p.a.'], ['Opening balance', '$389,000.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, sg(-r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-03|Salary KIWI FREIGHT|2400
 11-04|Mitre 10 Petone|-310.2
 11-15|Credit card payment|-845.1
 11-30|Interest|-388.41`), R = bank(-62140, L);
add('nz-revolving-credit-negative-balances', 1, L, doc(`${h1('Revolving Credit Home Loan')}${m('1 November 2026 to 30 November 2026')}${kv([['Credit limit', '$80,000.00'], ['Opening balance', '-$62,140.00'], ['Closing balance', '-$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, sg(r.v), sg(r.b)]))}`)); }
{ const L = rows(`11-04|PAYMENT EXPRESS AUCKLAND|-24
 11-09|NEW WORLD THORNDON|-88.4
 11-23|AIR NEW ZEALAND|-159`), o = -600;
add('nz-credit-card-in-credit-payment-express-merchant', 0, L, doc(`${h1('Visa Platinum Statement')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$600.00 CR'], ['Closing balance', '$' + n2(o - sum(L)) + ' CR'], ['Credit limit', '$5,000.00'], ['Minimum payment due', '$0.00']])}
${tx(['Date', 'Transaction details', '>Amount'], L.map(r => [dM(r.d), r.s, n2(r.v)]))}`), { card: true }); }
{ const L = rows(`11-15|Interest credited|101.92
 11-15|Withholding tax|-17.84`), R = bank(30000, L);
add('nz-term-deposit-withholding-tax', 1, L, doc(`${h1('Term Deposit Statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '30,000.00'], ['Closing balance', n2(last(R))]])}
${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|POS TESCO STORES 6|-45.1
 11-02|POSC LUAS DUBLIN|-3
 11-06|SEPA CREDIT WAGES|1650
 11-18|DD ELECTRIC IRELAND|-132.08
 11-26|365 ONLINE TRANSFER M RYAN|-200`), R = bank(389.9, L), f = once(dMy);
add('ie-current-payments-dash-out-in', 1, L, doc(`${h1('Current Account')}${m('Statement date 30 Nov 2026 &nbsp; IBAN IE29 AIBK 9311 5212 3456 78')}
${tx(['Date', 'Transaction details', '>Payments - out', '>Payments - in', '>Balance'], [['31 Oct 2026', 'BALANCE FORWARD', '', '', '389.90'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1] && R[i + 1].d === r.d ? '' : n2(r.b)])])}`)); }
{ const L = rows(`11-03|VDP-LIDL IRELAND|-61.35
 11-03|VDA-CIRCLE K|-50
 11-09|*INET RENT NOV|-700
 11-12|GOV CHILD BENEFIT|140
 11-27|SALARY CORK CO CO|2105.6`), R = bank(480.2, L), f = once(dMy);
add('ie-current-euro-headings-dr-overdrawn', 1, L, doc(`${h1('Personal Bank Account')}${m('Statement of Account with branch, 1 Main Street &nbsp; Date of Statement 30 Nov 2026')}
${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], [['1 Nov 2026', 'BALANCE FORWARD', '', '', '480.20'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1] && R[i + 1].d === r.d ? '' : n2(r.b) + (r.b < 0 ? ' dr' : '')])])}`)); }
{ const L = rows(`11-05|CASH LODGED|2300
 11-12|CHQ 100214|-815.5
 11-24|EFT REVENUE COMMISSIONERS|-640
 11-30|QUARTERLY FEES|-32.7`), R = bank(5110, L);
add('ie-business-lodgements-column', 1, L, doc(`${h1('Business Current Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening Balance', '€5,110.00'], ['Closing Balance', '€' + n2(last(R))]])}
${tx(['Date', 'Particulars', '>Withdrawals', '>Lodgements', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|DUNNES STORES CORK|-72.4
 11-10|RYANAIR|-119.98
 11-16|PAYMENT RECEIVED - THANK YOU|250
 11-27|GOVERNMENT STAMP DUTY|-30`), o = 266.1;
add('ie-credit-card-cr-stamp-duty', 1, L, doc(`${h1('Visa Credit Card')}${m('Statement date 30 Nov 2026')}${kv([['Previous balance', '€266.10'], ['New balance', '€' + n2(o - sum(L))], ['Minimum payment due', '€10.00'], ['Payment due date', '22 Dec 2026']])}
${tx(['Transaction date', 'Posting date', 'Details', '>Amount €'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]))}`), { card: true }); }
{ const L = rows(`11-02|Gehalt Musterfirma GmbH|2310
 11-04|REWE Berlin|-43.27
 11-12|Miete November|-980
 11-20|Spotify|-10.99`), R = bank(655.4, L);
add('eu-app-bank-comma-euro-suffix', 1, L, doc(`${h1('Bank Statement')}${m('01.11.2026 until 30.11.2026 &nbsp; IBAN DE89 3704 0044 0532 0130 00')}
${tx(['Description', 'Booking Date', '>Amount'], L.map(r => [r.s, dot(r.d), (r.v < 0 ? '-' : '+') + comma(r.v) + '€']))}${kv([['Previous balance', '655,40€'], ['Your new balance', comma(last(R)) + '€']])}`), { bal: [655.4, last(R)] }); }
{ const L = rows(`11-24|Received money from Orion BV|900
 11-17|Card transaction of 25.00 GBP issued by Tfl London|-29.4
 11-05|Sent money to Ana Costa|-310`); const b = [1460.6, 560.6, 590];
add('eu-multicurrency-balance-date-under-description', 1, L, doc(`${h1('EUR statement')}${m('1 November 2026 [GMT] - 30 November 2026 [GMT]')}${m('EUR on 30 November 2026 &nbsp; 1,460.60 EUR')}
${tx(['Description', '>Incoming', '>Outgoing', '>Amount'], L.map((r, i) => [`${r.s}<br><span style="color:#666">${+D(r.d).d} November 2026 &nbsp; Transaction: TR-${88120 + i}</span>`, r.v > 0 ? n2(r.v) : '', r.v < 0 ? '-' + n2(r.v) : '', n2(b[i])]))}`)); }
{ const L = rows(`11-02|Albert Heijn 1021 Amsterdam|-38.15
 11-06|Tikkie J de Vries|22.5
 11-13|Vattenfall Klantenservice|-141
 11-25|Salaris Fietsfabriek BV|2480.33`), o = 1210.07;
add('eu-nl-debit-credit-word-column-comma', 1, L, doc(`${h1('Current Account Statement')}${m('Period 01-11-2026 to 30-11-2026 &nbsp; NL91 ABNA 0417 1643 00')}${kv([['Opening balance', '€ 1.210,07'], ['Closing balance', '€ ' + comma(o + sum(L))]])}
${tx(['Date', 'Name / Description', 'Debit/Credit', '>Amount (EUR)'], L.map(r => [D(r.d).d + '-' + D(r.d).m + '-' + D(r.d).y, r.s, r.v < 0 ? 'Debit' : 'Credit', comma(r.v)]))}`), { bal: [o, r2(o + sum(L))] }); }
{ const L = rows(`11-03|Card purchase MERCADONA VALENCIA|-57.8
 11-10|Direct debit IBERDROLA|-96.44
 11-20|Transfer received from LOPEZ SL|1320
 11-28|Card purchase RENFE|-41.1`), R = bank(2045.61, L);
add('eu-es-operation-date-value-date-item-comma', 1, L, doc(`${h1('Current account statement')}${m('Period: 01/11/2026 - 30/11/2026')}${kv([['Opening balance', '2.045,61 EUR'], ['Closing balance', comma(last(R)) + ' EUR']])}
${tx(['Operation date', 'Value date', 'Item', '>Amount', '>Balance'], R.map(r => [uk(r.d), uk(r.d), r.s, (r.v < 0 ? '-' : '') + comma(r.v), comma(r.b)]))}`)); }
{ const L = rows(`11-04|SEPA transfer to Hausverwaltung Kern|-870
 11-15|Salary Kern GmbH|2904.17
 11-23|Direct debit Stadtwerke|-112.6`), o = 1530.2;
add('eu-de-short-dotted-dates-debit-credit', 0, L, doc(`${h1('Statement of Account')}${m('Statement from 01.11.2026 to 30.11.2026')}${kv([['Old balance EUR', '+ 1.530,20'], ['New balance EUR', '+ ' + comma(o + sum(L))]])}
${tx(['Booking', 'Value', 'Transaction', '>Debit', '>Credit'], L.map(r => [`${D(r.d).d}.${D(r.d).m}.`, `${D(r.d).d}.${D(r.d).m}.`, r.s, r.v < 0 ? '- ' + comma(r.v) : '', r.v > 0 ? '+ ' + comma(r.v) : '']))}`), { bal: [o, r2(o + sum(L))] }); }

// ================================================================ India
{ const L = rows(`11-05|EMI RECEIVED THROUGH NACH|28450
 11-30|INTEREST DEBITED FOR NOV|-19876.42
 11-30|GST ON BOUNCE CHARGE|-90`), R = bank(-2450000, L);
add('in-home-loan-account-dr-balances', 1, L, doc(`${h1('Home Loan Account Statement')}${m('Statement from 01/11/2026 to 30/11/2026')}${kv([['Opening Balance', '24,50,000.00 Dr'], ['Closing Balance', lakh(last(R)) + ' Dr']])}
${tx(['Txn Date', 'Particulars', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Dr']))}`)); }
{ const L = rows(`11-03|SWIGGY BANGALORE|-642
 11-09|INDIGO AIRLINES GURGAON|-11250.5
 11-18|TELE TRANSFER CREDIT|15000
 11-26|AMAZON PAY INDIA|-2399`), o = 15210.4, pts = ['12', '225', '', '47'];
add('in-credit-card-reward-points-column', 1, L, doc(`${h1('Regalia Credit Card Statement')}${m('Statement Date: 30/11/2026')}${kv([['Previous Balance', lakh(o)], ['Total Dues', lakh(o - sum(L))], ['Minimum Amount Due', '1,200.00'], ['Payment Due Date', '20/12/2026']])}
<h3>Domestic Transactions</h3>${tx(['Date', 'Transaction Description', '>Reward Points', '>Amount (Rs.)'], L.map((r, i) => [uk(r.d), r.s, pts[i], lakh(r.v) + (r.v > 0 ? ' Cr' : '')]))}`), { card: true }); }
{ const L = rows(`11-02|UPI/631204/PAYTM/GROCERY|-450
 11-07|NEFT INFOSYS LTD SALARY|85000
 11-07|UPI/631988/RENT/LANDLORD|-22000
 11-22|ATM WDL MG ROAD|-5000`), R = bank(18420.75, L);
add('in-savings-txn-timestamp-in-date-column', 1, L, doc(`${h1('Savings Account Statement')}${m('01-Nov-2026 to 30-Nov-2026 &nbsp; IFSC KKBK0000123')}${kv([['Opening Balance', '18,420.75'], ['Closing Balance', lakh(last(R))]])}
${tx(['Txn Date', 'Description', 'Ref No.', '>Debit', '>Credit', '>Balance'], R.map((r, i) => [`${dMy(r.d)} 10:${31 + i}`, r.s, 'S' + (77120 + i), r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]))}`)); }

// ================================================================ multi-currency and hard edge cases
{ const A = rows(`11-04|Incoming payment Lufthansa|500
 11-12|Card purchase Berlin|-80`), B = rows(`11-06|Incoming payment Boeing|700
 11-19|Card purchase Seattle|-45.5`), RA = bank(1000, A), RB = bank(2000, B), T = (o, R) => tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [['01 Nov 2026', 'Balance brought forward', '', '', n2(o)], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov 2026', 'Balance carried forward', '', '', n2(last(R))]]);
add('uk-multicurrency-eur-and-usd-pockets', 1, [...A, ...B], doc(`${h1('Global Money Account')}${m('1 November 2026 to 30 November 2026')}<h3>EUR balance</h3>${T(1000, RA)}<h3>USD balance</h3>${T(2000, RB)}`)); }
{ const L = rows(`11-03|SQ *CORNER DELI|-14
 11-10|VENMO CASHOUT|200
 11-22|RENT CHECK 118|-950`), R = bank(1350, L);
add('edge-whole-dollar-amounts', 0, L, doc(`${h1('Checking Statement')}${m('11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$1,350'], ['Ending balance', '$' + last(R)]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, (r.v < 0 ? '-$' : '$') + Math.abs(r.v), '$' + r.b.toLocaleString('en-US')]))}`)); }
{ const L = rows(`11-02|DD GAS AND POWER|-88
 11-06|FASTER PAYMENT RECEIVED|60
 11-20|CARD PURCHASE ALDI|-31.4`), R = bank(-410.5, L);
add('edge-overdrawn-balance-printed-unsigned', 0, L, doc(`${h1('Current Account')}${m('1 November 2026 to 30 November 2026')}${m('Your account was overdrawn throughout this period. Balances in red are overdrawn.')}${kv([['Opening balance', '<span style="color:red">410.50</span>'], ['Closing balance', `<span style="color:red">${n2(last(R))}</span>`]])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), `<span style="color:red">${n2(r.b)}</span>`]))}`)); }
{ const L = rows(`11-03|WAGES|700
 11-08|ALDI STORES|-42.18
 11-19|CASH|-50`), R = bank(95.6, L);
add('edge-amount-with-C-and-D-letters', 0, L, doc(`${h1('Current Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '95.60 C'], ['Closing balance', n2(last(R)) + ' C']])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, n2(r.v) + (r.v < 0 ? ' D' : ' C'), n2(r.b) + ' C']))}`)); }
{ const L = rows(`11-05|PAYMENT|275
 11-05|INTEREST|-31.4
 11-19|PAYMENT|275`), o = 6120, c = r2(o - sum(L));
add('us-auto-loan-savings-rate-discount-no-running', 1, L, doc(`${h1('Auto Loan Statement')}${m('Statement Period 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$6,120.00'], ['New Balance', '$' + n2(c)], ['Relationship Checking 4410', 'Active']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(-r.v)]))}`)); }
{ const L = rows(`11-03|LOAN DISBURSEMENT|-8000
 11-17|INSTALMENT|640
 11-30|INTEREST|-52`), R = owed(0, L);
add('uk-business-loan-new-lender-signed', 1, L, doc(`${h1('Small Business Loan Statement')}${m('Period 01/11/2026 to 30/11/2026')}${kv([['Business Current Account', '20-11-02 11223344'], ['Opening balance', '£0.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`)); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}`);
console.log(`cert46: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
