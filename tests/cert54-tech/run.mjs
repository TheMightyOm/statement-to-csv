// cert54 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, uk2 = d => `${D(d).d}/${D(d).m}/${D(d).y.slice(2)}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`;
const out = (r, f = n2) => (r.v < 0 ? f(-r.v) : ''), inn = (r, f = n2) => (r.v > 0 ? f(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>', br = '<br>';
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const lend = r => sg(-r.v), usd = v => (v < 0 ? '-$' : '$') + n2(v), gbp = v => (v < 0 ? '-£' : '£') + n2(v);
const P = (a, b) => m(`Statement period ${a} to ${b}`);
const CARD = { card: true };
const NOTE = /lenders print signs|may be a loan/i;              // the lender-signs note, which a loan or credit-line statement deserves

// ================================================================ United States
{ const L = rows(`11-02|Payroll ACH Deposit NORTHWIND LLC|1642.18
 11-04|Debit Card PRICE CHOPPER #118 ALBANY NY|-86.42
 11-09|Electronic Withdrawal NATIONAL GRID|-131.07
 11-16|Payroll ACH Deposit NORTHWIND LLC|1642.18
 11-20|Withdrawal ATM 0092 CENTRAL AVE|-120
 11-30|Dividend|0.31`), R = bank(904.55, L);
add('us-credit-union-share-draft-additions-and-subtractions-columns', 1, L, `${h1('Empire Valley Federal Credit Union')}${m('Member statement 11/01/2026 through 11/30/2026')}${h3('S70 Share Draft Checking')}${tx(['Date', 'Transaction Description', '>Additions', '>Subtractions', '>Balance'], [['11/01', 'Beginning Balance', '', '', '904.55'], ...R.map(r => [usS(r.d), r.s, inn(r), out(r), n2(r.b)]), ['11/30', 'Ending Balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Transfer from share S01|286.4
 11-03|Interest|-61.18
 11-17|Transfer from share S01|286.4
 11-17|Interest|-52.77`), R = owed(8640.02, L);
add('us-credit-union-loan-table-with-additions-and-subtractions-columns', 1, L, `${h1('Empire Valley Federal Credit Union')}${m('Member statement 11/01/2026 through 11/30/2026')}${h3('L20 Used Vehicle')}${tx(['Date', 'Transaction Description', '>Additions', '>Subtractions', '>Balance'], [['11/01', 'Beginning Balance', '', '', '8,640.02'], ...R.map(r => [usS(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.b)]), ['11/30', 'Ending Balance', '', '', n2(last(R))]])}`, { loan: true, just: NOTE }); }

{ const L = rows(`2026-08-03|AUTOMATIC WITHDRAWAL KEYBANK 0071|1184.22
 2026-08-31|INTEREST|-702.41
 2026-09-01|AUTOMATIC WITHDRAWAL KEYBANK 0071|1184.22
 2026-09-30|INTEREST|-700.1
 2026-10-01|AUTOMATIC WITHDRAWAL KEYBANK 0071|1184.22
 2026-10-30|INTEREST|-697.76`), R = owed(148210.9, L);
add('us-home-mortgage-statement-from-a-lender-whose-name-has-savings', 1, L, `${m('<b>Tidewater Savings</b> &nbsp; 200 Harbor Road, Norfolk VA')}${h1('Home Mortgage Statement')}${P('08/01/2026', '10/31/2026')}${kv([['Beginning balance', '$148,210.90'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, (r.v > 0 ? '-' : '') + n2(r.v), n2(r.b)]))}`, { loan: true, just: NOTE }); }

{ const L = rows(`11-02|DELTA AIR LINES ATLANTA GA|-418.6
 11-06|COMCAST CABLE AUTOPAY 800-266-2278|-129.99
 11-12|OFFICE DEPOT 1170 MACON GA|-84.17
 11-19|HILTON GARDEN INN SAVANNAH GA|-212.4
 11-30|MONTHLY SETTLEMENT ACH DEBIT|845.16`);
add('us-business-charge-card-settled-to-zero-with-a-cable-bill-on-autopay', 1, L, `${h1('Business Charge Card')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$0.00'], ['New balance', '$0.00'], ['Credit limit', '$10,000.00'], ['Payment due date', '11/30/2026']])}${tx(['Date', 'Merchant', '>Amount'], L.map(r => [usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`, CARD); }

{ const L = rows(`11-03|Mobile Check Deposit|412.5
 11-06|Check 1181|-95
 11-10|Zelle To Priya N|-60
 11-18|Purchase Wegmans 0044 Fairfax VA|-71.33
 11-27|Direct Deposit Fairfax Schools|1908.77`), R = bank(1188.02, L), blank = '_____________';
add('us-checking-with-reconcile-your-account-worksheet-on-the-back', 1, L, `${h1('Community Free Checking')}${P('November 1, 2026', 'November 30, 2026')}${kv([['Beginning balance', '$1,188.02'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}${PB}${h3('Balance your checkbook')}${m('Use this form to compare your records with this statement.')}${kv([['1. Ending balance shown on this statement', '$' + n2(last(R))], ['2. Add deposits not shown on this statement', '$' + blank], ['3. Subtotal', '$' + blank], ['4. Subtract checks outstanding', '$' + blank], ['5. This should equal your checkbook balance', '$' + blank]])}${tx(['Check number', 'Date', '>Amount', 'Check number', 'Date', '>Amount'], [['______', '______', '______', '______', '______', '______'], ['______', '______', '______', '______', '______', '______']])}`); }

{ const L = rows(`11-05|Payment - ACH|540
 11-05|Late charge waived|25
 11-15|Finance charge|-88.31
 11-19|Advance - online transfer|-1500`), R = owed(7205.44, L), parts = { '540': [451.02, 88.98] };
add('us-heloc-payment-row-with-principal-and-interest-lines-under-it', 1, L, `${h1('Home Equity Line of Credit')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$7,205.44'], ['New balance', usd(last(R))], ['Credit limit', '$40,000.00']])}<table class="t"><tr><th>Date</th><th>Description</th><th class="n">Amount</th><th class="n">Balance</th></tr>${R.map(r => `<tr><td>${usS(r.d)}</td><td>${r.s}${parts[r.v] ? `<br>&nbsp;&nbsp;Principal ${n2(parts[r.v][0])} Interest ${n2(parts[r.v][1])}` : ''}</td><td class="n">${lend(r)}</td><td class="n">${n2(r.b)}</td></tr>`).join('')}</table>`, { loan: true, just: NOTE }); }

{ const L = rows(`11-03|BATCH 0412 MERCHANT DEPOSIT|1284.6
 11-04|BATCH 0413 MERCHANT DEPOSIT|967.15
 11-04|CHARGEBACK BATCH 0398 CASE 7719|-149
 11-10|SQ PAYROLL SERVICE|-2210.8
 11-17|CHARGEBACK CASE 7719 WON|149
 11-24|BATCH 0420 MERCHANT DEPOSIT|1511.05`), o = 3380.71, c = r2(o + sum(L));
add('us-business-checking-chargeback-lost-then-won-no-running-balance', 1, L, `${h1('Business Advantage Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', usd(o)], ['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, sg(r.v)]))}`); }

{ const dep = rows(`11-06|Social Security Benefit|1733
 11-13|Pension Teamsters Fund|604.2`), wd = rows(`11-02|Rent Sunrise Village|-1025
 11-14|Walgreens 6102|-28.14`), fees = rows(`11-16|Overdraft item fee|-35`), ref = rows(`11-17|Overdraft fee refund - courtesy|35`), L = [...dep, ...wd, ...fees, ...ref], o = 211.4, c = r2(o + sum(L));
const T = L => tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, '$' + n2(r.v)]));
add('us-checking-sections-with-a-separate-fees-refunded-section', 1, L, `${h1('Golden Years Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', usd(o)], ['Ending balance', usd(c)]])}${h3('Deposits and credits')}${T(dep)}${h3('Withdrawals and debits')}${T(wd)}${h3('Service charges and fees')}${T(fees)}${h3('Fees refunded')}${T(ref)}`); }

