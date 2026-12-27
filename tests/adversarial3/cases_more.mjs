// Further layouts: variants that probe dates, card signs, combined accounts and Indian headers.
import { fd, money, round2, withBalances, lines, esc, doc } from './lib.mjs';
import { us_card_yearcross as yc } from './cases_us.mjs';

const T = (d, desc, amt, extra = {}) => ({ d, desc, amt, ...extra });
const sum = a => round2(a.reduce((s, t) => s + t.amt, 0));
const firstOfDay = (txns, i) => i === 0 || txns[i - 1].d !== txns[i].d;
const lastOfDay = (txns, i) => !txns[i + 1] || txns[i + 1].d !== txns[i].d;

// Chase-card layout with the "Date of Transaction" header on one line (the two-line version finds no table).
export function us_card_yearcross_1line() {
  const c = yc();
  c.html = c.html.replace('<th>Date of<br>Transaction</th>', '<th style="white-space:nowrap">Date of Transaction</th>');
  c.notes = 'Same as us_card_yearcross but the "Date of Transaction" header is on one line: New Year crossing, FX lines, duplicate rows, fee/interest subsections, APR table.';
  return c;
}

// Card used once a month: autopay + cash-back credit + one charge (credits outnumber charges).
export function us_card_sockdrawer() {
  const prev = 15.99;
  const rows = [
    T('2026-11-04', 'AUTOPAY PAYMENT - THANK YOU', 15.99),
    T('2026-11-10', 'CASH BACK REDEMPTION STATEMENT CREDIT', 25.00),
    T('2026-11-18', 'NETFLIX.COM 866-579-7172 CA', -15.99),
  ];
  const newBal = round2(prev - sum(rows));
  const body = `<div class="page"><h1>Redwood Card</h1><div>Statement Closing Date 11/24/2026 &nbsp; Account ending in 0042</div>
<div class="box"><table style="width:55%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments</td><td class="r">-$15.99</td></tr><tr><td>Other Credits</td><td class="r">-$25.00</td></tr>
<tr><td>Purchases</td><td class="r">+$15.99</td></tr><tr><td><b>New Balance</b></td><td class="r"><b>${money(newBal, { cur: '$' })}</b></td></tr>
<tr><td>Minimum Payment Due</td><td class="r">$0.00</td></tr><tr><td>Payment Due Date</td><td class="r">12/19/2026</td></tr></table></div>
<div class="sec">Transactions</div><table><tr class="hdr"><th style="width:60pt">Trans Date</th><th style="width:60pt">Post Date</th><th>Description</th><th class="n" style="width:80pt">Amount</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'MM/DD')}</td><td>${fd(t.d, 'MM/DD')}</td><td>${esc(t.desc)}</td><td class="n">${money(-t.amt, { cur: '$' })}</td></tr>`).join('\n')}</table>
<div class="foot">Redwood Card is issued by Redwood National Bank. Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: rows, opening: prev, closing: newBal,
    notes: 'Lightly used card: payment, cash-back credit and a single charge; credits printed negative.' };
}

