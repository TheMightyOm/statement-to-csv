// cert63 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
// Expected rows are the account holder's side (money in positive, money out negative), written before the tool was run.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => { if (cases.some(c => c.name === name)) throw new Error('duplicate ' + name); cases.push({ name, real, expect: L, html: doc(html), o }); };
const r2 = v => Math.round(v * 100) / 100;
// 'MM-DD|description|holder-signed amount' in printed order
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: d.length > 5 ? d : '2026-' + d, s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };   // money held
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };   // money owed
const sum = L => r2(L.reduce((a, r) => a + r.v, 0)), last = R => R[R.length - 1].b;
const ins = L => sum(L.filter(r => r.v > 0)), outs = L => r2(-sum(L.filter(r => r.v < 0)));
const pos = L => L.filter(r => r.v > 0), neg = L => L.filter(r => r.v < 0);
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, uk2 = d => `${D(d).d}/${D(d).m}/${D(d).y.slice(2)}`, dot = d => `${D(d).d}.${D(d).m}.${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, dash = d => `${D(d).d}-${D(d).mon}-${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`, Mdy = d => `${Md(d)}, ${D(d).y}`;
const out = (r, f = n2) => (r.v < 0 ? f(-r.v) : ''), inn = (r, f = n2) => (r.v > 0 ? f(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>', css = s => `<style>${s}</style>`;
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const usd = v => (v < 0 ? '-$' : '$') + n2(v), gbp = v => (v < 0 ? '-£' : '£') + n2(v), eur = v => (v < 0 ? '-€' : '€') + n2(v);
const dr = v => n2(v) + (v < 0 ? ' DR' : ' CR');
const CARD = { card: true };
const LOAN = { loan: true, just: /lenders print signs|may be a loan|loan or mortgage/i };          // a lender-signed debt deserves the lender-signs note
const NOV = m('Statement period 1 November 2026 to 30 November 2026'), NOVus = m('Statement period 11/01/2026 to 11/30/2026');

const inr = v => (v < 0 ? '-₹' : '₹') + lakh(v), rand = v => (v < 0 ? '-R ' : 'R ') + n2(v).replace(/,/g, ' ');
const minusAfter = v => n2(v) + (v < 0 ? '-' : '');
const usL = d => Mdy(d), NOVl = m('November 1, 2026 through November 30, 2026');

// ================================================================ United States
{ const A = rows(`11-02|Direct Deposit Medina Logistics|2140.55\n11-16|Direct Deposit Medina Logistics|2140.55\n11-19|Provisional Credit Claim 88120417|212.4`), C = rows(`11-04|2207|-950\n11-12|2208|-60\n11-23|2210|-118.75`), E = rows(`11-06|Card Purchase Safeway 1180|-96.31\n11-18|Card Purchase Luxstay Tickets|-212.4\n11-27|Provisional Credit Reversal Claim 88120417|-212.4`), L = [...A, ...C, ...E];
let b = 1310.2; const days = [...new Set(L.map(r => r.d))].sort().map(d => [usS(d), usd(b = r2(b + sum(L.filter(r => r.d === d))))]);
add('us-checking-claim-credit-taken-back-with-checks-paid-list-and-a-daily-ending-balance-table', 1, L.map(r => /^\d+$/.test(r.s) ? { ...r, s: '' } : r), `${h1('Total Checking')}${NOVl}${h3('CHECKING SUMMARY')}${kv([['Beginning Balance', '$1,310.20'], ['Deposits and Additions', n2(sum(A))], ['Checks Paid', sg(sum(C))], ['ATM & Debit Card Withdrawals', sg(sum(E))], ['Ending Balance', usd(r2(1310.2 + sum(L)))]])}${h3('DEPOSITS AND ADDITIONS')}${tx(['DATE', 'DESCRIPTION', '>AMOUNT'], [...A.map(r => [usS(r.d), r.s, n2(r.v)]), ['Total Deposits and Additions', '', usd(sum(A))]])}${h3('CHECKS PAID')}${tx(['CHECK NO.', 'DATE PAID', '>AMOUNT'], [...C.map((r, i) => [r.s + (i === 2 ? ' *' : ''), usS(r.d), usd(-r.v)]), ['Total Checks Paid', '', usd(outs(C))]])}${m('* All of your recent checks may not be on this statement, either because they have not cleared yet or they were listed on an earlier statement.')}${h3('ATM & DEBIT CARD WITHDRAWALS')}${tx(['DATE', 'DESCRIPTION', '>AMOUNT'], [...E.map(r => [usS(r.d), r.s, usd(-r.v)]), ['Total ATM & Debit Card Withdrawals', '', usd(outs(E))]])}${h3('DAILY ENDING BALANCE')}${tx(['DATE', '>AMOUNT'], days)}`); }

{ const L = rows(`11-10|ALASKA AIR 0272214 SEATAC WA|-250\n11-13|TRAVEL CREDIT $300/YEAR|250`);
add('us-travel-card-with-only-one-flight-and-the-yearly-travel-credit-balances-both-zero', 1, [L[1], L[0]], `${h1('Sapphire Card Statement')}${m('Opening/Closing Date 11/01/26 - 11/30/26 &nbsp; Account number XXXX XXXX XXXX 5108')}${kv([['Previous Balance', '$0.00'], ['Payment, Credits', '-$250.00'], ['Purchases', '+$250.00'], ['New Balance', '$0.00'], ['Credit Access Line', '$18,000.00'], ['Minimum Payment Due', '$0.00']])}${h3('ACCOUNT ACTIVITY')}${tx(['Date of Transaction', 'Merchant Name or Transaction Description', '>$ Amount'], [['', 'PAYMENTS AND OTHER CREDITS', ''], [usS('2026-11-13'), L[1].s, '-250.00'], ['', 'PURCHASES', ''], [usS('2026-11-10'), L[0].s, '250.00']])}`, CARD); }

{ const L = rows(`11-02|Advance to Checking 7719|-300\n11-09|Payment from Checking 7719|75\n11-16|Advance to Checking 7719|-120.5\n11-23|Payment from Checking 7719|75\n11-30|Finance Charge|-9.86`), c = r2(410.22 - sum(L));
add('us-overdraft-reserve-account-billing-statement-signed-by-the-bank-advances-to-the-holders-checking', 1, L, `${h1('Ready Reserve Account')}${NOVl}${kv([['Previous Balance', '$410.22'], ['Advances', '$420.50'], ['Payments', '$150.00'], ['FINANCE CHARGE', '$9.86'], ['New Balance', usd(c)], ['Credit Limit', '$2,000.00'], ['Payment Due Date', 'December 25, 2026']])}${tx(['Date', 'Transaction Description', '>Amount'], L.map(r => [usS(r.d), r.s, usd(-r.v)]))}`, LOAN); }

{ const L = rows(`11-03|ACH Out Transfer to External Checking x4410|-2500\n11-05|ACH In Transfer from External Checking x4410 returned R01|-1000\n11-05|ACH In Transfer from External Checking x4410|1000\n11-19|Mobile Check Deposit|385.6\n11-30|Interest Paid 4.10% APY|51.27`), R = bank(16220.9, L);
add('us-online-savings-transfer-in-sent-back-unfunded-the-same-day-plus-and-minus-running', 1, L, `${h1('Online Savings Account')}${NOVl}${tx(['Date', 'Description', '>Amount', '>Balance'], [[usL('2026-11-01'), 'Starting Balance', '', '$16,220.90'], ...R.map(r => [usL(r.d), r.s, (r.v < 0 ? '-$' : '+$') + n2(r.v), '$' + n2(r.b)]), [usL('2026-11-30'), 'Ending Balance', '', usd(last(R))]])}${m('Annual Percentage Yield Earned 4.10%')}`); }

{ const P = rows(`11-15|Payment - Thank You|1480.33`), J = rows(`11-03|Staples 0114|-66.2\n11-09|Shell Oil 5721|-48.9\n11-20|Staples 0114|66.2`), K = rows(`11-06|Marriott Columbus|-412.18\n11-24|Grainger 881|-95.04`), L = [...P, ...J, ...K], c = r2(1480.33 - sum(L));
const S = (t, R) => h3(t) + tx(['Post Date', 'Trans Date', 'Transaction', '>Amount'], R.map(r => [usS(r.d), usS(r.d), r.s, (r.v > 0 ? '-' : '') + usd(Math.abs(r.v))]));
add('us-business-card-payment-to-the-company-account-then-one-table-per-named-cardholder', 1, L, `${h1('Business Platinum Card')}${m('Fenwick Supply Co &nbsp; Statement closing date 11/28/2026 &nbsp; Billing cycle 10/29/2026 - 11/28/2026')}${kv([['Previous Balance', '$1,480.33'], ['Payments and Credits', '-$1,546.53'], ['Purchases', '$622.32'], ['New Balance', usd(c)], ['Minimum Payment Due', '$35.00'], ['Credit Limit', '$25,000.00']])}${S('Company Account Activity - Account ending 0019', P)}${S('JUAN PALOMO - Card ending 4471', J)}${S('KATE ODUYA - Card ending 9920', K)}`, CARD); }

{ const L = rows(`11-02|Allowance from Mom|40\n11-04|Chore reward: lawn|12\n11-07|Taco Cabana|-9.85\n11-13|Roblox.com|-20\n11-15|Roblox.com refund|20\n11-21|Moved to savings goal Bike|-15\n11-28|Parent paid interest|0.35`), R = bank(23.6, L);
add('us-teen-debit-account-with-chores-savings-goal-and-an-interest-of-cents-newest-first', 1, [...L].reverse(), `${h1('Teen Account Statement')}${m('Card holder: Ivy R &nbsp; Nov 1 - Nov 30, 2026')}${kv([['Starting balance', '$23.60'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Activity', '>Amount', '>Balance'], [...R].reverse().map(r => [Mdy(r.d), r.s, (r.v < 0 ? '-$' : '$') + n2(r.v), '$' + n2(r.b)]))}`); }

{ const L = rows(`11-05|Payment|286.4\n11-05|Interest|-71.08\n11-20|Loan proceeds, top-up|-1500\n11-20|Origination fee|-45\n11-30|Payment|286.4`), R = owed(6402.77, L);
add('us-online-lender-personal-loan-top-up-with-an-origination-fee-remaining-balance-column', 1, L, `${h1('Account Statement')}${m('Personal loan ending 5512 &nbsp; Nov 1, 2026 - Nov 30, 2026')}${kv([['Beginning balance', '$6,402.77'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Remaining balance'], R.map(r => [us(r.d), r.s, usd(-r.v), usd(r.b)]))}`, LOAN); }

{ const L = rows(`11-02|Opening deposit - transfer from checking 1102|500\n11-12|Contribution for 2026|300\n11-16|Excess contribution removed|-300\n11-30|Dividend|0.92`), R = bank(0, L);
add('us-credit-union-roth-ira-share-excess-contribution-removed-dividend-of-cents', 1, L, `${h1('Member Statement')}${m('Roth IRA Share 0008 &nbsp; 11/01/2026 to 11/30/2026')}${tx(['Post Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['11/01/2026', 'Beginning Balance', '', '', '0.00'], ...R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]), ['11/30/2026', 'Ending Balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Rent - Unit 2B Castellano|1450\n11-04|Rent - Unit 3A Whitfield|1525\n11-06|Security deposit received - Unit 1C Osei|1300\n11-09|Security deposit refund - Unit 1C Baptiste|-1300\n11-13|Brightline Plumbing|-385\n11-25|Owner draw|-2000`), c = r2(4012.18 + sum(L));
add('us-property-manager-operating-account-equal-security-deposits-in-and-out-single-signed-column', 1, L, `${h1('Business Checking')}${m('Harbor Row Properties LLC')}${NOVus}${kv([['Beginning balance', '$4,012.18'], ['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}`); }

{ const L = rows(`11-04|Interest Charge|-0.98\n11-08|RETURNED PAYMENT|-140\n11-08|RETURNED PAYMENT FEE|-29\n11-06|AUTOPAY PAYMENT|140\n11-15|PAYMENT RECEIVED|180\n11-18|CVS/PHARMACY #4410|-23.17`), c = r2(231.09 - sum(L));
add('us-card-unsigned-amounts-with-a-CR-column-returned-payment-and-fee-then-paid-again', 1, L, `${h1('Everyday Visa')}${m('Statement Date 11/28/2026 &nbsp; Card ending 3307')}${kv([['Previous Balance', '$231.09'], ['Payments', '$320.00 CR'], ['New Balance', usd(c)], ['Minimum Payment', '$35.00'], ['Payment Due Date', '12/23/2026']])}${tx(['Tran', 'Post', 'Description', '>Amount', ''], L.map(r => [usS(r.d), usS(r.d), r.s, n2(r.v), r.v > 0 ? 'CR' : '']))}`, CARD); }

// ================================================================ United Kingdom
{ const L = rows(`11-02|DD|EE LIMITED|-31.5\n11-02|VIS|SAINSBURYS S/MKTS KETTERING|-54.17\n11-05|CR|CHEQUE PAID IN AT BRANCH|240\n11-10|DR|UNPAID CHEQUE CHARGED BACK REFER TO DRAWER|-240\n11-10|)))|GREGGS PLC KETTERING|-4.85\n11-17|BP|A PATEL WINDOW CLEANER|-18\n11-27|CR|NORTHANTS COUNCIL SALARY|1688.3`.replace(/^(\S+?)\|([^|]+)\|/gm, '$1|$2 ')), R = bank(-120.44, L), o = once(dMy);
add('uk-high-street-current-type-code-column-cheque-charged-back-balance-D-at-day-end-over-two-pages', 1, L, `${h1('Your Bank Account details')}${m('Account Name Mrs L Harding &nbsp; Sortcode 40-26-11 &nbsp; Account Number 71820044')}${NOV}${kv([['Opening Balance', '120.44 D'], ['Payments In', n2(ins(L))], ['Payments Out', n2(outs(L))], ['Closing Balance', n2(last(R))]])}${[R.slice(0, 4), R.slice(4)].map((P, p) => tx(['Date', 'Payment type and details', '', '>Paid out', '>Paid in', '>Balance'], [[p ? '10 Nov 2026' : '01 Nov 2026', '', 'BALANCE BROUGHT FORWARD', '', '', n2(p ? R[3].b : -120.44) + ((p ? R[3].b : -1) < 0 ? ' D' : '')], ...P.map((r, i) => { const [k, ...d] = r.s.split(' '); return [o(r.d), k, d.join(' '), out(r), inn(r), P[i + 1]?.d === r.d ? '' : n2(r.b) + (r.b < 0 ? ' D' : '')]; }), ['', '', 'BALANCE CARRIED FORWARD', '', '', n2(P[P.length - 1].b) + (P[P.length - 1].b < 0 ? ' D' : '')]])).join(PB)}`); }

{ const L = rows(`11-14|Interest paid on maturity|412.5\n11-14|Maturity proceeds from bond 0071|10000\n11-14|Reinvested in 2 Year Fixed Rate Bond 0112|-10000\n11-20|Transfer to A Quill current account|-412.5`);
add('uk-savings-maturity-account-bond-proceeds-reinvested-and-interest-moved-on-nil-to-nil', 1, L, `${h1('Maturity Account Statement')}${m('Account holder Mr A Quill')}${NOV}${kv([['Opening balance', '£0.00'], ['Closing balance', '£0.00']])}${tx(['Date', 'Description', '>Money in (£)', '>Money out (£)'], L.map(r => [dMy(r.d), r.s, inn(r), out(r)]))}`); }

{ const A = rows(`11-09|DIRECT DEBIT PAYMENT - THANK YOU|618.4`), B = rows(`11-03|WAITROSE BRISTOL|-82.15\n11-11|GWR BRISTOL TEMPLE MEADS|-46.7\n11-13|GWR BRISTOL TEMPLE MEADS|46.7`), C = rows(`11-05|JOHN LEWIS ONLINE|-139\n11-19|BOOTS CRIBBS CAUSEWAY|-22.35`), L = [...A, ...B, ...C], c = r2(618.4 - sum(L));
const T = R => R.map(r => [Md(r.d), Md(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]);
add('uk-card-with-an-additional-cardholder-and-a-total-line-of-new-spend-for-each-name', 1, L, `${h1('Statement of Account')}${m('Prepared for MISS E GALE &nbsp; Membership Number xxxx-xxxxxx-71004 &nbsp; Date 28 November 2026')}${kv([['Previous Balance £', '618.40'], ['New Transactions £', '290.20'], ['New Credits £', '665.10'], ['Closing Balance £', n2(c)], ['Minimum Payment Due £', '25.00'], ['Credit Limit £', '7,500.00']])}${tx(['Transaction Date', 'Process Date', 'Transaction Details', '>Amount £'], [...T(A), ['', '', 'New transactions for MISS E GALE', ''], ...T(B), ['', '', 'Total of new transactions for MISS E GALE', n2(outs(B) - ins(B))], ['', '', 'New transactions for MR R GALE', ''], ...T(C), ['', '', 'Total of new transactions for MR R GALE', n2(outs(C))]])}`, CARD); }

{ const L = rows(`11-02|Sale proceeds Unit 9 lease|3200\n11-06|Bacs multiple payment 14 items wages|-6120.44\n11-09|Returned Bacs credit T Osborne account closed|418.2\n11-10|T Osborne wages resent|-418.2\n11-16|HMRC PAYE/NIC 120PX00441|-1804.12\n11-23|Card sales Worldpay|5902.36\n11-30|Account maintenance and transactions charge|-14.85`), R = bank(8120, L);
add('uk-business-account-bulk-wages-with-one-returned-credit-resent-paid-in-column-before-paid-out', 1, L, `${h1('Business Current Account')}${m('Merle Bakery Ltd')}${NOV}${tx(['Date', 'Description', '>Paid In', '>Paid Out', '>Balance'], [['1 Nov', 'Start balance', '', '', '8,120.00'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon}`, r.s, inn(r), out(r), n2(r.b)]), ['30 Nov', 'End balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Tesco Stores 6021|-31.2\n11-06|Arranged overdraft interest|-6.14\n11-11|Lena Fox|-45\n11-12|Lena Fox|45\n11-20|Universal Credit DWP|392.44\n11-25|Scottish Power|-88`), R = bank(-310.6, L);
add('uk-current-account-overdrawn-all-month-friend-paid-and-paid-back-balance-column-marked-OD', 1, L, `${h1('Classic Account')}${NOV}${tx(['Date', 'Description', 'Type', '>In (£)', '>Out (£)', '>Balance (£)'], [['01 Nov 26', 'STATEMENT OPENING BALANCE', '', '', '', '310.60 OD'], ...R.map((r, i) => [dM(r.d) + ' 26', r.s, ['DEB', 'PAY', 'FPO', 'FPI', 'BGC', 'DD'][i], inn(r), out(r), n2(r.b) + (r.b < 0 ? ' OD' : '')]), ['30 Nov 26', 'STATEMENT CLOSING BALANCE', '', '', '', n2(last(R)) + ' OD']])}`); }

{ const L = rows(`11-01|Direct payment allocation Leeds City Council|1460\n11-06|Carer wages P Mbeki|-512.3\n11-13|Carer wages P Mbeki|-512.3\n11-14|Carer wages P Mbeki returned|512.3\n11-15|Carer wages P Mbeki|-512.3\n11-28|Employer liability insurance|-79.99`), c = r2(604.1 + sum(L));
add('uk-prepaid-care-budget-account-wages-returned-and-resent-money-out-with-minus-and-pound', 1, L, `${h1('Direct Payments Card Account Statement')}${m('Account holder: O Brandt')}${NOV}${kv([['Balance at 1 November 2026', '£604.10'], ['Balance at 30 November 2026', gbp(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [uk(r.d), r.s, gbp(r.v)]))}`); }

{ const L = rows(`11-04|Boiler repair Dyson & Pike|-210\n11-05|Transfer from Main account|210\n11-18|Transfer from Main account|100\n11-26|Transfer to Main account|-100`);
add('uk-shared-tab-second-account-topped-up-by-exactly-what-was-spent-opening-equals-closing-running', 1, L, `${h1('House Tab statement')}${NOV}${kv([['Opening balance', '£50.00'], ['Total in', '£310.00'], ['Total out', '£310.00'], ['Closing balance', '£50.00']])}${tx(['Date', 'Description', '>Amount', '>Balance'], bank(50, L).map(r => [dMy(r.d), r.s, sg(r.v), sg(r.b)]))}`); }

{ const L = rows(`11-03|Bill paid: Fenland Timber invoice 2210|-1840\n11-10|Repayment|920\n11-17|Repayment|920\n11-17|Bill paid: Quarry Tiles invoice 118|-660\n11-24|Repayment|330\n11-30|Fee|-41.7`), c = r2(-sum(L));
add('uk-pay-supplier-bills-later-facility-first-month-from-nil-signed-by-the-provider', 1, L, `${h1('Business Pay Later statement')}${m('Customer: Tern Joinery Ltd &nbsp; Facility limit £10,000.00')}${NOV}${kv([['Opening balance', '£0.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`, LOAN); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|LODGEMENT PAYROLL HSE|1920.33\n11-04|POS CENTRA RATHMINES|-12.4\n11-09|ATM 0911 RANELAGH|-100\n11-13|TRANSFER TO REGULAR SAVER|-250\n11-20|TRANSFER FROM REGULAR SAVER|250\n11-27|STAMP DUTY ON DEBIT CARD|-5`), R = bank(318.02, L);
add('ie-current-account-debits-then-credits-headings-in-capitals-saver-money-moved-out-and-back', 1, L, `${h1('CURRENT ACCOUNT STATEMENT')}${m('BIC IPBSIE2D &nbsp; IBAN IE12 IPBS 9906 0412 3456 78')}${m('Statement from 01/11/2026 to 30/11/2026')}${tx(['DATE', 'DETAILS', '>WITHDRAWN', '>PAID IN', '>BALANCE'], [['01/11/2026', 'BALANCE FORWARD', '', '', '318.02'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-06|Repayment by standing order|140\n11-13|Repayment by standing order|140\n11-18|Loan top up|-2000\n11-20|Repayment by standing order|140\n11-27|Interest charged|-38.77`), c = r2(3110.45 - sum(L));
add('ie-credit-union-loan-with-a-top-up-one-amount-column-signed-by-the-credit-union', 1, L, `${h1('Loan Account Statement')}${m('Member 20418 &nbsp; Loan 3')}${NOV}${kv([['Opening balance', '€3,110.45'], ['Closing balance', eur(c)]])}${tx(['Date', 'Transaction', '>Amount'], L.map(r => [uk(r.d), r.s, eur(-r.v)]))}`, LOAN); }

{ const L = rows(`11-03|CARTE 02/11 MONOPRIX LYON 3|-38.42\n11-05|PRLV SEPA EDF CLIENTS PARTICULIERS|-91.07\n11-05|VIR SEPA RECU M DUBOIS|120\n11-16|REJET PRLV SEPA EDF CLIENTS|91.07\n11-20|PRLV SEPA EDF CLIENTS PARTICULIERS|-91.07\n11-27|VIR SALAIRE ATELIER NORD|2210.8`), R = bank(840.13, L);
add('eu-france-english-statement-with-french-payees-rejected-debit-day-dot-month-and-space-thousands', 1, L, `${h1('Account statement')}${m('Statement no. 11 &nbsp; from 01/11/2026 to 30/11/2026 &nbsp; amounts in euros')}${tx(['Date', 'Transaction', 'Value', '>Debit', '>Credit'], [['', 'Previous balance at 31.10.2026', '', '', comma(840.13)], ...R.map(r => [uk(r.d).slice(0, 5).replace('/', '.'), r.s, uk2(r.d).replace(/\//g, '.'), out(r, v => comma(v).replace('.', ' ')), inn(r, v => comma(v).replace('.', ' '))]), ['', 'New balance at 30.11.2026', '', '', comma(last(R)).replace('.', ' ')]])}`); }

{ const L = rows(`11-02|Card payment Rimi Tallinn|-24.18\n11-04|Payment order Kask OÜ invoice 118|-310\n11-05|Payment order Kask OÜ returned|310\n11-12|Salary Põhja Arendus|1870\n11-25|Service fee|-1.5`), c = r2(212.7 + sum(L));
add('eu-estonia-english-statement-D-C-letter-column-before-a-minus-signed-dot-amount', 1, L, `${h1('Bank account statement')}${m('EE38 2200 2210 2014 5685 &nbsp; Period 01.11.2026 - 30.11.2026 &nbsp; Currency EUR')}${tx(['Date', 'Beneficiary / Explanation', 'D/C', '>Amount'], [['01.11.2026', 'Opening balance', '', '212.70'], ...L.map(r => [dot(r.d), r.s, r.v < 0 ? 'D' : 'C', sg(r.v)]), ['30.11.2026', 'Closing balance', '', n2(c)]])}`); }

{ const L = rows(`11-03|Mercadona Valencia|-61.3\n11-08|Renfe Viajeros|-45.9\n11-10|Renfe Viajeros annulled|45.9\n11-19|Zara Colon|-79.95`), c = 141.25;
add('eu-spain-english-card-bill-with-nothing-brought-forward-to-be-charged-to-the-account-next-month', 1, L, `${h1('Credit card statement')}${m('Card 4940 XXXX XXXX 0217 &nbsp; Settlement period 01/11/2026 - 30/11/2026')}${kv([['Card limit', '3.000,00 €'], ['Payment method', 'Full payment'], ['Total to be charged to your account on 05/12/2026', comma(c) + ' €']])}${tx(['Date', 'Establishment', '>Amount'], L.map(r => [uk(r.d), r.s, (r.v > 0 ? '-' : '') + comma(r.v) + ' €']))}`, { ...CARD, just: /doesn't print balances or totals/ }); }

{ const L = rows(`11-01|Interest|-88.1\n11-05|Instalment received|420\n11-05|Instalment received in error returned|-420\n11-06|Instalment received|420\n11-30|Life insurance premium|-14.2`), R = owed(18240.6, L);
add('eu-cyprus-housing-loan-instalment-credited-twice-and-taken-back-debit-credit-balance-DR', 1, L, `${h1('Loan Account Statement')}${m('Period 01/11/2026 - 30/11/2026 &nbsp; Currency EUR')}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'BALANCE BROUGHT FORWARD', '', '', '18,240.60 DR'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR'])])}`, LOAN); }

// ================================================================ Canada
{ const L = rows(`11-03|Contribution|3000\n11-05|Transfer in from Prairie Trust TFSA|8412.09\n11-13|Withdrawal|-1500\n11-20|Contribution|1500\n11-30|Interest|27.41`), c = r2(5120.33 + sum(L));
add('ca-tax-free-savings-account-withdrawal-and-equal-recontribution-single-amount', 1, L, `${h1('Tax-Free Savings Account')}${m('Statement period: Nov 1 - Nov 30, 2026')}${kv([['Opening balance', '$5,120.33'], ['Closing balance', usd(c)]])}${tx(['Date', 'Transaction', '>Amount'], L.map(r => [Mdy(r.d), r.s, usd(r.v)]))}`); }

{ const L = rows(`11-02|DEPOSIT 00412|2180.4\n11-04|CHQ#00318|-640\n11-04|CHQ#00319|-212.5\n11-06|NSF CHQ RETURNED ITEM DEPOSIT|-480\n11-06|NSF ITEM HANDLING CHARGE|-7\n11-16|CRA PAYROLL DEDUCTIONS|-1120.6\n11-19|DEPOSIT REPLACEMENT CHQ|487\n11-30|ACTIVITY FEE|-22.65`), R = bank(3040.77, L), o = once(d => `${D(d).d} ${D(d).mon}`);
add('ca-small-business-account-bounced-customer-cheque-replaced-with-the-fee-added-date-once', 1, L, `${h1('Business Account Statement')}${m('October 30, 2026 to November 30, 2026')}${tx(['Date', 'Description', '>Cheques & Debits ($)', '>Deposits & Credits ($)', '>Balance ($)'], [['', 'Opening balance', '', '', '3,040.77'], ...R.map((r, i) => [o(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)]), ['', 'Closing balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-06|Regular payment|218.44\n11-20|Regular payment|218.44\n11-20|Extra payment|1000\n11-30|Interest charged|-52.6`), R = owed(14208.3, L);
add('ca-vehicle-loan-biweekly-with-an-extra-payment-outstanding-balance-column-payments-minus', 1, L, `${h1('Vehicle Loan Statement')}${m('Nov 1, 2026 to Nov 30, 2026')}${tx(['Date', 'Description', '>Amount ($)', '>Outstanding balance ($)'], [['Nov 1', 'Opening balance', '', n2(14208.3)], ...R.map(r => [Md(r.d), r.s, sg(-r.v), n2(r.b)])])}`, LOAN); }

{ const L = rows(`11-02|SEND E-TFR ***kL9|-85\n11-04|PRESTO FARE/8QK22|-3.35\n11-10|E-TRANSFER ***kL9 RECLAIMED|85\n11-13|PAY OTTAWA HOSPITAL PAY|1902.77\n11-16|VISA PAYMENT TO 4520|-640.1`), R = bank(410.09, L);
add('ca-chequing-date-column-after-the-amounts-and-before-the-balance-e-transfer-reclaimed', 1, L, `${h1('Every Day Chequing Account')}${m('Statement From - To: OCT 31/26 - NOV 30/26')}${tx(['Description', '>Withdrawals', '>Deposits', '>Date', '>Balance'], [['STARTING BALANCE', '', '', 'OCT31', '410.09'], ...R.map(r => [r.s, out(r), inn(r), D(r.d).mon.toUpperCase() + D(r.d).d, n2(r.b)])])}`); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-02|Cash Advance ATM Dubbo|-200\n11-02|Cash Advance Fee|-6\n11-10|BPAY Payment Received Thank You|350\n11-15|Coles 0881 Dubbo|-72.3\n11-28|Plan instalment 3 of 12 JB Hi-Fi|-83.25\n11-30|Interest charges|-11.72`), c = r2(512.9 - sum(L));
add('au-credit-card-with-headed-blocks-inside-one-table-and-an-instalment-plan-row-payment-with-minus', 1, L, `${h1('Low Fee Credit Card')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$512.90'], ['Closing balance', usd(c)], ['Minimum payment due', '$26.00'], ['Due date', '21 Dec 2026'], ['Credit limit', '$4,000.00']])}${tx(['Date', 'Transaction details', '>Amount (A$)'], [['', 'Cash advances', ''], ...L.slice(0, 2).map(r => [dM(r.d), r.s, n2(r.v)]), ['', 'Payments', ''], [dM(L[2].d), L[2].s, '-350.00'], ['', 'Purchases', ''], [dM(L[3].d), L[3].s, '72.30'], ['', 'Instalment plans', ''], [dM(L[4].d), L[4].s, '83.25'], ['', 'Interest', ''], [dM(L[5].d), L[5].s, '11.72']])}`, CARD); }

{ const L = rows(`11-03|TERM DEPOSIT INTEREST 4418|318.9\n11-03|FAMILY TRUST DISTRIBUTION|2500\n11-10|BARE TRUST LOAN REPAYMENT|-1200\n11-17|ATO ITA REFUND|842\n11-24|ACCOUNTANT RYDE & CO|-990`), R = bank(7012.45, L);
add('au-family-trust-cash-account-debit-credit-balance-CR-with-tax-refund-and-trust-loan-repayment', 1, L, `${h1('Business Cash Account')}${m('RYDER FAMILY TRUST &nbsp; BSB 484-799')}${NOV}${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], [['1 NOV', 'OPENING BALANCE', '', '', '7,012.45 CR'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon.toUpperCase()}`, r.s, out(r), inn(r), n2(r.b) + ' CR']), ['30 NOV', 'CLOSING BALANCE', '', '', n2(last(R)) + ' CR']])}`); }

{ const L = rows(`11-04|AP|Rent|Flat 2|Kauri Prop|-480\n11-06|EP|Countdown|4418|Petone|-93.2\n11-11|DC|Wages|Wk 45|Kiwirail|1105.6\n11-13|BP|Dinner|Thai|M Rangi|-32\n11-13|DC|Dinner|Thai|A Low|32`.split('\n').map(x => { const p = x.split('|'); return [p[0], p.slice(1, 5).join(' '), p[5]].join('|'); }).join('\n')), c = r2(702.88 + sum(L)); const P = L.map(r => r.s.split(' '));
const cols = [['AP', 'Rent', 'Flat 2', 'Kauri Prop'], ['EP', 'Countdown', '4418', 'Petone'], ['DC', 'Wages', 'Wk 45', 'Kiwirail'], ['BP', 'Dinner', 'Thai', 'M Rangi'], ['DC', 'Dinner', 'Thai', 'A Low']];
add('nz-online-export-type-details-particulars-code-with-equal-dinner-share-in-and-out-no-running', 1, L, `${h1('Go Account transactions')}${m('02-1240-0118823-083 &nbsp; 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$702.88'], ['Closing balance', usd(c)]])}${tx(['Date', 'Type', 'Particulars', 'Code', 'Details', '>Amount'], L.map((r, i) => [uk(r.d), ...cols[i], sg(r.v)]))}`); }

{ const L = rows(`11-02|GST REFUND INLAND REVENUE|1204.33\n11-05|MILK PROCEEDS|8420\n11-09|FARMLANDS CO-OP|-3122.8\n11-20|LOAN INTEREST ACCOUNT 91|-1980.12\n11-20|LOAN INTEREST REVERSED|1980.12\n11-23|LOAN INTEREST ACCOUNT 91|-1890.12`), R = bank(-14820.5, L);
add('nz-farm-working-account-overdrawn-start-interest-corrected-debit-credit-balance-with-OD', 1, L, `${h1('Rural Current Account')}${m('Statement number 88 &nbsp; 1 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Transaction', '>Debits', '>Credits', '>Balance'], [['01 Nov', 'Opening Balance', '', '', '14,820.50 OD'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' OD' : '')]), ['30 Nov', 'Closing Balance', '', '', n2(last(R)) + (last(R) < 0 ? ' OD' : '')]])}`); }

// ================================================================ India
{ const L = rows(`04-08|CROP LOAN DISBURSEMENT CASH|-50000\n06-30|INTEREST CHARGED|-1041\n07-14|DEPOSIT AT BRANCH|20000\n09-30|INTEREST CHARGED|-812\n10-05|INTEREST SUBVENTION CREDIT|496\n11-10|DEPOSIT AT BRANCH|15000`), R = owed(12400, L);
add('in-kisan-credit-card-crop-loan-passbook-with-interest-subvention-balance-Dr', 1, L, `${h1('Kisan Credit Card Account Statement')}${m('Period 01-04-2026 to 30-11-2026 &nbsp; Limit ₹1,50,000.00')}${tx(['Date', 'Particulars', '>Withdrawals', '>Deposits', '>Balance'], [['01-04-2026', 'B/F', '', '', '12,400.00 Dr'], ...R.map(r => [uk(r.d).replace(/\//g, '-'), r.s, out(r, lakh), inn(r, lakh), lakh(r.b) + ' Dr'])])}`, LOAN); }

{ const L = rows(`11-01|UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-630512|-348\n11-01|UPI-REV-SWIGGY@ICICI-630512-FAILED|348\n11-05|NACH-MUTUAL FUND SIP-HDFCMF|-5000\n11-07|NEFT CR-CITI0000002-INFOWAVE-NOV SALARY|86500\n11-12|RTGS DR-SBIN0004-FLAT BOOKING|-250000\n11-30|FD THROUGH MOBILE LIQUIDATED|100000`), R = bank(312480.55, L);
add('in-savings-withdrawal-deposit-amt-columns-value-dt-before-them-upi-failed-and-fd-broken', 1, L, `${h1('Statement of account')}${m('From : 01/11/2026 To : 30/11/2026 &nbsp; Account No : 50100041188 &nbsp; Joint Holders : R MENON')}${tx(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', '>Withdrawal Amt.', '>Deposit Amt.', '>Closing Balance'], R.map((r, i) => [uk2(r.d), r.s, '00006305' + (12 + i), uk2(r.d), out(r, lakh), inn(r, lakh), lakh(r.b)]))}${h3('STATEMENT SUMMARY :-')}${tx(['Opening Balance', '>Dr Count', '>Cr Count', '>Debits', '>Credits', '>Closing Bal'], [[lakh(312480.55), '3', '3', lakh(outs(L)), lakh(ins(L)), lakh(last(R))]])}`); }

{ const L = rows(`11-02|BIGBASKET BENGALURU|-1842.5\n11-08|BBPS PAYMENT RECEIVED|9410\n11-14|MAKEMYTRIP GURGAON|-12650\n11-18|MAKEMYTRIP GURGAON REVERSAL|12650\n11-25|ANNUAL FEE|-499\n11-25|IGST DB @ 18.00%|-89.82`), c = r2(9410 - sum(L));
add('in-credit-card-type-column-debit-or-credit-written-in-words-after-the-amount', 1, L, `${h1('Credit Card Statement')}${m('Statement Period 01 Nov 2026 to 30 Nov 2026 &nbsp; Card No 5241XXXXXXXX8810')}${kv([['Opening Balance', '₹9,410.00'], ['Total Amount Due', inr(c)], ['Minimum Amount Due', '₹200.00'], ['Credit Limit', '₹2,00,000.00']])}${tx(['Date', 'Transaction Details', '>Amount (₹)', 'Type'], L.map(r => [dMy(r.d), r.s, lakh(r.v), r.v < 0 ? 'Debit' : 'Credit']))}`, CARD); }

// ================================================================ South Africa and Singapore
{ const L = rows(`11-02|CREDIT TRANSFER MOYO CONSULTING|14500\n11-03|ELECTRONIC BANKING PAYMENT TO RENT|-6200\n11-10|INSURANCE PREMIUM DISCOVERY|-1420.33\n11-11|INSURANCE PREMIUM DISCOVERY UNPAID|1420.33\n11-11|UNPAID FEE|-150\n11-30|OVERDRAFT SERVICE FEE|-69`), R = bank(-3100.45, L);
add('za-business-cheque-debits-and-credits-then-date-as-month-day-then-balance-with-minus-after', 1, L, `${h1('BUSINESS CURRENT ACCOUNT')}${m('Statement from 01 November 2026 to 30 November 2026')}${tx(['Details', '>Debits', '>Credits', '>Date', '>Balance'], [['BALANCE BROUGHT FORWARD', '', '', '11 01', '3,100.45-'], ...R.map(r => [r.s, r.v < 0 ? n2(r.v) + '-' : '', inn(r), `${D(r.d).m} ${D(r.d).d}`, minusAfter(r.b)])])}`); }

{ const L = rows(`11-01|Instalment|1250\n11-04|Withdrawal to 1002 cheque account|-4000\n11-15|Credit life insurance|-88.4\n11-30|Interest|-412.09\n11-30|Monthly service fee|-69`), c = r2(21900 - sum(L));
add('za-revolving-credit-plan-withdrawal-instalment-and-credit-life-signed-by-the-bank-R-space', 1, L, `${h1('Revolving Credit Plan')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', rand(21900)], ['Closing balance', rand(c)], ['Credit limit', 'R 40 000.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, rand(-r.v)]))}`, LOAN); }

{ const L = rows(`11-02|GIRO SALARY MERIDIAN PTE LTD|5400\n11-03|CPF VOLUNTARY TOP-UP|-600\n11-09|PAYNOW TRANSFER TO KOH AH LIAN|-88.8\n11-09|PAYNOW REFUND FROM KOH AH LIAN|88.8\n11-16|BILL PAYMENT IRAS INCOME TAX|-1204.15\n11-30|INTEREST CREDIT|6.31`), R = bank(12880.04, L);
add('sg-one-account-with-income-tax-by-giro-and-paynow-sent-back-total-row-under-each-column', 1, L, `${h1('Statement of Account')}${m('One Account &nbsp; Period: 01 Nov 2026 to 30 Nov 2026 &nbsp; SGD')}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'BALANCE B/F', '', '', '12,880.04'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Total', n2(outs(L)), n2(ins(L)), n2(last(R))]])}`); }

{ const L = rows(`11-03|CONTRIBUTION|15300\n11-04|SUBSCRIPTION SINGAPORE SAVINGS BOND NOV|-10000\n11-05|SINGAPORE SAVINGS BOND UNSUCCESSFUL REFUND|7500\n11-20|DIVIDEND STI ETF|212.6\n11-30|INTEREST|0.64`), c = r2(844.17 + sum(L));
add('sg-supplementary-retirement-account-bond-application-partly-refunded-DR-CR-after-amount', 1, L, `${h1('Supplementary Retirement Scheme Account')}${m('01 NOV 2026 - 30 NOV 2026')}${kv([['Opening balance', 'SGD 844.17'], ['Closing balance', 'SGD ' + n2(c)]])}${tx(['Date', 'Transaction', '>Amount (SGD)'], L.map(r => [dMy(r.d), r.s, dr(r.v)]))}`); }

{ const S = rows(`11-02|TRANSFER FROM USD|1340\n11-12|NTUC FAIRPRICE|-81.4`), U = rows(`11-02|TRANSFER TO SGD|-1000\n11-19|INWARD TELEGRAPHIC TRANSFER|2500`), T = (R, o) => tx(['Date', 'Description', '>Withdrawal', '>Deposit', '>Balance'], [['01/11/2026', 'Balance Brought Forward', '', '', n2(o)], ...bank(o, R).map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])]);
add('sg-multiplier-account-singapore-dollar-section-then-us-dollar-section', 1, [...S, ...U], `${h1('Multi-Currency Account')}${m('Statement as at 30 Nov 2026')}${h3('CURRENCY: SINGAPORE DOLLAR')}${T(S, 410.2)}${h3('CURRENCY: UNITED STATES DOLLAR')}${T(U, 3120)}`, { just: /accounts in|more than one/i }); }

// ================================================================ Hard edge cases
{ const L = rows(`11-03|Wire fee|-.75\n11-05|Transfer in|200\n11-10|Micro deposit|.32\n11-10|Micro deposit|.11\n11-11|Micro deposit reversal|-.43\n11-30|Interest|.09`), c = r2(900 + sum(L)), f = v => (v < 0 ? '-' : '') + n2(v).replace(/^0/, '');
add('edge-amounts-under-one-dollar-printed-without-the-leading-zero-micro-deposits-taken-back', 0, L, `${h1('Business Savings')}${NOVus}${kv([['Beginning balance', '900.00'], ['Ending balance', n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, f(r.v)]))}`); }

{ const A = rows(`10-05|Payroll Dorn|1500\n10-20|Rent|-900`), B = rows(`11-05|Payroll Dorn|1500\n11-20|Rent|-900`), pg = (t, R, o) => `${h1('Checking Statement')}${m('Statement period ' + t)}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['', 'Beginning balance', '', '', n2(o)], ...bank(o, R).map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Ending balance', '', '', n2(r2(o + sum(R)))]])}`;
add('edge-october-and-november-statements-joined-into-one-file-with-the-same-rows-each-month', 0, [...A, ...B], pg('10/01/2026 to 10/31/2026', A, 210) + PB + pg('11/01/2026 to 11/30/2026', B, 810)); }

{ const L = rows(`11-02|08.45 Tfl Travel Charge|-2.8\n11-02|18.10 Tfl Travel Charge|-2.8\n11-06|12.30 Rosa Thai|-24.6\n11-07|09.15 Rosa Thai refund|24.6\n11-20|07.00 Salary Ibis Media|1410`), c = r2(77.4 + sum(L));
add('edge-time-of-day-written-with-a-dot-before-each-description-like-an-amount-no-running', 0, L, `${h1('Current account')}${NOV}${kv([['Opening balance', '£77.40'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Time', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s.slice(0, 5), r.s.slice(6), sg(r.v)]))}`); }

{ const L = rows(`11-03|OPENING BELL BAGELS|-14.5\n11-04|CLOSING TIME TAPROOM|-31\n11-05|CLOSING TIME TAPROOM|31\n11-09|BALANCE POINT PHYSIO|-80\n11-10|BALANCE POINT PHYSIO|80\n11-16|SUBTOTAL COFFEE ROASTERS|-6.25\n11-23|DEPOSITS & WITHDRAWALS PODCAST LLC|300`), c = r2(420.1 + sum(L));
add('edge-shop-names-that-read-like-balance-lines-each-with-an-equal-credit-single-amount', 0, L, `${h1('Personal Checking')}${NOVus}${kv([['Beginning balance', '$420.10'], ['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}`); }

{ const L = rows(`11-03|Hotel Artemis Athens EUR 210.00 @ 1.1012|-231.25\n11-06|Hotel Artemis Athens EUR 210.00 @ 1.1012|231.25\n11-12|Payment received|400\n11-18|Kiosk Omonia EUR 12.00 @ 1.1012|-13.21`), c = r2(400 - sum(L));
add('edge-card-with-the-foreign-amount-and-rate-in-their-own-columns-before-the-dollar-amount', 0, L, `${h1('Travel Mastercard Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$400.00'], ['New balance', usd(c)], ['Minimum payment due', '$13.21'], ['Credit limit', '$6,000.00']])}${tx(['Date', 'Description', '>Foreign amount', '>Rate', '>Amount'], L.map(r => { const q = r.s.match(/^(.*) (EUR [\d.]+) @ ([\d.]+)$/); return [usS(r.d), q ? q[1] : r.s, q ? q[2] : '', q ? q[3] : '', (r.v > 0 ? '-' : '') + '$' + n2(r.v)]; }))}`, CARD); }

{ const L = rows(`11-02|Opening Offer cashback|5\n11-05|Aldi Leith|-22.14\n11-09|Card 02/11 Ferry Ltd|-60\n11-09|Card 02/11 Ferry Ltd|-60\n11-10|Card 02/11 Ferry Ltd void|60\n11-27|Pay Corstorphine Zoo|1320`), R = bank(140, L);
add('edge-rows-ruled-out-by-the-bank-with-a-line-of-dashes-between-weeks-and-week-totals', 0, L, `${h1('Everyday Account')}${NOV}${tx(['Date', 'Details', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '140.00'], ...R.slice(0, 2).map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', '----------------', '', '', ''], ['', 'Week total', '22.14', '5.00', ''], ...R.slice(2, 5).map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', '----------------', '', '', ''], ['', 'Week total', '120.00', '60.00', ''], ...R.slice(5).map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-04|=HYPERLINK("http://x.example","Refund")|-19.99\n11-06|+447700900118 mobile top up|-10\n11-09|@SUM(A1:A9) Ltd|250\n11-12|-Dash Couriers|-7.5\n11-20|&lt;script&gt;alert(1)&lt;/script&gt; Cafe|-4.2`), R = bank(300, L);
add('edge-payees-starting-with-every-spreadsheet-trigger-character-and-a-script-tag', 0, L, `${h1('Current account')}${NOV}${tx(['Date', 'Details', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '300.00'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|Cinema Paradiso|-18\n11-07|Marks & Spencer|-42.5\n11-07|Marks & Spencer|42.5\n11-20|Parking Ealing|-6.4\n11-25|Repayment from Joint|66.9`), c = r2(42.5 + sum(L));
add('edge-tab-account-you-owed-at-the-start-and-you-owe-now-cleared-by-a-repayment-named-joint', 0, L, `${h1('Flex account statement')}${NOV}${kv([['You owed at the start', '£42.50'], ['You owe now', gbp(r2(42.5 - sum(L)))], ['Limit', '£500.00']])}${tx(['Date', 'What', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`, LOAN); }

{ const L = rows(`11-05|Transfer to Savings 0091|-400\n11-12|Transfer from Savings 0091|400`);
add('edge-dormant-account-with-one-transfer-out-and-one-back-and-both-directions-in-one-word-headings', 0, L, `${h1('Second Account')}${NOV}${kv([['Opening balance', '£1,000.00'], ['Closing balance', '£1,000.00']])}${tx(['Date', 'Description', '>Out', '>In'], L.map(r => [dMy(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`11-03|Tax paid HMRC|-1204\n11-05|Ink Supplies|-38.2\n11-19|Client Vero SpA|2500`), c = r2(610 + sum(L)), f = v => (v < 0 ? '−' : '+') + n2(v).replace(',', '’');
add('edge-typographic-apostrophe-thousands-mixed-with-plain-hundreds-signed', 0, L, `${h1('Account statement')}${NOV}${kv([['Opening balance', '610.00'], ['Closing balance', n2(c).replace(',', '’')]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, f(r.v)]))}`); }

// ================================================================ second batch: written after the first run, from causes found with a random layout generator and by reading the source. ctl- pages are the same page with one thing changed.
{ const L = rows(`11-09|Repayment|100`), K = rows(`11-09|Payment received|100`);
const page = R => `${h1('Credit card statement')}${m('Mr D Achterberg &nbsp; Card ending 6612')}${NOV}${kv([['Opening balance', '-£64.20'], ['Closing balance', '£35.80'], ['Credit limit', '£1,200.00'], ['Minimum payment', '£5.00'], ['Payment due date', '15 November 2026']])}${tx(['Date', 'Description', '>Amount'], R.map(r => [dMy(r.d), r.s, gbp(r.v)]))}`;
add('uk-app-credit-card-owing-64-paid-a-round-100-and-not-used-balance-with-minus', 1, L, page(L), CARD);
add('ctl-uk-app-credit-card-same-page-with-the-row-worded-payment-received', 1, K, page(K), CARD); }

{ const L = rows(`11-12|Refund Arnotts Henry Street|45`);
const page = (table, box) => `${h1('Credit Card Statement')}${m('Card number 5412 XXXX XXXX 3308')}${NOV}${kv([...box, ['Credit limit', '€3,000.00'], ['Minimum payment', '€0.00']])}${tx(['Date', 'Transaction details', '>Debit (€)', '>Credit (€)'], table)}`;
add('ie-credit-card-debit-credit-columns-paid-off-last-month-then-one-refund-balances-in-their-own-columns', 1, L, page([['01 Nov 2026', 'Opening balance', '0.00', ''], [dMy(L[0].d), L[0].s, '', '45.00'], ['30 Nov 2026', 'Closing balance', '', '45.00']], []), CARD);
add('ctl-ie-credit-card-same-refund-with-the-balances-in-a-box-above', 1, L, page([[dMy(L[0].d), L[0].s, '', '45.00']], [['Opening balance', '€0.00'], ['Closing balance', '€45.00 CR']]), CARD); }

{ const L = rows(`11-04|Interest to date of closure|3.12\n11-04|Closing transfer to 20-11-08 71120044|-815.52`), K = rows(`11-04|Withdrawal to 20-11-08 71120044|-400\n11-30|Interest|2.9`);
const page = (R, c) => `${h1('Instant Access Savings')}${m('Miss P Oyelaran')}${NOV}${tx(['Date', 'Description', '>Amount (£)'], [['01 Nov 2026', 'Balance brought forward', '812.40'], ...R.map(r => [dMy(r.d), r.s, sg(r.v)]), ['30 Nov 2026', 'Balance carried forward', n2(c)]])}`;
add('uk-savings-account-closed-in-the-month-balance-carried-forward-of-nil-in-the-amount-column', 1, L, page(L, 0));
add('uk-savings-account-balance-carried-forward-row-in-the-amount-column-no-balance-column', 1, K, page(K, r2(812.4 + sum(K)))); }

{ const L = rows(`11-03|Direct Debit received|231.6\n11-12|Late fee written off|25\n11-30|Interest|-58.14`), K = L.filter(r => !/written/.test(r.s));
const page = R => `${h1('Statement of Account')}${m('Ms T Lindqvist &nbsp; Account number 7740-1182 &nbsp; Vehicle registration LK71 VBN')}${NOV}${kv([['Opening balance', '£6,480.00'], ['Closing balance', gbp(r2(6480 - sum(R)))]])}${tx(['Date', 'Description', '>Amount'], R.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`;
add('uk-car-lender-titled-only-statement-of-account-with-an-old-late-fee-written-off-lender-signed', 1, L, page(L), LOAN);
add('ctl-uk-car-lender-same-page-without-the-written-off-fee', 1, K, page(K), LOAN); }

{ const L = rows(`11-04|BPAY payment|330\n11-08|Returned payment|-330`);
add('edge-unused-card-whose-only-rows-are-a-bpay-payment-and-its-return-opening-equals-closing', 0, L, `${h1('Low Rate Visa')}${NOV}${kv([['Opening balance', '$2,451.34'], ['Closing balance', '$2,451.34'], ['Credit limit', '$5,000.00'], ['Minimum payment', '$49.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, usd(-r.v)]))}`, CARD); }

{ const L = rows(`11-04|Online payment|150\n11-19|Trailhead Outfitters return|38.5`), R = owed(-20.66, L);
add('edge-card-already-in-credit-with-a-running-balance-pays-again-and-gets-a-refund', 0, L, `${h1('Mastercard Statement')}${m('Card ending 0915')}${NOVus}${kv([['Beginning balance', '-$20.66'], ['Ending balance', usd(last(R))], ['Credit limit', '$5,000.00'], ['Minimum payment', '$0.00']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, usd(-r.v), usd(r.b)]))}`, CARD); }

{ const L = rows(`11-03|Salary Dunmore Dairy|1604.2\n11-06|Tesco Stores 3310|-38.4\n11-16|Current account switch closing transfer|-1777.9`);
add('uk-current-account-switched-away-balance-carried-forward-of-nil-as-a-dated-row-in-the-amount-column', 1, L, `${h1('Current Account')}${m('Sort code 77-30-12 &nbsp; Account number 20118844')}${NOV}${tx(['Date', 'Description', '>Amount (£)'], [['01 Nov 2026', 'Balance brought forward', '212.10'], ...L.map(r => [dMy(r.d), r.s, sg(r.v)]), ['30 Nov 2026', 'Balance carried forward', '0.00']])}`); }

{ const L = rows(`11-05|Tesco Navan|-42.1\n11-12|Payment - thank you|120\n11-20|Boots Navan|-9`);
add('ctl-ie-credit-card-ordinary-month-with-the-balances-in-their-own-columns', 1, L, `${h1('Credit Card Statement')}${m('Card number 5412 XXXX XXXX 3308')}${NOV}${kv([['Credit limit', '€3,000.00'], ['Minimum payment', '€5.00']])}${tx(['Date', 'Transaction details', '>Debit (€)', '>Credit (€)'], [['01 Nov 2026', 'Opening balance', '120.00', ''], ...L.map(r => [dMy(r.d), r.s, out(r), inn(r)]), ['30 Nov 2026', 'Closing balance', '51.10', '']])}`, CARD); }

// ================================================================ runner
const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert63: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
process.exit(0);
