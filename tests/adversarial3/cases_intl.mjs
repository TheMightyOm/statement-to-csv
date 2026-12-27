// UK, Canadian, Australian and Indian layouts (fictitious banks and people).
import { fd, money, round2, withBalances, lines, esc, doc } from './lib.mjs';

const T = (d, desc, amt, extra = {}) => ({ d, desc, amt, ...extra });
const sum = a => round2(a.reduce((s, t) => s + t.amt, 0));
const firstOfDay = (txns, i) => i === 0 || txns[i - 1].d !== txns[i].d;
const lastOfDay = (txns, i) => !txns[i + 1] || txns[i + 1].d !== txns[i].d;

// ---------------------------------------------------------------- UK 1: Barclays-like, date once per day, c/f b/f rows, 2 pages
export function uk_moneyout_moneyin() {
  const opening = 1234.56;
  const raw = [
    T('2026-11-02', ['Card Payment to Tesco Stores 3171', 'On 01 Nov'], -42.18),
    T('2026-11-02', ['Card Payment to Costa Coffee', 'On 01 Nov'], -3.95),
    T('2026-11-03', ['Direct Debit to Thames Water', 'Ref: 8812345601'], -38.00),
    T('2026-11-03', ['Direct Debit to Council Tax Lewisham', 'Ref: 40012233'], -146.00),
    T('2026-11-05', ['Bill Payment to J Smith', 'Ref: Rent November'], -650.00),
    T('2026-11-06', ['Card Payment to TFL Travel Charge', 'On 05 Nov'], -7.40),
    T('2026-11-06', ['Card Payment to TFL Travel Charge', 'On 05 Nov'], -7.40),
    T('2026-11-10', ['Received From Acme Logistics Ltd', 'Ref: Salary Nov'], 2310.45),
    T('2026-11-11', ['Card Payment to Sainsburys S/Mkt', 'On 10 Nov'], -61.27),
    T('2026-11-13', ['Standing Order to Savings Acct', 'Ref: Rainy Day'], -200.00),
    T('2026-11-17', ['Card Payment to Amazon.co.uk', 'On 15 Nov'], -24.99),
    T('2026-11-18', ['Refund From Amazon.co.uk', 'On 17 Nov'], 24.99),
    T('2026-11-20', ['Cash Machine Withdrawal', 'Barclays Lewisham On 20 Nov'], -40.00),
    T('2026-11-24', ['Direct Debit to Octopus Energy', 'Ref: A-1B2C3D4E'], -96.00),
    T('2026-11-26', ['Card Payment to Pret A Manger', 'On 25 Nov'], -6.85),
    T('2026-11-27', ['Card Payment to Netflix.com', 'On 26 Nov'], -10.99),
    T('2026-11-30', ['Interest Paid'], 0.31),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const head = `<tr class="hdr"><th style="width:44pt">Date</th><th>Description</th><th class="n" style="width:66pt">Money out £</th><th class="n" style="width:66pt">Money in £</th><th class="n" style="width:66pt">Balance £</th></tr>`;
  const row = (t, i, arr) => `<tr><td>${firstOfDay(arr, i) ? fd(t.d, 'D Mon') : ''}</td><td>${lines(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${lastOfDay(arr, i) ? money(t.bal) : ''}</td></tr>`;
  const split = 9; const p1 = txns.slice(0, split), p2 = txns.slice(split);
  const cf = p1[p1.length - 1].bal;
  const dep = sum(raw.filter(t => t.amt > 0)), wd = -sum(raw.filter(t => t.amt < 0));
  const foot = n => `<div class="foot">Northgate Bank UK PLC. Authorised by the Prudential Regulation Authority and regulated by the Financial Conduct Authority and the Prudential Regulation Authority (Financial Services Register No. 975321). Registered in England. Registered No. 9740322. Registered Office: 8 Lantern Row, London E14 9QQ. &nbsp; Page ${n} of 2</div>`;
  const body = `<div class="page"><h1>Northgate</h1><div>Mr R Example &nbsp; Current Account &nbsp; Sort Code 20-45-67 &nbsp; Account No 43218765</div>
<div>Your statement for 1 Nov - 30 Nov 2026</div>
<div class="box"><table style="width:50%"><tr><td>Start balance</td><td class="r">£${money(opening)}</td></tr><tr><td>Money in</td><td class="r">£${money(dep)}</td></tr>
<tr><td>Money out</td><td class="r">£${money(wd)}</td></tr><tr><td><b>End balance</b></td><td class="r"><b>£${money(closing)}</b></td></tr></table></div>
<div class="sec">Your transactions</div><table>${head}<tr><td>1 Nov</td><td>Start balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${p1.map((t, i) => row(t, i, p1)).join('\n')}
<tr><td></td><td>Balance carried forward</td><td></td><td></td><td class="n">${money(cf)}</td></tr></table>${foot(1)}</div>
<div class="page"><div>Mr R Example &nbsp; Sort Code 20-45-67 &nbsp; Account No 43218765 &nbsp; 1 Nov - 30 Nov 2026</div>
<table>${head}<tr><td></td><td>Balance brought forward</td><td></td><td></td><td class="n">${money(cf)}</td></tr>
${p2.map((t, i) => row(t, i, p2)).join('\n')}
<tr><td>30 Nov</td><td>End balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>
<div class="small">Anything wrong? If you've spotted any incorrect or unusual transactions, call us on 0345 555 0123 (Lines open 24/7).</div>${foot(2)}</div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Barclays-like: date only on first row of the day, balance only at end of day, 2-line descriptions with "On 01 Nov", c/f and b/f rows across pages, duplicate TFL rows, refund.' };
}

// ---------------------------------------------------------------- UK 2: HSBC-like overdraft with D suffix and payment-type codes
export function uk_paidout_overdrawn() {
  const opening = 412.50;
  const raw = [
    T('2026-11-03', ['VIS TESCO STORES 2231', 'LONDON'], -36.40),
    T('2026-11-03', [')))  PRET A MANGER', 'LONDON'], -5.25),
    T('2026-11-04', ['DD VODAFONE LTD'], -32.00),
    T('2026-11-06', ['BP R SMITH', 'RENT NOV'], -700.00),
    T('2026-11-06', ['DD LB LEWISHAM CTAX'], -146.00),
    T('2026-11-10', ['ATM CASH NOTEMAC', 'NOV10 CATFORD'], -50.00),
    T('2026-11-12', ['VIS AMAZON.CO.UK*RT5', 'AMAZON.CO.UK'], -19.99),
    T('2026-11-14', ['DR OVERDRAFT ARRANGEMENT FEE'], -8.00),
    T('2026-11-20', ['CR ACME LOGISTICS LTD', 'SALARY'], 1850.00),
    T('2026-11-21', ['SO ROBERT EXAMPLE', 'SAVINGS'], -300.00),
    T('2026-11-24', ['VIS SAINSBURYS S/MKTS', 'LONDON'], -44.12),
    T('2026-11-27', ['DD BRITISH GAS'], -88.00),
    T('2026-11-28', ['BP J DOE', 'GIFT'], -1000.00),
    T('2026-11-30', ['DR INTEREST TO 29NOV'], -2.14),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const bal = v => money(Math.abs(v)) + (v < 0 ? ' D' : '');
  const body = `<div class="page"><h1>Thames &amp; Mercia Bank</h1><div>Your Statement &nbsp; 01 November to 30 November 2026 &nbsp; Account Name ROBERT EXAMPLE</div>
<div>Sortcode 40-12-34 &nbsp; Account Number 81234567 &nbsp; Sheet Number 112</div>
<div class="box"><table style="width:50%"><tr><td>Opening Balance</td><td class="r">${bal(opening)}</td></tr><tr><td>Payments In</td><td class="r">${money(sum(raw.filter(t => t.amt > 0)))}</td></tr>
<tr><td>Payments Out</td><td class="r">${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr><tr><td>Closing Balance</td><td class="r">${bal(closing)}</td></tr>
<tr><td>Arranged Overdraft Limit</td><td class="r">1,500.00</td></tr></table></div>
<div class="sec">Your Bank Account details</div>
<table><tr class="hdr"><th style="width:58pt">Date</th><th>Payment type and details</th><th class="n" style="width:66pt">Paid out</th><th class="n" style="width:66pt">Paid in</th><th class="n" style="width:72pt">Balance</th></tr>
<tr><td>01 Nov 26</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="n">${bal(opening)}</td></tr>
${txns.map((t, i) => `<tr><td>${firstOfDay(txns, i) ? fd(t.d, 'DD Mon YY') : ''}</td><td>${lines(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${lastOfDay(txns, i) ? bal(t.bal) : ''}</td></tr>`).join('\n')}
<tr><td>30 Nov 26</td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="n">${bal(closing)}</td></tr></table>
<div class="small">Overdraft interest: the debit interest rate on your arranged overdraft is 39.9% EAR (variable). D = Overdrawn balance.</div>
<div class="foot">Thames &amp; Mercia Bank plc. Registered in England No 14259. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'HSBC-like: "Payment type and details" header (no role), DD/VIS/BP/CR/SO/))) codes, date once per day "03 Nov 26", end-of-day balance only, goes overdrawn with "D" suffix, closing D.' };
}

// ---------------------------------------------------------------- UK 3: credit card with CR-marked credits and FX line
export function uk_card_cr() {
  const prev = 1045.20;
  const rows = [
    T('2026-10-21', 'Payment received - thank you', 1045.20),
    T('2026-10-23', 'TESCO STORES 3171 LONDON', -54.12),
    T('2026-10-25', 'TFL TRAVEL CH TFL.GOV.UK/CP', -7.40),
    T('2026-10-28', ['AMAZON.COM SEATTLE', 'USD 25.99 at 1.2852'], -20.22),
    T('2026-10-28', 'Non-sterling transaction fee', -0.56),
    T('2026-11-02', 'AMAZON.CO.UK REFUND', 19.99),
    T('2026-11-05', 'PRET A MANGER LONDON', -6.85),
    T('2026-11-05', 'PRET A MANGER LONDON', -6.85),
    T('2026-11-11', 'EASYJET LUTON', -132.98),
    T('2026-11-15', 'SAINSBURYS 0234 LONDON', -41.77),
  ];
  const newBal = round2(prev - sum(rows));
  const body = `<div class="page"><h1>Northgate Card</h1><div>Statement date 18 November 2026 &nbsp; Account number ending 4471</div>
<div>This statement covers 19 October 2026 to 18 November 2026</div>
<div class="box"><table style="width:55%"><tr><td>Previous balance</td><td class="r">£${money(prev)}</td></tr><tr><td>Payments and credits</td><td class="r">£${money(1045.20 + 19.99)}</td></tr>
<tr><td>New spending</td><td class="r">£${money(-sum(rows.filter(t => t.amt < 0)))}</td></tr><tr><td>Interest</td><td class="r">£0.00</td></tr>
<tr><td><b>New balance</b></td><td class="r"><b>£${money(newBal)}</b></td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Credit limit</td><td class="r">£4,000.00</td></tr></table></div>
<div class="sec">Your transactions</div><table><tr class="hdr"><th style="width:50pt">Date</th><th>Transaction details</th><th class="n" style="width:80pt">Amount (£)</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'DD Mon')}</td><td>${lines(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) + ' CR' : money(-t.amt)}</td></tr>`).join('\n')}</table>
<div class="foot">Northgate Card is a trading name of Northgate Bank UK PLC. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'card', size: 'A4', html: doc({ size: 'A4', body }), txns: rows, opening: prev, closing: newBal,
    notes: 'UK card: only credits marked CR, FX detail line with decimals, non-sterling fee, duplicate Pret rows, statement crossing months.' };
}