// Capital One-like card: two cardholders, "- $" credits, "Mon D" dates, totals per section.
export function us_card_two_holders() {
  const prev = 1412.08;
  const pay = [T('2026-11-05', 'CAPITAL PAYMENT AUTOPAY PYMT', 1412.08), T('2026-11-16', 'WALMART.COM 8009256278 AR RETURN', 33.12)];
  const a = [
    T('2026-11-02', 'WALMART.COM 8009256278 AR', -33.12),
    T('2026-11-07', 'KROGER #0341 HOUSTON TX', -88.45),
    T('2026-11-19', 'SHELL OIL 57444 HOUSTON TX', -45.00),
  ];
  const b = [
    T('2026-11-08', 'SEPHORA 0412 HOUSTON TX', -64.20),
    T('2026-11-21', 'SPOTIFY P2D3FA4B9 STOCKHOLM SWE', -11.99),
  ];
  const all = [...pay, ...a, ...b];
  const newBal = round2(prev - sum(all));
  const r = t => `<tr><td style="width:44pt">${fd(t.d, 'Mon D')}</td><td style="width:44pt">${fd(t.d, 'Mon D')}</td><td>${esc(t.desc)}</td><td class="n" style="width:80pt">${t.amt > 0 ? '- $' + money(t.amt) : '$' + money(-t.amt)}</td></tr>`;
  const head = `<tr class="hdr"><th>Trans Date</th><th>Post Date</th><th>Description</th><th class="n">Amount</th></tr>`;
  const body = `<div class="page"><h1>Bayou Card Quicksilver</h1><div>Oct 26, 2026 - Nov 25, 2026 &nbsp; | &nbsp; 31 days in Billing Cycle</div>
<div class="box"><table style="width:60%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments</td><td class="r">- $1,412.08</td></tr><tr><td>Other Credits</td><td class="r">- $33.12</td></tr>
<tr><td>Transactions</td><td class="r">+ $${money(-sum(a) - sum(b))}</td></tr><tr><td>Fees Charged</td><td class="r">+ $0.00</td></tr><tr><td>Interest Charged</td><td class="r">+ $0.00</td></tr>
<tr><td><b>New Balance</b></td><td class="r"><b>= $${money(newBal)}</b></td></tr><tr><td>Minimum Payment Due</td><td class="r">$25.00</td></tr><tr><td>Credit Limit</td><td class="r">$6,000.00</td></tr></table></div>
<div class="sec">Payments, Credits and Adjustments</div><table>${head}${pay.map(r).join('')}</table>
<div class="sec">Transactions</div><div><b>ROBERT EXAMPLE #4410: Transactions</b></div><table>${head}${a.map(r).join('')}
<tr class="tot"><td colspan="3">ROBERT EXAMPLE #4410: Total Transactions</td><td class="n">$${money(-sum(a))}</td></tr></table>
<div><b>ANNA EXAMPLE #5521: Transactions</b></div><table>${head}${b.map(r).join('')}
<tr class="tot"><td colspan="3">ANNA EXAMPLE #5521: Total Transactions</td><td class="n">$${money(-sum(b))}</td></tr></table>
<div class="sec">Fees</div><table><tr><td>Total Fees for This Period</td><td class="n">$0.00</td></tr></table>
<div class="sec">Interest Charged</div><table><tr><td>Interest Charge on Purchases</td><td class="n">$0.00</td></tr><tr><td>Total Interest for This Period</td><td class="n">$0.00</td></tr></table>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: all, opening: prev, closing: newBal,
    notes: 'Capital One-like: "- $1,412.08" credits, per-cardholder sub-tables with name-prefixed totals, "Interest Charge on Purchases $0.00" undated line.' };
}

// Combined statement: checking then savings, savings preceded by a short "Balance Summary".
export function us_combined_accounts() {
  const chkOpen = 1000.00, savOpen = 5000.00;
  const chk = [
    T('2026-11-03', 'PAYROLL ACME LOGISTICS', 2000.00),
    T('2026-11-04', 'TRANSFER TO SAVINGS ...4471', -200.00),
    T('2026-11-10', 'POS CORNER MARKET', -48.20),
    T('2026-11-18', 'ACH CITY WATER UTIL', -61.80),
    T('2026-11-25', 'CHECK 0112', -240.00),
  ];
  const sav = [T('2026-11-04', 'TRANSFER FROM CHECKING ...1234', 200.00), T('2026-11-30', 'INTEREST PAID', 0.41)];
  const c = withBalances(chkOpen, chk), s = withBalances(savOpen, sav);
  const cClose = c[c.length - 1].bal, sClose = s[s.length - 1].bal;
  const head = `<tr class="hdr"><th style="width:60pt">Date</th><th>Description</th><th class="n" style="width:70pt">Withdrawals</th><th class="n" style="width:70pt">Deposits</th><th class="n" style="width:70pt">Balance</th></tr>`;
  const row = t => `<tr><td>${fd(t.d, 'MM/DD/YYYY')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`;
  const body = `<div class="page"><h1>Hillcrest Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Member Number 00881234</div>
<div class="sec">FREE CHECKING ...1234</div>
<div class="box"><table style="width:60%"><tr><td>Beginning Balance</td><td class="r">$${money(chkOpen)}</td></tr><tr><td>Deposits</td><td class="r">$2,000.00</td></tr>
<tr><td>Withdrawals</td><td class="r">$${money(-sum(chk.filter(t => t.amt < 0)))}</td></tr><tr><td>Ending Balance</td><td class="r">$${money(cClose)}</td></tr></table></div>
<div class="sec">Transactions</div><table>${head}${c.map(row).join('\n')}</table>
<div class="sec">PRIMARY SAVINGS ...4471</div>
<div>Balance Summary</div>
<div>Beginning Balance $${money(savOpen)} &nbsp;&nbsp; Ending Balance $${money(sClose)}</div>
<table>${head}${s.map(row).join('\n')}</table>
<div class="small" style="margin-top:8pt">Dividend rate 0.10% APY. Federally insured by NCUA.</div>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: [...chk, ...sav], opening: chkOpen, closing: cClose,
    notes: 'Credit-union combined statement: checking table, then a savings table preceded by a two-line "Balance Summary". Expected output: both accounts\' rows (or a visible problem).' };
}

