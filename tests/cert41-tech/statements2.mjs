// cert41 probes, second batch: layouts aimed at the checks' blind spots.
const r2 = v => Math.round(v * 100) / 100;
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const d$ = v => '$' + m(v);
const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const CSS = `@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt}table{border-collapse:collapse;width:100%;margin:4px 0}td,th{padding:2px 4px;text-align:left;vertical-align:top}th{border-bottom:1px solid #000}.r{text-align:right}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}h2{font-size:10pt;margin:10px 0 3px}h1{font-size:13pt;margin:0 0 4px}.box{border:1px solid #000;padding:5px;margin:6px 0}.sm{font-size:7pt}.two{display:flex;gap:20px}.two>div{flex:1}`;
const doc = pages => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.map(p => `<div class="pg">${p}</div>`).join('')}</body></html>`;
const T = (cols, rows) => `<table><colgroup>${cols.map(c => `<col style="width:${c.w || 'auto'}">`).join('')}</colgroup><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i] && cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const KV = pairs => `<table>${pairs.map(([k, v]) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`).join('')}</table>`;
export const statements2 = [];
const add = s => statements2.push(s);

// B1. Indian credit card: amounts with Dr / Cr suffix, Total Dues, Minimum Amount Due.
{
  const prev = 18450;
  const rows = [['02/11/2026', 'PAYMENT RECEIVED - NEFT THANK YOU', 18450], ['04/11/2026', 'SWIGGY BANGALORE', -642], ['09/11/2026', 'AMAZON PAY INDIA PVT LTD BANGALORE', -3299], ['14/11/2026', 'REVERSAL OF FUEL SURCHARGE', 12.40], ['14/11/2026', 'HP PETROL PUMP KORAMANGALA', -1240], ['21/11/2026', 'MAKEMYTRIP INDIA PVT LTD NEW DELHI', -8125.50], ['25/11/2026', 'GST ON FINANCE CHARGES', -0.00 - 18.00]];
  const close = r2(prev - rows.reduce((s, x) => s + x[2], 0));
  const html = doc([`<h1>Deccan Bank Platinum Credit Card</h1><div>Statement Period : 26/10/2026 To 25/11/2026</div><div>Card No: 4386 XXXX XXXX 1234</div>
${KV([['Opening Balance', inr(prev)], ['Payment/Credits', inr(18462.40)], ['Purchase/Debits', inr(13324.50)], ['Total Dues', inr(close)], ['Minimum Amount Due', inr(670)], ['Payment Due Date', '15/12/2026'], ['Credit Limit', '2,50,000.00'], ['Available Credit Limit', inr(250000 - close)]])}
<h2>Domestic Transactions</h2>${T([{ h: 'Date', w: '70px' }, { h: 'Transaction Description', w: '380px' }, { h: 'Amount (in Rs.)', r: 1 }], rows.map(x => [x[0], x[1], inr(x[2]) + (x[2] > 0 ? ' Cr' : ' Dr')]))}
<div class="sm">Reward Points earned this statement 133</div>`]);
  add({ name: 'in-card-dr-cr-suffix', kind: 'card', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open: prev, close });
}

// B2. UK credit card with foreign spend: non-sterling fee lines without a date, and a "Direct Debit payment" credit.
{
  const prev = 842.10;
  const rows = [['03 Nov', 'AMAZON.CO.UK AMAZON.CO.UK', -24.99], ['06 Nov', 'HOTEL LUMIERE PARIS FR', -186.40, 'EUR 215.00 at 1.1534'], ['', 'Non-Sterling Transaction Fee', -5.12], ['12 Nov', 'Direct Debit payment - thank you', 842.10], ['18 Nov', 'UBER* TRIP AMSTERDAM NL', -21.17, 'EUR 24.40 at 1.1526'], ['', 'Non-Sterling Transaction Fee', -0.58], ['24 Nov', 'SAINSBURYS S/MKTS LONDON', -63.80]];
  const close = r2(prev - rows.reduce((s, x) => s + x[2], 0));
  const body = []; for (const x of rows) body.push([x[0], x[1] + (x[3] ? `<br><span class="sm">${x[3]}</span>` : ''), m(x[2]) + (x[2] > 0 ? ' CR' : '')]);
  const html = doc([`<h1>Thamescard Platinum</h1><div>Statement date 25 November 2026</div><div>Statement period 26 October 2026 to 25 November 2026</div>
