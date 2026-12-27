// cert16 probes: semantic transactions -> realistic statement HTML. Expected amounts use money-out-negative.
import fs from 'fs';
const dir = new URL('./', import.meta.url).pathname;
const r2 = v => Math.round(v * 100) / 100;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const n2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const dd = s => s.slice(8, 10), mm = s => s.slice(5, 7), yy = s => s.slice(2, 4), mon = s => MON[+s.slice(5, 7) - 1];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function page({ css = '', head = '', table, foot = '' }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 0.5in; } body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; }
table.t { border-collapse: collapse; width: 100%; margin-top: 8pt; } table.t th { text-align: left; font-weight: bold; border-bottom: 1px solid #333; padding: 3pt 4pt; }
table.t td { padding: 2.5pt 4pt; vertical-align: top; } .r { text-align: right !important; } h1 { font-size: 14pt; margin: 0 0 4pt; } h2 { font-size: 11pt; margin: 12pt 0 2pt; }
.sum td { padding: 1pt 8pt 1pt 0; } .small { font-size: 7.5pt; color: #444; } ${css}</style></head><body>${head}${table}${foot}</body></html>`;
}
function tbl(cols, rows, extra = '') {
  return `<table class="t" ${extra}><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}" style="width:${c.w}">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function runBal(open, tx, sign = 1) { let b = open; return tx.map(t => (b = r2(b + sign * t.a))); }
const probes = [];
function add(id, html, expect, meta = {}) { fs.writeFileSync(dir + 'html/' + id + '.html', html); probes.push({ id, expect, ...meta }); }

// ---------- P01 US checking, single signed Amount + Balance, merchant names that look like labels
{
  const open = 2480.15;
  const tx = [['2026-11-03', 'TOTAL WINE & MORE 0442 AUSTIN TX', -64.18], ['2026-11-04', 'NEW BALANCE ATHLETICS #221', -119.99], ['2026-11-06', 'PAYROLL ACME CORP DIRECT DEP', 2150.00],
    ['2026-11-09', 'OPENING BALANCE COFFEE CO', -6.75], ['2026-11-12', 'ZELLE TO J SMITH', -250.00], ['2026-11-15', 'ATM WITHDRAWAL 1123 MAIN ST', -100.00], ['2026-11-19', 'CHECK 1042', -830.00],
    ['2026-11-24', 'ENDING BALANCE YOGA STUDIO', -45.00], ['2026-11-28', 'INTEREST PAYMENT', 0.42], ['2026-11-30', 'MONTHLY SERVICE FEE', -12.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const head = `<h1>First Lakeshore Bank</h1><div>Everyday Checking Account  ...4471</div><div>Statement period: November 1, 2026 through November 30, 2026</div>
<table class="sum"><tr><td>Beginning balance</td><td class="r">$${n2(open)}</td></tr><tr><td>Ending balance</td><td class="r">$${n2(close)}</td></tr></table>`;
  add('P01-us-checking-label-merchants', page({ head, table: tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', w: '15%', r: 1 }, { h: 'Balance', w: '15%', r: 1 }], tx.map((t, i) => [`${mm(t.d)}/${dd(t.d)}`, esc(t.s), (t.a < 0 ? '-' : '') + n2(t.a), n2(bal[i])])) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P02 UK current account: date only on first row of the day, balance only at end of day, overdrawn with D
{
  const open = 312.40;
  const tx = [['2026-11-02', 'DD BRITISH GAS', -86.00], ['2026-11-02', 'CR SALARY NORTHWIND LTD', 1840.00], ['2026-11-02', 'VIS TESCO STORES 2231', -42.17], ['2026-11-05', 'SO RENT M PATEL', -1450.00],
    ['2026-11-05', 'VIS AMAZON.CO.UK', -23.99], ['2026-11-11', 'ATM CASH HSBC HIGH ST', -100.00], ['2026-11-11', 'VIS PRET A MANGER', -6.85], ['2026-11-18', 'DD COUNCIL TAX', -152.00],
    ['2026-11-18', 'DD VODAFONE', -32.00], ['2026-11-18', 'VIS SAINSBURYS', -61.40], ['2026-11-25', 'FPI REFUND J BROWN', 75.00], ['2026-11-30', 'OVERDRAFT INTEREST', -3.12]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const fb = v => n2(v) + (v < 0 ? ' D' : '');
  const rows = [['', 'BALANCE BROUGHT FORWARD', '', '', fb(open)]];
  tx.forEach((t, i) => { const first = i === 0 || tx[i - 1].d !== t.d, last = i === tx.length - 1 || tx[i + 1].d !== t.d;
    rows.push([first ? `${dd(t.d)} ${mon(t.d)} ${yy(t.d)}` : '', esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', last ? fb(bal[i]) : '']); });
  rows.push(['', 'BALANCE CARRIED FORWARD', '', '', fb(close)]);
  const head = `<h1>HSBC UK</h1><div>Your Statement   Sort Code 40-11-22  Account 81234567</div><div>1 November to 30 November 2026</div>
<table class="sum"><tr><td>Opening Balance</td><td class="r">£${n2(open)}</td></tr><tr><td>Payments In</td><td class="r">£${n2(tx.filter(t => t.a > 0).reduce((a, t) => a + t.a, 0))}</td></tr><tr><td>Payments Out</td><td class="r">£${n2(-tx.filter(t => t.a < 0).reduce((a, t) => a + t.a, 0))}</td></tr><tr><td>Closing Balance</td><td class="r">£${fb(close)}</td></tr></table>`;
  add('P02-uk-current-daily-balance-overdrawn', page({ head, table: tbl([{ h: 'Date', w: '13%' }, { h: 'Payment type and details', w: '45%' }, { h: 'Paid out', w: '14%', r: 1 }, { h: 'Paid in', w: '14%', r: 1 }, { h: 'Balance', w: '14%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P03 UK credit card: charges unmarked, credits CR, "current account" direct debit line
{
  const prev = 642.18;
  const tx = [['2026-11-03', 'PAYMENT RECEIVED - THANK YOU', -642.18], ['2026-11-04', 'TESCO STORES 3321 LEEDS', 54.20], ['2026-11-07', 'TRAINLINE.COM LONDON', 38.40], ['2026-11-12', 'JOHN LEWIS REFUND', -25.00],
    ['2026-11-15', 'NETFLIX.COM', 10.99], ['2026-11-20', 'SHELL OXFORD RD', 61.03], ['2026-11-26', 'ASOS.COM', 72.50]].map(([d, s, a]) => ({ d, s, a }));
  const nb = r2(prev + tx.reduce((a, t) => a + t.a, 0));
  const head = `<h1>Barclaycard</h1><div>Statement date 30 November 2026</div><div>Statement period 1 Nov 2026 - 30 Nov 2026</div>
<table class="sum"><tr><td>Previous balance</td><td class="r">£${n2(prev)}</td></tr><tr><td>New balance</td><td class="r">£${n2(nb)}</td></tr><tr><td>Credit limit</td><td class="r">£4,500.00</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr></table>
<div>Your Direct Debit of the full balance will be collected from your current account on 22 December 2026.</div>`;
  add('P03-uk-card-cr-current-account-dd', page({ head, table: tbl([{ h: 'Date', w: '14%' }, { h: 'Description', w: '66%' }, { h: 'Amount', w: '20%', r: 1 }], tx.map(t => [`${dd(t.d)} ${mon(t.d)}`, esc(t.s), n2(t.a) + (t.a < 0 ? ' CR' : '')])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { card: true });
}

// ---------- P04 US credit card: payments negative, "AutoPay from checking account" line
{
  const prev = 1210.44;
  const tx = [['2026-11-02', 'Payment Thank You-Mobile', -1210.44], ['2026-11-03', 'WHOLEFDS AUS 10231', 88.12], ['2026-11-05', 'UBER *TRIP', 23.40], ['2026-11-09', 'AMAZON MKTPL*2K4', 41.99],
    ['2026-11-14', 'SHELL OIL 5741', 52.00], ['2026-11-19', 'AMAZON MKTPL RETURN', -19.99], ['2026-11-24', 'SPOTIFY USA', 11.99], ['2026-11-28', 'HEB #112', 134.56]].map(([d, s, a]) => ({ d, s, a }));
  const nb = r2(prev + tx.reduce((a, t) => a + t.a, 0));
  const head = `<h1>Lone Star Rewards Visa</h1><div>Opening/Closing Date 11/01/26 - 11/30/26</div>
<table class="sum"><tr><td>Previous Balance</td><td class="r">$${n2(prev)}</td></tr><tr><td>Payment, Credits</td><td class="r">-$${n2(1230.43)}</td></tr><tr><td>Purchases</td><td class="r">+$${n2(352.06)}</td></tr><tr><td>New Balance</td><td class="r">$${n2(nb)}</td></tr><tr><td>Payment Due Date</td><td class="r">12/25/26</td></tr><tr><td>Minimum Payment Due</td><td class="r">$35.00</td></tr></table>
<div>AutoPay is on. Your payment will be taken from your checking account ending 4321 on 12/25/26.</div><h2>ACCOUNT ACTIVITY</h2>`;
  add('P04-us-card-autopay-checking-line', page({ head, table: tbl([{ h: 'Date of Transaction', w: '16%' }, { h: 'Merchant Name or Transaction Description', w: '64%' }, { h: '$ Amount', w: '20%', r: 1 }], tx.map(t => [`${mm(t.d)}/${dd(t.d)}`, esc(t.s), (t.a < 0 ? '-' : '') + n2(t.a)])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { card: true });
}

// ---------- P05 CA chequing (RBC-like), dates once per day, opening/closing rows in table
{
  const open = 1503.22;
  const tx = [['2026-11-03', 'Payroll Deposit MAPLE INC', 1925.50], ['2026-11-03', 'Interac purchase - 4412 METRO', -68.31], ['2026-11-06', 'Online Banking payment - HYDRO ONE', -142.77], ['2026-11-06', 'e-Transfer sent A LEE', -300.00],
    ['2026-11-13', 'Contactless Interac purchase - TIM HORTONS', -4.75], ['2026-11-20', 'Mortgage payment', -1650.00], ['2026-11-27', 'e-Transfer received K WONG', 120.00], ['2026-11-30', 'Monthly fee', -4.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const rows = [['Nov 1', 'Opening Balance', '', '', n2(open)]];
  tx.forEach((t, i) => { const first = i === 0 || tx[i - 1].d !== t.d, last = i === tx.length - 1 || tx[i + 1].d !== t.d; rows.push([first ? `${mon(t.d)} ${+dd(t.d)}` : '', esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', last ? n2(bal[i]) : '']); });
  rows.push(['Nov 30', 'Closing Balance', '', '', n2(close)]);
  const head = `<h1>Royal Maple Bank</h1><div>Your Day to Day Banking  account statement</div><div>From November 1, 2026 to November 30, 2026</div><div>Chequing account 01234-5678901</div><h2>Details of your account activity</h2>`;
  add('P05-ca-chequing-rbc-like', page({ head, table: tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '48%' }, { h: 'Cheques &amp; Debits ($)', w: '14%', r: 1 }, { h: 'Deposits &amp; Credits ($)', w: '14%', r: 1 }, { h: 'Balance ($)', w: '14%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P06 CA line of credit: no "line of credit" words, balance owed rises with withdrawals
{
  const open = 4200.00; // owed
  const tx = [['2026-11-04', 'Transfer to chequing', -1500.00], ['2026-11-10', 'Interest', -28.40], ['2026-11-15', 'Payment - thank you', 600.00], ['2026-11-22', 'Cheque 012', -350.00], ['2026-11-28', 'Payment - thank you', 600.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx, -1); const close = bal[bal.length - 1];
  const rows = [['Nov 1', 'Opening Balance', '', '', n2(open)]];
  tx.forEach((t, i) => rows.push([`${mon(t.d)} ${+dd(t.d)}`, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', n2(bal[i])]));
  rows.push(['Nov 30', 'Closing Balance', '', '', n2(close)]);
  const head = `<h1>Royal Maple Bank</h1><div>Royal Credit Line statement</div><div>From November 1, 2026 to November 30, 2026</div><table class="sum"><tr><td>Authorized limit</td><td class="r">$15,000.00</td></tr><tr><td>Annual interest rate</td><td class="r">8.45%</td></tr></table><h2>Account activity</h2>`;
  add('P06-ca-credit-line-no-loc-words', page({ head, table: tbl([{ h: 'Date', w: '10%' }, { h: 'Description', w: '48%' }, { h: 'Withdrawals ($)', w: '14%', r: 1 }, { h: 'Deposits ($)', w: '14%', r: 1 }, { h: 'Balance ($)', w: '14%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })), { loc: true });
}

// ---------- P07 AU everyday account: CR balances, opening/closing rows, BSB
{
  const open = 2310.55;
  const tx = [['2026-11-02', 'Wdl ATM CBA ATM SYDNEY', -200.00], ['2026-11-03', 'Salary ACME PTY LTD', 3120.40], ['2026-11-05', 'Direct Debit 123456 TELSTRA', -89.00], ['2026-11-09', 'Transfer To Savings NetBank', -1000.00],
    ['2026-11-14', 'WOOLWORTHS 1234 BONDI', -143.66], ['2026-11-21', 'Transfer From J Citizen', 50.00], ['2026-11-28', 'Account Fee', -4.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const rows = [[`01 Nov`, 'OPENING BALANCE', '', '', `$${n2(open)} CR`]];
  tx.forEach((t, i) => rows.push([`${dd(t.d)} ${mon(t.d)}`, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', `$${n2(bal[i])} CR`]));
  rows.push(['30 Nov', 'CLOSING BALANCE', '', '', `$${n2(close)} CR`]);
  const head = `<h1>Commonwealth-ish Bank</h1><div>Smart Access  BSB 062-000  Account Number 1234 5678</div><div>Period 1 Nov 2026 - 30 Nov 2026</div>`;
  add('P07-au-everyday-cr-balances', page({ head, table: tbl([{ h: 'Date', w: '10%' }, { h: 'Transaction', w: '48%' }, { h: 'Debit', w: '13%', r: 1 }, { h: 'Credit', w: '13%', r: 1 }, { h: 'Balance', w: '16%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P08 IN savings (HDFC-like), lakh grouping, wrapped narration, value date and ref columns
{
  const open = 184520.75;
  const tx = [['2026-11-01', 'UPI-SWIGGY-SWIGGYUPI@AXB-UTIB0000100-6312', -486.00], ['2026-11-03', 'NEFT CR-ICIC0000104-ACME TECHNOLOGIES PVT LTD-SALARY NOV', 125400.00], ['2026-11-05', 'ACH D- TP ACH ICICIPRULIFE-2231', -12500.00],
    ['2026-11-08', 'ATW-512967XXXXXX1234-S1ANMU12-MUMBAI', -10000.00], ['2026-11-15', 'IMPS-631512-RAHUL SHARMA-HDFC-XXXXXX1290-RENT', -32000.00], ['2026-11-28', 'CREDIT INTEREST CAPITALISED', 1204.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const fmtD = d => `${dd(d)}/${mm(d)}/${yy(d)}`;
  const rows = tx.map((t, i) => [fmtD(t.d), esc(t.s), String(4100000 + i * 731).padStart(16, '0'), fmtD(t.d), t.a < 0 ? lakh(t.a) : '', t.a > 0 ? lakh(t.a) : '', lakh(bal[i])]);
  const head = `<h1>HDFC-like Bank Ltd</h1><div>Statement of account  A/C No 50100123456789  IFSC HDFC0000123</div><div>Statement From : 01/11/2026 To : 30/11/2026</div><div>Opening Balance ${lakh(open)}   Closing Bal ${lakh(close)}</div>`;
  add('P08-in-hdfc-like-wrapped', page({ css: 'table.t td:nth-child(2){max-width:150pt;word-break:break-all}', head, table: tbl([{ h: 'Date', w: '9%' }, { h: 'Narration', w: '31%' }, { h: 'Chq./Ref.No.', w: '16%' }, { h: 'Value Dt', w: '9%' }, { h: 'Withdrawal Amt.', w: '11%', r: 1 }, { h: 'Deposit Amt.', w: '11%', r: 1 }, { h: 'Closing Balance', w: '13%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P09 US HELOC, single amount column, advances positive, payments negative, balance owed
{
  const open = 38200.00;
  const tx = [['2026-11-02', 'ADVANCE - ONLINE TRANSFER', 5000.00], ['2026-11-15', 'PAYMENT RECEIVED', -750.00], ['2026-11-30', 'INTEREST CHARGE', 241.18]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const head = `<h1>Pinecrest Credit Union</h1><div>Home Equity Line of Credit Statement</div><div>Statement Period 11/01/2026 - 11/30/2026</div><table class="sum"><tr><td>Previous Balance</td><td class="r">$${n2(open)}</td></tr><tr><td>New Balance</td><td class="r">$${n2(close)}</td></tr></table>`;
  add('P09-us-heloc-signed-amount', page({ head, table: tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', w: '15%', r: 1 }, { h: 'Balance', w: '15%', r: 1 }], tx.map((t, i) => [`${mm(t.d)}/${dd(t.d)}/2026`, esc(t.s), (t.a < 0 ? '-' : '') + n2(t.a), n2(bal[i])])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { loc: true });
}

// ---------- P10 US personal loan statement: Debit/Credit/Balance where balance is principal owed
{
  const open = 9420.10;
  const tx = [['2026-11-05', 'REGULAR PAYMENT', 325.00], ['2026-11-30', 'INTEREST', -61.22], ['2026-11-30', 'LATE FEE', -15.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx, -1); const close = bal[bal.length - 1];
  const head = `<h1>Summit Federal Credit Union</h1><div>Personal Loan Statement   Loan ID 0042</div><div>Statement Period 11/01/2026 - 11/30/2026</div><table class="sum"><tr><td>Previous Balance</td><td class="r">$${n2(open)}</td></tr><tr><td>Current Balance</td><td class="r">$${n2(close)}</td></tr><tr><td>Next Payment Due</td><td class="r">12/05/2026</td></tr></table>`;
  add('P10-us-personal-loan-debit-credit', page({ head, table: tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '46%' }, { h: 'Debit', w: '14%', r: 1 }, { h: 'Credit', w: '14%', r: 1 }, { h: 'Balance', w: '14%', r: 1 }], tx.map((t, i) => [`${mm(t.d)}/${dd(t.d)}/2026`, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', n2(bal[i])])) }), tx.map(t => ({ date: t.d, amount: t.a })), { loc: true });
}

// ---------- P11 US credit union, newest first, trailing minus
{
  const open = 812.60;
  const tx = [['2026-11-01', 'POS DEBIT KROGER 448', -76.20], ['2026-11-04', 'DEPOSIT MOBILE', 400.00], ['2026-11-08', 'ACH DEBIT GEICO', -118.40], ['2026-11-15', 'SHARE DIVIDEND', 0.31],
    ['2026-11-19', 'POS DEBIT CHEVRON', -38.00], ['2026-11-26', 'ACH CREDIT IRS TREAS 310', 612.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const head = `<h1>Bluebonnet Federal Credit Union</h1><div>Statement Period: 11/01/2026 - 11/30/2026</div><div>Share Draft Checking  0003</div><table class="sum"><tr><td>Previous Balance</td><td class="r">${n2(open)}</td></tr><tr><td>Ending Balance</td><td class="r">${n2(close)}</td></tr></table>`;
  const rows = tx.map((t, i) => [`${mm(t.d)}/${dd(t.d)}`, esc(t.s), n2(t.a) + (t.a < 0 ? '-' : ''), n2(bal[i])]).reverse();
  add('P11-us-cu-newest-first-trailing-minus', page({ head, table: tbl([{ h: 'Trans Date', w: '12%' }, { h: 'Transaction Description', w: '58%' }, { h: 'Amount', w: '15%', r: 1 }, { h: 'Balance', w: '15%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })).reverse());
}

// ---------- P12 US Wells-like daily ending balance, same-day equal opposite amounts
{
  const open = 5000.00;
  const tx = [['2026-11-03', 'Online Transfer From Savings', 250.00], ['2026-11-03', 'Bill Pay Comcast', -250.00], ['2026-11-03', 'Purchase Costco', -187.42], ['2026-11-10', 'Mobile Deposit', 1200.00],
    ['2026-11-10', 'Recurring Payment Netflix', -15.49], ['2026-11-17', 'Zelle From M Garcia', 80.00], ['2026-11-17', 'Zelle To R Patel', -80.00], ['2026-11-24', 'ATM Withdrawal', -60.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const rows = tx.map((t, i) => { const last = i === tx.length - 1 || tx[i + 1].d !== t.d; return [`${+mm(t.d)}/${+dd(t.d)}`, esc(t.s), t.a > 0 ? n2(t.a) : '', t.a < 0 ? n2(t.a) : '', last ? n2(bal[i]) : '']; });
  const head = `<h1>Wells-ish Fargo</h1><div>Everyday Checking</div><div>Statement period activity summary  November 1, 2026 - November 30, 2026</div><table class="sum"><tr><td>Beginning balance on 11/1</td><td class="r">$${n2(open)}</td></tr><tr><td>Ending balance on 11/30</td><td class="r">$${n2(close)}</td></tr></table><h2>Transaction history</h2>`;
  add('P12-us-daily-balance-offsetting', page({ head, table: tbl([{ h: 'Date', w: '9%' }, { h: 'Description', w: '49%' }, { h: 'Deposits/ Credits', w: '14%', r: 1 }, { h: 'Withdrawals/ Debits', w: '14%', r: 1 }, { h: 'Ending daily balance', w: '14%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P13 US card, all positive, sections, payment without thank-you wording
{
  const prev = 980.00;
  const pays = [['2026-11-06', 'AUTOMATIC PAYMENT', 980.00], ['2026-11-18', 'STORE CREDIT TARGET', 32.10]];
  const buys = [['2026-11-02', 'TARGET 00012', 145.33], ['2026-11-09', 'CHIPOTLE 2231', 14.20], ['2026-11-21', 'DELTA AIR 0062', 412.80]];
  const nb = r2(prev - 980 - 32.10 + 145.33 + 14.20 + 412.80);
  const head = `<h1>Redline Card Services</h1><div>Statement Closing Date 11/30/2026</div><div>Billing period 11/01/2026 to 11/30/2026</div><table class="sum"><tr><td>Previous Balance</td><td class="r">$${n2(prev)}</td></tr><tr><td>New Balance</td><td class="r">$${n2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Credit Limit</td><td class="r">$6,000.00</td></tr></table>`;
  const c = [{ h: 'Trans Date', w: '14%' }, { h: 'Description', w: '66%' }, { h: 'Amount', w: '20%', r: 1 }];
  const table = `<h2>Payments and Other Credits</h2>${tbl(c, pays.map(([d, s, a]) => [`${mm(d)}/${dd(d)}`, s, n2(a)]))}<h2>Purchases and Adjustments</h2>${tbl(c, buys.map(([d, s, a]) => [`${mm(d)}/${dd(d)}`, s, n2(a)]))}`;
  const exp = [...pays.map(([d, , a]) => ({ date: d, amount: a })), ...buys.map(([d, , a]) => ({ date: d, amount: -a }))];
  add('P13-us-card-all-positive-sections', page({ head, table }), exp, { card: true });
}

// ---------- P14 CA credit card, chequing pre-authorized line, payments negative
{
  const prev = 455.10;
  const tx = [['2026-11-03', 'PAYMENT - THANK YOU / PAIEMENT - MERCI', -455.10], ['2026-11-04', 'LOBLAWS 1123 TORONTO ON', 92.44], ['2026-11-12', 'PETRO-CANADA 4410', 61.20], ['2026-11-19', 'CINEPLEX #3321', 31.50], ['2026-11-27', 'AMZN Mktp CA', 27.11]].map(([d, s, a]) => ({ d, s, a }));
  const nb = r2(prev + tx.reduce((a, t) => a + t.a, 0));
  const head = `<h1>Northern Rewards Mastercard</h1><div>Statement period Nov 1, 2026 - Nov 30, 2026</div><table class="sum"><tr><td>Previous balance</td><td class="r">$${n2(prev)}</td></tr><tr><td>New balance</td><td class="r">$${n2(nb)}</td></tr><tr><td>Minimum payment</td><td class="r">$10.00</td></tr><tr><td>Credit limit</td><td class="r">$3,000.00</td></tr></table><div>Pre-authorized payments are withdrawn from your chequing account on the payment due date.</div>`;
  add('P14-ca-card-chequing-line', page({ head, table: tbl([{ h: 'Transaction date', w: '12%' }, { h: 'Posting date', w: '12%' }, { h: 'Description', w: '56%' }, { h: 'Amount ($)', w: '20%', r: 1 }], tx.map(t => [`${mon(t.d)} ${+dd(t.d)}`, `${mon(t.d)} ${+dd(t.d) + 1}`, esc(t.s), (t.a < 0 ? '-' : '') + n2(t.a)])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { card: true });
}

// ---------- P15 UK building society (Nationwide-like): £ Out / £ In / £ Balance, interest row, year in table
{
  const open = 6240.00;
  const tx = [['2026-11-01', 'Transfer from 07-01-16 12345678', 500.00], ['2026-11-12', 'Withdrawal Branch', -250.00], ['2026-11-30', 'Interest', 18.44], ['2026-11-30', 'Transfer to FlexAccount', -1000.00]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const rows = [['', 'Balance from statement 41', '', '', n2(open)], ...tx.map((t, i) => [`${dd(t.d)} ${mon(t.d)} 2026`, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', n2(bal[i])]), ['', 'Balance carried forward', '', '', n2(close)]];
  const head = `<h1>Nationwide-ish Building Society</h1><div>Loyal Saver  Statement no: 42</div><div>1 November 2026 to 30 November 2026</div>`;
  add('P15-uk-building-society-pound-cols', page({ head, table: tbl([{ h: 'Date', w: '14%' }, { h: 'Description', w: '44%' }, { h: '£ Out', w: '14%', r: 1 }, { h: '£ In', w: '14%', r: 1 }, { h: '£ Balance', w: '14%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P16 IN credit card (Cr marks on credits, unmarked debits), dd/mm/yyyy
{
  const prev = 23450.00;
  const tx = [['2026-11-02', 'BBPS PAYMENT RECEIVED', -23450.00], ['2026-11-04', 'AMAZON PAY INDIA', 2399.00], ['2026-11-11', 'ZOMATO LTD GURGAON', 642.50], ['2026-11-16', 'IRCTC REFUND', -1205.00], ['2026-11-22', 'RELIANCE RETAIL MUMBAI', 8740.25], ['2026-11-30', 'IGST-CI@18%', 21.60]].map(([d, s, a]) => ({ d, s, a }));
  const nb = r2(prev + tx.reduce((a, t) => a + t.a, 0));
  const head = `<h1>HDFC-ish Bank Credit Card Statement</h1><div>Statement Date: 30/11/2026  Billing Period: 01/11/2026 - 30/11/2026</div><table class="sum"><tr><td>Previous Statement Dues</td><td class="r">${lakh(prev)}</td></tr><tr><td>Total Dues</td><td class="r">${lakh(nb)}</td></tr><tr><td>Minimum Amount Due</td><td class="r">${lakh(1200)}</td></tr><tr><td>Credit Limit</td><td class="r">2,00,000.00</td></tr></table><h2>Domestic Transactions</h2>`;
  add('P16-in-card-cr-marks', page({ head, table: tbl([{ h: 'Date', w: '14%' }, { h: 'Transaction Description', w: '66%' }, { h: 'Amount (in Rs.)', w: '20%', r: 1 }], tx.map(t => [`${dd(t.d)}/${mm(t.d)}/2026`, esc(t.s), lakh(t.a) + (t.a < 0 ? ' Cr' : '')])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { card: true });
}

// ---------- P17 AU loan / line with "Debit Credit Balance" and DR balances (owed shown DR)
{
  const open = -12500.00;
  const tx = [['2026-11-03', 'REDRAW TO EVERYDAY', -2000.00], ['2026-11-14', 'REPAYMENT THANK YOU', 950.00], ['2026-11-30', 'INTEREST CHARGED', -71.30]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const fb = v => `$${n2(v)} ${v < 0 ? 'DR' : 'CR'}`;
  const rows = [['01 Nov', 'OPENING BALANCE', '', '', fb(open)], ...tx.map((t, i) => [`${dd(t.d)} ${mon(t.d)}`, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', fb(bal[i])]), ['30 Nov', 'CLOSING BALANCE', '', '', fb(close)]];
  const head = `<h1>Westpac-ish</h1><div>Flexi Home Loan   BSB 032-000</div><div>Statement period 1 Nov 2026 to 30 Nov 2026</div>`;
  add('P17-au-home-loan-dr-balances', page({ head, table: tbl([{ h: 'Date', w: '10%' }, { h: 'Transaction Description', w: '48%' }, { h: 'Debit', w: '13%', r: 1 }, { h: 'Credit', w: '13%', r: 1 }, { h: 'Balance', w: '16%', r: 1 }], rows) }), tx.map(t => ({ date: t.d, amount: t.a })), { loc: true });
}

// ---------- P18 US checking, two pages, header repeated, wrapped descriptions, check numbers column
{
  const open = 10500.00; const tx = [];
  const names = ['ACH DEBIT ADP PAYROLL FEES', 'CHECK', 'DEPOSIT', 'POS PURCHASE OFFICE DEPOT 1123', 'WIRE TRANSFER OUT REF 22931 ACME SUPPLY CO LTD INV 4471', 'ACH CREDIT STRIPE TRANSFER', 'CHECK'];
  for (let i = 0; i < 34; i++) { const d = `2026-11-${String(1 + Math.floor(i * 29 / 34)).padStart(2, '0')}`; const s = names[i % names.length]; const a = s.startsWith('DEPOSIT') || s.includes('CREDIT') ? r2(300 + i * 17.13) : -r2(20 + i * 9.71); tx.push({ d, s, a, chk: s === 'CHECK' ? String(2001 + i) : '' }); }
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const head = `<h1>Prairie Business Bank</h1><div>Business Checking  ...9921</div><div>Statement Period 11/01/2026 to 11/30/2026</div><table class="sum"><tr><td>Beginning Balance</td><td class="r">${n2(open)}</td></tr><tr><td>Ending Balance</td><td class="r">${n2(close)}</td></tr></table>`;
  const c = [{ h: 'Date', w: '9%' }, { h: 'Check No.', w: '9%' }, { h: 'Description', w: '46%' }, { h: 'Debits', w: '12%', r: 1 }, { h: 'Credits', w: '12%', r: 1 }, { h: 'Balance', w: '12%', r: 1 }];
  const mk = (a, b) => tbl(c, tx.slice(a, b).map((t, j) => [`${mm(t.d)}/${dd(t.d)}`, t.chk, esc(t.s), t.a < 0 ? n2(t.a) : '', t.a > 0 ? n2(t.a) : '', n2(bal[a + j])]));
  const table = mk(0, 22) + `<div style="page-break-after:always"></div><div class="small">Page 2 of 2</div>` + mk(22, 34);
  add('P18-us-business-two-pages-checkno', page({ css: 'table.t td:nth-child(3){max-width:200pt}', head, table }), tx.map(t => ({ date: t.d, amount: t.a })));
}


// ---------- P19 US checking with pending section and daily balance summary after posted activity
{
  const open = 1320.00;
  const tx = [['2026-11-02', 'DEBIT CARD PURCHASE STARBUCKS', -5.45], ['2026-11-07', 'DIRECT DEPOSIT EMPLOYER', 1600.00], ['2026-11-12', 'ONLINE PAYMENT CITI CARD', -420.00], ['2026-11-20', 'DEBIT CARD PURCHASE SAFEWAY', -96.30]].map(([d, s, a]) => ({ d, s, a }));
  const bal = runBal(open, tx); const close = bal[bal.length - 1];
  const head = `<h1>Harbor National Bank</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><table class="sum"><tr><td>Beginning Balance</td><td class="r">$${n2(open)}</td></tr><tr><td>Ending Balance</td><td class="r">$${n2(close)}</td></tr></table><h2>Account Activity</h2>`;
  const c = [{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', w: '15%', r: 1 }, { h: 'Balance', w: '15%', r: 1 }];
  const table = tbl(c, tx.map((t, i) => [`${mm(t.d)}/${dd(t.d)}`, esc(t.s), (t.a < 0 ? '-' : '') + n2(t.a), n2(bal[i])])) +
    `<h2>Pending Transactions</h2>` + tbl([{ h: 'Date', w: '12%' }, { h: 'Description', w: '58%' }, { h: 'Amount', w: '30%', r: 1 }], [['11/30', 'DEBIT CARD PURCHASE SHELL', '-44.00']]) +
    `<h2>Daily Balance Summary</h2>` + tbl([{ h: 'Date', w: '20%' }, { h: 'Balance', w: '20%', r: 1 }, { h: 'Date', w: '20%' }, { h: 'Balance', w: '20%', r: 1 }], [[ '11/02', n2(bal[0]), '11/07', n2(bal[1])], ['11/12', n2(bal[2]), '11/20', n2(bal[3])]]);
  add('P19-us-pending-and-daily-summary', page({ head, table }), tx.map(t => ({ date: t.d, amount: t.a })));
}

// ---------- P20 UK Amex-like card: "Balance from last statement", CR credits, rewards savings line
{
  const prev = 310.00;
  const tx = [['2026-11-04', 'PAYMENT RECEIVED THANK YOU', -310.00], ['2026-11-06', 'WAITROSE 655 LONDON', 48.12], ['2026-11-14', 'BRITISH AIRWAYS', 389.00], ['2026-11-22', 'DELIVEROO', 22.35]].map(([d, s, a]) => ({ d, s, a }));
  const nb = Math.round((prev + tx.reduce((a, t) => a + t.a, 0)) * 100) / 100;
  const head = `<h1>Amex-ish Preferred Rewards Gold</h1><div>Statement date 28 November 2026</div><div>Statement period 29 October 2026 to 28 November 2026</div><table class="sum"><tr><td>Balance from last statement</td><td class="r">£${n2(prev)}</td></tr><tr><td>New balance</td><td class="r">£${n2(nb)}</td></tr><tr><td>Minimum payment</td><td class="r">£15.00</td></tr></table><div>Membership Rewards points this month: 459. Your savings with Amex Offers this year: £18.00</div>`;
  add('P20-uk-amex-like-savings-line', page({ head, table: tbl([{ h: 'Date', w: '14%' }, { h: 'Details', w: '66%' }, { h: 'Amount £', w: '20%', r: 1 }], tx.map(t => [`${dd(t.d)}.${mm(t.d)}.26`, esc(t.s), n2(t.a) + (t.a < 0 ? ' CR' : '')])) }), tx.map(t => ({ date: t.d, amount: -t.a })), { card: true });
}

fs.writeFileSync(dir + 'probes.json', JSON.stringify(probes, null, 1));
console.log(probes.length + ' probes written');
