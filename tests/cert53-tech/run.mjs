// cert53 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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
const lend = r => sg(-r.v);                      // the lender's sign: charges plain, payments with a minus
const LOAN = { loan: true, just: /may be a loan/i }; // decided before the run: a loan statement whose signs come out right may still carry the "software differs on signs" note
const CARD = { card: true };
const P = (a, b) => m(`Statement period ${a} to ${b}`);
const cr = r => n2(r.v) + (r.v > 0 ? ' CR' : ''); // cards that mark only credits

// ================================================================ United States
const usCard = (title, o, L, extra = '') => { const c = r2(o - sum(L)), f = v => (v < 0 ? '-$' : '$') + n2(v);
  return doc(`${h1(title)}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', f(o)], ['New balance', f(c)], ['Minimum payment due', c > 0 ? '$35.00' : '$0.00'], ['Payment due date', '12/27/2026'], ['Credit limit', '$6,500.00']])}${extra}${h3('Transactions')}${tx(['Trans date', 'Post date', 'Description', '>Amount'], L.map(r => [usS(r.d), usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`); };
{ const L = rows(`11-03|KROGER 0418 DAYTON OH|-61.27
 11-09|T-MOBILE AUTOPAY 800-937-8997 WA|-85
 11-15|SHELL OIL 57444 DAYTON OH|-38.9
 11-22|CVS PHARMACY 4471 DAYTON OH|-14.36`);
add('us-card-starts-in-credit-and-pays-a-phone-bill-on-autopay', 1, L, usCard('Everyday Cash Visa', -42.1, L), CARD); }
{ const L = rows(`11-04|PAYMENT RETURNED - ACCOUNT CLOSED|-250
 11-11|TRADER JOES 552 COLUMBUS OH|-48.75
 11-19|AMC THEATRES 0091 COLUMBUS OH|-31.5`);
add('us-card-overpaid-last-month-and-that-payment-comes-back', 1, L, usCard('Freedom Rewards Card', -210.4, L), CARD); }
{ const L = rows(`11-05|PAYMENT RETURNED - NSF|-180
 11-05|RETURNED PAYMENT FEE|-29
 11-13|ALDI 71044 TOLEDO OH|-52.18
 11-30|INTEREST CHARGE ON PURCHASES|-9.47`);
add('us-card-returned-payment-is-the-only-payment-row-owing-throughout', 1, L, usCard('Classic Platinum Mastercard', 312.6, L), CARD); }
{ const L = rows(`11-02|CREDIT BALANCE REFUND CHECK MAILED|-120
 11-10|PANERA BREAD 6021 AKRON OH|-16.42
 11-18|PAYMENT - THANK YOU|40`);
add('us-card-credit-balance-refunded-by-check', 1, L, usCard('Cash Back Signature Visa', -120, L), CARD); }
{ const dep = rows(`11-06|Payroll Direct Dep Lakeview Dental|1820.44
 11-20|Payroll Direct Dep Lakeview Dental|1820.44`), wd = rows(`11-03|Rent Maple Court Apts|-1150
 11-09|Consumers Energy Bill Pay|-96.13
 11-17|Kroger 412 Lansing MI|-73.9`), all = [...dep, ...wd], o = 640.2, c = r2(o + sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, n2(r.v)])), H = (t, L) => `<table class="t"><tr><td><b>${t}</b></td><td class="n"><b>$${n2(sum(L))}</b></td></tr></table>`;