${KV([['Previous balance', '£' + m(prev)], ['New balance', '£' + m(close)], ['Minimum payment', '£25.00'], ['Payment due date', '15 December 2026'], ['Credit limit', '£4,000.00']])}
<h2>Your transactions</h2>${T([{ h: 'Date', w: '55px' }, { h: 'Description', w: '380px' }, { h: 'Amount £', r: 1 }], body)}`]);
  const dates = ['03', '06', '06', '12', '18', '18', '24'];
  add({ name: 'uk-card-fx-fee-lines', kind: 'card', html, exp: rows.map((x, i) => ({ date: '2026-11-' + dates[i], a: x[2] })), open: prev, close });
}

// B3. Wells-style history followed by a "Checks paid" summary that repeats the check rows.
{
  const open = 1500;
  const rows = [['11/3', '', 'Acme Payroll Dir Dep', 1200], ['11/5', '1101', 'Check', -250], ['11/9', '', 'Purchase authorized on 11/08 Costco Whse #0001', -143.22], ['11/14', '1102', 'Check', -75.50], ['11/20', '', 'Online Transfer to Savings xxxxxx5678', -300]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[3]); return [x[0], x[1], x[2], x[3] > 0 ? m(x[3]) : '', x[3] < 0 ? m(x[3]) : '', m(b)]; }); const close = b;
  const html = doc([`<h1>Everyday Checking</h1><div>November 30, 2026 &nbsp; Page 1 of 1</div>
${KV([['Beginning balance on 11/1', d$(open)], ['Ending balance on 11/30', d$(close)]])}
<h2>Transaction history</h2>${T([{ h: 'Date', w: '40px' }, { h: 'Check<br>Number', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Deposits/<br>Credits', r: 1 }, { h: 'Withdrawals/<br>Debits', r: 1 }, { h: 'Ending daily<br>balance', r: 1 }], cells)}
<h2>Summary of checks written</h2>${T([{ h: 'Number' }, { h: 'Date' }, { h: 'Amount', r: 1 }], [['1101', '11/5', '250.00'], ['1102', '11/14', '75.50']])}`]);
  add({ name: 'us-wells-checks-summary-repeat', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].split('/')[1].padStart(2, '0'), a: x[3] })), open, close });
}

// B4. Chase-style sections with a two-column DATE | AMOUNT daily balance table at the end.
{
  const open = 900;
  const dep = [['11/03', 'Payroll Direct Deposit ACME', 1500]];
  const wd = [['11/04', 'Card Purchase 11/03 Kroger #123 Atlanta GA Card 1234', 54.10], ['11/12', 'Card Purchase 11/11 Delta Air Lines Card 1234', 312.40]];
  const close = r2(open + 1500 - 54.10 - 312.40);
  const html = doc([`<h1>Peachtree Bank</h1><div>November 1, 2026 through November 30, 2026</div>${KV([['Beginning Balance', d$(open)], ['Deposits and Additions', m(1500)], ['ATM &amp; Debit Card Withdrawals', '-' + m(366.50)], ['Ending Balance', d$(close)]])}
<h2>DEPOSITS AND ADDITIONS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1 }], [...dep.map(x => [x[0], x[1], d$(x[2])]), ['', 'Total Deposits and Additions', d$(1500)]])}
<h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1 }], [...wd.map(x => [x[0], x[1], d$(x[2])]), ['', 'Total ATM &amp; Debit Card Withdrawals', d$(366.50)]])}
<h2>DAILY ENDING BALANCE</h2><table style="width:200px"><tr><th>DATE</th><th class="r">AMOUNT</th></tr><tr><td>11/03</td><td class="r">$2,400.00</td></tr><tr><td>11/04</td><td class="r">2,345.90</td></tr><tr><td>11/12</td><td class="r">2,033.50</td></tr></table>`]);
  add({ name: 'us-sections-two-col-daily-balance', kind: 'bank', html, exp: [{ date: '2026-11-03', a: 1500 }, { date: '2026-11-04', a: -54.10 }, { date: '2026-11-12', a: -312.40 }], open, close });
}

// B5. Monzo-style: "(GBP) Amount" / "(GBP) Balance" headers, signed amounts, pot transfers.
{
  const open = 432.18;
  const rows = [['01/11/2026', 'Pret A Manger London', -4.75], ['01/11/2026', 'Transfer to pot: Bills', -200], ['03/11/2026', 'ACME LTD Salary', 2350], ['05/11/2026', 'Transfer from pot: Holiday', 150], ['09/11/2026', 'TfL Travel Charge', -8.40], ['15/11/2026', 'Octopus Energy Direct Debit', -96.12], ['21/11/2026', 'Amazon Refund', 18.99]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], (x[2] < 0 ? '-' : '') + m(x[2]), m(b)]; }); const close = b;
  const html = doc([`<h1>Hedgehog Bank</h1><div>Personal Account statement</div><div>Sort code 04-00-04 &nbsp; Account number 12345678</div><div>01/11/2026 - 30/11/2026</div>
