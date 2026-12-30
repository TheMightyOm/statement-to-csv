// cert62 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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

// ================================================================ United States
{ const L = rows(`11-02|DIRECT DEP HARLOW COUNTY SCHOOLS|1822.4\n11-17|DIRECT DEP HARLOW COUNTY SCHOOLS|1822.4\n11-03|RENT PMT WILLOW CREEK APTS|-1150\n11-05|KROGER 0412 FUEL|-38.61\n11-09|DUKE ENERGY WEB PAY|-121.07\n11-16|CHILDRENS DENTAL GROUP|-85\n11-20|KROGER 0412|-104.33\n11-27|STATE FARM INS|-142.18`);
const T = R => tx(['Date', 'Description', '>Amount'], R.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-joint-checking-withdrawals-section-over-the-page-with-both-holders-names-above-the-repeated-headings', 1, L, `${h1('Everyday Checking')}${m('RENEE A DOBBS<br>MARCUS DOBBS')}${NOVus}${kv([['Beginning balance', '$640.12'], ['Deposits and other credits', n2(ins(L))], ['Withdrawals and other debits', '-' + n2(outs(L))], ['Ending balance', usd(r2(640.12 + sum(L)))]])}${h3('Deposits and other credits')}${T(L.slice(0, 2))}${h3('Withdrawals and other debits')}${T(L.slice(2, 5))}${PB}${m('RENEE A DOBBS AND MARCUS DOBBS')}${T(L.slice(5))}`); }

{ const L = rows(`11-02|Interest Payment|41.2\n11-12|Early Withdrawal Penalty|-123.6\n11-12|Partial Withdrawal To Checking 0042|-5000\n11-30|Interest Payment|28.77`), R = bank(15000, L);
add('us-certificate-of-deposit-with-a-partial-early-withdrawal-and-penalty', 1, L, `${h1('Certificate of Deposit Statement')}${m('Account ending 7731 &nbsp; 13-month term &nbsp; Matures 08/14/2027')}${NOVus}${tx(['Date', 'Transaction Description', '>Amount', '>Balance'], [['11/01/2026', 'Beginning Balance', '', '$15,000.00'], ...R.map(r => [us(r.d), r.s, usd(r.v), usd(r.b)]), ['11/30/2026', 'Ending Balance', '', usd(last(R))]])}`); }

{ const L = rows(`11-04|PAYMENT RECEIVED - ACH|512.3\n11-05|TRADER JOE'S #551 ALEXANDRIA VA|-64.18\n11-09|HOME DEPOT 4602 ALEXANDRIA VA|-212.9\n11-12|HOME DEPOT 4602 ALEXANDRIA VA|47.25\n11-21|WASHINGTON GAS BILLPAY|-88.4\n11-28|ALAMO DRAFTHOUSE|-31.5`), c = r2(512.3 - sum(L));
add('us-card-plus-sign-printed-on-charges-and-minus-on-payments-and-credits', 1, L, `${h1('Rewards Visa Statement')}${m('Account ending in 2207 &nbsp; Billing cycle 11/01/2026 - 11/30/2026')}${kv([['Previous Balance', '$512.30'], ['Payments and Credits', '-$559.55'], ['Purchases', '+$396.98'], ['New Balance', usd(c)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/25/2026'], ['Credit Limit', '$8,000.00']])}${tx(['Trans Date', 'Post Date', 'Description', '>Amount'], L.map(r => [usS(r.d), usS(r.d), r.s, (r.v < 0 ? '+$' : '-$') + n2(r.v)]))}`, CARD); }

{ const L = rows(`11-06|Payroll transfer to Operating 4410|-8000\n11-13|Auto debit from Operating 4410|2150\n11-20|Payroll transfer to Operating 4410|-7600\n11-27|Auto debit from Operating 4410|2150\n11-30|Usage charge|-118.4`), c = r2(6400 - sum(L));
add('us-working-capital-account-draws-named-payroll-transfer-signed-by-the-provider', 1, L, `${h1('Working Capital Account Statement')}${m('Bright Harbor Catering LLC &nbsp; Account 88120')}${NOVus}${kv([['Beginning balance', '$6,400.00'], ['Ending balance', usd(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(-r.v)]))}`, LOAN); }

{ const L = rows(`11-02|Check 1041 Alvarez Roofing|-6200\n11-10|Payment from checking 2218|350\n11-16|Check 1042 Lowe's|-418.2\n11-30|Finance charge at periodic rate|-61.35`), R = owed(4100, L);
add('us-home-equity-line-checks-written-to-contractors-signed-by-the-lender-running', 1, L, `${h1('Home Equity Line of Credit')}${NOVus}${kv([['Credit line', '$50,000.00'], ['Previous balance', '$4,100.00'], ['New balance', usd(last(R))], ['Payment due 12/15/2026', '$104.00']])}${tx(['Date', 'Activity', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, usd(-r.v), usd(r.b)]))}`, LOAN); }

{ const L = rows(`11-03|US TREASURY 310 SOC SEC|1904\n11-04|CHECK 2210|-65\n11-04|CHECK 2211|-65\n11-09|MEDICARE PREMIUM HSA BANK|-174.7\n11-12|RETURNED CHECK 2211 REFER TO MAKER|65\n11-23|WALGREENS 8812|-22.9`), R = bank(882.35, L);
add('us-retiree-checking-one-of-two-equal-checks-comes-back-credits-then-debits-columns', 1, L, `${h1('Golden Checking')}${NOVus}${tx(['Date', 'Description', '>Credits', '>Debits', '>Balance'], [['11/01', 'BALANCE FORWARD', '', '', n2(882.35)], ...R.map(r => [usS(r.d), r.s, inn(r), out(r), n2(r.b)]), ['11/30', 'ENDING BALANCE', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-02|SQUARE INC DES:SQ261102|2204.18\n11-04|SYSCO FOODS DES:PAYMENT|-1310.22\n11-10|IRS DES:USATAXPYMT|-946.1\n11-13|GUSTO DES:NET 440021|-3120.55\n11-13|GUSTO DES:TAX 440022|-884.09\n11-18|DOORDASH INC DES:PAYOUT|1471.6\n11-24|SYSCO FOODS DES:CREDIT|118.4\n11-30|MONTHLY FEE BUSINESS ADV|-16`), c = r2(9210.77 + sum(L)), S = (t, R) => h3(t) + tx(['Date', 'Description', '>Amount'], [...R.map(r => [uk2(r.d.slice(0, 5) + r.d.slice(8) + '-' + r.d.slice(5, 7)), r.s, sg(r.v)]), ['Total ' + t.toLowerCase(), '', (sum(R) < 0 ? '-$' : '$') + n2(sum(R))]]);
const P = [[L[0], L[5], L[6]], [L[1], L[2], L[3], L[4]], [L[7]]];
add('us-restaurant-business-checking-signed-sections-with-totals-and-a-supplier-credit', 1, P.flat(), `${h1('Business Advantage Fundamentals')}${m('for November 1, 2026 to November 30, 2026')}${kv([['Beginning balance on November 1, 2026', '$9,210.77'], ['Deposits and other credits', n2(sum(P[0]))], ['Withdrawals and other debits', sg(sum(P[1]))], ['Service fees', '-16.00'], ['Ending balance on November 30, 2026', usd(c)]])}${S('Deposits and other credits', P[0])}${S('Withdrawals and other debits', P[1])}${S('Service fees', P[2])}`); }

// ================================================================ United Kingdom
{ const L = rows(`09-14|Direct Debit received|218.4\n09-30|Interest|-41.22\n10-14|Direct Debit received|218.4\n10-19|Late payment charge written off|25\n10-31|Interest|-40.9\n11-14|Direct Debit received|218.4\n11-30|Interest|-40.51`), R = owed(7310.55, L);
const page = f => `${h1('Motor Finance Statement')}${m('Vehicle: Skoda Octavia &nbsp; Reference 5519-220')}${m('Statement period 1 September 2026 to 30 November 2026')}${kv([['Opening balance', '£7,310.55'], ['Closing balance', gbp(last(R))]])}${f}`;
add('uk-motor-finance-quarter-with-an-old-late-charge-written-off-signed-by-the-lender', 1, L, page(tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))), LOAN);
const K = L.filter(r => !/written/.test(r.s)), c = r2(7310.55 - sum(K));
add('ctl-uk-motor-finance-same-quarter-without-the-written-off-charge', 1, K, page(tx(['Date', 'Description', '>Amount'], K.map(r => [dMy(r.d), r.s, gbp(-r.v)]))).replace(gbp(last(R)), gbp(c)), LOAN); }

