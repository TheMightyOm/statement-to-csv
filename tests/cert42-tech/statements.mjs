// cert42 synthetic statements. expect = signed amounts in order: bank = money in positive;
// card = charges positive, payments/credits negative; loan = payments positive, advances/interest negative.
import { doc, table, kv, m, r2 } from './lib.mjs';
const S = [];
const sum = a => r2(a.reduce((x, y) => x + y, 0));
const bal = (open, amts) => { let b = open; return amts.map(a => (b = r2(b + a))); };
const hdr = (bank, extra = '') => `<h1>${bank}</h1><div class='muted'>SAMPLE STATEMENT - NOT A REAL BANK - generated test data</div><div class='muted'>Test Customer, 1 Sample Street ${extra}</div>`;

// 1. US checking, Chase-like: amount + balance, daily ending balance 3-pair table, service fee summary, Reg DD box
{
  const rows = [['11/02', 'Payroll Deposit ACME CORP PPD ID 99', 2450.00], ['11/03', 'Installment plan payment AFFIRM INC', -89.00], ['11/05', 'Online Transfer To Sav ...4321 Transfer to savings', -200.00],
    ['11/09', 'Card Purchase 11/08 Cashback Kitchen LLC Austin TX', -42.18], ['11/12', 'Zelle Payment From J Smith', 50.00], ['11/16', 'Interest rate change fee refund', 5.00], ['11/20', 'Card Purchase Rate Cuts Barber', -28.00],
    ['11/24', 'Overdraft Protection Plan Monthly Fee', -12.00], ['11/30', 'Interest Payment', 0.41]];
  const open = 3210.55, b = bal(open, rows.map(r => r[2])), close = b[b.length - 1];
  const html = doc(hdr('Chaseline Bank N.A.') + `<div>November 1, 2026 through November 30, 2026</div><div>Primary Account: 000000123456789</div>
  <h2>CHECKING SUMMARY</h2>${kv([['Beginning Balance', m(open, { cur: '$' })], ['Deposits and Additions', m(sum(rows.filter(r => r[2] > 0).map(r => r[2])), { cur: '$' })], ['Electronic Withdrawals', m(-sum(rows.filter(r => r[2] < 0).map(r => r[2])), { cur: '$' })], ['Ending Balance', m(close, { cur: '$' })]])}
  <h2>TRANSACTION DETAIL</h2>${table([['DATE'], ['DESCRIPTION'], ['AMOUNT', 'n'], ['BALANCE', 'n']], [['', 'Beginning Balance', '', m(open, { cur: '$' })], ...rows.map((r, i) => [r[0], r[1], m(r[2]), m(b[i])]), ['', 'Ending Balance', '', m(close, { cur: '$' })]])}
  <h2>DAILY ENDING BALANCE</h2>${table([['DATE'], ['AMOUNT', 'n'], ['DATE'], ['AMOUNT', 'n'], ['DATE'], ['AMOUNT', 'n']], [['11/02', m(b[0]), '11/03', m(b[1]), '11/05', m(b[2])], ['11/09', m(b[3]), '11/12', m(b[4]), '11/16', m(b[5])], ['11/20', m(b[6]), '11/24', m(b[7]), '11/30', m(b[8])]])}
  <h2>SERVICE CHARGE SUMMARY</h2>${kv([['Monthly Service Fee', '$0.00'], ['Other Service Charges', '$12.00'], ['Total Service Fees', '$12.00']])}
  <h2>OVERDRAFT AND RETURNED ITEM FEES</h2>${table([[''], ['Total for this period', 'n'], ['Total year-to-date', 'n']], [['Total Overdraft Fees', '$0.00', '$35.00'], ['Total Returned Item Fees', '$0.00', '$0.00']])}
  <div class='box small'>Annual Percentage Yield Earned 0.01%. Interest rate 0.01%. Overdraft limit $500.00</div>`);
  S.push({ name: 'us-chk-daily3-feebox', kind: 'bank', html, expect: rows.map(r => r[2]) });
}

// 2. UK current account, 2 pages, date once per day, money out/in/balance, b/f and c/f, interest-rate box with AER/EAR, overdraft limit
{
  const days = [
    ['01 Nov', [['TESCO STORES 2231 CASHBACK', -40.00], ['INTEREST 2.75% AER', 3.12]]],
    ['03 Nov', [['FASTER PAYMENT FROM ACME LTD SALARY', 2100.00], ['TRANSFER TO J SMITH REF RENT', -850.00]]],
    ['06 Nov', [['Installment plan payment KLARNA', -45.99], ['CARD PAYMENT TO RATE MY PLATE', -18.40]]],
    ['10 Nov', [['DIRECT DEBIT THAMES WATER', -38.20]]],
    ['14 Nov', [['TESCO CASHBACK', -20.00], ['CARD PAYMENT TO TFL TRAVEL', -6.80]]],
    ['19 Nov', [['TRANSFER FROM SAVINGS 2.10% PLAN', 300.00]]],
    ['24 Nov', [['STANDING ORDER TO CREDIT UNION PLAN', -50.00], ['CARD PAYMENT TO SAINSBURYS', -64.31]]],
    ['28 Nov', [['INTEREST 2.75% AER', 2.95]]],
  ];
  const flat = days.flatMap(([d, rs]) => rs.map(r => [d, ...r]));
  const open = 1234.56, b = bal(open, flat.map(r => r[2])), close = b[b.length - 1];
  const mkRows = (from, to) => { const out = []; let prev = null; for (let i = from; i < to; i++) { const r = flat[i]; out.push([r[0] === prev ? '' : r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(b[i])]); prev = r[0]; } return out; };
  const H = [['Date'], ['Description'], ['Money out', 'n'], ['Money in', 'n'], ['Balance', 'n']];
  const cut = 7;
  const html = doc(hdr('Northbank plc', 'Sort code 20-00-00 Account 12345678') + `<div>Statement period 1 November 2026 to 30 November 2026</div>
  <h2>Your account summary</h2>${kv([['Start balance', m(open, { cur: '£' })], ['Money in', m(sum(flat.filter(r => r[2] > 0).map(r => r[2])), { cur: '£' })], ['Money out', m(-sum(flat.filter(r => r[2] < 0).map(r => r[2])), { cur: '£' })], ['End balance', m(close, { cur: '£' })]])}
  <h2>Your transactions</h2>${table(H, [['', 'Start balance', '', '', m(open)], ...mkRows(0, cut), ['', 'Balance carried forward', '', '', m(b[cut - 1])]])}
  <div class='pb'></div><div class='muted'>Page 2 of 2</div>${table(H, [['', 'Balance brought forward', '', '', m(b[cut - 1])], ...mkRows(cut, flat.length), ['', 'End balance', '', '', m(close)]])}
  <div class='box small'><b>Your interest rates</b><br>Credit interest 2.75% AER (2.72% gross)<br>Arranged overdraft 39.90% EAR<br>Arranged overdraft limit £1,000.00</div>`);
  S.push({ name: 'uk-current-2page-aer', kind: 'bank', html, expect: flat.map(r => r[2]) });
}