${KV([['Balance on 01/11/2026', '£' + m(open)], ['Balance on 30/11/2026', '£' + m(close)]])}
${T([{ h: 'Date', w: '70px' }, { h: 'Description', w: '320px' }, { h: '(GBP) Amount', r: 1 }, { h: '(GBP) Balance', r: 1 }], cells)}`]);
  add({ name: 'uk-monzo-gbp-headers-pots', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open, close });
}

// B6. Credit union share draft: trailing minus withdrawals, Balance Last Statement / Balance This Statement, dividend row.
{
  const open = 655.42;
  const rows = [['11/02', 'ACH DEPOSIT STATE OF OHIO PAYROLL', 1388.20], ['11/04', 'POS WITHDRAWAL MEIJER #123 DAYTON OH', -84.17], ['11/10', 'SHARE DRAFT 2214', -500], ['11/19', 'ATM WITHDRAWAL 123 MAIN ST DAYTON', -60], ['11/30', 'DIVIDEND 0.10% APY EARNED', 0.06]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], m(x[2]) + (x[2] < 0 ? '-' : ''), m(b)]; }); const close = b;
  const html = doc([`<h1>Miami Valley Credit Union</h1><div>Statement Period 11/01/2026 thru 11/30/2026</div><div>Share Draft Checking - Suffix 0010</div>
