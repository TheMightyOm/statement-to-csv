// Certifier 4: new synthetic statements (hand-placed text items). Run: node tests/cert4-tech/cases.mjs  (V=1 for rows)
import { page, run } from './lib.mjs';
const results = [];
const R = (x, t) => [x, t, 'r'], L = (x, t) => [x, t, 'l'];
const m2 = v => (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const p2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------------------------------------------------------------- C01 US checking, Chase-like sections, no balance column, crosses New Year
{
  const dep = [['12/15', 'Payroll ACME CORP PPD ID 9912', 2450.00], ['12/29', 'Zelle From J Smith', 120.00], ['01/09', 'Payroll ACME CORP PPD ID 9912', 2450.00]];
  const card = [['12/16', 'Card Purchase 12/14 Whole Foods Market Austin TX', 84.12], ['12/22', 'Card Purchase 12/21 Shell Oil 5744 Austin TX', 41.07], ['01/03', 'Recurring Card Purchase 01/02 Netflix.com', 15.49]];
  const elec = [['12/18', 'Austin Energy Bill Pay PPD', 132.55], ['01/05', 'Chase Credit Crd Autopay PPD', 600.00]];
  const fees = [['01/12', 'Monthly Service Fee', 12.00]];
  const open = 3204.18; const sum = dep.reduce((a, x) => a + x[2], 0) - [...card, ...elec, ...fees].reduce((a, x) => a + x[2], 0); const close = Math.round((open + sum) * 100) / 100;
  const sec = (title, rows) => [[L(40, title)], [L(40, 'DATE'), L(90, 'DESCRIPTION'), R(560, 'AMOUNT')], ...rows.map(r => [L(40, r[0]), L(90, r[1]), R(560, p2(r[2]))]), [L(40, 'Total ' + title.replace(/^([A-Z])([A-Z &]*)$/, (s) => s.toLowerCase())), R(560, '$' + p2(rows.reduce((a, x) => a + x[2], 0)))], null];
  const pg = page([
    [L(40, 'JPMorgan Chase Bank, N.A.'), L(380, 'December 13, 2026 through January 12, 2027')],
    [L(380, 'Primary Account: 000000123456789')], null,
    [L(40, 'CHECKING SUMMARY'), R(560, 'AMOUNT')],
    [L(40, 'Beginning Balance'), R(560, '$' + p2(open))],
    [L(40, 'Deposits and Additions'), R(560, p2(dep.reduce((a, x) => a + x[2], 0)))],
    [L(40, 'Ending Balance'), R(560, '$' + p2(close))], null,
    ...sec('DEPOSITS AND ADDITIONS', dep), ...sec('ATM & DEBIT CARD WITHDRAWALS', card), ...sec('ELECTRONIC WITHDRAWALS', elec), ...sec('FEES', fees),
  ]);
  const rows = [...dep.map(r => [(r[0] < '06' ? '2027-' : '2026-') + r[0].replace('/', '-'), r[2]]), ...[...card, ...elec, ...fees].map(r => [(r[0] < '06' ? '2027-' : '2026-') + r[0].replace('/', '-'), -r[2]])];
  results.push(run('C01 US checking sections, New Year', [pg], { rows }));
}

// ---------------------------------------------------------------- C02 US card, Citi-like, trans+post date, 2-digit-year period, interest line
{
  const tx = [['12/06', '12/07', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', 63.18], ['12/09', '12/10', 'UBER *TRIP HELP.UBER.COM CA', 24.60], ['12/14', '12/14', 'PAYMENT THANK YOU', -500.00], ['12/20', '12/21', 'COSTCO WHSE #0681 AUSTIN TX', 212.47], ['12/28', '12/29', 'AMAZON.COM*RT4 REFUND', -19.99], ['01/02', '01/03', 'SPOTIFY USA 877-778-1161 NY', 11.99]];
  const interest = 18.42; const prev = 1310.55;
  const sum = tx.reduce((a, x) => a + x[3], 0) + interest; const nb = Math.round((prev + sum) * 100) / 100;
  const pg = page([
    [L(40, 'Citi Custom Cash Card'), L(360, 'Billing Period: 12/05/26-01/04/27')],
    [L(40, 'Account number ending in: 4417')], null,
    [L(40, 'Previous balance'), R(300, '$' + p2(prev))],
    [L(40, 'Payments'), R(300, '-$500.00')],
    [L(40, 'Credits'), R(300, '-$19.99')],
    [L(40, 'Purchases'), R(300, '+$' + p2(tx.filter(x => x[3] > 0).reduce((a, x) => a + x[3], 0)))],
    [L(40, 'Interest'), R(300, '+$' + p2(interest))],
    [L(40, 'New balance'), R(300, '$' + p2(nb))],
    [L(40, 'Minimum payment due'), R(300, '$41.00')],
    [L(40, 'Payment due date: 01/31/27')], null,
    [L(40, 'Account Summary')],
    [L(40, 'Trans. date'), L(100, 'Post date'), L(160, 'Description'), R(560, 'Amount')],
    ...tx.map(t => [L(40, t[0]), L(100, t[1]), L(160, t[2]), R(560, t[3] < 0 ? '-$' + p2(t[3]) : '$' + p2(t[3]))]),
    null, [L(40, 'Fees charged')], [L(40, 'Total fees charged in this billing period'), R(560, '$0.00')], null,
    [L(40, 'Interest charged')],
    [L(160, 'INTEREST CHARGED TO STANDARD PURCH'), R(560, '$' + p2(interest))],
    [L(40, 'Total interest charged in this billing period'), R(560, '$' + p2(interest))],
  ]);
  const rows = tx.map(t => [(t[0] < '06' ? '2027-' : '2026-') + t[0].replace('/', '-'), t[3]]).concat([['2027-01-04', interest]]);
  results.push(run('C02 US card trans/post date + interest', [pg], { rows, charges: [1, 2, 4, 6, 7] }));
}

// ---------------------------------------------------------------- C03 credit-union Visa printed with negative balances (charges negative)
{
  const tx = [['11/03', 'DOORDASH*CHIPOTLE SAN FRANCISCO CA', -32.18], ['11/07', 'TARGET 00012345 AUSTIN TX', -88.40], ['11/12', 'PAYMENT - THANK YOU', 400.00], ['11/19', 'HEB #592 AUSTIN TX', -126.73], ['11/25', 'APPLE.COM/BILL', -2.99]];
  const prev = -1204.33; const sum = tx.reduce((a, x) => a + x[2], 0); const nb = Math.round((prev + sum) * 100) / 100;
  const pg = page([
    [L(40, 'Lone Star Federal Credit Union'), L(360, 'Visa Platinum Statement')],
    [L(40, 'Statement Period: 10/28/2026 - 11/27/2026')],
    [L(40, 'Card ending 8812'), L(360, 'Credit Limit $5,000.00')], null,
    [L(40, 'Previous Balance'), R(300, m2(prev))],
    [L(40, 'New Balance'), R(300, m2(nb))],
    [L(40, 'Minimum Payment Due'), R(300, '25.00')], null,
    [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')],
    ...tx.map(t => [L(40, t[0]), L(100, t[1]), R(560, m2(t[2]))]),
  ]);
  const rows = tx.map(t => ['2026-' + t[0].replace('/', '-'), t[2]]);
  results.push(run('C03 CU Visa, negative balances, charges printed negative', [pg], { rows, charges: [1, 2, 4, 5] }));
}

// ---------------------------------------------------------------- C04 UK current account, Barclays-like, two pages, b/f c/f, date once per day
{
  const p1 = [['3 Nov', 'Card Payment to Tesco Stores 3152', 23.45, null], [null, 'Direct Debit to Thames Water', 38.20, null], ['5 Nov', 'Bank Giro Credit Ref Salary', null, 2140.00], ['13 Nov', 'Card Payment to Pret A Manger', 6.85, null]];
  const p2r = [['18 Nov', 'Standing Order to Mr J Brown Rent', 950.00, null], ['24 Nov', 'Faster Payment from A Patel', null, 45.00], [null, 'Card Payment to Amazon.co.uk', 19.99, null]];
  let bal = 412.66; const lineFor = (r, withBal) => { bal = Math.round((bal - (r[2] || 0) + (r[3] || 0)) * 100) / 100; return [L(40, r[0] || ''), L(100, r[1]), ...(r[2] ? [R(430, p2(r[2]))] : []), ...(r[3] ? [R(500, p2(r[3]))] : []), ...(withBal ? [R(570, p2(bal))] : [])].filter(c => c[1] !== ''); };
  const hdr = [L(40, 'Date'), L(100, 'Description'), R(430, 'Money out £'), R(500, 'Money in £'), R(570, 'Balance £')];
  const rowsP1 = p1.map((r, i) => lineFor(r, i === p1.length - 1 || (p1[i + 1] && p1[i + 1][0]))); const cf = bal;
  const pgA = page([[L(40, 'Barclays Bank UK PLC'), L(380, 'Sort code 20-00-00')], [L(40, 'Your statement 1 November - 30 November 2026')], null,
    [L(40, 'Start balance'), R(300, '£412.66')], [L(40, 'Money in'), R(300, '£2,185.00')], [L(40, 'Money out'), R(300, '£1,038.49')], [L(40, 'End balance'), R(300, '£1,559.17')], null,
    hdr, [L(40, '1 Nov'), L(100, 'Start balance'), R(570, '412.66')], ...rowsP1, [L(100, 'Balance carried forward'), R(570, p2(cf))], [L(40, 'Page 1 of 2')]]);
  const rowsP2 = p2r.map((r, i) => lineFor(r, i === p2r.length - 1 || (p2r[i + 1] && p2r[i + 1][0])));
  const pgB = page([[L(40, 'Barclays Bank UK PLC'), L(380, 'Page 2 of 2')], null, hdr, [L(100, 'Balance brought forward'), R(570, p2(cf))], ...rowsP2, [L(40, '30 Nov'), L(100, 'End balance'), R(570, p2(bal))]]);
  const dates = ['2026-11-03', '2026-11-03', '2026-11-05', '2026-11-13', '2026-11-18', '2026-11-24', '2026-11-24'];
  const rows = [...p1, ...p2r].map((r, i) => [dates[i], (r[3] || 0) - (r[2] || 0)]);
  results.push(run('C04 UK Barclays-like 2 pages b/f c/f', [pgA, pgB], { rows }));
}

// ---------------------------------------------------------------- C05 UK credit card, CR payments, DD Mon dates, no year in rows
{
  const tx = [['02 Dec', '03 Dec', 'SAINSBURYS S/MKTS LONDON', '42.10', -42.10], ['05 Dec', '06 Dec', 'TFL TRAVEL CH TFL.GOV.UK/CP', '7.80', -7.80], ['11 Dec', '11 Dec', 'PAYMENT RECEIVED - THANK YOU', '250.00 CR', 250.00], ['19 Dec', '20 Dec', 'AMAZON.CO.UK*ZX12 AMAZON.CO.UK', '64.99', -64.99], ['22 Dec', '23 Dec', 'JOHN LEWIS REFUND', '15.00 CR', 15.00], ['02 Jan', '03 Jan', 'NETFLIX.COM AMSTERDAM', '10.99', -10.99]];
  const prev = 903.20; const nb = Math.round((prev - tx.reduce((a, x) => a + x[4], 0)) * 100) / 100;
  const pg = page([[L(40, 'Barclaycard Platinum'), L(360, 'Statement date 6 January 2027')], [L(40, 'Account number ending 5521')], null,
    [L(40, 'Previous balance'), R(300, '£' + p2(prev))], [L(40, 'Payments towards your account'), R(300, '£250.00')], [L(40, 'New balance'), R(300, '£' + p2(nb))], [L(40, 'Minimum payment'), R(300, '£25.00')], null,
    [L(40, 'Your transactions')],
    [L(40, 'Transaction date'), L(122, 'Posted'), L(170, 'Description'), R(560, 'Amount £')],
    ...tx.map(t => [L(40, t[0]), L(122, t[1]), L(170, t[2]), R(560, t[3])])]);
  const rows = tx.map((t, i) => [(i < 5 ? '2026-12-' : '2027-01-') + t[0].slice(0, 2), -t[4]]);
  // In the statement's own signs charges are positive (balance grows); the tool may flip. Expect statement-sign amounts = charges positive.
  results.push(run('C05 UK card CR payments, DD Mon, New Year', [pg], { rows: rows.map(r => [r[0], r[1]]), charges: [1, 2, 4, 6] }));
}

// ---------------------------------------------------------------- C06 AU CommBank-like, balances with CR suffix, opening/closing rows in table
{
  const tx = [['01 Nov', 'Direct Credit 401234 ACME PTY LTD SALARY', null, 3120.55], ['03 Nov', 'Wdl ATM CBA ATM SYDNEY CENTRAL', 200.00, null], ['04 Nov', 'Transfer To Rent Ref NOV RENT NetBank', 1850.00, null], ['12 Nov', 'Woolworths 1234 Surry Hills', 96.42, null], ['20 Nov', 'Direct Debit 123456 TELSTRA', 89.00, null], ['28 Nov', 'Interest', null, 0.41]];
  let bal = 512.30; const out = [];
  for (const t of tx) { bal = Math.round((bal - (t[2] || 0) + (t[3] || 0)) * 100) / 100; out.push([L(40, t[0]), L(100, t[1]), ...(t[2] ? [R(420, p2(t[2]))] : []), ...(t[3] ? [R(490, p2(t[3]))] : []), R(570, '$' + p2(bal) + ' CR')]); }
  const pg = page([[L(40, 'Commonwealth Bank of Australia'), L(380, 'Statement 14')], [L(40, 'Period 1 Nov 2026 - 30 Nov 2026')], [L(40, 'BSB 062-000  Account Number 1234 5678')], null,
    [L(40, 'Date'), L(100, 'Transaction'), R(420, 'Debit'), R(490, 'Credit'), R(570, 'Balance')],
    [L(40, '01 Nov'), L(100, '2026 OPENING BALANCE'), R(570, '$512.30 CR')], ...out, [L(40, '30 Nov'), L(100, '2026 CLOSING BALANCE'), R(570, '$' + p2(bal) + ' CR')], null,
    [L(40, 'Opening balance'), L(140, 'Total debits'), L(240, 'Total credits'), L(340, 'Closing balance')],
    [L(40, '$512.30 CR'), L(140, '$2,235.42'), L(240, '$3,120.96'), L(340, '$' + p2(bal) + ' CR')]]);
  const rows = tx.map(t => ['2026-11-' + t[0].slice(0, 2), (t[3] || 0) - (t[2] || 0)]);
  results.push(run('C06 AU CommBank-like CR balances', [pg], { rows }));
}

// ---------------------------------------------------------------- C07 AU card, numeric DD/MM/YYYY, all days <= 12 (ambiguous order)
{
  const tx = [['02/11/2026', 'COLES 0456 BONDI JUNCTION', 54.20], ['05/11/2026', 'QANTAS AIRWAYS MASCOT', 412.00], ['07/11/2026', 'PAYMENT RECEIVED THANK YOU', -600.00], ['09/11/2026', 'UBER EATS SYDNEY', 31.75], ['11/11/2026', 'BUNNINGS 7721 ALEXANDRIA', 77.10]];
  const prev = 1022.50; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const pg = page([[L(40, 'Westpac Altitude Black Mastercard'), L(360, 'Statement closing date 12/11/2026')], [L(40, 'Card number 5163 XXXX XXXX 1029')], null,
    [L(40, 'Opening balance'), R(300, '$' + p2(prev))], [L(40, 'Closing balance'), R(300, '$' + p2(nb))], null,
    [L(40, 'Date'), L(120, 'Transaction details'), R(560, 'Amount')],
    ...tx.map(t => [L(40, t[0]), L(120, t[1]), R(560, t[2] < 0 ? p2(t[2]) + ' CR' : p2(t[2]))])]);
  const rows = tx.map(t => [t[0].slice(6) + '-' + t[0].slice(3, 5) + '-' + t[0].slice(0, 2), t[2]]);
  results.push(run('C07 AU card numeric DMY all days<=12', [pg], { rows, charges: [1, 2, 4, 5] }));
}

// ---------------------------------------------------------------- C08 India HDFC-like: Narration, Chq./Ref.No., Value Dt, Withdrawal/Deposit Amt., Closing Balance, summary at end
{
  const tx = [['01/11/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000001-6301', '0000630112345678', '01/11/26', 412.00, null], ['03/11/26', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-SALARY NOV', 'HDFCN26307123456', '03/11/26', null, 85400.00], ['07/11/26', 'ATW-512345XXXXXX1234-S1ANMU02-MUMBAI', '0000000000004512', '07/11/26', 10000.00, null], ['15/11/26', 'POS 512345XXXXXX1234 BIGBASKET', '0000000000007781', '15/11/26', 2315.50, null], ['21/11/26', 'IMPS-632512345-RAHUL SHARMA-SBIN-XXXXXXX1234', '0000632512345678', '21/11/26', 15000.00, null]];
  let bal = 123456.78; const out = [];
  const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
  for (const t of tx) { bal = Math.round((bal - (t[4] || 0) + (t[5] || 0)) * 100) / 100; out.push([L(30, t[0]), L(75, t[1].slice(0, 30)), L(235, t[2]), L(315, t[3]), ...(t[4] ? [R(430, lakh(t[4]))] : []), ...(t[5] ? [R(500, lakh(t[5]))] : []), R(575, lakh(bal))]); if (t[1].length > 30) out.push([L(75, t[1].slice(30))]); }
  const pg = page([[L(30, 'HDFC BANK LIMITED'), L(380, 'Statement of account')], [L(30, 'Account No : 50100123456789'), L(380, 'From : 01/11/2026  To : 30/11/2026')], null,
    [L(30, 'Date'), L(75, 'Narration'), L(235, 'Chq./Ref.No.'), L(315, 'Value Dt'), R(430, 'Withdrawal Amt.'), R(500, 'Deposit Amt.'), R(575, 'Closing Balance')],
    ...out, null, [L(30, 'STATEMENT SUMMARY :-')],
    [L(30, 'Opening Balance'), L(130, 'Dr Count'), L(190, 'Cr Count'), L(250, 'Debits'), L(340, 'Credits'), L(430, 'Closing Bal')],
    [L(30, lakh(123456.78)), L(130, '4'), L(190, '1'), L(250, lakh(27727.50)), L(340, lakh(85400)), L(430, lakh(bal))]]);
  const rows = tx.map(t => ['2026-11-' + t[0].slice(0, 2), (t[5] || 0) - (t[4] || 0)]);
  results.push(run('C08 India HDFC-like', [pg], { rows }));
}

// ---------------------------------------------------------------- C09 Canada RBC-like, crosses New Year, DD Mon, ($) headers
{
  const tx = [['17 Dec', 'Interac purchase - 4821 LOBLAWS #1012', 87.34, null], ['22 Dec', 'Payroll Deposit ACME CANADA', null, 2210.18], ['24 Dec', 'e-Transfer sent J TREMBLAY', 150.00, null], ['02 Jan', 'Online Banking payment - 4410 HYDRO ONE', 112.80, null], ['08 Jan', 'Monthly fee', 4.00, null], ['13 Jan', 'Payroll Deposit ACME CANADA', null, 2210.18]];
  let bal = 1875.02; const out = [];
  for (const t of tx) { bal = Math.round((bal - (t[2] || 0) + (t[3] || 0)) * 100) / 100; out.push([L(40, t[0]), L(100, t[1]), ...(t[2] ? [R(420, p2(t[2]))] : []), ...(t[3] ? [R(490, p2(t[3]))] : []), R(570, p2(bal))]); }
  const pg = page([[L(40, 'Royal Bank of Canada'), L(360, 'From December 15, 2026 to January 14, 2027')], [L(40, 'Your account number: 01234-5012345')], null,
    [L(40, 'Opening balance on December 15, 2026'), R(300, '$1,875.02')], [L(40, 'Closing balance on January 14, 2027'), R(300, '= $' + p2(bal))], null,
    [L(40, 'Details of your account activity')],
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Withdrawals ($)'), R(490, 'Deposits ($)'), R(570, 'Balance ($)')],
    [L(40, '15 Dec'), L(100, 'Opening Balance'), R(570, '1,875.02')], ...out, [L(40, '14 Jan'), L(100, 'Closing Balance'), R(570, p2(bal))]]);
  const rows = tx.map((t, i) => [(i < 3 ? '2026-12-' : '2027-01-') + t[0].slice(0, 2), (t[3] || 0) - (t[2] || 0)]);
  results.push(run('C09 Canada RBC-like New Year', [pg], { rows }));
}

// ---------------------------------------------------------------- C10 US online-banking printout: newest first, signed amounts, pending block on top
{
  const pend = [['12/22/2026', 'PENDING - STARBUCKS STORE 1123', -6.45]];
  const tx = [['12/19/2026', 'ZELLE PAYMENT TO MARIA GARCIA', -75.00], ['12/18/2026', 'DIRECT DEP GUSTO PAYROLL', 1912.44], ['12/15/2026', 'CHECK 1042', -300.00], ['12/11/2026', 'ATM WITHDRAWAL 0012 MAIN ST', -60.00], ['12/08/2026', 'VENMO CASHOUT', 45.00]];
  let bal = 2114.37; const balAfter = [];
  for (let i = tx.length - 1; i >= 0; i--) { bal = Math.round((bal + tx[i][2]) * 100) / 100; balAfter[i] = bal; }
  const pg = page([[L(40, 'Capital One 360 Checking ...4821')], [L(40, 'Account activity printed 12/23/2026')], null,
    [L(40, 'Pending Transactions')], [L(40, 'Date'), L(120, 'Description'), R(470, 'Amount'), R(560, 'Balance')], ...pend.map(t => [L(40, t[0]), L(120, t[1]), R(470, m2(t[2]))]), null,
    [L(40, 'Posted Transactions')], [L(40, 'Date'), L(120, 'Description'), R(470, 'Amount'), R(560, 'Balance')], ...tx.map((t, i) => [L(40, t[0]), L(120, t[1]), R(470, m2(t[2])), R(560, p2(balAfter[i]))])]);
  const rows = tx.map(t => [t[0].slice(6) + '-' + t[0].slice(0, 2) + '-' + t[0].slice(3, 5), t[2]]);
  results.push(run('C10 US newest-first + pending block', [pg], { rows }));
}

// ---------------------------------------------------------------- C11 US card: promo-APR date range printed above the billing period
{
  const tx = [['12/08', 'TRADER JOE S #552 AUSTIN TX', 58.33], ['12/15', 'AUTOPAY PAYMENT - THANK YOU', -350.00], ['12/24', 'BEST BUY 00011 AUSTIN TX', 299.99], ['01/02', 'H-E-B #592 AUSTIN TX', 71.20], ['01/04', 'CHEVRON 0091234 ROUND ROCK TX', 38.15]];
  const prev = 640.00; const nb = Math.round((prev + tx.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const pg = page([[L(40, 'Discover it Card'), L(360, 'Intro APR 0% from 03/01/2026 to 02/28/2027')], [L(40, 'Account ending 6011')],
    [L(40, 'Statement Period: Dec 06, 2026 - Jan 05, 2027')], null,
    [L(40, 'Previous Balance'), R(300, '$' + p2(prev))], [L(40, 'New Balance'), R(300, '$' + p2(nb))], null,
    [L(40, 'Trans. Date'), L(110, 'Purchases, Payments and Credits'), R(560, 'Amount')], ...tx.map(t => [L(40, t[0]), L(110, t[1]), R(560, m2(t[2]))])]);
  const rows = tx.map(t => [(t[0] < '06' ? '2027-' : '2026-') + t[0].replace('/', '-'), t[2]]);
  results.push(run('C11 US card promo APR range above period', [pg], { rows, charges: [1, 3, 4, 5] }));
}

// ---------------------------------------------------------------- C12 Combined checking + savings; savings table has only transfers (a16 summary skip probe)
{
  const chk = [['11/05', 'Payroll Deposit', null, 2000.00], ['11/06', 'Transfer to Savings xxxx9921', 500.00, null], ['11/14', 'Debit Card WALMART', 88.10, null], ['11/20', 'Transfer to Savings xxxx9921', 250.00, null]];
  let bal = 1000.00; const out = [];
  for (const t of chk) { bal = Math.round((bal - (t[2] || 0) + (t[3] || 0)) * 100) / 100; out.push([L(40, t[0]), L(100, t[1]), ...(t[2] ? [R(420, p2(t[2]))] : []), ...(t[3] ? [R(490, p2(t[3]))] : []), R(570, p2(bal))]); }
  const sav = [['11/06', 'Transfer from Checking xxxx1234', 500.00], ['11/20', 'Transfer from Checking xxxx1234', 250.00]];
  const pg = page([[L(40, 'First Community Bank'), L(360, 'Statement Period 11/01/2026 to 11/30/2026')], null,
    [L(40, 'EVERYDAY CHECKING xxxx1234')], [L(40, 'Beginning Balance'), R(300, '$1,000.00')], [L(40, 'Ending Balance'), R(300, '$' + p2(bal))], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Withdrawals'), R(490, 'Deposits'), R(570, 'Balance')], ...out, null,
    [L(40, 'STATEMENT SAVINGS xxxx9921')], [L(40, 'Beginning Balance'), R(300, '$5,200.00')], [L(40, 'Ending Balance'), R(300, '$5,950.00')], null,
    [L(40, 'Date'), L(100, 'Description'), R(490, 'Deposits')], ...sav.map(t => [L(40, t[0]), L(100, t[1]), R(490, p2(t[2]))])]);
  const rows = [...chk.map(t => ['2026-' + t[0].replace('/', '-'), (t[3] || 0) - (t[2] || 0)]), ...sav.map(t => ['2026-' + t[0].replace('/', '-'), t[2]])];
  results.push(run('C12 combined checking+savings transfers', [pg], { rows }));
}

// ---------------------------------------------------------------- C13 US checking, running balance, closing label not recognised, last rows after a fee table
{
  const tx = [['12/02', 'MOBILE DEPOSIT', null, 400.00], ['12/09', 'POS PURCHASE KROGER #331', 61.28, null], ['12/16', 'ACH DEBIT GEICO AUTO', 128.40, null]];
  let bal = 950.00; const out = [];
  for (const t of tx) { bal = Math.round((bal - (t[2] || 0) + (t[3] || 0)) * 100) / 100; out.push([L(40, t[0]), L(100, t[1]), ...(t[2] ? [R(420, p2(t[2]))] : []), ...(t[3] ? [R(490, p2(t[3]))] : []), R(570, p2(bal))]); }
  const final = Math.round((bal - 15.00 - 2.50) * 100) / 100;
  const pg = page([[L(40, 'Heartland Savings Bank'), L(360, 'Statement Period 12/01/2026 - 12/31/2026')], null,
    [L(40, 'Balance on 12/01/2026'), R(300, '$950.00')], [L(40, 'Balance on 12/31/2026'), R(300, '$' + p2(final))], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Debits'), R(490, 'Credits'), R(570, 'Balance')], ...out, null,
    [L(40, 'Fees and Charges')], [L(40, 'Date'), L(100, 'Description'), R(490, 'Amount')], [L(40, '12/31'), L(100, 'Overdraft Protection Transfer Fee'), R(490, '15.00')], [L(40, '12/31'), L(100, 'Paper Statement Fee'), R(490, '2.50')]]);
  const rows = [...tx.map(t => ['2026-' + t[0].replace('/', '-'), (t[3] || 0) - (t[2] || 0)]), ['2026-12-31', -15.00], ['2026-12-31', -2.50]];
  results.push(run('C13 balance table then fee table, closing as "Balance on"', [pg], { rows }));
}

// ---------------------------------------------------------------- C14 Doesn't-work: spaces as thousands separators (with balances)
{
  const pg = page([[L(40, 'Banque Exemple'), L(360, 'Statement period 01/11/2026 to 30/11/2026')], [L(40, 'Opening balance'), R(300, '12 450.00')], [L(40, 'Closing balance'), R(300, '10 873.50')], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Debit'), R(490, 'Credit'), R(570, 'Balance')],
    [L(40, '03/11/2026'), L(100, 'Loyer novembre'), R(420, '1 450.00'), R(570, '11 000.00')],
    [L(40, '15/11/2026'), L(100, 'Salaire'), R(490, '2 100.00'), R(570, '13 100.00')],
    [L(40, '20/11/2026'), L(100, 'Virement epargne'), R(420, '2 226.50'), R(570, '10 873.50')]]);
  results.push(run('C14 (unsupported) space thousands separator', [pg], { rows: [['2026-11-03', -1450], ['2026-11-15', 2100], ['2026-11-20', -2226.5]] }));
}
// ---------------------------------------------------------------- C14b space thousands drawn as separate text runs (pdf.js often splits at the space)
{
  const it = (x, t) => [x, t, 'l'];
  const pg = page([[L(40, 'Banque Exemple'), L(360, 'Statement period 01/11/2026 to 30/11/2026')], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Debit'), R(490, 'Credit'), R(570, 'Balance')],
    [L(40, '03/11/2026'), L(100, 'Loyer novembre'), R(400, '1'), R(420, '450.00'), R(546, '11'), R(570, '000.00')],
    [L(40, '15/11/2026'), L(100, 'Salaire'), R(466, '2'), R(490, '100.00'), R(546, '13'), R(570, '100.00')],
    [L(40, '20/11/2026'), L(100, 'Virement epargne'), R(400, '2'), R(420, '226.50'), R(546, '10'), R(570, '873.50')]]);
  results.push(run('C14b (unsupported) space thousands split runs', [pg], { rows: [['2026-11-03', -1450], ['2026-11-15', 2100], ['2026-11-20', -2226.5]] }));
}
// ---------------------------------------------------------------- C15 Doesn't-work: deposits and withdrawals side by side
{
  const pg = page([[L(40, 'Community Credit Union'), L(360, 'Statement Period 11/01/2026 - 11/30/2026')], [L(40, 'Beginning Balance'), R(250, '$800.00')], [L(40, 'Ending Balance'), R(250, '$1,334.55')], null,
    [L(40, 'Deposits')], [L(40, 'Date'), L(80, 'Description'), R(280, 'Amount'), L(320, 'Date'), L(360, 'Description'), R(570, 'Amount')],
    [L(40, '11/03'), L(80, 'Payroll'), R(280, '1,200.00'), L(320, '11/04'), L(360, 'Rent payment'), R(570, '650.00')],
    [L(40, '11/17'), L(80, 'Refund'), R(280, '24.55'), L(320, '11/10'), L(360, 'Grocery'), R(570, '40.00')]]);
  results.push(run('C15 (unsupported) side-by-side tables', [pg], { rows: [['2026-11-03', 1200], ['2026-11-04', -650], ['2026-11-10', -40], ['2026-11-17', 24.55]] }));
}
// ---------------------------------------------------------------- C16 Doesn't-work: amount column left of description
{
  const pg = page([[L(40, 'Example Bank'), L(360, 'Statement Period 11/01/2026 - 11/30/2026')], [L(40, 'Opening balance'), R(300, '500.00')], [L(40, 'Closing balance'), R(300, '420.00')], null,
    [L(40, 'Date'), R(160, 'Amount'), L(190, 'Description')], [L(40, '11/02'), R(160, '-100.00'), L(190, 'Electric 11/01 bill')], [L(40, '11/09'), R(160, '20.00'), L(190, 'Cashback reward')]]);
  results.push(run('C16 (unsupported) amount left of description', [pg], { rows: [['2026-11-02', -100], ['2026-11-09', 20]] }));
}
// ---------------------------------------------------------------- C17 Doesn't-work: amounts without decimals (JPY)
{
  const pg = page([[L(40, 'Example Bank Japan'), L(360, 'Statement Period 2026/11/01 - 2026/11/30')], [L(40, 'Opening balance'), R(300, '¥120,000')], null,
    [L(40, 'Date'), L(100, 'Description'), R(420, 'Debit'), R(490, 'Credit'), R(570, 'Balance')], [L(40, '2026-11-03'), L(100, 'Rent'), R(420, '80,000'), R(570, '40,000')], [L(40, '2026-11-25'), L(100, 'Salary'), R(490, '250,000'), R(570, '290,000')]]);
  results.push(run('C17 (unsupported) no decimals', [pg], { rows: [['2026-11-03', -80000], ['2026-11-25', 250000]] }));
}
// ---------------------------------------------------------------- C18 Doesn't-work: mixed currencies in one table, no balances
{
  const pg = page([[L(40, 'Wise Multi-currency card'), L(360, 'Statement Period 11/01/2026 - 11/30/2026')], null,
    [L(40, 'Date'), L(100, 'Description'), R(560, 'Amount')], [L(40, '11/02/2026'), L(100, 'Card payment Paris'), R(560, '-45.00 EUR')], [L(40, '11/04/2026'), L(100, 'Card payment London'), R(560, '-30.00 GBP')], [L(40, '11/05/2026'), L(100, 'Top up'), R(560, '200.00 USD')]]);
  results.push(run('C18 (unsupported) mixed currencies', [pg], { rows: [['2026-11-02', -45], ['2026-11-04', -30], ['2026-11-05', 200]] }));
}

console.log('\nSUMMARY');
const names = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'C12', 'C13', 'C14', 'C14b', 'C15', 'C16', 'C17', 'C18'];
results.forEach((x, i) => console.log(names[i], x.cls, x.v ? x.v.kind + (x.v.warnings.length ? ' + ' + x.v.warnings.join(',') : '') : ''));
