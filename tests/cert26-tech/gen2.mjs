// cert26 second batch: harder layouts. Appends to expected.json.
import fs from 'fs';
const DIR = new URL('.', import.meta.url).pathname;
const m2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const d = s => { const [y, m, dd] = s.split('-').map(Number); return { y, m, d: dd }; };
const mmdd = s => { const x = d(s); return `${String(x.m).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`; };
const ddmmyyyy = s => { const x = d(s); return `${String(x.d).padStart(2, '0')}/${String(x.m).padStart(2, '0')}/${x.y}`; };
const dMonYY = s => { const x = d(s); return `${String(x.d).padStart(2, '0')} ${MON[x.m - 1]} ${String(x.y).slice(2)}`; };
const dMon = s => { const x = d(s); return `${String(x.d).padStart(2, '0')} ${MON[x.m - 1]}`; };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const CSS = `<style>@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#111}
table{border-collapse:collapse;width:100%;margin:4px 0 10px}th{text-align:left;font-weight:bold;border-bottom:1px solid #444;padding:3px 4px}
td{padding:3px 4px;vertical-align:top}.r{text-align:right}h1{font-size:14pt;margin:0 0 4px}h2{font-size:10.5pt;margin:12px 0 2px}
.box{border:1px solid #888;padding:6px;margin:6px 0}.pb{page-break-before:always}.small{font-size:7.5pt;color:#444}.flex{display:flex;gap:30px}</style>`;
const page = (t, b) => `<!doctype html><html><head><meta charset="utf-8"><title>${t}</title>${CSS}</head><body>${b}</body></html>`;
const table = (cols, rows) => `<table><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const run = (open, rows) => { let b = open; return rows.map(r => ({ ...r, bal: (b = Math.round((b + r.a) * 100) / 100) })); };
const sum = rows => Math.round(rows.reduce((s, r) => s + r.a, 0) * 100) / 100;
const out = JSON.parse(fs.readFileSync(DIR + 'expected.json', 'utf8'));
const emit = (name, html, rows, meta = {}) => { fs.writeFileSync(DIR + name + '.html', html); out[name] = { rows: rows.map(r => ({ date: r.date, amount: r.a, desc: r.desc })), ...meta }; };

// S19 India credit card (HDFC-like): reward points column, "Cr" credits, wrapped horizontal summary labels
{
  const open = 18452.00;
  const rows = [{ date: '2026-10-20', desc: 'NETBANKING TRANSFER (Ref# 00000000123456)', a: 18452.00, pts: '' }, { date: '2026-10-22', desc: 'AMAZON PAY INDIA PRIVATE BANGALORE', a: -2499.00, pts: '24' }, { date: '2026-10-28', desc: 'SWIGGY BANGALORE', a: -612.50, pts: '6' }, { date: '2026-11-02', desc: 'IRCTC WEB BOOKING NEW DELHI', a: -3410.65, pts: '34' }, { date: '2026-11-05', desc: 'REVERSAL OF FUEL SURCHARGE', a: 35.40, pts: '' }, { date: '2026-11-09', desc: 'BPCL PETROL PUMP MUMBAI', a: -3540.00, pts: '0' }, { date: '2026-11-12', desc: 'IGST-VPS2611120012345-RATE 18.0 -27 (Ref# 00000000999111)', a: -63.72, pts: '' }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S19', `<h1>HDFC Bank Regalia Credit Card Statement</h1><p>Card No: 4386 24XX XXXX 1234 &nbsp; Statement Date: 14/11/2026 &nbsp; Billing Period: 15/10/2026 - 14/11/2026<br>Payment Due Date 04/12/2026 &nbsp; Total Dues ${m2(close)} &nbsp; Minimum Amount Due 510.00<br>Credit Limit 3,00,000 &nbsp; Available Credit Limit 2,89,909</p>
