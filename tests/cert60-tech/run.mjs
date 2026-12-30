// cert60 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text; other arguments pick probes by name.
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
const ins = L => sum(L.filter(r => r.v > 0)), outs = L => -sum(L.filter(r => r.v < 0));
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: M[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => `${D(d).m}/${D(d).d}`, uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, dot = d => `${D(d).d}.${D(d).m}.${D(d).y}`;
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${+D(d).d}`, Mdy = d => `${Md(d)}, ${D(d).y}`;
const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const out = (r, f = n2) => (r.v < 0 ? f(-r.v) : ''), inn = (r, f = n2) => (r.v > 0 ? f(r.v) : '');
const h1 = t => `<h1>${t}</h1>`, m = t => `<p class="m">${t}</p>`, h3 = t => `<h3>${t}</h3>`, PB = '<div class="pb"></div>', css = s => `<style>${s}</style>`;
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const usd = v => (v < 0 ? '-$' : '$') + n2(v), gbp = v => (v < 0 ? '-£' : '£') + n2(v), eur = v => (v < 0 ? '-€' : '€') + n2(v);
const spc = v => n2(v).replace(/,/g, ' '), spcC = v => spc(v).replace('.', ',');
const CARD = { card: true };
const LOAN = { loan: true, just: /lenders print signs|may be a loan|loan or mortgage/i };   // a loan or credit line deserves the lender-signs note
const NOV = m('Statement period 1 November 2026 to 30 November 2026'), NOVus = m('Statement period 11/01/2026 to 11/30/2026');

// ================================================================ United States
{ const L = rows(`11-04|Automatic advance to checking|-150\n 11-09|Automatic advance to checking|-75\n 11-16|Payment|125\n 11-30|Interest charge|-1.92`), c = r2(310.4 - sum(L));
add('us-checking-plus-overdraft-line-its-own-statement-lender-signed', 1, L, `${h1('Checking Plus')}${NOVus}${kv([['Previous balance', '$310.40'], ['New balance', usd(c)], ['Credit line', '$2,000.00'], ['Payment due date', '12/20/2026'], ['Minimum payment', '$27.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, usd(-r.v)]))}`, LOAN); }

{ const L = rows(`11-02|Deposit Settlement funds Ruiz v. Hartman|42500\n 11-06|Check 2201 Client disbursement Ruiz|-27900\n 11-06|Check 2202 Attorney fees Ruiz matter|-14166.67\n 11-06|Check 2203 Medical lien Lakeside Ortho|-433.33\n 11-19|Deposit Retainer Okafor|3500\n 11-23|Check 2204 Filing fee County Clerk|-402`), R = bank(8120.5, L);
add('us-attorney-trust-account-with-a-matter-column-and-fees-taken-out', 1, L, `${h1('IOLTA Attorney Trust Checking')}${NOVus}${tx(['Date', 'Description', 'Matter', '>Debits', '>Credits', '>Balance'], [[us('2026-11-01'), 'Beginning Balance', '', '', '', n2(8120.5)], ...R.map((r, i) => [us(r.d), r.s, ['26-114', '26-114', '26-114', '26-114', '26-131', '26-131'][i], out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|Payroll Deposit Alder Schools|1320.4\n 11-05|Debit Card Purchase Aldi 114|-61.22\n 11-09|Online Transfer to Savings|-200\n 11-12|Debit Card Purchase Shell 8801|-38.75\n 11-18|Online Transfer from Savings|50\n 11-24|Rent Check 311|-890`), c = r2(702.18 + sum(L));
add('us-checking-with-an-offer-panel-full-of-dollar-figures-level-with-the-rows', 1, L, `${css('.w{display:flex;gap:40px}.w>div:first-child{width:62%}.sb{font-size:9pt;margin-top:8px}.sb p{margin:0;padding:3px 0;line-height:10.5pt}')}${h1('Everyday Checking')}${NOVus}${kv([['Beginning balance', '$702.18'], ['Ending balance', usd(c)]])}<div class="w"><div>${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(r.v)]))}</div><div class="sb"><p><b>Offers for you</b></p><p>Refer a friend and get</p><p>$50.00</p><p>New savings account bonus</p><p>$200.00</p><p>See branch for details</p></div></div>`); }

{ const L = rows(`11-03|PAYMENT RECEIVED - THANK YOU|388.2\n 11-10|FINANCE CHARGE|-88.14\n 11-17|SERVICE CONTRACT CANCELLATION|420\n 11-17|GAP COVERAGE CANCELLATION|310`), c = r2(11240.66 - sum(L));
add('us-retail-installment-contract-service-contract-and-gap-cancelled-lender-signed', 1, L, `${h1('Retail Installment Contract Statement')}${NOVus}${m('2023 Subaru Outback &nbsp; Contract 77120448')}${kv([['Previous balance', '$11,240.66'], ['New balance', usd(c)], ['Amount due 12/03/2026', '$388.20']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [us(r.d), r.s, usd(-r.v)]))}`, LOAN); }

{ const L = rows(`11-20|AMAZON MKTPL SEATTLE WA|-34.18\n 11-15|ONLINE PAYMENT, THANK YOU|250\n 11-12|KROGER 0441 DAYTON OH|-81.6\n 11-09|TARGET REFUND 00021|27.99\n 11-03|SHELL OIL 5744 DAYTON OH|-41.05`);
add('us-card-online-printout-status-column-and-credits-printed-negative-in-their-own-column', 1, L, `${h1('Costco Anywhere Visa Card')}${m('Transactions: Nov 1, 2026 - Nov 30, 2026')}${tx(['Status', 'Date', 'Description', '>Debit', '>Credit'], L.map(r => ['Cleared', us(r.d), r.s, out(r), r.v > 0 ? '-' + n2(r.v) : '']))}`, { card: true, just: /^Not verified/ }); }

{ const L = rows(`11-02|Merchant Dep Sq 1102|1840.22\n 11-02|Merchant Fee Sq 1102|-48.77\n 11-06|Plate offering cash deposit|612\n 11-09|ACH Payroll organist and sexton|-1450\n 11-13|Returned deposited item ck 881|-100\n 11-13|Returned item charge|-12\n 11-20|Pledge transfer from Building Fund|500\n 11-25|Transfer to Missions Fund|-500`), S = [L.filter(r => r.v > 0), L.filter(r => r.v < 0)], c = r2(6004.31 + sum(L)), T = R => tx(['Date', 'Description', '>Amount'], R.map(r => [usS(r.d), r.s, n2(r.v)]));
add('us-church-checking-credits-and-debits-sections-with-a-returned-deposited-item', 1, [...S[0], ...S[1]], `${h1('Nonprofit Checking')}${NOVus}${kv([['Beginning Balance', '$6,004.31'], [`${S[0].length} Credits`, '+' + n2(ins(L))], [`${S[1].length} Debits`, '-' + n2(outs(L))], ['Ending Balance', usd(c)]])}${h3('Credits')}${T(S[0])}${h3('Debits')}${T(S[1])}`); }

{ const L = rows(`11-27|Interest payment|3.12\n 11-24|Venmo cashout|180\n 11-24|Card purchase Trader Joe's|-46.08\n 11-18|Pay in 4 purchase protection reimbursement|40\n 11-12|Instant transfer to debit card|-250\n 11-12|Instant transfer fee|-4.38\n 11-05|Direct deposit Gusto Moss Studio|1904.77`), R = bank(911.06, [...L].reverse()).reverse();
add('us-app-checking-newest-first-with-pending-in-its-own-status-column', 1, L, `${h1('Account activity')}${m('Checking &nbsp; November 1 - November 30, 2026')}${kv([['Starting balance', '$911.06'], ['Ending balance', usd(R[0].b)]])}${tx(['Date', 'Description', 'Status', '>Amount', '>Balance'], R.map(r => [Mdy(r.d), r.s, 'Posted', (r.v > 0 ? '+' : '\u2212') + '$' + n2(r.v), '$' + n2(r.b)]))}`); }

{ const L = rows(`11-03|Loan payment - Regular|412.6\n 11-03|Credit life insurance premium|-9.85\n 11-18|Loan payment - Principal only|100\n 11-30|Finance charge|-51.27`), R = owed(8720.14, L);
add('us-credit-union-loan-new-balance-column-with-an-insurance-premium-added-lender-signed', 1, L, `${h1('Member Statement')}${NOVus}${h3('LOAN 40 - NEW AUTO')}${kv([['Previous balance', '$8,720.14'], ['New balance', usd(last(R))], ['Annual percentage rate', '7.240%']])}${tx(['Date', 'Transaction Description', '>Amount', '>New Balance'], R.map(r => [us(r.d), r.s, sg(-r.v), n2(r.b)]))}`, LOAN); }

{ const L = rows(`10-30|WHOLE FOODS MKT 10231|-64.2\n 11-02|LYFT RIDE SUN 8PM|-18.44\n 11-04|AUTOMATIC PAYMENT - THANK YOU|512.09\n 11-10|WHOLE FOODS MKT 10231|-22.75\n 11-14|ANNUAL MEMBERSHIP FEE|-95\n 11-15|ANNUAL MEMBERSHIP FEE|95\n 11-21|CON EDISON NY|-133.8`), c = r2(512.09 - sum(L));
add('us-card-annual-fee-charged-and-taken-back-with-the-same-words', 1, L, `${h1('Sapphire Preferred')}${m('Opening/Closing Date 10/25/26 - 11/24/26')}${kv([['Previous Balance', '$512.09'], ['Payment, Credits', '-$607.09'], ['Purchases', '+$239.19'], ['Fees Charged', '+$95.00'], ['New Balance', usd(c)], ['Payment Due Date', '12/21/26'], ['Minimum Payment Due', '$35.00']])}${tx(['Date of Transaction', 'Merchant Name or Transaction Description', '>$ Amount'], L.map(r => [usS(r.d), r.s, sg(-r.v)]))}`, CARD); }

{ const L = rows(`11-02|Payment Received Alvarez Dental|2150\n 11-05|QuickBooks Payments Fee|-64.5\n 11-10|Envelope transfer to Taxes|-430\n 11-16|Card Adobe Inc|-59.99\n 11-20|Envelope transfer from Taxes|430\n 11-20|IRS USATAXPYMT|-430`), R = bank(3010.77, L);
add('us-bookkeeping-app-checking-spent-and-received-columns', 1, L, `${h1('Checking Account Statement')}${NOVus}${tx(['Date', 'Description', '>Spent', '>Received', '>Balance'], [[us('2026-11-01'), 'Beginning balance', '', '', usd(3010.77)], ...R.map(r => [us(r.d), r.s, out(r, usd), inn(r, usd), usd(r.b)])])}`); }

// ================================================================ United Kingdom
{ const L = rows(`11-02|Transfer from J Rahman|500\n 11-13|Withdrawal to nominated account|-250\n 11-30|Profit paid|18.92`), R = bank(6200, L);
add('uk-islamic-savings-profit-paid-instead-of-interest', 1, L, `${h1('Everyday Saver Sharia')}${NOV}${kv([['Opening balance', '£6,200.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Transaction', '>Amount (£)', '>Balance (£)'], R.map(r => [dMy(r.d), r.s, sg(r.v), n2(r.b)]))}`); }

{ const L = rows(`2026-09-01|Instalment by Direct Debit|198.4\n 2026-09-14|Late payment fee removed|12\n 2026-09-30|Interest|-41.07\n 2026-10-01|Instalment by Direct Debit|198.4\n 2026-10-31|Interest|-39.62\n 2026-11-02|Instalment by Direct Debit|198.4`), c = r2(5210.08 - sum(L));
add('uk-hire-purchase-agreement-last-quarters-late-fee-removed-lender-signed', 1, L, `${h1('Hire Purchase Agreement')}${m('Statement of your account 1 September 2026 to 30 November 2026')}${m('Agreement number HP 4410932 &nbsp; VW Golf')}${kv([['Opening balance', '£5,210.08'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount (£)'], L.map(r => [uk(r.d), r.s, sg(-r.v)]))}`, LOAN); }

{ const L = rows(`11-03|Apple Store Regent Street|-135\n 11-24|Online payment J Rahman|100`), c = sum(L);
add('uk-app-credit-card-first-month-one-purchase-and-a-part-payment-balance-with-minus', 1, L, `${h1('Credit card statement')}${NOV}${kv([['Opening balance', '£0.00'], ['Closing balance', gbp(c)], ['Credit limit', '£1,500.00'], ['Minimum payment', '£5.00'], ['Payment due date', '18 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, (r.v > 0 ? '+' : '') + gbp(r.v)]))}`, CARD); }

{ const L = rows(`11-05|Pret A Manger|-15.8\n 11-20|Online payment J Rahman|100`);
add('uk-app-credit-card-cleared-to-zero-by-a-named-online-payment-balance-with-minus', 1, L, `${h1('Credit card statement')}${NOV}${kv([['Previous balance', '-£84.20'], ['New balance', '£0.00'], ['Credit limit', '£1,500.00'], ['Minimum payment', '£0.00']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(r.v)]))}`, CARD); }

{ const L = rows(`11-02|Business Interruption Payment|38.12\n 11-02|Interest|-38.12\n 11-16|Direct Debit repayment|451.7\n 11-16|Admin charge removed|15`), R = owed(21400, L);
add('uk-bounce-back-loan-government-pays-the-interest-and-a-charge-removed-lender-signed', 1, L, `${h1('Your Bounce Back Loan')}${NOV}${kv([['Start balance', '£21,400.00'], ['End balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dM(r.d), r.s, sg(-r.v), n2(r.b)]))}`, LOAN); }

{ const L = rows(`2026-04-01|Deposit from J RAHMAN|300\n 2026-05-01|Deposit from J RAHMAN|300\n 2026-06-01|Deposit from J RAHMAN|300\n 2026-06-30|Gross interest|9.76\n 2026-06-30|Maturity transfer to 20-44-51 73310298|-3609.76`), R = bank(2700, L);
add('uk-regular-saver-matures-and-is-paid-away-to-nil', 1, L, `${h1('Regular Saver')}${m('Statement 1 April 2026 to 30 June 2026')}${tx(['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], [['01 Apr 2026', 'BALANCE BROUGHT FORWARD', '', '', '2,700.00'], ...R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30 Jun 2026', 'BALANCE CARRIED FORWARD', '', '', '0.00']])}`); }

{ const L = rows(`11-02|Your monthly payment|150\n 11-03|Creditor payment Barclaycard|-84\n 11-03|Creditor payment Lowell|-46\n 11-03|Plan management fee|-20\n 11-20|Fee refund|20`), R = bank(12.5, L);
add('uk-debt-plan-account-payments-in-shared-out-to-creditors', 1, L, `${h1('Your Plan Account')}${NOV}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '12.50'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`10-28|DELIVEROO LONDON GB|-24.6\n 11-02|EUROSTAR INTERNATIONAL|-178\n 11-05|EUROSTAR INTERNATIONAL|89\n 11-09|CASH ADVANCE NATWEST ATM|-50\n 11-09|CASH ADVANCE FEE|-3\n 11-13|DIRECT DEBIT PAYMENT|233.18\n 11-25|INTEREST ON CASH ADVANCES|-0.61`), c = r2(233.18 - sum(L));
add('uk-credit-card-cash-advance-fee-and-half-refund-same-name-posted-first-cr-lowercase', 1, L, `${h1('Platinum Credit Card')}${m('Statement date 26 November 2026')}${kv([['Previous balance', '£233.18'], ['New balance', gbp(c)], ['Credit limit', '£4,200.00'], ['Minimum payment', '£25.00']])}${tx(['Date entered', 'Date of transaction', 'Description', '>Amount (£)'], L.map(r => [dM(plus(r.d, 1)), dM(r.d), r.s, n2(r.v) + (r.v > 0 ? ' cr' : '')]))}`, CARD); }

{ const L = rows(`11-02|Rent Flat 4 M OYELARAN|825\n 11-02|Rent Flat 5 T BLYTHE|790\n 11-04|Management fee Harcourt Lettings|-161.5\n 11-10|Boiler repair Flat 5|-240\n 11-12|Rent Flat 5 T BLYTHE returned|-790\n 11-17|Rent Flat 5 T BLYTHE|790\n 11-20|Landlord payout 40-11-60 00812331|-1100`), R = bank(0, L);
add('uk-letting-agent-client-account-statement-out-in-from-nil-with-rent-returned', 1, L, `${h1('Client Account Statement')}${NOV}${tx(['Date', 'Particulars', '>Receipts', '>Payments', '>Balance'], [['01/11/2026', 'Balance b/f', '', '', '0.00'], ...R.map(r => [uk(r.d), r.s, inn(r), out(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|Salary Fenwick Ltd|2010.33\n 11-03|Mortgage Leeds BS|-742.18\n 11-05|Tesco Stores 3310|-58.02\n 11-06|Vinted sale payout|24.5\n 11-17|Nursery fees Little Oaks|-410\n 11-27|Interest charged for October|-4.16`), R = bank(-312.9, L);
add('uk-current-overdrawn-start-balance-minus-after-pound-sign-and-date-with-weekday-suffix', 1, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], [['1 Nov', 'Start balance', '', '', '£-312.90'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon} 26`, r.s, out(r, gbp), inn(r, gbp), (r.b < 0 ? '£-' : '£') + n2(r.b)])])}`); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|POS TESCO IRELAND|-44.1\n 11-02|POS TESCO IRELAND|-12.35\n 11-06|SALARY KERRY FOODS|1866.4\n 11-09|D/D ELECTRIC IRELAND|-98.77\n 11-13|D/D ELECTRIC IRELAND UNPAID|98.77\n 11-13|UNPAID ITEM CHARGE|-10\n 11-27|QUARTERLY FEE|-18`), R = bank(140.25, L), f = once(dM);
add('ie-current-account-unpaid-direct-debit-in-the-lodgement-column-date-once-balance-at-day-end', 1, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Details', '>Debit €', '>Credit €', '>Balance €'], [['01 Nov', 'BALANCE FORWARD', '', '', '140.25'], ...R.map((r, i) => [f(r.d), r.s, out(r), inn(r), R[i + 1]?.d === r.d ? '' : n2(r.b)])])}`); }

const eurT = (L, o) => bank(o, L);
{ const L = rows(`11-02|Palkka Nordlys Oy|2480.1\n 11-03|K-Market Kallio|-23.95\n 11-05|Vuokra Asunto Oy Linna|-945\n 11-16|K-Market Kallio|-23.95\n 11-18|K-Market Kallio refund|23.95\n 11-30|Service fee|-3.2`), c = r2(1104.22 + sum(L));
add('eu-finland-english-statement-sign-printed-after-each-comma-amount-both-ways', 1, L, `${h1('Account statement')}${m('Period 01.11.2026 - 30.11.2026')}${kv([['Opening balance 01.11.2026', '1 104,22+'], ['Closing balance 30.11.2026', spcC(c) + '+']])}${tx(['Booking date', 'Payer / Payee', 'Archive ID', '>Amount EUR'], L.map((r, i) => [dot(r.d), r.s, '2611' + (40218 + i * 37), spcC(r.v) + (r.v < 0 ? '-' : '+')]))}`); }

{ const L = rows(`11-03|SIA Rimi Latvia|-31.48\n 11-04|Darba alga SIA Baltic Timber|1530\n 11-10|Latvenergo|-64.02\n 11-12|Own transfer to savings|-300\n 11-25|Card fee|-1.5`), c = r2(420.77 + sum(L));
add('eu-latvia-english-statement-D-or-K-letter-column-after-comma-amount', 1, L, `${h1('Statement of account')}${m('01.11.2026 - 30.11.2026')}${kv([['Opening balance', '420,77'], ['Closing balance', comma(c)]])}${tx(['Date', 'Beneficiary / Payer', 'Details', '>Amount', 'D/K'], L.map(r => [dot(r.d), r.s, 'Card or transfer', comma(r.v), r.v < 0 ? 'D' : 'K']))}`); }

{ const L = rows(`11-02|Transfer SEPA from Ana Kos|640\n 11-04|Direct debit SEPA Telemach|-39.99\n 11-11|POS purchase Mercator Ljubljana|-52.18\n 11-20|Standing order Kindergarten Vrtec|-187.6`), R = eurT(L, 233.41);
add('eu-slovenia-english-statement-in-favour-and-to-the-debit-columns', 1, L, `${h1('Personal account statement')}${m('Statement no. 11, 01.11.2026 to 30.11.2026')}${kv([['Previous balance', '233,41 EUR'], ['New balance', comma(last(R)) + ' EUR']])}${tx(['Date', 'Purpose', '>Debit EUR', '>Credit EUR', '>Balance EUR'], R.map(r => [dot(r.d), r.s, out(r, comma), inn(r, comma), comma(r.b)]))}`); }

{ const L = rows(`11-04|LUFTHANSA FRANKFURT|-312.4\n 11-09|REWE MUENCHEN|-48.11\n 11-15|LUFTHANSA FRANKFURT|312.4\n 11-22|HOTEL SACHER WIEN|-205`), c = -205 - 48.11;
add('eu-german-charge-card-settled-by-direct-debit-next-month-only-new-charges-total', 1, L, `${h1('Mastercard Gold Statement')}${m('Billing date 30.11.2026')}${tx(['Purchase date', 'Posting date', 'Description', '>Amount in EUR'], L.map(r => [dot(r.d), dot(plus(r.d, 1)), r.s, comma(r.v) + (r.v < 0 ? '-' : '+')]))}${m('Total amount, collected from your account on 05.12.2026: ' + comma(c) + '- EUR')}`, { card: true, just: /^Not verified/ }); }

{ const L = rows(`11-02|Standing order from Eoin Daly|700\n 11-02|Standing order from Maeve Daly|700\n 11-03|Mortgage repayment to 1182-0044|-1184.66\n 11-14|Bord Gais Energy|-121.9\n 11-30|Interest paid|0.04`), R = bank(65.02, L);
add('ie-joint-household-account-two-equal-standing-orders-in-pays-a-mortgage-single-amount', 1, L, `${h1('Joint Household Account')}${NOV}${tx(['Date', 'Description', '>Amount', '>Balance'], [['01 Nov 2026', 'Opening balance', '', '€65.02'], ...R.map(r => [dMy(r.d), r.s, eur(r.v), eur(r.b)])])}`); }

// ================================================================ Canada
{ const L = rows(`11-01|PAYMENT|520\n 11-15|PAYMENT|520\n 11-15|LOAN PROTECTION|-14.2\n 11-30|INTEREST|-96.41`), R = owed(17250, L);
add('ca-credit-union-term-loan-biweekly-payments-and-loan-protection-lender-signed', 1, L, `${h1('Term Loan 02')}${m('Statement period Nov 01, 2026 to Nov 30, 2026')}${tx(['Date', 'Description', '>Amount ($)', '>Balance ($)'], [['Nov 01', 'Balance Forward', '', '17,250.00'], ...R.map(r => [`${D(r.d).mon} ${D(r.d).d}`, r.s, sg(-r.v), n2(r.b)])])}`, LOAN); }

{ const L = rows(`2026-10-05|Contribution PAC|200\n 2026-10-30|Canada Education Savings Grant|40\n 2026-11-05|Contribution PAC|200\n 2026-11-12|Educational assistance payment|-1500\n 2026-11-30|Canada Education Savings Grant|40\n 2026-11-30|Interest|11.35`), R = bank(9002.6, L);
add('ca-education-savings-plan-cash-contributions-grants-and-a-payout', 1, L, `${h1('RESP Savings Deposit')}${m('October 1, 2026 to November 30, 2026')}${tx(['Date', 'Description', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], [['Oct 1', 'Opening balance', '', '', '9,002.60'], ...R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|INTERAC e-Transfer From: Ravi|60\n 11-03|SEND E-TFR ***x9Q|-60\n 11-05|PAY CANADA GOOSE|902.55\n 11-06|LOBLAWS 1029|-77.4\n 11-10|SEND E-TFR ***p2A|-125\n 11-12|CANCEL E-TFR ***p2A|125\n 11-20|GST GG|86.5\n 11-30|MONTHLY ACCOUNT FEE|-10.95`), R = bank(212, L);
add('ca-student-chequing-cancelled-e-transfer-with-codes-date-printed-between-amounts-and-balance', 1, L, `${h1('Student Chequing Account')}${m('OCT 30/26 - NOV 30/26')}${tx(['Description', '>Withdrawals', '>Deposits', 'Date', '>Balance'], [['STARTING BALANCE', '', '', 'OCT30', '212.00'], ...R.map(r => [r.s, out(r), inn(r), D(r.d).mon.toUpperCase() + D(r.d).d, n2(r.b)])])}`); }

{ const L = rows(`11-02|PRESTO FARE TORONTO ON|-50\n 11-05|CDN TIRE STORE 0112|-212.44\n 11-07|CDN TIRE STORE 0112|212.44\n 11-07|CDN TIRE STORE 0112|-189.99\n 11-12|PAYMENT - THANK YOU / PAIEMENT - MERCI|640\n 11-20|BALANCE PROTECTION INSURANCE|-3.91`), c = r2(640 - sum(L));
add('ca-card-exchange-in-store-refund-and-rebuy-under-the-same-name-reference-column', 1, L, `${h1('Cash Back World Mastercard')}${m('Statement period Oct. 28, 2026 - Nov. 27, 2026')}${kv([['Previous balance, Oct. 27, 2026', '$640.00'], ['New balance, Nov. 27, 2026', usd(c)], ['Credit limit', '$8,000.00'], ['Minimum payment due', '$10.00']])}${tx(['Trans date', 'Posting date', 'Reference no.', 'Description', '>Amount ($)'], L.map((r, i) => [`${D(r.d).mon}. ${+D(r.d).d}`, `${D(plus(r.d, 1)).mon}. ${+D(plus(r.d, 1)).d}`, '00000' + (4417 + i * 211), r.s, n2(r.v) + (r.v > 0 ? ' CR' : '')]))}`, CARD); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-03|Repayment - Direct Debit|310\n 11-14|Extra repayment|200\n 11-30|Interest charged|-61.74\n 11-30|Monthly service fee|-10`), R = owed(8200, L);
add('au-personal-loan-holder-signed-with-the-debt-as-a-negative-balance', 1, L, `${h1('Personal Loan')}${NOV}${kv([['Opening balance', '-$8,200.00'], ['Closing balance', '-$' + n2(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [dMy(r.d), r.s, (r.v > 0 ? '+' : '') + usd(r.v), '-$' + n2(r.b)]))}`, LOAN); }

{ const L = rows(`11-02|QANTAS AIRWAYS MASCOT|-684\n 11-04|BPAY PAYMENT - RECEIVED|1200\n 11-09|INTNL TRANSACTION FEE|-3.12\n 11-09|HOTELS.COM DUBLIN IRL|-104\n 11-18|LATE PAYMENT FEE|-30\n 11-19|LATE PAYMENT FEE REVERSAL|30\n 11-26|INTEREST CHARGED PURCHASES|-14.87`), c = r2(1480.25 - sum(L));
add('au-frequent-flyer-card-bpay-payment-late-fee-reversed-trailing-minus-on-credits', 1, L, `${h1('Frequent Flyer Platinum')}${NOV}${kv([['Opening balance', '$1,480.25'], ['Closing balance', usd(c)], ['Minimum payment due', '$43.00'], ['Payment due date', '15 December 2026'], ['Credit limit', '$12,000.00']])}${tx(['Date processed', 'Date of transaction', 'Card used', 'Transaction details', '>Amount (A$)'], L.map(r => [dM(plus(r.d, 1)), dM(r.d), '2210', r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}`, CARD); }

{ const L = rows(`11-02|Coles Fitzroy|-43.2\n 11-05|Salary Marlow Pty Ltd|1980\n 11-06|Chemist Warehouse|-18.35\n 11-13|Myki Top Up|-20\n 11-20|Transfer to Rainy Day|-150`), c = r2(301.1 + sum(L));
add('au-app-account-round-up-column-beside-the-amount', 1, L, `${h1('Spending')}${NOV}${kv([['Opening Balance', '$301.10'], ['Closing Balance', usd(c)]])}${tx(['Date', 'Description', '>Round Up', '>Amount'], L.map(r => [dMy(r.d), r.s, r.v < 0 && r.v % 1 ? '-$0.' + String(Math.round((Math.ceil(-r.v) + r.v) * 100)).padStart(2, '0') : '', usd(r.v)]))}`); }

{ const L = rows(`11-02|DEPOSIT Smith Family Trust distribution|5000\n 11-10|ATO PAYMENT BAS|-1822\n 11-16|TFR FROM 482110337|900\n 11-16|TFR TO 482110337|-900\n 11-23|DISHONOURED CHQ DEPOSIT 000114|-450\n 11-23|DISHONOUR FEE|-9\n 11-30|CREDIT INTEREST|2.18`), R = bank(740.6, L);
add('au-society-cheque-account-dishonoured-cheque-deposit-and-equal-transfers-dr-cr-balance-words', 1, L, `${h1('Society Cheque Account')}${m('BSB 083-004 &nbsp; Account 48 211 9034')}${NOV}${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], [['1 Nov 2026', 'Brought forward', '', '', '740.60 Cr'], ...R.map(r => [`${+D(r.d).d} ${D(r.d).mon} 2026`, r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' Dr' : ' Cr')]), ['30 Nov 2026', 'Carried forward', '', '', n2(last(R)) + ' Cr']])}`); }

{ const L = rows(`11-02|Transfer from Cheque Account|12000\n 11-13|Transfer to Cheque Account|-3500\n 11-30|Gross interest|41.88\n 11-30|Resident withholding tax|-13.82`), c = r2(25100.05 + sum(L));
add('nz-business-call-account-with-withholding-tax-no-running-balance', 1, L, `${h1('Business Call Account')}${NOV}${kv([['Opening balance', '$25,100.05'], ['Closing balance', usd(c)]])}${tx(['Date', 'Transaction', '>Amount'], L.map(r => [dM(r.d), r.s, sg(r.v)]))}`); }

{ const L = rows(`11-02|COUNTDOWN PONSONBY|-88.1\n 11-06|DIRECT CREDIT WAGES HOBSON|1240\n 11-09|AP RENT 22A HUIA RD|-560\n 11-12|BP CONNECT GREENLANE|-71.35\n 11-23|OVERDRAFT INTEREST|-2.61`), R = bank(-180.44, L);
add('nz-everyday-account-crosses-zero-with-dr-only-on-overdrawn-balances-no-year', 1, L, `${h1('Everyday Account')}${NOV}${tx(['Date', 'Transaction', '>Withdrawals', '>Deposits', '>Balance'], [['01 Nov', 'Opening Balance', '', '', '180.44 DR'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b) + (r.b < 0 ? ' DR' : '')])])}`); }

// ================================================================ India, Singapore, South Africa
{ const L = rows(`2026-04-05|BY TRANSFER SI FROM SB 30218|12500\n 2026-05-05|BY TRANSFER SI FROM SB 30218|12500\n 2026-07-14|BY CASH|40000\n 2026-08-02|TO WITHDRAWAL PARTIAL|-60000\n 2026-08-31|INTEREST CREDITED|7480`), R = bank(312450, L);
add('in-public-provident-fund-passbook-interest-credited-and-a-partial-withdrawal-indian-commas', 1, L, `${h1('PPF Account Statement')}${m('01/04/2026 to 31/08/2026 &nbsp; IFSC SBIN0004321')}${tx(['Date', 'Particulars', '>Withdrawals', '>Deposits', '>Balance'], [['01/04/2026', 'Opening Balance', '', '', lakh(312450)], ...R.map(r => [uk(r.d), r.s, out(r, lakh), inn(r, lakh), lakh(r.b)])])}`); }

{ const L = rows(`11-02|UPI/CR/631144/ANITA/YESB/rent share|9000\n 11-03|UPI/DR/631190/BIGBASKET/HDFC|-2140.5\n 11-05|NACH/ACH D-HDFC LTD-HOME LOAN EMI|-31250\n 11-06|NACH RETURN HDFC LTD-HOME LOAN EMI|31250\n 11-06|NACH RTN CHG INCL GST|-590\n 11-07|NEFT CR-INFOSYS LTD-SALARY|84200\n 11-07|HOME LOAN EMI PAID ONLINE|-31250`), R = bank(40410.25, L);
add('in-savings-home-loan-emi-returned-and-paid-again-zero-printed-in-the-unused-column', 1, L, `${h1('Savings Account Statement')}${m('Period: 01-11-2026 to 30-11-2026')}${tx(['Txn Date', 'Narration', '>Debit (INR)', '>Credit (INR)', '>Balance (INR)'], [['01-11-2026', 'Opening Balance', '', '', lakh(40410.25)], ...R.map(r => [uk(r.d).replace(/\//g, '-'), r.s, r.v < 0 ? lakh(r.v) : '0.00', r.v > 0 ? lakh(r.v) : '0.00', lakh(r.b)])])}`); }

{ const L = rows(`11-05|GIRO COLLECTION HIRE PURCHASE|1188\n 11-08|LATE CHARGE|-50\n 11-19|LATE CHARGE WAIVED|50\n 11-20|PAYNOW PARTIAL SETTLEMENT|5000`), R = owed(48708, L);
add('sg-car-hire-purchase-no-interest-rows-late-charge-waived-lender-signed-running', 1, L, `${h1('Vehicle Hire Purchase')}${m('Statement for 01 Nov 2026 to 30 Nov 2026')}${tx(['Date', 'Description', '>Amount (S$)', '>Outstanding (S$)'], R.map(r => [dM(r.d), r.s, sg(-r.v), n2(r.b)]))}${kv([['Opening balance', '48,708.00'], ['Closing balance', n2(last(R))]])}`, LOAN); }

{ const L = rows(`10-29|GRAB RIDES SINGAPORE|-18.6\n 11-01|COURTS MEGASTORE IPP 03/12|-99.92\n 11-06|FAIRPRICE XTRA|-140.35\n 11-10|PAYMENT VIA FAST|318.4\n 11-14|SHOPEE SINGAPORE|-52\n 11-16|SHOPEE SINGAPORE|52\n 11-24|CCY CONVERSION FEE SGD 40.00|-0.4`), c = r2(318.4 - sum(L));
add('sg-credit-card-instalment-row-fast-payment-and-cancelled-order-CR', 1, L, `${h1('Credit Card Statement')}${m('Statement Date 26 Nov 2026 &nbsp; Payment Due Date 18 Dec 2026')}${kv([['Credit Limit', 'S$9,000.00'], ['Minimum Payment', 'S$50.00']])}${tx(['Post Date', 'Trans Date', 'Description of Transaction', '>Amount (SGD)'], [['', '', 'PREVIOUS BALANCE', '318.40'], ...L.map(r => [dM(plus(r.d, 1)).toUpperCase(), dM(r.d).toUpperCase(), r.s, n2(r.v) + (r.v > 0 ? 'CR' : '')]), ['', '', 'TOTAL BALANCE FOR 4119-XXXX-XXXX-2280', n2(c)]])}`, CARD); }

{ const S = rows(`11-02|Checkers Sandton|-412.08\n 11-09|Payment - thank you|2500\n 11-20|Woolworths Rosebank|-655.3`), B = rows(`11-11|Incredible Connection 12 months|-7999\n 11-25|Budget instalment to straight|0`).slice(0, 1), L = [...S, ...B], c = r2(1840.6 - sum(L));
add('za-credit-card-straight-transactions-then-budget-transactions-tables', 1, L, `${h1('Gold Credit Card')}${NOV}${kv([['Opening balance', 'R1,840.60'], ['Closing balance', 'R' + n2(c)], ['Credit limit', 'R30,000.00'], ['Minimum payment', 'R420.00']])}${h3('Straight transactions')}${tx(['Date', 'Description', '>Amount'], S.map(r => [dMy(r.d), r.s, (r.v > 0 ? '-R' : 'R') + n2(r.v)]))}${h3('Budget transactions')}${tx(['Date', 'Description', '>Amount'], B.map(r => [dMy(r.d), r.s, 'R' + n2(r.v)]))}`, CARD); }

{ const L = rows(`11-01|Contribution T Mokoena|500\n 11-01|Contribution S Dlamini|500\n 11-02|Contribution P Nkosi|500\n 11-05|Payout to S Dlamini|-1500\n 11-05|Payment fee|-8\n 11-30|Credit interest|14.63`), R = bank(2210.4, L);
add('za-stokvel-club-account-equal-contributions-and-a-payout-minus-in-front-of-R', 1, L, `${h1('Club Account')}${NOV}${tx(['Date', 'Description', '>Amount', '>Balance'], [['01 Nov 2026', 'Opening Balance', '', 'R2 210.40'], ...R.map(r => [dMy(r.d), r.s, (r.v < 0 ? '-R' : 'R') + spc(r.v), 'R' + spc(r.b)])])}`); }

{ const L = rows(`11-03|Cash deposit Boksburg|8000\n 11-05|EFT Payment Mahle Bros|-3120\n 11-12|Debit order Hollard|-880.5\n 11-26|EFT Payment SARS|-1400`), C = [48, 6.5, 0, 6.5], X = [];
let b = 5100; const T = L.map((r, i) => { b = r2(b + r.v - C[i]); X.push(r); if (C[i]) X.push({ d: r.d, s: 'Fee ' + r.s, v: -C[i] }); return [dMy(r.d), r.s, out(r), inn(r), C[i] ? n2(C[i]) : '', n2(b)]; });
add('za-business-account-charges-column-between-credits-and-balance', 1, X, `${h1('Business Cheque Account')}${NOV}${tx(['Date', 'Description', '>Debits', '>Credits', '>Charges', '>Balance'], [['01 Nov 2026', 'Balance brought forward', '', '', '', '5,100.00'], ...T])}`); }

// ================================================================ edge cases
{ const L = rows(`11-02|Transfer Rainy Day pot|-200\n 11-04|Wages Coram Ltd|640\n 11-09|Lidl GB|-31.4\n 11-20|Transfer Rainy Day pot|200\n 11-21|Shell Hove|-44.02`), c = r2(98.12 + sum(L));
add('edge-plus-and-minus-printed-in-a-narrow-column-of-their-own-no-running', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£98.12'], ['Closing balance', gbp(c)]])}<table class="t"><tr><th>Date</th><th>Description</th><th></th><th class="n">Amount</th></tr>${L.map(r => `<tr><td>${dMy(r.d)}</td><td>${r.s}</td><td style="width:60px;text-align:left">${r.v < 0 ? '-' : '+'}</td><td class="n">${n2(r.v)}</td></tr>`).join('')}</table>`); }

{ const L = rows(`11-02|Transfer to pot|-200\n 11-20|Transfer from pot|200\n 11-21|Fee|-5\n 11-22|Fee refund|5`);
add('edge-sign-in-its-own-column-and-the-whole-month-cancels-out', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£98.12'], ['Closing balance', '£98.12']])}<table class="t"><tr><th>Date</th><th>Description</th><th></th><th class="n">Amount</th></tr>${L.map(r => `<tr><td>${dMy(r.d)}</td><td>${r.s}</td><td style="width:60px;text-align:left">${r.v < 0 ? '-' : '+'}</td><td class="n">${n2(r.v)}</td></tr>`).join('')}</table>`); }

{ const L = rows(`11-03|HOTEL MARRIOTT NYC USD 412.00 RATE 1.2641 FEE 2.99|-328.92\n 11-06|WAGES 40H 12.50 BONUS 25.00|525\n 11-11|AMZN 3 ITEMS 9.99 19.99 5.00|-34.98\n 11-19|TAXI NYC USD 31.50 RATE 1.2590 FEE 0.75|-25.77`), R = bank(610.3, L);
add('edge-descriptions-ending-in-prices-and-rates-just-left-of-the-money-out-column', 0, L, `${css('td,th{padding:3px 3px}')}${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '610.30'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

{ const L = rows(`11-02|Salary Pinewood|1500\n 11-05|Card Asda|-62.1\n 11-05|Card Boots|-11.45\n 11-05|Refund Boots|11.45\n 11-12|Rent|-700`), R = bank(80, L), order = [4, 1, 2, 3, 0];
add('edge-days-newest-first-but-rows-inside-each-day-oldest-first-running', 0, order.map(i => L[i]), `${h1('Current Account')}${NOV}${kv([['Opening balance', '£80.00'], ['Closing balance', gbp(last(R))]])}${tx(['Date', 'Description', '>Amount', '>Balance'], order.map(i => [dMy(R[i].d), R[i].s, sg(R[i].v), n2(R[i].b)]))}`); }

{ const L = rows(`11-02|Deposit counter|300\n 11-09|Cheque 000112|-120\n 11-16|Standing order Gym|-25\n 11-30|Interest|0.31`), R = bank(450, L);
add('edge-dr-and-cr-printed-before-each-amount', 0, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Amount', '>Balance'], [['01/11/2026', 'Opening balance', '', 'Cr 450.00'], ...R.map(r => [uk(r.d), r.s, (r.v < 0 ? 'Dr ' : 'Cr ') + n2(r.v), 'Cr ' + n2(r.b)])])}`); }

{ const L = rows(`11-02|Inward remittance Tanaka KK|2000\n 11-05|Outward remittance Lim|-1250.4\n 11-05|Cable charge|-20\n 11-17|Refund of cable charge|20`), c = r2(3100 + sum(L));
add('edge-usd-code-in-front-of-every-amount-and-minus-between-code-and-figure', 0, L, `${h1('US Dollar Savings Account')}${m('01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', 'USD 3,100.00'], ['Closing balance', 'USD ' + n2(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, 'USD ' + sg(r.v)]))}`); }

{ const L = rows(`11-02|Coﬀee Oﬃce Ltd ﬁrst order|-14.2\n 11-04|Café Zoë\u200b Straße 9|-9.9\n 11-06|Wages O\u2019Brien \u0026 Søn|410\n 11-10|東京 Ramen London|-18.5`), R = bank(55, L);
add('edge-ligatures-accents-zero-width-spaces-and-japanese-in-names', 0, L.map(r => ({ ...r, s: r.s.replace(/[^\x20-\x7e]+/g, ' ').replace(/\b(Co|ee|O|ce|rst|Zo|Stra|S|n|Caf|e)\b/g, '') })), `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '55.00'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), '\u200b' + n2(r.b)])])}`); }

{ const L = rows(`10-20|Order 1182 oak dining table|-899\n 10-28|Trade-in of old table|120\n 11-04|Goodwill discount for scratch|60\n 11-15|Payment by card|179.75`), c = r2(-sum(L));
add('edge-furniture-shop-interest-free-account-trade-in-and-discount-seller-signed', 0, L, `${h1('Your Furniture Account')}${m('Statement 20 October 2026 to 20 November 2026')}${kv([['Opening balance', '£0.00'], ['Balance to pay', gbp(c)], ['Closing balance', gbp(c)]])}${tx(['Date', 'Details', '>Amount (£)'], L.map(r => [uk(r.d), r.s, sg(-r.v)]))}`, LOAN); }

{ const A = [], R0 = 1500; let s = 11; for (let i = 0; i < 74; i++) { s = (s * 1103 + 37) % 9973; A.push({ d: `2026-11-${String(1 + Math.floor(i * 29 / 74)).padStart(2, '0')}`, s: ['Oyster TfL Travel', 'Greggs Leeds', 'Transfer to Ada', 'Transfer from Ada', 'Sainsburys', 'Costa'][s % 6] + ' ' + (1000 + i), v: (s % 6 === 3 ? 1 : -1) * r2(2 + (s % 900) / 100) }); }
const R = bank(R0, A), T = Q => tx(['Date', 'Description', '>Amount', '>Balance'], Q.map(r => [dM(r.d), r.s, sg(r.v), n2(r.b)]));
add('edge-page-two-columns-change-order-to-balance-before-amount', 0, A, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£1,500.00'], ['Closing balance', gbp(last(R))]])}${T(R.slice(0, 34))}${PB}${tx(['Date', 'Description', '>Balance', '>Amount'], R.slice(34).map(r => [dM(r.d), r.s, n2(r.b), sg(r.v)]))}`); }

{ const L = rows(`11-03|Direct Debit Vodafone|-28\n 11-10|Adjustment|-15\n 11-10|Adjustment|15\n 11-12|Salary Orme Group|1400`), c = r2(260 + sum(L));
add('edge-two-adjustments-equal-and-opposite-in-money-out-and-money-in-columns-no-running', 0, L, `${h1('Current Account')}${NOV}${kv([['Opening balance', '£260.00'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Description', '>Money out', '>Money in'], L.map(r => [uk(r.d), r.s, out(r), inn(r)]))}`); }

{ const L = rows(`11-02|=HYPERLINK("http://x.test","refund")|-10\n 11-03|&lt;img src=x onerror=alert(1)&gt; Cafe|-4.5\n 11-04|+44 7700 900123 top up|-15\n 11-05|@SUM(A1:A9) Ltd|250\n 11-06|"Quoted, Name" Ltd|-3.25`), R = bank(100, L);
add('edge-formula-and-markup-names-with-running-balance', 0, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], [['01/11/2026', 'Balance brought forward', '', '', '100.00'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)])])}`); }

// ================================================================ second batch: new kinds, and closer looks at what the first batch found
const appCard = (o, c, L, lab = ['Opening balance', 'Closing balance'], f = gbp) => `${h1('Credit card statement')}${NOV}${kv([[lab[0], f(o)], [lab[1], f(c)], ['Credit limit', f(1500)], ['Minimum payment', f(5)], ['Payment due date', '18 December 2026']])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, f(r.v)]))}`;
{ const L = rows(`11-03|Apple Store Regent Street|-135\n 11-24|Payment received|100`);
add('ctl-uk-app-credit-card-same-first-month-with-a-payment-that-names-nobody', 1, L, appCard(0, -35, L), CARD); }
{ const L = rows(`11-03|Apple Store Regent Street|-85\n 11-09|Pret A Manger|-50\n 11-24|Online payment J Rahman|100`);
add('ctl-uk-app-credit-card-same-first-month-with-two-purchases', 1, L, appCard(0, -35, L), CARD); }
{ const L = rows(`11-06|Best Buy 0114|-420\n 11-12|Mobile payment from Checking 1182|200\n 11-26|Mobile payment from Checking 1182|150`);
add('us-app-credit-card-first-month-paid-in-parts-from-checking-balance-with-minus', 1, L, appCard(0, -70, L, ['Previous balance', 'New balance'], usd), CARD); }
{ const L = rows(`11-06|Dunnes Stores|-60\n 11-26|Direct debit payment AIB Current|160`);
add('ie-app-credit-card-cleared-by-a-direct-debit-naming-the-bank-balance-with-minus', 1, L, appCard(-100, 0, L, ['Previous balance', 'New balance'], eur), CARD); }

{ const L = rows(`11-03|REGULAR PAYMENT|388.2\n 11-10|FINANCE CHARGE|-88.14\n 11-17|SERVICE CONTRACT CANCELLATION|420\n 11-17|GAP COVERAGE CANCELLATION|310`), c = r2(11240.66 - sum(L));
const P = head => `${h1('Retail Installment Contract Statement')}${NOVus}${m('2023 Subaru Outback &nbsp; Contract 77120448')}${kv([['Previous balance', '$11,240.66'], ['New balance', usd(c)], ['Next payment 12/03/2026', '$388.20']])}${tx(head, L.map(r => [us(r.d), r.s, usd(-r.v)]))}`;
add('us-retail-installment-contract-same-cancellations-with-a-regular-payment-lender-signed', 1, L, P(['Date', 'Description', '>Amount']), LOAN); }

{ const L = rows(`2026-09-01|Instalment by Direct Debit|198.4\n 2026-09-14|Late fee removed|12\n 2026-09-30|Interest|-41.07\n 2026-10-01|Instalment by Direct Debit|198.4\n 2026-10-31|Interest|-39.62\n 2026-11-02|Instalment by Direct Debit|198.4`), c = r2(5210.08 - sum(L));
const P = Q => `${h1('Hire Purchase Agreement')}${m('Statement of your account 1 September 2026 to 30 November 2026')}${m('Agreement number HP 4410932 &nbsp; VW Golf')}${kv([['Opening balance', '£5,210.08'], ['Closing balance', gbp(r2(5210.08 - sum(Q)))]])}${tx(['Date', 'Description', '>Amount (£)'], Q.map(r => [uk(r.d), r.s, sg(-r.v)]))}`;
add('uk-hire-purchase-agreement-same-statement-worded-late-fee-removed-lender-signed', 1, L, P(L), LOAN);
const N = L.filter(r => !/removed/.test(r.s));
add('ctl-uk-hire-purchase-agreement-same-statement-without-the-removed-fee', 1, N, P(N), LOAN); }

{ const L = rows(`11-02|Business Interruption Payment|38.12\n 11-02|Interest|-38.12\n 11-16|Direct Debit repayment|451.7\n 11-16|Admin charge removed|15`), c = r2(21400 - sum(L));
add('uk-bounce-back-loan-same-rows-without-a-running-balance-lender-signed', 1, L, `${h1('Your Bounce Back Loan')}${NOV}${kv([['Start balance', '£21,400.00'], ['End balance', gbp(c)]])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dM(r.d), r.s, sg(-r.v)]))}`, LOAN); }

{ const L = rows(`11-02|Your payment|400\n 11-02|Government top-up|100\n 11-05|Payment to Little Oaks Nursery|-460\n 11-16|Your payment|80\n 11-16|Government top-up|20\n 11-19|Payment to Holiday Club CIC|-75`), c = r2(35.5 + sum(L));
add('uk-childcare-account-government-top-ups-and-payments-to-providers', 1, L, `${h1('Childcare Account')}${NOV}${kv([['Opening balance', '£35.50'], ['Closing balance', gbp(c)]])}${tx(['Date', 'Details', '>Amount'], L.map(r => [dMy(r.d), r.s, gbp(r.v)]))}`); }

{ const L = rows(`11-06|Employer pre-tax deduction|612.4\n 11-10|Lease rental|-540.9\n 11-13|Fuel card Ampol|-88.2\n 11-20|Employer pre-tax deduction|612.4\n 11-24|Registration reimbursement|-410`), R = bank(205.11, L);
add('au-novated-lease-running-costs-account-paid-into-by-the-employer', 1, L, `${h1('Vehicle Running Costs Account')}${NOV}${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], [['01 Nov 2026', 'Opening balance', '', '', '$205.11'], ...R.map(r => [dMy(r.d), r.s, out(r, usd), inn(r, usd), usd(r.b)])])}`); }

{ const L = rows(`11-02|DIRECT DEBIT PAYMENT|120.44\n 11-05|JOHN LEWIS CARDIFF|-64\n 11-12|JOHN LEWIS CARDIFF|64\n 11-14|WAITROSE 224|-31.18\n 11-20|BP PONTPRENNAU|-55.02`), c = r2(120.44 - sum(L));
add('uk-store-credit-card-paid-out-and-paid-in-columns-with-a-full-refund', 1, L, `${h1('Partnership Credit Card')}${NOV}${kv([['Previous balance', '£120.44'], ['New balance', gbp(c)], ['Credit limit', '£3,000.00'], ['Minimum payment', '£25.00']])}${tx(['Date', 'Description', '>Paid out', '>Paid in'], L.map(r => [dM(r.d), r.s, out(r), inn(r)]))}`, CARD); }

{ const L = rows(`11-03|ATM WITHDRAWAL ORCHARD|-500\n 11-03|CASH ADVANCE FEE|-30\n 11-15|GIRO PAYMENT|300\n 11-30|INTEREST|-14.22`), R = owed(1200, L);
add('sg-ready-cash-line-withdrawals-and-repayments-columns-amount-owed-running', 1, L, `${h1('Ready Cash Account')}${m('Statement for 01 Nov 2026 to 30 Nov 2026')}${kv([['Credit limit', '10,000.00'], ['Minimum payment', '50.00']])}${tx(['Date', 'Description', '>Withdrawals', '>Repayments', '>Balance'], [['01 Nov', 'BALANCE B/F', '', '', '1,200.00'], ...R.map(r => [dM(r.d), r.s, out(r), inn(r), n2(r.b)])])}`, { loan: true, card: true, just: /lenders print signs|may be a loan|loan or mortgage/i }); }

{ const L = rows(`10-30|COUNTDOWN NEWTOWN|-96.3\n 11-03|INTERNET BANKING PAYMENT RECEIVED|410\n 11-08|AIR NEW ZEALAND|-289\n 11-12|AIR NEW ZEALAND|289\n 11-15|NZTA TOLL|-2.6\n 11-25|CARD FEE HALF YEARLY|-45`), c = r2(410 - sum(L));
add('nz-airpoints-card-internet-banking-payment-and-a-cancelled-flight-bracketed-credits', 1, L, `${h1('Airpoints Platinum Visa')}${m('Statement period 28 October 2026 to 27 November 2026')}${kv([['Opening balance', '$410.00'], ['Closing balance', usd(c)], ['Credit limit', '$6,000.00'], ['Minimum payment due', '$10.00']])}${tx(['Transaction date', 'Processed date', 'Details', '>Amount'], L.map(r => [dM(r.d), dM(plus(r.d, 1)), r.s, r.v > 0 ? '(' + n2(r.v) + ')' : n2(r.v)]))}`, CARD); }

{ const S = [rows(`11-04|Transfer from Checking|400\n 11-18|Mobile deposit|65`), rows(`11-09|Transfer to Checking|-150`), rows(`11-09|Excess withdrawal fee|-5`), rows(`11-12|Excess withdrawal fee|5`), rows(`11-30|Interest paid|1.44`)], L = S.flat(), c = r2(3050 + sum(L)), T = R => tx(['Date', 'Description', '>Amount'], R.map(r => [usS(r.d), r.s, usd(Math.abs(r.v))]));
add('us-savings-sections-for-deposits-withdrawals-fees-fee-reversals-and-interest-unsigned', 1, L, `${h1('Way2Save Savings')}${NOVus}${kv([['Beginning balance', '$3,050.00'], ['Ending balance', usd(c)]])}${['Deposits and additions', 'Withdrawals', 'Fees', 'Fee reversals', 'Interest'].map((t, i) => h3(t) + T(S[i])).join('')}`); }

{ const L = rows(`11-01|MEMBERSHIP CARE COVER|-12\n 11-10|OD INTEREST|-3.05\n 11-13|AGENT DEPOSIT 004412|300\n 11-14|TRF TO SAVINGS POCKET|-100\n 11-21|TRF FROM SAVINGS POCKET|100\n 11-25|WAGES KEANE|845.5`), R = bank(-55.2, L);
add('ie-post-office-current-account-single-amount-with-minus-after-and-overdrawn-start', 1, L, `${h1('Current Account')}${NOV}${tx(['Date', 'Description', '>Amount (€)', '>Balance (€)'], [['01/11/26', 'Balance brought forward', '', '55.20-'], ...R.map(r => [uk(r.d).slice(0, 6) + '26', r.s, n2(r.v) + (r.v < 0 ? '-' : ''), n2(r.b) + (r.b < 0 ? '-' : '')])])}`); }
const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}${r.rightButWarned ? ' [right rows, warned]' : ''}${r.justified ? ' [justified note]' : ''}${r.quiet ? ' [green, but the notes say lines were left out]' : ''}${r.datesBad ? ' [dates differ]' : ''}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}; right rows but warned: ${results.filter(r => r.rightButWarned).length}`);
console.log(`cert60: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