// 3. US card, Chase-like: section headings, APR table with percentage column, minimum payment warning (N years), points box
{
  const pays = [['11/05', 'Payment Thank You-Mobile', -500.00], ['11/18', 'AMAZON MKTPLACE RETURN', -23.99]];
  const purch = [['11/03', 'TESCO CASHBACK BONUS STORE', 15.20], ['11/04', 'WHOLEFDS AUS 10233', 84.12], ['11/09', 'SHELL OIL 5744', 46.00], ['11/12', 'RATE ME PIZZA', 22.50], ['11/20', 'NETFLIX.COM', 15.49], ['11/25', 'DELTA AIR 0062', 412.80]];
  const fees = [['11/25', 'FOREIGN TRANSACTION FEE 3% OF 412.80', 12.38]];
  const intr = [['11/30', 'PURCHASE INTEREST CHARGE', 25.40]];
  const all = [...pays, ...purch, ...fees, ...intr];
  const prev = 1840.22, nb = r2(prev + sum(all.map(r => r[2])));
  const H = [['Date of Transaction'], ['Merchant Name or Transaction Description'], ['$ Amount', 'n']];
  const html = doc(hdr('Chaseline Card Services') + `<div>Opening/Closing Date 11/01/26 - 11/30/26</div>
  <h2>ACCOUNT SUMMARY</h2>${kv([['Previous Balance', m(prev, { cur: '$' })], ['Payment, Credits', m(sum(pays.map(r => r[2])), { cur: '$' })], ['Purchases', '+' + m(sum(purch.map(r => r[2])), { cur: '$' })], ['Fees Charged', '+' + m(12.38, { cur: '$' })], ['Interest Charged', '+$25.40'], ['New Balance', m(nb, { cur: '$' })], ['Credit Limit', '$8,000.00'], ['Available Credit', m(8000 - nb, { cur: '$' })]])}
  ${kv([['Payment Due Date', '12/25/26'], ['Minimum Payment Due', '$40.00']])}
  <div class='box small'><b>Minimum Payment Warning:</b> If you make only the minimum payment each period, you will pay more in interest and it will take you longer to pay off your balance.
  ${table([['If you make no additional charges using this card and each month you pay...'], ['You will pay off the balance shown on this statement in about...'], ['And you will end up paying an estimated total of...', 'n']], [['Only the minimum payment', '9 years', '$4,210'], ['$75', '3 years', '$2,690 (Savings=$1,520)']])}</div>
  <h2>ACCOUNT ACTIVITY</h2>${table(H, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pays.map(r => [r[0], r[1], m(r[2])]), ['', '<b>PURCHASE</b>', ''], ...purch.map(r => [r[0], r[1], m(r[2])]), ['', '<b>FEES CHARGED</b>', ''], ...fees.map(r => [r[0], r[1], m(r[2])]), ['', 'TOTAL FEES FOR THIS PERIOD', '$12.38'], ['', '<b>INTEREST CHARGED</b>', ''], ...intr.map(r => [r[0], r[1], m(r[2])]), ['', 'TOTAL INTEREST FOR THIS PERIOD', '$25.40']])}
  <h2>INTEREST CHARGES</h2>${table([['Balance Type'], ['Annual Percentage Rate (APR)', 'n'], ['Balance Subject To Interest Rate', 'n'], ['Interest Charges', 'n']], [['Purchases', '24.99%(v)(d)', '$1,234.56', '$25.40'], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -'], ['Balance Transfers', '24.99%(v)(d)', '- 0 -', '- 0 -']])}
  <h2>ULTIMATE REWARDS SUMMARY</h2>${kv([['Previous points balance', '1,234'], ['+ 1 Point per $1 earned on all purchases', '596'], ['Total points available for redemption', '1,830']])}`);
  S.push({ name: 'us-card-apr-minpay-points', kind: 'card', html, expect: all.map(r => r[2]) });
}