<h2>Account Summary</h2><table><tr><th class="r">Opening<br>Balance</th><th class="r">Payment/<br>Credits</th><th class="r">Purchase/<br>Debits</th><th class="r">Finance<br>Charges</th><th class="r">Total<br>Dues</th></tr><tr><td class="r">${m2(open)}</td><td class="r">${m2(18487.40)}</td><td class="r">${m2(10125.87)}</td><td class="r">0.00</td><td class="r">${m2(close)}</td></tr></table>
<h2>Domestic Transactions</h2>${table([{ h: 'Date' }, { h: 'Transaction Description' }, { h: 'Reward Points', r: 1 }, { h: 'Amount (in Rs.)', r: 1 }], rows.map(x => [ddmmyyyy(x.date), x.desc, x.pts, m2(x.a) + (x.a > 0 ? ' Cr' : '')]))}
<p class="small">Reward Points Summary: Opening 1,204 Earned 64 Redeemed 0 Closing 1,268</p>`);
  emit('S19-in-hdfc-card-reward-points', html, rows, { card: true });
}

// S20 Amex US: horizontal summary with operators, payments negative, per-cardmember new charges, fees/interest sections with totals
{
  const open = 2318.44;
  const pay = [{ date: '2026-11-08', desc: 'ONLINE PAYMENT - THANK YOU', a: 2318.44 }, { date: '2026-11-12', desc: 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA CREDIT', a: 42.18 }];
  const c1 = [{ date: '2026-11-01', desc: 'DELTA AIR LINES ATLANTA GA', a: -612.40 }, { date: '2026-11-04', desc: 'UBER TRIP HELP.UBER.COM CA', a: -38.22 }, { date: '2026-11-15', desc: 'BLUE BOTTLE COFFEE OAKLAND CA', a: -9.75 }];
  const c2 = [{ date: '2026-11-06', desc: 'WHOLEFDS OAK 10155 OAKLAND CA', a: -143.61 }, { date: '2026-11-21', desc: 'APPLE.COM/BILL CUPERTINO CA', a: -2.99 }];
  const fees = [{ date: '2026-11-25', desc: 'LATE PAYMENT FEE', a: -40.00 }];
  const rows = [...pay, ...c1, ...c2, ...fees];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const t = l => l.map(x => [mmdd(x.date) + '/26', x.desc, x.a > 0 ? '-$' + m2(x.a) : '$' + m2(x.a)]);
  const html = page('S20', `<h1>American Express Gold Card</h1><p>Closing Date 11/26/26 &nbsp; Account Ending 9-41005</p>
<table><tr><th>Previous Balance</th><th>Payments/Credits</th><th>New Charges</th><th>Fees</th><th>Interest Charged</th><th>New Balance</th></tr><tr><td>$${m2(open)}</td><td>-$${m2(sum(pay))}</td><td>+$${m2(-sum([...c1, ...c2]))}</td><td>+$40.00</td><td>+$0.00</td><td>=$${m2(close)}</td></tr></table>
<div class="box">Minimum Payment Due $${m2(Math.max(40, close * 0.02))} &nbsp; Payment Due Date 12/21/26 &nbsp; Pay Over Time Limit $35,000.00</div>
<h2>Payments and Credits</h2><b>Summary</b>${table([{ h: '' }, { h: '', r: 1 }], [['Payments', '-$' + m2(2318.44)], ['Credits', '-$' + m2(42.18)], ['Total Payments and Credits', '-$' + m2(sum(pay))]])}
<b>Detail</b>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], t(pay))}
<div class="pb"></div><h2>New Charges</h2><b>Summary</b>${table([{ h: '' }, { h: '', r: 1 }], [['JANE DOE Card Ending 9-41005', '$' + m2(-sum(c1))], ['JOHN DOE Card Ending 9-42003', '$' + m2(-sum(c2))], ['Total New Charges', '$' + m2(-sum([...c1, ...c2]))]])}
<b>Detail</b><br>JANE DOE Card Ending 9-41005${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], t(c1))}JOHN DOE Card Ending 9-42003${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], t(c2))}
<h2>Fees</h2>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], [...t(fees), ['', 'Total Fees for this Period', '$40.00']])}
<h2>Interest Charged</h2>${table([{ h: '' }, { h: '', r: 1 }], [['Total Interest Charged for this Period', '$0.00']])}
<h2>2026 Fees and Interest Totals Year-to-Date</h2>${table([{ h: '' }, { h: 'Amount', r: 1 }], [['Total Fees in 2026', '$80.00'], ['Total Interest in 2026', '$0.00']])}`);
  emit('S20-us-amex-two-cardmembers-fees', html, rows, { card: true });
}

// S21 Lloyds UK: Money In before Money Out, Type codes column, "03 Nov 26" dates
{
  const open = 1204.55;
  const rows = [{ date: '2026-11-03', desc: 'TESCO STORES 3297', type: 'DEB', a: -41.20 }, { date: '2026-11-04', desc: 'NORTHWIND LTD SALARY', type: 'BGC', a: 2250.00 }, { date: '2026-11-05', desc: 'BRITISH GAS', type: 'DD', a: -88.00 }, { date: '2026-11-09', desc: 'S SMITH RENT', type: 'FPO', a: -900.00 }, { date: '2026-11-11', desc: 'A JONES', type: 'FPI', a: 20.00 }, { date: '2026-11-16', desc: 'LNK CASH 12 HIGH ST', type: 'CPT', a: -50.00 }, { date: '2026-11-23', desc: 'NEW BALANCE MANCHESTER', type: 'DEB', a: -74.99 }, { date: '2026-11-28', desc: 'CLUB LLOYDS FEE', type: 'PAY', a: -3.00 }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S21', `<h1>Lloyds Bank</h1><p>Classic Account<br>01 November 2026 to 30 November 2026<br>Sort code 30-94-57 &nbsp; Account number 12345678</p>
