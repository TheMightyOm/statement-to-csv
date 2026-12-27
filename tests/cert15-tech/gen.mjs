// Certifier-15 probes: synthetic statements (generated test data, no real bank). Writes html/<id>.html and probes.json.
import fs from 'fs';
const dir = new URL('./', import.meta.url).pathname;
fs.mkdirSync(dir + 'html', { recursive: true });
const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;color:#111;margin:36px}
h1{font-size:14pt;margin:0}.m{color:#444;font-size:8.5pt}h2{font-size:10.5pt;margin:16px 0 2px}
table{border-collapse:collapse;width:100%;margin-top:6px}th{text-align:left;border-bottom:1px solid #444;padding:3px 6px;font-size:8.5pt}
td{padding:3px 6px;vertical-align:top}td.n,th.n{text-align:right;white-space:nowrap}.pb{page-break-before:always}.box td{padding:1px 6px}`;
const money = (v, o = {}) => {
  const a = Math.abs(v), s = o.lakh ? lakh(a) : a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (o.cur || '') + s;
};
function lakh(a) { const [i, d] = a.toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const table = (cols, rows, numIdx) => `<table><tr>${cols.map((c, i) => `<th${numIdx.includes(i) ? " class='n'" : ''}>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td${numIdx.includes(i) ? " class='n'" : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
const page = (body) => `<!doctype html><html><head><meta charset='utf-8'><style>${CSS}</style></head><body>${body}</body></html>`;
const banner = (name) => `<h1>${name}</h1><div class='m'>SAMPLE STATEMENT - NOT A REAL BANK - generated test data</div><div class='m'>Test Customer &nbsp; Account ****0000</div>`;
const probes = [];
const add = (id, html, expect) => { fs.writeFileSync(dir + `html/${id}.html`, page(html)); probes.push({ id, ...expect }); };
const iso = (m, d, y = 2026) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const mdy = (m, d) => `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// rows: [m, d, desc, signed amount]
function running(open, rows) { let b = open; return rows.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [...r, b]; }); }

// P01 US checking, signed amount + balance, marketing footer mentions a credit card.
{
  const rows = running(2450.10, [[11, 3, 'PAYROLL ACME CORP DIRECT DEP', 2310.55], [11, 4, 'POS PURCHASE GROCERY OUTLET #22', -84.17], [11, 6, 'ONLINE TRANSFER TO SAVINGS', -500], [11, 9, 'CHECK 1043', -120], [11, 12, 'ATM WITHDRAWAL 5TH ST', -60], [11, 15, 'ZELLE FROM J SMITH', 45.5], [11, 18, 'ELECTRIC CO AUTOPAY', -132.88], [11, 24, 'POS PURCHASE HARDWARE DEPOT', -47.29], [11, 30, 'INTEREST PAID', 0.42]]);
  const close = rows[rows.length - 1][4];
  add('P01-us-signed-balance-card-promo', banner('Example Community Bank') + `<div>Statement period: November 1, 2026 through November 30, 2026</div><div>Everyday Checking</div>
  <table class='box'><tr><td>Beginning balance on November 1</td><td class='n'>$2,450.10</td></tr><tr><td>Ending balance on November 30</td><td class='n'>$${money(close)}</td></tr></table>
  <h2>Transaction history</h2>` + table(['Date', 'Description', 'Amount', 'Balance'], rows.map(r => [mdy(r[0], r[1]), r[2], (r[3] < 0 ? '-' : '') + money(r[3]), money(r[4])]), [2, 3]) +
  `<p class='m'>Earn 2% cash back on everything with the Example Bank Visa Signature credit card. Visit any branch.</p>`, { kind: 'bank', rows: rows.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P02 same shape, no summary balances, overdraft notice mentions a line of credit.
{
  const rows = running(812.4, [[10, 2, 'MOBILE DEPOSIT', 350], [10, 5, 'NETFLIX.COM', -15.49], [10, 7, 'SHELL OIL 5741', -41.2], [10, 11, 'VENMO CASHOUT', 120], [10, 19, 'RENT PAYMENT ONLINE', -1100], [10, 23, 'PAYROLL BETA LLC', 1785.33], [10, 28, 'MONTHLY SERVICE FEE', -12]]);
  add('P02-us-signed-balance-loc-notice', banner('Example Savings Bank') + `<div>Statement Period 10/01/2026 - 10/31/2026</div>
  <h2>Account Activity</h2>` + table(['Date', 'Description', 'Amount', 'Balance'], rows.map(r => [mdy(r[0], r[1]), r[2], (r[3] < 0 ? '-' : '') + money(r[3]), money(r[4])]), [2, 3]) +
  `<p class='m'>Overdraft Protection: link this account to your savings or a personal line of credit to cover overdrafts.</p>`, { kind: 'bank', rows: rows.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P03 US checking with section tables, all amounts positive, section totals.
{
  const dep = [[9, 1, 'Payroll Deposit Gamma Inc', 1904.22], [9, 15, 'Payroll Deposit Gamma Inc', 1904.22], [9, 20, 'Remote Online Deposit 1', 260]];
  const chk = [[9, 8, '2201', 75], [9, 22, '2202', 410.5]];
  const card = [[9, 3, 'Card Purchase 09/02 Trader Foods #54', 96.43], [9, 9, 'Card Purchase 09/08 Total Wine & More', 54.1], [9, 17, 'ATM Withdrawal 09/17 Main St', 100]];
  const elec = [[9, 5, 'Gas Utility Autopay', 61.07], [9, 25, 'Credit Card Payment Example Card', 800]];
  const open = 3120.55, sum = r => r.reduce((a, x) => a + x[3], 0);
  const close = Math.round((open + sum(dep) - sum(chk) - sum(card) - sum(elec)) * 100) / 100;
  const t = (title, rs) => `<h2>${title}</h2>` + table(['Date', 'Description', 'Amount'], [...rs.map(r => [mdy(r[0], r[1]), r[2], '$' + money(r[3])]), ['', 'Total ' + title, '$' + money(sum(rs))]], [2]);
  add('P03-us-sections-positive', banner('Example National Bank') + `<div>September 1, 2026 through September 30, 2026</div>
  <table class='box'><tr><td>Beginning Balance</td><td class='n'>$${money(open)}</td></tr><tr><td>Deposits and Additions</td><td class='n'>${money(sum(dep))}</td></tr><tr><td>Checks Paid</td><td class='n'>-${money(sum(chk))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class='n'>-${money(sum(card))}</td></tr><tr><td>Electronic Withdrawals</td><td class='n'>-${money(sum(elec))}</td></tr><tr><td>Ending Balance</td><td class='n'>$${money(close)}</td></tr></table>` +
    t('Deposits and Additions', dep) + `<h2>Checks Paid</h2>` + table(['Check No.', 'Date Paid', 'Amount'], [...chk.map(r => [r[2], mdy(r[0], r[1]), '$' + money(r[3])]), ['Total Checks Paid', '', '$' + money(sum(chk))]], [2]) +
    t('ATM & Debit Card Withdrawals', card) + t('Electronic Withdrawals', elec),
  { kind: 'bank', rows: [...dep.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })), ...chk.map(r => ({ date: iso(r[0], r[1]), amount: -r[3] })), ...card.map(r => ({ date: iso(r[0], r[1]), amount: -r[3] })), ...elec.map(r => ({ date: iso(r[0], r[1]), amount: -r[3] }))], unordered: true });
}
// P04 US card: payments negative, purchases positive, fees + interest sections, undated interest lines.
{
  const pay = [[10, 14, 'Payment Thank You-Mobile', -650]];
  const pur = [[10, 2, 'SQ *BLUE BOTTLE COFFEE', 6.75], [10, 4, 'AMAZON MKTPLACE PMTS', 43.18], [10, 9, 'UBER *TRIP', 18.42], [10, 21, 'DELTA AIR LINES', 412.6], [10, 22, 'RETURN AMAZON MKTPLACE', -21.99]];
  const fees = [[10, 25, 'LATE FEE', 29]];
  const intr = [[10, 27, 'PURCHASE INTEREST CHARGE', 14.31]];
  const prev = 1210.77, all = [...pay, ...pur, ...fees, ...intr];
  const nb = Math.round((prev + all.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  const sign = v => (v < 0 ? '-' : '') + money(v);
  add('P04-us-card-sections', banner('Example Card Services') + `<div>Opening/Closing Date 09/28/26 - 10/27/26</div>
  <table class='box'><tr><td>Previous Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payment, Credits</td><td class='n'>-$671.99</td></tr><tr><td>Purchases</td><td class='n'>+$481.00</td></tr><tr><td>Fees Charged</td><td class='n'>+$29.00</td></tr><tr><td>Interest Charged</td><td class='n'>+$14.31</td></tr><tr><td>New Balance</td><td class='n'>$${money(nb)}</td></tr>
  <tr><td>Minimum Payment Due</td><td class='n'>$35.00</td></tr><tr><td>Credit Limit</td><td class='n'>$5,000.00</td></tr></table>
  <h2>ACCOUNT ACTIVITY</h2>` + table(['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], [['', 'PAYMENTS AND OTHER CREDITS', ''], ...pay.map(r => [mdy(r[0], r[1]), r[2], sign(r[3])]), [mdy(10, 22), pur[4][2], sign(pur[4][3])], ['', 'PURCHASE', ''], ...pur.slice(0, 4).map(r => [mdy(r[0], r[1]), r[2], sign(r[3])]), ['', 'FEES CHARGED', ''], ...fees.map(r => [mdy(r[0], r[1]), r[2], sign(r[3])]), ['', 'TOTAL FEES FOR THIS PERIOD', '$29.00'], ['', 'INTEREST CHARGED', ''], ...intr.map(r => [mdy(r[0], r[1]), r[2], sign(r[3])]), ['', 'TOTAL INTEREST FOR THIS PERIOD', '$14.31']], [2]),
  { kind: 'card', rows: [...pay, pur[4], ...pur.slice(0, 4), ...fees, ...intr].map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P05 UK current account, balance once per day, brought/carried forward over two pages.
{
  const tx = [[11, 2, 'DD', 'COUNCIL TAX', -142], [11, 2, 'CPT', 'CASH LONDON BRIDGE', -40], [11, 4, 'BP', 'J BLOGGS RENT SHARE', 450], [11, 7, 'DEB', 'TESCO STORES 2231', -63.18], [11, 7, 'DEB', 'PRET A MANGER', -7.45], [11, 12, 'SO', 'SAVINGS POT', -200], [11, 15, 'BGC', 'SALARY EXAMPLE LTD', 2280.9], [11, 15, 'DD', 'VODAFONE LTD', -28], [11, 21, 'DEB', 'TFL TRAVEL CHARGE', -12.6], [11, 26, 'DEB', 'SAINSBURYS S/MKT', -51.37], [11, 26, 'FPI', 'REFUND AMAZON EU', 19.99]];
  let b = 1032.44; const rows = tx.map((r, i) => { b = Math.round((b + r[4]) * 100) / 100; const last = i === tx.length - 1 || tx[i + 1][1] !== r[1]; return [r[1], r[2], r[3], r[4], last ? b : null]; });
  const fmtRow = (r, i, arr) => [i > 0 && arr[i - 1][0] === r[0] ? '' : `${String(r[0]).padStart(2, '0')} Nov 26`, `${r[1]} ${r[2]}`, r[3] < 0 ? money(r[3]) : '', r[3] > 0 ? money(r[3]) : '', r[4] == null ? '' : money(r[4])];
  const p1 = rows.slice(0, 6), p2 = rows.slice(6);
  const cf = p1.filter(r => r[4] != null).pop()[4];
  add('P05-uk-daily-balance-bf-cf', banner('Example Building Society plc') + `<div>Your statement 1 November 2026 to 30 November 2026 &nbsp; Sort code 00-00-00</div>
  <table class='box'><tr><td>Opening balance</td><td class='n'>£1,032.44</td></tr><tr><td>Money in</td><td class='n'>£2,750.89</td></tr><tr><td>Money out</td><td class='n'>£544.60</td></tr><tr><td>Closing balance</td><td class='n'>£${money(b)}</td></tr></table>
  <h2>Your transactions</h2>` + table(['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'], [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', '1,032.44'], ...p1.map(fmtRow), ['', 'BALANCE CARRIED FORWARD', '', '', money(cf)]], [2, 3, 4]) +
  `<div class='pb'></div><div class='m'>Page 2 of 2</div>` + table(['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'], [['', 'BALANCE BROUGHT FORWARD', '', '', money(cf)], ...p2.map((r, i, a) => fmtRow(r, i, a)), ['', 'BALANCE CARRIED FORWARD', '', '', money(b)]], [2, 3, 4]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[4] })) });
}
// P06 AU: Debit/Credit/Balance with CR/DR balances, goes overdrawn.
{
  const tx = [[10, 1, 'OPENING BALANCE', 0], [10, 3, 'EFTPOS WOOLWORTHS 1234 SYDNEY', -88.4], [10, 5, 'DIRECT DEBIT TELSTRA', -79], [10, 9, 'TRANSFER TO 062-000 1234', -400], [10, 12, 'OSKO PAYMENT FROM A CITIZEN', 50], [10, 15, 'SALARY EXAMPLE PTY LTD', 1650.25], [10, 22, 'BPAY AGL ENERGY', -212.18], [10, 30, 'ACCOUNT FEE', -5]];
  let b = 310.6; const fb = v => money(v) + (v < 0 ? ' DR' : ' CR');
  const rows = tx.map((r, i) => { if (i) b = Math.round((b + r[3]) * 100) / 100; return [`${String(r[1]).padStart(2, '0')} ${MON[r[0] - 1]}`, r[2], i && r[3] < 0 ? money(r[3]) : '', i && r[3] > 0 ? money(r[3]) : '', fb(b)]; });
  add('P06-au-cr-dr-balance', banner('Example Bank Australia Pty Ltd') + `<div>Statement period 01 Oct 2026 to 31 Oct 2026 &nbsp; BSB 000-000</div><div>Everyday Transaction Account</div>
  <h2>Transactions</h2>` + table(['Date', 'Transaction', 'Debit', 'Credit', 'Balance'], rows, [2, 3, 4]) + `<div>Closing balance ${fb(b)}</div>`,
  { kind: 'bank', rows: tx.slice(1).map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P07 India: Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance, lakh grouping.
{
  const tx = [[11, 2, 'UPI/432112345678/PAYTM/grocery', '432112345678', -1250], [11, 4, 'NEFT CR-EXAMPLE TECH PVT LTD SALARY', 'N308241234', 185000], [11, 6, 'ATM WDL SBI ATM ANDHERI', '000912', -10000], [11, 10, 'BIL/ONL/ELECTRICITY BEST', '0011223344', -3420.5], [11, 18, 'IMPS/P2A/RAVI KUMAR', '432812345111', -25000], [11, 25, 'INT.PD:01-06-2026 TO 30-11-2026', '-', 812.4]];
  let b = 142310.55; const rows = tx.map(r => { b = Math.round((b + r[4]) * 100) / 100; return [`${String(r[1]).padStart(2, '0')}/${r[0]}/2026`, `${String(r[1]).padStart(2, '0')}/${r[0]}/2026`, r[2], r[3], r[4] < 0 ? lakh(-r[4]) : '', r[4] > 0 ? lakh(r[4]) : '', lakh(b)]; });
  add('P07-in-lakh-value-date', banner('Example Bank of India Ltd') + `<div>Statement of account from 01/11/2026 to 30/11/2026 &nbsp; IFSC EXMP0000001</div>
  <table class='box'><tr><td>Opening Balance</td><td class='n'>1,42,310.55</td></tr><tr><td>Closing Balance</td><td class='n'>${lakh(b)}</td></tr></table>` +
  table(['Txn Date', 'Value Date', 'Description', 'Ref No./Cheque No.', 'Debit', 'Credit', 'Balance'], rows, [4, 5, 6]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[4] })) });
}
// P08 Canada chequing: Withdrawals ($) | Deposits ($) | Balance ($), month-name dates, opening row.
{
  const tx = [[11, 3, 'Payroll Deposit EXAMPLE CORP', 1420.18], [11, 4, 'Interac e-Transfer Sent', -150], [11, 8, 'Point of Sale - Interac LOBLAWS 1023', -96.31], [11, 13, 'Pre-authorized Debit HYDRO ONE', -118.42], [11, 17, 'Payroll Deposit EXAMPLE CORP', 1420.18], [11, 25, 'Bill Payment VISA EXAMPLE', -1200], [11, 28, 'Monthly fee', -16.95]];
  let b = 905.5; const rows = [['Nov 1', 'Opening balance', '', '', money(b)], ...tx.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [`${MON[r[0] - 1]} ${r[1]}`, r[2], r[3] < 0 ? money(r[3]) : '', r[3] > 0 ? money(r[3]) : '', money(b)]; }), ['Nov 30', 'Closing balance', '', '', money(b)]];
  add('P08-ca-chequing-opening-row', banner('Example Trust Canada') + `<div>Your account statement: November 1, 2026 to November 30, 2026</div><div>Chequing account</div>` +
  table(['Date', 'Description', 'Withdrawals ($)', 'Deposits ($)', 'Balance ($)'], rows, [2, 3, 4]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P09 Line of credit: Advances | Payments | Balance owed.
{
  const tx = [[10, 5, 'ADVANCE - ONLINE TRANSFER TO CHQ', 2000], [10, 15, 'PAYMENT - THANK YOU', -500], [10, 22, 'ADVANCE - CHEQUE 004', 750], [10, 31, 'INTEREST', 41.27]];
  let b = 8400; const rows = tx.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [mdy(r[0], r[1]), r[2], r[3] > 0 ? money(r[3]) : '', r[3] < 0 ? money(r[3]) : '', money(b)]; });
  add('P09-loc-advances-payments', banner('Example Credit Union') + `<div>Personal Line of Credit &nbsp; Statement period 10/01/2026 - 10/31/2026</div>
  <table class='box'><tr><td>Previous balance</td><td class='n'>8,400.00</td></tr><tr><td>New balance</td><td class='n'>${money(b)}</td></tr><tr><td>Credit limit</td><td class='n'>15,000.00</td></tr></table>` +
  table(['Date', 'Description', 'Advances', 'Payments', 'Balance'], rows, [2, 3, 4]),
  // bank perspective: an advance is money borrowed (account owed grows); for import as a liability account the advance is negative.
  { kind: 'loc', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: -r[3] })) });
}
// P10 card all positive, payment wording, credit limit, prev/new balance.
{
  const tx = [[11, 2, 'WHOLE FOODS MKT #123', 82.14], [11, 5, 'SPOTIFY USA', 11.99], [11, 9, 'AUTOMATIC PAYMENT - THANK YOU', -400], [11, 13, 'CHEVRON 0091', 48.03], [11, 20, 'TARGET 00012', 64.55], [11, 24, 'AIRBNB HMXYZ', 318]];
  const prev = 400, nb = Math.round((prev + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P10-card-all-positive', banner('Example Rewards Card') + `<div>Billing Period: 10/28/2026 - 11/27/2026</div>
  <table class='box'><tr><td>Previous Balance</td><td class='n'>$400.00</td></tr><tr><td>New Balance</td><td class='n'>$${money(nb)}</td></tr><tr><td>Payment Due Date</td><td class='n'>12/22/2026</td></tr><tr><td>Credit Limit</td><td class='n'>$8,000.00</td></tr></table>
  <h2>Transactions</h2>` + table(['Trans Date', 'Post Date', 'Description', 'Amount'], tx.map(r => [mdy(r[0], r[1]), mdy(r[0], r[1] + 1), r[2], money(r[3])]), [3]),
  { kind: 'card', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P11 UK card: credits marked CR, prev/new balance in £.
{
  const tx = [[10, 3, 'AMAZON.CO.UK', 23.99], [10, 6, 'DIRECT DEBIT PAYMENT - THANK YOU', -350], [10, 10, 'BOOTS 1182', 12.4], [10, 14, 'REFUND ASOS.COM', -30], [10, 19, 'TRAINLINE', 64.2], [10, 26, 'INTEREST', 6.18]];
  const prev = 512.33, nb = Math.round((prev + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P11-uk-card-cr', banner('Example Card plc') + `<div>Statement date 27 October 2026 &nbsp; Period 28 September 2026 to 27 October 2026</div>
  <table class='box'><tr><td>Previous balance</td><td class='n'>£512.33</td></tr><tr><td>New balance</td><td class='n'>£${money(nb)}</td></tr><tr><td>Minimum payment</td><td class='n'>£25.00</td></tr></table>` +
  table(['Date', 'Description', 'Amount (£)'], tx.map(r => [`${r[1]} ${MON[r[0] - 1]}`, r[2], money(r[3]) + (r[3] < 0 ? ' CR' : '')]), [2]),
  { kind: 'card', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P12 bank debit/credit columns, no balance column, newest first, opening/closing in summary.
{
  const tx = [[11, 28, 'TRANSFER FROM SAVINGS', 300], [11, 21, 'COSTCO WHSE #0441', -211.67], [11, 14, 'PAYROLL DELTA CO', 1630.4], [11, 10, 'CHECK #318', -90], [11, 3, 'GYM MEMBERSHIP', -39.99]];
  const open = 640.12, close = Math.round((open + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P12-us-debit-credit-newest-first', banner('Example Federal Credit Union') + `<div>Statement Period: 11/01/2026 to 11/30/2026</div><div>Share Draft (Checking)</div>
  <table class='box'><tr><td>Previous Balance</td><td class='n'>640.12</td><td>Ending Balance</td><td class='n'>${money(close)}</td></tr></table>` +
  table(['Date', 'Description', 'Withdrawals', 'Deposits'], tx.map(r => [mdy(r[0], r[1]), r[2], r[3] < 0 ? money(r[3]) : '', r[3] > 0 ? money(r[3]) : '']), [2, 3]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P13 bank signed amounts with (parens) negatives, totals only (no balances).
{
  const tx = [[9, 2, 'DEPOSIT BRANCH', 500], [9, 6, 'DEBIT CARD SAFEWAY', -72.15], [9, 12, 'ACH ATT BILL', -95.4], [9, 19, 'DEPOSIT MOBILE', 210], [9, 27, 'DEBIT CARD AMAZON', -33.33]];
  const tin = 710, tout = 200.88;
  add('P13-us-paren-totals-only', banner('Example Bank') + `<div>Statement Period 09/01/2026 - 09/30/2026</div>
  <div>Total deposits $${money(tin)} &nbsp;&nbsp; Total withdrawals $${money(tout)}</div>` +
  table(['Date', 'Description', 'Amount'], tx.map(r => [mdy(r[0], r[1]), r[2], r[3] < 0 ? `(${money(r[3])})` : money(r[3])]), [2]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P14 Capital One-like card: trans/post date, "- $" payments, horizontal summary.
{
  const tx = [[11, 1, 'CAPITAL GRILLE NYC', 142.6], [11, 4, 'CVS/PHARMACY #0123', 19.87], [11, 10, 'ONLINE PYMT AUTHDATE 11/10', -900], [11, 16, 'HULU 877-8244858', 17.99], [11, 21, 'COMCAST CABLE', 89.15]];
  const prev = 1250.5, nb = Math.round((prev + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P14-card-horizontal-summary', banner('Example One Card') + `<div>Oct 29, 2026 - Nov 28, 2026 | 31 days in Billing Cycle</div>
  <table class='box'><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
  <tr><td>$1,250.50</td><td>- $900.00</td><td>- $0.00</td><td>+ $269.61</td><td>+ $0.00</td><td>+ $0.00</td><td>+ $0.00</td><td>= $${money(nb)}</td></tr></table>
  <div>Credit Limit $3,000.00 &nbsp; Available Credit $${money(3000 - nb)}</div>
  <h2>Transactions</h2>` + table(['Trans Date', 'Post Date', 'Description', 'Amount'], tx.map(r => [`${MON[r[0] - 1]} ${r[1]}`, `${MON[r[0] - 1]} ${r[1] + 1}`, r[2], (r[3] < 0 ? '- ' : '') + '$' + money(r[3])]), [3]),
  { kind: 'card', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P15 US checking with Check No. column, debit/credit/balance, and daily balance summary table.
{
  const tx = [[11, 2, '', 'DEPOSIT', 1200], [11, 5, '1201', 'CHECK', -350], [11, 9, '', 'TOTAL WINE & MORE', -88.12], [11, 14, '1202', 'CHECK', -42.5], [11, 20, '', 'ACH CREDIT IRS TREAS 310', 412], [11, 27, '', 'SERVICE CHARGE', -6]];
  let b = 2001.01; const rows = tx.map(r => { b = Math.round((b + r[4]) * 100) / 100; return [mdy(r[0], r[1]), r[2], r[3], r[4] < 0 ? money(r[4]) : '', r[4] > 0 ? money(r[4]) : '', money(b)]; });
  add('P15-us-checkno-daily-summary', banner('Example Bank & Trust') + `<div>Statement Period: 11/01/2026 through 11/30/2026</div>
  <div>Beginning Balance $2,001.01 &nbsp; Ending Balance $${money(b)}</div>` +
  table(['Date', 'Check No.', 'Description', 'Debits', 'Credits', 'Balance'], rows, [3, 4, 5]) +
  `<h2>Daily Balance Summary</h2>` + table(['Date', 'Balance', 'Date', 'Balance'], [['11/02', '3,201.01', '11/14', money(2720.39)], ['11/05', '2,851.01', '11/20', money(3132.39)]], [1, 3]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[4] })) });
}
// P16 US signed amount + balance where deposits carry a "+" and the statement header says "Credit Card Payments" in a summary.
{
  const tx = [[8, 3, 'Direct Deposit EPSILON', 980], [8, 7, 'Card Payment - Example Visa', -250], [8, 14, 'Debit Card WALMART', -66.02], [8, 21, 'Direct Deposit EPSILON', 980], [8, 29, 'Transfer to Brokerage', -1000]];
  let b = 150; const rows = tx.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [mdy(r[0], r[1]), r[2], (r[3] < 0 ? '-' : '+') + money(r[3]), money(b)]; });
  add('P16-us-signed-plus-summary-words', banner('Example Online Bank') + `<div>Statement period: Aug 1, 2026 - Aug 31, 2026</div>
  <table class='box'><tr><td>Starting balance</td><td class='n'>$150.00</td></tr><tr><td>Credit card bills paid from this account</td><td class='n'>1</td></tr><tr><td>Ending balance</td><td class='n'>$${money(b)}</td></tr></table>` +
  table(['Date', 'Description', 'Amount', 'Balance'], rows, [2, 3]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P17 Australian card with "Credit card statement" wording, all positive, payments marked "-".
{
  const tx = [[10, 4, 'COLES 0712 MELBOURNE', 54.3], [10, 8, 'PAYMENT RECEIVED - THANK YOU', -1000], [10, 11, 'QANTAS AIRWAYS', 389], [10, 17, 'UBER EATS', 32.8], [10, 29, 'ANNUAL FEE', 99]];
  const prev = 1450, nb = Math.round((prev + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P17-au-card-dmy', banner('Example Bank Australia Pty Ltd') + `<div>Credit card statement &nbsp; Statement period 01/10/2026 to 31/10/2026</div>
  <table class='box'><tr><td>Opening balance</td><td class='n'>$1,450.00</td></tr><tr><td>Closing balance</td><td class='n'>$${money(nb)}</td></tr><tr><td>Minimum repayment</td><td class='n'>$30.00</td></tr></table>` +
  table(['Date', 'Transaction details', 'Amount ($)'], tx.map(r => [`${String(r[1]).padStart(2, '0')}/${r[0]}/2026`, r[2], (r[3] < 0 ? '-' : '') + money(r[3])]), [2]),
  { kind: 'card', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P18 bank statement, signed amount, no balances, no totals: expected Not verified (sanity).
{
  const tx = [[7, 2, 'POS COFFEE', -4.5], [7, 9, 'PAYROLL', 1500], [7, 15, 'RENT', -1200]];
  add('P18-us-signed-unverifiable', banner('Example Neobank') + `<div>Statement period July 1, 2026 - July 31, 2026</div>` +
  table(['Date', 'Description', 'Amount'], tx.map(r => [mdy(r[0], r[1]), r[2], (r[3] < 0 ? '-' : '') + money(r[3])]), [2]),
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P19 HELOC with one signed Amount column: advances positive, payments negative, balance owed.
{
  const tx = [[9, 4, 'ADVANCE ONLINE', 3000], [9, 15, 'PAYMENT RECEIVED', -650], [9, 30, 'INTEREST CHARGE', 88.12]];
  let b = 21000; const rows = tx.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [mdy(r[0], r[1]), r[2], (r[3] < 0 ? '-' : '') + money(r[3]), money(b)]; });
  add('P19-heloc-signed', banner('Example Home Lending') + `<div>Home Equity Line of Credit Statement &nbsp; Statement period 09/01/2026 - 09/30/2026</div>
  <table class='box'><tr><td>Previous balance</td><td class='n'>$21,000.00</td></tr><tr><td>New balance</td><td class='n'>${money(b)}</td></tr><tr><td>Credit limit</td><td class='n'>$50,000.00</td></tr></table>` +
  table(['Date', 'Description', 'Amount', 'Balance'], rows, [2, 3]),
  { kind: 'loc', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: -r[3] })) });
}
// P20 card starting in credit (CR), ending owed.
{
  const tx = [[11, 6, 'BEST BUY 00123', 249.99], [11, 12, 'NETFLIX.COM', 15.49], [11, 19, 'PAYMENT - THANK YOU', -100]];
  const prev = -40, nb = Math.round((prev + tx.reduce((a, r) => a + r[3], 0)) * 100) / 100;
  add('P20-card-credit-balance-start', banner('Example Card Co') + `<div>Statement closing date 11/27/2026 &nbsp; Billing period 10/28/2026 - 11/27/2026</div>
  <table class='box'><tr><td>Previous balance</td><td class='n'>$40.00 CR</td></tr><tr><td>New balance</td><td class='n'>${money(nb)}</td></tr><tr><td>Minimum payment due</td><td class='n'>$25.00</td></tr><tr><td>Credit limit</td><td class='n'>$2,500.00</td></tr></table>` +
  table(['Date', 'Description', 'Amount'], tx.map(r => [mdy(r[0], r[1]), r[2], money(r[3]) + (r[3] < 0 ? ' CR' : '')]), [2]),
  { kind: 'card', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
// P21 savings statement, debit/credit/balance, notice paragraph mentions "credit card" and "loan account".
{
  const tx = [[10, 1, 'TRANSFER FROM CHECKING', 200], [10, 15, 'WITHDRAWAL TRANSFER TO LOAN ACCOUNT', -350], [10, 31, 'DIVIDEND', 3.11]];
  let b = 5000; const rows = tx.map(r => { b = Math.round((b + r[3]) * 100) / 100; return [mdy(r[0], r[1]), r[2], r[3] < 0 ? money(r[3]) : '', r[3] > 0 ? money(r[3]) : '', money(b)]; });
  add('P21-savings-split-notice', banner('Example Teachers FCU') + `<div>Statement Period 10/01/2026 - 10/31/2026 &nbsp; Primary Savings</div><div>Beginning balance $5,000.00 &nbsp; Ending balance ${money(b)}</div>` +
  table(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], rows, [2, 3, 4]) + `<p class='m'>Skip-a-pay is available on your credit card and loan account this December.</p>`,
  { kind: 'bank', rows: tx.map(r => ({ date: iso(r[0], r[1]), amount: r[3] })) });
}
fs.writeFileSync(dir + 'probes.json', JSON.stringify(probes, null, 1));
console.log(probes.length + ' probes written');