{ const L = rows(`11-04|Whole Foods Market 10233 Austin TX|-93.8
 11-11|Whole Foods Market 10233 Austin TX|24.1
 11-16|H-E-B 0455 Austin TX|-61.92
 11-21|Bank of Texas online payment|300
 11-28|Texas Gas Service|-48.05`), o = 356.18, c = r2(o - sum(L));
add('us-card-merchant-credit-named-only-by-the-shop-and-bank-named-payment', 1, L, `${h1('Platinum Rewards Mastercard')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', usd(o)], ['New balance', usd(c)], ['Minimum payment due', '$35.00'], ['Payment due date', '12/25/2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`, CARD); }

{ const L = rows(`2026-10-15|Escrow deposit from payment|410.5
 2026-10-28|County property tax 2nd half|-1866.3
 2026-11-15|Escrow deposit from payment|410.5
 2026-11-20|Homeowners insurance premium|-905`), R = bank(2790.44, L);
add('us-mortgage-escrow-account-history-paid-in-and-paid-out', 0, L, `${h1('Escrow Account History')}${m('October 1, 2026 to November 30, 2026')}${tx(['Date', 'Description', '>Payments in', '>Payments out', '>Escrow balance'], [['', 'Starting balance', '', '', '$2,790.44'], ...R.map(r => [us(r.d), r.s, inn(r, usd), out(r, usd), usd(r.b)])])}`, { just: NOTE }); }

// ================================================================ Canada
{ const L = rows(`11-02|Preauthorized debit HYDRO OTTAWA|-104.66
 11-05|Payroll deposit CARLETON U|2211.09
 11-05|INTERAC e-Transfer sent J TREMBLAY|-350
 11-12|Point of sale purchase METRO 0217|-88.4
 11-23|Service charge|-4
 11-27|Cheque deposit|75`), R = bank(612.33, L);
add('ca-chequing-bilingual-english-french-column-headings', 1, L, `${h1('Chequing Account / Compte chèques')}${m('Statement period Nov 1, 2026 to Nov 30, 2026')}${tx(['Date', 'Description', '>Withdrawals / Retraits ($)', '>Deposits / Dépôts ($)', '>Balance / Solde ($)'], [['Nov 1', 'Opening balance / Solde d’ouverture', '', '', '612.33'], ...R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-03|ONLINE BANKING PAYMENT - 5512 / PAIEMENT|420
 11-06|METRO ETS 2201 MONTREAL QC|-77.21
 11-14|CASH BACK CREDIT|38.6
 11-18|SAQ 23011 MONTREAL QC|-45.95
 11-24|VIA RAIL CANADA MONTREAL QC|-132`), o = 505.2, c = r2(o - sum(L));
add('ca-mastercard-cash-back-credit-applied-and-online-banking-payment', 1, L, `${h1('CashBack World Elite Mastercard')}${m('Statement period: October 28, 2026 - November 27, 2026')}${kv([['Previous balance', usd(o)], ['Payments and credits', '-$458.60'], ['Purchases', '$255.16'], ['New balance', usd(c)], ['Minimum payment', '$10.00'], ['Payment due date', 'December 18, 2026']])}${tx(['Transaction date', 'Posting date', 'Activity description', '>Amount ($)'], L.map(r => [D(r.d).mon + ' ' + D(r.d).d, D(r.d).mon + ' ' + D(r.d).d, r.s, lend(r)]))}`, CARD); }

{ const L = rows(`11-02|TELUS MOBILITY PAD|-81.9
 11-02|DEPOSIT CANADA CHILD BENEFIT|648.91
 11-09|OVERDRAFT INTEREST|-2.17
 11-09|IDP PURCHASE CO-OP GAS BAR|-54.2
 11-20|BILL PAYMENT CITY OF CALGARY|-215
 11-20|MOBILE CHEQUE DEPOSIT|180`), R = bank(-140.05, L), dt = once(d => D(d).mon + ' ' + D(d).d);
add('ca-chequing-starts-overdrawn-debits-credits-balance-once-a-day-trailing-minus', 1, L, `${h1('Everyday Chequing')}${m('For the period ending November 30, 2026')}${tx(['Date', 'Transactions', '>Debits', '>Credits', '>Balance'], [['', 'Balance forward', '', '', '140.05-'], ...R.map((r, i) => [dt(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b) + (r.b < 0 ? '-' : '')])])}`); }

