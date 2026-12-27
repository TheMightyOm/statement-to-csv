// cert10 probe generator: writes realistic synthetic statements as HTML plus expected rows.
// Expected amounts: bank = money in positive; card = the file after choosing "charges negative".
import fs from 'fs';
const OUT = new URL('./out/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const f2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3) + '.' + d; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const [y_, m_, d_] = [s => +s.slice(0, 4), s => +s.slice(5, 7), s => +s.slice(8, 10)];
const mmdd = s => s.slice(5, 7) + '/' + s.slice(8, 10);
const ddmm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
const dMon = s => d_(s) + ' ' + MON[m_(s) - 1];
const ddMon = s => s.slice(8, 10) + ' ' + MON[m_(s) - 1];
const s2 = s => s.slice(2, 4);
const MONd = s => MON[m_(s) - 1].toUpperCase() + ' ' + s.slice(8, 10);

const CSS = `body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#111;margin:36px}
h1{font-size:14pt;margin:0 0 4px} .meta{margin:2px 0} table{border-collapse:collapse;width:100%;margin:6px 0 14px}
th{font-size:8pt;text-align:left;border-bottom:1px solid #444;padding:3px 4px} td{padding:3px 4px;vertical-align:top}
.r{text-align:right} th.r{text-align:right} .sec{font-weight:bold;margin-top:12px;font-size:10pt} .sum td{padding:1px 4px}
.pb{page-break-before:always} .small{font-size:7pt;color:#555}`;
const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
// cols: [header, align('l'|'r'), width]; rows: arrays of cell html
const table = (cols, rows) => `<table><thead><tr>${cols.map(([h, a, w]) => `<th class="${a === 'r' ? 'r' : ''}" style="width:${w || 'auto'}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${cols[i][1] === 'r' ? 'r' : ''}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const sumTable = pairs => `<table class="sum" style="width:55%">${pairs.map(([k, v]) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`).join('')}</table>`;
function running(open, tx) { let b = open; return tx.map(t => { b = Math.round((b + t[2]) * 100) / 100; return b; }); }

const S = [];
const add = (id, html, expect) => S.push({ id, html, expect });

// S01 US checking, signed amount + balance, two pages, wrapped description, check number, numeric-leading merchants
{
  const open = 3412.08;
  const tx = [['2026-11-23', 'Card Purchase 11/21 7-ELEVEN 34561 AUSTIN TX', -12.47], ['2026-11-24', 'Payroll Direct Dep ACME CORP PPD ID: 9876543', 2210.55],
    ['2026-11-24', 'Check # 1043', -350.00], ['2026-11-27', 'Card Purchase 11/26 24 HOUR FITNESS USA', -39.99], ['2026-11-30', 'Zelle Payment To Maria Lopez Jpm99a1b2c3', -120.00],
    ['2026-12-01', 'ATM Withdrawal 12/01 1200 Congress Ave', -200.00], ['2026-12-02', 'Online Transfer To Sav ...4471 Transaction#: 18823412', -500.00], ['2026-12-04', 'Card Purchase 12/03 HEB #412 AUSTIN TX', -86.31],
    ['2026-12-07', 'Payroll Direct Dep ACME CORP PPD ID: 9876543', 2210.55], ['2026-12-08', 'Austin Energy Utility Pmt', -143.22], ['2026-12-10', 'Card Purchase 12/09 1-800-FLOWERS.COM', -64.98], ['2026-12-11', 'Monthly Service Fee', -12.00],
    ['2026-12-14', 'Card Purchase Return 12/12 TARGET 00012', 23.15], ['2026-12-15', 'Venmo Cashout PPD ID: 5264681992', 75.00], ['2026-12-17', 'Card Purchase 12/16 SHELL OIL 5744', -41.06], ['2026-12-18', 'Interest Payment', 0.31]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['DATE', 'l', '60px'], ['DESCRIPTION', 'l'], ['AMOUNT', 'r', '90px'], ['BALANCE', 'r', '90px']];
  const rows = tx.map((t, i) => [mmdd(t[0]), i === 6 ? 'Online Transfer To Sav ...4471<br>Transaction#: 18823412' : t[1], (t[2] < 0 ? '-' : '') + f2(t[2]), f2(bal[i])]);
  const html = doc(`<h1>CHASE</h1><div class="meta">November 21, 2026 through December 18, 2026</div><div class="meta">Primary Account: 000000483920114</div>
  <div class="sec">CHECKING SUMMARY</div>${sumTable([['Beginning Balance', '$' + f2(open)], ['Deposits and Additions', f2(tx.filter(t => t[2] > 0).reduce((a, t) => a + t[2], 0))], ['Electronic Withdrawals', '-' + f2(tx.filter(t => t[2] < 0).reduce((a, t) => a + t[2], 0))], ['Ending Balance', '$' + f2(close)]])}
  <div class="sec">TRANSACTION DETAIL</div>${table(cols, [['', 'Beginning Balance', '', '$' + f2(open)], ...rows.slice(0, 9)])}<div class="small">Page 1 of 2</div>
  <div class="pb"></div><div class="sec">TRANSACTION DETAIL (continued)</div>${table(cols, [...rows.slice(9), ['', 'Ending Balance', '', '$' + f2(close)]])}<div class="small">Page 2 of 2</div>`);
  add('S01-us-chase-checking-2page', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// Card statements (charges as positive on the statement). tx: [date, desc, statementSign amount (charges +)]
function cardUS(id, { prevLabel, prev, tx, period, extra = '' }) {
  const close = Math.round((prev + tx.reduce((a, t) => a + t[2], 0)) * 100) / 100;
  const pv = typeof prevLabel === 'function' ? prevLabel(prev) : (prev < 0 ? '-$' + f2(prev) : '$' + f2(prev));
  const nb = close < 0 ? '-$' + f2(close) : '$' + f2(close);
  const pays = tx.filter(t => t[2] < 0).reduce((a, t) => a + t[2], 0), purch = tx.filter(t => t[2] > 0).reduce((a, t) => a + t[2], 0);
  const cols = [['Date of Transaction', 'l', '90px'], ['Merchant Name or Transaction Description', 'l'], ['$ Amount', 'r', '90px']];
  const html = doc(`<h1>Credit Card Statement</h1><div class="meta">Opening/Closing Date ${period}</div><div class="meta">Account Number: XXXX XXXX XXXX 4417</div>
  <div class="sec">ACCOUNT SUMMARY</div>${sumTable([['Previous Balance', pv], ['Payment, Credits', (pays ? '-' : '') + '$' + f2(pays)], ['Purchases', '+$' + f2(purch)], ['Cash Advances', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', nb]])}
  ${sumTable([['Payment Due Date', '01/10/27'], ['Minimum Payment Due', '$' + (close > 0 ? '35.00' : '0.00')], ['Credit Limit', '$5,000'], ['Available Credit', '$' + f2(5000 - Math.max(close, 0))]])}
  ${extra}<div class="sec">ACCOUNT ACTIVITY</div>${table(cols, tx.map(t => [mmdd(t[0]), t[1], (t[2] < 0 ? '-' : '') + f2(t[2])]))}`);
  add(id, html, { card: true, rows: tx.map(t => ({ date: t[0], amount: -t[2] })) });
}
const buys = [['2026-11-16', 'AMAZON MKTPL*2K4L19 Amzn.com/bill WA', 42.18], ['2026-11-19', 'TRADER JOE S #552 AUSTIN TX', 61.40], ['2026-11-25', 'NETFLIX.COM 866-579-7172 CA', 15.49], ['2026-12-02', 'SHELL OIL 57442 AUSTIN TX', 38.12], ['2026-12-09', 'UBER *EATS HELP.UBER.COM CA', 24.81]];
// S02 card: previous balance in credit (printed CR), no payment this cycle
cardUS('S02-us-card-prev-credit-CR-no-payment', { prevLabel: v => '$' + f2(v) + ' CR', prev: -50.00, tx: buys, period: '11/14/26 - 12/13/26' });
// S03 same, credit printed with a minus sign
cardUS('S03-us-card-prev-credit-minus-no-payment', { prev: -75.00, tx: buys, period: '11/14/26 - 12/13/26' });
// S04 new card, opening 0, purchases and a refund
cardUS('S04-us-card-new-zero-open-refund', { prev: 0, tx: [...buys.slice(0, 3), ['2026-11-28', 'AMAZON MKTPL RETURN Amzn.com/bill WA', -18.99], ...buys.slice(3)], period: '11/14/26 - 12/13/26' });
// S05 owed then credit after a big refund, no payment
cardUS('S05-us-card-refund-to-credit', { prev: 300.00, tx: [['2026-11-18', 'BEST BUY 00012 AUSTIN TX', 64.99], ['2026-11-22', 'BEST BUY RETURN 00012 AUSTIN TX', -449.99], ['2026-12-01', 'SPOTIFY USA', 11.99]], period: '11/14/26 - 12/13/26' });
// S06 ordinary card with payment, returned payment and its fee
cardUS('S06-us-card-returned-payment', { prev: 812.40, tx: [['2026-11-15', 'PAYMENT THANK YOU-MOBILE', -812.40], ['2026-11-18', 'RETURNED PAYMENT', 812.40], ['2026-11-18', 'RETURNED PAYMENT FEE', 29.00], ...buys.slice(1)], period: '11/14/26 - 12/13/26' });

// S07 UK current account, Money out / Money in, balance once a day, dates only on first row of a day
{
  const open = 1204.33;
  const tx = [['2026-11-02', 'Card Payment to TESCO STORES 3021', -54.20], ['2026-11-02', 'Card Payment to PRET A MANGER', -6.85], ['2026-11-03', 'Direct Debit to THAMES WATER', -38.00], ['2026-11-05', 'Bill Payment from J SMITH Ref Rent share', 450.00],
    ['2026-11-09', 'Card Payment to TFL TRAVEL CH', -12.80], ['2026-11-09', 'Card Payment to WAITROSE 412', -71.15], ['2026-11-09', 'Standing Order to SAVINGS', -200.00], ['2026-11-16', 'Direct Debit to EE LIMITED', -32.00], ['2026-11-25', 'Bank Giro Credit ACME LTD SALARY', 2150.00], ['2026-11-27', 'Card Payment to AMAZON.CO.UK', -19.99]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Date', 'l', '55px'], ['Description', 'l'], ['Money out £', 'r', '80px'], ['Money in £', 'r', '80px'], ['Balance £', 'r', '80px']];
  const rows = [['1 Nov', 'Start balance', '', '', f2(open)]];
  tx.forEach((t, i) => { const firstOfDay = i === 0 || tx[i - 1][0] !== t[0], lastOfDay = i === tx.length - 1 || tx[i + 1][0] !== t[0]; rows.push([firstOfDay ? dMon(t[0]) : '', t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', lastOfDay ? f2(bal[i]) : '']); });
  rows.push(['30 Nov', 'End balance', '', '', f2(close)]);
  const html = doc(`<h1>Barclays</h1><div class="meta">Your Barclays Bank Account statement</div><div class="meta">1 Nov - 30 Nov 2026</div><div class="meta">Sort Code 20-00-00 Account No 12345678</div>
  ${sumTable([['Start balance', '£' + f2(open)], ['Money in', '£' + f2(tx.filter(t => t[2] > 0).reduce((a, t) => a + t[2], 0))], ['Money out', '£' + f2(tx.filter(t => t[2] < 0).reduce((a, t) => a + t[2], 0))], ['End balance', '£' + f2(close)]])}
  <div class="sec">Your transactions</div>${table(cols, rows)}`);
  add('S07-uk-barclays-once-a-day', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S08 Canada RBC chequing crossing New Year, balance printed once a day
{
  const open = 2840.17;
  const tx = [['2025-12-16', 'Interac purchase - 4471 LOBLAWS 1033', -92.44], ['2025-12-19', 'Payroll Deposit ACME CANADA', 1875.20], ['2025-12-22', 'Online Banking payment - 5521 HYDRO ONE', -118.73], ['2025-12-22', 'e-Transfer sent J TREMBLAY', -60.00],
    ['2025-12-29', 'Interac purchase - 8812 TIM HORTONS #22', -4.35], ['2026-01-02', 'Payroll Deposit ACME CANADA', 1875.20], ['2026-01-05', 'Monthly fee', -4.00], ['2026-01-09', 'Misc Payment ROGERS', -85.00], ['2026-01-13', 'e-Transfer received A LEE', 200.00]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Date', 'l', '60px'], ['Description', 'l'], ['Cheques &amp; Debits ($)', 'r', '95px'], ['Deposits &amp; Credits ($)', 'r', '95px'], ['Balance ($)', 'r', '85px']];
  const md = s => s.slice(8, 10) + ' ' + MON[m_(s) - 1];
  const rows = [['', 'Opening Balance', '', '', f2(open)]];
  tx.forEach((t, i) => { const first = i === 0 || tx[i - 1][0] !== t[0], last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; rows.push([first ? md(t[0]) : '', t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', last ? f2(bal[i]) : '']); });
  rows.push(['', 'Closing Balance', '', '', f2(close)]);
  const html = doc(`<h1>RBC Royal Bank</h1><div class="meta">Your account statement</div><div class="meta">From December 15, 2025 to January 14, 2026</div><div class="meta">RBC Day to Day Banking 01234-5678901</div>
  ${sumTable([['Your opening balance on December 15, 2025', '$' + f2(open)], ['Total deposits into your account', '+ ' + f2(tx.filter(t => t[2] > 0).reduce((a, t) => a + t[2], 0))], ['Total withdrawals from your account', '- ' + f2(tx.filter(t => t[2] < 0).reduce((a, t) => a + t[2], 0))], ['Your closing balance on January 14, 2026', '= $' + f2(close)]])}
  <div class="sec">Details of your account activity</div>${table(cols, rows)}`);
  add('S08-ca-rbc-chequing-new-year', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S09 Canada TD chequing: DESCRIPTION | CHEQUE/DEBIT | DEPOSIT/CREDIT | DATE | BALANCE, dates like NOV28
{
  const open = 1530.62;
  const tx = [['2026-11-03', 'TFR-TO 6284311', -300.00], ['2026-11-04', 'BELL CANADA BPY', -96.05], ['2026-11-07', 'PAYROLL DEP', 2104.88], ['2026-11-12', 'CHQ#00127-4410332', -750.00], ['2026-11-18', 'GC 4471-WITHDRAW', -100.00], ['2026-11-21', 'E-TRANSFER ***K9q', 45.00], ['2026-11-28', 'MONTHLY PLAN FEE', -16.95]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['DESCRIPTION', 'l'], ['CHEQUE/DEBIT', 'r', '90px'], ['DEPOSIT/CREDIT', 'r', '90px'], ['DATE', 'l', '55px'], ['BALANCE', 'r', '85px']];
  const td = s => MON[m_(s) - 1].toUpperCase() + s.slice(8, 10);
  const rows = [['BALANCE FORWARD', '', '', 'OCT31', f2(open)], ...tx.map((t, i) => [t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', td(t[0]), f2(bal[i])])];
  const html = doc(`<h1>TD Canada Trust</h1><div class="meta">Statement of Account</div><div class="meta">Branch No. 1234 Account No. 6284311</div><div class="meta">Statement Period OCT 31/26 - NOV 30/26</div><div class="meta">Statement From October 31, 2026 to November 30, 2026</div>
  ${table(cols, rows)}<div class="small">Closing balance ${f2(close)}</div>`);
  add('S09-ca-td-date-right', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S10 Australia CBA: balances with CR/DR, opening and closing rows inside the table, goes overdrawn
{
  const open = 412.66;
  const tx = [['2026-11-02', 'Wdl ATM CBA ATM SYDNEY NSW', -200.00], ['2026-11-04', 'Woolworths 1234 Sydney AU Card xx4471', -186.30], ['2026-11-06', 'Direct Debit 123456 TELSTRA', -89.00], ['2026-11-10', 'Salary ACME PTY LTD', 2450.00], ['2026-11-14', 'Transfer To xx9911 CommBank app Rent', -1300.00], ['2026-11-21', 'Opal Transport Sydney', -50.00], ['2026-11-27', 'Account Fee', -4.00]];
  const bal = running(open, tx), close = bal.at(-1);
  const b = v => '$' + f2(v) + (v < 0 ? ' DR' : ' CR');
  const cols = [['Date', 'l', '55px'], ['Transaction', 'l'], ['Debit', 'r', '80px'], ['Credit', 'r', '80px'], ['Balance', 'r', '95px']];
  const rows = [['01 Nov', '2026 OPENING BALANCE', '', '', b(open)], ...tx.map((t, i) => [ddMon(t[0]), t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? '$' + f2(t[2]) : '', b(bal[i])]), ['30 Nov', '2026 CLOSING BALANCE', '', '', b(close)]];
  const html = doc(`<h1>Commonwealth Bank</h1><div class="meta">Your Statement</div><div class="meta">Statement 41 (Page 1 of 1)</div><div class="meta">Period 1 Nov 2026 - 30 Nov 2026</div><div class="meta">BSB 062-000 Account Number 1234 5678 Smart Access</div>
  ${table(cols, rows)}`);
  add('S10-au-cba-cr-dr-balances', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S11 India HDFC: dd/mm/yy, Narration, Chq./Ref.No., Value Dt, Withdrawal Amt., Deposit Amt., Closing Balance, lakh grouping, summary at end
{
  const open = 145210.50;
  const tx = [['2026-11-02', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-631245789012-PAYMENT', -456.00, '0000631245789012'], ['2026-11-03', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-SALARY NOV', 185000.00, 'HDFCN52026110312'],
    ['2026-11-05', 'ACH D- TP ACH ICICI PRU-1234567', -12500.00, '0000004512879'], ['2026-11-08', 'POS 512345XXXXXX1234 BIGBAZAAR', -3245.60, '0000412345678'], ['2026-11-11', 'ATW-512345XXXXXX1234-S1AW1234-MUMBAI', -10000.00, '0000000001234'],
    ['2026-11-15', 'IMPS-631912345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', -25000.00, '0000631912345678'], ['2026-11-20', 'CREDIT INTEREST CAPITALISED', 812.00, '000000000000000'], ['2026-11-26', 'UPI-AMAZON PAY-AMAZONUPI@APL-UTIB0000100-6323-PAYMENT', -1299.00, '0000632345671234']];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Date', 'l', '50px'], ['Narration', 'l'], ['Chq./Ref.No.', 'l', '95px'], ['Value Dt', 'l', '50px'], ['Withdrawal Amt.', 'r', '75px'], ['Deposit Amt.', 'r', '75px'], ['Closing Balance', 'r', '80px']];
  const dmy2 = s => ddmm(s) + '/' + s.slice(2, 4);
  const rows = tx.map((t, i) => [dmy2(t[0]), t[1], t[3], dmy2(t[0]), t[2] < 0 ? lakh(t[2]) : '', t[2] > 0 ? lakh(t[2]) : '', lakh(bal[i])]);
  const dr = tx.filter(t => t[2] < 0), cr = tx.filter(t => t[2] > 0);
  const html = doc(`<h1>HDFC BANK</h1><div class="meta">Statement of account</div><div class="meta">Account No : 50100123456789 &nbsp; IFSC : HDFC0001234</div><div class="meta">Statement From : 01/11/2026 To : 30/11/2026</div>
  ${table(cols, rows)}<div class="sec">STATEMENT SUMMARY :-</div>
  <table style="width:100%"><tr><th>Opening Balance</th><th>Dr Count</th><th>Cr Count</th><th class="r">Debits</th><th class="r">Credits</th><th class="r">Closing Bal</th></tr>
  <tr><td>${lakh(open)}</td><td>${dr.length}</td><td>${cr.length}</td><td class="r">${lakh(dr.reduce((a, t) => a + t[2], 0))}</td><td class="r">${lakh(cr.reduce((a, t) => a + t[2], 0))}</td><td class="r">${lakh(close)}</td></tr></table>
  <div class="small">Generated On: 27/12/2026 10:41 Generated By: 12345678</div>`);
  add('S11-in-hdfc-lakh', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S12 US Amex-like card with sections, payment negative, total lines
{
  const prev = 1245.60;
  const pays = [['2026-11-20', 'ONLINE PAYMENT - THANK YOU', -1245.60]];
  const ch = [['2026-11-06', 'WHOLEFDS ARB 10234 AUSTIN TX', 54.12], ['2026-11-09', 'DELTA AIR LINES ATLANTA', 412.20], ['2026-11-15', 'STARBUCKS STORE 0912 AUSTIN TX', 7.85], ['2026-11-22', 'APPLE.COM/BILL 866-712-7753 CA', 2.99], ['2026-11-30', 'COSTCO WHSE #0681 AUSTIN TX', 135.18]];
  const fees = [['2026-12-03', 'Annual Membership Fee', 95.00]];
  const all = [...pays, ...ch, ...fees];
  const close = Math.round((prev + all.reduce((a, t) => a + t[2], 0)) * 100) / 100;
  const cols = [['Date', 'l', '70px'], ['Description', 'l'], ['Amount', 'r', '90px']];
  const r = t => [t[0].slice(5, 7) + '/' + t[0].slice(8, 10) + '/' + t[0].slice(2, 4), t[1], (t[2] < 0 ? '-$' : '$') + f2(t[2])];
  const html = doc(`<h1>American Express</h1><div class="meta">Blue Cash Everyday® Card</div><div class="meta">Closing Date 12/03/26</div><div class="meta">Account Ending 7-31004</div>
  ${sumTable([['Previous Balance', '$' + f2(prev)], ['Payments/Credits', '-$' + f2(1245.60)], ['New Charges', '+$' + f2(ch.reduce((a, t) => a + t[2], 0))], ['Fees', '+$95.00'], ['Interest Charged', '+$0.00'], ['New Balance', '$' + f2(close)], ['Minimum Payment Due', '$40.00'], ['Credit Limit', '$12,000.00']])}
  <div class="sec">Payments and Credits</div>${table(cols, pays.map(r))}<div>Total Payments and Credits -$1,245.60</div>
  <div class="sec">New Charges</div>${table(cols, ch.map(r))}<div>Total New Charges $${f2(ch.reduce((a, t) => a + t[2], 0))}</div>
  <div class="sec">Fees</div>${table(cols, fees.map(r))}<div>Total Fees for this Period $95.00</div>`);
  add('S12-us-amex-sections', html, { card: true, rows: all.map(t => ({ date: t[0], amount: -t[2] })) });
}

// S13 UK credit card, all positive, payments marked CR, two date columns
{
  const prev = 812.40;
  const tx = [['2026-11-03', '2026-11-04', 'SAINSBURYS S/MKTS LONDON', 43.27], ['2026-11-05', '2026-11-06', 'TRAINLINE.COM LONDON', 64.10], ['2026-11-12', '2026-11-12', 'PAYMENT RECEIVED - THANK YOU', -812.40], ['2026-11-14', '2026-11-16', 'DELIVEROO LONDON', 21.85], ['2026-11-20', '2026-11-21', 'BOOTS 1043 LONDON', 12.49], ['2026-11-24', '2026-11-25', 'REFUND ASOS.COM', -30.00]];
  const close = Math.round((prev + tx.reduce((a, t) => a + t[3], 0)) * 100) / 100;
  const cols = [['Transaction date', 'l', '80px'], ['Posting date', 'l', '75px'], ['Description', 'l'], ['Amount (£)', 'r', '90px']];
  const html = doc(`<h1>Credit Card Statement</h1><div class="meta">Statement date 30 November 2026</div><div class="meta">Card number ending 4417</div>
  ${sumTable([['Previous balance', '£' + f2(prev)], ['Payments and credits', '£' + f2(842.40) + ' CR'], ['New spending', '£' + f2(141.71)], ['New balance', '£' + f2(close)], ['Minimum payment', '£25.00'], ['Credit limit', '£3,000.00']])}
  <div class="sec">Your transactions</div>${table(cols, tx.map(t => [ddMon(t[0]), ddMon(t[1]), t[2], f2(t[3]) + (t[3] < 0 ? ' CR' : '')]))}`);
  add('S13-uk-card-cr-payments', html, { card: true, rows: tx.map(t => ({ date: t[0], amount: -t[3] })) });
}

// S14 US Chase-style checking with unsigned sections and no balance column
{
  const open = 2100.00;
  const dep = [['2026-11-07', 'ACME CORP PAYROLL PPD ID: 1234567890', 1600.00], ['2026-11-21', 'ACME CORP PAYROLL PPD ID: 1234567890', 1600.00], ['2026-11-25', 'Remote Online Deposit 1', 245.50]];
  const chk = [['2026-11-10', '1051', 450.00], ['2026-11-17', '1052', 150.00]];
  const wd = [['2026-11-03', 'Spectrum 855-707-7328 NY 1234 Web ID: 1234567', 89.99], ['2026-11-12', 'Geico Auto Insurance PPD ID: 9876', 132.40], ['2026-11-19', 'Online Payment 12345 To Landlord LLC', 1450.00], ['2026-11-28', 'Card Purchase 11/27 Costco Whse #0681', 212.17]];
  const tin = dep.reduce((a, t) => a + t[2], 0), tch = chk.reduce((a, t) => a + t[2], 0), twd = wd.reduce((a, t) => a + t[2], 0);
  const close = Math.round((open + tin - tch - twd) * 100) / 100;
  const html = doc(`<h1>CHASE</h1><div class="meta">November 1, 2026 through November 30, 2026</div><div class="meta">Account Number: 000000123456789</div>
  <div class="sec">CHECKING SUMMARY</div>${sumTable([['Beginning Balance', '$' + f2(open)], ['Deposits and Additions', f2(tin)], ['Checks Paid', '-' + f2(tch)], ['Electronic Withdrawals', '-' + f2(twd)], ['Ending Balance', '$' + f2(close)]])}
  <div class="sec">DEPOSITS AND ADDITIONS</div>${table([['DATE', 'l', '60px'], ['DESCRIPTION', 'l'], ['AMOUNT', 'r', '90px']], dep.map(t => [mmdd(t[0]), t[1], '$' + f2(t[2])]))}<div>Total Deposits and Additions $${f2(tin)}</div>
  <div class="sec">CHECKS PAID</div>${table([['CHECK NO.', 'l', '70px'], ['DESCRIPTION', 'l'], ['DATE PAID', 'l', '70px'], ['AMOUNT', 'r', '90px']], chk.map(t => [t[1], '', mmdd(t[0]), '$' + f2(t[2])]))}<div>Total Checks Paid $${f2(tch)}</div>
  <div class="sec">ELECTRONIC WITHDRAWALS</div>${table([['DATE', 'l', '60px'], ['DESCRIPTION', 'l'], ['AMOUNT', 'r', '90px']], wd.map(t => [mmdd(t[0]), t[1], '$' + f2(t[2])]))}<div>Total Electronic Withdrawals $${f2(twd)}</div>`);
  const rows = [...dep.map(t => ({ date: t[0], amount: t[2] })), ...chk.map(t => ({ date: t[0], amount: -t[2] })), ...wd.map(t => ({ date: t[0], amount: -t[2] }))];
  add('S14-us-chase-sections-unsigned', html, { rows });
}

// S15 US fintech newest first, Type column, +/- signed amounts with $
{
  const open = 812.10;
  const tx = [['2026-11-02', 'Spotify USA', -11.99, 'Debit'], ['2026-11-05', 'Direct deposit from ACME INC', 1420.00, 'Credit'], ['2026-11-06', 'Round up transfer to Savings', -3.21, 'Transfer'], ['2026-11-11', 'Walmart Supercenter #1234', -64.12, 'Debit'], ['2026-11-19', 'Cash App*Jane Doe', -40.00, 'Debit'], ['2026-11-20', 'Direct deposit from ACME INC', 1420.00, 'Credit'], ['2026-11-28', 'ATM fee reimbursement', 2.50, 'Credit']];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Transaction date', 'l', '90px'], ['Description', 'l'], ['Type', 'l', '60px'], ['Amount', 'r', '80px'], ['Settlement date', 'l', '90px'], ['Balance', 'r', '80px']];
  const lg = s => MON[m_(s) - 1] + ' ' + d_(s) + ', ' + y_(s);
  const rows = tx.map((t, i) => [lg(t[0]), t[1], t[3], (t[2] < 0 ? '-$' : '+$') + f2(t[2]), lg(t[0]), '$' + f2(bal[i])]).reverse();
  const html = doc(`<h1>Checking Account Statement</h1><div class="meta">Statement period: Nov 1, 2026 - Nov 30, 2026</div><div class="meta">Beginning balance on Nov 1: $${f2(open)}</div><div class="meta">Ending balance on Nov 30: $${f2(close)}</div>
  <div class="sec">Transactions</div>${table(cols, rows)}`);
  add('S15-us-fintech-newest-first', html, { rows: [...tx].reverse().map(t => ({ date: t[0], amount: t[2] })) });
}

// S16 India SBI: Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance, "Balance as on"
{
  const open = 45210.50;
  const tx = [['2026-11-03', 'BY TRANSFER-NEFT*HDFC0000240*N307261234*ACME', 52000.00, 'TRANSFER FROM 4897691162094'], ['2026-11-04', 'TO TRANSFER-UPI/DR/631234567890/ZOMATO/YESB', -389.00, 'TRANSFER TO 4897691162095'],
    ['2026-11-09', 'ATM WDL-ATM CASH 1234 ANDHERI EAST', -5000.00, '1234'], ['2026-11-15', 'DEBIT-ACHDr NACH00000000012345 LIC OF INDIA', -8400.00, ''], ['2026-11-30', 'CREDIT INTEREST', 210.00, '']];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Txn Date', 'l', '65px'], ['Value Date', 'l', '65px'], ['Description', 'l'], ['Ref No./Cheque No.', 'l', '100px'], ['Debit', 'r', '70px'], ['Credit', 'r', '70px'], ['Balance', 'r', '80px']];
  const lg = s => d_(s) + ' ' + MON[m_(s) - 1] + ' ' + y_(s);
  const rows = tx.map((t, i) => [lg(t[0]), lg(t[0]), t[1], t[3], t[2] < 0 ? lakh(t[2]) : '', t[2] > 0 ? lakh(t[2]) : '', lakh(bal[i])]);
  const html = doc(`<h1>State Bank of India</h1><div class="meta">Account Statement from 1 Nov 2026 to 30 Nov 2026</div><div class="meta">IFSC Code : SBIN0001234</div><div class="meta">Balance as on 1 Nov 2026 : ${lakh(open)}</div>
  ${table(cols, rows)}<div class="meta">Balance as on 30 Nov 2026 : ${lakh(close)}</div>`);
  add('S16-in-sbi-balance-as-on', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S17 Canada TD Visa crossing New Year, two date columns, payment negative
{
  const prev = 1020.33;
  const tx = [['2025-12-11', '2025-12-12', 'AMAZON.CA AMAZON.CA ON', 58.40], ['2025-12-18', '2025-12-19', 'PAYMENT - THANK YOU', -1020.33], ['2025-12-23', '2025-12-24', 'SHOPPERS DRUG MART #12 TORONTO ON', 23.17], ['2025-12-29', '2025-12-30', 'PETRO-CANADA 12345 TORONTO ON', 61.02], ['2026-01-02', '2026-01-03', 'NETFLIX.COM 844-505-2993 ON', 18.07], ['2026-01-06', '2026-01-07', 'METRO 512 TORONTO ON', 74.66]];
  const close = Math.round((prev + tx.reduce((a, t) => a + t[3], 0)) * 100) / 100;
  const cols = [['TRANSACTION DATE', 'l', '85px'], ['POSTING DATE', 'l', '75px'], ['ACTIVITY DESCRIPTION', 'l'], ['AMOUNT($)', 'r', '90px']];
  const html = doc(`<h1>TD Cash Back Visa Infinite* Card</h1><div class="meta">STATEMENT DATE: January 9, 2026</div><div class="meta">STATEMENT PERIOD: December 10, 2025 to January 9, 2026</div>
  ${sumTable([['PREVIOUS STATEMENT BALANCE', '$' + f2(prev)], ['Payments &amp; Credits', '-$' + f2(1020.33)], ['Purchases &amp; Debits', '$' + f2(235.32)], ['NEW BALANCE', '$' + f2(close)], ['Minimum Payment', '$10.00'], ['Credit Limit', '$8,000.00']])}
  ${table(cols, [['', '', 'PREVIOUS STATEMENT BALANCE', '$' + f2(prev)], ...tx.map(t => [MONd(t[0]), MONd(t[1]), t[2], (t[3] < 0 ? '-$' : '$') + f2(t[3])]), ['', '', 'NEW BALANCE', '$' + f2(close)]])}`);
  add('S17-ca-td-visa-new-year', html, { card: true, rows: tx.map(t => ({ date: t[0], amount: -t[3] })) });
}

// S18 Australia card: dd/mm/yy all days <= 12, period gives the order, payment negative
{
  const prev = 820.15;
  const tx = [['2026-11-02', 'COLES 0765 MELBOURNE', 74.20], ['2026-11-04', 'PAYMENT RECEIVED BPAY THANK YOU', -820.15], ['2026-11-06', 'MYKI TOP UP MELBOURNE', 30.00], ['2026-11-09', 'JB HI FI 112 MELBOURNE', 249.00], ['2026-11-11', 'UBER *TRIP SYDNEY', 18.43], ['2026-11-12', 'BUNNINGS 380000 HAWTHORN', 56.10]];
  const close = Math.round((prev + tx.reduce((a, t) => a + t[2], 0)) * 100) / 100;
  const cols = [['Date', 'l', '65px'], ['Transaction details', 'l'], ['Amount A$', 'r', '90px']];
  const dmy2 = s => ddmm(s) + '/' + s.slice(2, 4);
  const html = doc(`<h1>Westpac Low Rate Card</h1><div class="meta">Statement period 01/11/26 - 30/11/26</div><div class="meta">Card number 4564 XXXX XXXX 1234</div>
  ${sumTable([['Opening balance', '$' + f2(prev)], ['Payments/refunds', '-$' + f2(820.15)], ['Purchases', '$' + f2(427.73)], ['Closing balance', '$' + f2(close)], ['Minimum payment due', '$' + f2(13.00)], ['Credit limit', '$6,000.00']])}
  ${table(cols, tx.map(t => [dmy2(t[0]), t[1], (t[2] < 0 ? '-' : '') + f2(t[2])]))}`);
  add('S18-au-card-ddmmyy-ambiguous', html, { card: true, rows: tx.map(t => ({ date: t[0], amount: -t[2] })) });
}

// S19 Wells Fargo style: Date | Check Number | Description | Deposits/Additions | Withdrawals/Subtractions | Ending daily balance
{
  const open = 3000.00;
  const tx = [['2026-11-03', 'Purchase authorized on 11/01 Safeway #1234 Oakland CA S386305', -82.17, ''], ['2026-11-03', 'PG&E Web Online 110326 123456789', -144.10, ''], ['2026-11-06', 'ACME Inc Payroll 110626 XXXXX1234', 2310.40, ''],
    ['2026-11-10', 'Check', -400.00, '1203'], ['2026-11-13', 'Zelle to Lee J on 11/13 Ref #RP0Abc123', -75.00, ''], ['2026-11-13', 'ATM Withdrawal authorized on 11/13 1 Market St', -60.00, ''], ['2026-11-20', 'ACME Inc Payroll 112026 XXXXX1234', 2310.40, ''], ['2026-11-28', 'Monthly Service Fee', -10.00, '']];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Date', 'l', '45px'], ['Check<br>Number', 'l', '55px'], ['Description', 'l'], ['Deposits/<br>Additions', 'r', '75px'], ['Withdrawals/<br>Subtractions', 'r', '80px'], ['Ending daily<br>balance', 'r', '80px']];
  const md = s => +s.slice(5, 7) + '/' + +s.slice(8, 10);
  const rows = tx.map((t, i) => [md(t[0]), t[3], t[1], t[2] > 0 ? f2(t[2]) : '', t[2] < 0 ? f2(t[2]) : '', (i === tx.length - 1 || tx[i + 1][0] !== t[0]) ? f2(bal[i]) : '']);
  const html = doc(`<h1>Wells Fargo Everyday Checking</h1><div class="meta">Statement period activity summary</div><div class="meta">November 30, 2026 &nbsp; Page 1 of 2</div>
  ${sumTable([['Beginning balance on 11/1', '$' + f2(open)], ['Deposits/Additions', f2(4620.80)], ['Withdrawals/Subtractions', '- ' + f2(771.27)], ['Ending balance on 11/30', '$' + f2(close)]])}
  <div class="sec">Transaction history</div>${table(cols, rows)}<div>Ending balance on 11/30 ${f2(close)}</div><div>Totals $4,620.80 $771.27</div>`);
  add('S19-us-wf-daily-balance', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S20 UK Nationwide style numeric dates with full years, all days <= 12, no £ in table
{
  const open = 640.00;
  const tx = [['2026-11-02', 'Contactless payment GREGGS', -3.85], ['2026-11-03', 'Direct debit COUNCIL TAX', -142.00], ['2026-11-05', 'Bank credit ACME LTD', 1890.00], ['2026-11-09', 'Visa purchase ARGOS', -24.99], ['2026-11-11', 'Transfer to 07-02-31 12345678', -300.00], ['2026-11-12', 'Contactless payment COSTA', -4.10]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['Date', 'l', '70px'], ['Description', 'l'], ['£Out', 'r', '80px'], ['£In', 'r', '80px'], ['£Balance', 'r', '85px']];
  const full = s => ddmm(s) + '/' + y_(s);
  const rows = [['01/11/2026', 'Balance brought forward', '', '', f2(open)], ...tx.map((t, i) => [full(t[0]), t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', f2(bal[i])])];
  const html = doc(`<h1>Nationwide FlexAccount</h1><div class="meta">Statement no: 112</div><div class="meta">Sort code 07-02-31 Account no 12345678</div>${table(cols, rows)}<div>Balance carried forward ${f2(close)}</div>`);
  add('S20-uk-nationwide-numeric-ambiguous', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}


// S21 UK Lloyds: Money In before Money Out, Type codes, header units in brackets
{
  const open = 523.18;
  const tx = [['2026-11-02', 'TESCO STORES 2341', 'DEB', -22.45], ['2026-11-04', 'J SMITH RENT SHARE', 'FPI', 400.00], ['2026-11-06', 'BRITISH GAS', 'DD', -61.00], ['2026-11-13', 'SAVINGS POT', 'SO', -100.00], ['2026-11-18', 'ACME LTD', 'BGC', 1720.00], ['2026-11-26', 'NETFLIX.COM', 'DEB', -10.99]];
  const bal = running(open, tx.map(t => [t[0], t[1], t[3]])), close = bal.at(-1);
  const cols = [['Date', 'l', '65px'], ['Description', 'l'], ['Type', 'l', '40px'], ['Money In (£)', 'r', '80px'], ['Money Out (£)', 'r', '80px'], ['Balance (£)', 'r', '80px']];
  const rows = tx.map((t, i) => [ddMon(t[0]) + ' ' + s2(t[0]), t[1], t[2], t[3] > 0 ? f2(t[3]) : '', t[3] < 0 ? f2(t[3]) : '', f2(bal[i])]);
  const html = doc(`<h1>Lloyds Bank</h1><div class="meta">Classic Account</div><div class="meta">01 November 2026 to 30 November 2026</div><div class="meta">Sort code 30-00-00 Account number 12345678</div>
  ${sumTable([['Balance on 01 November 2026', '£' + f2(open)], ['Money In', '£' + f2(2120)], ['Money Out', '£' + f2(194.44)], ['Balance on 30 November 2026', '£' + f2(close)]])}
  ${table(cols, rows)}`);
  add('S21-uk-lloyds-in-before-out', html, { rows: tx.map(t => ({ date: t[0], amount: t[3] })) });
}

// S22 India ICICI: "Withdrawal Amount (INR )" headers with a space, S No. column, dd-mm-yyyy
{
  const open = 82340.25;
  const tx = [['2026-11-02', 'UPI/631245781234/Grocery/paytmqr@ptys/Paytm Payme', -842.00], ['2026-11-05', 'NEFT-ICIC0000104-ACME TECHNOLOGIES PVT LTD', 98500.00], ['2026-11-08', 'BIL/ONL/000412345678/TATA POWER/2026110812345', -2310.00], ['2026-11-19', 'MMT/IMPS/632312345678/RENT/R KUMAR/HDFC0001234', -22000.00], ['2026-11-30', 'Int.Pd:01-08-2026 to 31-10-2026', 418.00]];
  const bal = running(open, tx), close = bal.at(-1);
  const cols = [['S No.', 'l', '35px'], ['Value Date', 'l', '65px'], ['Transaction Date', 'l', '70px'], ['Cheque Number', 'l', '55px'], ['Transaction Remarks', 'l'], ['Withdrawal Amount (INR )', 'r', '80px'], ['Deposit Amount (INR )', 'r', '80px'], ['Balance (INR )', 'r', '80px']];
  const dmy = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + y_(s);
  const rows = tx.map((t, i) => [String(i + 1), dmy(t[0]), dmy(t[0]), '', t[1], t[2] < 0 ? lakh(t[2]) : '0.00', t[2] > 0 ? lakh(t[2]) : '0.00', lakh(bal[i])]);
  const html = doc(`<h1>ICICI Bank</h1><div class="meta">Detailed Statement</div><div class="meta">Transactions List - Savings Account 000401234567 (INR) - 01/11/2026 to 30/11/2026</div><div class="meta">Opening Balance : ${lakh(open)}</div>
  ${table(cols, rows)}<div>Closing Balance : ${lakh(close)}</div>`);
  add('S22-in-icici-inr-space-headers', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S23 US card (Capital One style): autopay, pending section, interest line at the end, trans + post dates as "Nov 3"
{
  const prev = 640.22;
  const tx = [['2026-11-03', 'KROGER #412 COLUMBUS OH', 88.15], ['2026-11-09', 'CAPITAL ONE AUTOPAY PYMT', -640.22], ['2026-11-12', 'AMZN Mktp US*2K1ZZ8 Amzn.com/billWA', 34.99], ['2026-11-21', 'SQ *BLUE BOTTLE COFFEE Columbus OH', 6.75], ['2026-12-01', 'HULU 877-8244858 CA', 17.99]];
  const close = Math.round((prev + tx.reduce((a, t) => a + t[2], 0)) * 100) / 100;
  const cols = [['Trans Date', 'l', '60px'], ['Post Date', 'l', '60px'], ['Description', 'l'], ['Amount', 'r', '90px']];
  const md = s => MON[m_(s) - 1] + ' ' + d_(s);
  const html = doc(`<h1>Capital One Quicksilver</h1><div class="meta">Nov 04, 2026 - Dec 03, 2026 | 30 days in Billing Cycle</div>
  ${sumTable([['Previous Balance', '$' + f2(prev)], ['Payments', '- $' + f2(640.22)], ['Other Credits', '- $0.00'], ['Transactions', '+ $' + f2(147.88)], ['Cash Advances', '+ $0.00'], ['Fees Charged', '+ $0.00'], ['Interest Charged', '+ $0.00'], ['New Balance', '= $' + f2(close)], ['Minimum Payment Due', '$25.00'], ['Credit Limit', '$3,000.00']])}
  <div class="sec">Transactions</div>${table(cols, tx.map(t => [md(t[0]), md(t[0]), t[1], (t[2] < 0 ? '- $' : '$') + f2(t[2])]))}
  <div class="sec">Pending transactions</div>${table(cols, [['Dec 2', '', 'TARGET 00021 COLUMBUS OH', '$45.10']])}
  <div class="sec">Interest Charge Calculation</div><table><tr><th>Type of Balance</th><th>Annual Percentage Rate (APR)</th><th class="r">Balance Subject to Interest Rate</th><th class="r">Interest Charge</th></tr><tr><td>Purchases</td><td>29.74%</td><td class="r">$0.00</td><td class="r">$0.00</td></tr><tr><td>Cash Advances</td><td>29.74%</td><td class="r">$0.00</td><td class="r">$0.00</td></tr></table>`);
  add('S23-us-capone-pending-interest', html, { card: true, rows: tx.map(t => ({ date: t[0], amount: -t[2] })) });
}

// S24 US credit union: Withdrawals / Deposits columns, trailing-minus balance when overdrawn, "Previous Balance" row
{
  const open = 145.20;
  const tx = [['2026-11-02', 'POS DEBIT WALMART #4521', -95.40], ['2026-11-03', 'ACH DEBIT NETFLIX', -15.49], ['2026-11-03', 'ACH DEBIT GEICO', -98.00], ['2026-11-05', 'COURTESY PAY FEE', -25.00], ['2026-11-06', 'ACH CREDIT ACME PAYROLL', 1350.00], ['2026-11-14', 'SHARE DRAFT 0412', -300.00]];
  const bal = running(open, tx), close = bal.at(-1);
  const b = v => f2(v) + (v < 0 ? '-' : '');
  const cols = [['Date', 'l', '55px'], ['Transaction Description', 'l'], ['Withdrawals', 'r', '80px'], ['Deposits', 'r', '80px'], ['Balance', 'r', '80px']];
  const rows = [['11/01', 'Previous Balance', '', '', b(open)], ...tx.map((t, i) => [mmdd(t[0]), t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', b(bal[i])]), ['11/30', 'Ending Balance', '', '', b(close)]];
  const html = doc(`<h1>Members First Federal Credit Union</h1><div class="meta">Statement Period 11/01/2026 thru 11/30/2026</div><div class="meta">Member Number 123456</div><div class="sec">SHARE DRAFT CHECKING 0012</div>${table(cols, rows)}`);
  add('S24-us-cu-trailing-minus-overdrawn', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S25 UK HSBC: Paid out / Paid in, BALANCE BROUGHT FORWARD, payment type codes before description, balance with D for overdrawn
{
  const open = 85.12;
  const tx = [['2026-11-03', 'VIS SAINSBURYS S/MKT', -42.30], ['2026-11-03', 'DD VODAFONE LTD', -55.00], ['2026-11-07', 'CR ACME UK LTD', 1980.00], ['2026-11-10', ')))  COSTA COFFEE', -3.95], ['2026-11-17', 'SO RENT J BROWN', -850.00], ['2026-11-24', 'BP TO SAVINGS', -500.00]];
  const bal = running(open, tx), close = bal.at(-1);
  const b = v => f2(v) + (v < 0 ? ' D' : '');
  const cols = [['Date', 'l', '55px'], ['Payment type and details', 'l'], ['Paid out', 'r', '80px'], ['Paid in', 'r', '80px'], ['Balance', 'r', '80px']];
  const rows = [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', b(open)]];
  tx.forEach((t, i) => { const first = i === 0 || tx[i - 1][0] !== t[0], last = i === tx.length - 1 || tx[i + 1][0] !== t[0]; rows.push([first ? ddMon(t[0]) + ' ' + s2(t[0]) : '', t[1], t[2] < 0 ? f2(t[2]) : '', t[2] > 0 ? f2(t[2]) : '', last ? b(bal[i]) : '']); });
  rows.push(['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', b(close)]);
  const html = doc(`<h1>HSBC UK</h1><div class="meta">Your Statement</div><div class="meta">1 November to 30 November 2026</div><div class="meta">Sortcode 40-00-00 Account Number 12345678</div>
  <div class="sec">Your Bank Account details</div>${table(cols, rows)}`);
  add('S25-uk-hsbc-paid-out-in-2digit-year', html, { rows: tx.map(t => ({ date: t[0], amount: t[2] })) });
}

// S26 bank with two narrow date columns whose headers wrap: "Transaction / date" then "Posting / date"
{
  const open = 1500.00;
  const tx = [['2026-11-02', '2026-11-03', 'CARD PURCHASE GROCER', -45.10], ['2026-11-05', '2026-11-06', 'SALARY ACME', 2000.00], ['2026-11-09', '2026-11-10', 'CARD PURCHASE FUEL', -60.25], ['2026-11-14', '2026-11-16', 'UTILITY DIRECT DEBIT', -88.00]];
  const bal = running(open, tx.map(t => [t[1], t[2], t[3]])), close = bal.at(-1);
  const cols = [['Transaction date', 'l', '52px'], ['Posting date', 'l', '52px'], ['Description', 'l'], ['Debit', 'r', '80px'], ['Credit', 'r', '80px'], ['Balance', 'r', '80px']];
  const rows = tx.map((t, i) => [dMon(t[0]), dMon(t[1]), t[2], t[3] < 0 ? f2(t[3]) : '', t[3] > 0 ? f2(t[3]) : '', f2(bal[i])]);
  const html = doc(`<h1>Current Account Statement</h1><div class="meta">Statement period 1 November 2026 to 30 November 2026</div><div class="meta">Opening balance ${f2(open)}</div><div class="meta">Closing balance ${f2(close)}</div>${table(cols, rows)}`);
  add('S26-bank-wrapped-trans-post-date', html, { rows: tx.map(t => ({ date: t[0], amount: t[3] })) });
}

for (const s of S) { fs.writeFileSync(OUT + s.id + '.html', s.html); fs.writeFileSync(OUT + s.id + '.json', JSON.stringify(s.expect, null, 1)); }
console.log(S.length + ' statements written');
