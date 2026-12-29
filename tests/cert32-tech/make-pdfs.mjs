// Builds cert32 HTML statements, prints them to PDF with headless Chrome, and writes the expected rows.
// Run: node tests/cert32-tech/make-pdfs.mjs   (needs Google Chrome in /Applications)
import fs from 'fs';
import { execFileSync } from 'child_process';
const dir = new URL('./pdf/', import.meta.url).pathname;
fs.mkdirSync(dir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const f2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = v => Math.round(v * 100) / 100;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const css = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;margin:0;color:#111} @page{size:Letter;margin:14mm}
 table{border-collapse:collapse;width:100%} th{text-align:left;font-weight:bold;border-bottom:1px solid #444;padding:3px 4px} td{padding:3px 4px;vertical-align:top}
 .n{text-align:right;white-space:nowrap} .d{width:62px;white-space:nowrap} .desc{width:300px} h1{font-size:14pt;margin:0 0 4px} h2{font-size:11pt;margin:14px 0 4px} .sum td{padding:1px 4px}`;
const out = [];
function emit(id, title, kind, html, expect, extra = {}) {
  const h = `${dir}${id}.html`, p = `${dir}${id}.pdf`;
  fs.writeFileSync(h, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`);
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, `file://${h}`], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  out.push({ id, title, kind, file: `${id}.pdf`, expect, ...extra });
}

// ---------------------------------------------------------------- H1 US card, 2+ pages (thead repeats), wrapped merchant names
{
  const merchants = ['AMAZON.COM*2K4LM8 AMZN.COM/BILL WA', 'STARBUCKS STORE 01234 SEATTLE WA', 'SHELL OIL 57444212345 BELLEVUE WA', 'SAFEWAY #1552 BELLEVUE WA', 'UBER *TRIP HELP.UBER.COM CA',
    'TST* PIKE PLACE CHOWDER - SEATTLE SEATTLE WA', 'NETFLIX.COM LOS GATOS CA', 'COSTCO WHSE #0001 ISSAQUAH WA', 'SQ *MOXIE COFFEE CO - CAPITOL HILL LONG DESCRIPTION SEATTLE WA', 'REI #11 SEATTLE WA'];
  const rows = []; let d = new Date(Date.UTC(2026, 9, 27));
  for (let i = 0; i < 52; i++) { d = new Date(d.getTime() + (rnd() < 0.55 ? 864e5 * Math.floor(rnd() * 2) : 0)); if (d.getUTCMonth() === 10 && d.getUTCDate() > 25) break;
    const m = pick(merchants); const amt = r2(3 + rnd() * 180); rows.push({ date: d.toISOString().slice(0, 10), desc: m, amt }); }
  rows.splice(6, 0, { date: rows[6].date, desc: 'PAYMENT - THANK YOU', amt: -1500.00 });
  rows.splice(20, 0, { date: rows[20].date, desc: 'AMAZON.COM*2K4LM8 RETURN AMZN.COM/BILL WA', amt: -42.99 });
  const prev = 1500.00, sum = r2(rows.reduce((s, r) => s + r.amt, 0)), nb = r2(prev + sum);
  const md = s => s.slice(5, 7) + '/' + s.slice(8, 10);
  const pays = rows.filter(r => r.amt < 0).reduce((s, r) => s + r.amt, 0), buys = rows.filter(r => r.amt > 0).reduce((s, r) => s + r.amt, 0);
  emit('H1', 'HTML/PDF US card, 2+ pages, repeated thead, wrapped merchants', 'card', `
   <h1>Example Bank Preferred Rewards Visa</h1><div>Account ending 4410</div><div>Statement period 10/27/2026 - 11/25/2026</div>
   <table class="sum" style="width:60%;margin:8px 0"><tr><td>Previous Balance</td><td class="n">$${f2(prev)}</td></tr><tr><td>Payments and Credits</td><td class="n">-$${f2(pays)}</td></tr>
   <tr><td>Purchases</td><td class="n">+$${f2(buys)}</td></tr><tr><td>New Balance</td><td class="n">$${f2(nb)}</td></tr><tr><td>Minimum Payment Due</td><td class="n">$40.00</td></tr><tr><td>Payment Due Date</td><td class="n">12/20/2026</td></tr><tr><td>Credit Limit</td><td class="n">$12,000.00</td></tr></table>
   <h2>Transactions</h2><table><thead><tr><th class="d">Trans Date</th><th class="d">Post Date</th><th class="desc">Description</th><th class="n">Amount</th></tr></thead><tbody>
   ${rows.map(r => `<tr><td class="d">${md(r.date)}</td><td class="d">${md(r.date)}</td><td class="desc">${r.desc}</td><td class="n">${r.amt < 0 ? '-' : ''}${f2(r.amt)}</td></tr>`).join('')}
   </tbody></table><p>Total fees charged in 2026 $0.00<br>Total interest charged in 2026 $0.00</p>`, rows.map(r => ({ date: r.date, amt: r.amt })));
}