add('us-checking-section-headings-print-the-section-total-beside-them', 1, all, doc(`${h1('Simple Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$640.20'], ['Ending balance', '$' + n2(c)]])}${H('Deposits and Other Credits', dep)}${T(dep)}${H('Withdrawals and Other Debits', wd)}${T(wd)}`)); 
const G = (t, L) => [['', `<b>${t}</b>`, ''], ...L.map(r => [usS(r.d), r.s, n2(r.v)])];
add('us-checking-deposits-and-withdrawals-titles-inside-one-table-unsigned', 1, all, doc(`${h1('Hometown Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$640.20'], ['Total deposits', '$' + n2(sum(dep))], ['Total withdrawals', '$' + n2(sum(wd))], ['Ending balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], [...G('Deposits', dep), ...G('Withdrawals', wd)])}`)); }
{ const L = rows(`11-03|Card sale deposit order 2207|140
 11-05|Card sale deposit order 2209|65.5
 11-09|Refund to customer order 2207|-140
 11-16|Staples store 118|-42.36
 11-24|Card sale deposit order 2214|310`), o = 1204.1, c = r2(o + sum(L));
add('us-business-checking-refund-paid-out-to-a-customer-no-running-balance', 1, L, doc(`${h1('Small Business Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$1,204.10'], ['Ending balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v)]))}`)); }
{ const pay = rows(`11-12|PAYMENT RECEIVED - THANK YOU|300`), pur = rows(`11-02|PUBLIX 0881 TAMPA FL|-88.14
 11-08|SPECTRUM AUTOPAY TAMPA FL|-79.99
 11-21|CHEWY.COM|-54.3`), all = [...pay, ...pur], o = 455.2, c = r2(o - sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-card-all-amounts-plain-with-a-cable-bill-on-autopay', 1, all, doc(`${h1('Sunrise Mastercard')}${m('Billing period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$455.20'], ['Payments and credits', '$300.00'], ['Purchases', '$' + n2(sum(pur))], ['New balance', '$' + n2(c)], ['Minimum payment due', '$35.00'], ['Payment due date', '12/26/2026']])}${h3('Payments')}${T(pay)}${h3('Purchases')}${T(pur)}`), CARD); }
{ const L = rows(`11-02|Check 1181|-45
 11-04|Direct Deposit VA Benefits|1402.6
 11-06|Check 1183|-230.15
 11-16|Legal Order Processing Fee|-125
 11-16|Levy County Clerk of Court|-318.4
 11-27|Interest Paid|0.09`), R = bank(911.72, L);
add('us-senior-checking-legal-order-and-checks-in-date-order', 1, L, doc(`${h1('Golden Years Checking')}${P('November 1, 2026', 'November 30, 2026')}${kv([['Beginning Balance', '$911.72'], ['Ending Balance', '$' + n2(last(R))]])}${tx(['Date', 'Transaction Description', '>Deposits', '>Withdrawals', '>Balance'], R.map(r => [Md(r.d), r.s, inn(r), out(r), n2(r.b)]))}`)); }
{ const L = rows(`11-28|WHOLE FOODS 10233|-37.18
 11-21|PAYMENT - THANK YOU|500
 11-14|DELTA AIR 00623419|-318.2
 11-06|LYFT *RIDE|-22.15`), o = 611.03; let b = o; const bal = [...L].reverse().map(r => (b = r2(b - r.v))).reverse();
add('us-card-web-activity-newest-first-with-running-balance-owed', 1, L, doc(`${h1('Venture One Visa')}${m('Activity 11/01/2026 to 11/30/2026')}${kv([['Previous balance', '$611.03'], ['Current balance', '$' + n2(bal[0])], ['Credit limit', '$10,000.00'], ['Available credit', '$' + n2(10000 - bal[0])]])}${tx(['Date', 'Description', '>Amount', '>Balance'], L.map((r, i) => [us(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v), '$' + n2(bal[i])]))}`), CARD); }
{ const L = rows(`11-02|Zelle payment from Dana Whitlock|75
 11-05|Zelle payment to Luis Ortega|-120
 11-05|Zelle payment from Luis Ortega|120
 11-12|ATM withdrawal 5th & Main|-60
 11-20|Square Inc payout|418.77`), R = bank(233.05, L);
add('us-checking-zelle-sent-and-same-amount-returned-same-day', 1, L, doc(`${h1('Advantage SafeBalance Banking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance on November 1, 2026', '$233.05'], ['Ending balance on November 30, 2026', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(r.v)]))}`)); }
{ const L = rows(`11-02|Draw to checking 4410|-1500
 11-15|Payment received|220
 11-30|Interest charge|-31.18`), R = owed(4120.55, L);
add('us-bank-strapline-checking-savings-loans-above-a-personal-credit-line', 1, L, doc(`${m('Checking &nbsp;|&nbsp; Savings &nbsp;|&nbsp; Loans &nbsp;|&nbsp; Insurance')}${h1('Personal Line of Credit')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$4,120.55'], ['New balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, lend(r), n2(r.b)]))}`), LOAN); }

// ================================================================ United Kingdom
{ const L = rows(`2026-02-02|Direct Debit MR A SHAH|612.4
 2026-03-02|Direct Debit MR A SHAH|612.4
 2026-04-01|Direct Debit MR A SHAH|612.4
 2026-05-01|Direct Debit MR A SHAH|612.4
 2026-05-29|Interest charged|-1288.16`), R = owed(98240.77, L);
const page = strap => doc(`${strap}${h1('Your mortgage statement')}${m('Statement period 1 February 2026 to 31 May 2026')}${kv([['Opening balance', '£98,240.77'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`);
add('uk-mortgage-statement-under-a-savings-mortgages-insurance-strapline', 1, L, page(m('Savings &nbsp;|&nbsp; Mortgages &nbsp;|&nbsp; Insurance')), LOAN);
add('ctl-uk-mortgage-statement-without-the-strapline', 1, L, page(''), LOAN); }
{ const L = rows(`2026-08-04|Corner sofa order 55201|-1450
 2026-08-04|Deposit paid in store|145
 2026-09-01|Direct Debit K OSEI|72.5
 2026-10-01|Direct Debit K OSEI|72.5
 2026-11-02|Direct Debit K OSEI|72.5`), o = 0, c = r2(o - sum(L));
add('uk-furniture-store-account-deposit-paid-then-named-direct-debits', 1, L, doc(`${h1('Your Oakfield Home account')}${m('Statement period 1 August 2026 to 30 November 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const A = rows(`11-02|Water Plus|-31.2
 11-05|Council Tax|-148`), B = rows(`11-04|Tesco Stores 3021|-46.15
 11-18|Trainline|-27.6`), C = rows(`11-27|Wages Harbour Cafe|1390.5`), all = [...A, ...B, ...C], o = 402.18, c = r2(o + sum(all));
const T = L => tx(['Date', 'Details', '>Amount'], L.map(r => [dM(r.d), r.s, '£' + n2(r.v)]));
add('uk-current-account-grouped-into-direct-debits-card-payments-and-money-in', 1, all, doc(`${h1('Current Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£402.18'], ['Money in', '£1,390.50'], ['Money out', '£' + n2(sum([...A, ...B]))], ['Closing balance', '£' + n2(c)]])}${h3('Direct Debits')}${T(A)}${h3('Card payments')}${T(B)}${h3('Money in')}${T(C)}`)); }
{ const L = rows(`11-02|Cheque 100412|-250
 11-04|Paying-in slip 500077|620
 11-04|BACS HMRC VAT REPAYMENT|188.42
 11-13|Cheque 100413|-79.95
 11-20|Night safe charge|-6.5`), R = bank(1530, L), no = s => (s.match(/\d{6}/) || [''])[0], w = s => s.replace(/\s\d{6}/, '');
add('uk-business-current-cheque-and-paying-in-slip-number-column', 1, L, doc(`${h1('Business Current Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Balance brought forward', '£1,530.00'], ['Balance carried forward', '£' + n2(last(R))]])}${tx(['Date', 'Details', 'Serial No', '>Debits', '>Credits', '>Balance'], R.map(r => [dMy(r.d), w(r.s), no(r.s), out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|Card payment to Boots|-12.4
 11-02|Card payment to Greggs|-4.85
 11-05|Account fee|-3
 11-05|Cashback on household bills|3
 11-05|Direct Debit to Severn Trent|-38.1
 11-26|Salary Northmoor Council|1704.22`), R = bank(88.4, L), f = once(dM); 
add('uk-reward-current-account-fee-and-equal-cashback-date-once-day-balance', 1, L, doc(`${h1('Reward Current Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£88.40'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)]))}`)); }
{ const L = rows(`11-03|SAINSBURYS S/MKTS LEEDS|-34.2
 11-10|BALANCE TRANSFER FROM OTHER CARD|-900
 11-10|BALANCE TRANSFER FEE|-27
 11-12|BALANCE TRANSFER FEE REFUND|27
 11-20|PAYMENT RECEIVED - THANK YOU|60`), o = 118.6, c = r2(o - sum(L));
add('uk-credit-card-balance-transfer-in-with-fee-refunded-cr', 1, L, doc(`${h1('Platinum Credit Card')}${m('Statement date 30 November 2026')}${kv([['Previous balance', '£118.60'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due date', '24 December 2026'], ['Credit limit', '£3,000.00']])}${tx(['Transaction date', 'Description', '>Amount (£)'], L.map(r => [dMy(r.d), r.s, cr(r)]))}`), CARD); }
{ const L = rows(`11-02|Sweep to Business Reserve|-2300
 11-02|Customer receipts|2300
 11-03|Sweep from Business Reserve|410.55
 11-03|Supplier run 0311|-410.55
 11-04|Bank charges Oct|-18.2`), o = 1000, c = r2(o + sum(L));
add('uk-business-account-nightly-sweeps-equal-in-and-out-no-running', 1, L, doc(`${h1('Business Current Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£1,000.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Description', '>Money out', '>Money in'], L.map(r => [dMy(r.d), r.s, out(r), inn(r)]))}`)); }
{ const L = rows(`11-02|DD Vitality Health|-41
 11-09|Bank giro credit J Moss|50
 11-16|Unarranged overdraft usage|-6
 11-27|Pension Teachers Agency|903.3`), R = bank(-61.25, L), f = v => (v < 0 ? `(${n2(v)})` : n2(v));
add('uk-current-overdrawn-balances-in-brackets-two-columns', 1, L, doc(`${h1('Classic Account')}${m('Sort code 20-11-47 &nbsp; Account number 40118823')}${m('1 November 2026 to 30 November 2026')}${kv([['Start balance', '(61.25)'], ['End balance', f(last(R))]])}${tx(['Date', 'Transaction', '>Out', '>In', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), f(r.b)]))}`)); }

// ================================================================ Canada
{ const L = rows(`11-03|Deposit 0092 branch 118|2450
 11-05|Cheque 341|-600
 11-06|Item returned NSF cheque 338|-450
 11-06|Returned item fee|-7
 11-19|Merchant deposit Moneris|1312.6
 11-30|Monthly plan fee|-22.5`), R = bank(3110.4, L);
add('ca-business-chequing-returned-deposited-cheque-and-fee', 1, L, doc(`${h1('Business Chequing Account')}${m('For the period ending November 30, 2026')}${kv([['Opening balance on November 1, 2026', '$3,110.40'], ['Closing balance on November 30, 2026', '$' + n2(last(R))]])}${tx(['Date', 'Activity', '>Debits ($)', '>Credits ($)', '>Balance ($)'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-04|ROGERS WIRELESS PYMT TORONTO ON|-68.93
 11-12|LOBLAWS 1031 TORONTO ON|-54.1
 11-20|PRESTO FARE TORONTO ON|-20`), o = -300, c = r2(o - sum(L)), f = v => (v < 0 ? '-$' : '$') + n2(v);
add('ca-visa-in-credit-all-month-with-a-wireless-bill', 1, L, doc(`${h1('Dividend Visa Infinite')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', f(o)], ['New balance', f(c)], ['Minimum payment', '$0.00'], ['Credit limit', '$5,000.00']])}${tx(['Trans date', 'Post date', 'Description', '>Amount ($)'], L.map(r => [Md(r.d), Md(r.d), r.s, lend(r)]))}`), CARD); }
{ const L = rows(`2026-01-15|Payment|1420
 2026-01-15|Property tax portion|-310
 2026-02-15|Payment|1420
 2026-02-15|Property tax portion|-310
 2026-02-28|Interest|-1833.4`), R = owed(251300, L);
add('ca-mortgage-statement-with-property-tax-taken-from-each-payment', 1, L, doc(`${h1('Annual Mortgage Statement')}${m('January 1, 2026 to February 28, 2026')}${kv([['Opening principal balance', '$251,300.00'], ['Closing principal balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Charges', '>Payments', '>Balance'], R.map(r => [`${Md(r.d)}, 2026`, r.s, out(r), inn(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`11-02|HOTEL SEATTLE WA|-212.4
 11-07|AMAZON.COM REFUND|18.99
 11-15|PAYMENT FROM CAD ACCOUNT - THANK YOU|400
 11-23|DELTA AIR LINES|-164`), o = 402.75, c = r2(o - sum(L));
add('ca-us-dollar-visa-with-payment-from-a-canadian-account', 1, L, doc(`${h1('U.S. Dollar Visa Card')}${m('Statement date: November 30, 2026')}${kv([['Previous statement balance', 'US$402.75'], ['New balance', 'US$' + n2(c)], ['Minimum payment due', 'US$10.00'], ['Payment due date', 'December 21, 2026']])}${tx(['Date', 'Transaction description', '>Amount (USD)'], L.map(r => [D(r.d).mon.toUpperCase() + ' ' + D(r.d).d, r.s, lend(r)]))}`), CARD); }
{ const L = rows(`11-02|Interac e-Transfer from M. Tremblay|650
 11-03|Pre-authorized debit Hydro One|-112.38
 11-10|Interac e-Transfer to K. Singh|-650
 11-17|Interac purchase Metro 0144|-39.27
 11-30|Interest|0.41`), o = 940.02, c = r2(o + sum(L));
add('ca-joint-account-etransfer-in-and-equal-etransfer-out-no-running', 1, L, doc(`${h1('Joint Everyday Chequing')}${m('November 1, 2026 to November 30, 2026')}${kv([['Opening balance', '$940.02'], ['Total deposits', '+$650.41'], ['Total withdrawals', '-$801.65'], ['Closing balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits'], L.map(r => [Md(r.d), r.s, out(r), inn(r)]))}`)); }

// ================================================================ Australia
{ const L = rows(`2026-10-02|Buy 120 VAS settlement|-11240.5
 2026-10-15|Dividend BHP Group|318.2
 2026-10-20|Employer super contribution|2750
 2026-11-03|ATO supervisory levy|-259
 2026-11-18|Sell 40 WES settlement|2981.15`), R = bank(15880.35, L);
add('au-super-fund-cash-account-share-settlements-and-dividends', 1, L, doc(`${h1('SMSF Cash Account')}${m('BSB 182-222 &nbsp; Account 0044 1187')}${m('Statement period 1 October 2026 to 30 November 2026')}${kv([['Opening balance', '$15,880.35'], ['Closing balance', '$' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + ' CR']))}`)); }
{ const L = rows(`11-02|COLES 0442 FITZROY|-81.4
 11-06|CASH ADVANCE ATM NORTHCOTE|-200
 11-06|CASH ADVANCE FEE|-6
 11-14|BPAY PAYMENT - THANK YOU|350
 11-28|INTEREST CHARGED ON CASH ADVANCES|-3.12`), o = 512.4, c = r2(o - sum(L));
add('au-credit-card-last-four-digits-column-and-cash-advance', 1, L, doc(`${h1('Low Rate Mastercard')}${m('Statement period 01/11/2026 - 30/11/2026')}${kv([['Opening balance', '$512.40'], ['Closing balance', '$' + n2(c)], ['Minimum payment due', '$25.00'], ['Payment due date', '22/12/2026']])}${tx(['Date processed', 'Date of transaction', 'Card used', 'Transaction details', '>Amount'], L.map(r => [uk(r.d), uk(r.d), '5512', r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}`), CARD); }
{ const L = rows(`2026-09-30|Interest charged|-1702.18
 2026-10-01|Interest only repayment|1702.18
 2026-10-31|Interest charged|-1759.02
 2026-11-02|Interest only repayment|1759.02
 2026-11-30|Annual package fee|-395`), R = owed(380000, L);
add('au-interest-only-home-loan-each-repayment-equals-the-interest', 1, L, doc(`${h1('Investment Home Loan')}${m('Statement period 30 Sep 2026 to 30 Nov 2026')}${kv([['Opening balance', '$380,000.00 DR'], ['Closing balance', '$' + n2(last(R)) + ' DR']])}${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR']))}`), LOAN); }
{ const L = rows(`11-03|Eftpos settlement 90211|884.1
 11-04|Direct debit Officeworks|-129.95
 11-04|Direct debit reversal Officeworks|129.95
 11-12|Wages batch 14|-2210
 11-25|Overdraft interest|-14.77`), R = bank(-1200.4, L), f = v => n2(v) + (v < 0 ? ' DR' : ' CR');
add('au-business-overdraft-dr-balances-with-direct-debit-reversal', 1, L, doc(`${h1('Business Cheque Account')}${m('BSB 083-004 &nbsp; Account 55 201 7718')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', f(-1200.4)], ['Closing balance', f(last(R))]])}${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), f(r.b)]))}`)); }

// ================================================================ Ireland
{ const L = rows(`11-02|POS CENTRA PHIBSBORO|-9.8
 11-02|POS LUAS RED LINE|-2.1
 11-03|D/D VODAFONE IRL|-35
 11-10|GOVT STAMP DUTY ATM|-2.5
 11-20|CREDIT TRANSFER REVENUE|212.4
 11-27|MOBI TFR SHARED BILLS|-80`), R = bank(319.62, L), f = once(dMy);
add('ie-current-account-eur-columns-stamp-duty-date-once', 1, L, doc(`${h1('Personal Current Account')}${m('BIC AIBKIE2D &nbsp; IBAN IE00 AIBK 9300 0011 2233 44')}${m('1 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], [[f('2026-11-01'), 'BALANCE FORWARD', '', '', '319.62'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)])])}${kv([['Closing balance', '€' + n2(last(R))]])}`)); }
{ const L = rows(`2026-07-01|Repayment holiday interest capitalised|-212.55
 2026-08-01|Repayment holiday interest capitalised|-213.4
 2026-09-01|Repayment D/D|640
 2026-10-01|Repayment D/D|640`), R = owed(28400, L);
add('ie-business-loan-repayment-holiday-interest-capitalised', 1, L, doc(`${h1('Business Loan Statement')}${m('Statement period 1 July 2026 to 31 October 2026')}${kv([['Opening balance', '€28,400.00'], ['Closing balance', '€' + n2(last(R))]])}${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), LOAN); }

// ================================================================ India
{ const L = rows(`11-02|CHQ DEP 004412 SBI|85000
 11-04|CHQ RETURN 004412 FUNDS INSUFFICIENT|-85000
 11-04|CHQ RTN CHGS INCL GST|-590
 11-12|RTGS SHREE TRADERS|242500.5
 11-20|GST PAYMENT CHALLAN|-41870`), R = bank(153210.75, L);
add('in-current-account-deposited-cheque-returned-with-gst-charge', 1, L, doc(`${h1('Current Account Statement')}${m('IFSC HDFC0000123 &nbsp; Statement from 01/11/2026 to 30/11/2026')}${tx(['Txn Date', 'Particulars', 'Chq No', '>Withdrawals', '>Deposits', '>Balance'], [['01/11/2026', 'OPENING BALANCE', '', '', '', lakh(153210.75)], ...R.map(r => [uk(r.d), r.s, '', r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b)])])}${m('Closing Balance ' + lakh(last(R)))}`)); }
{ const A = rows(`11-03|SWIGGY BANGALORE|-642
 11-11|INDIAN OIL KORAMANGALA|-2100
 11-15|PAYMENT RECEIVED NEFT|18000`), B = rows(`11-19|AMAZON WEB SERVICES USD 12.40|-1041.6
 11-19|FOREIGN CURRENCY MARKUP FEE|-36.46
 11-19|IGST ON MARKUP FEE|-6.56`), all = [...A, ...B], o = 18000, c = r2(o - sum(all));
const T = L => tx(['Date', 'Transaction Description', '>Amount (in Rs.)'], L.map(r => [uk(r.d), r.s, lakh(r.v) + (r.v > 0 ? ' Cr' : '')]));
add('in-credit-card-domestic-then-international-transactions', 1, all, doc(`${h1('Regalia Credit Card Statement')}${m('Statement Date: 30/11/2026')}${kv([['Previous Balance', lakh(o)], ['Total Dues', lakh(c)], ['Minimum Amount Due', '200.00'], ['Payment Due Date', '20/12/2026'], ['Credit Limit', '3,00,000.00']])}${h3('Domestic Transactions')}${T(A)}${h3('International Transactions')}${T(B)}`), CARD); }
{ const L = rows(`2026-09-05|EMI 07/36 received|14220
 2026-09-30|Interest for the month|-3180.2
 2026-10-05|EMI 08/36 bounced|14220
 2026-10-06|EMI 08/36 reversal|-14220
 2026-10-06|Cheque bounce charges|-590
 2026-10-12|EMI 08/36 received|14220`), R = owed(412600, L);
add('in-car-loan-account-emi-bounced-and-paid-again', 1, L, doc(`${h1('Car Loan Account Statement')}${m('Period 01/09/2026 to 31/10/2026')}${kv([['Opening Balance', lakh(412600) + ' Dr'], ['Closing Balance', lakh(last(R)) + ' Dr']])}${tx(['Date', 'Particulars', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Dr']))}`), LOAN); }
{ const L = rows(`11-04|Cash deposit|5000
 11-10|Withdrawal by form SB-7|-2000
 11-30|Interest for the quarter|112`), R = bank(14890, L);
add('in-post-office-savings-deposit-before-withdrawal-columns', 1, L, doc(`${h1('Post Office Savings Account')}${m('Statement from 01/11/2026 to 30/11/2026')}${kv([['Opening Balance', '14,890.00'], ['Closing Balance', lakh(last(R))]])}${tx(['Date', 'Particulars', '>Deposit', '>Withdrawal', '>Balance'], R.map(r => [uk(r.d), r.s, inn(r), out(r), lakh(r.b)]))}`)); }

// ================================================================ New Zealand, South Africa, Singapore
{ const L = rows(`11-03|Countdown Ponsonby|-64.2
 11-05|Visa Debit ASOS London GBP 30.00|-68.47
 11-05|Offshore service margin|-1.71
 11-12|Overdraft limit fee|-6
 11-19|Salary Kauri Ltd|1822.5
 11-30|Overdraft interest|-2.14`), R = bank(-310.05, L);
add('nz-everyday-overdrawn-visa-debit-abroad-with-margin-line', 1, L, doc(`${h1('Everyday Account')}${m('Account 12-3141-0099876-00')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '-$310.05'], ['Closing balance', '$' + n2(last(R))]])}${tx(['Date', 'Transaction details', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), sg(r.b)]))}`)); }
{ const L = rows(`2026-10-01|Farm drawdown fertiliser|-24000
 2026-10-20|Fonterra milk payment|61200
 2026-10-31|Debit interest|-1840.33
 2026-11-20|Fonterra milk payment|58900.1
 2026-11-25|PAYE Inland Revenue|-6120`), R = bank(-212000, L);
add('nz-farm-flexible-credit-facility-negative-balance', 1, L, doc(`${h1('Rural Flexible Credit Facility')}${m('1 October 2026 to 30 November 2026')}${kv([['Opening balance', '-212,000.00'], ['Closing balance', sg(last(R))]])}${tx(['Date', 'Particulars', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), sg(r.b)]))}`), LOAN); }
{ const L = rows(`11-02|Cash Send 0825550199|-500
 11-02|Cash Send fee|-10
 11-06|Prepaid airtime|-55
 11-14|Real time transfer from T Dlamini|1200
 11-21|Cash Send 0825550199 cancelled|500
 11-29|Debit order DSTV|-399`), R = bank(742.18, L), f = v => (v < 0 ? '-R ' : 'R ') + n2(v);
add('za-savings-account-cash-send-cancelled-rand-signs', 1, L, doc(`${h1('Transact Savings Account')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', f(742.18)], ['Closing balance', f(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, f(r.v), f(r.b)]))}`)); }
{ const L = rows(`2026-10-01|Debit order instalment|11240
 2026-10-15|Access bond withdrawal|-20000
 2026-10-31|Interest|-9122.4
 2026-10-31|Homeowners insurance premium|-612.1
 2026-11-02|Debit order instalment|11240`), R = owed(1098400, L);
add('za-access-bond-withdrawal-and-insurance-premium-signed', 1, L, doc(`${h1('Home Loan Statement')}${m('Statement period 1 October 2026 to 30 November 2026')}${kv([['Opening balance', 'R1,098,400.00'], ['Closing balance', 'R' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`), LOAN); }
{ const L = rows(`11-02|PayNow to TAN WEI LING|-45
 11-03|Cheque deposit 220118|3000
 11-09|GIRO IRAS income tax|-412.35
 11-16|PayNow from TAN WEI LING|45
 11-30|Below balance fee|-15`), R = bank(2875.5, L);
add('sg-current-account-paynow-out-and-same-sum-back', 1, L, doc(`${h1('Current Account')}${m('Account 034-901234-5 &nbsp; Statement date 30 Nov 2026')}${tx(['Date', 'Description', '>Withdrawal (-)', '>Deposit (+)', '>Balance'], [['01 Nov', 'Balance B/F', '', '', '2,875.50'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov', 'Balance C/F', '', '', n2(last(R))]])}`)); }
{ const L = rows(`2026-10-01|Instalment - CPF|1150
 2026-10-01|Instalment - GIRO|422.18
 2026-10-31|Interest for October|-731.06
 2026-11-01|Instalment - CPF|1150
 2026-11-01|Instalment - GIRO|422.18
 2026-11-30|Interest for November|-704.9`), R = owed(311204.6, L);
add('sg-housing-loan-instalment-split-between-provident-fund-and-giro', 1, L, doc(`${h1('Housing Loan Statement')}${m('Statement period 1 Oct 2026 to 30 Nov 2026')}${kv([['Opening balance', 'S$311,204.60'], ['Closing balance', 'S$' + n2(last(R))]])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Outstanding balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), LOAN); }

// ================================================================ euro area
{ const L = rows(`11-03|Wolt Tallinn|-18.4
 11-05|Bolt taxi|-7.9
 11-05|Bolt taxi refund|7.9
 11-10|OÜ Kaarel palk|1650
 11-24|Elisa Eesti AS|-24.99`), R = bank(512.33, L);
add('eu-estonia-counterparty-and-iban-columns-signed', 1, L, doc(`${h1('Account statement')}${m('IBAN EE38 2200 2210 2014 5685')}${m('Period 01.11.2026 - 30.11.2026')}${kv([['Opening balance', '512.33 EUR'], ['Closing balance', n2(last(R)) + ' EUR']])}${tx(['Date', 'Counterparty', 'Details', '>Amount', '>Balance'], R.map((r, i) => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, 'Ref ' + (7001 + i), sg(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-02|SUPERMARKET SKLAVENITIS|-52.35
 11-06|DEH ELECTRICITY|-88.1
 11-13|INCOMING TRANSFER PAPADAKIS|300
 11-27|MISTHODOSIA NOVEMBER|1120.75`), R = bank(1045.9, L), e = v => comma(v) + ' €';
add('eu-greece-english-headings-debit-credit-euro-after-comma', 1, L, doc(`${h1('Savings Account Movements')}${m('IBAN GR16 0110 1250 0000 0001 2300 695')}${m('From 01/11/2026 to 30/11/2026')}${kv([['Opening balance', e(1045.9)], ['Closing balance', e(last(R))]])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? e(r.v) : '', r.v > 0 ? e(r.v) : '', e(r.b)]))}`)); }
{ const L = rows(`2026-10-31|Deposit from giro account|400
 2026-11-05|Withdrawal to giro account|-150
 2026-11-30|Deposit from giro account|400
 2026-11-30|Capital gains tax on interest|-1.12
 2026-11-30|Interest credited|4.24`), R = bank(6200, L), e = r => comma(r.v) + (r.v < 0 ? ' S' : ' H');
add('eu-germany-savings-H-and-S-letters-on-amount-and-balance', 0, L, doc(`${h1('Savings account statement')}${m('IBAN DE02 1203 0000 0000 2020 51')}${m('Period 31.10.2026 - 30.11.2026')}${kv([['Opening balance', '6.200,00 H'], ['Closing balance', comma(last(R)) + ' H']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, e(r), comma(r.b) + ' H']))}`)); }

// ================================================================ hard edge cases
{ const L = rows(`11-03|Transfer to Mia|-200
 11-05|Corner Bakery|-8.75
 11-09|Transfer from Mia|200
 11-14|Refill Studio|-31.4`), o = 420.5, c = r2(o + sum(L)), w = v => (v < 0 ? '-$' : '+$') + (Number.isInteger(v) ? String(Math.abs(v)) : n2(v));
add('edge-round-amounts-printed-without-cents-and-a-status-column', 0, L, doc(`${h1('Pocket account activity')}${P('11/01/2026', '11/30/2026')}${kv([['Opening balance', '$420.50'], ['Closing balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount', 'Status'], L.map(r => [us(r.d), r.s, w(r.v), 'Completed']))}`)); }
{ const L = rows(`11-03|Invoice 881 Harlow Joinery|1900
 11-06|Invoice 884 Bexley Florists|420
 11-13|Invoice 886 Tandem Print|655.5
 11-20|Drummond Timber|-2380`), R = bank(-5200, L);
add('edge-business-account-overdrawn-amount-printed-without-any-mark', 0, L, doc(`${h1('Trading account')}${m('1 November 2026 to 30 November 2026')}${m('Balances show the amount overdrawn')}${kv([['Opening balance', '£5,200.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-04|MORRISONS HULL|-40.1
 11-04|Total fees for cash withdrawal abroad|-3
 11-04|Total fees for cash withdrawal abroad refunded|3
 11-15|PAYMENT RECEIVED - THANK YOU|100`), o = 210, c = r2(o - sum(L)), f = once(dMy);
add('edge-uk-card-undated-fee-line-worded-total-and-its-refund-cr', 0, L, doc(`${h1('Aqua Credit Card')}${m('Statement date 30 November 2026')}${kv([['Previous balance', '£210.00'], ['New balance', '£' + n2(c)], ['Minimum payment', '£5.00'], ['Payment due date', '24 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [f(r.d), r.s, cr(r)]))}`), CARD); }
{ const A = rows(`11-02|Rent|-700
 11-27|Salary|1650`), B = rows(`11-08|From Everyday|150
 11-19|To Everyday|-150`), all = [...A, ...B], o = 500, c = r2(o + sum(A)), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(r.v)]));
add('edge-second-pocket-in-the-same-pdf-that-ends-where-it-began', 0, all, doc(`${h1('Everyday')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£500.00'], ['Closing balance', '£' + n2(c)]])}${h3('Transactions')}${T(A)}${h1('Holiday')}${kv([['Opening balance', '£80.00'], ['Closing balance', '£80.00']])}${h3('Transactions')}${T(B)}`), { just: /more than one account|cancel each other/i }); }
{ const L = rows(`2025-12-29|Parking permit|-60
 2025-12-31|Interest paid|1.18
 2026-01-02|Rent received flat 2|875
 2026-01-15|Boiler service|-96`), R = bank(2210.4, L);
add('edge-dates-with-apostrophe-year-across-new-year', 0, L, doc(`${h1('Landlord current account')}${m('15 December 2025 to 15 January 2026')}${kv([['Opening balance', '£2,210.40'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], R.map(r => [`${dM(r.d)} '${D(r.d).y.slice(2)}`, r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|Card purchase Lidl|-22.1
 11-06|Direct Debit British Gas|-64
 11-07|Direct Debit British Gas returned|64
 11-21|Credit from S Rowe|90`), o = 75.3, c = r2(o + sum(L));
add('edge-sign-printed-in-its-own-narrow-column-after-the-amount', 0, L, doc(`${h1('Current account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£75.30'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount', '+/-'], L.map(r => [dMy(r.d), r.s, n2(r.v), r.v < 0 ? '-' : '+']))}`)); }
{ const L = rows(`11-02|Market stall takings|310
 11-09|Van hire|-88
 11-16|Market stall takings|275.4`), R = bank(120, L), pg = (t, r) => `<div style="transform-origin:top left">${t}</div>${r}`;
add('edge-column-order-changes-on-page-two', 0, L, doc(`${h1('Traders account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£120.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], R.slice(0, 1).map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}${PB}${pg('', tx(['Date', 'Details', '>Paid in', '>Paid out', '>Balance'], R.slice(1).map(r => [dMy(r.d), r.s, inn(r), out(r), n2(r.b)])))}`)); }
{ const L = rows(`11-05|Opening Times Magazine|-9.5
 11-08|Balance Physio Clinic|-45
 11-08|Balance Physio Clinic refund|45
 11-19|Forward Motion Gym|-28
 11-26|Brought Forward Theatre Co wages|640`), o = 330, c = r2(o + sum(L)), f = once(dMy);
add('edge-payees-that-start-with-the-words-balance-opening-forward-date-once', 0, L, doc(`${h1('Current Account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£330.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Paid out', '>Paid in'], L.map(r => [f(r.d), r.s, out(r), inn(r)]))}`)); }

// ================================================================ second batch, written after the first run to find how wide its silent results are (expected rows again fixed before running)
{ const L = rows(`11-03|KROGER 0418 DAYTON OH|-61.27
 11-09|T-MOBILE AUTOPAY 800-937-8997 WA|-85
 11-15|KOHLS RETURN 0331 DAYTON OH|24.99
 11-22|CVS PHARMACY 4471 DAYTON OH|-14.36`);
add('us-card-starts-in-credit-with-a-return-and-a-phone-bill-on-autopay', 1, L, usCard('Everyday Cash Visa', -42.1, L), CARD);
add('ctl-us-card-same-rows-but-money-owed-at-both-ends', 1, L, usCard('Everyday Cash Visa', 142.1, L), CARD); }
{ const L = rows(`11-02|BEST BUY 0288 RETURN|649.99
 11-08|PROGRESSIVE INS AUTO PMT|-112.4
 11-19|WENDYS 1180 MEMPHIS TN|-11.83`);
add('us-card-large-return-leaves-a-credit-and-insurance-on-auto-pmt', 1, L, usCard('Blue Cash Visa', 388.12, L), CARD); }
{ const L = rows(`11-04|PAYMENT RETURNED - ACCOUNT CLOSED|-250
 11-11|TRADER JOES 552 COLUMBUS OH|-48.75
 11-15|OLD NAVY 7731 REFUND|22.4
 11-19|AMC THEATRES 0091 COLUMBUS OH|-31.5`);
add('us-card-overpaid-payment-comes-back-and-a-refund', 1, L, usCard('Freedom Rewards Card', -210.4, L), CARD); }
{ const L = rows(`11-04|ROGERS WIRELESS PYMT TORONTO ON|-68.93
 11-12|LOBLAWS 1031 TORONTO ON|-54.1
 11-16|WINNERS 0220 REFUND|35
 11-20|PRESTO FARE TORONTO ON|-20`), o = -300, c = r2(o - sum(L)), f = v => (v < 0 ? '-$' : '$') + n2(v);
add('ca-visa-in-credit-all-month-with-a-refund-and-a-wireless-bill', 1, L, doc(`${h1('Dividend Visa Infinite')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', f(o)], ['New balance', f(c)], ['Minimum payment', '$0.00'], ['Credit limit', '$5,000.00']])}${tx(['Trans date', 'Post date', 'Description', '>Amount ($)'], L.map(r => [Md(r.d), Md(r.d), r.s, lend(r)]))}`), CARD); }
const mort = (strap, L, col = true) => { const R = owed(98240.77, L); return doc(`${strap}${h1('Your mortgage statement')}${m('Statement period 1 February 2026 to 31 May 2026')}${kv([['Opening balance', '£98,240.77'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Amount', ...(col ? ['>Balance'] : [])], R.map(r => [dMy(r.d), r.s, lend(r), ...(col ? [n2(r.b)] : [])]))}`); };
{ const pay = d => `2026-${d}|Direct Debit MR A SHAH|612.4`, plain = d => `2026-${d}|Direct Debit|612.4`;
const S = m('Mortgages and Savings since 1853');
const A = rows([pay('02-02'), pay('03-02'), pay('04-01'), pay('05-01'), '2026-05-29|Interest charged|-1288.16'].join('\n'));
const B = rows([plain('02-02'), plain('03-02'), plain('04-01'), plain('05-01'), '2026-05-29|Interest charged|-1288.16'].join('\n'));
const C = rows([pay('02-02'), '2026-02-28|Interest charged|-322.04', pay('03-02'), '2026-03-31|Interest charged|-322.04', pay('04-01'), '2026-04-30|Interest charged|-322.04', pay('05-01'), '2026-05-29|Interest charged|-322.04'].join('\n'));
add('uk-mortgage-statement-society-slogan-names-savings-no-running', 1, A, mort(S, A, false), LOAN);
add('ctl-uk-mortgage-strapline-but-direct-debit-names-nobody', 1, B, mort(S, B), LOAN);
add('ctl-uk-mortgage-strapline-but-interest-every-month', 1, C, mort(S, C), LOAN); }
{ const L = rows(`2026-08-04|Corner sofa order 55201|-1450
 2026-09-01|Direct Debit K OSEI|72.5
 2026-10-01|Direct Debit K OSEI|72.5
 2026-10-09|Gift card applied|50
 2026-11-02|Direct Debit K OSEI|72.5`), o = 0, c = r2(o - sum(L));
add('uk-interest-free-credit-account-gift-card-applied-and-named-direct-debits', 1, L, doc(`${h1('Interest free credit account')}${m('Statement period 1 August 2026 to 30 November 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c], just: LOAN.just }); }
{ const L = rows(`11-03|Transfer to Mia|-200
 11-05|Corner Bakery|-8.75
 11-09|Transfer from Mia|200
 11-14|Refill Studio|-31.4`), o = 420.5, c = r2(o + sum(L)), w = v => (v < 0 ? '-$' : '+$') + (Number.isInteger(v) ? String(Math.abs(v)) : n2(v));
add('edge-checking-round-amounts-without-cents-and-a-status-column', 0, L, doc(`${h1('Pocket Checking account')}${P('11/01/2026', '11/30/2026')}${kv([['Opening balance', '$420.50'], ['Closing balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount', 'Status'], L.map(r => [us(r.d), r.s, w(r.v), 'Completed']))}`)); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert53: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