// HSBC-like: same-day rows directly after a dated BALANCE BROUGHT FORWARD row.
export function uk_bf_sameday() {
  const opening = 980.00;
  const raw = [
    T('2026-11-01', ['VIS TESCO STORES 2231', 'LONDON'], -36.40),
    T('2026-11-01', ['DD VODAFONE LTD'], -32.00),
    T('2026-11-04', ['CR ACME LOGISTICS LTD', 'SALARY'], 1850.00),
    T('2026-11-04', ['BP R SMITH', 'RENT NOV'], -700.00),
    T('2026-11-12', ['VIS AMAZON.CO.UK*RT5'], -19.99),
    T('2026-11-28', ['DD BRITISH GAS'], -88.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Thames &amp; Mercia Bank</h1><div>Your Statement &nbsp; 01 November to 30 November 2026</div><div>Sortcode 40-12-34 &nbsp; Account Number 81234567</div>
<table style="margin-top:8pt"><tr class="hdr"><th style="width:58pt">Date</th><th>Payment type and details</th><th class="n" style="width:66pt">Paid out</th><th class="n" style="width:66pt">Paid in</th><th class="n" style="width:72pt">Balance</th></tr>
<tr><td>01 Nov 26</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map((t, i) => `<tr><td>${i > 0 && firstOfDay(txns, i) ? fd(t.d, 'DD Mon YY') : ''}</td><td>${lines(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${lastOfDay(txns, i) ? money(t.bal) : ''}</td></tr>`).join('\n')}
<tr><td>30 Nov 26</td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>
<div class="foot">Thames &amp; Mercia Bank plc. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'HSBC-like: the first day\'s transactions follow a dated BALANCE BROUGHT FORWARD row without repeating the date.' };
}