// ---------------------------------------------------------------- H2 UK current account, 2 pages, b/f c/f rows, once-a-day dates
{
  const items = [['DD', 'BRITISH GAS SERVICES LTD', -1], ['CARD PAYMENT TO', 'TESCO STORES 3021 ON 01 NOV', -1], ['FASTER PAYMENT', 'FROM J SMITH REF DINNER', 1], ['DD', 'THAMES WATER UTILITIES', -1], ['CARD PAYMENT TO', 'PRET A MANGER LONDON', -1], ['SO', 'RENT FLAT 4 ORCHARD COURT', -1], ['CASH', 'NOTEMACHINE 12:44 03NOV', -1]];
  const rows = []; let bal = 1543.20, day = 1;
  const html = [];
  const MON = 'Nov';
  html.push(`<tr><td class="d">01 ${MON} 26</td><td class="desc">BALANCE BROUGHT FORWARD</td><td class="n"></td><td class="n"></td><td class="n">${f2(bal)}</td></tr>`);
  for (let i = 0; i < 60 && day <= 29; i++) {
    const n = 1 + Math.floor(rnd() * 3); day += 1 + Math.floor(rnd() * 2); if (day > 29) break;
    const date = `2026-11-${String(day).padStart(2, '0')}`;
    for (let k = 0; k < n; k++) {
      const it = pick(items); const amt = r2((it[2] > 0 ? 20 + rnd() * 300 : -(4 + rnd() * 140)) * 1);
      if (i === 3 && k === 0) { rows.push({ date, amt: 2450.00 }); bal = r2(bal + 2450); html.push(`<tr><td class="d">${String(day).padStart(2, '0')} ${MON} 26</td><td class="desc">BGC<br>ACME LTD SALARY</td><td class="n"></td><td class="n">2,450.00</td><td class="n">${k === n - 1 ? f2(bal) : ''}</td></tr>`); continue; }
      rows.push({ date, amt }); bal = r2(bal + amt);
      html.push(`<tr><td class="d">${k === 0 ? String(day).padStart(2, '0') + ' ' + MON + ' 26' : ''}</td><td class="desc">${it[0]}<br>${it[1]}</td><td class="n">${amt < 0 ? f2(amt) : ''}</td><td class="n">${amt > 0 ? f2(amt) : ''}</td><td class="n">${k === n - 1 ? f2(bal) + (bal < 0 ? ' D' : '') : ''}</td></tr>`);
    }
  }
  html.push(`<tr><td class="d">30 ${MON} 26</td><td class="desc">BALANCE CARRIED FORWARD</td><td class="n"></td><td class="n"></td><td class="n">${f2(bal)}</td></tr>`);
  emit('H2', 'HTML/PDF UK current account, multi-page, two-line details, b/f c/f', 'bank', `
   <h1>Example Bank plc</h1><div>Sort code 40-12-34 &nbsp; Account number 71234567</div><div>Your Statement: 1 November 2026 to 30 November 2026</div>
   <h2>Your account</h2><table><thead><tr><th class="d">Date</th><th class="desc">Payment type and details</th><th class="n">Paid out</th><th class="n">Paid in</th><th class="n">Balance</th></tr></thead><tbody>${html.join('')}</tbody></table>`, rows.map(r => ({ date: r.date, amt: r.amt })));
}

