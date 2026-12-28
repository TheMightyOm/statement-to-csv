// Builds the PDFs used for the live-page checks (Chrome headless print), and judges them with the same rules.
import { pdfPages, judge } from './lib.mjs';
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const css = 'body{font-family:Helvetica,Arial,sans-serif;font-size:10px;margin:36px} table{border-collapse:collapse;width:100%} td,th{padding:3px 6px;text-align:left;white-space:nowrap} .n{text-align:right} h1{font-size:16px} h2{font-size:12px;margin-top:14px}';
const tbl = (head, rows) => `<table><tr>${head.map(h => `<th class="${h[1] || ''}">${h[0]}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${head[i][1] || ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
const out = [];
{ // live-neobank: bank statement with a Credit Builder box and no bank words
  const rows = [['Nov 01', 'ACME CORP DIR DEP', 1410.22], ['Nov 03', 'SPOTIFY P1A2B3C4', -11.99], ['Nov 05', 'SSA TREAS 310 XXSOC SEC', 940.00], ['Nov 09', 'MOVE TO CREDIT BUILDER', -200.00], ['Nov 14', 'WALMART SUPERCENTER 4421', -87.35], ['Nov 20', 'VENMO CASHOUT', 60.00]];
  const open = 104.90, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const html = `<html><head><style>${css}</style></head><body><h1>Brightside Cash Account Statement</h1><p>November 1, 2026 - November 30, 2026</p>
  <table><tr><td>Opening balance</td><td class="n">$${m(open)}</td></tr><tr><td>Closing balance</td><td class="n">$${m(close)}</td></tr></table>
  <h2>Credit Builder Secured Visa ending 0042</h2><table><tr><td>Statement balance</td><td class="n">$200.00</td></tr><tr><td>Minimum payment due</td><td class="n">$0.00</td></tr><tr><td>Payment due date</td><td class="n">Dec 15, 2026</td></tr></table>
  <h2>Transactions</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], (r[2] < 0 ? '-$' : '+$') + m(r[2])]))}</body></html>`;
  out.push(judge('live-neobank', await pdfPages('live-neobank', html), { kind: 'bank', amounts: rows.map(r => r[2]) }));
}
{ // live-combined: checking + savings with a total line
  const chk = [['11/03', 'ACH Credit ACME CORP PAYROLL', 1800.00], ['11/05', 'Debit Card Purchase TRADER JOES 552', -73.40], ['11/12', 'Online Transfer To Savings XX-XXXX-5678', -200.00], ['11/20', 'ACH Web DUKE ENERGY 1234', -121.15]];
  const sav = [['11/12', 'Online Transfer From Checking XX-XXXX-1234', 200.00], ['11/30', 'Interest Payment', 0.84]];
  const sum = x => x.reduce((s, r) => s + r[2], 0);
  const so = 1503.22, go = 5020.00, sc = Math.round((so + sum(chk)) * 100) / 100, gc = Math.round((go + sum(sav)) * 100) / 100;
  const html = `<html><head><style>${css}</style></head><body><h1>Combined Statement of Accounts</h1><p>For the period 11/01/2026 to 11/30/2026</p>
  <table><tr><td>Performance Checking Account Number: XX-XXXX-1234</td><td>Beginning balance</td><td class="n">$${m(so)}</td><td>Ending balance</td><td class="n">$${m(sc)}</td></tr>
  <tr><td>Performance Savings Account Number: XX-XXXX-5678</td><td>Beginning balance</td><td class="n">$${m(go)}</td><td>Ending balance</td><td class="n">$${m(gc)}</td></tr>
  <tr><td>Total of all accounts</td><td>Total beginning balance</td><td class="n">$${m(so + go)}</td><td>Total ending balance</td><td class="n">$${m(sc + gc)}</td></tr></table>
  <h2>Performance Checking Activity</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], chk.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])]))}
  <h2>Performance Savings Activity</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], sav.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])]))}</body></html>`;
  out.push(judge('live-combined', await pdfPages('live-combined', html), { kind: 'bank', amounts: chk.map(r => r[2]) }));
}
{ // live-card: ordinary card, charges positive, payment negative
  const rows = [['11/02', 'WHOLE FOODS MARKET #10234', 96.12], ['11/06', 'PAYMENT THANK YOU', -500.00], ['11/09', 'SHELL OIL 57444', 41.30], ['11/15', 'AMAZON.COM RETURN', -23.99], ['11/21', '=HYPERLINK("http://x.test","click") CAFE', 12.50]];
  const open = 812.40, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const html = `<html><head><style>${css}</style></head><body><h1>Example Rewards Visa</h1><p>Statement closing date 11/25/2026 · Billing period 10/26/2026 - 11/25/2026</p>
  <table><tr><td>Previous Balance</td><td class="n">$${m(open)}</td><td>Minimum Payment Due</td><td class="n">$25.00</td></tr><tr><td>New Balance</td><td class="n">$${m(close)}</td><td>Payment Due Date</td><td class="n">12/20/2026</td></tr></table>
  <h2>Transactions</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1].replace(/</g, '&lt;'), (r[2] < 0 ? '-' : '') + m(r[2])]))}</body></html>`;
  out.push(judge('live-card', await pdfPages('live-card', html), { kind: 'card', amounts: rows.map(r => r[2]) }));
}
for (const r of out) console.log(r.status, r.name, '::', r.note.slice(0, 400));
