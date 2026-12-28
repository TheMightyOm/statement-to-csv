// Writes HTML statements to pdf/src and expectations to pdf/*.json. Then run make-pdfs.sh (headless Chrome).
import fs from 'fs';
const dir = new URL('./pdf/', import.meta.url).pathname;
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const css = `body{font-family:Helvetica,Arial,sans-serif;font-size:10px;margin:28px}table{border-collapse:collapse;width:100%}th{text-align:left;border-bottom:1px solid #000;padding:3px}td{padding:3px;vertical-align:top}td.n,th.n{text-align:right;white-space:nowrap}h1{font-size:15px}h2{font-size:12px;margin-top:14px}.box{display:flex;gap:40px;border:1px solid #888;padding:8px;margin:8px 0}.box div{display:flex;flex-direction:column}`;
const write = (name, html, meta) => { fs.writeFileSync(dir + 'src/' + name + '.html', `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`); fs.writeFileSync(dir + name + '.json', JSON.stringify(meta, null, 1)); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 1. Credit union checking, ~48 rows over 3 pages, repeated thead, two-line descriptions, running balance.
{
  const merch = ['KROGER #0412 COLUMBUS OH', 'SPEEDWAY 3321 DUBLIN OH', 'AMAZON MKTPLACE PMTS', 'CHIPOTLE 1123', 'AEP OHIO ELECTRIC BILL', 'NETFLIX.COM', 'CVS/PHARMACY #0921', 'COSTCO WHSE #0388'];
  let bal = 1422.18; const open = bal; const exp = []; let rows = '';
  for (let i = 0; i < 48; i++) {
    const day = 1 + Math.floor(i * 30 / 48); const d = `11/${String(day).padStart(2, '0')}/2025`;
    let a, desc, sub;
    if (i % 11 === 3) { a = 1688.42; desc = 'ACH Deposit ACME MANUFACTURING'; sub = 'PAYROLL PPD 000123'; }
    else if (i % 17 === 9) { a = -(150 + Math.round(rnd() * 500)); desc = 'Share Draft #' + (2200 + i); sub = ''; }
    else { a = -Math.round((3 + rnd() * 140) * 100) / 100; desc = 'POS Debit ' + merch[i % merch.length]; sub = 'Card 8812 ' + d.slice(0, 5); }
    bal = Math.round((bal + a) * 100) / 100; exp.push([d.slice(6) + '-' + d.slice(0, 2) + '-' + d.slice(3, 5), a]);
    rows += `<tr><td>${d}</td><td>${desc}${sub ? '<br>' + sub : ''}</td><td class="n">${a < 0 ? m(a) : ''}</td><td class="n">${a > 0 ? m(a) : ''}</td><td class="n">${m(bal)}</td></tr>`;
  }
  write('cu-3page-repeated-thead', `<h1>Buckeye Community Credit Union</h1><p>Statement Period 11/01/2025 - 11/30/2025<br>Member 0045123 &nbsp; Share Draft Checking - 10</p>
  <p>Beginning Balance $${m(open)}<br>Ending Balance $${m(bal)}</p>
  <table><thead><tr><th>Date</th><th>Description</th><th class="n">Withdrawals</th><th class="n">Deposits</th><th class="n">Balance</th></tr></thead><tbody>${rows}</tbody></table>`, { exp, expect: 'green' });
}
// 2. NatWest-style UK: Date | Type | Description | Paid In | Withdrawn | Balance, BROUGHT FORWARD, dates once per day.
{
  const days = [['03 NOV 2025', [['POS', 'TESCO STORES 2231 LONDON', -23.40], ['D/D', 'TV LICENCE MBP', -14.50]]], ['07 NOV 2025', [['BAC', 'ACME LTD SALARY', 2310.00]]], ['10 NOV 2025', [['OTR', 'RENT TO J BROWN', -950.00], ['POS', 'SAINSBURYS S/MKT', -44.81], ['CHG', 'ARRANGED OVERDRAFT FEE', -5.00]]], ['18 NOV 2025', [['ATM', 'CASH NOTEMACHINE', -40.00]]]];
  let bal = 210.15; const open = bal; let rows = `<tr><td>01 NOV 2025</td><td></td><td>BROUGHT FORWARD</td><td></td><td></td><td class="n">${m(bal)}</td></tr>`; const exp = [];
  for (const [d, list] of days) list.forEach(([t, s, a], i) => { bal = Math.round((bal + a) * 100) / 100; exp.push(['2025-11-' + d.slice(0, 2), a]); rows += `<tr><td>${i ? '' : d}</td><td>${t}</td><td>${s}</td><td class="n">${a > 0 ? m(a) : ''}</td><td class="n">${a < 0 ? m(a) : ''}</td><td class="n">${i === list.length - 1 ? m(bal) : ''}</td></tr>`; });
  write('uk-natwest-brought-forward', `<h1>NatWest</h1><p>Select Account &nbsp; Statement period 01 NOV 2025 to 30 NOV 2025<br>Sort Code 60-00-01 &nbsp; Account Number 12345678</p><p>Previous Balance £${m(open)} &nbsp;&nbsp; New Balance £${m(bal)}</p>
  <table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th class="n">Paid In(£)</th><th class="n">Withdrawn(£)</th><th class="n">Balance(£)</th></tr></thead><tbody>${rows}</tbody></table>`, { exp, expect: 'green' });
}
// 3/4. Capital One-style card with a horizontal payment box; variant b adds a savings cross-sell line.
for (const v of ['a', 'b']) {
  const rows = [['Nov 22', 'CAPITAL ONE AUTOPAY PYMT', -325.00], ['Nov 23', 'SHELL OIL 57444 RICHMOND VA', 44.12], ['Nov 29', 'WEGMANS #112 RICHMOND VA', 102.65], ['Dec 3', 'AMAZON.COM*AB12CD AMZN.COM/BILLWA', 29.99], ['Dec 9', 'AMAZON.COM*AB12CD REFUND', -29.99], ['Dec 14', 'HULU 877-8244858 CA', 17.99]];
  const prev = 325.00; const nb = Math.round((prev + rows.reduce((a, r) => a + r[2], 0)) * 100) / 100;
  const exp = rows.map(r => ['2025-' + ({ Nov: '11', Dec: '12' })[r[0].slice(0, 3)] + '-' + r[0].slice(4).padStart(2, '0'), -r[2]]);
  write('card-capone-horizontal-box-' + v, `<h1>Quicksilver Card | Visa Signature ending in 4412</h1><p>Nov 20, 2025 - Dec 19, 2025 | 30 days in Billing Cycle</p>
  <div class="box"><div><span>Payment Due Date</span><b>Jan 14, 2026</b></div><div><span>New Balance</span><b>$${m(nb)}</b></div><div><span>Minimum Payment Due</span><b>$25.00</b></div></div>
  ${v === 'b' ? '<p>Grow your savings with a 360 Performance Savings account: 3.70% APY, no fees or minimums.</p>' : ''}
  <h2>Account Summary</h2><p>Previous Balance $${m(prev)}<br>New Balance = $${m(nb)}</p>
  <h2>Transactions</h2><table><thead><tr><th>Trans Date</th><th>Description</th><th class="n">Amount</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2] < 0 ? '- ' : ''}$${m(r[2])}</td></tr>`).join('')}</tbody></table>`, { exp, choice: 'negative', expect: 'green' });
}
// 5. Australian Westpac-style: Debit/Credit/Balance, opening/closing summary, a two-line description.
{
  const rows = [['02/12/25', 'DEPOSIT ONLINE 1234567 FROM SAVINGS', 300.00], ['04/12/25', 'EFTPOS COLES 0412 SYDNEY', -88.40], ['08/12/25', 'BPAY ORIGIN ENERGY', -212.33], ['15/12/25', 'SALARY ACME PTY LTD', 2450.00], ['19/12/25', 'MONTHLY PLAN FEE', -5.00]];
  let bal = 124.10; const open = bal; const exp = []; let tr = '';
  for (const [d, s, a] of rows) { bal = Math.round((bal + a) * 100) / 100; exp.push(['20' + d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2), a]); tr += `<tr><td>${d}</td><td>${s}</td><td class="n">${a < 0 ? m(a) : ''}</td><td class="n">${a > 0 ? m(a) : ''}</td><td class="n">${m(bal)}</td></tr>`; }
  write('au-westpac-choice', `<h1>Westpac Choice</h1><p>BSB 032-000 Account 123456<br>Statement period 01/12/25 to 20/12/25</p><p>Opening Balance $${m(open)} &nbsp; Closing Balance $${m(bal)}</p>
  <table><thead><tr><th>Date</th><th>Transaction Description</th><th class="n">Debit</th><th class="n">Credit</th><th class="n">Balance</th></tr></thead><tbody>${tr}</tbody></table>`, { exp, expect: 'green' });
}
// 6. US bank, MM/DD dates without a year (year from period), signed amount + balance. Used for the year/flip re-read test on the page.
{
  const rows = [['11/03', 'ACH CREDIT ACME PAYROLL', 1500.00], ['11/05', 'CHECKCARD SAFEWAY 1234', -62.30], ['11/12', 'ONLINE PMT CITI CARD', -400.00], ['11/20', 'ATM WITHDRAWAL', -60.00]];
  let bal = 300.00; const open = bal; const exp = []; let tr = '';
  for (const [d, s, a] of rows) { bal = Math.round((bal + a) * 100) / 100; exp.push(['2025-' + d.replace('/', '-'), a]); tr += `<tr><td>${d}</td><td>${s}</td><td class="n">${a < 0 ? '-' : ''}${m(a)}</td><td class="n">${m(bal)}</td></tr>`; }
  write('us-mmdd-year-from-period', `<h1>Main Street Bank</h1><p>Basic Checking ...4410<br>Statement period 11/01/25 through 11/30/25</p><p>Beginning balance $${m(open)}<br>Ending balance $${m(bal)}</p>
  <table><thead><tr><th>Date</th><th>Description</th><th class="n">Amount</th><th class="n">Balance</th></tr></thead><tbody>${tr}</tbody></table>`, { exp, expect: 'green' });
}
