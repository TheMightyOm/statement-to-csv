// cert39 synthetic statements. Each returns { name, type, html | pages, rows: [[isoDate, amount]] }.
// Amount convention: bank = money in +, money out -; card/liability = charges/advances +, payments/credits -.
import { doc, tbl, money, inr, handPages } from './lib.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = iso => iso.slice(5, 7) + '/' + iso.slice(8, 10);
const dMon = iso => iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1];
const monD = iso => MON[+iso.slice(5, 7) - 1] + ' ' + (+iso.slice(8, 10));
const dmyy = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4);
const $ = v => '$' + money(v);
const sum = a => Math.round(a.reduce((s, x) => s + x, 0) * 100) / 100;
const rows = list => list.map(t => [t[0], t[2]]);

export const statements = [];
const add = s => statements.push(s);

// 1. US checking, Chase-style sections with unsigned amounts, checks-paid table, fees, daily ending balance grid, page 2 continued heading.
{
  const dep = [['2026-11-03', 'Direct Deposit ACME CORP PAYROLL PPD ID: 1234567', 1850.00], ['2026-11-17', 'Direct Deposit ACME CORP PAYROLL PPD ID: 1234567', 1850.00], ['2026-11-21', 'Remote Online Deposit 1', 245.50]];
  const chk = [['2026-11-09', '1041', -250.00], ['2026-11-19', '1043', -160.00]];
  const wd = [['2026-11-02', 'Card Purchase 11/01 Shell Oil 57444 Houston TX Card 4421', -48.20], ['2026-11-04', 'Zelle Payment To Maria Lopez Jpm99b1', -120.00], ['2026-11-05', 'Card Purchase 11/04 HEB #221 Austin TX Card 4421', -134.77],
    ['2026-11-08', 'Recurring Card Purchase 11/07 Netflix.Com Netflix.Com CA Card 4421', -15.49], ['2026-11-10', 'Online Payment 1234 To Austin Energy', -142.18], ['2026-11-12', 'Card Purchase 11/11 Costco Whse #0681 Austin TX Card 4421', -211.43],
    ['2026-11-14', 'ATM Withdrawal 11/14 1100 Congress Ave Austin TX Card 4421', -200.00], ['2026-11-16', 'Chase Credit Crd Autopay PPD ID: 4760039224', -612.35], ['2026-11-20', 'Card Purchase 11/19 Target T-1022 Austin TX Card 4421', -66.12],
    ['2026-11-23', 'Venmo Payment 1029384756 Web ID: 3264681992', -80.00], ['2026-11-25', 'Card Purchase 11/24 Whole Foods Market Austin TX Card 4421', -92.61], ['2026-11-27', 'Geico Auto Pay PPD ID: 9700100005', -131.40]];
  const fee = [['2026-11-30', 'Monthly Service Fee', -12.00]];
  const open = 4210.55, all = [...dep, ...chk, ...wd, ...fee], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const sec = (title, list) => `<h2>${title}</h2>` + tbl([['DATE'], ['DESCRIPTION'], ['AMOUNT', 1]], [...list.map(t => [md(t[0]), t[1], $(Math.abs(t[2]))]), { tot: 1, cells: ['', 'Total ' + title.replace(/ \(continued\)/, ''), $(Math.abs(sum(list.map(x => x[2]))))] }]);
  const body = `<h1>Harbor National Bank</h1><div class="muted">November 1, 2026 through November 30, 2026 &nbsp; Primary Account: 000000917744421</div>
  <h2>CHECKING SUMMARY &nbsp; Total Checking</h2>${tbl([[''], ['INSTANCES', 1], ['AMOUNT', 1]], [['Beginning Balance', '', $(open)], ['Deposits and Additions', '3', money(sum(dep.map(x => x[2])))], ['Checks Paid', '2', '-' + money(Math.abs(sum(chk.map(x => x[2]))))], ['Electronic Withdrawals', '12', '-' + money(Math.abs(sum(wd.map(x => x[2]))))], ['Fees', '1', '-12.00'], ['Ending Balance', '18', $(close)]], 'style="width:60%"')}
  ${sec('DEPOSITS AND ADDITIONS', dep)}
  <h2>CHECKS PAID</h2>${tbl([['CHECK NO.'], ['DESCRIPTION'], ['DATE PAID'], ['AMOUNT', 1]], [...chk.map(t => [t[1] + ' ^', '', md(t[0]), $(Math.abs(t[2]))]), { tot: 1, cells: ['', 'Total Checks Paid', '', $(410)] }])}
  <div class="muted">^ An image of this check may be available for you to view on Chase.com.</div>
  ${sec('ELECTRONIC WITHDRAWALS', wd.slice(0, 7)).replace(/<tr class="tot">.*<\/tr>/, '')}
  <div class="pb"></div><div class="muted">November 1, 2026 through November 30, 2026 &nbsp; Primary Account: 000000917744421 &nbsp; Page 2 of 3</div>
  ${sec('ELECTRONIC WITHDRAWALS (continued)', wd.slice(7)).replace(/Total ELECTRONIC WITHDRAWALS[^<]*<\/td><td class="n">[^<]*/, 'Total Electronic Withdrawals</td><td class="n">' + $(Math.abs(sum(wd.map(x => x[2])))))}
  ${sec('FEES', fee)}
  <h2>DAILY ENDING BALANCE</h2>${tbl([['DATE'], ['AMOUNT', 1], ['DATE'], ['AMOUNT', 1], ['DATE'], ['AMOUNT', 1]], [['11/02', '4,162.35', '11/03', '6,012.35', '11/04', '5,892.35'], ['11/05', '5,757.58', '11/08', '5,742.09', '11/09', '5,492.09']])}
  <h2>SERVICE CHARGE SUMMARY</h2>${tbl([[''], ['NUMBER', 1]], [['Checks Paid / Debits', '14'], ['Deposits / Credits', '3'], ['Deposited Items', '1']], 'style="width:50%"')}`;
  add({ name: 'us-chase-sections-checks-2page', type: 'bank', html: doc(body), rows: rows(all) });
}

