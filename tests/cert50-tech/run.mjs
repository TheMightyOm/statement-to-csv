// cert50 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
// Expected rows are written from the account holder's side (money in positive) and were fixed before the tool was run.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => cases.push({ name, real, expect: L, html, o });
const r2 = v => Math.round(v * 100) / 100;
// 'MM-DD|description|holder-signed amount', one per line, in printed order
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: (d.length > 5 ? d : '2026-' + d), s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };   // money held
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };   // money owed
const last = R => R[R.length - 1].b, sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`;
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const cr = r => n2(r.v) + (r.v > 0 ? ' CR' : '');
const spc = v => n2(v).replace(/,/g, ' ');

// ================================================================ United States
{ const dep = rows(`11-06|DEPOSIT NORTHWIND PAYROLL|1840.22
 11-20|DEPOSIT NORTHWIND PAYROLL|1840.22
 11-25|COUNTER CREDIT|300`), atm = rows(`11-03|0341 DBT PURCHASE SHELL OIL|-46.1
 11-14|0341 ATM CASH 200 MAIN ST|-160`), oth = rows(`11-02|RIVERVIEW APTS WEB PMT|-1395
 11-17|COMCAST CABLE|-89.99`);
const o = 2210.45, c = r2(o + sum([...dep, ...atm, ...oth])), T = L => tx(['Date', '>Amount', 'Description'].map((x, i) => ['Date', 'Description', '>Amount'][i]), L.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-regional-balance-calculation-box-then-sections', 1, [...atm, ...oth, ...dep], doc(`${h1('One Deposit Checking')}${m('Beginning November 01, 2026 through November 30, 2026')}${h3('Balance Calculation')}
${kv([['Previous Balance', n2(o)], ['Checks', '.00 -'], ['Debits', n2(sum([...atm, ...oth])) + ' -'], ['Deposits &amp; Credits', n2(sum(dep)) + ' +'], ['Current Balance', n2(c) + ' =']])}
${h3('ATM/Purchases')}${T(atm)}${h3('Other Debits')}${T(oth)}${h3('Deposits &amp; Credits')}${T(dep)}`), { bal: [o, c] }); }
{ const wd = rows(`11-02|DEBIT CARD PURCHASE 10-30 HARRIS TEETER #211|-74.18
 11-09|ONLINE TRANSFER TO ****7120|-250
 11-16|DUKE ENERGY BILL PAY|-131.6
 11-30|MAINTENANCE FEE|-12`), dp = rows(`11-13|PIEDMONT HEALTH DIR DEP|2106.77
 11-24|MOBILE DEPOSIT|95`);
const o = 1504.31, c = r2(o + sum([...wd, ...dp])), T = L => tx(['DATE', 'DESCRIPTION', '>AMOUNT($)'], [...L.map(r => [usS(r.d), r.s, n2(r.v)])]);
add('us-regional-previous-balance-as-of-other-withdrawals-section', 1, [...wd, ...dp], doc(`${h1('Bright Banking')}${m('Account summary')}${kv([['Your previous balance as of 10/31/2026', '$' + n2(o)], ['Checks', '- 0.00'], ['Other withdrawals, debits and service charges', '- ' + n2(sum(wd))], ['Deposits, credits and interest', '+ ' + n2(sum(dp))], ['Your new balance as of 11/30/2026', '= $' + n2(c)]])}
${h3('Other withdrawals, debits and service charges')}${T(wd)}<p>Total other withdrawals, debits and service charges = $${n2(sum(wd))}</p>${h3('Deposits, credits and interest')}${T(dp)}<p>Total deposits, credits and interest = $${n2(sum(dp))}</p>`), { bal: [o, c] }); }
{ const a = rows(`11-05|ACH DEPOSIT, GARDEN STATE SCHOOLS PAYROLL|1722.4
 11-19|ACH DEPOSIT, GARDEN STATE SCHOOLS PAYROLL|1722.4`), b = rows(`11-03|DEBIT CARD PURCHASE, WEGMANS 93 PRINCETON NJ|-88.02
 11-10|ELECTRONIC PMT-WEB, VERIZON PAYMENTREC|-75
 11-23|eTransfer Debit, Online Xfer Transfer to SV 0021|-400`), o = 3010.55, c = r2(o + sum([...a, ...b]));
const R = bank(o, [...a, ...b].sort((x, y) => (x.d < y.d ? -1 : 1))), T = L => tx(['POSTING DATE', 'DESCRIPTION', '>AMOUNT'], [...L.map(r => [usS(r.d), r.s, n2(r.v)]), ['', 'Subtotal:', n2(sum(L))]]);
add('us-electronic-payments-subtotal-and-two-up-daily-balances', 1, [...a, ...b], doc(`${h1('Convenience Checking')}${m('Statement Period: Nov 01 2026-Nov 30 2026')}${h3('ACCOUNT SUMMARY')}${kv([['Beginning Balance', n2(o)], ['Electronic Deposits', n2(sum(a))], ['Electronic Payments', n2(sum(b))], ['Ending Balance', n2(c)]])}
<h3>DAILY ACCOUNT ACTIVITY</h3>${h3('Electronic Deposits')}${T(a)}${h3('Electronic Payments')}${T(b)}${h3('DAILY BALANCE SUMMARY')}${tx(['DATE', '>BALANCE', 'DATE', '>BALANCE'], [['10/31', n2(o), usS(R[2].d), n2(R[2].b)], [usS(R[0].d), n2(R[0].b), usS(R[3].d), n2(R[3].b)], [usS(R[1].d), n2(R[1].b), usS(R[4].d), n2(R[4].b)]])}`)); }
{ const p = rows(`11-12|ONLINE PYMT-THANK YOU ATLANTA GA|150`), cd = rows(`11-15|STORE 0457 RETURN PLUMBING|38.6`), u = rows(`11-04|STORE 0457 LUMBER|-212.35
 11-15|STORE 0457 PLUMBING|-96.4
 11-27|LOWES.COM APPLIANCES|-540`), o = 611.2, c = r2(o - sum([...p, ...cd, ...u]));
add('us-store-card-group-names-inside-one-table', 1, [...p, ...cd, ...u], doc(`${h1('Home Improvement Card')}${m('Account Number ending in 2208 &nbsp; 30 Day Billing Cycle from 11/01/2026 to 11/30/2026')}${kv([['Previous Balance', '$' + n2(o)], ['- Payments', '$150.00'], ['- Other Credits', '$38.60'], ['+ Purchases/Debits', '$848.75'], ['New Balance', '$' + n2(c)], ['Total Minimum Payment Due', '$45.00'], ['Payment Due Date', '12/23/2026']])}
${h3('Transaction Summary')}${tx(['Date', 'Reference #', 'Description', '>Amount'], [['', '', 'Payments', '-$150.00'], [usS(p[0].d), 'P9277004', p[0].s, '-$150.00'], ['', '', 'Other Credits', '-$38.60'], [usS(cd[0].d), '88120', cd[0].s, '-$38.60'], ['', '', 'Purchases and Other Debits', '$848.75'], ...u.map((r, i) => [usS(r.d), '8813' + i, r.s, '$' + n2(r.v)])])}`), { card: true, bal: [o, c] }); }
{ const L = rows(`11-02|TRADER JOES #181 SEATTLE WA|-64.2
 11-08|ALASKA AIR SEATTLE WA|-318.4
 11-14|ONLINE PAYMENT THANK YOU|500
 11-21|ALASKA AIR REFUND SEATTLE WA|318.4
 11-28|PCC MARKETS EDMONDS WA|-41.77`), o = 733.18, c = r2(o - sum(L));
add('us-card-separate-credits-and-charges-columns-post-date', 1, L, doc(`${h1('Active Card')}${m('Statement Closing Date 11/30/2026 &nbsp; Days in Billing Cycle 30')}${kv([['Previous Balance', '$' + n2(o)], ['- Payments', '$500.00'], ['- Other Credits', '$318.40'], ['+ Purchases, Balance Transfers &amp; Other Charges', '$424.37'], ['= New Balance', '$' + n2(c)], ['Total Credit Limit', '$12,000']])}
${tx(['Trans', 'Post', 'Reference Number', 'Description', '>Credits', '>Charges'], L.map((r, i) => [usS(r.d), usS(r.d), '24692' + (330 + i * 7), r.s, inn(r), out(r)]))}`), { card: true, bal: [o, c] }); }
{ const L = rows(`11-05|INTEREST CHARGE|-61.12
 11-07|ACH PAYMENT|320
 11-12|DRAW - ONLINE TRANSFER|-1500
 11-26|ACH PAYMENT|150`), o = 7200, R = owed(o, L);
add('us-small-business-draws-lender-signed-running', 1, L, doc(`${h1('Business Revolving Account')}${m('Statement period 11/01/2026 - 11/30/2026 &nbsp; Account ending 4471')}${kv([['Beginning principal and interest', '$7,200.00'], ['Amount due 12/07/2026', '$310.00'], ['Remaining line', '$11,808.88']])}
${tx(['Date', 'Activity Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v), '$' + n2(r.b)]))}`), { loan: true, bal: [o, last(R)] }); }
{ const L = rows(`11-01|Finance Charge|-88.4
 11-15|Late Fee|-15
 11-16|ACH Payment - Thank You|214.9
 11-18|Late Fee Waived|15`), o = 18240.6, c = r2(o - sum(L));
add('us-solar-panel-financing-late-fee-waived', 1, L, doc(`${h1('Solar Financing Statement')}${m('Statement Date: 11/30/2026')}${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Payment Due 12/15/2026', '$214.90']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, (r.v > 0 ? '-' : '') + '$' + n2(r.v)]))}`), { loan: true, bal: [o, c] }); }
{ const L = rows(`11-02|Transfer from Checking ...8812|600
 11-09|Transfer to Vacation Goal|-600
 11-16|Transfer from Vacation Goal|75
 11-16|Transfer to Checking ...8812|-75
 11-30|Interest payment|3.18`), R = bank(4021.7, L);
add('us-savings-goals-equal-own-transfers', 1, L, doc(`${h1('Growth Savings')}${m('Nov 1, 2026 - Nov 30, 2026')}${kv([['Starting balance', '$4,021.70'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [`${Md(r.d)}, 2026`, r.s, (r.v < 0 ? '-$' : '$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const L = rows(`11-02|Card purchase Kroger|-52.31
 11-04|Paycheck Blue Heron LLC|1310.5
 11-13|Zelle to Dana P|-85
 11-20|Card purchase Exxon|-39.9`), R = bank(612.08, L), W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
add('us-checking-weekday-in-front-of-date', 1, L, doc(`${h1('Everyday Checking')}${m('Statement period: November 1 - November 30, 2026')}${kv([['Beginning balance', '$612.08'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Money out', '>Money in', '>Balance'], R.map(r => [`${W[new Date(r.d + 'T12:00Z').getUTCDay()]}, ${Md(r.d)}`, r.s, r.v < 0 ? '$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b)]))}`)); }
{ const A = rows(`11-03|PUBLIX #1120 TAMPA FL|-71.05
 11-19|DELTA AIR ATLANTA GA|-244.8`), B = rows(`11-08|CHEWY.COM|-58.33
 11-22|CHEWY.COM RETURN|58.33`), O = rows(`11-06|COASTAL REALTY PAYROLL|2230
 11-10|TECO ELECTRIC AUTOPAY|-143.27`), o = 905.4, c = r2(o + sum([...A, ...B, ...O])), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(r.v)]));
add('us-joint-checking-card-activity-split-by-holder', 1, [...O, ...A, ...B], doc(`${h1('Joint Checking')}${m('Statement period 11/01/26 to 11/30/26')}${kv([['Beginning Balance', '$' + n2(o)], ['Ending Balance', '$' + n2(c)]])}
${h3('Account activity')}${T(O)}${h3('Debit card 5521 - ALEX MORGAN')}${T(A)}${h3('Debit card 5539 - JAMIE MORGAN')}${T(B)}`), { bal: [o, c] }); }
{ const L = rows(`11-02|INTERNATIONAL WIRE IN VELO GMBH|8200
 11-02|WIRE FEE|-15
 11-09|CHECK 2071|-1250
 11-12|DEPOSITED ITEM RETURNED|-640
 11-12|RETURNED ITEM FEE|-12
 11-13|CHECK 2070|-318.75
 11-27|MERCHANT BANKCARD DEPOSIT|2944.18`), R = bank(5130.25, L);
add('us-business-checking-description-first-date-second', 1, L, doc(`${h1('Business Essentials Checking')}${m('Page 1 of 1 &nbsp; 11/01/2026 thru 11/30/2026')}${kv([['Balance Last Statement', '5,130.25'], ['Balance This Statement', n2(last(R))]])}
${tx(['Transaction Description', 'Date', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [r.s, usS(r.d), out(r), inn(r), n2(r.b)]))}`)); }

// ================================================================ United Kingdom
{ const P = ['01', '02', '03', '04', '05', '06'], L = P.flatMap((mm, i) => rows(`${mm}-01|Payment by Direct Debit|812.4
 ${mm}-28|Interest|${-(402.18 - i * 1.31).toFixed(2)}`)), o = 143820.55, c = r2(o - sum(L));
add('uk-mortgage-annual-statement-payment-by-direct-debit', 1, L, doc(`${h1('Your annual statement')}${m('For the period 1 January 2026 to 30 June 2026')}${m('Mortgage reference 60/2214881 &nbsp; Property: 14 Elm Rise, Leeds')}${kv([['Balance at start of period', '£' + n2(o)], ['Balance at end of period', '£' + n2(c)], ['Remaining term', '21 years 4 months']])}
${tx(['Date', 'Description', '>Amount (£)'], L.map(r => [dMy(r.d), r.s, sg(-r.v)]))}`), { loan: true, bal: [o, c] }); }
{ const L = rows(`08-15|Payment by Direct Debit|289.5
 08-31|Interest for August|-41.2
 09-15|Payment by Direct Debit|289.5
 09-30|Interest for September|-39.92
 10-15|Payment by Direct Debit|289.5
 10-31|Interest for October|-38.6`), o = 11480, R = owed(o, L);
add('uk-pcp-car-agreement-payment-by-direct-debit-running', 1, L, doc(`${h1('Statement of your agreement')}${m('Personal Contract Purchase &nbsp; Agreement number 7719203 &nbsp; Vehicle KX23 ABC')}${m('Statement from 01/08/2026 to 31/10/2026')}${kv([['Opening balance', '£11,480.00'], ['Closing balance', '£' + n2(last(R))], ['Optional final payment', '£6,950.00']])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true, bal: [o, last(R)] }); }
{ const L = rows(`10-28|TFL TRAVEL CHARGE LONDON|-6.4
 11-03|WAITROSE 204 READING|-58.21
 11-10|PAYMENT RECEIVED - THANK YOU|120
 11-16|ARGOS REFUND|24.99
 11-24|INTEREST ON PURCHASES|-7.15`), o = 402.6, c = r2(o - sum(L));
add('uk-credit-card-date-received-first-cr-suffix', 1, L, doc(`${h1('Credit Card')}${m('Statement date 27 November 2026')}${kv([['Balance from last statement', '£402.60'], ['Payments and credits', '£144.99'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due date', '22 December 2026']])}
${tx(['Received by us', 'Transaction date', 'Details', '>Amount £'], L.map(r => [dM(r.d), dM(r.d), r.s, cr(r)]))}`), { card: true, bal: [o, c] }); }
{ const L = rows(`11-02|HALIFAX RENT J OKORO|-725
 11-02|CONTACTLESS GREGGS|-4.65
 11-09|BRIGHTSIDE CARE LTD|1487.3
 11-09|SOUTH WEST WATER|-31.2
 11-23|TRANSFER TO REGULAR SAVER|-150`), R = bank(1388.12, L), ty = ['STANDING ORDER', 'DEBIT CARD', 'BANK GIRO CREDIT', 'DIRECT DEBIT', 'TRANSFER'];
add('uk-current-statement-opening-balance-row-payment-type-column', 1, L, doc(`${h1('Classic Plus account')}${m('Sort code 77-00-12 &nbsp; Account number 20114478')}${m('Your statement 01 November 2026 to 30 November 2026')}
${tx(['Date', 'Payment type', 'Details', '>Money Out (£)', '>Money In (£)', '>Balance (£)'], [['01 Nov 26', '', 'STATEMENT OPENING BALANCE', '', '', n2(1388.12)], ...R.map((r, i) => [`${dM(r.d)} 26`, ty[i], r.s, out(r), inn(r), n2(r.b)]), ['30 Nov 26', '', 'STATEMENT CLOSING BALANCE', '', '', n2(last(R))]])}`)); }
{ const L = rows(`11-02|Till takings card settlement|642.8
 11-03|HMRC VAT|-1180.44
 11-05|Transfer to Tax space|-300
 11-12|Transfer from Tax space|300
 11-19|Faster payment Hollis Joinery|2150
 11-19|Booker Wholesale|-411.06`), R = bank(2099.9, L);
add('uk-business-short-in-out-headings-account-balance', 1, L, doc(`${h1('Business account statement')}${m('Date range: 01/11/2026 - 30/11/2026')}${kv([['Opening balance', '£2,099.90'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Type', 'Transaction', '>In', '>Out', '>Account balance'], R.map((r, i) => [uk(r.d), ['CARD', 'FASTER PAYMENT', 'SPACE', 'SPACE', 'FASTER PAYMENT', 'CONTACTLESS'][i], r.s, r.v > 0 ? '£' + n2(r.v) : '', r.v < 0 ? '£' + n2(r.v) : '', '£' + n2(r.b)]))}`)); }
{ const L = rows(`11-01|Standing order from main account|250
 11-14|Gross interest|88.75
 11-14|Account matured - paid to 20-44-11 55120098|-3088.75`), o = 2750, R = bank(o, L);
add('uk-regular-saver-matures-to-zero', 1, L, doc(`${h1('Monthly Saver')}${m('Statement period 1 November 2026 to 14 November 2026')}${kv([['Balance brought forward', '£2,750.00'], ['Balance on 14 November 2026', '£0.00']])}
${tx(['Date', 'Details', '>Withdrawn', '>Paid in', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-30|Gross interest|210.4
 11-30|Tax deducted|-42.08
 11-30|Interest paid to nominated account|-168.32`), o = 25000;
add('uk-fixed-bond-interest-tax-net-paid-away', 0, L, doc(`${h1('2 Year Fixed Rate Bond')}${m('Statement period 01/12/2025 to 30/11/2026')}${kv([['Opening balance', '£25,000.00'], ['Closing balance', '£25,000.00']])}
${tx(['Date', 'Transaction', '>Amount (£)'], L.map(r => [uk(r.d), r.s, sg(r.v)]))}`), { bal: [o, o] }); }
{ const L = rows(`11-03|TESCO STORES 3312|-41.18
 11-05|SMARTWATER BILLING|-28
 11-17|P AND J HALL|950
 11-24|TRAINLINE|-36.5`), R = bank(210.66, L);
add('uk-current-upcoming-payments-table-below', 1, L, doc(`${h1('Your current account statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£210.66'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}
${h3('Payments due to leave your account next month')}${tx(['Date', 'Description', '>Amount'], [['05 Dec 2026', 'SMARTWATER BILLING', '28.00'], ['12 Dec 2026', 'COUNCIL TAX', '164.00']])}`)); }
{ const L = rows(`11-04|Sainsburys|-60.75
 11-11|Deliveroo|-22.4
 11-18|Vinted payout|35
 11-25|Greenfield Academy|1899`), R = bank(140.2, L);
add('uk-app-bank-declined-payments-listed-below', 1, L, doc(`${h1('Personal account')}${m('01 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '£140.20'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, (r.v < 0 ? '-£' : '+£') + n2(r.v), '£' + n2(r.b)]))}
${h3('Declined payments (not taken from your account)')}${tx(['Date', 'Description', '>Amount'], [['12 Nov 2026', 'Deliveroo', '-£22.40']])}`)); }

// ================================================================ Canada
{ const L = rows(`11-02|INTERAC E-TRANSFER SENT L CHEN|-120
 11-03|E-TRANSFER CANCELLED L CHEN|120
 11-13|EFT DEPOSIT PRAIRIE FOODS|1588.2
 11-20|BILL PAYMENT - ENBRIDGE GAS|-94.6`), R = bank(730.15, L);
add('ca-online-chequing-cancelled-etransfer-brackets', 1, L, doc(`${h1('Chequing Account Statement')}${m('For the period 01-Nov-2026 to 30-Nov-2026')}
${tx(['Transaction Date', 'Transaction Description', '>Amount($)', '>Balance($)'], [['01 Nov 2026', 'Opening Balance', '', '730.15'], ...R.map(r => [dMy(r.d), r.s, r.v < 0 ? `(${n2(r.v)})` : n2(r.v), n2(r.b)]), ['30 Nov 2026', 'Closing Balance', '', n2(last(R))]])}`)); }
{ const L = rows(`10-29|METRO 122 OTTAWA ON|-83.4
 11-05|PAYMENT RECEIVED - THANK YOU|640
 11-12|PORTER AIRLINES TORONTO ON|-289.11
 11-19|CANADIAN TIRE #22 KANATA ON|-47.95
 11-20|CANADIAN TIRE #22 KANATA ON|47.95`), o = 640, c = r2(o - sum(L));
add('ca-card-period-dates-reference-no-column-cr', 1, L, doc(`${h1('CashBack Mastercard')}${m('Statement date Nov. 25, 2026 &nbsp; Statement period Oct. 26, 2026 - Nov. 25, 2026')}${kv([['Previous total balance', '$640.00'], ['Total balance', '$' + n2(c)], ['Minimum payment due', '$10.00'], ['Payment due date', 'Dec. 16, 2026']])}
${tx(['TRANS DATE', 'POSTING DATE', 'DESCRIPTION', 'REFERENCE NO.', '>AMOUNT ($)'], L.map((r, i) => [`${D(r.d).mon}. ${+D(r.d).d}`, `${D(r.d).mon}. ${+D(r.d).d}`, r.s, '000' + (81277 + i * 13), cr(r)]))}`), { card: true, bal: [o, c] }); }
{ const L = rows(`11-03|PREAUTHORIZED PAYMENT HYDRO|-112.4
 11-10|DEPOSIT|900
 11-24|INTERAC PURCHASE IGA|-66.31`), R = bank(1204.77, L);
add('ca-chequing-month-and-day-in-two-number-columns', 1, L, doc(`${h1('Personal Banking Account')}${m('Period from 2026-11-01 to 2026-11-30')}
${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['11 01', 'PREVIOUS BALANCE', '', '', n2(1204.77)], ...R.map(r => [`${D(r.d).m} ${D(r.d).d}`, r.s, out(r), inn(r), n2(r.b)])])}`)); }
{ const L = rows(`11-02|Interest charge|-51.22
 11-09|Payment from chequing 0044-118|300
 11-17|Cheque 014|-2000
 11-27|Payment from chequing 0044-118|300`), o = 9410, R = owed(o, L);
add('ca-home-line-borrowed-and-paid-columns', 1, L, doc(`${h1('Home Equity Line of Credit')}${m('Statement period November 1 to November 30, 2026')}${kv([['Previous balance owing', '$9,410.00'], ['New balance owing', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Borrowed ($)', '>Payments ($)', '>Balance owing ($)'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), { loan: true, bal: [o, last(R)] }); }
{ const L = rows(`11-04|SHOPPERS DRUG MART #90|-31.45
 11-10|PAYMENT - THANK YOU|210
 11-15|WESTJET REFUND CALGARY AB|388.6
 11-22|SAFEWAY #412|-72.9`), o = 210, c = r2(o - sum(L));
add('ca-card-payment-and-refund-leave-credit-balance', 1, L, doc(`${h1('Visa Infinite')}${m('STATEMENT PERIOD NOV 01, 2026 TO NOV 30, 2026')}${kv([['Previous statement balance', '$210.00'], ['New balance', '-$' + n2(c)], ['Minimum payment', '$0.00']])}
${tx(['TRANSACTION DATE', 'POSTING DATE', 'ACTIVITY DESCRIPTION', '>AMOUNT ($)'], L.map(r => [`${D(r.d).mon.toUpperCase()} ${D(r.d).d}`, `${D(r.d).mon.toUpperCase()} ${D(r.d).d}`, r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`), { card: true, bal: [o, c] }); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-02|Deposit Tyro Payments Settlement|1840.6
 11-04|Withdrawal Online 1187204 Pymt Bunnings Trade|-322.75
 11-11|Deposit Tyro Payments Settlement|960.05
 11-11|Periodical Payment To Office Lease|-1650
 11-30|Merchant Fee|-37.4`), R = bank(4418.3, L);
add('au-business-statement-opening-row-debit-credit', 1, L, doc(`${h1('Business One')}${m('BSB 032-001 &nbsp; Account Number 44 1190')}${m('Statement Period 01 November 2026 - 30 November 2026')}
${tx(['DATE', 'TRANSACTION DESCRIPTION', '>DEBIT', '>CREDIT', '>BALANCE'], [['01/11/26', 'STATEMENT OPENING BALANCE', '', '', n2(4418.3)], ...R.map(r => [`${D(r.d).d}/${D(r.d).m}/26`, r.s, out(r), inn(r), n2(r.b)]), ['30/11/26', 'CLOSING BALANCE', '', '', n2(last(R))]])}`)); }
{ const L = rows(`11-29|Osko Payment from R Nguyen|45
 11-21|Visa Purchase Coles 0471|-93.2
 11-21|Visa Refund Coles 0471|12.5
 11-10|Salary Deposit Harbour Dental|2011.9
 11-06|BPAY Bill Payment Origin Energy|-187.35`), R = bank(503.77, [...L].reverse()).reverse();
add('au-everyday-newest-first-money-out-money-in-dollar', 1, L, doc(`${h1('Orange Everyday')}${m('Statement from 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '$503.77'], ['Total money in', '$' + n2(2069.4)], ['Total money out', '-$' + n2(280.55)], ['Closing balance', '$' + n2(R[0].b)]])}
${tx(['Date', 'Details', '>Money out $', '>Money in $', '>Balance $'], R.map(r => [uk(r.d), r.s, r.v < 0 ? '-' + n2(r.v) : '', inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-05|Interest Charged|-62.1
 11-12|Repayment - Thank You|450
 11-19|Redraw|-800
 11-26|Repayment - Thank You|450`), R = bank(-12345, L);
add('au-personal-loan-redraw-negative-balance', 1, L, doc(`${h1('Personal Loan')}${m('BSB 484-799 &nbsp; Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '-$12,345.00'], ['Closing balance', '-$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v), '-$' + n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`11-03|OFFICEWORKS 0312 RICHMOND|-110
 11-09|QANTAS AIRWAYS MASCOT|-462
 11-16|PAYMENT RECEIVED THANK YOU|700
 11-25|TELSTRA MELBOURNE|-88`), o = 700, c = r2(o - sum(L));
add('au-business-card-gst-column-before-amount', 1, L, doc(`${h1('Business Visa Card')}${m('Statement Period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$700.00'], ['Closing balance', '$' + n2(c)], ['Minimum payment due', '$25.00'], ['Credit limit', '$10,000.00']])}
${tx(['Date', 'Details', '>GST incl', '>Amount'], L.map(r => [dM(r.d), r.s, r.v < 0 ? n2(-r.v / 11) : '', r.v > 0 ? n2(r.v) + ' CR' : n2(r.v)]))}`), { card: true, bal: [o, c] }); }
{ const L = rows(`11-02|DD Mercury Energy|-142.6
 11-06|DC Kowhai Builders wages|1720.35
 11-13|AP Rent T Patel|-560
 11-27|EP Countdown Ponsonby|-71.02`), R = bank(655.9, L);
add('nz-business-type-prefix-withdrawals-deposits-opening-row', 1, L, doc(`${h1('Business Cheque Account')}${m('38-9012-0445512-00 &nbsp; Statement 1 November 2026 to 30 November 2026')}
${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [['1 Nov', 'Opening balance', '', '', '$' + n2(655.9)], ...R.map(r => [`${+D(r.d).d} Nov`, r.s, r.v < 0 ? '$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b)]), ['30 Nov', 'Closing balance', '', '', '$' + n2(last(R))]])}`)); }
{ const L = rows(`11-02|Transfer from 00 account|200
 11-20|Transfer to 00 account|-50
 11-30|Interest|11.04
 11-30|Bonus interest|22.08
 11-30|RWT|-10.93`), R = bank(8100, L);
add('nz-bonus-saver-interest-and-withholding-signed', 1, L, doc(`${h1('Serious Saver')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$8,100.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-04|Loan payment|-385
 11-18|Loan payment|-385
 11-30|Loan interest|96.12`).map(r => ({ ...r, v: -r.v })), o = 9900, c = r2(o - sum(L));
add('nz-personal-loan-lender-signed-no-running', 1, L, doc(`${h1('Personal Loan Statement')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$9,900.00'], ['Closing balance', '$' + n2(c)]])}
${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(-r.v)]))}`), { loan: true, bal: [o, c] }); }

// ================================================================ Ireland and euro area
{ const L = rows(`11-02|POS CENTRA RATHMINES|-18.2
 11-02|POS LUAS TOP UP|-20
 11-10|CREDIT TRANSFER HSE PAYROLL|2204.61
 11-10|DD ELECTRIC IRELAND|-133.9
 11-24|ATM CAMDEN ST|-100`), R = bank(77.4, L), od = once(dM);
add('ie-current-withdrawn-paid-in-date-once-balance-on-last-of-day', 1, L, doc(`${h1('Explore Current Account')}${m('IBAN IE44 IPBS 9906 0312 3456 78 &nbsp; 01 Nov 2026 to 30 Nov 2026')}
${tx(['Date', 'Details', '>Withdrawn €', '>Paid In €', '>Balance €'], [['01 Nov', 'BALANCE FORWARD', '', '', n2(77.4)], ...R.map((r, i) => [od(r.d), r.s, out(r), inn(r), R[i + 1] && R[i + 1].d === r.d ? '' : n2(r.b)])])}`)); }
{ const L = rows(`09-10|Direct debit payment|245
 09-30|Interest|-22.8
 10-10|Direct debit payment|245
 10-20|Direct debit payment unpaid|-245
 10-20|Unpaid fee|-12.7
 10-31|Interest|-23.15`), o = 6420, R = owed(o, L);
add('ie-car-hire-purchase-direct-debit-payment-unpaid-running', 1, L, doc(`${h1('Hire Purchase Agreement Statement')}${m('Period 01/09/2026 to 31/10/2026 &nbsp; Reg 231-D-10442')}${kv([['Opening balance', '€6,420.00'], ['Closing balance', '€' + n2(last(R))]])}
${tx(['Date', 'Details', '>Amount €', '>Balance €'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true, bal: [o, last(R)] }); }
{ const L = rows(`11-03|PRLV SEPA EDF CLIENTS|-1084.3
 11-06|VIR RECU ATELIER MOREAU|3250
 11-17|CARTE MONOPRIX LYON|-64.75
 11-27|FRAIS TENUE DE COMPTE|-2.5`), o = 1890.4, c = r2(o + sum(L)), f = v => spc(v).replace('.', ',');
add('eu-fr-english-headings-space-thousands-comma', 1, L, doc(`${h1('Current account statement')}${m('From 01/11/2026 to 30/11/2026 &nbsp; IBAN FR76 3000 4000 0312')}${kv([['Previous balance', f(o)], ['New balance', f(c)]])}
${tx(['Date', 'Value', 'Transaction details', '>Debit', '>Credit'], L.map(r => [dMy(r.d).replace(/ .*/, '') + '/' + D(r.d).m + '/2026', D(r.d).d + '/' + D(r.d).m + '/2026', r.s, r.v < 0 ? f(r.v) : '', r.v > 0 ? f(r.v) : '']))}`), { bal: [o, c] }); }
{ const L = rows(`11-02|K-Market Kallio|-23.9
 11-05|Oy Lumen Ab|2600
 11-05|Asunto Oy Kaarela|-815
 11-19|Elisa Oyj|-34.9`), o = 540.33, c = r2(o + sum(L));
add('eu-fi-archive-id-lines-plus-minus-comma', 1, L, doc(`${h1('Account statement')}${m('Period 01.11.2026 - 30.11.2026 &nbsp; FI21 1234 5600 0007 85')}${kv([['Opening balance 01.11.2026', '+540,33 EUR'], ['Closing balance 30.11.2026', '+' + comma(c) + ' EUR']])}
${tx(['Entry date', 'Payer / Recipient', '>Amount EUR'], L.map((r, i) => [`${D(r.d).d}.${D(r.d).m}.2026`, `${r.s}<br>Archive ID 20261${105 + i}2588${i}FI`, (r.v < 0 ? '-' : '+') + comma(r.v)]))}`), { bal: [o, c] }); }
{ const L = rows(`11-04|UAB Baltas miestas invoice 118|1450
 11-09|Office rent November|-620
 11-16|Card 4471 Circle K Vilnius|-58.4
 11-30|Monthly plan fee|-7`), o = 2210;
add('eu-business-credit-debit-letter-column-before-amount', 0, L, doc(`${h1('Account statement')}${m('Period 2026-11-01 - 2026-11-30')}${kv([['Opening balance', '2210.00 EUR'], ['Closing balance', r2(o + sum(L)).toFixed(2) + ' EUR']])}
${tx(['Date', 'Beneficiary / Purpose', 'D/C', '>Amount', 'Currency'], L.map(r => [r.d, r.s, r.v < 0 ? 'D' : 'C', Math.abs(r.v).toFixed(2), 'EUR']))}`), { bal: [o, r2(o + sum(L))] }); }

// ================================================================ India
{ const L = rows(`11-02|UPI/DR/630412/BIGBASKET/HDFC/PAY|-1240
 11-05|NEFT/N309/ZENITH TEXTILES/INV 88|64500
 11-05|IMPS/630955/KIRAN S/LOAN RETURN|-15000
 11-18|ACH-DR-LIC OF INDIA|-4312.5
 11-30|SMS CHARGES INCL GST|-17.7`), R = bank(22890.4, L), dt = d => dMy(d).replace(/ /g, '-');
add('in-savings-total-row-at-bottom-of-table', 1, L, doc(`${h1('Statement of Account')}${m('Savings Regular &nbsp; From 01-Nov-2026 To 30-Nov-2026 &nbsp; IFSC: IDFB0040101')}
${tx(['Transaction Date', 'Value Date', 'Particulars', 'Cheque No.', '>Debit', '>Credit', '>Balance'], [['', '', 'Opening Balance', '', '', '', lakh(22890.4)], ...R.map(r => [dt(r.d), dt(r.d), r.s, '', r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]), ['', '', 'Total', '', '20,570.20', '64,500.00', lakh(last(R))]])}`)); }
{ const L = rows(`11-04|FLIPKART PAYMENTS BANGALORE|-3499
 11-10|PAYMENT RECEIVED 000PP014|12000
 11-15|ZOMATO GURGAON|-684.5
 11-21|FLIPKART REFUND BANGALORE|3499
 11-28|IGST DB @ 18.00%|-22.5`), o = 11840.25, c = r2(o - sum(L));
add('in-credit-card-C-and-D-letters-after-amount', 1, L, doc(`${h1('Credit Card Monthly Statement')}${m('Statement Period: 29 Oct 26 to 28 Nov 26')}${kv([['Previous Balance', lakh(o)], ['Total Amount Due', lakh(c)], ['Minimum Amount Due', '200.00'], ['Payment Due Date', '18 Dec 2026']])}
${tx(['Date', 'Transaction Details', '>Amount ( ₹ )'], L.map(r => [`${dM(r.d)} 26`, r.s, lakh(r.v) + (r.v < 0 ? ' D' : ' C')]))}`), { card: true, bal: [o, c] }); }
{ const L = rows(`04-05|BY CASH DEPOSIT|50000
 07-10|BY TRANSFER FROM SB A/C|25000
 09-14|PARTIAL WITHDRAWAL|-40000
 11-30|INTEREST CREDITED|38112`), R = bank(512300, L);
add('in-provident-fund-passbook-deposit-withdrawal', 1, L, doc(`${h1('PPF Account Statement')}${m('Period 01/04/2026 to 30/11/2026')}${kv([['Opening Balance', lakh(512300)], ['Closing Balance', lakh(last(R))]])}
${tx(['Date', 'Particulars', '>Deposit', '>Withdrawal', '>Balance'], R.map(r => [uk(r.d), r.s, r.v > 0 ? lakh(r.v) : '', r.v < 0 ? lakh(r.v) : '', lakh(r.b)]))}`)); }
{ const L = rows(`08-12|DISBURSEMENT TO UNIVERSITY FEES|-240000
 08-31|INTEREST DEMAND|-1610
 09-10|REPAYMENT BY TRANSFER|5000
 09-30|INTEREST DEMAND|-1702`), R = bank(-310000, L);
add('in-education-loan-disbursement-dr-balance', 1, L, doc(`${h1('Education Loan Account')}${m('Statement from 01/08/2026 to 30/09/2026')}
${tx(['Date', 'Narration', '>Debit', '>Credit', '>Balance'], [['01/08/2026', 'Opening Balance', '', '', '3,10,000.00 Dr'], ...R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Dr'])])}`), { loan: true }); }

// ================================================================ South Africa and Singapore
{ const L = rows(`11-02|DEBIT ORDER OLD MUTUAL|-455
 11-07|CREDIT TRANSFER KAROO WINES|18250
 11-14|CHEQUE CARD PURCHASE SPAR|-612.8
 11-30|MONTHLY MANAGEMENT FEE|-115`), R = bank(3240.15, L);
add('za-current-details-first-date-after-credits-month-day', 1, L, doc(`${h1('Prestige Current Account')}${m('Statement from 01 November 2026 to 30 November 2026')}${kv([['Balance brought forward', '3,240.15']])}
${tx(['Details', '>Service Fee', '>Debits', '>Credits', '>Date', '>Balance'], R.map((r, i) => [r.s, i === 3 ? '##' : '', r.v < 0 ? n2(r.v) + '-' : '', inn(r), `${D(r.d).m} ${D(r.d).d}`, n2(r.b)]))}`), { bal: [3240.15, last(R)] }); }
{ const L = rows(`11-03|Stop order Pretoria Gym|-399
 11-06|Salary Umzi Projects|21400
 11-12|Prepaid electricity|-500
 11-12|Prepaid electricity reversal|500
 11-26|Home loan payment|-8120.44`), R = bank(1877.09, L), fee = ['', '', '1.50', '', ''];
add('za-current-list-number-and-fees-column', 1, L, doc(`${h1('Savvy Bundle Current Account')}${m('Statement date: 30/11/2026 &nbsp; Statement period: 01/11/2026 - 30/11/2026')}${kv([['Opening balance', 'R1,877.09'], ['Closing balance', 'R' + n2(last(R))]])}
${tx(['Tran list no', 'Date', 'Description', '>Fees (R)', '>Debits (R)', '>Credits (R)', '>Balance (R)'], R.map((r, i) => [String(i + 1).padStart(3, '0'), uk(r.d), r.s, '', out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|Digital Payment Dt Settlement Shell|-650
 11-09|Acb Credit Settlement Vukani Mining|14300
 11-16|Cash Withdrawal Sandton|-1000
 11-30|Monthly Acc Fee Headoffice|-99`), R = bank(2305.6, L), ch = ['', '', '10,00 T', ''], z = v => spc(v);
add('za-cheque-account-charge-column-with-letter', 1, L, doc(`${h1('Cheque Account Statement')}${m('1 Nov 2026 to 30 Nov 2026')}${kv([['Balance Brought Forward', z(2305.6)], ['Closing Balance', z(last(R))]])}
${tx(['Date', 'Transaction Description', '>Charge', '>Debit Amount', '>Credit Amount', '>Balance'], R.map((r, i) => [`${+D(r.d).d}/11/2026`, r.s, ch[i].replace(',', '.'), r.v < 0 ? z(r.v) : '', r.v > 0 ? z(r.v) : '', z(r.b)]))}`), { bal: [2305.6, last(R)] }); }
{ const L = rows(`11-03|NETS Debit-Consumer 88120 FAIRPRICE|-46.3
 11-09|Inward CR - GIRO SALA LIM TRADING|4100
 11-15|Bill Payment SP SERVICES|-128.77
 11-30|Interest Credit|0.42`), R = bank(980.11, L);
add('sg-savings-currency-in-headings-balance-bf', 1, L, doc(`${h1('One Account')}${m('Period: 01 Nov 2026 to 30 Nov 2026')}
${tx(['Date', 'Description', '>Withdrawals SGD', '>Deposits SGD', '>Balance SGD'], [['01 Nov', 'BALANCE B/F', '', '', n2(980.11)], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Total', n2(175.07), n2(4100.42), n2(last(R))]])}`)); }
{ const L = rows(`11-05|PAYMENT - GIRO|300
 11-11|FUNDS TRANSFER TO 012-3-45678|-1000
 11-25|FINANCE CHARGE|-33.18`), o = 2150, c = r2(o - sum(L));
add('sg-personal-credit-line-cr-suffix', 1, L, doc(`${h1('Cashline')}${m('Statement Date 30 Nov 2026')}${kv([['Previous Balance', 'S$2,150.00'], ['Total Outstanding Balance', 'S$' + n2(c)], ['Credit Limit', 'S$12,000.00'], ['Minimum Payment', 'S$50.00'], ['Payment Due Date', '20 Dec 2026']])}
${tx(['Date', 'Description', '>Amount (S$)'], [['', 'PREVIOUS BALANCE', n2(o)], ...L.map(r => [dM(r.d), r.s, cr(r)])])}`), { card: true, loan: true, bal: [o, c] }); }
{ const A = rows(`11-04|Remittance from Ho Trading|1500
 11-18|Debit card Cold Storage|-60.4`), B = rows(`11-10|FX conversion from SGD|700
 11-22|Amazon.com|-112.35`), RA = bank(3000, A), RB = bank(250, B), T = (o, R) => tx(['Date', 'Description', '>Withdrawal', '>Deposit', '>Balance'], [['', 'Balance Brought Forward', '', '', n2(o)], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Balance Carried Forward', '', '', n2(last(R))]]);
add('sg-multi-currency-account-sgd-and-usd-on-two-pages', 1, [...A, ...B], doc(`${h1('Multi-Currency Autosave')}${m('As at 30 Nov 2026')}${h3('CURRENCY: SINGAPORE DOLLAR')}${T(3000, RA)}${PB}${h3('CURRENCY: UNITED STATES DOLLAR')}${T(250, RB)}`)); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|INVOICE 4410 PAID|1200
 11-09|RETURNED CHEQUE CHARGE|-30
 11-10|RETURNED CHEQUE CHARGE REVERSED|30`), o = 900;
add('edge-charge-and-reversal-both-in-negative-debit-column', 0, L, doc(`${h1('Business Current Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '£900.00'], ['Closing balance', '£' + n2(o + sum(L))]])}
${tx(['Date', 'Description', '>Debit', '>Credit'], L.map(r => [uk(r.d), r.s, /CHARGE/.test(r.s) ? sg(r.v) : '', /CHARGE/.test(r.s) ? '' : n2(r.v)]))}`), { bal: [o, r2(o + sum(L))] }); }
{ const L = rows(`11-03|ELECTRIC CO|-80
 11-10|PAYCHECK|900
 11-17|HARDWARE STORE|-42.5`), R = bank(400, L);
add('edge-unsigned-amounts-only-running-balance-shows-direction', 0, L, doc(`${h1('Statement of Account')}${m('11/01/2026 - 11/30/2026')}${kv([['Beginning Balance', '400.00'], ['Ending Balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, n2(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-03|GROCERY|-54.2
 11-14|TRANSFER IN|310
 11-21|PHARMACY|-19.99`), R = bank(150, L);
add('edge-compact-yyyymmdd-dates', 0, L, doc(`${h1('Account Statement')}${m('20261101 - 20261130')}${kv([['Opening balance', '150.00'], ['Closing balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [r.d.replace(/-/g, ''), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|ORDER 7731 HOMEWARE|-120
 11-09|PAYMENT BY DEBIT CARD|30
 11-16|ORDER 7731 RETURNED ITEM|45
 11-23|PAYMENT BY DEBIT CARD|30`), o = 60, c = r2(o - sum(L));
add('uk-pay-later-account-payment-by-debit-card', 1, L, doc(`${h1('Flexible Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£60.00'], ['Closing balance', '£' + n2(c)], ['Next instalment 7 December 2026', '£30.00']])}
${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(-r.v)]))}`), { loan: true, bal: [o, c] }); }
{ const L = rows(`09-14|Instalment 14 of 60|920
 09-30|Interest to 30 September|-151.4
 10-14|Instalment 15 of 60|920
 10-31|Interest to 31 October|-146.85`), o = 38750, R = owed(o, L);
add('uk-business-growth-facility-numbered-instalments-current-account-named', 1, L, doc(`${h1('Growth Guarantee facility')}${m('Statement 1 September 2026 to 31 October 2026')}${m('Your business current account: 20-44-11 55120098')}${kv([['Opening balance', '£38,750.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true, bal: [o, last(R)] }); }
{ const L = rows(`11-03|BOOTS 114|-12.4
 11-12|M ADEYEMI SALARY|1630
 11-20|EE LIMITED|-27`), R = bank(88.31, L);
add('edge-letter-spaced-text', 0, L, doc(`<style>td,th{letter-spacing:1.2px}</style>${h1('Current Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£88.31'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`2025-12-30|CARD PAYMENT TO LIDL|-33.1
 2025-12-31|INTEREST PAID|0.84
 2026-01-02|CARD PAYMENT TO LIDL|-33.1
 2026-01-05|CREDIT FROM D BRANNIGAN|60
 2026-01-05|CARD PAYMENT TO LIDL|-33.1`), R = bank(140, L), od = once(dM);
add('edge-new-year-date-once-same-shop-three-times-split-over-pages', 0, L, doc(`${h1('Current account')}${m('Statement 28 December 2025 to 27 January 2026')}${kv([['Balance brought forward', '£140.00'], ['Balance carried forward', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Payments', '>Receipts', '>Balance'], R.slice(0, 3).map(r => [od(r.d), r.s, out(r), inn(r), n2(r.b)]))}${PB}${tx(['Date', 'Description', '>Payments', '>Receipts', '>Balance'], R.slice(3).map(r => [od(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|CR WAGES TIDEWAY LTD|1500
 11-06|DD BRITISH GAS|-96
 11-06|DD BRITISH GAS INDEMNITY CLAIM|96
 11-20|CPT CASH BARCLAYS OXFORD|-40`), o = 320;
add('edge-balance-only-on-first-and-last-line-of-long-page', 0, L, doc(`${h1('Select Account')}${m('Period Covered 01 NOV 2026 to 30 NOV 2026')}${kv([['Previous Balance', '£320.00'], ['Paid In', '£1,596.00'], ['Withdrawn', '£136.00'], ['New Balance', '£' + n2(o + sum(L))]])}
${tx(['Date', 'Description', '>Paid In(£)', '>Withdrawn(£)', '>Balance(£)'], [['01 NOV 2026', 'BROUGHT FORWARD', '', '', '320.00'], ...L.map((r, i) => [i === 2 ? '' : dM(r.d).toUpperCase(), r.s, inn(r), out(r), i === 3 ? n2(o + sum(L)) : ''])])}`)); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert50: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