${KV([['Balance Last Statement', m(open)], ['Balance This Statement', m(close)]])}
${T([{ h: 'Date', w: '50px' }, { h: 'Transaction Description', w: '330px' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], cells)}`]);
  add({ name: 'us-cu-trailing-minus', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), open, close });
}

// B7. UK current account with a supermarket "CASHBACK" purchase on the second row of a day (no date on that row).
{
  const open = 980;
  const rows = [['4 Nov', 'Card payment to ALDI STORES 112', -32.18, 0], ['', 'Card payment to TESCO STORES 3021 CASHBACK', -50, 1], ['9 Nov', 'Received from ACME LTD SALARY', 1700, 1], ['12 Nov', 'Direct debit to EON ENERGY', -88, 1]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], x[2] < 0 ? m(x[2]) : '', x[2] > 0 ? m(x[2]) : '', x[3] ? m(b) : '']; }); const close = b;
  const html = doc([`<h1>Northgate Bank PLC</h1><div>1 November - 30 November 2026</div><div>Sort code 20-45-67 &nbsp; Account no. 41234567</div>
${T([{ h: 'Date', w: '50px' }, { h: 'Description', w: '300px' }, { h: 'Money out £', r: 1 }, { h: 'Money in £', r: 1 }, { h: 'Balance £', r: 1 }], [['1 Nov', 'Start balance', '', '', m(open)], ...cells, ['30 Nov', 'End balance', '', '', m(close)]])}`]);
  add({ name: 'uk-cashback-row-undated', kind: 'bank', html, exp: rows.map((x, i) => ({ date: '2026-11-' + ['04', '04', '09', '12'][i], a: x[2] })), open, close });
}

// B8. Sections statement (all positive) with one printed negative correction in the deposits section.
{
  const open = 2000;
  const html = doc([`<h1>Peachtree Bank</h1><div>November 1, 2026 through November 30, 2026</div>${KV([['Beginning Balance', d$(open)], ['Ending Balance', d$(2000 + 1500 - 50 - 220)]])}
<h2>DEPOSITS AND ADDITIONS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1 }], [['11/03', 'Payroll Direct Deposit ACME', '1,500.00'], ['11/05', 'Deposit Correction', '-50.00'], ['', 'Total Deposits and Additions', '1,450.00']])}
<h2>ELECTRONIC WITHDRAWALS</h2>${T([{ h: 'DATE', w: '60px' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', r: 1 }], [['11/10', 'Georgia Power Online Pmt', '220.00'], ['', 'Total Electronic Withdrawals', '220.00']])}`]);
  add({ name: 'us-sections-one-negative-correction', kind: 'bank', html, exp: [{ date: '2026-11-03', a: 1500 }, { date: '2026-11-05', a: -50 }, { date: '2026-11-10', a: -220 }], open, close: 3230 });
}

// B9. HSBC-style single Amount column where only credits carry "CR", running balance, two pages with repeated heading.
{
  const open = 1210.66;
  const rows = [['02 Nov 26', 'VIS TESCO EXPRESS 4412', -12.85], ['05 Nov 26', 'CR ACME LTD SALARY', 2100], ['06 Nov 26', 'DD THAMES WATER', -41.20], ['10 Nov 26', 'SO RENT FLAT 4', -1100], ['17 Nov 26', 'BP JOHN SMITH LOAN', -60], ['23 Nov 26', 'CR REFUND ASOS', 35.99], ['28 Nov 26', 'VIS PRET LONDON', -6.20]];
  let b = open; const cells = rows.map(x => { b = r2(b + x[2]); return [x[0], x[1], m(x[2]) + (x[2] > 0 ? ' CR' : ''), m(b)]; }); const close = b;
  const cols = [{ h: 'Date', w: '70px' }, { h: 'Details', w: '320px' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }];
  const html = doc([`<h1>Kingsway Bank plc</h1><div>Your Statement 01 November to 30 November 2026</div><div>Sort Code 40-11-22 &nbsp; Account Number 61234567</div>${T(cols, [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', m(open)], ...cells.slice(0, 4)])}`, `${T(cols, [...cells.slice(4), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', m(close)]])}`]);
  add({ name: 'uk-cr-only-marks-2pages', kind: 'bank', html, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open, close });
}

// B10. US card whose transactions table wraps onto page 2 under a repeated heading, with a promo box about
// installment plans just above page 2's heading.
{
  const prev = 950;
  const p1 = [['11/02', 'AUTOMATIC PAYMENT - THANK YOU', 950], ['11/03', 'WALGREENS #1234 CHICAGO IL', -18.44], ['11/06', 'JEWEL OSCO 0456 CHICAGO IL', -76.30]];
  const p2 = [['11/15', 'UNITED 0162345 HOUSTON TX', -388.20], ['11/21', 'CTA VENTRA CHICAGO IL', -20.00], ['11/25', 'ADIDAS.COM REFUND', 45.00]];
  const all = [...p1, ...p2]; const close = r2(prev - all.reduce((s, x) => s + x[2], 0));
  const cols = [{ h: 'Date', w: '55px' }, { h: 'Description', w: '400px' }, { h: 'Amount', r: 1 }];
  const fm = x => [x[0], x[1], (x[2] > 0 ? '-' : '') + d$(x[2])];
  const html = doc([`<h1>Lakeshore Cash Rewards Visa</h1><div>Billing period 10/28/2026 - 11/27/2026</div>${KV([['Previous Balance', d$(prev)], ['New Balance', d$(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/22/2026']])}
<h2>Transactions</h2>${T(cols, p1.map(fm))}`, `<div class="box">Split big purchases into installment plans<br>Pay over time with a fixed monthly fee</div><h2>Transactions (continued)</h2>${T(cols, p2.map(fm))}`]);
  add({ name: 'us-card-promo-plans-box-p2', kind: 'card', html, exp: all.map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), open: prev, close });
}