{ const L = rows(`11-09|Repayment|64.2`);
const page = (K, o, c) => `${h1('Credit card statement')}${NOV}${kv([['Balance on 1 November', gbp(o)], ['Balance on 30 November', gbp(c)], ['Credit limit', '£1,200.00'], ['Minimum payment', '£0.00']])}${tx(['Date', 'Description', '>Amount'], K.map(r => [dMy(r.d), r.s, gbp(r.v)]))}`;
add('uk-app-credit-card-paid-off-by-one-repayment-and-not-used-balance-with-minus', 1, L, page(L, -64.2, 0).replace('Balance on 1 November', 'Opening balance').replace('Balance on 30 November', 'Closing balance'), CARD);
const K = rows(`11-03|Pret A Manger|-6.45\n11-05|Transport for London|-8.1\n11-09|Repayment|78.75`);
add('ctl-uk-app-credit-card-same-page-with-two-purchases-before-the-repayment', 1, K, page(K, -64.2, 0).replace('Balance on 1 November', 'Opening balance').replace('Balance on 30 November', 'Closing balance'), CARD); }

{ const L = rows(`11-03|Transfer to current account 40118822|-12000\n11-06|Hartwell Joinery Ltd|4310\n11-12|Castlegate Homes|6820.5\n11-20|Transfer to current account 40118822|-5000\n11-24|Penrose & Daughters|2275\n11-30|Service fee|-145\n11-30|Discount charge|-96.18`), c = r2(18250 - sum(L));
const page = f => `${h1('Invoice Finance Statement')}${m('Client: Orrell Glazing Ltd &nbsp; Client number 20417')}${NOV}${kv([['Opening balance (funds in use)', '£18,250.00'], ['Closing balance (funds in use)', gbp(c)]])}${f}`;
add('uk-invoice-finance-customers-receipts-listed-by-customer-name-signed-by-the-funder', 1, L, page(tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))), LOAN); }

{ const L = rows(`11-02|CHAPS MORTGAGE ADVANCE HALIFAX REF 88120|214000\n11-02|CHAPS HOLT & CO SOLICITORS COMPLETION|-251300\n11-03|FASTER PAYMENT HMRC SDLT REFUND|1250\n11-09|DD THAMES WATER|-41.2\n11-16|CHQ 000119 REMOVALS|-840\n11-27|SALARY NHS TRUST|2911.06`), R = bank(41822.9, L);
add('uk-current-account-house-purchase-month-with-chaps-in-and-out-on-one-day', 1, L, `${h1('Select Current Account')}${m('Sort code 30-90-21 &nbsp; Account 11820034')}${NOV}${tx(['Date', 'Description', 'Type', '>Money In (£)', '>Money Out (£)', '>Balance (£)'], R.map((r, i) => [uk2(r.d), r.s, ['CHP', 'CHP', 'FPI', 'DD', 'CHQ', 'BGC'][i], inn(r), out(r), n2(r.b)]))}${kv([['Balance on 01 November 2026', '£41,822.90'], ['Balance on 30 November 2026', gbp(last(R))]])}`); }