{ const L = rows(`11-03|INTERAC e-Transfer received<br>AUTODEPOSIT From: DANIELA ROSSI<br>Reference CAx9kQ2|600
 11-04|INTERAC e-Transfer sent<br>To: BRIGHT MINDS DAYCARE<br>Reference CAp71Zz|-840
 11-13|Payroll<br>VALE CANADA LTD|1995.37
 11-19|Mortgage payment<br>FIRST NATIONAL|-1310.44`), R = bank(2044.8, L).map(r => ({ ...r }));
add('ca-joint-account-three-line-etransfer-details', 1, L, `${h1('Joint Chequing')}${m('MARCO ROSSI AND DANIELA ROSSI')}${m('Nov 1, 2026 - Nov 30, 2026')}${kv([['Opening balance', '$2,044.80'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Description', '>Money out ($)', '>Money in ($)', '>Balance ($)'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }

// ================================================================ United Kingdom
{ const L = rows(`2026-06-02|Direct Debit SANTANDER UK|214.5
 2026-06-30|Interest|-48.12
 2026-07-02|Direct Debit SANTANDER UK|214.5
 2026-07-31|Interest|-47.05
 2026-08-03|Direct Debit SANTANDER UK|214.5
 2026-08-31|Interest|-45.98`), R = owed(6120.77, L);
add('uk-personal-loan-statement-under-a-current-accounts-savings-cards-strapline', 1, L, `${m('Current accounts &nbsp;|&nbsp; Savings &nbsp;|&nbsp; Credit cards &nbsp;|&nbsp; Travel money')}${h1('Personal Loan Statement')}${m('Statement period 1 June 2026 to 31 August 2026')}${kv([['Opening balance', '£6,120.77'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`, { loan: true, just: NOTE }); }

{ const L = rows(`2026-01-31|Interest|-402.18
 2026-02-02|Direct Debit MONZO BANK|655
 2026-02-10|BGC R ADEYEMI|2000
 2026-02-28|Interest|-396.4
 2026-03-02|Direct Debit MONZO BANK|655`), R = owed(120455.03, L);
add('uk-mortgage-yearly-statement-with-a-bank-giro-overpayment', 1, L, `${h1('Your mortgage: yearly statement')}${m('Account 6612-0098 &nbsp; 1 January 2026 to 31 March 2026')}${kv([['Balance at start', '£120,455.03'], ['Balance at end', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, lend(r), n2(r.b)]))}`, { loan: true, just: NOTE }); }

{ const L = rows(`11-04|Pret A Manger London|-6.45
 11-07|Trainline.com|-58.2
 11-15|Zara Oxford Street|-49.99
 11-20|Payment from Starling Bank|50
 11-26|Ocado|-83.12`), c = sum(L);
add('uk-app-credit-card-first-statement-spending-and-balance-both-negative', 1, L, `${h1('Your credit card statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', gbp(c)], ['Credit limit', '£1,500.00'], ['Minimum payment', '£25.00'], ['Payment due date', '20 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, gbp(r.v)]))}`, CARD); }

{ const L = rows(`11-02|Tesco Express<br>18:42 · Groceries|-14.35
 11-02|Lena Fischer<br>12:05 · Payment received|45
 11-03|TfL Travel Charge<br>08:11 · Transport|-8.1
 11-06|British Gas<br>00:01 · Bills · Direct Debit|-96
 11-27|Acme Ltd<br>00:03 · Salary|2140.6`), R = bank(388.7, L);
add('uk-app-bank-time-and-category-line-under-each-payment', 1, L, `${h1('Personal account statement')}${m('Sort code 04-00-06 &nbsp; Account number 71120934')}${m('01/11/2026 - 30/11/2026')}${tx(['Date', 'Description', '>(GBP) Amount', '>(GBP) Balance'], R.map(r => [uk(r.d), r.s, sg(r.v), n2(r.b)]))}`, { just: /^Partly verified: 1 row/ }); } // prints no opening balance; note allowed after the first run

{ const L = rows(`11-02|JOHN LEWIS LONDON SW1|-129
 11-09|PAYMENT RECEIVED - THANK YOU|250
 11-13|SHELL WANDSWORTH|-52.6
 11-22|JOHN LEWIS LONDON SW1 REFUND|40`), o = 612.8, c = r2(o - sum(L));
add('uk-credit-card-brackets-for-credits-with-promotional-balances-table-after', 1, L, `${h1('Balance Transfer Credit Card')}${m('Statement date 25 November 2026')}${kv([['Previous balance', gbp(o)], ['New balance', gbp(c)], ['Minimum payment', '£25.00'], ['Credit limit', '£4,000.00']])}${tx(['Date', 'Description', '>Amount (£)'], L.map(r => [dM(r.d), r.s, r.v > 0 ? `(${n2(r.v)})` : n2(r.v)]))}${h3('Your promotional balances')}${tx(['Offer', 'Ends', '>Rate', '>Balance'], [['Balance transfer 0%', '14 Mar 2028', '0.00%', '400.00'], ['Standard purchases', '', '24.90%', n2(c - 400)]])}`, CARD); }

{ const L = rows(`11-03|Counter credit 000214|320
 11-05|Cheque 000871 J BAKER|-150
 11-10|Unpaid cheque returned 000214|-320
 11-12|Direct Debit BIFFA WASTE|-64.8
 11-19|Faster payment from HARPER & CO|980`), R = bank(1507.16, L);
add('uk-business-current-paid-in-cheque-returned-unpaid-dashed-dates', 1, L, `${h1('Business Current Account')}${m('Sort code 30-96-26 &nbsp; Account 00881234')}${m('Statement from 01-Nov-26 to 30-Nov-26')}${tx(['Date', 'Particulars', '>Payments', '>Receipts', '>Balance'], [['01-Nov-26', 'BALANCE BROUGHT FORWARD', '', '', '1,507.16'], ...R.map(r => [`${D(r.d).d}-${D(r.d).mon}-26`, r.s, out(r), inn(r), n2(r.b)]), ['30-Nov-26', 'BALANCE CARRIED FORWARD', '', '', n2(last(R))]])}`); }

{ const L = rows(`2026-04-06|Transfer from Current Account|500
 2026-05-18|Withdrawal|-200
 2026-07-01|Interest|4.86
 2026-08-22|Withdrawal|-150
 2026-10-01|Interest|5.12`), R = bank(1950, L);
add('uk-easy-access-savings-withdrawals-in-brackets-single-amount', 1, L, `${h1('Easy Access Saver')}${m('Statement 6 April 2026 to 5 October 2026')}${tx(['Date', 'Transaction', '>Amount', '>Balance'], [['06 Apr 2026', 'Opening balance', '', '£1,950.00'], ...R.map(r => [dMy(r.d), r.s, r.v < 0 ? `(£${n2(r.v)})` : '£' + n2(r.v), '£' + n2(r.b)])])}`); }

{ const L = rows(`11-02|Card payment - Boots Reading|-12.4
 11-02|Card payment - Boots Reading|-12.4
 11-05|Transfer to Savings Pot|-100
 11-11|Transfer from Savings Pot|100
 11-18|Bank credit HMRC TAX CREDIT|216.4`), o = 95.11, c = r2(o + sum(L));
add('uk-current-plus-sign-on-money-in-totals-box-no-running-balance', 1, L, `${h1('Everyday Current Account')}${m('Statement period 1 Nov 2026 to 30 Nov 2026')}<div class="box">${kv([['Start balance', '£95.11'], ['Money in', '£316.40'], ['Money out', '£124.80'], ['End balance', gbp(c)]])}</div>${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, (r.v > 0 ? '+£' : '-£') + n2(r.v)]))}`); }

{ const L = rows(`11-03|Invoice 2201 assigned WESTFIELD LTD|-4200
 11-05|Payment to client account|3000
 11-14|Discount charge|-41.6
 11-20|Customer receipt WESTFIELD LTD|4200`), R = owed(1800, L);
add('uk-invoice-finance-facility-debits-credits-balance-owed', 0, L, `${h1('Invoice Finance Facility')}${m('Statement period 1 November 2026 to 30 November 2026')}${tx(['Date', 'Narrative', '>Debit', '>Credit', '>Balance DR'], [['01/11/2026', 'Balance brought forward', '', '', '1,800.00 DR'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b >= 0 ? ' DR' : ' CR')])])}`, { loan: true, just: NOTE }); }

// ================================================================ Ireland
{ const L = rows(`2026-07-01|Lodgement|1500
 2026-09-30|Interest earned|6.4
 2026-09-30|DIRT tax deducted|-2.11
 2026-10-14|Withdrawal Tralee branch|-300
 2026-11-20|Lodgement|250`), R = bank(8120, L);
add('ie-demand-deposit-account-interest-and-dirt-rows', 1, L, `${h1('Demand Deposit Account')}${m('IBAN IE12 BANK 9000 0112 3456 78')}${m('Statement from 1 July 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Withdrawals €', '>Lodgements €', '>Balance €'], [['1 Jul 2026', 'Balance forward', '', '', '8,120.00'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon} ${D(r.d).y}`, r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|D/D ELECTRIC IRELAND|-142.8
 11-02|POS CENTRA RANELAGH|-9.65
 11-06|CT WAGES MURPHY BROS|1240
 11-13|ATM RATHMINES|-100
 11-13|CT REVENUE COMMISSIONERS|88.3
 11-30|OVERDRAFT SURCHARGE INTEREST|-3.4`), R = bank(-61.2, L), dt = once(d => `${D(d).d}${D(d).mon.toUpperCase()}`);
add('ie-current-account-starts-overdrawn-dr-date-once-compact-dates', 1, L, `${h1('Personal Current Account')}${m('Statement date 30 Nov 2026')}${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], [['01NOV', 'BALANCE FORWARD', '', '', '61.20DR'], ...R.map((r, i) => [dt(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b) + (r.b < 0 ? 'DR' : '')])])}`); }

// ================================================================ Australia
{ const L = rows(`11-03|COLES 0881 GEELONG VIC AU<br>Card xx4417<br>Value Date: 01/11/2026|-64.3
 11-05|Transfer from BARWON HEALTH<br>Salary Nov|2310.44
 11-09|DIRECT DEBIT AGL SALES<br>Ref 7718820|-188.02
 11-16|KMART 1029 WAURN PONDS<br>Card xx4417<br>Value Date: 14/11/2026|-37
 11-24|Refund KMART 1029<br>Card xx4417<br>Value Date: 22/11/2026|37`), R = bank(740.18, L);
const amtLast = r => { const n = r.s.split('<br>').length - 1; return '<br>'.repeat(n); };
add('au-everyday-amounts-on-the-last-line-of-each-three-line-entry', 1, L, `${h1('Smart Access')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', '$740.18 CR'], ['Closing balance', usd(last(R)) + ' CR']])}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov', '2026 OPENING BALANCE', '', '', '$740.18 CR'], ...R.map(r => [dM(r.d), r.s, r.v < 0 ? amtLast(r) + n2(r.v) : '', r.v > 0 ? amtLast(r) + n2(r.v) : '', amtLast(r) + '$' + n2(r.b) + ' CR']), ['30 Nov', '2026 CLOSING BALANCE', '', '', '$' + n2(last(R)) + ' CR']])}`); }

{ const L = rows(`11-26|WOOLWORTHS 3312 CARLTON|-58.9
 11-21|BPAY PAYMENT - THANK YOU|600
 11-17|QANTAS AIRWAYS SYDNEY|-389.2
 11-17|INTERNATIONAL TRANSACTION FEE|-4.1
 11-12|AMAZON WEB SERVICES|-136.75`), o = 820, c = r2(o - sum(L));
add('au-credit-card-newest-first-trailing-minus-bpay-payment', 1, L, `${h1('Low Fee Platinum Credit Card')}${m('Statement period 28 Oct 2026 to 27 Nov 2026')}${kv([['Opening balance', '$820.00'], ['Closing balance', usd(c)], ['Minimum payment', '$25.00'], ['Payment due date', '21 Dec 2026'], ['Credit limit', '$6,000.00']])}${tx(['Date processed', 'Transaction details', '>Amount (A$)'], L.map(r => [uk(r.d), r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}`, CARD); }

{ const L1 = rows(`11-02|Repayment|1450
 11-30|Interest charged|-1102.88`), L2 = rows(`11-02|Repayment|610
 11-30|Interest charged|-455.2`), A = owed(240110.5, L1), B = owed(98020.11, L2), T = (o, R) => tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01/11/2026', 'Opening balance', '', '', n2(o) + ' DR'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b) + ' DR'])]);
add('au-home-loan-split-into-fixed-and-variable-parts', 1, [...L1, ...L2], `${h1('Home Loan Statement')}${m('1 November 2026 to 30 November 2026')}${h3('Fixed rate loan 4471 0091')}${T(240110.5, A)}${h3('Variable rate loan 4471 0092')}${T(98020.11, B)}`, { loan: true, just: /more than one account|may be a loan|balance carried|match the running balance.*more than one account/i }); }

{ const L = rows(`11-02|EFTPOS SETTLEMENT 02/11|842.1
 11-03|SUPERANNUATION CLEARING HOUSE|-610.25
 11-10|EFTPOS SETTLEMENT 10/11|1190.6
 11-12|WAGES TRANSFER 3 EMPLOYEES|-2880
 11-26|ATO BAS PAYMENT|-1404
 11-27|EFTPOS SETTLEMENT 27/11|1033.45`), R = bank(5011.2, L);
add('au-business-account-descriptions-ending-in-a-date-unsigned-debit-credit', 1, L, `${h1('Business Transaction Account')}${m('BSB 063-111 &nbsp; Account 1044 8812')}${m('Statement 01/11/2026 to 30/11/2026')}${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], R.map(r => [uk2(r.d), r.s, out(r), inn(r), n2(r.b)]))}${kv([['Opening balance', '$5,011.20'], ['Total debits', '$4,894.25'], ['Total credits', '$3,066.15'], ['Closing balance', usd(last(R))]])}`); }

// ================================================================ New Zealand
{ const L = rows(`2026-09-15|Payment|1240
 2026-10-15|Payment|1240
 2026-11-16|Payment|1240`), int = [812.4, 810.33, 808.25]; let b = 164200;
const R = L.map((r, i) => { const p = r2(1240 - int[i]); b = r2(b - p); return [dMy(r.d), r.s, n2(1240), n2(int[i]), n2(p), n2(b)]; });
add('nz-table-home-loan-payment-interest-principal-and-balance-columns', 1, L, `${h1('Table Home Loan')}${m('Statement period 1 September 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Payment', '>Interest', '>Principal', '>Loan balance'], [['01 Sep 2026', 'Opening balance', '', '', '', '164,200.00'], ...R])}`, { loan: true, just: NOTE }); }

{ const L = rows(`11-03|NEW WORLD THORNDON WELLINGTON|-91.4
 11-06|NETFLIX.COM LOS GATOS<br>USD 15.49 at 0.5810|-26.66
 11-06|CURRENCY CONVERSION CHARGE|-0.67
 11-15|DIRECT DEBIT PAYMENT - THANK YOU|310.2
 11-23|AIR NEW ZEALAND AUCKLAND|-219`), o = 310.2, c = r2(o - sum(L));
add('nz-visa-foreign-purchase-line-and-conversion-charge-row', 1, L, `${h1('Visa Light')}${m('Statement period 1 Nov 2026 - 30 Nov 2026')}${kv([['Opening balance', usd(o)], ['Closing balance', usd(c)], ['Minimum payment', '$10.00'], ['Payment due date', '22 Dec 2026']])}${tx(['Tran date', 'Processed', 'Details', '>Amount'], L.map(r => [dM(r.d), dM(r.d), r.s, lend(r)]))}`, CARD); }

{ const L = rows(`11-02|TFR FROM 38-9012-0554|400
 11-04|AP RENT QUEEN ST|-620
 11-04|DISHONOUR FEE|-12.5
 11-05|AP REVERSAL RENT QUEEN ST|620
 11-19|DC WINZ BENEFIT|389.4
 11-20|AP RENT QUEEN ST|-620`), R = bank(171.6, L);
add('nz-everyday-automatic-payment-dishonoured-and-reversed-signed', 1, L, `${h1('Everyday Account')}${m('38-9012-0554100-00')}${m('Period 01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$171.60'], ['Closing balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, sg(r.v), sg(r.b)]))}`); }

// ================================================================ India
{ const L = rows(`11-02|UPI/DR/630211873321/SWIGGY<br>/YESB/swiggy@ybl/food|-342
 11-05|NEFT CR-ICIC0000104-INFOSYS<br>LTD-SALARY NOV 2026|118450
 11-07|ACH D- BAJAJ FINANCE LTD-<br>P400PBL221|-8420
 11-14|IMPS-631814220091-ANITA RAO-<br>HDFC-XXXX8812-RENT|-24000
 11-21|CHQ DEP - CTS CLEARING MUMBAI|15000`), R = bank(42118.36, L);
add('in-savings-upi-neft-ach-imps-wraps-with-dr-cr-count-summary', 1, L, `${h1('Statement of Account')}${m('Account Type: SAVINGS A/C - RESIDENT &nbsp; IFSC: UTIB0000121')}${m('From : 01/11/2026 To : 30/11/2026')}${tx(['Txn Date', 'Narration', 'Chq./Ref.No.', '>Withdrawal Amt.', '>Deposit Amt.', '>Closing Balance'], R.map((r, i) => [uk2(r.d), r.s, '00006302118' + i, out(r, lakh), inn(r, lakh), lakh(r.b)]))}${m('<b>STATEMENT SUMMARY</b>')}${tx(['>Opening Balance', '>Dr Count', '>Cr Count', '>Debits', '>Credits', '>Closing Bal'], [[lakh(42118.36), 3, 2, lakh(32762), lakh(133450), lakh(last(R))]])}`); }

{ const L = rows(`11-03|AMAZON PAY INDIA PVT LTD BANGALORE|-1899
 11-08|NEFT PAYMENT RECEIVED 0000612|14500
 11-10|IRCTC UTTAR PRADESH|-2264.5
 11-19|FUEL SURCHARGE WAIVER|32.1
 11-22|HPCL PETROL PUMP PUNE|-3245`), o = 14500, c = r2(o - sum(L));
add('in-credit-card-date-with-time-and-cr-suffix', 1, L, `${h1('Regalia Credit Card Statement')}${m('Statement Date: 25/11/2026')}${kv([['Opening Balance', lakh(o)], ['Total Dues', lakh(c)], ['Minimum Amount Due', '370.00'], ['Payment Due Date', '15/12/2026'], ['Credit Limit', '3,00,000.00']])}${h3('Domestic Transactions')}${tx(['Date', 'Transaction Description', '>Amount (in Rs.)'], L.map((r, i) => [`${uk(r.d)} 1${i}:24:0${i}`, r.s, lakh(r.v) + (r.v > 0 ? ' Cr' : '')]))}`, CARD); }

{ const L = rows(`2026-09-05|EMI Sep 2026|21450
 2026-09-30|Interest debited|-14210
 2026-10-05|EMI Oct 2026|21450
 2026-10-31|Interest debited|-14148.6
 2026-11-05|EMI Nov 2026|21450`), R = owed(1810220, L);
add('in-housing-loan-account-opening-debit-credit-closing-on-every-row', 1, L, `${h1('Housing Loan Account Statement')}${m('From 01/09/2026 to 30/11/2026')}${tx(['Date', 'Particulars', '>Opening Balance', '>Debit', '>Credit', '>Closing Balance'], R.map(r => [uk(r.d), r.s, lakh(r.b + r.v), out(r, lakh), inn(r, lakh), lakh(r.b)]))}`, { loan: true, just: NOTE }); }

{ const L = rows(`11-01|SWEEP FROM FD 00412|25000
 11-02|CHQ PAID 004512 SELF|-30000
 11-09|CASH DEPOSIT ANDHERI W|8000
 11-16|GST ON SMS CHGS|-3.6
 11-16|SMS CHGS QTR SEP 26|-20
 11-28|INT PD 3.00% 01AUG-31OCT|212`), R = bank(6120.4, L);
add('in-savings-serial-number-balance-with-inr-prefix-and-brackets-cr', 1, L, `${h1('Savings Account Statement')}${m('Period 01-11-2026 to 30-11-2026')}${tx(['Sr. No.', 'Date', 'Remarks', '>Debit', '>Credit', '>Balance'], [['', '01-11-2026', 'B/F', '', '', 'INR ' + lakh(6120.4) + ' (Cr)'], ...R.map((r, i) => [i + 1, `${D(r.d).d}-${D(r.d).m}-${D(r.d).y}`, r.s, out(r, lakh), inn(r, lakh), 'INR ' + lakh(r.b) + ' (Cr)'])])}`); }

// ================================================================ Singapore
{ const A = rows(`11-02|GIRO IRAS CORPORATE TAX|-1840
 11-04|FAST INWARD PEH HOLDINGS PTE|6200
 11-09|CHQ 100233|-950.4`), B = rows(`11-16|PAYNOW INWARD UEN 201812345K|412
 11-20|GIRO CPF BOARD|-2215.6
 11-30|SERVICE CHARGE|-35`), L = [...A, ...B], R = bank(10422.55, L), H = ['Transaction Date', 'Value Date', 'Description', '>Withdrawal', '>Deposit', '>Balance'], f = r => [dM(r.d), dM(r.d), r.s, out(r), inn(r), n2(r.b)];
add('sg-corporate-current-two-pages-brought-and-carried-forward', 1, L, `${h1('Corporate Current Account')}${m('Statement period: 01 Nov 2026 to 30 Nov 2026 &nbsp; Currency: SGD')}${tx(H, [['', '', 'BALANCE B/F', '', '', '10,422.55'], ...R.slice(0, 3).map(f), ['', '', 'BALANCE C/F', '', '', n2(R[2].b)]])}${m('Page 1 of 2')}${PB}${h1('Corporate Current Account')}${m('Statement period: 01 Nov 2026 to 30 Nov 2026')}${tx(H, [['', '', 'BALANCE B/F', '', '', n2(R[2].b)], ...R.slice(3).map(f), ['', '', 'BALANCE C/F', '', '', n2(last(R))]])}${m('Page 2 of 2')}`); }

{ const L = rows(`11-03|GRAB RIDES SINGAPORE|-18.4
 11-08|PAYMENT BY INTERNET BANKING|500
 11-11|NTUC FAIRPRICE BISHAN|-76.25
 11-15|CASH REBATE|12.3
 11-25|SINGTEL AUTOPAY|-65.9`), o = 540.12, c = r2(o - sum(L));
add('sg-credit-card-cash-rebate-and-telco-autopay-cr-suffix', 1, L, `${h1('Live Fresh Visa Card')}${m('Statement date 28 Nov 2026')}${kv([['Previous balance', 'S$' + n2(o)], ['Total amount due', 'S$' + n2(c)], ['Minimum payment', 'S$50.00'], ['Payment due date', '22 Dec 2026']])}${tx(['Date', 'Description', '>Amount (S$)'], L.map(r => [dM(r.d).toUpperCase(), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, CARD); }

// ================================================================ South Africa
{ const L = rows(`11-01|Salary Discovery Ltd|18450
 11-02|Debit Order Virgin Active|-549
 11-06|PayShap to Thandi|-800
 11-14|Checkers Sixty60 Cape Town|-612.35
 11-20|Prepaid electricity|-300
 11-20|Banking app fee|-1.5`), R = bank(1033.27, L), rs = v => (v < 0 ? '-R' : 'R') + n2(v).replace(/,/g, ' ');
add('za-app-bank-money-in-money-out-rand-prefix-space-thousands', 1, L, `${h1('Main Account Statement')}${m('From 01 November 2026 to 30 November 2026')}${kv([['Opening Balance', rs(1033.27)], ['Closing Balance', rs(last(R))]])}${tx(['Date', 'Description', '>Money In', '>Money Out', '>Balance'], R.map(r => [uk(r.d), r.s, r.v > 0 ? rs(r.v) : '', r.v < 0 ? rs(r.v) : '', rs(r.b)]))}`); }

{ const L = rows(`2026-06-01|Contribution debit order|1500
 2026-07-01|Contribution debit order|1500
 2026-08-31|Interest capitalised|212.4
 2026-09-01|Contribution debit order|1500
 2026-11-12|Partial withdrawal|-2000`), R = bank(36120.8, L);
add('za-tax-free-savings-contributions-by-debit-order-as-money-in', 1, L, `${h1('Tax-Free Savings Account')}${m('Statement period 1 June 2026 to 30 November 2026')}${tx(['Date', 'Description', '>Amount (R)', '>Balance (R)'], [['01 Jun 2026', 'Opening balance', '', '36 120.80'], ...R.map(r => [dMy(r.d), r.s, sg(r.v).replace(/,/g, ' '), n2(r.b).replace(/,/g, ' ')])])}`); }

{ const L = rows(`11-02|WOOLWORTHS FOOD ROSEBANK|-412.8
 11-07|INTERNET PAYMENT RECEIVED|3500
 11-13|ENGEN SANDTON|-950
 11-21|TAKEALOT ONLINE CAPE TOWN|-1299
 11-27|INTEREST|-88.21`), R = owed(3911.4, L);
add('za-credit-card-debit-credit-columns-with-running-balance-owed', 1, L, `${h1('Gold Credit Card Statement')}${m('Statement date 30 November 2026')}${kv([['Credit limit', 'R25,000.00'], ['Minimum payment due', 'R180.00'], ['Payment due date', '25 December 2026']])}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01 Nov', 'Opening balance', '', '', '3,911.40'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)])])}`, { card: true, loan: true, just: NOTE }); }

// ================================================================ Euro area
{ const L = rows(`11-03|Card payment LIDL VILNIUS|-32.18
 11-05|Transfer to UAB Nuoma<br>LT60 1010 0123 4567 8901<br>Fee: €0.50|-450.5
 11-10|Payment from Greta K|75
 11-15|Exchanged to GBP|-100
 11-25|Salary UAB Kodas|1980.4`), R = bank(512.06, L), e = v => '€' + n2(v);
add('eu-lithuanian-app-bank-fee-line-under-a-transfer', 1, L, `${h1('EUR Statement')}${m('Generated on the 1 Dec 2026')}${tx(['Product', '>Opening balance', '>Money out', '>Money in', '>Closing balance'], [['Account (Current Account)', e(512.06), e(582.68), e(2055.4), e(last(R))]])}${h3('Account transactions from 1 November 2026 to 30 November 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [`${Md(r.d)}, 2026`, r.s, out(r, e), inn(r, e), e(r.b)]))}`); }

{ const L = rows(`11-05|SEPA DD ARMS LTD|-66.4
 11-09|POS PAMA SUPERMARKET MOSTA|-41.07
 11-12|SALARY MALTA FREEPORT|1605.22
 11-25|ATM SLIEMA|-80
 11-30|LEDGER FEE|-4`), R = bank(230.9, L), f = d => `${D(d).d}-${D(d).m}-26`;
add('eu-malta-current-account-dashed-two-digit-year-value-date', 1, L, `${h1('Current Account Statement')}${m('Statement period 01-11-26 to 30-11-26 &nbsp; Currency EUR')}${tx(['Date', 'Value Date', 'Details', '>Debit', '>Credit', '>Balance'], [['01-11-26', '', 'Opening Balance', '', '', '230.90'], ...R.map(r => [f(r.d), f(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30-11-26', '', 'Closing Balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-04|ALBERT HEIJN AMSTERDAM|-54.18
 11-10|NS GROEP UTRECHT|-23.4
 11-17|COOLBLUE ROTTERDAM|-199
 11-26|SETTLEMENT FROM NL20 INGB 0001 2345 67|276.58`);
add('eu-dutch-credit-card-settled-every-month-comma-minus-spending', 1, L, `${h1('Credit Card statement')}${m('Period 01-11-2026 to 30-11-2026')}${kv([['Previous balance', '€ 0,00'], ['New balance', '€ 0,00'], ['Credit limit', '€ 2.500,00']])}${tx(['Date', 'Description', '>Amount in EUR'], L.map(r => [`${D(r.d).d}-${D(r.d).m}-${D(r.d).y}`, r.s, (r.v < 0 ? '- ' : '+ ') + comma(r.v)]))}`, CARD); }

{ const L = rows(`11-03|Rent Lisbon flat|-780
 11-06|Invoice 118 Porto Design|1250
 11-14|Vodafone Portugal|-34.9
 11-28|Invoice 121 Porto Design|640`), R = bank(905.25, L);
add('eu-joint-account-type-word-debit-credit-beside-unsigned-amount', 1, L, `${h1('Joint Account Statement')}${m('01.11.2026 - 30.11.2026')}${kv([['Opening balance', '905.25 EUR'], ['Closing balance', n2(last(R)) + ' EUR']])}${tx(['Booking date', 'Description', 'Debit/Credit', '>Amount', '>Balance'], R.map(r => [`${D(r.d).d}.${D(r.d).m}.${D(r.d).y}`, r.s, r.v < 0 ? 'Debit' : 'Credit', n2(r.v), n2(r.b)]))}`); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|Card Purchase DUANE READE|-22.1
 11-04|ACH Credit GUSTO PAY|1405
 11-24|Card Purchase KEY FOOD 1107|-64.32
 11-27|ATM Withdrawal|-80`), lost = rows(`11-12|Rent|-900\n 11-16|Venmo cashout|150`), all = [L[0], L[1], ...lost, L[2], L[3]], R = bank(810.2, all).filter(r => !lost.some(x => x.s === r.s)), H = ['Date', 'Description', '>Amount', '>Balance'], f = r => [usS(r.d), r.s, sg(r.v), n2(r.b)];
add('edge-customer-saved-only-pages-one-and-three', 0, L, `${h1('Total Checking')}${P('11/01/2026', '11/30/2026')}${kv([['Beginning balance', '$810.20'], ['Ending balance', usd(last(R))]])}${tx(H, R.slice(0, 2).map(f))}${m('Page 1 of 3')}${PB}${h1('Total Checking')}${tx(H, R.slice(2).map(f))}${m('Page 3 of 3')}`, { just: /match the running balance/ }); }

{ const L = rows(`11-03|Coffee roastery supplies|-210
 11-09|Payment from Hanna Weiss|480
 11-15|Hosting invoice|-39
 11-21|Payment from Oliver Grant|75`), cur = ['EUR', 'EUR', 'USD', 'GBP'];
add('edge-multi-currency-account-with-a-currency-column-on-each-row', 0, L, `${h1('Multi-currency account')}${m('1 November 2026 to 30 November 2026')}${tx(['Date', 'Description', 'Currency', '>Amount'], L.map((r, i) => [dMy(r.d), r.s, cur[i], sg(r.v)]))}`, { just: /Not verified|accounts in/ }); }

{ const L = rows(`11-02|Opening Night Theatre tickets|-84
 11-06|New Balance Brighton store|-95
 11-06|New Balance Brighton store refund|95
 11-13|Previous Employer final pay|640
 11-20|Closing Bell Books|-18.5`), o = 402.3, c = r2(o + sum(L));
add('edge-shops-that-read-like-balance-lines-with-an-equal-refund', 0, L, `${h1('Current Account')}${m('Statement period 1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£402.30'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Details', '>Paid out', '>Paid in'], L.map(r => [dM(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`11-05|=HYPERLINK("http://evil.test","Refund")|-10
 11-06|&lt;img src=x onerror=alert(1)&gt; cafe|-12.5
 11-09|+44 20 7946 0000 TAXI, LONDON|-31
 11-12|@SUM(1+1) &quot;quoted&quot; ; =1+1|45`), R = bank(300, L);
add('edge-hostile-descriptions-formula-html-quotes-and-commas', 0, L, `${h1('Current Account')}${m('Statement period 1 November 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [['1 Nov', 'Opening balance', '', '', '300.00'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const A = rows(`12-01|Wages BRIGHTWAY|1300
 12-08|Card BP CONNECT|-45.1
 12-30|Standing order GYM GROUP|-24.99`), R = bank(75.5, A);
add('edge-statement-pages-in-reverse-order', 0, [A[2], A[0], A[1]], `${h1('Current Account')}${m('Statement period 1 December 2026 to 31 December 2026')}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [R[2]].map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}${m('Page 2 of 2')}${PB}${h1('Current Account')}${kv([['Opening balance', '£75.50'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [R[0], R[1]].map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]))}${m('Page 1 of 2')}`, { just: /match the running balance/ }); }

{ const L = rows(`11-03|Office rent|-1200
 11-05|Client transfer A|2400
 11-19|Card terminal rental|-29
 11-26|Client transfer B|310`), R = bank(4100, L), f = v => 'CR ' + n2(v);
add('edge-dr-and-cr-printed-in-front-of-the-amount', 0, L, `${h1('Business Account')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', 'CR 4,100.00'], ['Closing balance', f(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, (r.v < 0 ? 'DR ' : 'CR ') + n2(r.v), f(r.b)]))}`); }

{ const L = rows(`11-03|Purchase MERCADONA|-41.3
 11-09|Purchase RENFE|-28
 11-16|Transfer received L ORTEGA|120
 11-24|Purchase IKEA|-88.9`), R = bank(260.1, L), z = v => sg(v).replace('-', '\u2212 ');
add('edge-very-small-type-tight-columns-and-spaced-minus', 0, L, `<div style="font-size:5.5pt">${h1('Cuenta Online account')}${m('Statement period 1 November 2026 to 30 November 2026')}<table style="font-size:5.5pt;width:300px"><tr><th>Date</th><th>Description</th><th class="n">Amount</th><th class="n">Balance</th></tr>${R.map(r => `<tr><td style="padding:1px 2px">${dMy(r.d)}</td><td style="padding:1px 2px">${r.s}</td><td class="n" style="padding:1px 2px">${z(r.v)}</td><td class="n" style="padding:1px 2px">${n2(r.b)}</td></tr>`).join('')}</table></div>`, { just: /^Partly verified: 1 row/ }); } // prints no opening balance; note allowed after the first run

// ================================================================ controls for the silent results (added after the first run, one change each)
{ const L = rows(`11-03|Transfer from share S01|286.4
 11-03|Interest|-61.18
 11-17|Transfer from share S01|286.4
 11-17|Interest|-52.77`), R = owed(8640.02, L), T = (title, H, f, extra = '') => `${h1('Empire Valley Federal Credit Union')}${m('Member statement 11/01/2026 through 11/30/2026')}${extra}${h3(title)}${tx(H, [['11/01', 'Beginning Balance', ...H.slice(3).map(() => ''), '8,640.02'], ...R.map(f), ['11/30', 'Ending Balance', ...H.slice(3).map(() => ''), n2(last(R))]])}`;
const H = ['Date', 'Transaction Description', '>Additions', '>Subtractions', '>Balance'], f = r => [usS(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.b)];
add('ctl-us-credit-union-loan-additions-subtractions-titled-vehicle-loan', 1, L, T('L20 Used Vehicle Loan', H, f), { loan: true, just: NOTE });
add('ctl-us-credit-union-loan-one-signed-amount-column', 1, L, T('L20 Used Vehicle', ['Date', 'Transaction Description', '>Amount', '>Balance'], r => [usS(r.d), r.s, lend(r), n2(r.b)]), { loan: true, just: NOTE }); }
{ const mk = (pay, lender) => { const L = rows(`2026-08-03|${pay}|1184.22\n 2026-08-31|INTEREST|-702.41\n 2026-09-01|${pay}|1184.22\n 2026-09-30|INTEREST|-700.1`), R = owed(148210.9, L); return [L, `${m(`<b>${lender}</b> &nbsp; 200 Harbor Road, Norfolk VA`)}${h1('Home Mortgage Statement')}${P('08/01/2026', '09/30/2026')}${kv([['Beginning balance', '$148,210.90'], ['Ending balance', usd(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [us(r.d), r.s, (r.v > 0 ? '-' : '') + n2(r.v), n2(r.b)]))}`]; };
add('ctl-us-home-mortgage-same-rows-lender-name-without-savings', 1, ...mk('AUTOMATIC WITHDRAWAL KEYBANK 0071', 'Tidewater Mortgage Co'), { loan: true, just: NOTE });
add('ctl-us-home-mortgage-savings-lender-payment-worded-ach-payment', 1, ...mk('ACH PAYMENT KEYBANK 0071', 'Tidewater Savings'), { loan: true, just: NOTE }); }
{ const mk = (strap, pay) => { const L = rows(`2026-06-02|${pay}|214.5\n 2026-06-30|Interest|-48.12\n 2026-07-02|${pay}|214.5\n 2026-07-31|Interest|-47.05`), R = owed(6120.77, L); return [L, `${strap}${h1('Personal Loan Statement')}${m('Statement period 1 June 2026 to 31 July 2026')}${kv([['Opening balance', '£6,120.77'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Details', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, lend(r), n2(r.b)]))}`]; };
const S = m('Current accounts &nbsp;|&nbsp; Savings &nbsp;|&nbsp; Credit cards &nbsp;|&nbsp; Travel money');
add('ctl-uk-personal-loan-same-rows-without-the-strapline', 1, ...mk('', 'Direct Debit SANTANDER UK'), { loan: true, just: NOTE });
add('ctl-uk-personal-loan-strapline-but-direct-debit-names-nobody', 1, ...mk(S, 'Direct Debit'), { loan: true, just: NOTE }); }
{ const mk = pay => { const L = rows(`11-04|Pret A Manger London|-6.45\n 11-07|Trainline.com|-58.2\n 11-20|${pay}|50\n 11-26|Ocado|-83.12`); return [L, `${h1('Your credit card statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£0.00'], ['Closing balance', gbp(sum(L))], ['Credit limit', '£1,500.00'], ['Minimum payment', '£25.00'], ['Payment due date', '20 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, gbp(r.v)]))}`]; };
add('ctl-uk-app-credit-card-same-rows-payment-received', 1, ...mk('Payment received'), CARD); }
{ const L = rows(`11-02|DELTA AIR LINES ATLANTA GA|-418.6\n 11-06|COMCAST CABLE 800-266-2278|-129.99\n 11-12|OFFICE DEPOT 1170 MACON GA|-84.17\n 11-30|MONTHLY SETTLEMENT ACH DEBIT|632.76`);
add('ctl-us-business-charge-card-settled-to-zero-without-autopay-in-a-shop-name', 1, L, `${h1('Business Charge Card')}${P('11/01/2026', '11/30/2026')}${kv([['Previous balance', '$0.00'], ['New balance', '$0.00'], ['Credit limit', '$10,000.00'], ['Payment due date', '11/30/2026']])}${tx(['Date', 'Merchant', '>Amount'], L.map(r => [usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]))}`, CARD); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d')) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert54: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