// UK statement crossing New Year, "15 December 2025 to 14 January 2026", D Mon dates.
export function uk_yearcross() {
  const opening = 640.00;
  const raw = [
    T('2025-12-16', 'CARD PAYMENT TO ARGOS LTD', -59.99),
    T('2025-12-20', 'FASTER PAYMENT FROM ACME LOGISTICS SALARY', 1720.00),
    T('2025-12-24', 'CARD PAYMENT TO M&S SIMPLY FOOD', -84.25),
    T('2025-12-29', 'DIRECT DEBIT TO EON NEXT', -77.00),
    T('2026-01-02', 'DIRECT DEBIT TO COUNCIL TAX', -151.00),
    T('2026-01-06', 'CARD PAYMENT TO TESCO STORES', -45.10),
    T('2026-01-13', 'STANDING ORDER TO SAVINGS', -300.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Albion Bank</h1><div>Statement period 15 December 2025 to 14 January 2026 &nbsp; Sort code 09-01-28</div>
<table style="margin-top:8pt"><tr class="hdr"><th style="width:50pt">Date</th><th>Description</th><th class="n" style="width:66pt">Paid out</th><th class="n" style="width:66pt">Paid in</th><th class="n" style="width:66pt">Balance</th></tr>
<tr><td></td><td>Opening balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'D Mon')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}
<tr><td></td><td>Closing balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table><div class="foot">Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing, notes: 'UK statement crossing New Year with "D Mon" dates.' };
}

// Scotiabank-like card: REF.# column, trailing-minus credits.
export function ca_card_refnum() {
  const prev = 512.40;
  const rows = [
    T('2026-10-27', 'PAYMENT FROM - *****12*3456', 512.40, { post: '2026-10-28' }),
    T('2026-10-29', 'TIM HORTONS #0412 HALIFAX NS', -6.12, { post: '2026-10-30' }),
    T('2026-11-03', 'SOBEYS #712 HALIFAX NS', -118.43, { post: '2026-11-04' }),
    T('2026-11-03', 'SOBEYS #712 HALIFAX NS', -118.43, { post: '2026-11-04' }),
    T('2026-11-09', 'IRVING OIL 22811 DARTMOUTH NS', -61.00, { post: '2026-11-10' }),
    T('2026-11-14', 'SOBEYS #712 HALIFAX NS RETURN', 118.43, { post: '2026-11-15' }),
    T('2026-11-20', 'NETFLIX.COM 866-716-0414 ON', -18.99, { post: '2026-11-20' }),
  ];
  const newBal = round2(prev - sum(rows));
  const body = `<div class="page"><h1>Atlantic Scotian Bank Value VISA</h1><div>Statement Period Oct 26, 2026 - Nov 25, 2026 &nbsp; Statement date Nov 25, 2026</div>
<div class="box"><table style="width:55%"><tr><td>Previous balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments/credits</td><td class="r">$${money(sum(rows.filter(t => t.amt > 0)))}-</td></tr>
<tr><td>Purchases/charges</td><td class="r">$${money(-sum(rows.filter(t => t.amt < 0)))}</td></tr><tr><td><b>New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr>
<tr><td>Minimum payment</td><td class="r">$10.00</td></tr><tr><td>Payment due date</td><td class="r">Dec 18, 2026</td></tr></table></div>
<table><tr class="hdr"><th style="width:36pt">REF.#</th><th style="width:52pt">TRANS.<br>DATE</th><th style="width:52pt">POST<br>DATE</th><th>DETAILS</th><th class="n" style="width:80pt">AMOUNT($)</th></tr>
${rows.map((t, i) => `<tr><td>${String(i + 1).padStart(3, '0')}</td><td>${fd(t.d, 'Mon D')}</td><td>${fd(t.post, 'Mon D')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) + '-' : money(-t.amt)}</td></tr>`).join('\n')}</table>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'CA', kind: 'card', size: 'Letter', html: doc({ body }), txns: rows, opening: prev, closing: newBal,
    notes: 'Scotia-like card: REF.# sequence column, TRANS./POST DATE two-line headers, credits with trailing minus, duplicate Sobeys rows and a return.' };
}

// ICICI-savings-like: "(INR )" in every amount header.
export function in_inr_headers() {
  const opening = 40500.00;
  const raw = [
    T('2026-11-02', 'UPI/612300011122/Groceries/SURESH/HDFC Bank', -1250.00),
    T('2026-11-03', 'NEFT-CITIN26411999-ACME LOGISTICS PVT LTD', 72000.00),
    T('2026-11-08', 'ATM/CASH WDL/04-11-26/S1BW001234', -5000.00),
    T('2026-11-14', 'BIL/INFT/EDC1234567/TATA POWER', -2280.00),
    T('2026-11-30', 'Int.Pd:01-11-2026 to 30-11-2026', 128.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const I = v => money(v, { indian: true });
  const body = `<div class="page"><h1>Godavari Bank</h1><div>Statement of Transactions in Savings Account Number: 000401234567 for the period November 01, 2026 - November 30, 2026</div>