{ const L = rows(`11-02|Subscription|250\n11-10|Flexible withdrawal|-1000\n11-19|Replacement subscription|1000\n11-30|Interest|18.42`), c = r2(8200 + sum(L));
add('uk-flexible-isa-money-taken-out-and-put-back-in-the-same-month-no-running-balance', 1, L, `${h1('Flexible Cash ISA')}${NOV}${kv([['Opening balance', '£8,200.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Transaction', '>Amount (£)'], L.map(r => [dMy(r.d), r.s, sg(r.v)]))}`); }

{ const L = rows(`11-04|PAYMENT BY DEBIT CARD THANK YOU|300\n11-06|MONEY TRANSFER TO 40118822|-1500\n11-06|MONEY TRANSFER FEE 3.49%|-52.35\n11-14|WAITROSE CHELTENHAM|-71.9\n11-22|WAITROSE CHELTENHAM|12\n11-25|INTEREST ON MONEY TRANSFERS|-9.12`), c = r2(884.6 - sum(L));
add('uk-credit-card-money-transfer-into-the-customers-own-current-account-with-fee-and-percentage-CR-suffix', 1, L, `${h1('Credit Card Statement')}${m('Statement date 27 November 2026 &nbsp; Card number ending 4402')}${kv([['Previous balance', '£884.60'], ['New balance', gbp(c)], ['Credit limit', '£5,000.00'], ['Minimum payment', '£41.03'], ['Payment due date', '22 December 2026']])}${tx(['Transaction date', 'Posted', 'Details', '>Amount (£)'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, CARD); }

{ const L = rows(`11-02|Zettle payout|412.6\n11-05|HMRC VAT repayment|638.12\n11-09|Bookers Wholesale|-288.4\n11-12|Rent Unit 4 Calder Mill|-650\n11-16|Zettle payout|390.15\n11-23|Failed payment: Bookers Wholesale|102.75\n11-23|Bookers Wholesale|-102.75`), R = bank(1904.3, L);
add('uk-business-app-account-failed-payment-shown-as-its-own-incoming-row-newest-first', 1, [...L].reverse(), `${h1('Business Account statement')}${m('Pine & Pot Ltd &nbsp; Sort code 60-83-71')}${NOV}${tx(['Date', 'Transaction', '>Amount', '>Balance'], [...R].reverse().map(r => [dM(r.d), r.s, (r.v > 0 ? '+' : '−') + '£' + n2(r.v), '£' + n2(r.b)]))}${kv([['Opening balance', '£1,904.30'], ['Closing balance', gbp(last(R))]])}`); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|Social Welfare Child Benefit|280\n11-03|POS Dunnes Stores Navan|-96.14\n11-03|Contactless Applegreen M3|-7.9\n11-10|SEPA DD Irish Life Health|-118.22\n11-17|SEPA DD Irish Life Health recall|118.22\n11-24|TFR to Holiday Fund|-150`), R = bank(511.8, L), o = once(dMy);
add('ie-current-account-direct-debit-recalled-by-the-customer-payments-out-then-in-date-once', 1, L, `${h1('Current Account Statement')}${m('IBAN IE29 AIBK 9311 5212 3456 78')}${NOV}${tx(['Date', 'Transaction details', '>Payments - out', '>Payments - in', '>Balance'], [['31 Oct 2026', 'BALANCE FORWARD', '', '', n2(511.8)], ...R.map((r, i) => [o(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)])])}`); }

{ const L = rows(`06-30|Interest|-1412.6\n07-01|Moratorium interest added|-388.15\n08-01|Direct Debit|961.2\n09-01|Direct Debit|961.2\n09-30|Interest|-1398.44\n10-01|Direct Debit|961.2\n11-01|Direct Debit|961.2`), R = owed(148200, L);
add('ie-home-loan-interest-added-after-a-payment-break-debit-credit-with-euro-signs', 1, L, `${h1('Home Loan Statement')}${m('Statement period 1 June 2026 to 30 November 2026')}${tx(['Date', 'Details', '>Debit', '>Credit', '>Balance'], [['01/06/2026', 'Opening Balance', '', '', '€148,200.00'], ...R.map(r => [uk(r.d), r.s, out(r, eur), inn(r, eur), eur(r.b)]), ['30/11/2026', 'Closing Balance', '', '', eur(last(R))]])}`, LOAN); }

{ const L = rows(`11-02|Ryanair Dublin|-84.98\n11-06|Lidl Sliema|-31.27\n11-10|Direct debit settlement|402.15\n11-18|Ryanair Dublin|84.98\n11-25|Government stamp duty|-8.5`), c = r2(402.15 - sum(L));
add('eu-malta-visa-debit-and-credit-columns-flight-refunded-and-stamp-duty', 1, L, `${h1('Visa Classic Statement')}${m('Card number XXXX XXXX XXXX 6610 &nbsp; Statement date 30/11/2026')}${kv([['Previous balance', 'EUR 402.15'], ['New balance', 'EUR ' + n2(c)], ['Minimum payment', 'EUR 20.00'], ['Credit limit', 'EUR 2,500.00']])}${tx(['Date', 'Description', '>Debit', '>Credit'], L.map(r => [uk(r.d), r.s, out(r), inn(r)]))}`, CARD); }

{ const L = rows(`11-02|From current account NL44 RABO 0123 4567 89|500\n11-09|To current account NL44 RABO 0123 4567 89|-200\n11-16|To current account NL44 RABO 0123 4567 89|-500\n11-23|From current account NL44 RABO 0123 4567 89|200\n11-30|Credit interest|11.06`), c = r2(6410.5 + sum(L));
add('eu-netherlands-savings-equal-transfers-both-ways-comma-amounts-with-plus-and-minus-in-front', 1, L, `${h1('Savings account statement')}${m('Period 01-11-2026 to 30-11-2026')}${kv([['Opening balance', comma(6410.5)], ['Closing balance', comma(c)]])}${tx(['Date', 'Description', '>Amount EUR'], L.map(r => [uk(r.d).replace(/\//g, '-'), r.s, (r.v > 0 ? '+ ' : '- ') + comma(r.v)]))}`); }

