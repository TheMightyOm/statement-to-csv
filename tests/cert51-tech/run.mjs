// cert51 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, ukS = d => `${D(d).d}/${D(d).m}/${D(d).y.slice(2)}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`;
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const lend = r => sg(-r.v); // the lender's sign: charges plain, payments with a minus
const NOOPEN = /opening|closing/i, MULTI = /more than one account/i;

// ================================================================ United States
{ const L = rows(`11-03|CHECK 1041|-250
 11-04|DEBIT CARD PURCHASE HY-VEE 1204|-63.18
 11-10|CHECK 1042|-85
 11-13|PAYROLL DEPOSIT LAKESIDE SCHOOLS|1622.4
 11-24|CHECK 1044|-120.5`), R = bank(980.2, L);
add('us-credit-union-check-image-captions-on-page-two', 1, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Beginning balance', '$980.20'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, sg(r.v), n2(r.b)]))}${PB}${h3('Check images')}
<table>${[['1041', '11/03/2026', '250.00'], ['1042', '11/10/2026', '85.00'], ['1044', '11/24/2026', '120.50']].map(c => `<tr><td style="border:1px solid #999;width:240px;height:70px">&nbsp;</td></tr><tr><td>Check #${c[0]} &nbsp; Date: ${c[1]} &nbsp; Amount: $${c[2]}</td></tr>`).join('')}</table>`)); }
{ const dep = rows(`11-06|MESA DENTAL DES:PAYROLL ID:88120 INDN:R ORTEGA CO ID:1860021 PPD|1911.36
 11-20|MESA DENTAL DES:PAYROLL ID:88120 INDN:R ORTEGA CO ID:1860021 PPD|1911.36
 11-23|Zelle payment from LENA ORTEGA for "rent share"; Conf# 9xk2|450`), wd = rows(`11-02|DESERT PROP MGMT DES:WEB PMTS ID:51TK INDN:R ORTEGA CO ID:9000 WEB|-1490
 11-16|Zelle payment to JOSE MARTIN Conf# kk81a|-60
 11-18|SRP DES:BILL PAY ID:77 INDN:R ORTEGA CO ID:7 PPD|-138.44`), fee = rows(`11-30|Monthly Maintenance Fee|-12`), o = 2204.71, all = [...dep, ...wd, ...fee], c = r2(o + sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [ukS(`${D(r.d).y}-${D(r.d).d}-${D(r.d).m}`), r.s.replace(' CO ID', '<br>CO ID'), sg(r.v)]));
add('us-ach-company-id-lines-service-fees-section', 1, all, doc(`${h1('Your Advantage Banking')}${m('for November 1, 2026 to November 30, 2026')}${kv([['Beginning balance on November 1, 2026', '$' + n2(o)], ['Deposits and other additions', n2(sum(dep))], ['ATM and debit card subtractions', '-0.00'], ['Other subtractions', '-' + n2(sum(wd))], ['Service fees', '-12.00'], ['Ending balance on November 30, 2026', '$' + n2(c)]])}
${h3('Deposits and other additions')}${T(dep)}<p>Total deposits and other additions $${n2(sum(dep))}</p>${h3('Other subtractions')}${T(wd)}<p>Total other subtractions -$${n2(sum(wd))}</p>${h3('Service fees')}${T(fee)}<p>Total service fees -$12.00</p>`)); }
{ const L = rows(`11-02|Rosa Kim|-24
 11-03|Paycheck|812.5
 11-07|Corner Bakery|-9.35
 11-12|Marcus Lee|40
 11-19|Transit Reload|-30
 11-28|Bitcoin purchase|-50`), o = 61.2, c = r2(o + sum(L));
add('us-payment-app-plus-dollar-in-and-bare-dollar-out-fee-column', 1, L, doc(`${h1('Account statement')}${m('November 2026')}${kv([['Balance on November 1', '$61.20'], ['Balance on November 30', '$' + n2(c)]])}${h3('Transactions')}
${tx(['Date', 'Description', 'Details', '>Fee', '>Amount'], L.map(r => [Md(r.d), r.s, r.v > 0 ? 'Received' : 'Sent', '$0.00', (r.v > 0 ? '+ $' : '$') + n2(r.v)]))}`), { bal: [o, c] }); }
{ const L = rows(`11-04|Boat loan payment - thank you|-0`), P = [['11-04', 'Payment', 412.6, 171.2, 241.4], ['11-18', 'Extra principal payment', 200, 0, 200]]; let b = 31240.5;
const E = P.map(p => ({ d: '2026-' + p[0], s: p[1], v: p[2] })), T = P.map(p => { b = r2(b - p[4]); return [us('2026-' + p[0]), p[1], '$' + n2(p[2]), '$' + n2(p[3]), '$' + n2(p[4]), '$' + n2(b)]; });
add('us-boat-loan-payment-history-interest-principal-balance', 1, E, doc(`${h1('Marine loan statement')}${m('Statement date 11/30/2026')}${kv([['Beginning principal balance', '$31,240.50'], ['Ending principal balance', '$' + n2(b)]])}${h3('Payment history')}${tx(['Date', 'Description', '>Total paid', '>Interest', '>Principal', '>Principal balance'], T)}`), { loan: true }); }
{ const pay = rows(`11-12|ONLINE PAYMENT, THANK YOU|640.22
 11-20|PROVISIONAL CREDIT - DISPUTE 88121|75`), pur = rows(`11-02|DELTA GAS 118 TULSA OK|-41.7
 11-08|GYMTOPIA MEMBERSHIP 888-555-0133|-75
 11-24|REVERSAL OF PROVISIONAL CREDIT 88121|-75
 11-27|WHOLE HARVEST MKT TULSA OK|-58.09`), all = [...pay, ...pur], o = 640.22, c = r2(o - sum(all));
const T = L => tx(['Trans Date', 'Post Date', 'Description', '>Amount'], L.map(r => [usS(r.d), usS(r.d), r.s, (r.v > 0 ? '-' : '') + '$' + n2(r.v)]));
add('us-card-dispute-provisional-credit-then-reversed', 1, all, doc(`${h1('Platinum Rewards Visa')}${m('Billing period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$640.22'], ['Payments and credits', '-$' + n2(sum(pay))], ['Purchases and adjustments', '+$' + n2(sum(pur))], ['New balance', '$' + n2(c)], ['Minimum payment due', '$35.00'], ['Payment due date', '12/25/2026'], ['Credit limit', '$5,000.00']])}
${h3('Payments and credits')}${T(pay)}${h3('Purchases and adjustments')}${T(pur)}`), { card: true }); }
{ const a = rows(`11-09|MOBILE PAYMENT - THANK YOU|300`), b = rows(`11-05|BALANCE TRANSFER FROM 4417|-1500`), c0 = rows(`11-11|ATM CASH ADVANCE 5TH AVE|-200`), d0 = rows(`11-15|MOE'S HARDWARE|-81.36`), f = rows(`11-05|BALANCE TRANSFER FEE|-45
 11-11|CASH ADVANCE FEE|-10`), i = rows(`11-30|INTEREST CHARGE ON CASH ADVANCES|-3.12`), all = [...a, ...d0, ...c0, ...b, ...f, ...i], o = 512.4, c = r2(o - sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, lend(r)]));
add('us-card-balance-transfer-cash-advance-and-fee-sections', 1, all, doc(`${h1('Slate Card')}${m('Opening/Closing Date 11/01/26 - 11/30/26')}${kv([['Previous Balance', '$512.40'], ['Payment, Credits', '-$300.00'], ['Purchases', '+$81.36'], ['Cash Advances', '+$200.00'], ['Balance Transfers', '+$1,500.00'], ['Fees Charged', '+$55.00'], ['Interest Charged', '+$3.12'], ['New Balance', '$' + n2(c)], ['Credit Limit', '$8,000.00'], ['Minimum Payment Due', '$40.00']])}
${h3('ACCOUNT ACTIVITY')}${h3('PAYMENTS AND OTHER CREDITS')}${T(a)}${h3('PURCHASE')}${T(d0)}${h3('CASH ADVANCES')}${T(c0)}${h3('BALANCE TRANSFERS')}${T(b)}${h3('FEES CHARGED')}${T(f)}${h3('INTEREST CHARGED')}${T(i)}`), { card: true }); }
{ const L = rows(`11-01|Weekly allowance from Dad|15
 11-03|Chore: rake leaves|5
 11-06|Starlight Arcade|-12.5
 11-08|Weekly allowance from Dad|15
 11-14|Book Nook|-8.99
 11-21|Moved to savings goal: Skateboard|-10`), R = bank(22.4, L);
add('us-kids-debit-card-allowance-and-chores', 1, L, doc(`${h1("Maya's spending account")}${m('November 1 - November 30, 2026')}${kv([['Starting balance', '$22.40'], ['Ending balance', '$' + n2(last(R))]])}${tx(['Date', 'Activity', '>Amount', '>Balance'], R.map(r => [Md(r.d), r.s, (r.v > 0 ? '+$' : '-$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const dr = rows(`11-03|Draw to operating account ending 2210|-15000
 11-20|Draw to operating account ending 2210|-4000`), pp = rows(`11-10|Principal payment|6000
 11-25|Principal payment|2500`), it = rows(`11-10|Interest payment|212.33`), ic = rows(`11-10|Interest billed|-212.33`), all = [...dr, ...pp, ...ic, ...it], o = 40000, c = r2(o - sum(all));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, '$' + n2(r.v)]));
add('us-business-line-of-credit-draws-principal-interest-sections', 1, all, doc(`${h1('Business Line of Credit Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$40,000.00'], ['New balance', '$' + n2(c)], ['Credit limit', '$75,000.00']])}${h3('Draws')}${T(dr)}${h3('Principal payments received')}${T(pp)}${h3('Interest charges')}${T(ic)}${h3('Interest payments received')}${T(it)}`), { loan: true }); }
{ const L = rows(`11-04|SQ *FARMERS MKT|-31.25
 11-04|SQ *FARMERS MKT|-31.25
 11-06|Direct Deposit ACME FREIGHT|1200
 11-13|To Savings ****8841|-300
 11-16|Overdraft Fee|-35
 11-17|Overdraft Fee Refund|35
 11-27|ATM Withdrawal 7-Eleven|-80`), R = bank(410, L), ch = [...R].reverse();
add('us-online-bank-newest-first-same-day-duplicate-and-fee-refund', 1, ch, doc(`${h1('Everyday Checking')}${m('Statement period: Nov 1, 2026 - Nov 30, 2026')}${kv([['Beginning balance', '$410.00'], ['Ending balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', 'Type', '>Amount', '>Balance'], ch.map(r => [`${Md(r.d)}, 2026`, r.s, r.v > 0 ? 'Credit' : 'Debit', (r.v < 0 ? '-$' : '$') + n2(r.v), '$' + n2(r.b)]))}`)); }
{ const L = rows(`11-02|COUNTY WATER DIST AUTOPAY|-64.1
 11-05|ANNUITY PMT MIDLAND LIFE|1480
 11-12|CHECK 311|-900
 11-25|SOC SEC US TREASURY 310|2016`), R = bank(5210.66, L), sup = v => { const [a, b] = n2(v).split('.'); return `${a}.<span style="font-size:6pt;vertical-align:super">${b}</span>`; };
add('us-private-bank-superscript-cents', 0, L, doc(`${h1('Premier Checking')}${m('November 1 through November 30, 2026')}${kv([['Beginning Balance', '$5,210.66'], ['Ending Balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [usS(r.d), r.s, r.v < 0 ? sup(-r.v) : '', r.v > 0 ? sup(r.v) : '', sup(r.b)]))}`)); }
{ const dep = rows(`11-03|MERCHANT BANKCD DEPOSIT 4410|1320.55
 11-10|MERCHANT BANKCD DEPOSIT 4410|980.2`), cor = rows(`11-12|DEPOSIT CORRECTION - CASH SHORT|-20`), wd = rows(`11-05|SYSCO FOODS PURCHASE|-744.18
 11-30|MERCHANT BANKCD FEE 4410|-61.7`), all = [...dep, ...cor, ...wd], o = 3300, c = r2(o + sum(all)), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-restaurant-business-checking-deposit-correction-section', 1, all, doc(`${h1('Small Business Checking')}${m('Statement Period 11/01/2026 to 11/30/2026')}${kv([['Beginning Balance', '$3,300.00'], ['Deposits', '$' + n2(sum(dep))], ['Deposit Corrections', '-$20.00'], ['Withdrawals', '-$' + n2(sum(wd))], ['Ending Balance', '$' + n2(c)]])}${h3('Deposits')}${T(dep)}${h3('Deposit Corrections')}${T(cor)}${h3('Withdrawals')}${T(wd)}`), { bal: [o, c] }); }

// ================================================================ United Kingdom
{ const L = rows(`11-02|TESCO STORES 3301|-28.4
 11-04|LE PETIT CAFE LYON|-18.62
 11-04|NON-STERLING TRANSACTION FEE|-0.55
 11-09|HMRC PAYE REFUND|212.4
 11-17|EDF ENERGY|-94`), R = bank(603.1, L), fx = { 1: '<br>21.80 EUR @ 1.1708<br>VISAXR' };
add('uk-current-foreign-amount-and-rate-lines-under-purchase', 1, L, doc(`${h1('Your current account statement')}${m('1 November to 30 November 2026')}${kv([['Opening balance', '£603.10'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], R.map((r, i) => [dM(r.d), r.s + (fx[i] || ''), out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|DD VODAFONE LTD|-24
 11-10|BGC SALARY NORTHFIELD|1510
 11-20|INTEREST TO 05NOV|-6.12
 11-27|SO RENT ACCOUNT|-725`), R = bank(-310.4, L), bal = v => n2(v) + (v < 0 ? ' OD' : '');
add('uk-current-advance-notice-of-overdraft-interest-table', 1, L, doc(`${h1('Current Account')}${m('Statement period 01 Nov 2026 to 30 Nov 2026')}${kv([['Balance on 01 Nov 2026', bal(-310.4)], ['Balance on 30 Nov 2026', bal(last(R))]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), bal(r.b)]))}
<div class="box">${h3('Advance notice of overdraft interest')}${m('We will take the following from your account on 20 December 2026')}${tx(['Period', 'Description', '>Amount'], [['06 Nov to 05 Dec', 'Arranged overdraft interest', '4.87']])}</div>`)); }
{ const L = rows(`2025-04-28|Deposit from current account|2000
 2025-07-10|Withdrawal to current account|-350
 2025-12-29|Deposit from current account|500
 2026-02-26|Withdrawal to current account|-120
 2026-03-31|Interest added (gross)|148.3`), R = bank(8120, L);
add('uk-annual-savings-statement-dates-printed-without-year', 1, L, doc(`${h1('Easy Access Saver')}${m('Annual statement 1 April 2025 to 31 March 2026')}${kv([['Opening balance', '£8,120.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Withdrawn', '>Paid in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`08-28|Goods - gas combi boiler installation|-2640
 09-15|Interest|-21.8
 10-01|Direct Debit Barclays Bank PLC|110
 10-15|Interest|-21.1
 11-02|Direct Debit Barclays Bank PLC|110`), R = owed(0, L);
add('uk-boiler-credit-agreement-direct-debit-names-the-bank-running', 1, L, doc(`${h1('Fixed sum credit agreement')}${m('Statement of account 28 August 2026 to 30 November 2026')}${m('Agreement number 77120044')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, lend(r), n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`09-01|Interest|-14.02
 09-03|Debit card payment Visa 4417|95
 10-01|Interest|-13.51
 10-05|Debit card payment Visa 4417|95
 11-01|Interest|-12.88`), o = 1204.5, c = r2(o - sum(L));
add('uk-dental-finance-agreement-debit-card-payment-names-card-no-running', 1, L, doc(`${h1('Finance agreement statement')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£1,204.50'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Transaction', '>Amount'], L.map(r => [dMy(r.d), r.s, '£' + lend(r).replace('-', '')].map((x, i) => (i === 2 && r.v > 0 ? '-' + x : x))))}`), { loan: true, bal: [o, c] }); }
{ const A = rows(`11-01|Interest charged|-318.44
 11-05|Direct debit received|318.44`), B = rows(`11-01|Interest charged|-101.2
 11-05|Direct debit received|362.9`), oa = 98000, ob = 31150.7, RA = owed(oa, A), RB = owed(ob, B);
const T = R => tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]));
add('uk-part-and-part-mortgage-two-sub-accounts', 1, [...A, ...B], doc(`${h1('Mortgage statement')}${m('1 November 2026 to 30 November 2026')}${h3('Sub account 01 - Interest only')}${kv([['Opening balance', '£98,000.00'], ['Closing balance', '£' + n2(last(RA))]])}${T(RA)}${h3('Sub account 02 - Repayment')}${kv([['Opening balance', '£31,150.70'], ['Closing balance', '£' + n2(last(RB))]])}${T(RB)}`), { loan: true, just: /check needed|more than one account/i }); }
{ const L = rows(`2025-09-24|Tuition fee loan paid to university|-4625
 2025-10-31|Interest added|-31.9
 2025-11-30|PAYE repayment|64
 2025-12-31|Interest added|-33.02
 2026-01-31|PAYE repayment|64`), R = owed(18250.4, L);
add('uk-student-loan-paye-repayments-lender-signed-running', 1, L, doc(`${h1('Student loan account')}${m('Statement 1 September 2025 to 31 January 2026')}${kv([['Balance at start of period', '£18,250.40'], ['Balance at end of period', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`11-02|Paying-in slip 500021|145.5
 11-06|Cheque 000117 Village Hall hire|-60
 11-09|Paying-in slip 500022|88
 11-18|Bank transfer Parish Council grant|250
 11-26|Cheque 000119 Raffle prizes|-42.75`), o = 1302.18, c = r2(o + sum(L));
add('uk-club-treasurers-account-slip-numbers-no-running-balance', 1, L, doc(`${h1("Treasurer's Account")}${m('Sort code 40-11-22 Account 11002233')}${m('Statement 1 - 30 November 2026')}${kv([['Opening balance', '£1,302.18'], ['Total credits', '£483.50'], ['Total debits', '£102.75'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Debits', '>Credits'], L.map(r => [dM(r.d), r.s, out(r), inn(r)]))}`)); }
{ const L = rows(`10-28|OCADO RETAIL LTD|-72.4
 11-03|PAYMENT RECEIVED - THANK YOU|250
 11-08|TRAINLINE|-39.6
 11-14|JOHN LEWIS REFUND|55
 11-21|SCREWFIX DIRECT|-18.99`), o = 418.3, c = r2(o - sum(L));
add('uk-credit-card-estimated-interest-next-month-box', 1, L, doc(`${h1('Credit card statement')}${m('Statement date 23 November 2026')}${kv([['Previous balance', '£418.30'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due date', '18 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]))}
<div class="box">${h3('Estimated interest next month')}${kv([['If you pay only the minimum, estimated interest', '£4.62'], ['Interest saved by paying in full', '£4.62']])}</div>`), { card: true }); }
{ const L = rows(`11-02|Client account receipt - Harlow purchase|42000
 11-03|CHAPS Harlow completion|-41200
 11-03|CHAPS fee|-25
 11-16|Transfer to office account|-775`), R = bank(0, L);
add('uk-solicitor-client-account-returns-to-nil', 1, L, doc(`${h1('Client Deposit Account')}${m('Sort code 30-90-11')}${m('01/11/2026 - 30/11/2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£0.00']])}${tx(['Date', 'Narrative', '>Payments', '>Receipts', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|Card payment CO-OP FOOD|-14.2
 11-05|Transfer to Holiday pot|-100
 11-12|Salary KITE MEDIA|1780
 11-12|Transfer from Holiday pot|100
 11-19|Card payment SHELL|-52.6`), R = bank(233.5, L);
let mo = null; add('uk-digital-bank-day-heading-lines-with-day-balance', 1, L, doc(`${h1('Personal account')}${m('Statement 1 Nov 2026 - 30 Nov 2026')}${kv([['Start balance', '£233.50'], ['End balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Out', '>In', '>Balance'], R.map((r, i) => [dMy(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)]))}<p class="m">Pots: Holiday £220.00, Rainy day £1,000.00. Pot balances are not included above.</p>`)); }

// ================================================================ Canada
{ const L = rows(`11-02|PAY Payroll deposit / Ville de Laval|1650.3
 11-04|ACH Purchase / Metro Plus|-82.14
 11-10|RET Withdrawal at the ATM|-60
 11-16|VFA Interac e-Transfer sent|-125
 11-30|FIX Monthly fixed fee|-7.95`), R = bank(740.15, L);
add('ca-caisse-code-column-before-description-with-fees-column', 1, L, doc(`${h1('Caisse everyday account EOP')}${m('Statement period from November 1 to November 30, 2026')}${tx(['Date', 'Code', 'Description', '>Fees', '>Withdrawal', '>Deposit', '>Balance'], [['1 NOV', 'SOL', 'Previous balance', '', '', '', '740.15'], ...R.map(r => [`${+D(r.d).d} NOV`, r.s.slice(0, 3), r.s.slice(4), '', out(r), inn(r), n2(r.b)])])}`)); }
{ const L = rows(`11-03|SOBEYS 772 HALIFAX NS|-64.02
 11-07|AMZN MKTP US|-63.55
 11-12|PAYMENT RECEIVED|400
 11-20|HOTEL MIRA BOSTON|-282.46`), o = 388.12, c = r2(o - sum(L)), fx = { 1: '<br>FOREIGN CURRENCY 45.00 USD EXCHANGE RATE 1.412222', 3: '<br>FOREIGN CURRENCY 200.00 USD EXCHANGE RATE 1.412300' };
add('ca-card-foreign-currency-line-under-row', 1, L, doc(`${h1('Cash Back World Elite')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous statement balance', '$388.12'], ['Payments and credits', '-$400.00'], ['Purchases and debits', '$' + n2(L.filter(r => r.v < 0).reduce((a, r) => a + r.v, 0))], ['Total new balance', '$' + n2(c)], ['Credit limit', '$9,000.00'], ['Minimum payment', '$10.00']])}${tx(['Transaction Date', 'Posting Date', 'Activity Description', '>Amount ($)'], L.map((r, i) => [Md(r.d).toUpperCase(), Md(r.d).toUpperCase(), r.s + (fx[i] || ''), (r.v > 0 ? '-' : '') + '$' + n2(r.v)]))}`), { card: true }); }
{ const L = rows(`11-06|Bi-weekly payment|241.18
 11-06|Interest|-52.6
 11-20|Bi-weekly payment|241.18
 11-20|Interest|-51.9`), R = owed(17880.44, L);
add('ca-vehicle-loan-biweekly-payments-and-interest-columns', 1, L, doc(`${h1('Vehicle Loan Statement')}${m('November 1, 2026 to November 30, 2026')}${kv([['Opening balance', '$17,880.44'], ['Closing balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Charges', '>Payments', '>Balance owing'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`11-02|DEPOSIT 0112|2210.4
 11-05|CHQ#00412|-318.5
 11-05|CHQ#00413|-90
 11-17|MISC PAYMENT GST-P 0043|-641.27
 11-30|ITEMS DEPOSITED FEE 14 @ 0.22|-3.08
 11-30|OVERDRAFT INTEREST|-0.44`), R = bank(55.2, L), od = once(dM);
add('ca-business-account-fee-lines-with-per-item-price-in-description', 1, L, doc(`${h1('Business Account Statement')}${m('November 1, 2026 to November 30, 2026')}${kv([['Opening balance on November 1, 2026', '$55.20'], ['Total deposits &amp; credits (1)', '+ 2,210.40'], ['Total cheques &amp; debits (5)', '- 1,053.29'], ['Closing balance on November 30, 2026', '= $' + n2(last(R))]])}${tx(['Date', 'Description', '>Cheques &amp; Debits ($)', '>Deposits &amp; Credits ($)', '>Balance ($)'], R.map((r, i) => [od(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)]))}`)); }
{ const L = rows(`11-03|INTERAC E-TRANSFER FROM A SINGH|600
 11-09|EFT BC HYDRO|-71.12
 11-16|TFR-TO C/C|-250
 11-30|INTEREST CREDIT|0.31`), o = 1900.02, c = r2(o + sum(L));
add('ca-credit-union-statement-debit-minus-suffix-opening-line-in-table', 1, L, doc(`${h1('Coast Credit Union')}${m('Chequing Plan 24 - statement ending November 30, 2026')}${tx(['Date', 'Transaction', '>Amount', '>Balance'], [['Oct 31', 'Balance Forward', '', n2(o)], ...bank(o, L).map(r => [Md(r.d), r.s, n2(r.v) + (r.v < 0 ? '-' : ''), n2(r.b)]), ['Nov 30', 'Closing Balance', '', n2(c)]])}`)); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-03|WOOLWORTHS 1294 NEWTOWN|-54.1
 11-05|UBER *TRIP HELP.UBER.COM|-29.87
 11-12|Salary BLUE GUM PTY LTD|2310.5
 11-19|Transfer To R Chen CommBank App rent|-900`), R = bank(1120.9, L), ex = { 0: '<br>Card xx1180<br>Value Date: 01/11/2026', 1: '<br>Card xx1180 USD 19.40<br>Value Date: 03/11/2026' };
add('au-everyday-foreign-amount-at-end-of-wrapped-line', 1, L, doc(`${h1('Smart Access')}${m('Statement 11 (Page 1 of 1)')}${m('Period 1 Nov 2026 - 30 Nov 2026')}${kv([['Closing Balance', '$' + n2(last(R)) + ' CR']])}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', '2026 OPENING BALANCE', '', '', '$1,120.90 CR'], ...R.map((r, i) => [dM(r.d), r.s + (ex[i] || ''), out(r), inn(r) ? '$' + inn(r) : '', '$' + n2(r.b) + ' CR']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + n2(last(R)) + ' CR']])}`)); }
{ const L = rows(`11-04|ATM withdrawal other bank|-100
 11-04|Non-bank ATM fee|-2.5
 11-13|Direct credit Centrelink|702.1
 11-20|EFTPOS Bunnings|-46.35
 11-27|EFTPOS Aldi|-61.8`), R = bank(318, L);
add('au-transaction-type-fee-summary-table-after-statement', 1, L, doc(`${h1('Classic Banking')}${m('BSB 083-111 Account 12-345-6789')}${m('Statement period 1 November 2026 - 30 November 2026')}${kv([['Opening balance', '$318.00 Cr'], ['Closing balance', '$' + n2(last(R)) + ' Cr']])}${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' Cr']))}
${h3('Summary of fees and transactions')}${tx(['Transaction type', '>Number', '>Free', '>Unit price', '>Fee charged'], [['Other bank ATM', '1', '0', '$2.50', '$2.50'], ['EFTPOS', '2', '2', '$0.00', '$0.00'], ['Staff assisted withdrawal', '0', '0', '$3.00', '$0.00']])}`)); }
{ const L = rows(`09-10|Progress payment 1 - slab|-62000
 09-30|Interest charged|-198.4
 10-15|Progress payment 2 - frame|-81000
 10-31|Interest charged|-611.25
 11-02|Repayment|809.65`), R = owed(41000, L);
add('au-construction-loan-progress-payments-dr-balance', 1, L, doc(`${h1('Construction Home Loan')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '$41,000.00 DR'], ['Closing balance', '$' + n2(last(R)) + ' DR']])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR']))}`), { loan: true }); }
{ const L = rows(`11-02|PURCHASE KMART ONLINE|-39
 11-06|BPAY PAYMENT RECEIVED|500
 11-11|PURCHASE CHEMIST WAREHOUSE|-21.49
 11-18|INTERNATIONAL TRANSACTION FEE|-0.87
 11-25|LATE PAYMENT FEE|-20
 11-26|LATE PAYMENT FEE WAIVED|20`), R = owed(812.3, L);
add('au-credit-card-running-balance-fee-waived-minus', 1, L, doc(`${h1('Low Rate Credit Card')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$812.30'], ['Closing balance', '$' + n2(last(R))], ['Minimum payment', '$30.00'], ['Credit limit', '$4,000.00']])}${tx(['Date', 'Transaction details', '>Amount ($)', '>Balance ($)'], R.map(r => [ukS(r.d), r.s, lend(r), n2(r.b)]))}`), { card: true }); }
{ const L = rows(`11-02|AP RENT 14 KOWHAI ST|-520
 11-04|EP COUNTDOWN PETONE|-88.45
 11-11|DC SALARY HUTT CITY|2104.6
 11-15|DD GENESIS ENERGY|-143.2
 11-22|BP J WALKER FUEL|-40`), R = bank(610.33, L);
add('nz-current-account-legend-of-transaction-codes-and-tax-box', 1, L, doc(`${h1('Streamline account')}${m('Statement from 1 November 2026 to 30 November 2026')}${tx(['Date', 'Transaction details', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'Opening balance', '', '', '610.33'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov', 'Closing balance', '', '', n2(last(R))]])}<p class="m">AP Automatic Payment &nbsp; BP Bill Payment &nbsp; DC Direct Credit &nbsp; DD Direct Debit &nbsp; EP EFTPOS</p>${kv([['Gross interest earned', '$0.00'], ['Withholding tax deducted', '$0.00']])}`)); }
{ const L = rows(`11-03|Balance transfer from other bank|-1800
 11-10|Payment received|150
 11-14|Mitre 10 Mega|-66.9
 11-28|Interest on purchases|-1.22`), o = 210, c = r2(o - sum(L));
add('nz-low-rate-card-balance-transfer-dr-cr-letters', 1, L, doc(`${h1('Low Rate Visa')}${m('Statement period 29 Oct 2026 to 28 Nov 2026')}${kv([['Opening balance', '$210.00 DR'], ['Closing balance', '$' + n2(c) + ' DR'], ['Minimum payment due', '$39.00'], ['Credit limit', '$3,500.00']])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dM(r.d), r.s, '$' + n2(r.v) + (r.v > 0 ? ' CR' : ' DR')]))}`), { card: true }); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|D/D ELECTRIC IRELAND|-122.4
 11-06|SALARY CORRIB PLASTICS|1880
 11-13|POS CENTRA GALWAY|-17.35
 11-20|D/D VHI HEALTHCARE|-98.1`), R = bank(412.77, L), od = once(dM);
add('ie-current-advance-notice-of-fees-table-with-dates', 1, L, doc(`${h1('Personal Current Account')}${m('Date of Statement 30 Nov 2026')}${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], [['01 Nov', 'BALANCE FORWARD', '', '', '412.77'], ...R.map(r => [od(r.d), r.s, out(r), inn(r), n2(r.b)])])}
${PB}${h3('Notice of fees to be charged to your account')}${m('The fees below will be charged on 18 Dec 2026')}${tx(['Date', 'Fee type', '>Amount €'], [['30 Nov', 'Account maintenance', '4.50'], ['30 Nov', 'Contactless transactions', '0.00'], ['30 Nov', 'Automated transactions', '1.80']])}`)); }
{ const L = rows(`2026-01-31|Interest|-311.2
 2026-02-02|Repayment|905.4
 2026-02-28|Interest|-309.1
 2026-03-02|Repayment|905.4`), R = owed(142300.18, L);
add('ie-tracker-mortgage-interest-rate-change-rows-without-amounts', 1, L, doc(`${h1('Mortgage account statement')}${m('1 January 2026 to 31 March 2026')}${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], [['01 Jan 2026', 'Balance brought forward', '', '', '142,300.18 DR'], ...R.slice(0, 2).map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR']), ['11 Feb 2026', 'Interest rate changed to 2.90%', '', '', ''], ...R.slice(2).map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR'])])}`), { loan: true }); }
{ const L = rows(`11-03|Card purchase Delhaize Gent|-41.27
 11-05|Transfer from Peeters Marie|250
 11-12|Direct debit Engie|-138
 11-27|Salary Bakkerij Noord|1720.33`), R = bank(905.12, L);
add('eu-belgium-numbered-movements-comma-sign-prefix', 1, L, doc(`${h1('Account statement no. 11')}${m('IBAN BE71 0961 2345 6769')}${kv([['Previous balance on 31-10-2026', '905,12 EUR'], ['New balance on 30-11-2026', comma(last(R)) + ' EUR']])}${tx(['No.', 'Date', 'Description', 'Value date', '>Amount EUR'], L.map((r, i) => [String(411 + i).padStart(4, '0'), uk(r.d).replace(/\//g, '-'), r.s, uk(r.d).replace(/\//g, '-'), (r.v < 0 ? '- ' : '+ ') + comma(r.v)]))}`)); }
{ const L = rows(`11-02|TRF MB WAY DE ANA SOUSA|35
 11-04|COMPRA CONTINENTE PORTO|-62.18
 11-09|PAG SERVICOS EDP COMERCIAL|-71.4
 11-25|TRF ORDENADO LUSOTEC|1304.9`), R = bank(280.44, L);
add('eu-portugal-english-headings-two-dates-dash-comma', 1, L, doc(`${h1('Combined statement')}${m('Period 2026-11-01 to 2026-11-30')}${h3('Current account 0033 - EUR')}${tx(['Posting date', 'Value date', 'Description', '>Debit', '>Credit', '>Balance'], [['', '', 'Opening balance', '', '', comma(280.44)], ...R.map(r => [r.d, r.d, r.s, r.v < 0 ? comma(r.v) : '', r.v > 0 ? comma(r.v) : '', comma(r.b)]), ['', '', 'Closing balance', '', '', comma(last(R))]])}`)); }
{ const L = rows(`11-03|CARTE 02/11 MONOPRIX LYON|-1048.2
 11-05|VIREMENT RECU DUPONT|2300
 11-10|PRLV SEPA FREE MOBILE|-19.99
 11-24|CHEQUE 7710042|-1150`), nb = v => n2(v).replace(/,/g, '&#8239;').replace('.', ','), R = bank(3120.4, L);
add('eu-france-narrow-no-break-space-thousands', 0, L, doc(`${h1('Compte courant')}${m('Statement from 01/11/2026 to 30/11/2026')}${kv([['Opening balance', nb(3120.4)], ['Closing balance', nb(last(R))]])}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? nb(r.v) : '', r.v > 0 ? nb(r.v) : '', nb(r.b)]))}`)); }
{ const L = rows(`10-05|Biedronka Wroclaw|-22.4
 10-19|Refund Zalando SE|49.95
 11-02|Shell 2281 Gliwice|-51.3
 11-05|Monthly settlement by direct debit|310.6
 11-12|Hotel Adler Wien|-187`), o = -310.6, c = r2(o + sum(L));
add('eu-charge-card-holder-signed-negative-balances-monthly-settlement', 1, L, doc(`${h1('Gold Credit Card')}${m('Statement period 03.10.2026 - 02.12.2026')}${kv([['Previous balance', '-310.60 EUR'], ['New balance', sg(c) + ' EUR'], ['Credit limit', '3,000.00 EUR']])}${tx(['Date', 'Merchant', '>Amount in EUR'], L.map(r => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, (r.v > 0 ? '+' : '-') + n2(r.v)]))}`), { card: true }); }

// ================================================================ India, Singapore, South Africa
{ const L = rows(`11-02|EMI PRINCIPAL 3/12 CROMA|-4166.67
 11-02|EMI INTEREST 3/12 CROMA|-412.3
 11-02|IGST @18% ON INTEREST|-74.21
 11-08|BIGBASKET BENGALURU|-1840
 11-15|NEFT PAYMENT RECEIVED 88121|15000
 11-21|FUEL SURCHARGE WAIVER|20
 11-22|IOCL FUEL KORAMANGALA|-2020`), o = 15230.45, c = r2(o - sum(L));
add('in-credit-card-emi-principal-interest-gst-and-surcharge-waiver', 1, L, doc(`${h1('Credit Card Statement')}${m('Statement Period 01/11/2026 to 30/11/2026')}${kv([['Previous Balance', lakh(o)], ['Total Amount Due', lakh(c)], ['Minimum Amount Due', '4,653.18'], ['Credit Limit', '2,00,000.00']])}${tx(['Date', 'Transaction Details', '>Amount (Rs.)'], L.map(r => [uk(r.d), r.s, lakh(r.v) + (r.v > 0 ? ' Cr' : '')]))}`), { card: true }); }
{ const L = rows(`08-12|GOLD LOAN DISBURSEMENT|-120000
 09-30|INTEREST DEBITED|-1480
 10-14|CASH RECEIVED AT BRANCH|25000
 10-31|INTEREST DEBITED|-1012
 11-19|UPI RECEIPT 4410221|30000`), R = owed(0, L);
add('in-gold-loan-interest-and-part-payment-dr-balance', 1, L, doc(`${h1('Gold Loan Account Statement')}${m('From 01-08-2026 To 30-11-2026')}${m('IFSC: FDRL0001101')}${tx(['Date', 'Particulars', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d).replace(/\//g, '-'), r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Dr']))}`), { loan: true, just: NOOPEN }); }
{ const L = rows(`11-02|Paid to Sharma Kirana Store|-240
 11-05|Received from Neha Gupta|1500
 11-09|Mobile recharge 98XXXX2211|-299
 11-14|Money added from bank|2000
 11-18|Paid to Metro Card Recharge|-500`), o = 410.5, c = r2(o + sum(L));
add('in-upi-wallet-passbook-date-time-rupee-signs', 1, L, doc(`${h1('Wallet Passbook')}${m('1 NOV 2026 - 30 NOV 2026')}${kv([['Opening Balance', 'Rs.410.50'], ['Closing Balance', 'Rs.' + n2(c)]])}${tx(['Date &amp; Time', 'Transaction Details', 'Your Account', '>Amount'], L.map((r, i) => [`${dM(r.d)}<br>${10 + i}:2${i} AM`, r.s + `<br>UPI Ref No: 63${i}8812`, 'Wallet', (r.v < 0 ? '- ' : '+ ') + 'Rs.' + n2(r.v)]))}`), { bal: [o, c] }); }
{ const L = rows(`11-02|FAST PAYMENT OTHER TAN WL|350
 11-05|DEBIT CARD FAIRPRICE XTRA|-71.3
 11-12|GIRO SP SERVICES|-104.25
 11-25|SALARY ORCHID LOGISTICS|3150
 11-30|INTEREST EARNED|0.42`), R = bank(2211.08, L);
add('sg-consolidated-statement-with-fixed-deposit-summary', 1, L, doc(`${h1('Consolidated Statement')}${m('As at 30 Nov 2026')}${h3('Fixed deposits')}${tx(['Deposit no.', 'Placement date', 'Maturity date', '>Rate %', '>Principal'], [['0012', '14 Jun 2026', '14 Dec 2026', '2.60', '20,000.00']])}
${h3('Savings Plus Account 120-44411-2')}${tx(['Date', 'Description', '>Withdrawal (-)', '>Deposit (+)', '>Balance'], [['01 Nov 2026', 'Balance Brought Forward', '', '', n2(2211.08)], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Balance Carried Forward', '', '', n2(last(R))]])}`)); }
{ const L = rows(`10-28|GRAB *RIDE SINGAPORE|-14.6
 11-02|NETFLIX.COM LOS GATOS|-22.98
 11-05|PAYMT THRU E-BANK/HOMEB|612.4
 11-09|AGODA BANGKOK|-181.05
 11-20|CASH REBATE|9.2`), o = 612.4, c = r2(o - sum(L)), fx = { 3: '<br>THB 4,410.00' };
add('sg-card-foreign-amount-line-with-comma-under-row', 1, L, doc(`${h1('One Visa Card Statement')}${m('Statement Date 21 NOV 2026')}${kv([['Previous balance', '612.40'], ['Total balance due', n2(c)], ['Minimum payment due', '50.00'], ['Payment due date', '12 DEC 2026']])}${tx(['Post Date', 'Trans Date', 'Description of Transaction', '>Transaction Amount SGD'], L.map((r, i) => [dM(r.d).toUpperCase(), dM(r.d).toUpperCase(), r.s + (fx[i] || ''), n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`), { card: true }); }
{ const L = rows(`11-01|Interest charge|-1840.66
 11-01|Insurance premium|-410
 11-01|Monthly admin fee|-69
 11-02|Instalment debit order|5320.4`), R = owed(176210.9, L);
add('za-vehicle-finance-instalment-debit-order-named-as-money-in', 1, L, doc(`${h1('Vehicle and Asset Finance')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', 'R 176,210.90'], ['Closing balance', 'R ' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`11-02|Deposit EFT K Dlamini|1500
 11-15|Interest capitalised|38.2
 11-18|Transfer to cheque account|-700
 11-30|Interest capitalised|37.4`), R = bank(9400, L);
add('za-money-market-interest-capitalised-no-opening-printed', 1, L, doc(`${h1('Money Market Savings')}${m('Statement period 2026/11/01 to 2026/11/30')}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [r.d.replace(/-/g, '/'), r.s, sg(r.v), n2(r.b)]))}`), { just: NOOPEN }); }

// ================================================================ hard edge cases
{ const L = rows(`11-03|Tesco Express|-12.4
 11-03|Refund Argos|25
 11-14|Payroll Hexagon|1600
 11-21|Octopus Energy|-88.2`), o = 77, R = bank(o, L);
add('edge-month-heading-and-day-number-only-in-date-column', 0, L, doc(`${h1('Current account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£77.00'], ['Closing balance', '£' + n2(last(R))]])}${h3('November 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [String(+D(r.d).d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|PART PAYMENT 25.00 OF 100.00 INV 81|-25
 11-06|REFUND OF 45.00 LESS 5.00 FEE|40
 11-10|10 X 2.50 STAMPS|-25
 11-19|DEPOSIT|300`), R = bank(150, L);
add('edge-amounts-inside-descriptions-with-running-balance', 0, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Beginning balance', '150.00'], ['Ending balance', n2(last(R))]])}${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance'], R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-03|CAFE LUNA|-4.5
 11-03|CAFE LUNA|-4.5
 11-10|CAFE LUNA|-4.5
 11-17|PAYROLL|900
 11-03|CAFE LUNA|-4.5
 11-10|CAFE LUNA|-4.5`), o = 100, c = r2(o + sum(L)), T = Q => tx(['Date', 'Description', '>Amount'], Q.map(r => [usS(r.d), r.s, sg(r.v)]));
add('edge-two-debit-cards-on-one-account-identical-coffee-rows', 0, L, doc(`${h1('Joint Checking')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Beginning balance', '$100.00'], ['Ending balance', '$' + n2(c)]])}${h3('Activity for card 1101')}${T(L.slice(0, 4))}${h3('Activity for card 2202')}${T(L.slice(4))}`)); }
{ const L = rows(`11-02|GROCER|-40
 11-09|WAGES|800
 11-20|RENT|-500`), R = bank(200, L), hy = s => s.replace('-', '&#8209;');
add('edge-minus-printed-as-non-breaking-hyphen', 0, L, doc(`${h1('Savings account')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '200.00'], ['Closing balance', n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, hy(sg(r.v)), n2(r.b)]))}`)); }
{ const L = []; for (let i = 0; i < 96; i++) L.push({ d: `2026-11-${String(1 + Math.floor(i / 3.5)).padStart(2, '0')}`, s: i % 12 === 5 ? `FASTER PAYMENT FROM CUSTOMER ${400 + i}` : `CARD SALE SUPPLIER ${i % 9 + 1} REF ${1000 + i}`, v: i % 12 === 5 ? 900 + i : -r2(11.05 + (i % 9) * 7.4) }); const R = bank(2500, L), H = ['Date', 'Details', '>Paid out', '>Paid in', '>Balance'];
add('edge-four-pages-page-subtotals-and-96-rows', 0, L, doc(`${h1('Business current account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£2,500.00'], ['Closing balance', '£' + n2(last(R))]])}${[0, 1, 2, 3].map(p => { const Q = R.slice(p * 24, p * 24 + 24); return tx(H, [...Q.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Page total', n2(Q.filter(r => r.v < 0).reduce((a, r) => a + r.v, 0)), n2(Q.filter(r => r.v > 0).reduce((a, r) => a + r.v, 0)), '']]); }).join(PB)}`)); }
{ const L = rows(`11-03|Total Wine and More|-48.2
 11-03|Balance Fitness Studio|-60
 11-12|Closing Time Pub|-22.4
 11-20|New Balance Outlet|-95
 11-21|Opening Night Theater|-70
 11-22|Payroll|1400`), R = bank(600, L), od = once(usS);
add('edge-merchants-named-total-balance-closing-opening-dates-once', 0, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Beginning balance', '$600.00'], ['Ending balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [od(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }
{ const L = rows(`11-02|Interest|-9.4
 11-03|Direct Debit NatWest|60
 11-16|Goodwill adjustment|15
 11-20|Sofa delivery charge|-49
 11-30|Interest|-8.9`), o = 740, c = r2(o - sum(L));
add('edge-furniture-credit-account-named-bank-direct-debit-and-adjustment-no-running', 0, L, doc(`${h1('Your account with Oakline Interiors')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£740.00'], ['Closing balance', '£' + n2(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dM(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c] }); }
{ const L = rows(`11-04|Purchase of units - Growth Fund|-500
 11-10|Dividend Global Equity|32.18
 11-18|Purchase of units - Bond Fund|-250
 11-26|Cash deposit|700`), R = bank(120, L);
add('edge-investment-cash-account-units-and-price-columns', 0, L, doc(`${h1('Investment cash account')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£120.00'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Description', '>Units', '>Price', '>Amount', '>Balance'], R.map((r, i) => [dM(r.d), r.s, r.v < 0 ? ['210.08', '', '118.20'][i] : '', r.v < 0 ? ['2.38', '', '2.11'][i] : '', sg(r.v), n2(r.b)]))}`)); }
{ const L = rows(`11-03|&lt;img src=x onerror=alert(1)&gt;|-10
 11-04|=HYPERLINK("http://evil.example","x")|-5
 11-05|+cmd PIPE calc|-1
 11-06|@SUM(1+1) refund|20`), R = bank(50, L);
add('edge-hostile-formula-and-html-descriptions', 0, L, doc(`${h1('Checking')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Beginning balance', '50.00'], ['Ending balance', n2(last(R))]])}${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance'], R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]))}`)); }

// ---- follow-ups, added after the first run to size its silent results (expected signs still fixed by the statement itself)
{ const L = rows(`09-01|Interest|-31.4
 09-05|Standing Order R PATEL|140
 10-01|Interest|-30.2
 10-05|Standing Order R PATEL|140
 11-01|Interest|-28.95
 11-05|Standing Order R PATEL|140`), R = owed(4210.6, L);
add('uk-loan-agreement-statement-standing-order-names-the-customer', 1, L, doc(`${h1('Loan agreement statement')}${m('Agreement 5519-2204 &nbsp; Mr R Patel')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£4,210.60'], ['Closing balance', '£' + n2(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`), { loan: true }); }
{ const L = rows(`11-02|DEBIT CARD PAYMENT VISA 4417|85
 11-09|DEBIT CARD PAYMENT VISA 4417|85
 11-15|INTEREST|-61.18
 11-16|DEBIT CARD PAYMENT VISA 4417|85`), o = 6120, c = r2(o - sum(L));
add('us-dealer-contract-weekly-debit-card-payments', 1, L, doc(`${h1('Lone Mesa Auto Sales - Contract Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$6,120.00'], ['New balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, lend(r)]))}`), { loan: true, bal: [o, c] }); }
{ const L = rows(`11-04|HILLTOP PHARMACY|-22.4
 11-11|PAYMENT TO VISA ENDING 4417|350
 11-19|RIVER ROAD TIRE|-318.75`), o = 402.15, c = r2(o - sum(L));
add('edge-card-activity-payment-to-visa-ending-without-card-terms', 0, L, doc(`${h1('Cash Rewards Visa ending 4417')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$402.15'], ['New balance', '$' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, lend(r)]))}`), { card: true, bal: [o, c] }); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert51: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
