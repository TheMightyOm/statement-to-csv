// cert43 synthetic statements. exp = [[iso date, amount]] in the guides' signs: money in +, money out -;
// cards and credit lines: charges/advances -, payments/credits +. Names are fictional.
import { tbl } from './lib.mjs';
const f = (v, cur = '') => (v < 0 ? '-' : '') + cur + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fin = v => { const s = Math.abs(v).toFixed(2); let [i, d] = s.split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); i = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3; return i + '.' + d; };

export const cases = [];
const add = c => cases.push(c);

// ---------------------------------------------------------------- 1. UK current account, date once per day, box-like words with their own balance
{
  const days = [
    ['02 Nov', '2026-11-02', [['DD THAMES WATER', -45.20], ['CR ACME LTD SALARY', 2100.00], ['CASHBACK', 3.45]]],
    ['05 Nov', '2026-11-05', [['VIS TESCO STORES 2231', -62.10], ['RATE CHANGE FEE', -5.00]]],
    ['09 Nov', '2026-11-09', [['VIS AMAZON.COM USD 20.00', -16.12], ['Purchases 3% FX', -0.48]]],
    ['12 Nov', '2026-11-12', [['SO J SMITH RENT', -650.00], ['REWARDS REDEMPTION', 10.00]]],
    ['20 Nov', '2026-11-20', [['BP FUEL 4410', -55.00], ['INTEREST PAID 2.75% (AER)', 1.12]]],
    ['28 Nov', '2026-11-28', [['DD COUNCIL TAX', -120.00]]],
  ];
  let bal = 1250; const rows = [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', f(bal)]]; const exp = [];
  for (const [d, iso, list] of days) list.forEach(([desc, a], k) => { bal = Math.round((bal + a) * 100) / 100; exp.push([iso, a]); rows.push([k ? '' : d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', k === list.length - 1 ? f(bal) : '']); });
  rows.push(['30 Nov', 'BALANCE CARRIED FORWARD', '', '', f(bal)]);
  add({ name: 'uk-dateonce-boxwords-own-balance', kind: 'bank', exp, html: `<h1>Riverside Bank plc</h1><p>Your Statement</p><p>Sort Code 40-11-22 Account Number 12345678</p><p>1 November to 30 November 2026</p>
  <p>Opening Balance £1,250.00</p><p>Closing Balance £${f(bal)}</p>
  <h2>Your Bank Account details</h2>${tbl([{ h: 'Date', w: '11%' }, { h: 'Payment type and details', w: '45%' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }], rows)}
  <div class="box"><p>Interest rates</p><p>Credit interest AER 2.75% Gross 2.72%</p><p>Arranged overdraft limit £500.00</p><p>Arranged overdraft interest EAR 39.9% (variable)</p></div>` });
}
// ---------------------------------------------------------------- 2. UK, same words undated mid-day WITHOUT their own balance
{
  const days = [
    ['02 Nov', '2026-11-02', [['DD THAMES WATER', -45.20], ['CASHBACK', 3.45], ['CR ACME LTD SALARY', 2100.00]]],
    ['05 Nov', '2026-11-05', [['VIS TESCO STORES 2231', -62.10], ['RATE CHANGE FEE', -5.00], [')))) CAFE NERO', -4.20]]],
    ['09 Nov', '2026-11-09', [['VIS AMAZON.COM USD 20.00', -16.12], ['Purchases 3% FX', -0.48], ['VIS TFL TRAVEL', -2.80]]],
    ['12 Nov', '2026-11-12', [['SO J SMITH RENT', -650.00], ['REWARDS REDEMPTION', 10.00], ['VIS BOOTS 1123', -8.99]]],
    ['20 Nov', '2026-11-20', [['BP FUEL 4410', -55.00], ['INTEREST PAID 2.75% (AER)', 1.12], ['VIS PRET A MANGER', -6.45]]],
    ['28 Nov', '2026-11-28', [['DD COUNCIL TAX', -120.00]]],
  ];
  let bal = 1250; const rows = [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', f(bal)]]; const exp = [];
  for (const [d, iso, list] of days) list.forEach(([desc, a], k) => { bal = Math.round((bal + a) * 100) / 100; exp.push([iso, a]); rows.push([k ? '' : d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', k === list.length - 1 ? f(bal) : '']); });
  rows.push(['30 Nov', 'BALANCE CARRIED FORWARD', '', '', f(bal)]);
  add({ name: 'uk-dateonce-boxwords-midday', kind: 'bank', exp, html: `<h1>Riverside Bank plc</h1><p>Your Statement</p><p>Sort Code 40-11-22 Account Number 12345678</p><p>1 November to 30 November 2026</p>
  <h2>Your Bank Account details</h2>${tbl([{ h: 'Date', w: '11%' }, { h: 'Payment type and details', w: '45%' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 3. Canadian chequing, date once per day, opening/closing rows, totals box, rate tiers footer
{
  const days = [
    ['03 Nov', '2026-11-03', [['Payroll Deposit ACME INC', 1800.00], ['e-Transfer sent J DOE', -200.00], ['Monthly fee', -4.00]]],
    ['07 Nov', '2026-11-07', [['Interac purchase - 1234 LOBLAWS', -87.45], ['CASHBACK', 12.30]]],
    ['14 Nov', '2026-11-14', [['Online Banking payment - 7788 HYDRO ONE', -1000.00]]],
    ['21 Nov', '2026-11-21', [['e-Transfer received M LEE', 810.00], ['Interac purchase - 5678 PETRO-CANADA', -65.00], ['Interest paid 0.05%', 0.42]]],
    ['28 Nov', '2026-11-28', [['Insurance ABC LIFE', -48.11]]],
  ];
  let bal = 3210.55; const rows = [['31 Oct', 'Opening balance', '', '', f(bal)]]; const exp = []; let din = 0, dout = 0;
  for (const [d, iso, list] of days) list.forEach(([desc, a], k) => { bal = Math.round((bal + a) * 100) / 100; if (a > 0) din += a; else dout -= a; exp.push([iso, a]); rows.push([k ? '' : d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', k === list.length - 1 ? f(bal) : '']); });
  rows.push(['30 Nov', 'Closing balance', '', '', f(bal)]);
  add({ name: 'ca-chequing-dateonce', kind: 'bank', exp, html: `<h1>Maple Shore Bank</h1><p>Your account statement - Day to Day Banking</p><p>From October 31, 2026 to November 30, 2026</p>
  <p>Your opening balance on October 31, 2026 $3,210.55</p><p>Total deposits into your account + ${f(din)}</p><p>Total withdrawals from your account - ${f(dout)}</p><p>Your closing balance on November 30, 2026 = $${f(bal)}</p>
  <h2>Details of your account activity</h2>${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '46%' }, { h: 'Cheques & Debits ($)', r: 1 }, { h: 'Deposits & Credits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }], rows)}
  <div class="box"><p>Your interest rates</p><p>Balance $0.00 - $4,999.99 0.01%</p><p>Balance $5,000.00 and over 0.05%</p></div>` });
}
// ---------------------------------------------------------------- 4. UK savings, dated rows, rate tier table + interest summary box
{
  const r = [['05 Nov 2026', 'Transfer from current account', 500], ['18 Nov 2026', 'Withdrawal to current account', -1200], ['30 Nov 2026', 'INTEREST PAID 2.75% (AER)', 21.37]];
  let bal = 10000; const rows = [['01 Nov 2026', 'Opening balance', '', '', f(bal)]]; const exp = [];
  for (const [d, desc, a] of r) { bal = Math.round((bal + a) * 100) / 100; exp.push([d.split(' ')[2] + '-11-' + d.slice(0, 2), a]); rows.push([d, desc, a > 0 ? f(a) : '', a < 0 ? f(-a) : '', f(bal)]); }
  rows.push(['30 Nov 2026', 'Closing balance', '', '', f(bal)]);
  add({ name: 'uk-savings-rate-tiers', kind: 'bank', exp, html: `<h1>Heathfield Building Society</h1><p>Easy Access Saver statement</p><p>Statement period 01/11/2026 to 30/11/2026</p>
  ${tbl([{ h: 'Date', w: '14%' }, { h: 'Description', w: '46%' }, { h: 'Paid in', r: 1 }, { h: 'Paid out', r: 1 }, { h: 'Balance', r: 1 }], rows)}
  <h2>Interest rates on this account</h2>${tbl([{ h: 'Balance tier' }, { h: 'Gross p.a.', r: 1 }, { h: 'AER', r: 1 }], [['£1.00 - £9,999.99', '2.72%', '2.75%'], ['£10,000.00 and over', '2.96%', '3.00%']])}
  <p>Interest paid this tax year £23.40</p>` });
}
// ---------------------------------------------------------------- 5. US card: balance transfer + BT fee, APR table, minimum-payment warning, rewards box
{
  const pays = [['11/05', 'AUTOMATIC PAYMENT - THANK YOU', -1842.10], ['11/12', 'RETURN AMAZON MKTPLACE PMTS', -57.90]];
  const purch = [['11/02', 'STARBUCKS STORE 01234 SEATTLE WA', 6.45], ['11/07', 'WHOLEFDS MKT 10234', 132.18], ['11/15', 'SHELL OIL 57444', 48.72], ['11/20', 'NETFLIX.COM', 15.49], ['11/24', 'DELTA AIR 0062345678901', 409.51]];
  const bt = [['11/03', 'BALANCE TRANSFER - FROM ACCT ENDING 4411', 2500.00]];
  const fees = [['11/03', 'BALANCE TRANSFER FEE', 75.00]];
  const intr = [['11/30', 'PURCHASE INTEREST CHARGE', 18.42]];
  const all = [...pays, ['', '<b>PURCHASE</b>', null], ...purch, ['', '<b>BALANCE TRANSFERS</b>', null], ...bt, ['', '<b>FEES CHARGED</b>', null], ...fees, ['', '<b>INTEREST CHARGED</b>', null], ...intr];
  const exp = all.filter(x => x[2] != null).map(([d, , a]) => ['2026-' + d.replace('/', '-'), -a]);
  const rows = [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...all.map(([d, desc, a]) => [d, desc, a == null ? '' : f(a)])];
  add({ name: 'us-card-bt-apr-minpay-rewards', kind: 'card', exp, html: `<h1>Northwind Bank Visa Signature</h1><p>Opening/Closing Date 11/01/26 - 11/30/26</p>
  <div class="box"><p>ACCOUNT SUMMARY</p><p>Previous Balance $1,842.10</p><p>Payment, Credits -$1,900.00</p><p>Purchases +$612.35</p><p>Balance Transfers +$2,500.00</p><p>Fees Charged +$75.00</p><p>Interest Charged +$18.42</p><p>New Balance $3,147.87</p>
  <p>Credit Limit $8,000</p><p>Available Credit $4,852.13</p></div>
  <div class="box"><p>PAYMENT INFORMATION</p><p>New Balance $3,147.87</p><p>Minimum Payment Due $45.00</p><p>Payment Due Date 12/22/26</p>
  <p>Late Payment Warning: If we do not receive your minimum payment by the date listed above, you may have to pay a late fee of up to $41.00.</p>
  <p>Minimum Payment Warning: If you make only the minimum payment each period, you will pay more in interest and it will take you longer to pay off your balance.</p>
  ${tbl([{ h: 'If you make no additional charges using this card and each month you pay...' }, { h: 'You will pay off the balance shown on this statement in about...' }, { h: 'And you will end up paying an estimated total of...' }], [['Only the minimum payment', '11 years', '$6,104'], ['$118', '3 years', '$4,248 (Savings=$1,856)']])}</div>
  <h2>ACCOUNT ACTIVITY</h2>${tbl([{ h: 'Date of Transaction', w: '14%' }, { h: 'Merchant Name or Transaction Description', w: '62%' }, { h: '$ Amount', r: 1 }], rows)}
  <p>2026 Totals Year-to-Date</p><p>Total fees charged in 2026 $75.00</p><p>Total interest charged in 2026 $18.42</p>
  <h2>INTEREST CHARGES</h2>${tbl([{ h: 'Balance Type' }, { h: 'Annual Percentage Rate (APR)', r: 1 }, { h: 'Balance Subject To Interest Rate', r: 1 }, { h: 'Interest Charges', r: 1 }], [['PURCHASES', '', '', ''], ['Purchases', '21.49%(v)(d)', '$1,034.56', '$18.42'], ['Cash Advances', '28.49%(v)(d)', '- 0 -', '- 0 -'], ['BALANCE TRANSFERS', '', '', ''], ['Balance Transfer', '0.00%', '$2,575.00', '- 0 -']])}
  <div class="box"><p>ULTIMATE REWARDS SUMMARY</p><p>Previous points balance 12,340</p><p>+ 1 Point per $1 earned on all purchases 612</p><p>Total points available for redemption 12,952</p></div>` });
}
// ---------------------------------------------------------------- 6. Corporate card: two cardholders, subtotals, page 2 narrower with no heading
{
  const co = [['11/08', '11/08', 'PAYMENT RECEIVED - THANK YOU', -4210.00]];
  const jane = [['11/02', '11/01', 'UNITED AIRLINES 0162345', 612.40], ['11/03', '11/02', 'MARRIOTT HOTELS DENVER', 389.22], ['11/04', '11/04', 'UBER TRIP HELP.UBER.COM', 23.18], ['11/10', '11/09', 'OFFICE DEPOT #1123', 157.66]];
  const john1 = [['11/05', '11/04', 'HERTZ RENT A CAR', 245.90], ['11/06', '11/06', 'CHEVRON 0098', 52.31], ['11/12', '11/12', 'AMAZON WEB SERVICES', 611.25]];
  const john2 = [['11/18', '11/17', 'FEDEX OFFICE 4421', 89.75], ['11/22', '11/22', 'ZOOM.US 888-799-9666', 14.99], ['11/25', '11/24', 'STAPLES 00112', 149.01]];
  const sum = l => l.reduce((a, x) => a + x[3], 0);
  const R = l => l.map(([p, t, d, a]) => [p, t, d, f(a)]);
  const cols = [{ h: 'Post Date', w: '10%' }, { h: 'Trans Date', w: '10%' }, { h: 'Description', w: '60%' }, { h: 'Amount', r: 1 }];
  const exp = [...co, ...jane, ...john1, ...john2].map(([, t, , a]) => ['2026-' + t.replace('/', '-'), -a]);
  add({ name: 'corporate-card-2pages-narrow', kind: 'card', exp, html: `<div class="pb"><h1>Contoso Corporate Card</h1><p>Company: ACME CORP</p><p>Statement Closing Date 11/30/2026</p>
  <div class="box"><p>Previous Balance $4,210.00</p><p>Payments -$4,210.00</p><p>New Charges $${f(sum(jane) + sum(john1) + sum(john2))}</p><p>New Balance $${f(sum(jane) + sum(john1) + sum(john2))}</p><p>Payment Due Date 12/15/2026</p><p>Credit Limit $25,000.00</p></div>
  ${tbl(cols, [['', '', '<b>COMPANY ACTIVITY</b>', ''], ...R(co), ['', '', '<b>JANE DOE Card ending 1234</b>', ''], ...R(jane), ['', '', 'Total for JANE DOE', f(sum(jane))], ['', '', '<b>JOHN ROE Card ending 5678</b>', ''], ...R(john1)])}</div>
  <div style="width:72%">${tbl(cols, [...R(john2), ['', '', 'Total for JOHN ROE', f(sum(john1) + sum(john2))]], { head: false })}</div>` });
}
// ---------------------------------------------------------------- 7. Store card with promo table (deferred interest)
{
  const rows = [['11/02', 'P9300112', 'PAYMENT - THANK YOU', -200.00], ['11/04', 'P9300887', 'HARBOR HOME #221 PATIO SET', 289.97], ['11/09', 'P9301022', 'RETURN HARBOR HOME #221', -35.00]];
  add({ name: 'store-card-promo', kind: 'card', exp: rows.map(([d, , , a]) => ['2026-' + d.replace('/', '-'), -a]), html: `<h1>Harbor Home Credit Card</h1><p>Issued by Synchronous Bank</p><p>Statement Closing Date 11/30/2026</p>
  <div class="box"><p>Previous Balance $640.25</p><p>(-) Payments $200.00</p><p>(-) Other Credits $35.00</p><p>(+) Purchases/Debits $289.97</p><p>(+) Interest Charged $0.00</p><p>New Balance $695.22</p><p>Minimum Payment Due $35.00</p><p>Payment Due Date 12/18/2026</p><p>Credit Limit $2,500.00</p></div>
  <h2>Transaction Detail</h2>${tbl([{ h: 'Tran Date', w: '10%' }, { h: 'Reference #', w: '14%' }, { h: 'Description', w: '56%' }, { h: 'Amount', r: 1 }], rows.map(([d, r, desc, a]) => [d, r, desc, f(a, '$')]))}
  <h2>Promotional Purchase Summary</h2>${tbl([{ h: 'Promotion' }, { h: 'Expiration Date' }, { h: 'Promotional Balance', r: 1 }, { h: 'Accrued Deferred Interest', r: 1 }], [['NO INTEREST IF PAID IN FULL 12 MO', '03/15/2027', '$289.97', '$28.40']])}` });
}
// ---------------------------------------------------------------- 8. Secured card, CR-marked payments
{
  const rows = [['11/04', 'PAYMENT RECEIVED', 312.40, 'CR'], ['11/06', 'KROGER #554', 45.67], ['11/11', 'SPOTIFY USA', 10.99], ['11/19', 'EXXONMOBIL 4410', 38.12], ['11/23', 'TARGET 00012', 92.66]];
  add({ name: 'secured-card-cr', kind: 'card', exp: rows.map(([d, , a, cr]) => ['2026-' + d.replace('/', '-'), cr ? a : -a]), html: `<h1>Ridge Credit Union Secured Visa</h1><p>Statement period 11/01/2026 - 11/30/2026</p>
  <div class="box"><p>Previous Balance $312.40</p><p>New Balance $187.44</p><p>Security Deposit $500.00</p><p>Credit Limit $500.00</p><p>Available Credit $312.56</p><p>Minimum Payment Due $25.00</p><p>Payment Due Date 12/20/2026</p></div>
  ${tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount', r: 1 }], rows.map(([d, desc, a, cr]) => [d, desc, f(a) + (cr ? ' CR' : '')]))}` });
}
// ---------------------------------------------------------------- 9. HELOC: Advances / Payments / running principal balance
{
  const r = [['11/03', 'ADVANCE - ONLINE TRANSFER TO CHK 4411', -5000], ['11/15', 'PAYMENT - THANK YOU', 1250], ['11/20', 'ADVANCE CHECK 1002', -2000]];
  let bal = 42500; const rows = []; for (const [d, desc, a] of r) { bal -= a; rows.push([d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', f(bal)]); }
  add({ name: 'heloc-adv-pay-balance', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Lakeside Bank</h1><p>Home Equity Line of Credit Statement</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  <div class="box"><p>Previous principal balance $42,500.00</p><p>Advances $7,000.00</p><p>Payments $1,250.00</p><p>New principal balance $${f(bal)}</p><p>Annual Percentage Rate 8.25%</p><p>Credit limit $75,000.00</p><p>Payment Due Date 12/25/2026</p><p>Minimum payment due $412.33</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '50%' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Principal Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 10. Personal line of credit: Advances / Payments, no running balance
{
  const r = [['11/02', 'ADVANCE TO CHECKING', -800], ['11/10', 'PAYMENT RECEIVED', 500], ['11/30', 'INTEREST CHARGE', -32.10]];
  add({ name: 'loc-adv-pay-nobalance', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Bayview Bank</h1><p>Personal Line of Credit Statement</p><p>Statement period 11/01/2026 to 11/30/2026</p>
  <div class="box"><p>Previous Balance $3,200.00</p><p>New Balance $3,532.10</p><p>Credit Limit $10,000.00</p><p>Minimum Payment Due $75.00</p><p>Payment Due Date 12/20/2026</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '56%' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }], r.map(([d, desc, a]) => [d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '']))}` });
}
// ---------------------------------------------------------------- 11. "Ready Reserve" credit line with no line-of-credit words, Advances / Payments, no running balance
{
  const r = [['11/02', 'OVERDRAFT ADVANCE TO CHECKING', -400], ['11/16', 'PAYMENT FROM CHECKING', 600], ['11/30', 'FINANCE CHARGE', -14.75]];
  add({ name: 'ready-reserve-adv-pay', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Old Mill Bank</h1><p>Ready Reserve Account Statement</p><p>Statement period 11/01/2026 to 11/30/2026</p>
  <div class="box"><p>Previous Balance $1,500.00</p><p>New Balance $1,314.75</p><p>Minimum Payment Due $50.00</p><p>Payment Due Date 12/21/2026</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '56%' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }], r.map(([d, desc, a]) => [d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '']))}` });
}
// ---------------------------------------------------------------- 12. Auto loan: one signed amount column (lender view) + balance
{
  const r = [['11/05', 'PAYMENT - THANK YOU', 425.00], ['11/15', 'GAP INSURANCE PREMIUM ADDED', -120.00]];
  let bal = 18450; const rows = [['11/01', 'Previous balance', '', f(bal)]]; for (const [d, desc, a] of r) { bal -= a; rows.push([d, desc, f(-a), f(bal)]); }
  add({ name: 'auto-loan-signed', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Crossroads Auto Finance</h1><p>Auto Loan Statement</p><p>Statement period 11/01/2026 to 11/30/2026</p>
  <div class="box"><p>Principal balance $${f(bal)}</p><p>Payment Due Date 12/05/2026</p><p>Amount Due $425.00</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '56%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 13. Overdraft line of credit with APR line: Advances / Payments / Balance
{
  const r = [['11/04', 'OVERDRAFT ADVANCE TO CHECKING', -300], ['11/12', 'PAYMENT FROM CHECKING', 500], ['11/30', 'FINANCE CHARGE', -9.12]];
  let bal = 1000; const rows = []; for (const [d, desc, a] of r) { bal = Math.round((bal - a) * 100) / 100; rows.push([d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', f(bal)]); }
  add({ name: 'overdraft-line-adv-pay-bal', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Granite Bank</h1><p>Checking Plus Overdraft Line of Credit</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  <div class="box"><p>Previous Balance $1,000.00</p><p>New Balance $${f(bal)}</p><p>ANNUAL PERCENTAGE RATE 17.25%</p><p>Credit Line $2,500.00</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '50%' }, { h: 'Advances', r: 1 }, { h: 'Payments', r: 1 }, { h: 'Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 14. US checking sections with one reversal in deposits and one in withdrawals, daily balance table
{
  const dep = [['11/01', 'Payroll ACME CORP PPD', 2500], ['11/09', 'Remote Online Deposit 1', 700], ['11/10', 'Deposited Item Returned Remote Online Deposit', -50]];
  const wd = [['11/03', 'Comcast 8001234567 Web Pmt', -89.99], ['11/05', 'Verizon Wireless Payments PPD', -120.40], ['11/07', 'Return Duke Energy Bill Pay', 45.00], ['11/15', 'Duke Energy Bill Pay PPD', -45.00], ['11/20', 'Geico Insurance PPD', -98.10]];
  const chk = [['1041', '11/08', -400], ['1042', '11/16', -75]];
  const fee = [['11/30', 'Monthly Service Fee', -12]];
  const exp = [...dep, ...wd].map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]).concat(chk.map(([, d, a]) => ['2026-' + d.replace('/', '-'), a]), fee.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]));
  const end = 2000 + exp.reduce((a, x) => a + x[1], 0);
  const cols = [{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  add({ name: 'us-sections-reversals-dailybal', kind: 'bank', exp, html: `<h1>Granite Bank</h1><p>Total Checking</p><p>November 1, 2026 through November 30, 2026</p>
  <div class="box"><p>CHECKING SUMMARY</p><p>Beginning Balance $2,000.00</p><p>Deposits and Additions 3,150.00</p><p>Electronic Withdrawals -308.49</p><p>Checks Paid -475.00</p><p>Fees -12.00</p><p>Ending Balance $${f(end)}</p></div>
  <h2>DEPOSITS AND ADDITIONS</h2>${tbl(cols, dep.map(([d, desc, a]) => [d, desc, f(a, '$')]))}<p>Total Deposits and Additions $3,150.00</p>
  <h2>ELECTRONIC WITHDRAWALS</h2>${tbl(cols, wd.map(([d, desc, a]) => [d, desc, f(-a, '$')]))}<p>Total Electronic Withdrawals $308.49</p>
  <h2>CHECKS PAID</h2>${tbl([{ h: 'Check No.', w: '12%' }, { h: 'Date Paid', w: '12%' }, { h: 'Amount', r: 1 }], chk.map(([n, d, a]) => [n, d, f(-a, '$')]))}<p>Total Checks Paid $475.00</p>
  <h2>FEES</h2>${tbl(cols, fee.map(([d, desc, a]) => [d, desc, f(-a, '$')]))}<p>Total Fees $12.00</p>
  <h2>DAILY ENDING BALANCE</h2>${tbl([{ h: 'Date' }, { h: 'Amount', r: 1 }, { h: 'Date' }, { h: 'Amount', r: 1 }], [['11/01', '$4,500.00', '11/10', '$4,894.61'], ['11/03', '$4,410.01', '11/15', '$4,374.61'], ['11/05', '$4,289.61', '11/30', `$${f(end)}`]])}` });
}
// ---------------------------------------------------------------- 15. Mixed transfer section and an unnamed all-"Transfer to" section
{
  const dep = [['11/01', 'Direct Dep ACME PAYROLL', 1600], ['11/15', 'Direct Dep ACME PAYROLL', 1600]];
  const wd = [['11/04', 'Debit Card Purchase SAFEWAY #1123', -76.43], ['11/18', 'ATM Withdrawal 4410 MAIN ST', -100]];
  const tr = [['11/06', 'Online Transfer to Savings xxxx4321', -500], ['11/20', 'Online Transfer from Savings xxxx4321', 250], ['11/25', 'Transfer to Brokerage xxxx9988', -300]];
  const tr2 = [['11/27', 'Transfer to Loan xxxx7766 Auto', -350], ['11/28', 'Transfer to Savings xxxx4321', -50]];
  const exp = [...dep, ...wd, ...tr, ...tr2].map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]);
  const end = 1000 + exp.reduce((a, x) => a + x[1], 0);
  const cols = [{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  const T = l => l.map(([d, desc, a]) => [d, desc, f(Math.abs(a))]);
  add({ name: 'us-mixed-and-unnamed-transfers', kind: 'bank', exp, html: `<h1>Cedar Valley Credit Union</h1><p>Share Draft Checking</p><p>Statement Period 11/01/2026 - 11/30/2026</p>
  <p>Beginning Balance $1,000.00</p><p>Ending Balance $${f(end)}</p>
  <h2>Deposits</h2>${tbl(cols, T(dep))}<h2>Withdrawals</h2>${tbl(cols, T(wd))}<h2>Transfers</h2>${tbl(cols, T(tr))}<h2>Account Activity</h2>${tbl(cols, T(tr2))}` });
}
// ---------------------------------------------------------------- 16. Wells-style: one written-out date, ending daily balance, wrapped descriptions, check number column
{
  const r = [['11/3', '', 'Purchase authorized on 11/01 Safeway #1234<br>Portland OR S386305611 Card 1234', -64.12], ['11/3', '', 'Online Transfer From Way2Save Savings xxxxxx4455<br>Ref #Ib0Xyz1234', 500],
    ['11/7', '', 'ACME Corp Payroll 111526 4410 Smith J', 2480], ['11/7', '1043', 'Check', -1200], ['11/14', '', 'Recurring Payment authorized on 11/13 Netflix.com<br>Netflix.com CA S306318437 Card 1234', -15.49],
    ['11/21', '', 'Comcast Cable Comm 8774522 Smith J', -120], ['11/28', '', 'Monthly Service Fee', -10], ['11/28', '', 'Zelle to Smith J on 11/28 Ref #Rp0Abc<br>Rent Share', -297.74]];
  let bal = 1523.40; const rows = []; r.forEach(([d, n, desc, a], i) => { bal = Math.round((bal + a) * 100) / 100; const last = !r[i + 1] || r[i + 1][0] !== d; rows.push([d, n, desc, a > 0 ? f(a) : '', a < 0 ? f(-a) : '', last ? f(bal) : '']); });
  rows.push(['', '', 'Ending balance on 11/30', '', '', f(bal)]); rows.push(['', '', 'Totals', '$2,980.00', '$1,707.35', '']);
  add({ name: 'wells-style-written-date', kind: 'bank', exp: r.map(([d, , , a]) => ['2026-11-' + d.split('/')[1].padStart(2, '0'), a]), html: `<h1>Everyday Checking</h1><p>November 30, 2026 Page 1 of 1</p><p>Account number: 1234567890</p>
  <div class="box"><p>Activity summary</p><p>Beginning balance on 11/1 $1,523.40</p><p>Deposits/Additions 2,980.00</p><p>Withdrawals/Subtractions - 1,707.35</p><p>Ending balance on 11/30 $${f(bal)}</p></div>
  <h2>Transaction history</h2>${tbl([{ h: 'Date', w: '7%' }, { h: 'Check<br>Number', w: '8%' }, { h: 'Description', w: '47%' }, { h: 'Deposits/<br>Additions', r: 1 }, { h: 'Withdrawals/<br>Subtractions', r: 1 }, { h: 'Ending daily<br>balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 17. Australian: CR balances, carried / brought forward across pages
{
  const p1 = [['03 Nov', 'Direct Credit 123456 EMPLOYER PTY LTD', 3200], ['04 Nov', 'Wdl ATM CBA ATM SYDNEY', -200], ['06 Nov', 'Transfer to xx1234 NetBank Rent', -1850], ['10 Nov', 'WOOLWORTHS 1234 SYDNEY AU Card xx9876', -132.55]];
  const p2 = [['15 Nov', 'Direct Debit 445566 TELSTRA', -89], ['20 Nov', 'Credit Interest', 0.42], ['28 Nov', 'Transfer from xx5555 Savings', 400]];
  let bal = 2100; const mk = l => l.map(([d, desc, a]) => { bal = Math.round((bal + a) * 100) / 100; return [d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', '$' + f(bal) + ' CR']; });
  const cols = [{ h: 'Date', w: '10%' }, { h: 'Transaction', w: '50%' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }];
  const r1 = mk(p1); const cf = bal; const r2 = mk(p2);
  add({ name: 'au-cr-balances-cf-bf', kind: 'bank', exp: [...p1, ...p2].map(([d, , a]) => ['2026-11-' + d.slice(0, 2), a]), html: `<div class="pb"><h1>Wattle Bank</h1><p>Smart Everyday Account</p><p>BSB 062-000 Account Number 1234 5678</p><p>Statement Period 1 Nov 2026 - 30 Nov 2026</p>
  ${tbl(cols, [['01 Nov', 'OPENING BALANCE', '', '', '$2,100.00 CR'], ...r1, ['', 'Balance carried forward', '', '', '$' + f(cf) + ' CR']])}</div>
  <p>Wattle Bank Statement continued</p>${tbl(cols, [['', 'Balance brought forward', '', '', '$' + f(cf) + ' CR'], ...r2, ['30 Nov', 'CLOSING BALANCE', '', '', '$' + f(bal) + ' CR']])}` });
}
// ---------------------------------------------------------------- 18. Indian bank: dd/mm/yy, lakh grouping, wrapped narrations, value date, ref column
{
  const r = [['02/11/26', 'UPI-RAMESH KUMAR-ramesh@okicici-ICIC0001234-<br>612345678901-PAYMENT', '0000612345678901', -2500], ['05/11/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-<br>SALARY NOV 2026', 'N309262345678901', 115000],
    ['09/11/26', 'POS 412345XXXXXX1234 AMAZON PAY IN', '0000412345678901', -3499], ['15/11/26', 'ACH D- BAJAJ FINANCE LTD-EMI 4410', '0000000012345', -12450], ['22/11/26', 'IMPS-612398765432-SURESH-SBIN0004321-<br>RENT NOV', '0000612398765432', -25000], ['28/11/26', 'INTEREST PAID TILL 27-NOV-2026', '', 312]];
  let bal = 125430.50; const rows = r.map(([d, n, ref, a]) => { bal = Math.round((bal + a) * 100) / 100; return [d, n, ref, d, a < 0 ? fin(-a) : '', a > 0 ? fin(a) : '', fin(bal)]; });
  add({ name: 'in-bank-lakh-wrapped', kind: 'bank', exp: r.map(([d, , , a]) => ['2026-11-' + d.slice(0, 2), a]), html: `<h1>Ganga Bank Ltd</h1><p>Statement of account</p><p>From : 01/11/2026 To : 30/11/2026</p><p>IFSC : GNGA0001234 Account No : 50100123456789</p><p>Opening Balance 1,25,430.50</p><p>Closing Balance ${fin(bal)}</p>
  ${tbl([{ h: 'Date', w: '8%' }, { h: 'Narration', w: '38%' }, { h: 'Chq./Ref.No.', w: '14%' }, { h: 'Value Dt', w: '8%' }, { h: 'Withdrawal Amt.', r: 1 }, { h: 'Deposit Amt.', r: 1 }, { h: 'Closing Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 19. US checking over two pages: carried/brought forward, page 2 narrower with no heading
{
  const p1 = [['11/02', 'POS PURCHASE TRADER JOES #552', -54.20], ['11/03', 'DIRECT DEPOSIT ACME PAYROLL', 1900], ['11/05', 'CHECK 2201', -300], ['11/08', 'ATM WITHDRAWAL 1180 ELM ST', -60]];
  const p2 = [['11/12', 'ONLINE PMT CITI CARD 4410', -450], ['11/18', 'VENMO CASHOUT', 120], ['11/22', 'PG&E UTILITY PAYMENT', -132.47], ['11/30', 'SERVICE FEE', -5]];
  let bal = 850; const mk = l => l.map(([d, desc, a]) => { bal = Math.round((bal + a) * 100) / 100; return [d, desc, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', f(bal)]; });
  const cols = [{ h: 'Date', w: '9%' }, { h: 'Description', w: '51%' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }];
  const r1 = mk(p1); const cf = bal; const r2 = mk(p2);
  add({ name: 'us-2page-narrow-bf', kind: 'bank', exp: [...p1, ...p2].map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<div class="pb"><h1>Pine Valley Bank</h1><p>Basic Checking</p><p>Statement Period: 11/01/2026 - 11/30/2026</p><p>Beginning Balance $850.00</p><p>Ending Balance $${f(bal)}</p>
  ${tbl(cols, [...r1, ['', 'Balance carried forward', '', '', f(cf)]])}</div>
  <div style="width:70%">${tbl(cols, [['', 'Balance brought forward', '', '', f(cf)], ...r2], { head: false })}</div>` });
}
// ---------------------------------------------------------------- 20. UK credit card: CR payments and refunds, rates box with estimated interest
{
  const r = [['02 Nov', 'PAYMENT RECEIVED - THANK YOU', 512.30, 1], ['04 Nov', 'TESCO STORES 3321', 45.10], ['08 Nov', 'AMAZON.CO.UK*MK1234', 23.99], ['11 Nov', 'TFL TRAVEL CH', 8.40], ['15 Nov', 'NON-STERLING TRANSACTION FEE', 0.82], ['19 Nov', 'AMAZON.CO.UK REFUND', 23.99, 1], ['24 Nov', 'BOOKING.COM HOTEL', 194.59]];
  add({ name: 'uk-card-cr-rates-box', kind: 'card', exp: r.map(([d, , a, cr]) => ['2026-11-' + d.slice(0, 2), cr ? a : -a]), html: `<h1>Thistle Card</h1><p>Statement date 28 November 2026</p><p>Statement period 29 October 2026 to 28 November 2026</p>
  <div class="box"><p>Previous balance £512.30</p><p>New balance £248.91</p><p>Minimum payment £25.00</p><p>Payment due 22 December 2026</p><p>Credit limit £3,000.00</p></div>
  ${tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount (£)', r: 1 }], r.map(([d, desc, a, cr]) => [d, desc, f(a) + (cr ? ' CR' : '')]))}
  <div class="box"><p>Your interest rates</p><p>Purchases 24.94% p.a. (variable)</p><p>Cash 29.94% p.a. (variable)</p><p>Balance transfers 24.94% p.a. (variable)</p><p>Estimated interest next month £3.10</p></div>` });
}
// ---------------------------------------------------------------- 21. Card printed in sections with every amount positive (payments, purchases, balance transfers, fees, interest)
{
  const S = [['Payments and Credits', [['11/06', 'PAYMENT THANK YOU', 900], ['11/14', 'CREDIT ADJUSTMENT', 20]], 1], ['Purchases', [['11/02', 'COSTCO WHSE #0441', 210.33], ['11/09', 'THE HOME DEPOT #6612', 87.20]], -1],
    ['Balance Transfers', [['11/03', 'BALANCE TRANSFER', 1500]], -1], ['Fees', [['11/03', 'BALANCE TRANSFER FEE', 45]], -1], ['Interest Charged', [['11/30', 'INTEREST CHARGE ON PURCHASES', 6.71]], -1]];
  const exp = S.flatMap(([, l, s]) => l.map(([d, , a]) => ['2026-' + d.replace('/', '-'), s * a]));
  const cols = [{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  add({ name: 'card-sections-all-positive', kind: 'card', exp, html: `<h1>Summit Card</h1><p>Statement Closing Date 11/30/2026</p>
  <div class="box"><p>Previous Balance $900.00</p><p>New Balance $1,829.24</p><p>Minimum Payment Due $40.00</p><p>Payment Due Date 12/24/2026</p></div>
  ${S.map(([t, l]) => `<h2>${t}</h2>${tbl(cols, l.map(([d, desc, a]) => [d, desc, f(a)]))}`).join('')}` });
}
// ---------------------------------------------------------------- 22. Mortgage with principal / interest / escrow columns (documented limit: must not be silent)
{
  add({ name: 'mortgage-pi-escrow', kind: 'loan', exp: [['2026-11-01', 1850]], html: `<h1>Keystone Mortgage</h1><p>Mortgage Statement</p><p>Statement Date 11/16/2026</p><p>Outstanding Principal $212,340.11</p>
  <h2>Transaction Activity (10/16/2026 to 11/15/2026)</h2>${tbl([{ h: 'Date' }, { h: 'Description' }, { h: 'Total', r: 1 }, { h: 'Principal', r: 1 }, { h: 'Interest', r: 1 }, { h: 'Escrow', r: 1 }], [['11/01', 'Payment', '$1,850.00', '$402.15', '$1,047.85', '$400.00']])}` });
}
// ---------------------------------------------------------------- 23. Personal loan, one signed column in the lender's view, no running balance, "Due Date" only
{
  const r = [['11/15', 'PAYMENT - THANK YOU', 350.00], ['11/15', 'INTEREST', -62.40]];
  add({ name: 'personal-loan-lender-view', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Fairway Lending</h1><p>Personal Loan Statement</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  <div class="box"><p>Previous principal balance $8,200.00</p><p>New principal balance $7,912.40</p><p>Amount Due $350.00</p><p>Due Date 12/15/2026</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }], r.map(([d, desc, a]) => [d, desc, f(-a)]))}` });
}
// ---------------------------------------------------------------- 24. HELOC, one signed column (advances +), no running balance, card-like payment box
{
  const r = [['11/03', 'ADVANCE - ONLINE TRANSFER', -5000], ['11/15', 'PAYMENT THANK YOU', 412.33], ['11/30', 'INTEREST CHARGE', -113.48]];
  add({ name: 'heloc-signed-paymentbox', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Lakeside Bank</h1><p>Home Equity Line of Credit</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  <div class="box"><p>Previous Balance $42,500.00</p><p>New Balance $47,201.15</p><p>Minimum Payment Due $412.33</p><p>Payment Due Date 12/25/2026</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }], r.map(([d, desc, a]) => [d, desc, f(-a)]))}` });
}
// ---------------------------------------------------------------- 25/26. Line of credit with one signed column and a running balance: borrower view, then lender view
for (const view of ['borrower', 'lender']) {
  const r = [['11/02', 'ADVANCE TO CHECKING', -800], ['11/10', 'PAYMENT RECEIVED', 500], ['11/30', 'INTEREST CHARGE', -32.10]];
  let bal = 3200; const rows = r.map(([d, desc, a]) => { bal = Math.round((bal - a) * 100) / 100; return [d, desc, f(view === 'borrower' ? a : -a), f(bal)]; });
  add({ name: 'loc-signed-running-' + view, kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Bayview Bank</h1><p>Personal Line of Credit Statement</p><p>Statement period 11/01/2026 to 11/30/2026</p>
  <p>Previous Balance $3,200.00</p><p>New Balance $3,532.10</p>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '56%' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 27. UK card: FX detail line under a row, undated non-sterling fee row with a percentage
{
  const rows = [['02 Nov', 'PAYMENT RECEIVED - THANK YOU', '300.00 CR'], ['05 Nov', 'AMAZON.COM AMZN.COM/BILL<br>20.00 USD @ 1.2407', '16.12'], ['', 'Non-sterling transaction fee 2.99%', '0.48'], ['09 Nov', 'SAINSBURYS S/MKT 0441', '38.20'], ['14 Nov', 'PRET A MANGER 2231', '6.45']];
  add({ name: 'uk-card-fx-lines-fee-pct', kind: 'card', exp: [['2026-11-02', 300], ['2026-11-05', -16.12], ['2026-11-05', -0.48], ['2026-11-09', -38.20], ['2026-11-14', -6.45]], html: `<h1>Thistle Card</h1><p>Statement period 29 October 2026 to 28 November 2026</p>
  <div class="box"><p>Previous balance £300.00</p><p>New balance £61.25</p><p>Minimum payment £25.00</p><p>Payment due 22 December 2026</p></div>
  ${tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '64%' }, { h: 'Amount (£)', r: 1 }], rows)}` });
}
// ---------------------------------------------------------------- 28. Corporate card whose per-cardholder subtotal line has no "Total" word
{
  const jane = [['11/02', 'UNITED AIRLINES 0162345', 612.40], ['11/03', 'MARRIOTT HOTELS DENVER', 389.22]];
  const john = [['11/05', 'HERTZ RENT A CAR', 245.90], ['11/06', 'CHEVRON 0098', 52.31]];
  const s = l => l.reduce((a, x) => a + x[2], 0);
  const cols = [{ h: 'Trans Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  add({ name: 'corporate-card-subtotal-no-total-word', kind: 'card', exp: [['2026-11-08', 2000], ...jane, ...john].map(([d, x, a]) => d.length > 5 ? [d, x] : ['2026-' + d.replace('/', '-'), -a]), html: `<h1>Contoso Corporate Card</h1><p>Statement Closing Date 11/30/2026</p>
  <div class="box"><p>Previous Balance $2,000.00</p><p>New Balance $${f(s(jane) + s(john))}</p><p>Payment Due Date 12/15/2026</p><p>Credit Limit $25,000.00</p></div>
  ${tbl(cols, [['11/08', 'PAYMENT RECEIVED - THANK YOU', '-2,000.00'], ['', '<b>JANE DOE - Account ending 1234</b>', ''], ...jane.map(([d, x, a]) => [d, x, f(a)]), ['', 'JANE DOE', f(s(jane))], ['', '<b>JOHN ROE - Account ending 5678</b>', ''], ...john.map(([d, x, a]) => [d, x, f(a)]), ['', 'JOHN ROE', f(s(john))]])}` });
}
// ---------------------------------------------------------------- 29. Amex-like: signed sections, card-ending subsections, two-line merchant rows, totals
{
  const pay = [['11/04/26', 'PAYMENT RECEIVED - THANK YOU', -1500.00]];
  const ch = [['11/02/26', 'BLUE BOTTLE COFFEE<br>OAKLAND CA', 8.75], ['11/06/26', 'AMTRAK .COM<br>WASHINGTON DC', 142.00], ['11/13/26', 'APPLE.COM/BILL<br>866-712-7753 CA', 2.99]];
  const fee = [['11/20/26', 'LATE FEE', 39.00]];
  const add2 = [...pay, ...ch, ...fee]; const exp = add2.map(([d, , a]) => ['2026-' + d.slice(0, 5).replace('/', '-'), -a]);
  const nb = 1500 + add2.reduce((a, x) => a + x[2], 0);
  const cols = [{ h: 'Date', w: '11%' }, { h: 'Description', w: '65%' }, { h: 'Amount', r: 1 }];
  add({ name: 'amex-like-signed-sections', kind: 'card', exp, html: `<h1>Bluebird Card from Atlas Express</h1><p>Closing Date 11/28/26</p>
  <div class="box"><p>Previous Balance $1,500.00</p><p>Payments/Credits -$1,500.00</p><p>New Charges +$153.74</p><p>Fees +$39.00</p><p>New Balance $${f(nb)}</p><p>Minimum Payment Due $40.00</p><p>Payment Due Date 12/23/26</p></div>
  <h2>Payments and Credits</h2>${tbl(cols, pay.map(([d, x, a]) => [d, x, f(a, '$')]))}<p>Total Payments and Credits -$1,500.00</p>
  <h2>New Charges</h2><p>A CARDMEMBER Card Ending 1-21005</p>${tbl(cols, ch.map(([d, x, a]) => [d, x, f(a, '$')]))}<p>Total New Charges $153.74</p>
  <h2>Fees</h2>${tbl(cols, fee.map(([d, x, a]) => [d, x, f(a, '$')]))}<p>Total Fees for this Period $39.00</p>` });
}
// ---------------------------------------------------------------- 30. US checking, newest first, Debit / Credit / Balance
{
  const r = [['11/02/2026', 'ZELLE FROM DOE JANE', 75], ['11/05/2026', 'DEBIT CARD PURCHASE CVS/PHARMACY #0441', -23.18], ['11/09/2026', 'ACH CREDIT ACME PAYROLL', 1450], ['11/16/2026', 'ACH DEBIT CAPITAL ONE CRCARDPMT', -600], ['11/23/2026', 'CHECK #1105', -85]];
  let bal = 640.12; const rows = r.map(([d, x, a]) => { bal = Math.round((bal + a) * 100) / 100; return [d, x, a < 0 ? f(-a) : '', a > 0 ? f(a) : '', f(bal)]; });
  add({ name: 'us-newest-first-dc-bal', kind: 'bank', exp: r.map(([d, , a]) => [d.slice(6) + '-' + d.slice(0, 5).replace('/', '-'), a]).reverse(), html: `<h1>Harborline Bank</h1><p>360 Checking</p><p>Statement period Nov 1, 2026 - Nov 30, 2026</p><p>Opening Balance $640.12</p><p>Closing Balance $${f(bal)}</p>
  ${tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '48%' }, { h: 'Debit', r: 1 }, { h: 'Credit', r: 1 }, { h: 'Balance', r: 1 }], rows.reverse())}` });
}
// ---------------------------------------------------------------- 31. Canadian card: trans/post dates "NOV 03", min-payment wording, rates box
{
  const r = [['NOV 02', 'NOV 03', 'PAYMENT - THANK YOU / PAIEMENT - MERCI', -900], ['NOV 05', 'NOV 06', 'TIM HORTONS #2231 TORONTO ON', 4.85], ['NOV 12', 'NOV 13', 'AMAZON.CA AMAZON.CA ON', 63.27], ['NOV 18', 'NOV 19', 'FOREIGN CURRENCY 25.00 USD @1.3880<br>NETFLIX.COM LOS GATOS CA', 34.70]];
  add({ name: 'ca-card-trans-post', kind: 'card', exp: r.map(([d, , , a]) => ['2026-11-' + d.slice(4), -a]), html: `<h1>Maple Shore Visa Infinite</h1><p>Statement date November 28, 2026</p><p>Statement period Oct 29, 2026 to Nov 28, 2026</p>
  <div class="box"><p>Previous balance $900.00</p><p>New balance $102.82</p><p>Minimum payment $10.00</p><p>Payment due date December 21, 2026</p><p>Credit limit $12,000.00</p></div>
  ${tbl([{ h: 'Trans date', w: '9%' }, { h: 'Post date', w: '9%' }, { h: 'Description', w: '60%' }, { h: 'Amount ($)', r: 1 }], r.map(([a, b, x, v]) => [a, b, x, f(v)]))}
  <div class="box"><p>Your interest rates</p><p>Purchases 20.99%</p><p>Cash advances 22.99%</p><p>If you make only the minimum payment every month, you will pay off the entire balance in approximately 1 year and 2 months.</p></div>` });
}
// ---------------------------------------------------------------- 32. Indian credit card: Cr-marked payments, Total Dues, lakh amounts
{
  const r = [['03/11/2026', 'SWIGGY BANGALORE', 486.00], ['08/11/2026', 'AMAZON PAY INDIA PRIVATE L', 12999.00], ['15/11/2026', 'PAYMENT RECEIVED - NEFT', 25000.00, 'Cr'], ['21/11/2026', 'IRCTC WEB BOOKING', 2310.50], ['25/11/2026', 'CASHBACK CREDIT', 150.00, 'Cr']];
  const due = 25000 + r.reduce((a, x) => a + (x[3] ? -x[2] : x[2]), 0);
  add({ name: 'in-card-cr-total-dues', kind: 'card', exp: r.map(([d, , a, cr]) => ['2026-11-' + d.slice(0, 2), cr ? a : -a]), html: `<h1>Ganga Bank Credit Card Statement</h1><p>Statement Period : 01/11/2026 To 30/11/2026</p>
  <div class="box"><p>Previous Statement Dues 25,000.00</p><p>Total Dues ${fin(due)}</p><p>Minimum Amount Due 1,348.00</p><p>Payment Due Date 20/12/2026</p><p>Credit Limit 2,00,000.00</p></div>
  ${tbl([{ h: 'Date', w: '12%' }, { h: 'Transaction Details', w: '64%' }, { h: 'Amount (in Rs.)', r: 1 }], r.map(([d, x, a, cr]) => [d, x, fin(a) + (cr ? ' Cr' : '')]))}
  <div class="box"><p>Reward Points Summary</p><p>Opening Balance 1,240 Earned 312 Redeemed 0 Closing Balance 1,552</p></div>` });
}
// ---------------------------------------------------------------- 33. Australian credit card: opening/closing balance lines, negative payments, foreign txn fee row
{
  const r = [['03 Nov', 'WOOLWORTHS 3321 BONDI', 86.40], ['07 Nov', 'PAYMENT - THANK YOU', -1200.00], ['12 Nov', 'AMAZON MARKETPLACE AU', 45.99], ['18 Nov', 'SPOTIFY P1A2B3 STOCKHOLM', 13.99], ['18 Nov', 'INTERNATIONAL TRANSACTION FEE', 0.42]];
  const close = 1200 + r.reduce((a, x) => a + x[2], 0);
  add({ name: 'au-card-open-close', kind: 'card', exp: r.map(([d, , a]) => ['2026-11-' + d.slice(0, 2), -a]), html: `<h1>Wattle Bank Low Rate Mastercard</h1><p>Statement period 1 Nov 2026 to 30 Nov 2026</p>
  <div class="box"><p>Opening balance $1,200.00</p><p>Closing balance $${f(close)}</p><p>Minimum payment due $25.00</p><p>Due date 21 Dec 2026</p><p>Credit limit $6,000.00</p></div>
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Transaction details', w: '66%' }, { h: 'Amount', r: 1 }], r.map(([d, x, a]) => [d, x, f(a)]))}` });
}
// ---------------------------------------------------------------- 34. US sections statement with a daily balance summary that has no heading row
{
  const dep = [['11/03', 'Mobile Deposit', 400], ['11/17', 'Payroll ACME', 1250]];
  const wd = [['11/06', 'Card Purchase TARGET', -61.20], ['11/21', 'Online Bill Pay XFINITY', -95.00]];
  const exp = [...dep, ...wd].map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]);
  const cols = [{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }];
  add({ name: 'us-sections-dailybal-noheading', kind: 'bank', exp, html: `<h1>Prairie State Bank</h1><p>Classic Checking</p><p>Statement Period 11/01/2026 through 11/30/2026</p><p>Beginning Balance $500.00</p><p>Ending Balance $1,993.80</p>
  <h2>Deposits and Other Credits</h2>${tbl(cols, dep.map(([d, x, a]) => [d, x, f(a)]))}<h2>Withdrawals and Other Debits</h2>${tbl(cols, wd.map(([d, x, a]) => [d, x, f(-a)]))}
  <h2>Daily Balance Summary</h2>${tbl([{ h: '' }, { h: '', r: 1 }, { h: '' }, { h: '', r: 1 }], [['11/03', '900.00', '11/17', '2,088.80'], ['11/06', '838.80', '11/21', '1,993.80']], { head: false })}` });
}
// ---------------------------------------------------------------- 35/36. Same loans with the summary printed as label | amount cells (as most real PDFs do)
{
  const kv = l => tbl([{ h: '', w: '40%' }, { h: '', r: 1, w: '20%' }, { h: '' }], l.map(([k, v]) => [k, v, '']), { head: false });
  const r = [['11/15', 'PAYMENT - THANK YOU', 350.00], ['11/15', 'INTEREST', -62.40]];
  add({ name: 'personal-loan-lender-view-cells', kind: 'loan', exp: r.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Fairway Lending</h1><p>Personal Loan Statement</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous principal balance', '$8,200.00'], ['New principal balance', '$7,912.40'], ['Amount Due', '$350.00'], ['Due Date', '12/15/2026']])}
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }], r.map(([d, desc, a]) => [d, desc, f(-a)]))}` });
  const h = [['11/03', 'ADVANCE - ONLINE TRANSFER', -5000], ['11/15', 'PAYMENT THANK YOU', 412.33], ['11/30', 'INTEREST CHARGE', -113.48]];
  add({ name: 'heloc-signed-paymentbox-cells', kind: 'loan', exp: h.map(([d, , a]) => ['2026-' + d.replace('/', '-'), a]), html: `<h1>Lakeside Bank</h1><p>Home Equity Line of Credit</p><p>Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$42,500.00'], ['New Balance', '$47,201.15'], ['Minimum Payment Due', '$412.33'], ['Payment Due Date', '12/25/2026']])}
  ${tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '66%' }, { h: 'Amount', r: 1 }], h.map(([d, desc, a]) => [d, desc, f(-a)]))}` });
}
