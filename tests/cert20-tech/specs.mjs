// cert20 probe statements: realistic synthetic layouts (fictional banks, fictional people).
// Each spec returns { id, kind: 'bank'|'card'|'loan', html, rows: [{date, amount}] (bank view: money in +;
// card view: charge +, payment -), opening, closing }.

const CSS = `@page{size:letter;margin:0.45in}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#111}
h1{font-size:14pt;margin:0 0 2px}h2{font-size:10pt;margin:12px 0 3px;text-transform:none}h3{font-size:9pt;margin:10px 0 2px}
table{border-collapse:collapse;width:100%}th{text-align:left;border-bottom:1px solid #333;padding:2px 4px;font-size:8pt}
td{padding:2px 4px;vertical-align:top}.r{text-align:right;white-space:nowrap}.muted{color:#555;font-size:7.5pt}
.box{border:1px solid #888;padding:4px 6px;margin:6px 0}.pb{page-break-before:always}.foot{margin-top:14px;color:#555;font-size:7pt}
.tot td{font-weight:bold;border-top:1px solid #333}.two{display:flex;gap:18px}.two>div{flex:1}`;
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

const g3 = v => Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const usd = v => '$' + g3(v);
const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last + '.' + d; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const P = d => d.split('-').map(Number);
const mdy = d => { const [y, m, dd] = P(d); return `${String(m).padStart(2, '0')}/${String(dd).padStart(2, '0')}`; };
const mdyy = d => { const [y, m, dd] = P(d); return `${String(m).padStart(2, '0')}/${String(dd).padStart(2, '0')}/${String(y).slice(2)}`; };
const mdyyyy = d => { const [y, m, dd] = P(d); return `${String(m).padStart(2, '0')}/${String(dd).padStart(2, '0')}/${y}`; };
const dmyy = d => { const [y, m, dd] = P(d); return `${String(dd).padStart(2, '0')}/${String(m).padStart(2, '0')}/${String(y).slice(2)}`; };
const dmyyyy = d => { const [y, m, dd] = P(d); return `${String(dd).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
const dMon = d => { const [y, m, dd] = P(d); return `${String(dd).padStart(2, '0')} ${MON[m - 1]}`; };
const dMonY = d => { const [y, m, dd] = P(d); return `${String(dd).padStart(2, '0')} ${MON[m - 1]} ${y}`; };
const monD = d => { const [y, m, dd] = P(d); return `${MON[m - 1]} ${dd}`; };
const longD = d => { const [y, m, dd] = P(d); return `${MONL[m - 1]} ${dd}, ${y}`; };
const sum = a => Math.round(a.reduce((s, x) => s + x, 0) * 100) / 100;
const r2 = v => Math.round(v * 100) / 100;
const run = (opening, rows) => { let b = opening; return rows.map(t => ({ ...t, bal: (b = r2(b + t.amount)) })); };

export const specs = [];
const add = s => specs.push(s);

// ---------------------------------------------------------------- 01 US checking, sectioned, unsigned amounts, daily ending balance grid
{
  const dep = [['2026-10-01', 'Payroll Direct Deposit Brightline Logistics PPD ID: 9112233', 2140.00], ['2026-10-15', 'Payroll Direct Deposit Brightline Logistics PPD ID: 9112233', 2140.00], ['2026-10-20', 'Zelle Payment From Maria Ortiz Conf# Bac0Qx7', 75.00]];
  const card = [['2026-10-03', 'Card Purchase 10/02 Whole Foods Mkt #10233 Chicago IL Card 4417', 84.12], ['2026-10-06', 'Card Purchase 10/05 Shell Oil 57442 Evanston IL Card 4417', 46.30], ['2026-10-09', 'ATM Withdrawal 10/09 1200 N Clark St Chicago IL Card 4417', 200.00], ['2026-10-14', 'Card Purchase 10/13 Netflix.Com Netflix.Com CA Card 4417', 15.49], ['2026-10-22', 'Recurring Card Purchase 10/21 Spotify USA 877-778-1161 NY Card 4417', 11.99], ['2026-10-27', 'Card Purchase 10/26 Target T-1889 Skokie IL Card 4417', 132.57]];
  const elec = [['2026-10-02', 'Orig CO Name:Comed Orig ID:9900 Desc Date:100126 CO Entry Descr:Util Pymt', 96.44], ['2026-10-05', 'Orig CO Name:Lakeview Apts LLC Orig ID:1234 CO Entry Descr:Rent', 1650.00], ['2026-10-18', 'Online Transfer To Sav ...8812 Transaction#: 18822731', 300.00]];
  const fee = [['2026-10-31', 'Monthly Service Fee', 12.00]];
  const opening = 1873.20;
  const rows = [...dep.map(x => ({ date: x[0], amount: x[2] })), ...card.map(x => ({ date: x[0], amount: -x[2] })), ...elec.map(x => ({ date: x[0], amount: -x[2] })), ...fee.map(x => ({ date: x[0], amount: -x[2] }))];
  const closing = r2(opening + sum(rows.map(r => r.amount)));
  const sec = (title, list, totLabel) => `<h2>${title}</h2><table><tr><th style="width:60px">DATE</th><th>DESCRIPTION</th><th class="r" style="width:90px">AMOUNT</th></tr>${list.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${usd(x[2])}</td></tr>`).join('')}<tr class="tot"><td></td><td>${totLabel}</td><td class="r">${usd(sum(list.map(x => x[2])))}</td></tr></table>`;
  // daily ending balances
  const all = [...rows].sort((a, b) => a.date.localeCompare(b.date)); const daily = []; let b = opening;
  for (const t of all) { b = r2(b + t.amount); const last = daily[daily.length - 1]; if (last && last[0] === t.date) last[1] = b; else daily.push([t.date, b]); }
  const half = Math.ceil(daily.length / 2);
  const grid = daily.slice(0, half).map((d, i) => `<tr><td>${mdy(d[0])}</td><td class="r">${usd(d[1])}</td><td>${daily[half + i] ? mdy(daily[half + i][0]) : ''}</td><td class="r">${daily[half + i] ? usd(daily[half + i][1]) : ''}</td></tr>`).join('');
  add({ id: '01-us-checking-sections', kind: 'bank', opening, closing, rows, html: page(`<h1>Lakeshore National Bank</h1><div class="muted">PO Box 659754 San Antonio TX 78265 &middot; Web site: lakeshorenb.example</div>
<div>October 01, 2026 through October 31, 2026</div><div>Primary Account: 000000483921177</div>
<h2>Lakeshore Total Checking</h2><div class="box"><table><tr><th>CHECKING SUMMARY</th><th class="r">INSTANCES</th><th class="r">AMOUNT</th></tr>
<tr><td>Beginning Balance</td><td></td><td class="r">${usd(opening)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${dep.length}</td><td class="r">${g3(sum(dep.map(x => x[2])))}</td></tr>
<tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">${card.length}</td><td class="r">-${g3(sum(card.map(x => x[2])))}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">${elec.length}</td><td class="r">-${g3(sum(elec.map(x => x[2])))}</td></tr>
<tr><td>Fees</td><td class="r">1</td><td class="r">-12.00</td></tr><tr><td>Ending Balance</td><td class="r">${rows.length}</td><td class="r">${usd(closing)}</td></tr></table></div>
<div class="muted">Your monthly service fee was $12.00 because you did not meet the $1,500.00 minimum daily balance requirement this statement period.</div>
${sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions')}${sec('ATM &amp; DEBIT CARD WITHDRAWALS', card, 'Total ATM &amp; Debit Card Withdrawals')}
<div class="pb"></div><div class="muted">October 01, 2026 through October 31, 2026 &middot; Page 2 of 2</div>${sec('ELECTRONIC WITHDRAWALS', elec, 'Total Electronic Withdrawals')}${sec('FEES', fee, 'Total Fees')}
<h2>DAILY ENDING BALANCE</h2><table><tr><th>DATE</th><th class="r">AMOUNT</th><th>DATE</th><th class="r">AMOUNT</th></tr>${grid}</table>
<div class="box">Earn 60,000 bonus points with the Lakeshore Voyager card. Credit limit subject to approval. See lakeshorenb.example/voyager.</div>
<div class="foot">Member FDIC. Equal Housing Lender. Page 2 of 2</div>`) });
}

// ---------------------------------------------------------------- 02 UK current account: date once per day, balance on last row of day, money in/out totals
{
  const opening = 1204.55;
  const tx = [['2026-10-01', 'Direct Debit to OCTOPUS ENERGY', 'Ref: A-55F1C2', -88.00], ['2026-10-01', 'Card Payment to TESCO STORES 3021', 'On 30 Sep', -42.18], ['2026-10-03', 'Bank Giro Credit', 'HARGREAVE LTD SALARY', 2450.00],
    ['2026-10-03', 'Standing Order to J PATEL', 'Rent share', -650.00], ['2026-10-07', 'Card Payment to PRET A MANGER', 'On 06 Oct', -6.85], ['2026-10-12', 'Bill Payment to BRITISH GAS', 'Ref 8820133', -54.20],
    ['2026-10-12', 'Card Payment to AMAZON.CO.UK*2K4', 'On 11 Oct', -23.99], ['2026-10-18', 'Faster Payment from S WILLIAMS', 'Concert tickets', 64.00], ['2026-10-24', 'Direct Debit to COUNCIL TAX', 'Ref 1100223344', -148.00],
    ['2026-10-28', 'Cash Machine Withdrawal', 'LINK 14:02 28OCT', -40.00], ['2026-10-30', 'Card Payment to TFL TRAVEL CH', 'On 29 Oct', -12.80]];
  const rows = tx.map(x => ({ date: x[0], amount: x[3] }));
  const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const tin = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), tout = -sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  let body = `<tr><td>1 Oct</td><td>Start balance</td><td></td><td></td><td class="r">${g3(opening)}</td></tr>`;
  tx.forEach((x, i) => { const first = i === 0 || tx[i - 1][0] !== x[0]; const lastOfDay = i === tx.length - 1 || tx[i + 1][0] !== x[0];
    body += `<tr><td>${first ? String(+x[0].slice(8)) + ' ' + MON[+x[0].slice(5, 7) - 1] : ''}</td><td>${x[1]}<br>${x[2]}</td><td class="r">${x[3] < 0 ? g3(x[3]) : ''}</td><td class="r">${x[3] > 0 ? g3(x[3]) : ''}</td><td class="r">${lastOfDay ? g3(rr[i].bal) : ''}</td></tr>`; });
  add({ id: '02-uk-current-date-once', kind: 'bank', opening, closing, rows, html: page(`<h1>Northgate Bank</h1><div class="muted">Northgate Bank UK PLC &middot; 1 Churchill Place, London</div>
<div>Your Northgate Current Account</div><div>Sort code 20-45-77 &nbsp; Account number 43218765</div><div>Statement period 1 Oct 2026 to 31 Oct 2026</div>
<div class="box"><table><tr><td>Start balance</td><td class="r">£${g3(opening)}</td></tr><tr><td>Money in</td><td class="r">£${g3(tin)}</td></tr><tr><td>Money out</td><td class="r">£${g3(tout)}</td></tr><tr><td>End balance</td><td class="r">£${g3(closing)}</td></tr></table></div>
<div class="muted">Arranged overdraft limit £500.00. Your deposit is eligible for protection by the Financial Services Compensation Scheme.</div>
<h2>Your transactions</h2><table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:80px">Money out £</th><th class="r" style="width:80px">Money in £</th><th class="r" style="width:85px">Balance £</th></tr>${body}
<tr><td>31 Oct</td><td>End balance</td><td></td><td></td><td class="r">${g3(closing)}</td></tr></table>
<div class="foot">Northgate Bank UK PLC. Authorised by the Prudential Regulation Authority and regulated by the Financial Conduct Authority and the Prudential Regulation Authority. Registered in England. Page 1 of 1</div>`) });
}