// 4. Amex-like card with Plan It rows, autopay credit, Your Plans box below
{
  const rows = [['11/02/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -650.00], ['11/03/26', 'BEST BUY 00012 PLAN IT INSTALLMENT PLAN PAYMENT 1 OF 12', 83.33], ['11/03/26', 'PLAN IT FEE', 1.73], ['11/07/26', 'UBER TRIP HELP.UBER.COM', 18.42],
    ['11/14/26', 'STARBUCKS CASHBACK OFFER CREDIT', -5.00], ['11/21/26', 'APPLE.COM/BILL', 9.99], ['11/27/26', 'HILTON HOTELS RATE 2.00% FEE INCL', 312.45]];
  const prev = 1220.18, nb = r2(prev + sum(rows.map(r => r[2])));
  const html = doc(hdr('American Sample Card') + `<div>Closing Date 11/30/26  Account Ending 1-01003</div>
  ${kv([['Previous Balance', m(prev, { cur: '$' })], ['Payments/Credits', m(-655, { cur: '$' })], ['New Charges', '+' + m(sum(rows.filter(r => r[2] > 0).map(r => r[2])), { cur: '$' })], ['New Balance', m(nb, { cur: '$' })], ['Minimum Payment Due', '$95.00'], ['Payment Due Date', '12/25/26']])}
  <h2>Detail</h2>${table([['Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}
  <h2>Your Plans</h2>${table([['Plan'], ['Plan Start Date'], ['Original Amount', 'n'], ['Plan Balance', 'n'], ['Monthly Payment', 'n']], [['PLAN 1 BEST BUY', '11/03/26', '$999.96', '$916.63', '$83.33']])}
  <div class='box small'>Pay Over Time APR 21.24% (v). Cash Advance APR 29.99% (v).</div>`);
  S.push({ name: 'amex-planit-yourplans', kind: 'card', html, expect: rows.map(r => r[2]) });
}

// 5. BoA/Wells sections, positive amounts, one deposit correction printed negative
{
  const dep = [['11/02/26', 'PAYROLL ACME CORP DES:DIR DEP', 1800.00], ['11/09/26', 'Mobile deposit', 250.00], ['11/10/26', 'Deposit correction', -25.00], ['11/16/26', 'Zelle Transfer from K LEE', 75.00]];
  const wd = [['11/03/26', 'CHECKCARD 1102 RATE SHOP', 60.10], ['11/05/26', 'Online Banking transfer to SAV 9911', 300.00], ['11/12/26', 'Installment plan payment PAYPAL', 41.67], ['11/20/26', 'CITY UTILITIES', 133.21]];
  const open = 2400.00, close = r2(open + sum(dep.map(r => r[2])) - sum(wd.map(r => r[2])));
  const html = doc(hdr('Bank of Sample') + `<div>for November 1, 2026 to November 30, 2026</div><div>Your Adv Plus Banking</div>
  ${kv([['Beginning balance on November 1, 2026', m(open, { cur: '$' })], ['Deposits and other additions', m(sum(dep.map(r => r[2])))], ['Withdrawals and other subtractions', '-' + m(sum(wd.map(r => r[2])))], ['Ending balance on November 30, 2026', m(close, { cur: '$' })]])}
  <h2>Deposits and other additions</h2>${table([['Date'], ['Description'], ['Amount', 'n']], [...dep.map(r => [r[0], r[1], m(r[2])]), ['', '<b>Total deposits and other additions</b>', '<b>' + m(sum(dep.map(r => r[2])), { cur: '$' }) + '</b>']])}
  <h2>Withdrawals and other subtractions</h2>${table([['Date'], ['Description'], ['Amount', 'n']], [...wd.map(r => [r[0], r[1], m(r[2])]), ['', '<b>Total withdrawals and other subtractions</b>', '<b>' + m(sum(wd.map(r => r[2])), { cur: '$' }) + '</b>']])}`);
  S.push({ name: 'sections-deposit-correction', kind: 'bank', html, expect: [...dep.map(r => r[2]), ...wd.map(r => -r[2])] });
}

// 6. Sections, positive amounts, one reversal printed negative in the withdrawals section
{
  const dep = [['11/02/26', 'PAYROLL ACME CORP', 1800.00], ['11/16/26', 'Mobile deposit', 90.00]];
  const wd = [['11/03/26', 'CHECKCARD 1102 TARGET', 60.10], ['11/06/26', 'OVERDRAFT ITEM FEE', 35.00], ['11/07/26', 'OVERDRAFT ITEM FEE REVERSAL', -35.00], ['11/12/26', 'CITY UTILITIES', 133.21], ['11/22/26', 'ATM WITHDRAWAL 22 MAIN ST', 100.00]];
  const open = 500.00, close = r2(open + sum(dep.map(r => r[2])) - sum(wd.map(r => r[2])));
  const html = doc(hdr('Bank of Sample') + `<div>for November 1, 2026 to November 30, 2026</div>
  ${kv([['Beginning balance on November 1, 2026', m(open, { cur: '$' })], ['Ending balance on November 30, 2026', m(close, { cur: '$' })]])}
  <h2>Deposits and other additions</h2>${table([['Date'], ['Description'], ['Amount', 'n']], [...dep.map(r => [r[0], r[1], m(r[2])]), ['', 'Total deposits and other additions', m(sum(dep.map(r => r[2])), { cur: '$' })]])}
  <h2>Withdrawals and other subtractions</h2>${table([['Date'], ['Description'], ['Amount', 'n']], [...wd.map(r => [r[0], r[1], m(r[2])]), ['', 'Total withdrawals and other subtractions', m(sum(wd.map(r => r[2])), { cur: '$' })]])}`);
  S.push({ name: 'sections-withdrawal-reversal', kind: 'bank', html, expect: [...dep.map(r => r[2]), ...wd.map(r => -r[2])] });
}

// 7. Sections + unnamed "Account Transfers" section mixing to and from
{
  const dep = [['11/02', 'Direct Deposit ACME', 2000.00], ['11/15', 'ATM Check Deposit', 120.00]];
  const wd = [['11/04', 'POS Purchase GROCER', 88.40], ['11/19', 'ACH Debit GEICO', 112.00]];
  const xf = [['11/08', 'Online Transfer to Savings xxxx7788', 400.00], ['11/21', 'Online Transfer from Savings xxxx7788', 150.00], ['11/28', 'Transfer to Brokerage xxxx1100', 250.00]];
  const xs = [-400, 150, -250];
  const open = 1000.00, close = r2(open + sum(dep.map(r => r[2])) - sum(wd.map(r => r[2])) + sum(xs));
  const H = [['Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Sample Federal Credit Union') + `<div>Statement Period 11/01/2026 - 11/30/2026</div>
  ${kv([['Beginning Balance', m(open, { cur: '$' })], ['Ending Balance', m(close, { cur: '$' })]])}
  <h2>Deposits</h2>${table(H, dep.map(r => [r[0], r[1], m(r[2])]))}
  <h2>Withdrawals</h2>${table(H, wd.map(r => [r[0], r[1], m(r[2])]))}
  <h2>Account Transfers</h2>${table(H, xf.map(r => [r[0], r[1], m(r[2])]))}`);
  S.push({ name: 'sections-account-transfers-mixed', kind: 'bank', html, expect: [...dep.map(r => r[2]), ...wd.map(r => -r[2]), ...xs] });
}

// 8. Sections + "Other Activity" with only transfers to (should be money out) and a cashback-named deposit
{
  const dep = [['11/02', 'Direct Deposit ACME', 2000.00], ['11/12', 'CASHBACK REWARD DEPOSIT', 12.34]];
  const wd = [['11/04', 'POS Purchase GROCER', 88.40]];
  const oa = [['11/08', 'Transfer to Savings xxxx7788', 400.00], ['11/22', 'Transfer to Loan xxxx4410 plan payment', 199.00]];
  const open = 300.00, close = r2(open + 2012.34 - 88.40 - 599.00);
  const H = [['Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Sample Federal Credit Union') + `<div>Statement Period 11/01/2026 - 11/30/2026</div>
  ${kv([['Beginning Balance', m(open, { cur: '$' })], ['Ending Balance', m(close, { cur: '$' })]])}
  <h2>Deposits</h2>${table(H, dep.map(r => [r[0], r[1], m(r[2])]))}
  <h2>Withdrawals</h2>${table(H, wd.map(r => [r[0], r[1], m(r[2])]))}
  <h2>Other Activity</h2>${table(H, oa.map(r => [r[0], r[1], m(r[2])]))}
  <div class='box small'>Cash back rewards earned this period $12.34. Rewards balance $40.10.</div>`);
  S.push({ name: 'sections-other-activity-transfers-to', kind: 'bank', html, expect: [2000, 12.34, -88.40, -400, -199] });
}

// 9. HELOC: Advances | Payments | Balance
{
  const rows = [['11/03/2026', 'Advance - online transfer to checking', -5000.00], ['11/15/2026', 'Payment - thank you', 650.00], ['11/30/2026', 'Interest charge', -212.44]];
  const open = 40000.00; const b = []; let x = open; for (const r of rows) { x = r2(x - r[2]); b.push(x); }
  const html = doc(hdr('Sample Bank Home Equity Line of Credit') + `<div>Statement period 11/01/2026 to 11/30/2026</div>
  ${kv([['Credit limit', '$100,000.00'], ['Previous balance', m(open, { cur: '$' })], ['New balance', m(b[2], { cur: '$' })], ['Minimum payment due', '$412.44'], ['Payment due date', '12/25/2026'], ['Annual percentage rate', '7.250%']])}
  <h2>Transactions</h2>${table([['Date'], ['Description'], ['Advances', 'n'], ['Payments', 'n'], ['Balance', 'n']], rows.map((r, i) => [r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(b[i])]))}`);
  S.push({ name: 'heloc-advances-payments', kind: 'loan', html, expect: rows.map(r => r[2]) });
}

// 10. Personal line of credit: signed amount column, balance owed goes up with advances
{
  const rows = [['11/04/26', 'Advance to checking', 1000.00], ['11/15/26', 'Payment received thank you', -500.00], ['11/30/26', 'Interest charge 12.90% APR', 9.12]];
  const open = 2500.00, b = bal(open, rows.map(r => r[2]));
  const html = doc(hdr('Sample Savings Bank') + `<div>Personal Line of Credit Statement  Statement period 11/01/26 - 11/30/26</div>
  ${kv([['Previous balance', m(open, { cur: '$' })], ['New balance', m(b[2], { cur: '$' })], ['Credit line', '$10,000.00'], ['Minimum payment due', '$100.00']])}
  ${table([['Date'], ['Description'], ['Amount', 'n'], ['Balance', 'n']], rows.map((r, i) => [r[0], r[1], m(r[2]), m(b[i])]))}`);
  S.push({ name: 'loc-signed-balance-up', kind: 'loan', html, expect: rows.map(r => -r[2]) });
}

// 11. Auto loan: interest accrual up, payment printed (350.00), principal balance column
{
  const rows = [['11/01/2026', 'Interest accrued', 62.40], ['11/05/2026', 'Payment', -350.00], ['11/20/2026', 'Late charge waived', 0.0]].slice(0, 2);
  const open = 12000.00, b = bal(open, rows.map(r => r[2]));
  const html = doc(hdr('Sample Auto Finance') + `<div>Auto Loan Statement  Statement date November 30, 2026</div><div>Account number ****8812</div>
  ${kv([['Principal balance', m(b[1], { cur: '$' })], ['Next payment due', '12/05/2026'], ['Payment amount', '$350.00'], ['Interest rate 6.24%', '']])}
  <h2>Loan activity</h2>${table([['Date'], ['Description'], ['Amount', 'n'], ['Principal Balance', 'n']], [['', 'Beginning principal balance', '', m(open)], ...rows.map((r, i) => [r[0], r[1], m(r[2], { neg: 'paren' }), m(b[i])])])}`);
  S.push({ name: 'auto-loan-principal-balance', kind: 'loan', html, expect: rows.map(r => -r[2]) });
}

// 12. Canadian chequing (RBC-like), "03 Nov" dates, opening/closing rows, overdraft box, e-Transfers
{
  const rows = [['03 Nov', 'e-Transfer received A Tremblay', 220.00], ['05 Nov', 'e-Transfer sent J Smith', -150.00], ['07 Nov', 'Payroll Deposit MAPLE CO', 1950.00], ['12 Nov', 'Interac purchase - 4412 METRO', -73.45], ['20 Nov', 'Monthly fee', -4.00], ['26 Nov', 'Online Banking transfer - 1123 to savings plan', -500.00]];
  const open = 812.30, b = bal(open, rows.map(r => r[2])), close = b[b.length - 1];
  const html = doc(hdr('Royal Sample Bank of Canada') + `<div>Your account statement From November 1, 2026 to November 30, 2026</div>
  ${kv([['Your opening balance on November 1, 2026', m(open, { cur: '$' })], ['Total deposits into your account', '+ ' + m(2170)], ['Total withdrawals from your account', '- ' + m(727.45)], ['Your closing balance on November 30, 2026', '= ' + m(close, { cur: '$' })]])}
  ${table([['Date'], ['Description'], ['Cheques &amp; Debits ($)', 'n'], ['Deposits &amp; Credits ($)', 'n'], ['Balance ($)', 'n']], [['01 Nov', 'Opening Balance', '', '', m(open)], ...rows.map((r, i) => [r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(b[i])]), ['30 Nov', 'Closing Balance', '', '', m(close)]])}
  <div class='box small'>Overdraft protection limit $500.00. Overdraft interest rate 21.00%.</div>`);
  S.push({ name: 'ca-chequing-rbc', kind: 'bank', html, expect: rows.map(r => r[2]) });
}

// 13. Australian (CommBank-like), balances with CR, interest-rate box
{
  const rows = [['02 Nov', 'Transfer To J Smith NetBank rent', -420.00], ['04 Nov', 'Transfer From Savings xx2211', 600.00], ['09 Nov', 'Woolworths 1234 Sydney', -88.15], ['15 Nov', 'Salary ACME PTY LTD', 2650.00], ['30 Nov', 'Credit Interest', 0.84], ['30 Nov', 'Account Fee', -4.00]];
  const open = 310.00, b = bal(open, rows.map(r => r[2])), close = b[b.length - 1];
  const html = doc(hdr('Commonsample Bank of Australia', 'BSB 062-000 Account 1234 5678') + `<div>Statement Period 1 Nov 2026 - 30 Nov 2026</div>
  ${table([['Date'], ['Transaction'], ['Debit', 'n'], ['Credit', 'n'], ['Balance', 'n']], [['01 Nov', 'OPENING BALANCE', '', '', '$' + m(open) + ' CR'], ...rows.map((r, i) => [r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', '$' + m(b[i]) + ' CR']), ['30 Nov', 'CLOSING BALANCE', '', '', '$' + m(close) + ' CR']])}
  <div class='box small'>Opening balance $${m(open)} CR  Total debits $512.15  Total credits $3,250.84  Closing balance $${m(close)} CR<br>Credit interest rate as at 30 Nov 2026: 0.01% p.a. Overdraft limit $0.00</div>`);
  S.push({ name: 'au-commbank-cr-balances', kind: 'bank', html, expect: rows.map(r => r[2]) });
}

// 14. Indian HDFC-like, wrapped narrations, value date, summary at end
{
  const rows = [['01/11/26', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-630512341234-PAYMENT FROM PHONE', '0000630512341234', '01/11/26', -452.00], ['03/11/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-SALARY NOV 2026', 'N307260012345', '03/11/26', 85000.00],
    ['10/11/26', 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', '0000000004321', '10/11/26', -5000.00], ['18/11/26', 'EMI 1234567 CHQ S12345678 1126 INSTALLMENT PLAN', '0000000012345', '18/11/26', -12450.00], ['30/11/26', 'INTEREST PAID TILL 30-NOV-2026 3.50%', '0000000000000', '30/11/26', 112.00]];
  const open = 24500.75, b = bal(open, rows.map(r => r[4])), close = b[b.length - 1];
  const html = doc(hdr('HDSample Bank Ltd', 'IFSC HDFC0000001') + `<div>Statement From : 01/11/2026 To : 30/11/2026</div>
  ${table([['Date'], ['Narration'], ['Chq./Ref.No.'], ['Value Dt'], ['Withdrawal Amt.', 'n'], ['Deposit Amt.', 'n'], ['Closing Balance', 'n']], rows.map((r, i) => [r[0], `<div style='width:190px'>${r[1]}</div>`, r[2], r[3], r[4] < 0 ? m(-r[4]) : '', r[4] > 0 ? m(r[4]) : '', m(b[i])]))}
  <h2>STATEMENT SUMMARY :-</h2>${table([['Opening Balance', 'n'], ['Dr Count', 'n'], ['Cr Count', 'n'], ['Debits', 'n'], ['Credits', 'n'], ['Closing Bal', 'n']], [[m(open), '3', '2', m(17902), m(85112), m(close)]])}`);
  S.push({ name: 'in-hdfc-wrapped', kind: 'bank', html, expect: rows.map(r => r[4]) });
}

// 15. Corporate card, two cardmembers with per-member totals, payment section
{
  const a = [['11/04/26', 'DELTA AIR LINES ATLANTA', 512.40], ['11/06/26', 'MARRIOTT HOTELS RATE CODE CORP', 389.12]];
  const b2 = [['11/09/26', 'UBER TRIP', 24.10], ['11/12/26', 'OFFICE DEPOT 1123', 76.55], ['11/14/26', 'OFFICE DEPOT 1123 RETURN', -20.00]];
  const pay = [['11/01/26', 'PAYMENT RECEIVED - THANK YOU', -3200.00]];
  const prev = 3200.00, nb = r2(prev + sum([...a, ...b2, ...pay].map(r => r[2])));
  const H = [['Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Sample Business Card', 'Corporate Card Program ACME LLC') + `<div>Closing Date 11/30/26</div>
  ${kv([['Previous Balance', m(prev, { cur: '$' })], ['Payments/Credits', m(-3220, { cur: '$' })], ['New Charges', m(1002.17, { cur: '$' })], ['New Balance', m(nb, { cur: '$' })], ['Payment Due Date', '12/20/26']])}
  <h2>Payments</h2>${table(H, pay.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}
  <h2>New Charges</h2><div><b>JOHN DOE</b> Card Ending 1-01001</div>${table(H, [...a.map(r => [r[0], r[1], m(r[2], { cur: '$' })]), ['', 'Total for JOHN DOE', m(sum(a.map(r => r[2])), { cur: '$' })]])}
  <div><b>JANE ROE</b> Card Ending 1-01019</div>${table(H, [...b2.map(r => [r[0], r[1], m(r[2], { cur: '$' })]), ['', 'Total for JANE ROE', m(sum(b2.map(r => r[2])), { cur: '$' })]])}`);
  S.push({ name: 'corp-card-two-members', kind: 'card', html, expect: [...pay, ...a, ...b2].map(r => r[2]) });
}

// 16. Store card (Synchrony-like) with promotional balance box below transactions
{
  const rows = [['11/02', '11/02', 'PAYMENT - THANK YOU', -120.00], ['11/10', '11/11', 'HOME STORE #221 SPECIAL FINANCING PLAN 12 MO', 899.00], ['11/18', '11/19', 'HOME STORE #221', 45.97]];
  const prev = 640.00, nb = r2(prev + sum(rows.map(r => r[3])));
  const html = doc(hdr('Sample Store Credit Card') + `<div>Statement Closing Date 11/30/2026  Billing Cycle from 11/01/2026 to 11/30/2026</div>
  ${kv([['Previous Balance', m(prev, { cur: '$' })], ['New Balance', m(nb, { cur: '$' })], ['Credit Limit', '$3,000.00'], ['Minimum Payment Due', '$47.00'], ['Payment Due Date', '12/27/2026']])}
  <h2>Transaction Summary</h2>${table([['Tran Date'], ['Post Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], r[2], m(r[3], { cur: '$' })]))}
  <h2>Promotional Purchase Summary</h2>${table([['Promotion'], ['Expires'], ['Promotional Balance', 'n'], ['Accrued Deferred Interest', 'n']], [['No Interest if Paid in Full 12 Mo', '11/10/2027', '$899.00', '$22.10'], ['Standard purchases 29.99%', '', '$326.97', '']])}`);
  S.push({ name: 'store-card-promo-box', kind: 'card', html, expect: rows.map(r => r[3]) });
}

// 17. Secured card (Capital One-like), trans/post dates, security deposit line
{
  const rows = [['Nov 3', 'Nov 4', 'CAPITAL SAMPLE AUTOPAY PYMT', -75.00], ['Nov 6', 'Nov 7', 'SPOTIFY USA', 11.99], ['Nov 12', 'Nov 13', 'KROGER #455', 63.20], ['Nov 30', 'Nov 30', 'INTEREST CHARGE:PURCHASES', 3.41]];
  const prev = 210.00, nb = r2(prev + sum(rows.map(r => r[3])));
  const html = doc(hdr('Capital Sample Secured Mastercard') + `<div>Nov 1, 2026 - Nov 30, 2026 | 30 days in Billing Cycle</div>
  ${kv([['Previous Balance', m(prev, { cur: '$' })], ['Payments', '- $75.00'], ['Other Credits', '$0.00'], ['Transactions', '+ $75.19'], ['Interest Charged', '+ $3.41'], ['New Balance', '= ' + m(nb, { cur: '$' })], ['Credit Limit', '$500.00'], ['Security deposit', '$500.00'], ['Minimum Payment Due', '$25.00']])}
  <h2>Transactions</h2>${table([['Trans Date'], ['Post Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], r[2], (r[3] < 0 ? '- ' : '') + m(Math.abs(r[3]), { cur: '$' })]))}`);
  S.push({ name: 'secured-card-capone', kind: 'card', html, expect: rows.map(r => r[3]) });
}

// 18. Wells-like: lone written date, deposits/withdrawals cols, ending daily balance once per day, wraps, 2 pages
{
  const rows = [['11/3', '', 'Purchase authorized on 11/01 Rate Coffee Bar Portland OR S386305 Card 1234', 0, 6.75], ['11/3', '', 'Online Transfer to Smith J Ref #Ib0Ab Everyday Checking xxxxxx1234', 0, 200.00], ['11/5', '', 'ACME Payroll Dir Dep 111111 J Smith', 2210.50, 0],
    ['11/9', '1043', 'Check', 0, 125.00], ['11/12', '', 'Cash back reward redemption', 25.00, 0], ['11/17', '', 'Purchase authorized on 11/15 Shell Oil 57444 Card 1234', 0, 41.10], ['11/24', '', 'Recurring Payment Netflix.Com', 0, 15.49], ['11/24', '', 'Monthly Service Fee', 0, 10.00]];
  const amts = rows.map(r => r2(r[3] - r[4]));
  const open = 1500.00, b = bal(open, amts), close = b[b.length - 1];
  const show = rows.map((r, i) => i === rows.length - 1 || rows[i + 1][0] !== r[0]);
  const H = [['Date'], ['Check Number'], ['Description'], ['Deposits/ Credits', 'n'], ['Withdrawals/ Debits', 'n'], ['Ending daily balance', 'n']];
  const tr = (i) => [rows[i][0], rows[i][1], `<div style='width:220px'>${rows[i][2]}</div>`, rows[i][3] ? m(rows[i][3]) : '', rows[i][4] ? m(rows[i][4]) : '', show[i] ? m(b[i]) : ''];
  const html = doc(hdr('Wellspring Sample Bank') + `<div>November 30, 2026  Page 1 of 2</div><div>Everyday Checking</div>
  ${kv([['Beginning balance on 11/1', m(open, { cur: '$' })], ['Deposits/Credits', m(2235.50)], ['Withdrawals/Debits', '- ' + m(398.34)], ['Ending balance on 11/30', m(close, { cur: '$' })]])}
  <h2>Transaction history</h2>${table(H, [0, 1, 2, 3, 4].map(tr))}
  <div class='pb'></div><div class='muted'>November 30, 2026 Page 2 of 2</div>${table(H, [5, 6, 7].map(tr))}
  <div class='box small'>Ending balance on 11/30 ${m(close, { cur: '$' })}. Totals $2,235.50 $398.34</div>`);
  S.push({ name: 'wells-lone-date-2page', kind: 'bank', html, expect: amts });
}

// 19. UK card (Barclaycard-like), payments marked CR, interest box with p.a. rates
{
  const rows = [['02 Nov', 'PAYMENT RECEIVED - THANK YOU', -250.00], ['04 Nov', 'TESCO STORES 3297 CASHBACK', 54.20], ['08 Nov', 'AMAZON.CO.UK REFUND', -19.99], ['15 Nov', 'TRAINLINE RATE SAVER', 64.50], ['29 Nov', 'INTEREST', 4.12]];
  const prev = 720.00, nb = r2(prev + sum(rows.map(r => r[2])));
  const html = doc(hdr('Barclysample Card') + `<div>Statement date 30 November 2026</div>
  ${kv([['Previous balance', '£' + m(prev)], ['Payments and credits', '£269.99'], ['New balance', '£' + m(nb)], ['Minimum payment', '£25.00'], ['Payment due date', '25 Dec 2026'], ['Credit limit', '£3,500.00']])}
  <h2>Your transactions</h2>${table([['Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], m(Math.abs(r[2])) + (r[2] < 0 ? ' CR' : '')]))}
  <h2>Interest rates</h2>${table([['Type'], ['Rate (p.a.)', 'n'], ['Monthly rate', 'n']], [['Purchases', '24.9% (variable)', '1.87%'], ['Cash', '27.9% (variable)', '2.07%']])}
  <div class='box small'>Your estimated interest next month £3.21</div>`);
  S.push({ name: 'uk-card-cr-payments', kind: 'card', html, expect: rows.map(r => r[2]) });
}

// 20. US savings with interest row naming APY and a dated rate-history table after the transactions
{
  const rows = [['11/01/2026', 'Transfer from checking', 500.00], ['11/15/2026', 'Transfer to checking', -200.00], ['11/30/2026', 'INTEREST PAYMENT 4.15% APY', 18.44]];
  const open = 5200.00, b = bal(open, rows.map(r => r[2])), close = b[b.length - 1];
  const html = doc(hdr('Sample Online Savings') + `<div>Statement period: 11/01/2026 - 11/30/2026</div><div>High Yield Savings ****5501</div>
  ${kv([['Beginning balance', m(open, { cur: '$' })], ['Ending balance', m(close, { cur: '$' })]])}
  ${table([['Date'], ['Description'], ['Amount', 'n'], ['Balance', 'n']], rows.map((r, i) => [r[0], r[1], m(r[2]), m(b[i])]))}
  <h2>Interest rate history</h2>${table([['Date'], ['Interest Rate', 'n'], ['APY', 'n']], [['11/01/2026', '4.07%', '4.15%'], ['11/20/2026', '3.98%', '4.05%']])}`);
  S.push({ name: 'savings-rate-history-table', kind: 'bank', html, expect: rows.map(r => r[2]) });
}

// 21. US checking with signed amounts and Reg DD fee box BETWEEN two transaction tables, cashback ATM row
{
  const t1 = [['11/02', 'DEPOSIT', 600.00], ['11/04', 'ATM WITHDRAWAL CASHBACK 7-ELEVEN', -60.00], ['11/06', 'OVERDRAFT FEE', -35.00]];
  const t2 = [['11/18', 'INTEREST RATE ADJ CREDIT', 2.10], ['11/25', 'CHECK 1122', -140.00]];
  const open = 20.00, close = r2(open + sum([...t1, ...t2].map(r => r[2])));
  const H = [['Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Sample Community Bank') + `<div>Statement period 11/01/2026 through 11/30/2026</div>
  ${kv([['Beginning balance', m(open, { cur: '$' })], ['Ending balance', m(close, { cur: '$' })]])}
  <h2>Activity</h2>${table(H, t1.map(r => [r[0], r[1], m(r[2])]))}
  <div class='box'>${table([[''], ['Total for this period', 'n'], ['Total year-to-date', 'n']], [['Total Overdraft Fees', '$35.00', '$105.00'], ['Total Returned Item Fees', '$0.00', '$0.00']])}</div>
  <h2>Activity (continued)</h2>${table(H, t2.map(r => [r[0], r[1], m(r[2])]))}`);
  S.push({ name: 'us-chk-regdd-between', kind: 'bank', html, expect: [...t1, ...t2].map(r => r[2]) });
}

// 22. Card with cashback statement credit and a rewards box placed between payments and purchases
{
  const pays = [['11/06', 'ONLINE PAYMENT THANK YOU', -300.00], ['11/20', 'CASH BACK REDEMPTION STATEMENT CREDIT', -25.00]];
  const pur = [['11/02', 'COSTCO WHSE #1101', 145.67], ['11/09', 'RATE.COM TRAVEL', 99.00], ['11/22', 'PLAN FEE - MY CHASE PLAN', 6.00]];
  const prev = 412.00, nb = r2(prev + sum([...pays, ...pur].map(r => r[2])));
  const H = [['Trans Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Discsample Card') + `<div>Open Date: Nov 1, 2026 - Close Date: Nov 30, 2026</div>
  ${kv([['Previous Balance', m(prev, { cur: '$' })], ['Payments and Credits', '-$325.00'], ['Purchases', '+$250.67'], ['New Balance', m(nb, { cur: '$' })], ['Minimum Payment Due', '$35.00'], ['Credit Line', '$5,000']])}
  <h2>Payments and Credits</h2>${table(H, pays.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}
  <div class='box'><b>Cashback Bonus</b>${kv([['Opening balance', '$31.20'], ['Cashback Bonus earned this period', '+$3.76'], ['Redeemed this period', '-$25.00'], ['Cashback Bonus balance', '$9.96']])}</div>
  <h2>Purchases</h2>${table(H, pur.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}`);
  S.push({ name: 'card-cashback-box-between', kind: 'card', html, expect: [...pays, ...pur].map(r => r[2]) });
}

// 23. Mortgage: activity with Charges | Payments, no previous/new balance, principal balance summary
{
  const rows = [['11/01/2026', 'Regular payment', 1850.00], ['11/16/2026', 'Late charge', -92.50]];
  const html = doc(hdr('Sample Mortgage Servicing') + `<div>Mortgage Statement  Statement Date 11/30/2026</div>
  ${kv([['Outstanding principal', '$245,118.20'], ['Escrow balance', '$2,410.00'], ['Interest rate 6.125%', ''], ['Payment due date', '12/01/2026'], ['Amount due', '$1,850.00']])}
  <h2>Transaction activity (11/01/2026 to 11/30/2026)</h2>${table([['Date'], ['Description'], ['Charges', 'n'], ['Payments', 'n']], rows.map(r => [r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '']))}`);
  S.push({ name: 'mortgage-charges-payments', kind: 'loan', html, expect: rows.map(r => r[2]) });
}

// 24. HSBC UK-like: date once per day, balance only at end of day, undated "INTEREST PAID ... (AER)" and "CASHBACK" rows
{
  const days = [
    ['02 Nov 26', [['VIS TESCO STORES 3297', -23.40], ['CASHBACK TESCO STORES 3297', -20.00]]],
    ['05 Nov 26', [['CR ACME LTD SALARY', 1900.00], ['DD BRITISH GAS', -61.00]]],
    ['30 Nov 26', [['SO J SMITH RENT', -700.00], ['INTEREST PAID GROSS 2.75% (AER)', 1.84]]],
  ];
  const flat = days.flatMap(([d, rs]) => rs.map((r, k) => [d, ...r, k === rs.length - 1]));
  const open = 410.00, b = bal(open, flat.map(r => r[2])), close = b[b.length - 1];
  let prev = null;
  const trs = flat.map((r, i) => { const o = [r[0] === prev ? '' : r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', r[3] ? m(b[i]) : '']; prev = r[0]; return o; });
  const html = doc(hdr('HSample UK Bank plc', 'Sort Code 40-00-00') + `<div>1 November to 30 November 2026</div>
  ${kv([['Opening Balance', '£' + m(open)], ['Payments In', '£1,901.84'], ['Payments Out', '£804.40'], ['Closing Balance', '£' + m(close)]])}
  ${table([['Date'], ['Payment type and details'], ['Paid out', 'n'], ['Paid in', 'n'], ['Balance', 'n']], [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', m(open)], ...trs, ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', m(close)]])}`);
  S.push({ name: 'hsbc-uk-endofday-aer-cashback', kind: 'bank', html, expect: flat.map(r => r[2]) });
}

// 25. Indian credit card (HDFC-like): credits marked Cr, horizontal summary, GST rows
{
  const rows = [['02/11/2026', 'NETBANKING TRANSFER (Ref# 000123)', -15000.00], ['05/11/2026', 'SWIGGY BANGALORE', 640.00], ['09/11/2026', 'AMAZON PAY INDIA CASHBACK', -120.00], ['14/11/2026', 'IGST-VPS2611 @ 18%', 21.60], ['20/11/2026', 'EMI PRINCIPAL INSTALLMENT PLAN 3/12', 4166.67], ['28/11/2026', 'MAKEMYTRIP INDIA PVT LTD', 8420.50]];
  const open = 15000.00, close = r2(open + sum(rows.map(r => r[2])));
  const html = doc(hdr('HDSample Bank Credit Card') + `<div>Statement Date: 30/11/2026  Billing Period 01/11/2026 - 30/11/2026</div>
  ${table([['Opening Balance', 'n'], ['Payment/ Credits', 'n'], ['Purchase/ Debits', 'n'], ['Finance Charges', 'n'], ['Total Dues', 'n']], [[m(open), m(15120), m(13248.77), m(0), m(close)]])}
  ${kv([['Payment Due Date', '20/12/2026'], ['Minimum Amount Due', m(660)], ['Credit Limit', m(200000)], ['Available Credit Limit', m(200000 - close)]])}
  <h2>Domestic Transactions</h2>${table([['Date'], ['Transaction Description'], ['Amount (in Rs.)', 'n']], rows.map(r => [r[0], r[1], m(Math.abs(r[2])) + (r[2] < 0 ? ' Cr' : '')]))}
  <div class='box small'>Reward Points Summary: Opening balance 1,200 Earned 132 Redeemed 0 Closing balance 1,332</div>`);
  S.push({ name: 'in-hdfc-credit-card-cr', kind: 'card', html, expect: rows.map(r => r[2]) });
}

// 26. Combined statement: checking with running balance, then savings section with different columns (multi-account limit)
{
  const ck = [['11/02', 'Payroll ACME', 2000.00], ['11/10', 'Transfer to Savings 4410', -300.00], ['11/20', 'Electric Co', -95.12]];
  const sv = [['11/10', 'Transfer from Checking 1203', 300.00], ['11/30', 'Interest Paid 4.00% APY', 6.10]];
  const o1 = 800.00, b1 = bal(o1, ck.map(r => r[2])), o2 = 5000.00, c2 = r2(o2 + 306.10);
  const html = doc(hdr('Sample Savings & Trust') + `<div>Statement period November 1, 2026 - November 30, 2026</div>
  <h2>Premier Checking ****1203</h2>${kv([['Beginning balance', m(o1, { cur: '$' })], ['Ending balance', m(b1[2], { cur: '$' })]])}
  ${table([['Date'], ['Description'], ['Amount', 'n'], ['Balance', 'n']], ck.map((r, i) => [r[0], r[1], m(r[2]), m(b1[i])]))}
  <h2>Premier Savings ****4410</h2>${kv([['Beginning balance', m(o2, { cur: '$' })], ['Ending balance', m(c2, { cur: '$' })]])}
  ${table([['Posted'], ['Activity'], ['Credits', 'n'], ['Debits', 'n']], sv.map(r => [r[0], r[1], m(r[2]), '']))}`);
  S.push({ name: 'combined-checking-savings', kind: 'bank', html, expect: [...ck, ...sv].map(r => r[2]) });
}

// 27. Card with balance transfer and cash advance rows and a promo APR box between tables
{
  const pays = [['11/03', 'AUTOPAY PAYMENT', -400.00]];
  const tx = [['11/05', 'BALANCE TRANSFER FROM CARD 0.00% INTRO APR PLAN', 2500.00], ['11/05', 'BALANCE TRANSFER FEE 3%', 75.00], ['11/12', 'CASH ADVANCE ATM 0448', 200.00], ['11/12', 'CASH ADVANCE FEE', 10.00], ['11/30', 'INTEREST CHARGE ON CASH ADVANCES', 4.11]];
  const prev = 900.00, nb = r2(prev + sum([...pays, ...tx].map(r => r[2])));
  const H = [['Trans Date'], ['Description'], ['Amount', 'n']];
  const html = doc(hdr('Citisample Card') + `<div>Billing Period: 11/01/26-11/30/26</div>
  ${kv([['Previous balance', m(prev, { cur: '$' })], ['New balance', m(nb, { cur: '$' })], ['Minimum payment due', '$93.00'], ['Payment due date', '12/26/26']])}
  <h2>Payments, Credits and Adjustments</h2>${table(H, pays.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}
  <div class='box small'>${table([['Balance type'], ['Annual percentage rate (APR)', 'n'], ['Balance subject to interest rate', 'n'], ['Interest charge', 'n']], [['Purchases', '22.49% (V)', '$0.00', '$0.00'], ['Balance transfers', '0.00%', '$2,500.00', '$0.00'], ['Cash advances', '29.49% (V)', '$200.00', '$4.11']])}</div>
  <h2>Standard Purchases and Other Charges</h2>${table(H, tx.map(r => [r[0], r[1], m(r[2], { cur: '$' })]))}`);
  S.push({ name: 'card-bt-cash-advance-apr-between', kind: 'card', html, expect: [...pays, ...tx].map(r => r[2]) });
}

// 28. Wells-like with a "Summary of checks written" list duplicating two checks
{
  const rows = [['11/4', '1043', 'Check', 0, 125.00], ['11/6', '', 'Mobile Deposit : Ref Number :115', 900.00, 0], ['11/9', '1044', 'Check', 0, 60.00], ['11/20', '', 'Recurring Payment Netflix', 0, 15.49]];
  const amts = rows.map(r => r2(r[3] - r[4])); const open = 300.00, b = bal(open, amts), close = b[b.length - 1];
  const html = doc(hdr('Wellspring Sample Bank') + `<div>November 30, 2026</div><div>Everyday Checking</div>
  ${kv([['Beginning balance on 11/1', m(open, { cur: '$' })], ['Ending balance on 11/30', m(close, { cur: '$' })]])}
  ${table([['Date'], ['Check Number'], ['Description'], ['Deposits/ Credits', 'n'], ['Withdrawals/ Debits', 'n'], ['Ending daily balance', 'n']], rows.map((r, i) => [r[0], r[1], r[2], r[3] ? m(r[3]) : '', r[4] ? m(r[4]) : '', m(b[i])]))}
  <h2>Summary of checks written (checks listed are also displayed in the preceding Transaction history)</h2>${table([['Number'], ['Date'], ['Amount', 'n']], [['1043', '11/4', '125.00'], ['1044', '11/9', '60.00']])}`);
  S.push({ name: 'wells-checks-summary-dup', kind: 'bank', html, expect: amts });
}

// 29. Barclays-like: balance on every row, no closing-balance label anywhere, last row undated CASHBACK
{
  const rows = [['3 Nov', 'Card payment to ASDA', -31.20], ['3 Nov', 'Received from ACME LTD', 1500.00], ['30 Nov', 'Card payment to TESCO', -12.00], ['', 'CASHBACK TESCO STORES', -30.00]];
  const open = 220.00, b = bal(open, rows.map(r => r[2]));
  const html = doc(hdr('Barclysample Bank UK PLC', 'Sort code 20-11-22') + `<div>Statement 1 Nov 2026 - 30 Nov 2026</div>
  ${table([['Date'], ['Description'], ['Money out', 'n'], ['Money in', 'n'], ['Balance', 'n']], [['1 Nov', 'Start balance', '', '', m(open)], ...rows.map((r, i) => [i > 0 && rows[i - 1][0] === r[0] ? '' : r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(b[i])])])}`);
  S.push({ name: 'barclays-no-closing-undated-cashback-last', kind: 'bank', html, expect: rows.map(r => r[2]) });
}

// 30. Credit union with "Share Savings" and "Share Draft" plus a dividend-rate table between them (multi-account)
{
  const sd = [['11/02/26', 'ACH DEPOSIT ACME PAYROLL', 1400.00], ['11/08/26', 'POS DEBIT WALMART 4412', -76.12], ['11/15/26', 'TRANSFER TO SHARE 00', -100.00]];
  const o = 250.00, b = bal(o, sd.map(r => r[2]));
  const html = doc(hdr('Sample Members Credit Union') + `<div>Statement Period 11/01/26 - 11/30/26</div>
  <h2>Share Draft Checking ID 10</h2>${table([['Date'], ['Transaction Description'], ['Amount', 'n'], ['Balance', 'n']], [['11/01/26', 'Previous Balance', '', m(o)], ...sd.map((r, i) => [r[0], r[1], m(r[2]), m(b[i])]), ['11/30/26', 'Ending Balance', '', m(b[2])]])}
  <div class='box small'>${table([['Dividend Rate Summary'], ['Rate', 'n'], ['APY', 'n']], [['Regular Share', '0.10%', '0.10%'], ['Share Draft', '0.05%', '0.05%']])}<div>Dividends paid year-to-date $1.24</div></div>`);
  S.push({ name: 'cu-share-draft-dividend-box', kind: 'bank', html, expect: sd.map(r => r[2]) });
}

// 31/32. Barclays-like variants: undated last-row interest with "(AER)", and the CASHBACK case with an end balance printed
for (const [nm, last, endBal] of [['barclays-no-closing-undated-interest-aer-last', ['', 'INTEREST PAID GROSS 2.75% (AER)', 1.12], false], ['barclays-endbal-undated-cashback-last', ['', 'CASHBACK TESCO STORES', -30.00], true]]) {
  const rows = [['3 Nov', 'Card payment to ASDA', -31.20], ['3 Nov', 'Received from ACME LTD', 1500.00], ['30 Nov', 'Card payment to TESCO', -12.00], last];
  const open = 220.00, b = bal(open, rows.map(r => r[2]));
  const html = doc(hdr('Barclysample Bank UK PLC', 'Sort code 20-11-22') + `<div>Statement 1 Nov 2026 - 30 Nov 2026</div>${endBal ? kv([['Start balance', '£' + m(open)], ['End balance', '£' + m(b[3])]]) : ''}
  ${table([['Date'], ['Description'], ['Money out', 'n'], ['Money in', 'n'], ['Balance', 'n']], [['1 Nov', 'Start balance', '', '', m(open)], ...rows.map((r, i) => [i > 0 && rows[i - 1][0] === r[0] ? '' : r[0], r[1], r[2] < 0 ? m(-r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(b[i])])])}`);
  S.push({ name: nm, kind: 'bank', html, expect: rows.map(r => r[2]) });
}

export default S;