// 2. UK current account, HSBC-style: date only on first row of a day, balance only on the last row of a day, overdrawn "D" balances, BF/CF per page.
{
  const tx = [['2026-11-03', 'DD BRITISH GAS', -64.00], ['2026-11-03', 'VIS TESCO STORES 2231', -23.45], ['2026-11-03', ')))  PRET A MANGER', -6.85], ['2026-11-05', 'CR ACME LTD SALARY', 2140.00], ['2026-11-06', 'BP RENT J SMITH', -1450.00],
    ['2026-11-06', 'VIS AMAZON.CO.UK', -39.99], ['2026-11-10', 'DD COUNCIL TAX', -168.00], ['2026-11-12', 'ATM CASH NOTEMACHINE', -100.00], ['2026-11-12', 'VIS SAINSBURYS S/MKT', -54.10], ['2026-11-14', 'TFR SAVINGS 40-11-22 61234567', -300.00],
    ['2026-11-18', 'DD VODAFONE LTD', -32.00], ['2026-11-21', 'VIS UBER *TRIP', -14.20], ['2026-11-24', 'CR HMRC TAX REFUND', 212.40], ['2026-11-26', 'DD THAMES WATER', -41.75], ['2026-11-28', 'VIS ODEON CINEMAS', -18.50]];
  const open = 102.15; let bal = open; const lines = [];
  tx.forEach((t, i) => { bal = Math.round((bal + t[2]) * 100) / 100; const first = i === 0 || tx[i - 1][0] !== t[0], last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; lines.push({ t, first, last, bal }); });
  const fmtBal = b => money(Math.abs(b)) + (b < 0 ? ' D' : '');
  const row = x => [x.first ? dMon(x.t[0]) + ' 26' : '', x.t[1], x.t[2] < 0 ? money(-x.t[2]) : '', x.t[2] > 0 ? money(x.t[2]) : '', x.last ? fmtBal(x.bal) : ''];
  const H = [['Date'], ['Payment type and details'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1]];
  const cut = 8, cfBal = lines[cut - 1].bal;
  const close = bal;
  const body = `<h1>Your Statement</h1><div class="muted">Sort Code 40-11-22 &nbsp; Account Number 71234567 &nbsp; Bank Current Account</div><div>1 November to 30 November 2026</div>
  <div class="box">Account Summary<br>${tbl([[''], ['', 1]], [['Opening Balance', money(open)], ['Payments In', money(sum(tx.filter(x => x[2] > 0).map(x => x[2])))], ['Payments Out', money(-sum(tx.filter(x => x[2] < 0).map(x => x[2])))], ['Closing Balance', money(close)]])}</div>
  <h2>Your Bank Account details</h2>${tbl(H, [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', money(open)], ...lines.slice(0, cut).map(row), ['', 'BALANCE CARRIED FORWARD', '', '', fmtBal(cfBal)]])}
  <div class="pb"></div><div class="muted">Sort Code 40-11-22 &nbsp; Account Number 71234567 &nbsp; Sheet number 112</div>
  ${tbl(H, [['', 'BALANCE BROUGHT FORWARD', '', '', fmtBal(cfBal)], ...lines.slice(cut).map(row), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', fmtBal(close)]])}
  <div class="muted">Arranged overdraft limit 500.00. Your deposit is eligible for protection by the Financial Services Compensation Scheme.</div>`;
  add({ name: 'uk-hsbc-daygroup-overdrawn-bfcf', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 3. US card, Chase-style: horizontal summary, payment box, cash back box, sub-sections, interest row, YTD totals, APR table.
{
  const pay = [['2026-11-12', 'Payment Thank You - Web', -800.00], ['2026-11-15', 'AMAZON.COM RETURN SEATTLE WA', -25.00]];
  const pur = [['2026-11-02', 'STARBUCKS STORE 03311 AUSTIN TX', 6.45], ['2026-11-03', 'UBER *EATS PENDING SAN FRANCISCO CA', 32.18], ['2026-11-06', 'DELTA AIR LINES ATLANTA', 412.60], ['2026-11-09', 'SPOTIFY USA 877-7781161 NY', 11.99],
    ['2026-11-14', 'TRADER JOE S #432 AUSTIN TX', 88.12], ['2026-11-20', 'SHELL OIL 57444 AUSTIN TX', 52.30], ['2026-11-24', 'APPLE.COM/BILL 866-712-7753 CA', 36.46]];
  const intr = [['2026-11-25', 'PURCHASE INTEREST CHARGE', 18.45]];
  const open = 1200.00, all = [...pay, ...pur, ...intr], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const H = [['Date of Transaction'], ['Merchant Name or Transaction Description'], ['$ Amount', 1]];
  const r = t => [md(t[0]), t[1], money(t[2]).replace(/^-/, '-')];
  const body = `<h1>Freedom Unlimited</h1><div class="muted">Manage your account online at www.example.com</div>
  <div>Opening/Closing Date 10/29/26 - 11/28/26</div>
  ${tbl([['Previous Balance'], ['Payments'], ['Other Credits'], ['Purchases'], ['Fees Charged'], ['Interest Charged'], ['New Balance']], [[$(open), '-$800.00', '-$25.00', '+' + $(sum(pur.map(x => x[2]))), '+$0.00', '+$18.45', $(close)]])}
  <div class="box">PAYMENT INFORMATION<br>New Balance ${$(close)}<br>Minimum Payment Due $35.00<br>Payment Due Date 12/22/26<br>Credit Access Line $9,000<br>Available Credit $7,966</div>
  <div class="box">CASH BACK REWARDS<br>Previous cash back balance $38.80<br>Cash back earned this period +$6.40<br>Total cash back available $45.20</div>
  <h2>ACCOUNT ACTIVITY</h2>${tbl(H, [[{ t: 'PAYMENTS AND OTHER CREDITS', span: 3 }], ...pay.map(r), [{ t: 'PURCHASE', span: 3 }], ...pur.map(r), [{ t: 'FEES CHARGED', span: 3 }], { tot: 1, cells: ['', 'TOTAL FEES FOR THIS PERIOD', '$0.00'] }, [{ t: 'INTEREST CHARGED', span: 3 }], ...intr.map(r), { tot: 1, cells: ['', 'TOTAL INTEREST FOR THIS PERIOD', '$18.45'] }])}
  <h2>2026 Totals Year-to-Date</h2><div>Total fees charged in 2026 $0.00<br>Total interest charged in 2026 $120.30</div>
  <h2>INTEREST CHARGES</h2>${tbl([['Balance Type'], ['Annual Percentage Rate (APR)'], ['Balance Subject To Interest Rate', 1], ['Interest Charges', 1]], [['Purchases', '21.49%(v)(d)', '$1,050.00', '$18.45'], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -']])}`;
  add({ name: 'us-card-horizontal-cashback-interest', type: 'card', html: doc(body), rows: rows(all) });
}

// 4. UK card, Barclaycard-style: credits marked CR, everything else unmarked; min payment + credit limit; FX second line.
{
  const tx = [['2026-11-02', 'TFL TRAVEL CH LONDON', 8.10], ['2026-11-04', 'Payment received - thank you', -300.00], ['2026-11-05', 'HOTEL LE MARAIS PARIS', 212.46], ['2026-11-08', 'WAITROSE 812 LONDON', 46.22],
    ['2026-11-12', 'AMAZON.CO.UK REFUND', -15.99], ['2026-11-15', 'NETFLIX.COM', 10.99], ['2026-11-21', 'JOHN LEWIS OXFORD ST', 129.00], ['2026-11-27', 'Interest', 7.83]];
  const open = 512.30, close = Math.round((open + sum(tx.map(x => x[2]))) * 100) / 100;
  const r = t => [dMon(t[0]), t[1] + (t[1].startsWith('HOTEL') ? '<br><span class="muted">EUR 245.00 @ 1.1532 Non-Sterling Transaction Fee 6.19</span>' : ''), t[2] < 0 ? money(-t[2]) + ' CR' : money(t[2])];
  const body = `<h1>Your Barclaycard statement</h1><div class="muted">Statement date 28 Nov 2026 &nbsp; Account ending 4471</div><div>Statement period 29 Oct 2026 to 28 Nov 2026</div>
  <div class="box">Previous balance £${money(open)}<br>New balance £${money(close)}<br>Minimum payment £25.00<br>Payment due date 23 Dec 2026<br>Credit limit £3,000.00</div>
  <h2>Your transactions</h2>${tbl([['Date'], ['Description'], ['Amount', 1]], tx.map(r))}
  <div class="muted">Interest rates: Purchases 24.9% p.a. (variable). Cash 27.9% p.a. (variable).</div>`;
  add({ name: 'uk-barclaycard-cr-fx-line', type: 'card', html: doc(body), rows: rows(tx) });
}

// 5. Canadian chequing, RBC-style: opening/closing rows in table, daily balance, linked Visa box with min payment, e-Transfers.
{
  const tx = [['2026-10-16', 'e-Transfer sent J Tremblay', -150.00], ['2026-10-16', 'Payroll Deposit ACME INC', 1550.00], ['2026-10-20', 'Online Banking transfer - 4521 to savings', -400.00], ['2026-10-22', 'Interac purchase - 1123 LOBLAWS', -96.44],
    ['2026-10-27', 'RBC VISA payment - Visa 4521', -612.10], ['2026-10-30', 'Payroll Deposit ACME INC', 1550.00], ['2026-11-02', 'Monthly fee', -4.00], ['2026-11-05', 'Pre-authorized payment HYDRO ONE', -118.20], ['2026-11-05', 'e-Transfer received M Roy', 75.00], ['2026-11-12', 'Withdrawal ATM 2231', -100.00]];
  const open = 2345.67; let bal = open; const out = [['15 Oct', 'Opening balance', '', '', money(open)]];
  tx.forEach((t, i) => { bal = Math.round((bal + t[2]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; const first = i === 0 || tx[i - 1][0] !== t[0]; out.push([first ? dMon(t[0]).replace(/^0/, '') : '', t[1], t[2] < 0 ? money(-t[2]) : '', t[2] > 0 ? money(t[2]) : '', last ? money(bal) : '']); });
  out.push(['14 Nov', 'Closing balance', '', '', money(bal)]);
  const body = `<h1>Your account statement</h1><div class="muted">Royal Example Bank &nbsp; Day to Day Banking &nbsp; From October 15, 2026 to November 14, 2026</div>
  <div class="box">Summary of your account<br>Your opening balance on October 15, 2026 $${money(open)}<br>Total deposits into your account + ${money(sum(tx.filter(x => x[2] > 0).map(x => x[2])))}<br>Total withdrawals from your account - ${money(-sum(tx.filter(x => x[2] < 0).map(x => x[2])))}<br>Your closing balance on November 14, 2026 = $${money(bal)}</div>
  <div class="box">Your linked RBC Visa card ending 4521<br>Minimum payment due $10.00<br>Payment due date Nov 30, 2026</div>
  <h2>Details of your account activity</h2>${tbl([['Date'], ['Description'], ['Withdrawals ($)', 1], ['Deposits ($)', 1], ['Balance ($)', 1]], out)}`;
  add({ name: 'ca-rbc-chequing-linked-visa-box', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 6. Australian bank, CommBank-style: balances with CR, horizontal summary, OPENING/CLOSING BALANCE rows, BSB.
{
  const tx = [['2026-11-02', 'Transfer To J Citizen NetBank Rent', -480.00], ['2026-11-03', 'Woolworths 1234 Sydney AU Card xx4411 Value Date: 01/11/2026', -87.35], ['2026-11-07', 'Salary ACME PTY LTD', 2650.00], ['2026-11-09', 'Direct Debit 123456 TELSTRA', -89.00],
    ['2026-11-15', 'Transfer from Savings xx9910', 300.00], ['2026-11-18', 'Coles 0771 Bondi AU Card xx4411', -64.20], ['2026-11-23', 'BPAY AGL ENERGY', -212.44], ['2026-11-29', 'Account Fee', -4.00]];
  const open = 1234.56; let bal = open; const out = [['01 Nov 2026', 'OPENING BALANCE', '', '', '$' + money(open) + ' CR']];
  for (const t of tx) { bal = Math.round((bal + t[2]) * 100) / 100; out.push([dMon(t[0]), t[1], t[2] < 0 ? money(-t[2]) : '', t[2] > 0 ? '$' + money(t[2]) : '', '$' + money(bal) + ' CR']); }
  out.push(['30 Nov 2026', 'CLOSING BALANCE', '', '', '$' + money(bal) + ' CR']);
  const body = `<h1>Smart Access</h1><div class="muted">Example Bank of Australia &nbsp; BSB 062-000 &nbsp; Account Number 1234 5678 &nbsp; Period 1 Nov 2026 - 30 Nov 2026</div>
  ${tbl([['Opening balance'], ['Total debits'], ['Total credits'], ['Closing balance']], [['$' + money(open) + ' CR', '$' + money(-sum(tx.filter(x => x[2] < 0).map(x => x[2]))), '$' + money(sum(tx.filter(x => x[2] > 0).map(x => x[2]))), '$' + money(bal) + ' CR']], 'style="width:70%"')}
  <h2>Transactions</h2>${tbl([['Date'], ['Transaction'], ['Debit', 1], ['Credit', 1], ['Balance', 1]], out)}`;
  add({ name: 'au-commbank-cr-balances', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 7. Indian bank, HDFC-style: Chq/Ref and Value Dt columns, Indian grouping, wrapped UPI narrations, summary at the end.
{
  const tx = [['2026-11-01', 'UPI-RAHUL SHARMA-RAHUL@OKAXIS-|AXIS0001234-612345678901-RENT', '0000612345678901', -18000.00], ['2026-11-03', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT|LTD-SALARY NOV', 'HDFCN52026110312', 125000.00],
    ['2026-11-05', 'POS 416021XXXXXX1234 BIG BAZAAR', '0000000000000000', -3245.60], ['2026-11-09', 'ACH D- TP ACH ICICI PRU-1234567', '0000000123456789', -5000.00], ['2026-11-12', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-|612987654321-UPI', '0000612987654321', -487.00],
    ['2026-11-19', 'IMPS-612345-PRIYA K-SBIN-XXXXXXX4455-GIFT', '0000612345000111', 2500.00], ['2026-11-25', 'ATW-416021XXXXXX1234-S1ANMU01-MUMBAI', '0000000000004455', -10000.00], ['2026-11-30', 'CREDIT INTEREST CAPITALISED', '000000000000000', 312.00]];
  const open = 45210.75; let bal = open; const out = [];
  for (const t of tx) { bal = Math.round((bal + t[3]) * 100) / 100; const [a, b] = t[1].split('|'); out.push([dmyy(t[0]), a + (b ? '<br>' + b : ''), t[2], dmyy(t[0]), t[3] < 0 ? inr(-t[3]) : '', t[3] > 0 ? inr(t[3]) : '', inr(bal)]); }
  const dr = -sum(tx.filter(x => x[3] < 0).map(x => x[3])), cr = sum(tx.filter(x => x[3] > 0).map(x => x[3]));
  const body = `<h1>HDFC BANK LIMITED</h1><div class="muted">Account Branch: ANDHERI WEST &nbsp; IFSC: HDFC0000123 &nbsp; Account No: 50100123456789 &nbsp; Currency: INR</div><div>Statement From : 01/11/2026 To : 30/11/2026</div>
  ${tbl([['Date'], ['Narration'], ['Chq./Ref.No.'], ['Value Dt'], ['Withdrawal Amt.', 1], ['Deposit Amt.', 1], ['Closing Balance', 1]], out)}
  <h2>STATEMENT SUMMARY :-</h2>${tbl([['Opening Balance', 1], ['Dr Count', 1], ['Cr Count', 1], ['Debits', 1], ['Credits', 1], ['Closing Bal', 1]], [[inr(open), '5', '3', inr(dr), inr(cr), inr(bal)]])}
  <div class="muted">Generated On: 01/12/2026 Generated By: 12345678 Requesting Branch Code: NET</div>`;
  add({ name: 'in-hdfc-wrapped-upi', type: 'bank', html: doc(body), rows: tx.map(t => [t[0], t[3]]) });
}

// 8. Combined checking + savings, Wells Fargo-style, with transfer between them and per-account summaries.
{
  const ck = [['2026-11-03', 'ACME Payroll Dir Dep 261103', 2100.00], ['2026-11-05', 'Online Transfer to Way2Save Savings xxxxxx9910 Ref #IB0ABC', -200.00], ['2026-11-09', 'Purchase authorized on 11/08 Safeway #1711 Oakland CA Card 7712', -76.30], ['2026-11-16', 'PG&E Web Online Payment 261116', -144.18]];
  const sv = [['2026-11-05', 'Online Transfer From Everyday Checking xxxxxx4421 Ref #IB0ABC', 200.00], ['2026-11-30', 'Interest Payment', 0.42]];
  const mk = (title, num, open, list) => { let b = open; const out = list.map((t, i) => { b = Math.round((b + t[2]) * 100) / 100; return [md(t[0]), t[1], t[2] > 0 ? money(t[2]) : '', t[2] < 0 ? money(-t[2]) : '', i === list.length - 1 || list[i + 1][0] !== t[0] ? money(b) : '']; });
    return { b, html: `<h2>${title}</h2><div class="muted">Account number: ${num}</div>${tbl([[''], ['', 1]], [['Beginning balance on 11/1', $(open)], ['Deposits/Additions', money(sum(list.filter(x => x[2] > 0).map(x => x[2])))], ['Withdrawals/Subtractions', '- ' + money(-sum(list.filter(x => x[2] < 0).map(x => x[2])))], ['Ending balance on 11/30', $(Math.round((open + sum(list.map(x => x[2]))) * 100) / 100)]], 'style="width:55%"')}
    <h2>Transaction history</h2>${tbl([['Date'], ['Description'], ['Deposits/ Additions', 1], ['Withdrawals/ Subtractions', 1], ['Ending daily balance', 1]], out)}` }; };
  const a = mk('Everyday Checking', '1234564421', 1580.22, ck), b = mk('Way2Save Savings', '1234569910', 5000.00, sv);
  const body = `<h1>Combined statement of accounts</h1><div class="muted">November 1, 2026 - November 30, 2026</div>${a.html}<div class="pb"></div>${b.html}`;
  add({ name: 'us-combined-checking-savings', type: 'bank', expectAmber: true, html: doc(body), rows: rows([...ck, ...sv]) });
}

// 9. HELOC with Advances / Payments / Balance columns and a finance charge row.
{
  const tx = [['2026-11-04', 'Advance - Online transfer to checking', 2000.00], ['2026-11-15', 'Payment - Thank you', -425.00], ['2026-11-28', 'Finance charge', 98.12]];
  const open = 12500.00; let b = open; const out = [['11/01', 'Previous balance', '', '', money(open)]];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; out.push([md(t[0]), t[1], t[2] > 0 ? money(t[2]) : '', t[2] < 0 ? money(-t[2]) : '', money(b)]); }
  const body = `<h1>Home Equity Line of Credit</h1><div class="muted">Statement period 11/01/2026 to 11/30/2026 &nbsp; Account ending 3301</div>
  <div class="box">Credit limit $50,000.00<br>Previous balance $${money(open)}<br>New balance $${money(b)}<br>Minimum payment due $310.00<br>Payment due date 12/25/2026</div>
  ${tbl([['Date'], ['Description'], ['Advances', 1], ['Payments', 1], ['Balance', 1]], out)}`;
  add({ name: 'us-heloc-advances-payments', type: 'liability', expectAmber: true, html: doc(body), rows: rows(tx) });
}

// 10. Neobank checking (single signed amount column, no running balance) with a credit-builder card box on separate lines.
{
  const tx = [['2026-11-02', 'Direct deposit ACME LOGISTICS', 1480.00], ['2026-11-03', 'Transfer to Credit Builder', -120.00], ['2026-11-06', 'Walmart Supercenter #4412', -84.19], ['2026-11-10', 'Round Up transfer', -3.81], ['2026-11-13', 'Cash App*JOHN DOE', -40.00],
    ['2026-11-16', 'Direct deposit ACME LOGISTICS', 1480.00], ['2026-11-20', 'Comcast Xfinity', -79.99], ['2026-11-26', 'ATM withdrawal fee refund', 2.50]];
  const open = 210.04, close = Math.round((open + sum(tx.map(x => x[2]))) * 100) / 100;
  const body = `<h1>Spending Account Statement</h1><div class="muted">Member since 2023 &nbsp; Account number ****8812 &nbsp; Statement period November 1 - November 30, 2026</div>
  <div class="box">Beginning balance $${money(open)}<br>Deposits $${money(sum(tx.filter(x => x[2] > 0).map(x => x[2])))}<br>Withdrawals $${money(-sum(tx.filter(x => x[2] < 0).map(x => x[2])))}<br>Ending balance $${money(close)}</div>
  <div class="box">Credit Builder Visa<br>Statement balance $120.00<br>Minimum payment due $0.00<br>Payment due date December 15, 2026<br>Available to spend $380.00</div>
  <h2>Transactions</h2>${tbl([['Transaction Date'], ['Description'], ['Type'], ['Amount', 1]], tx.map(t => [md(t[0]) + '/2026', t[1], t[2] < 0 ? 'Withdrawal' : 'Deposit', (t[2] < 0 ? '-$' : '$') + money(Math.abs(t[2]))]))}`;
  add({ name: 'us-neobank-credit-builder-box', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 11. Store card, Synchrony-style: unsigned sections "Payments, Credits and Adjustments" / "Purchases and Other Debits", promo plan table, cash back.
{
  const cr = [['2026-11-08', 'PAYMENT - THANK YOU', -300.00], ['2026-11-19', 'RETURN HOME DECOR #0231', -45.00]];
  const pu = [['2026-11-02', 'HOME DECOR #0231 AUSTIN TX', 212.33], ['2026-11-11', 'HOME DECOR ONLINE ORDER 55120', 189.00], ['2026-11-25', 'HOME DECOR #0231 AUSTIN TX', 111.00]];
  const open = 820.40, all = [...cr, ...pu], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const H = [['Tran Date'], ['Reference Number'], ['Description'], ['Amount', 1]];
  const r = (t, i) => [md(t[0]), 'P93410' + (5500 + i) + 'XYZ', t[1], money(Math.abs(t[2]))];
  const body = `<h1>Home Decor Credit Card</h1><div class="muted">Account Number ending in 7731 &nbsp; Statement Closing Date 11/28/2026 &nbsp; Billing Cycle from 10/29/2026 to 11/28/2026</div>
  ${tbl([['Summary of Account Activity'], ['', 1]], [['Previous Balance', $(open)], ['(-) Payments', $(300)], ['(-) Other Credits', $(45)], ['(+) Purchases/Debits', $(sum(pu.map(x => x[2])))], ['(+) Fees Charged', '$0.00'], ['(+) Interest Charged', '$0.00'], ['New Balance', $(close)]], 'style="width:55%"')}
  <div class="box">Payment Information<br>New Balance ${$(close)}<br>Total Minimum Payment Due $41.00<br>Payment Due Date 12/23/2026<br>Credit Limit $3,500.00</div>
  <div class="box">Your Cash Back<br>Cash back earned this cycle $4.20<br>Rewards balance $16.80</div>
  <h2>Payments, Credits and Adjustments</h2>${tbl(H, cr.map(r))}
  <h2>Purchases and Other Debits</h2>${tbl(H, pu.map(r))}
  <h2>Your Plans</h2>${tbl([['Promotion Type'], ['Promotion Start Date'], ['Promotion Expiration Date'], ['Plan Balance', 1]], [['No Interest if Paid in Full 12 months', '06/02/2026', '06/02/2027', '$400.00']])}`;
  add({ name: 'store-card-unsigned-sections-plans', type: 'card', html: doc(body), rows: rows(all) });
}

// 12. Corporate card, Amex-style: per-cardmember blocks with "Total for" subtotals, autopay credit, FX detail lines.
{
  const pay = [['2026-11-10', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -3402.11]];
  const jane = [['2026-11-03', 'UNITED AIRLINES HOUSTON TX', 684.20], ['2026-11-04', 'MARRIOTT CHICAGO IL', 512.76], ['2026-11-05', 'LYFT *RIDE CHICAGO IL', 38.15]];
  const john = [['2026-11-12', 'ZOOM.US 888-799-9666 CA', 149.90], ['2026-11-18', 'HILTON LONDON KENSINGTON LONDON GB', 402.31], ['2026-11-19', 'CREDIT: HILTON LONDON KENSINGTON', -50.00]];
  const open = 3402.11, all = [...pay, ...jane, ...john], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const H = [['Date'], ['Description'], ['Amount', 1]];
  const r = t => [md(t[0]) + '/26', t[1] + (t[1].startsWith('HILTON LONDON KENSINGTON LONDON') ? '<br><span class="muted">305.50 Pounds Sterling</span>' : ''), (t[2] < 0 ? '-' : '') + $(Math.abs(t[2]))];
  const body = `<h1>Corporate Card</h1><div class="muted">ACME INDUSTRIES INC &nbsp; Closing Date 11/28/26 &nbsp; Account Ending 1-01005</div>
  <div class="box">Previous Balance ${$(open)}<br>Payments/Credits -${$(3452.11)}<br>New Charges +${$(sum([...jane, john[0], john[1]].map(x => x[2])))}<br>New Balance ${$(close)}<br>Payment Due Date 12/23/26</div>
  <h2>Payments</h2>${tbl(H, pay.map(r))}
  <h2>New Charges</h2><div>JANE DOE &nbsp; Card Ending 1-01005</div>${tbl(H, [...jane.map(r), { tot: 1, cells: ['', 'Total for JANE DOE', $(sum(jane.map(x => x[2])))] }])}
  <div>JOHN ROE &nbsp; Card Ending 1-01013</div>${tbl(H, [...john.map(r), { tot: 1, cells: ['', 'Total for JOHN ROE', $(sum(john.map(x => x[2])))] }])}`;
  add({ name: 'amex-corporate-cardmembers', type: 'card', html: doc(body), rows: rows(all) });
}

// 13. US checking with running balance; page 2 has no heading and is laid out narrower; wrapped descriptions.
{
  const tx = []; const descs = ['POS PURCHASE KROGER #512', 'ACH DEBIT VERIZON WIRELESS', 'MOBILE DEPOSIT REF 88123', 'POS PURCHASE CVS/PHARMACY 0412', 'ACH CREDIT IRS TREAS 310 TAX REF', 'CHECK 2211', 'ONLINE TRANSFER TO SAVINGS ****9910 CONF 55A1', 'POS PURCHASE AMAZON MKTPL*2K4', 'ACH DEBIT STATE FARM INS', 'ATM WITHDRAWAL 1200 MAIN ST'];
  const amts = [-54.12, -88.40, 350.00, -21.75, 1204.00, -95.00, -500.00, -33.99, -142.60, -60.00];
  for (let i = 0; i < 20; i++) tx.push([`2026-11-${String(2 + i).padStart(2, '0')}`, descs[i % 10] + (i % 4 === 3 ? '|ADDITIONAL DETAIL LINE ' + i : ''), amts[i % 10] + (i >= 10 ? -1 : 0)]);
  const open = 2500.00; let b = open; const out = [];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; const [x, y] = t[1].split('|'); out.push([md(t[0]), x + (y ? '<br>' + y : ''), (t[2] < 0 ? '-' : '') + money(Math.abs(t[2])), money(b)]); }
  const H = [['Date'], ['Description'], ['Amount', 1], ['Balance', 1]];
  const body = `<h1>Midwest Community Bank</h1><div class="muted">Statement Period: 11/01/2026 - 11/30/2026 &nbsp; Checking Account ****2211</div>
  <div>Beginning Balance on 11/01/2026 $${money(open)} &nbsp;&nbsp; Ending Balance on 11/30/2026 $${money(b)}</div>
  ${tbl(H, out.slice(0, 12))}<div class="pb"></div><div class="muted">Checking Account ****2211 &nbsp; Page 2</div>
  <table style="width:80%;margin-left:40px">${out.slice(12).map(rw => `<tr>${rw.map((c, i) => `<td${i >= 2 ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  add({ name: 'us-multipage-noheading-shifted', type: 'bank', html: doc(body), rows: tx.map(t => [t[0], t[2]]) });
}

// 14. Credit union share savings with dividend rows, YTD lines, APY line and a pending section after the table.
{
  const tx = [['2026-11-05', 'Deposit Shared Branch', 400.00], ['2026-11-14', 'Withdrawal Transfer to Share Draft 0001', -250.00], ['2026-11-30', 'Dividend Earned', 1.37]];
  const open = 6120.11; let b = open; const out = [['11/01', 'Previous Balance', '', '', money(open)]];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; out.push([md(t[0]), t[1], t[2] < 0 ? money(-t[2]) : '', t[2] > 0 ? money(t[2]) : '', money(b)]); }
  out.push(['11/30', 'Ending Balance', '', '', money(b)]);
  const body = `<h1>Lakeshore Federal Credit Union</h1><div class="muted">Member Number 0088123 &nbsp; Statement Period 11/01/2026 thru 11/30/2026</div>
  <h2>Regular Share Savings 0000</h2>${tbl([['Date'], ['Transaction Description'], ['Withdrawals', 1], ['Deposits', 1], ['Balance', 1]], out)}
  <div>Dividends paid year to date 14.12<br>Annual Percentage Yield Earned 0.25% from 11/01/2026 through 11/30/2026</div>
  <h2>Pending Transactions</h2>${tbl([['Date'], ['Description'], ['Amount', 1]], [['11/30', 'Pending Deposit Mobile', '125.00'], ['11/30', 'Pending Withdrawal ATM', '-40.00']])}`;
  add({ name: 'cu-share-savings-dividend-pending', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 15. Checking with unsigned sections including "Account Transfers" (money out to other accounts) and "Other Credits".
{
  const dep = [['2026-11-01', 'Deposit Payroll ACME', 1900.00]];
  const oc = [['2026-11-14', 'Interest Credit', 0.88]];
  const tr = [['2026-11-03', 'Transfer to Savings Acct 9910', -500.00], ['2026-11-20', 'Transfer to Brokerage Acct 7765', -250.00]];
  const wd = [['2026-11-05', 'Debit Card Purchase KROGER', -61.20], ['2026-11-12', 'ACH Debit AT&T MOBILITY', -85.00]];
  const open = 980.00, all = [...dep, ...oc, ...tr, ...wd], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const sec = (t, l) => `<h2>${t}</h2>` + tbl([['Date'], ['Description'], ['Amount', 1]], l.map(x => [md(x[0]), x[1], money(Math.abs(x[2]))]));
  const body = `<h1>First Lakes Bank</h1><div class="muted">Statement Period 11/01/2026 to 11/30/2026 &nbsp; Personal Checking xxxx5512</div>
  <div>Beginning Balance $${money(open)} &nbsp; Ending Balance $${money(close)}</div>${sec('Deposits', dep)}${sec('Other Credits', oc)}${sec('Account Transfers', tr)}${sec('Withdrawals', wd)}`;
  add({ name: 'us-unsigned-sections-account-transfers', type: 'bank', html: doc(body), rows: rows(all) });
}

// 16. Auto lease statement: Charges / Payments / Balance with a late charge.
{
  const tx = [['2026-11-01', 'Monthly lease payment due', 489.00], ['2026-11-01', 'Sales tax', 34.23], ['2026-11-18', 'Late charge', 25.00], ['2026-11-20', 'Payment received - thank you', -548.23]];
  const open = 0.00; let b = open; const out = [['11/01', 'Beginning balance', '', '', money(open)]];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; out.push([md(t[0]), t[1], t[2] > 0 ? money(t[2]) : '', t[2] < 0 ? money(-t[2]) : '', money(b)]); }
  const body = `<h1>Example Auto Lease Services</h1><div class="muted">Lease account 88-1100-221 &nbsp; Statement date 11/30/2026 &nbsp; Billing period 11/01/2026 - 11/30/2026</div>
  <div class="box">Amount due $523.23<br>Payment due date 12/01/2026<br>Remaining lease payments 21</div>
  ${tbl([['Date'], ['Description'], ['Charges', 1], ['Payments', 1], ['Balance', 1]], out)}`;
  add({ name: 'auto-lease-charges-payments', type: 'liability', expectAmber: true, html: doc(body), rows: rows(tx) });
}

// 17. Checking with Debits/Credits/Balance, overdraft fee, a checks-paid summary table repeating checks, and a Reg DD fee box.
{
  const tx = [['2026-11-02', 'Check 1052', -150.00], ['2026-11-04', 'ACH Credit SSA TREAS 310', 1420.00], ['2026-11-06', 'Check 1053', -82.50], ['2026-11-09', 'POS Debit DOLLAR GENERAL', -24.15], ['2026-11-13', 'Overdraft Fee', -35.00], ['2026-11-20', 'Check 1055', -300.00]];
  const open = 120.00; let b = open; const out = [];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; out.push([md(t[0]), t[1], t[2] < 0 ? money(-t[2]) : '', t[2] > 0 ? money(t[2]) : '', money(b)]); }
  const body = `<h1>Prairie State Bank</h1><div class="muted">Statement Period 11/01/2026 through 11/30/2026 &nbsp; Checking Account Number xxxx3380</div>
  <div>Beginning Balance ${$(open)} &nbsp; Ending Balance ${$(b)}</div>
  <h2>Account Activity</h2>${tbl([['Date'], ['Description'], ['Debits', 1], ['Credits', 1], ['Balance', 1]], out)}
  <h2>Checks Paid</h2>${tbl([['Check No.'], ['Date Paid'], ['Amount', 1]], tx.filter(t => t[1].startsWith('Check')).map(t => [t[1].slice(6), md(t[0]), money(-t[2])]))}
  ${tbl([[''], ['Total for this period', 1], ['Total year-to-date', 1]], [['Total Overdraft Fees', '$35.00', '$70.00'], ['Total Returned Item Fees', '$0.00', '$0.00']], 'style="width:70%"')}`;
  add({ name: 'us-checks-summary-regdd-box', type: 'bank', html: doc(body), rows: rows(tx) });
}

// 18. Apple Card-style: Payments table and Transactions table with a Daily Cash column (percentage + cash amount) left of Amount.
{
  const pay = [['2026-11-10', 'ACH Deposit Internet transfer from account ending in 5555', -650.00]];
  const tr = [['2026-11-02', 'APPLE STORE FIFTH AVENUE NEW YORK NY', 129.00, '3%'], ['2026-11-05', 'UBER EATS SAN FRANCISCO CA', 27.40, '2%'], ['2026-11-12', 'WALGREENS #3321 NEW YORK NY', 18.66, '2%'], ['2026-11-21', 'TARGET 00012 BROOKLYN NY', 74.10, '1%']];
  const open = 812.55, all = [...pay, ...tr.map(t => t.slice(0, 3))], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const body = `<h1>Apple Card Monthly Statement</h1><div class="muted">Nov 1 &mdash; Nov 30, 2026</div>
  <div class="box">Previous Monthly Balance $${money(open)}<br>Payments &amp; Credits -$650.00<br>New Charges $${money(sum(tr.map(x => x[2])))}<br>Total Balance $${money(close)}<br>Minimum Payment Due $25.00<br>Payment Due Dec 31, 2026</div>
  <h2>Payments</h2>${tbl([['Date'], ['Description'], ['Amount', 1]], pay.map(t => [md(t[0]) + '/2026', t[1], '-$' + money(650)]))}
  <h2>Transactions</h2>${tbl([['Date'], ['Description'], ['Daily Cash', 1], [''], ['Amount', 1]], tr.map(t => [md(t[0]) + '/2026', t[1], t[3], '$' + money(Math.round(t[2] * parseInt(t[3])) / 100), '$' + money(t[2])]))}`;
  add({ name: 'apple-card-daily-cash-column', type: 'card', html: doc(body), rows: rows(all) });
}

// 19. Indian credit card (HDFC-style): "Cr" marks on credits, Total Dues, Minimum Amount Due, reward points box.
{
  const tx = [['2026-11-03', 'AMAZON PAY INDIA PVT LTD BANGALORE', 2499.00], ['2026-11-06', 'NETBANKING TRANSFER (Ref# 0000000123) PAYMENT RECEIVED', -18450.00], ['2026-11-09', 'SWIGGY BANGALORE', 612.50], ['2026-11-15', 'IRCTC WEB NEW DELHI', 1830.25], ['2026-11-22', 'CASHBACK CREDIT', -125.00], ['2026-11-27', 'IGST-CI@18%', 45.00]];
  const open = 18450.00, close = Math.round((open + sum(tx.map(x => x[2]))) * 100) / 100;
  const body = `<h1>HDFC Bank Credit Card Statement</h1><div class="muted">Card No: 4893 XXXX XXXX 1234 &nbsp; Statement Date: 28/11/2026 &nbsp; Billing Period 29/10/2026 - 28/11/2026</div>
  ${tbl([['Opening Balance', 1], ['Payment/Credits', 1], ['Purchase/Debits', 1], ['Finance Charges', 1], ['Total Dues', 1]], [[inr(open), inr(18575), inr(4986.75), '0.00', inr(close)]])}
  <div class="box">Payment Due Date 18/12/2026<br>Total Dues ${inr(close)}<br>Minimum Amount Due 250.00<br>Credit Limit 2,00,000.00</div>
  <div class="box">Reward Points Summary<br>Opening Balance 1,240 &nbsp; Earned 96 &nbsp; Closing Balance 1,336</div>
  <h2>Domestic Transactions</h2>${tbl([['Date'], ['Transaction Description'], ['Amount (in Rs.)', 1]], tx.map(t => [dmyy(t[0]).replace(/\/(\d\d)$/, '/20$1'), t[1], inr(Math.abs(t[2])) + (t[2] < 0 ? ' Cr' : '')]))}`;
  add({ name: 'in-hdfc-credit-card-cr', type: 'card', html: doc(body), rows: rows(tx) });
}

// 20. Hand-placed: UK NatWest-style, brought-forward only (no labelled opening/closing), page 2 starts with BROUGHT FORWARD.
{
  const tx = [['2026-11-02', 'Card Transaction BOOTS 1123', -12.49], ['2026-11-04', 'Automated Credit ACME LTD', 1890.00], ['2026-11-06', 'Direct Debit SKY DIGITAL', -45.00], ['2026-11-10', 'OnLine Transaction RENT', -950.00], ['2026-11-15', 'Cash Withdrawal LINK', -60.00], ['2026-11-22', 'Card Transaction ASDA', -77.31]];
  let b = 640.20; const p1 = [[760, [40, 'Statement 1 Nov 2026 to 30 Nov 2026']], [745, [40, 'Select Account  Sort Code 60-00-01  Account No 12345678']], [720, [40, 'Date', 20], [100, 'Description', 50], [330, 'Paid In(£)', 40], [400, 'Withdrawn(£)', 50], [480, 'Balance(£)', 45]], [705, [40, '01 NOV 2026', 50], [100, 'BROUGHT FORWARD', 80], [490, money(b), 35]]];
  let y = 690; const out = [p1, []]; let pg = 0;
  tx.forEach((t, i) => { if (i === 3) { b = b; pg = 1; out[1].push([760, [40, 'Date', 20], [100, 'Description', 50], [330, 'Paid In(£)', 40], [400, 'Withdrawn(£)', 50], [480, 'Balance(£)', 45]]); out[1].push([745, [40, dMon(tx[2][0]).toUpperCase() + ' 2026', 50], [100, 'BROUGHT FORWARD', 80], [490, money(b), 35]]); y = 730; }
    b = Math.round((b + t[2]) * 100) / 100; const s = money(Math.abs(t[2]));
    out[pg].push([y, [40, dMon(t[0]).toUpperCase() + ' 2026', 50], [100, t[1], t[1].length * 4.4], t[2] > 0 ? [365 - s.length * 4.6 + 5, s] : [445 - s.length * 4.6, s], [525 - money(b).length * 4.6, money(b)]]); y -= 15; });
  add({ name: 'hand-uk-natwest-brought-forward', type: 'bank', pages: handPages(out), rows: rows(tx) });
}

// 21. Hand-placed: newest-first online activity printout, deposits/withdrawals + ending daily balance, no opening/closing labels.
{
  const tx = [['2026-11-03', 'ZELLE FROM ANNA K', 60.00], ['2026-11-05', 'PURCHASE SAFEWAY', -44.10], ['2026-11-05', 'PURCHASE SHELL', -38.00], ['2026-11-09', 'PAYROLL ACME', 1600.00], ['2026-11-12', 'RENT PAYMENT CHECK 301', -1350.00], ['2026-11-14', 'NETFLIX', -15.49]];
  let b = 400.00; const bals = tx.map(t => (b = Math.round((b + t[2]) * 100) / 100));
  const lines = [[770, [40, 'Account activity  Everyday Checking ...4421  as of 11/15/2026']], [750, [40, 'Date', 20], [100, 'Description', 50], [330, 'Deposits/Credits', 70], [420, 'Withdrawals/Debits', 80], [510, 'Ending Daily Balance', 80]]];
  let y = 735;
  for (let i = tx.length - 1; i >= 0; i--) { const t = tx[i], s = money(Math.abs(t[2])); const lastOfDay = i === tx.length - 1 || tx[i + 1][0] !== t[0];
    lines.push([y, [40, md(t[0]) + '/2026', 45], [100, t[1], t[1].length * 4.4], t[2] > 0 ? [400 - s.length * 4.6, s] : [495 - s.length * 4.6, s], ...(lastOfDay ? [[585 - money(bals[i]).length * 4.6, money(bals[i])]] : [])]); y -= 14; }
  add({ name: 'hand-newest-first-daily-balance', type: 'bank', pages: handPages([lines]), rows: rows(tx) });
}

// 22. Hand-placed: Capital One-style card, two cardholders with "Transactions" subtotals, credits "- $", trans/post date columns.
{
  const pay = [['2026-11-07', 'CAPITAL ONE AUTOPAY PYMT', -400.00]];
  const a = [['2026-11-02', 'KROGER #771 COLUMBUS OH', 64.12], ['2026-11-09', 'SPEEDWAY 4412 COLUMBUS OH', 41.00]];
  const c = [['2026-11-11', 'AMAZON.COM*2K4 AMZN.COM/BILL WA', 23.99], ['2026-11-18', 'AMAZON.COM*REFUND AMZN.COM/BILL WA', -23.99]];
  const open = 655.40, all = [...pay, ...a, ...c], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const L = []; let y = 770;
  const put = (...cells) => { L.push([y, ...cells]); y -= 14; };
  put([40, 'Platinum Card | Visa Signature ending in 7781']); put([40, 'Nov 01, 2026 - Nov 30, 2026 | 30 days in Billing Cycle']);
  put([40, 'Previous Balance', 70], [140, 'Payments', 40], [220, 'Other Credits', 55], [300, 'Transactions', 55], [380, 'Cash Advances', 60], [460, 'Fees Charged', 55], [540, 'New Balance', 50]);
  put([40, '$' + money(open), 40], [140, '- $400.00', 40], [220, '- $23.99', 40], [300, '+ $' + money(129.11), 40], [380, '+ $0.00', 30], [460, '+ $0.00', 30], [540, '= $' + money(close), 45]);
  put([40, 'Payment Due Date: Dec 26, 2026']); put([40, 'Minimum Payment Due: $25.00']);
  put([40, 'Trans Date', 40], [100, 'Post Date', 40], [160, 'Description', 50], [520, 'Amount', 30]);
  put([40, 'Payments, Credits and Adjustments', 150]);
  const row = t => { const s = (t[2] < 0 ? '- $' : '$') + money(Math.abs(t[2])); put([40, monD(t[0]), 30], [100, monD(t[0]), 30], [160, t[1], t[1].length * 4.4], [550 - s.length * 4.6, s]); };
  pay.forEach(row);
  put([40, 'JANE DOE #7781: Transactions', 130]); a.forEach(row); put([160, 'JANE DOE #7781: Total Transactions', 150], [510, '$' + money(105.12), 40]);
  put([40, 'JOHN DOE #9902: Transactions', 130]); c.forEach(row); put([160, 'JOHN DOE #9902: Total Transactions', 150], [510, '$0.00', 25]);
  put([160, 'Total Transactions for This Period', 150], [510, '$' + money(105.12), 40]);
  add({ name: 'hand-capone-two-cardholders', type: 'card', pages: handPages([L]), rows: rows(all) });
}

// 23. Hand-placed: Australian Westpac-style card with "Opening balance" / "Closing balance" in a horizontal box and credits with "-" and a "Cash advance" row.
{
  const tx = [['2026-11-03', 'WOOLWORTHS 3321 SYDNEY', 112.40], ['2026-11-06', 'CASH ADVANCE ATM GEORGE ST', 200.00], ['2026-11-06', 'CASH ADVANCE FEE', 5.00], ['2026-11-12', 'PAYMENT BY AUTHORITY THANK YOU', -1000.00], ['2026-11-19', 'QANTAS AIRWAYS MASCOT', 488.20], ['2026-11-27', 'INTEREST CHARGED ON CASH ADVANCES', 3.62]];
  const open = 1260.00, close = Math.round((open + sum(tx.map(x => x[2]))) * 100) / 100;
  const L = []; let y = 770; const put = (...cells) => { L.push([y, ...cells]); y -= 14; };
  put([40, 'Low Rate Mastercard  Statement period 29/10/2026 to 28/11/2026']);
  put([40, 'Opening', 35], [140, 'Payments &', 50], [240, 'Debits', 30], [340, 'Closing', 35]);
  put([40, 'balance', 35], [140, 'credits', 35], [240, '', 1], [340, 'balance', 35]);
  put([40, '$' + money(open), 40], [140, '$1,000.00', 40], [240, '$' + money(809.22), 40], [340, '$' + money(close), 40]);
  put([40, 'Credit limit $6,000.00   Minimum payment $' + money(31.00) + '   Due date 23/12/2026']);
  put([40, 'Date', 20], [100, 'Transaction details', 80], [480, 'Amount A$', 40]);
  for (const t of tx) { const s = (t[2] < 0 ? '-' : '') + money(Math.abs(t[2])); put([40, dMon(t[0]), 30], [100, t[1], t[1].length * 4.4], [520 - s.length * 4.6, s]); }
  add({ name: 'hand-au-card-wrapped-box-cash-advance', type: 'card', pages: handPages([L]), rows: rows(tx) });
}

// 24. Wells Fargo-style: Check Number column between date and description, wrapped descriptions, ending daily balance.
{
  const tx = [['2026-11-02', '', 'Purchase authorized on 10/31 Safeway #1711 Oakland CA S386305123456789 Card 7712', -61.07], ['2026-11-02', '', 'Mobile Deposit : Ref Number :112310457741', 300.00], ['2026-11-04', '1204', 'Check', -125.00],
    ['2026-11-06', '', 'ACME Corp Payroll 261106 0008812 Smith Jane', 1932.44], ['2026-11-09', '', 'Recurring Payment authorized on 11/08 Spotify USA New York NY S306313456789 Card 7712', -11.99], ['2026-11-13', '1205', 'Check', -480.00],
    ['2026-11-18', '', 'Online Transfer to Smith J Way2Save xxxxxx9910 Ref #Ib0Lmnop12 on 11/18/26', -250.00], ['2026-11-23', '', 'Zelle From Doe John on 11/23 Ref # Bacjd8x9yz Dinner', 45.00]];
  const open = 812.30; let b = open; const out = [];
  tx.forEach((t, i) => { b = Math.round((b + t[3]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; out.push([md(t[0]), t[1], t[2], t[3] > 0 ? money(t[3]) : '', t[3] < 0 ? money(-t[3]) : '', last ? money(b) : '']); });
  const body = `<h1>Everyday Checking</h1><div class="muted">November 30, 2026 &nbsp; Page 1 of 4 &nbsp; Account number: 1234567712</div>
  <h2>Activity summary</h2>${tbl([[''], ['', 1]], [['Beginning balance on 11/1', $(open)], ['Deposits/Additions', money(2277.44)], ['Withdrawals/Subtractions', '- ' + money(928.06)], ['Ending balance on 11/30', $(b)]], 'style="width:50%"')}
  <h2>Transaction history</h2>${tbl([['Date'], ['Check Number'], ['Description'], ['Deposits/ Credits', 1], ['Withdrawals/ Debits', 1], ['Ending daily balance', 1]], out, 'style="table-layout:fixed"').replace('<table', '<table class="wf"')}
  <div>Ending balance on 11/30 ${money(b)}</div><div>Totals $2,277.44 $928.06</div>
  <div class="muted">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>`;
  add({ name: 'us-wellsfargo-checknum-wrapped', type: 'bank', html: doc(body, '.wf td:nth-child(3){width:240px}'), rows: tx.map(t => [t[0], t[3]]) });
}

// 25. Bank of America-style: signed sections, card subheadings inside withdrawals, total lines, daily ledger balances table.
{
  const dep = [['2026-11-03', 'ACME INC DES:PAYROLL ID:0012 INDN:SMITH,JANE CO ID:1234567890 PPD', 2210.15], ['2026-11-20', 'Counter Credit', 150.00]];
  const wd = [['2026-11-04', 'CHECKCARD 1103 TARGET T-1022 AUSTIN TX 24431066307', -66.12], ['2026-11-07', 'CHECKCARD 1106 HEB #221 AUSTIN TX 24692166310', -134.77], ['2026-11-12', 'BKOFAMERICA ATM 11/12 #000004421 WITHDRWL CONGRESS AVE', -200.00], ['2026-11-15', 'CITY OF AUSTIN DES:UTILITIES ID:0099 INDN:SMITH JANE CO ID:174 WEB', -142.18]];
  const fee = [['2026-11-30', 'Monthly Maintenance Fee', -12.00]];
  const open = 1504.63, all = [...dep, ...wd, ...fee], close = Math.round((open + sum(all.map(x => x[2]))) * 100) / 100;
  const H = [['Date'], ['Description'], ['Amount', 1]];
  const r = t => [md(t[0]) + '/26', t[1], money(t[2])];
  const body = `<h1>Your Adv Plus Banking</h1><div class="muted">for November 1, 2026 to November 30, 2026 &nbsp; Account number: 4881 0099 4421</div>
  <h2>Account summary</h2>${tbl([[''], ['', 1]], [['Beginning balance on November 1, 2026', $(open)], ['Deposits and other additions', money(2360.15)], ['Withdrawals and other subtractions', '-' + money(543.07)], ['Checks', '-0.00'], ['Service fees', '-12.00'], ['Ending balance on November 30, 2026', $(close)]], 'style="width:60%"')}
  <h2>Deposits and other additions</h2>${tbl(H, [...dep.map(r), { tot: 1, cells: ['', 'Total deposits and other additions', $(2360.15)] }])}
  <h2>Withdrawals and other subtractions</h2>${tbl(H, [[{ t: 'Card account # XXXX XXXX XXXX 4421', span: 3 }], ...wd.slice(0, 3).map(r), [{ t: 'Other subtractions', span: 3 }], ...wd.slice(3).map(r), { tot: 1, cells: ['', 'Total withdrawals and other subtractions', '-' + $(543.07)] }])}
  <h2>Service fees</h2>${tbl(H, [...fee.map(r), { tot: 1, cells: ['', 'Total service fees', '-$12.00'] }])}
  <h2>Daily ledger balances</h2>${tbl([['Date'], ['Balance ($)', 1], ['Date'], ['Balance($)', 1]], [['11/03', '3,714.78', '11/12', '3,313.89'], ['11/04', '3,648.66', '11/15', '3,171.71']])}`;
  add({ name: 'us-bofa-signed-sections-ledger', type: 'bank', html: doc(body), rows: rows(all) });
}

// 26. Citi-style card: Sale/Post date, negative credits, undated interest row, vertical summary, rewards box.
{
  const tx = [['2026-11-03', 'PAYMENT THANK YOU', -1250.00], ['2026-11-04', 'COSTCO WHSE #0681 AUSTIN TX', 245.18], ['2026-11-09', 'EXXONMOBIL 4412 AUSTIN TX', 48.11], ['2026-11-17', 'BEST BUY 00002345 AUSTIN TX', 399.99], ['2026-11-21', 'BEST BUY 00002345 AUSTIN TX', -399.99], ['2026-11-26', 'H-E-B #221 AUSTIN TX', 132.44]];
  const intr = 22.81, open = 2104.66, close = Math.round((open + sum(tx.map(x => x[2])) + intr) * 100) / 100;
  const r = t => [md(t[0]), md(t[0]), t[1], (t[2] < 0 ? '-' : '') + $(Math.abs(t[2]))];
  const body = `<h1>Citi Double Cash Card</h1><div class="muted">Billing Period: 10/29/26-11/28/26 &nbsp; Account number ending in: 5521</div>
  <div class="box">Account Summary<br>${tbl([[''], ['', 1]], [['Previous balance', $(open)], ['Payments', '-$1,250.00'], ['Credits', '-$399.99'], ['Purchases', '+$825.72'], ['Cash advances', '+$0.00'], ['Fees', '+$0.00'], ['Interest', '+$22.81'], ['New balance', $(close)]])}</div>
  <div class="box">Minimum payment due $41.00<br>Payment due date 12/23/2026<br>Credit Limit $8,500<br>Earned this period 1,651 ThankYou Points</div>
  <h2>Account activity</h2>${tbl([['Sale'], ['Post'], ['Description'], ['Amount', 1]], [[{ t: 'Payments, Credits and Adjustments', span: 4 }], ...tx.filter(t => t[2] < 0).map(r), [{ t: 'Standard Purchases', span: 4 }], ...tx.filter(t => t[2] > 0).map(r)])}
  <h2>Fees Charged</h2>${tbl([['Sale'], ['Post'], ['Description'], ['Amount', 1]], [{ tot: 1, cells: ['', '', 'Total fees charged this period', '$0.00'] }])}
  <h2>Interest Charged</h2>${tbl([['Sale'], ['Post'], ['Description'], ['Amount', 1]], [['', '', 'INTEREST CHARGED TO STANDARD PURCH', '$22.81'], { tot: 1, cells: ['', '', 'Total interest charged this period', '$22.81'] }])}
  <h2>2026 totals year-to-date</h2><div>Total fees charged in 2026 $0.00 &nbsp; Total interest charged in 2026 $131.40</div>`;
  add({ name: 'citi-card-undated-interest', type: 'card', html: doc(body), rows: [...rows(tx), ['2026-11-28', intr]] });
}

// 27. Lloyds-style UK: Type column with payment codes, Money In / Money Out / Balance, dd Mon yy dates.
{
  const tx = [['2026-11-03', 'TESCO STORES 3297', 'DEB', -42.18], ['2026-11-04', 'ACME LTD', 'FPI', 1875.00], ['2026-11-05', 'OCTOPUS ENERGY', 'DD', -96.00], ['2026-11-11', 'J SMITH RENT', 'FPO', -900.00], ['2026-11-19', 'NATIONWIDE CBS', 'SO', -150.00], ['2026-11-24', 'AMAZON.CO.UK REFUND', 'DEB', 19.99]];
  const open = 254.12; let b = open; const out = [];
  for (const t of tx) { b = Math.round((b + t[3]) * 100) / 100; out.push([dMon(t[0]) + ' 26', t[1], t[2], t[3] > 0 ? money(t[3]) : '', t[3] < 0 ? money(-t[3]) : '', money(b)]); }
  const body = `<h1>Your Account</h1><div class="muted">Sort code 30-00-00 &nbsp; Account number 12345678 &nbsp; 01 November 2026 to 30 November 2026</div>
  <div class="box">Balance on 01 November 2026 £${money(open)}<br>Money In £${money(1894.99)}<br>Money Out £${money(1188.18)}<br>Balance on 30 November 2026 £${money(b)}</div>
  <h2>Your Transactions</h2>${tbl([['Date'], ['Description'], ['Type'], ['Money In (£)', 1], ['Money Out (£)', 1], ['Balance (£)', 1]], out)}
  <div class="muted">Transaction types: DEB debit card, DD direct debit, FPI faster payment in, FPO faster payment out, SO standing order.</div>`;
  add({ name: 'uk-lloyds-type-codes', type: 'bank', html: doc(body), rows: tx.map(t => [t[0], t[3]]) });
}

// 28. TD Canada-style: date column after the amounts (documented limit).
{
  const tx = [['2026-11-03', 'PAYROLL DEP ACME', 1600.00], ['2026-11-05', 'TIM HORTONS #2231', -6.45], ['2026-11-10', 'BELL CANADA BPY', -88.13], ['2026-11-18', 'SEND E-TFR ***Kz7', -200.00]];
  const open = 905.10; let b = open; const out = [['', 'BALANCE FORWARD', '', '', 'NOV01', money(open)]];
  for (const t of tx) { b = Math.round((b + t[2]) * 100) / 100; out.push(['', t[1], t[2] < 0 ? money(-t[2]) : '', t[2] > 0 ? money(t[2]) : '', 'NOV' + t[0].slice(8), money(b)]); }
  const body = `<h1>Statement of Account</h1><div class="muted">Example Canada Trust &nbsp; Account No. 1234-5678901 &nbsp; Statement Period NOV 01/26 - NOV 30/26</div>
  ${tbl([[''], ['DESCRIPTION'], ['CHEQUE/DEBIT', 1], ['DEPOSIT/CREDIT', 1], ['DATE'], ['BALANCE', 1]], out)}`;
  add({ name: 'ca-td-date-after-amounts', type: 'bank', html: doc(body), rows: rows(tx) });
}
