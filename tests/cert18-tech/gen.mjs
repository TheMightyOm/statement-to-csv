// cert18: synthetic statements written by an independent certifier. Builds HTML + expected JSON, then
// prints each to PDF with headless Chrome. Run: node tests/cert18-tech/gen.mjs
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const dir = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(dir, 'pdf'); fs.mkdirSync(out, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const r2 = v => Math.round(v * 100) / 100;
const grp = (v, lakh) => { const [i, d] = Math.abs(v).toFixed(2).split('.'); let s; if (lakh && i.length > 3) { const head = i.slice(0, -3), tail = i.slice(-3); s = head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + tail; } else s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s + '.' + d; };
const money = (v, o = {}) => { const s = (o.cur || '') + grp(v, o.lakh); if (v >= 0 || o.abs) return s; if (o.neg === 'paren') return '(' + s + ')'; if (o.neg === 'trail') return s + '-'; if (o.neg === 'dr') return s + ' DR'; return '-' + s; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const P = d => d.split('-').map(Number);
const dfmt = (iso, f) => { const [y, m, d] = P(iso); const dd = String(d).padStart(2, '0'), mm = String(m).padStart(2, '0');
  return { 'MM/DD': `${mm}/${dd}`, 'MM/DD/YY': `${mm}/${dd}/${String(y).slice(2)}`, 'MM/DD/YYYY': `${mm}/${dd}/${y}`, 'DD/MM/YY': `${dd}/${mm}/${String(y).slice(2)}`, 'DD/MM/YYYY': `${dd}/${mm}/${y}`,
    'DD Mon': `${dd} ${MON[m - 1]}`, 'D Mon': `${d} ${MON[m - 1]}`, 'Mon D': `${MON[m - 1]} ${d}`, 'DD Mon YYYY': `${dd} ${MON[m - 1]} ${y}`, 'DD-Mon-YY': `${dd}-${MON[m - 1]}-${String(y).slice(2)}`, 'Mon DD, YYYY': `${MON[m - 1]} ${dd}, ${y}` }[f]; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const CSS = `@page { size: Letter; margin: 0.55in } body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111 }
h1 { font-size: 15pt; margin: 0 0 2pt } .meta { margin: 0 0 8pt; line-height: 1.45 } .sum { border-collapse: collapse; margin: 6pt 0 10pt; min-width: 3.6in }
.sum td { padding: 1.5pt 10pt 1.5pt 0 } .sum td.v { text-align: right } h2 { font-size: 10.5pt; margin: 12pt 0 3pt; border-bottom: 1px solid #999 }
table.t { width: 100%; border-collapse: collapse } table.t th { text-align: left; font-weight: bold; border-bottom: 1px solid #555; padding: 3pt 4pt }
table.t td { padding: 2.5pt 4pt; vertical-align: top } .r { text-align: right !important } .note { font-size: 7.5pt; color: #444; margin-top: 14pt }
.horiz { border-collapse: collapse; margin: 6pt 0 10pt; width: 100% } .horiz td, .horiz th { padding: 2pt 6pt; text-align: right } .horiz th { font-weight: normal; color: #333 }
.pb { page-break-before: always } tr { page-break-inside: avoid }`;

function html(s) {
  const parts = [`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>`];
  parts.push(`<h1>${esc(s.bank)}</h1><div class="meta">${s.meta.map(esc).join('<br>')}</div>`);
  if (s.summary) parts.push(`<table class="sum">${s.summary.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="v">${esc(v)}</td></tr>`).join('')}</table>`);
  if (s.horiz) parts.push(`<table class="horiz"><tr>${s.horiz.map(([k]) => `<th>${esc(k)}</th>`).join('')}</tr><tr>${s.horiz.map(([, v]) => `<td>${esc(v)}</td>`).join('')}</tr></table>`);
  for (const b of s.blocks || []) parts.push(b);
  for (const t of s.tables) {
    if (t.pageBreak) parts.push('<div class="pb"></div>');
    if (t.heading) parts.push(`<h2>${esc(t.heading)}</h2>`);
    const al = t.align || t.cols.map(() => '');
    parts.push(`<table class="t"><thead><tr>${t.cols.map((c, i) => `<th class="${t.leftHead ? '' : al[i]}"${t.widths ? ` style="width:${t.widths[i]}"` : ''}>${esc(c)}</th>`).join('')}</tr></thead><tbody>`);
    for (const row of t.rows) parts.push(`<tr>${row.map((c, i) => `<td class="${al[i]}">${String(c).split('\n').map(esc).join('<br>')}</td>`).join('')}</tr>`);
    parts.push('</tbody></table>');
    if (t.after) parts.push(t.after);
  }
  if (s.footer) parts.push(`<p class="note">${s.footer.map(esc).join('<br>')}</p>`);
  parts.push('</body></html>');
  return parts.join('\n');
}

// Running balances. rows: [iso, desc, amount(+ in / - out)].
function run(open, rows) { let b = open; return rows.map(([d, desc, a, extra]) => { b = r2(b + a); return { d, desc, a, b, extra }; }); }
const sum = (rows, f) => r2(rows.filter(f).reduce((s, x) => s + x.a, 0));

const specs = [];
const add = (id, s, expected) => specs.push({ id, s, expected });

// ---------------------------------------------------------------- 01 US checking, sectioned, all-positive amounts (Chase style)
{
  const open = 4210.55;
  const dep = [['2026-03-02', 'Payroll Direct Dep ACME LOGISTICS PPD ID: 9100012', 2450.00], ['2026-03-16', 'Payroll Direct Dep ACME LOGISTICS PPD ID: 9100012', 2450.00], ['2026-03-21', 'Zelle Payment From J Ramirez Conf# 88x1', 75.00], ['2026-03-30', 'Interest Payment', 0.42]];
  const wd = [['2026-03-03', 'Card Purchase 03/02 Kroger #482 Columbus OH Card 4417', 86.17], ['2026-03-05', 'Recurring Card Purchase 03/04 Netflix.Com Card 4417', 15.49], ['2026-03-09', 'Online Payment 1482 To City Water Dept', 64.30], ['2026-03-12', 'Card Purchase 03/11 Shell Oil 5744 Dublin OH Card 4417', 48.02], ['2026-03-18', 'ATM Withdrawal 03/18 1 Main St Columbus OH', 200.00], ['2026-03-25', 'Amex Epayment ACH Pmt Web ID: 2005032111', 912.44], ['2026-03-27', 'Monthly Service Fee', 12.00]];
  const tDep = r2(dep.reduce((s, x) => s + x[2], 0)), tWd = r2(wd.reduce((s, x) => s + x[2], 0)), close = r2(open + tDep - tWd);
  add('01-us-chase-sections', {
    bank: 'Northfield National Bank', meta: ['February 27, 2026 through March 31, 2026', 'Primary Account: 000000738201', 'Customer Service: 1-800-555-0144'],
    summary: [['CHECKING SUMMARY', ''], ['Beginning Balance', '$' + grp(open)], ['Deposits and Additions', grp(tDep)], ['Electronic Withdrawals', '-' + grp(tWd)], ['Ending Balance', '$' + grp(close)]],
    tables: [
      { heading: 'DEPOSITS AND ADDITIONS', cols: ['DATE', 'DESCRIPTION', 'AMOUNT'], align: ['', '', 'r'], widths: ['12%', '68%', '20%'], rows: [...dep.map(x => [dfmt(x[0], 'MM/DD'), x[1], '$' + grp(x[2])]), ['', 'Total Deposits and Additions', '$' + grp(tDep)]] },
      { heading: 'ELECTRONIC WITHDRAWALS', cols: ['DATE', 'DESCRIPTION', 'AMOUNT'], align: ['', '', 'r'], widths: ['12%', '68%', '20%'], rows: [...wd.map(x => [dfmt(x[0], 'MM/DD'), x[1], '$' + grp(x[2])]), ['', 'Total Electronic Withdrawals', '$' + grp(tWd)]] },
      { heading: 'DAILY ENDING BALANCE', cols: ['DATE', 'AMOUNT', 'DATE', 'AMOUNT'], align: ['', 'r', '', 'r'], rows: [['03/02', grp(open + 2450), '03/16', '5,239.62'], ['03/09', '6,494.59', '03/31', grp(close)]] },
    ],
    footer: ['Member FDIC. Equal Housing Lender.', 'Page 1 of 2'],
  }, { kind: 'bank', rows: [...dep.map(x => [x[0], x[2]]), ...wd.map(x => [x[0], -x[2]])].sort((a, b) => a[0] < b[0] ? -1 : 1), unordered: true });
}

// ---------------------------------------------------------------- 02 UK current account, Paid out / Paid in / Balance, daily balance, goes overdrawn with D
{
  const open = 312.40;
  const rows = run(open, [['2026-05-01', 'DD THAMES WATER', -38.50], ['2026-05-01', 'CARD PAYMENT TO TESCO STORES 2241', -54.12], ['2026-05-03', 'FPI SALARY NORTHGATE LTD', 1840.00], ['2026-05-06', 'SO RENT MR K OSEI', -950.00], ['2026-05-06', 'CARD PAYMENT TO TFL TRAVEL CH', -6.80], ['2026-05-12', 'DD BRITISH GAS', -71.00], ['2026-05-15', 'CASH ATM HIGH ST 15MAY', -100.00], ['2026-05-20', 'CARD PAYMENT TO AMAZON.CO.UK', -1210.99], ['2026-05-22', 'BGC REFUND HMRC', 64.20], ['2026-05-28', 'OVERDRAFT INTEREST', -3.47]]);
  const close = rows[rows.length - 1].b;
  const bal = (b) => grp(b) + (b < 0 ? ' D' : '');
  const tin = sum(rows, x => x.a > 0), tout = -sum(rows, x => x.a < 0);
  add('02-uk-current-overdrawn-D', {
    bank: 'Kingsmead Bank plc', meta: ['Your Current Account statement', '1 May to 31 May 2026', 'Sort code 40-12-71   Account number 31894422'],
    horiz: [['Opening balance', '£' + grp(open)], ['Payments in', '£' + grp(tin)], ['Payments out', '£' + grp(tout)], ['Closing balance', '£' + bal(close)]],
    tables: [{ heading: 'Your transactions', cols: ['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['11%', '50%', '13%', '13%', '13%'],
      rows: [['30 Apr', 'BALANCE BROUGHT FORWARD', '', '', bal(open)], ...rows.map((x, i) => [i && rows[i - 1].d === x.d ? '' : dfmt(x.d, 'DD Mon'), x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', i + 1 < rows.length && rows[i + 1].d === x.d ? '' : bal(x.b)]), ['31 May', 'BALANCE CARRIED FORWARD', '', '', bal(close)]] }],
    footer: ['Kingsmead Bank plc is authorised by the Prudential Regulation Authority. D = overdrawn balance.'],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 03 AU (CommBank style): Debit / Credit / Balance with CR suffix, opening/closing rows
{
  const open = 2140.00;
  const rows = run(open, [['2026-07-02', 'Direct Credit 301500 WOOLWORTHS PAY 2026070', 1622.18], ['2026-07-03', 'Transfer To CommSec NetBank', -500.00], ['2026-07-07', 'BPAY Origin Energy Ref 44812', -188.35], ['2026-07-09', 'Coles 0811 Newtown NS AUS Card xx4410 Value Date: 07/07/2026', -92.64], ['2026-07-14', 'Fast Transfer From M Nguyen rent share', 420.00], ['2026-07-21', 'Wdl ATM CBA ATM Newtown', -60.00], ['2026-07-29', 'Account Fee', -4.00]]);
  const close = rows[rows.length - 1].b;
  add('03-au-cba-cr-suffix', {
    bank: 'Southern Cross Bank', meta: ['Statement 14 (page 1 of 1)', 'Account Number 06 2140 10448122', 'Statement Period 1 Jul 2026 - 31 Jul 2026', 'BSB 062-140'],
    summary: [['Opening balance', '$' + grp(open) + ' CR'], ['Total credits', '$' + grp(sum(rows, x => x.a > 0))], ['Total debits', '$' + grp(-sum(rows, x => x.a < 0))], ['Closing balance', '$' + grp(close) + ' CR']],
    tables: [{ cols: ['Date', 'Transaction', 'Debit', 'Credit', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['10%', '50%', '13%', '13%', '14%'],
      rows: [['01 Jul', 'OPENING BALANCE', '', '', '$' + grp(open) + ' CR'], ...rows.map(x => [dfmt(x.d, 'DD Mon'), x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', '$' + grp(x.b) + ' CR']), ['31 Jul', 'CLOSING BALANCE', '', '', '$' + grp(close) + ' CR']] }],
    footer: ['Southern Cross Bank ABN 48 123 123 124. Australian credit licence 234945.'],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 04 CA chequing (RBC style): Withdrawals ($) / Deposits ($) / Balance ($), Mon D dates, crosses New Year
{
  const open = 1588.20;
  const rows = run(open, [['2025-12-19', 'Interac purchase - 4112 SHOPPERS DRUG M', -23.48], ['2025-12-22', 'Payroll deposit MAPLE HEALTH', 2104.66], ['2025-12-24', 'Online Banking transfer - 0412', -700.00], ['2025-12-29', 'e-Transfer sent A TREMBLAY', -85.00], ['2026-01-02', 'Insurance MANULIFE', -61.12], ['2026-01-05', 'Payroll deposit MAPLE HEALTH', 2104.66], ['2026-01-09', 'Monthly fee', -4.95], ['2026-01-14', 'Mortgage payment TD MTG', -1450.00]]);
  const close = rows[rows.length - 1].b;
  add('04-ca-rbc-newyear', {
    bank: 'Laurentian Shield Bank', meta: ['Your Day to Day Banking statement', 'From December 16, 2025 to January 15, 2026', 'Your account number: 01234-5098811'],
    summary: [['Your opening balance on December 16, 2025', '$' + grp(open)], ['Total deposits into your account', '+ ' + grp(sum(rows, x => x.a > 0))], ['Total withdrawals from your account', '- ' + grp(-sum(rows, x => x.a < 0))], ['Your closing balance on January 15, 2026', '= $' + grp(close)]],
    tables: [{ heading: 'Details of your account activity', cols: ['Date', 'Description', 'Withdrawals ($)', 'Deposits ($)', 'Balance ($)'], align: ['', '', 'r', 'r', 'r'], widths: ['10%', '48%', '14%', '14%', '14%'],
      rows: [['Dec 16', 'Opening Balance', '', '', grp(open)], ...rows.map(x => [dfmt(x.d, 'D Mon').split(' ').reverse().join(' '), x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', grp(x.b)]), ['Jan 15', 'Closing Balance', '', '', grp(close)]] }],
    footer: ['Please check this Account Statement without delay and advise us of any error or omission within 45 days of the statement date.'],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 05 India (HDFC style): Narration / Chq./Ref.No. / Value Dt / Withdrawal Amt. / Deposit Amt. / Closing Balance
{
  const open = 184220.15;
  const rows = run(open, [['2026-08-01', 'NEFT CR-HDFC0000240-INFOSPARK TECH PVT LTD-SALARY AUG', 142500.00, '0000412233'], ['2026-08-02', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-6214', -486.00, '0000621455'], ['2026-08-05', 'ACH D- BAJAJ FINANCE LTD-P400ROD2211', -18250.00, '0000000221'], ['2026-08-09', 'POS 4591XXXXXX2211 RELIANCE SMART', -3211.40, '0000980012'], ['2026-08-14', 'IMPS-621400118-RAHUL VERMA-SBIN', 25000.00, '0000621400'], ['2026-08-20', 'ATW-459100XXXXXX2211-S1ACMU17-MUMBAI', -10000.00, '0000001744'], ['2026-08-28', 'CREDIT INTEREST CAPITALISED', 1126.00, '0000000000']]);
  const close = rows[rows.length - 1].b;
  add('05-in-hdfc-lakh', {
    bank: 'Bharat Commerce Bank Ltd', meta: ['Statement of account', 'Account No : 50100112233445   IFSC : BCBL0000240', 'Statement From : 01/08/2026  To : 31/08/2026', 'Currency : INR'],
    tables: [{ cols: ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], align: ['', '', '', '', 'r', 'r', 'r'], widths: ['9%', '35%', '12%', '9%', '12%', '11%', '12%'],
      rows: rows.map(x => [dfmt(x.d, 'DD/MM/YY'), x.desc, x.extra, dfmt(x.d, 'DD/MM/YY'), x.a < 0 ? grp(-x.a, true) : '', x.a > 0 ? grp(x.a, true) : '', grp(x.b, true)]),
      after: `<table class="sum"><tr><td>STATEMENT SUMMARY :-</td></tr><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${grp(open, true)}</td><td>4</td><td>3</td><td>${grp(-sum(rows, x => x.a < 0), true)}</td><td>${grp(sum(rows, x => x.a > 0), true)}</td><td>${grp(close, true)}</td></tr></table>` }],
    footer: ['Generated On: 01-Sep-2026. This is a computer generated statement and does not require signature.'],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 06 US card (Chase/Amex style): one Amount column, payments negative, no running balance
{
  const prev = 1843.27;
  const tx = [['2026-04-03', 'Payment Thank You - Web', -1843.27], ['2026-04-02', 'TRADER JOE S #552 PORTLAND OR', 64.18], ['2026-04-06', 'UBER *TRIP HELP.UBER.COM CA', 23.90], ['2026-04-09', 'DELTA AIR 0062211 ATLANTA GA', 412.60], ['2026-04-12', 'AMAZON MKTPL*2K41L9 Amzn.com/bill WA', 37.11], ['2026-04-15', 'AMAZON MKTPL*2K41L9 Amzn.com/bill WA', -12.99], ['2026-04-19', 'POWELLS BOOKS PORTLAND OR', 28.45], ['2026-04-24', 'NEW SEASONS MARKET PORTLAND OR', 101.37]];
  const pay = r2(tx.filter(x => x[2] < 0).reduce((s, x) => s + x[2], 0)), pur = r2(tx.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0)), interest = 0, nb = r2(prev + pay + pur);
  add('06-us-card-signed', {
    bank: 'Cascade Rewards Visa', meta: ['Opening/Closing Date 03/26/26 - 04/25/26', 'Account Number: XXXX XXXX XXXX 4417'],
    summary: [['ACCOUNT SUMMARY', ''], ['Previous Balance', '$' + grp(prev)], ['Payment, Credits', '-$' + grp(-pay)], ['Purchases', '+$' + grp(pur)], ['Cash Advances', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + grp(nb)], ['Credit Limit', '$8,000'], ['Available Credit', '$' + grp(8000 - nb)], ['Payment Due Date', '05/22/26'], ['Minimum Payment Due', '$40.00']],
    tables: [{ heading: 'ACCOUNT ACTIVITY', cols: ['Date of Transaction', 'Merchant Name or Transaction Description', '$ Amount'], align: ['', '', 'r'], widths: ['16%', '66%', '18%'],
      rows: [['', 'PAYMENTS AND OTHER CREDITS', ''], ...tx.filter(x => x[2] < 0).map(x => [dfmt(x[0], 'MM/DD'), x[1], money(x[2])]), ['', 'PURCHASE', ''], ...tx.filter(x => x[2] > 0).map(x => [dfmt(x[0], 'MM/DD'), x[1], grp(x[2])])],
      after: '<h2>INTEREST CHARGES</h2><table class="t"><tr><td>Total fees charged in 2026</td><td class="r">$0.00</td></tr><tr><td>Total interest charged in 2026</td><td class="r">$0.00</td></tr><tr><td>Year-to-date totals obtained from your account</td><td></td></tr></table>' }],
  }, { kind: 'card', rows: [...tx.filter(x => x[2] < 0), ...tx.filter(x => x[2] > 0)].map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 07 UK card (Barclaycard style): all positive, payments marked CR
{
  const prev = 642.10;
  const tx = [['2026-06-02', 'SAINSBURYS S/MKTS LONDON', 42.65, ''], ['2026-06-04', 'PAYMENT RECEIVED - THANK YOU', 642.10, 'CR'], ['2026-06-07', 'TRAINLINE.COM EDINBURGH', 88.40, ''], ['2026-06-11', 'DELIVEROO LONDON', 21.95, ''], ['2026-06-15', 'JOHN LEWIS REFUND', 35.00, 'CR'], ['2026-06-19', 'BOOTS 1182 CAMDEN', 12.49, ''], ['2026-06-26', 'INTEREST', 0.00, ''].slice(0, 0), ['2026-06-27', 'ASOS.COM LONDON', 64.00, '']].filter(x => x.length);
  const signed = tx.map(x => [x[0], x[1], x[3] === 'CR' ? -x[2] : x[2]]);
  const nb = r2(prev + signed.reduce((s, x) => s + x[2], 0));
  add('07-uk-card-cr-marked', {
    bank: 'Albion Credit Card', meta: ['Your statement', 'Statement date 30 June 2026', 'Account ending 8821'],
    summary: [['Previous balance', '£' + grp(prev)], ['Payments and credits', '£' + grp(642.10 + 35)], ['New spending', '£' + grp(signed.filter(x => x[2] > 0).reduce((s, x) => s + x[2], 0))], ['New balance', '£' + grp(nb)], ['Minimum payment', '£25.00'], ['Pay by', '25 July 2026'], ['Credit limit', '£3,500.00']],
    tables: [{ heading: 'Your transactions', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'],
      rows: tx.map(x => [dfmt(x[0], 'D Mon'), x[1], '£' + grp(x[2]) + (x[3] ? ' CR' : '')]) }],
    footer: ['Albion Card Services is a trading name of Albion Bank UK PLC.'],
  }, { kind: 'card', rows: signed.map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 08 HELOC / line of credit: Advances / Payments / Balance owed
{
  const open = 18250.00;
  const rows = run(open, [['2026-09-03', 'ADVANCE - ONLINE TRANSFER TO CHECKING', 2500.00], ['2026-09-15', 'PAYMENT - THANK YOU', -650.00], ['2026-09-22', 'ADVANCE - CHECK 1004', 1200.00], ['2026-09-30', 'INTEREST CHARGE', 131.84]]);
  const close = rows[rows.length - 1].b;
  add('08-heloc-advances', {
    bank: 'Riverbend Credit Union', meta: ['Home Equity Line of Credit Statement', 'Statement Period 09/01/2026 - 09/30/2026', 'Loan Number 7700412'],
    summary: [['Previous Balance', grp(open)], ['Advances', grp(3700)], ['Payments', grp(650)], ['Interest Charged', grp(131.84)], ['New Balance', grp(close)], ['Credit Limit', '50,000.00'], ['Minimum Payment Due', '212.00']],
    tables: [{ heading: 'Transaction Detail', cols: ['Date', 'Description', 'Advances', 'Payments', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['12%', '46%', '14%', '14%', '14%'],
      rows: rows.map(x => [dfmt(x.d, 'MM/DD/YYYY'), x.desc, x.a > 0 ? grp(x.a) : '', x.a < 0 ? grp(-x.a) : '', grp(x.b)]) }],
  }, { kind: 'loan', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 09 US personal loan: single amount column, payments in parentheses, principal balance
{
  const open = 9420.18;
  const rows = run(open, [['2026-10-01', 'Interest accrued', 61.23], ['2026-10-05', 'Payment received ACH', -385.00], ['2026-10-18', 'Late fee waived', 0].slice(0, 0), ['2026-10-31', 'Interest accrued', 58.90]].filter(x => x.length));
  const close = rows[rows.length - 1].b;
  add('09-us-personal-loan-paren', {
    bank: 'Summit Lending', meta: ['Personal Loan Statement', 'Statement Date: October 31, 2026', 'Loan Account: 55-0091223'],
    summary: [['Principal balance as of 09/30/2026', '$' + grp(open)], ['Principal balance as of 10/31/2026', '$' + grp(close)], ['Next payment due', '11/05/2026'], ['Amount due', '$385.00']],
    tables: [{ heading: 'Loan Activity', cols: ['Date', 'Description', 'Amount', 'Balance'], align: ['', '', 'r', 'r'], widths: ['14%', '54%', '16%', '16%'],
      rows: rows.map(x => [dfmt(x.d, 'MM/DD/YYYY'), x.desc, money(x.a, { neg: 'paren' }), grp(x.b)]) }],
  }, { kind: 'loan', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 10 US credit union online print, newest first, signed Amount + Balance
{
  const open = 3305.12;
  const rows = run(open, [['2026-11-02', 'POS DEBIT SAFEWAY #1882 DENVER CO', -72.31], ['2026-11-03', 'ACH CREDIT STATE OF CO PAYROLL', 2210.00], ['2026-11-07', 'SHARE DRAFT #1201', -125.00], ['2026-11-07', 'ATM WITHDRAWAL 1600 GLENARM', -40.00], ['2026-11-12', 'ACH DEBIT XCEL ENERGY UTIL', -96.18], ['2026-11-18', 'TRANSFER FROM SHARE 01', 300.00], ['2026-11-21', 'DIVIDEND', 1.08]]);
  const close = rows[rows.length - 1].b;
  add('10-cu-newest-first', {
    bank: 'Front Range Federal Credit Union', meta: ['Account History - Checking (Share 10)', 'Statement period 11/01/2026 - 11/30/2026', 'Member Number ****4471'],
    summary: [['Beginning Balance', grp(open)], ['Ending Balance', grp(close)]],
    tables: [{ cols: ['Posted Date', 'Description', 'Amount', 'Balance'], align: ['', '', 'r', 'r'], widths: ['14%', '56%', '15%', '15%'],
      rows: [...rows].reverse().map(x => [dfmt(x.d, 'MM/DD/YYYY'), x.desc, money(x.a), grp(x.b)]) }],
    footer: ['Federally insured by NCUA.'],
  }, { kind: 'bank', rows: [...rows].reverse().map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 11 US checking 3 pages, Deposits/Withdrawals/Balance, header repeated, wrapped descriptions
{
  const open = 12044.90;
  const raw = [];
  const descs = ['ACH DEPOSIT GUSTO PAYROLL\nREF 4412009311', 'CHECK #2201', 'DEBIT CARD PURCHASE HOME DEPOT 4410\nAUSTIN TX', 'ONLINE TRANSFER TO SAVINGS XXXX1290', 'ACH DEBIT TXU ENERGY AUTOPAY', 'DEBIT CARD PURCHASE HEB #112 AUSTIN TX', 'MOBILE DEPOSIT REF 99120', 'ZELLE TO PATEL R\nFOR DINNER'];
  const amts = [3120.55, -450.00, -212.87, -1000.00, -143.66, -88.19, 260.00, -42.50];
  let day = 1;
  for (let i = 0; i < 46; i++) { const a = amts[i % amts.length] * (i % 5 === 0 ? 1 : 1); raw.push([`2026-06-${String(day).padStart(2, '0')}`, descs[i % descs.length], r2(a + (i % 3) * 0.11 * Math.sign(a))]); if (i % 2) day = Math.min(30, day + 1); }
  const rows = run(open, raw);
  const close = rows[rows.length - 1].b;
  add('11-us-3page-wrapped', {
    bank: 'Lone Star Community Bank', meta: ['Statement Period: 06/01/2026 - 06/30/2026', 'Account: Business Checking ****8812'],
    summary: [['Beginning Balance', '$' + grp(open)], ['Total Deposits', '$' + grp(sum(rows, x => x.a > 0))], ['Total Withdrawals', '$' + grp(-sum(rows, x => x.a < 0))], ['Ending Balance', '$' + grp(close)]],
    tables: [{ heading: 'Account Activity', cols: ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['10%', '51%', '13%', '13%', '13%'],
      rows: rows.map(x => [dfmt(x.d, 'MM/DD'), x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', grp(x.b)]) }],
    footer: ['Member FDIC'],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 12 US card with Trans Date / Post Date, fees + interest section, crosses New Year
{
  const prev = 2210.40;
  const pur = [['2025-12-20', '2025-12-22', 'TARGET 00012211 MINNEAPOLIS MN', 143.22], ['2025-12-28', '2025-12-29', 'SPOTIFY USA', 11.99], ['2026-01-04', '2026-01-05', 'CUB FOODS #1442 ST PAUL MN', 76.40], ['2026-01-09', '2026-01-11', 'SQ *DOGWOOD COFFEE', 6.25]];
  const pays = [['2026-01-02', '2026-01-02', 'AUTOPAY PAYMENT - THANK YOU', -500.00]];
  const fees = [['2026-01-14', '2026-01-14', 'LATE FEE', 29.00]];
  const intr = [['2026-01-14', '2026-01-14', 'INTEREST CHARGE ON PURCHASES', 38.61]];
  const all = [...pays, ...pur, ...fees, ...intr];
  const nb = r2(prev + all.reduce((s, x) => s + x[3], 0));
  const sec = (name, list, tot) => [[name, '', '', ''], ...list.map(x => [dfmt(x[0], 'MM/DD'), dfmt(x[1], 'MM/DD'), x[2], money(x[3])]), ['', '', tot, money(r2(list.reduce((s, x) => s + x[3], 0)))]];
  add('12-us-card-postdate-newyear', {
    bank: 'Great Lakes Bank Mastercard', meta: ['Billing Cycle: 12/15/2025 - 01/14/2026', 'Account ending in 9021'],
    summary: [['Previous Balance', '$' + grp(prev)], ['Payments', '-$500.00'], ['Other Credits', '$0.00'], ['Purchases', '+$' + grp(237.86)], ['Fees Charged', '+$29.00'], ['Interest Charged', '+$38.61'], ['New Balance', '$' + grp(nb)], ['Minimum Payment Due', '$65.00'], ['Payment Due Date', '02/08/2026'], ['Credit Line', '$6,000']],
    tables: [{ heading: 'Transactions', cols: ['Trans Date', 'Post Date', 'Description', 'Amount'], align: ['', '', '', 'r'], widths: ['11%', '11%', '60%', '18%'],
      rows: [...sec('Payments and Other Credits', pays, 'Total Payments and Other Credits'), ...sec('Purchases and Adjustments', pur, 'Total Purchases'), ...sec('Fees', fees, 'Total Fees for This Period'), ...sec('Interest Charged', intr, 'Total Interest for This Period')] }],
    blocks: [],
    footer: ['2026 Totals Year-to-Date', 'Total fees charged in 2026 $29.00', 'Total interest charged in 2026 $38.61'],
  }, { kind: 'card', rows: all.map(x => [x[0], -x[3]]) });
}

// ---------------------------------------------------------------- 13 UK building society savings: Withdrawals / Deposits / Balance + Total in/out
{
  const open = 8120.00;
  const rows = run(open, [['2026-02-03', 'Transfer in from current account', 250.00], ['2026-02-10', 'Withdrawal to nominated account', -1200.00], ['2026-02-28', 'Interest', 22.41], ['2026-02-17', 'Transfer in from current account', 250.00].slice(0, 0)].filter(x => x.length));
  const close = rows[rows.length - 1].b;
  add('13-uk-bsoc-savings', {
    bank: 'Pennine Building Society', meta: ['Easy Access Saver statement', 'Statement period 01/02/2026 to 28/02/2026', 'Account number 7781 0029'],
    summary: [['Total in', '£' + grp(272.41)], ['Total out', '£' + grp(1200)]],
    tables: [{ cols: ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['13%', '47%', '13%', '13%', '14%'],
      rows: [[dfmt('2026-02-01', 'DD/MM/YYYY'), 'Opening balance', '', '', grp(open)], ...rows.map(x => [dfmt(x.d, 'DD/MM/YYYY'), x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', grp(x.b)]), [dfmt('2026-02-28', 'DD/MM/YYYY'), 'Closing balance', '', '', grp(close)]] }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 14 AU card: trailing minus for credits, Closing balance, no running balance
{
  const open = 1288.70;
  const tx = [['2026-03-04', 'PAYMENT RECEIVED THANK YOU', -1288.70], ['2026-03-06', 'BUNNINGS 445000 ALEXANDRIA', 132.80], ['2026-03-11', 'QANTAS AIRWAYS MASCOT', 389.00], ['2026-03-19', 'QANTAS AIRWAYS MASCOT REFUND', -120.00], ['2026-03-23', 'UBER EATS SYDNEY', 41.30], ['2026-03-31', 'ANNUAL FEE', 99.00]];
  const cl = r2(open + tx.reduce((s, x) => s + x[2], 0));
  add('14-au-card-trailing-minus', {
    bank: 'Harbour Bank Platinum Card', meta: ['Statement period 01 Mar 2026 to 31 Mar 2026', 'Card number 4570 xxxx xxxx 1192'],
    summary: [['Opening balance', '$' + grp(open)], ['Credits', '$' + grp(1408.70) + '-'], ['Debits', '$' + grp(661.10)], ['Closing balance', '$' + grp(cl)], ['Minimum payment due', '$20.00'], ['Credit limit', '$10,000.00']],
    tables: [{ heading: 'Transaction details', cols: ['Date', 'Transaction details', 'Amount (A$)'], align: ['', '', 'r'], widths: ['15%', '65%', '20%'],
      rows: tx.map(x => [dfmt(x[0], 'DD Mon'), x[1], money(x[2], { neg: 'trail' })]) }],
  }, { kind: 'card', rows: tx.map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 15 US checking with no running balance, no opening/closing: only Total deposits / Total withdrawals
{
  const tx = [['2026-04-01', 'DEPOSIT - THANK YOU', 1500.00], ['2026-04-04', 'CHECK 3301', -220.00], ['2026-04-09', 'POS PURCHASE WALGREENS #7712', -18.44], ['2026-04-15', 'ACH CREDIT SSA TREAS 310', 1422.00], ['2026-04-20', 'ACH DEBIT GEICO AUTO', -131.25], ['2026-04-28', 'SERVICE CHARGE', -6.00]];
  add('15-us-totals-only', {
    bank: 'Prairie State Bank', meta: ['Activity Summary for April 2026', 'Statement period 04/01/2026 through 04/30/2026'],
    summary: [['Total deposits', grp(2922)], ['Total withdrawals', grp(375.69)]],
    tables: [{ cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'], rows: tx.map(x => [dfmt(x[0], 'MM/DD/YYYY'), x[1], money(x[2])]) }],
  }, { kind: 'bank', rows: tx.map(x => [x[0], x[2]]) });
}

// ---------------------------------------------------------------- 16 India (ICICI style): S No. / Value Date / Transaction Date / Cheque Number / Remarks / Withdrawal (INR) / Deposit (INR) / Balance (INR)
{
  const open = 52310.00;
  const rows = run(open, [['2026-05-02', 'UPI/612204118812/PhonePe/Grocery', -1240.50], ['2026-05-04', 'NEFT-KKBK0000958-ARJUN MEHTA', 15000.00], ['2026-05-10', 'BIL/ONL/000441/TATA POWER', -2310.00], ['2026-05-16', 'ATM/CASH/MUM0441/WDL', -5000.00], ['2026-05-25', 'INT.PD:01-05-2026 TO 25-05-2026', 214.00]]);
  const close = rows[rows.length - 1].b;
  add('16-in-icici-sno', {
    bank: 'Deccan Bank', meta: ['Detailed Statement', 'Transactions List - Savings Account 000401551122 (INR)', 'Transaction Period: From 01-May-2026 To 31-May-2026'],
    tables: [{ cols: ['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', 'Withdrawal Amount (INR )', 'Deposit Amount (INR )', 'Balance (INR )'], align: ['', '', '', '', '', 'r', 'r', 'r'], widths: ['5%', '10%', '10%', '9%', '30%', '12%', '12%', '12%'],
      rows: [['', '', '', '', 'Opening Balance', '', '', grp(open, true)], ...rows.map((x, i) => [String(i + 1), dfmt(x.d, 'DD/MM/YYYY'), dfmt(x.d, 'DD/MM/YYYY'), '-', x.desc, x.a < 0 ? grp(-x.a, true) : '0.00', x.a > 0 ? grp(x.a, true) : '0.00', grp(x.b, true)])] }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 17 US checking: pending section + overdraft protection box mentioning credit limit; signed amount, no running balance
{
  const open = 940.00;
  const tx = [['2026-09-02', 'DIRECT DEP EMPIRE STAFFING', 1310.40], ['2026-09-04', 'DEBIT CARD WHOLEFDS NYC 10211', -54.22], ['2026-09-09', 'BILL PAY CON EDISON', -88.10], ['2026-09-17', 'ATM FEE', -3.00], ['2026-09-22', 'VENMO CASHOUT', 120.00]];
  const close = r2(open + tx.reduce((s, x) => s + x[2], 0));
  add('17-us-checking-od-line-pending', {
    bank: 'Hudson Valley Savings Bank', meta: ['Everyday Checking', 'Statement period September 1, 2026 to September 30, 2026', 'Account ending 3310'],
    summary: [['Beginning balance on 9/1', '$' + grp(open)], ['Ending balance on 9/30', '$' + grp(close)]],
    blocks: ['<table class="sum"><tr><td>Overdraft Line of Credit</td><td></td></tr><tr><td>Credit limit</td><td class="v">$1,000.00</td></tr><tr><td>Available credit</td><td class="v">$1,000.00</td></tr></table>'],
    tables: [{ heading: 'Transaction history', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'], rows: tx.map(x => [dfmt(x[0], 'MM/DD'), x[1], money(x[2])]) },
      { heading: 'Pending transactions (not yet posted)', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'], rows: [['09/30', 'DEBIT CARD UBER TRIP', '-18.40']] }],
  }, { kind: 'bank', rows: tx.map(x => [x[0], x[2]]) });
}

// ---------------------------------------------------------------- 18 UK current account, Money out / Money in / Balance, newest-first? no: oldest-first, Date in DD/MM/YYYY ambiguous all <=12
{
  const open = 1504.22;
  const rows = run(open, [['2026-10-01', 'Card payment PRET A MANGER', -6.45], ['2026-10-02', 'Direct debit COUNCIL TAX', -142.00], ['2026-10-05', 'Faster payment from S PATEL', 300.00], ['2026-10-07', 'Card payment WAITROSE', -61.82], ['2026-10-09', 'Standing order SAVINGS POT', -200.00], ['2026-10-12', 'Bank credit SALARY HALCYON LTD', 2266.10]]);
  const close = rows[rows.length - 1].b;
  add('18-uk-ambiguous-dates', {
    bank: 'Meridian Bank', meta: ['Current account statement', 'Account 20-44-19 63318801', '01/10/2026 to 12/10/2026'],
    summary: [['Start balance', '£' + grp(open)], ['Money in', '£' + grp(2566.10)], ['Money out', '£' + grp(410.27)], ['End balance', '£' + grp(close)]],
    tables: [{ cols: ['Date', 'Description', 'Money out', 'Money in', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['14%', '46%', '13%', '13%', '14%'],
      rows: rows.map(x => [dfmt(x.d, 'DD/MM/YYYY'), x.desc, x.a < 0 ? '£' + grp(-x.a) : '', x.a > 0 ? '£' + grp(x.a) : '', '£' + grp(x.b)]) }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 19 US card, all amounts positive, payments with "PAYMENT - THANK YOU", credit with "CREDIT"
{
  const prev = 512.00;
  const tx = [['2026-08-03', 'PAYMENT - THANK YOU', 512.00, 'pay'], ['2026-08-05', 'COSTCO WHSE #0441 SEATTLE WA', 211.47, ''], ['2026-08-10', 'REI #11 SEATTLE WA', 89.95, ''], ['2026-08-14', 'REI #11 SEATTLE WA RETURN', 89.95, 'cr'], ['2026-08-21', 'CHEVRON 0091 BELLEVUE WA', 52.10, '']];
  const signed = tx.map(x => [x[0], x[1], x[3] ? -x[2] : x[2]]);
  const nb = r2(prev + signed.reduce((s, x) => s + x[2], 0));
  add('19-us-card-all-positive', {
    bank: 'Evergreen Card Services', meta: ['Statement Closing Date 08/25/2026', 'Billing period 07/26/2026 - 08/25/2026'],
    summary: [['Previous Balance', '$' + grp(prev)], ['Payments & Credits', '$' + grp(601.95)], ['New Charges', '$' + grp(353.52)], ['New Balance', '$' + grp(nb)], ['Minimum Payment Due', '$25.00'], ['Credit Limit', '$5,000.00']],
    tables: [{ cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'], rows: tx.map(x => [dfmt(x[0], 'MM/DD'), x[1], '$' + grp(x[2])]) }],
  }, { kind: 'card', rows: signed.map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 20 CA credit card (with balance-owing Amount and "Payment - Thank you" negative), French-style none: English, period Mon DD, YYYY
{
  const prev = 905.33;
  const tx = [['2026-10-02', 'PAYMENT - THANK YOU / PAIEMENT - MERCI', -905.33], ['2026-10-04', 'TIM HORTONS #2211 OTTAWA ON', 8.42], ['2026-10-08', 'LOBLAWS 1029 OTTAWA ON', 133.71], ['2026-10-15', 'PETRO-CANADA 88812 KANATA ON', 71.00], ['2026-10-20', 'PURCHASE INTEREST', 0].slice(0, 0)].filter(x => x.length);
  const nb = r2(prev + tx.reduce((s, x) => s + x[2], 0));
  add('20-ca-card', {
    bank: 'Rideau Bank Cash Back Mastercard', meta: ['Statement period Sep 21, 2026 - Oct 20, 2026', 'Card number 5191 **** **** 2271'],
    summary: [['Previous statement balance', '$' + grp(prev)], ['Payments & credits', '-$' + grp(905.33)], ['Purchases & debits', '$' + grp(213.13)], ['Total account balance', '$' + grp(nb)], ['Minimum payment', '$10.00'], ['Credit limit', '$4,000.00']],
    tables: [{ heading: 'Transactions since your last statement', cols: ['Transaction date', 'Posting date', 'Description', 'Amount ($)'], align: ['', '', '', 'r'], widths: ['14%', '14%', '52%', '20%'],
      rows: tx.map(x => [dfmt(x[0], 'Mon D').toUpperCase(), dfmt(x[0], 'Mon D').toUpperCase(), x[1], money(x[2])]) }],
  }, { kind: 'card', rows: tx.map(x => [x[0], -x[2]]) });
}


// ---------------------------------------------------------------- 21 US checking with running balance + overdraft line-of-credit box (should not be called a loan)
{
  const open = 1210.44;
  const rows = run(open, [['2026-08-01', 'ACH DEPOSIT ACME CORP PAYROLL', 1702.10], ['2026-08-04', 'POS PURCHASE KING SOOPERS 0012', -88.21], ['2026-08-08', 'CHECK 1442', -600.00], ['2026-08-15', 'ONLINE TRANSFER TO SAVINGS', -250.00], ['2026-08-22', 'POS PURCHASE TARGET T-1121', -45.67]]);
  const close = rows[rows.length - 1].b;
  add('21-us-checking-od-loc-box-balance', {
    bank: 'Mile High Credit Union', meta: ['Regular Checking statement', 'Statement period 08/01/2026 - 08/31/2026', 'Member ****8812'],
    summary: [['Beginning balance', grp(open)], ['Ending balance', grp(close)]],
    blocks: ['<table class="sum"><tr><td>Overdraft Line of Credit</td><td></td></tr><tr><td>Credit limit</td><td class="v">500.00</td></tr><tr><td>Available credit</td><td class="v">500.00</td></tr><tr><td>Amount owed</td><td class="v">0.00</td></tr></table>'],
    tables: [{ cols: ['Date', 'Description', 'Amount', 'Balance'], align: ['', '', 'r', 'r'], widths: ['14%', '56%', '15%', '15%'], rows: rows.map(x => [dfmt(x.d, 'MM/DD'), x.desc, money(x.a), grp(x.b)]) }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 22 Wells Fargo style: Deposits/Credits BEFORE Withdrawals/Debits, Ending daily balance, check number column, left-aligned headers
{
  const open = 5022.18;
  const rows = run(open, [['2026-05-01', 'Mobile Deposit : Ref Number :412009', 350.00, ''], ['2026-05-01', 'Purchase authorized on 04/30 Chevron 0201 San Jose CA', -51.11, ''], ['2026-05-04', 'Check', -1200.00, '3121'], ['2026-05-06', 'Comcast Cable Comm Pymt 260506 ***8812', -89.99, ''], ['2026-05-06', 'Recurring Payment authorized on 05/05 Spotify', -11.99, ''], ['2026-05-15', 'Gusto Payroll 260515 Emp ID 99210', 2875.43, ''], ['2026-05-29', 'Monthly Service Fee', -10.00, '']]);
  const close = rows[rows.length - 1].b;
  add('22-wf-deposits-first-left-headers', {
    bank: 'Pacific Coast Bank', meta: ['Everyday Checking', 'May 1, 2026 - May 31, 2026', 'Account number: 1234509876'],
    summary: [['Beginning balance on 5/1', '$' + grp(open)], ['Deposits/Additions', grp(sum(rows, x => x.a > 0))], ['Withdrawals/Subtractions', '- ' + grp(-sum(rows, x => x.a < 0))], ['Ending balance on 5/31', '$' + grp(close)]],
    tables: [{ heading: 'Transaction history', cols: ['Date', 'Check Number', 'Description', 'Deposits/ Credits', 'Withdrawals/ Debits', 'Ending daily balance'], align: ['', '', '', 'r', 'r', 'r'], widths: ['8%', '9%', '47%', '12%', '12%', '12%'], leftHead: true,
      rows: rows.map((x, i) => [dfmt(x.d, 'MM/DD').replace(/^0/, '').replace('/0', '/'), x.extra, x.desc, x.a > 0 ? grp(x.a) : '', x.a < 0 ? grp(-x.a) : '', i + 1 < rows.length && rows[i + 1].d === x.d ? '' : grp(x.b)]),
      after: `<table class="t"><tr><td>Ending balance on 5/31</td><td></td><td></td><td></td><td class="r">${grp(close)}</td></tr><tr><td>Totals</td><td></td><td></td><td class="r">$${grp(sum(rows, x => x.a > 0))}</td><td class="r">$${grp(-sum(rows, x => x.a < 0))}</td></tr></table><p class="note">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</p>` }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 23 BofA style: sections with negative withdrawals, subtotal lines, daily ledger balances table
{
  const open = 2944.30;
  const dep = [['2026-03-02', 'ACME INC DES:PAYROLL ID:XXXXX4412 INDN:DOE JANE CO ID:XXXXX', 2201.55], ['2026-03-16', 'ACME INC DES:PAYROLL ID:XXXXX4412 INDN:DOE JANE CO ID:XXXXX', 2201.55], ['2026-03-20', 'Online Banking transfer from SAV 4412 Confirmation# 1192', 300.00]];
  const wd = [['2026-03-03', 'CHECKCARD 0302 WHOLEFDS MKT 10450 SEATTLE WA', -61.32], ['2026-03-05', 'BANK OF AMERICA CREDIT CARD Bill Payment', -1500.00], ['2026-03-11', 'PUGET SOUND ENER DES:BILLPAY ID:445', -132.18], ['2026-03-23', 'Zelle payment to MARIA LOPEZ Conf# p8k2', -40.00], ['2026-03-27', 'Monthly Maintenance Fee', -12.00]];
  const tD = r2(dep.reduce((s, x) => s + x[2], 0)), tW = r2(wd.reduce((s, x) => s + x[2], 0)), close = r2(open + tD + tW);
  add('23-bofa-sections-negative', {
    bank: 'Liberty Commonwealth Bank', meta: ['Your Adv Plus Banking', 'for March 1, 2026 to March 31, 2026', 'Account number: 0000 1122 3344'],
    summary: [['Account summary', ''], ['Beginning balance on March 1, 2026', '$' + grp(open)], ['Deposits and other additions', grp(tD)], ['Withdrawals and other subtractions', '-' + grp(-tW)], ['Checks', '-0.00'], ['Service fees', '-0.00'], ['Ending balance on March 31, 2026', '$' + grp(close)]],
    tables: [
      { heading: 'Deposits and other additions', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['12%', '70%', '18%'], rows: [...dep.map(x => [dfmt(x[0], 'MM/DD/YY'), x[1], grp(x[2])]), ['', 'Total deposits and other additions', '$' + grp(tD)]] },
      { heading: 'Withdrawals and other subtractions', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['12%', '70%', '18%'], rows: [...wd.map(x => [dfmt(x[0], 'MM/DD/YY'), x[1], money(x[2])]), ['', 'Total withdrawals and other subtractions', '-$' + grp(-tW)]] },
      { heading: 'Daily ledger balances', cols: ['Date', 'Balance ($)', 'Date', 'Balance($)'], align: ['', 'r', '', 'r'], rows: [['03/02', grp(open + 2201.55), '03/16', '5,000.00'], ['03/05', '3,584.53', '03/31', grp(close)]] },
    ],
  }, { kind: 'bank', rows: [...dep, ...wd].map(x => [x[0], x[2]]), unordered: true });
}

// ---------------------------------------------------------------- 24 AU card with "Balance last statement" / "Balance this statement" and Total credits / Total debits
{
  const tx = [['2026-09-01', 'PAYMENT - THANKYOU', -640.00], ['2026-09-03', 'ALDI STORES - ASHFIELD', 55.12], ['2026-09-09', 'TELSTRA PREPAID', 30.00], ['2026-09-17', 'CHEMIST WAREHOUSE ASHFIELD', 24.95], ['2026-09-26', 'NETFLIX.COM', 18.99]];
  const last = 640.00, tc = 640.00, td = 129.06, now = r2(last - tc + td);
  add('24-au-card-balance-last-this', {
    bank: 'Wattle Bank Credit Card', meta: ['Statement period 01/09/2026 to 30/09/2026', 'Card ending 3381'],
    summary: [['Balance last statement', '$' + grp(last)], ['Total credits', '$' + grp(tc)], ['Total debits', '$' + grp(td)], ['Balance this statement', '$' + grp(now)], ['Minimum payment', '$10.00'], ['Credit limit', '$4,000.00']],
    tables: [{ cols: ['Date', 'Transaction details', 'Amount'], align: ['', '', 'r'], widths: ['15%', '65%', '20%'], rows: tx.map(x => [dfmt(x[0], 'DD/MM/YY'), x[1], money(x[2])]) }],
  }, { kind: 'card', rows: tx.map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 25 Capital One style card: per-cardholder groups, Trans Date / Post Date with Mon D dates, fees/interest totals at $0.00
{
  const prev = 1320.55;
  const pays = [['2026-02-03', 'CAPITAL ONE MOBILE PYMT', -1320.55]];
  const a = [['2026-01-28', 'H-E-B #412 AUSTIN TX', 82.14], ['2026-02-02', 'AMAZON.COM*R81KQ AMZN.COM/BILLWA', 29.99], ['2026-02-11', 'TORCHYS TACOS AUSTIN TX', 21.37]];
  const b = [['2026-02-05', 'SHELL OIL 574420 ROUND ROCK TX', 47.80], ['2026-02-14', 'ETSY.COM BROOKLYN NY', 36.00]];
  const nb = r2(prev + [...pays, ...a, ...b].reduce((s, x) => s + x[2], 0));
  const L = list => list.map(x => [dfmt(x[0], 'Mon D'), dfmt(x[0], 'Mon D'), x[1], money(x[2], { cur: '$' }).replace('$-', '- $')]);
  add('25-capone-cardholders', {
    bank: 'Lone Oak Bank Quicksilver', meta: ['Jan 19, 2026 - Feb 18, 2026 | 31 days in Billing Cycle', 'Account ending in 7712'],
    summary: [['Previous Balance', '$' + grp(prev)], ['Payments', '- $' + grp(1320.55)], ['Other Credits', '- $0.00'], ['Transactions', '+ $' + grp(217.30)], ['Fees Charged', '+ $0.00'], ['Interest Charged', '+ $0.00'], ['New Balance', '= $' + grp(nb)], ['Credit Limit', '$7,500.00'], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', 'Mar 15, 2026']],
    tables: [{ heading: 'Transactions', cols: ['Trans Date', 'Post Date', 'Description', 'Amount'], align: ['', '', '', 'r'], widths: ['11%', '11%', '60%', '18%'],
      rows: [['', '', 'Payments, Credits and Adjustments', ''], ...L(pays), ['', '', 'JORDAN DIAZ #7712: Transactions', ''], ...L(a), ['', '', 'JORDAN DIAZ #7712: Total Transactions', '$' + grp(133.50)], ['', '', 'SAM DIAZ #4471: Transactions', ''], ...L(b), ['', '', 'SAM DIAZ #4471: Total Transactions', '$' + grp(83.80)], ['', '', 'Total Transactions for This Period', '$' + grp(217.30)], ['', '', 'Fees', ''], ['', '', 'Total Fees for This Period', '$0.00'], ['', '', 'Interest Charged', ''], ['', '', 'Total Interest for This Period', '$0.00']] }],
    footer: ['Totals Year-to-Date', 'Total Fees charged in 2026 $0.00', 'Total Interest charged in 2026 $0.00'],
  }, { kind: 'card', rows: [...pays, ...a, ...b].map(x => [x[0], -x[2]]) });
}

// ---------------------------------------------------------------- 26 UK HSBC style: payment-type codes (CR, DD, VIS, )))) as a separate column-less prefix, balance brought forward per page, D overdrawn
{
  const open = 85.10;
  const rows = run(open, [['2026-11-02', 'VIS  COSTA COFFEE LEEDS', -3.95], ['2026-11-02', ')))  GREGGS LEEDS', -2.80], ['2026-11-03', 'DD  VIRGIN MEDIA', -45.00], ['2026-11-05', 'CR  ACME PAYROLL NOV', 1702.33], ['2026-11-05', 'SO  MRS A KHAN RENT', -650.00], ['2026-11-12', 'BP  J SMITH LOAN REPAY', -100.00], ['2026-11-19', 'ATM  CASH NOTEMACHINE', -40.00], ['2026-11-26', 'TFR  TO SAVER 40112233', -300.00]]);
  const close = rows[rows.length - 1].b;
  const bal = v => grp(v) + (v < 0 ? ' D' : '');
  add('26-uk-hsbc-codes', {
    bank: 'Wessex Bank UK plc', meta: ['Your Statement', '1 November to 30 November 2026', 'Account Summary'],
    summary: [['Opening Balance', bal(open)], ['Payments In', grp(1702.33)], ['Payments Out', grp(1141.75)], ['Closing Balance', bal(close)]],
    tables: [{ heading: 'Your Bank Account details', cols: ['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['11%', '50%', '13%', '13%', '13%'],
      rows: [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', bal(open)], ...rows.map((x, i) => [i && rows[i - 1].d === x.d ? '' : dfmt(x.d, 'DD Mon') + ' 26', x.desc, x.a < 0 ? grp(-x.a) : '', x.a > 0 ? grp(x.a) : '', i + 1 < rows.length && rows[i + 1].d === x.d ? '' : bal(x.b)]), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', bal(close)]] }],
  }, { kind: 'bank', rows: rows.map(x => [x.d, x.a]) });
}

// ---------------------------------------------------------------- 27 US Bank style: sections Other Deposits / Card Withdrawals / Other Withdrawals / Checks Presented, all positive with section totals, no running balance
{
  const open = 3310.00;
  const dep = [['2026-07-10', 'Electronic Deposit From STATE FARM REF=1122', 540.00]];
  const card = [['2026-07-02', 'Debit Purchase - VISA On 070126 CUB FOODS ST PAUL MN', 92.45], ['2026-07-18', 'Debit Purchase - VISA On 071726 HOLIDAY STATIONSTO', 38.00]];
  const oth = [['2026-07-15', 'Electronic Withdrawal To XCEL ENERGY-MN REF=4412', 121.09], ['2026-07-31', 'Maintenance Fee', 6.95]];
  const chk = [['2026-07-08', 'Check 1051', 400.00]];
  const tot = l => r2(l.reduce((s, x) => s + x[2], 0));
  const close = r2(open + tot(dep) - tot(card) - tot(oth) - tot(chk));
  const T = (h, l, tl) => ({ heading: h, cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['12%', '68%', '20%'], rows: [...l.map(x => [dfmt(x[0], 'Mon D'), x[1], grp(x[2])]), ['', tl, '$' + grp(tot(l))]] });
  add('27-usbank-sections', {
    bank: 'Northern Plains Bank', meta: ['Easy Checking', 'Statement Period: Jul 1, 2026 through Jul 31, 2026', 'Account Number: 1 040 1122 3344'],
    summary: [['Beginning Balance on Jul 1', '$' + grp(open)], ['Deposits / Credits', grp(tot(dep))], ['Card Withdrawals', grp(tot(card))], ['Other Withdrawals', grp(tot(oth))], ['Checks Paid', grp(tot(chk))], ['Ending Balance on Jul 31, 2026', '$' + grp(close)]],
    tables: [T('Other Deposits', dep, 'Total Other Deposits'), T('Card Withdrawals', card, 'Total Card Withdrawals'), T('Other Withdrawals', oth, 'Total Other Withdrawals'),
      { heading: 'Checks Presented Conventionally', cols: ['Check', 'Date', 'Ref Number', 'Amount'], align: ['', '', '', 'r'], widths: ['15%', '15%', '50%', '20%'], rows: chk.map(x => ['1051', dfmt(x[0], 'Mon D'), '8812004511', grp(x[2])]) }],
  }, { kind: 'bank', rows: [...dep.map(x => [x[0], x[2]]), ...card.map(x => [x[0], -x[2]]), ...oth.map(x => [x[0], -x[2]]), ...chk.map(x => [x[0], -x[2]])], unordered: true });
}

// ---------------------------------------------------------------- 28 HELOC with Advances / Payments columns and principal balance (owed), no summary labels except Principal balance
{
  const open = 31200.00;
  const rows = run(open, [['2026-04-06', 'Advance by check #108', 4000.00], ['2026-04-15', 'Payment received - thank you', -900.00], ['2026-04-30', 'Finance charge', 188.41]]);
  const close = rows[rows.length - 1].b;
  add('28-heloc-payments-credits', {
    bank: 'Bluegrass Savings', meta: ['Equity Line Statement', 'Statement period 04/01/2026 to 04/30/2026', 'Line of credit number 88-1201'],
    summary: [['Previous balance', grp(open)], ['New balance', grp(close)], ['Credit limit', '75,000.00'], ['Minimum payment due', '310.00']],
    tables: [{ cols: ['Date', 'Description', 'Advances/Debits', 'Payments/Credits', 'Balance'], align: ['', '', 'r', 'r', 'r'], widths: ['12%', '46%', '14%', '14%', '14%'], rows: rows.map(x => [dfmt(x.d, 'MM/DD/YYYY'), x.desc, x.a > 0 ? grp(x.a) : '', x.a < 0 ? grp(-x.a) : '', grp(x.b)]) }],
  }, { kind: 'loan', rows: rows.map(x => [x.d, x.a]) });
}


// ---------------------------------------------------------------- 29 US savings/checking with no running balance and a marketing footer about a credit card's credit limit
{
  const open = 6120.00;
  const tx = [['2026-06-03', 'Deposit', 800.00], ['2026-06-10', 'Withdrawal - Branch', -300.00], ['2026-06-18', 'Transfer to Checking 0021', -1250.00], ['2026-06-30', 'Interest Paid', 3.41]];
  const close = r2(open + tx.reduce((s, x) => s + x[2], 0));
  add('29-us-savings-card-marketing-footer', {
    bank: 'Hometown Savings Bank', meta: ['Statement Savings', 'Statement period: June 1, 2026 to June 30, 2026', 'Account ending 0042'],
    summary: [['Beginning balance', '$' + grp(open)], ['Ending balance', '$' + grp(close)], ['Interest paid year-to-date', '$17.80']],
    tables: [{ heading: 'Activity', cols: ['Date', 'Description', 'Amount'], align: ['', '', 'r'], widths: ['14%', '66%', '20%'], rows: tx.map(x => [dfmt(x[0], 'MM/DD'), x[1], money(x[2])]) }],
    footer: ['Now available: the Hometown Rewards Visa credit card. Credit limits up to $10,000 and no annual fee. Visit any branch.', 'Member FDIC'],
  }, { kind: 'bank', rows: tx.map(x => [x[0], x[2]]) });
}

for (const { id, s, expected } of specs) {
  const h = path.join(out, id + '.html'), p = path.join(out, id + '.pdf');
  fs.writeFileSync(h, html(s));
  fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(expected));
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--print-to-pdf=' + p, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
}
console.log('generated', specs.length);
