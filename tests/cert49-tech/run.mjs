// cert49 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d also dumps the extracted text.
// Expected rows (holder's view: money in +, money out -) are written beside each statement and were fixed before the first run.
import { doc, kv, tx, n2, sg, comma, lakh, r2, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => cases.push({ name, real, L, html, o });
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: d.length > 5 ? d : '2026-' + d, s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };
const last = R => R[R.length - 1].b, sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p = d => [d.slice(0, 4), d.slice(5, 7), d.slice(8), M[+d.slice(5, 7) - 1]];
const us = d => `${p(d)[1]}/${p(d)[2]}/${p(d)[0]}`, usS = d => us(d).slice(0, 5), uk = d => `${p(d)[2]}/${p(d)[1]}/${p(d)[0]}`, dM = d => `${p(d)[2]} ${p(d)[3]}`, dMy = d => `${dM(d)} ${p(d)[0]}`, Md = d => `${p(d)[3]} ${+p(d)[2]}`, Mdy = d => `${Md(d)}, ${p(d)[0]}`, dot = d => uk(d).replace(/\//g, '.');
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, h3 = t => `<h3>${t}</h3>`, m = t => `<p class="m">${t}</p>`, PB = '<div class="pb"></div>';
const once = f => { let q; return d => { const s = f(d); if (s === q) return ''; q = s; return s; }; };

// ================================================================ United States
{ const L = rows(`11-02|PAYROLL DEPOSIT NORTHFIELD ISD|1984.15
 11-04|CARD PURCHASE HY-VEE 1108|-86.4
 11-10|ONLINE TRANSFER TO SAVINGS|-300
 11-18|CARD PURCHASE CASEYS 2210|-41.07
 11-24|CARD REFUND HY-VEE 1108|12.99`), R = bank(640.2, L), a = v => `<span style="display:flex;justify-content:space-between"><span>$</span><span>${v < 0 ? `(${n2(v)})` : n2(v)}</span></span>`;
add('us-checking-accounting-format-dollar-sign-at-left-edge', 1, L, doc(`${h1('Hometown Checking')}${m('Statement Period 11/01/2026 to 11/30/2026')}${kv([['Beginning Balance', '$640.20'], ['Ending Balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, a(r.v), a(r.b)]))}`, 'td:nth-child(n+3){width:90px}')); }

{ const L = rows(`11-06|Automatic Deposit|50
 11-13|Automatic Deposit|50
 11-20|Automatic Deposit|50
 11-23|Dividend|1.88
 11-23|Club Payout to Share Draft|-1151.88`), R = bank(1000, L);
add('us-credit-union-holiday-club-payout-to-zero', 1, L, doc(`${h1('Holiday Club Share')}${m('Member 0044871 &nbsp; Statement period 11/01/2026 - 11/30/2026')}
${tx(['Date', 'Description', '>Deposits', '>Withdrawals', '>Balance'], [['11/01', 'Beginning Balance', '', '', '1,000.00'], ...R.map(r => [usS(r.d), r.s, inn(r), out(r), n2(r.b)]), ['11/30', 'Ending Balance', '', '', '0.00']])}`)); }

{ const L = rows(`11-28|Blue Heron Bakery|-14.5
 11-25|Delta Air Lines|-318.4
 11-21|Northwind Traders LLC|2210.33
 11-14|Trader Joe's|-64.18
 11-09|Lyft|-22.7
 11-03|Con Edison|-91.05`); let b = 3000; const B = [...L].reverse().map(r => (b = r2(b + r.v))).reverse();
add('us-neobank-cash-account-merchant-names-only-newest-first', 1, L, doc(`${h1('Cash Account')}${m('November 1, 2026 to November 30, 2026')}${kv([['Starting balance', '$3,000.00'], ['Ending balance', '$' + n2(B[0])]])}
${tx(['Date', 'Description', 'Category', '>Amount', '>Balance'], L.map((r, i) => [Mdy(r.d), r.s, r.v > 0 ? 'Income' : 'Spending', (r.v < 0 ? '\u2013$' : '$') + n2(r.v), '$' + n2(B[i])]))}`)); }

{ const A = rows(`11-02|Customer Deposit|2400
 11-16|Customer Deposit|1850.25
 11-19|Returned Check 3308 Credit|975`), B = rows(`11-05|Commercial Rent ACH|-1900
 11-20|Insufficient Funds Item Charge|-36`), C = rows(`11-09|Check 3307|-412.6
 11-18|Check 3308|-975`), L = [...A, ...B, ...C];
add('us-small-business-returned-check-credited-back-in-sections', 1, L, doc(`${h1('Business Advantage Checking')}${m('Statement Period: November 1, 2026 through November 30, 2026')}${kv([['Beginning balance on November 1, 2026', '$1,204.77'], ['Total deposits and other credits', '5,225.25'], ['Total withdrawals and other debits', '-1,936.00'], ['Total checks', '-1,387.60'], ['Ending balance on November 30, 2026', '$' + n2(1204.77 + sum(L))]])}
${h3('Deposits and other credits')}${tx(['Date', 'Description', '>Amount'], [...A.map(r => [usS(r.d), r.s, n2(r.v)]), ['', 'Total deposits and other credits', '$5,225.25']])}
${h3('Withdrawals and other debits')}${tx(['Date', 'Description', '>Amount'], [...B.map(r => [usS(r.d), r.s, n2(r.v)]), ['', 'Total withdrawals and other debits', '$1,936.00']])}
${h3('Checks')}${tx(['Date', 'Check #', '>Amount'], [...C.map(r => [usS(r.d), r.s.slice(6), n2(r.v)]), ['', 'Total checks', '$1,387.60']])}`)); }

{ const L = rows(`11-03|SUNOCO 0342|-38.12
 11-11|HOBBY LOBBY 118|-27.45
 11-15|PAYMENT RECEIVED - THANK YOU|210
 11-22|HOBBY LOBBY 118 RETURN|27.45`); const o = 210;
add('us-card-online-no-pending-transactions-line-above-table', 1, L, doc(`${h1('Card Account Activity')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$210.00'], ['New Balance', '$' + n2(o - sum(L))], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/25/2026']])}
${h3('Pending')}${m('No pending transactions')}${h3('Posted')}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`), { card: true, bal: [210, r2(o - sum(L))] }); }

{ const L = rows(`11-04|DEBIT CARD PAYMENT|75
 11-18|DEBIT CARD PAYMENT|75
 11-30|INTEREST|-9.37`), R = owed(612.5, L);
add('us-furniture-store-installment-account-debit-card-payments', 1, L, doc(`${h1('Installment Account Statement')}${m('Harlow Home Furnishings &nbsp; Agreement 88-20417')}${m('Statement Period 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$612.50'], ['New Balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-05|Advance|-10000
 11-15|Loan Payment|1250
 11-30|Interest Charge|-318.44`), R = owed(42000, L);
add('us-commercial-revolving-note-advance-payment', 1, L, doc(`${h1('Commercial Loan Statement')}${m('Note 0091 &nbsp; Statement date 11/30/2026')}${kv([['Beginning Principal Balance', '$42,000.00'], ['Ending Principal Balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Advances', '>Payments', '>Balance'], R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), { loan: true }); }

{ const P = rows(`11-10|ONLINE PAYMENT THANK YOU|500
 11-19|AMAZON RETURN|34.99`), T = rows(`11-02|KROGER 551|-88.2
 11-06|SHELL OIL 7731|-45.6
 11-19|AMAZON MKTPL|-34.99`), F = rows(`11-30|INTEREST CHARGE ON PURCHASES|-11.08`), L = [...P, ...T, ...F], o = 1320.4;
add('us-card-parentheses-credits-three-sections-return-equals-purchase', 1, L, doc(`${h1('Platinum Visa Statement')}${m('Billing Cycle 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$1,320.40'], ['Payments and Credits', '($534.99)'], ['Purchases', '$168.79'], ['Interest Charged', '$11.08'], ['New Balance', '$' + n2(o - sum(L))], ['Minimum Payment Due', '$35.00']])}
${[['Payments and Credits', P], ['Purchases', T], ['Interest Charged', F]].map(([t, l]) => h3(t) + tx(['Trans Date', 'Post Date', 'Description', '>Amount'], l.map(r => [usS(r.d), usS(r.d), r.s, r.v > 0 ? `($${n2(r.v)})` : '$' + n2(r.v)]))).join('')}`), { card: true }); }

{ const L = rows(`11-02|Beginning funds from checking x4410|2500
 11-30|Interest Payment|7.92`), R = bank(0, L);
add('us-money-market-two-rows-first-month', 1, L, doc(`${h1('Premier Money Market')}${m('Statement Period 11/02/2026 - 11/30/2026')}${kv([['Beginning Balance', '$0.00'], ['Ending Balance', '$2,507.92'], ['Annual Percentage Yield Earned', '3.95%'], ['Interest Paid Year-to-Date', '$7.92']])}
${tx(['Date', 'Transaction Description', '>Deposits/Credits', '>Withdrawals/Debits', '>Balance'], R.map(r => [Md(r.d), r.s, inn(r), out(r), n2(r.b)]))}`)); }

// ================================================================ United Kingdom
{ const L = rows(`11-03|Direct Debit|248.15
 11-17|Interest|-61.4
 12-03|Direct Debit|248.15
 12-17|Interest|-60.22`), R = owed(9840, L);
add('uk-motor-finance-agreement-direct-debit-and-interest-running', 1, L, doc(`${h1('Motor Finance')}${m('Your statement of account &nbsp; Agreement number 7004418826')}${m('Statement period 01/11/2026 to 20/12/2026')}${kv([['Opening balance', '&pound;9,840.00'], ['Closing balance', '&pound;' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount (£)', '>Balance (£)'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`09-15|Direct Debit|182.6
 09-30|Interest added|-31.18
 10-15|Direct Debit|182.6
 10-31|Interest added|-30.05
 11-16|Direct Debit|182.6
 11-30|Interest added|-28.9`), o = 5120;
add('uk-fixed-sum-loan-agreement-statement-no-running-balance', 1, L, doc(`${h1('Statement for your Fixed Sum Loan Agreement')}${m('Regulated by the Consumer Credit Act 1974 &nbsp; Agreement number 55120087')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '&pound;5,120.00'], ['Closing balance', '&pound;' + n2(o - sum(L))]])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-£' : '£') + n2(r.v)]))}`), { loan: true }); }

{ const L = rows(`10-01|Direct Debit|655.2
 10-31|Interest|-598.74
 11-02|Direct Debit|655.2
 11-30|Interest|-579.31`), o = 142300;
add('uk-buy-to-let-mortgage-statement-of-account-no-running-balance', 1, L, doc(`${h1('Statement of Account')}${m('Buy to Let Mortgage &nbsp; Account 60-118830')}${m('Statement period 01/10/2026 to 30/11/2026')}${kv([['Opening balance', '&pound;142,300.00'], ['Closing balance', '&pound;' + n2(o - sum(L))]])}
${tx(['Date', 'Transaction', '>Amount'], L.map(r => [uk(r.d), r.s, sg(-r.v)]))}`), { loan: true }); }

{ const L = rows(`11-02|HARPER BOOTS ITEM 114-882|-64
 11-09|DIRECT DEBIT|45
 11-14|RETURNED ITEM 114-882|64
 11-21|KIDS COAT ITEM 220-019|-38.5
 11-30|INTEREST|-6.12`), o = 310.75;
add('uk-catalogue-shopping-account-direct-debit-and-returned-item', 1, L, doc(`${h1('Your shopping account statement')}${m('Statement date 30 November 2026')}${kv([['Previous balance', '&pound;310.75'], ['New balance', '&pound;' + n2(o - sum(L))], ['Credit limit', '&pound;1,200.00'], ['Minimum payment', '&pound;25.00'], ['Payment due date', '20 December 2026']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, (r.v > 0 ? '-£' : '£') + n2(r.v)]))}`), { card: true }); }

{ const L = rows(`11-01|Spare change pot|-2.4
 11-02|Tesco|-31.88
 11-06|Holiday pot|-150
 11-13|Holiday pot|150
 11-15|J Okafor|420
 11-20|TfL Travel Charge|-8.1`), R = bank(212.3, L);
add('uk-app-personal-account-pots-names-only', 1, L, doc(`${h1('Personal Account statement')}${m('01/11/2026 - 30/11/2026')}${m('Sort code 04-00-75 &nbsp; Account number 71120934')}${kv([['Personal Account balance', '&pound;' + n2(last(R))], ['Total outgoings', '-&pound;192.38'], ['Total deposits', '+&pound;570.00']])}
${tx(['Date', 'Description', '>(GBP) Amount', '>(GBP) Balance'], R.map(r => [uk(r.d), r.s, sg(r.v), n2(r.b)]))}`), { bal: [212.3, last(R)] }); }

{ const L = rows(`11-03|HMRC VAT|-1840.22
 11-03|BACS Hartley Supplies|-612
 11-07|Stripe payout|3310.6
 11-07|Card terminal rental|-24
 11-19|Cheque 000418|-90
 11-28|Account charge|-8.5`), R = bank(4021.9, L), D = once(dM);
add('uk-business-account-type-column-page-two-without-headings', 1, L, doc(`${h1('Business Current Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Balance on 1 November 2026', '&pound;4,021.90'], ['Money in', '&pound;3,310.60'], ['Money out', '&pound;2,574.72'], ['Balance on 30 November 2026', '&pound;' + n2(last(R))]])}
${tx(['Date', 'Type', 'Description', '>Money out', '>Money in', '>Balance'], R.slice(0, 3).map(r => [D(r.d), r.v > 0 ? 'BGC' : 'BP', r.s, out(r), inn(r), n2(r.b)]))}${PB}${tx(null, R.slice(3).map(r => [dM(r.d), 'DEB', r.s, out(r), inn(r), n2(r.b)]), ['Date', 'Type', 'Description', '>Money out', '>Money in', '>Balance'])}`)); }

{ const L = rows(`11-02|Standing order to rent account|-725
 11-02|Unpaid standing order|725
 11-02|Unpaid item fee|-5
 11-13|Universal Credit|611.4
 11-16|Direct debit British Gas|-88`), R = bank(140.2, L), D = once(dM);
add('uk-basic-account-unpaid-standing-order-same-day-date-once', 1, L, doc(`${h1('Basic Current Account')}${m('Your statement 1 Nov 2026 - 30 Nov 2026')}
${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', '140.20'], ...R.map((r, i) => [D(r.d), r.s, out(r), inn(r), i === 2 || i > 2 ? n2(r.b) : '']), ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', n2(last(R))]])}`)); }

{ const L = rows(`11-04|Withdrawal by 32 day notice|-2000
 11-30|Gross interest|58.33`), R = bank(21000, L);
add('uk-business-notice-account-with-notice-given-box', 1, L, doc(`${h1('32 Day Notice Account')}${m('Statement period: 1 November 2026 - 30 November 2026')}${kv([['Opening balance', '&pound;21,000.00'], ['Closing balance', '&pound;' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, (r.v < 0 ? '-£' : '£') + n2(r.v), '£' + n2(r.b)]))}
${h3('Withdrawal notices you have given')}${tx(['Notice date', 'Available from', '>Amount'], [['12 Nov 2026', '14 Dec 2026', '£1,500.00']])}${m('Interest rate 3.35% gross / 3.40% AER')}`)); }

{ const L = rows(`11-02|Card load|300
 11-05|Hotel Lutetia Paris|-184.2
 11-06|Cash withdrawal Paris|-60
 11-20|Hotel Lutetia Paris refund|20.5`), R = bank(12, L);
add('uk-travel-prepaid-card-load-and-spend-debit-credit', 1, L, doc(`${h1('Travel Money Card statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '&pound;12.00'], ['Closing balance', '&pound;' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

{ const L = rows(`11-18|SPORTS DIRECT|-55
 11-12|PAYMENT RECEIVED THANK YOU|120
 11-09|SPORTS DIRECT REFUND|40
 11-04|GREGGS 0881|-6.35`), o = 120;
add('uk-credit-card-newest-first-minus-credits-statement-balance-words', 1, L, doc(`${h1('Credit card statement')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Previous balance', '&pound;120.00'], ['New balance', '&pound;' + n2(o - sum(L))], ['Minimum payment', '&pound;1.35'], ['Credit limit', '&pound;3,000.00']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-£' : '£') + n2(r.v)]))}`), { card: true }); }

// ================================================================ Canada
{ const L = rows(`11-02|INTERAC e-Transfer sent M Roy|-200
 11-03|INTERAC e-Transfer cancelled M Roy|200
 11-09|Pre-authorized payment HYDRO|-118.7
 11-13|Payroll deposit CITY OF GUELPH|1622.05
 11-20|NSF fee|-48`), R = bank(95.1, L);
add('ca-joint-chequing-cancelled-etransfer-trailing-minus-overdrawn', 1, L, doc(`${h1('Everyday Chequing Account')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}
${tx(['Date', 'Description', '>Cheques & Debits ($)', '>Deposits & Credits ($)', '>Balance ($)'], [['Nov 1', 'Opening balance', '', '', '95.10'], ...R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? '-' : '')]), ['Nov 30', 'Closing balance', '', '', n2(last(R))]])}`)); }

{ const L = rows(`11-03|LOBLAWS #1033 TORONTO ON|-142.18
 11-05|ANNUAL FEE|-120
 11-06|ANNUAL FEE REBATE|120
 11-12|PAYMENT - THANK YOU / PAIEMENT - MERCI|830.4
 11-27|PRESTO MOBILE TORONTO ON|-40`), o = 830.4;
add('ca-visa-annual-fee-and-rebate-trans-posting-dates', 1, L, doc(`${h1('Cash Back Visa Infinite Card')}${m('STATEMENT FROM NOV 01 TO NOV 30, 2026')}${kv([['PREVIOUS STATEMENT BALANCE', '$830.40'], ['NEW BALANCE', '$' + n2(o - sum(L))], ['Minimum payment', '$10.00'], ['Credit limit', '$9,000.00']])}
${tx(['TRANSACTION DATE', 'POSTING DATE', 'ACTIVITY DESCRIPTION', '>AMOUNT ($)'], L.map(r => [Md(r.d).toUpperCase(), Md(r.d).toUpperCase(), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`), { card: true }); }

{ const L = rows(`11-05|Funds advanced|-1500
 11-15|Payment from chequing|250
 11-30|Interest|-22.18`), R = owed(3200, L);
add('ca-student-line-of-credit-in-school-lender-signed', 1, L, doc(`${h1('Student Line of Credit')}${m('Statement period Nov 1 - Nov 30, 2026')}${kv([['Previous balance', '$3,200.00'], ['New balance', '$' + n2(last(R))], ['Credit limit', '$20,000.00'], ['Minimum payment', '$22.18']])}
${tx(['Date', 'Description', '>Amount ($)', '>Balance owing ($)'], R.map(r => [Md(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-01|Allowance from Mom|20
 11-01|Gift from Grandma|50
 11-14|Purchase INDIGO 0921|-31.49
 11-30|Interest|0.03`), R = bank(88.4, L), D = once(Md);
add('ca-youth-savings-date-once-balance-last-of-day', 1, L, doc(`${h1('Youth Savings Account')}${m('November 1 to November 30, 2026')}${kv([['Opening balance', '$88.40'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map((r, i) => [D(r.d), r.s, out(r), inn(r), i === 0 ? '' : n2(r.b)]))}`)); }

{ const L = rows(`11-10|MONTHLY PAYMENT|1204.18
 11-10|INTEREST|-811.02
 11-25|LUMP SUM PAYMENT|5000`), R = owed(268400.12, L);
add('ca-mortgage-lump-sum-interest-lender-signed', 1, L, doc(`${h1('Mortgage Statement')}${m('Statement period 2026-11-01 to 2026-11-30')}${kv([['Opening balance', '$268,400.12'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [r.d, r.s, sg(-r.v), n2(r.b)]))}`), { loan: true }); }

// ================================================================ Australia
{ const L = rows(`11-16|Interest earned for term|812.5
 11-16|Interest paid to account 062-014 1022 8831|-812.5
 11-16|Additional funds at rollover|5000`), R = bank(50000, L);
add('au-term-deposit-rollover-interest-paid-away', 1, L, doc(`${h1('Term Deposit Statement')}${m('BSB 062-014 &nbsp; Account 5010 2283')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$50,000.00 CR'], ['Closing balance', '$' + n2(last(R)) + ' CR']])}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), '$' + n2(r.b) + ' CR']))}`)); }

{ const L = rows(`11-03|VISA DEBIT WOOLWORTHS 1182|-96.4
 11-05|OSKO FROM T NGUYEN|45
 11-11|BPAY ORIGIN ENERGY|-210.3
 11-12|PAY ANYONE TO S9 SAVER|-400
 11-18|SALARY BLUEGUM PTY LTD|2830`), R = bank(1310.5, L);
add('au-mutual-bank-access-account-dollar-trailing-minus', 1, L, doc(`${h1('S1 Everyday Access')}${m('BSB 813-049 &nbsp; Member 118337')}${m('Statement from 01/11/2026 to 30/11/2026')}
${tx(['Date', 'Transaction Details', '>Amount', '>Balance'], [['01/11/2026', 'Opening Balance', '', '$1,310.50'], ...R.map(r => [uk(r.d), r.s, '$' + n2(r.v) + (r.v < 0 ? '-' : ''), '$' + n2(r.b)]), ['30/11/2026', 'Closing Balance', '', '$' + n2(last(R))]])}`)); }

{ const L = rows(`11-02|Direct Debit|1140
 11-30|Interest|-402.6
 12-02|Direct Debit|1140`), R = owed(61200, L);
add('au-chattel-mortgage-equipment-contract-direct-debit', 1, L, doc(`${h1('Asset Finance Contract Statement')}${m('Contract 4410-99817 &nbsp; ABN 48 123 123 124')}${m('Statement period 01/11/2026 to 05/12/2026')}${kv([['Opening balance', '$61,200.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-03|JB HI FI CHADSTONE|-899
 11-10|BPAY PAYMENT RECEIVED|640.2
 11-15|CHEMIST WAREHOUSE|-32.95
 11-22|JB HI FI CHADSTONE REFUND|49`), o = 640.2;
add('au-credit-card-instalment-plan-summary-table-below', 1, L, doc(`${h1('Low Rate Credit Card')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$640.20'], ['Closing balance', '$' + n2(o - sum(L))], ['Credit limit', '$8,000.00'], ['Minimum payment due', '$31.00'], ['Payment due date', '20 Dec 2026']])}
${h3('Your transactions')}${tx(['Date', 'Transaction details', '>Amount ($)'], L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}
${h3('Your instalment plans')}${tx(['Start date', 'Plan', '>Original amount', '>Monthly instalment', '>Plan balance'], [['04 Aug 2026', 'Harvey Norman 12 months', '1,200.00', '100.00', '900.00']])}`), { card: true }); }

{ const L = rows(`11-02|Transfer to xx8831 CommBank app|-500
 11-02|Transfer from xx8831 CommBank app|500
 11-09|Direct Credit Medicare|41.4
 11-23|Cash Dep Branch Hawthorn|300`), R = bank(0, L);
add('au-complete-access-balance-cr-nil-start', 1, L, doc(`${h1('Complete Access')}${m('Account number 063-019 1044 2210')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', '2026 OPENING BALANCE', '', '', 'Nil'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), r.b ? `$${n2(r.b)} ${r.b < 0 ? 'DR' : 'CR'}` : '$0.00']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$341.40 CR']])}`)); }

// ================================================================ Ireland
{ const L = rows(`11-05|Shares lodgement|40
 11-05|Loan repayment|110
 11-19|Shares withdrawal|-60`); const sh = [840, 840, 780], ln = [2400, 2290, 2290];
add('ie-credit-union-share-and-loan-balance-columns', 1, L, doc(`${h1('Member Statement of Account')}${m('Member No 20418 &nbsp; Period 01/11/2026 to 30/11/2026')}
${tx(['Date', 'Details', '>Paid In', '>Paid Out', '>Share Balance', '>Loan Balance'], L.map((r, i) => [uk(r.d), r.s, inn(r), out(r), n2(sh[i]), n2(ln[i])]))}`)); }

{ const L = rows(`11-02|DIRECT DEBIT|913.5
 11-30|INTEREST|-644.12
 12-02|DIRECT DEBIT|913.5
 12-31|INTEREST|-642.8`).map(r => r.d === '2026-12-31' ? { ...r, d: '2026-12-28' } : r), R = owed(201440, L);
add('ie-home-mortgage-annual-debit-credit-columns', 1, L, doc(`${h1('Home Mortgage Account Statement')}${m('Statement period 01/11/2026 to 28/12/2026 &nbsp; All amounts in euro')}${kv([['Opening balance', '201,440.00'], ['Closing balance', n2(last(R))]])}
${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-03|POS CENTRA RANELAGH|-18.25
 11-04|D/D ELECTRIC IRELAND|-144.9
 11-09|CT SALARY|2210.77
 11-20|ATM DUNDRUM|-150
 11-27|FEE-QTR TO 27NOV26|-14.6`), R = bank(-210.44, L), D = once(dMy), b = v => n2(v) + (v < 0 ? ' OD' : '');
add('ie-current-od-marks-quarterly-fee-date-once', 1, L, doc(`${h1('Personal Bank Account Statement')}${m('Statement date 30 Nov 2026 &nbsp; BIC AIBKIE2D')}
${tx(['Date', 'Transaction details', '>Payments - out', '>Payments - in', '>Balance'], [['01 Nov 2026', 'BALANCE FORWARD', '', '', '210.44 OD'], ...R.map(r => [D(r.d), r.s, out(r), inn(r), b(r.b)])])}`), { bal: [-210.44, last(R)] }); }

// ================================================================ India
{ const L = rows(`11-02|UPI/DR/6312/SWIGGY/YESB|-412
 11-02|UPI/REV/6312/SWIGGY/YESB|412
 11-10|NEFT CR-CITI0001-INFOBEAM SALARY|124500
 11-15|ACH D- HDFCLTD-EMI|-38200
 11-29|INT.PD:01-09-2026 TO 29-11-2026|918`), R = bank(218450.75, L);
add('in-savings-upi-reversal-serial-number-first-column', 1, L, doc(`${h1('Account Statement')}${m('Savings Account &nbsp; IFSC UTIB0000112')}${m('Statement period 01-11-2026 to 30-11-2026')}${kv([['Opening Balance', '2,18,450.75'], ['Closing Balance', lakh(last(R))]])}
${tx(['S.No', 'Tran Date', 'Particulars', '>Debit', '>Credit', '>Balance'], R.map((r, i) => [i + 1, uk(r.d).replace(/\//g, '-'), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]))}`)); }

{ const L = rows(`11-05|BIGBASKET BANGALORE|-1845.5
 11-08|AMAZON PAY INDIA REFUND|699
 11-15|CC PAYMENT NETBANKING|22000
 11-21|IRCTC NEW DELHI|-2310`), o = 21980;
add('in-credit-card-plus-sign-marks-credits-only', 1, L, doc(`${h1('Millennia Credit Card Statement')}${m('Billing Period 01 Nov, 2026 - 30 Nov, 2026')}${kv([['Previous Statement Dues', '₹21,980.00'], ['Total Amount Due', '₹' + lakh(o - sum(L))], ['Minimum Amount Due', '₹200.00'], ['Total Credit Limit', '₹1,50,000.00']])}
${tx(['Date', 'Transaction Description', '>Amount'], L.map(r => [uk(r.d), r.s, (r.v > 0 ? '+ ' : '') + '₹' + lakh(r.v)]))}`), { card: true, bal: [o, r2(o - sum(L))] }); }

{ const L = rows(`11-05|EMI DUE|-18250
 11-05|EMI RECEIVED|18250
 11-12|CHEQUE BOUNCE CHARGES|-590
 11-14|BOUNCE CHARGES RECEIVED|590`), R = owed(0, L);
add('in-personal-loan-soa-emi-due-and-received', 1, L, doc(`${h1('Statement of Account - Personal Loan')}${m('Period 01/11/2026 to 30/11/2026')}${kv([['Opening Balance', '0.00'], ['Closing Balance', '0.00']])}
${tx(['Date', 'Particulars', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-10|RD Installment 07|5000
 11-30|Interest Credited|212
 11-30|TDS Deducted|-21.2`), R = bank(30000, L);
add('in-recurring-deposit-installment-tds', 1, L, doc(`${h1('Recurring Deposit Account Statement')}${m('Statement period 01/11/2026 to 30/11/2026 &nbsp; IFSC SBIN0001882')}
${tx(['Txn Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'Opening Balance', '', '', '30,000.00'], ...R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)])])}`)); }

// ================================================================ New Zealand
{ const L = rows(`11-03|EFTPOS COUNTDOWN PETONE|-74.6
 11-05|A/P RENT K TAMIHANA|-460
 11-06|EFTPOS REFUND KMART|29
 11-12|D/C MSD FAMILY SUPPORT|311.8
 11-20|I/B TRANSFER TO 00|-100`), R = bank(702.15, L);
add('nz-joint-account-eftpos-refund-day-month-dates', 1, L, doc(`${h1('Freedom Account')}${m('Account 38-9004-0112233-01')}${m('Statement period 1 November 2026 to 30 November 2026')}
${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [['1 Nov', 'Opening Account Balance', '', '', '$702.15'], ...R.map(r => [`${+r.d.slice(8)} Nov`, r.s, r.v < 0 ? '$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b)]), ['30 Nov', 'Closing Account Balance', '', '', '$' + n2(last(R))]])}`)); }

{ const L = rows(`11-04|AIR NEW ZEALAND AUCKLAND|-389
 11-13|PAYMENT RECEIVED|512.6
 11-19|AIR NEW ZEALAND AUCKLAND|389
 11-28|CREDIT CARD REPAYMENT INSURANCE|-4.1`), o = 512.6;
add('nz-credit-card-merchant-refund-same-name-cr', 1, L, doc(`${h1('Airpoints Visa')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$512.60'], ['Closing balance', '$' + n2(o - sum(L))], ['Credit limit', '$5,000.00'], ['Minimum payment due', '$4.10']])}
${tx(['Date', 'Processed', 'Details', '>Amount'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`), { card: true }); }

// ================================================================ South Africa
{ const L = rows(`11-01|Salary Protea Foods|18500
 11-02|Debit order Discovery Health|-3120.5
 11-05|Checkers Sixty60|-642.35
 11-05|Cash sent to 082 555 0101|-300
 11-30|Monthly account fee|-7.5`), R = bank(412.08, L), f = v => (v < 0 ? '-R' : 'R') + n2(v);
add('za-app-bank-rand-prefix-signed', 1, L, doc(`${h1('Main Account Statement')}${m('From date 01/11/2026 &nbsp; To date 30/11/2026')}${kv([['Opening balance', 'R412.08'], ['Closing balance', f(last(R))]])}
${tx(['Posting Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, f(r.v), f(r.b)]))}`)); }

{ const L = rows(`11-01|Debit order instalment|12480
 11-30|Interest debited|-10212.4
 11-30|Monthly service fee|-69`), R = owed(1204500, L), z = v => n2(v).replace(/,/g, ' ');
add('za-home-loan-debits-credits-space-thousands', 1, L, doc(`${h1('Home Loan Statement')}${m('Statement from 01 November 2026 to 30 November 2026')}${kv([['Opening balance', z(1204500)], ['Closing balance', z(last(R))]])}
${tx(['Date', 'Transaction description', '>Debits', '>Credits', '>Balance'], R.map(r => [dMy(r.d), r.s, r.v < 0 ? z(r.v) : '', r.v > 0 ? z(r.v) : '', z(r.b)]))}`), { loan: true }); }

// ================================================================ Singapore
{ const L = rows(`11-04|SHENG SIONG BEDOK|-61.2
 11-12|GIRO PAYMENT|400
 11-20|FAIRPRICE REFUND|18.4`), K = rows(`11-09|SHOPEE SINGAPORE|-129.9
 11-16|GRAB RIDES|-14.3`), A = [...L, ...K];
add('sg-two-cards-one-bill-previous-balance-and-subtotal-each', 1, A, doc(`${h1('Credit Cards Statement')}${m('Statement Date 30 Nov 2026')}${kv([['Total Outstanding Balance', '1,022.00'], ['Minimum Payment Due', '50.00'], ['Payment Due Date', '21 Dec 2026'], ['Credit Limit', '12,000.00']])}
${h3('ONE CARD 4119-XXXX-XXXX-2201')}${tx(['Date', 'Description', '>Amount (SGD)'], [['', 'PREVIOUS BALANCE', '835.00'], ...L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]), ['', 'SUB TOTAL', '477.80']])}
${h3("LADY'S CARD 5523-XXXX-XXXX-8830")}${tx(['Date', 'Description', '>Amount (SGD)'], [['', 'PREVIOUS BALANCE', '400.00'], ...K.map(r => [dM(r.d), r.s, n2(r.v)]), ['', 'SUB TOTAL', '544.20']])}`), { card: true, bal: [1235, 1022] }); }

{ const L = rows(`11-02|Koufu Punggol|-6.8
 11-08|PayNow Lim Wei|25
 11-15|Netflix|-19.98
 11-28|Bonus interest|3.12`), R = bank(1500, L);
add('sg-digital-bank-account-neutral-words', 1, L, doc(`${h1('Digital Account')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '1,500.00 SGD'], ['Closing balance', n2(last(R)) + ' SGD']])}
${tx(['Date', 'Transaction', '>Amount (SGD)', '>Balance (SGD)'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`), { bal: [1500, last(R)] }); }

// ================================================================ euro area
{ const L = rows(`11-02|Miete Musterstrasse 4|-780
 11-06|Gehalt Beispiel GmbH|2650
 11-16|REWE Markt|-54.12
 11-27|Stadtwerke|-96`), o = 1240.5, f = v => comma(v) + (v < 0 ? '-' : '+');
add('eu-girokonto-old-balance-new-balance-plus-minus-suffix', 1, L, doc(`${h1('Account statement 11/2026')}${m('IBAN DE12 5001 0517 0648 4898 90')}${kv([['Old balance as of 31.10.2026', comma(o) + '+'], ['New balance as of 30.11.2026', comma(o + sum(L)) + '+']])}
${tx(['Booking date', 'Value date', 'Description', '>Amount EUR'], L.map(r => [dot(r.d), dot(r.d), r.s, f(r.v)]))}`), { bal: [o, r2(o + sum(L))] }); }

{ const L = rows(`11-03|Mercadona|-48.2
 11-10|Transfer from Ana Ruiz|200
 11-17|Farmacia Sol|-12.75`), R = bank(610, L);
add('eu-spain-english-value-date-euro-prefix-space', 1, L, doc(`${h1('Online Account Statement')}${m('Period 01/11/2026 - 30/11/2026 &nbsp; IBAN ES91 2100 0418 4502 0005 1332')}${kv([['Opening balance', '€ 610,00'], ['Closing balance', '€ ' + comma(last(R))]])}
${tx(['Transaction date', 'Value date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), uk(r.d), r.s, '€ ' + (r.v < 0 ? '-' : '') + comma(r.v), '€ ' + comma(r.b)]))}`)); }

{ const L = rows(`11-04|Invoice 2210 Dupont SARL|3400
 11-05|SEPA transfer Atelier Nord|-1250
 11-05|SEPA transfer fee|-0.5
 11-24|SEPA transfer returned Atelier Nord|1250`), R = bank(905.4, L);
add('eu-business-account-returned-sepa-transfer', 1, L, doc(`${h1('Business Account')}${m('Statement 01.11.2026 - 30.11.2026 &nbsp; IBAN FR76 3000 6000 0112 3456 7890 189')}${kv([['Opening balance', '905.40 EUR'], ['Closing balance', n2(last(R)) + ' EUR']])}
${tx(['Date', 'Counterparty', 'Reference', '>Amount', '>Balance'], R.map((r, i) => [dot(r.d), r.s, 'F-' + (118 + i), sg(r.v) + ' EUR', n2(r.b) + ' EUR']))}`)); }

// ================================================================ hard edge cases
{ const L = rows(`11-03|BUNNINGS|-140
 11-10|PAYMENT RECEIVED|300
 11-19|COLES|-52`), Z = rows(`11-12|HARVEY NORMAN MOVED TO PLAN|900
 11-12|INSTALMENT PLAN 1 CREATED|-900`), o = 1300;
add('edge-card-instalment-plan-activity-nets-to-zero', 0, [...L, ...Z], doc(`${h1('Credit Card Statement')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$1,300.00'], ['Closing balance', '$' + n2(o - sum(L))], ['Credit limit', '$8,000.00'], ['Minimum payment due', '$31.00']])}
${h3('Transactions')}${tx(['Date', 'Details', '>Amount'], L.map(r => [dM(r.d), r.s, sg(-r.v)]))}
${h3('Instalment plans')}${tx(['Date', 'Details', '>Amount'], Z.map(r => [dM(r.d), r.s, sg(-r.v)]))}`), { card: true }); }

{ const L = rows(`11-03|Greenway Market|-52.1
 11-09|Payroll|900
 11-17|Rent|-640`), R = bank(400, L), B = t => `<b style="position:relative">${t}<b style="position:absolute;left:0.6pt;top:0;white-space:nowrap">${t}</b></b>`;
add('edge-fake-bold-text-drawn-twice-slightly-apart', 0, L, doc(`${h1('Checking Account')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$400.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), B(r.s), B(sg(r.v)), B(n2(r.b))]))}`)); }

{ const L = rows(`11-03|Card payment Boots|-12.4
 11-07|Faster payment from D Shah|150
 11-15|Direct debit Vodafone|-28
 11-22|Card payment Aldi|-43.15`), R = bank(300, L);
add('edge-duplicate-copy-watermark-across-table', 0, L, doc(`${h1('Current Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '£300.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}<div style="position:absolute;left:170px;top:140px;font-size:44pt;color:#ddd;transform:rotate(-20deg)">DUPLICATE COPY</div>`)); }

{ const L = rows(`11-04|Card purchase Lidl|-22.6
 11-11|Transfer from savings|100
 11-20|CLOSING BALANCE|-577.4`), R = bank(500, L);
add('edge-account-closed-last-row-called-closing-balance', 0, L, doc(`${h1('Current Account - closed')}${m('Statement period 01/11/2026 to 20/11/2026')}${kv([['Opening balance', '£500.00'], ['Closing balance', '£0.00']])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

add('edge-quiet-month-no-transactions', 0, [], doc(`${h1('Savings Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '£1,200.00'], ['Closing balance', '£1,200.00']])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '1,200.00'], ['30/11/2026', 'Balance carried forward', '', '', '1,200.00']])}${m('There were no transactions on this account during this period.')}`));

{ const L = rows(`11-05|Direct debit|210
 11-20|Interest|-33.4
 11-28|Direct debit|40`), R = owed(4400, L);
add('edge-hire-purchase-printed-CR-DR-owed-balance-unmarked', 0, L, doc(`${h1('Hire Purchase Agreement')}${m('Agreement 100-22817 &nbsp; Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '4,400.00'], ['Closing balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : ' DR'), n2(r.b)]))}`), { loan: true }); }

{ const L = rows(`11-02|Card purchase Shell|-40
 11-05|Deposit|300
 11-11|Card purchase Target|-25.5
 11-19|Card purchase Target return|25.5`), R = bank(150, L);
add('edge-amount-printed-on-second-line-of-each-row', 0, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$150.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map((r, i) => [us(r.d), `${r.s}<br>Ref 8841${i}`, `<br>${sg(r.v)}`, `<br>${n2(r.b)}`]))}`)); }

{ const L = rows(`11-03|Trust distribution J Hale|-500
 11-12|Dividend VTI|220.4
 11-12|Trustee fee|-75`), R = bank(8000, L);
add('edge-wide-landscape-ten-columns-teller-branch', 0, L, doc(`${h1('Trust Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$8,000.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Post Date', 'Branch', 'Teller', 'Seq No', 'Description', 'Check No', '>Debit', '>Credit', '>Balance'], R.map((r, i) => [us(r.d), us(r.d), '014', '22', '000' + i, r.s, '', out(r), inn(r), n2(r.b)]))}`, '@page{size:letter landscape}')); }

{ const L = rows(`2026-12-30|Card purchase Kroger|-31
 2027-01-02|Deposit|200
 2027-01-04|Card purchase Shell|-28`).map(r => ({ ...r, d: r.d.replace('2027', '2026').replace('2026-12', '2025-12') })), R = bank(90, L);
add('edge-new-year-numeric-dates-without-year', 0, L, doc(`${h1('Checking')}${m('Statement period 12/15/2025 - 01/14/2026')}${kv([['Beginning balance', '$90.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}`)); }

{ const L = rows(`11-03|=HYPERLINK("http://evil.example","x")|-10
 11-04|@SUM(1+1)*cmd|' /C calc'!A0|-5`.replace("cmd|' /C calc'!A0", "cmd' /C calc'!A0")).concat(rows(`11-05|&lt;img src=x onerror=alert(1)&gt;|20`)), R = bank(100, L);
add('edge-hostile-descriptions', 0, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$100.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}`)); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o))), results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.L, c.o); } catch (e) { results[i] = { status: 'flagged', error: 1, detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.needless ? ' [needless warning]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) {
  const real = results.filter((r, i) => list[i].real), k = (A, s) => A.filter(r => r.status === s).length;
  console.log(`${list.length} probes, ${real.length} realistic (${k(real, 'correct')} correct, ${k(real, 'flagged')} flagged, ${k(real, 'silent')} silent); needless warnings ${results.filter(r => r.needless).length}; wrong dates ${results.filter(r => r.datesBad).length}; runner errors ${results.filter(r => r.error).length}`);
}
console.log(`cert49: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