{ const L = rows(`11-03|POS TERMINAL 0041 SETTLEMENT|1284.6\n11-03|POS COMMISSION 0041|-14.13\n11-10|POS TERMINAL 0041 SETTLEMENT|1190.25\n11-10|POS COMMISSION 0041|-13.09\n11-16|EFKA CONTRIBUTIONS|-742.8\n11-24|CASH DEPOSIT ATM PLUS|600\n11-27|SUPPLIER KRITIKOS SA|-1866.45`), R = bank(3318.7, L);
add('eu-greece-shop-account-card-takings-each-followed-by-its-commission-comma-running', 1, L, `${h1('Business Sight Account')}${m('IBAN GR16 0110 1250 0000 0001 2300 695 &nbsp; 01/11/2026 - 30/11/2026')}${tx(['Date', 'Value date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01/11/2026', '', 'OPENING BALANCE', '', '', comma(3318.7)], ...R.map(r => [uk(r.d), uk(r.d), r.s, out(r, comma), inn(r, comma), comma(r.b)]), ['30/11/2026', '', 'CLOSING BALANCE', '', '', comma(last(R))]])}`); }

{ const L = rows(`11-05|Instalment 7 of 48 principal and interest|188.42\n11-05|Interest for October|-39.17\n11-20|Early repayment|500\n11-20|Early repayment fee|-5`), R = owed(6120.88, L);
add('eu-lithuania-consumer-loan-early-repayment-and-fee-comma-lender-signed-running', 1, L, `${h1('Consumer loan statement')}${m('Agreement 26-118823 &nbsp; 2026-11-01 – 2026-11-30')}${kv([['Opening balance', comma(6120.88) + ' EUR'], ['Closing balance', comma(last(R)) + ' EUR']])}${tx(['Date', 'Operation', '>Amount, EUR', '>Balance, EUR'], R.map(r => [r.d, r.s, (r.v > 0 ? '-' : '') + comma(r.v), comma(r.b)]))}`, LOAN); }

// ================================================================ Canada
{ const L = rows(`11-02|CANADA CCB|612.33\n11-05|PAD ROGERS WIRELESS|-94.2\n11-05|GST CREDIT CANADA|129\n11-10|PAD FIT CLUB EAST|-61.02\n11-17|PAD DISPUTE CREDIT FIT CLUB EAST|61.02\n11-20|INTERAC PURCHASE METRO 118|-143.88\n11-30|MONTHLY ACCOUNT FEE|-11.95`), R = bank(208.4, L);
add('ca-joint-chequing-government-benefits-and-a-disputed-pre-authorized-debit-paid-back', 1, L, `${h1('Joint Chequing Account')}${m('For the period November 1, 2026 to November 30, 2026')}${tx(['Date', 'Transaction', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Nov 01', 'Opening balance', '', '', n2(208.4)], ...R.map(r => [`${D(r.d).mon} ${D(r.d).d}`, r.s, out(r), inn(r), n2(r.b)]), ['Nov 30', 'Closing balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Credit Card Cheque 004|-900\n11-03|Credit Card Cheque Fee|-9\n11-08|PAYMENT - THANK YOU / PAIEMENT - MERCI|250\n11-12|SHOPPERS DRUG MART #0881|-42.17\n11-15|BALANCE PROTECTION INSURANCE|-6.88\n11-19|SHOPPERS DRUG MART #0881|18.99`), c = r2(702.55 - sum(L));
add('ca-mastercard-with-a-credit-card-cheque-protection-insurance-and-bilingual-payment-minus-credits', 1, L, `${h1('Platinum Mastercard')}${m('Statement period Nov 1, 2026 to Nov 30, 2026 &nbsp; 5191 23XX XXXX 4471')}${kv([['Previous balance', '$702.55'], ['New balance', usd(c)], ['Minimum payment', '$44.00'], ['Payment due date', 'Dec 21, 2026'], ['Credit limit', '$4,000.00']])}${tx(['Trans. date', 'Post date', 'Description', '>Amount ($)'], L.map(r => [Md(r.d), Md(r.d), r.s, sg(-r.v)]))}`, CARD); }

{ const L = rows(`11-04|GIC PURCHASE 90 DAY 3.15%|-5000\n11-12|GIC MATURITY 8841|10000\n11-12|GIC INTEREST 8841|212.33\n11-13|TRANSFER TO CHEQUING 0419|-4212.33\n11-30|INTEREST EARNED|3.18`), c = r2(6020.44 + sum(L));
add('ca-savings-account-that-funds-one-guaranteed-certificate-and-receives-another-no-running-balance', 1, L, `${h1('High Rate Savings')}${m('November 1 to November 30, 2026')}${kv([['Opening balance', '$6,020.44'], ['Closing balance', usd(c)]])}${tx(['Date', 'Details', '>Withdrawn', '>Deposited'], L.map(r => [Mdy(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`11-02|Cheque 012 Dagenais Plumbing|-1840\n11-09|Payment|400\n11-17|Cheque 013 Rona|-265.4\n11-30|Interest|-31.12`), c = r2(3300 - sum(L));
add('ca-homeowner-credit-line-cheques-signed-by-the-lender-no-running-balance', 1, L, `${h1('Homeowner ReadiLine Statement')}${m('Nov 1, 2026 to Nov 30, 2026')}${kv([['Previous balance', '$3,300.00'], ['New balance', usd(c)], ['Interest rate', '6.45%']])}${tx(['Date', 'Description', '>Amount ($)'], L.map(r => [Md(r.d), r.s, sg(-r.v)]))}`, LOAN); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-02|Centrelink Family Tax Benefit|318.22\n11-04|Eftpos Woolworths Moonee Ponds|-88.4\n11-09|BPAY City West Water|-214.6\n11-12|BPAY refund City West Water|64.6\n11-18|PayID to S Tran netball fees|-120\n11-27|Osko from S Tran|20`), R = bank(402.88, L);
add('au-everyday-family-payment-bpay-part-refund-debits-with-minus-credits-plain-balance-dollar', 1, L, `${h1('Everyday Account Statement')}${m('BSB 063-000 &nbsp; Account 1022 3344')}${NOV}${tx(['Date', 'Transaction', '>Debit', '>Credit', '>Balance'], [['01 Nov 2026', 'Opening balance', '', '', '$402.88'], ...R.map(r => [dM(r.d), r.s, r.v < 0 ? '-$' + n2(r.v) : '', r.v > 0 ? '$' + n2(r.v) : '', '$' + n2(r.b)]), ['30 Nov 2026', 'Closing balance', '', '', '$' + n2(last(R))]])}`); }

