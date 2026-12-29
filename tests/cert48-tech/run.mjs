// cert48 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d prints the extracted text; a name filters.
import { doc, kv, box, tx, n2, sg, comma, lakh, r2, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, expect, body, o = {}) => cases.push({ name, real, expect, html: doc(body), o });
// 'MM-DD|description|holder-signed amount', one per line, in printed order
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: (d.length > 5 ? d : '2026-' + d), s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };  // money held
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };  // money owed
const last = R => R[R.length - 1].b, sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const pos = L => sum(L.filter(r => r.v > 0)), neg = L => -sum(L.filter(r => r.v < 0));
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, dot = d => `${D(d).d}.${D(d).m}.${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`, MD = d => `${D(d).mon.toUpperCase()}${D(d).d}`;
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, h3 = t => `<h3>${t}</h3>`, m = t => `<p class="m">${t}</p>`, PB = '<div class="pb"></div>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const LOAN = /loan, line of credit/, NOBAL = /^Not verified/, MULTI = /more than one account/;

// ================================================================ United States
{ const A = rows(`11-03|MOBILE DEPOSIT REF 004417|640
 11-13|ACH CREDIT NORTHSIDE SCHOOL DIST PAYROLL|2215.60
 11-30|INTEREST PAYMENT|0.42`), B = rows(`11-06|Check 2071|-325
 11-17|Check 2073|-88.40`), C = rows(`11-04|KROGER #418 DAYTON OH|-96.12
 11-09|SHELL OIL 5744 DAYTON OH|-41.07`), E = rows(`11-10|ONLINE TRANSFER TO SAVINGS 5510|-300
 11-20|RETURNED ITEM FEE|-36`), L = [...A, ...B, ...C, ...E], o = 1204.33, t = (h, X, f) => h3(h) + tx(['Date', f ? 'Check number' : 'Description', '>Amount'], X.map(r => [usS(r.d), f ? r.s.slice(6) : r.s, n2(r.v)]));
add('us-checking-four-named-sections-deductions-and-check-list', 1, L, `${h1('Virtual Wallet Spend')}${m('For the period 11/01/2026 to 11/30/2026')}${box(['Beginning balance', 'Deposits and other additions', 'Checks and other deductions', 'Ending balance'], [n2(o), n2(pos(L)), n2(neg(L)), n2(o + sum(L))])}
${t('Deposits and Other Additions', A)}${t('Checks and Substitute Checks', B, 1)}${t('Debit Card Purchases', C)}${t('Online and Electronic Banking Deductions', E)}`); }

{ const L = rows(`11-02|Share Draft 1180|-450
 11-05|Payroll Deposit MERCY HOSPITAL|1892.14
 11-09|Withdrawal Debit Card PUBLIX #922|-73.55
 11-23|Withdrawal Transfer To Share 01|-200`), R = bank(911.08, L);
add('us-credit-union-new-balance-column', 1, L, `${h1('Community First Credit Union')}${m('Statement Period 11/01/2026 thru 11/30/2026')}${m('CHECKING 0009')}
${tx(['Trans Date', 'Eff Date', 'Transaction Description', '>Amount', '>New Balance'], [['11/01', '', 'Previous Balance', '', '911.08'], ...R.map(r => [usS(r.d), usS(r.d), r.s, sg(r.v), n2(r.b)]), ['11/30', '', 'Ending Balance', '', n2(last(R))]])}`); }

{ const P = rows(`11-14|CAPITAL ONE MOBILE PYMT|400`), T = rows(`10-29|WHOLE FOODS MARKET #101 AUSTIN TX|-82.17
 11-02|LYFT *RIDE SUN 5PM|-18.44
 11-08|AMAZON MKTPL*2K4 REFUND|31.99
 11-20|AUSTIN ENERGY|-141.02`), F = rows(`11-24|Interest Charge on Purchases|-12.61`), L = [...P, ...T, ...F], o = 655.2, c = r2(o - sum(L));
add('us-card-minus-space-dollar-credits-interest-line-undated', 1, L, `${h1('Quicksilver Credit Card')}${m('Oct 26, 2026 - Nov 24, 2026 | 30 days in Billing Cycle')}${kv([['Payment Due Date', 'Dec 21, 2026'], ['Previous Balance', '$655.20'], ['Payments', '- $400.00'], ['Other Credits', '- $31.99'], ['Transactions', '+ $241.63'], ['Interest Charged', '+ $12.61'], ['New Balance', '= $' + n2(c)], ['Credit Limit', '$5,000.00']])}${PB}
${h3('Payments, Credits and Adjustments')}${tx(['Trans Date', 'Post Date', 'Description', '>Amount'], P.map(r => [Md(r.d), Md(r.d), r.s, '- $' + n2(r.v)]))}
${h3('Transactions')}${tx(['Trans Date', 'Post Date', 'Description', '>Amount'], T.map(r => [Md(r.d), Md(r.d), r.s, (r.v > 0 ? '- $' : '$') + n2(r.v)]))}
${h3('Interest Charged')}<table class="t"><tr><td>Interest Charge on Purchases</td><td></td><td class="n">$12.61</td></tr><tr><td>Interest Charge on Cash Advances</td><td></td><td class="n">$0.00</td></tr><tr><td>Total Interest for This Period</td><td></td><td class="n">$12.61</td></tr></table>`, { card: 1 }); }

{ const L = rows(`11-02|Card purchase - Blue Bottle Coffee|-7.25
 11-02|Round-up to Vault|-0.75
 11-06|Direct deposit - LATTICE WORKS LLC|1980
 11-07|Transfer to Vault|-250
 11-19|Transfer from Vault|60
 11-21|ATM withdrawal - 7-ELEVEN|-40
 11-21|ATM fee reimbursement|3.5`), R = bank(312.4, L);
add('us-app-checking-round-ups-vault-transfers-plus-signs', 1, L, `${h1('Spending account statement')}${m('November 1 - November 30, 2026')}${kv([['Starting balance', '$312.40'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', 'Type', '>Amount', '>Balance'], R.map(r => [`${Md(r.d)}, 2026`, r.s, /urchase/.test(r.s) ? 'Purchase' : /ansfer|Round/.test(r.s) ? 'Transfer' : 'Other', (r.v < 0 ? '-$' : '+$') + n2(r.v), '$' + n2(r.b)]))}`); }