// ---------------------------------------------------------------- 03 US charge card (Amex-like): signed payments, sections, fees
{
  const previous = 1845.20;
  const pay = [['2026-10-05', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1845.20]];
  const cr = [['2026-10-11', 'AMAZON MARKETPLACE AMZN.COM/BILL WA RETURN', -36.99]];
  const ch = [['2026-09-29', 'UBER EATS help.uber.com CA', 34.12], ['2026-10-02', 'DELTA AIR LINES ATLANTA GA', 412.60, 'Passenger: J SAMPLE Ticket 0062145566780'], ['2026-10-04', 'SHAKE SHACK 1123 NEW YORK NY', 28.44], ['2026-10-09', 'AMAZON MARKETPLACE AMZN.COM/BILL WA', 89.97],
    ['2026-10-14', 'OXXO CANCUN QR MX', 23.11, '410.00 Mexican Pesos'], ['2026-10-19', 'WHOLEFDS NYC 10233 NEW YORK NY', 156.30], ['2026-10-23', 'APPLE.COM/BILL CUPERTINO CA', 2.99]];
  const fees = [['2026-10-14', 'FOREIGN TRANSACTION FEE', 0.69]];
  const rows = [...pay, ...cr, ...ch, ...fees].map(x => ({ date: x[0], amount: x[2] }));
  const newBal = r2(previous + sum(rows.map(r => r.amount)));
  const tr = x => `<tr><td>${mdyy(x[0])}${x[2] < 0 && /AUTOPAY/.test(x[1]) ? '*' : ''}</td><td>${x[1]}${x[3] ? '<br><span class="muted">' + x[3] + '</span>' : ''}</td><td class="r">${x[2] < 0 ? '-' + usd(x[2]) : usd(x[2])}</td></tr>`;
  const T = '<table><tr><th style="width:70px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>';
  add({ id: '03-us-charge-card-amex-like', kind: 'card', opening: previous, closing: newBal, rows, html: page(`<h1>Meridian Express</h1><div>Gold Card &nbsp; Prepared for J Q SAMPLE &nbsp; Account Ending 9-41007</div><div>Closing Date 10/27/26 &nbsp; Next Closing Date 11/26/26</div>
<div class="two"><div class="box"><table><tr><td>New Balance</td><td class="r">${usd(newBal)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Payment Due Date</td><td class="r">11/21/26</td></tr></table>
<div class="muted">Late Payment Warning: If we do not receive your Minimum Payment Due by the Payment Due Date, you may have to pay a late fee of up to $40.00.</div></div>
<div class="box"><table><tr><td>Previous Balance</td><td class="r">${usd(previous)}</td></tr><tr><td>Payments/Credits</td><td class="r">-${usd(-sum([...pay, ...cr].map(x => x[2])))}</td></tr><tr><td>New Charges</td><td class="r">+${usd(sum(ch.map(x => x[2])))}</td></tr><tr><td>Fees</td><td class="r">+${usd(sum(fees.map(x => x[2])))}</td></tr><tr><td>Interest Charged</td><td class="r">+$0.00</td></tr><tr><td>New Balance</td><td class="r">${usd(newBal)}</td></tr></table></div></div>
<h2>Payments</h2>${T}${pay.map(tr).join('')}</table><div class="muted">* Indicates posting date</div>
<h2>Credits</h2>${T}${cr.map(tr).join('')}</table><div>Total Payments and Credits ${'-' + usd(-sum([...pay, ...cr].map(x => x[2])))}</div>
<div class="pb"></div><h2>New Charges</h2><div>J Q SAMPLE &nbsp; Card Ending 9-41007</div>${T}${ch.map(tr).join('')}</table><div>Total New Charges ${usd(sum(ch.map(x => x[2])))}</div>
<h2>Fees</h2>${T}${fees.map(tr).join('')}<tr class="tot"><td></td><td>Total Fees for this Period</td><td class="r">${usd(sum(fees.map(x => x[2])))}</td></tr></table>
<h2>Interest Charged</h2><table><tr><td>Total Interest Charged for this Period</td><td class="r">$0.00</td></tr></table>
<h3>2026 Fees and Interest Totals Year-to-Date</h3><table><tr><td>Total Fees in 2026</td><td class="r">$4.12</td></tr><tr><td>Total Interest in 2026</td><td class="r">$0.00</td></tr></table>
<div class="foot">Customer Care: 1-800-555-0142. See page 3 for important information about your account.</div>`) });
}

