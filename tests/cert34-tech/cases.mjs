// cert34 synthetic statements. Every case returns { name, kind, html|pages, truth } where truth amounts are
// "money out negative" (bank withdrawals negative, card charges negative, loan advances negative).
import { usd, inr, r2, doc } from './lib.mjs';

const T = (heads, rows, right = []) => `<table><tr>${heads.map((h, i) => `<th class="${right.includes(i) ? 'n' : ''}">${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${right.includes(i) ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
const TB = (rows, right = []) => `<table>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${right.includes(i) ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = d => d.slice(5, 7) + '/' + d.slice(8, 10);
const dmon = d => d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1];
const dmy2 = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4);
const run = (open, rows) => { let b = open; return rows.map(t => ({ ...t, bal: (b = r2(b + t.amount)) })); };
const sum = rows => r2(rows.reduce((a, t) => a + t.amount, 0));
const D = (day, m = 11) => `2026-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

export const cases = [];

// 1. US checking, Chase-like sections (unsigned amounts), checks table with check number first, daily ending balance, 2 pages with (continued)
{
  const dep = [{ date: D(3), d: 'Payroll Deposit ACME CORP PPD ID: 9114', amount: 2125.00 }, { date: D(14), d: 'Mobile Deposit', amount: 310.50 }, { date: D(17), d: 'Payroll Deposit ACME CORP PPD ID: 9114', amount: 2125.00 }, { date: D(21), d: 'Zelle Payment From Dana Kim 1934', amount: 60.00 }];
  const chk = [{ no: '1043', date: D(6), amount: -450.00 }, { no: '1044', date: D(12), amount: -730.00 }];
  const atm = [{ date: D(4), d: 'Card Purchase 11/03 Whole Foods Market Austin TX Card 4410', amount: -86.12 }, { date: D(8), d: 'Card Purchase 11/07 Shell Oil 5744 Austin TX Card 4410', amount: -41.33 }, { date: D(10), d: 'ATM Withdrawal 11/10 1200 Congress Ave', amount: -100.00 }, { date: D(19), d: 'Recurring Card Purchase 11/18 Netflix.Com Card 4410', amount: -15.49 }, { date: D(25), d: 'Card Purchase 11/24 Target T-1022 Austin TX Card 4410', amount: -69.51 }];
  const ele = [{ date: D(1), d: 'Austin Energy Bill Pay PPD ID: 7741', amount: -142.18 }, { date: D(5), d: 'Chase Credit Crd Autopay PPD ID: 4760', amount: -905.15 }, { date: D(15), d: 'Geico Insurance PPD ID: 0012', amount: -118.00 }, { date: D(28), d: 'Online Transfer To Sav ...8812', amount: -437.00 }];
  const fee = [{ date: D(30), d: 'Monthly Service Fee', amount: -12.00 }];
  const all = [...dep, ...chk.map(c => ({ ...c, d: 'Check ' + c.no })), ...atm, ...ele, ...fee];
  const open = 3412.07, close = r2(open + sum(all));
  const sec = (title, rows, total) => `<h2>${title}</h2>` + T(['DATE', 'DESCRIPTION', 'AMOUNT'], rows.map(t => [md(t.date), t.d, usd(Math.abs(t.amount), { cur: '$' })]), [2]) + TB([[`<b>Total ${title.replace(/ \(continued\)/, '').replace(/^./, c => c)}</b>`, `<b>${usd(Math.abs(total), { cur: '$' })}</b>`]], [1]);
  const html = doc(`<h1>Chase Total Checking</h1><div>Account Number: 000000123456789</div><div>November 1, 2026 through November 30, 2026</div>
  <h2>CHECKING SUMMARY</h2>${TB([['Beginning Balance', usd(open, { cur: '$' })], ['Deposits and Additions', usd(sum(dep))], ['Checks Paid', usd(sum(chk))], ['ATM &amp; Debit Card Withdrawals', usd(sum(atm))], ['Electronic Withdrawals', usd(sum(ele))], ['Fees', usd(sum(fee))], ['Ending Balance', usd(close, { cur: '$' })]], [1])}
  ${sec('DEPOSITS AND ADDITIONS', dep, sum(dep))}
  <h2>CHECKS PAID</h2>${T(['CHECK NUMBER', 'DATE PAID', 'AMOUNT'], chk.map(c => [c.no + ' ^', md(c.date), usd(-c.amount, { cur: '$' })]), [2])}${TB([['<b>Total Checks Paid</b>', `<b>${usd(-sum(chk), { cur: '$' })}</b>`]], [1])}
  <div class="pb"></div>
  ${sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm, sum(atm))}
  ${sec('ELECTRONIC WITHDRAWALS', ele, sum(ele))}
  ${sec('FEES', fee, sum(fee))}
  <h2>DAILY ENDING BALANCE</h2>${T(['DATE', 'AMOUNT', 'DATE', 'AMOUNT'], [[md(D(3)), usd(5000.00)], [md(D(30)), usd(close)]].map(r => [...r, '', '']), [1, 3])}`);
  cases.push({ name: 'c01-us-chase-sections-checks', kind: 'bank', html, truth: all.map(t => ({ date: t.date, amount: t.amount })) });
}

// 2. UK current account, Barclays-like: Money out / Money in / Balance, date once per day, brought/carried forward across pages
{
  const rows = [
    { date: D(2), d: 'Card payment TESCO STORES 3021', amount: -23.45 }, { date: D(2), d: 'Card payment COSTA COFFEE', amount: -3.80 }, { date: D(3), d: 'Direct debit THAMES WATER', amount: -38.00 },
    { date: D(5), d: 'Bank credit EMPLOYER LTD SALARY', amount: 2150.00 }, { date: D(6), d: 'Standing order RENT J SMITH', amount: -950.00 }, { date: D(9), d: 'Card payment SAINSBURYS S/MKTS', amount: -61.27 },
    { date: D(12), d: 'Direct debit COUNCIL TAX', amount: -142.00 }, { date: D(12), d: 'Card payment TFL TRAVEL CH', amount: -7.40 }, { date: D(16), d: 'Transfer from SAVINGS 20-11-22 41224455', amount: 200.00 },
    { date: D(18), d: 'Card payment AMAZON.CO.UK', amount: -29.99 }, { date: D(21), d: 'Direct debit VIRGIN MEDIA', amount: -45.00 }, { date: D(24), d: 'Card payment BOOTS 1123', amount: -12.65 },
    { date: D(27), d: 'Bill payment BRITISH GAS', amount: -88.00 }, { date: D(30), d: 'Card payment PRET A MANGER', amount: -6.25 }];
  const open = 412.66, L = run(open, rows);
  const line = (t, i, arr) => [i > 0 && arr[i - 1].date === t.date ? '' : dmon(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', i === arr.length - 1 || arr[i + 1].date !== t.date ? usd(t.bal) : ''];
  const p1 = L.slice(0, 8), p2 = L.slice(8);
  const H = ['Date', 'Description', 'Money out £', 'Money in £', 'Balance £'];
  const html = doc(`<h1>Barclays Bank UK PLC</h1><div>Current account statement</div><div>Sort code 20-11-22 Account number 30441122</div><div>1 Nov - 30 Nov 2026</div>
  ${TB([['Start balance', '£' + usd(open)], ['Money in', '£' + usd(sum(rows.filter(r => r.amount > 0)))], ['Money out', '£' + usd(-sum(rows.filter(r => r.amount < 0)))], ['End balance', '£' + usd(L[L.length - 1].bal)]], [1])}
  <h2>Your transactions</h2>${T(H, [['01 Nov', 'Start balance', '', '', usd(open)], ...p1.map((t, i) => line(t, i, p1))], [2, 3, 4])}${TB([['Balance carried forward', usd(p1[p1.length - 1].bal)]], [1])}<div class="pb"></div>
  ${T(H, [['', 'Balance brought forward', '', '', usd(p1[p1.length - 1].bal)], ...p2.map((t, i) => line(t, i, p2))], [2, 3, 4])}${TB([['30 Nov', 'End balance', usd(L[L.length - 1].bal)]], [2])}`);
  cases.push({ name: 'c02-uk-barclays-bf-cf', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 3. Canada RBC-like chequing: Withdrawals ($) / Deposits ($) / Balance ($), balance only at the end of each day, opening & closing rows
{
  const rows = [{ date: D(3), d: 'Interac purchase - 4410 LOBLAWS 1033', amount: -84.21 }, { date: D(3), d: 'Online Banking payment - 1234 ROGERS', amount: -95.00 }, { date: D(7), d: 'Payroll deposit MAPLE INDUSTRIES', amount: 1980.44 },
    { date: D(10), d: 'e-Transfer sent J TREMBLAY', amount: -150.00 }, { date: D(14), d: 'Interac purchase - 4410 TIM HORTONS #22', amount: -6.48 }, { date: D(14), d: 'Contactless Interac purchase - 4410 SHOPPERS DRUG MART', amount: -23.17 },
    { date: D(21), d: 'Payroll deposit MAPLE INDUSTRIES', amount: 1980.44 }, { date: D(24), d: 'Insurance TD INSURANCE', amount: -112.36 }, { date: D(28), d: 'Monthly fee', amount: -4.00 }];
  const open = 1204.33, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>RBC Royal Bank</h1><div>Your RBC personal banking account statement</div><div>From October 31, 2026 to November 28, 2026</div><div>RBC Day to Day Banking 01234-5012345</div>
  ${TB([['Your opening balance on October 31, 2026', '$' + usd(open)], ['Total deposits into your account', '+ ' + usd(sum(rows.filter(r => r.amount > 0)))], ['Total withdrawals from your account', '- ' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Your closing balance on November 28, 2026', '= $' + usd(close)]], [1])}
  <h2>Details of your account activity</h2>${T(['Date', 'Description', 'Withdrawals ($)', 'Deposits ($)', 'Balance ($)'], [['31 Oct', 'Opening Balance', '', '', usd(open)], ...L.map((t, i) => [i > 0 && L[i - 1].date === t.date ? '' : dmon(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', i === L.length - 1 || L[i + 1].date !== t.date ? usd(t.bal) : '']), ['28 Nov', 'Closing Balance', '', '', usd(close)]], [2, 3, 4])}`);
  cases.push({ name: 'c03-ca-rbc-daily-balance', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 4. Australia CBA-like: Debit / Credit / Balance with "$x CR" balances, OPENING / CLOSING BALANCE rows
{
  const rows = [{ date: D(1), d: 'Direct Credit 301500 ATO TAX REFUND', amount: 812.00 }, { date: D(4), d: 'Woolworths 1234 Sydney AU Card xx9921 Value Date: 02/11/2026', amount: -97.45 }, { date: D(6), d: 'Transfer To Rent NetBank BPAY', amount: -1450.00 },
    { date: D(11), d: 'Salary ACME PTY LTD', amount: 3120.88 }, { date: D(13), d: 'Opal Card Top Up Sydney', amount: -50.00 }, { date: D(19), d: 'Coles 0871 Bondi Junction Card xx9921', amount: -64.30 }, { date: D(25), d: 'Account Fee', amount: -4.00 }];
  const open = 1630.12, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Commonwealth Bank</h1><div>Smart Access Statement</div><div>BSB 062-000 Account Number 1234 5678</div><div>Period 01 Nov 2026 - 30 Nov 2026</div>
  ${T(['Date', 'Transaction', 'Debit', 'Credit', 'Balance'], [['01 Nov 2026', 'OPENING BALANCE', '', '', '$' + usd(open) + ' CR'], ...L.map(t => [dmon(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', '$' + usd(t.bal) + ' CR']), ['30 Nov 2026', 'CLOSING BALANCE', '', '', '$' + usd(close) + ' CR']], [2, 3, 4])}
  ${TB([['Opening balance', 'Total debits', 'Total credits', 'Closing balance'], ['$' + usd(open) + ' CR', '$' + usd(-sum(rows.filter(r => r.amount < 0))), '$' + usd(sum(rows.filter(r => r.amount > 0))), '$' + usd(close) + ' CR']])}`);
  cases.push({ name: 'c04-au-cba-cr-balances', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 5. India HDFC-like: Narration / Chq./Ref.No. / Value Dt / Withdrawal Amt. / Deposit Amt. / Closing Balance, dd/mm/yy, lakh grouping, summary at end
{
  const rows = [{ date: D(2), d: 'UPI-SWIGGY-swiggy@icici-ICIC0000103-6123', ref: '0000612345678901', amount: -456.00 }, { date: D(3), d: 'NEFT CR-HDFC0000001-INFOSYS LTD-SALARY NOV', ref: 'N307260012345', amount: 125000.00 },
    { date: D(5), d: 'ACH D- TP ACH ICICI PRUDENTIAL-1234567', ref: '0000001234567', amount: -5000.00 }, { date: D(9), d: 'POS 416021XXXXXX1234 BIG BAZAAR', ref: '0000531012345', amount: -3421.75 },
    { date: D(15), d: 'IMPS-612345678-RAHUL SHARMA-SBIN-XXXX1234', ref: '0000612345678', amount: -15000.00 }, { date: D(22), d: 'ATW-416021XXXXXX1234-S1ANMU12-MUMBAI', ref: '0000002211', amount: -10000.00 }, { date: D(28), d: 'CREDIT INTEREST CAPITALISED', ref: '000000000000000', amount: 312.00 }];
  const open = 48211.40, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>HDFC BANK LIMITED</h1><div>Account Branch : ANDHERI EAST</div><div>Account No : 50100123456789 &nbsp; IFSC : HDFC0000123</div><div>Statement From : 01/11/2026 To : 30/11/2026</div>
  ${T(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], L.map(t => [dmy2(t.date), t.d, t.ref, dmy2(t.date), t.amount < 0 ? inr(-t.amount) : '', t.amount > 0 ? inr(t.amount) : '', inr(t.bal)]), [4, 5, 6])}
  <h2>STATEMENT SUMMARY :-</h2>${TB([['Opening Balance', 'Dr Count', 'Cr Count', 'Debits', 'Credits', 'Closing Bal'], [inr(open), '5', '2', inr(-sum(rows.filter(r => r.amount < 0))), inr(sum(rows.filter(r => r.amount > 0))), inr(close)]])}`);
  cases.push({ name: 'c05-in-hdfc-lakh', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 6. US card, Chase-like: vertical summary, PAYMENTS AND OTHER CREDITS negative, PURCHASE positive, interest table, pending-free
{
  const pays = [{ date: D(14, 10), d: 'Payment Thank You - Web', amount: 1245.60 }, { date: D(22, 10), d: 'AMAZON MKTPL*RT4HG2 Amzn.com/bill WA (refund)', amount: 45.00 }];
  const pur = [{ date: D(13, 10), d: 'UBER   *EATS HELP.UBER.COM CA', amount: -32.18 }, { date: D(16, 10), d: 'COSTCO WHSE #1042 AUSTIN TX', amount: -211.40 }, { date: D(20, 10), d: 'DELTA AIR 0062345678901 ATLANTA GA', amount: -412.80 }, { date: D(27, 10), d: 'SPOTIFY USA 877-778-1161 NY', amount: -11.99 }, { date: D(2), d: 'HEB #612 AUSTIN TX', amount: -268.77 }];
  const prev = 1245.60, close = r2(prev - sum([...pays, ...pur]));
  const html = doc(`<h1>Chase Sapphire Preferred</h1><div>Manage your account online at chase.com</div>
  <h2>ACCOUNT SUMMARY</h2>${TB([['Account Number: XXXX XXXX XXXX 4421', ''], ['Previous Balance', '$' + usd(prev)], ['Payment, Credits', '-$' + usd(sum(pays))], ['Purchases', '+$' + usd(-sum(pur))], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + usd(close)], ['Opening/Closing Date', '10/12/26 - 11/11/26'], ['Credit Access Line', '$15,000'], ['Available Credit', '$' + usd(15000 - close)]], [1])}
  <h2>PAYMENT INFORMATION</h2>${TB([['New Balance', '$' + usd(close)], ['Payment Due Date', '12/08/26'], ['Minimum Payment Due', '$40.00']], [1])}
  <h2>ACCOUNT ACTIVITY</h2>${T(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [], [2])}
  <h2>PAYMENTS AND OTHER CREDITS</h2>${TB(pays.map(t => [md(t.date), t.d, '-' + usd(t.amount)]), [2])}
  <h2>PURCHASE</h2>${TB(pur.map(t => [md(t.date), t.d, usd(-t.amount)]), [2])}
  <h2>INTEREST CHARGES</h2>${T(['Balance Type', 'Annual Percentage Rate (APR)', 'Balance Subject To Interest Rate', 'Interest Charges'], [['Purchases', '21.49%(v)(d)', '- 0 -', '- 0 -'], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -']], [1, 2, 3])}`);
  cases.push({ name: 'c06-us-chase-card', kind: 'card', html, truth: [...pays, ...pur].map(t => ({ date: t.date, amount: t.amount })) });
}

// 7. Store card (Synchrony-like): every amount positive, payments in their own section; horizontal summary with labels over amounts
{
  const pays = [{ date: D(5), d: 'PAYMENT - THANK YOU', amount: 150.00 }];
  const crd = [{ date: D(9), d: 'RETURN LOWES #01234 ROUND ROCK TX', amount: 64.98 }];
  const pur = [{ date: D(2), d: 'LOWES #01234 ROUND ROCK TX', amount: -219.47 }, { date: D(17), d: 'LOWES #00871 AUSTIN TX', amount: -38.12 }, { date: D(23), d: 'LOWES.COM ONLINE ORDER', amount: -402.00 }];
  const fees = [{ date: D(28), d: 'INTEREST CHARGE ON PURCHASES', amount: -6.31 }];
  const prev = 512.40, all = [...pays, ...crd, ...pur, ...fees], close = r2(prev - sum(all));
  const html = doc(`<h1>Lowe's Advantage Card</h1><div>Account Number ending in 7710 &nbsp; Statement Closing Date 11/28/2026</div>
  ${TB([['Previous Balance', 'Payments', 'Other Credits', 'Purchases/ Debits', 'Fees Charged', 'Interest Charged', 'New Balance'], ['$' + usd(prev), '$' + usd(sum(pays)), '$' + usd(sum(crd)), '$' + usd(-sum(pur)), '$0.00', '$' + usd(-sum(fees)), '$' + usd(close)]])}
  ${TB([['Minimum Payment Due', '$45.00'], ['Payment Due Date', '12/23/2026'], ['Credit Limit', '$5,000.00'], ['Available Credit', '$' + usd(5000 - close)]], [1])}
  <h2>Transaction Detail</h2>${T(['Tran Date', 'Reference #', 'Description', 'Amount'], [], [3])}
  <h2>Payments</h2>${TB(pays.map(t => [md(t.date), 'P9284003HEHRR3V9', t.d, '$' + usd(t.amount)]), [3])}${TB([['Total Payments', '$' + usd(sum(pays))]], [1])}
  <h2>Other Credits</h2>${TB(crd.map(t => [md(t.date), '85401683BH0WE8B3', t.d, '$' + usd(t.amount)]), [3])}
  <h2>Purchases and Other Debits</h2>${TB(pur.map((t, i) => [md(t.date), '2449398HZ0' + i, t.d, '$' + usd(-t.amount)]), [3])}
  <h2>Interest Charged</h2>${TB(fees.map(t => [md(t.date), '', t.d, '$' + usd(-t.amount)]), [3])}${TB([['Total Interest Charged This Period', '$' + usd(-sum(fees))]], [1])}`);
  cases.push({ name: 'c07-store-card-all-positive', kind: 'card', html, truth: all.map(t => ({ date: t.date, amount: t.amount })) });
}

// 8. Secured card with CR marks on payments/credits
{
  const rows = [{ date: D(3), d: 'PAYMENT RECEIVED - THANK YOU', amount: 300.00 }, { date: D(6), d: 'WALGREENS #5521 DALLAS TX', amount: -18.47 }, { date: D(11), d: 'KROGER #412 DALLAS TX', amount: -73.10 },
    { date: D(15), d: 'CREDIT ADJUSTMENT - LATE FEE REVERSAL', amount: 25.00 }, { date: D(20), d: 'NETFLIX.COM LOS GATOS CA', amount: -15.49 }, { date: D(26), d: 'SHELL OIL 57444 DALLAS TX', amount: -36.80 }];
  const prev = 312.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Platinum Secured Mastercard</h1><div>Account ending in 0098 &nbsp; Billing period: Nov 1, 2026 - Nov 30, 2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments and Credits', '$' + usd(sum(rows.filter(r => r.amount > 0)))], ['Purchases and Other Charges', '$' + usd(-sum(rows.filter(r => r.amount < 0)))], ['New Balance', '$' + usd(close)], ['Security Deposit on File', '$500.00'], ['Credit Limit', '$500.00'], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', 'Dec 25, 2026']], [1])}
  <h2>Transactions</h2>${T(['Date', 'Description', 'Amount'], rows.map(t => [md(t.date), t.d, t.amount > 0 ? usd(t.amount) + ' CR' : usd(-t.amount)]), [2])}`);
  cases.push({ name: 'c08-secured-card-cr', kind: 'card', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 9. Corporate card (Amex-like), two cardmembers, per-member totals, payment negative
{
  const pay = [{ date: D(4), d: 'PAYMENT RECEIVED - THANK YOU', amount: 3120.55 }];
  const a = [{ date: D(2), d: 'HILTON GARDEN INN CHICAGO IL', amount: -412.88 }, { date: D(3), d: 'UNITED AIRLINES HOUSTON TX', amount: -689.20 }, { date: D(10), d: 'LYFT *RIDE SAN FRANCISCO CA', amount: -24.50 }];
  const b = [{ date: D(7), d: 'STAPLES 00122 BOSTON MA', amount: -118.45 }, { date: D(18), d: 'ZOOM.US 888-799-9666 CA', amount: -149.90 }, { date: D(21), d: 'DELTA AIR LINES ATLANTA GA (CREDIT)', amount: 210.00 }];
  const prev = 3120.55, all = [...pay, ...a, ...b], close = r2(prev - sum(all));
  const mem = (name, end, rows) => `<h2>${name} &nbsp; Card Ending 1-${end}</h2>${TB(rows.map(t => [md(t.date) + '/26', t.d, (t.amount > 0 ? '-$' : '$') + usd(Math.abs(t.amount))]), [2])}${TB([[`Total for ${name}`, '$' + usd(-sum(rows))]], [1])}`;
  const html = doc(`<h1>American Express Corporate Card</h1><div>ACME Holdings Inc &nbsp; Closing Date 11/28/26</div><div>Account Ending 7-71003</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments/Credits', '-$' + usd(sum(pay))], ['New Charges', '+$' + usd(-sum([...a, ...b]))], ['New Balance', '=$' + usd(close)], ['Payment Due Date', '12/23/26']], [1])}
  <h2>Payments</h2>${TB(pay.map(t => [md(t.date) + '/26', t.d, '-$' + usd(t.amount)]), [2])}
  <h2>New Charges</h2>${mem('JORDAN LEE', '23456', a)}${mem('SAM PATEL', '34567', b)}`);
  cases.push({ name: 'c09-amex-corporate-two-members', kind: 'card', html, truth: all.map(t => ({ date: t.date, amount: t.amount })) });
}

// 10. UK credit card (Barclaycard-like), DMY day-month names, payments marked CR
{
  const rows = [{ date: D(1), d: 'PAYMENT RECEIVED THANK YOU', amount: 250.00 }, { date: D(3), d: 'ASDA SUPERSTORE LEEDS', amount: -54.21 }, { date: D(8), d: 'TRAINLINE.COM LONDON', amount: -38.40 }, { date: D(12), d: 'JOHN LEWIS LEEDS REFUND', amount: 19.99 },
    { date: D(15), d: 'DELIVEROO LONDON', amount: -22.85 }, { date: D(22), d: 'NEXT RETAIL LTD LEICESTER', amount: -76.00 }, { date: D(28), d: 'INTEREST', amount: -8.14 }];
  const prev = 612.30, close = r2(prev - sum(rows));
  const html = doc(`<h1>Barclaycard Platinum Visa</h1><div>Statement date 28 Nov 2026</div><div>Account number ending 4321</div>
  ${TB([['Previous balance', '£' + usd(prev)], ['Payments received', '£' + usd(250)], ['New transactions', '£' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Credits', '£' + usd(19.99)], ['New balance', '£' + usd(close)], ['Minimum payment', '£25.00'], ['Pay by', '23 Dec 2026'], ['Credit limit', '£3,500.00']], [1])}
  <h2>Your transactions</h2>${T(['Date', 'Description', 'Amount'], rows.map(t => [dmon(t.date), t.d, t.amount > 0 ? '£' + usd(t.amount) + ' CR' : '£' + usd(-t.amount)]), [2])}`);
  cases.push({ name: 'c10-uk-barclaycard-cr', kind: 'card', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 11. Credit union combined statement: Share Savings and Share Draft (two accounts, each with own running balance)
{
  const sav = [{ date: D(1), d: 'Deposit Transfer From Share Draft', amount: 200.00 }, { date: D(30), d: 'Dividend Earned', amount: 1.84 }];
  const chk = [{ date: D(1), d: 'Withdrawal Transfer To Share Savings', amount: -200.00 }, { date: D(4), d: 'POS Debit H-E-B #123 AUSTIN TX', amount: -66.42 }, { date: D(15), d: 'ACH Deposit STATE OF TEXAS PAYROLL', amount: 2410.00 }, { date: D(18), d: 'Share Draft #0311', amount: -1200.00 }];
  const so = 5120.00, co = 845.10, SL = run(so, sav), CL = run(co, chk);
  const acct = (title, open, L) => `<h2>${title}</h2>${T(['Date', 'Transaction Description', 'Amount', 'Balance'], [['11/01', 'Beginning Balance', '', usd(open)], ...L.map(t => [md(t.date), t.d, usd(t.amount), usd(t.bal)]), ['11/30', 'Ending Balance', '', usd(L[L.length - 1].bal)]], [2, 3])}`;
  const html = doc(`<h1>Lone Star Community Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><div>Member Number 778812</div>
  ${acct('Share Savings Account ****1234', so, SL)}${acct('Share Draft Checking ****5678', co, CL)}`);
  cases.push({ name: 'c11-cu-combined-two-accounts', kind: 'bank', expectAmber: true, html, truth: [...sav, ...chk].map(t => ({ date: t.date, amount: t.amount })) });
}

// 12. Savings with interest summary table and a pending section that must be left out
{
  const rows = [{ date: D(2), d: 'Online Transfer from Checking ...4410', amount: 500.00 }, { date: D(12), d: 'Online Transfer to Checking ...4410', amount: -150.00 }, { date: D(30), d: 'Interest Paid', amount: 4.12 }];
  const open = 10450.00, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Marcus by Goldman Sachs</h1><div>Online Savings Account ending in 8812</div><div>Statement Period: November 1, 2026 - November 30, 2026</div>
  ${TB([['Beginning Balance', '$' + usd(open)], ['Deposits', '$' + usd(500)], ['Withdrawals', '$' + usd(150)], ['Interest Paid', '$4.12'], ['Ending Balance', '$' + usd(close)]], [1])}
  <h2>Interest Summary</h2>${TB([['Interest paid this period', '$4.12'], ['Interest paid year to date', '$51.80'], ['Annual Percentage Yield Earned', '0.47%']], [1])}
  <h2>Account Activity</h2>${T(['Date', 'Description', 'Credits', 'Debits', 'Balance'], [['11/01/2026', 'Beginning Balance', '', '', '$' + usd(open)], ...L.map(t => [md(t.date) + '/2026', t.d, t.amount > 0 ? '$' + usd(t.amount) : '', t.amount < 0 ? '$' + usd(-t.amount) : '', '$' + usd(t.bal)]), ['11/30/2026', 'Ending Balance', '', '', '$' + usd(close)]], [2, 3, 4])}
  <h2>Pending Transactions</h2>${T(['Date', 'Description', 'Credits', 'Debits', 'Balance'], [['12/01/2026', 'Online Transfer from Checking ...4410', '$250.00', '', '']], [2, 3, 4])}`);
  cases.push({ name: 'c12-savings-interest-pending', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 13. HELOC: advances raise the balance owed, payments lower it
{
  const rows = [{ date: D(3), d: 'Advance - Online Transfer to Checking', amount: -5000.00 }, { date: D(15), d: 'Payment - Thank You', amount: 412.50 }, { date: D(28), d: 'Interest Charge', amount: -118.22 }];
  const open = 24000.00; let b = open; const L = rows.map(t => ({ ...t, bal: (b = r2(b - t.amount)) }));
  const html = doc(`<h1>Home Equity Line of Credit</h1><div>Account ending 3302 &nbsp; Statement Period 11/01/2026 to 11/30/2026</div>
  ${TB([['Previous Balance', '$' + usd(open)], ['Advances', '$5,000.00'], ['Payments', '$412.50'], ['Interest Charged', '$118.22'], ['New Balance', '$' + usd(L[2].bal)], ['Credit Line', '$75,000.00'], ['Minimum Payment Due', '$298.40'], ['Payment Due Date', '12/25/2026']], [1])}
  <h2>Transaction Activity</h2>${T(['Date', 'Description', 'Advances', 'Payments', 'Principal Balance'], L.map(t => [md(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', usd(t.bal)]), [2, 3, 4])}`);
  cases.push({ name: 'c13-heloc', kind: 'loan', expectAmber: true, html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 14. Online bank, newest first, signed amounts and running balance
{
  const rows = [{ date: D(1), d: 'Direct Deposit GUSTO PAYROLL', amount: 2311.09 }, { date: D(4), d: 'Venmo Cashout', amount: 85.00 }, { date: D(6), d: 'Debit Card Purchase TRADER JOES #551', amount: -54.12 }, { date: D(9), d: 'ACH Withdrawal AMEX EPAYMENT', amount: -1500.00 },
    { date: D(13), d: 'Debit Card Purchase CHEVRON 0091', amount: -48.70 }, { date: D(20), d: 'Zelle Transfer to Pat Rivera', amount: -200.00 }, { date: D(27), d: 'Interest Paid', amount: 0.42 }];
  const open = 981.50, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Ally Bank</h1><div>Interest Checking ••••6620</div><div>Statement Period 11/01/2026 - 11/30/2026</div>
  ${TB([['Beginning Balance', '$' + usd(open)], ['Ending Balance', '$' + usd(close)]], [1])}
  <h2>Activity</h2>${T(['Date', 'Description', 'Amount', 'Balance'], [...L].reverse().map(t => [md(t.date) + '/2026', t.d, usd(t.amount, { cur: '$' }), '$' + usd(t.bal)]), [2, 3])}`);
  cases.push({ name: 'c14-ally-newest-first', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 15. Multi-page bank statement, page 2 has no repeated headings and a narrower layout
{
  const rows = []; let day = 1;
  const desc = ['POS PURCHASE WALMART #3310', 'ACH DEBIT VERIZON WIRELESS', 'ATM WITHDRAWAL 0042 MAIN ST', 'POS PURCHASE KWIK TRIP 812', 'ACH CREDIT SSA TREAS 310', 'CHECK 2210', 'POS PURCHASE ALDI 66', 'ONLINE TRANSFER TO SAVINGS'];
  const amts = [-62.15, -88.40, -60.00, -34.21, 1420.00, -275.00, -41.87, -100.00];
  for (let i = 0; i < 40; i++) { rows.push({ date: D(Math.min(28, 1 + Math.floor(i * 0.7))), d: desc[i % 8], amount: amts[i % 8] + (i % 3) * 1.11 }); day++; }
  rows.forEach(r => r.amount = r2(r.amount));
  const open = 2500.00, L = run(open, rows), close = L[L.length - 1].bal;
  const p1 = L.slice(0, 26), p2 = L.slice(26);
  const html = doc(`<h1>First Midwest Community Bank</h1><div>Personal Checking Account ****4471</div><div>Statement Period 11/01/2026 through 11/30/2026</div>
  ${TB([['Beginning Balance', usd(open)], ['Ending Balance', usd(close)]], [1])}
  ${T(['Date', 'Description', 'Debits', 'Credits', 'Balance'], p1.map(t => [md(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', usd(t.bal)]), [2, 3, 4])}<div class="small">Page 1 of 2</div><div class="pb"></div>
  <div style="width:80%">${TB(p2.map(t => [md(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', usd(t.bal)]), [2, 3, 4])}</div><div class="small">Page 2 of 2</div>`);
  cases.push({ name: 'c15-multipage-no-repeat-header', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 16. Wells Fargo-like: check number column, ending daily balance, then checks-paid summary and fee summary tables
{
  const rows = [{ date: D(2), no: '', d: 'Purchase authorized on 11/01 Safeway #1123 Oakland CA', amount: -72.18 }, { date: D(3), no: '1201', d: 'Check', amount: -350.00 }, { date: D(3), no: '', d: 'Edeposit IN Branch/Store 11/03 Oakland CA', amount: 640.00 },
    { date: D(9), no: '1202', d: 'Check', amount: -1250.00 }, { date: D(13), no: '', d: 'PG&amp;E Web Online 111326 xxxxx1234', amount: -164.33 }, { date: D(16), no: '', d: 'Acme Inc Payroll 111626 xxxxx5678', amount: 2840.12 },
    { date: D(20), no: '1203', d: 'Check', amount: -95.00 }, { date: D(30), no: '', d: 'Monthly Service Fee', amount: -10.00 }];
  const open = 1807.45, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Wells Fargo Everyday Checking</h1><div>Account number: 1234567890 &nbsp; November 1, 2026 - November 30, 2026</div>
  ${TB([['Beginning balance on 11/1', '$' + usd(open)], ['Deposits/Additions', usd(sum(rows.filter(r => r.amount > 0)))], ['Withdrawals/Subtractions', '- ' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Ending balance on 11/30', '$' + usd(close)]], [1])}
  <h2>Transaction history</h2>${T(['Date', 'Check Number', 'Description', 'Deposits/ Credits', 'Withdrawals/ Debits', 'Ending daily balance'], L.map((t, i) => [md(t.date).replace(/^0/, ''), t.no, t.d, t.amount > 0 ? usd(t.amount) : '', t.amount < 0 ? usd(-t.amount) : '', i === L.length - 1 || L[i + 1].date !== t.date ? usd(t.bal) : '']), [3, 4, 5])}
  ${TB([['Ending balance on 11/30', usd(close)], ['Totals', '$' + usd(sum(rows.filter(r => r.amount > 0))), '$' + usd(-sum(rows.filter(r => r.amount < 0)))]], [1, 2])}
  <h2>Summary of checks written</h2>${T(['Number', 'Date', 'Amount', 'Number', 'Date', 'Amount'], [['1201', '11/3', '350.00', '1203', '11/20', '95.00'], ['1202', '11/9', '1,250.00', '', '', '']], [2, 5])}
  <h2>Monthly service fee summary</h2>${T(['Fee period 11/01/2026 - 11/30/2026', 'Standard monthly service fee $10.00', 'You paid $10.00'], [['Minimum daily balance', '$500.00', '$412.12']], [1, 2])}
  ${T(['', 'Total for this period', 'Total year-to-date'], [['Total Overdraft Fees', '$0.00', '$35.00'], ['Total Returned Item Fees', '$0.00', '$0.00']], [1, 2])}`);
  cases.push({ name: 'c16-wf-checks-fee-summary', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 17. Checking statement with a linked credit card box (minimum payment, due date) and Visa debit card purchases
{
  const rows = [{ date: D(2), d: 'VISA DEBIT CARD PURCHASE STARBUCKS #2210', amount: -6.45 }, { date: D(5), d: 'DIRECT DEPOSIT CITY OF DENVER', amount: 1912.30 }, { date: D(8), d: 'VISA DEBIT CARD PURCHASE KING SOOPERS', amount: -122.90 },
    { date: D(12), d: 'TRANSFER TO PLATINUM VISA CREDIT CARD PAYMENT', amount: -400.00 }, { date: D(19), d: 'VISA DEBIT CARD PURCHASE COSTCO GAS', amount: -51.08 }, { date: D(26), d: 'DEPOSIT', amount: 75.00 }];
  const open = 640.00, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Bellco Bank</h1><div>Free Checking Account 00012345 &nbsp; Statement Period 11/01/26 - 11/30/26</div>
  <div style="border:1px solid #999;padding:4px;margin:6px 0"><b>Your linked Platinum Visa credit card</b>${TB([['Statement balance', '$1,204.55'], ['Minimum payment due', '$35.00'], ['Payment due date', '12/15/26'], ['Credit limit', '$6,000.00']], [1])}</div>
  ${TB([['Beginning balance', usd(open)], ['Ending balance', usd(close)]], [1])}
  ${T(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], L.map(t => [md(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', usd(t.bal)]), [2, 3, 4])}`);
  cases.push({ name: 'c17-checking-linked-card-box', kind: 'bank', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 18. Rewards card (Capital One-like): Trans date / Post date, credits shown "- $x", rewards summary with dollar cash back
{
  const pays = [{ date: D(6), d: 'CAPITAL ONE AUTOPAY PYMT', amount: 882.10 }, { date: D(14), d: 'BEST BUY 00012 refund', amount: 129.99 }];
  const pur = [{ date: D(2), d: 'TARGET 00012345 AUSTIN TX', amount: -77.21 }, { date: D(9), d: 'CHIPOTLE 1123 AUSTIN TX', amount: -14.85 }, { date: D(16), d: 'AMAZON.COM*2K4LP SEATTLE WA', amount: -63.40 }, { date: D(24), d: 'BEST BUY 00012 AUSTIN TX', amount: -499.99 }];
  const prev = 882.10, close = r2(prev - sum([...pays, ...pur]));
  const html = doc(`<h1>Capital One Quicksilver</h1><div>Visa Signature ending in 3389 &nbsp; Nov 01, 2026 - Nov 30, 2026 | 30 days in Billing Cycle</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments', '- $' + usd(882.10)], ['Other Credits', '- $' + usd(129.99)], ['Transactions', '+ $' + usd(-sum(pur))], ['Fees Charged', '+ $0.00'], ['Interest Charged', '+ $0.00'], ['New Balance', '= $' + usd(close)], ['Minimum Payment Due', '$30.00'], ['Payment Due Date', 'Dec 26, 2026']], [1])}
  <h2>Rewards</h2>${TB([['Previous Cash Back Balance', '$41.12'], ['Cash Back earned this period', '$' + usd(-sum(pur) * 0.015)], ['Cash Back redeemed', '$0.00'], ['Total cash back available', '$' + usd(41.12 + -sum(pur) * 0.015)]], [1])}
  <h2>Transactions</h2><h2>Payments, Credits and Adjustments</h2>${T(['Trans Date', 'Post Date', 'Description', 'Amount'], pays.map(t => [dmon(t.date).split(' ').reverse().join(' '), dmon(t.date).split(' ').reverse().join(' '), t.d, '- $' + usd(t.amount)]), [3])}
  <h2>Transactions</h2>${T(['Trans Date', 'Post Date', 'Description', 'Amount'], pur.map(t => [dmon(t.date).split(' ').reverse().join(' '), dmon(t.date).split(' ').reverse().join(' '), t.d, '$' + usd(-t.amount)]), [3])}${TB([['Total Transactions for This Period', '$' + usd(-sum(pur))]], [1])}`);
  cases.push({ name: 'c18-capone-rewards-card', kind: 'card', html, truth: [...pays, ...pur].map(t => ({ date: t.date, amount: t.amount })) });
}

// 19. Checking with Transfers In / Transfers Out / Deposits / Withdrawals sections, unsigned, no running balance
{
  const tin = [{ date: D(4), d: 'Transfer from Savings x8812', amount: 300.00 }];
  const dep = [{ date: D(7), d: 'Deposit - Payroll ACME', amount: 1650.00 }, { date: D(21), d: 'Deposit - Payroll ACME', amount: 1650.00 }];
  const tout = [{ date: D(10), d: 'Transfer to Brokerage x0091', amount: -1000.00 }];
  const wd = [{ date: D(5), d: 'Debit Card - SAFEWAY 0234', amount: -88.41 }, { date: D(12), d: 'Bill Pay - Comcast', amount: -79.99 }, { date: D(18), d: 'Debit Card - CVS 7732', amount: -14.62 }];
  const all = [...tin, ...dep, ...tout, ...wd], open = 1188.20, close = r2(open + sum(all));
  const S = (title, rows) => `<h2>${title}</h2>${T(['Date', 'Description', 'Amount'], rows.map(t => [md(t.date), t.d, usd(Math.abs(t.amount))]), [2])}`;
  const html = doc(`<h1>Citizens Bank</h1><div>One Deposit Checking ****2201 &nbsp; Statement period 11/01/2026 - 11/30/2026</div>
  ${TB([['Beginning Balance', usd(open)], ['Ending Balance', usd(close)]], [1])}
  ${S('Transfers In', tin)}${S('Deposits', dep)}${S('Transfers Out', tout)}${S('Withdrawals', wd)}`);
  cases.push({ name: 'c19-transfers-sections', kind: 'bank', html, truth: all.map(t => ({ date: t.date, amount: t.amount })) });
}

// 20. Card in credit at both ends (overpaid)
{
  const rows = [{ date: D(3), d: 'SAFEWAY #1123', amount: -42.10 }, { date: D(9), d: 'PAYMENT - THANK YOU', amount: 100.00 }, { date: D(20), d: 'SHELL OIL 5744', amount: -30.00 }];
  const prev = -80.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Citi Double Cash Card</h1><div>Account number ending in: 6612 &nbsp; Billing Period: 11/01/26-11/30/26</div>
  ${TB([['Previous balance', '-$' + usd(-prev)], ['Payments', '-$100.00'], ['Purchases', '+$' + usd(72.10)], ['New balance', '-$' + usd(-close)], ['Minimum payment due', '$0.00'], ['Payment due date', '12/25/26'], ['Credit limit', '$8,000']], [1])}
  <h2>Account Summary</h2>${T(['Sale Date', 'Post Date', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}`);
  cases.push({ name: 'c20-card-in-credit', kind: 'card', expectAmber: true, html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 21. Discover-like card with a pending-free "Transactions" table and a cashback bonus box, newest dates crossing a year (Dec->Jan)
{
  const rows = [{ date: '2025-12-18', d: 'INTERNET PAYMENT - THANK YOU', amount: 400.00 }, { date: '2025-12-20', d: 'KROGER #612 CINCINNATI OH', amount: -88.13 }, { date: '2025-12-29', d: 'APPLE.COM/BILL 866-712-7753 CA', amount: -2.99 }, { date: '2026-01-04', d: 'SPEEDWAY 0412 CINCINNATI OH', amount: -41.00 }, { date: '2026-01-10', d: 'TARGET.COM * 800-591-3869 MN', amount: -136.55 }];
  const prev = 400.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Discover it Card</h1><div>Account ending in 9014 &nbsp; Open Date: Dec 15, 2025 - Close Date: Jan 14, 2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments and Credits', '-$400.00'], ['Purchases', '+$' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Interest Charged', '+$0.00'], ['New Balance', '$' + usd(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', 'February 08, 2026']], [1])}
  <h2>Cashback Bonus</h2>${TB([['Opening Balance', '$12.40'], ['Earned this period', '$2.69'], ['Closing Balance', '$15.09']], [1])}
  <h2>Transactions</h2>${T(['Trans. Date', 'Post Date', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}`);
  cases.push({ name: 'c21-discover-year-cross-cashback-box', kind: 'card', html, truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// 22. Hand-placed items: credit-union share draft, trailing-minus amounts, running balance, "Previous Balance"/"New Balance" lines
{
  const rows = [{ date: D(2), d: 'ACH DEBIT ATT PAYMENT', amount: -79.00 }, { date: D(6), d: 'DEPOSIT AT BRANCH', amount: 450.00 }, { date: D(11), d: 'DRAFT 00451', amount: -125.00 }, { date: D(17), d: 'POS DEBIT HYVEE 1123', amount: -63.35 }, { date: D(29), d: 'DIVIDEND', amount: 0.21 }];
  const open = 732.10, L = run(open, rows);
  const items = []; const put = (str, x, y) => items.push({ str, x, y, w: str.length * 4.6, h: 9 });
  let y = 760; put('HEARTLAND CREDIT UNION', 40, y); y -= 14; put('Statement Period 11/01/2026 - 11/30/2026', 40, y); y -= 14; put('SHARE DRAFT 0001 ****9921', 40, y); y -= 20;
  put('DATE', 40, y); put('DESCRIPTION', 90, y); put('AMOUNT', 380, y); put('BALANCE', 470, y); y -= 13;
  put('11/01', 40, y); put('PREVIOUS BALANCE', 90, y); put(usd(open), 470, y); y -= 13;
  for (const t of L) { const a = usd(t.amount, { neg: 'trail' }); put(md(t.date), 40, y); put(t.d, 90, y); put(a, 420 - a.length * 4.6, y); put(usd(t.bal), 470, y); y -= 13; }
  put('11/30', 40, y); put('NEW BALANCE', 90, y); put(usd(L[L.length - 1].bal), 470, y);
  cases.push({ name: 'c22-hand-cu-trailing-minus', kind: 'bank', pages: [{ items }], truth: rows.map(t => ({ date: t.date, amount: t.amount })) });
}

// ---------------------------------------------------------------- batch 2
const lt = rows => rows.map(t => ({ date: t.date, amount: t.amount }));

// 23. HSBC UK: balance brought forward as the opening on page 1, carried forward at page ends, type codes, "D" overdrawn balances
{
  const rows = [{ date: D(1), d: 'DD SCOTTISH POWER', amount: -64.00 }, { date: D(1), d: ')))  TESCO STORES 2231', amount: -12.40 }, { date: D(4), d: 'VIS AMAZON PRIME', amount: -8.99 }, { date: D(6), d: 'CR ACME LTD SALARY', amount: 1890.00 },
    { date: D(8), d: 'SO RENT M JONES', amount: -1100.00 }, { date: D(11), d: 'BP J SMITH', amount: -40.00 }, { date: D(15), d: 'VIS SAINSBURYS', amount: -54.32 }, { date: D(19), d: 'DD VODAFONE', amount: -32.00 },
    { date: D(22), d: 'ATM CASH NOTEMACHINE', amount: -100.00 }, { date: D(25), d: 'VIS SHELL 4431', amount: -61.10 }, { date: D(29), d: 'DD COUNCIL TAX', amount: -138.00 }];
  const open = -21.75, L = run(open, rows), close = L[L.length - 1].bal;
  const B = v => usd(Math.abs(v)) + (v < 0 ? ' D' : '');
  const line = (t, i, arr) => [i > 0 && arr[i - 1].date === t.date ? '' : dmon(t.date) + ' 26', t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', i === arr.length - 1 || arr[i + 1].date !== t.date ? B(t.bal) : ''];
  const p1 = L.slice(0, 6), p2 = L.slice(6);
  const H = ['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'];
  const html = doc(`<h1>HSBC UK</h1><div>Your Statement</div><div>1 November to 30 November 2026</div><div>Account Summary</div>${TB([['Opening Balance', B(open)], ['Payments In', usd(1890)], ['Payments Out', usd(-sum(rows.filter(r => r.amount < 0)))], ['Closing Balance', B(close)]], [1])}
  <div>Sortcode 40-11-22 Account Number 41234567</div><h2>Your HSBC Advance details</h2>${T(H, [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', B(open)], ...p1.map((t, i) => line(t, i, p1)), ['', 'BALANCE CARRIED FORWARD', '', '', B(p1[p1.length - 1].bal)]], [2, 3, 4])}<div class="pb"></div>
  ${T(H, [['', 'BALANCE BROUGHT FORWARD', '', '', B(p1[p1.length - 1].bal)], ...p2.map((t, i) => line(t, i, p2)), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', B(close)]], [2, 3, 4])}`);
  cases.push({ name: 'c23-uk-hsbc-bf-opening-D', kind: 'bank', html, truth: lt(rows) });
}

// 24. Amex personal with headings, foreign-currency continuation lines, credits "-$"
{
  const rows = [{ date: D(2), d: 'AUTOPAY PAYMENT RECEIVED - THANK YOU', amount: 1520.33 }, { date: D(5), d: 'HOTEL LE MARAIS PARIS', fx: ['225.00 Euro', '1.08942 Exchange Rate'], amount: -245.12 }, { date: D(6), d: 'SNCF INTERNET PARIS', fx: ['61.00 Euro', '1.09000 Exchange Rate'], amount: -66.49 },
    { date: D(9), d: 'FOREIGN TRANSACTION FEE', amount: -9.35 }, { date: D(14), d: 'WHOLE FOODS MARKET NEW YORK NY', amount: -88.20 }, { date: D(20), d: 'AMAZON MARKETPLACE REFUND', amount: 34.99 }];
  const prev = 1520.33, close = r2(prev - sum(rows));
  const body = []; for (const t of rows) { body.push([md(t.date) + '/26', t.d, (t.amount > 0 ? '-$' : '$') + usd(Math.abs(t.amount))]); for (const f of t.fx || []) body.push(['', f, '']); }
  const html = doc(`<h1>American Express Gold Card</h1><div>Prepared for ALEX MORGAN &nbsp; Account Ending 9-12005 &nbsp; Closing Date 11/28/26</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments/Credits', '-$' + usd(sum(rows.filter(r => r.amount > 0)))], ['New Charges', '+$' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Fees', '+$0.00'], ['Interest Charged', '+$0.00'], ['New Balance', '=$' + usd(close)], ['Minimum Payment Due', '$' + usd(close)], ['Payment Due Date', '12/23/26']], [1])}
  <h2>Detail</h2>${T(['Date', 'Description', 'Amount'], body, [2])}`);
  cases.push({ name: 'c24-amex-gold-fx-lines', kind: 'card', html, truth: lt(rows) });
}

// 25. Chase Freedom card with fees and undated interest, year-to-date totals box, autopay notice
{
  const pays = [{ date: D(15, 10), d: 'AUTOMATIC PAYMENT - THANK YOU', amount: 300.00 }];
  const pur = [{ date: D(13, 10), d: 'TST* JOES PIZZA BROOKLYN NY', amount: -28.40 }, { date: D(25, 10), d: 'TARGET 00011 BROOKLYN NY', amount: -140.12 }, { date: D(5), d: 'MTA*NYCT PAYGO NEW YORK NY', amount: -2.90 }];
  const fees = [{ date: D(9), d: 'LATE FEE', amount: -39.00 }];
  const intr = [{ date: D(11), d: 'PURCHASE INTEREST CHARGE', amount: -24.18, undated: true }];
  const all = [...pays, ...pur, ...fees, ...intr], prev = 1105.77, close = r2(prev - sum(all));
  const html = doc(`<h1>Chase Freedom Unlimited</h1><h2>ACCOUNT SUMMARY</h2>${TB([['Account Number: XXXX XXXX XXXX 7781', ''], ['Previous Balance', '$' + usd(prev)], ['Payment, Credits', '-$300.00'], ['Purchases', '+$' + usd(-sum(pur))], ['Fees Charged', '+$39.00'], ['Interest Charged', '+$24.18'], ['New Balance', '$' + usd(close)], ['Opening/Closing Date', '10/12/26 - 11/11/26'], ['Credit Access Line', '$4,000'], ['Minimum Payment Due', '$80.00'], ['Payment Due Date', '12/08/26']], [1])}
  <div>AUTOPAY IS ON. Your next AutoPay payment for $80.00 will be deducted from your Pay From account on 12/08/26.</div>
  <h2>ACCOUNT ACTIVITY</h2>${T(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [], [2])}
  <h2>PAYMENTS AND OTHER CREDITS</h2>${TB(pays.map(t => [md(t.date), t.d, '-' + usd(t.amount)]), [2])}
  <h2>PURCHASE</h2>${TB(pur.map(t => [md(t.date), t.d, usd(-t.amount)]), [2])}
  <h2>FEES CHARGED</h2>${TB(fees.map(t => [md(t.date), t.d, usd(-t.amount)]), [2])}${TB([['TOTAL FEES FOR THIS PERIOD', '$39.00']], [1])}
  <h2>INTEREST CHARGED</h2>${TB(intr.map(t => ['', t.d, usd(-t.amount)]), [2])}${TB([['TOTAL INTEREST FOR THIS PERIOD', '$24.18']], [1])}
  <h2>2026 Totals Year-to-Date</h2>${TB([['Total fees charged in 2026', '$78.00'], ['Total interest charged in 2026', '$212.45']], [1])}
  <h2>INTEREST CHARGES</h2>${T(['Balance Type', 'Annual Percentage Rate (APR)', 'Balance Subject To Interest Rate', 'Interest Charges'], [['Purchases', '27.24%(v)(d)', '$1,090.12', '$24.18']], [1, 2, 3])}`);
  cases.push({ name: 'c25-chase-card-fees-undated-interest-ytd', kind: 'card', html, truth: all.map(t => ({ date: t.undated ? '2026-11-11' : t.date, amount: t.amount })) });
}

// 26. TD Canada Trust: DESCRIPTION | WITHDRAWALS | DEPOSITS | DATE | BALANCE (documented limit: date after amounts)
{
  const rows = [{ date: D(2), d: 'TFR-TO C/C', amount: -500.00 }, { date: D(4), d: 'PAYROLL DEP', amount: 2210.18 }, { date: D(9), d: 'POS PURCHASE METRO 0441', amount: -71.12 }, { date: D(16), d: 'ONLINE BANKING BILL PMT HYDRO', amount: -96.40 }, { date: D(27), d: 'MONTHLY ACCOUNT FEE', amount: -16.95 }];
  const open = 512.08, L = run(open, rows), close = L[L.length - 1].bal;
  const MONU = d => MON[+d.slice(5, 7) - 1].toUpperCase() + d.slice(8, 10);
  const html = doc(`<h1>TD Canada Trust</h1><div>STATEMENT OF ACCOUNT &nbsp; Account 1234-5678901 &nbsp; OCT 31/26 - NOV 30/26</div>
  ${T(['DESCRIPTION', 'WITHDRAWALS', 'DEPOSITS', 'DATE', 'BALANCE'], [['BALANCE FORWARD', '', '', 'OCT31', usd(open)], ...L.map(t => [t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', MONU(t.date), usd(t.bal)])], [1, 2, 4])}`);
  cases.push({ name: 'c26-td-date-after-amounts', kind: 'bank', html, truth: lt(rows) });
}

// 27. US checking with a side-by-side checks-paid grid (documented limit) and totals-only check
{
  const chks = [{ no: '301', date: D(3), amount: -45.00 }, { no: '302', date: D(5), amount: -120.00 }, { no: '303', date: D(9), amount: -88.88 }, { no: '305*', date: D(14), amount: -300.00 }, { no: '306', date: D(20), amount: -12.50 }];
  const dep = [{ date: D(2), d: 'Deposit', amount: 900.00 }];
  const open = 1500.00, all = [...dep, ...chks], close = r2(open + sum(all));
  const html = doc(`<h1>Bank of America</h1><div>Your Adv Plus Banking &nbsp; Account number: 4410 1234 5678 &nbsp; for November 1, 2026 to November 30, 2026</div>
  ${TB([['Beginning balance on November 1, 2026', '$' + usd(open)], ['Deposits and other additions', usd(900)], ['Checks', usd(sum(chks))], ['Ending balance on November 30, 2026', '$' + usd(close)]], [1])}
  <h2>Deposits and other additions</h2>${T(['Date', 'Description', 'Amount'], dep.map(t => [md(t.date) + '/26', t.d, usd(t.amount)]), [2])}${TB([['Total deposits and other additions', '$' + usd(900)]], [1])}
  <h2>Checks</h2>${T(['Date', 'Check #', 'Amount', 'Date', 'Check #', 'Amount'], [[md(chks[0].date) + '/26', chks[0].no, usd(chks[0].amount), md(chks[3].date) + '/26', chks[3].no, usd(chks[3].amount)], [md(chks[1].date) + '/26', chks[1].no, usd(chks[1].amount), md(chks[4].date) + '/26', chks[4].no, usd(chks[4].amount)], [md(chks[2].date) + '/26', chks[2].no, usd(chks[2].amount), '', '', '']], [2, 5])}${TB([['Total checks', '-$' + usd(-sum(chks))]], [1])}`);
  cases.push({ name: 'c27-boa-checks-grid', kind: 'bank', html, truth: all.map(t => ({ date: t.date, amount: t.amount })) });
}

// 28. Scotiabank: Amounts withdrawn ($) / Amounts deposited ($) / Balance ($)
{
  const rows = [{ date: D(3), d: 'Point of sale purchase SOBEYS #441', amount: -92.40 }, { date: D(6), d: 'Deposit ABC CORP PAY', amount: 1650.00 }, { date: D(10), d: 'Bill payment BELL CANADA', amount: -85.00 }, { date: D(18), d: 'Customer transfer Dr. 01234 00567', amount: -400.00 }, { date: D(28), d: 'Service charge', amount: -16.95 }];
  const open = 330.51, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Scotiabank</h1><div>Ultimate Package &nbsp; 01234 00567 89 &nbsp; Statement Period Oct 31, 2026 to Nov 30, 2026</div>
  ${TB([['Opening Balance on October 31, 2026', '$' + usd(open)], ['Minus total withdrawals', '$' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Plus total deposits', '$' + usd(1650)], ['Closing Balance on November 30, 2026', '$' + usd(close)]], [1])}
  ${T(['Date', 'Transactions', 'Amounts withdrawn ($)', 'Amounts deposited ($)', 'Balance ($)'], [['Oct 31', 'Opening Balance', '', '', usd(open)], ...L.map(t => [MON[+t.date.slice(5, 7) - 1] + ' ' + +t.date.slice(8), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', usd(t.bal)]), ['Nov 30', 'Closing Balance', '', '', usd(close)]], [2, 3, 4])}`);
  cases.push({ name: 'c28-ca-scotiabank', kind: 'bank', html, truth: lt(rows) });
}

// 29. Westpac AU: overdrawn balances shown "DR"
{
  const rows = [{ date: D(2), d: 'EFTPOS PURCHASE BUNNINGS 4421', amount: -312.00 }, { date: D(5), d: 'DEPOSIT ACME PTY LTD PAYROLL', amount: 1408.55 }, { date: D(8), d: 'WITHDRAWAL ONLINE 1234 TFR SAVINGS', amount: -900.00 }, { date: D(12), d: 'DEBIT CARD PURCHASE OPTUS', amount: -79.00 }, { date: D(20), d: 'DEPOSIT ACME PTY LTD PAYROLL', amount: 1408.55 }];
  const open = 120.00, L = run(open, rows), close = L[L.length - 1].bal;
  const B = v => usd(Math.abs(v)) + (v < 0 ? ' DR' : '');
  const html = doc(`<h1>Westpac Choice</h1><div>BSB 032-000 Account No 123456 &nbsp; Statement period 01/11/2026 to 30/11/2026</div>
  ${TB([['Opening Balance', '$' + B(open)], ['Closing Balance', '$' + B(close)]], [1])}
  ${T(['Date', 'Transaction Description', 'Debit', 'Credit', 'Balance'], [['01/11/26', 'OPENING BALANCE', '', '', B(open)], ...L.map(t => [dmy2(t.date), t.d, t.amount < 0 ? usd(-t.amount) : '', t.amount > 0 ? usd(t.amount) : '', B(t.bal)]), ['30/11/26', 'CLOSING BALANCE', '', '', B(close)]], [2, 3, 4])}`);
  cases.push({ name: 'c29-au-westpac-dr-balances', kind: 'bank', html, truth: lt(rows) });
}

// 30. ICICI: S No. / Value Date / Transaction Date / Cheque Number / Transaction Remarks / Withdrawal / Deposit / Balance
{
  const rows = [{ date: D(1), d: 'UPI/630512345678/Zomato/zomato@hdfc', amount: -389.00 }, { date: D(4), d: 'NEFT-SALARY NOV 2026-TCS LTD', amount: 98500.00 }, { date: D(7), d: 'ATM/CASH WDL/MUMBAI ANDHERI', amount: -5000.00 }, { date: D(12), d: 'BIL/ONL/000123/BESCOM', amount: -2311.40 }, { date: D(25), d: 'MMT/IMPS/612345/RENT/RAJ KUMAR', amount: -32000.00 }];
  const open = 12045.66, L = run(open, rows), close = L[L.length - 1].bal;
  const dd = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const html = doc(`<h1>ICICI Bank</h1><div>Statement of Transactions in Savings Account Number: 000401123456 for the period November 01, 2026 - November 30, 2026</div>
  ${T(['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', 'Withdrawal Amount (INR )', 'Deposit Amount (INR )', 'Balance (INR )'], L.map((t, i) => [String(i + 1), dd(t.date), dd(t.date), '', t.d, t.amount < 0 ? inr(-t.amount) : '', t.amount > 0 ? inr(t.amount) : '', inr(t.bal)]), [5, 6, 7])}
  ${TB([['Opening Balance', inr(open)], ['Closing Balance', inr(close)]], [1])}`);
  cases.push({ name: 'c30-in-icici', kind: 'bank', html, truth: lt(rows) });
}

// 31. SBI: Txn Date / Value Date / Description (wrapped) / Ref No./Cheque No. / Debit / Credit / Balance, "1 Nov 2026"
{
  const rows = [{ date: D(1), d: ['BY TRANSFER-', 'NEFT*HDFC0000240*N3052*ACME'], amount: 45000.00 }, { date: D(3), d: ['TO TRANSFER-', 'UPI/DR/630712/BIGBASKET/YES'], amount: -1288.50 }, { date: D(9), d: ['ATM WDL-', 'ATM CASH 4410 PUNE'], amount: -10000.00 }, { date: D(21), d: ['DEBIT-', 'ACHDr NACH LIC OF INDIA'], amount: -4120.00 }];
  const open = 23001.10, L = run(open, rows), close = L[L.length - 1].bal;
  const d3 = d => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
  const html = doc(`<h1>State Bank of India</h1><div>Account Number : 00000012345678901 &nbsp; IFSC Code : SBIN0001234</div><div>Account Statement from 1 Nov 2026 to 30 Nov 2026</div><div>Balance as on 1 Nov 2026 : ${inr(open)}</div>
  ${T(['Txn Date', 'Value Date', 'Description', 'Ref No./Cheque No.', 'Debit', 'Credit', 'Balance'], L.map(t => [d3(t.date), d3(t.date), t.d.join('<br>'), 'TRANSFER', t.amount < 0 ? inr(-t.amount) : '', t.amount > 0 ? inr(t.amount) : '', inr(t.bal)]), [4, 5, 6])}
  <div>Balance as on 30 Nov 2026 : ${inr(close)}</div>`);
  cases.push({ name: 'c31-in-sbi-wrapped', kind: 'bank', html, truth: lt(rows) });
}

// 32. Credit union: "Nov 03" dates, Balance Forward first row, Withdrawals / Deposits / Balance, two share accounts NOT listed (single)
{
  const rows = [{ date: D(3), d: 'ACH Debit PROGRESSIVE INS', amount: -131.20 }, { date: D(7), d: 'Deposit Shared Branch', amount: 300.00 }, { date: D(13), d: 'Withdrawal Debit Card SAMS CLUB #6612', amount: -184.33 }, { date: D(20), d: 'ACH Credit US TREASURY 303 SOC SEC', amount: 1812.00 }, { date: D(30), d: 'Dividend 0.10%', amount: 0.31 }];
  const open = 402.76, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Navy Federal Credit Union</h1><div>Statement Period 11/01/26 - 11/30/26 &nbsp; Access No. 1234567</div><h2>Everyday Checking - 7001234567</h2>
  ${T(['Date', 'Transaction Detail', 'Amount($)', 'Balance($)'], [['11-01', 'Beginning Balance', '', usd(open)], ...L.map(t => [t.date.slice(5), t.d, usd(t.amount), usd(t.bal)]), ['11-30', 'Ending Balance', '', usd(close)]], [2, 3])}`);
  cases.push({ name: 'c32-nfcu-dash-dates-dividend-pct', kind: 'bank', html, truth: lt(rows) });
}

// 33. Card with trailing-minus credits, posting date first then transaction date
{
  const rows = [{ date: D(4), d: 'PAYMENT THANK YOU', amount: 250.00 }, { date: D(6), d: 'COSTCO GAS #0441', amount: -45.12 }, { date: D(12), d: 'HOME DEPOT 6612', amount: -133.80 }, { date: D(13), d: 'HOME DEPOT 6612 RETURN', amount: 22.10 }, { date: D(24), d: 'APPLE.COM/BILL', amount: -9.99 }];
  const prev = 250.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>U.S. Bank Visa Platinum Card</h1><div>Account Number 4037 84XX XXXX 1122 &nbsp; Statement Date 11/30/2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments', '-$250.00'], ['Other Credits', '-$22.10'], ['Purchases and Other Debits', '+$' + usd(45.12 + 133.80 + 9.99)], ['New Balance', '$' + usd(close)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/26/2026']], [1])}
  <h2>Transactions</h2>${T(['Post Date', 'Trans Date', 'Ref #', 'Transaction Description', 'Amount'], rows.map((t, i) => [md(D(+t.date.slice(8) + 1)), md(t.date), '2469216' + i, t.d, t.amount > 0 ? usd(t.amount) + '-' : usd(-t.amount)]), [4])}`);
  cases.push({ name: 'c33-usbank-card-trailing-minus-post-first', kind: 'card', html, truth: lt(rows) });
}

// 34. Lloyds UK: Type column (DEB/FPI/DD/SO), In / Out / Balance, "Balance on" summary lines
{
  const rows = [{ date: D(1), t: 'DD', d: 'EDF ENERGY', amount: -71.00 }, { date: D(3), t: 'DEB', d: 'MORRISONS 0331', amount: -32.18 }, { date: D(5), t: 'FPI', d: 'ACME LTD WAGES', amount: 1722.40 }, { date: D(6), t: 'SO', d: 'MR LANDLORD RENT', amount: -895.00 }, { date: D(14), t: 'DEB', d: 'GREGGS PLC', amount: -4.65 }, { date: D(21), t: 'FPO', d: 'S PATEL DINNER', amount: -25.00 }];
  const open = 233.17, L = run(open, rows), close = L[L.length - 1].bal;
  const html = doc(`<h1>Lloyds Bank</h1><div>Classic Account &nbsp; Sort Code 30-94-12 &nbsp; Account Number 12345678</div><div>01 November 2026 to 30 November 2026</div>
  ${TB([['Balance on 01 November 2026', '£' + usd(open)], ['Money In', '£' + usd(1722.40)], ['Money Out', '£' + usd(-sum(rows.filter(r => r.amount < 0)))], ['Balance on 30 November 2026', '£' + usd(close)]], [1])}
  <h2>Your Transactions</h2>${T(['Date', 'Description', 'Type', 'Money In (£)', 'Money Out (£)', 'Balance (£)'], L.map(t => [dmon(t.date) + ' 26', t.d, t.t, t.amount > 0 ? usd(t.amount) : 'blank', t.amount < 0 ? usd(-t.amount) : 'blank', usd(t.bal)]).map(r => r.map(c => c === 'blank' ? '' : c)), [3, 4, 5])}`);
  cases.push({ name: 'c34-uk-lloyds-type-col-balance-on', kind: 'bank', html, truth: lt(rows) });
}

// 35. Monzo: signed amount and balance columns with currency in the header
{
  const rows = [{ date: D(1), d: 'Pret A Manger', amount: -4.50 }, { date: D(2), d: 'Transfer from Savings Pot', amount: 50.00 }, { date: D(3), d: 'Uber Trip', amount: -11.23 }, { date: D(5), d: 'ACME LTD', amount: 1650.00 }, { date: D(6), d: 'Rent', amount: -800.00 }, { date: D(10), d: 'Netflix', amount: -10.99 }];
  const open = 52.80, L = run(open, rows);
  const html = doc(`<h1>Monzo Bank</h1><div>Personal Account statement &nbsp; Sort code 04-00-04 Account number 12345678</div><div>01/11/2026 - 30/11/2026</div>
  ${T(['Date', 'Description', '(GBP) Amount', '(GBP) Balance'], L.map(t => [dmy2(t.date).replace(/\/(\d\d)$/, '/20$1'), t.d, usd(t.amount), usd(t.bal)]), [2, 3])}`);
  cases.push({ name: 'c35-uk-monzo-signed-no-opening', kind: 'bank', html, truth: lt(rows) });
}

// 36. Card with two cardholders and per-card subtotal lines
{
  const pay = [{ date: D(3), d: 'ONLINE PAYMENT THANK YOU', amount: 600.00 }];
  const c1 = [{ date: D(4), d: 'SHELL OIL 12345', amount: -40.00 }, { date: D(12), d: 'WALMART SUPERCENTER', amount: -122.45 }];
  const c2 = [{ date: D(8), d: 'SEPHORA 0412', amount: -64.00 }, { date: D(19), d: 'STARBUCKS 2210', amount: -7.85 }];
  const all = [...pay, ...c1, ...c2], prev = 600.00, close = r2(prev - sum(all));
  const html = doc(`<h1>Wells Fargo Active Cash Visa Card</h1><div>Statement Period 11/01/2026 to 11/30/2026 &nbsp; Account ending 5512</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['- Payments', '$600.00'], ['+ Purchases, Balance Transfers &amp; Other Charges', '$' + usd(-sum([...c1, ...c2]))], ['New Balance', '$' + usd(close)], ['Minimum Payment', '$25.00'], ['Payment Due Date', '12/26/2026']], [1])}
  <h2>Transactions</h2>${T(['Trans Date', 'Post Date', 'Reference Number', 'Description', 'Credits', 'Charges'], [...pay.map(t => [md(t.date), md(t.date), 'F3321', t.d, usd(t.amount), '']), ...c1.map(t => [md(t.date), md(t.date), 'F4412', t.d, '', usd(-t.amount)]), ['', '', '', 'TOTAL 1234 $162.45', '', ''], ...c2.map(t => [md(t.date), md(t.date), 'F5513', t.d, '', usd(-t.amount)]), ['', '', '', 'TOTAL 5678 $71.85', '', '']], [4, 5])}`);
  cases.push({ name: 'c36-card-credits-charges-cols-two-cards', kind: 'card', html, truth: lt(all) });
}

// ---------------------------------------------------------------- batch 3: card detection edges
// 37. Citi card with a Citi Flex Loan line in the account summary and the interest table
{
  const rows = [{ date: D(2), d: 'ONLINE PAYMENT, THANK YOU', amount: 650.00 }, { date: D(4), d: 'TRADER JOE S #552 BROOKLYN NY', amount: -61.44 }, { date: D(10), d: 'CITI FLEX LOAN 1 INSTALLMENT 3 OF 12', amount: -104.17 }, { date: D(15), d: 'CON EDISON NEW YORK NY', amount: -142.90 }, { date: D(22), d: 'UNIQLO SOHO NEW YORK NY', amount: -79.90 }];
  const prev = 650.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Citi Custom Cash Card</h1><div>Account number ending in: 7733 &nbsp; Billing Period: 11/01/26-11/30/26</div>
  ${TB([['Previous balance', '$' + usd(prev)], ['Payments', '-$650.00'], ['Credits', '-$0.00'], ['Purchases', '+$' + usd(61.44 + 142.90 + 79.90)], ['Citi Flex Loan', '+$104.17'], ['Fees', '+$0.00'], ['Interest', '+$0.00'], ['New balance', '$' + usd(close)], ['Minimum payment due', '$' + usd(41 + 104.17)], ['Payment due date', '12/27/26']], [1])}
  <h2>Account Summary</h2>${T(['Sale Date', 'Post Date', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}
  <h2>Citi Flex Loan Summary</h2>${TB([['Citi Flex Loan 1 original principal', '$1,250.00'], ['Remaining principal balance', '$937.53']], [1])}`);
  cases.push({ name: 'c37-citi-card-flex-loan', kind: 'card', html, truth: lt(rows) });
}

// 38. Apple Card-like: "Previous Total Balance" / "Total Balance", payments negative, Daily Cash shown per row
{
  const rows = [{ date: D(1), d: 'ACH Deposit Internet transfer from account ending in 4410', amount: 300.00 }, { date: D(3), d: 'UBER *TRIP HELP.UBER.COM CA', amount: -18.22 }, { date: D(9), d: 'APPLE.COM/BILL ONE APPLE PARK WAY CA', amount: -9.99 }, { date: D(17), d: 'WALGREENS #1123 CHICAGO IL', amount: -26.40 }];
  const prev = 300.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Apple Card</h1><div>Statement Nov 1 - Nov 30, 2026</div>
  ${TB([['Previous Total Balance', '$' + usd(prev)], ['Payments &amp; Credits', '-$300.00'], ['Charges', '+$' + usd(54.61)], ['Interest Charged', '+$0.00'], ['Total Balance', '$' + usd(close)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', 'Dec 31, 2026']], [1])}
  <h2>Transactions</h2>${T(['Date', 'Description', 'Daily Cash', 'Amount'], rows.map(t => [md(t.date) + '/2026', t.d, t.amount < 0 ? '2%  $' + usd(-t.amount * 0.02) : '', t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [2, 3])}`);
  cases.push({ name: 'c38-apple-card-daily-cash', kind: 'card', html, truth: lt(rows) });
}

// 39. Card overpaid this month: previous balance positive, new balance a credit (CR)
{
  const rows = [{ date: D(5), d: 'PAYMENT THANK YOU', amount: 500.00 }, { date: D(9), d: 'SAFEWAY #3341', amount: -61.20 }, { date: D(21), d: 'EXXONMOBIL 4410', amount: -38.80 }];
  const prev = 320.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Bank of America Customized Cash Rewards Visa Signature</h1><div>Account# 4400 1234 5678 9012 &nbsp; November 1 - November 30, 2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments and Other Credits', '-$500.00'], ['Purchases and Adjustments', '$100.00'], ['New Balance Total', '$' + usd(-close) + ' CR'], ['Total Minimum Payment Due', '$0.00'], ['Payment Due Date', '12/26/26']], [1])}
  <h2>Transactions</h2>${T(['Transaction Date', 'Posting Date', 'Description', 'Reference Number', 'Account Number', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, '2469216', '9012', t.amount > 0 ? '-' + usd(t.amount) : usd(-t.amount)]), [5])}`);
  cases.push({ name: 'c39-card-overpaid-cr-new-balance', kind: 'card', html, truth: lt(rows) });
}

// 40. Corporate travel account with no card wording at all (low realism probe)
{
  const rows = [{ date: D(3), d: 'PAYMENT RECEIVED', amount: 980.00 }, { date: D(6), d: 'MARRIOTT DENVER CO', amount: -412.50 }, { date: D(7), d: 'HERTZ RENT-A-CAR DENVER', amount: -188.12 }, { date: D(15), d: 'SOUTHWEST AIR 5262', amount: -301.40 }];
  const prev = 980.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>ACME CORP TRAVEL ACCOUNT</h1><div>Employee: JORDAN LEE &nbsp; Account Number XXXX-XXXX-XXXX-1234 &nbsp; Statement Closing Date 11/30/2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments', '$980.00'], ['New Activity', '$' + usd(-sum(rows.filter(r => r.amount < 0)))], ['New Balance', '$' + usd(close)], ['Due Date', '12/20/2026']], [1])}
  ${T(['Date', 'Description', 'Amount'], rows.map(t => [md(t.date) + '/26', t.d, t.amount > 0 ? '-' + usd(t.amount) : usd(-t.amount)]), [2])}`);
  cases.push({ name: 'c40-corporate-no-card-words', kind: 'card', html, truth: lt(rows) });
}

// 41. Credit-union Visa with "Beginning Balance"/"Ending Balance" wording and a share-account mention
{
  const rows = [{ date: D(2), d: 'PAYMENT - THANK YOU', amount: 200.00 }, { date: D(8), d: 'HY-VEE #1123 DES MOINES IA', amount: -54.33 }, { date: D(14), d: 'CASEYS #2210 ANKENY IA', amount: -41.00 }, { date: D(28), d: 'INTEREST CHARGE ON PURCHASES', amount: -3.12 }];
  const prev = 812.40, close = r2(prev - sum(rows));
  const html = doc(`<h1>Veridian Credit Union Visa Platinum</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Account ending 4411</div>
  ${TB([['Beginning Balance', '$' + usd(prev)], ['Payments', '-$200.00'], ['Purchases', '+$95.33'], ['Interest Charge', '+$3.12'], ['Ending Balance', '$' + usd(close)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/25/2026'], ['Credit Limit', '$5,000.00']], [1])}
  <div>Payments made from your Share Draft account post the same day.</div>
  ${T(['Trans Date', 'Post Date', 'Reference', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), '5543286', t.d, t.amount > 0 ? '-' + usd(t.amount) : usd(-t.amount)]), [4])}`);
  cases.push({ name: 'c41-cu-visa-beginning-ending', kind: 'card', html, truth: lt(rows) });
}

// 42. Savings with money-in / money-out totals only (no balances printed)
{
  const rows = [{ date: D(4), d: 'Transfer In from Checking', amount: 250.00 }, { date: D(18), d: 'Withdrawal to Checking', amount: -100.00 }, { date: D(30), d: 'Interest', amount: 0.88 }];
  const html = doc(`<h1>Capital One 360 Performance Savings</h1><div>Account ending 0911 &nbsp; Statement Period Nov 1 - Nov 30, 2026</div>
  ${TB([['Total deposits', '$250.88'], ['Total withdrawals', '$100.00']], [1])}
  ${T(['Date', 'Description', 'Category', 'Amount'], rows.map(t => [MON[10] + ' ' + +t.date.slice(8), t.d, t.amount > 0 ? 'Credit' : 'Debit', (t.amount < 0 ? '- ' : '+ ') + '$' + usd(Math.abs(t.amount))]), [3])}`);
  cases.push({ name: 'c42-savings-inout-totals-only', kind: 'bank', html, truth: lt(rows) });
}

// 37b. Same Citi card, loan wording only in the summary box (no separate loan table)
{
  const rows = [{ date: D(2), d: 'ONLINE PAYMENT, THANK YOU', amount: 650.00 }, { date: D(4), d: 'TRADER JOE S #552 BROOKLYN NY', amount: -61.44 }, { date: D(10), d: 'CITI FLEX LOAN 1 INSTALLMENT 3 OF 12', amount: -104.17 }, { date: D(15), d: 'CON EDISON NEW YORK NY', amount: -142.90 }, { date: D(22), d: 'UNIQLO SOHO NEW YORK NY', amount: -79.90 }];
  const prev = 650.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>Citi Custom Cash Card</h1><div>Account number ending in: 7733 &nbsp; Billing Period: 11/01/26-11/30/26</div>
  ${TB([['Previous balance', '$' + usd(prev)], ['Payments', '-$650.00'], ['Credits', '-$0.00'], ['Purchases', '+$' + usd(61.44 + 142.90 + 79.90)], ['Citi Flex Loan', '+$104.17'], ['Fees', '+$0.00'], ['Interest', '+$0.00'], ['New balance', '$' + usd(close)], ['Minimum payment due', '$' + usd(41 + 104.17)], ['Payment due date', '12/27/26']], [1])}
  <h2>Account Summary</h2>${T(['Sale Date', 'Post Date', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}`);
  cases.push({ name: 'c37b-citi-card-flex-loan-summary-only', kind: 'card', html, truth: lt(rows) });
}
// 37c. Store card whose summary names an installment plan principal ("Plan balance principal")
{
  const rows = [{ date: D(3), d: 'PAYMENT - THANK YOU', amount: 120.00 }, { date: D(9), d: 'BEST BUY 00412 DALLAS TX', amount: -349.99 }, { date: D(20), d: 'BEST BUY.COM 8003', amount: -24.99 }];
  const prev = 120.00, close = r2(prev - sum(rows));
  const html = doc(`<h1>My Best Buy Visa</h1><div>Account ending 2231 &nbsp; Statement closing date 11/30/2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments and Credits', '-$120.00'], ['Purchases', '+$374.98'], ['New Balance', '$' + usd(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/25/2026'], ['Promotional plan principal remaining', '$349.99']], [1])}
  ${T(['Tran Date', 'Post Date', 'Description', 'Amount'], rows.map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}`);
  cases.push({ name: 'c37c-store-visa-plan-principal', kind: 'card', html, truth: lt(rows) });
}
// 37d. Ordinary Chase card statement with a mortgage marketing message (no loan on the account)
{
  const pays = [{ date: D(14, 10), d: 'Payment Thank You - Web', amount: 402.18 }];
  const pur = [{ date: D(16, 10), d: 'WHOLEFDS AUS 10223 AUSTIN TX', amount: -96.12 }, { date: D(29, 10), d: 'AMAZON.COM*RT4 AMZN.COM/BILL WA', amount: -38.75 }, { date: D(4), d: 'SHELL OIL 57443 AUSTIN TX', amount: -44.10 }];
  const prev = 402.18, close = r2(prev - sum([...pays, ...pur]));
  const html = doc(`<h1>Chase Freedom Flex</h1><h2>ACCOUNT SUMMARY</h2>${TB([['Account Number: XXXX XXXX XXXX 1191', ''], ['Previous Balance', '$' + usd(prev)], ['Payment, Credits', '-$' + usd(402.18)], ['Purchases', '+$' + usd(-sum(pur))], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + usd(close)], ['Opening/Closing Date', '10/12/26 - 11/11/26'], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/08/26']], [1])}
  <div>Thinking about buying a home? Chase Home Lending has mortgage options for you. Visit chase.com/mortgage</div>
  <h2>ACCOUNT ACTIVITY</h2>${T(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [], [2])}
  <h2>PAYMENTS AND OTHER CREDITS</h2>${TB(pays.map(t => [md(t.date), t.d, '-' + usd(t.amount)]), [2])}
  <h2>PURCHASE</h2>${TB(pur.map(t => [md(t.date), t.d, usd(-t.amount)]), [2])}`);
  cases.push({ name: 'c37d-chase-card-mortgage-ad', kind: 'card', html, truth: lt([...pays, ...pur]) });
}
// 37e. Ordinary card statement with a savings-account marketing message
{
  const pays = [{ date: D(3), d: 'PAYMENT - THANK YOU', amount: 250.00 }];
  const pur = [{ date: D(6), d: 'KROGER #0412 COLUMBUS OH', amount: -72.15 }, { date: D(19), d: 'SPEEDWAY 0441 COLUMBUS OH', amount: -39.00 }];
  const prev = 250.00, close = r2(prev - sum([...pays, ...pur]));
  const html = doc(`<h1>Discover it Card</h1><div>Account ending in 6610 &nbsp; Open Date: Nov 1, 2026 - Close Date: Nov 30, 2026</div>
  ${TB([['Previous Balance', '$' + usd(prev)], ['Payments and Credits', '-$250.00'], ['Purchases', '+$111.15'], ['New Balance', '$' + usd(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', 'December 25, 2026']], [1])}
  <div>Earn more on your money with a Discover Online Savings account. No minimum deposit.</div>
  <h2>Transactions</h2>${T(['Trans. Date', 'Post Date', 'Description', 'Amount'], [...pays, ...pur].map(t => [md(t.date), md(t.date), t.d, t.amount > 0 ? '-$' + usd(t.amount) : '$' + usd(-t.amount)]), [3])}`);
  cases.push({ name: 'c37e-discover-card-savings-ad', kind: 'card', html, truth: lt([...pays, ...pur]) });
}
