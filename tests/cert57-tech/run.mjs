// cert57 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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
const css = s => `<style>${s}</style>`;
const CARD = { card: true };
const LOAN = { loan: true, just: /lenders print signs|may be a loan/i };   // a loan or credit line deserves the lender-signs note
const TWO = { just: /more than one account|accounts in|merged/i };          // two accounts or currencies in one file deserve a note
const NONE = { just: /^Not verified/ };                                    // no balance or total is printed anywhere: nothing can be checked
const NOV = m('Statement period 1 November 2026 to 30 November 2026'), NOVus = m('Statement period 11/01/2026 to 11/30/2026');

// ================================================================ United States
{ const L = rows(`11-02|SOCIAL SECURITY ADMIN|1486\n 11-03|KROGER 0418 DAYTON OH|-73.21\n 11-05|PNC BANK ATM DAYTON OH|-200\n 11-05|ATM Withdrawal Fee|-0.9\n 11-19|WALGREENS 5521 DAYTON OH|-18.44`), R = bank(212.09, L), t = ['Deposit', 'Purchase', 'ATM', 'Fee', 'Purchase'];
add('us-government-benefit-card-type-column-deposit-purchase-atm-fee', 1, L, `${h1('Federal Benefits Debit Card')}${m('Monthly statement 11/01/2026 - 11/30/2026')}${kv([['Beginning balance', '$212.09'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Type', 'Description', '>Amount', '>Balance'], R.map((r, i) => [us(r.d), t[i], r.s, usd(r.v), usd(r.b)]))}`); }

{ const sh = rows(`11-10|Transfer to Loan 0050|-210\n 11-30|Dividend Earned|0.61`), ln = rows(`11-10|Payment from Share 0000|210`), Rs = bank(1830.2, sh);
add('us-credit-union-one-file-share-savings-then-vehicle-loan-with-principal-and-interest', 1, [...sh, ...ln], `${h1('Member Statement')}${m('Statement period 11/01/2026 to 11/30/2026')}${h3('SHARE 0000 - Regular Savings')}${tx(['Date', 'Description', '>Amount', '>Balance'], [['11/01', 'Beginning Balance', '', '1,830.20'], ...Rs.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]), ['11/30', 'Ending Balance', '', n2(last(Rs))]])}${h3('LOAN 0050 - Used Vehicle')}${tx(['Date', 'Description', '>Amount', '>Interest', '>Principal', '>Balance'], [['11/01', 'Beginning Balance', '', '', '', '6,402.11'], ['11/10', 'Payment from Share 0000', '-210.00', '28.33', '181.67', '6,220.44'], ['11/30', 'Ending Balance', '', '', '', '6,220.44']])}`, { just: /more than one account|loan/i }); }

{ const L = rows(`11-15|Interest earned|38.22\n 11-15|Interest paid by transfer to checking x2204|-38.22`), R = bank(10000, L);
add('us-certificate-monthly-interest-paid-away-so-both-balances-are-equal-signed-running', 1, L, `${h1('12-Month Certificate of Deposit')}${m('November 1, 2026 through November 30, 2026')}${kv([['Beginning balance', '$10,000.00'], ['Ending balance', '$10,000.00'], ['Annual percentage yield earned', '4.68%'], ['Maturity date', '03/15/2027']])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [Md(r.d) + ', 2026', r.s, usd(r.v), usd(r.b)]))}`); }

{ const L = rows(`11-03|Late charge|42.18\n 11-03|Payment|0\n`), P1 = rows(`11-12|Payment received - thank you|1486.2\n 11-17|Late charge|-42.18\n 11-24|Late charge waived|42.18\n 11-28|Property inspection fee|-15`);
add('us-mortgage-required-form-charges-and-payments-columns-past-payments-breakdown', 1, P1, `${h1('Mortgage Statement')}${m('Statement date: 11/30/2026')}${kv([['Payment due date', '01/01/2027'], ['Amount due', '$1,501.20'], ['Outstanding principal', '$203,114.80'], ['Interest rate', '5.125%']])}${h3('Transaction activity (11/01/2026 to 11/30/2026)')}${tx(['Date', 'Description', '>Charges', '>Payments'], P1.map(r => [us(r.d), r.s, out(r, v => '$' + n2(v)), inn(r, v => '$' + n2(v))]))}${h3('Past payments breakdown')}${tx(['', '>Paid last month', '>Paid year to date'], [['Principal', '$618.02', '$6,680.10'], ['Interest', '$868.18', '$9,667.90'], ['Total', '$1,486.20', '$16,348.00']])}`, { loan: true, just: /^Not verified|loan/ }); }

{ const pay = rows(`11-09|ACH Withdrawal CHASE BANK|264.3\n 11-23|Check 1042|100`), ch = rows(`11-30|Interest|-71.16\n 11-30|Collateral Protection Insurance|-58`), L = [...pay, ...ch], c = r2(9120.4 - sum(L));
add('us-rv-loan-collateral-insurance-and-payments-by-ach-and-check-signed-by-the-lender', 1, L, `${h1('RV and Trailer Loan')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Account number', '55-20418'], ['Previous balance', '$9,120.40'], ['New balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(-r.v)]))}`, LOAN); }