<div class="box">Balance on 01 November 2026 £${m2(open)} &nbsp; Money In £${m2(sum(rows.filter(x => x.a > 0)))} &nbsp; Money Out £${m2(-sum(rows.filter(x => x.a < 0)))} &nbsp; Balance on 30 November 2026 £${m2(close)}</div>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Type' }, { h: 'Money In (£)', r: 1 }, { h: 'Money Out (£)', r: 1 }, { h: 'Balance (£)', r: 1 }], r.map(x => [dMonYY(x.date), x.desc, x.type, x.a > 0 ? m2(x.a) : 'blank', x.a < 0 ? m2(x.a) : 'blank', m2(x.bal)]).map(v => v.map(c => c === 'blank' ? '' : c)))}`);
  emit('S21-uk-lloyds-money-in-first-type-codes', html, rows);
}

// S22 Santander UK: "1st Nov" dates, brought forward from previous statement
{
  const open = 640.12;
  const rows = [{ date: '2026-11-01', desc: 'CARD PAYMENT TO ASDA STORES ON 30-10', a: -62.18 }, { date: '2026-11-02', desc: 'DIRECT DEBIT PAYMENT TO EE LIMITED REF 1122', a: -36.00 }, { date: '2026-11-05', desc: 'BANK GIRO CREDIT REF ACME PLC PAY', a: 1980.44 }, { date: '2026-11-12', desc: 'STANDING ORDER VIA FASTER PAYMENT TO LANDLORD', a: -825.00 }, { date: '2026-11-22', desc: 'CARD PAYMENT TO TRAINLINE.COM ON 21-11', a: -48.60 }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S22', `<h1>Santander</h1><p>Everyday Current Account<br>Your account summary for 1st Nov 2026 to 30th Nov 2026</p>
<div class="box">Balance brought forward from 31st Oct Statement £${m2(open)}<br>Total money in: £${m2(1980.44)}<br>Total money out: £${m2(-sum(rows.filter(x => x.a < 0)))}<br>Your balance at close of business 30th Nov 2026 £${m2(close)}</div>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Money in', r: 1 }, { h: 'Money out', r: 1 }, { h: 'Balance', r: 1 }], [['', 'Balance brought forward', '', '', m2(open)], ...r.map(x => [ord(d(x.date).d) + ' Nov', x.desc, x.a > 0 ? m2(x.a) : '', x.a < 0 ? m2(x.a) : '', m2(x.bal)])])}`);
  emit('S22-uk-santander-ordinal-dates', html, rows);
}

// S23 ANZ Australia: totals at end of page, balance only some rows, "Blank" balance column
{
  const open = 3150.00;
  const rows = []; const base = [['EFTPOS WOOLWORTHS 3312 MELBOURNE', -84.30], ['PAYMENT FROM ACME PTY LTD SALARY', 2420.00], ['ANZ INTERNET BANKING BPAY TELSTRA', -89.00], ['VISA DEBIT PURCHASE CARD 4410 MYKI', -40.00], ['TRANSFER TO CBA PAYID J SMITH', -300.00]];
  for (let i = 0; i < 20; i++) { const [desc, a] = base[i % 5]; rows.push({ date: `2026-11-${String(1 + i + (i > 9 ? 2 : 0)).padStart(2, '0')}`, desc, a }); }
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const line = x => [dMon(x.date).toUpperCase(), x.desc, x.a < 0 ? m2(x.a) : 'blank', x.a > 0 ? m2(x.a) : 'blank', m2(x.bal)].map(c => c === 'blank' ? '' : c);
  const cols = [{ h: 'Date' }, { h: 'Transaction Details' }, { h: 'Withdrawals ($)', r: 1 }, { h: 'Deposits ($)', r: 1 }, { h: 'Balance ($)', r: 1 }];
  const p1 = r.slice(0, 10), p2 = r.slice(10);
  const tot = l => ['', 'TOTALS AT END OF PAGE', '$' + m2(-sum(l.filter(x => x.a < 0))), '$' + m2(sum(l.filter(x => x.a > 0))), ''];
  const html = page('S23', `<h1>ANZ Access Advantage Statement</h1><p>Statement Period 01 Nov 2026 to 30 Nov 2026<br>Branch Number (BSB) 013-123 &nbsp; Account Number 1234-56789</p>
<div class="box">Opening Balance: $${m2(open)} &nbsp; Total Deposits: $${m2(sum(rows.filter(x => x.a > 0)))} &nbsp; Total Withdrawals: $${m2(-sum(rows.filter(x => x.a < 0)))} &nbsp; Closing Balance: $${m2(close)}</div>
${table(cols, [['01 NOV', 'OPENING BALANCE', '', '', m2(open)], ...p1.map(line), tot(p1)])}<div class="pb"></div>${table(cols, [...p2.map(line), tot(p2), ['', 'TOTALS AT END OF PERIOD', '$' + m2(-sum(rows.filter(x => x.a < 0))), '$' + m2(sum(rows.filter(x => x.a > 0))), ''], ['30 NOV', 'CLOSING BALANCE', '', '', m2(close)]])}`);
  emit('S23-au-anz-totals-end-of-page', html, rows);
}

// S24 BoA checking: sections with subtotals, card-number subheadings, "Daily ledger balances" grid, no running balance
{
  const open = 6420.18;
  const dep = [{ date: '2026-11-07', desc: 'ACME INC DES:PAYROLL ID:XXXXX1234 INDN:DOE,JANE CO ID:XXXXX5678 PPD', a: 2604.11 }, { date: '2026-11-21', desc: 'ACME INC DES:PAYROLL ID:XXXXX1234 INDN:DOE,JANE CO ID:XXXXX5678 PPD', a: 2604.11 }, { date: '2026-11-24', desc: 'Online Banking transfer from SAV 4421 Confirmation# 1234567890', a: 750.00 }];
  const wd = [{ date: '2026-11-02', desc: 'CHECKCARD 1101 COSTCO WHSE #0412 SEATTLE WA', a: -214.66 }, { date: '2026-11-03', desc: 'CHECKCARD 1102 PCC NATURAL MARKETS SEATTLE WA', a: -58.19 }, { date: '2026-11-10', desc: 'Zelle payment to JOHN SMITH Conf# a1b2c3', a: -120.00 }, { date: '2026-11-15', desc: 'PUGET SOUND ENER DES:BILLPAY ID:XXXXX4410', a: -133.70 }, { date: '2026-11-18', desc: 'Online Banking transfer to SAV 4421 Confirmation# 2234567890', a: -1000.00 }, { date: '2026-11-28', desc: 'BKOFAMERICA ATM 11/28 #000004410 WITHDRWL SEATTLE WA', a: -200.00 }];
  const chk = [{ date: '2026-11-12', desc: 'Check 512', a: -1850.00 }];
  const fee = [{ date: '2026-11-30', desc: 'Monthly Maintenance Fee', a: -12.00 }];
  const all = [...dep, ...wd, ...chk, ...fee];
  const close = Math.round((open + sum(all)) * 100) / 100;
  const sec = (title, list, total, sub) => `<h2>${title}</h2>` + table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], [...(sub ? [['', sub, '']] : []), ...list.map(x => [mmdd(x.date) + '/26', x.desc, (x.a < 0 ? '-' : '') + m2(x.a)]), ['', '<b>' + total + '</b>', '<b>' + (sum(list) < 0 ? '-' : '') + '$' + m2(sum(list)) + '</b>']]);
  const html = page('S24', `<h1>Bank of America Advantage Plus Banking</h1><p>for November 1, 2026 to November 30, 2026 &nbsp; Account number: 0000 1234 5678</p>
<div class="box"><b>Account summary</b>${table([{ h: '' }, { h: '', r: 1 }], [['Beginning balance on November 1, 2026', '$' + m2(open)], ['Deposits and other additions', m2(sum(dep))], ['Withdrawals and other subtractions', '-' + m2(-sum(wd))], ['Checks', '-' + m2(1850)], ['Service fees', '-12.00'], ['Ending balance on November 30, 2026', '$' + m2(close)]])}</div>
${sec('Deposits and other additions', dep, 'Total deposits and other additions')}
${sec('Withdrawals and other subtractions', wd, 'Total withdrawals and other subtractions', 'Card account # XXXX XXXX XXXX 4410')}
<h2>Checks</h2>${table([{ h: 'Date' }, { h: 'Check #' }, { h: 'Amount', r: 1 }], [['11/12/26', '512', '-1,850.00'], ['', '<b>Total checks</b>', '<b>-$1,850.00</b>']])}
${sec('Service fees', fee, 'Total service fees')}
<h2>Daily ledger balances</h2>${table([{ h: 'Date' }, { h: 'Balance ($)', r: 1 }, { h: 'Date' }, { h: 'Balance ($)', r: 1 }, { h: 'Date' }, { h: 'Balance ($)', r: 1 }], [['11/02', m2(open - 214.66), '11/03', m2(open - 214.66 - 58.19), '11/07', m2(open - 272.85 + 2604.11)]])}`);
  emit('S24-us-boa-sections-checks-ledger', html, all);
}

