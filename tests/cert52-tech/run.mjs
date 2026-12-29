// cert52 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
// Expected rows are written from the account holder's side (money in positive) and were fixed before the tool was run.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => cases.push({ name, real, expect: L, html, o });
const r2 = v => Math.round(v * 100) / 100;
// 'MM-DD|description|holder-signed amount', one per line, in printed order; a full date is kept
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: d.length > 5 ? d : '2026-' + d, s: t, v: +v }; });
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
const nb = t => `<span style="white-space:nowrap">${t}</span>`;
const lend = r => sg(-r.v);                      // the lender's sign: charges plain, payments with a minus
const LOAN = { loan: true, just: /may be a loan/i }; // decided before the run: a loan statement whose signs come out right may still carry the "software differs on signs" note
const CARD = { card: true };
const P = (a, b) => m(`Statement period ${a} to ${b}`);

// ================================================================ United States
{ const dep = rows(`11-06|MOBILE CHECK DEPOSIT|210
 11-13|ACME FOODS DIRECT DEP|1184.22
 11-16|OVERDRAFT FEE REFUND|35`), wd = rows(`11-02|DBT CRD 0817 11/01 SPEEDWAY 04418|-31.08
 11-14|DUKE ENERGY BILL PAY|-140.77
 11-19|DBT CRD 1220 11/18 KROGER 418|-88.63`), fee = rows(`11-03|OVERDRAFT ITEM FEE|-35`), all = [...dep, ...wd, ...fee], o = -45.1, c = r2(o + sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-checking-opens-overdrawn-equal-fee-and-refund-in-unsigned-sections', 1, all, doc(`${h1('Free Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '-$45.10'], ['Deposits and credits', '$' + n2(sum(dep))], ['Withdrawals and debits', '$' + n2(sum(wd))], ['Service charges', '$35.00'], ['Ending balance', '$' + n2(c)]])}