{ const L = rows(`11-04|Counter deposit|640\n 11-09|Online transfer to Growth Savings x8810|-150\n 11-15|Overdraft Line Advance|100\n 11-16|CON ED BILL PAYMENT|-131.07\n 11-30|Overdraft Line Auto Payment|-25`), R = bank(48.6, L);
add('us-checking-with-an-overdraft-line-summary-box-and-advance-row', 1, L, `${h1('Regular Checking')}${m('November 1 - November 30, 2026')}${kv([['Opening balance', '$48.60'], ['Closing balance', usd(last(R))]])}<div class="box">${kv([['Checking Plus overdraft line: credit limit', '$500.00'], ['Line balance owed', '$75.42'], ['Minimum payment due', '$25.00']])}</div>${tx(['Date', 'Description', '>Amount Subtracted', '>Amount Added', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, { just: /line of credit/i }); }

{ const g = rows(`11-04|Payment from Hana Weiss|96.8\n 11-11|Payment from Tomas Roy|145.25\n 11-18|Refund to Hana Weiss|-29.04\n 11-25|Transfer to bank account|-200`), R = bank(31.4, g);
add('us-online-payments-business-account-gross-fee-net-and-balance-columns', 1, g, `${h1('Merchant Account Statement')}${m('November 1, 2026 - November 30, 2026')}${tx(['Date', 'Description', '>Gross', '>Fee', '>Net', '>Balance'], R.map((r, i) => [us(r.d), r.s, ['100.00', '150.00', '-30.00', '-200.00'][i], ['-3.20', '-4.75', '0.96', '0.00'][i], sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`11-02|Opening deposit|25\n 11-06|Direct deposit GUSTO PAY|780.4\n 11-09|Lyft|-14.22\n 11-13|Savings round-up|-0.78\n 11-13|Chipotle|-13.22\n 11-20|Card replacement fee|-5\n 11-20|Card replacement fee credit|5`), c = sum(L);
add('us-new-checking-opened-this-month-no-beginning-balance-line-only-an-ending-balance', 1, L, `${h1('Everyday Checking')}${m('Account opened 11/02/2026')}${NOVus}${kv([['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}`, NONE); }

{ const pay = rows(`11-10|MOBILE PAYMENT|300`), cr = rows(`11-20|HOME DEPOT #0421 RETURN|64.1`), ch = rows(`11-04|HOME DEPOT #0421|-164.1\n 11-15|PUGET SOUND ENERGY AUTOPAY|-88.7\n 11-22|DOLLAR TREE|-9.35`), int = rows(`11-30|Interest Charge on Purchases|-6.02`), L = [...pay, ...cr, ...ch, ...int], c = r2(702.5 - sum(L)), T = R => tx(['Date', 'Description of Transaction', '>Amount'], R.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-card-every-amount-unsigned-under-payments-credits-purchases-interest-headings', 1, L, `${h1('Platinum Visa Statement')}${m('Statement Period 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$702.50'], ['Payments', '$300.00'], ['Credits', '$64.10'], ['Purchases', '$262.15'], ['Interest Charged', '$6.02'], ['New Balance', usd(c)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/25/2026']])}${h3('Payments')}${T(pay)}${h3('Credits')}${T(cr)}${h3('Purchases')}${T(ch)}${h3('Interest Charged')}${T(int)}`, CARD); }

{ const L = rows(`11-05|LOCKBOX DEPOSIT 118 ITEMS|18240.55\n 11-06|WIRE OUT REF 6110423 KESTREL SUPPLY|-7600\n 11-06|WIRE FEE|-25\n 11-13|LOCKBOX DEPOSIT 97 ITEMS|14005.1\n 11-13|DEPOSITED ITEM RETURNED|-412\n 11-20|PAYROLL FUNDING BATCH 22|-16310.77`), R = bank(6204, L);
add('us-commercial-checking-amounts-over-ten-thousand-date-weekday-line-and-ledger-rows', 1, L, `${css('body{font-family:Courier,monospace;font-size:8pt}')}${h1('COMMERCIAL ANALYSIS CHECKING')}${m('STATEMENT DATE 11/30/26')}${kv([['BALANCE LAST STATEMENT', '6,204.00'], ['BALANCE THIS STATEMENT', n2(last(R))]])}${tx(['DATE', 'DESCRIPTION', '>DEBITS', '>CREDITS', '>BALANCE'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

// ================================================================ United Kingdom
{ const L = rows(`11-02|CR  ACME LTD WAGES|1610.2\n 11-02|DD  THAMES WATER|-38.4\n 11-09|VIS BOOTS 1182 READING|-21.55\n 11-14|DR  TOTAL INTEREST TO 13NOV2026|-4.12\n 11-14|DR  TOTAL CHARGES TO 13NOV2026|-6\n 11-23|CR  REFUND OF CHARGES|6`), R = bank(-320.4, L), f = once(d => dM(d) + ' 26');
add('uk-current-code-before-details-total-interest-and-total-charges-rows-date-once-day-balance-D', 1, L, `${h1('Your Current Account details')}${m('1 November to 30 November 2026')}${kv([['Opening Balance', '320.40 D'], ['Payments In', n2(1616.2)], ['Payments Out', n2(70.07)], ['Closing Balance', n2(last(R))]])}${tx(['Date', 'Payment type and details', '>Paid out', '>Paid in', '>Balance'], [['31 Oct 26', 'BALANCE BROUGHT FORWARD', '', '', '320.40 D'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b) + (r.b < 0 ? ' D' : '')]), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|DIRECT DEBIT PAYMENT - THANK YOU|412.8\n 11-07|JOHN LEWIS OXFORD ST|-129\n 11-12|JOHN LEWIS OXFORD ST REFUND|129\n 11-19|TRAINLINE LONDON|-46.7`), c = r2(412.8 - sum(L));
add('uk-charge-card-CR-printed-on-its-own-line-under-the-amount', 1, L, `${h1('Preferred Rewards Card')}${m('Statement of account 1 November 2026 to 30 November 2026')}${kv([['Previous Balance', '£412.80'], ['New Credits', '£541.80'], ['New Debits', '£175.70'], ['Closing Balance', '£' + n2(c)], ['Minimum payment', '£25.00'], ['Payment due date', '14 December 2026']])}${tx(['Transaction Date', 'Process Date', 'Transaction Details', '>Amount £'], L.map(r => [Md(r.d), Md(r.d), r.s, n2(r.v) + (r.v > 0 ? '<br>CR' : '')]))}`, CARD); }

{ const pay = rows(`11-05|Direct Debit M OKAFOR|248.6`), ch = rows(`11-30|Interest|-39.18\n 11-30|Service plan|-22`), L = [...pay, ...ch], c = r2(7310 - sum(L)), T = R => tx(['Date', 'Details', '>Amount'], R.map(r => [dMy(r.d), r.s, gbp(-r.v)]));
add('uk-conditional-sale-van-sections-payments-received-and-charges-with-a-service-plan-lender-signed', 1, L, `${h1('Your Conditional Sale Agreement')}${m('1 November 2026 to 30 November 2026')}${kv([['Agreement number', 'VN 204418'], ['Opening balance', '£7,310.00'], ['Closing balance', gbp(c)]])}${h3('Payments received')}${T(pay)}${h3('Interest and charges')}${T(ch)}`, LOAN);
const pay2 = rows(`11-05|Direct Debit M OKAFOR|248.6`), ch2 = rows(`11-30|Interest|-39.18\n 11-30|Payment protection insurance|-14.2`), L2 = [...pay2, ...ch2], c2 = r2(7310 - sum(L2));
add('uk-home-improvement-loan-sections-payments-received-and-interest-and-insurance-lender-signed', 1, L2, `${h1('Your Home Improvement Loan')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£7,310.00'], ['Closing balance', gbp(c2)]])}${h3('Payments received')}${T(pay2)}${h3('Interest and insurance')}${T(ch2)}`, LOAN);
const L3 = rows(`11-05|Direct Debit M OKAFOR|248.6\n 11-12|Cheque 100233|300\n 11-30|Interest|-39.18\n 11-30|Service plan|-22`), R3 = owed(7310, L3);
add('uk-hire-purchase-car-direct-debit-and-a-cheque-with-a-service-plan-running-lender-signed', 1, L3, `${h1('Hire Purchase Agreement')}${m('1 November 2026 to 30 November 2026')}${kv([['Agreement number', 'HP 77120'], ['Opening balance', '£7,310.00'], ['Closing balance', gbp(last(R3))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R3.map(r => [dMy(r.d), r.s, gbp(-r.v), gbp(r.b)]))}`, LOAN); }

{ const L = rows(`11-02|DIRECT DEBIT SEVERN TRENT|-41.3\n 11-05|DIRECT DEBIT BRISTOL CITY COUNCIL|-164\n 11-16|DIRECT DEBIT OCTOPUS ENERGY|-97.25\n 11-30|INTEREST|1.86`), R = bank(2200, L);
add('uk-joint-bills-account-only-direct-debits-out-and-interest-in-with-columns', 1, L, `${h1('Joint Current Account')}${NOV}${kv([['Opening balance', '£2,200.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|FPI FLAT 1 SERVICE CHARGE|320\n 11-02|FPI FLAT 2 SERVICE CHARGE|320\n 11-04|FPO CLEANCO LTD|-140\n 11-10|DD ZURICH BUILDINGS|-212.6\n 11-18|FPI FLAT 3 SERVICE CHARGE|320`), R = bank(1804.4, L);
add('uk-residents-company-business-account-where-every-receipt-is-a-service-charge', 1, L, `${h1('Business Current Account')}${m('Ashdown Court (Residents) Ltd &nbsp; Sort code 20-11-43 &nbsp; Account 63011872')}${NOV}${kv([['Balance brought forward', '£1,804.40'], ['Balance carried forward', gbp(last(R))]])}${tx(['Date', 'Details', '>Payments', '>Receipts', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|MEMBERSHIP FEE A JONES|45\n 11-03|MEMBERSHIP FEE P SINGH|45\n 11-12|PITCH HIRE BOROUGH COUNCIL|-60\n 11-20|MEMBERSHIP FEE K LOWE|45\n 11-27|KIT DIRECT LTD|-88.5`), R = bank(310, L);
add('uk-sports-club-treasurer-account-membership-fees-received-signed-amounts', 1, L, `${h1('Community Account')}${m('Hollin Bank Netball Club')}${NOV}${kv([['Opening balance', '£310.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, gbp(r.v), gbp(r.b)]))}`); }

{ const L = rows(`11-03|LOAN DRAWDOWN 60114|15000\n 11-04|FASTER PAYMENT TO WELDTECH MACHINES|-14200\n 11-11|DD HMRC VAT|-612.4\n 11-30|MONTHLY ACCOUNT FEE|-8.5`), R = bank(2110, L);
add('uk-business-current-account-receives-a-loan-drawdown-as-its-only-money-in', 1, L, `${h1('Business Current Account')}${NOV}${kv([['Opening balance', '£2,110.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|Top-Up by *4471|100\n 11-06|Deliveroo|-21.4\n 11-14|To Pocket GBP Holidays|-40\n 11-22|From Pocket GBP Holidays|15`), R = bank(12.8, L);
add('uk-money-app-with-a-reverted-payments-table-after-the-completed-ones', 1, L, `${h1('GBP Statement')}${m('Generated on 1 Dec 2026')}${tx(['Product', '>Opening balance', '>Money out', '>Money in', '>Closing balance'], [['Account (Current Account)', '£12.80', '£61.40', '£115.00', gbp(last(R))]])}${h3('Account transactions from 1 November 2026 to 30 November 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [`${+D(r.d).d} ${D(r.d).mon} ${D(r.d).y}`, r.s, out(r, gbp), inn(r, gbp), gbp(r.b)]))}${h3('Reverted from 1 November 2026 to 30 November 2026')}${tx(['Start date', 'Description', '>Money out', '>Money in'], [['9 Nov 2026', 'Uber', '£11.20', ''], ['17 Nov 2026', 'Hotel deposit', '£80.00', '']])}`, { just: /not read|reverted/i }); }

{ const o = rows(`11-02|Winter coat 4481|-85\n 11-02|Boots 1170|-60`), rt = rows(`11-13|Boots 1170 returned|60`), pay = rows(`11-20|Debit card payment|50`), i = rows(`11-30|Interest|-7.44`), L = [...o, ...rt, ...pay, ...i], c = r2(231.8 - sum(L)), T = R => tx(['Date', 'Item', '>Amount'], R.map(r => [dMy(r.d), r.s, gbp(Math.abs(r.v))]));
add('uk-catalogue-shopping-account-ordered-returned-payments-and-interest-sections-unsigned', 1, L, `${h1('Your Shopping Account')}${m('Statement date 30 November 2026')}${kv([['Previous balance', '£231.80'], ['New balance', gbp(c)], ['Credit limit', '£900.00'], ['Minimum payment', '£16.00'], ['Payment due date', '20 December 2026']])}${h3('Items ordered')}${T(o)}${h3('Items returned')}${T(rt)}${h3('Payments received')}${T(pay)}${h3('Interest')}${T(i)}`, CARD); }

{ const L = rows(`11-03|Grandparent gift by standing order|50\n 11-17|Contribution by debit card|250\n 11-30|Interest added|6.12`), R = bank(2904.11, L);
add('uk-junior-cash-isa-only-money-in-with-allowance-used-line', 1, L, `${h1('Junior Cash ISA')}${NOV}${kv([['Opening balance', '£2,904.11'], ['Closing balance', gbp(last(R))], ['Allowance used this tax year', '£1,350.00'], ['Allowance left', '£7,650.00']])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, gbp(r.v), gbp(r.b)]))}`); }

// ================================================================ Canada
{ const L = rows(`11-02|PRE-AUTHORIZED PAYMENT MORTGAGE SEGMENT|-1240.15\n 11-06|TRANSFER FROM CHEQUING|1800\n 11-19|HOME RENO DEPOT|-2115.4\n 11-30|INTEREST CHARGED|-96.31`), R = owed(18400, L);
add('ca-home-equity-plan-revolving-portion-then-a-fixed-term-portion-summary', 1, L, `${h1('Home Equity Line Plan')}${m('Statement period NOV 01/26 to NOV 30/26')}${h3('Revolving portion')}${kv([['Opening balance', '$18,400.00'], ['Closing balance', usd(last(R))], ['Credit limit', '$60,000.00']])}${tx(['Date', 'Description', '>Withdrawals ($)', '>Payments ($)', '>Balance owing ($)'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}${h3('Fixed term portion 01')}${kv([['Principal outstanding', '$142,310.77'], ['Interest rate', '4.390%'], ['Maturity date', 'MAY 01/29']])}`, LOAN); }

{ const L = rows(`11-02|Automatic Deposit PENSION PLAN|812.44\n 11-04|Point of Sale - Interac RETAIL PURCHASE 000412 FRESHCO|-61.08\n 11-04|E-TRANSFER 0104411 Mia Roy|-120\n 11-20|Service Charge ADD TXN 1 @ $1.25|-1.25\n 11-20|Service Charge DISCOUNT|1.25`), R = bank(904.02, L), f = once(Md);
add('ca-senior-chequing-service-charge-and-equal-discount-balance-only-when-the-day-ends', 1, L, `${h1('Smart Account for Seniors')}${m('For Nov 1 to Nov 30, 2026')}${kv([['Opening balance on Nov 1, 2026', '$904.02'], ['Withdrawals', '- 182.33'], ['Deposits', '+ 813.69'], ['Closing balance on Nov 30, 2026', '= ' + usd(last(R))]])}${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Nov 1', 'Opening balance', '', '', '$904.02'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)]), ['', 'Closing balance', '', '', usd(last(R))]])}`); }

{ const L = rows(`11-03|Advance|-3000\n 11-15|Payment|275\n 11-30|Interest|-41.9\n 11-30|Creditor insurance premium|-11.25`), c = r2(8200 - sum(L));
add('ca-farm-credit-line-single-column-DR-for-borrowing-CR-for-payments-no-running', 1, L, `${h1('Agri Credit Line')}${m('Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', '8,200.00 DR'], ['New balance', n2(c) + ' DR']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [Md(r.d), r.s, n2(r.v) + (r.v < 0 ? ' DR' : ' CR')]))}`, LOAN); }

{ const L = rows(`11-03|LOBLAWS #1021 TORONTO ON|-88.1\n 11-05|PAYMENT RECEIVED - THANK YOU|640\n 11-09|PRESTO AUTOLOAD TORONTO ON|-40\n 11-17|LOBLAWS #1021 TORONTO ON|-88.1\n 11-18|LOBLAWS #1021 TORONTO ON|88.1\n 11-26|PURCHASE INTEREST|-3.3`), c = r2(640 - sum(L));
add('ca-world-elite-card-refund-named-exactly-like-two-equal-purchases-dollar-minus-suffix', 1, L, `${h1('World Elite Mastercard')}${m('Statement date: November 30, 2026')}${kv([['Previous balance', '$640.00'], ['New balance', '$' + n2(c)], ['Minimum payment', '$10.00'], ['Payment due date', 'December 21, 2026'], ['Credit limit', '$8,000.00']])}${tx(['Trans. date', 'Post date', 'Description', '>Amount'], L.map(r => [Md(r.d).toUpperCase(), Md(r.d).toUpperCase(), r.s, '$' + n2(r.v) + (r.v > 0 ? '-' : '')]))}`, CARD); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-02|SALARY FERNHILL PTY LTD|2840.5\n 11-03|HOME LOAN REPAYMENT 0042118|-1960\n 11-12|WOOLWORTHS 3341 GEELONG|-141.88\n 11-24|HOME LOAN REDRAW 0042118|500`), R = bank(6120.7, L);
add('au-home-loan-offset-account-salary-in-repayment-out-and-interest-saved-line', 1, L, `${h1('Home Loan Offset Account')}${m('BSB 063-118 &nbsp; Account 1044 8812')}${NOV}${kv([['Opening balance', '$6,120.70'], ['Closing balance', usd(last(R))], ['Home loan interest saved this month', '$31.22']])}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-02|Kmart Online|-64\n 11-09|Repayment - Visa Debit 8821|40\n 11-16|Bunnings Marion|-131.5\n 11-30|Monthly account fee|-9.95\n 11-30|Monthly account fee waived|9.95`), R = owed(212, L);
add('au-pay-later-wallet-purchases-plus-repayments-minus-with-an-equal-fee-waiver-running', 1, L, `${h1('Pay Later Wallet')}${m('Statement for 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$212.00'], ['Closing balance', usd(last(R))], ['Account limit', '$1,000.00'], ['Minimum monthly repayment', '$40.00']])}${tx(['Date', 'Description', '>Amount', '>Balance owing'], R.map(r => [dMy(r.d), r.s, usd(-r.v), usd(r.b)]))}`, { card: true, just: /lenders print signs|may be a loan|card/i }); }

{ const L = rows(`11-02|EFTPOS COUNTDOWN|-52.4\n 11-02|EFTPOS COUNTDOWN|-52.4\n 11-02|EFTPOS COUNTDOWN|52.4\n 11-13|DIRECT CREDIT IRD WFF|311\n 11-29|AP RENT 12 KOWHAI ST|-480`), R = bank(702.15, L);
add('nz-everyday-duplicate-eftpos-and-its-reversal-same-day-same-words-running', 1, L, `${h1('Everyday Account')}${m('Statement period 01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$702.15'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Transaction type and details', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-04|Loan advance|-6500\n 11-04|Establishment fee|-150\n 11-18|Direct debit T WAAKA|212.8\n 11-30|Interest|-54.07\n 11-30|Loan protection|-9.6`), R = owed(0, L);
add('nz-personal-lending-first-month-advance-protection-and-named-direct-debit-debit-credit-columns', 1, L, `${h1('Personal Lending')}${m('Statement 01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$0.00'], ['Closing balance', '-' + usd(last(R))]])}${tx(['Date', 'Details', '>Debits', '>Credits', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), '-' + n2(r.b)]))}`, LOAN); }

// ================================================================ Ireland and the euro area
{ const sh = rows(`11-06|Lodgement - Payroll|120\n 11-20|Transfer to loan|-85`), ln = rows(`11-20|Repayment|85\n 11-30|Loan interest|-13.4`), Rs = bank(1410, sh), Rl = owed(2300, ln);
add('ie-credit-union-share-account-table-then-loan-account-table', 1, [...sh, ...ln], `${h1('Member Statement')}${m('Period 1 November 2026 to 30 November 2026')}${h3('Share Account')}${tx(['Date', 'Details', '>Withdrawals', '>Lodgements', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '1,410.00'], ...Rs.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}${h3('Loan Account')}${tx(['Date', 'Details', '>Interest/Drawdown', '>Repayments', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '2,300.00'], ...Rl.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`, { just: /more than one account|loan/i }); }

{ const L = rows(`11-03|POS SKLAVENITIS LARNACA|-44.3\n 11-05|SALARY PETROU LTD|1720\n 11-12|JCC LIMASSOL PARKING|-3.5\n 11-27|STANDING ORDER RENT|-650`), R = bank(388.9, L);
add('eu-cyprus-current-value-date-column-between-credit-and-balance', 1, L, `${h1('Statement of Account')}${m('IBAN CY17 0020 0128 0000 0012 0052 7600')}${m('Period: 01/11/2026 - 30/11/2026 &nbsp; Currency: EUR')}${tx(['Date', 'Description', '>Debit', '>Credit', 'Value Date', '>Balance'], [['01/11/2026', 'BALANCE BROUGHT FORWARD', '', '', '', '388.90'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), uk(r.d), n2(r.b)])])}`); }

{ const g = []; for (let i = 30; i >= 19; i--) { g.push({ d: '2026-11-' + i, s: 'Service fee', v: -0.03 }); g.push({ d: '2026-11-' + i, s: 'Interest earned', v: 0.21 }); if (i === 24) g.push({ d: '2026-11-24', s: 'Deposit', v: 500 }); } const R = bank(3100, [...g].reverse()).reverse();
add('eu-app-instant-savings-daily-interest-and-fee-rows-newest-first', 1, g, `${h1('Instant Access Savings')}${m('EUR statement 19 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '€3,100.00'], ['Closing balance', eur(R[0].b)]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [`${D(r.d).mon} ${+D(r.d).d}, ${D(r.d).y}`, r.s, out(r, eur), inn(r, eur), eur(r.b)]))}`); }

{ const L = rows(`11-02|Ferry Travemuende|-86\n 11-07|Hotel Skanstull Stockholm|-120.45\n 11-19|Payment received|310\n 11-23|Hotel Skanstull Stockholm cancelled|120.45`), c = r2(310 - sum(L)), o = ['', '1,340.00 SEK', '', '1,340.00 SEK'];
add('eu-credit-card-original-currency-amount-column-before-the-euro-amount', 1, L, `${h1('Gold Credit Card')}${m('Billing period 01.11.2026 - 30.11.2026')}${kv([['Previous balance', '-310.00 EUR'], ['New balance', '-' + n2(c) + ' EUR'], ['Credit limit', '5,000.00 EUR']])}${tx(['Date', 'Description', '>Original amount', '>Amount in EUR'], L.map((r, i) => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, o[i], sg(r.v)]))}`, CARD); }

{ const L = rows(`11-02|Instalment|640\n 11-30|Interest|-188.42\n 11-30|Account fee|-3.9`), R = owed(74210.5, L);
add('eu-austria-housing-loan-euro-comma-balances-with-minus-instalment-positive', 1, L, `${h1('Housing Loan Account')}${m('Statement 11/2026 &nbsp; 01.11.2026 - 30.11.2026')}${kv([['Previous balance', '-' + comma(74210.5) + ' EUR'], ['New balance', '-' + comma(last(R)) + ' EUR']])}${tx(['Booking date', 'Text', '>Amount', '>Balance'], R.map(r => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, (r.v < 0 ? '-' : '+') + comma(r.v), '-' + comma(r.b)]))}`, LOAN); }

{ const e = rows(`11-03|Converted from USD|184.2\n 11-09|Rent Luxembourg|-150`), u = rows(`11-03|Converted to EUR|-200\n 11-17|Invoice 88 Alder LLC|950`), Re = bank(60, e), Ru = bank(410, u), T = R => tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]));
add('eu-luxembourg-multi-currency-current-account-eur-then-usd-with-a-conversion', 1, [...e, ...u], `${h1('Multi-currency Current Account')}${m('1 November 2026 to 30 November 2026')}${h3('EUR account')}${kv([['Opening balance', '60.00'], ['Closing balance', n2(last(Re))]])}${T(Re)}${h3('USD account')}${kv([['Opening balance', '410.00'], ['Closing balance', n2(last(Ru))]])}${T(Ru)}`, TWO); }

// ================================================================ India
{ const L = rows(`11-02|NEFT RENT FLAT 12B S IYER|42000\n 11-05|MOBILE BANKING OWN TRF TO NRE XX4410|-30000\n 11-30|INT.PD 01-11-26 TO 30-11-26|1184\n 11-30|TDS ON INTEREST 31.2%|-369.41`), R = bank(218450.75, L);
add('in-nro-savings-rent-received-and-tax-deducted-on-interest', 1, L, `${h1('NRO Savings Account Statement')}${m('IFSC: SOUB0000412 &nbsp; Period: 01-11-2026 to 30-11-2026')}${tx(['Date', 'Particulars', 'Chq No', '>Withdrawal', '>Deposit', '>Balance'], [['01-11-2026', 'Opening Balance', '', '', '', lakh(218450.75)], ...R.map(r => [`${D(r.d).d}-${D(r.d).m}-2026`, r.s, '-', out(r, lakh), inn(r, lakh), lakh(r.b)]), ['', 'Closing Balance', '', '', '', lakh(last(R))]])}`); }

{ const L = rows(`11-03|DISBURSEMENT TRANCHE 2|-500000\n 11-05|EMI NOV 26 NACH HDFC|38200\n 11-30|INTEREST DEBITED|-29114.2\n 11-30|PROPERTY INSURANCE|-4120`), R = owed(3120000, L);
add('in-home-loan-ledger-tranche-emi-insurance-debit-credit-with-Dr-balance', 1, L, `${h1('Home Loan Account Statement')}${m('From 01/11/2026 To 30/11/2026')}${tx(['Txn Date', 'Particulars', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'Opening Balance', '', '', lakh(3120000) + ' Dr'], ...R.map(r => [uk(r.d), r.s, out(r, lakh), inn(r, lakh), lakh(r.b) + ' Dr'])])}`, LOAN); }

{ const L = rows(`11-04|UPI/BLINKIT/6611@ybl|-412\n 11-06|UPI/REV/BLINKIT/6611@ybl|412\n 11-10|SAL CREDIT NOV ORBIT SYSTEMS|86500\n 11-12|ATM WDL MG ROAD BLR|-5000`), R = bank(15210.4, L);
add('in-savings-one-withdrawal-dr-deposit-cr-column-with-the-mark-in-brackets', 1, L, `${h1('Savings Account')}${m('Period : 01-Nov-2026 To 30-Nov-2026')}${tx(['Date', 'Narration', 'Chq/Ref No', '>Withdrawal (Dr)/ Deposit (Cr)', '>Balance'], R.map((r, i) => [`${D(r.d).d}-${D(r.d).mon}-2026`, r.s, 'UPI-63' + (18840 + i), lakh(r.v) + (r.v < 0 ? '(Dr)' : '(Cr)'), lakh(r.b) + '(Cr)']))}${kv([['Opening balance', lakh(15210.4)], ['Closing balance', lakh(last(R))]])}`); }

// ================================================================ South Africa and Singapore
{ const L = rows(`11-01|INSTALMENT DEBIT ORDER|9120\n 11-15|HOMEOWNERS INSURANCE PREMIUM|-512.3\n 11-30|INTEREST ON DAILY BALANCE|-7411.08\n 11-30|SERVICE FEE|-69`), R = owed(812400.55, L), z = v => 'R' + n2(v).replace(/,/g, ' ');
add('za-home-loan-instalment-insurance-interest-and-service-fee-signed-by-the-lender', 1, L, `${h1('Home Loan Statement')}${m('Statement period: 1 November 2026 to 30 November 2026')}${kv([['Opening balance', z(812400.55)], ['Closing balance', z(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-' : '') + z(-r.v), z(r.b)]))}`, LOAN); }

{ const L = rows(`11-02|PREPAID ELECTRICITY 0418|-300\n 11-02|FEE - PREPAID ELECTRICITY|-1.5\n 11-06|PAYSHAP FROM N DUBE|450\n 11-19|CASH DEP ATM 1182|1000\n 11-19|CASH DEPOSIT FEE|-15`), R = bank(812.3, L);
add('za-savings-pocket-prepaid-electricity-with-a-fee-row-after-each-and-a-category-column', 1, L, `${h1('Main Account Statement')}${m('01/11/2026 to 30/11/2026')}${kv([['Opening Balance', 'R812.30'], ['Closing Balance', 'R' + n2(last(R))]])}${tx(['Date', 'Description', 'Category', '>Money In', '>Money Out', '>Balance'], R.map((r, i) => [uk(r.d), r.s, ['Electricity', 'Fees', 'Other Income', 'Cash', 'Fees'][i], inn(r), r.v < 0 ? sg(r.v) : '', n2(r.b)]))}`); }

{ const L = rows(`11-03|GIRO SALARY LIM TRADING|4200\n 11-05|FAST PAYMENT TAN WEI|-650\n 11-28|360 BONUS INTEREST SALARY|42.15\n 11-28|360 BONUS INTEREST SPEND|12.3\n 11-30|INTEREST CREDIT|0.86`), R = bank(8120.05, L), g = d => `${D(d).d} ${D(d).mon.toUpperCase()}`;
add('sg-savings-bonus-interest-rows-then-a-total-withdrawals-deposits-row-and-average-balance', 1, L, `${h1('360 ACCOUNT')}${m('1 NOV 2026 TO 30 NOV 2026')}${tx(['Transaction Date', 'Value Date', 'Description', 'Cheque', '>Withdrawal', '>Deposit', '>Balance'], [['', '', 'BALANCE B/F', '', '', '', '8,120.05'], ...R.map(r => [g(r.d), g(r.d), r.s, '', out(r), inn(r), n2(r.b)]), ['', '', 'BALANCE C/F', '', '', '', n2(last(R))], ['', '', 'Total Withdrawals/Deposits', '', '650.00', '4,255.31', ''], ['', '', 'Average Balance', '', '', '', '10,233.18']])}`); }

{ const j = rows(`11-04|TELEGRAPHIC TRANSFER IN|250000\n 11-12|PAYMENT KYOTO SUPPLIES|-88000\n 11-12|CABLE CHARGE|-3500`), R = bank(100000, j), y = v => Math.abs(v).toLocaleString('en-US');
add('sg-japanese-yen-current-account-whole-numbers-without-cents', 1, j, `${h1('Foreign Currency Current Account - JPY')}${m('01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'BALANCE B/F', '', '', '100,000'], ...R.map(r => [dM(r.d), r.s, out(r, y), inn(r, y), y(r.b)])])}`); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|Coffee cart|-4.5\n 11-02|Payroll|900\n 11-05|Garage|-210\n 11-05|Garage refund|210\n 11-18|Rent|-600`), R = bank(300, L), days = [...new Set(L.map(r => r.d))], W = { '02': 'Monday', '05': 'Thursday', '18': 'Wednesday' };
add('edge-date-as-a-heading-row-inside-the-table-then-time-and-details', 0, L, `${h1('Spending Account')}${NOV}${kv([['Opening balance', '$300.00'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], days.flatMap(d => [[`${W[D(d).d]} ${+D(d).d} November 2026`, '', '', ''], ...R.filter(r => r.d === d).map(r => ['', r.s, sg(r.v), n2(r.b)])]))}`); }

{ const L = rows(`11-03|Card purchase|-20\n 11-04|Direct credit|75.5\n 11-20|Card purchase|-31.25`), R = bank(140, L);
add('edge-statement-with-no-column-headings-at-all', 0, L, `${h1('Account summary')}${NOV}${kv([['Opening balance', '£140.00'], ['Closing balance', gbp(last(R))]])}<table class="t">${R.map(r => `<tr><td>${dMy(r.d)}</td><td>${r.s}</td><td class="n">${sg(r.v)}</td><td class="n">${n2(r.b)}</td></tr>`).join('')}</table>`); }

{ const L = rows(`11-03|Card purchase|-20\n 11-04|Direct credit|75.5\n 11-20|Card purchase|-31.25`), R = bank(140, L);
add('edge-table-printed-sideways-turned-ninety-degrees', 0, L, `<div style="transform:rotate(90deg);transform-origin:top left;position:absolute;left:640px;top:20px;width:900px">${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}</div>`); }

{ const L = rows(`11-03|Gym|-30\n 11-04|Gym|30\n 11-10|Salary|1000\n 11-20|Rent|-700`), R = bank(1500, L), q = v => n2(v).replace(/,/g, '’');
add('edge-swiss-franc-account-apostrophe-thousands', 0, L, `${h1('Private Account CHF')}${m('01.11.2026 - 30.11.2026')}${kv([['Opening balance', 'CHF 1’500.00'], ['Closing balance', 'CHF ' + q(last(R))]])}${tx(['Date', 'Text', '>Debit', '>Credit', '>Balance'], R.map(r => [`${D(r.d).d}.${D(r.d).m}.2026`, r.s, out(r, q), inn(r, q), q(r.b)]))}`); }

{ const L = rows(`11-02|Standing order rent|-800\n 11-02|Refund council|45\n 11-02|Council tax|-45\n 11-14|Wages|1900`), c = r2(1000 + sum(L)), t = ['D', 'C', 'D', 'C'];
add('edge-debit-credit-letter-in-its-own-type-column-no-running-balance-equal-pair', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '1,000.00'], ['Closing balance', n2(c)]])}${tx(['Date', 'Description', 'Type', '>Amount'], L.map((r, i) => [dMy(r.d), r.s, t[i], n2(r.v)]))}`); }

{ const L = []; for (let i = 0; i < 168; i++) { const d = '2026-' + String(9 + Math.floor(i / 56)).padStart(2, '0') + '-' + String(1 + Math.floor((i % 56) / 2)).padStart(2, '0'); L.push(i % 14 === 0 ? { d, s: 'Payroll run ' + (i / 14 + 1), v: 640 } : { d, s: ['Bus fare', 'Coffee', 'Lunch', 'Groceries'][i % 4], v: -[2.75, 3.4, 9.95, 41.2][i % 4] }); } const R = bank(500, L);
add('edge-quarterly-168-rows-repeated-small-fares-running-balance-every-page-headed', 0, L, `${css('thead{display:table-header-group}')}${h1('Quarterly Current Account Statement')}${m('1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£500.00'], ['Closing balance', gbp(last(R))]])}<table class="t"><thead><tr><th>Date</th><th>Details</th><th class="n">Paid out</th><th class="n">Paid in</th><th class="n">Balance</th></tr></thead>${R.map(r => `<tr><td>${dM(r.d)}</td><td>${r.s}</td><td class="n">${out(r)}</td><td class="n">${inn(r)}</td><td class="n">${n2(r.b)}</td></tr>`).join('')}</table>`); }

{ const L = rows(`11-03|=HYPERLINK("http://x.test","Refund")|-12\n 11-05|&lt;svg onload=alert(1)&gt; Ltd|40\n 11-09|@SUM(A1:A9) Cafe|-7.5\n 11-10|"Quoted, Name" &amp; Sons|-3.25`), R = bank(90, L);
add('edge-hyperlink-formula-svg-tag-and-quoted-payees', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£90.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`2026-12-29|Card payment Tesco|-18\n 2026-12-30|Card payment Boots|-6\n 2027-01-02|Refund Boots|6\n 2027-01-04|Salary|1200`).map(r => ({ ...r, d: String(+r.d.slice(0, 4) - 1) + r.d.slice(4) })), R = bank(77, L);
add('edge-new-year-rows-without-a-year-and-only-a-statement-date', 0, L, `${h1('Current Account')}${m('Statement date 5 January 2026')}${kv([['Opening balance', '£77.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-03|Direct Debit unpaid - insufficient funds|50\n 11-03|Direct Debit Gym|-50\n 11-12|Direct Debit Broadband|-32\n 11-16|Transfer from savings|100`), c = r2(20 + sum(L));
add('edge-money-out-column-prints-minus-and-an-unpaid-direct-debit-as-a-plus-in-it-no-running', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£20.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Money out', '>Money in'], L.map((r, i) => [dMy(r.d), r.s, i < 3 ? sg(r.v) : '', i < 3 ? '' : n2(r.v)]))}`); }

{ const L = rows(`11-04|Transfer to Checking 2210|-300\n 11-09|Transfer from Checking 2210|300\n 11-20|Mobile deposit|60`), c = r2(900 + sum(L)), a = L.slice(0, 1), b = L.slice(1);
add('edge-savings-out-and-in-sections-unsigned-with-an-equal-transfer-back', 0, L, `${h1('Savings')}${NOVus}${kv([['Beginning balance', '$900.00'], ['Ending balance', usd(c)]])}${h3('Money going out')}${tx(['Date', 'Description', '>Amount'], a.map(r => [us(r.d), r.s, n2(r.v)]))}${h3('Money coming in')}${tx(['Date', 'Description', '>Amount'], b.map(r => [us(r.d), r.s, n2(r.v)]))}`); }

// ================================================================ second batch: more ordinary layouts, and controls (ctl-) that isolate the cause of a failure
{ const L = rows(`11-04|Deposit|640\n 11-09|Zelle to Priya Nand|-150\n 11-16|CON ED BILL PAYMENT|-131.07\n 11-23|ACH Electronic Credit RIVERTON SCHOOLS PAYROLL|1210.4`), R = bank(348.6, L);
add('us-checking-amount-subtracted-and-amount-added-columns', 1, L, `${h1('Regular Checking')}${m('November 1 - November 30, 2026')}${kv([['Beginning balance', '$348.60'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount Subtracted', '>Amount Added', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const L = rows(`11-01|Direct Debit M OKAFOR|640\n 11-14|Bank giro credit OKAFOR|500\n 11-30|Interest|-311.4\n 11-30|Buildings insurance|-24.1`), R = owed(98120.33, L);
add('uk-building-society-your-mortgage-roll-number-with-buildings-insurance-lender-signed', 1, L, `${h1('Your mortgage')}${m('Roll number 12/4418-7')}${m('1 November 2026 to 30 November 2026')}${kv([['Balance at start', '£98,120.33'], ['Balance at end', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, gbp(-r.v), gbp(r.b)]))}`, LOAN); }

{ const T = R => tx(['Date', 'Details', '>Amount'], R.map(r => [dMy(r.d), r.s, gbp(-r.v)])), mk = (title, ins, extra = '') => { const pay = rows(`11-05|Direct Debit M OKAFOR|248.6`), ch = rows(`11-30|Interest|-39.18\n 11-30|${ins}|-14.2`), L = [...pay, ...ch]; return [L, `${h1(title)}${m('1 November 2026 to 30 November 2026')}${extra}${kv([['Opening balance', '£7,310.00'], ['Closing balance', gbp(r2(7310 - sum(L)))]])}${h3('Payments received')}${T(pay)}${h3('Interest and insurance')}${T(ch)}`]; };
add('ctl-uk-home-improvement-loan-same-page-titled-home-improvement-loan-statement', 1, ...mk('Your Home Improvement Loan Statement', 'Payment protection insurance'), LOAN);
add('ctl-uk-home-improvement-loan-same-page-second-charge-worded-late-fee', 1, ...mk('Your Home Improvement Loan', 'Late fee'), LOAN);
add('ctl-uk-home-improvement-loan-same-page-with-a-loan-account-number-line', 1, ...mk('Your Home Improvement Loan', 'Payment protection insurance', m('Loan account number 55-20418')), LOAN);
add('uk-debt-consolidation-loan-loan-number-line-and-protection-plan-lender-signed', 1, ...mk('Debt Consolidation Loan', 'Protection plan', m('Loan number 55-20418')), LOAN); }

{ const L = rows(`11-09|ACH Withdrawal CHASE BANK|264.3\n 11-23|Check 1042|100\n 11-30|Interest|-71.16\n 11-30|Collateral Protection Insurance|-58`), c = r2(9120.4 - sum(L));
add('ctl-us-rv-loan-same-rows-with-a-payment-due-date-and-amount-due', 1, L, `${h1('RV and Trailer Loan')}${m('Statement period 11/01/2026 to 11/30/2026')}${kv([['Account number', '55-20418'], ['Previous balance', '$9,120.40'], ['New balance', usd(c)], ['Payment due date', '12/09/2026'], ['Amount due', '$264.30']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(-r.v)]))}`, { card: true, ...LOAN }); }

{ const L = rows(`11-02|DIRECT DEBIT SEVERN TRENT|-41.3\n 11-05|DIRECT DEBIT BRISTOL CITY COUNCIL|-164\n 11-10|TRANSFER FROM R KAUR|300\n 11-30|INTEREST|1.86`), R = bank(2200, L);
add('ctl-uk-joint-bills-account-same-layout-with-one-ordinary-transfer-in', 1, L, `${h1('Joint Current Account')}${NOV}${kv([['Opening balance', '£2,200.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

{ const pay = rows(`11-09|MARISSA KLINE PAYMENT|180`), adv = rows(`11-04|Tuition disbursed Fall 2|-2400`), ch = rows(`11-30|Accrued interest|-31.12`), L = [...pay, ...adv, ...ch], c = r2(4100 - sum(L)), T = R => tx(['Date', 'Description', '>Amount'], R.map(r => [us(r.d), r.s, usd(-r.v)]));
add('edge-us-education-funding-account-payments-disbursements-and-interest-sections-lender-signed', 0, L, `${h1('Education Funding Account')}${NOVus}${kv([['Previous balance', '$4,100.00'], ['New balance', usd(c)]])}${h3('Payments received')}${T(pay)}${h3('Disbursements')}${T(adv)}${h3('Interest charges')}${T(ch)}`, LOAN); }

{ const L = rows(`11-02|Rent from tenant 14 Mill Rd|850\n 11-04|Letting agent fee|-85\n 11-12|Boiler repair|-140\n 11-25|Transfer to J Moss personal|-500`), R = bank(1200, L);
add('uk-landlord-account-date-in-the-second-column-after-a-reference', 1, L, `${h1('Landlord Current Account')}${NOV}${kv([['Opening balance', '£1,200.00'], ['Closing balance', gbp(last(R))]])}${tx(['Reference', 'Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map((r, i) => ['0' + (4410 + i), dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert57: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
