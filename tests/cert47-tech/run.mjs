// cert47 probes. One line per statement: "correct|flagged|silent <name>"; -v adds details; -d dumps the extracted text.
// Expected rows are written from the statement being modelled, in printed order, signed from the holder's view.
import { doc, kv, tx, n2, sg, comma, lakh, runPdf } from './lib.mjs';
const cases = [];
const add = (name, real, L, html, o = {}) => cases.push({ name, real, expect: L, html: doc(html), o });
const r2 = v => Math.round(v * 100) / 100;
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.trim().split('|'); return { d: (d.length > 5 ? d : '2026-' + d), s: t, v: +v }; });
const bank = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b + r.v)) })); };
const owed = (o, L) => { let b = o; return L.map(r => ({ ...r, b: (b = r2(b - r.v)) })); };
const last = R => R[R.length - 1].b, sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = d => ({ y: d.slice(0, 4), m: d.slice(5, 7), d: d.slice(8), mon: MN[+d.slice(5, 7) - 1] });
const us = d => `${D(d).m}/${D(d).d}/${D(d).y}`, usS = d => us(d).slice(0, 5), uk = d => `${D(d).d}/${D(d).m}/${D(d).y}`, uk2 = d => uk(d).slice(0, 6) + D(d).y.slice(2), dot = d => uk(d).replaceAll('/', '.');
const dM = d => `${D(d).d} ${D(d).mon}`, dMy = d => `${dM(d)} ${D(d).y}`, Md = d => `${D(d).mon} ${D(d).d}`;
const ord = d => { const n = +D(d).d; return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th') + ' ' + D(d).mon; };
const out = r => (r.v < 0 ? n2(r.v) : ''), inn = r => (r.v > 0 ? n2(r.v) : ''), cr = r => n2(r.v) + (r.v > 0 ? ' CR' : '');
const h1 = t => `<h1>${t}</h1>`, h3 = t => `<h3>${t}</h3>`, m = t => `<p class="m">${t}</p>`, PB = '<div class="pb"></div>';
const wide = pairs => `<table class="t">${pairs.map(p => `<tr><td>${p[0]}</td><td class="n">${p[1]}</td></tr>`).join('')}</table>`; // a full-width box
const once = f => { let p; return d => { const s = f(d); if (s === p) return ''; p = s; return s; }; };
const eod = (R, i, f) => (R[i + 1] && R[i + 1].d === R[i].d ? '' : f(R[i].b)); // balance only on the last row of a day
const NOV = '11/01/2026 - 11/30/2026';

// ================================================================ United States
{ const L = rows(`11-05|PAYMENT|310
 11-05|INTEREST|-44.02
 11-19|PAYMENT|310`), R = owed(9875.6, L);
add('us-cu-member-statement-savings-listed-before-auto-loan', 1, L, `${h1('Member Statement')}${m('Member 118204 &nbsp; Statement period ' + NOV)}${kv([['Regular Savings 0001', '$25.00'], ['Vehicle Loan 0070', '$' + n2(last(R))]])}
${h3('Vehicle Loan 0070')}${kv([['Previous Balance', '$9,875.60'], ['New Balance', '$' + n2(last(R))]])}${tx(['Date', 'Transaction', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(-r.v), n2(r.b)]))}`); }
{ const L = rows(`11-03|PAYMENT|612.4
 11-03|INTEREST|-201.18
 11-30|ESCROW ADJUSTMENT|-15`), o = 48210.77;
add('us-home-equity-loan-bank-named-savings-no-running', 1, L, `${h1('Provident Savings')}${m('Home Equity Loan Statement')}${m('Statement Period ' + NOV)}${kv([['Previous Balance', '$48,210.77'], ['New Balance', '$' + n2(o - sum(L))], ['Next payment 12/03/2026', '$612.40']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, sg(-r.v)]))}`, { bal: [o, r2(o - sum(L))] }); }
{ const A = rows(`11-06|Payroll Deposit HARMON LLC|2140.55
 11-20|Payroll Deposit HARMON LLC|2140.55`), B = rows(`11-09|Online Payment Duke Energy|-131.7`), C = rows(`11-04|1201|-75
 11-05|1202|-220.4
 11-12|1204|-60
 11-16|1205|-19.99
 11-23|1206|-450
 11-27|1207|-88.5`), L = [...A, ...B, ...C], o = 1802.31; const t = l => tx(['Date', 'Description', '>Amount'], l.map(r => [usS(r.d), r.s, n2(r.v)]));
const g = c => [usS(c.d), c.s, n2(c.v)];
add('us-checks-paid-grid-three-across', 1, L, `${h1('Checking Account Statement')}${m('Statement period ' + NOV)}${kv([['Beginning balance', '$1,802.31'], ['Ending balance', '$' + n2(o + sum(L))]])}
${h3('Deposits and other additions')}${t(A)}${h3('Withdrawals and other subtractions')}${t(B)}${h3('Checks')}${tx(['Date', 'Check #', '>Amount', 'Date', 'Check #', '>Amount', 'Date', 'Check #', '>Amount'], [[...g(C[0]), ...g(C[1]), ...g(C[2])], [...g(C[3]), ...g(C[4]), ...g(C[5])]])}`); }
{ const A = rows(`11-02|Deposit|1210.4
 11-09|Deposit|980
 11-23|Deposit|1455.2`), B = rows(`11-10|ACH SYSCO FOODS|-1620.18
 11-25|ACH RENT 14 MAIN ST|-1500`), L = [...A, ...B], o = 7310.09;
add('us-business-deposits-listed-date-and-amount-only', 1, L, `${h1('Business Checking')}${m('Statement Period ' + NOV)}${kv([['Beginning Balance', '$7,310.09'], ['Ending Balance', '$' + n2(o + sum(L))]])}
${h3('Deposits')}${tx(['Date', '>Amount'], A.map(r => [usS(r.d), n2(r.v)]))}${h3('Electronic Withdrawals')}${tx(['Date', 'Description', '>Amount'], B.map(r => [usS(r.d), r.s, n2(r.v)]))}`); }
{ const L = rows(`11-02|ACH Deposit EMPLOYER INC|1890
 11-08|Zelle payment to L Ortiz|-75
 11-14|Transfer to Savings ending 0912|-300
 11-20|Transfer from Savings ending 0912|300
 11-30|Interest Paid|0.61`), R = bank(402.18, L);
add('us-online-bank-credits-debits-zero-cells', 1, L, `${h1('Interest Checking')}${m('Statement Date 11/30/2026')}${kv([['Beginning Balance, as of 11/01/2026', '$402.18'], ['Ending Balance, as of 11/30/2026', '$' + n2(last(R))]])}
${h3('Activity')}${tx(['Date', 'Description', '>Credits', '>Debits', '>Balance'], [['11/01/2026', 'Beginning Balance', '', '', '$402.18'], ...R.map(r => [us(r.d), r.s, r.v > 0 ? '$' + n2(r.v) : '$0.00', r.v < 0 ? '-$' + n2(r.v) : '-$0.00', '$' + n2(r.b)]), ['11/30/2026', 'Ending Balance', '', '', '$' + n2(last(R))]])}`); }
{ const L = rows(`11-04|MARATHON PETRO 118|-41.2
 11-12|AUTOMATIC PAYMENT|188.35
 11-18|HILTON HOTELS DALLAS|264.9`), o = 188.35;
add('us-card-ends-in-credit-automatic-payment-hotel-credit', 1, L, `${h1('Rewards Visa Statement')}${m('Billing period ' + NOV)}${kv([['Previous balance', '$188.35'], ['New balance', '-$' + n2(o - sum(L))], ['Credit limit', '$6,000.00'], ['Minimum payment due', '$0.00'], ['Payment due date', '12/25/2026']])}
${tx(['Trans date', 'Post date', 'Description', '>Amount'], L.map(r => [usS(r.d), usS(r.d), r.s, sg(-r.v)]))}`, { card: true }); }
{ const G = { Merchandise: rows(`11-03|TARGET 00021|-54.18
 11-15|BEST BUY 440|-129.99`), Restaurants: rows(`11-08|CHIPOTLE 0911|-13.45
 11-19|OLIVE GARDEN|-61.02`), Gasoline: rows(`11-22|SHELL OIL 5744|-38.4`) }, P = rows(`11-11|INTERNET PAYMENT - THANK YOU|300`), L = [...P, ...Object.values(G).flat()], o = 412.66; const t = l => tx(['Trans. Date', 'Description', '>Amount'], l.map(r => [usS(r.d), r.s, (r.v > 0 ? '-$' : '$') + n2(r.v)]));
add('us-card-purchases-grouped-by-category', 1, L, `${h1('It Cash Back Card')}${m('Open Date: 11/01/2026 - Close Date: 11/30/2026')}${kv([['Previous Balance', '$412.66'], ['New Balance', '$' + n2(o - sum(L))], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/25/2026']])}
${h3('Payments and Credits')}${t(P)}${Object.entries(G).map(([k, l]) => h3(k) + t(l)).join('')}`, { card: true }); }
{ const mk = (o, L, a, b) => { const R = bank(o, L); return `${h1('Everyday Checking')}${m('Statement period ' + a + ' - ' + b)}${kv([['Beginning balance', '$' + n2(o)], ['Ending balance', '$' + n2(last(R))]])}${tx(['Date', 'Description', '>Withdrawals', '>Deposits', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), n2(r.b)]))}`; };
const A = rows(`10-05|PAYROLL VELA CO|1500
 10-18|KROGER 118|-92.4
 10-29|RENT|-850`), B = rows(`11-05|PAYROLL VELA CO|1500
 11-13|KROGER 118|-77.13
 11-29|RENT|-850`);
add('us-two-months-merged-in-one-pdf', 1, [...A, ...B], mk(611.2, A, '10/01/2026', '10/31/2026') + PB + mk(r2(611.2 + sum(A)), B, '11/01/2026', '11/30/2026')); }
{ const L = rows(`11-02|Lockbox deposit|18420.1
 11-02|Sweep to concentration account|-18420.1
 11-16|Controlled disbursement funding|9210.75
 11-16|Checks presented|-9210.75`);
add('us-zero-balance-account-daily-sweeps', 1, L, `${h1('Commercial Zero Balance Account')}${m('Statement Period ' + NOV)}${kv([['Beginning balance', '$0.00'], ['Ending balance', '$0.00']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [usS(r.d), r.s, r.v < 0 ? `(${n2(r.v)})` : n2(r.v)]))}`); }
{ const L = rows(`11-04|ELECTRIC BILL|-96.11
 11-10|MOBILE DEPOSIT|250
 11-24|GROCERY OUTLET|-48.3`), R = bank(905.5, L);
add('us-fee-waiver-box-below-the-table', 1, L, `${h1('Advantage Checking')}${m('Statement period ' + NOV)}${kv([['Beginning balance', '$905.50'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}${h3('How your monthly maintenance fee was waived')}${wide([['Maintenance fee', '12.00'], ['Waived with direct deposit', '-12.00']])}`); }
{ const L = rows(`11-03|DEPOSITED ITEM RETURNED|-400
 11-03|RETURNED ITEM CHARGE|-12
 11-06|DEPOSIT|1100
 11-17|CARD PMT AMEX EPAYMENT|-310.45`), R = bank(388.2, L);
add('us-community-bank-checks-column-and-bracketed-overdraft', 1, L, `${h1('Regular Checking')}${m('Statement Date 11/30/26')}${kv([['Previous Balance', '388.20'], ['Current Balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Checks/Debits', '>Deposits/Credits', '>Balance'], R.map(r => [usS(r.d), r.s, out(r), inn(r), r.b < 0 ? `(${n2(r.b)})` : n2(r.b)]))}`); }

// ================================================================ United Kingdom
{ const o = 142310.2;
const L2 = rows(`2025-12-31|Interest|-4120.55
 2026-03-01|Payments|7350
 2026-06-30|Account review|-35`);
add('uk-annual-mortgage-statement-building-society-no-running', 1, L2, `${h1('Your annual mortgage summary')}${m('Pennine Building Society')}${m('For the period 1 December 2025 to 30 November 2026')}${kv([['Opening balance', '£142,310.20'], ['Closing balance', '£' + n2(o - sum(L2))]])}
${tx(['Date', 'Description', '>Amount (£)'], L2.map(r => [dMy(r.d), r.s, sg(-r.v)]))}`, { bal: [o, r2(o - sum(L2))] }); }
{ const L = rows(`11-02|Tesco Stores|-31.2
 11-02|Northgate Ltd|1650
 11-09|Transfer to Bills Space|-400
 11-20|Transfer from Bills Space|400
 11-25|Octopus Energy|-104.77`), R = bank(212.09, L), ty = ['APPLE PAY', 'FASTER PAYMENT', 'INTERNAL', 'INTERNAL', 'DIRECT DEBIT'];
add('uk-app-bank-account-balance-heading', 1, L, `${h1('Statement')}${m('Personal Account &nbsp; Sort code 60-83-71')}${m('01/11/2026 - 30/11/2026')}${kv([['Opening Balance', '£212.09'], ['Closing Balance', '£' + n2(last(R))]])}
${tx(['Date', 'Type', 'Transaction', '>In', '>Out', '>Account Balance'], R.map((r, i) => [uk(r.d), ty[i], r.s, r.v > 0 ? '£' + n2(r.v) : '', r.v < 0 ? '£' + n2(r.v) : '', '£' + n2(r.b)]))}`); }
{ const L = rows(`11-28|Transfer to Pot Holiday|-150
 11-21|PRET A MANGER LONDON SW1 GBR|-6.75
 11-14|Refund ASOS.COM|42
 11-06|TFL TRAVEL CH TFL.GOV.UK/CP GBR|-8.1
 11-01|HARRIS J (Faster Payments) Reference: rent share|480`); let b = r2(95.3 + sum(L)); const R = L.map(r => { const x = { ...r, b }; b = r2(b - r.v); return x; });
add('uk-app-bank-gbp-in-brackets-before-heading-newest-first', 1, L, `${h1('Personal Account statement')}${m('01/11/2026 - 30/11/2026')}${m('Sort code 04-00-04')}${kv([['Personal Account balance', '£' + n2(R[0].b)], ['Total outgoings', '-£164.85'], ['Total deposits', '+£522.00']])}
${tx(['Date', 'Description', '>(GBP) Amount', '>(GBP) Balance'], R.map(r => [uk(r.d), r.s, sg(r.v), n2(r.b)]))}`, { bal: [95.3, R[0].b] }); }
{ const L = rows(`11-02|CARD PAYMENT TO SAINSBURYS ON 31-10-2026|-22.4
 11-03|BILL PAYMENT VIA FASTER PAYMENT TO J DOYLE REFERENCE LOAN|-60
 11-16|FASTER PAYMENTS RECEIPT REF.NOV FROM K DOYLE|125
 11-23|DIRECT DEBIT PAYMENT TO EE LIMITED REF Q10482|-28
 11-27|BANK GIRO CREDIT REF HARROGATE COUNCIL|1310.6`), R = bank(301.77, L), H = ['Date', 'Description', '>Money in', '>Money out', '>£ Balance'], t = r => [ord(r.d), r.s, inn(r), out(r), n2(r.b)];
add('uk-ordinal-dates-two-pages-balance-row-first', 1, L, `${h1('Your 1|2|3 Current Account statement')}${m('Your account summary for 1st Nov 2026 to 30th Nov 2026')}${kv([['Balance brought forward from 31st Oct statement', '£301.77'], ['Your balance at close of business 30th Nov 2026', '£' + n2(last(R))]])}
${tx(H, [['', 'Balance brought forward from previous statement', '', '', '301.77'], ...R.slice(0, 3).map(t)])}${m('Continued on next page')}${PB}${tx(H, R.slice(3).map(t))}`); }
{ const L = rows(`11-02|)))|-12.6
 11-02|CR|1875
 11-02|BP|-250
 11-11|DD|-61.35
 11-24|VIS|-19.99`), w = ['PRET BATH', 'NORTHGATE PAYROLL', 'M OWEN RENT', 'BRISTOL WATER', 'INT\'L SPOTIFY P1'], R = bank(133.18, L), f = once(d => dM(d) + ' 26');
add('uk-payment-type-code-column-cr-dd-vis', 1, L, `${h1('Your Bank Account details')}${m('1 November to 30 November 2026')}${kv([['Opening Balance', '133.18'], ['Payments In', '1,875.00'], ['Payments Out', '343.94'], ['Closing Balance', n2(last(R))]])}
${tx(['Date', 'Payment type and details', '', '>Paid out', '>Paid in', '>Balance'], [['31 Oct 26', 'BALANCE BROUGHT FORWARD', '', '', '', '133.18'], ...R.map((r, i) => [f(r.d), r.s, w[i], out(r), inn(r), eod(R, i, n2)]), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', '', n2(last(R))]])}`); }
{ const L = rows(`11-05|JOHN LEWIS OXFORD ST|-89
 11-09|DIRECT DEBIT PAYMENT|240.16
 11-17|AMAZON.CO.UK|-31.47
 11-26|AMAZON.CO.UK REFUND|12.5`), o = 240.16;
add('uk-credit-card-prints-sort-code-to-pay', 1, L, `${h1('Platinum statement')}${m('Statement date 30 November 2026')}${kv([['Sort code 20-45-77 &nbsp; Account number 5178 0021', ''], ['Your credit limit', '£5,000'], ['Previous balance', '£240.16'], ['New balance', '£' + n2(o - sum(L))], ['Minimum payment', '£5.00']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, sg(-r.v)]))}`, { card: true }); }
{ const L = rows(`11-04|BRITISH AIRWAYS LONDON|-312.4
 11-10|PAYMENT RECEIVED - THANK YOU|512.08
 11-15|HARRODS LTD LONDON|-75
 11-22|HARRODS LTD LONDON|75`), o = 512.08;
add('uk-charge-card-cr-printed-under-the-amount', 1, L, `${h1('Preferred Rewards Gold Card')}${m('Statement of Account &nbsp; Date 30/11/26')}${kv([['Previous Balance £', '512.08'], ['New Balance £', n2(o - sum(L))], ['Payment Due Date', '14/12/26']])}
${tx(['Transaction Date', 'Process Date', 'Transaction Details', '>Amount £'], L.map(r => [Md(r.d), Md(r.d), r.s, n2(r.v) + (r.v > 0 ? '<br>CR' : '')]))}`, { card: true }); }
{ const L = rows(`11-01|Tenant rent flat 2|950
 11-03|Letting agent commission|-95
 11-14|Boiler repair M Khan|-240
 11-28|Gas safety certificate|-72`), R = bank(-310, L);
add('uk-business-account-dr-cr-letters-own-column', 1, L, `${h1('Business Account')}${m('Period 01 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '£310.00 DR'], ['Closing balance', `£${n2(last(R))} ${last(R) < 0 ? 'DR' : 'CR'}`]])}
${tx(['Date', 'Narrative', '>Debit', '>Credit', '>Balance', ''], R.map(r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b), r.b < 0 ? 'DR' : 'CR']))}`); }

// ================================================================ Canada
{ const L = rows(`11-03|Payroll Deposit NORTHWIND|1820.44
 11-06|Interac Purchase METRO 214|-63.12
 11-06|INTERAC e-Transfer Sent|-200
 11-30|Interest Paid|0.12`), R = bank(740.02, L);
add('ca-chequing-plan-fee-and-rebate-box', 1, L, `${h1('Your Performance Chequing statement')}${m('For the period ending November 30, 2026')}${kv([['Opening balance', '$740.02'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amounts deducted<br>from your<br>account ($)', '>Amounts added<br>to your<br>account ($)', '>Balance ($)'], R.map(r => [Md(r.d).replace(' ', '&nbsp;'), r.s, out(r), inn(r), n2(r.b)]))}
${h3('Your account fees this month')}${wide([['Performance plan fee', '17.95'], ['Minimum balance rebate', '-17.95']])}`); }
{ const L = rows(`11-02|Contribution|500
 11-16|Transfer to Chequing 4410|-120
 11-30|Interest|3.88`), R = bank(8120, L);
add('ca-tax-free-savings-contribution-transfer-out', 1, L, `${h1('Tax-Free Savings Account')}${m('Statement Period: Nov 1, 2026 to Nov 30, 2026')}${kv([['Opening balance', '$8,120.00'], ['Closing balance', '$' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Withdrawals ($)', '>Deposits ($)', '>Balance ($)'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }
{ const L = rows(`11-05|LCBO/RAO #0412 TORONTO ON|-44.85
 11-09|PAYMENT RECEIVED - THANK YOU|300
 11-19|WESTJET 8382 CALGARY AB|-412.19
 11-25|INTEREST CHARGES|-6.2`), o = 355.1;
add('ca-visa-numbered-rows-reference-column', 1, L, `${h1('Visa Infinite')}${m('Statement Period: Nov 1, 2026 - Nov 30, 2026')}${kv([['Previous balance, Oct 31, 2026', '$355.10'], ['New balance, Nov 30, 2026', '$' + n2(o - sum(L))], ['Minimum payment due', '$10.00'], ['Credit limit', '$8,000.00']])}
${tx(['REF.#', 'TRANS. DATE', 'POST DATE', 'DETAILS', '>AMOUNT($)'], L.map((r, i) => ['00' + (i + 1), Md(r.d), Md(r.d), r.s, n2(r.v) + (r.v > 0 ? '-' : '')]))}`, { card: true }); }
{ const L = rows(`11-03|Advance|-2500
 11-14|Payment|400
 11-30|Interest|-18.77`), R = owed(1200, L);
add('ca-personal-line-debit-credit-owing', 1, L, `${h1('Personal Line of Credit')}${m('Statement Period: Nov 1, 2026 to Nov 30, 2026')}${kv([['Opening amount owing', '$1,200.00'], ['Closing amount owing', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Debits', '>Credits', '>Balance owing'], R.map(r => [Md(r.d), r.s, out(r), inn(r), n2(r.b)]))}`, { bal: [1200, last(R)] }); }

// ================================================================ Australia and New Zealand
{ const L = rows(`11-04|COLES 0412 BRUNSWICK|-84.15
 11-12|BPAY PAYMENT|320
 11-20|QANTAS AIRWAYS|-219
 11-27|COLES 0412 BRUNSWICK|10.5`), o = 320;
add('au-credit-card-bsb-and-due-date-only', 1, L, `${h1('Low Rate Card')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['BSB 636-220 &nbsp; Account 4410 2287', ''], ['Credit limit', '$6,000'], ['Opening balance', '$320.00'], ['Closing balance', '$' + n2(o - sum(L))], ['Minimum payment due', '$25.00'], ['Due date', '20/12/2026']])}
${tx(['Date', 'Description', '>Amount'], L.map(r => [uk(r.d), r.s, sg(-r.v)]))}`, { card: true }); }
{ const L = rows(`11-10|Repayment|2150
 11-24|Repayment|2150
 11-30|Interest|-1804.92`), o = 402118.33;
add('au-investment-property-loan-bsb-no-running', 1, L, `${h1('Investment Property Loan')}${m('BSB 062-000 &nbsp; Account number 1042 7781')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '$402,118.33'], ['Closing balance', '$' + n2(o - sum(L))]])}
${tx(['Date', 'Transaction', '>Amount'], L.map(r => [uk(r.d), r.s, sg(-r.v)]))}`, { bal: [o, r2(o - sum(L))] }); }
{ const L = rows(`11-02|DEPOSIT WAGES ACME PTY LTD|1410.2
 11-05|EFTPOS PURCHASE WOOLWORTHS 1294 PARRAMATTA|-88.41
 11-05|WITHDRAWAL MOBILE 1120344 TFR WESTPAC BONUS|-300
 11-19|DEPOSIT MOBILE 1120391 TFR WESTPAC BONUS|300`), R = bank(156.9, L);
add('au-choice-account-statement-opening-row-two-digit-year', 1, L, `${h1('Choice')}${m('Statement Period 30 October 2026 - 30 November 2026')}${kv([['BSB', '032-000'], ['Opening Balance', '+ $156.90'], ['Total Credits', '+ $1,710.20'], ['Total Debits', '- $388.41'], ['Closing Balance', '+ $' + n2(last(R))]])}
${h3('TRANSACTIONS')}${tx(['DATE', 'TRANSACTION DESCRIPTION', '>DEBIT', '>CREDIT', '>BALANCE'], [['30/10/26', 'STATEMENT OPENING BALANCE', '', '', '156.90'], ...R.map(r => [uk2(r.d), r.s, out(r), inn(r), n2(r.b)]), ['30/11/26', 'CLOSING BALANCE', '', '', n2(last(R))]])}`); }
{ const L = rows(`11-03|EFTPOS BUNNINGS 7711|-45.9
 11-03|ONLINE 4471 LINKED ACC TRNS|-500
 11-12|MISCELLANEOUS CREDIT ATO|812
 11-26|DIRECT DEBIT TELSTRA|-79`), R = bank(1902.35, L), f = once(d => `${+D(d).d} ${D(d).mon} ${D(d).y}`), dots = '.'.repeat(50);
add('au-classic-dotted-leaders-cr-balance', 1, L, `${h1('Classic Banking')}${m('Statement starts 1 November 2026 &nbsp; Statement ends 30 November 2026')}${kv([['Opening balance', '$1,902.35 Cr'], ['Closing balance', `$${n2(last(R))} Cr`]])}
${tx(['Date', 'Particulars', '>Debits', '>Credits', '>Balance'], [['1 Nov 2026', 'Brought forward', '', '', '1,902.35 Cr'], ...R.map((r, i) => [f(r.d), r.s + dots, out(r), inn(r), eod(R, i, v => n2(v) + ' Cr')])])}`); }
{ const L = rows(`11-02|AP|-420
 11-06|DC|1980.15
 11-06|EP|-23.6
 11-17|BP|-140
 11-27|IP|0.98`), w = ['Rent Smith Prop', 'Wages Fonterra', 'New World Thorndon', 'Transfer to Savings 01', 'Credit Interest Paid'], R = bank(511.4, L), H = ['Date', 'Type', 'Transaction Details', '>Withdrawals', '>Deposits', '>Balance'], t = i => [dM(L[i].d), L[i].s, w[i], out(R[i]), inn(R[i]), n2(R[i].b)];
add('nz-go-account-totals-at-end-of-page', 1, L, `${h1('Go Account Statement')}${m('Statement period 1 November 2026 - 30 November 2026')}${kv([['Opening Balance', '$511.40'], ['Closing Balance', '$' + n2(last(R))]])}
${tx(H, [['01 Nov', '', 'Opening Balance', '', '', '511.40'], t(0), t(1), t(2), ['', '', 'Totals at end of page', '443.60', '1,980.15', n2(R[2].b)]])}${PB}${tx(H, [t(3), t(4), ['', '', 'Totals at end of period', '583.60', '1,981.13', n2(last(R))]])}`); }
{ const L = rows(`11-04|COUNTDOWN KILBIRNIE|-92.6
 11-13|MITRE 10 PETONE|-48
 11-20|DIRECT DEBIT - THANK YOU|390.2
 11-23|MITRE 10 PETONE|48`), o = 390.2;
add('nz-credit-card-closing-balance-cr-letters', 1, L, `${h1('Airpoints Visa Statement')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '$390.20'], ['Closing balance', '$' + n2(o - sum(L))], ['Minimum payment', '$10.00'], ['Payment due date', '24/12/2026']])}
${tx(['Processed Date', 'Transaction Date', 'Details', '>Amount'], L.map(r => [uk2(r.d), uk2(r.d), r.s, cr(r)]))}`, { card: true }); }

// ================================================================ Ireland and the euro area
{ const L = rows(`11-02|Lodgement counter|150
 11-09|Withdrawal EFT|-80
 11-30|Dividend|4.12
 11-30|DIRT deducted|-1.36`), R = bank(2210.4, L);
add('ie-credit-union-shares-dirt-deducted', 1, L, `${h1('Member Share Account')}${m('Period 01/11/2026 to 30/11/2026')}${kv([['Opening balance', '€2,210.40'], ['Closing balance', '€' + n2(last(R))]])}
${tx(['Date', 'Transaction', '>Withdrawals €', '>Lodgements €', '>Balance €'], R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]))}`); }
{ const L = rows(`11-03|REWE Markt|-31.45
 11-05|Kern GmbH|2410
 11-12|Transfer to Space Rainy day|-200
 11-26|Vodafone GmbH|-39.99`), o = 318.7;
add('eu-app-bank-description-first-date-middle', 1, L, `${h1('Bank Statement')}${m('Issued on 01.12.2026')}${m('01.11.2026 until 30.11.2026')}${tx(['Description', 'Booking Date', '>Amount'], L.map(r => [r.s, dot(r.d), (r.v < 0 ? '-' : '+') + comma(r.v) + '€']))}
${h3('Summary')}${kv([['Previous balance', '+318,70€'], ['Your new balance', '+' + comma(o + sum(L)) + '€']])}`, { bal: [o, r2(o + sum(L))] }); }
{ const L = rows(`11-04|SEPA credit Baumann AG|1890.4
 11-11|Card payment EDEKA|-54.12
 11-18|Standing order rent|-790
 11-30|Account fee|-6.9`), R = bank(1410.55, L), sh = v => comma(v) + (v < 0 ? ' S' : ' H');
add('eu-soll-haben-letters-after-amounts', 0, L, `${h1('Account Statement 11/2026')}${m('Period 01.11.2026 to 30.11.2026 &nbsp; IBAN DE02 1203 0000 0000 2020 51')}${kv([['Opening balance', sh(1410.55)], ['Closing balance', sh(last(R))]])}
${tx(['Date', 'Description', '>Amount EUR', '>Balance EUR'], R.map(r => [dot(r.d), r.s, sh(r.v), sh(r.b)]))}`); }
{ const L = rows(`11-02|Direct debit settlement October|412.6
 11-07|LUFTHANSA FRANKFURT|-288
 11-16|HOTEL SACHER WIEN|-310.5
 11-21|LUFTHANSA FRANKFURT CANCELLATION|288`), o = 412.6;
add('eu-credit-card-monthly-settlement-comma', 1, L, `${h1('Mastercard Gold statement')}${m('Period 01.11.2026 to 30.11.2026')}${kv([['Previous balance', '412,60 €'], ['New balance', comma(o - sum(L)) + ' €'], ['Credit limit', '3.000,00 €'], ['Payment due date', '02.12.2026']])}
${tx(['Date', 'Merchant', '>Amount €'], L.map(r => [dot(r.d), r.s, (r.v > 0 ? '-' : '') + comma(r.v)]))}`, { card: true }); }
{ const L = rows(`11-03|Payment from Atlas BV|2400
 11-10|To Studio Lumen|-650
 11-17|AWS EMEA|-81.33
 11-27|To Payroll pocket|-900`), R = bank(1033.1, L);
add('eu-fintech-business-plan-line-above-table', 1, L, `${h1('EUR Statement')}${m('Statement from 1 Nov 2026 to 30 Nov 2026')}${kv([['Opening balance', '€1,033.10'], ['Closing balance', '€' + n2(last(R))]])}${m('Plan: Grow')}
${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map(r => [dMy(r.d), r.s, r.v < 0 ? '€' + n2(r.v) : '', r.v > 0 ? '€' + n2(r.v) : '', '€' + n2(r.b)]))}`); }

// ================================================================ India
{ const L = rows(`11-02|UPI/P2A/630611/RAVI K/HDFC|-1500
 11-05|NEFT/ICICR42026/ZENITH INFO SALARY|62000
 11-12|IMPS/P2A/631712/SCHOOL FEE|-18250
 11-30|SB:4410:Int.Pd|312`), R = bank(24110.35, L);
add('in-savings-branch-code-last-column', 1, L, `${h1('Statement of Account')}${m('Statement for the period From : 01-11-2026 To : 30-11-2026 &nbsp; IFSC UTIB0000128')}
${tx(['Tran Date', 'Chq No', 'Particulars', '>Debit', '>Credit', '>Balance', '>Init. Br'], [['', '', 'OPENING BALANCE', '', '', lakh(24110.35), ''], ...R.map(r => [uk(r.d).replaceAll('/', '-'), '', r.s, r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b), '128']), ['', '', 'CLOSING BALANCE', '', '', lakh(last(R)), '']])}`); }
{ const L = rows(`11-03|UPI/BLINKIT/63081|-412
 11-07|RECD:IMPS/63110/ANITA|5000
 11-15|ATL/4410/MG ROAD|-2000`), R = bank(8812.6, L), k = v => lakh(v) + (v < 0 ? '(Dr)' : '(Cr)');
add('in-savings-bracketed-dr-cr-suffix', 1, L, `${h1('Account Statement')}${m('Period : 01-11-2026 To 30-11-2026')}${kv([['Opening Balance', '8,812.60(Cr)'], ['Closing Balance', k(last(R))]])}
${tx(['Date', 'Narration', 'Chq/Ref No', '>Withdrawal (Dr)/ Deposit (Cr)', '>Balance'], R.map((r, i) => [uk(r.d).replaceAll('/', '-'), r.s, 'UPI-' + (6301 + i), k(r.v), k(r.b)]))}`); }
{ const L = rows(`11-04|FLIPKART PAYMENTS BANGALORE|-3499
 11-10|NEFT CREDIT HDFC0000128|12040.5
 11-21|IRCTC NEW DELHI|-1820.35
 11-28|FLIPKART PAYMENTS BANGALORE|999`), o = 12040.5;
add('in-credit-card-ifsc-for-neft-cr-suffix', 1, L, `${h1('Regalia Card Statement')}${m('Statement Date: 30/11/2026')}${kv([['IFSC HDFC0000128', ''], ['Credit Limit', '3,00,000'], ['Opening Balance', '12,040.50'], ['Total Dues', lakh(o - sum(L))], ['Minimum Amount Due', '220.00'], ['Payment Due Date', '18/12/2026']])}
${tx(['Date', 'Transaction Description', '>Amount (in Rs.)'], L.map(r => [uk(r.d), r.s, lakh(r.v) + (r.v > 0 ? ' Cr' : '')]))}`, { card: true }); }
{ const L = rows(`11-27|UPI/DR/6331/BIGBASKET|-1180
 11-15|CASH DEPOSIT SELF|10000
 11-09|CHQ PAID 004412|-7500
 11-02|UPI/CR/6306/MEENA|2500`); let b = r2(15320 + sum(L)); const R = L.map(r => { const x = { ...r, b }; b = r2(b - r.v); return x; });
add('in-public-bank-newest-first-cr-dot', 1, L, `${h1('Account Statement')}${m('Statement Period : 01/11/2026 to 30/11/2026 &nbsp; IFSC PUNB0044100')}
${tx(['Txn Date', 'Description', 'Cheque No', '>Withdrawal', '>Deposit', '>Balance'], R.map(r => [uk(r.d), r.s, '', r.v < 0 ? lakh(r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.b) + ' Cr.']))}`, { bal: [15320, R[0].b] }); }

// ================================================================ South Africa and Singapore
{ const L = rows(`11-02|POS Purchase Checkers Rosebank|-412.35
 11-06|FNB App Transfer From Savings|1500
 11-13|Debit Order Discovery Health|-2310
 11-25|Magtape Credit Zenith Salary|21400`), R = bank(5120.88, L), z = v => n2(v) + (v >= 0 ? 'Cr' : 'Dr');
add('za-cheque-account-cr-suffix-accrued-charges-column', 1, L, `${h1('Gold Cheque Account')}${m('Statement Period : 1 November 2026 to 30 November 2026')}${kv([['Opening Balance', '5,120.88 Cr'], ['Closing Balance', n2(last(R)) + ' Cr']])}
${tx(['Date', 'Description', '>Amount', '>Balance', '>Accrued Bank Charges'], R.map((r, i) => [dM(r.d), r.s, n2(r.v) + (r.v > 0 ? 'Cr' : ''), z(r.b), i % 2 ? '' : '2.50']))}`); }
{ const L = rows(`11-03|Payment Received: T Nkosi|1200
 11-08|Card Purchase: Shoprite Soweto|-1345.9
 11-08|Monthly Account Admin Fee|-7.5
 11-22|Banking App Payment: Rent|-1650`), R = bank(4310.25, L), s = v => (v < 0 ? '-' : '') + n2(v).replace(/,/g, ' ');
add('za-everyday-account-space-thousands-signed-columns', 1, L, `${h1('Main Account Statement')}${m('From Date: 01/11/2026 &nbsp; To Date: 30/11/2026')}${kv([['Opening Balance', 'R4 310.25'], ['Closing Balance', 'R' + s(last(R))]])}
${tx(['Date', 'Description', '>Money In', '>Money Out', '>Balance'], R.map(r => [uk(r.d), r.s, r.v > 0 ? s(r.v) : '', r.v < 0 ? s(r.v) : '', s(r.b)]))}`); }
{ const L = rows(`11-01|INSTALMENT|11250
 11-15|INSURANCE PREMIUM|-389.4
 11-30|INTEREST|-9120.18`), R = owed(1042300.5, L);
add('za-bond-account-lender-signed-running', 1, L, `${h1('Bond Account Statement')}${m('Statement period 01/11/2026 to 30/11/2026')}${kv([['Opening Balance', '1,042,300.50'], ['Closing Balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [uk(r.d), r.s, sg(-r.v), n2(r.b)]))}`); }
{ const L = rows(`11-02|Advice FAST Payment / Receipt<br>TAN WEI LING<br>OTHER|-85
 11-09|Salary<br>MERLION TECH PTE LTD|4800
 11-16|Funds Transfer<br>TOP-UP TO PAYLAH! : 98XXXX12|-200
 11-30|Interest Earned|0.42`), R = bank(2104.77, L);
add('sg-savings-three-line-details-brought-carried-forward', 1, L, `${h1('Consolidated Statement')}${m('Account Summary as at 30 Nov 2026')}${m('Multiplier Account &nbsp; Account No. 120-441-0')}
${tx(['Date', 'Description', '>Withdrawal (-)', '>Deposit (+)', '>Balance'], [['', 'Balance Brought Forward', '', '', 'SGD 2,104.77'], ...R.map(r => [uk(r.d), r.s, out(r), inn(r), n2(r.b)]), ['', 'Balance Carried Forward', '', '', 'SGD ' + n2(last(R))]])}`); }
{ const L = rows(`11-05|NTUC FAIRPRICE|-61.2
 11-11|GIRO PAYMENT|233.8
 11-19|SINGAPORE AIRLINES|540`), o = 233.8;
add('sg-credit-card-ends-in-credit-giro-payment', 1, L, `${h1('Rewards Card Statement')}${m('Statement Date 30 Nov 2026')}${kv([['Credit Limit', '$9,000.00'], ['Minimum Payment', '$0.00'], ['Payment Due Date', '24 Dec 2026']])}
${tx(['Date', 'Description', '>Amount (S$)'], [['', 'PREVIOUS BALANCE', n2(o)], ...L.map(r => [dM(r.d), r.s, cr(r)]), ['', 'NEW BALANCE', n2(o - sum(L)) + ' CR']])}`, { card: true, bal: [o, r2(o - sum(L))] }); }
{ const L = rows(`11-03|NETS QR KOPITIAM|-6.8
 11-08|FAST TRANSFER FROM LIM K H|320
 11-24|BILL PAYMENT SP GROUP|-142.15`), R = bank(980.6, L);
add('sg-360-account-two-date-columns-bf-cf', 1, L, `${h1('STATEMENT OF ACCOUNT')}${m('1 NOV 2026 TO 30 NOV 2026')}
${tx(['Transaction Date', 'Value Date', 'Description', 'Cheque', '>Withdrawal', '>Deposit', '>Balance'], [['', '', 'BALANCE B/F', '', '', '', '980.60'], ...R.map(r => [dM(r.d).toUpperCase(), dM(r.d).toUpperCase(), r.s, '', out(r), inn(r), n2(r.b)]), ['', '', 'BALANCE C/F', '', '', '', n2(last(R))]])}`); }

// ================================================================ hard edge cases
{ const L = rows(`11-02|DD COUNCIL TAX|-142
 11-02|CARD PAYMENT TOTAL|-48.2
 11-02|REFUND TOTAL|48.2
 11-19|DD THAMES WATER|-41`), R = bank(640.3, L), f = once(dM);
add('edge-uk-date-once-purchase-and-refund-at-total-garage', 0, L, `${h1('Current Account Statement')}${m('1 November 2026 to 30 November 2026 &nbsp; Sort code 20-11-02')}${kv([['Opening balance', '£640.30'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Money out', '>Money in', '>Balance'], R.map((r, i) => [f(r.d), r.s, out(r), inn(r), eod(R, i, n2)]))}`); }
{ const L = rows(`11-04|BGC WAGES|900
 11-04|OVERDRAFT LIMIT REVIEW FEE|-15
 11-04|OVERDRAFT LIMIT REVIEW FEE REFUND|15
 11-18|DD GYM GROUP|-24.99`), R = bank(88.4, L), f = once(dM);
add('edge-uk-date-once-overdraft-fee-and-refund', 0, L, `${h1('Current Account Statement')}${m('1 November 2026 to 30 November 2026')}${kv([['Opening balance', '£88.40'], ['Closing balance', '£' + n2(last(R))]])}
${tx(['Date', 'Description', '>Paid out', '>Paid in', '>Balance'], R.map((r, i) => [f(r.d), r.s, out(r), inn(r), eod(R, i, n2)]))}`); }
{ const L = rows(`11-02|Card payment Lidl|-23.1
 11-05|Salary Northgate|1700
 11-18|Direct debit EDF|-88
 11-26|Card payment Boots|-9.4`), R = bank(402.6, L), H = ['Date', 'Details', '>Paid out', '>Paid in', '>Balance'], t = r => [dMy(r.d), r.s, out(r), inn(r), n2(r.b)];
add('edge-uk-plan-line-page-one-brought-forward-page-two', 0, L, `${h1('Current account statement')}${m('1 November 2026 to 30 November 2026')}${m('Plan: Plus')}
${tx(H, [['01 Nov 2026', 'Balance brought forward', '', '', '402.60'], ...R.slice(0, 2).map(t)])}${PB}${tx(H, [['06 Nov 2026', 'Balance brought forward', '', '', n2(R[1].b)], ...R.slice(2).map(t), ['30 Nov 2026', 'Balance carried forward', '', '', n2(last(R))]])}`); }
{ const L = rows(`11-03|Book sale|12.5
 11-12|Postage|-4.2
 11-28|Stationery|-1240`), R = bank(3400, L), sw = v => (v < 0 ? '-' : '') + n2(v).replace(/,/g, '’');
add('edge-apostrophe-thousands-euro', 0, L, `${h1('Account statement')}${m('01.11.2026 to 30.11.2026')}${kv([['Opening balance', 'EUR ' + sw(3400)], ['Closing balance', 'EUR ' + sw(last(R))]])}
${tx(['Date', 'Description', '>Debit', '>Credit', '>Balance'], R.map(r => [dot(r.d), r.s, r.v < 0 ? sw(-r.v) : '', r.v > 0 ? sw(r.v) : '', sw(r.b)]))}`); }
{ const L = rows(`11-04|CARD PURCHASE ZARA|-60
 11-04|CARD PURCHASE ZARA|-60
 11-09|REFUND ZARA|60
 11-21|DIRECT DEP|75.25`), R = bank(200, L);
add('edge-true-duplicate-purchase-one-refunded', 0, L, `${h1('Checking')}${m('Statement period ' + NOV)}${kv([['Beginning balance', '$200.00'], ['Ending balance', '$' + n2(last(R))]])}
${tx(['Date', 'Description', '>Amount', '>Balance'], R.map(r => [usS(r.d), r.s, sg(r.v), n2(r.b)]))}`); }
{ const L = rows(`11-05|Deposit|300
 11-12|Withdrawal|-120
 11-26|Deposit|55.5`), R = bank(610, L);
add('edge-passbook-balance-before-amount-columns', 0, L, `${h1('Passbook Savings')}${m('Statement period ' + NOV)}${kv([['Beginning balance', '610.00'], ['Ending balance', n2(last(R))]])}
${tx(['Date', 'Description', '>Balance', '>Withdrawal', '>Deposit'], R.map(r => [us(r.d), r.s, n2(r.b), out(r), inn(r)]))}`); }
{ const X = rows(`11-04|TRANSFER FROM 0912|250
 11-04|TRANSFER TO 7733|-250
 11-20|TRANSFER TO 0912|-100
 11-20|TRANSFER FROM 7733|100`), f = once(usS);
add('edge-own-transfers-in-and-out-same-day-no-running', 0, X, `${h1('Household Checking')}${m('Statement period ' + NOV)}${kv([['Beginning balance', '$1,000.00'], ['Ending balance', '$1,000.00']])}
${tx(['Date', 'Description', '>Withdrawals', '>Deposits'], X.map(r => [f(r.d), r.s, out(r), inn(r)]))}`); }

const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.filter(a => a[0] !== '-');
const list = cases.filter(c => !only.length || only.some(o => c.name.includes(o)));
const results = new Array(list.length); let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < list.length) { const i = next++, c = list[i]; try { results[i] = await runPdf(c.name, c.html, c.expect, c.o); } catch (e) { results[i] = { status: 'flagged', detail: 'RUNNER ERROR ' + e.message }; } } }));
const n = { correct: 0, flagged: 0, silent: 0 };
results.forEach((r, i) => { n[r.status]++; console.log(`${r.status} ${list[i].name}${verbose ? `${list[i].real ? '' : ' [edge]'}\n    ${r.detail}` : ''}`); if (args.includes('-d') && r.res) for (const l of r.res.lines) console.log('      | ' + l.text); });
if (verbose) console.log(`${list.length} probes, ${list.filter(c => c.real).length} realistic; realistic: ${['correct', 'flagged', 'silent'].map(s => results.filter((r, i) => r.status === s && list[i].real).length + ' ' + s).join(', ')}`);
console.log(`cert47: ${n.correct} correct, ${n.flagged} flagged, ${n.silent} silent`);
