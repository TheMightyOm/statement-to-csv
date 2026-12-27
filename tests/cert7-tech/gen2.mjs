// cert7 probes, part 2 (P19-P24).
import fs from 'fs';
import { html, m2, inr } from './lib.mjs';
const here = new URL('.', import.meta.url).pathname;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p = iso => iso.split('-').map(Number);
const mdS = iso => { const [, m, d] = p(iso); return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`; };
const dmyyyy = iso => { const [y, m, d] = p(iso); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
const dmyMon = iso => { const [y, m, d] = p(iso); return `${String(d).padStart(2, '0')}-${MON[m - 1]}-${y}`; };
function ledger(opening, rows) { let b = opening; return rows.map(([date, desc, amt, extra]) => { b = Math.round((b + amt) * 100) / 100; return { date, desc, amt, bal: b, extra }; }); }
const probes = []; const add = (name, kind, doc, rows) => probes.push({ name, kind, doc, rows: rows.map(r => ({ date: r.date, desc: r.desc, amount: r.amt })) });

// P19 India credit card: dd/mm/yyyy, "Cr" on payments, Previous Statement Dues / Total Dues.
{
  const prev = 18450.00;
  const act = [['2026-10-03', 'AMAZON PAY INDIA PRIVATE BANGALORE', 2499.00], ['2026-10-05', 'PAYMENT RECEIVED - NETBANKING (Ref# 88123)', -18450.00], ['2026-10-09', 'SWIGGY BANGALORE', 612.50], ['2026-10-14', 'INDIAN OIL PETROL PUMP PUNE', 3150.00], ['2026-10-22', 'IGST-VPS2611233-RATE 18.0 -27', 54.00]];
  const neu = Math.round((prev + act.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const doc = html('', `<h1>Malabar Bank Regalia Credit Card Statement</h1><p>Statement Date: 25/10/2026  Payment Due Date: 14/11/2026</p>
   <table class="sum"><tr><th>Previous Statement Dues</th><th>Payments/Credits</th><th>Purchases/Debits</th><th>Finance Charges</th><th>Total Dues</th></tr>
   <tr><td>${inr(prev)}</td><td>${inr(18450)}</td><td>${inr(act.filter(x => x[2] > 0).reduce((a, x) => a + x[2], 0))}</td><td>0.00</td><td>${inr(neu)}</td></tr></table>
   <p>Credit Limit 3,00,000  Available Credit Limit 2,93,816  Minimum Amount Due 330.00</p>`,
    [{ title: 'Domestic Transactions', cols: [{ h: 'Date' }, { h: 'Transaction Description' }, { h: 'Amount (in Rs.)', r: 1 }], rows: act.map(x => [dmyyyy(x[0]), x[1], x[2] < 0 ? inr(x[2]) + ' Cr' : inr(x[2])]) }]);
  add('P19-in-card-cr-total-dues', 'card', doc, act.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}
// P20 India (ICICI style): one Amount column plus a Type column with DR / CR, balance with Cr.
{
  const open = 52000.00;
  const L = ledger(open, [['2026-10-02', 'UPI/627512/ZOMATO/ZOMATO@HDFC', -389.00], ['2026-10-04', 'NEFT-ACME SOFTWARE-SALARY', 95000.00], ['2026-10-07', 'ATM/CASH WDL/PUNE', -5000.00], ['2026-10-15', 'BIL/ONL/TATA POWER', -2311.40], ['2026-10-28', 'INT.PD:01-07-2026 TO 30-09-2026', 431.00]]);
  const doc = html('', `<h1>Konkan Bank</h1><p>Statement of Transactions in Savings Account Number: 000401556677 for the period October 01, 2026 - October 31, 2026</p><p>Opening Balance: ${inr(open)}</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Particulars' }, { h: 'Amount', r: 1 }, { h: 'Type' }, { h: 'Balance', r: 1 }], rows: L.map(r => [dmyMon(r.date), r.desc, inr(r.amt), r.amt < 0 ? 'DR' : 'CR', inr(r.bal) + ' Cr']) }]);
  add('P20-in-type-column-drcr', 'bank', doc, L);
}
// P21 Canada Visa: "DEC 15" dates, period crosses New Year, payments with -$.
{
  const prev = 1320.55;
  const act = [['2025-12-15', 'COSTCO WHOLESALE W1234 OTTAWA ON', 245.10], ['2025-12-20', 'PAYMENT - THANK YOU / PAIEMENT - MERCI', -1320.55], ['2025-12-28', 'SHOPPERS DRUG MART #1123', 33.47], ['2026-01-04', 'NETFLIX.COM', 18.07], ['2026-01-09', 'PETRO-CANADA 22314', 61.12]];
  const neu = Math.round((prev + act.reduce((a, x) => a + x[2], 0)) * 100) / 100;
  const up = iso => { const [, m, d] = p(iso); return `${MON[m - 1].toUpperCase()} ${String(d).padStart(2, '0')}`; };
  const doc = html('', `<h1>Laurentian Avion Visa Infinite</h1><p>STATEMENT FROM DEC 13, 2025 TO JAN 12, 2026</p>
   <table class="sum"><tr><td>PREVIOUS STATEMENT BALANCE</td><td class="r">$${m2(prev)}</td></tr><tr><td>NEW BALANCE</td><td class="r">$${m2(neu)}</td></tr><tr><td>Minimum Payment</td><td class="r">$10.00</td></tr><tr><td>Credit Limit</td><td class="r">$10,000.00</td></tr></table>`,
    [{ cols: [{ h: 'TRANSACTION DATE' }, { h: 'POSTING DATE' }, { h: 'ACTIVITY DESCRIPTION' }, { h: 'AMOUNT ($)', r: 1 }], rows: act.map(x => [up(x[0]), up(x[0]), x[1], (x[2] < 0 ? '-$' : '$') + m2(x[2])]) }]);
  add('P21-ca-visa-new-year', 'card', doc, act.map(([date, desc, amt]) => ({ date, desc, amt: -amt })));
}
// P22 US bank: "$" drawn as its own text at the left edge of each amount cell.
{
  const open = 900.00;
  const L = ledger(open, [['2026-11-02', 'ACH DEPOSIT GUSTO PAYROLL', 1612.20], ['2026-11-04', 'DEBIT CARD SAFEWAY 1123', -77.31], ['2026-11-09', 'BILL PAY PG&E', -131.88], ['2026-11-18', 'DEBIT CARD UNITED 0162', -389.40]]);
  const close = L[L.length - 1].bal;
  const cell = v => v ? `<span style="float:left">$</span>${v}` : '';
  const doc = html('', `<h1>Bay Federal</h1><p>Statement Period: 11/01/2026 - 11/30/2026</p><p>Previous Balance $${m2(open)}</p><p>New Balance $${m2(close)}</p><p>Checking account</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals', r: 1, w: '90px' }, { h: 'Deposits', r: 1, w: '90px' }, { h: 'Balance', r: 1, w: '90px' }], rows: L.map(r => [mdS(r.date), r.desc, cell(r.amt < 0 ? m2(r.amt) : ''), cell(r.amt > 0 ? m2(r.amt) : ''), cell(m2(r.bal))]) }]);
  // html() escapes cells, so patch the spans back in
  add('P22-us-dollar-sign-own-item', 'bank', doc.replace(/&lt;span style="float:left">\$&lt;\/span>/g, '<span style="float:left">$</span>'), L);
}
// P23 US savings: interest summary lines straight after the table, no new header.
{
  const open = 10250.00;
  const L = ledger(open, [['2026-10-05', 'TRANSFER FROM CHECKING ...4410', 500.00], ['2026-10-19', 'WITHDRAWAL TRANSFER TO CHECKING', -1200.00], ['2026-10-31', 'INTEREST PAYMENT', 3.21]]);
  const close = L[L.length - 1].bal;
  const doc = html('', `<h1>Cascade Savings Bank</h1><p>High Yield Savings  Statement period 10/01/2026 - 10/31/2026</p><p>Beginning balance $${m2(open)}</p><p>Ending balance $${m2(close)}</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals', r: 1 }, { h: 'Deposits', r: 1 }, { h: 'Balance', r: 1 }], rows: [...L.map(r => [mdS(r.date), r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)]),
      ['', 'Interest paid this period', '', '3.21', ''], ['', 'Interest paid year to date', '', '28.77', ''], ['', 'Annual percentage yield earned 0.37%', '', '', '']] }]);
  add('P23-us-savings-interest-summary-in-table', 'bank', doc, L);
}
// P24 UK statement whose page-1 opening row and final closing row carry a date (only bf/cf lines, one page).
{
  const open = 640.00;
  const L = ledger(open, [['2026-10-03', 'DD BRITISH GAS', -72.00], ['2026-10-10', 'FPI ACME LTD', 1400.00], ['2026-10-17', 'CARD TESCO', -55.25]]);
  const close = L[L.length - 1].bal;
  const row = r => [`${String(p(r.date)[2]).padStart(2, '0')}/10/2026`, r.desc, r.amt < 0 ? m2(r.amt) : '', r.amt > 0 ? m2(r.amt) : '', m2(r.bal)];
  const doc = html('', `<h1>Clyde Savings Bank plc</h1><p>Statement period 01/10/2026 to 31/10/2026</p>`,
    [{ cols: [{ h: 'Date' }, { h: 'Description' }, { h: 'Paid out', r: 1 }, { h: 'Paid in', r: 1 }, { h: 'Balance', r: 1 }], rows: [['01/10/2026', 'BALANCE BROUGHT FORWARD', '', '', m2(open)], ...L.map(row), ['31/10/2026', 'BALANCE CARRIED FORWARD', '', '', m2(close)]] }]);
  add('P24-uk-dated-bf-cf-one-page', 'bank', doc, L);
}
for (const pr of probes) { fs.writeFileSync(here + 'html/' + pr.name + '.html', pr.doc); fs.writeFileSync(here + 'expected/' + pr.name + '.json', JSON.stringify({ kind: pr.kind, rows: pr.rows }, null, 1)); }
console.log(probes.length + ' probes written');