{ const L = rows(`11-03|Inward TT Lakeside Imports USD|12500\n11-03|Inward TT fee|-10\n11-11|Outward TT Shenzhen Ruiyi Co|-7340\n11-11|Outward TT fee|-20\n11-20|FX sell USD buy AUD 0.6512|-3000`), R = bank(2210.05, L);
add('au-foreign-currency-usd-account-with-an-exchange-rate-column-and-transfer-fees', 1, L, `${h1('Foreign Currency Account')}${m('Currency: USD &nbsp; Statement 1 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Description', 'Rate', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov 2026', 'Opening balance', '', '', '', n2(2210.05)], ...R.map((r, i) => [dMy(r.d), r.s, i === 4 ? '0.6512' : '', out(r), inn(r), n2(r.b)]), ['30 Nov 2026', 'Closing balance', '', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-01|Salary Bayside Council|3120\n11-04|Visa purchase Chemist Warehouse|-46.15\n11-10|Internet withdrawal to 1188 2290|-900\n11-18|Visa purchase Bunnings|-210.75\n11-30|Interest charged|-288.6`), R = bank(-91200, L);
add('au-equity-access-line-salary-paid-in-balance-always-with-minus-single-amount', 1, L, `${h1('Equity Access Account')}${NOV}${kv([['Opening balance', '-$91,200.00'], ['Closing balance', usd(last(R))], ['Approved limit', '$150,000.00']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, usd(r.v), usd(r.b)]))}`); }

{ const L = rows(`11-02|ACC compensation|684.12\n11-05|AP rent Kauri Property|-520\n11-09|Eftpos Pak n Save Petone|-133.45\n11-16|Wilson Parking refund|18\n11-20|Loan pmt 0021 personal loan|-140\n11-27|DC J Tamihere flat power|72.5`), R = bank(96.4, L), o = once(dM);
add('nz-everyday-weekly-compensation-flatmate-share-and-loan-payment-withdrawals-deposits-date-once', 1, L, `${h1('Everyday Account')}${m('02-0500-0123456-000 &nbsp; 01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Transaction details', '>Withdrawals', '>Deposits', '>Balance'], [['', 'Opening balance', '', '', n2(96.4)], ...R.map(r => [o(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Closing balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-01|Notice given withdrawal|-2000\n11-14|Deposit from 0123456-00|750\n11-30|Interest|61.4\n11-30|RWT 33%|-20.26`), c = r2(18400 + sum(L));
add('nz-notice-saver-withdrawal-after-notice-and-resident-tax-with-a-percentage-in-the-row', 1, L, `${h1('32 Day Notice Saver')}${m('Statement from 01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '$18,400.00'], ['Closing balance', usd(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, usd(r.v)]))}`); }

// ================================================================ India, Singapore, South Africa
{ const L = rows(`11-02|BPPY CC PAYMENT DP0163 (Ref# ST26306)|18240\n11-04|SWIGGY BANGALORE|-642\n11-09|RELIANCE DIGITAL PUNE|-24990\n11-12|RELIANCE DIGITAL PUNE|2500\n11-20|INDIAN OIL FASTLANE NASHIK|-3010.5\n11-21|FUEL SURCHARGE WAIVER|30`), c = r2(18240 - sum(L)), t = ['19:04', '13:22', '18:40', '11:05', '08:17', '00:00'];
add('in-credit-card-date-pipe-time-column-and-credits-marked-with-a-plus-before-the-rupee-sign', 1, L, `${h1('Credit Card Statement')}${m('Billing Period 01 Nov, 2026 - 30 Nov, 2026 &nbsp; Card No. 4893 77XX XXXX 1042')}${kv([['Previous Statement Dues', '₹ 18,240.00'], ['Total Amount Due', '₹ ' + lakh(c)], ['Minimum Due', '₹ 1,310.00'], ['Credit Limit', '₹ 3,00,000.00']])}${tx(['DATE & TIME', 'TRANSACTION DESCRIPTION', '>AMOUNT'], L.map((r, i) => [`${uk(r.d)}| ${t[i]}`, r.s, (r.v > 0 ? '+ ' : '') + '₹ ' + lakh(r.v)]))}`, CARD); }

{ const L = rows(`11-01|Recharge UPI 430912|1000\n11-03|Toll Khalapur Plaza MH12AB4410|-240\n11-03|Toll Talegaon Plaza MH12AB4410|-100\n11-09|Toll Khalapur Plaza MH12AB4410|-240\n11-11|Toll reversal Khalapur Plaza MH12AB4410|240\n11-24|Parking Pune Airport MH12AB4410|-180`), R = bank(312.5, L);
add('in-toll-tag-wallet-statement-recharge-toll-and-a-reversed-double-charge-credit-before-debit', 1, L, `${h1('FASTag Account Statement')}${m('Vehicle MH12AB4410 &nbsp; 01-Nov-2026 to 30-Nov-2026')}${tx(['Transaction Date', 'Description', '>Credit Amount', '>Debit Amount', '>Available Balance'], R.map(r => [dash(r.d) + ' 10:42', r.s, n2(r.v > 0 ? r.v : 0), n2(r.v < 0 ? r.v : 0), n2(r.b)]))}${kv([['Opening Balance', n2(312.5)], ['Closing Balance', n2(last(R))]])}`); }