// ---------------------------------------------------------------- 04 Canadian chequing (RBC-like)
{
  const opening = 1523.40;
  const tx = [['2026-10-01', 'Online Banking payment - 4471 BELL CANADA', -78.31], ['2026-10-01', 'Interac purchase - 1123 METRO 412', -64.22], ['2026-10-02', 'Payroll Deposit NORTHWIND CORP', 2310.55], ['2026-10-06', 'e-Transfer sent A CHEN 6PZ3Q', -120.00],
    ['2026-10-09', 'Visa Debit purchase - 4410 SHOPPERS DRUG M', -23.67], ['2026-10-15', 'Mortgage payment', -1288.40], ['2026-10-16', 'Payroll Deposit NORTHWIND CORP', 2310.55], ['2026-10-20', 'Insurance TD INS', -96.10],
    ['2026-10-27', 'Cheque - 042', -400.00], ['2026-10-31', 'Monthly fee', -16.95]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const tin = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), tout = -sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  let body = `<tr><td>30 Sep</td><td>Opening Balance</td><td></td><td></td><td class="r">${g3(opening)}</td></tr>`;
  tx.forEach((x, i) => { const first = i === 0 || tx[i - 1][0] !== x[0]; const lastOfDay = i === tx.length - 1 || tx[i + 1][0] !== x[0];
    body += `<tr><td>${first ? dMon(x[0]) : ''}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${lastOfDay ? g3(rr[i].bal) : ''}</td></tr>`; });
  add({ id: '04-ca-chequing-rbc-like', kind: 'bank', opening, closing, rows, html: page(`<h1>Maple Royal Bank</h1><div>Your Day to Day Banking statement &nbsp; From September 30, 2026 to October 31, 2026</div><div>Signature No Limit Banking &nbsp; Your account number: 01234-5098765</div>
<div class="box"><h3>Summary of your account for this period</h3><table><tr><td>Your opening balance on September 30, 2026</td><td class="r">$${g3(opening)}</td></tr><tr><td>Total deposits into your account</td><td class="r">+ ${g3(tin)}</td></tr><tr><td>Total withdrawals from your account</td><td class="r">- ${g3(tout)}</td></tr><tr><td>Your closing balance on October 31, 2026</td><td class="r">= $${g3(closing)}</td></tr></table></div>
<h2>Details of your account activity</h2><table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:95px">Cheques &amp; Debits ($)</th><th class="r" style="width:95px">Deposits &amp; Credits ($)</th><th class="r" style="width:85px">Balance ($)</th></tr>${body}
<tr><td>31 Oct</td><td>Closing Balance</td><td></td><td></td><td class="r">${g3(closing)}</td></tr></table>
<div class="foot">&reg; Registered trademarks of Maple Royal Bank. Please check this Account Statement without delay and advise us of any error or omission within 45 days of the statement date. 1 of 1</div>`) });
}