// ---------------------------------------------------------------- UK 4: fintech style, (GBP) headers, Unicode minus, pots
export function uk_fintech() {
  const opening = 523.10;
  const raw = [
    T('2026-11-01', 'Transfer to pot Holiday', -100.00),
    T('2026-11-03', ['UBER* EATS Amsterdam NLD', 'Amount: EUR -18.40. Conversion rate: 1.1573.'], -15.90),
    T('2026-11-04', 'Active card check', 0.00, { optional: true }),
    T('2026-11-07', 'Lidl GB London', -23.66, { uminus: true }),
    T('2026-11-14', 'Acme Logistics Ltd SALARY', 2140.00),
    T('2026-11-14', 'Transfer from pot Holiday', 40.00),
    T('2026-11-15', 'Bills pot Octopus Energy', -96.00),
    T('2026-11-19', 'Deliveroo London', -21.45),
    T('2026-11-19', 'Deliveroo London', -21.45),
    T('2026-11-22', 'J Smith Rent', -725.00),
    T('2026-11-28', 'Amazon refund', 12.49),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const m = (v, u) => u && v < 0 ? '\u2212' + money(-v) : money(v);
  const body = `<div class="page"><h1>Pebble</h1><div>Personal Account statement &nbsp; 01/11/2026 - 30/11/2026</div>
<div class="small">Robert Example &nbsp; Sort code: 04-00-04 &nbsp; Account number: 12345678</div>
<div class="box"><table style="width:50%"><tr><td>Opening balance</td><td class="r">£${money(opening)}</td></tr><tr><td>Total outgoings</td><td class="r">\u2212£${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Total deposits</td><td class="r">£${money(sum(raw.filter(t => t.amt > 0)))}</td></tr><tr><td>Closing balance</td><td class="r">£${money(closing)}</td></tr></table></div>
<table><tr class="hdr"><th style="width:66pt">Date</th><th>Description</th><th class="n" style="width:80pt">(GBP) Amount</th><th class="n" style="width:80pt">(GBP) Balance</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>${lines(t.desc)}</td><td class="n">${m(t.amt, t.uminus)}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Pebble Bank Ltd is authorised by the Prudential Regulation Authority. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Fintech style: (GBP) headers, signed amounts, a Unicode minus, FX description line containing "EUR -18.40.", £0.00 card check, pots, duplicates.' };
}

// ---------------------------------------------------------------- UK 5: building society, £Out/£In headers, horizontal summary, odd opening label
export function uk_building_society() {
  const opening = 2875.40;
  const raw = [
    T('2026-11-02', 'Contactless Payment WAITROSE 412', -18.20),
    T('2026-11-04', 'Direct Debit Bristol Water', -31.50),
    T('2026-11-09', 'Bank credit ACME LOGISTICS', 1980.00),
    T('2026-11-09', 'Visa purchase JOHN LEWIS', -149.00),
    T('2026-11-16', 'Transfer to 07-04-36 98765432', -500.00),
    T('2026-11-23', 'Visa purchase JOHN LEWIS refund', 149.00),
    T('2026-11-25', 'Direct Debit Bristol City Council', -158.00),
    T('2026-11-30', 'Interest', 0.84),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const out = -sum(raw.filter(t => t.amt < 0)), inn = sum(raw.filter(t => t.amt > 0));
  const body = `<div class="page"><h1>Kingsway Building Society</h1><div>FlexAccount &nbsp; Statement no: 42 &nbsp; 1 November 2026 to 30 November 2026</div>
<div class="small">Mr Robert Example &nbsp; Sort code 07-04-36 &nbsp; Account no 1234 5678</div>
<table style="width:80%;margin:8pt 0"><tr><td>Start balance</td><td>Total paid out</td><td>Total paid in</td><td>End balance</td></tr>
<tr><td>£${money(opening)}</td><td>£${money(out)}</td><td>£${money(inn)}</td><td>£${money(closing)}</td></tr></table>
<table><tr class="hdr"><th style="width:70pt">Date</th><th>Description</th><th class="n" style="width:66pt">£Out</th><th class="n" style="width:66pt">£In</th><th class="n" style="width:72pt">£Balance</th></tr>
<tr><td></td><td>Balance from statement 41 dated 31/10/2026</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map((t, i) => `<tr><td>${firstOfDay(txns, i) ? fd(t.d, 'DD Mon YYYY') : ''}</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Kingsway Building Society is authorised by the Prudential Regulation Authority. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Nationwide-like: £Out/£In/£Balance headers, horizontal summary, first row "Balance from statement 41 dated 31/10/2026", purchase + refund same amount.' };
}

// ---------------------------------------------------------------- UK 6: Santander-like, Money in BEFORE Money out, ordinal dates
export function uk_in_before_out() {
  const opening = 905.00;
  const raw = [
    T('2026-11-01', 'CARD PAYMENT TO ASDA STORES,48.62 GBP, RATE 1.00/GBP ON 30-10-2026', -48.62),
    T('2026-11-03', 'DIRECT DEBIT PAYMENT TO SKY DIGITAL REF 6102345678', -54.00),
    T('2026-11-07', 'BANK GIRO CREDIT REF ACME LOGISTICS, SALARY', 2050.00),
    T('2026-11-08', 'FASTER PAYMENTS RECEIPT REF.DINNER FROM J DOE', 35.00),
    T('2026-11-12', 'STANDING ORDER VIA FASTER PAYMENT TO R EXAMPLE REFERENCE SAVINGS', -400.00),
    T('2026-11-21', 'CARD PAYMENT TO AMAZON.CO.UK,15.99 GBP, RATE 1.00/GBP ON 19-11-2026', -15.99),
    T('2026-11-28', 'CASH WITHDRAWAL AT SANTANDER ATM HIGH STREET, ON 28-11-2026', -60.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Albion Bank</h1><div>Everyday Current Account &nbsp; Sort Code 09-01-28 &nbsp; Account Number 22113344</div>
<div>Your account summary for 1st Nov 2026 to 30th Nov 2026</div>
<div class="box"><table style="width:50%"><tr><td>Balance brought forward from 31st Oct Statement</td><td class="r">£${money(opening)}</td></tr><tr><td>Total money in:</td><td class="r">£${money(sum(raw.filter(t => t.amt > 0)))}</td></tr>
<tr><td>Total money out:</td><td class="r">£${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr><tr><td>Your balance at close of business 30th Nov 2026</td><td class="r">£${money(closing)}</td></tr></table></div>
<table><tr class="hdr"><th style="width:46pt">Date</th><th>Description</th><th class="n" style="width:62pt">Money in</th><th class="n" style="width:62pt">Money out</th><th class="n" style="width:66pt">Balance</th></tr>
<tr><td>1st Nov</td><td>Balance brought forward</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'Dth Mon')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}
<tr><td>30th Nov</td><td>Balance carried forward</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>
<div class="foot">Albion Bank UK plc. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Santander-like: Money in column before Money out, ordinal dates "3rd Nov", descriptions containing "48.62 GBP" and DD-MM-YYYY dates, "Total money in:" summary.' };
}

// ---------------------------------------------------------------- CA 1: RBC-like, "Cheques & Debits ($)"
export function ca_cheques_debits() {
  const opening = 1820.44;
  const raw = [
    T('2026-11-02', ['Interac purchase - 4412 TIM HORTONS #22'], -4.85),
    T('2026-11-02', ['e-Transfer sent J SMITH', 'CA6Ab2Kd'], -120.00),
    T('2026-11-04', ['Payroll Deposit ACME LOGISTICS'], 2410.00),
    T('2026-11-06', ['Cheque - 012'], -950.00),
    T('2026-11-10', ['Online Banking payment - 5521 HYDRO ONE'], -142.30),
    T('2026-11-13', ['Interac purchase - 1180 LOBLAWS #1077'], -96.71),
    T('2026-11-13', ['Interac purchase - 1180 LOBLAWS #1077'], -96.71),
    T('2026-11-18', ['Misc Payment GOODLIFE CLUBS'], -54.99),
    T('2026-11-21', ['e-Transfer received K NGUYEN', 'CA9Zx7Qw'], 60.00),
    T('2026-11-27', ['Insurance DESJARDINS GENERAL'], -488.65),
    T('2026-11-30', ['Monthly fee'], -16.95),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Maple Leaf Bank</h1><div>Your Day to Day Banking statement &nbsp; From October 31, 2026 to November 30, 2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; 12 BAY ST TORONTO ON M5J 2N8 &nbsp; Your account number: 01234-5678901</div>
<div class="box"><table style="width:60%"><tr><td>Your opening balance on October 31, 2026</td><td class="r">$${money(opening)}</td></tr>
<tr><td>Total deposits into your account</td><td class="r">+ ${money(sum(raw.filter(t => t.amt > 0)))}</td></tr>
<tr><td>Total cheques and debits from your account</td><td class="r">- ${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Your closing balance on November 30, 2026</td><td class="r">= $${money(closing)}</td></tr></table></div>
<div class="sec">Details of your account activity</div>
<table><tr class="hdr"><th style="width:44pt">Date</th><th>Description</th><th class="n" style="width:74pt">Cheques &amp; Debits ($)</th><th class="n" style="width:74pt">Deposits &amp; Credits ($)</th><th class="n" style="width:66pt">Balance ($)</th></tr>
<tr><td>31 Oct</td><td>Opening Balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map((t, i) => `<tr><td>${firstOfDay(txns, i) ? fd(t.d, 'DD Mon') : ''}</td><td>${lines(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${lastOfDay(txns, i) ? money(t.bal) : ''}</td></tr>`).join('\n')}
<tr><td>30 Nov</td><td>Closing Balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>
<div class="foot">Maple Leaf Bank. Registered trademarks of Maple Leaf Bank. 1 of 1</div></div>`;
  return { region: 'CA', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing,
    notes: 'RBC-like: "Cheques & Debits ($)" and "Deposits & Credits ($)" headers, date once per day, end-of-day balance, duplicate Loblaws rows, two-line e-Transfer rows.' };
}

// ---------------------------------------------------------------- CA 2: TD-like card, two-line headers, previous/new balance inside table
export function ca_card_td() {
  const prev = 845.12;
  const rows = [
    T('2026-10-24', ['TIM HORTONS #2241 TORONTO ON'], -3.47, { post: '2026-10-25' }),
    T('2026-10-27', ['PAYMENT - THANK YOU / PAIEMENT - MERCI'], 845.12, { post: '2026-10-27' }),
    T('2026-10-29', ['AMAZON.COM*RT56KD1 AMZN.COM/BI WA', 'FOREIGN CURRENCY 32.99 USD', '@ EXCHANGE RATE 1.40527'], -46.36, { post: '2026-10-31' }),
    T('2026-11-02', ['PRESTO FARE/F4KD12 TORONTO ON'], -3.35, { post: '2026-11-03' }),
    T('2026-11-02', ['PRESTO FARE/F4KD12 TORONTO ON'], -3.35, { post: '2026-11-03' }),
    T('2026-11-09', ['COSTCO WHOLESALE W535 TORONTO ON'], -187.64, { post: '2026-11-10' }),
    T('2026-11-14', ['FOREIGN TRANSACTION FEE'], -1.16, { post: '2026-11-14' }),
    T('2026-11-18', ['WAYFAIR*WF12345 800-501-0000 ON', 'RETURN'], 64.10, { post: '2026-11-19' }),
    T('2026-11-20', ['SHOPPERS DRUG MART #0812 TORONTO ON'], -31.87, { post: '2026-11-21' }),
  ];
  const newBal = round2(prev - sum(rows));
  const body = `<div class="page"><h1>Borealis Bank Visa Infinite</h1>
<div>STATEMENT DATE: November 22, 2026 &nbsp;&nbsp; STATEMENT PERIOD: October 23, 2026 to November 22, 2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; Account number 4520 XXXX XXXX 1234</div>
<table style="margin-top:8pt"><tr class="hdr"><th style="width:58pt">TRANSACTION<br>DATE</th><th style="width:58pt">POSTING<br>DATE</th><th>ACTIVITY DESCRIPTION</th><th class="n" style="width:80pt">AMOUNT($)</th></tr>
<tr><td></td><td></td><td>PREVIOUS STATEMENT BALANCE</td><td class="n">$${money(prev)}</td></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'MON DD')}</td><td>${fd(t.post, 'MON DD')}</td><td>${lines(t.desc)}</td><td class="n">${money(-t.amt, { cur: '$', neg: 'minus' })}</td></tr>`).join('\n')}
<tr><td></td><td></td><td><b>NEW BALANCE</b></td><td class="n"><b>$${money(newBal)}</b></td></tr></table>
<div class="box" style="margin-top:12pt"><table style="width:60%"><tr><td>Previous Statement Balance</td><td class="r">$${money(prev)}</td></tr>
<tr><td>Payments &amp; Credits</td><td class="r">-$${money(845.12 + 64.10)}</td></tr><tr><td>Purchases &amp; Debits</td><td class="r">$${money(-sum(rows.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Interest</td><td class="r">$0.00</td></tr><tr><td><b>New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr>
<tr><td>Credit Limit</td><td class="r">$10,000.00</td></tr><tr><td>Minimum Payment</td><td class="r">$10.00</td></tr><tr><td>Payment Due Date</td><td class="r">December 13, 2026</td></tr></table></div>
<div class="foot">Page 1 of 1</div></div>`;
  return { region: 'CA', kind: 'card', size: 'Letter', html: doc({ body }), txns: rows, opening: prev, closing: newBal,
    notes: 'TD-like card: TRANSACTION/POSTING DATE two-line headers, "ACTIVITY DESCRIPTION" header, PREVIOUS STATEMENT BALANCE and NEW BALANCE as rows inside the table with amounts, FX lines, duplicate PRESTO rows, return.' };
}

// ---------------------------------------------------------------- CA 3: CIBC-like, Withdrawals ($)/Deposits ($), NSF + reversal, 2 pages
export function ca_withdrawals_deposits() {
  const opening = 1020.00;
  const raw = [
    T('2026-11-02', 'E-TRANSFER 105338921477 Jane Doe', 150.00),
    T('2026-11-03', 'POINT OF SALE - INTERAC RETAIL PURCHASE 000001234567 METRO #142', -64.20),
    T('2026-11-05', 'PREAUTHORIZED DEBIT ROGERS WIRELESS', -95.00),
    T('2026-11-05', 'PREAUTHORIZED DEBIT ROGERS WIRELESS', -95.00),
    T('2026-11-06', 'NSF FEE', -45.00),
    T('2026-11-09', 'FEE REVERSAL NSF FEE', 45.00),
    T('2026-11-12', 'PAY ACME LOGISTICS CANADA', 1765.55),
    T('2026-11-13', 'INTERNET BILL PAY 000000123456 TORONTO HYDRO', -81.33),
    T('2026-11-16', 'ABM WITHDRAWAL 2B2C KING & BAY', -100.00),
    T('2026-11-19', 'POINT OF SALE - INTERAC RETAIL PURCHASE 000009876543 SHELL C12345', -58.41),
    T('2026-11-23', 'INTERNET TRANSFER 000000654321', -500.00),
    T('2026-11-26', 'PAY ACME LOGISTICS CANADA', 1765.55),
    T('2026-11-27', 'CHEQUE 104', -1200.00),
    T('2026-11-30', 'SERVICE CHARGE MONTHLY FEE', -15.95),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const head = `<tr class="hdr"><th style="width:44pt">Date</th><th>Description</th><th class="n" style="width:74pt">Withdrawals ($)</th><th class="n" style="width:74pt">Deposits ($)</th><th class="n" style="width:70pt">Balance ($)</th></tr>`;
  const row = (t, i, arr) => `<tr><td>${firstOfDay(arr, i) ? fd(t.d, 'Mon D') : ''}</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`;
  const p1 = txns.slice(0, 8), p2 = txns.slice(8);
  const body = `<div class="page"><h1>Grandview Bank</h1><div>Account Statement &nbsp; For Nov 1 to Nov 30, 2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; Branch transit number 00412 &nbsp; Account number 81-23456</div>
<div class="box"><table style="width:50%"><tr><td>Opening balance on Nov 1, 2026</td><td class="r">$${money(opening)}</td></tr><tr><td>Withdrawals</td><td class="r">- ${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Deposits</td><td class="r">+ ${money(sum(raw.filter(t => t.amt > 0)))}</td></tr><tr><td>Closing balance on Nov 30, 2026</td><td class="r">= $${money(closing)}</td></tr></table></div>
<div class="sec">Transaction details</div><table>${head}<tr><td>Nov 1</td><td>Opening balance</td><td></td><td></td><td class="n">$${money(opening)}</td></tr>${p1.map((t, i) => row(t, i, p1)).join('\n')}</table>
<div class="foot">Page 1 of 2</div></div>
<div class="page"><div class="small">ROBERT EXAMPLE &nbsp; For Nov 1 to Nov 30, 2026 &nbsp; Account number 81-23456</div>
<div class="sec">Transaction details (continued)</div><table>${head}${p2.map((t, i) => row(t, i, p2)).join('\n')}
<tr><td>Nov 30</td><td>Closing balance</td><td></td><td></td><td class="n">$${money(closing)}</td></tr></table>
<div class="foot">Page 2 of 2 &nbsp; Grandview Bank is a member of the Canada Deposit Insurance Corporation.</div></div>`;
  return { region: 'CA', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing,
    notes: 'CIBC-like: "Mon D" dates once per day, NSF fee and reversal, duplicate Rogers rows, 2 pages with repeated header, dated opening/closing rows with $ balances.' };
}

// ---------------------------------------------------------------- AU 1: CBA-like, CR balances, dated opening/closing rows, value-date lines
export function au_cr_balances() {
  const opening = 1234.56;
  const raw = [
    T('2026-11-02', ['Woolworths 3021 Sydney NS AUS', 'Card xx1234 Value Date: 30/10/2026'], -84.30),
    T('2026-11-03', ['Transfer To R Example NetBank', 'Rent Nov'], -620.00),
    T('2026-11-05', ['Salary Acme Logistics Pty', '00123456'], 2650.00),
    T('2026-11-08', ['Opal Transport Chatswood AU', 'Card xx1234 Value Date: 06/11/2026'], -15.20),
    T('2026-11-08', ['Opal Transport Chatswood AU', 'Card xx1234 Value Date: 06/11/2026'], -15.20),
    T('2026-11-12', ['Direct Debit 123456 ORIGIN ENERGY'], -188.45),
    T('2026-11-17', ['Coles 0742 Sydney NS AUS', 'Card xx1234 Value Date: 15/11/2026'], -102.77),
    T('2026-11-20', ['Fast Transfer From J Citizen', 'dinner'], 45.00),
    T('2026-11-28', ['Account Fee'], -4.00),
    T('2026-11-30', ['Credit Interest'], 0.62),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const b = v => '$' + money(Math.abs(v)) + (v >= 0 ? ' CR' : ' DR');
  const deb = -sum(raw.filter(t => t.amt < 0)), cred = sum(raw.filter(t => t.amt > 0));
  const body = `<div class="page"><h1>Coral Coast Bank</h1><div>Smart Access &nbsp; Statement 38 (Page 1 of 1) &nbsp; Account Number 06 2140 10234567</div>
<div>Statement Period 1 Nov 2026 - 30 Nov 2026 &nbsp; BSB 062-140</div>
<table style="width:85%;margin:8pt 0"><tr><td>Opening balance</td><td>- Total debits</td><td>+ Total credits</td><td>= Closing balance</td></tr>
<tr><td>${b(opening)}</td><td>$${money(deb)}</td><td>$${money(cred)}</td><td>${b(closing)}</td></tr></table>
<table><tr class="hdr"><th style="width:50pt">Date</th><th>Transaction</th><th class="n" style="width:66pt">Debit</th><th class="n" style="width:66pt">Credit</th><th class="n" style="width:80pt">Balance</th></tr>
<tr><td>01 Nov 2026</td><td>OPENING BALANCE</td><td></td><td></td><td class="n">${b(opening)}</td></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'DD Mon')}</td><td>${lines(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${b(t.bal)}</td></tr>`).join('\n')}
<tr><td>30 Nov 2026</td><td>CLOSING BALANCE</td><td></td><td></td><td class="n">${b(closing)}</td></tr></table>
<div class="foot">Coral Coast Bank of Australia ABN 48 123 123 999 AFSL 234945</div></div>`;
  return { region: 'AU', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'CBA-like: "$1,234.56 CR" balances, dated OPENING/CLOSING BALANCE rows, horizontal summary with "- Total debits + Total credits =", value-date lines with DD/MM/YYYY, duplicate Opal rows.' };
}

// ---------------------------------------------------------------- AU 2: ANZ-like card, "Amount ($A)", processed/transaction dates
export function au_card_amount_a() {
  const open = 760.25;
  const rows = [
    T('2026-11-02', 'PAYMENT THANKYOU 412345', 760.25, { post: '2026-11-03', cr: true }),
    T('2026-11-04', 'COLES 0742 SYDNEY', -66.18, { post: '2026-11-05' }),
    T('2026-11-06', 'UBER *TRIP SYDNEY', -18.90, { post: '2026-11-07' }),
    T('2026-11-11', 'QANTAS AIRWAYS MASCOT', -412.00, { post: '2026-11-12' }),
    T('2026-11-15', 'QANTAS AIRWAYS MASCOT REFUND', 412.00, { post: '2026-11-17', cr: true }),
    T('2026-11-19', 'BUNNINGS 482000 ALEXANDRIA', -39.95, { post: '2026-11-20' }),
    T('2026-11-24', 'AMAZON AU SYDNEY SOUTH', -27.49, { post: '2026-11-25' }),
  ];
  const close = round2(open - sum(rows));
  const body = `<div class="page"><h1>Wattle Bank Low Rate Visa</h1><div>Statement Period 27/10/2026 - 26/11/2026 &nbsp; Account Number 4564 XXXX XXXX 2290</div>
<div class="box"><table style="width:55%"><tr><td>Opening Balance</td><td class="r">$${money(open)}</td></tr><tr><td>New Transactions</td><td class="r">$${money(-sum(rows.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Payments &amp; Refunds</td><td class="r">$${money(sum(rows.filter(t => t.amt > 0)))}</td></tr><tr><td><b>Closing Balance</b></td><td class="r"><b>$${money(close)}</b></td></tr></table></div>
<table><tr class="hdr"><th style="width:52pt">Date<br>Processed</th><th style="width:56pt">Date of<br>Transaction</th><th style="width:40pt">Card<br>Used</th><th>Transaction Details</th><th class="n" style="width:80pt">Amount ($A)</th></tr>
${rows.map(t => `<tr><td>${fd(t.post, 'DD/MM/YYYY')}</td><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>2290</td><td>${esc(t.desc)}</td><td class="n">$${money(Math.abs(t.amt))}${t.cr ? ' CR' : ''}</td></tr>`).join('\n')}</table>
<div class="foot">Wattle Bank Australia Ltd ABN 11 005 357 522. Page 1 of 1</div></div>`;
  return { region: 'AU', kind: 'card', size: 'A4', html: doc({ size: 'A4', body }), txns: rows, opening: open, closing: close,
    notes: 'ANZ-like card: "Date Processed" before "Date of Transaction", Card Used column with 4-digit numbers, "Amount ($A)" header, CR-marked credits.' };
}

// ---------------------------------------------------------------- IN 1: HDFC-like, Indian grouping, wrapped UPI narrations, end summary
export function in_hdfc() {
  const opening = 102345.67;
  const raw = [
    T('2026-11-01', ['UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-', '612345678901-PAYMENT FROM PHONE'], -456.00, { ref: '0000612345678901' }),
    T('2026-11-02', ['NEFT CR-ICIC0000104-ACME LOGISTICS', 'PVT LTD-SALARY NOV 2026-CITIN26411234'], 145000.00, { ref: 'CITIN26411234' }),
    T('2026-11-03', ['ACH D- TP ACH BAJAJFIN-4012345678'], -12450.00, { ref: '0000004012345678' }),
    T('2026-11-05', ['UPI-RAMESH KUMAR-RAMESH.K@OKSBI-', 'SBIN0001234-612998877665-RENT'], -25000.00, { ref: '0000612998877665' }),
    T('2026-11-05', ['UPI-RAMESH KUMAR-RAMESH.K@OKSBI-', 'SBIN0001234-612998877666-RENT'], -25000.00, { ref: '0000612998877666' }),
    T('2026-11-09', ['POS 416021XXXXXX1234 BIG BAZAAR', 'MUMBAI'], -3218.40, { ref: '0000431211223344' }),
    T('2026-11-12', ['ATW-416021XXXXXX1234-S1ANMU12-MUMBAI'], -10000.00, { ref: '0000003456' }),
    T('2026-11-15', ['IMPS-612311112222-PRIYA SHARMA-HDFC-', 'XXXXXXXX4321-DINNER'], 1200.00, { ref: '0000612311112222' }),
    T('2026-11-20', ['BIL/ONL/000123456789/TATA POWER/', 'MUMBAI'], -2871.00, { ref: '0000000123456789' }),
    T('2026-11-25', ['CREDIT INTEREST CAPITALISED'], 512.00, { ref: '000000000000000' }),
    T('2026-11-28', ['UPI-AMAZON PAY-AMAZON@APL-UTIB0000100-', '613456789012-REFUND'], 899.00, { ref: '0000613456789012' }),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const I = v => money(v, { indian: true });
  const dr = raw.filter(t => t.amt < 0), cr = raw.filter(t => t.amt > 0);
  const body = `<div class="page"><h1>Kaveri Bank</h1>
<div class="small">MR. ROBERT EXAMPLE<br>FLAT 12, SEA VIEW CHS, MARINE DRIVE<br>MUMBAI 400002 MAHARASHTRA INDIA</div>
<table style="width:100%;font-size:8pt;margin:6pt 0"><tr><td>Account Branch : FORT MUMBAI</td><td>Account No : 50100123456789</td></tr>
<tr><td>Account Open Date : 12/04/2015</td><td>A/C Open Date : 12/04/2015</td></tr><tr><td>Account Status : Regular</td><td>RTGS/NEFT IFSC : KAVB0000123</td></tr>
<tr><td>Statement From : 01/11/2026 To : 30/11/2026</td><td>Currency : INR</td></tr></table>
<table style="font-size:8pt"><tr class="hdr"><th style="width:40pt">Date</th><th>Narration</th><th style="width:80pt">Chq./Ref.No.</th><th style="width:40pt">Value Dt</th><th class="n" style="width:62pt">Withdrawal Amt.</th><th class="n" style="width:62pt">Deposit Amt.</th><th class="n" style="width:66pt">Closing Balance</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'DD/MM/YY')}</td><td>${lines(t.desc)}</td><td>${t.ref}</td><td>${fd(t.d, 'DD/MM/YY')}</td><td class="n">${t.amt < 0 ? I(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? I(t.amt) : ''}</td><td class="n">${I(t.bal)}</td></tr>`).join('\n')}</table>
<div style="margin-top:10pt;font-size:8pt"><b>STATEMENT SUMMARY :-</b></div>
<table style="font-size:8pt;width:100%"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr>
<tr><td>${I(opening)}</td><td>${dr.length}</td><td>${cr.length}</td><td>${I(-sum(dr))}</td><td>${I(sum(cr))}</td><td>${I(closing)}</td></tr></table>
<div class="small" style="margin-top:6pt">Generated On: 01-Dec-2026 10:12:45 &nbsp; Generated By: 123456789 &nbsp; Requesting Branch Code: NET</div>
<div class="foot">Kaveri Bank Limited. *Closing balance includes funds earmarked for hold and uncleared funds. Contents of this statement will be considered correct if no error is reported within 30 days of receipt of statement.</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'HDFC-like: DD/MM/YY, Indian lakh grouping, Chq./Ref.No. and Value Dt columns, 2-line UPI narrations, near-duplicate rent rows, horizontal end summary with Dr/Cr counts.' };
}

// ---------------------------------------------------------------- IN 2: SBI-like, Txn Date/Value Date, "Balance as on", no opening row
export function in_sbi() {
  const opening = 25000.00;
  const raw = [
    T('2026-11-02', 'BY TRANSFER-NEFT*HDFC0000001*N306261234567*ACME LOGISTICS PVT', 62000.00, { ref: 'TRANSFER FROM 3199' }),
    T('2026-11-03', 'TO TRANSFER-UPI/DR/612345000111/RAMESH K/SBIN/ramesh@oksbi/Payment', -15000.00, { ref: 'TRANSFER TO 4897' }),
    T('2026-11-07', 'ATM WDL-ATM CASH 2234 ANDHERI EAST MUMBAI', -5000.00, { ref: '' }),
    T('2026-11-10', 'DEBIT-ACHDr NACH00000000012345 LIC OF INDIA', -4321.00, { ref: '' }),
    T('2026-11-16', 'TO TRANSFER-INB IMPS612311110000/9876543210/XX4321/Rent', -12000.00, { ref: 'TRANSFER TO 4897' }),
    T('2026-11-21', 'BY CLEARING-CHQ DEP 000451 HDFC BANK', 8500.00, { ref: '000451' }),
    T('2026-11-30', 'CREDIT INTEREST', 84.00, { ref: '' }),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Bharat National Bank</h1>
<table style="font-size:8pt;width:70%"><tr><td>Account Name</td><td>: Mr. ROBERT EXAMPLE</td></tr><tr><td>Address</td><td>: 4 LINK ROAD, ANDHERI WEST, MUMBAI-400053</td></tr>
<tr><td>Account Number</td><td>: 00000031234567890</td></tr><tr><td>IFS Code</td><td>: BNBI0001234</td></tr><tr><td>Balance as on 1 Nov 2026</td><td>: ${money(opening)}</td></tr></table>
<div style="margin:6pt 0">Account Statement from 1 Nov 2026 to 30 Nov 2026</div>
<table style="font-size:8pt"><tr class="hdr"><th style="width:52pt">Txn Date</th><th style="width:52pt">Value<br>Date</th><th>Description</th><th style="width:80pt">Ref No./Cheque<br>No.</th><th class="n" style="width:60pt">Debit</th><th class="n" style="width:60pt">Credit</th><th class="n" style="width:66pt">Balance</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'D Mon YYYY')}</td><td>${fd(t.d, 'D Mon YYYY')}</td><td>${esc(t.desc)}</td><td>${t.ref}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="small" style="margin-top:6pt">**This is a computer generated statement and does not require a signature.</div>
<div class="foot">Please do not share your ATM, Debit/Credit card number, PIN and OTP with anyone over mail, SMS, phone call or any other media. Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'SBI-like: Txn Date / Value Date ("2 Nov 2026"), long wrapped descriptions in cell, "Ref No./Cheque No." column with text values, opening only as one "Balance as on" line, no closing line.' };
}

// ---------------------------------------------------------------- IN 3: ICICI-like card, "Amount (in₹)", Dr/CR, reward points
export function in_card_rupee() {
  const prev = 18450.00;
  const rows = [
    T('2026-10-21', 'BBPS Payment received', 18450.00, { ser: '8812345671', pts: '0' }),
    T('2026-10-24', 'AMAZON PAY INDIA PRIVATE BANGALORE IN', -2499.00, { ser: '8812345672', pts: '24' }),
    T('2026-10-29', 'NETFLIX.COM LOS GATOS US', -649.00, { ser: '8812345673', pts: '6', intl: 'USD 7.79' }),
    T('2026-11-03', 'SWIGGY BANGALORE IN', -612.50, { ser: '8812345674', pts: '6' }),
    T('2026-11-03', 'SWIGGY BANGALORE IN', -612.50, { ser: '8812345675', pts: '6' }),
    T('2026-11-08', 'MAKEMYTRIP INDIA PVT LT NEW DELHI IN', -14230.00, { ser: '8812345676', pts: '142' }),
    T('2026-11-12', 'MAKEMYTRIP INDIA PVT LT NEW DELHI IN REFUND', 3100.00, { ser: '8812345677', pts: '0' }),
    T('2026-11-15', 'IGST-CI@18%', -116.82, { ser: '8812345678', pts: '0' }),
  ];
  const due = round2(prev - sum(rows));
  const I = v => money(v, { indian: true });
  const body = `<div class="page"><h1>Ganga Bank Credit Card</h1><div>Statement period : October 19, 2026 To November 18, 2026 &nbsp; Statement Date November 18, 2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; Card Number 4375XXXXXXXX1006</div>
<div class="box"><table style="width:70%"><tr><td>Previous Balance</td><td>Purchases / Charges</td><td>Cash Advances</td><td>Payments / Credits</td><td>Total Amount due</td></tr>
<tr><td>₹${I(prev)}</td><td>₹${I(-sum(rows.filter(t => t.amt < 0)))}</td><td>₹0.00</td><td>₹${I(sum(rows.filter(t => t.amt > 0)))}</td><td>₹${I(due)}</td></tr></table></div>
<table style="font-size:8pt"><tr class="hdr"><th style="width:56pt">Date</th><th style="width:58pt">SerNo.</th><th>Transaction Details</th><th class="r" style="width:44pt">Reward<br>Points</th><th class="r" style="width:60pt">Intl.# amount</th><th class="n" style="width:70pt">Amount (in₹)</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>${t.ser}</td><td>${esc(t.desc)}</td><td class="r">${t.pts}</td><td class="r">${t.intl || ''}</td><td class="n">${I(Math.abs(t.amt))} ${t.amt > 0 ? 'CR' : 'Dr'}</td></tr>`).join('\n')}</table>
<div class="small"># Intl. amount is the amount in the original currency.</div>
<div class="foot">Ganga Bank Ltd. Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'card', size: 'A4', html: doc({ size: 'A4', body }), txns: rows, opening: prev, closing: due,
    notes: 'ICICI-like card: "Amount (in₹)" header, SerNo., Reward Points, Intl.# amount column ("USD 7.79"), every amount marked Dr or CR, duplicate Swiggy rows, GST row.' };
}