${h3('Deposits and credits')}${T(dep)}${h3('Withdrawals and debits')}${T(wd)}${h3('Service charges')}${T(fee)}`)); }
{ const L = rows(`11-03|ONLINE PAYMENT THANK YOU|300
 11-05|SHELL OIL 5744 DAYTON OH|-42.17
 11-07|RETURNED PAYMENT - INSUFFICIENT FUNDS|-300
 11-07|RETURNED PAYMENT FEE|-29
 11-12|ONLINE PAYMENT THANK YOU|300
 11-18|MEIJER 114 DAYTON OH|-96.4
 11-30|INTEREST CHARGE ON PURCHASES|-11.06`), o = 902.33, c = r2(o - sum(L));
add('us-card-payment-returned-then-paid-again', 1, L, doc(`${h1('Everyday Rewards Mastercard')}${m('Billing cycle 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$902.33'], ['New balance', '$' + n2(c)], ['Minimum payment due', '$40.00'], ['Payment due date', '12/25/2026']])}${h3('Transactions')}${tx(['Trans date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`), CARD); }
{ const pay = rows(`11-10|PAYMENT RECEIVED|250`), ret = rows(`11-14|TARGET T-0914 RETURN|54.99
 11-21|ANNUAL FEE CREDIT|95`), pur = rows(`11-02|TARGET T-0914 AUSTIN TX|-54.99
 11-09|HEB 442 AUSTIN TX|-130.2
 11-25|LYFT RIDE|-18.75`), fee = rows(`11-01|ANNUAL FEE|-95`), all = [...pay, ...ret, ...pur, ...fee], o = 250, c = r2(o - sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, '$' + n2(r.v)]));
add('us-card-unsigned-returns-section-equals-a-purchase-and-the-fee', 1, all, doc(`${h1('Travel Visa Signature')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$250.00'], ['Payments', '- $250.00'], ['Returns and other credits', '- $' + n2(sum(ret))], ['Purchases', '+ $' + n2(sum(pur))], ['Fees', '+ $95.00'], ['New balance', '$' + n2(c)], ['Payment due date', '12/27/2026'], ['Credit limit', '$8,000.00']])}
${h3('Payments')}${T(pay)}${h3('Returns and other credits')}${T(ret)}${h3('Purchases')}${T(pur)}${h3('Fees')}${T(fee)}`), CARD); }
{ const L = rows(`11-03|Payment - ACH withdrawal First Tulsa Bank R Lopez|110
 11-17|Payment - ACH withdrawal First Tulsa Bank R Lopez|110`), o = 1430, c = r2(o - sum(L));
add('us-patient-financing-no-interest-plan-ach-withdrawal-payments', 1, L, doc(`${h1('Bright Smile Patient Financing')}${m('Account statement &nbsp; 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$1,430.00'], ['New balance', '$' + n2(c)], ['Next payment', '12/03/2026']])}${m('No interest if paid in full by 11/03/2027')}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const pay = rows(`11-08|AUTOPAY PAYMENT - THANK YOU|512.09`), pur = rows(`11-02|WEGMANS 88 ITHACA NY|-74.35
 11-06|ITHACA COFFEE CO|-6.25
 11-11|AMTRAK .COM|-118
 11-20|STAPLES 0099|-32.4
 11-26|NETGEAR SUPPORT|-14.99`), all = [...pay, ...pur], o = 512.09, c = r2(o - sum(all)), side = (t, body) => `<div style="border:1px solid #999;padding:6px;width:170px"><b>${t}</b><br>${body}</div>`;
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(-r.v)]));
add('us-card-rewards-sidebar-beside-the-transactions', 1, all, doc(`${h1('Cash Preferred Card')}${m('Opening/Closing Date 11/01/26 - 11/30/26')}${kv([['Previous Balance', '$512.09'], ['Payment, Credits', '-$512.09'], ['Purchases', '+$' + n2(sum(pur))], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/27/26']])}
<div style="display:flex;gap:18px"><div style="flex:1">${h3('PAYMENTS AND OTHER CREDITS')}${T(pay)}${h3('PURCHASE')}${T(pur)}</div>${side('YOUR REWARDS', 'Previous cash back<br>$41.20<br>+ Earned this month<br>$7.38<br>= Available to redeem<br>$48.58')}</div>`), CARD); }
{ const L = rows(`11-02|Draw - seed and fertilizer invoice|-8200
 11-10|Payment from grain sale|15000
 11-10|Interest paid from payment|-412.88
 11-23|Draw - diesel|-2650.4`), o = 41200, R = owed(o, L);
add('us-farm-operating-line-draws-and-grain-payment-running', 1, L, doc(`${h1('Farm Operating Line of Credit')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning principal balance', '$41,200.00'], ['Ending principal balance', '$' + n2(last(R))], ['Credit limit', '$75,000.00']])}${tx(['Date', 'Transaction', '>Advances', '>Payments', '>Balance'], R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`11-02|Withdrawal ATM #88 1201 MAIN|-60
 11-02|ATM surcharge rebate|3
 11-09|Deposit ACH VA BENEF|812.7
 11-15|Withdrawal Transfer to share 0070|-250
 11-15|Withdrawal Bill Pay CITY WATER|-41.16
 11-30|Dividend 0.150%|.12`), R = bank(318.44, L), od = d => D(d).mon + D(d).d;
add('us-credit-union-dates-without-a-space-and-dividend-rate-row', 1, L, doc(`${h1('Regular Shares 0001')}${m('Statement period Nov 1, 2026 through Nov 30, 2026')}${tx(['Post', 'Transaction Description', '>Amount', '>New Balance'], [['Nov01', 'Previous Balance', '', '318.44'], ...R.map(r => [od(r.d), r.s, n2(r.v) + (r.v < 0 ? '-' : ''), n2(r.b)]), ['Nov30', 'New Balance', '', n2(last(R))]])}`)); }
{ const cr = rows(`11-02|LOCKBOX DEPOSIT 004418|18220.5
 11-09|INCOMING WIRE ORIG: HALE SUPPLY LLC|42000
 11-17|ACH RETURN SETTLEMENT|1350`), db = rows(`11-05|OUTGOING WIRE BNF: KLINE MACHINERY|-27600
 11-16|ACH ORIGINATION PAYROLL|-21344.18
 11-24|ACCOUNT ANALYSIS FEE|-186.4`), all = [...cr, ...db], o = 60318.92, c = r2(o + sum(all));
const T = (L, k) => tx(['Date', 'Customer reference', 'Bank reference', 'Description', '>Amount'], L.map((r, i) => [usS(r.d), i ? '' : '88120' + k, '7000' + k + '41' + i, r.s, n2(r.v)]));
add('us-treasury-services-credits-debits-with-two-reference-columns', 1, all, doc(`${h1('Commercial Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Opening ledger balance', '60,318.92'], ['Total credits (3)', n2(sum(cr))], ['Total debits (3)', n2(sum(db))], ['Closing ledger balance', n2(c)]])}${h3('Credits')}${T(cr, 1)}${h3('Debits')}${T(db, 2)}`)); }
{ const L = rows(`10-02|Transfer from checking 4410|200
 10-31|Interest payment|1.14
 11-02|Transfer from checking 4410|200
 11-19|Transfer to checking 4410|-500
 11-30|Interest payment|1.02
 12-02|Transfer from checking 4410|200
 12-24|Withdrawal at branch|-150`), R = bank(3204.6, L), Q = i => R.filter(r => D(r.d).m === i);
add('us-quarterly-savings-three-monthly-tables-with-month-end-balances', 1, L, doc(`${h1('Way2Save Savings')}${m('October 1, 2026 - December 28, 2026')}${kv([['Beginning balance on 10/1', '$3,204.60'], ['Ending balance on 12/28', '$' + n2(last(R))]])}${[['10', 'October'], ['11', 'November'], ['12', 'December']].map(([k, n]) => h3(n + ' 2026') + tx(['Date', 'Description', '>Deposits / Additions', '>Withdrawals / Subtractions', '>Ending daily balance'], [...Q(k).map(r => [`${+D(r.d).m}/${+D(r.d).d}`, r.s, inn(r), out(r), n2(r.b)]), ['', 'Balance at month end', '', '', n2(last(Q(k)))]])).join('')}`)); }
{ const pay = rows(`11-16|PAYMENT RECEIVED -- THANK YOU|1884.2`), pur = rows(`11-03|GRAINGER 9281 CHICAGO IL|-318.4
 11-07|UNITED 0162 HOUSTON TX|-642.1
 11-19|GRAINGER 9281 CHICAGO IL CREDIT|58.2
 11-24|WEWORK 41 NEW YORK NY|-425`), tax = [18.4, 0, -3.36, 34.66], all = [...pay, ...pur], o = 1884.2, c = r2(o - sum(all));
add('us-purchasing-card-with-sales-tax-column-before-amount', 1, all, doc(`${h1('Commercial Purchasing Card Statement')}${m('Statement closing date 11/28/2026')}${kv([['Previous balance', '$1,884.20'], ['New balance', '$' + n2(c)], ['Payment due date', '12/20/2026'], ['Credit limit', '$20,000.00']])}${tx(['Post Date', 'Tran Date', 'Reference Number', 'Transaction Description', '>Sales Tax', '>Amount'], all.map((r, i) => [usS(r.d), usS(r.d), '2469216' + (31000 + i * 77), r.s, i ? n2(tax[i - 1]) : '', n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`), CARD); }
{ const L = rows(`11-02|KROGER 418 PURCHASE 45.10 CASH BACK 20.00|-65.1
 11-05|PAYROLL TALLGRASS CLINIC|940
 11-09|SPLIT TENDER 12.00 OF 30.00 GAP|-12
 11-14|VENMO CASHOUT|75
 11-22|RENT NOV BAL 0.00|-700`), o = 210.55, c = r2(o + sum(L));
add('us-checking-cash-back-amounts-in-description-no-running-balance', 1, L, doc(`${h1('Student Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$210.55'], ['Ending balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v)]))}`)); }
{ const L = rows(`11-01|Amy Ruiz - pizza|-18
 11-04|Ben Cole - concert tickets|85
 11-09|Lawn Pros LLC|-60
 11-12|Standard transfer to bank|-90
 11-20|Dana Wu - utilities|42.5`), o = 120, moves = L.filter((r, i) => i !== 2), c = r2(o + sum(moves));
add('edge-peer-payment-app-one-payment-funded-by-linked-bank', 0, L, doc(`${h1('Transaction history')}${m('November 1, 2026 - November 30, 2026')}${kv([['Beginning balance', '$120.00'], ['Ending balance', '$' + n2(c)]])}${tx(['Date', 'Description', 'Funding source', '>Amount (total)'], L.map((r, i) => [us(r.d), r.s, i === 2 ? 'Checking x4410' : 'App balance', (r.v < 0 ? '- $' : '+ $') + n2(r.v)]))}`), { just: /check needed/i }); }

// ================================================================ United Kingdom
{ const L = rows(`04-12|Subscription by Faster Payment|1000
 05-28|Government bonus|250
 06-03|Withdrawal - unauthorised|-400
 06-03|Government withdrawal charge|-100
 07-05|Subscription by Faster Payment|500
 08-27|Government bonus|125
 11-30|Interest|41.07`), R = bank(2250, L);
add('uk-lifetime-isa-government-bonus-and-withdrawal-charge', 1, L, doc(`${h1('Cash Lifetime ISA')}${m('Statement 6 April 2026 to 30 November 2026')}${kv([['Balance at 6 April 2026', '£2,250.00'], ['Balance at 30 November 2026', '£' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Paid in', '>Withdrawn', '>Balance'], R.map(r => [dMy(r.d), r.s, inn(r) && '£' + inn(r), out(r) && '£' + out(r), '£' + n2(r.b)]))}`)); }
{ const L = rows(`09-04|Bonds purchased|500
 10-02|Prize reinvested|25
 11-02|Prize reinvested|100
 11-16|Bonds cashed in|-300`), R = bank(4000, L);
add('uk-prize-bonds-holding-statement', 1, L, doc(`${h1('Prize Bonds statement of account')}${m('Period 1 September 2026 to 30 November 2026')}${kv([['Opening holding', '£4,000.00'], ['Closing holding', '£' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, sg(r.v).replace(/^(-?)/, '$1£'), '£' + n2(r.b)]))}`), { just: /opening|closing|may be a loan/i }); }
{ const L = rows(`11-02|DIRECT DEBIT PAYMENT - THANK YOU|120
 11-05|DIRECT DEBIT RETURNED UNPAID|-120
 11-06|RETURNED PAYMENT FEE|-12
 11-09|HOTEL ARTS BARCELONA|-214.6
 11-09|NON-STERLING TRANSACTION FEE|-6.42
 11-13|FASTER PAYMENT RECEIVED - THANK YOU|132
 11-20|MARKS&SPENCER PLC LEEDS|-38.5`), o = 640.18, c = r2(o - sum(L));
add('uk-credit-card-direct-debit-returned-unpaid-and-non-sterling-fee', 1, L, doc(`${h1('Platinum Credit Card')}${m('Statement date 28 November 2026')}${kv([['Balance from previous statement', '£640.18'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due date', '23 December 2026'], ['Credit limit', '£3,500.00']])}${tx(['Transaction date', 'Posting date', 'Description', '>Amount (£)'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]))}`), CARD); }
{ const L = rows(`09-01|Standing order R PATEL|75
 10-01|Standing order R PATEL|75
 11-02|Standing order R PATEL|75`), o = 1275, c = r2(o - sum(L));
add('uk-interest-free-sofa-credit-standing-order-names-customer', 1, L, doc(`${h1('Interest free credit - your account')}${m('Oakline Interiors &nbsp; Agreement 5519-2204')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£1,275.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-02|Direct Debit SCOTTISH WATER|-28.4
 11-05|Card payment CO-OP LEITH|-13.75
 11-09|Unpaid item refund SCOTTISH WATER|28.4
 11-12|Current Account Switch closing balance transferred|-412.09`), R = bank(425.84, L);
add('uk-current-account-switched-away-balance-to-nil', 1, L, doc(`${h1('Classic Account')}${m('Sort code 80-22-60 &nbsp; Account number 00114477')}${m('1 November 2026 to 12 November 2026')}${kv([['Opening balance', '£425.84'], ['Closing balance', '£0.00']])}${tx(['Date', 'Description', '>Money Out (£)', '>Money In (£)', '>Balance (£)'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|DAYSTAR CARD SETTLEMENT 0211|1284.6
 11-03|BOUNCE BACK LOAN REPAYMENT 8821|-416.67
 11-05|DAYSTAR MERCHANT FEES|-61.2
 11-10|HMRC VAT|-2210.4
 11-10|DAYSTAR CARD SETTLEMENT 0911|1522.15
 11-16|LOAN INTEREST 8821|-38.02
 11-20|BACS WAGES|-1980
 11-24|REFUND DAYSTAR FEE|12`), R = bank(3340.77, L), od = once(dM);
add('uk-business-current-loan-repayments-and-card-takings', 1, L, doc(`${h1('Business Current Account')}${m('Sort code 20-45-45')}${m('01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Type', 'Description', '>Paid out', '>Paid in', '>Balance'], [['01 Nov', '', 'BALANCE BROUGHT FORWARD', '', '', n2(3340.77)], ...R.map((r, i) => [od(r.d), ['BGC', 'DD', 'DD', 'DD', 'BGC', 'CHG', 'BP', 'BGC'][i], r.s, out(r), inn(r), i === R.length - 1 || R[i + 1].d !== r.d ? n2(r.b) : '']), ['30 Nov', '', 'BALANCE CARRIED FORWARD', '', '', n2(last(R))]])}`)); }
{ const L = rows(`11-03|SEPA CREDIT GARCIA SL|1200
 11-10|CARD PURCHASE PARIS|-86.4
 11-18|TRANSFER TO GBP ACCOUNT|-700`), R = bank(950, L);
add('uk-euro-account-with-sterling-equivalent-column', 0, L, doc(`${h1('Euro Current Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '€950.00'], ['Closing balance', '€' + n2(last(R))]])}${tx(['Date', 'Description', '>Paid out (€)', '>Paid in (€)', '>Balance (€)', '>GBP equivalent'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b), n2(r.b * .86)]))}`)); }
{ const L = rows(`11-02|Greggs|-4.2
 11-02|TfL|-5.6
 11-03|Hannah Lowe|25
 11-06|Sainsbury's|-31.42
 11-06|TfL|-5.6
 11-06|Pret A Manger|-7.15`), R = bank(140, L), days = [...new Set(L.map(r => r.d))];
add('uk-app-bank-daily-spend-subtotal-line-between-days', 0, L, doc(`${h1('Personal Account statement')}${m('01/11/2026 - 30/11/2026')}${kv([['Opening balance', '£140.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount (GBP)', '>Balance (GBP)'], days.flatMap(d => { const Q = R.filter(r => r.d === d), s = r2(Q.filter(r => r.v < 0).reduce((a, r) => a - r.v, 0)); return [...Q.map(r => [uk(r.d), r.s, sg(r.v), n2(r.b)]), ...(s ? [['', 'Spent this day', n2(s), '']] : [])]; }))}`)); }
{ const L = rows(`11-01|Interest charged for October|-402.18
 11-03|Monthly payment|880
 11-12|Overpayment|2000
 11-20|Borrow back|-5000
 11-20|Borrow back fee|-25`), R = owed(131040.55, L);
add('uk-flexible-mortgage-borrow-back-running', 1, L, doc(`${h1('Flexible Mortgage Statement')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£131,040.55'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Charges and withdrawals', '>Payments', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`11-04|CURRYS ONLINE HEMEL HEMPSTEAD|-600
 11-06|MOVED TO INSTALMENT PLAN - CURRYS|600
 11-10|PAYMENT RECEIVED THANK YOU|150
 11-21|INSTALMENT 1 OF 6 CURRYS|-100
 11-21|INSTALMENT PLAN FEE|-3.9
 11-23|WAITROSE 114|-27.62`), o = 310.4, c = r2(o - sum(L));
add('uk-credit-card-purchase-moved-to-instalment-plan', 1, L, doc(`${h1('Your credit card statement')}${m('Statement date 24 November 2026')}${kv([['Previous balance', '£310.40'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Pay by', '19 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, (r.v > 0 ? '-£' : '£') + n2(r.v)]))}`), CARD); }

// ================================================================ Canada
{ const pay = rows(`11-12|PAYMENT THANK YOU/PAIEMENT MERCI|480.15`), pur = rows(`11-02|TIM HORTONS #2210 GUELPH ON|-6.48
 11-05|ROGERS WIRELESS 888-764-3771 ON|-92.66
 11-08|CANADIAN TIRE #144 GUELPH ON|-61.02
 11-15|CANADIAN TIRE #144 GUELPH ON|61.02
 11-22|VIA RAIL MONTREAL QC|-148`), cat = ['Restaurants', 'Home and Office', 'Retail and Grocery', 'Retail and Grocery', 'Transportation'], all = [...pay, ...pur], o = 480.15, c = r2(o - sum(all));
add('ca-card-unsigned-payment-table-then-charges-with-spend-category', 1, all, doc(`${h1('Dividend Visa Card')}${m('November 1 to November 28, 2026')}${kv([['Previous balance', '$480.15'], ['Payments', '-$480.15'], ['Purchases', '$' + n2(sum(pur))], ['Total balance', '$' + n2(c)], ['Minimum payment', '$10.00'], ['Credit limit', '$7,500.00']])}
${h3('Your payments')}${tx(['Trans date', 'Post date', 'Description', '>Amount($)'], pay.map(r => [Md(r.d), Md(r.d), r.s, n2(r.v)]))}<p>Total payments $480.15</p>${h3('Your new charges and credits')}${m('Card number 4500 XXXX XXXX 1177')}${tx(['Trans date', 'Post date', 'Description', 'Spend Categories', '>Amount($)'], pur.map((r, i) => [Md(r.d), Md(r.d), r.s, cat[i], sg(-r.v)]))}<p>Total for 4500 XXXX XXXX 1177 $${n2(sum(pur))}</p>`), CARD); }
{ const L = rows(`11-03|INTERAC e-Transfer sent Kiran|-300
 11-03|Overdraft protection from line 8812|250
 11-06|Payroll NORTHSIDE DENTAL|1420.66
 11-06|Transfer to line 8812|-250
 11-10|Contactless Interac purchase - 1182 METRO 114|-58.31
 11-27|Monthly fee|-4`), R = bank(41.2, L), od = once(dM);
add('ca-chequing-overdraft-protection-moved-from-own-credit-line', 1, L, doc(`${h1('Day to Day Banking')}${m('From October 30, 2026 to November 30, 2026')}${kv([['Your opening balance on October 30, 2026', '$41.20'], ['Total deposits into your account', '+ 1,670.66'], ['Total withdrawals from your account', '- 612.31'], ['Your closing balance on November 30, 2026', '= $' + n2(last(R))]])}${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['', 'Opening Balance', '', '', '41.20'], ...R.map((r, i) => [od(r.d), r.s, out(r), inn(r), i === R.length - 1 || R[i + 1].d !== r.d ? sg(r.b) : '']), ['', 'Closing Balance', '', '', '$' + n2(last(R))]])}`)); }
{ const L = rows(`09-30|Interest accrued|-61.4
 10-01|Pre-authorized debit payment|215
 10-31|Interest accrued|-60.88
 11-02|Pre-authorized debit payment|215
 11-04|Payment returned NSF|-215
 11-16|One-time payment|215`), R = owed(14802.36, L);
add('ca-government-student-loan-payment-returned-lender-signed', 1, L, doc(`${h1('Student Loan Account Statement')}${m('Statement period September 30, 2026 to November 30, 2026')}${kv([['Opening balance', '$14,802.36'], ['Closing balance', '$' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Outstanding balance'], R.map(r => [r.d, r.s, lend(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`11-03|Contribution - pre-authorized|300
 11-10|Withdrawal|-1000
 11-10|Withholding tax|-100
 11-30|Interest|9.87`), R = bank(8240, L);
add('ca-registered-retirement-savings-withholding-tax', 1, L, doc(`${h1('RRSP Savings Account')}${m('November 1, 2026 to November 30, 2026')}${kv([['Opening balance', '$8,240.00'], ['Closing balance', '$' + n2(last(R))]])}${tx(['Date', 'Activity', '>Money out', '>Money in', '>Balance'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-01|Card load - Interac e-Transfer|150
 11-02|Presto Fare Toronto|-3.3
 11-02|Presto Fare Toronto|-3.3
 11-08|Spotify|-11.29
 11-08|Spotify|11.29
 11-15|ATM withdrawal|-40
 11-15|ATM fee|-2.5`), o = 12.4, c = r2(o + sum(L));
add('ca-prepaid-card-loads-spend-and-refund-newest-first', 1, L.slice().reverse(), doc(`${h1('Prepaid Card - Transaction statement')}${m('Nov 1, 2026 - Nov 30, 2026')}${kv([['Opening balance', '$12.40'], ['Closing balance', '$' + n2(c)]])}${tx(['Date', 'Merchant', '>Amount'], L.slice().reverse().map(r => [Md(r.d) + ', 2026', r.s, (r.v < 0 ? '-$' : '+$') + n2(r.v)]))}`), { just: /check needed/i }); }

// ================================================================ Australia
{ const L = rows(`11-02|BUY 200 BHP CONTRACT 88120|-8812
 11-06|DIVIDEND CSL LTD|412.3
 11-13|SELL 50 WES CONTRACT 88177|3920.5
 11-18|DEPOSIT BPAY|2000
 11-30|MARGIN INTEREST 8.95%|-181.17`), R = owed(22410.8, L);
add('edge-au-margin-loan-share-trades-and-dividends', 0, L, doc(`${h1('Margin Loan Statement')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$22,410.80 DR'], ['Closing balance', '$' + n2(last(R)) + ' DR']])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR']))}`), LOAN); }
{ const a = rows(`11-03|WOOLWORTHS 1182 BONDI|-84.1
 11-09|CHEMIST WAREHOUSE|-22.95
 11-12|BPAY PAYMENT - THANK YOU|700`), b = rows(`11-05|UBER *TRIP|-17.4
 11-17|KMART 1044|-46
 11-19|KMART 1044 REFUND|46`), f = rows(`11-26|INTEREST CHARGED ON PURCHASES|-14.72
 11-26|LATE PAYMENT FEE|-20`), all = [...a, ...b, ...f], o = 1120.35, c = r2(o - sum(all)), T = L => tx(['Date', 'Transaction details', '>Amount (A$)'], L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]));
add('au-credit-card-two-card-numbers-then-interest-and-fees-section', 1, all, doc(`${h1('Low Rate Credit Card')}${m('Statement period 27 Oct 2026 - 26 Nov 2026')}${kv([['Opening balance', '$1,120.35'], ['Closing balance', '$' + n2(c)], ['Minimum payment due', '$35.00'], ['Payment due date', '21 Dec 2026'], ['Credit limit', '$6,000.00']])}${h3('Card number 5353 xxxx xxxx 1182')}${T(a)}${h3('Card number 5353 xxxx xxxx 4410')}${T(b)}${h3('Interest and fees')}${T(f)}`), CARD); }
{ const L = rows(`11-01|Bonus Interest|18.42
 11-03|Bonus Interest Reversal|-18.42
 11-03|Bonus Interest Adjustment|21.05
 11-12|Transfer from xx4410|400
 11-20|Transfer to xx4410|-1200
 11-30|Base Interest|6.31`), o = 7300, c = r2(o + sum(L));
add('au-saver-bonus-interest-reversed-and-readjusted-no-running', 1, L, doc(`${h1('Growth Saver')}${m('BSB 732-001 &nbsp; Account 114477')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening Balance', '$7,300.00'], ['Closing Balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v)]))}`)); }
{ const L = rows(`11-02|EFTPOS SETTLEMENT 88120117|642.8
 11-03|MERCHANT SERVICE FEE|-13.2
 11-06|OSKO PAYMENT TO J WARD INV 210|-880
 11-09|OSKO PAYMENT RETURNED J WARD INV 210|880
 11-10|OSKO PAYMENT TO J WARD INV 210|-880
 11-16|EFTPOS SETTLEMENT 88120117|1190.35
 11-30|ACCOUNT SERVICE FEE|-10`), R = bank(1480.15, L);
add('au-business-account-gst-note-lines-and-returned-osko', 1, L, doc(`${h1('Business Transaction Account')}${m('BSB 063-114 Account number 1044 7711')}${m('Statement 91 &nbsp; 1 Nov 2026 - 30 Nov 2026')}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', '2026 OPENING BALANCE', '', '', '$1,480.15 CR'], ...R.map((r, i) => [dM(r.d), r.s + (/FEE/.test(r.s) ? `<br>Includes GST of $${n2(r.v / 11)}` : ''), out(r), inn(r) && '$' + inn(r), '$' + n2(r.b) + ' CR']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + n2(last(R)) + ' CR']])}`)); }

// ================================================================ Ireland
{ const L = rows(`11-02|To pocket Holiday|-50
 11-02|LIDL Galway|-22.18
 11-09|From pocket Holiday|50
 11-10|Payment from Aoife Kelly|35
 11-19|Bus Eireann|-11.5
 11-19|Bus Eireann refund|11.5`), R = bank(88.02, L).reverse();
add('ie-app-bank-pocket-transfers-newest-first', 1, R, doc(`${h1('EUR Statement')}${m('1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '€88.02'], ['Money out', '€83.68'], ['Money in', '€96.50'], ['Closing balance', '€' + n2(R[0].b)]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [Md(r.d) + ', 2026', r.s, out(r) && '€' + out(r), inn(r) && '€' + inn(r), '€' + n2(r.b)]))}`)); }
{ const L = rows(`09-14|Loan repayment|312.4
 09-30|Interest debit|-88.16
 10-14|Loan repayment|312.4
 10-16|Unpaid direct debit|-312.4
 10-16|Unpaid charge|-10
 11-14|Loan repayment|312.4`), R = owed(9120.5, L);
add('ie-term-loan-unpaid-direct-debit-debit-credit-columns', 1, L, doc(`${h1('Term Loan Account')}${m('Statement of account 1 September 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], [['01 Sep 2026', 'Balance forward', '', '', '9,120.50 dr'], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' dr'])])}`), LOAN); }

// ================================================================ India
{ const L = rows(`11-02|INWARD REM/USD 2000.00@84.12/REF 88120|168240
 11-04|NEFT-TO NRO A/C 4410-SELF|-50000
 11-11|FCY CONV CHG+GST|-295
 11-18|SIP/HDFCMF/NOV|-15000
 11-30|INT.PD:01-09-2026 TO 30-11-2026|2214`), R = bank(482150.75, L);
add('in-nre-account-inward-remittance-with-rate-in-narration', 1, L, doc(`${h1('NRE Savings Account')}${m('IFSC: ABCD0001177 &nbsp; Currency: INR')}${m('Statement from 01-11-2026 to 30-11-2026')}${tx(['Tran Date', 'Value Date', 'Narration', 'Chq/Ref No', '>Withdrawal Amt', '>Deposit Amt', '>Closing Balance'], [[nb('01-11-2026'), '', 'Opening Balance', '', '', '', lakh(482150.75)], ...R.map((r, i) => [nb(`${D(r.d).d}-${D(r.d).m}-${D(r.d).y}`), nb(`${D(r.d).d}-${D(r.d).m}-${D(r.d).y}`), r.s, '00041' + i, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)])])}`)); }
{ const L = rows(`11-01|SALARY NOV ORBIT TECH|125000
 11-02|AUTO SWEEP TO FD 77120041|-75000
 11-10|UPI/SWIGGY/614022|-642
 11-15|SWEEP IN FROM FD 77120041|25000
 11-16|UPI/RENT/ANITA|-42000
 11-28|FD PREMATURE INT 77120041|88.4`), R = bank(18420.1, L);
add('in-savings-auto-sweep-to-fixed-deposit-with-fd-summary', 1, L, doc(`${h1('Statement of Savings Account')}${m('From 01/11/2026 To 30/11/2026')}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['', 'Opening Balance', '', '', lakh(18420.1)], ...R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]), ['', 'Closing Balance', '', '', lakh(last(R))]])}${h3('Linked fixed deposits')}${tx(['FD number', 'Opened on', 'Maturity date', '>Principal', '>Maturity amount'], [['77120041', '02/11/2026', '02/11/2027', '50,000.00', '53,412.00']])}`)); }
{ const a = rows(`11-03|BBPS PAYMENT RECEIVED|14220
 11-05|AMAZON PAY INDIA|-2499
 11-08|IRCTC NEW DELHI|-1865.4`), b = rows(`11-10|BIG BAZAAR PUNE|-3120.75
 11-19|BIG BAZAAR PUNE REVERSAL|3120.75
 11-21|ZOMATO GURGAON|-488`), f = rows(`11-22|CASHBACK CREDIT|125`), all = [...a, ...b, ...f], o = 14220, c = r2(o - sum(all)), T = L => tx(['Date', 'Transaction Description', '>Amount (in Rs.)'], L.map(r => [uk(r.d), r.s, lakh(r.v) + (r.v > 0 ? ' Cr' : '')]));
add('in-credit-card-add-on-cardholder-sections-with-cashback', 1, all, doc(`${h1('Credit Card Statement')}${m('Statement Date: 23/11/2026')}${kv([['Opening Balance', lakh(o)], ['Total Dues', lakh(c)], ['Minimum Amount Due', '400.00'], ['Payment Due Date', '12/12/2026'], ['Credit Limit', '2,00,000.00']])}${h3('Domestic Transactions - ROHAN MEHTA')}${T(a)}${h3('Domestic Transactions - PRIYA MEHTA (Add-on)')}${T(b)}${h3('Rewards')}${T(f)}`), CARD); }
{ const L = rows(`09-05|EMI RECEIVED - NACH|4120
 09-30|INTEREST DEBITED|-812
 10-05|NACH RETURN|-4120
 10-05|EMI RECEIVED - NACH|4120
 10-06|BOUNCE CHARGES|-590
 10-31|INTEREST DEBITED|-790
 11-05|EMI RECEIVED - NACH|4120`), R = owed(68400, L);
add('in-two-wheeler-loan-ledger-nach-return-dr-balance', 1, L, doc(`${h1('Two Wheeler Loan - Statement of Account')}${m('Period 01/09/2026 to 30/11/2026')}${tx(['Date', 'Particulars', '>Debit', '>Credit', '>Balance'], [['01/09/2026', 'Opening Balance', '', '', '68,400.00 Dr'], ...R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Dr'])])}`), LOAN); }
{ const L = []; for (let i = 0; i < 66; i++) L.push({ d: `2026-11-${String(1 + Math.floor(i / 2.4)).padStart(2, '0')}`, s: i % 5 === 2 ? `RTGS CR/${7000 + i}/VEENA TRADERS` : i % 5 === 4 ? `CHQ PAID ${88100 + i} SELF` : `UPI/${61000 + i}/SUPPLIER ${i % 7}`, v: i % 5 === 2 ? 25000 + i * 10.5 : -r2(1200 + i * 31.25) }); const R = bank(210400, L), H = ['Date', 'Particulars', '>Withdrawals', '>Deposits', '>Balance'], w = Q => Q.filter(r => r.v < 0).reduce((a, r) => a - r.v, 0), p = Q => Q.filter(r => r.v > 0).reduce((a, r) => a + r.v, 0);
add('in-current-account-three-pages-page-total-and-brought-forward', 1, L, doc(`${h1('Current Account Statement')}${m('Period: 01-11-2026 to 30-11-2026 &nbsp; IFSC ABCD0001177')}${[0, 1, 2].map(k => { const Q = R.slice(k * 22, k * 22 + 22), b0 = k ? R[k * 22 - 1].b : 210400; return tx(H, [['', k ? 'B/F' : 'Opening Balance', '', '', lakh(b0)], ...Q.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)]), ['', 'Page Total', lakh(w(Q)), lakh(p(Q)), ''], ['', k < 2 ? 'C/F' : 'Closing Balance', '', '', lakh(last(Q))]]); }).join(PB)}`)); }

// ================================================================ New Zealand
{ const L = rows(`11-02|Bill Payment|-120
 11-05|Eft-Pos|-46.2
 11-11|Direct Credit|1980
 11-13|Automatic Payment|-600
 11-20|Bill Payment|120`), R = bank(611.4, L).reverse(), par = { 'Eft-Pos': 'PAK N SAVE', 'Direct Credit': 'HARBOUR CO', 'Automatic Payment': 'RENT 4 ROSE ST' };
add('nz-everyday-type-other-party-reference-newest-first', 1, R, doc(`${h1('Freedom Account')}${m('12-3114-0044771-00')}${m('Transactions 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$611.40'], ['Closing balance', '$' + n2(R[0].b)]])}${tx(['Date', 'Type', 'Details', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, par[r.s] || 'T NGATA LOAN', sg(r.v), n2(r.b)]))}`)); }
{ const p = rows(`11-13|PAYMENT RECEIVED - THANK YOU|410.6`), a = rows(`11-02|Z ENERGY PETONE|-71.3
 11-06|MITRE 10 MEGA|-129.98`), b = rows(`11-11|COUNTDOWN ONLINE|-88.46
 11-19|MITRE 10 MEGA|129.98`), all = [...p, ...a, ...b], o = 410.6, c = r2(o - sum(all)), T = L => tx(['Date', 'Transaction details', '>Amount'], L.map(r => [dM(r.d), r.s, sg(-r.v)]));
add('nz-credit-card-payments-section-then-each-card-minus-credits', 1, all, doc(`${h1('Airpoints Visa Platinum')}${m('Statement period 25 Oct 2026 to 24 Nov 2026')}${kv([['Opening balance', '$410.60'], ['Closing balance', '$' + n2(c)], ['Minimum payment due', '$15.00'], ['Payment due date', '19 Dec 2026']])}${h3('Payments')}${T(p)}${h3('T Ngata - card ending 1177')}${T(a)}${h3('M Ngata - card ending 4410')}${T(b)}`), CARD); }
{ const L = rows(`11-04|TT RECEIVED HARLOW INC|4200
 11-04|INWARD PAYMENT FEE|-15
 11-19|FX TRANSFER TO 12-3114-00|-3000`), R = bank(812.05, L);
add('nz-foreign-currency-account-usd', 1, L, doc(`${h1('Foreign Currency Account - USD')}${m('Statement 1 November 2026 to 30 November 2026')}${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [['1 Nov', 'Opening Balance', '', '', 'USD 812.05'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon}`, r.s, out(r), inn(r), 'USD ' + n2(r.b)]), ['30 Nov', 'Closing Balance', '', '', 'USD ' + n2(last(R))]])}`)); }

// ================================================================ South Africa
{ const L = rows(`11-02|CREDIT TRANSFER NKOSI TRADING|12400
 11-04|SERVICE FEE|-74.75
 11-09|DEBIT ORDER VODACOM|-1299
 11-13|EFT PAYMENT SARS|-6100.5
 11-20|CASH DEPOSIT FEE|-31.05`), R = bank(5210.3, L), V = [0, 9.75, 0, 0, 4.05];
add('za-business-account-with-vat-column', 1, L, doc(`${h1('Business Current Account')}${m('Statement from 01/11/2026 to 30/11/2026')}${kv([['Opening balance', 'R5,210.30'], ['Closing balance', 'R' + n2(last(R))]])}${tx(['Date', 'Description', '>VAT (R)', '>Debits (R)', '>Credits (R)', '>Balance (R)'], R.map((r, i) => [uk(r.d), r.s, V[i] ? n2(V[i]) : '', out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-01|Interest|-612.4
 11-01|Monthly service fee|-69
 11-01|Credit life premium|-88.2
 11-25|Debit order instalment|1820
 11-27|Debit order instalment reversed - insufficient funds|-1820`), R = owed(31240.9, L);
add('za-personal-loan-credit-life-and-reversed-instalment', 1, L, doc(`${h1('Personal Loan Statement')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', 'R 31 240.90'], ['Closing balance', 'R ' + n2(last(R)).replace(',', ' ')]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r).replace(',', ' '), n2(r.b).replace(',', ' ')]))}`), LOAN); }
{ const L = rows(`11-02|Send Cash To 0821140044|-500
 11-03|Send Cash Reversal 0821140044|500
 11-03|Send Cash Fee|-12.5
 11-14|Salary Mbeki Motors|9800
 11-16|Purchase Checkers Hyper|-1104.22`), R = bank(240.66, L);
add('za-cheque-send-cash-reversal-bracketed-debits', 1, L, doc(`${h1('Gold Cheque Account')}${m('Statement Period : 1 November 2026 to 30 November 2026')}${kv([['Opening Balance', '240.66 Cr'], ['Closing Balance', n2(last(R)) + ' Cr']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, r.v < 0 ? `(${n2(r.v)})` : n2(r.v), n2(r.b) + (r.b < 0 ? ' Dr' : ' Cr')]))}`)); }

// ================================================================ Singapore
{ const L = rows(`11-03|FAST PAYMENT TO TAN AH KOW|-350
 11-04|FAST PAYMENT RETURNED|350
 11-04|PAYNOW TRANSFER TO TAN AH KOW|-350
 11-12|SALARY MERLION PTE LTD|4100
 11-20|GIRO IRAS|-212.6`), R = bank(1904.55, L), od = once(dM);
add('sg-savings-fast-payment-returned-date-once', 1, L, doc(`${h1('Everyday Savings Account')}${m('01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Description', '>Withdrawal (SGD)', '>Deposit (SGD)', '>Balance (SGD)'], [['01 Nov', 'BALANCE B/F', '', '', '1,904.55'], ...R.map(r => [od(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Total', n2(912.6), n2(4450), n2(last(R))]])}`)); }
{ const L = rows(`09-15|INSTALMENT 14/60 GIRO|488.2
 09-30|INTEREST|-71.06
 10-15|INSTALMENT 15/60 GIRO|488.2
 10-31|INTEREST|-69.4
 11-16|INSTALMENT 16/60 GIRO|488.2`), o = 21804.4, c = r2(o - sum(L));
add('sg-renovation-loan-giro-instalments-no-running', 1, L, doc(`${h1('Renovation Loan Statement')}${m('Statement period 01 Sep 2026 to 30 Nov 2026')}${kv([['Opening balance', 'S$21,804.40'], ['Closing balance', 'S$' + n2(c)]])}${tx(['Date', 'Description', '>Amount (S$)'], L.map(r => [dMy(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-14|CON|2220
 11-20|HSE|-900
 11-28|CON|480`), A = [[1380, 360, 480], [-900, 0, 0], [300, 80, 100]];
add('edge-sg-provident-fund-three-account-columns', 0, L, doc(`${h1('Statement of Account')}${m('01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Code', 'Description', '>Ordinary', '>Special', '>Medisave'], [['01 Nov 2026', 'BAL', 'Balance', '22,100.00', '8,410.00', '14,200.00'], ...L.map((r, i) => [dMy(r.d), r.s, r.s === 'CON' ? 'Contribution' : 'Housing', ...A[i].map(v => sg(v))]), ['30 Nov 2026', 'BAL', 'Balance', '22,880.00', '8,850.00', '14,780.00']])}`), { just: /not verified|check needed/i }); }

// ================================================================ euro area
{ const L = rows(`11-02|iDEAL Bol.com|-42.95
 11-05|Salary Van Dijk BV|2310.4
 11-09|Tikkie terugbetaling|18.5
 11-24|Rent November|-1050`), o = 804.11, c = r2(o + sum(L));
add('eu-nl-english-previous-new-balance-row-total-debited-credited', 1, L, doc(`${h1('Account statement')}${m('EUR account &nbsp; NL00 ABCD 0114 4771 10')}${tx(['Date from - to', '>Previous balance', '>New balance', '>Total amount debit', '>Total amount credit'], [['01-11-2026 - 30-11-2026', comma(o) + ' +', comma(c) + ' +', comma(1092.95), comma(2328.9)]])}${tx(['Bookdate', 'Interest date', 'Description', '>Amount debit', '>Amount credit'], L.map(r => [uk(r.d).replace(/\//g, '-'), uk(r.d).replace(/\//g, '-'), r.s, r.v < 0 ? comma(r.v) : '', r.v > 0 ? comma(r.v) : '']))}`)); }
{ const L = rows(`11-03|Direct debit Enel Energia|-88.4
 11-06|Bank transfer in favour of Studio Rossi|-450
 11-12|Transfer from Bianchi Luca|1200
 11-16|Reversal direct debit Enel Energia|88.4
 11-30|Stamp duty|-8.55`), o = 1502.6, c = r2(o + sum(L));
add('eu-italy-english-accounting-and-value-date-signed-comma', 1, L, doc(`${h1('Current account statement')}${m('Period 01.11.2026 - 30.11.2026')}${kv([['Initial balance', '+' + comma(o) + ' €'], ['Final balance', '+' + comma(c) + ' €']])}${tx(['Accounting date', 'Value date', 'Description', '>Amount'], L.map(r => [uk(r.d).replace(/\//g, '.'), uk(r.d).replace(/\//g, '.'), r.s, (r.v < 0 ? '-' : '+') + comma(r.v) + ' €']))}`), { bal: [o, c], just: /initial|not verified/i }); }
{ const L = rows(`11-02|HOFER 114 WIEN|-31.4
 11-07|SBB CFF FFS BERN|-64.02
 11-07|Foreign transaction fee|-.96
 11-15|Direct debit payment|402.77
 11-21|OEBB WIEN|-59.9`), o = 402.77, c = r2(o - sum(L)), fx = { 1: '<br>CHF 60,00 rate 0,9372' };
add('eu-austria-card-bill-foreign-rate-line-and-fee-row-comma', 1, L, doc(`${h1('Credit card statement')}${m('Statement date 25.11.2026')}${kv([['Previous balance', comma(o) + ' EUR'], ['New balance', comma(c) + ' EUR'], ['Credit limit', '3.000,00 EUR'], ['Payment due date', '07.12.2026']])}${tx(['Date', 'Description', '>Amount EUR'], L.map((r, i) => [uk(r.d).replace(/\//g, '.'), r.s + (fx[i] || ''), (r.v > 0 ? '-' : '') + comma(r.v)]))}`), CARD); }
{ const L = rows(`11-02|Zalando purchase|-149.85
 11-02|Pay in 3 - instalment 1 debit card|49.95
 11-16|H&M purchase|-38
 11-20|H&M return|38`), o = 0, c = r2(o - sum(L));
add('eu-pay-in-three-account-purchase-instalment-and-return', 1, L, doc(`${h1('Your Pay Later statement')}${m('1 November 2026 - 30 November 2026')}${kv([['Balance on 1 November 2026', '€0.00'], ['Balance on 30 November 2026', '€' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-€' : '€') + n2(r.v)]))}`), { loan: true, bal: [o, c], just: /may be a loan/i }); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|Grocer|-40
 11-09|Wages|800
 11-20|Rent|-500
 11-24|Refund grocer|40`), o = 200, c = r2(o + sum(L));
add('edge-money-out-shown-only-by-red-ink', 0, L, doc(`${h1('Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$200.00'], ['Ending balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, `<span style="color:${r.v < 0 ? '#c00' : '#111'}">${n2(r.v)}</span>`]))}`), { just: /check needed/i }); }
{ const L = rows(`11-03|01 NOV PARKING RINGGO 4.80|-4.8
 11-05|04/11 TRAINLINE 14:22|-23.5
 11-09|2026-11-07 SUBSTACK|-5
 11-13|WAGES W/E 08 NOV|512.4
 11-16|15 NOV 15 NOV CAFE|-6.1`), R = bank(75.25, L);
add('edge-descriptions-that-start-with-another-date', 0, L, doc(`${h1('Current Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£75.25'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|Sale proceeds Unit 4|1250000
 11-04|Solicitor completion|-1187450.25
 11-05|Interest rate notice|0
 11-19|Quarterly tax|-18200
 11-30|Interest|1044.18`), R = bank(3400120.9, L);
add('edge-amounts-in-millions-and-a-zero-row', 0, L, doc(`${h1('Business Reserve Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£3,400,120.90'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-02|Opening deposit|100
 11-06|Bakery|-8.2
 11-12|Fuel|-44
 11-21|Salary|900`), R = bank(0, L);
add('edge-balance-column-between-date-and-description', 0, L, doc(`${h1('Everyday Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$0.00'], ['Ending balance', '$' + n2(last(R))]])}${tx(['Date', '>Balance', 'Description', '>Withdrawals', '>Deposits'], R.map(r => [us(r.d), n2(r.b), r.s, out(r), inn(r)]))}`)); }
{ const L = rows(`11-02|Bank charge|-12
 11-03|Bank charge refunded|12
 11-10|Transfer in J Boyle|300
 11-12|Window cleaner|-25`), o = 60, c = r2(o + sum(L));
add('edge-minus-separated-from-amount-by-spaces-with-equal-charge-and-refund', 0, L, doc(`${h1('Community Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£60.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, r.v < 0 ? `-<span style="display:inline-block;width:14px"></span>${n2(r.v)}` : n2(r.v)]))}`)); }
{ const L = rows(`11-02|SHOPRITE 114|-50
 11-06|CASH ADVANCE ATM|-100
 11-06|CASH ADVANCE FEE|-10
 11-09|MERCHANDISE RETURN SHOPRITE|50
 11-14|PROMO STATEMENT CREDIT|10`), sec = [L.slice(0, 1), L.slice(1, 2), L.slice(2, 3), L.slice(3)], T = Q => tx(['Date', 'Description', '>Amount'], Q.map(r => [usS(r.d), r.s, n2(r.v)]));
add('edge-card-all-unsigned-credits-section-last-equals-purchase-plus-fee', 0, L, doc(`${h1('Gold Mastercard')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$80.00'], ['New balance', '$180.00'], ['Minimum payment due', '$25.00'], ['Payment due date', '12/25/2026']])}${h3('Purchases')}${T(sec[0])}${h3('Cash advances')}${T(sec[1])}${h3('Fees charged')}${T(sec[2])}${h3('Credits')}${T(sec[3])}`), CARD); }
{ const L = rows(`11-03|Rent received Flat 2|850
 11-03|Rent received Flat 5|910
 11-05|Management fee 10%|-176
 11-09|Plumber Flat 5|-120
 11-12|Paid to landlord|-1464`), o = 0, c = 0;
add('edge-letting-agent-client-account-nets-to-zero-signed', 0, L, doc(`${h1('Client account statement')}${m('Period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£0.00']])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(r.v)]))}`), { just: /may be a loan|nothing confirms/i }); }

// ---- follow-ups, added after the first run to size its silent results and widen the search (expected signs still fixed before each was run)
{ const L = rows(`11-02|DEBIT CARD PAYMENT VISA 4417|95
 11-16|DEBIT CARD PAYMENT VISA 4417|95`), o = 2660, c = r2(o - sum(L));
add('us-dealer-zero-interest-contract-debit-card-payments', 1, L, doc(`${h1('Lone Mesa Auto Sales - In-house contract')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$2,660.00'], ['New balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-04|SECTIONAL SOFA GREY|-899
 11-04|DELIVERY|-60
 11-04|DEBIT CARD PAYMENT VISA 4417|200
 11-20|DEBIT CARD PAYMENT VISA 4417|150`), o = 310, c = r2(o - sum(L));
add('us-store-account-new-sofa-and-debit-card-payments-no-interest-month', 1, L, doc(`${h1('Hometown Furniture - Customer account')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$310.00'], ['New balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-03|ACH WITHDRAWAL CHASE BANK R LOPEZ|310
 11-03|FINANCE CHARGE|-58.12
 11-17|ACH WITHDRAWAL CHASE BANK R LOPEZ|310
 11-17|FINANCE CHARGE|-26.4`), R = owed(9410.22, L);
add('us-credit-union-auto-loan-paid-from-outside-bank-savings-line-above', 1, L, doc(`${h1('Member statement')}${P('11/01/2026', '11/30/2026')}${kv([['Regular Savings 0001 balance', '$25.00']])}${h3('New Auto Loan 0050')}${kv([['Previous balance', '$9,410.22'], ['New balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, lend(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`09-01|Direct Debit|60
 10-01|Direct Debit|60
 11-02|Direct Debit|60`), o = 960, c = r2(o - sum(L));
add('uk-dental-zero-percent-plan-direct-debit-names-nobody', 1, L, doc(`${h1('0% dental plan statement')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£960.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-03|Hall hire deposit|150
 11-06|Cheque 000412|-88
 11-17|Gift Aid HMRC|412.6
 11-24|Insurance|-310.75`), R = bank(2041.3, L);
add('uk-charity-account-payments-and-paid-in-columns', 1, L, doc(`${h1('Charity Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£2,041.30'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Payments', '>Paid in', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-01|Loaded from bank|100
 11-04|Bus top up|-20
 11-08|Cinema|-13.5
 11-19|Loaded from bank|40`), o = 6.2, c = r2(o + sum(L));
add('edge-allowance-card-loaded-and-spent-columns-no-running', 0, L, doc(`${h1('Spending summary')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£6.20'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Description', '>Spent', '>Loaded'], L.map(r => [dMy(r.d), r.s, out(r), inn(r)]))}`), { bal: [o, c] }); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert52: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