// ---------------------------------------------------------------- H3 Canadian chequing, heading only on page 1 (separate tables), opening/closing rows
{
  const descs = ['Interac e-Transfer - M. Roy', 'Contactless Interac purchase - LOBLAWS 1043', 'Pre-authorized payment - HYDRO OTTAWA', 'Online Banking transfer - 4410', 'Payroll Deposit ACME CANADA INC', 'Interac purchase - SHOPPERS DRUG MART 0921', 'Monthly fee'];
  let bal = 3120.44; const rows = []; const tr = [];
  for (let i = 0; i < 46; i++) { const day = 1 + Math.floor(i * 29 / 46); const ds = descs[Math.floor(rnd() * descs.length)]; const amt = /Deposit|e-Transfer/.test(ds) ? r2(50 + rnd() * 900) : -r2(5 + rnd() * 200);
    bal = r2(bal + amt); rows.push({ date: `2026-11-${String(day).padStart(2, '0')}`, amt });
    tr.push(`<tr><td class="d">Nov ${day}</td><td class="desc">${ds}</td><td class="n">${amt < 0 ? f2(amt) : ''}</td><td class="n">${amt > 0 ? f2(amt) : ''}</td><td class="n">${f2(bal)}</td></tr>`); }
  const head = `<tr><th class="d">Date</th><th class="desc">Description</th><th class="n">Withdrawals ($)</th><th class="n">Deposits ($)</th><th class="n">Balance ($)</th></tr>`;
  emit('H3', 'HTML/PDF Canadian chequing, heading on page 1 only', 'bank', `
   <h1>Example Bank of Canada</h1><div>Your Day to Day Banking statement</div><div>From November 1, 2026 to November 30, 2026</div><h2>Account activity</h2>
   <table>${head}<tr><td class="d">Nov 1</td><td class="desc">Opening Balance</td><td></td><td></td><td class="n">3,120.44</td></tr>${tr.slice(0, 30).join('')}</table>
   <div style="break-before:page"></div><div>Example Bank of Canada - page 2</div>
   <table style="margin-top:12px"><colgroup><col class="d"><col class="desc"><col><col><col></colgroup>${tr.slice(30).join('')}<tr><td class="d">Nov 30</td><td class="desc">Closing Balance</td><td></td><td></td><td class="n">${f2(bal)}</td></tr></table>`, rows.map(r => ({ date: r.date, amt: r.amt })));
}