// ---------------------------------------------------------------- IN 4: Axis-like, Init.Br column, TRANSACTION TOTAL row
export function in_axis() {
  const opening = 54210.30;
  const raw = [
    T('2026-11-02', 'UPI/P2A/612300011122/SURESH/HDFC/Groceries', -1850.00),
    T('2026-11-04', 'NEFT/CITIN26411999/ACME LOGISTICS PVT LTD', 98000.00),
    T('2026-11-06', 'ECS/HDFC LIFE INSURANCE/NACH123456', -6500.00),
    T('2026-11-11', 'ATM-CASH/AXIS BANK ATM/KORAMANGALA', -8000.00),
    T('2026-11-11', 'ATM-CASH/AXIS BANK ATM/KORAMANGALA', -8000.00),
    T('2026-11-18', 'Int.Pd:01-08-2026 to 31-10-2026', 642.00),
    T('2026-11-26', 'IMPS/P2A/612399988877/LANDLORD/RENT NOV', -32000.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const dr = -sum(raw.filter(t => t.amt < 0)), cr = sum(raw.filter(t => t.amt > 0));
  const body = `<div class="page"><h1>Narmada Bank</h1><div class="small">ROBERT EXAMPLE &nbsp; Customer ID : 812345678 &nbsp; IFSC Code : NARB0000412</div>
<div>Statement of Account No :912010012345678 for the period (From : 01-11-2026 To : 30-11-2026)</div>
<table style="font-size:8pt;margin-top:6pt"><tr class="hdr"><th style="width:52pt">Tran Date</th><th style="width:44pt">Chq No</th><th>Particulars</th><th class="n" style="width:62pt">Debit</th><th class="n" style="width:62pt">Credit</th><th class="n" style="width:68pt">Balance</th><th class="r" style="width:30pt">Init.<br>Br</th></tr>
<tr><td></td><td></td><td>OPENING BALANCE</td><td></td><td></td><td class="n">${money(opening)}</td><td></td></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'DD-MM-YYYY')}</td><td></td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td><td class="r">412</td></tr>`).join('\n')}
<tr><td></td><td></td><td>TRANSACTION TOTAL</td><td class="n">${money(dr)}</td><td class="n">${money(cr)}</td><td></td><td></td></tr>
<tr><td></td><td></td><td>CLOSING BALANCE</td><td></td><td></td><td class="n">${money(closing)}</td><td></td></tr></table>
<div class="small">Unless the constituent notifies the bank immediately of any discrepancy found by him/her in this statement of Account, it will be taken that he/she has found the account correct.</div>
<div class="foot">Narmada Bank Ltd. Registered Office: Ahmedabad. Page 1 of 1</div></div>`;
  return { region: 'IN', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Axis-like: DD-MM-YYYY, Init.Br branch-code column after Balance, OPENING BALANCE row without date, TRANSACTION TOTAL row with debit and credit totals, CLOSING BALANCE row, interest narration containing a date range.' };
}

// ---------------------------------------------------------------- UK 7: Starling-like, In/Out headers? -> Counter Party / Reference / Type / Amount / Balance
export function uk_counterparty() {
  const opening = 310.00;
  const raw = [
    T('2026-11-02', 'TESCO STORES 6243', -12.35, { ref: 'TESCO STORES 6243', type: 'CONTACTLESS' }),
    T('2026-11-03', 'J SMITH', -400.00, { ref: 'RENT', type: 'FASTER PAYMENT' }),
    T('2026-11-06', 'ACME LOGISTICS LTD', 1625.80, { ref: 'SALARY NOV', type: 'FASTER PAYMENT' }),
    T('2026-11-09', 'EE LIMITED', -28.00, { ref: 'Q12345678', type: 'DIRECT DEBIT' }),
    T('2026-11-15', 'STEAM GAMES', -12.99, { ref: 'STEAMGAMES.COM 4259522', type: 'ONLINE PAYMENT' }),
    T('2026-11-15', 'STEAM GAMES', 12.99, { ref: 'STEAMGAMES.COM REFUND', type: 'ONLINE PAYMENT' }),
    T('2026-11-22', 'R EXAMPLE', -250.00, { ref: 'SAVINGS', type: 'FASTER PAYMENT' }),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Fintide Bank</h1><div>Statement period: 01/11/2026 - 30/11/2026 &nbsp; Sort code 60-83-71 &nbsp; Account 22221111</div>
<div class="box"><table style="width:50%"><tr><td>Opening Balance</td><td class="r">£${money(opening)}</td></tr><tr><td>Closing Balance</td><td class="r">£${money(closing)}</td></tr></table></div>
<table style="font-size:8pt"><tr class="hdr"><th style="width:56pt">Date</th><th style="width:110pt">Counter Party</th><th>Reference</th><th style="width:76pt">Type</th><th class="n" style="width:66pt">Amount (GBP)</th><th class="n" style="width:66pt">Balance (GBP)</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'DD/MM/YYYY')}</td><td>${esc(t.desc)}</td><td>${esc(t.ref)}</td><td>${t.type}</td><td class="n">${money(t.amt)}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Fintide Bank Limited is registered in England and Wales. Page 1 of 1</div></div>`;
  return { region: 'UK', kind: 'bank', size: 'A4', html: doc({ size: 'A4', body }), txns: raw, opening, closing,
    notes: 'Starling-like: Date / Counter Party / Reference / Type / Amount (GBP) / Balance (GBP); same-day charge and refund of the same amount.' };
}