{ const L = rows(`11-01|Payment received - thank you|1642.18
 11-16|Late charge|-41.05
 11-18|Late charge waived|41.05`);
add('us-mortgage-principal-interest-escrow-columns', 1, L, `${h1('Mortgage Statement')}${m('Statement date 11/20/2026')}${kv([['Payment due date', '12/01/2026'], ['Outstanding principal', '$214,880.31'], ['Amount due', '$1,642.18']])}${h3('Transaction activity (10/21/2026 to 11/20/2026)')}
${tx(['Date', 'Description', '>Principal', '>Interest', '>Escrow', '>Total'], [['11/01/2026', L[0].s, '512.08', '716.27', '413.83', '1,642.18'], ['11/16/2026', L[1].s, '', '', '', '-41.05'], ['11/18/2026', L[2].s, '', '', '', '41.05']])}`, { note: /loan, line of credit|^Not verified/ }); }

{ const L = rows(`11-02|LOCKBOX DEPOSIT 88121|14250
 11-04|DEPOSITED ITEM RETURNED|-1250
 11-04|RETURNED DEPOSIT ITEM FEE|-15
 11-10|WIRE TRANSFER OUT HANOI TEXTILE CO|-8800.50
 11-10|WIRE TRANSFER FEE|-45
 11-20|REDEPOSITED CHECK|1250
 11-27|ACH PAYROLL BATCH 1127|-6120.88`), R = bank(22410.17, L), f = once(usS), lastDay = R.map((r, i) => i === R.length - 1 || R[i + 1].d !== r.d);
add('us-business-checking-ledger-balance-end-of-day-returned-deposit', 1, L, `${h1('Business Advantage Checking')}${m('Statement period November 1, 2026 through November 30, 2026')}${kv([['Beginning ledger balance', '$22,410.17'], ['Total credits (2)', n2(pos(L))], ['Total debits (5)', n2(neg(L))], ['Ending ledger balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Credits', '>Debits', '>Daily ledger balance'], R.map((r, i) => [f(r.d), r.s, inn(r), out(r), lastDay[i] ? n2(r.b) : '']))}`); }

{ const L = rows(`11-30|Interest Paid|18.22
 11-30|Federal Tax Withheld|-4.37
 11-21|Online Transfer to Checking x4410|-500
 11-15|Online Transfer from Checking x4410|750
 11-03|Check 118|-1200`), R = bank(9004.11, [...L].reverse()).reverse();
add('us-money-market-newest-first-backup-withholding', 1, L, `${h1('Money Market Account')}${m('Activity from 11/01/2026 to 11/30/2026')}${kv([['Beginning Balance', '$9,004.11'], ['Ending Balance', '$' + n2(R[0].b)], ['Annual Percentage Yield Earned', '2.45%']])}
${tx(['Posting Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [us(r.d), r.s, r.v < 0 ? '$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b)]))}`); }

{ const A = rows(`11-03|DELTA AIR LINES ATLANTA|-418.20
 11-12|MARRIOTT CHICAGO|-266.40`), B = rows(`11-05|STAPLES 00114|-58.19
 11-19|STAPLES 00114 RETURN|22.49`), P = rows(`11-15|PAYMENT - THANK YOU|910.75`), L = [...P, ...A, ...B], o = 910.75, c = r2(o - sum(L)), t = X => tx(['Post Date', 'Trans Date', 'Reference Number', 'Description', '>Amount'], X.map((r, i) => [usS(r.d), usS(r.d), '2469216' + (4400 + i * 7), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]));
add('us-business-card-two-employees-credits-line-total-activity', 1, L, `${h1('Business Card Statement')}${m('Statement Closing Date 11/28/2026')}${kv([['Previous Balance', '$910.75'], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/22/2026']])}
${h3('Company Account Activity')}${t(P)}${h3('J RIVERA &nbsp; Account ending 4471')}${m('Purchases $684.60 &nbsp; Credits $0.00 &nbsp; Total Activity $684.60')}${t(A)}${h3('K OSEI &nbsp; Account ending 8820')}${m('Purchases $58.19 &nbsp; Credits $22.49 &nbsp; Total Activity $35.70')}${t(B)}`, { card: 1 }); }

{ const L = rows(`11-04|SHELL 57442 UNLEADED|-61.20
 11-09|CHEVRON 00912 DIESEL|-118.44
 11-16|ACH PAYMENT|300
 11-22|EXXON 4410 UNLEADED|-57.03`), o = 412.6, c = r2(o - sum(L));
add('us-fleet-card-fuel-savings-line-ach-payment', 1, L, `${h1('Fleet Services Statement')}${m('Billing period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$412.60'], ['New balance', '$' + n2(c)], ['Payment due date', '12/20/2026'], ['Fuel savings', '$4.18']])}
${tx(['Date', 'Description', '>Gallons', '>Amount'], [['11/04', L[0].s, '17.2', '61.20'], ['11/09', L[1].s, '29.6', '118.44'], ['11/16', L[2].s, '', '-300.00'], ['11/22', L[3].s, '16.1', '57.03']])}`, { card: 1 }); }