// ---------------------------------------------------------------- 05 AU everyday account (CommBank-like) with CR balances
{
  const opening = 2410.33;
  const tx = [['2026-09-02', 'Card xx4471 Woolworths 1234 Sydney AU', -87.45], ['2026-09-03', 'Direct Credit 301500 ACME PTY LTD SALARY', 3120.00], ['2026-09-05', 'Transfer to xx8812 CommSave NetBank', -500.00], ['2026-09-08', 'Direct Debit 123456 AGL RETAIL ENERGY', -212.30],
    ['2026-09-14', 'Card xx4471 Opal Transport Sydney AU', -40.00], ['2026-09-17', 'Wdl ATM CBA ATM Town Hall NSW', -100.00], ['2026-09-21', 'Transfer from J Nguyen NetBank Dinner', 45.00], ['2026-09-29', 'Card xx4471 Kmart 1055 Bondi Junction', -63.20]];
  const rows = tx.map(x => ({ date: x[0], amount: x[1 + 1] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  let body = `<tr><td>01 Sep 2026</td><td>OPENING BALANCE</td><td></td><td></td><td class="r">$${g3(opening)} CR</td></tr>`;
  tx.forEach((x, i) => { body += `<tr><td>${dMon(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">$${g3(rr[i].bal)} CR</td></tr>`; });
  add({ id: '05-au-everyday-cr-balances', kind: 'bank', opening, closing, rows, html: page(`<h1>Southern Cross Bank</h1><div>Smart Access &nbsp; Statement 14 (Page 1 of 1)</div><div>BSB 062 000 &nbsp; Account Number 1234 5678</div><div>Statement Period 1 Sep 2026 - 30 Sep 2026</div>
<div class="box">Opening balance $${g3(opening)} CR &nbsp; - Total debits $${g3(-sum(rows.filter(r => r.amount < 0).map(r => r.amount)))} &nbsp; + Total credits $${g3(sum(rows.filter(r => r.amount > 0).map(r => r.amount)))} &nbsp; = Closing balance $${g3(closing)} CR</div>
<table><tr><th style="width:70px">Date</th><th>Transaction</th><th class="r" style="width:80px">Debit</th><th class="r" style="width:80px">Credit</th><th class="r" style="width:95px">Balance</th></tr>${body}
<tr><td>30 Sep 2026</td><td>CLOSING BALANCE</td><td></td><td></td><td class="r">$${g3(closing)} CR</td></tr></table>
<div class="foot">Southern Cross Bank Ltd ABN 12 345 678 901 AFSL and Australian credit licence 234567. Enquiries 13 22 21.</div>`) });
}

// ---------------------------------------------------------------- 06 Indian savings (HDFC-like): wrapped narrations, value date, lakh grouping, summary at end
{
  const opening = 84512.40;
  const tx = [['2026-10-01', ['UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-', '627412345678-PAYMENT FROM PHONE'], '0000627412345678', -412.00], ['2026-10-01', ['NEFT CR-HDFC0000001-ACME SOFTWARE PVT', 'LTD-SALARY OCT 2026-N274261234'], 'N274261234', 125000.00],
    ['2026-10-04', ['ACH D- TP ACH ICICI PRU-8812345'], '0000008812345', -5240.00], ['2026-10-09', ['POS 4718XXXXXX1234 RELIANCE SMART'], '0000528112', -3184.55], ['2026-10-12', ['IMPS-628512345678-RAHUL S-SBIN-XXXX1122-', 'RENT'], '0000628512345678', -22000.00],
    ['2026-10-19', ['ATW-471812XXXXXX1234-S1ACMU12-MUMBAI'], '0000012233', -10000.00], ['2026-10-26', ['UPI-AMAZON PAY-AMAZONPAY@APL-UTIB0000-', '629912345611-ORDER'], '0000629912345611', -1299.00], ['2026-10-31', ['CREDIT INTEREST CAPITALISED'], '000000000000000', 211.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[3] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => `<tr><td>${dmyy(x[0])}</td><td>${x[1].join('<br>')}</td><td>${x[2]}</td><td>${dmyy(x[0])}</td><td class="r">${x[3] < 0 ? inr(x[3]) : ''}</td><td class="r">${x[3] > 0 ? inr(x[3]) : ''}</td><td class="r">${inr(rr[i].bal)}</td></tr>`).join('');
  const deb = -sum(rows.filter(r => r.amount < 0).map(r => r.amount)), cre = sum(rows.filter(r => r.amount > 0).map(r => r.amount));
  add({ id: '06-in-savings-hdfc-like', kind: 'bank', opening, closing, rows, html: page(`<h1>Sahyadri Bank Ltd</h1><div>Account Branch : ANDHERI EAST &nbsp; IFSC : SAHY0000412 &nbsp; MICR : 400240012</div><div>Account No : 50100123456789 &nbsp; A/C Open Date : 12/03/2019 &nbsp; Account Status : Regular</div>
<div>Statement From : 01/10/2026 To : 31/10/2026</div>
<table style="font-size:7.5pt"><tr><th style="width:52px">Date</th><th>Narration</th><th style="width:105px">Chq./Ref.No.</th><th style="width:52px">Value Dt</th><th class="r" style="width:78px">Withdrawal Amt.</th><th class="r" style="width:78px">Deposit Amt.</th><th class="r" style="width:82px">Closing Balance</th></tr>${body}</table>
<h3>STATEMENT SUMMARY :-</h3><table><tr><th>Opening Balance</th><th>Dr Count</th><th>Cr Count</th><th>Debits</th><th>Credits</th><th>Closing Bal</th></tr><tr><td>${inr(opening)}</td><td>${rows.filter(r => r.amount < 0).length}</td><td>${rows.filter(r => r.amount > 0).length}</td><td>${inr(deb)}</td><td>${inr(cre)}</td><td>${inr(closing)}</td></tr></table>
<div class="muted">Generated On: 02-Nov-2026 10:14:22 &nbsp; Generated By: 123456789 &nbsp; Requesting Branch Code: NET</div><div class="foot">This is a computer generated statement and does not require signature. Contents of this statement will be considered correct if no error is reported within 30 days of receipt of statement.</div>`) });
}

// ---------------------------------------------------------------- 07 US credit union share draft: Balance Forward row, dividend, YTD lines, APY line
{
  const opening = 812.44;
  const tx = [['2026-10-02', 'ACH Deposit STATE OF OHIO PAYROLL', 1688.20], ['2026-10-03', 'POS Purchase KROGER #412 COLUMBUS OH', -104.36], ['2026-10-07', 'Share Draft #1187', -250.00], ['2026-10-11', 'ACH Debit AEP OHIO ELECTRIC', -131.09],
    ['2026-10-16', 'ACH Deposit STATE OF OHIO PAYROLL', 1688.20], ['2026-10-17', 'Withdrawal Transfer To Share 01', -500.00], ['2026-10-25', 'POS Purchase SPEEDWAY 0441 DUBLIN OH', -38.75], ['2026-10-31', 'Dividend Earned', 0.12]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = `<tr><td>10/01</td><td>Balance Forward</td><td></td><td></td><td class="r">${g3(opening)}</td></tr>` + tx.map((x, i) => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('') + `<tr><td>10/31</td><td>Ending Balance</td><td></td><td></td><td class="r">${g3(closing)}</td></tr>`;
  add({ id: '07-cu-share-draft', kind: 'bank', opening, closing, rows, html: page(`<h1>Riverbend Federal Credit Union</h1><div>Statement Period: 10/01/26 - 10/31/26 &nbsp; Member Number: 0012345</div>
<h2>Share Draft Checking &nbsp; 0012345-S10</h2><table><tr><th style="width:55px">Date</th><th>Transaction Description</th><th class="r" style="width:85px">Withdrawals</th><th class="r" style="width:85px">Deposits</th><th class="r" style="width:85px">Balance</th></tr>${body}</table>
<table style="width:60%;margin-top:6px"><tr><td>Annual Percentage Yield Earned 0.05% from 10/01/26 through 10/31/26</td></tr><tr><td>Dividends Paid Year-to-Date</td><td class="r">$1.34</td></tr><tr><td>Total Overdraft Fees This Period</td><td class="r">$0.00</td></tr><tr><td>Total Overdraft Fees Year-to-Date</td><td class="r">$29.00</td></tr></table>
<div class="foot">Federally insured by NCUA. Questions? Call 614-555-0100. Page 1 of 1</div>`) });
}

// ---------------------------------------------------------------- 08 HELOC: Advances / Payments / Balance owed
{
  const previous = 10200.00;
  const tx = [['2026-10-04', 'ADVANCE - ONLINE TRANSFER TO CHK 4410', 3000.00], ['2026-10-15', 'PAYMENT - THANK YOU', -312.40], ['2026-10-31', 'FINANCE CHARGE', 61.27]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(previous, rows); const newBal = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => `<tr><td>${mdyyyy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('');
  add({ id: '08-heloc-advances-payments', kind: 'loan', opening: previous, closing: newBal, rows, html: page(`<h1>Fairhaven Savings Bank</h1><h2>Home Equity Line of Credit Statement</h2><div>Statement Period 10/01/2026 to 10/31/2026 &nbsp; Account Number ******7731</div>
<div class="box"><table><tr><td>Credit Limit</td><td class="r">$50,000.00</td></tr><tr><td>Available Credit</td><td class="r">${usd(50000 - newBal)}</td></tr><tr><td>Previous Balance</td><td class="r">${usd(previous)}</td></tr><tr><td>New Balance</td><td class="r">${usd(newBal)}</td></tr><tr><td>Minimum Payment Due</td><td class="r">$318.90</td></tr><tr><td>Payment Due Date</td><td class="r">11/25/2026</td></tr></table></div>
<table><tr><th style="width:75px">Date</th><th>Description</th><th class="r" style="width:85px">Advances</th><th class="r" style="width:85px">Payments</th><th class="r" style="width:90px">Balance</th></tr><tr><td>10/01/2026</td><td>Previous Balance</td><td></td><td></td><td class="r">${g3(previous)}</td></tr>${body}</table>
<div class="muted">Daily Periodic Rate .019726% &nbsp; ANNUAL PERCENTAGE RATE 7.20%</div><div class="foot">Member FDIC. Equal Housing Lender. NMLS #401122</div>`) });
}

// ---------------------------------------------------------------- 09 UK credit card with CR payments
{
  const previous = 812.40;
  const tx = [['2026-09-18', 'PAYMENT RECEIVED - THANK YOU', -812.40], ['2026-09-16', 'SAINSBURYS S/MKTS LONDON', 54.21], ['2026-09-20', 'TRAINLINE.COM EDINBURGH', 88.50], ['2026-09-25', 'DELIVEROO LONDON', 23.40], ['2026-10-02', 'BOOTS 1142 LONDON', 12.99],
    ['2026-10-07', 'JOHN LEWIS OXFORD ST', 245.00], ['2026-10-10', 'AMAZON.CO.UK*RT55 AMAZON.CO.UK', 31.98], ['2026-10-12', 'ODEON CINEMAS LONDON', 19.80]];
  tx.sort((a, b) => a[0].localeCompare(b[0]));
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const newBal = r2(previous + sum(rows.map(r => r.amount)));
  const body = tx.map(x => `<tr><td>${String(+x[0].slice(8))} ${MON[+x[0].slice(5, 7) - 1]}</td><td>${x[1]}</td><td class="r">${g3(x[2])}${x[2] < 0 ? ' CR' : ''}</td></tr>`).join('');
  add({ id: '09-uk-credit-card-cr', kind: 'card', opening: previous, closing: newBal, rows, html: page(`<h1>Thistle Card</h1><div>Your statement &nbsp; 15 September 2026 - 14 October 2026</div><div>Card number ending 4417</div>
<div class="box"><table><tr><td>Previous balance</td><td class="r">£${g3(previous)}</td></tr><tr><td>New balance</td><td class="r">£${g3(newBal)}</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr><tr><td>Payment date</td><td class="r">9 November 2026</td></tr><tr><td>Credit limit</td><td class="r">£5,000.00</td></tr><tr><td>Available to spend</td><td class="r">£${g3(5000 - newBal)}</td></tr></table></div>
<div class="muted">If you make only the minimum payment each month, it will take you longer and cost you more to clear your balance.</div>
<h2>Your transactions</h2><table><tr><th style="width:60px">Date</th><th>Description</th><th class="r" style="width:90px">Amount £</th></tr>${body}</table>
<div class="foot">Thistle Card is a trading name of Thistle Bank UK PLC. Authorised by the Prudential Regulation Authority. Page 1 of 2</div>`) });
}

// ---------------------------------------------------------------- 10 US card (Capital One-like): trans/post date, "- $" payments, horizontal summary, undated interest
{
  const previous = 1500.00;
  const pay = [['2026-10-08', 'CAPITAL PAYMENT AUTOPAY PYMT', -500.00]];
  const ch = [['2026-09-27', 'TST* BLUE BOTTLE COFFEE OAKLAND CA', 6.75], ['2026-09-30', 'SAFEWAY #1711 BERKELEY CA', 92.18], ['2026-10-03', 'LYFT *RIDE SUN 10AM LYFT.COM CA', 18.42], ['2026-10-11', 'COSTCO WHSE #0144 RICHMOND CA', 233.06],
    ['2026-10-16', 'PG&E WEBRECURRING 800-743-5000 CA', 141.20], ['2026-10-22', 'CHEVRON 0204811 OAKLAND CA', 58.90]];
  const interest = 14.22;
  const rows = [...pay, ...ch].map(x => ({ date: x[0], amount: x[2] })).concat([{ date: '2026-10-24', amount: interest }]);
  const newBal = r2(previous + sum(rows.map(r => r.amount)));
  const T = '<table><tr><th style="width:55px">Trans Date</th><th style="width:55px">Post Date</th><th>Description</th><th class="r" style="width:90px">Amount</th></tr>';
  const tr = x => `<tr><td>${monD(x[0])}</td><td>${monD(x[0].slice(0, 8) + String(Math.min(28, +x[0].slice(8) + 1)).padStart(2, '0'))}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '- ' + usd(x[2]) : usd(x[2])}</td></tr>`;
  const tch = sum(ch.map(x => x[2]));
  add({ id: '10-us-card-capone-like', kind: 'card', opening: previous, closing: newBal, rows, html: page(`<h1>Keystone One</h1><div>Quicksilver Card | Visa Signature ending in 4821 &nbsp; Sep 25, 2026 - Oct 24, 2026 | 30 days in Billing Cycle</div>
<div class="box"><table><tr><td>New Balance</td><td>Minimum Payment Due</td><td>Payment Due Date</td></tr><tr><td>${usd(newBal)}</td><td>$35.00</td><td>Nov 19, 2026</td></tr></table></div>
<table class="box"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
<tr><td>${usd(previous)}</td><td>- $500.00</td><td>- $0.00</td><td>+ ${usd(tch)}</td><td>+ $0.00</td><td>+ $0.00</td><td>+ ${usd(interest)}</td><td>= ${usd(newBal)}</td></tr></table>
<div>Credit Limit $8,000.00 &nbsp; Available Credit ${usd(8000 - newBal)}</div>
<h2>Transactions</h2><h3>J DOE #4821: Payments, Credits and Adjustments</h3>${T}${pay.map(tr).join('')}</table>
<h3>J DOE #4821: Transactions</h3>${T}${ch.map(tr).join('')}</table><div>J DOE #4821: Total Transactions ${usd(tch)}</div>
<h2>Fees</h2><table><tr><td>Total Fees for This Period</td><td class="r">$0.00</td></tr></table>
<h2>Interest Charged</h2><table><tr><td>Interest Charge on Purchases</td><td class="r">${usd(interest)}</td></tr><tr><td>Interest Charge on Cash Advances</td><td class="r">$0.00</td></tr><tr><td>Total Interest for This Period</td><td class="r">${usd(interest)}</td></tr></table>
<h3>Totals Year-to-Date</h3><table><tr><td>Total Fees charged in 2026</td><td class="r">$0.00</td></tr><tr><td>Total Interest charged in 2026</td><td class="r">$122.10</td></tr></table>`) });
}

// ---------------------------------------------------------------- 11 US online-banking activity print, newest first, signed amounts with balance
{
  const opening = 2000.00;
  const tx = [['2026-11-02', 'MOBILE DEPOSIT REF 88231', 350.00], ['2026-11-03', 'DEBIT CARD PURCHASE TRADER JOE S #552', -61.40], ['2026-11-05', 'ACH WITHDRAWAL VERIZON WIRELESS', -84.99], ['2026-11-09', 'ZELLE TO KIM LEE RENT', -900.00],
    ['2026-11-12', 'DIRECT DEPOSIT HARBOR HEALTH', 1980.31], ['2026-11-18', 'DEBIT CARD PURCHASE CVS/PHARMACY #1023', -17.25], ['2026-11-24', 'ATM WITHDRAWAL 22 MAIN ST', -60.00], ['2026-11-27', 'OVERDRAFT PROTECTION TRANSFER FROM SAVINGS', 0.00 + 25.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => ({ x, b: rr[i].bal })).reverse().map(({ x, b }) => `<tr><td>${mdyyyy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' + g3(x[2]) : g3(x[2])}</td><td class="r">${g3(b)}</td></tr>`).join('');
  add({ id: '11-us-activity-newest-first', kind: 'bank', opening, closing, rows, html: page(`<h1>Granite Peak Bank</h1><div>Everyday Checking ...6612 &nbsp; Account activity</div><div>Statement period 11/01/2026 - 11/30/2026</div>
<div class="box">Beginning balance on 11/01/2026 ${usd(opening)} &nbsp;&nbsp; Ending balance on 11/30/2026 ${usd(closing)}</div>
<table><tr><th style="width:75px">Date</th><th>Description</th><th class="r" style="width:90px">Amount</th><th class="r" style="width:90px">Balance</th></tr>${body}</table><div class="foot">Member FDIC</div>`) });
}

// ---------------------------------------------------------------- 12 Personal loan: Charges / Payments / Balance (bare "Payments" column)
{
  const previous = 6400.00;
  const tx = [['2026-10-01', 'INTEREST', 41.73], ['2026-10-05', 'PAYMENT RECEIVED', -285.00], ['2026-10-19', 'LATE FEE REVERSAL', -0.00 - 15.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(previous, rows); const newBal = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => `<tr><td>${mdyyyy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('');
  add({ id: '12-personal-loan-charges-payments', kind: 'loan', opening: previous, closing: newBal, rows, html: page(`<h1>Cobalt Credit Union</h1><h2>Personal Loan Statement</h2><div>Loan 0098-L01 &nbsp; Statement Date 10/31/2026 &nbsp; Period 10/01/2026 - 10/31/2026</div>
<div class="box">Beginning Balance ${usd(previous)} &nbsp; Ending Balance ${usd(newBal)} &nbsp; Next Payment Due 11/05/2026 &nbsp; Amount Due $285.00</div>
<table><tr><th style="width:75px">Date</th><th>Description</th><th class="r" style="width:85px">Charges</th><th class="r" style="width:85px">Payments</th><th class="r" style="width:90px">Balance</th></tr>${body}</table><div class="foot">Federally insured by NCUA</div>`) });
}

// ---------------------------------------------------------------- 13 Credit union single signed column (trailing minus), no "checking" word, card ad
{
  const opening = 640.18;
  const tx = [['2026-10-01', 'DEPOSIT PAYROLL MIDSTATE SCHOOLS', 1422.65], ['2026-10-02', 'POS WALMART SUPERCENTER 1442', -88.13], ['2026-10-06', 'ACH ALLSTATE INS PREM', -132.00], ['2026-10-10', 'TRANSFER TO LOAN 0002 AUTO', -341.27],
    ['2026-10-14', 'POS DOLLAR GENERAL 09912', -14.66], ['2026-10-21', 'ATM WD CASEYS 3301', -40.00], ['2026-10-30', 'DEPOSIT DIVIDEND', 0.09]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) + '-' : g3(x[2])}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('');
  add({ id: '13-cu-trailing-minus-card-ad', kind: 'bank', opening, closing, rows, html: page(`<h1>Prairie Members Credit Union</h1><div>Statement Period 10/01/2026 thru 10/31/2026 &nbsp; Member 556677</div>
<h2>FREE SPENDING ACCOUNT &nbsp; 556677-0010</h2><table style="width:55%"><tr><td>Previous Balance</td><td class="r">${g3(opening)}</td></tr><tr><td>New Balance</td><td class="r">${g3(closing)}</td></tr></table>
<table><tr><th style="width:55px">Date</th><th>Description</th><th class="r" style="width:95px">Amount</th><th class="r" style="width:95px">Balance</th></tr>${body}</table>
<div class="box">Platinum Visa from Prairie Members: no annual fee and a credit limit up to $15,000. Stop by any branch.</div><div class="foot">Federally insured by NCUA. Page 1 of 1</div>`) });
}

// ---------------------------------------------------------------- 14 US checking (Wells-like): check number column, Totals row, "Summary of checks written"
{
  const opening = 1234.56;
  const tx = [['2026-10-01', '', 'Purchase authorized on 09/30 Safeway #1144 Walnut Creek CA S386273', -72.40], ['2026-10-02', '', 'Acme Payroll Payroll 261002 Xxxxx4429 Doe, J', 1820.00], ['2026-10-05', '1042', 'Check', -250.00],
    ['2026-10-05', '', 'Recurring Payment authorized on 10/04 Comcast 800-266-2278 PA S506277', -89.99], ['2026-10-13', '1043', 'Check', -1100.00], ['2026-10-16', '', 'Acme Payroll Payroll 261016 Xxxxx4429 Doe, J', 1820.00],
    ['2026-10-21', '', 'ATM Withdrawal authorized on 10/21 1 Main St Walnut Creek CA', -100.00], ['2026-10-29', '1044', 'Check', -64.50]];
  const rows = tx.map(x => ({ date: x[0], amount: x[3] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = tx.map((x, i) => { const last = i === tx.length - 1 || tx[i + 1][0] !== x[0]; return `<tr><td>${String(+x[0].slice(5, 7))}/${String(+x[0].slice(8))}</td><td>${x[1]}</td><td>${x[2]}</td><td class="r">${x[3] > 0 ? g3(x[3]) : ''}</td><td class="r">${x[3] < 0 ? g3(x[3]) : ''}</td><td class="r">${last ? g3(rr[i].bal) : ''}</td></tr>`; }).join('');
  const dep = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), wd = -sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  const checks = tx.filter(x => x[1]);
  add({ id: '14-us-wells-like-checks-summary', kind: 'bank', opening, closing, rows, html: page(`<h1>Cascadia Fargo Bank</h1><div>Everyday Checking &nbsp; October 31, 2026 &nbsp; Page 1 of 2</div><div>Statement period activity summary</div>
<table style="width:60%"><tr><td>Beginning balance on 10/1</td><td class="r">${usd(opening)}</td></tr><tr><td>Deposits/Additions</td><td class="r">${g3(dep)}</td></tr><tr><td>Withdrawals/Subtractions</td><td class="r">- ${g3(wd)}</td></tr><tr><td>Ending balance on 10/31</td><td class="r">${usd(closing)}</td></tr></table>
<div>Account number: 1234567890 &nbsp; Routing number (RTN): 121042882</div>
<h2>Transaction history</h2><table><tr><th style="width:40px">Date</th><th style="width:50px">Check Number</th><th>Description</th><th class="r" style="width:80px">Deposits/ Additions</th><th class="r" style="width:80px">Withdrawals/ Subtractions</th><th class="r" style="width:80px">Ending daily balance</th></tr>${body}
<tr class="tot"><td></td><td></td><td>Ending balance on 10/31</td><td></td><td></td><td class="r">${g3(closing)}</td></tr><tr class="tot"><td></td><td></td><td>Totals</td><td class="r">${usd(dep)}</td><td class="r">${usd(wd)}</td><td></td></tr></table>
<div class="muted">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>
<div class="pb"></div><h2>Summary of checks written <span class="muted">(checks listed are also displayed in the preceding Transaction history)</span></h2>
<table style="width:50%"><tr><th>Number</th><th>Date</th><th class="r">Amount</th></tr>${checks.map(x => `<tr><td>${x[1]}</td><td>${String(+x[0].slice(5, 7))}/${String(+x[0].slice(8))}</td><td class="r">${g3(x[3])}</td></tr>`).join('')}</table>
<h3>Monthly service fee summary</h3><div>The fee period for this statement is 10/01/2026 - 10/31/2026. Your fee waiver requirements: Minimum daily balance $500.00 &nbsp; Total amount of qualifying direct deposits $500.00</div>
<div class="foot">&copy; 2026 Cascadia Fargo Bank, N.A. All rights reserved. Member FDIC. Page 2 of 2</div>`) });
}

// ---------------------------------------------------------------- 15 Discover-like card: every amount positive, horizontal summary, cashback box
{
  const previous = 732.18;
  const tx = [['2026-10-03', 'INTERNET PAYMENT - THANK YOU', -732.18], ['2026-09-26', 'TARGET 00012345 MINNEAPOLIS MN', 54.30], ['2026-09-29', 'HY-VEE 1412 DES MOINES IA', 118.77], ['2026-10-04', 'AMAZON.COM*2K1L0 SEATTLE WA', 26.48],
    ['2026-10-12', 'CASEYS #3301 ANKENY IA', 41.02], ['2026-10-15', 'NETFLIX.COM LOS GATOS CA', 15.49], ['2026-10-19', 'MENARDS URBANDALE IA', 212.66]];
  tx.sort((a, b) => a[0].localeCompare(b[0]));
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const newBal = r2(previous + sum(rows.map(r => r.amount)));
  const purch = sum(rows.filter(r => r.amount > 0).map(r => r.amount));
  add({ id: '15-discover-like-all-positive', kind: 'card', opening: previous, closing: newBal, rows, html: page(`<h1>Lodestar Card</h1><div>ACCOUNT SUMMARY &nbsp; Account number ending in 6210 &nbsp; Open Date: Sep 24, 2026 - Close Date: Oct 23, 2026</div>
<table class="box"><tr><td>Previous Balance</td><td>Payments and Credits</td><td>Purchases</td><td>Cash Advances</td><td>Balance Transfers</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
<tr><td>${usd(previous)}</td><td>-${usd(previous)}</td><td>+${usd(purch)}</td><td>+$0.00</td><td>+$0.00</td><td>+$0.00</td><td>+$0.00</td><td>${usd(newBal)}</td></tr></table>
<div class="two"><div class="box"><table><tr><td>Minimum Payment Due</td><td class="r">$35.00</td></tr><tr><td>Payment Due Date</td><td class="r">November 19, 2026</td></tr><tr><td>Credit Line</td><td class="r">$9,500.00</td></tr></table></div>
<div class="box"><table><tr><td>Cashback Bonus&reg; Balance</td><td class="r">$23.45</td></tr><tr><td>Earned this period</td><td class="r">$4.69</td></tr></table></div></div>
<h2>TRANSACTIONS</h2><table><tr><th style="width:60px">TRANS. DATE</th><th>PURCHASES</th><th class="r" style="width:90px">AMOUNT</th></tr>${tx.map(x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">$${g3(x[2])}</td></tr>`).join('')}</table>
<div class="foot">Lodestar Bank, Member FDIC. Page 1 of 3</div>`) });
}

// ---------------------------------------------------------------- 16 AU credit card (DMY two-digit year), payments with minus
{
  const opening = 1020.00;
  const tx = [['2026-10-03', 'BUNNINGS 412000 BALGOWLAH', 84.20], ['2026-10-05', 'PAYMENT RECEIVED, THANK YOU', -1020.00], ['2026-10-09', 'COLES 0723 MANLY', 132.46], ['2026-10-14', 'UBER *TRIP HELP.UBER.COM', 23.10],
    ['2026-10-18', 'QANTAS AIRWAYS MASCOT', 389.00], ['2026-10-23', 'JB HI FI CHATSWOOD', 199.00], ['2026-10-29', 'INTEREST CHARGED ON PURCHASES', 0.00 + 6.31]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const closing = r2(opening + sum(rows.map(r => r.amount)));
  add({ id: '16-au-credit-card-dmy', kind: 'card', opening, closing, rows, html: page(`<h1>Wattle Bank</h1><div>Low Rate Card statement &nbsp; Statement period 01/10/26 to 31/10/26</div><div>Card number 4564 XXXX XXXX 9021</div>
<div class="box"><table><tr><td>Opening balance</td><td class="r">$${g3(opening)}</td></tr><tr><td>Closing balance</td><td class="r">$${g3(closing)}</td></tr><tr><td>Credit limit</td><td class="r">$6,000.00</td></tr><tr><td>Available credit</td><td class="r">$${g3(6000 - closing)}</td></tr><tr><td>Minimum payment</td><td class="r">$${g3(Math.max(25, closing * 0.02))}</td></tr><tr><td>Due date</td><td class="r">25/11/26</td></tr></table></div>
<table><tr><th style="width:60px">Date</th><th>Transaction details</th><th class="r" style="width:95px">Amount (A$)</th></tr>${tx.map(x => `<tr><td>${dmyy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' + g3(x[2]) : g3(x[2])}</td></tr>`).join('')}</table>
<div class="foot">Wattle Bank Limited ABN 33 007 457 141 AFSL and Australian credit licence 233714.</div>`) });
}

// ---------------------------------------------------------------- 17 UK building society saver: brought / carried forward
{
  const opening = 15402.11;
  const tx = [['2026-10-05', 'Transfer from current account', 500.00], ['2026-10-12', 'Withdrawal to nominated account', -2000.00], ['2026-10-31', 'Interest', 48.26]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const body = `<tr><td>01/10/2026</td><td>Balance brought forward</td><td></td><td></td><td class="r">${g3(opening)}</td></tr>` + tx.map((x, i) => `<tr><td>${dmyyyy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('') + `<tr><td>31/10/2026</td><td>Balance carried forward</td><td></td><td></td><td class="r">${g3(closing)}</td></tr>`;
  add({ id: '17-uk-building-society-saver', kind: 'bank', opening, closing, rows, html: page(`<h1>Harbourside Building Society</h1><div>Instant Access Saver Issue 9 &nbsp; Account 0098 7654 3210</div><div>Statement date 31/10/2026</div>
<table><tr><th style="width:70px">Date</th><th>Description</th><th class="r" style="width:85px">Withdrawals</th><th class="r" style="width:85px">Deposits</th><th class="r" style="width:90px">Balance</th></tr>${body}</table>
<div class="muted">Interest rate 3.75% AER (variable). Gross interest paid this tax year £312.04.</div><div class="foot">Harbourside Building Society is authorised by the Prudential Regulation Authority. FSCS protected.</div>`) });
}

// ---------------------------------------------------------------- 18 Indian credit card: "Cr" payments, Total Dues
{
  const previous = 12300.00;
  const tx = [['2026-09-19', 'BBPS PAYMENT RECEIVED', -12300.00], ['2026-09-21', 'BIGBASKET BANGALORE', 2140.50], ['2026-09-24', 'IRCTC WEB BOOKING NEW DELHI', 1865.00], ['2026-09-30', 'ZOMATO GURGAON', 612.00],
    ['2026-10-04', 'HP PETROL PUMP MUMBAI', 3000.00], ['2026-10-07', 'AMAZON IN BANGALORE', 7499.00], ['2026-10-11', 'IGST-VPS2610110001', 0.00 + 54.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const dues = r2(previous + sum(rows.map(r => r.amount)));
  add({ id: '18-in-credit-card-cr', kind: 'card', opening: previous, closing: dues, rows, html: page(`<h1>Sahyadri Bank Credit Cards</h1><div>Statement for Sahyadri Regalia Credit Card &nbsp; Card No: 4375 XXXX XXXX 1122</div><div>Statement Date: 15/10/2026 &nbsp; Billing Period: 16/09/2026 - 15/10/2026</div>
<div class="box"><table><tr><td>Payment Due Date</td><td class="r">04/11/2026</td></tr><tr><td>Total Dues</td><td class="r">${inr(dues)}</td></tr><tr><td>Minimum Amount Due</td><td class="r">${inr(Math.round(dues * 0.05))}</td></tr><tr><td>Credit Limit</td><td class="r">3,00,000.00</td></tr></table></div>
<table class="box"><tr><td>Previous Statement Dues</td><td>Payments/Credits Received</td><td>Purchases/Debit</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${inr(previous)}</td><td>${inr(12300)}</td><td>${inr(sum(rows.filter(r => r.amount > 0).map(r => r.amount)))}</td><td>0.00</td><td>${inr(dues)}</td></tr></table>
<h2>Domestic Transactions</h2><table><tr><th style="width:70px">Date</th><th>Transaction Description</th><th class="r" style="width:110px">Amount (in Rs.)</th></tr>${tx.map(x => `<tr><td>${dmyyyy(x[0])}</td><td>${x[1]}</td><td class="r">${inr(x[2])}${x[2] < 0 ? ' Cr' : ''}</td></tr>`).join('')}</table>
<div class="foot">GSTIN: 27AAACS1234R1Z5. Reward Points balance 4,120.</div>`) });
}

// ---------------------------------------------------------------- 19 US checking (BofA-like): Debits/Credits/Balance, description holding a $ figure, summary lines
{
  const opening = 3210.55;
  const tx = [['2026-10-01', 'CHECKCARD 0930 AMAZON MKTPL*AB12C 888-280-4331 WA 24692166', -39.98], ['2026-10-02', 'ACME CORP DES:PAYROLL ID:000123 INDN:SAMPLE,J CO ID:1234567890 PPD', 2205.18], ['2026-10-06', 'Zelle Transfer Conf# 9a8b7c6d5; Rivera, Ana', -120.00],
    ['2026-10-07', 'INTL TXN FEE 3% OF $45.00 PURCHASE', -1.35], ['2026-10-14', 'BKOFAMERICA ATM 10/14 #000001234 WITHDRWL MAIN ST', -200.00], ['2026-10-20', 'GEICO DES:AUTO PAY ID:9876543 INDN:SAMPLE J CO ID:9998887776 PPD', -112.40],
    ['2026-10-28', 'Online Banking transfer from SAV 4410 Confirmation# 3311223344', 250.00]];
  const rows = tx.map(x => ({ date: x[0], amount: x[2] })); const rr = run(opening, rows); const closing = rr[rr.length - 1].bal;
  const dep = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), wd = sum(rows.filter(r => r.amount < 0).map(r => r.amount));
  add({ id: '19-us-bofa-like-desc-figure', kind: 'bank', opening, closing, rows, html: page(`<h1>Liberty Bank of America</h1><div>Your Adv Plus Banking &nbsp; for October 1, 2026 to October 31, 2026 &nbsp; Account number: 4410 2233 1177</div>
<div class="box"><h3>Account summary</h3><table><tr><td>Beginning balance on October 1, 2026</td><td class="r">${usd(opening)}</td></tr><tr><td>Deposits and other additions</td><td class="r">${g3(dep)}</td></tr><tr><td>Withdrawals and other subtractions</td><td class="r">-${g3(wd)}</td></tr><tr><td>Checks</td><td class="r">-0.00</td></tr><tr><td>Service fees</td><td class="r">-0.00</td></tr><tr><td>Ending balance on October 31, 2026</td><td class="r">${usd(closing)}</td></tr></table></div>
<table><tr><th style="width:65px">Date</th><th>Description</th><th class="r" style="width:80px">Debits</th><th class="r" style="width:80px">Credits</th><th class="r" style="width:85px">Balance</th></tr>${tx.map((x, i) => `<tr><td>${mdyy(x[0])}</td><td style="width:330px">${x[1]}</td><td class="r">${x[2] < 0 ? '-' + g3(x[2]) : ''}</td><td class="r">${x[2] > 0 ? g3(x[2]) : ''}</td><td class="r">${g3(rr[i].bal)}</td></tr>`).join('')}</table>
<div class="box">Ask about the Liberty Customized Cash Rewards credit card: earn 3% cash back. Apply at libertyboa.example/cards.</div><div class="foot">Member FDIC. Equal Housing Lender. Page 2 of 4</div>`) });
}

// ---------------------------------------------------------------- 20 US card (Chase-like): ACCOUNT ACTIVITY with section sub-headings, APR table, YTD totals
{
  const previous = 2240.10;
  const pay = [['2026-10-12', 'Payment Thank You-Mobile', -2240.10]];
  const pur = [['2026-09-25', 'TRADER JOE S #552 QPS BROOKLYN NY', 48.12], ['2026-09-28', 'MTA*NYCT PAYGO NEW YORK NY', 2.90], ['2026-10-01', 'SQ *JOE COFFEE NEW YORK NY', 5.75], ['2026-10-06', 'AMZN Mktp US*2K4LS Amzn.com/bill WA', 64.99],
    ['2026-10-13', 'CON ED OF NY 800-752-6633 NY', 101.47], ['2026-10-19', 'DELTA AIR 0062145566 DELTA.COM CA', 488.20]];
  const intr = 0.00;
  const rows = [...pay, ...pur].map(x => ({ date: x[0], amount: x[2] }));
  const newBal = r2(previous + sum(rows.map(r => r.amount)));
  const tr = x => `<tr><td>${mdy(x[0])}</td><td>${x[1]}</td><td class="r">${x[2] < 0 ? '-' + g3(x[2]) : g3(x[2])}</td></tr>`;
  add({ id: '20-us-card-chase-like-apr-table', kind: 'card', opening: previous, closing: newBal, rows, html: page(`<h1>Hudson Chase Bank</h1><div>Freedom Unlimited &nbsp; Opening/Closing Date 09/24/26 - 10/23/26</div>
<div class="two"><div class="box"><h3>ACCOUNT SUMMARY</h3><table><tr><td>Account Number: XXXX XXXX XXXX 3312</td></tr><tr><td>Previous Balance</td><td class="r">${usd(previous)}</td></tr><tr><td>Payment, Credits</td><td class="r">-${usd(2240.10)}</td></tr><tr><td>Purchases</td><td class="r">+${usd(sum(pur.map(x => x[2])))}</td></tr><tr><td>Cash Advances</td><td class="r">$0.00</td></tr><tr><td>Balance Transfers</td><td class="r">$0.00</td></tr><tr><td>Fees Charged</td><td class="r">$0.00</td></tr><tr><td>Interest Charged</td><td class="r">$0.00</td></tr><tr><td>New Balance</td><td class="r">${usd(newBal)}</td></tr><tr><td>Credit Access Line</td><td class="r">$12,000</td></tr><tr><td>Available Credit</td><td class="r">${usd(12000 - newBal)}</td></tr></table></div>
<div class="box"><h3>PAYMENT INFORMATION</h3><table><tr><td>New Balance</td><td class="r">${usd(newBal)}</td></tr><tr><td>Payment Due Date</td><td class="r">11/20/26</td></tr><tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr></table><div class="muted">Late Payment Warning: If we do not receive your minimum payment by the date listed above, you may have to pay a late fee of up to $40.00.</div></div></div>
<h2>ACCOUNT ACTIVITY</h2><table><tr><th style="width:80px">Date of Transaction</th><th>Merchant Name or Transaction Description</th><th class="r" style="width:90px">$ Amount</th></tr>
<tr><td></td><td><b>PAYMENTS AND OTHER CREDITS</b></td><td></td></tr>${pay.map(tr).join('')}<tr><td></td><td><b>PURCHASE</b></td><td></td></tr>${pur.map(tr).join('')}</table>
<h3>2026 Totals Year-to-Date</h3><table style="width:55%"><tr><td>Total fees charged in 2026</td><td class="r">$0.00</td></tr><tr><td>Total interest charged in 2026</td><td class="r">$45.67</td></tr></table>
<h2>INTEREST CHARGES</h2><table><tr><th>Balance Type</th><th>Annual Percentage Rate (APR)</th><th class="r">Balance Subject To Interest Rate</th><th class="r">Interest Charges</th></tr><tr><td>Purchases</td><td>21.49%(v)(d)</td><td class="r">- 0 -</td><td class="r">- 0 -</td></tr><tr><td>Cash Advances</td><td>28.49%(v)(d)</td><td class="r">- 0 -</td><td class="r">- 0 -</td></tr><tr><td>Balance Transfers</td><td>21.49%(v)(d)</td><td class="r">- 0 -</td><td class="r">- 0 -</td></tr></table>
<div class="muted">31 Days in Billing Period</div>`) });
}