<table style="font-size:8pt;margin-top:6pt"><tr class="hdr"><th style="width:22pt">S No.</th><th style="width:48pt">Value Date</th><th style="width:52pt">Transaction<br>Date</th><th style="width:40pt">Cheque<br>Number</th><th>Transaction Remarks</th><th class="n" style="width:62pt">Withdrawal<br>Amount (INR )</th><th class="n" style="width:62pt">Deposit<br>Amount (INR )</th><th class="n" style="width:64pt">Balance (INR )</th></tr>
<tr><td></td><td></td><td></td><td></td><td>B/F</td><td></td><td></td><td class="n">${I(opening)}</td></tr>
${txns.map((t, i) => `<tr><td>${i + 1}</td><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>-</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? I(-t.amt) : '0.00'}</td><td class="n">${t.amt > 0 ? I(t.amt) : '0.00'}</td><td class="n">${I(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'ICICI-savings-like: "Withdrawal Amount (INR )", "Deposit Amount (INR )", "Balance (INR )" headers, 0.00 in the unused amount column, S No. column, B/F row.' };
}

// Kotak-like: "Withdrawal (Dr)" / "Deposit (Cr)" headers, balance with Cr suffix.
export function in_dr_cr_headers() {
  const opening = 18200.50;
  const raw = [
    T('2026-11-01', 'UPI/RAJ STORES/612311223344/UPI', -340.00),
    T('2026-11-05', 'NEFT ACME LOGISTICS PVT LTD SALARY', 56000.00),
    T('2026-11-06', 'IMPS-612399988877-LANDLORD-RENT', -22000.00),
    T('2026-11-19', 'PCD/1234/AMAZON PAY/BANGALORE', -1899.00),
    T('2026-11-30', 'INT.PD 01-09-2026 TO 30-11-2026', 212.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const I = v => money(v, { indian: true });
  const body = `<div class="page"><h1>Tapti Mahindra Bank</h1><div>Account Statement 01 Nov 2026 - 30 Nov 2026 &nbsp; Account No. 1234567890</div>
<div>Opening Balance ${I(opening)}(Cr)</div>
<table style="font-size:8pt;margin-top:6pt"><tr class="hdr"><th style="width:20pt">#</th><th style="width:56pt">Date</th><th>Narration</th><th style="width:76pt">Chq/Ref No</th><th class="n" style="width:66pt">Withdrawal (Dr)</th><th class="n" style="width:66pt">Deposit (Cr)</th><th class="n" style="width:74pt">Balance</th></tr>
${txns.map((t, i) => `<tr><td>${i + 1}</td><td>${fd(t.d, 'DD Mon YYYY')}</td><td>${esc(t.desc)}</td><td>UPI-612311223${i}</td><td class="n">${t.amt < 0 ? I(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? I(t.amt) : ''}</td><td class="n">${I(t.bal)}(Cr)</td></tr>`).join('\n')}</table>
<div>Closing Balance ${I(closing)}(Cr)</div><div class="foot">Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Kotak-like: "Withdrawal (Dr)" / "Deposit (Cr)" headers, balances printed "12,345.00(Cr)", row-number column.' };
}

// BMO/Scotia-like card with small unprefixed amounts and a posting-date column to the right.
export function ca_card_small_amounts() {
  const prev = 230.00;
  const rows = [
    T('2026-11-01', 'PAYMENT RECEIVED - THANK YOU', 230.00, { post: '2026-11-02' }),
    T('2026-11-03', 'TIM HORTONS #2241 OTTAWA ON', -4.20, { post: '2026-11-04' }),
    T('2026-11-05', 'OC TRANSPO PRESTO OTTAWA ON', -3.50, { post: '2026-11-06' }),
    T('2026-11-08', 'SECOND CUP 9123 OTTAWA ON', -6.12, { post: '2026-11-09' }),
    T('2026-11-12', 'IMPARK00012345 OTTAWA ON', -12.25, { post: '2026-11-13' }),
    T('2026-11-15', 'LOBLAWS #1077 OTTAWA ON', -58.43, { post: '2026-11-16' }),
    T('2026-11-19', 'APPLE.COM/BILL 866-712-7753 ON', -1.39, { post: '2026-11-19' }),
    T('2026-11-22', 'SHOPPERS DRUG MART #812 OTTAWA ON', -10.05, { post: '2026-11-23' }),
  ];
  const newBal = round2(prev - sum(rows));
  const body = `<div class="page"><h1>Rideau Bank Mastercard</h1><div>Statement period Oct. 26, 2026 - Nov. 25, 2026 &nbsp; Statement date Nov. 25, 2026</div>
<div class="box"><table style="width:55%"><tr><td>Previous balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments and credits</td><td class="r">-$230.00</td></tr>
<tr><td>Purchases and other charges</td><td class="r">$${money(-sum(rows.filter(t => t.amt < 0)))}</td></tr><tr><td><b>New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr>
<tr><td>Minimum payment due</td><td class="r">$10.00</td></tr><tr><td>Payment due date</td><td class="r">Dec. 16, 2026</td></tr></table></div>
<table><tr class="hdr"><th style="width:56pt">TRANS<br>DATE</th><th style="width:56pt">POSTING<br>DATE</th><th>DESCRIPTION</th><th class="n" style="width:80pt">AMOUNT ($)</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'Mon. D')}</td><td>${fd(t.post, 'Mon. D')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) + ' CR' : money(-t.amt)}</td></tr>`).join('\n')}</table>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'CA', kind: 'card', size: 'Letter', html: doc({ body }), txns: rows, opening: prev, closing: newBal,
    notes: 'BMO-like card: TRANS DATE / POSTING DATE, "Nov. 3" dates, unprefixed small amounts (4.20, 6.12, 12.25, 1.39, 10.05) that also look like M.D dates, CR payment.' };
}