{ const L = rows(`11-02|NEFT CR SBIN0001 GRIHA FOODS PVT LTD|185000\n11-05|CHQ PAID 000412 MSEDCL|-14220\n11-09|LOAN AGAINST SHARES INT DEBIT|-3180.5\n11-15|MIN BAL CHGS INCL GST|-590\n11-18|REV MIN BAL CHGS INCL GST|590\n11-26|RTGS DR UTIB0002 SHREE STEELS|-120400`), R = bank(42810.4, L);
add('in-current-account-charge-reversed-debits-and-credits-with-value-date-and-lakh-balance-Cr', 1, L, `${h1('Current Account Statement')}${m('IFSC HDFC0000411 &nbsp; From 01/11/2026 To 30/11/2026')}${tx(['Txn Date', 'Value Date', 'Narration', '>Withdrawal Amt.', '>Deposit Amt.', '>Closing Balance'], R.map(r => [uk2(r.d), uk2(r.d), r.s, out(r, lakh), inn(r, lakh), lakh(r.b) + ' Cr']))}${m('Opening Balance 42,810.40 Cr')}`); }

{ const L = rows(`11-02|CHEQUE DEPOSIT 118822|4200\n11-04|RETURNED CHEQUE 118822 INSUFFICIENT FUNDS|-4200\n11-04|RETURNED CHEQUE CHARGE|-20\n11-12|GIRO IRAS INCOME TAX|-318.75\n11-24|FAST PAYMENT LIM BEE HOON|900`), R = bank(-150.2, L);
add('sg-current-account-returned-cheque-with-DR-and-CR-letters-in-their-own-column-after-the-balance', 1, L, `${h1('Business Current Account')}${m('Statement date 30 NOV 2026 &nbsp; 01 NOV 2026 - 30 NOV 2026')}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance', ''], [['01 NOV', 'BALANCE B/F', '', '', '150.20', 'DR'], ...R.map(r => [dM(r.d).toUpperCase(), r.s, out(r), inn(r), n2(r.b), r.b < 0 ? 'DR' : 'CR']), ['30 NOV', 'BALANCE C/F', '', '', n2(last(R)), last(R) < 0 ? 'DR' : 'CR']])}`); }

{ const L = rows(`11-02|PAYMENT VIA AXS|640.3\n11-06|GRAB *A-4410 SINGAPORE|-18.4\n11-09|SHOPEE SINGAPORE|-129.9\n11-15|SHOPEE SINGAPORE|129.9\n11-19|LATE PAYMENT CHARGE|-100\n11-21|LATE PAYMENT CHARGE REVERSAL|100\n11-28|COLD STORAGE NOVENA|-77.05`), c = r2(640.3 - sum(L));
add('sg-credit-card-paid-at-a-kiosk-late-charge-taken-back-and-a-full-return-CR-attached', 1, L, `${h1('Platinum Card Statement')}${m('Statement Date 30 Nov 2026 &nbsp; Payment Due Date 23 Dec 2026')}${kv([['Previous Balance', '640.30'], ['New Balance', n2(c)], ['Minimum Payment', '50.00'], ['Credit Limit', '9,000.00']])}${tx(['Trans Date', 'Post Date', 'Description', '>Amount (SGD)'], L.map(r => [dM(r.d), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]))}`, CARD); }

{ const L = rows(`11-01|ACCOUNT PROTECTION|-29.9\n11-03|FASHION WORLD GATEWAY|-899\n11-10|FASHION WORLD GATEWAY RETURN|449.5\n11-15|PAYMENT RECEIVED EFT|750\n11-20|HOMEWARE WORLD MENLYN|-1249.95\n11-25|INTEREST 21.75%|-38.62`), c = r2(2210.18 - sum(L));
add('za-clothing-store-account-six-months-plan-purchases-return-and-payment-signed-by-the-store', 1, L, `${h1('Store Account Statement')}${m('Account 6007 8512 3344 &nbsp; 1 November 2026 to 30 November 2026')}${kv([['Opening balance', 'R2,210.18'], ['Closing balance', 'R' + n2(c)], ['Credit limit', 'R8,000.00'], ['Minimum payment', 'R512.00'], ['Payment due date', '15 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-R' : 'R') + n2(r.v)]))}`, { card: true, loan: true, just: LOAN.just }); }

