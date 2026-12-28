// cert26 third batch: card recognition without the usual card wording, and UK undated rows with % or "Total".
import fs from 'fs';
const DIR = new URL('.', import.meta.url).pathname;
const m2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const d = s => { const [y, m, dd] = s.split('-').map(Number); return { y, m, d: dd }; };
const mmdd = s => { const x = d(s); return `${String(x.m).padStart(2, '0')}/${String(x.d).padStart(2, '0')}`; };
const dMon = s => { const x = d(s); return `${String(x.d).padStart(2, '0')} ${MON[x.m - 1]}`; };
const CSS = `<style>@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:9pt}table{border-collapse:collapse;width:100%;margin:4px 0 10px}th{text-align:left;border-bottom:1px solid #444;padding:3px 4px}td{padding:3px 4px}.r{text-align:right}h1{font-size:14pt}.box{border:1px solid #888;padding:6px;margin:6px 0}</style>`;
const page = (t, b) => `<!doctype html><html><head><meta charset="utf-8"><title>${t}</title>${CSS}</head><body>${b}</body></html>`;
const table = (cols, rows) => `<table><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
const run = (open, rows) => { let b = open; return rows.map(r => ({ ...r, bal: (b = Math.round((b + r.a) * 100) / 100) })); };
const sum = rows => Math.round(rows.reduce((s, r) => s + r.a, 0) * 100) / 100;
const out = JSON.parse(fs.readFileSync(DIR + 'expected.json', 'utf8'));
const emit = (name, html, rows, meta = {}) => { fs.writeFileSync(DIR + name + '.html', html); out[name] = { rows: rows.map(r => ({ date: r.date, amount: r.a, desc: r.desc })), ...meta }; };

// S29 Corporate card (no minimum payment, no credit limit wording), payment by ACH
{
  const open = 4120.55;
  const rows = [{ date: '2026-11-05', desc: 'ACH PAYMENT REF 88123', a: 4120.55 }, { date: '2026-11-02', desc: 'AWS EMEA aws.amazon.co WA', a: -812.44 }, { date: '2026-11-09', desc: 'UNITED 0162334455 HOUSTON TX', a: -488.20 }, { date: '2026-11-14', desc: 'MARRIOTT CHICAGO DOWNTOWN', a: -611.73 }, { date: '2026-11-20', desc: 'GOOGLE *GSUITE cc@google.com', a: -144.00 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S29', `<h1>Northwind Corporate Card Program</h1><p>Statement period Nov 1, 2026 - Nov 30, 2026 &nbsp; Account ending 5521 &nbsp; Company: Contoso LLC</p>
<div class="box">Previous balance $${m2(open)}<br>Payments -$${m2(open)}<br>New activity $${m2(812.44 + 488.20 + 611.73 + 144)}<br>New balance $${m2(close)}<br>Total amount due $${m2(close)} by Dec 20, 2026</div>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Employee' }, { h: 'Amount', r: 1 }], rows.map(x => [mmdd(x.date), x.desc, 'J. Rivera', x.a > 0 ? '-' + m2(x.a) : m2(x.a)]))}`);
  emit('S29-us-corporate-card-no-card-terms', html, rows, { card: true });
}

// S30 UK savings: one date per day, undated second rows include "INTEREST 2.75% AER" and "TOTALENERGIES" merchant on current account
{
  const open = 820.00;
  const rows = [{ date: '2026-11-02', desc: 'CARD PAYMENT TO TOTAL UK LTD 4410', a: -45.10 }, { date: '2026-11-02', desc: 'CARD PAYMENT TO TOTAL', a: -12.00 }, { date: '2026-11-05', desc: 'BGC NORTHWIND SALARY', a: 1500.00 }, { date: '2026-11-05', desc: 'INTEREST 2.75% AER GROSS', a: 1.84 }, { date: '2026-11-08', desc: 'DD AVIVA INSURANCE', a: -31.20 }, { date: '2026-11-08', desc: 'CARD PAYMENT TO NEW BALANCE', a: -64.99 }];
  const r = run(open, rows);
  const html = page('S30', `<h1>Metro Bank</h1><p>Current Account &nbsp; Statement 1 November 2026 to 30 November 2026<br>Sort code 23-05-80</p>
<div class="box">Opening balance £${m2(open)} &nbsp; Closing balance £${m2(r[r.length - 1].bal)}</div>
${table([{ h: 'Date' }, { h: 'Transaction' }, { h: 'Money out', r: 1 }, { h: 'Money in', r: 1 }, { h: 'Balance', r: 1 }], r.map((x, i) => [i > 0 && r[i - 1].date === x.date ? '' : dMon(x.date), x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '', i + 1 < r.length && r[i + 1].date === x.date ? '' : m2(x.bal)]))}`);
  emit('S30-uk-undated-rows-percent-total', html, rows);
}

// S31 US checking, Debit/Credit columns, no balance column, no opening/closing (only in/out totals)
{
  const rows = [{ date: '2026-11-03', desc: 'ACH CREDIT STRIPE TRANSFER', a: 1240.18 }, { date: '2026-11-04', desc: 'ACH DEBIT GUSTO PAYROLL', a: -980.00 }, { date: '2026-11-10', desc: 'WIRE IN ACME HOLDINGS', a: 5000.00 }, { date: '2026-11-12', desc: 'CHECK 1201', a: -350.00 }, { date: '2026-11-19', desc: 'DEBIT CARD ADOBE *CREATIVE', a: -59.99 }];
  const html = page('S31', `<h1>Mercury Business Checking</h1><p>Statement period November 1 - 30, 2026</p>
<div class="box">Total deposits $${m2(sum(rows.filter(x => x.a > 0)))} &nbsp;&nbsp; Total withdrawals $${m2(-sum(rows.filter(x => x.a < 0)))}</div>
${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Debits', r: 1 }, { h: 'Credits', r: 1 }], rows.map(x => [mmdd(x.date) + '/2026', x.desc, x.a < 0 ? m2(x.a) : '', x.a > 0 ? m2(x.a) : '']))}`);
  emit('S31-us-business-debit-credit-inout-only', html, rows);
}

// S32 US card where the user sees "Payments" heading only and every amount positive, previous/new balance found
{
  const open = 300.00;
  const rows = [{ date: '2026-11-04', desc: 'PAYMENT - THANK YOU', a: 300.00 }, { date: '2026-11-06', desc: 'SAFEWAY #1234 DENVER CO', a: -55.41 }, { date: '2026-11-13', desc: 'CHIPOTLE 0991 DENVER CO', a: -14.85 }, { date: '2026-11-25', desc: 'KING SOOPERS #22 DENVER CO', a: -73.02 }];
  const close = Math.round((open - sum(rows)) * 100) / 100;
  const html = page('S32', `<h1>FNBO Evergreen Visa</h1><p>Statement closing date 11/27/2026</p><div class="box">Previous Balance $${m2(open)} &nbsp; New Balance $${m2(close)} &nbsp; Minimum Payment Due $25.00 &nbsp; Payment Due Date 12/22/2026</div>
${table([{ h: 'Tran Date' }, { h: 'Description' }, { h: 'Amount', r: 1 }], rows.map(x => [mmdd(x.date), x.desc, m2(x.a)]))}`);
  emit('S32-us-card-all-positive-payment-words', html, rows, { card: true });
}
fs.writeFileSync(DIR + 'expected.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length + ' statements in expected.json');