// SBI-like with value date and small DMY-date-shaped amounts.
export function in_value_date_small() {
  const opening = 3200.00;
  const raw = [
    T('2026-11-02', 'TO TRANSFER-UPI/DR/612345000111/CHAI POINT/YESB/chaipoint@ybl/Tea', -24.05),
    T('2026-11-04', 'BY TRANSFER-UPI/CR/612345000222/RAVI K/SBIN/ravi@oksbi/Split', 15.10),
    T('2026-11-09', 'DEBIT-ATMCard AMC 412345*6789 CLASSIC', -177.00),
    T('2026-11-17', 'TO TRANSFER-UPI/DR/612345000333/METRO RAIL/ICIC/dmrc@icici/Fare', -30.12),
    T('2026-11-30', 'CREDIT INTEREST', 9.08),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Bharat National Bank</h1><div>Account Statement from 1 Nov 2026 to 30 Nov 2026 &nbsp; Account Number 00000031234567891</div>
<div>Balance as on 1 Nov 2026 : ${money(opening)}</div>
<table style="font-size:8pt;margin-top:6pt"><tr class="hdr"><th style="width:52pt">Txn Date</th><th style="width:52pt">Value<br>Date</th><th>Description</th><th style="width:70pt">Ref No./Cheque<br>No.</th><th class="n" style="width:60pt">Debit</th><th class="n" style="width:60pt">Credit</th><th class="n" style="width:66pt">Balance</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'D Mon YYYY')}</td><td>${fd(t.d, 'D Mon YYYY')}</td><td>${esc(t.desc)}</td><td></td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div>Balance as on 30 Nov 2026 : ${money(closing)}</div><div class="foot">Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'SBI-like with Value Date column and small UPI amounts that look like D.M dates (24.05, 15.10, 30.12, 9.08).' };
}