// S25 TD Canada: date column after amounts (documented limit: must not be green if rows are lost)
{
  const open = 2210.00;
  const rows = [{ date: '2026-11-03', desc: 'TFR-TO C/C', a: -400 }, { date: '2026-11-06', desc: 'PAYROLL DEP ACME', a: 1650.42 }, { date: '2026-11-08', desc: 'GC 1234-WITHDRAW', a: -100 }, { date: '2026-11-15', desc: 'BELL CANADA BPY', a: -84.75 }, { date: '2026-11-30', desc: 'MONTHLY ACCOUNT FEE', a: -16.95 }];
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const html = page('S25', `<h1>TD Canada Trust</h1><p>Statement of Account &nbsp; OCT 31/26 - NOV 30/26<br>TD Unlimited Chequing Account</p>
${table([{ h: 'DESCRIPTION' }, { h: 'WITHDRAWALS', r: 1 }, { h: 'DEPOSITS', r: 1 }, { h: 'DATE' }, { h: 'BALANCE', r: 1 }], [['BALANCE FORWARD', '', '', 'OCT31', m2(open)], ...r.map(x => [x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', MON[d(x.date).m - 1].toUpperCase() + String(d(x.date).d).padStart(2, '0'), m2(x.bal)])])}`);
  emit('S25-ca-td-date-after-amounts', html, rows);
}