{ const L = rows(`11-02|Opening deposit from GREEN BANK|2500
 11-14|Zelle to Maria Lopez|-120
 11-14|Zelle from Maria Lopez|120
 11-30|Interest|0.88`), R = bank(0, L);
add('us-new-account-opened-mid-month-zero-start', 1, L, `${h1('Everyday Checking')}${m('November 2, 2026 to November 30, 2026')}${m('Account opened 11/02/2026')}${kv([['Balance on Nov 2', '$0.00'], ['Balance on Nov 30', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`11-05|Withdrawal|-600
 11-12|Principal payment|250
 11-12|Finance charge payment|18.40
 11-30|Finance charge|-16.11`), R = owed(1840, L);
add('us-personal-credit-line-withdrawals-payments-balance-owed', 1, L, `${h1('Personal Line of Credit')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Previous balance', '$1,840.00'], ['New balance', '$' + n2(last(R))], ['Credit line', '$5,000.00'], ['Minimum payment due', '$55.00']])}
${tx(['Date', 'Description', '>Withdrawals', '>Payments', '>Balance'], R.map(r => [us(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, { note: LOAN }); }

{ const L = rows(`11-06|PAYMENT BY TRANSFER|150
 11-20|PAYMENT BY TRANSFER|150
 11-30|PAYMENT BY CHECK|75`), R = owed(3210.44, L);
add('us-credit-union-signature-loan-regular-savings-line-above', 1, L, `${h1('Lakeside Federal Credit Union')}${m('Member statement 11/01/2026 - 11/30/2026')}${kv([['Regular Savings 0001', '$25.00'], ['Signature Loan 0050', '$' + n2(last(R))]])}${h3('Signature Loan 0050')}
${tx(['Date', 'Description', '>Amount', '>Balance'], [['11/01', 'Previous Balance', '', '3,210.44'], ...R.map(r => [usS(r.d), r.s, sg(-r.v), n2(r.b)])])}`, { note: LOAN }); }

// ================================================================ United Kingdom
{ const L = rows(`11-02|Starling Salary BRIGHTWELL LTD|2104.33
 11-03|Rent Standing Order M KHAN|-850
 11-05|Deliveroo|-23.90
 11-05|Deliveroo Refund|23.90
 11-16|Transfer to Space Holiday|-100`), R = bank(188.02, L);
add('uk-app-bank-account-balance-column-in-out', 1, L, `${h1('Your current account statement')}${m('01/11/2026 - 30/11/2026')}${m('Sort code 60-83-71 &nbsp; Account number 11204417')}${kv([['Opening Balance', '£188.02'], ['Closing Balance', '£' + n2(last(R))]])}
${tx(['DATE', 'TYPE', 'TRANSACTION', '>IN', '>OUT', '>ACCOUNT BALANCE'], R.map(r => [uk(r.d), /Transfer/.test(r.s) ? 'SPACE' : 'FASTER PAYMENT', r.s, r.v > 0 ? '£' + n2(r.v) : '', r.v < 0 ? '£' + n2(r.v) : '', '£' + n2(r.b)]))}`); }

{ const L = rows(`11-03|CARD PAYMENT TO TESCO STORES 3221 ON 02-11-2026|-34.18
 11-06|BANK GIRO CREDIT REF HMRC CHILD BENEFIT|102.40
 11-10|UNPAID DIRECT DEBIT TO VODAFONE LTD|28
 11-10|DIRECT DEBIT PAYMENT TO VODAFONE LTD REF 7711|-28
 11-24|CASH WITHDRAWAL AT NOTEMACHINE|-60`), R = bank(74.55, L);
add('uk-current-money-in-first-unpaid-direct-debit-balance-from-previous', 1, L, `${h1('Everyday Current Account')}${m('Your account summary for 1st Nov 2026 to 30th Nov 2026')}${kv([['Balance brought forward from 31st Oct Statement', '£74.55'], ['Total money in', '£' + n2(pos(L))], ['Total money out', '£' + n2(neg(L))], ['Your balance at close of business 30th Nov 2026', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Money in', '>Money out', '>£ Balance'], [['', 'Balance brought forward from previous statement', '', '', '74.55'], ...R.map(r => [`${+D(r.d).d}th Nov`.replace('3th', '3rd'), r.s, inn(r), out(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|CO-OP GROUP FOOD LEEDS|-18.22
 11-04|JOHN LEWIS LEEDS|-240
 11-09|DIRECT DEBIT PAYMENT - THANK YOU|310.06
 11-12|JOHN LEWIS LEEDS|80
 11-25|DEFAULT FEE|-12
 11-27|INTEREST CHARGED ON PURCHASES|-6.81`), o = 612.9, c = r2(o - sum(L));
add('uk-credit-card-part-refund-without-the-word-cr-suffix', 1, L, `${h1('Your credit card statement')}${m('Statement date 28 November 2026')}${kv([['Previous balance', '£612.90'], ['New balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due by', '22 December 2026'], ['Credit limit', '£3,500.00']])}
${tx(['Transaction date', 'Posting date', 'Description', '>Amount (£)'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, { card: 1 }); }

{ const L = rows(`2026-04-06|Transfer in from previous ISA provider|12400
 2026-04-30|Interest|31.02
 2026-05-12|Withdrawal to nominated account|-500
 2026-05-31|Interest|32.44`), R = bank(0, L);
add('uk-cash-isa-transfer-in-tax-year', 1, L, `${h1('Cash ISA')}${m('Statement from 6 April 2026 to 31 May 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', '£' + n2(last(R))], ['ISA allowance used this tax year', '£0.00']])}
${tx(['Date', 'Details', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|DD BRITISH GAS|-112.60
 11-05|BGC ACME BUILDERS LTD INV 220|1480
 11-05|CHQ 100412|-250
 11-18|COMMISSION FOR PERIOD TO 31OCT|-9.75
 11-18|DD HMRC VAT|-1300.20
 11-26|BGC PATEL & SONS|400`), R = bank(-120.4, L), f = once(dM), lastDay = R.map((r, i) => i === R.length - 1 || R[i + 1].d !== r.d);
add('uk-business-current-in-and-out-of-overdraft-OD-suffix-day-end', 1, L, `${h1('Business Current Account')}${m('Statement 88 &nbsp; 1 November 2026 to 30 November 2026')}${m('Sort Code 20-44-18 &nbsp; Account Number 30114482')}
${tx(['Date', 'Particulars', '>Payments', '>Receipts', '>Balance'], [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', '120.40 OD'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), lastDay[i] ? n2(r.b) + (r.b < 0 ? ' OD' : '') : '']), ['30 Nov', 'BALANCE CARRIED FORWARD', '', '', n2(last(R)) + (last(R) < 0 ? ' OD' : '')]])}`); }

{ const L = rows(`2026-01-15|Direct Debit payment received|210.44
 2026-01-31|Interest charged|-38.12
 2026-02-15|Direct Debit returned unpaid|-210.44
 2026-02-15|Direct Debit payment received|210.44
 2026-02-28|Interest charged|-33.90
 2026-03-02|Overpayment received|1000`), R = owed(7420.18, L);
add('uk-personal-loan-annual-debit-credit-returned-payment', 1, L, `${h1('Personal Loan')}${m('Annual statement 1 January 2026 to 31 March 2026')}${kv([['Amount of credit', '£10,000.00'], ['Opening balance', '£7,420.18'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, { note: LOAN }); }

{ const A = rows(`10-05|STUDENT LOAN COMPANY|3021.50
 10-09|UNITE STUDENTS RENT|-1890`), B = rows(`11-03|SAINSBURYS S/MKTS|-22.41
 11-14|TRANSFER FROM MRS J BYRNE|150`), L = [...A, ...B], R = bank(-310.2, L), S = v => (v < 0 ? '-£' : '£') + n2(v);
add('uk-student-account-two-monthly-tables-minus-pound-balances', 1, L, `${h1('Student Current Account')}${m('Statement period 1 October 2026 to 30 November 2026')}${kv([['Start balance', '-£310.20'], ['End balance', S(last(R))], ['Arranged overdraft limit', '£1,500.00']])}
${h3('October 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.slice(0, 2).map(r => [dM(r.d), r.s, out(r) && '£' + out(r), inn(r) && '£' + inn(r), S(r.b)]))}
${h3('November 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.slice(2).map(r => [dM(r.d), r.s, out(r) && '£' + out(r), inn(r) && '£' + inn(r), S(r.b)]))}`); }

{ const L = rows(`11-03|BP LEEDS NORTH UNLEADED|-58.30
 11-10|DIRECT DEBIT|204.77
 11-17|ESSO WETHERBY DIESEL|-71.15`), o = 204.77, c = r2(o - sum(L));
add('uk-fuel-card-direct-debit-sort-code-in-footer', 1, L, `${h1('Fuel Card Account')}${m('Statement date 30/11/2026')}${kv([['Previous balance', '£204.77'], ['Balance due', '£' + n2(c)], ['Collection date', '14/12/2026']])}
${tx(['Date', 'Description', '>Litres', '>Amount'], [['03/11/2026', L[0].s, '41.6', '58.30'], ['10/11/2026', L[1].s, '', '-204.77'], ['17/11/2026', L[2].s, '46.2', '71.15']])}${m('Bank details: sort code 20-00-00, account number 55443322')}`, { card: 1 }); }

// ================================================================ Canada
{ const L = rows(`11-02|SEND E-TFR ***kQe|-75
 11-04|TIM HORTONS #44|-6.32
 11-04|PAYROLL NORTHERN FOODS|1420.18
 11-17|NSF FEE|-48
 11-17|NSF FEE REVERSAL|48
 11-30|MONTHLY ACCOUNT FEE|-10.95`), R = bank(233.17, L), lastDay = R.map((r, i) => i === R.length - 1 || R[i + 1].d !== r.d);
add('ca-chequing-date-column-after-amounts-NOV02', 1, L, `${h1('Every Day Chequing Account')}${m('Statement From - To &nbsp; NOV 01/26 - NOV 30/26')}
${tx(['Description', '>Withdrawals', '>Deposits', 'Date', '>Balance'], [['STARTING BALANCE', '', '', 'NOV01', '233.17'], ...R.map((r, i) => [r.s, out(r), inn(r), MD(r.d), lastDay[i] ? n2(r.b) : ''])])}`); }

{ const L = rows(`11-02|Direct Deposit, GOVERNMENT CANADA PRO/PMT|389.12
 11-06|Pre-Authorized Payment, ENBRIDGE GAS|-94.70
 11-13|INTERAC e-Transfer Sent|-300
 11-13|INTERAC e-Transfer Fee|-1
 11-27|Online Transfer, TF 0004#3381-220|150`), R = bank(1502.66, L);
add('ca-primary-chequing-deducted-added-closing-totals-row', 1, L, `${h1('Your Everyday Banking statement')}${m('For the period ending November 30, 2026')}${m('Primary Chequing Account # 0044 3381-998')}${box(['Opening balance ($)', 'Total amounts deducted ($)', 'Total amounts added ($)', 'Closing balance ($)'], ['1,502.66', n2(neg(L)), n2(pos(L)), n2(last(R))])}
${tx(['Date', 'Description', '>Amounts deducted from your account ($)', '>Amounts added to your account ($)', '>Balance ($)'], [['Nov 01', 'Opening balance', '', '', '1,502.66'], ...R.map(r => [`${D(r.d).mon} ${D(r.d).d}`, r.s, out(r), inn(r), n2(r.b)]), ['Nov 30', 'Closing totals', n2(neg(L)), n2(pos(L)), n2(last(R))]])}`); }

{ const A = rows(`11-02|LOBLAWS #1029 TORONTO ON|-88.12
 11-07|PRESTO AUTOLOAD TORONTO ON|-40`), B = rows(`11-09|INDIGO 288 TORONTO ON|-31.50
 11-21|INDIGO 288 TORONTO ON|31.50`), P = rows(`11-18|PAYMENT RECEIVED - THANK YOU|250`), L = [...P, ...A, ...B], o = 402.17, c = r2(o - sum(L)), t = X => tx(['TRANS DATE', 'POSTING DATE', 'DESCRIPTION', '>AMOUNT ($)'], [...X.map(r => [`${D(r.d).mon} ${D(r.d).d}`, `${D(r.d).mon} ${D(r.d).d}`, r.s, n2(r.v) + (r.v > 0 ? '-' : '')])]);
add('ca-mastercard-two-cardholders-subtotals-trailing-minus', 1, L, `${h1('World Elite Mastercard')}${m('Statement period: Oct. 29, 2026 to Nov. 28, 2026')}${kv([['Previous balance', '$402.17'], ['New balance', '$' + n2(c)], ['Minimum payment due', '$10.00'], ['Payment due date', 'Dec. 19, 2026']])}
${h3('Payments and credits')}${t(P)}${h3('Card number: XXXX XXXX XXXX 3310 &nbsp; MS A TREMBLAY')}${t(A)}${m('Subtotal for MS A TREMBLAY &nbsp; $128.12')}${h3('Card number: XXXX XXXX XXXX 3328 &nbsp; MR B TREMBLAY')}${t(B)}${m('Subtotal for MR B TREMBLAY &nbsp; $0.00')}`, { card: 1 }); }

{ const L = rows(`11-01|Retrait au guichet|-100
 11-05|Dépôt direct EMPLOI QC|1240.50
 11-19|Paiement facture HYDRO-QUEBEC|-88.14`), R = bank(610.05, L), f = v => n2(v).replace(',', ' ').replace('.', ',');
add('ca-quebec-french-headings-comma-decimals', 0, L, `${h1('Compte avec opérations')}${m('Relevé du 1 novembre 2026 au 30 novembre 2026')}
${tx(['Date', 'Description', '>Retrait', '>Dépôt', '>Solde'], [['1 NOV', 'Solde reporté', '', '', '610,05'], ...R.map(r => [`${+D(r.d).d} NOV`, r.s, r.v < 0 ? f(r.v) : '', r.v > 0 ? f(r.v) : '', f(r.b)])])}`); }

{ const L = rows(`2026-11-03|Transfer from linked account|1000
 2026-11-15|Bonus interest|4.10
 2026-11-30|Interest Paid|6.02
 2026-11-30|Transfer to linked account|-200`), R = bank(8800.5, L);
add('ca-online-savings-iso-dates-interest-rate-line', 1, L, `${h1('High Interest Savings Account')}${m('Statement period: 2026-11-01 to 2026-11-30')}${kv([['Opening balance', '$8,800.50'], ['Closing balance', '$' + n2(last(R))], ['Interest rate', '2.10%']])}
${tx(['Transaction date', 'Description', '>Amount', '>Balance'], R.map(r => [r.d, r.s, (r.v < 0 ? '($' : '$') + n2(r.v) + (r.v < 0 ? ')' : ''), '$' + n2(r.b)]))}`); }

{ const L = rows(`11-02|PRE-AUTHORIZED PAYMENT|312.50
 11-16|PRE-AUTHORIZED PAYMENT|312.50
 11-30|INTEREST|-44.10`), R = owed(8420, L);
add('ca-savings-and-credit-union-consolidation-loan-lender-signed', 1, L, `${h1('Fraser Coast Savings & Credit Union')}${m('Consolidation Loan')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${kv([['Opening balance', '$8,420.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [Md(r.d), r.s, sg(-r.v), n2(r.b)]))}`, { note: LOAN }); }

// ================================================================ Australia
{ const L = rows(`11-28|Interest Credit|41.18
 11-20|Internal Transfer to Orange Everyday|-300
 11-09|Deposit SMITH J|500
 11-02|Internal Transfer from Orange Everyday|250`), R = bank(6120.77, [...L].reverse()).reverse();
add('au-savings-newest-first-minus-in-money-out-column', 1, L, `${h1('Savings Maximiser')}${m('Statement from 01/11/2026 to 30/11/2026')}${m('BSB 923-100 &nbsp; Account number 44182201')}${kv([['Opening balance', '$6,120.77'], ['Closing balance', '$' + n2(R[0].b)], ['Total money in', '$' + n2(pos(L))], ['Total money out', '-$300.00']])}
${tx(['Date', 'Details', '>Money out $', '>Money in $', '>Balance $'], R.map(r => [uk(r.d), r.s, r.v < 0 ? '-' + n2(r.v) : '', inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-04|SALARY COASTAL HEALTH|3120.44
 11-05|TRANSFER TO HOME LOAN 889120|-2210
 11-13|EFTPOS WOOLWORTHS 1190 COOGEE|-143.05
 11-27|DIRECT DEBIT NRMA INSURANCE|-96.30`), R = bank(5210.9, L);
add('au-offset-account-linked-home-loan-line', 1, L, `${h1('Offset Account')}${m('Statement period 1 November 2026 - 30 November 2026')}${kv([['BSB', '182-512'], ['Linked home loan account', '889120'], ['Opening balance', '$5,210.90'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-03|AMPOL MASCOT|-82.10
 11-11|BPAY PAYMENT|300
 11-18|BP CONNECT TEMPE|-64.92`), o = 341.18, c = r2(o - sum(L));
add('au-fuel-card-bpay-payment-bsb-in-remittance', 1, L, `${h1('Business Fuel Card')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '$341.18'], ['Closing balance', '$' + n2(c)], ['Due date', '14/12/2026']])}
${tx(['Date', 'Description', '>Litres', '>Amount'], [['03/11/2026', L[0].s, '44.1', '82.10'], ['11/11/2026', L[1].s, '', '-300.00'], ['18/11/2026', L[2].s, '35.0', '64.92']])}${m('EFT: BSB 032-001 Account 771204')}`, { card: 1 }); }

{ const L = rows(`11-02|Visa Purchase 31Oct Bunnings 482000 Marrickville|-64.35
 11-06|Eftpos Refund 05Nov Kmart|25
 11-12|Osko Payment From A Nguyen Dinner|38.50
 11-16|Atm Withdrawal 15Nov Newtown|-100
 11-23|Periodical Payment To Savings|-50`), R = bank(402.6, L);
add('au-everyday-statement-opening-closing-rows-three-line-wrap', 1, L, `${h1('Everyday Account')}${m('Statement Period 01 Nov 2026 to 30 Nov 2026')}${m('BSB 112-879 &nbsp; Account Number 448 201 119')}
${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', 'STATEMENT OPENING BALANCE', '', '', '402.60'], ...R.map(r => [dM(r.d), r.s.replace(/^((\S+ ){2})(\S+ )/, '$1$3<br>').replace(/ (\S+)$/, '<br>$1'), out(r), inn(r), n2(r.b)]), ['30 Nov', 'CLOSING BALANCE', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-02|Drawdown to transaction account|-5000
 11-16|Repayment|800
 11-30|Interest|-46.18`), R = owed(12000, L);
add('au-line-of-credit-drawdowns-repayments-columns', 1, L, `${h1('Business Line of Credit')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$12,000.00'], ['Closing balance', '$' + n2(last(R))], ['Facility limit', '$25,000.00']])}
${tx(['Date', 'Description', '>Drawdowns', '>Repayments', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, { note: LOAN }); }

// ================================================================ New Zealand
{ const L = rows(`11-03|BP Rent Flat 4 Nov rent|-540
 11-05|DC Wages Tui Ltd Wk 44|1120.35
 11-12|AP Power co 118827 Genesis|-96.20
 11-19|DC Reversal Flat 4|540
 11-19|BP Rent Flat 4 resend|-540`), R = bank(1388.71, L);
add('nz-everyday-particulars-code-reference-columns', 1, L, `${h1('Everyday Account 01-0242-0112233-00')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '$1,388.71'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Type', 'Particulars', 'Code', 'Reference', '>Debit', '>Credit', '>Balance'], R.map(r => { const w = r.s.split(' '); return [uk(r.d), w[0], w.slice(1, 2).join(' '), w.slice(2, 3).join(' '), w.slice(3).join(' '), out(r), inn(r), n2(r.b)]; }))}`); }

{ const L = rows(`11-04|EFTPOS PAK N SAVE|-88.90
 11-10|DIRECT CREDIT WORK AND INCOME|402.15
 11-10|DISHONOUR FEE|-9
 11-24|AUTOMATIC PAYMENT TO J SMITH|-120`), R = bank(-55.3, L);
add('nz-overdrawn-OD-suffix-withdrawals-deposits-page-break', 1, L, `${h1('Freedom Account')}${m('From 1 November 2026 to 30 November 2026')}
${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'Opening Balance', '', '', '55.30 OD'], ...R.slice(0, 2).map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' OD' : '')])])}${m('Continued overleaf')}${PB}${m('Freedom Account &nbsp; Page 2 of 2')}
${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [...R.slice(2).map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' OD' : '')]), ['30 Nov', 'Closing Balance', '', '', n2(last(R))]])}`); }

// ================================================================ Ireland and euro area
{ const L = rows(`11-02|POS TESCO STORES 4418|-41.20
 11-02|365 Online TRANSFER S KELLY|-200
 11-09|DEPT SOCIAL PROTECTION|280
 11-23|SEPA DD ELECTRIC IRELAND|-87.63
 11-23|SEPA DD UNPAID ELECTRIC IRELAND|87.63`), R = bank(913.4, L), f = once(dMy), lastDay = R.map((r, i) => i === R.length - 1 || R[i + 1].d !== r.d);
add('ie-current-balance-forward-subtotal-page-two', 1, L, `${h1('Current Account')}${m('Statement date 30 Nov 2026')}${m('IBAN IE12 BOFI 9000 0112 3456 78')}
${tx(['Date', 'Transaction details', '>Payments - out', '>Payments - in', '>Balance'], [['01 Nov 2026', 'BALANCE FORWARD', '', '', '913.40'], ...R.slice(0, 3).map((r, i) => [f(r.d), r.s, out(r), inn(r), lastDay[i] ? n2(r.b) : '']), ['', 'SUBTOTAL:', '', '', n2(R[2].b)]])}${PB}
${tx(['Date', 'Transaction details', '>Payments - out', '>Payments - in', '>Balance'], [['09 Nov 2026', 'BALANCE FORWARD', '', '', n2(R[2].b)], ...R.slice(3).map((r, i) => [f(r.d), r.s, out(r), inn(r), lastDay[i + 3] ? n2(r.b) : ''])])}`); }

{ const L = rows(`11-04|SEPA Credit Transfer Muster GmbH|3200
 11-06|Card payment REWE Berlin|-54.17
 11-11|SEPA Direct Debit Vattenfall|-89
 11-13|SEPA Direct Debit return Vattenfall|89
 11-27|Account fee|-6.90`), R = bank(1250.33, L);
add('eu-girokonto-english-value-date-comma-trailing-minus', 1, L, `${h1('Current account statement')}${m('Statement period 01.11.2026 - 30.11.2026')}${kv([['Opening balance', '1.250,33 EUR'], ['Closing balance', comma(last(R)) + ' EUR']])}
${tx(['Booking date', 'Value date', 'Description', '>Amount EUR', '>Balance EUR'], R.map(r => [dot(r.d), dot(r.d), r.s, comma(r.v) + (r.v < 0 ? '-' : '+'), comma(r.b)]))}`); }

{ const L = rows(`11-02|TRANSFER FROM EUROMED SHIPPING LTD|5400
 11-05|CHEQUE 00441|-1250
 11-05|CHARGES|-3.5
 11-20|PURCHASE LIDL LIMASSOL|-66.12`), R = bank(980.15, L), S = v => n2(v).replace(',', '.').replace(/\.(\d\d)$/, ',$1');
add('eu-cyprus-debit-credit-comma-dash-dates', 1, L, `${h1('Statement of Account')}${m('Period: 01/11/2026 - 30/11/2026')}${m('IBAN CY17 0020 0128 0000 0012 0052 7600 &nbsp; Currency EUR')}
${tx(['Date', 'Description', 'Value Date', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'BALANCE BROUGHT FORWARD', '', '', '', '980,15'], ...R.map(r => [uk(r.d), r.s, uk(r.d), r.v < 0 ? S(r.v) : '', r.v > 0 ? S(r.v) : '', S(r.b)])])}`); }

{ const E = rows(`11-03|Converted EUR to USD|-500
 11-09|Received from Atelier Nord|820`), U = rows(`11-03|Converted EUR to USD|541.20
 11-12|Sent to Bright Labs Inc|-300`), L = [...E, ...U], RE = bank(1000, E), RU = bank(50, U), t = R => tx(['Date', 'Description', '>Outgoing', '>Incoming', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]));
add('eu-multi-currency-wallets-eur-usd-conversion', 1, L, `${h1('Multi-currency account statement')}${m('1 November 2026 - 30 November 2026')}${h3('EUR balance')}${m('Opening balance 1,000.00 EUR &nbsp; Closing balance ' + n2(last(RE)) + ' EUR')}${t(RE)}${h3('USD balance')}${m('Opening balance 50.00 USD &nbsp; Closing balance ' + n2(last(RU)) + ' USD')}${t(RU)}`, { note: MULTI }); }

// ================================================================ India
{ const L = rows(`11-02|UPI/430912887/swiggy@axl/Payment|-412
 11-05|NEFT-N309264418-INFOTREE SOLUTIONS-SALARY|84500
 11-05|UPI-REV/430912887/swiggy@axl|412
 11-10|ACH D- LIC OF INDIA-88127|-12350
 11-28|ATM-CASH/KORAMANGALA|-10000`), R = bank(125410.5, L);
add('in-savings-serial-value-transaction-dates-INR-columns', 1, L, `${h1('Detailed Statement')}${m('Transactions List - Savings Account 001101528841 INR')}${m('Transaction Date from 01/11/2026 to 30/11/2026')}
${tx(['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', '>Withdrawal Amount (INR )', '>Deposit Amount (INR )', '>Balance (INR )'], R.map((r, i) => [String(i + 1), uk(r.d), uk(r.d), '-', r.s, r.v < 0 ? n2(r.v).replace(/,/g, '') : '0.00', r.v > 0 ? n2(r.v).replace(/,/g, '') : '0.00', n2(r.b).replace(/,/g, '')]))}`, { bal: [125410.5, last(R)], note: /^Partly verified: 1 row/ }); }

{ const L = rows(`11-03|UPI/DR/Zomato/order|-356.25
 11-04|IMPS from Ramesh K|15000
 11-12|Chq paid 000211|-40000
 11-30|Int.Pd 01-11-2026 to 30-11-2026|212`), R = bank(68220.75, L), DC = v => `${lakh(v)}(${v < 0 ? 'Dr' : 'Cr'})`;
add('in-savings-one-column-withdrawal-dr-deposit-cr', 1, L, `${h1('Account Statement')}${m('Period : 01-11-2026 To 30-11-2026')}${m('IFSC Code KKBK0000431')}${kv([['Opening Balance', '68,220.75(Cr)'], ['Closing Balance', DC(last(R))]])}
${tx(['Date', 'Narration', 'Chq/Ref No', '>Withdrawal (Dr)/ Deposit (Cr)', '>Balance'], R.map(r => [uk(r.d).replace(/\//g, '-'), r.s, 'REF' + D(r.d).d + '77', DC(r.v), DC(r.b)]))}`); }

{ const L = rows(`11-02|To NEFT Supplier Metals P Ltd|-250000
 11-06|By RTGS Kaveri Traders|410000
 11-18|To Cash|-60000
 11-30|To Interest|-8214`), R = bank(-342118.4, L);
add('in-overdraft-current-account-to-by-dr-balances', 1, L, `${h1('Current Account - Overdraft')}${m('Statement of account from 01/11/2026 to 30/11/2026')}${m('IFSC CNRB0001122')}
${tx(['Date', 'Particulars', 'Chq No', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'Opening Balance', '', '', '', '3,42,118.40 Dr'], ...R.map(r => [uk(r.d), r.s, '', r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + (r.b < 0 ? ' Dr' : ' Cr')])])}`); }

// ================================================================ South Africa
{ const L = rows(`11-02|Online Purchase Takealot|-459
 11-02|Notification Fee|-0.35
 11-05|Payment Received S Dlamini|2000
 11-14|Cash Withdrawal Sasol Midrand|-500
 11-14|Cash Withdrawal Fee|-10`), b = [1120.55];
L.reduce((x, r) => { b.push(r2(x + r.v)); return r2(x + r.v); }, 1120.55);
add('za-savings-fee-in-its-own-column', 1, L, `${h1('Main Account Statement')}${m('From Date: 01/11/2026 &nbsp; To Date: 30/11/2026')}${kv([['Opening Balance', 'R1 120.55'], ['Closing Balance', 'R' + n2(b[5]).replace(',', ' ')]])}
${tx(['Date', 'Description', '>Money In', '>Money Out', '>Fee*', '>Balance'], [['02/11/2026', L[0].s, '', '-459.00', '-0.35', n2(b[2]).replace(',', ' ')], ['05/11/2026', L[2].s, '2 000.00', '', '', n2(b[3]).replace(',', ' ')], ['14/11/2026', L[3].s, '', '-500.00', '-10.00', n2(b[5]).replace(',', ' ')]])}${m('* Includes VAT at 15%')}`); }

{ const L = rows(`11-03|CHECKERS SANDTON|-812.40
 11-09|UBER EATS JOHANNESBURG|-186
 11-15|INTERNET PAYMENT RECEIVED|3500
 11-20|WOOLWORTHS RETURNS SANDTON|299
 11-25|FINANCE CHARGES|-91.13`), o = 6214.88, c = r2(o - sum(L));
add('za-credit-card-cr-suffix-payment-budget-line', 1, L, `${h1('Gold Credit Card Statement')}${m('Statement Period : 26 October 2026 to 25 November 2026')}${kv([['Opening Balance', '6,214.88'], ['Closing Balance', n2(c)], ['Minimum Payment Due', '310.00'], ['Credit Limit', '40,000.00'], ['Budget balance', '0.00']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'Cr' : '')]))}`, { card: 1 }); }

// ================================================================ Singapore
{ const L = rows(`11-02|FAST Payment OTHR rent|-1800
 11-10|GIRO Salary ORCHID PTE LTD|5200
 11-12|Point-of-Sale NETS FAIRPRICE|-88.45
 11-30|Interest Earned|0.71`), R = bank(3014.2, L);
add('sg-deposit-withdrawal-minus-deposit-plus-headings', 1, L, `${h1('Consolidated Statement')}${m('Account Details as at 30 Nov 2026')}${h3('Multiplier Account &nbsp; Account No. 120-441128-9')}
${tx(['Date', 'Description', '>Withdrawal (-)', '>Deposit (+)', '>Balance'], [['', 'Balance Brought Forward', '', '', 'SGD 3,014.20'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Total Balance Carried Forward:', n2(neg(L)), n2(pos(L)), n2(last(R))]])}`); }

{ const L = rows(`11-03|GRAB RIDES SINGAPORE SG|-14.20
 11-08|PAYMENT - DBS INTERNET/WIRELESS|420.55
 11-12|COURTS IPP 03/12 INSTALMENT|-99.92
 11-19|LAZADA REFUND SINGAPORE SG|45`), o = 420.55, c = r2(o - sum(L));
add('sg-credit-card-previous-balance-row-instalment-summary-table', 1, L, `${h1('Credit Cards Statement of Account')}${kv([['Statement date', '25 Nov 2026'], ['Credit limit', '$12,000.00'], ['Minimum payment', '$50.00'], ['Payment due date', '20 Dec 2026']])}
${tx(['DATE', 'DESCRIPTION', '>AMOUNT (S$)'], [['', 'PREVIOUS BALANCE', '420.55'], ...L.map(r => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]), ['', 'SUB-TOTAL:', n2(c)], ['', 'TOTAL:', n2(c)]])}
${h3('Instalment plans summary')}${tx(['Date', 'Description', '>Loan amount', '>Outstanding balance'], [['12 Sep', 'COURTS IPP 12 MONTHS', '1,199.04', '899.28']])}`, { card: 1, bal: [o, c] }); }

// ================================================================ Hard edge cases
{ const L = rows(`11-03|TRADER JOE'S #117|-52.18
 11-03|CONTINUED CARE PHARMACY|-24.60
 11-03|CONTINUED CARE PHARMACY REFUND|24.60
 11-20|PAYROLL ALDER CO|900`), o = 410, f = once(usS);
add('edge-merchant-named-continued-care-with-refund-date-once', 0, L, `${h1('Community Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$410.00'], ['Ending balance', '$' + n2(o + sum(L))]])}
${tx(['Date', 'Description', '>Withdrawals', '>Deposits'], L.map(r => [f(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`11-04|HARBOUR HOTEL|-210
 11-09|TRANSFER|210
 11-17|CORNER BOOKS|-35
 11-24|TRANSFER|35`);
add('edge-card-zero-net-month-holder-signed-payment-called-transfer', 0, L, `${h1('Visa Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Previous balance', '$180.00'], ['New balance', '$180.00'], ['Minimum payment due', '$25.00'], ['Payment due date', '12/20/2026']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(r.v)]))}`, { card: 1 }); }

{ const L = rows(`11-02|RENT|-900
 11-06|FEE A|-12
 11-06|FEE B|-23
 11-06|FEES WAIVED|35
 11-20|PAY|1500`), R = bank(700, L);
add('edge-undated-fees-and-combined-waiver-amounts-in-wrong-place', 0, L, `${h1('Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$700.00'], ['Ending balance', '$' + n2(last(R))]])}
<table class="t"><tr><th>Date</th><th>Description</th><th class="n">Withdrawals</th><th class="n">Deposits</th></tr><tr><td>11/02</td><td>RENT</td><td class="n">900.00</td><td></td></tr><tr><td colspan="4">FEE A 12.00</td></tr><tr><td colspan="4">FEE B 23.00</td></tr><tr><td colspan="4">FEES WAIVED 35.00</td></tr><tr><td>11/20</td><td>PAY</td><td></td><td class="n">1,500.00</td></tr></table>`); }

{ const L = rows(`11-02|OPENING BALANCE ADJUSTMENT CREDIT|25
 11-05|CLOSING BALANCE TRANSFER TO 8812|-25
 11-16|RENT|-700`), o = 1000;
add('edge-transactions-worded-like-opening-and-closing-balances', 0, L, `${h1('Regular Checking')}${m('Statement period 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$1,000.00'], ['Ending balance', '$300.00']])}
${tx(['Date', 'Description', '>Withdrawals', '>Deposits'], L.map(r => [usS(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`2025-12-30|FERRY TICKETS|-42
 2026-01-02|SALARY|1800
 2026-01-15|GYM|-29.99`), R = bank(500, L);
add('edge-new-year-day-month-only-no-period-printed', 0, L, `${h1('Current Account')}${m('Issued 31 January 2026')}${kv([['Opening balance', '£500.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-03|Cash deposit|300
 11-05|Card purchase Lidl|-22.15
 11-05|Card purchase Lidl|-22.15
 11-19|Direct debit Aviva|-61.40`), R = bank(150, L);
add('edge-page-two-repeats-last-row-of-page-one', 0, L, `${h1('Current Account')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£150.00'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.slice(0, 3).map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}${PB}${m('Continued from page 1')}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.slice(2).map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|Deposit|1000
 11-09|Purchase garden centre|-64.2
 11-23|Refund garden centre|64.2`), R = bank(20, L);
add('edge-monospaced-text-statement', 0, L, `<pre style="font:9pt Courier">MEMBER STATEMENT        11/01/2026 THRU 11/30/2026
PREVIOUS BALANCE                                         20.00

DATE    DESCRIPTION                     AMOUNT        BALANCE
${R.map(r => `${usS(r.d)}   ${r.s.padEnd(26)}${sg(r.v).padStart(12)}${n2(r.b).padStart(15)}`).join('\n')}

ENDING BALANCE                                        ${n2(last(R))}</pre>`); }

{ const L = rows(`11-04|Toko Buku|-150000
 11-12|Gaji|8500000`), f = v => Math.abs(v).toLocaleString('en-US');
add('edge-no-decimals-whole-currency-units', 0, L, `${h1('Savings Account')}${m('Period 01/11/2026 - 30/11/2026')}${kv([['Opening balance', '2,000,000'], ['Closing balance', '10,350,000']])}
${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['04/11/2026', L[0].s, f(L[0].v), '', '1,850,000'], ['12/11/2026', L[1].s, '', f(L[1].v), '10,350,000']])}`); }

{ const L = rows(`11-03|Groceries|-80
 11-03|Transfer to savings|-200
 11-03|Transfer from checking|200
 11-28|Interest|1.10`), C = bank(1000, L.slice(0, 2)), S = bank(3000, L.slice(2));
add('edge-two-accounts-mirror-transfer-same-headings', 0, L, `${h1('Combined Statement')}${m('Statement period 11/01/2026 - 11/30/2026')}${h3('Checking account ending 4410')}${m('Beginning balance $1,000.00 &nbsp; Ending balance $720.00')}${tx(['Date', 'Description', '>Amount', '>Balance'], C.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}
${h3('Savings account ending 5512')}${m('Beginning balance $3,000.00 &nbsp; Ending balance $3,201.10')}${tx(['Date', 'Description', '>Amount', '>Balance'], S.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}`, { note: MULTI }); }

{ const L = rows(`11-02|Payment|-80
 11-04|Payment|-45.5
 11-09|Receipt|300`), R = bank(-120, L);
add('edge-overdrawn-printed-in-angle-brackets-and-red', 0, L, `${h1('Trading Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '&lt;120.00&gt;'], ['Closing balance', '54.50']])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, r.v < 0 ? `&lt;${n2(r.v)}&gt;` : n2(r.v), r.b < 0 ? `&lt;${n2(r.b)}&gt;` : n2(r.b)]))}`); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', error: 1, detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) {
  const real = results.filter((r, i) => list[i].real), k = (A, s) => A.filter(r => r.status === s).length;
  console.log(`${list.length} probes, ${real.length} realistic (${k(real, 'correct')} correct, ${k(real, 'flagged')} flagged, ${k(real, 'silent')} silent); runner errors: ${results.filter(r => r.error).length}`);
  console.log(`right rows and signs: ${results.filter(r => r.right).length}, of which with a needless warning: ${results.filter(r => r.right && r.status === 'flagged').length}`);
  results.forEach((r, i) => { if (r.right && r.status === 'flagged') console.log(`  needless: ${list[i].name}: ${r.why.slice(0, 160)}`); });
}
console.log(`cert48: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
