// cert5-tech: synthetic statements with known truth. Writes html/*.html and expected/*.json.
// Truth convention: bank accounts = money in positive; cards = charges negative, payments/credits positive.
import fs from 'fs'; import path from 'path';
import { html, us, inr, r2 } from './lib.mjs';
const dir = path.dirname(new URL(import.meta.url).pathname);
fs.mkdirSync(path.join(dir, 'html'), { recursive: true }); fs.mkdirSync(path.join(dir, 'expected'), { recursive: true });
const specs = [];
const add = (name, fn) => specs.push({ name, fn });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const mmdd = (m, d) => `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;

// S01 US checking, signed amount + running balance, period crosses New Year, Beginning/Ending rows in the table.
add('S01-us-checking-newyear', () => {
  const rows = [[2025, 12, 11, 'ZELLE PAYMENT FROM J SMITH 7731', 250], [2025, 12, 12, 'CARD PURCHASE 12/11 SAFEWAY #1234 OAKLAND CA', -84.12],
    [2025, 12, 15, 'ACH DEBIT PG&E WEB ONLINE', -142.77], [2025, 12, 15, 'PAYROLL DIRECT DEP ACME CORP', 2150], [2025, 12, 18, 'CHECK 1043', -400],
    [2025, 12, 20, 'ATM WITHDRAWAL 1200 BROADWAY', -100], [2025, 12, 22, 'CARD PURCHASE 12/21 AMAZON MKTPL*2K4', -56.3], [2025, 12, 24, 'RECURRING CARD PURCHASE NETFLIX.COM', -15.49],
    [2025, 12, 29, 'PAYROLL DIRECT DEP ACME CORP', 2150], [2025, 12, 31, 'INTEREST PAYMENT', 0.42], [2026, 1, 2, 'ONLINE TRANSFER TO SAV XXXX9921', -500],
    [2026, 1, 5, 'CARD PURCHASE 01/04 SHELL OIL 5744', -48.2], [2026, 1, 6, 'ACH DEBIT VERIZON WIRELESS', -89.99], [2026, 1, 8, 'MONTHLY SERVICE FEE', -12]];
  let bal = 3215.4; const open = bal; const trs = [['', 'Beginning Balance', '', '$' + us(bal)]];
  for (const [y, m, d, desc, a] of rows) { bal = r2(bal + a); trs.push([mmdd(m, d), desc, (a < 0 ? '-' : '') + us(a), us(bal)]); }
  trs.push(['', 'Ending Balance', '', '$' + us(bal)]);
  const dep = rows.filter(r => r[4] > 0).reduce((s, r) => s + r[4], 0), wd = rows.filter(r => r[4] < 0).reduce((s, r) => s + r[4], 0);
  return { html: html({ title: 'Harbor National Bank', intro: ['December 10, 2025 through January 9, 2026', 'Primary Account: 000000412398821', '<h2>CHECKING SUMMARY</h2>',
    `<table class="sum"><tr><td>Beginning Balance</td><td class="r">$${us(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${us(dep)}</td></tr><tr><td>Withdrawals and Subtractions</td><td class="r">-${us(wd)}</td></tr><tr><td>Ending Balance</td><td class="r">$${us(bal)}</td></tr></table>`],
    blocks: [{ h2: 'TRANSACTION DETAIL', cols: [['DATE', '', '60px'], ['DESCRIPTION', ''], ['AMOUNT', 'r', '90px'], ['BALANCE', 'r', '90px']], rows: trs }], foot: ['Member FDIC. Page 1 of 1'] }),
    truth: { card: false, rows: rows.map(([y, m, d, , a]) => ({ date: iso(y, m, d), amount: a })) } };
});

// S02 US card (Amex-like): dates with 2-digit years, payments and credits as -$, charges as $.
add('S02-us-card-amexlike', () => {
  const rows = [['12/16/25', 'ONLINE PAYMENT - THANK YOU', 500], ['12/17/25', 'WHOLE FOODS MARKET #10233 SAN FRANCISCO CA', -112.48], ['12/19/25', 'UBER *TRIP HELP.UBER.COM', -23.1],
    ['12/22/25', 'DELTA AIR LINES ATLANTA', -412.6], ['12/28/25', 'DELTA AIR LINES ATLANTA - CREDIT', 85], ['01/03/26', 'BLUE BOTTLE COFFEE OAKLAND CA', -6.75], ['01/09/26', 'AMAZON.COM*AB12C SEATTLE WA', -64.99]];
  const prev = 1234.56, charges = -rows.filter(r => r[2] < 0).reduce((s, r) => s + r[2], 0), credits = rows.filter(r => r[2] > 0).reduce((s, r) => s + r[2], 0);
  const nb = r2(prev + charges - credits);
  const trs = rows.map(([d, desc, a]) => [d, desc, (a > 0 ? '-' : '') + '$' + us(a)]);
  return { html: html({ title: 'Meridian Card Services', intro: ['Platinum Card Account Ending 1-41007', 'Closing Date 01/14/26', 'Next Closing Date 02/12/26',
    `<table class="sum"><tr><td>Previous Balance</td><td class="r">$${us(prev)}</td></tr><tr><td>Payments/Credits</td><td class="r">-$${us(credits)}</td></tr><tr><td>New Charges</td><td class="r">+$${us(charges)}</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>New Balance</td><td class="r">=$${us(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Payment Due Date</td><td class="r">02/08/26</td></tr></table>`],
    blocks: [{ h2: 'Detail', cols: [['Date', '', '70px'], ['Description', ''], ['Amount', 'r', '90px']], rows: trs }], foot: ['Customer Care: 1-800-555-0100'] }),
    truth: { card: true, rows: rows.map(([d, , a]) => ({ date: '20' + d.slice(6) + '-' + d.slice(0, 2) + '-' + d.slice(3, 5), amount: a })) } };
});

// S03 UK current account (Barclays-like): date printed once per day, balance only at end of day, Money out / Money in.
add('S03-uk-current-date-once', () => {
  const days = [[3, [['Card payment to TESCO STORES 2041 On 1 Nov', -23.45], ['Direct debit to THAMES WATER Ref: 88123', -38]]], [5, [['Received from ACME LTD SALARY', 1850]]],
    [8, [['Card payment to PRET A MANGER On 7 Nov', -6.85], ['Card payment to TFL TRAVEL CH On 7 Nov', -2.8], ['Transfer to SAVINGS 20-45-77 55512340', -300]]], [12, [['Direct debit to COUNCIL TAX', -142]]],
    [15, [['Refund from AMAZON EU', 19.99]]], [20, [['Standing order to J BROWN RENT', -750]]], [28, [['Card payment to SAINSBURYS On 27 Nov', -54.1], ['Interest paid', 0.31]]]];
  let bal = 1204.33; const open = bal; const trs = [['1 Nov', 'Start balance', '', '', us(bal)]]; const truth = [];
  for (const [d, list] of days) list.forEach(([desc, a], i) => { bal = r2(bal + a); truth.push({ date: iso(2026, 11, d), amount: a }); trs.push([i === 0 ? d + ' Nov' : '', desc, a < 0 ? us(a) : '', a > 0 ? us(a) : '', i === list.length - 1 ? us(bal) : '']); });
  trs.push(['30 Nov', 'End balance', '', '', us(bal)]);
  const tin = truth.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0), tout = -truth.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  return { html: html({ title: 'Albion Bank UK PLC', intro: ['Current account statement', 'Sort code 20-45-77 &nbsp; Account no. 43218765', 'Your statement 1 November – 30 November 2026',
    `<table class="sum"><tr><td>Start balance</td><td class="r">£${us(open)}</td></tr><tr><td>Money in</td><td class="r">£${us(tin)}</td></tr><tr><td>Money out</td><td class="r">£${us(tout)}</td></tr><tr><td>End balance</td><td class="r">£${us(bal)}</td></tr></table>`],
    blocks: [{ h2: 'Your transactions', cols: [['Date', '', '55px'], ['Description', ''], ['Money out £', 'r', '80px'], ['Money in £', 'r', '80px'], ['Balance £', 'r', '80px']], rows: trs }] }),
    truth: { card: false, rows: truth } };
});

// S04 UK credit card: purchases unmarked, payments and refunds marked CR.
add('S04-uk-card-cr', () => {
  const rows = [[17, 11, 'TESCO STORES 2041 LONDON', -45.2], [18, 11, 'PAYMENT RECEIVED - THANK YOU', 500], [21, 11, 'TRAINLINE.COM', -86.4], [24, 11, 'AMAZON.CO.UK*MK2', -32.99],
    [25, 11, 'AMAZON.CO.UK REFUND', 12.99], [1, 12, 'JOHN LEWIS OXFORD ST', -249], [5, 12, 'DELIVEROO', -28.55], [9, 12, 'BOOTS 1182', -18]];
  const prev = 845.2, sp = -rows.filter(r => r[3] < 0).reduce((s, r) => s + r[3], 0), cr = rows.filter(r => r[3] > 0).reduce((s, r) => s + r[3], 0), nb = r2(prev + sp - cr);
  const trs = rows.map(([d, m, desc, a]) => [`${d} ${MON[m - 1]}`, desc, us(a) + (a > 0 ? ' CR' : '')]);
  return { html: html({ title: 'Lionheart Credit Card', intro: ['Statement date 14 December 2026', 'Card number ending 4421',
    `<table class="sum"><tr><td>Previous balance</td><td class="r">£${us(prev)}</td></tr><tr><td>Payments and refunds</td><td class="r">£${us(cr)} CR</td></tr><tr><td>New spending</td><td class="r">£${us(sp)}</td></tr><tr><td>New balance</td><td class="r">£${us(nb)}</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Credit limit</td><td class="r">£3,000.00</td></tr></table>`],
    blocks: [{ h2: 'Your transactions', cols: [['Date', '', '60px'], ['Description', ''], ['Amount £', 'r', '100px']], rows: trs }] }),
    truth: { card: true, rows: rows.map(([d, m, , a]) => ({ date: iso(2026, m, d), amount: a })) } };
});

// S05 Canadian chequing (RBC-like), two pages, end-of-day balances, "Opening Balance" row inside the table.
add('S05-ca-chequing-2pages', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const descs = ['Interac purchase - 4412 METRO 112', 'Online Banking payment - 6821 ROGERS', 'e-Transfer sent J TREMBLAY', 'Payroll Deposit ACME INC', 'Contactless Interac purchase - 2231 TIM HORTONS', 'Online transfer to deposit account-1234', 'Insurance MANULIFE', 'Bill payment HYDRO ONE', 'Interac purchase - 1123 SHOPPERS DRUG MART', 'e-Transfer received M LEBLANC'];
  let bal = 2340.18; const open = bal; const trs = [['01 Nov', 'Opening Balance', '', '', us(bal)]]; const truth = [];
  for (let d = 2; d <= 29; d++) {
    if (rnd() < 0.35) continue;
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const k = Math.floor(rnd() * descs.length), desc = descs[k];
      const a = /Payroll|received/.test(desc) ? r2(200 + Math.floor(rnd() * 180000) / 100) : -r2(3 + Math.floor(rnd() * 25000) / 100);
      bal = r2(bal + a); truth.push({ date: iso(2026, 11, d), amount: a });
      trs.push([i === 0 ? String(d).padStart(2, '0') + ' Nov' : '', desc, a < 0 ? us(a) : '', a > 0 ? us(a) : '', i === n - 1 ? us(bal) : '']);
    }
  }
  trs.push(['30 Nov', 'Closing Balance', '', '', us(bal)]);
  const tin = truth.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0), tout = -truth.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  return { html: html({ title: 'Maple Royal Bank', intro: ['Your account number: 01234-5012345', 'From November 1, 2026 to November 30, 2026',
    `<table class="sum"><tr><td>Your opening balance on November 1, 2026</td><td class="r">$${us(open)}</td></tr><tr><td>Total deposits into your account</td><td class="r">+ ${us(tin)}</td></tr><tr><td>Total withdrawals from your account</td><td class="r">- ${us(tout)}</td></tr><tr><td>Your closing balance on November 30, 2026</td><td class="r">= $${us(bal)}</td></tr></table>`],
    blocks: [{ h2: 'Details of your account activity', cols: [['Date', '', '55px'], ['Description', ''], ['Withdrawals ($)', 'r', '90px'], ['Deposits ($)', 'r', '90px'], ['Balance ($)', 'r', '90px']], rows: trs }],
    css: 'td { padding: 4px 6px; }' }), truth: { card: false, rows: truth } };
});

// S06 Australian (CommBank-like): balances with CR/DR suffix, goes overdrawn.
add('S06-au-crdr-overdrawn', () => {
  const rows = [[2, 'Direct Debit 123456 AGL ENERGY', -245.1], [4, 'Transfer To J Citizen NetBank Rent', -1100], [5, 'Salary ACME PTY LTD', 2480], [8, 'Card xx1234 WOOLWORTHS 3321 SYDNEY', -132.55],
    [12, 'Card xx1234 7-ELEVEN 2245 SYDNEY', -14.2], [15, 'Transfer from Savings NetBank', 200], [19, 'Account Fee', -4], [25, 'Card xx1234 OPAL TRANSPORT', -40], [30, 'Credit Interest', 0.12]];
  const b = v => '$' + us(v) + (v < 0 ? ' DR' : ' CR');
  let bal = 1250.4; const open = bal; const trs = [['01 Nov', 'OPENING BALANCE', '', '', b(bal)]];
  for (const [d, desc, a] of rows) { bal = r2(bal + a); trs.push([String(d).padStart(2, '0') + ' Nov', desc, a < 0 ? us(a) : '', a > 0 ? '$' + us(a) : '', b(bal)]); }
  trs.push(['30 Nov', 'CLOSING BALANCE', '', '', b(bal)]);
  return { html: html({ title: 'Southern Cross Bank', intro: ['Statement Period 1 Nov 2026 - 30 Nov 2026', 'BSB 062-000 Account Number 1234 5678', `Opening balance ${b(open)}`, `Closing balance ${b(bal)}`],
    blocks: [{ cols: [['Date', '', '55px'], ['Transaction', ''], ['Debit', 'r', '80px'], ['Credit', 'r', '80px'], ['Balance', 'r', '100px']], rows: trs }] }),
    truth: { card: false, rows: rows.map(([d, , a]) => ({ date: iso(2026, 11, d), amount: a })) } };
});

// S07 Indian (HDFC-like): DD/MM/YY, value date, ref column, lakh grouping, wrapped narrations, summary after the table.
add('S07-in-hdfc-like', () => {
  const rows = [[1, 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-427401234567-PAYMENT FROM PHONE', '0000427401234567', -456], [3, 'NEFT CR-HDFC0000240-ACME TECHNOLOGIES PVT LTD-SALARY OCT 2026', 'N276260123456789', 125000],
    [5, 'ATW-416021XXXXXX1234-S1ANMU12-MUMBAI', '0000000000004821', -10000], [7, 'POS 416021XXXXXX1234 BIGBASKET', '0000427912345678', -2345.67], [12, 'ACH D- TP ACH ICICI PRU-1234567', '0000001234567890', -12500],
    [15, 'IMPS-427812345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', '0000427812345678', -35000], [18, 'INTEREST PAID TILL 30-SEP-2026', '0000000000000000', 1234], [22, 'UPI-ZOMATO-ZOMATO@HDFCBANK-HDFC0MERUPI-428212345678-UPI', '0000428212345678', -389.5],
    [28, 'CREDIT CARD AUTOPAY 4XXXXXXXXXXX1234', '0000000000005521', -18765.43], [31, 'CHQ DEP - MICR CLG - MUMBAI', '0000000000123456', 7500]];
  let bal = 125430.5; const open = bal; const trs = [];
  for (const [d, desc, ref, a] of rows) { bal = r2(bal + a); const dt = `${String(d).padStart(2, '0')}/10/26`; trs.push([dt, desc, ref, dt, a < 0 ? inr(a) : '', a > 0 ? inr(a) : '', inr(bal)]); }
  const deb = -rows.filter(r => r[3] < 0).reduce((s, r) => s + r[3], 0), cred = rows.filter(r => r[3] > 0).reduce((s, r) => s + r[3], 0);
  return { html: html({ title: 'Deccan Bank Ltd', intro: ['Account No : 50100123456789', 'Statement From : 01/10/2026 To : 31/10/2026', 'Currency : INR'],
    blocks: [{ cols: [['Date', '', '50px'], ['Narration', '', '190px'], ['Chq./Ref.No.', '', '95px'], ['Value Dt', '', '50px'], ['Withdrawal Amt.', 'r', '75px'], ['Deposit Amt.', 'r', '75px'], ['Closing Balance', 'r', '80px']], rows: trs },
      { html: `<h2>STATEMENT SUMMARY :-</h2><table class="sum"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${inr(open)}</td><td>7</td><td>3</td><td>${inr(deb)}</td><td>${inr(cred)}</td><td>${inr(bal)}</td></tr></table>` }],
    css: 'body { font-size: 8pt; }' }), truth: { card: false, rows: rows.map(([d, , , a]) => ({ date: iso(2026, 10, d), amount: a })) } };
});

// S08 US checking (Chase-like) with sections and positive amounts, no running balance, checks table with DATE PAID, daily ending balance table.
add('S08-us-sections-positive', () => {
  const dep = [[5, 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 1700], [19, 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 1700], [23, 'Remote Online Deposit 1', 245.5]];
  const chk = [[1051, 9, 450], [1052, 21, 200]];
  const atm = [[3, 'Card Purchase 11/02 Trader Joe\'s #123 Oakland CA Card 4412', 76.34], [10, 'ATM Withdrawal 11/10 1200 Broadway Oakland CA Card 4412', 200], [17, 'Card Purchase 11/16 Shell Oil 57442 Oakland CA Card 4412', 51.2]];
  const ele = [[2, 'Comcast 8772 Web Pmt ID: 0000012345', 89.99], [15, 'PG&E Web Online ID: 9876543210', 142.77], [27, 'Zelle Payment To Landlord LLC JPM99a1b2c3', 1650]];
  const fee = [[30, 'Monthly Service Fee', 12]];
  const open = 4210.55; const truth = [];
  for (const [d, , a] of dep) truth.push({ date: iso(2026, 11, d), amount: a });
  for (const [, d, a] of chk) truth.push({ date: iso(2026, 11, d), amount: -a });
  for (const g of [atm, ele, fee]) for (const [d, , a] of g) truth.push({ date: iso(2026, 11, d), amount: -a });
  const sum = arr => arr.reduce((s, r) => s + r[r.length - 1], 0), close = r2(open + sum(dep) - sum(chk) - sum(atm) - sum(ele) - sum(fee));
  const sec = (h2, rows, total) => ({ h2, cols: [['DATE', '', '60px'], ['DESCRIPTION', ''], ['AMOUNT', 'r', '90px']], rows: [...rows.map(([d, desc, a]) => [mmdd(11, d), desc, us(a)]), ['', `<b>Total ${total}</b>`, `<b>$${us(sum(rows))}</b>`]] });
  // daily ending balances
  const daily = []; let b = open; const byDay = {}; for (const t of truth) byDay[t.date] = (byDay[t.date] || 0) + t.amount;
  for (const k of Object.keys(byDay).sort()) { b = r2(b + byDay[k]); daily.push([k.slice(5).replace('-', '/'), us(b)]); }
  return { html: html({ title: 'Cityline Bank', intro: ['November 01, 2026 through November 30, 2026', 'Primary Account: 000000987654321', '<h2>CHECKING SUMMARY</h2>',
    `<table class="sum"><tr><td>Beginning Balance</td><td class="r">$${us(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${us(sum(dep))}</td></tr><tr><td>Checks Paid</td><td class="r">-${us(sum(chk))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">-${us(sum(atm))}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">-${us(sum(ele))}</td></tr><tr><td>Fees</td><td class="r">-${us(sum(fee))}</td></tr><tr><td>Ending Balance</td><td class="r">$${us(close)}</td></tr></table>`],
    blocks: [sec('DEPOSITS AND ADDITIONS', dep, 'Deposits and Additions'),
      { h2: 'CHECKS PAID', cols: [['CHECK NO.', '', '80px'], ['DESCRIPTION', ''], ['DATE PAID', '', '70px'], ['AMOUNT', 'r', '90px']], rows: [...chk.map(([n, d, a]) => [String(n), '', mmdd(11, d), '$' + us(a)]), ['', '<b>Total Checks Paid</b>', '', `<b>$${us(sum(chk))}</b>`]] },
      sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm, 'ATM &amp; Debit Card Withdrawals'), sec('ELECTRONIC WITHDRAWALS', ele, 'Electronic Withdrawals'), sec('FEES', fee, 'Fees'),
      { h2: 'DAILY ENDING BALANCE', cols: [['DATE', '', '60px'], ['AMOUNT', 'r', '90px']], rows: daily }] }),
    truth: { card: false, rows: truth } };
});

// S09 credit union account history, newest first, full dates, "Posted Date" header, separate Debit/Credit.
add('S09-cu-newest-first', () => {
  const rows = [[2, 'ACH DEBIT GEICO AUTO', -134.5], [4, 'POS PURCHASE KROGER #512', -88.21], [6, 'DIVIDEND DEPOSIT', 1.12], [9, 'ACH CREDIT STATE OF OHIO TAX REF', 412], [13, 'SHARE DRAFT #2211', -60],
    [16, 'POS PURCHASE MEIJER #233', -45.67], [20, 'TRANSFER FROM SHARE 01', 300], [24, 'ACH DEBIT AEP OHIO', -97.3], [27, 'ATM WITHDRAWAL 22 MAIN ST', -40]];
  let bal = 812.4; const open = bal; const list = [];
  for (const [d, desc, a] of rows) { bal = r2(bal + a); list.push([`11/${String(d).padStart(2, '0')}/2026`, desc, a < 0 ? us(a) : '', a > 0 ? us(a) : '', us(bal)]); }
  return { html: html({ title: 'Buckeye Federal Credit Union', intro: ['Statement Period 11/01/2026 - 11/30/2026', 'Member Number 556677', `Beginning Balance $${us(open)}`, `Ending Balance $${us(bal)}`],
    blocks: [{ h2: 'Share Draft Checking - Account History', cols: [['Posted Date', '', '75px'], ['Description', ''], ['Debit', 'r', '80px'], ['Credit', 'r', '80px'], ['Balance', 'r', '80px']], rows: list.reverse() }] }),
    truth: { card: false, rows: rows.map(([d, , a]) => ({ date: iso(2026, 11, d), amount: a })).reverse() } };
});

// S10 Australian card, tight date column: descriptions that start with digits ("24 HOUR FITNESS", "7-ELEVEN").
add('S10-au-card-tight-digit-desc', () => {
  const rows = [[15, 10, '24 HOUR FITNESS SYDNEY', -59.95], [18, 10, '7-ELEVEN 2245 SYDNEY NSW', -12.4], [21, 10, 'PAYMENT RECEIVED, THANK YOU', 500], [24, 10, '99 BIKES PARRAMATTA', -249],
    [2, 11, '88 TAXIS MELBOURNE', -36.8], [7, 11, 'COLES 0712 BONDI', -94.35], [10, 11, '24 HOUR FITNESS SYDNEY', -59.95]];
  const prev = 1020, ch = -rows.filter(r => r[3] < 0).reduce((s, r) => s + r[3], 0), cr = rows.filter(r => r[3] > 0).reduce((s, r) => s + r[3], 0), nb = r2(prev + ch - cr);
  const trs = rows.map(([d, m, desc, a]) => [`${String(d).padStart(2, '0')} ${MON[m - 1]}`, desc, (a > 0 ? '-' : '') + us(a)]);
  return { html: html({ title: 'Wattle Bank Credit Card', intro: ['Statement Period 13 Oct 2026 to 12 Nov 2026', 'Card number 4564 XXXX XXXX 1234', `Opening balance $${us(prev)}`, `Closing balance $${us(nb)}`, 'Credit limit $6,000.00', 'Minimum payment due $30.00'],
    blocks: [{ h2: 'Transactions', cols: [['Date', ''], ['Transaction details', ''], ['Amount (A$)', 'r', '100px']], rows: trs }],
    css: 'td:first-child, th:first-child { padding: 3px 1px 3px 0; white-space: nowrap; width: 1%; } td:nth-child(2), th:nth-child(2) { padding-left: 1px; }' }),
    truth: { card: true, rows: rows.map(([d, m, , a]) => ({ date: iso(2026, m, d), amount: a })) } };
});

// S11 US checking (Wells-like): check number column, Deposits/Credits and Withdrawals/Debits, ending daily balance.
add('S11-us-wells-daily', () => {
  const days = [[2, [['', 'Purchase authorized on 11/01 Safeway #0123 Oakland CA S386305123456 Card 1234', -64.11], ['', 'Comcast Cable Comm Pmt 112233', -89.99]]], [5, [['', 'Acme Corp Payroll 110526 Xxxxx1234 Doe, Jane', 2210.45]]],
    [9, [['1043', 'Check', -400], ['', 'Recurring Payment authorized on 11/08 Netflix.Com Netflix.Com CA S586312345678 Card 1234', -15.49]]], [14, [['', 'Online Transfer to Doe J Way2Save Savings xxxxxx4321 Ref #Ib0ABCDEFG', -250]]],
    [19, [['', 'Acme Corp Payroll 111926 Xxxxx1234 Doe, Jane', 2210.45], ['1044', 'Check', -1650]]], [25, [['', 'ATM Withdrawal authorized on 11/25 1200 Broadway Oakland CA 0001234 ATM ID 0123A Card 1234', -200]]],
    [30, [['', 'Monthly Service Fee', -10]]]];
  let bal = 1820.4; const open = bal; const trs = []; const truth = [];
  for (const [d, list] of days) list.forEach(([cn, desc, a], i) => { bal = r2(bal + a); truth.push({ date: iso(2026, 11, d), amount: a }); trs.push([`11/${d}`, cn, desc, a > 0 ? us(a) : '', a < 0 ? us(a) : '', i === list.length - 1 ? us(bal) : '']); });
  const tin = truth.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0), tout = -truth.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  return { html: html({ title: 'Golden Gate Bank', intro: ['Everyday Checking', 'Statement period activity summary', `Beginning balance on 11/1 $${us(open)}`, `Deposits/Additions ${us(tin)}`, `Withdrawals/Subtractions - ${us(tout)}`, `Ending balance on 11/30 $${us(bal)}`, 'November 30, 2026 ■ Page 1 of 2'],
    blocks: [{ h2: 'Transaction history', cols: [['Date', '', '40px'], ['Check Number', '', '50px'], ['Description', '', '230px'], ['Deposits/ Credits', 'r', '75px'], ['Withdrawals/ Debits', 'r', '75px'], ['Ending daily balance', 'r', '80px']], rows: trs },
      { html: `<p>Ending balance on 11/30 ${us(bal)}</p><p>Totals $${us(tin)} $${us(tout)}</p>` }] }),
    truth: { card: false, rows: truth } };
});

// S12 New Zealand-style numeric DD/MM/YYYY, Particulars/Code/Reference columns, no currency hints.
add('S12-nz-numeric-dmy', () => {
  const rows = [[3, 'COUNTDOWN', 'EFTPOS', '4412', -87.45], [6, 'ACME LTD', 'SALARY', 'OCT26', 3120], [9, 'MERCURY', 'DD', '12345678', -156.2], [11, 'J SMITH', 'RENT', 'FLAT 2', -650], [14, 'Z ENERGY', 'EFTPOS', '4412', -72.1],
    [20, 'TRANSFER', 'SAVINGS', '02-1234', -500], [25, 'IRD', 'REFUND', '2026', 238.6], [30, 'INTEREST', '', '', 0.85]];
  let bal = 2045.1; const open = bal; const trs = [['01/10/2026', 'OPENING BALANCE', '', '', '', '', us(bal)]];
  for (const [d, p, c, r, a] of rows) { bal = r2(bal + a); trs.push([`${String(d).padStart(2, '0')}/10/2026`, p, c, r, a < 0 ? us(a) : '', a > 0 ? us(a) : '', us(bal)]); }
  trs.push(['31/10/2026', 'CLOSING BALANCE', '', '', '', '', us(bal)]);
  return { html: html({ title: 'Kiwi Savings Bank', intro: ['Statement period 01/10/2026 to 31/10/2026', 'Account 12-3456-0123456-00'],
    blocks: [{ cols: [['Date', '', '70px'], ['Particulars', ''], ['Code', '', '70px'], ['Reference', '', '80px'], ['Withdrawals', 'r', '80px'], ['Deposits', 'r', '80px'], ['Balance', 'r', '80px']], rows: trs }] }),
    truth: { card: false, rows: rows.map(([d, , , , a]) => ({ date: iso(2026, 10, d), amount: a })) } };
});

// S13 US card (Capital One-like): two dates, payments section "- $300.00", purchases section, undated interest line.
add('S13-us-card-capone', () => {
  const pay = [[11, 20, 11, 20, 'CAPITAL AUTOPAY PYMT', 300], [12, 2, 12, 3, 'AMAZON.COM RETURN AMZN.COM/BILL WA', 45]];
  const tx = [[11, 16, 11, 17, 'STARBUCKS STORE 08812 SEATTLE WA', 6.45], [11, 22, 11, 23, 'SAFEWAY #1562 SEATTLE WA', 123.88], [11, 29, 12, 1, 'NETFLIX.COM 866-579-7172 CA', 15.49], [12, 6, 12, 8, 'SHELL OIL 57442 SEATTLE WA', 48.02], [12, 11, 12, 12, 'HOME DEPOT #4708 SEATTLE WA', 212.6]];
  const interest = 12.34, prev = 1000;
  const sum = a => a.reduce((s, r) => s + r[5], 0), nb = r2(prev - sum(pay) + sum(tx) + interest);
  const D = (m, d) => `${MON[m - 1]} ${d}`;
  const cols = [['Trans Date', '', '60px'], ['Post Date', '', '60px'], ['Description', ''], ['Amount', 'r', '90px']];
  const truth = [...pay.map(([m, d, , , , a]) => ({ date: iso(2026, m, d), amount: a })), ...tx.map(([m, d, , , , a]) => ({ date: iso(2026, m, d), amount: -a })), { date: '2026-12-14', amount: -interest }];
  return { html: html({ title: 'Platinum Card | Account ending in 5521', intro: ['Nov 15, 2026 - Dec 14, 2026 | 30 days in Billing Cycle',
    `<table class="sum"><tr><td>Previous Balance</td><td class="r">$${us(prev)}</td></tr><tr><td>Payments</td><td class="r">- $${us(300)}</td></tr><tr><td>Other Credits</td><td class="r">- $${us(45)}</td></tr><tr><td>Transactions</td><td class="r">+ $${us(sum(tx))}</td></tr><tr><td>Interest Charged</td><td class="r">+ $${us(interest)}</td></tr><tr><td>New Balance</td><td class="r">= $${us(nb)}</td></tr></table>`,
    'Minimum Payment Due $35.00', 'Credit Limit $5,000.00'],
    blocks: [{ h2: 'Payments, Credits and Adjustments', cols, rows: pay.map(([m, d, pm, pd, desc, a]) => [D(m, d), D(pm, pd), desc, '- $' + us(a)]) },
      { h2: 'JANE DOE #5521: Transactions', cols, rows: [...tx.map(([m, d, pm, pd, desc, a]) => [D(m, d), D(pm, pd), desc, '$' + us(a)]), ['', '', '<b>Total Transactions for This Period</b>', `<b>$${us(sum(tx))}</b>`]] },
      { h2: 'Fees', cols, rows: [['', '', '<b>Total Fees for This Period</b>', '<b>$0.00</b>']] },
      { h2: 'Interest Charged', cols, rows: [['', '', 'Interest Charge on Purchases', '$' + us(interest)], ['', '', '<b>Total Interest for This Period</b>', '<b>$' + us(interest) + '</b>']] }] }),
    truth: { card: true, rows: truth } };
});

// S14 Canadian card (TD-like): "Previous Statement Balance", two dates in caps, -$ payments.
add('S14-ca-card-prev-statement-balance', () => {
  const rows = [[11, 16, 'PAYMENT - THANK YOU', 500], [11, 18, 'LOBLAWS 1043 TORONTO ON', -142.3], [11, 22, 'PETRO-CANADA 88231 TORONTO ON', -61.05], [11, 29, 'AMZN MKTP CA WWW.AMAZON.CA', -38.99], [12, 4, 'CINEPLEX #3301 TORONTO ON', -32.5], [12, 9, 'UBER CANADA/UBERTRIP TORONTO', -18.2]];
  const prev = 1234.56, ch = -rows.filter(r => r[2] < 0).reduce((s, r) => s + r[2], 0), cr = rows.filter(r => r[2] > 0).reduce((s, r) => s + r[2], 0), nb = r2(prev + ch - cr);
  const D = (m, d) => `${MON[m - 1].toUpperCase()} ${d}`;
  return { html: html({ title: 'Maple Rewards Visa Infinite', intro: ['STATEMENT DATE: December 14, 2026', 'STATEMENT PERIOD: November 15, 2026 to December 14, 2026',
    `<table class="sum"><tr><td>Previous Statement Balance</td><td class="r">$${us(prev)}</td></tr><tr><td>Payments &amp; Credits</td><td class="r">-$${us(cr)}</td></tr><tr><td>Purchases &amp; Debits</td><td class="r">$${us(ch)}</td></tr><tr><td>NEW BALANCE</td><td class="r">$${us(nb)}</td></tr><tr><td>Minimum Payment</td><td class="r">$10.00</td></tr><tr><td>Credit Limit</td><td class="r">$8,000.00</td></tr></table>`],
    blocks: [{ cols: [['TRANSACTION DATE', '', '90px'], ['POSTING DATE', '', '80px'], ['ACTIVITY DESCRIPTION', ''], ['AMOUNT($)', 'r', '90px']], rows: rows.map(([m, d, desc, a]) => [D(m, d), D(m, d + 1), desc, (a > 0 ? '-' : '') + '$' + us(a)]) }] }),
    truth: { card: true, rows: rows.map(([m, d, , a]) => ({ date: iso(2026, m, d), amount: a })) } };
});

// S15 UK savings, quarterly statement with only a statement date (no printed period range).
add('S15-uk-savings-quarterly-single-date', () => {
  const rows = [[5, 1, 'Transfer from current account', 500], [20, 2, 'Transfer from current account', 250], [3, 3, 'Withdrawal to current account', -400], [31, 3, 'Interest', 18.42]];
  let bal = 8200; const open = bal; const trs = [['', 'Balance brought forward', '', '', us(bal)]];
  for (const [d, m, desc, a] of rows) { bal = r2(bal + a); trs.push([`${String(d).padStart(2, '0')} ${MON[m - 1]}`, desc, a < 0 ? us(a) : '', a > 0 ? us(a) : '', us(bal)]); }
  trs.push(['', 'Balance carried forward', '', '', us(bal)]);
  return { html: html({ title: 'Thistle Building Society', intro: ['Easy Access Saver', 'Statement date 31 March 2026', 'Sort code 30-11-22 Account 99887766'],
    blocks: [{ cols: [['Date', '', '60px'], ['Details', ''], ['Paid out', 'r', '80px'], ['Paid in', 'r', '80px'], ['Balance', 'r', '90px']], rows: trs }] }),
    truth: { card: false, rows: rows.map(([d, m, , a]) => ({ date: iso(2026, m, d), amount: a })) } };
});

// S16 India card (cr suffix "Cr", "Dr" for debits) with no balance column, "Total Dues" etc.
add('S16-in-card-cr-dr', () => {
  const rows = [[16, 11, 'AMAZON PAY INDIA PRIVATE BANGALORE', -2499], [18, 11, 'PAYMENT RECEIVED - NETBANKING', 15000], [20, 11, 'SWIGGY BANGALORE', -486.5], [25, 11, 'IRCTC WWW.IRCTC.CO.IN', -1845.6], [2, 12, 'FLIPKART INTERNET PVT LTD REFUND', 799], [8, 12, 'BPCL FUEL STATION PUNE', -3200]];
  const prev = 18450.75, ch = -rows.filter(r => r[3] < 0).reduce((s, r) => s + r[3], 0), cr = rows.filter(r => r[3] > 0).reduce((s, r) => s + r[3], 0), nb = r2(prev + ch - cr);
  return { html: html({ title: 'Deccan Bank Credit Card Statement', intro: ['Statement Date 14/12/2026', 'Statement Period 15/11/2026 To 14/12/2026', 'Card No 5241 XXXX XXXX 7788',
    `<table class="sum"><tr><td>Opening Balance</td><td>Payment/Credits</td><td>Purchase/Debits</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${inr(prev)}</td><td>${inr(cr)}</td><td>${inr(ch)}</td><td>0.00</td><td>${inr(nb)}</td></tr></table>`,
    'Minimum Amount Due 920.00', 'Credit Limit 2,00,000.00'],
    blocks: [{ h2: 'Domestic Transactions', cols: [['Date', '', '80px'], ['Transaction Description', ''], ['Amount (in Rs.)', 'r', '110px']], rows: rows.map(([d, m, desc, a]) => [`${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/2026`, desc, inr(a) + (a > 0 ? ' Cr' : '')]) }] }),
    truth: { card: true, rows: rows.map(([d, m, , a]) => ({ date: iso(2026, m, d), amount: a })) } };
});

// S17 Chase-like sectioned checking (no running balance) that pays a credit card: "Payment To Chase Card Ending IN 1234".
add('S17-us-checking-pays-card', () => {
  const dep = [[5, 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 1700], [19, 'Payroll Direct Deposit ACME CORP PPD ID: 9111111101', 1700]];
  const ele = [[2, 'Comcast 8772 Web Pmt ID: 0000012345', 89.99], [15, 'Payment To Chase Card Ending IN 1234 11/15', 812.4], [27, 'Zelle Payment To Landlord LLC JPM99a1b2c3', 1650]];
  const atm = [[3, 'Card Purchase 11/02 Trader Joe\'s #123 Oakland CA Card 4412', 76.34]];
  const open = 4210.55; const truth = [];
  for (const [d, , a] of dep) truth.push({ date: iso(2026, 11, d), amount: a });
  for (const g of [atm, ele]) for (const [d, , a] of g) truth.push({ date: iso(2026, 11, d), amount: -a });
  const sum = arr => arr.reduce((s, r) => s + r[r.length - 1], 0), close = r2(open + sum(dep) - sum(atm) - sum(ele));
  const sec = (h2, rows, total) => ({ h2, cols: [['DATE', '', '60px'], ['DESCRIPTION', ''], ['AMOUNT', 'r', '90px']], rows: [...rows.map(([d, desc, a]) => [mmdd(11, d), desc, us(a)]), ['', `<b>Total ${total}</b>`, `<b>$${us(sum(rows))}</b>`]] });
  return { html: html({ title: 'Cityline Bank', intro: ['November 01, 2026 through November 30, 2026', 'Primary Account: 000000987654321', '<h2>CHECKING SUMMARY</h2>',
    `<table class="sum"><tr><td>Beginning Balance</td><td class="r">$${us(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${us(sum(dep))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">-${us(sum(atm))}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">-${us(sum(ele))}</td></tr><tr><td>Ending Balance</td><td class="r">$${us(close)}</td></tr></table>`],
    blocks: [sec('DEPOSITS AND ADDITIONS', dep, 'Deposits and Additions'), sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm, 'ATM &amp; Debit Card Withdrawals'), sec('ELECTRONIC WITHDRAWALS', ele, 'Electronic Withdrawals')] }),
    truth: { card: false, rows: truth } };
});

// S18 BofA-like checking: signed amounts in sections, no running balance, an AMEX autopay and "Visa" in the footer.
add('S18-us-checking-signed-amex-autopay', () => {
  const dep = [[4, 'ACME CORP DES:PAYROLL ID:XXXXX12345 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2410.33], [18, 'ACME CORP DES:PAYROLL ID:XXXXX12345 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2410.33]];
  const wd = [[2, 'CHECKCARD 1101 STARBUCKS STORE 05512 SEATTLE WA', -6.45], [9, 'AMERICAN EXPRESS DES:ACH PMT ID:W1234 INDN:JANE DOE CO ID:1133133497 WEB', -1204.18], [12, 'BKOFAMERICA ATM 11/12 #000004321 WITHDRWL SEATTLE', -200],
    [20, 'PURCHASE 1119 SAFEWAY #1562 SEATTLE WA', -92.17], [25, 'VERIZON WIRELESS DES:AUTOPAY ID:1234567 INDN:JANE DOE CO ID:1223344556 PPD', -88.5]];
  const open = 3120.4, close = r2(open + [...dep, ...wd].reduce((s, r) => s + r[2], 0));
  const tin = dep.reduce((s, r) => s + r[2], 0), tout = wd.reduce((s, r) => s + r[2], 0);
  const sec = (h2, rows, total, neg) => ({ h2, cols: [['Date', '', '60px'], ['Description', ''], ['Amount', 'r', '90px']], rows: [...rows.map(([d, desc, a]) => [`11/${String(d).padStart(2, '0')}/26`, desc, (a < 0 ? '-' : '') + us(a)]), ['', `<b>Total ${total}</b>`, `<b>${neg ? '-' : ''}$${us(rows.reduce((s, r) => s + r[2], 0))}</b>`]] });
  return { html: html({ title: 'Evergreen Bank of America', intro: ['Your Adv Plus Banking', 'for November 1, 2026 to November 30, 2026', 'Account number: 0000 1234 5678',
    `<table class="sum"><tr><td>Beginning balance on November 1, 2026</td><td class="r">$${us(open)}</td></tr><tr><td>Deposits and other additions</td><td class="r">${us(tin)}</td></tr><tr><td>Withdrawals and other subtractions</td><td class="r">-${us(tout)}</td></tr><tr><td>Ending balance on November 30, 2026</td><td class="r">$${us(close)}</td></tr></table>`],
    blocks: [sec('Deposits and other additions', dep, 'deposits and other additions'), sec('Withdrawals and other subtractions', wd, 'withdrawals and other subtractions', true)],
    foot: ['Use your Visa debit card for everyday purchases. Member FDIC.'] }),
    truth: { card: false, rows: [...dep, ...wd].map(([d, , a]) => ({ date: iso(2026, 11, d), amount: a })) } };
});

// S19 credit union Visa card section printed with a running balance (amount owed).
add('S19-cu-visa-with-balance', () => {
  const rows = [[16, 'PAYMENT - THANK YOU', 400], [18, 'KROGER #512 COLUMBUS OH', -88.21], [22, 'SPEEDWAY 4412 COLUMBUS OH', -41.1], [29, 'AMAZON.COM*ZX12 SEATTLE WA', -64.99], [3, 'TARGET 00012 COLUMBUS OH', -120.45]];
  let owed = 950; const prev = owed; const trs = [['', 'PREVIOUS BALANCE', '', us(owed)]];
  rows.forEach(([d, desc, a], i) => { owed = r2(owed - a); trs.push([`${i < 4 ? 11 : 12}/${String(d).padStart(2, '0')}`, desc, (a > 0 ? '-' : '') + us(a), us(owed)]); });
  return { html: html({ title: 'Buckeye Federal Credit Union', intro: ['VISA PLATINUM CARD ending 7788', 'Statement Period 11/15/2026 - 12/14/2026', `Previous Balance $${us(prev)}`, `New Balance $${us(owed)}`, 'Minimum Payment Due $25.00', 'Payment Due Date 01/08/2027', 'Credit Limit $5,000.00'],
    blocks: [{ h2: 'Transactions', cols: [['Date', '', '60px'], ['Description', ''], ['Amount', 'r', '90px'], ['Balance', 'r', '90px']], rows: trs }] }),
    truth: { card: true, rows: rows.map(([d, , a], i) => ({ date: iso(2026, i < 4 ? 11 : 12, d), amount: a })) } };
});

for (const s of specs) {
  const { html: h, truth } = s.fn();
  fs.writeFileSync(path.join(dir, 'html', s.name + '.html'), h);
  fs.writeFileSync(path.join(dir, 'expected', s.name + '.json'), JSON.stringify(truth, null, 1));
}
console.log(specs.length + ' statements written');