// Shared simple bank table builder for header-wording variants.
function bankTable({ bank, region, size = 'Letter', heads, order, dateStyle, opening, raw, notes, period, extraTop = '', openRow = 'Opening balance', closeRow = 'Closing balance', dateLast = false }) {
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const cell = (t, k) => k === 'date' ? fd(t.d, dateStyle) : k === 'desc' ? lines(t.desc) : k === 'out' ? (t.amt < 0 ? money(-t.amt) : '') : k === 'in' ? (t.amt > 0 ? money(t.amt) : '') : k === 'bal' ? money(t.bal) : k === 'amt' ? money(t.amt) : k === 'type' ? (t.type || '') : k === 'ref' ? (t.ref || '') : '';
  const num = k => ['out', 'in', 'bal', 'amt'].includes(k);
  const th = order.map((k, i) => `<th${num(k) ? ' class="n"' : ''}${k === 'desc' ? '' : ' style="width:' + (num(k) ? 74 : 52) + 'pt"'}>${heads[i]}</th>`).join('');
  const special = (label, v) => '<tr>' + order.map(k => `<td${num(k) ? ' class="n"' : ''}>${k === 'desc' ? label : k === 'bal' ? money(v) : ''}</td>`).join('') + '</tr>';
  const body = `<div class="page"><h1>${bank}</h1><div>${period}</div>${extraTop}
<table style="margin-top:8pt"><tr class="hdr">${th}</tr>${openRow ? special(openRow, opening) : ''}
${txns.map(t => '<tr>' + order.map(k => `<td${num(k) ? ' class="n"' : ''}>${cell(t, k)}</td>`).join('') + '</tr>').join('\n')}
${closeRow ? special(closeRow, closing) : ''}</table><div class="foot">Page 1 of 1</div></div>`;
  return { region, kind: 'bank', size, html: doc({ size, body }), txns: raw, opening, closing, notes };
}
const caRows = [
  T('2026-11-02', 'Point of sale purchase METRO 142 TORONTO', -64.20),
  T('2026-11-04', 'Payroll deposit ACME LOGISTICS', 2110.00),
  T('2026-11-09', 'Bill payment TORONTO HYDRO', -81.33),
  T('2026-11-16', 'Interac e-Transfer from K NGUYEN', 60.00),
  T('2026-11-23', 'Cheque 104', -900.00),
  T('2026-11-30', 'Service charge', -16.95),
];
export function ca_amounts_withdrawn() {
  return bankTable({ bank: 'Fundy Bank', region: 'CA', heads: ['Date', 'Transactions', 'Amounts withdrawn ($)', 'Amounts deposited ($)', 'Balance ($)'], order: ['date', 'desc', 'out', 'in', 'bal'],
    dateStyle: 'Mon D', opening: 1500.00, raw: caRows, period: 'Opening Balance on November 1, 2026 &nbsp; Statement period November 1, 2026 to November 30, 2026', openRow: 'Opening Balance', closeRow: 'Closing Balance',
    notes: 'Scotiabank-like chequing: "Amounts withdrawn ($)" / "Amounts deposited ($)" headers.' });
}
export function ca_amounts_deducted() {
  return bankTable({ bank: 'Laurentide Bank', region: 'CA', heads: ['Date', 'Description', 'Amounts deducted from your account ($)', 'Amounts added to your account ($)', 'Balance ($)'], order: ['date', 'desc', 'out', 'in', 'bal'],
    dateStyle: 'Mon D', opening: 1500.00, raw: caRows, period: 'For the period ending November 30, 2026', openRow: 'Opening balance', closeRow: 'Closing totals',
    notes: 'BMO-like chequing: "Amounts deducted from your account ($)" / "Amounts added to your account ($)" headers.' });
}
export function ca_date_after_amounts() {
  return bankTable({ bank: 'Dominion Trust', region: 'CA', heads: ['DESCRIPTION', 'CHEQUE/DEBIT', 'DEPOSIT/CREDIT', 'DATE', 'BALANCE'], order: ['desc', 'out', 'in', 'date', 'bal'],
    dateStyle: 'MON DD', opening: 1500.00, raw: caRows.map(t => ({ ...t, desc: t.desc.toUpperCase() })), period: 'STATEMENT FROM OCT 31/26 TO NOV 30/26', openRow: 'BALANCE FORWARD', closeRow: '',
    notes: 'TD-Canada-like chequing: DESCRIPTION | CHEQUE/DEBIT | DEPOSIT/CREDIT | DATE | BALANCE, date column right of the amounts, "NOV03"-style dates.' });
}
export function us_amount_before_desc() {
  const raw = [
    T('2026-11-03', 'ACH Credit Acme Logistics Payroll', 1810.33), T('2026-11-05', 'Debit Card Purchase Giant Eagle 4412', -76.40),
    T('2026-11-12', 'Web Pmt Duquesne Light', -118.20), T('2026-11-19', 'Deposit', 250.00), T('2026-11-24', 'ATM Withdrawal 5th Ave Pittsburgh', -60.00),
  ];
  return bankTable({ bank: 'Allegheny National Bank', region: 'US', heads: ['Date<br>posted', 'Amount', 'Transaction description', 'Reference<br>number', 'Balance'], order: ['date', 'amt', 'desc', 'ref', 'bal'],
    dateStyle: 'MM/DD', opening: 950.00, raw: raw.map((t, i) => ({ ...t, ref: '00000' + (41230 + i) })), period: 'For the period 11/01/2026 to 11/30/2026', openRow: '', closeRow: '',
    extraTop: '<div class="box"><table style="width:50%"><tr><td>Beginning balance</td><td class="r">950.00</td></tr><tr><td>Ending balance</td><td class="r">' + money(round2(950 + raw.reduce((a, t) => a + t.amt, 0))) + '</td></tr></table></div>',
    notes: 'PNC-like: Date posted | Amount | Transaction description | Reference number (amount column left of the description), signed amounts, plus a balance column.' });
}
export function uk_type_codes() {
  const raw = [
    T('2026-11-02', 'TESCO STORES 3171 CD 4412', -42.18, { type: 'DEB' }), T('2026-11-03', 'THAMES WATER', -38.00, { type: 'DD' }),
    T('2026-11-06', 'ACME LOGISTICS LTD SALARY', 2310.45, { type: 'BGC' }), T('2026-11-07', 'J SMITH RENT', -650.00, { type: 'FPO' }),
    T('2026-11-10', 'J DOE DINNER', 25.00, { type: 'FPI' }), T('2026-11-20', 'LLOYDS BANK HIGH ST', -40.00, { type: 'CPT' }),
    T('2026-11-30', 'ARRANGED OVERDRAFT FEE', -5.00, { type: 'CHG' }),
  ];
  return bankTable({ bank: 'Lindum Bank', region: 'UK', size: 'A4', heads: ['Date', 'Description', 'Type', 'Money In (£)', 'Money Out (£)', 'Balance (£)'], order: ['date', 'desc', 'type', 'in', 'out', 'bal'],
    dateStyle: 'DD Mon YY', opening: 410.00, raw, period: 'Classic Account &nbsp; Sort Code 30-94-57 &nbsp; 01 November 2026 to 30 November 2026', openRow: 'STATEMENT OPENING BALANCE', closeRow: 'STATEMENT CLOSING BALANCE',
    notes: 'Lloyds-like: Type column (DEB, DD, BGC, FPO, FPI, CPT, CHG), Money In before Money Out, "STATEMENT OPENING/CLOSING BALANCE" rows.' });
}