// S26 Card in credit at the start, no payments, refund (overpaid card)
{
  const open = -25.00; // 25.00 CR: bank owes cardholder
  const rows = [{ date: '2026-11-04', desc: 'COSTCO GAS #0412 SEATTLE WA', a: -52.18 }, { date: '2026-11-09', desc: 'REI #12 SEATTLE WA', a: -189.95 }, { date: '2026-11-12', desc: 'REI #12 SEATTLE WA RETURN', a: 64.95 }, { date: '2026-11-20', desc: 'SEATTLE CITY LIGHT', a: -96.30 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S26', `<h1>Alaska Airlines Visa Signature</h1><p>Statement Closing Date 11/24/2026 &nbsp; Account ending 7790</p>
<div class="box">Previous Balance $25.00 CR<br>Payments and Other Credits -$64.95<br>Purchases and Adjustments +$338.43<br>New Balance $${m2(close)}<br>Minimum Payment Due $25.00 &nbsp; Payment Due Date 12/19/2026</div>
${table([{ h: 'Trans Date' }, { h: 'Post Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows.map(x => [mmdd(x.date), mmdd(x.date), x.desc, x.a > 0 ? '-' + m2(x.a) : m2(x.a)]))}`);
  emit('S26-us-card-opening-credit-no-payment', html, rows, { card: true });
}

// S27 NatWest UK: "Paid In / Withdrawn", brought forward row, balance only at end of day, 2 pages repeated headings
{
  const open = 98.20;
  const rows = []; const base = [['Card Transaction 4410 15NOV26 TESCO EXPRESS', -12.45], ['Automated Credit NORTHWIND LTD SALARY', 1890.00], ['Direct Debit SKY DIGITAL', -46.00], ['OnLine Transaction J SMITH RENT VIA MOBILE - PYMT', -700.00], ['Card Transaction 4410 COSTA COFFEE', -3.85], ['Cash Withdrawal LNK HIGH ST', -40.00]];
  for (let i = 0; i < 24; i++) { const [desc, a] = base[i % 6]; rows.push({ date: `2026-11-${String(2 + Math.floor(i * 1.1)).padStart(2, '0')}`, desc, a }); }
  const r = run(open, rows); const close = r[r.length - 1].bal;
  const line = (x, i, l) => [i > 0 && l[i - 1].date === x.date ? '' : dMon(x.date) + ' 2026', x.desc, x.a > 0 ? m2(x.a) : '', x.a < 0 ? m2(x.a) : '', i + 1 < l.length && l[i + 1].date === x.date ? '' : m2(x.bal) + (x.bal < 0 ? ' OD' : '')];
  const cols = [{ h: 'Date' }, { h: 'Description' }, { h: 'Paid In(£)', r: 1 }, { h: 'Withdrawn(£)', r: 1 }, { h: 'Balance(£)', r: 1 }];
  const html = page('S27', `<h1>NatWest</h1><p>Select Account &nbsp; Period Covered 01 NOV 2026 to 30 NOV 2026<br>Sort Code 60-12-34 Account No 12345678</p>
<div class="box">Previous Balance £${m2(open)} &nbsp; Paid Out £${m2(-sum(rows.filter(x => x.a < 0)))} &nbsp; Paid In £${m2(sum(rows.filter(x => x.a > 0)))} &nbsp; New Balance £${m2(close)}</div>
${table(cols, [['01 NOV 2026', 'BROUGHT FORWARD', '', '', m2(open)], ...r.slice(0, 12).map(line)])}<div class="pb"></div>${table(cols, [['', 'BROUGHT FORWARD', '', '', m2(r[11].bal)], ...r.slice(12).map(line)])}`);
  emit('S27-uk-natwest-2page-bf-endofday', html, rows);
}

// S28 Credit union line of credit (not HELOC): single Amount column signed from the borrower's side, balance owed
{
  const open = 4200.00;
  const rows = [{ date: '2026-11-03', desc: 'Advance To Share Draft 0010', a: -500.00 }, { date: '2026-11-15', desc: 'Payment From Share Draft 0010', a: 250.00 }, { date: '2026-11-30', desc: 'Interest Charged', a: -38.12 }];
  let b = open; const rr = rows.map(x => ({ ...x, bal: (b = Math.round((b - x.a) * 100) / 100) }));
  const html = page('S28', `<h1>Summit Credit Union</h1><p>Statement Period 11/01/2026 - 11/30/2026</p><h2>Personal Line of Credit 0060</h2><p>Credit Limit $10,000.00 &nbsp; Annual Percentage Rate 11.75%</p>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }, { h: 'Balance', r: 1 }], [['11/01', 'Previous Balance', '', m2(open)], ...rr.map(x => [mmdd(x.date), x.desc, x.a > 0 ? '-' + m2(x.a) : m2(x.a), m2(x.bal)])])}
<p>Minimum Payment Due $100.00 &nbsp; Payment Due Date 12/15/2026</p>`);
  emit('S28-cu-line-of-credit-signed-owed', html, rows, { liability: true });
}

fs.writeFileSync(DIR + 'expected.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length + ' statements in expected.json');