// ---------------------------------------------------------------- H4 US sectioned checking, positive amounts, totals, daily balance table
{
  const dep = [['11/03', 'ACH CREDIT ACME PAYROLL PPD', 2210.40], ['11/17', 'ACH CREDIT ACME PAYROLL PPD', 2210.40], ['11/21', 'MOBILE DEPOSIT REF 4412', 125.00]];
  const wd = [['11/04', 'DEBIT CARD PURCHASE KROGER #412 COLUMBUS OH', 92.13], ['11/06', 'ONLINE PMT CHASE CREDIT CRD AUTOPAY', 1200.00], ['11/09', 'DEBIT CARD PURCHASE SHELL OIL 123', 44.10], ['11/14', 'ZELLE TO DOE JOHN', 75.00], ['11/22', 'ACH DEBIT AEP OHIO UTIL', 131.44], ['11/28', 'ATM WITHDRAWAL 1123 MAIN ST', 200.00]];
  const ck = [['2041', '11/12', 450.00], ['2042', '11/19', 62.50]];
  const open = 812.77; const all = [...dep.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })), ...wd.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: -r[2] })), ...ck.map(r => ({ date: '2026-' + r[1].replace('/', '-'), amt: -r[2] }))];
  const close = r2(open + all.reduce((s, r) => s + r.amt, 0));
  const sum = a => f2(a.reduce((s, r) => s + r[2], 0));
  const daily = [...new Set(all.map(r => r.date))].sort(); let b = open; const db = daily.map(dt => { b = r2(b + all.filter(r => r.date === dt).reduce((s, r) => s + r.amt, 0)); return [dt.slice(5).replace('-', '/'), f2(b)]; });
  emit('H4', 'HTML/PDF US sectioned checking with totals and daily-balance table', 'bank', `
   <h1>Example National Bank</h1><div>Statement Period: 11/01/2026 through 11/30/2026</div><div>Advantage Checking 1234</div>
   <table class="sum" style="width:60%;margin:8px 0"><tr><td>Beginning Balance</td><td class="n">$${f2(open)}</td></tr><tr><td>Deposits and Other Credits</td><td class="n">$${sum(dep)}</td></tr><tr><td>Withdrawals and Other Debits</td><td class="n">-$${sum(wd)}</td></tr><tr><td>Checks Paid</td><td class="n">-$${sum(ck)}</td></tr><tr><td>Ending Balance</td><td class="n">$${f2(close)}</td></tr></table>
   <h2>Deposits and Other Credits</h2><table><tr><th class="d">Date</th><th class="desc">Description</th><th class="n">Amount</th></tr>${dep.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${f2(r[2])}</td></tr>`).join('')}<tr><td></td><td>Total Deposits and Other Credits</td><td class="n">$${sum(dep)}</td></tr></table>
   <h2>Withdrawals and Other Debits</h2><table><tr><th class="d">Date</th><th class="desc">Description</th><th class="n">Amount</th></tr>${wd.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${f2(r[2])}</td></tr>`).join('')}<tr><td></td><td>Total Withdrawals and Other Debits</td><td class="n">$${sum(wd)}</td></tr></table>
   <h2>Checks Paid</h2><table><tr><th>Check Number</th><th>Date Paid</th><th class="n">Amount</th></tr>${ck.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${f2(r[2])}</td></tr>`).join('')}<tr><td></td><td>Total Checks Paid</td><td class="n">$${sum(ck)}</td></tr></table>
   <h2>Daily Balance Summary</h2><table style="width:40%"><tr><th>Date</th><th class="n">Balance</th></tr>${db.map(x => `<tr><td>${x[0]}</td><td class="n">${x[1]}</td></tr>`).join('')}</table>`, all);
}

// ---------------------------------------------------------------- H5 Indian bank (HDFC-like), small font, wrapped narrations
{
  const nar = ['UPI-ZOMATO-ZOMATO@HDFCBANK-HDFC0MERUPI-633012345678-PAYMENT FROM PHONE', 'NEFT CR-EXMP0000001-ACME TECHNOLOGIES PRIVATE LIMITED-SALARY NOV 2026', 'POS 512345XXXXXX1234 BIGBAZAAR MUMBAI', 'ACH D- TP ACH BAJAJFINANCE-1234567', 'IMPS-630912345678-RAHUL SHARMA-HDFC-XXXXXXXX1234-RENT'];
  let bal = 84213.55; const rows = []; const tr = [];
  const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
  for (let i = 0; i < 24; i++) { const day = 1 + Math.floor(i * 28 / 24); const n = nar[Math.floor(rnd() * nar.length)]; const amt = /NEFT CR/.test(n) ? 95000.00 : -r2(100 + rnd() * 9000);
    bal = r2(bal + amt); const ds = `${String(day).padStart(2, '0')}/11/26`; rows.push({ date: `2026-11-${String(day).padStart(2, '0')}`, amt });
    tr.push(`<tr><td class="d">${ds}</td><td style="width:230px">${n}</td><td>${String(630000000000 + i * 7919).padStart(16, '0')}</td><td class="d">${ds}</td><td class="n">${amt < 0 ? lakh(amt) : ''}</td><td class="n">${amt > 0 ? lakh(amt) : ''}</td><td class="n">${lakh(bal)}</td></tr>`); }
  emit('H5', 'HTML/PDF Indian bank, wrapped narrations, lakh grouping', 'bank', `<div style="font-size:8pt">
   <h1>EXAMPLE BANK LTD</h1><div>IFSC : EXMP0001234 &nbsp; MICR : 400240012</div><div>Statement From : 01/11/2026 To : 30/11/2026</div><div>Opening Balance : ${lakh(84213.55)}</div>
   <table style="margin-top:8px"><thead><tr><th>Date</th><th>Narration</th><th>Chq./Ref.No.</th><th>Value Dt</th><th class="n">Withdrawal Amt.</th><th class="n">Deposit Amt.</th><th class="n">Closing Balance</th></tr></thead><tbody>${tr.join('')}</tbody></table>
   <p>Closing Balance : ${lakh(bal)}</p></div>`, rows.map(r => ({ date: r.date, amt: r.amt })));
}

fs.writeFileSync(`${dir}expect.json`, JSON.stringify(out, null, 1));
console.log(`wrote ${out.length} PDFs to ${dir}`);