{ const L = rows(`11-02|PayShap Received: N Khumalo|450\n11-05|Send Cash|-300\n11-05|Fee: Send Cash|-10\n11-08|Send Cash Reversed|300\n11-08|Fee: Send Cash Reversed|10\n11-20|Debit Order: Netstar|-199`), R = bank(120.5, L), J = [R[0], R[1], R[3], R[5]];
add('za-app-bank-cash-send-reversed-together-with-the-fee-on-the-same-line', 1, L, `${h1('Main Account Statement')}${m('01/11/2026 - 30/11/2026')}${kv([['Opening Balance', 'R120.50'], ['Closing Balance', 'R' + n2(last(R))]])}${tx(['Date', 'Description', '>Money In', '>Money Out', '>Fee*', '>Balance'], [[uk(J[0].d), J[0].s, '450.00', '', '', n2(R[0].b)], [uk(J[1].d), J[1].s, '', '-300.00', '-10.00', n2(R[2].b)], [uk(J[2].d), J[2].s, '300.00', '', '10.00', n2(R[4].b)], [uk(J[3].d), J[3].s, '', '-199.00', '', n2(R[5].b)]])}`); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|ASOS.COM|-61\n11-06|Zara Oxford St|39.99\n11-09|Deliveroo|-24.6\n11-14|Autopay|110\n11-18|Uniqlo London|29.9\n11-25|Argos 4410|-85`), c = r2(210.4 - sum(L));
add('edge-shop-now-pay-later-account-refunds-for-last-months-buys-named-only-by-the-shop-signed-by-the-provider', 0, L, `${h1('Pay Later Account Statement')}${NOV}${kv([['Opening balance', '£210.40'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`, { loan: true, card: true, just: LOAN.just }); }

{ const L = rows(`11-03|Oak sideboard|-640\n11-05|Direct Debit SANTANDER|80\n11-12|Loyalty points redeemed|25\n11-19|Delivery|-35\n11-26|Direct Debit SANTANDER|80`), c = r2(480 - sum(L));
add('edge-furniture-shop-customer-account-points-redeemed-and-direct-debits-named-by-bank-signed-by-the-shop', 0, L, `${h1('Customer Account Statement')}${m('Holloway Furnishers')}${NOV}${kv([['Opening balance', '£480.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`, { loan: true, just: LOAN.just }); }

{ const L = rows(`11-04|Tesco Express|-18.2\n11-11|Shell Banbury|-31.8`);
add('edge-app-card-in-credit-all-month-after-an-old-refund-credit-printed-as-a-plain-number-spending-with-minus', 0, L, `${h1('Credit card statement')}${NOV}${kv([['Opening balance (in credit)', '£80.00'], ['Closing balance (in credit)', '£30.00'], ['Credit limit', '£1,500.00'], ['Minimum payment', '£0.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(r.v)]))}`, CARD); }

{ const L = rows(`11-04|Savings 5521 to Checking 0042|400\n11-20|Checking 0042 to Savings 5521|-400\n11-06|Payroll|900\n11-09|Rent|-700`), T = R => tx(['Date', 'Description', '>Amount'], R.map(r => [usS(r.d), r.s, n2(r.v)]));
add('edge-unsigned-transfers-section-whose-direction-is-only-in-the-order-of-the-account-names', 0, L, `${h1('Free Checking')}${NOVus}${kv([['Beginning balance', '$250.00'], ['Ending balance', '$450.00']])}${h3('Transfers')}${T(L.slice(0, 2))}${h3('Deposits')}${T([L[2]])}${h3('Withdrawals')}${T([L[3]])}`); }

{ const L = rows(`11-02|=HYPERLINK("http://x.test","Refund")|12.5\n11-05|&lt;img src=x onerror=alert(1)&gt; CAFE|-4.2\n11-09|@SUM(1+1)*cmd|' /C calc'!A0|-9`.replace("cmd|' /C calc'!A0", "cmd' /C calc'!A0")), R = bank(100, L);
add('edge-payees-with-spreadsheet-commands-image-tags-and-double-quotes-running', 0, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], [['01/11/2026', 'Opening balance', '', '', '100.00'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30/11/2026', 'Closing balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Unit trust redemption|125000000\n11-05|Property settlement Marina Bay|-118250500.75\n11-20|Bank charge|-0.05`), R = bank(4310250.1, L);
add('edge-private-bank-sums-over-one-hundred-million', 0, L, `${h1('Private Client Current Account')}${NOV}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01 Nov 2026', 'Opening balance', '', '', n2(4310250.1)], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov 2026', 'Closing balance', '', '', n2(last(R))]])}`); }

{ const L = rows(`11-03|Fuel|-60\n11-21|Fuel|-55.2\n11-02|Rent|-800\n11-01|Wages|1500\n11-28|Wages|1500\n11-14|Fuel refund|5.2`), c = r2(310 + sum(L));
add('edge-rows-grouped-by-category-and-not-in-date-order-no-running-balance', 0, L, `${h1('Current Account Statement')}${NOV}${kv([['Opening balance', '£310.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(r.v)]))}`); }

{ const L = rows(`11-03|Office rent|-1200\n11-08|Client Mardle|2400\n11-15|Stationery|-45.6\n11-22|Client Mardle refund|-150`), c = r2(900 + sum(L)), f = v => (v < 0 ? `( ${n2(v)} )` : n2(v));
add('edge-negatives-in-brackets-with-spaces-inside-the-brackets-no-running-balance', 0, L, `${h1('Business Account')}${NOV}${kv([['Opening balance', '900.00'], ['Closing balance', f(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, f(r.v)]))}`); }

{ const L = rows(`11-03|Coffee Hut|-4.5\n11-05|Transfer in|50\n11-05|Transfer out|-50\n11-19|Book Barn|-16.99`), R = bank(75, L);
add('edge-balance-after-each-row-printed-on-its-own-line-under-the-amount', 0, L, `${h1('Spending Account')}${NOV}${tx(['Date', 'Description', '>Amount'], R.flatMap(r => [[dMy(r.d), r.s, sg(r.v)], ['', '', `<span style="font-size:7pt">Balance ${n2(r.b)}</span>`]]))}${kv([['Opening balance', '£75.00'], ['Closing balance', gbp(last(R))]])}`); }

{ const L = rows(`11-03|Bakery|-3.2\n11-07|Salary|1200\n11-09|Gym|-30\n11-23|Gym refund|30`), R = bank(40, L);
add('edge-app-page-with-the-day-number-printed-above-the-month-in-the-date-column', 0, L, `${css('td{vertical-align:middle}')}${h1('Account statement')}${NOV}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [`<b>${D(r.d).d}</b><br><span style="font-size:7pt">${D(r.d).mon}</span>`, r.s, sg(r.v), n2(r.b)]))}${kv([['Opening balance', '£40.00'], ['Closing balance', gbp(last(R))]])}`); }

{ const L = rows(`11-03|Transfer to holiday pot|-100\n11-10|Transfer from holiday pot|100\n11-12|Groceries|-52.3\n11-26|Pay|640`), c = r2(220 + sum(L)), lab = v => `${n2(v)} ${v < 0 ? 'out' : 'in'}`;
add('edge-the-words-in-and-out-printed-after-each-amount-instead-of-a-sign', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£220.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, lab(r.v)]))}`); }

{ const L = rows(`11-02|Cash paid in|300\n11-09|Cheque 101|-120\n11-16|Cheque 102|-80\n11-23|Bank giro credit|80`), R = bank(500, L);
add('edge-half-a-page-of-small-print-in-a-second-column-with-dates-and-prices-beside-the-rows', 0, L, `${css('.w{display:flex;gap:24px}.w>div:first-child{width:62%}.s{width:34%;font-size:7.5pt}')}${h1('Basic Current Account')}${NOV}<div class="w"><div>${tx(['Date', 'Details', '>Out', '>In', '>Balance'], [['01 Nov', 'Opening balance', '', '', '500.00'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Nov', 'Closing balance', '', '', n2(last(R))]])}</div><div class="s"><p>From 14 January 2027 the unarranged overdraft fee changes to £5.00 a day, up to £35.00 a month.</p><p>Cheque clearing times changed on 1 June 2026. Items over £10,000.00 may take longer.</p></div></div>`); }

{ const L = rows(`11-02|Transfer from J Mbeki|500\n11-02|Transfer from J Mbeki|500\n11-03|Transfer to J Mbeki|-500\n11-15|Card Checkers Hyper|-212.4\n11-15|Card Checkers Hyper|-212.4`), c = r2(610 + sum(L)), T = tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(r.v)]));
add('edge-two-pairs-of-identical-rows-and-one-sent-back-single-amount-no-running-balance', 0, L, `${h1('Transaction Account')}${NOV}${kv([['Opening balance', '610.00'], ['Closing balance', n2(c)]])}${T}`); }

{ const L = rows(`2025-12-30|New year hotel deposit|-200\n2026-01-02|New year hotel deposit returned|200\n2026-01-05|Council tax|-141\n2026-01-28|Salary|1980.1`), R = bank(655.05, L), o = once(dM);
add('edge-january-statement-that-starts-in-december-equal-pair-across-the-year-end-day-and-month-only', 0, L, `${h1('Current Account')}${m('Statement period 30 December 2025 to 29 January 2026')}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], [['', 'Balance brought forward', '', '', n2(655.05)], ...R.map(r => [o(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Balance carried forward', '', '', n2(last(R))]])}`); }

// ================================================================ second batch, written after the first run and after reading the source: ordinary documents aimed at its weaker spots
{ const L = rows(`11-03|Direct debit|164.9\n11-12|Default charge written off|12\n11-30|Interest|-28.36`), R = owed(3904.12, L), K = L.filter(r => !/written/.test(r.s)), Q = owed(3904.12, K);
const page = (K, c) => `${h1('Hire Purchase Statement')}${m('Agreement number 7718820 &nbsp; Ford Fiesta')}${NOV}${kv([['Opening balance', '£3,904.12'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount', '>Balance'], K.map(r => [dMy(r.d), r.s, gbp(-r.v), gbp(r.b)]))}`;
add('uk-hire-purchase-statement-old-default-charge-written-off-signed-by-the-lender-running', 1, L, page(R, last(R)), LOAN);
add('ctl-uk-hire-purchase-statement-same-page-without-the-written-off-charge', 1, K, page(Q, last(Q)), LOAN); }

{ const L = rows(`11-02|Direct Debit MR T OKORO|211.3\n11-17|Commission redress|286.4\n11-30|Interest|-36.05`), c = r2(5210.4 - sum(L));
add('uk-car-finance-redress-credited-and-direct-debit-in-the-customers-name-signed-by-the-lender', 1, L, `${h1('Your Motor Finance Statement')}${m('Vehicle: Kia Ceed')}${NOV}${kv([['Opening balance', '£5,210.40'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(-r.v)]))}`, LOAN); }

{ const L = rows(`11-08|Target|-41.15\n11-20|Online payment Chase|140`);
add('us-app-credit-card-overpaid-with-a-bank-named-online-payment-after-one-purchase-balance-with-minus', 1, L, `${h1('Credit Card Statement')}${NOVus}${kv([['Opening balance', '-$88.20'], ['Closing balance', '$10.65'], ['Credit limit', '$2,000.00'], ['Minimum payment', '$0.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}`, CARD); }

{ const L = rows(`11-01|Standing Order MRS P LEE RENT|-640\n11-03|OLDFIELD ENGINEERING LTD|1812.44\n11-04|Direct Debit BRITISH GAS|-96.2\n11-05|Direct Debit LEEDS CITY COUNCIL|-151\n11-18|Direct Debit SKY DIGITAL|-44`), R = bank(388.9, L);
add('uk-current-account-money-out-only-by-direct-debit-and-standing-order-wages-named-by-employer-signed-running', 1, L, `${h1('Current Account Statement')}${m('Sort code 20-44-91 &nbsp; Account number 30118220')}${NOV}${kv([['Opening balance', '£388.90'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, gbp(r.v), gbp(r.b)]))}`); }

{ const L = rows(`11-02|UPI-KIRANA MART-9822@YBL|-412\n11-06|NEFT CR-CITI0002-VERTEX INFOTECH SALARY|68250\n11-07|ACH D- BAJAJ FINANCE LTD|-4120\n11-15|UPI-AIRTEL PREPAID|-299`), R = bank(5120.75, L);
add('in-savings-printout-with-a-closing-balance-column-and-no-other-balance-line', 1, L, `${h1('Statement of account')}${m('RTGS/NEFT IFSC: HDFC0000118 &nbsp; From : 01/11/2026 To : 30/11/2026')}${tx(['Date', 'Narration', 'Chq./Ref.No.', '>Withdrawal Amt.', '>Deposit Amt.', '>Closing Balance'], R.map((r, i) => [uk2(r.d), r.s, '0000' + (430912881 + i * 977), out(r, lakh), inn(r, lakh), lakh(r.b)]))}`, { just: /opening balance/i }); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert62: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
process.exit(0);
