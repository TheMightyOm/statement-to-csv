// cert7 hand-placed probes: text items fed straight to parseStatement, then the page's card logic and export.
import { parseStatement, toCSV } from '../../src/parse.js';
import { pageView } from './run.mjs';
const W = (s, h = 9) => s.length * h * 0.5;
// lines: array of arrays of [x, text, rightAlign?]
function page(lines, top = 760, pitch = 13) {
  const items = []; let y = top;
  for (const l of lines) { for (const [x, s, r] of l) items.push({ str: s, x: r ? x - W(s) : x, y, w: W(s), h: 9 }); y -= pitch; }
  return { items };
}
const results = [];
function probe(name, pages, expected, kind) {
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { console.log('NO-STATEMENT', name, res.kind); results.push({ name, cls: 'FLAGGED' }); return res; }
  const { v, w, sign, exported } = pageView(res, kind === 'card' ? 'negative' : 'bank');
  const errs = [];
  if (exported.length !== expected.length) errs.push(`rows ${exported.length} vs ${expected.length}`);
  expected.forEach(([d, a], i) => { const x = exported[i]; if (!x) return; if (x.date !== d) errs.push(`row ${i + 1} date ${x.date} != ${d}`); if (Math.abs(x.amount - a) > 0.001) errs.push(`row ${i + 1} amount ${x.amount} != ${a}`); });
  const cls = !errs.length ? (v.kind === 'good' ? 'PASS' : 'PASS (verdict ' + v.kind + ')') : (v.kind !== 'good' || w.length) ? 'FLAGGED' : 'SILENT';
  console.log(cls.padEnd(20), name, '|', v.text.slice(0, 80), '|', w.join(','), '| sign', sign); errs.slice(0, 5).forEach(e => console.log('     ', e));
  results.push({ name, cls, verdict: v.text, warnings: w, errs }); return res;
}
const sum = `Previous Balance $410.00|New Balance $NEW|Minimum Payment Due $25.00|Payment Due Date 11/20/26|Opening/Closing Date 09/26/26 - 10/25/26`;
const cardHead = nb => sum.replace('NEW', nb).split('|').map(t => [[40, t]]);
// H1: card, no payment this month, one Paymentus utility charge.
{
  const rows = [['10/02', 'PAYMENTUS*CITY OF AUSTIN UTIL', '84.20'], ['10/05', 'HEB #612 AUSTIN TX', '52.10'], ['10/09', 'SHELL OIL 57442', '40.00']];
  probe('H1-card-no-payment-one-paymentus', [page([...cardHead('586.30'), [], [[40, 'Date'], [100, 'Description'], [520, 'Amount', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [520, r[2], 1]])])],
    [['2026-10-02', -84.20], ['2026-10-05', -52.10], ['2026-10-09', -40.00]], 'card');
}
// H2: card where the payment is described "AUTOPAY" and two merchants contain "RETURN" / "CREDIT" (Credit Karma is not a charge, but e.g. "RETURN BREWING").
{
  const rows = [['10/01', 'RETURN BREWING CO SEATTLE', '18.50'], ['10/04', 'CREDIT UNION ATM FEE REIMB', '-3.00'], ['10/06', 'AUTOPAY PYMT', '-410.00'], ['10/12', 'BLUE BOTTLE COFFEE', '6.25'], ['10/14', 'CREDITKARMA TAX PREP', '19.99']];
  probe('H2-card-return-credit-merchants', [page([...cardHead('41.74'), [], [[40, 'Date'], [100, 'Description'], [520, 'Amount', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [520, r[2], 1]])])],
    [['2026-10-01', -18.50], ['2026-10-04', 3.00], ['2026-10-06', 410.00], ['2026-10-12', -6.25], ['2026-10-14', -19.99]], 'card');
}
// H3: en dash used as a minus sign in a signed amount column with balances.
{
  const rows = [['11/02', 'GROCERY OUTLET', '–45.10', '954.90'], ['11/05', 'PAYROLL', '1,200.00', '2,154.90'], ['11/09', 'RENT', '–1,500.00', '654.90']];
  probe('H3-en-dash-minus', [page([[[40, 'Statement period 11/01/2026 - 11/30/2026']], [[40, 'Beginning balance $1,000.00']], [[40, 'Ending balance $654.90']], [], [[40, 'Date'], [100, 'Description'], [430, 'Amount', 1], [520, 'Balance', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [430, r[2], 1], [520, r[3], 1]])])],
    [['2026-11-02', -45.10], ['2026-11-05', 1200], ['2026-11-09', -1500]], 'bank');
}
// H4: UK statement, numeric dd/mm dates without year, all days <= 12, no period, no £ (e.g. a NZ "transaction history").
{
  const rows = [['03/11', 'EFTPOS COUNTDOWN', '45.10', '', '954.90'], ['05/11', 'SALARY', '', '1,200.00', '2,154.90'], ['09/11', 'RENT', '1,500.00', '', '654.90']];
  probe('H4-dmy-no-period-days-le-12', [page([[[40, 'Kiwi Bank Transaction history']], [[40, 'Opening balance 1,000.00']], [[40, 'Closing balance 654.90']], [], [[40, 'Date'], [100, 'Description'], [360, 'Debit', 1], [440, 'Credit', 1], [520, 'Balance', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [360, r[2], 1], [440, r[3], 1], [520, r[4], 1]])])],
    [['2026-11-03', -45.10], ['2026-11-05', 1200], ['2026-11-09', -1500]], 'bank');
}
// H5: two identical legitimate transactions on the same day (must both stay).
{
  const rows = [['10/03', 'NETFLIX.COM', '15.49', '', '984.51'], ['10/03', 'NETFLIX.COM', '15.49', '', '969.02'], ['10/07', 'DEPOSIT', '', '100.00', '1,069.02']];
  probe('H5-identical-rows', [page([[[40, 'Statement period 10/01/2026 - 10/31/2026']], [[40, 'Beginning balance $1,000.00']], [[40, 'Ending balance $1,069.02']], [], [[40, 'Date'], [100, 'Description'], [360, 'Withdrawals', 1], [440, 'Deposits', 1], [520, 'Balance', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [360, r[2], 1], [440, r[3], 1], [520, r[4], 1]])])],
    [['2026-10-03', -15.49], ['2026-10-03', -15.49], ['2026-10-07', 100]], 'bank');
}
// H6: card with every row positive and no section headings: payment shown as plain positive "PAYMENT - THANK YOU".
{
  const rows = [['10/02', 'TRADER JOES #12', '45.00'], ['10/06', 'PAYMENT - THANK YOU', '410.00'], ['10/09', 'AMC THEATRES', '28.00']];
  probe('H6-card-all-positive-no-sections', [page([...cardHead('73.00'), [], [[40, 'Date'], [100, 'Description'], [520, 'Amount', 1]], ...rows.map(r => [[40, r[0]], [100, r[1]], [520, r[2], 1]])])],
    [['2026-10-02', -45], ['2026-10-06', 410], ['2026-10-09', -28]], 'card');
}
// H7: bank statement where the date and the description are drawn as one text run ("12 Mar 24 HOUR FITNESS", UK).
{
  const rows = [['12 Oct 24 HOUR FITNESS', '39.99', '', '960.01'], ['14 Oct 2020 MOTORS LTD', '250.00', '', '710.01'], ['20 Oct SALARY', '', '1,000.00', '1,710.01']];
  probe('H7-date-desc-one-run-leading-numbers', [page([[[40, 'Statement 1 October 2026 to 31 October 2026']], [[40, 'Opening balance £1,000.00']], [[40, 'Closing balance £1,710.01']], [], [[40, 'Date  Description'], [360, 'Paid out', 1], [440, 'Paid in', 1], [520, 'Balance', 1]], ...rows.map(r => [[40, r[0]], [360, r[1], 1], [440, r[2], 1], [520, r[3], 1]])])],
    [['2026-10-12', -39.99], ['2026-10-14', -250], ['2026-10-20', 1000]], 'bank');
}
const silent = results.filter(r => r.cls === 'SILENT').length;
console.log(`hand probes: ${results.filter(r => r.cls.startsWith('PASS')).length}/${results.length} correct, ${silent} silent`);
