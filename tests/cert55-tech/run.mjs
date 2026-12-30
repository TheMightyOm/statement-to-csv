// cert55 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
// Expected rows are the account holder's side (money in positive) and were written before the tool was run.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => { if (cases.some(c => c.name === name)) throw new Error('duplicate ' + name); cases.push({ name, real, expect: L, html: doc(html), o }); };
const r2 = v => Math.round(v * 100) / 100;
// 'MM-DD|description|holder-signed amount' in printed order; a full date is kept
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: d.length > 5 ? d : '2026-' + d, s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };   // money held
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };   // money owed
const sum = L => r2(L.reduce((a, r) => a + r.v, 0)), last = R => R[R.length - 1].b;
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`;
const out = (r, f = n2) => (r.v < 0 ? f(-r.v) : ''), inn = (r, f = n2) => (r.v > 0 ? f(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>', br = '<br>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const usd = v => (v < 0 ? '-$' : '$') + n2(v), gbp = v => (v < 0 ? '-£' : '£') + n2(v), eur = v => (v < 0 ? '-€' : '€') + n2(v);
const lend = r => sg(-r.v);
const P = (a, b) => m(`Statement period ${a} to ${b}`);
const CARD = { card: true };
const NOTE = /lenders print signs|may be a loan|With your answer, charges and borrowing should be/i;              // the lender-signs note, which a loan or credit-line statement deserves
const LOAN = { loan: true, just: NOTE };
const TWO = { just: /more than one account|accounts in|merged/i };   // two accounts or currencies in one file deserve a note

// ================================================================ United States
{ const L = rows(`11-02|Debit Card Purchase - TRADER JOE S 552 PORTLAND OR|-64.12
 11-03|Deposit from ADP PAYROLL|2110.4
 11-05|Zelle money sent to MARIA LOPEZ|-150
 11-13|Zelle money received from KEN ITO|150
 11-19|Withdrawal from PACIFIC POWER|-98.77
 11-30|Monthly Interest Paid|0.19`), R = bank(1420.6, L);
add('us-app-checking-category-column-spaced-plus-minus-opening-and-closing-rows', 1, L, `${h1('360-style Checking')}${m('Nov 1 - Nov 30, 2026')}${tx(['DATE', 'DESCRIPTION', 'CATEGORY', '>AMOUNT', '>BALANCE'], [['Nov 1', 'Opening Balance', '', '', '$1,420.60'], ...R.map(r => [Md(r.d), r.s, r.v < 0 ? 'Debit' : 'Credit', (r.v < 0 ? '- $' : '+ $') + n2(r.v), '$' + n2(r.b)]), ['Nov 30', 'Closing Balance', '', '', usd(last(R))]])}`); }

{ const A = rows(`11-04|Transfer to Savings 7731|-400\n 11-10|Payroll BRIGHT DENTAL|1875.5\n 11-22|Check 204|-650`), B = rows(`11-04|Transfer from Checking 1180|400\n 11-30|Interest earned|1.02`), RA = bank(2010.33, A), RB = bank(5200, B);
const T = (R, o) => tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['11/01', 'Beginning balance', '', '', n2(o)], ...R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]), ['11/30', 'Ending balance', '', '', n2(last(R))]]);
add('us-linked-checking-and-savings-one-file-with-a-mirrored-transfer', 1, [...A, ...B], `${h1('Combined Statement')}${P('11/01/2026', '11/30/2026')}${h3('Everyday Checking account ending in 1180')}${T(RA, 2010.33)}${h3('Way Savings account ending in 7731')}${T(RB, 5200)}`, TWO); }

{ const L = rows(`11-03|CASH APP*JENNA R 8774174551 CA|-40
 11-07|MARRIOTT ADVANCE DEPOSIT CHICAGO IL|-200
 11-12|UBER EATS CREDIT|15
 11-15|PAYMENT THANK YOU - WEB|350
 11-21|KROGER 422 CINCINNATI OH|-77.31`), o = 350, c = r2(o - sum(L));
add('us-card-with-a-cash-app-purchase-and-a-hotel-deposit-charge', 1, L, `${h1('Freedom Card Statement')}${m('Opening/Closing Date 11/01/26 - 11/30/26')}${kv([['Previous Balance', '$350.00'], ['New Balance', usd(c)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/27/26'], ['Credit Limit', '$8,000']])}${tx(['Date of Transaction', 'Merchant Name or Transaction Description', '>$ Amount'], L.map(r => [usS(r.d), r.s, lend(r)]))}`, CARD); }

{ const dep = rows(`11-06|Direct Deposit LAKESIDE SCHOOLS|1540.2`), fee = rows(`11-30|ATM Fee Reimbursement|6.5`), wd = rows(`11-08|ATM Withdrawal 00231 with 3.25 surcharge|-103.25\n 11-20|ATM Withdrawal 00788 with 3.25 surcharge|-63.25`), L = [...dep, ...fee, ...wd], o = 890.1, c = r2(o + sum(L));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-checking-with-an-atm-fee-reimbursements-section', 1, L, `${h1('Investor Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning Balance', '$890.10'], ['Ending Balance', usd(c)]])}${h3('Deposits')}${T(dep)}${h3('ATM Fee Reimbursements')}${T(fee)}${h3('Withdrawals')}${T(wd)}`); }

{ const L = rows(`09-14|Online payment|150\n 10-14|Online payment|150\n 11-14|Debit card payment|150`), o = 1200, c = 750;
add('us-hospital-payment-plan-with-a-payments-made-table', 1, L, `${h1('Your Payment Plan')}${m('Statement date November 30, 2026')}${m('0% interest. Administered by Harbor Bank for St. Anne Medical Center.')}${kv([['Previous balance', '$1,200.00'], ['New balance', '$750.00'], ['Next installment on December 14, 2026', '$150.00']])}${h3('Payments made')}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, '$' + n2(r.v)]))}`, LOAN); }

{ const L = rows(`11-02|DEBIT CARD LOWES 0112|-88.4\n 11-05|MOBILE DEPOSIT|600\n 11-05|DEBIT CARD SHELL OIL|-41.75\n 11-18|ACH CAPITAL WATER DISTRICT|-52.06`), R = bank(712.9, L), av = [712.9 - 88.4, 712.9 - 88.4 + 100, 712.9 - 88.4 + 100 - 41.75 + 0, last(R)].map(r2);
add('us-checking-history-with-ledger-balance-and-available-balance-columns', 1, L, `${h1('Account History')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$712.90'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance', '>Available Balance'], R.map((r, i) => [us(r.d), r.s, out(r), inn(r), n2(r.b), n2(av[i])]))}`); }

{ const L = rows(`11-01|PAYROLL LOAD RIVERBEND FOODS|640\n 11-04|WINCO FOODS 77 BOISE ID|-52.18\n 11-09|ATM CASH WITHDRAWAL|-100\n 11-09|OUT-OF-NETWORK ATM FEE|-2.5\n 11-15|PAYROLL LOAD RIVERBEND FOODS|655.3\n 11-21|WINCO FOODS 77 BOISE ID REFUND|12.4`), o = 18.05, c = r2(o + sum(L));
add('us-payroll-visa-card-loads-and-purchases-signed-no-running-balance', 1, L, `${h1('Payroll Visa Prepaid Card')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$18.05'], ['Ending balance', usd(c)]])}${tx(['Date', 'Transaction', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}`); }

{ const L = rows(`11-04|AMAZON MKTPL*2K8 SEATTLE WA|-38.6\n 11-09|AMAZON MKTPL*2K8 SEATTLE WA|38.6\n 11-11|LYFT *RIDE SF CA|-19.45\n 11-20|DIGITAL ENTERTAINMENT CREDIT|7\n 11-25|MOBILE PAYMENT - THANK YOU|212.08\n 11-28|ANNUAL MEMBERSHIP FEE|-95`), o = 212.08, c = r2(o - sum(L));
const pay = L.filter(r => /PAYMENT/.test(r.s)), cr = L.filter(r => r.v > 0 && !/PAYMENT/.test(r.s)), ch = L.filter(r => /AMAZON|LYFT/.test(r.s) && r.v < 0), fe = L.filter(r => /FEE/.test(r.s)), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]));
add('us-charge-card-payments-credits-new-charges-fees-with-wash-refund', 1, [...pay, ...cr, ...ch, ...fe], `${h1('Gold Card')}${m('Closing Date 11/30/26')}${kv([['Previous Balance', '$212.08'], ['Payments/Credits', '-$257.68'], ['New Charges', '+$58.05'], ['Fees', '+$95.00'], ['New Balance', usd(c)], ['Payment Due Date', '12/25/26']])}${h3('Payments')}${T(pay)}${h3('Credits')}${T(cr)}${h3('New Charges')}${T(ch)}${h3('Fees')}${T(fe)}`, CARD); }

{ const L = rows(`2026-09-30|Interest Payment|3.1\n 2026-10-31|Interest Payment|3.22\n 2026-11-30|Interest Payment|3.13`), R = bank(9120.44, L);
add('us-high-yield-savings-interest-only-quarter', 1, L, `${h1('High Yield Savings')}${P('09/01/2026', '11/30/2026')}${kv([['Beginning Balance', '$9,120.44'], ['Ending Balance', usd(last(R))], ['Annual Percentage Yield Earned', '0.41%']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, '$' + n2(r.v), '$' + n2(r.b)]))}`); }

{ const L = rows(`11-03|Advance - equipment purchase|-5000\n 11-10|Payment|1250\n 11-30|Interest|-71.9`), R = owed(18400, L);
add('us-business-credit-line-advances-and-payments-columns-balance-owed', 1, L, `${h1('Business Line of Credit Statement')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning principal balance', '$18,400.00'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Advances', '>Payments', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, LOAN); }

{ const L = rows(`11-02|Square Inc Deposit|820.15\n 11-03|Gusto Tax 6402|-311.2\n 11-03|Gusto Net Pay 6403|-1204.88\n 11-12|Square Inc Deposit|1377.4\n 11-19|Wire Fee|-15\n 11-19|Outgoing Wire Hanover Supply|-900`), R = bank(4050.75, L), day = {}; R.forEach(r => (day[r.d] = r.b));
add('us-small-business-debits-first-then-credits-and-a-daily-balance-strip', 1, [...L.filter(r => r.v < 0), ...L.filter(r => r.v > 0)], `${h1('Business Basic Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance on 11/01/2026', '$4,050.75'], ['Total debits (4)', '$2,431.08'], ['Total credits (2)', '$2,197.55'], ['Ending balance on 11/30/2026', usd(last(R))]])}${h3('Debits')}${tx(['Posting Date', 'Description', '>Amount'], L.filter(r => r.v < 0).map(r => [usS(r.d), r.s, n2(r.v)]))}${h3('Credits')}${tx(['Posting Date', 'Description', '>Amount'], L.filter(r => r.v > 0).map(r => [usS(r.d), r.s, n2(r.v)]))}${h3('Daily balance summary')}${tx(['Date', '>Balance', 'Date', '>Balance'], [[usS('2026-11-02'), n2(day['2026-11-02']), usS('2026-11-12'), n2(day['2026-11-12'])], [usS('2026-11-03'), n2(day['2026-11-03']), usS('2026-11-19'), n2(day['2026-11-19'])]])}`); }

// ================================================================ United Kingdom
{ const L = rows(`2026-09-01|Rent|-512.4\n 2026-09-03|KHAN A HPP SEPT|690\n 2026-10-01|Rent|-510.88\n 2026-10-02|KHAN A HPP OCT|690\n 2026-11-01|Rent|-509.31\n 2026-11-03|KHAN A HPP NOV|690`), R = owed(118240.16, L);
add('uk-home-purchase-plan-rent-charged-and-payments-under-the-customers-own-reference', 1, L, `${h1('Home Purchase Plan')}${m('Statement of account 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£118,240.16'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount (£)', '>Balance (£)'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`, LOAN); }

{ const L = rows(`2026-11-02|Card payment SCREWFIX 0118|-46.99\n 2026-11-04|Client payment ELLIS & CO|1200\n 2026-11-06|HMRC VAT|-388.4\n 2026-11-11|Direct Debit XERO UK|-33.6\n 2026-11-11|Returned Direct Debit XERO UK|33.6\n 2026-11-24|HMRC VAT REPAYMENT|71.15`), R = bank(655.02, L);
add('uk-business-app-transaction-type-column-direct-debit-returned-same-day', 1, L, `${h1('Business account statement')}${m('1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '£655.02'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Transaction type', 'Details', '>Paid in (£)', '>Paid out (£)', '>Balance (£)'], R.map(r => [dMy(r.d), /^HMRC/.test(r.s) ? 'Bank transfer' : r.s.replace(/ [A-Z].*$/, ''), r.s.replace(/^(Card payment|Client payment|Direct Debit|Returned Direct Debit) /, ''), inn(r), out(r), n2(r.b)]))}`); }

{ const L = rows(`2026-04-06|Transfer in from another ISA provider|4000\n 2026-08-14|Withdrawal|-350\n 2027-04-05|Interest|141.27`).map(r => ({ ...r, d: r.d.replace('2027', '2026').replace('2026-04-05', '2026-10-05') })), R = bank(1000, L);
add('uk-cash-isa-one-signed-amount-column-with-a-running-balance', 1, L, `${h1('Instant Cash ISA')}${m('Statement 6 April 2026 to 5 October 2026')}${kv([['Balance at 6 April 2026', '£1,000.00'], ['Balance at 5 October 2026', gbp(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, gbp(r.v), gbp(r.b)]))}`, { just: /opening balance wasn't found/i }); }

{ const L = rows(`11-03|DIRECT DEBIT PAYMENT - THANK YOU|180.22\n 11-08|SAINSBURYS S/MKTS LEEDS|-54.1\n 11-15|INTEREST ON PURCHASES|-6.02\n 11-17|INTEREST REFUND GOODWILL|6.02\n 11-20|JOHN LEWIS AT HOME|-129\n 11-26|JOHN LEWIS AT HOME|129`), o = 180.22, c = r2(o - sum(L));
add('uk-credit-card-interest-charged-then-refunded-and-a-full-return', 1, L, `${h1('Your Platinum credit card')}${m('Statement date 30 November 2026')}${kv([['Balance from your last statement', '£180.22'], ['Your new balance', gbp(c)], ['Credit limit', '£4,000.00'], ['Minimum payment', '£5.00'], ['Payment due date', '22 December 2026']])}${tx(['Transaction date', 'Description', '>Amount (£)'], L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, CARD); }

{ const L = rows(`11-02|Monthly mortgage payment|812.55\n 11-02|Interest charged|-398.2\n 11-10|Transfer to linked current account|-500\n 11-24|Transfer from linked current account|250`), R = owed(96120, L);
add('uk-offset-mortgage-money-out-and-money-in-columns-balance-owed', 1, L, `${h1('Offset mortgage statement')}${m('1 November 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Money out', '>Money in', '>Balance'], [['01 Nov 2026', 'Balance brought forward', '', '', '96,120.00'], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov 2026', 'Balance carried forward', '', '', n2(last(R))]])}`, LOAN); }

{ const L = rows(`11-28|Tesco|-12.4\n 11-27|Amir Shah|35\n 11-25|TfL Travel|-8.1\n 11-25|Octopus Energy|-92.17\n 11-20|Acme Ltd|1820`), asc = [...L].reverse(); let b = -61.3; const bal = asc.map(r => (b = r2(b + r.v))).reverse();
add('uk-app-bank-newest-first-no-opening-balance-printed', 1, L, `${h1('Personal account')}${m('Transactions from 1 November 2026 to 30 November 2026')}${tx(['Date', 'Description', '>Amount (GBP)', '>Balance'], L.map((r, i) => [uk(r.d), r.s, sg(r.v), sg(bal[i])]))}`, { just: /Partly verified: 1 row can't be checked because the opening (and closing balances weren't|balance wasn't) found/, bal: [-61.3, r2(-61.3 + sum(L))] }); }

{ const L = rows(`11-02|CARD PAYMENT TO GREGGS 1182,4.60 GBP ON 01-11-2026|-4.6\n 11-02|FASTER PAYMENTS RECEIPT REF RENT SHARE FROM O BELL|325\n 11-05|DIRECT DEBIT PAYMENT TO THAMES WATER REF 9930021, MANDATE NO 0014|-37.5\n 11-09|CASH WITHDRAWAL AT NOTEMACHINE LTD, HIGH STREET, READING,50.00 GBP , ON 08-11-2026|-50\n 11-27|INTEREST PAID AFTER TAX 0.00 DEDUCTED|1.88`), R = bank(410.93, L), f = once(d => dM(d).replace(/^(\d+)/, x => +x + (['th', 'st', 'nd', 'rd'][+x % 10 > 3 || [11, 12, 13].includes(+x) ? 0 : +x % 10])));
add('uk-current-ordinal-dates-with-amounts-and-dates-inside-long-descriptions', 1, L, `${h1('123 Current Account')}${m('Your account summary for 1st Nov 2026 to 30th Nov 2026')}${kv([['Balance brought forward from 31st Oct Statement', '£410.93'], ['Total money in', '£326.88'], ['Total money out', '£92.10'], ['Your balance at close of business 30th Nov 2026', gbp(last(R))]])}${tx(['Date', 'Description', '>Money in', '>Money out', '>£ Balance'], [['', 'Balance brought forward from previous statement', '', '', '410.93'], ...R.map(r => [f(r.d).replace(' ', '&nbsp;'), r.s, inn(r), out(r), n2(r.b)])])}`); }

{ const L = rows(`11-03|BACS SMITHSON LTD INV 220|960\n 11-05|CHQ 100412|-275\n 11-12|DDR WORLDPAY FEES|-29.95\n 11-18|TFR 20-11-43 60221198|-1500\n 11-26|BGC BRANCH CREDIT|410`), R = bank(-840.2, L);
add('uk-business-overdrawn-most-of-the-month-balance-marked-D', 1, L, `${h1('Business Current Account')}${m('Statement 01/11/2026 to 30/11/2026')}${tx(['Date', 'Narrative', '>Debits', '>Credits', '>Balance'], [['01/11/2026', 'Opening Balance', '', '', '840.20 D'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' D' : '')]), ['30/11/2026', 'Closing Balance', '', '', n2(last(R)) + (last(R) < 0 ? ' D' : '')]])}`); }

// ================================================================ Canada
{ const L = rows(`11-04|PAYMENT RECEIVED - THANK YOU|402.18\n 11-06|LOBLAWS 1029 TORONTO ON|-88.12\n 11-09|PRESTO FARE TORONTO ON|-20\n 11-14|LOBLAWS 1029 TORONTO ON|-14.99\n 11-23|CDN TIRE STORE 0044 OAKVILLE ON|45.19`), o = 402.18, c = r2(o - sum(L));
add('ca-visa-numbered-transactions-with-payments-and-purchases-subtotals', 1, L, `${h1('Cash Back Visa Card')}${m('Statement period Nov. 1, 2026 - Nov. 30, 2026')}${kv([['Previous balance, Oct. 31, 2026', '$402.18'], ['New balance, Nov. 30, 2026', usd(c)], ['Minimum payment due', '$10.00'], ['Payment due date', 'Dec. 21, 2026'], ['Credit limit', '$5,000.00']])}${tx(['REF #', 'TRANS. DATE', 'POST DATE', 'DETAILS', '>AMOUNT($)'], L.map((r, i) => ['00' + (i + 1), Md(r.d), Md(r.d.replace(/\d\d$/, x => String(+x + 1).padStart(2, '0'))), r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}${m('SUB-TOTAL CREDITS $447.37 &nbsp; SUB-TOTAL DEBITS $123.11')}`, CARD); }

{ const L = rows(`11-02|Interac e-Transfer sent Daycare|-620\n 11-06|Payroll deposit CITY OF GUELPH|1930.25\n 11-16|Mortgage payment|-1105.6\n 11-20|Overdraft interest|-0.84\n 11-27|Mobile cheque deposit|140`), R = bank(-55.17, L), od = v => n2(v) + (v < 0 ? ' OD' : '');
add('ca-joint-chequing-overdrawn-OD-suffix-with-a-mortgage-payment', 1, L, `${h1('Joint Chequing Account')}${m('November 1, 2026 to November 30, 2026')}${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Nov 1', 'Opening balance', '', '', od(-55.17)], ...R.map(r => [Md(r.d), r.s, out(r), inn(r), od(r.b)]), ['Nov 30', 'Closing balance', '', '', od(last(R))]])}`); }

{ const L = rows(`11-05|Payment|300\n 11-09|Cheque 014|-1200\n 11-15|Interest|-23.41\n 11-22|Purchase HOME HARDWARE GUELPH|-88.9`), R = owed(4310.55, L);
add('ca-line-of-credit-access-cheque-and-purchases-lender-signed', 1, L, `${h1('Personal Line of Credit')}${m('Statement from Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', '$4,310.55'], ['New balance', usd(last(R))], ['Credit limit', '$15,000.00'], ['Minimum payment', '$60.00'], ['Payment due date', 'Dec 18, 2026']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [Md(r.d), r.s, lend(r), n2(r.b)]))}`, { loan: true, just: /lenders print signs|may be a loan|line of credit/i }); }

{ const L = rows(`11-01|Contribution|250\n 11-15|Contribution|250\n 11-30|Interest paid|4.77\n 11-30|Bonus interest|2.1`), R = bank(6240, L);
add('ca-tax-free-savings-account-contributions-and-bonus-interest', 1, L, `${h1('Tax-Free Savings Account')}${m('For the period November 1 to November 30, 2026')}${kv([['Opening balance', '$6,240.00'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [Md(r.d), r.s, usd(r.v), usd(r.b)]))}`); }

// ================================================================ Australia, New Zealand
{ const L = rows(`11-02|Visa Purchase 31Oct Bunnings 7710 Preston|-119\n 11-03|Tfr From S Nguyen Rent Nov|450\n 11-09|Visa Refund 07Nov Bunnings 7710 Preston|119\n 11-14|Eftpos Purchase Aldi Stores Coburg|-73.28\n 11-30|Monthly Account Fee|-5\n 11-30|Fee Waived|5`), o = 310.44, c = r2(o + sum(L));
add('au-everyday-signed-amounts-refund-and-waived-fee-no-running-balance', 1, L, `${h1('Everyday Account')}${m('BSB 063-111 &nbsp; Account 1022 3341')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$310.44'], ['Closing balance', usd(c)]])}${tx(['Date', 'Transaction details', '>Amount'], L.map(r => [dM(r.d), r.s, usd(r.v)]))}`); }

{ const L = rows(`11-03|Woolworths 3312 Fitzroy|-96.4\n 11-08|Netflix.com Melbourne|-18.99\n 11-12|BPAY Payment - Thank You|600\n 11-19|Booking.com Amsterdam EUR 120.00|-201.35\n 11-19|International Transaction Fee|-6.04\n 11-30|Interest Charged - Purchases|-9.12`), o = 744.2, c = r2(o - sum(L));
add('au-credit-card-additional-cardholder-headings-and-foreign-fee', 1, L, `${h1('Low Fee Mastercard')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$744.20'], ['Closing balance', usd(c)], ['Minimum payment due', '$25.00'], ['Due date', '24 December 2026'], ['Credit limit', '$6,000']])}${tx(['Date', 'Transaction', '>Amount (A$)'], [['', 'MS J TRAN 5353 XXXX XXXX 1020', ''], ...L.slice(0, 3).map(r => [dM(r.d), r.s, lend(r)]), ['', 'MR P TRAN 5353 XXXX XXXX 1038', ''], ...L.slice(3).map(r => [dM(r.d), r.s, lend(r)])])}`, CARD); }

{ const L = rows(`11-01|Interest charged|-1488.12\n 11-05|Repayment|1050\n 11-19|Repayment|1050\n 11-21|Redraw|-2000\n 11-28|Offset benefit adjustment|61.3`), R = owed(331200.4, L);
add('au-home-loan-with-redraw-debits-credits-DR-balance', 1, L, `${h1('Variable Rate Home Loan')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance'], [['1 Nov', 'Opening balance', '', '', '$331,200.40 DR'], ...R.map(r => [dM(r.d), r.s, out(r, v => '$' + n2(v)), inn(r, v => '$' + n2(v)), '$' + n2(r.b) + ' DR']), ['30 Nov', 'Closing balance', '', '', '$' + n2(last(R)) + ' DR']])}`, LOAN); }

{ const L = rows(`11-02|Salary Harbourview Clinic|2440.1\n 11-02|Transfer to Goal Saver|-500\n 11-12|Ampol Foodary Newtown|-62.3\n 11-16|Transfer from Goal Saver|200\n 11-25|Sydney Water|-141.85`), R = bank(88.2, L);
add('au-transaction-account-balance-CR-and-dollar-signs-transfers-to-own-saver', 1, L, `${h1('Smart Access')}${m('Statement 11 (Page 1 of 1)')}${m('Period 1 Nov 2026 - 30 Nov 2026')}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', '2026 OPENING BALANCE', '', '', '$88.20 CR'], ...R.map(r => [dM(r.d), r.s, out(r), r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b) + ' CR']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + n2(last(R)) + ' CR']])}<p class="m">Opening balance - Total debits + Total credits = Closing balance</p><p class="m">$88.20 CR &nbsp;&nbsp;&nbsp; $704.15 &nbsp;&nbsp;&nbsp; $2,640.10 &nbsp;&nbsp;&nbsp; ${'$' + n2(last(R))} CR</p>`); }

{ const L = rows(`11-10|Transfer in|1000\n 11-30|Credit interest|14.6\n 11-30|Withholding tax|-4.09`), R = bank(5000, L);
add('nz-on-call-savings-credit-interest-less-withholding-tax-single-amount', 1, L, `${h1('Notice Saver 32 Day')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$5,000.00'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`11-03|Countdown Ponsonby|-84.5\n 11-06|Online Payment Received|500\n 11-13|Air New Zealand|-389\n 11-20|Air New Zealand Credit|389\n 11-24|Mitre 10 Mega|-47.2`), o = 512.66, c = r2(o - sum(L));
add('nz-visa-debits-and-credits-columns-with-a-cancelled-flight', 1, L, `${h1('Airpoints Visa Platinum')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$512.66'], ['Closing balance', usd(c)], ['Minimum payment', '$20.00'], ['Payment due date', '23 Dec 2026']])}${tx(['Date', 'Details', '>Debits', '>Credits'], L.map(r => [dM(r.d), r.s, out(r), inn(r)]))}`, CARD); }

// ================================================================ Ireland
{ const L = rows(`11-02|POS DUNNES STORES 31OCT|-71.2\n 11-04|D/D ELECTRIC IRELAND|-143.66\n 11-04|CREDIT TRANSFER DEPT EMPLOYEE AFFAIRS|280\n 11-13|VDP-AMAZON EU 22.40 STG|-26.18\n 11-20|SALARY MERCY UNIV HOSPITAL|1690.5`), R = bank(350.1, L), f = once(dMy);
add('ie-current-EUR-in-front-of-every-amount-and-date-once', 1, L, `${h1('Personal Bank Account')}${m('Statement 1 Nov 2026 - 30 Nov 2026')}${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], [['01 Nov 2026', 'BALANCE FORWARD', '', '', 'EUR 350.10'], ...R.map(r => [f(r.d), r.s, out(r, v => 'EUR ' + n2(v)), inn(r, v => 'EUR ' + n2(v)), 'EUR ' + n2(r.b)])])}`); }

{ const L = rows(`11-01|GOVT STAMP DUTY|-30\n 11-04|SUPERVALU TALLAGHT|-66.14\n 11-09|DIRECT DEBIT - THANK YOU|244.81\n 11-17|RYANAIR DUBLIN|-118.5\n 11-22|IKEA DUBLIN REFUND|35`), o = 244.81, c = r2(o - sum(L));
add('ie-credit-card-stamp-duty-direct-debit-and-euro-minus-credits', 1, L, `${h1('Click Visa Card')}${m('Statement date 30 Nov 2026')}${kv([['Previous balance', '€244.81'], ['Payments and credits', '€279.81'], ['Purchases and charges', '€214.64'], ['New balance', eur(c)], ['Credit limit', '€3,000.00'], ['Minimum payment', '€15.00']])}${tx(['Trans Date', 'Post Date', 'Description', '>Amount'], L.map(r => [dM(r.d), dM(r.d), r.s, eur(-r.v)]))}`, CARD); }

// ================================================================ India
{ const L = rows(`11-02|UPI/630112233/ZOMATO/PAYTM|-412\n 11-05|NEFT CR-HDFC0000001-INFOSYS LTD-SALARY|84500\n 11-06|ACH D- BAJAJ FINANCE LTD-EMI|-6250\n 11-15|ATM CASH-SBIN0042-PUNE|-10000\n 11-30|CREDIT INTEREST CAPITALISED|391`), R = bank(12045.5, L);
add('in-savings-dates-with-slashes-around-the-month-name', 1, L, `${h1('Statement of Account')}${m('Savings Account No. XXXXXX4471 &nbsp; IFSC BKID0000012')}${m('Period: 01/Nov/2026 to 30/Nov/2026')}${kv([['Opening Balance', '12,045.50'], ['Closing Balance', lakh(last(R))]])}${tx(['Date', 'Particulars', 'Chq/Ref No', '>Withdrawal', '>Deposit', '>Balance'], R.map(r => [`${D(r.d).d}/${D(r.d).mon}/${D(r.d).y}`, r.s, '', out(r, lakh), inn(r, lakh), lakh(r.b)]))}`); }

{ const L = rows(`11-03|RTGS GUJARAT TILES PVT LTD|-340000\n 11-07|CASH DEPOSIT SELF|125000\n 11-10|NEFT KALINGA TRADERS|260500\n 11-30|INTEREST DEBITED FOR NOV-2026|-18244\n 11-30|GST ON SERVICE CHARGES|-90`), R = owed(812345, L);
add('in-cash-credit-against-property-balance-Dr-suffix-lakh-figures', 1, L, `${h1('Overdraft Against Property - Statement of Account')}${m('From 01-11-2026 To 30-11-2026')}${tx(['Txn Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01-11-2026', 'B/F', '', '', lakh(812345) + ' Dr'], ...R.map(r => [uk(r.d).replace(/\//g, '-'), r.s, out(r, lakh), inn(r, lakh), lakh(r.b) + ' Dr'])])}`, { loan: true, just: /./ }); }

{ const L = rows(`11-02|BBPS Payment received|18450\n 11-06|SWIGGY BANGALORE|-642\n 11-11|INDIAN OIL PUNE|-2500\n 11-11|FUEL SURCHARGE WAIVER|25\n 11-19|FLIPKART INTERNET BANGALORE|-7899\n 11-23|FLIPKART INTERNET BANGALORE|7899`), o = 18450, c = r2(o - sum(L));
add('in-credit-card-reward-points-column-before-the-amount', 1, L, `${h1('Regalia Credit Card Statement')}${m('Statement Date: 30/11/2026')}${kv([['Opening Balance', '18,450.00'], ['Total Dues', lakh(c)], ['Minimum Amount Due', '200.00'], ['Payment Due Date', '20/12/2026'], ['Credit Limit', '3,00,000']])}${tx(['Date', 'Transaction Description', '>Reward Points', '>Amount (in Rs.)'], L.map(r => [uk(r.d), r.s, r.v < 0 ? String(Math.floor(-r.v / 150) * 4) : '', lakh(r.v) + (r.v > 0 ? ' Cr' : '')]))}`, CARD); }

// ================================================================ South Africa
{ const L = rows(`11-02|POS Purchase Checkers Hyper Sandton|-1284.35\n 11-05|FNB App Payment From T Naidoo|2500\n 11-14|Debit Order Discovery Health|-3917\n 11-25|Magtape Credit Salary|24310.6\n 11-30|#Monthly Account Fee|-85`), R = bank(6120.4, L), z = v => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ').replace('.', ',');
add('za-savings-R-space-thousands-and-comma-cents-single-amount', 1, L, `${h1('Everyday Savings Account')}${m('Statement period: 1 November 2026 to 30 November 2026')}${kv([['Opening balance', 'R ' + z(6120.4)], ['Closing balance', 'R ' + z(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [`${D(r.d).y}/${D(r.d).m}/${D(r.d).d}`, r.s, (r.v < 0 ? '-R ' : 'R ') + z(Math.abs(r.v)), 'R ' + z(r.b)]))}`); }

{ const L = rows(`11-03|Point of Sale Purchase Woolworths Cavendish|-412.9\n 11-10|Magtape Credit Rent Unit 4|7800\n 11-10|Internet Pmt To Levy Body Corp|-1980\n 11-16|Debit Order Unpaid Insurance Co|655.2\n 11-16|Debit Order Insurance Co|-655.2\n 11-16|Unpaid Debit Order Fee|-60`), R = bank(2310.75, L);
add('za-cheque-Cr-marks-only-money-in-accrued-charges-column-after-balance', 1, L, `${h1('Gold Business Account')}${m('Statement Period : 1 November 2026 to 30 November 2026')}${kv([['Opening Balance', '2,310.75 Cr'], ['Closing Balance', n2(last(R)) + ' Cr']])}${tx(['Date', 'Description', '>Amount', '>Balance', '>Accrued Bank Charges'], R.map((r, i) => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'Cr' : ''), n2(r.b) + 'Cr', i === 0 || i === 2 ? '4.50' : '']))}`); }

// ================================================================ Singapore
{ const L = rows(`11-02|FAST Payment OTHR PayNow Transfer To TAN WEI|-85\n 11-04|GIRO AIA SINGAPORE|-214.3\n 11-06|GIRO RETURNED AIA SINGAPORE|214.3\n 11-10|SALARY KEPPEL LTD|4120\n 11-28|DEBIT PURCHASE NTUC FP-JURONG|-58.65`), R = bank(990.4, L);
add('sg-savings-balance-and-available-balance-both-equal-after-each-row', 1, L, `${h1('Everyday Global Account')}${m('Period: 01 Nov 2026 to 30 Nov 2026')}${tx(['Trans Date', 'Value Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['', '', 'BALANCE B/F', '', '', '990.40'], ...R.map(r => [dM(r.d).toUpperCase(), dM(r.d).toUpperCase(), r.s, out(r), inn(r), n2(r.b)]), ['', '', 'BALANCE C/F', '', '', n2(last(R))], ['', '', 'Total', n2(r2(85 + 214.3 + 58.65)), n2(4334.3), '']])}`); }

{ const L = rows(`11-03|CASHLINE TRANSFER TO SAVINGS 0123|-2000\n 11-12|PAYMENT VIA FAST|600\n 11-25|INTEREST|-31.18\n 11-25|LATE CHARGE|-120\n 11-27|LATE CHARGE WAIVER|120`), o = 1500, c = r2(o - sum(L));
add('sg-cashline-credit-account-late-charge-waived-CR-suffix', 1, L, `${h1('Cashline Account Statement')}${m('Statement Date 30 NOV 2026')}${kv([['Previous balance', '1,500.00'], ['Total amount owing', n2(c)], ['Credit limit', '12,000.00'], ['Minimum payment', '87.00'], ['Payment due date', '20 DEC 2026']])}${tx(['Date', 'Description', '>Amount (S$)'], L.map(r => [dM(r.d).toUpperCase(), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, { loan: true, card: true, just: /line of credit|may be a loan/i }); }

// ================================================================ Euro area
{ const L = rows(`11-02|REWE Markt Berlin|-34.18\n 11-03|Gehalt Oktober Muster GmbH|2310\n 11-04|Miete November|-840\n 11-17|Rueckzahlung Finanzamt|129.4\n 11-28|Kontofuehrung|-6.9`), R = bank(1201.77, L);
add('eu-germany-dates-day-and-month-with-a-dot-after-each-comma-amounts', 1, L, `${h1('Statement of account 11/2026')}${m('IBAN DE12 5001 0517 0648 4898 90')}${m('Period 01.11.2026 - 30.11.2026')}${kv([['Previous balance on 31.10.2026', comma(1201.77) + ' EUR'], ['New balance on 30.11.2026', comma(last(R)) + ' EUR']])}${tx(['Date', 'Value', 'Description', '>Amount EUR'], L.map(r => [`${D(r.d).d}.${D(r.d).m}.`, `${D(r.d).d}.${D(r.d).m}.`, r.s, comma(r.v) + (r.v < 0 ? '-' : '+')]))}`); }

{ const A = rows(`11-03|Card payment Lidl Vilnius|-22.4\n 11-08|Exchanged to GBP|-100\n 11-19|Payment from Jonas K|60`), B = rows(`11-08|Exchanged from EUR|86.4\n 11-21|Card payment Pret London|-7.85`), RA = bank(310, A), RB = bank(12.05, B);
const T = (R, f) => tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [Md(r.d) + ', 2026', r.s, out(r, f), inn(r, f), f(r.b)]));
add('eu-app-account-euro-and-pound-tables-with-a-balance-summary-each', 1, [...A, ...B], `${h1('EUR Statement')}${m('Generated on Dec 1, 2026')}${h3('Balance summary')}${tx(['Product', '>Opening balance', '>Money out', '>Money in', '>Closing balance'], [['Account (Current Account)', '€310.00', '€122.40', '€60.00', eur(last(RA))]])}${h3('Account transactions from November 1, 2026 to November 30, 2026')}${T(RA, eur)}${PB}${h1('GBP Statement')}${h3('Balance summary')}${tx(['Product', '>Opening balance', '>Money out', '>Money in', '>Closing balance'], [['Account (Current Account)', '£12.05', '£7.85', '£86.40', gbp(last(RB))]])}${h3('Account transactions from November 1, 2026 to November 30, 2026')}${T(RB, gbp)}`, { just: /more than one account|accounts in|doesn't match the running balance|merged/i }); }

{ const L = rows(`11-05|MERCADONA VALENCIA|-61.3\n 11-09|RENFE VIAJEROS MADRID|-48.9\n 11-18|ZARA VALENCIA RETURN|25.95\n 11-30|MONTHLY SETTLEMENT TO CURRENT ACCOUNT|84.25`);
add('eu-spain-debit-settled-card-net-zero-month-with-a-return', 1, L, `${h1('Classic Credit Card')}${m('Statement period 01/11/2026 - 30/11/2026')}${kv([['Credit limit', '1.800,00 €'], ['Total amount due', '84,25 €'], ['Payment due date', '05/12/2026']])}${tx(['Date', 'Merchant', '>Amount'], L.map(r => [uk(r.d), r.s, (r.v > 0 ? '-' : '') + comma(r.v) + ' €']))}`, { ...CARD, just: /cancels out|Not verified/i }); }

{ const L = rows(`11-02|HSBC ATM VALLETTA|-60\n 11-06|SEPA CREDIT TRANSFER BLUE LAGOON LTD|1345.2\n 11-12|CARD PURCHASE GREENS SUPERMARKET|-57.83\n 11-24|STANDING ORDER RENT BORG|-650`), o = 402.7, c = r2(o + sum(L));
add('eu-malta-current-amounts-with-EUR-in-front-signed-no-running-balance', 1, L, `${h1('Current Account Statement')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', 'EUR 402.70'], ['Closing balance', 'EUR ' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [uk(r.d), r.s, 'EUR ' + sg(r.v)]))}`); }

// ================================================================ harder edges
{ const L = rows(`11-04|Purchase of goods INV 8812|-640\n 11-11|Purchase of goods INV 8840|-215.5\n 11-14|Credit note 0091|80\n 11-28|BACS HARRIS BUILDERS|500`), R = owed(1310, L);
add('edge-trade-current-account-invoices-credit-note-and-payment', 0, L, `${h1('Trade Current Account')}${m('Statement 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£1,310.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s.replace('Purchase of goods INV', 'Invoice'), lend(r), n2(r.b)]))}`, { loan: true, just: /./ }); }

{ const L = rows(`11-29|Bistro Nord|-31\n 11-29|Metro ticket|-2.4\n 11-27|Refund Bistro Nord|31\n 11-27|Bistro Nord|-31\n 11-20|Top-up from card|100`), asc = [...L].reverse(); let b = 40; const bal = asc.map(r => (b = r2(b + r.v))).reverse(), f = once(dMy);
add('edge-newest-first-date-once-with-balance-only-on-the-top-row-of-each-day', 0, L, `${h1('Personal account')}${m('1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '€40.00'], ['Closing balance', eur(bal[0])]])}${tx(['Date', 'Description', '>Amount', '>Balance'], L.map((r, i) => { const d = f(r.d); return [d, r.s, eur(r.v), d ? eur(bal[i]) : '']; }))}`); }

{ const L = rows(`11-03|Cash sales|480\n 11-03|Credits|100\n 11-03|Payments|-60\n 11-03|Other debits|-40\n 11-10|Office rent|-300`), o = 200, c = r2(o + sum(L)), f = once(usS);
add('edge-date-once-rows-named-credits-payments-and-other-debits-that-cancel', 0, L, `${h1('Club Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$200.00'], ['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits'], L.map(r => [f(r.d), r.s, out(r), inn(r)]))}`); }

{ const inR = rows(`11-05|Priya N|120\n 11-19|Marcus T|45`), outR = rows(`11-09|Priya N|-45\n 11-21|Dana W|-120`), L = [...inR, ...outR];
add('edge-payment-app-money-received-and-money-sent-sections-that-cancel', 0, L, `${h1('Payment App Statement')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$60.00'], ['Ending balance', '$60.00']])}${h3('Sent')}${tx(['Date', 'Name', 'Details', '>Amount'], outR.map(r => [us(r.d), r.s, 'Lunch', '$' + n2(r.v)]))}${h3('Received')}${tx(['Date', 'Name', 'Details', '>Amount'], inR.map(r => [us(r.d), r.s, 'Lunch', '$' + n2(r.v)]))}`); cases.at(-1).expect = [...outR, ...inR]; }

{ const A = rows(`10-05|Payroll|900\n 10-20|Rent|-750`), B = rows(`11-05|Payroll|900\n 11-20|Rent|-900`), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, sg(r.v)])), pg = (a, b, o, c, L) => `${h1('Student Checking')}${P(a, b)}${kv([['Beginning balance', usd(o)], ['Ending balance', usd(c)]])}${T(L)}`;
add('edge-two-monthly-statements-merged-second-month-ends-where-it-began', 0, [...A, ...B], pg('10/01/2026', '10/31/2026', 50, 200, A) + PB + pg('11/01/2026', '11/30/2026', 200, 200, B)); }

{ const L = rows(`11-03|=HYPERLINK("http://evil.test";"Click")|-10\n 11-04|&lt;img src=x onerror=alert(1)&gt; CAFE|-4.5\n 11-05|@SUM(1+1)*cmd|' /C calc'!A0|25`.replace("*cmd|' /C calc'!A0", '*cmd')), R = bank(100, L);
add('edge-hostile-markup-and-formula-payees', 0, L, `${h1('Everyday Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$100.00'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`11-02|Coffee Collective|-9.8\n 11-02|Hotel Skt Petri|-412\n 11-06|Hotel Skt Petri|-412\n 11-08|Hotel Skt Petri reversal|412\n 11-15|Salary|2600`), R = bank(777.7, L);
add('edge-same-hotel-charged-twice-then-reversed-each-row-boxed-over-three-lines', 0, L, `${h1('Checking Account')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$777.70'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map((r, i) => [us(r.d), `Ref 88${i}21${br}${r.s}${br}Copenhagen DK 1.00 USD = 6.85 DKK`, usd(r.v), usd(r.b)]))}`); }

{ const mk = L => { const pg = []; for (let i = 0; i < L.length; i += 30) pg.push(L.slice(i, i + 30)); return pg; }; const L = Array.from({ length: 84 }, (_, i) => ({ d: `2026-11-${String(1 + Math.floor(i / 3)).padStart(2, '0')}`, s: ['Bus fare', 'Corner Shop', 'Bus fare'][i % 3], v: i % 21 === 20 ? 150 : [-2.1, -7.35, -2.1][i % 3] })), R = bank(300, L);
add('edge-84-rows-of-repeated-small-purchases-over-three-pages', 0, L, `${h1('Everyday Account')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£300.00'], ['Closing balance', gbp(last(R))]])}${mk(R).map((p, i) => tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], p.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)])) + m(`Page ${i + 1} of 3`)).join(PB)}`); }

// ================================================================ follow-ups to what the first run showed: the same faults in plainer layouts, and controls
{ const pay = rows(`11-05|Online payment|310\n 11-19|Online payment|310`), int = rows(`11-30|Interest for November|-41.18`), o = 7420.5, c = r2(o - sum([...pay, ...int])), T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, '$' + n2(r.v)]));
const body = (title, sec) => `${h1(title)}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$7,420.50'], ['New balance', usd(c)], ['Next amount', '$310.00']])}${h3(sec)}${T(pay)}${h3('Interest charged')}${T(int)}`;
add('us-lender-loan-activity-with-payments-made-and-interest-charged-tables', 1, [...pay, ...int], body('Your Loan Activity', 'Payments made'), LOAN);
add('ctl-us-same-loan-titled-personal-loan-statement', 1, [...pay, ...int], body('Personal Loan Statement', 'Payments made'), LOAN); }
{ const L = rows(`09-14|Online payment|150\n 10-14|Online payment|150\n 11-14|Debit card payment|150`);
add('ctl-us-hospital-plan-titled-payment-plan-statement', 1, L, `${h1('Payment Plan Statement')}${m('Statement date November 30, 2026')}${m('0% interest. Administered by Harbor Bank for St. Anne Medical Center.')}${kv([['Previous balance', '$1,200.00'], ['New balance', '$750.00'], ['Next installment on December 14, 2026', '$150.00']])}${h3('Payments made')}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, '$' + n2(r.v)]))}`, LOAN); }
{ const mk = (title, ref) => { const L = rows(['09', '10', '11'].map((mo, i) => `2026-${mo}-01|Rent|${[-512.4, -510.88, -509.31][i]}\n2026-${mo}-03|${ref(['SEPT', 'OCT', 'NOV'][i])}|690`).join('\n')), R = owed(118240.16, L); return [L, `${h1(title)}${m('Statement of account 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£118,240.16'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount (£)', '>Balance (£)'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`]; };
add('ctl-uk-home-purchase-plan-same-reference-every-month', 1, ...mk('Home Purchase Plan', () => 'KHAN A HPP'), LOAN);
add('ctl-uk-mortgage-title-with-the-customers-own-monthly-references', 1, ...mk('Mortgage statement', x => 'KHAN A HOUSE ' + x), LOAN); }
{ const L = rows(`2026-09-30|Interest Paid|3.1\n 2026-10-31|Interest Paid|3.22\n 2026-11-30|Interest Paid|3.13`), R = bank(9120.44, L);
add('ctl-us-high-yield-savings-worded-interest-paid', 1, L, `${h1('High Yield Savings')}${P('09/01/2026', '11/30/2026')}${kv([['Beginning Balance', '$9,120.44'], ['Ending Balance', usd(last(R))], ['Annual Percentage Yield Earned', '0.41%']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, '$' + n2(r.v), '$' + n2(r.b)]))}`); }


const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert55: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
