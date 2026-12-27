// cert18 hand-placed probes: text items laid out the way pdf.js reports them (y grows upwards).
const W = s => s.length * 4.4;
function page(lines) { const items = []; let y = 760; for (const l of lines) { if (l === null) { y -= 14; continue; } for (const [x, str, opt] of l) items.push({ str, x, y, w: W(str), h: (opt && opt.h) || 8 }); y -= 12; } return { items }; }
const r2 = v => Math.round(v * 100) / 100;
const g = v => Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const handProbes = [];

// H1 AU card, amount column with the CR marker drawn as a separate item in an unlabeled column 10pt right of the amount.
{
  const prev = 820.00;
  const tx = [['02 Apr', '2026-04-02', 'PAYMENT RECEIVED - THANK YOU', 820.00, true], ['05 Apr', '2026-04-05', 'WOOLWORTHS 3321 BONDI', 77.45, false], ['11 Apr', '2026-04-11', 'JB HI FI BONDI JUNCTION', 299.00, false], ['14 Apr', '2026-04-14', 'JB HI FI BONDI JUNCTION REFUND', 299.00, true], ['20 Apr', '2026-04-20', 'OPAL TRAVEL SYDNEY', 30.00, false]];
  const signed = tx.map(x => x[4] ? -x[3] : x[3]); const nb = r2(prev + signed.reduce((a, b) => a + b, 0));
  handProbes.push({ id: 'au-card-separate-CR', expected: { kind: 'card', rows: tx.map((x, i) => [x[1], -signed[i]]) }, pages: [page([
    [[40, 'Coastal Bank Low Rate Visa', { h: 12 }]], [[40, 'Statement period 01 Apr 2026 to 30 Apr 2026']], null,
    [[40, 'Opening balance'], [220, '$' + g(prev)]], [[40, 'Closing balance'], [220, '$' + g(nb)]], [[40, 'Minimum payment due'], [220, '$15.00']], [[40, 'Credit limit'], [220, '$6,000.00']], null,
    [[40, 'Date'], [110, 'Transaction details'], [470, 'Amount']],
    ...tx.map(x => [[40, x[0]], [110, x[2]], [500 - W(g(x[3])), g(x[3])], ...(x[4] ? [[512, 'CR']] : [])]),
  ])] });
}

// H2 US checking, signed amounts with "$" drawn as its own item, balance, two rows wrap with the description above the amount line (bottom-aligned).
{
  const open = 2500.00; let b = open;
  const tx = [['01/04', '2026-01-04', ['ACH DEPOSIT', 'EMPLOYER PAYROLL 0104'], 1880.00], ['01/06', '2026-01-06', ['CHECK 1189'], -300.00], ['01/09', '2026-01-09', ['RECURRING DEBIT CARD', 'ADOBE *CREATIVE CLD'], -59.99], ['01/15', '2026-01-15', ['WIRE TRANSFER OUT'], -1000.00], ['01/22', '2026-01-22', ['DEBIT CARD COSTCO GAS'], -41.07]];
  const rows = tx.map(x => { b = r2(b + x[3]); return { ...x, b }; });
  const lines = [[[40, 'Bayside Bank', { h: 12 }]], [[40, 'Statement Period: 01/01/2026 - 01/31/2026']], [[40, 'Beginning Balance'], [240, '$' + g(open)]], [[40, 'Ending Balance'], [240, '$' + g(b)]], null,
    [[40, 'Date'], [100, 'Description'], [400, 'Amount'], [490, 'Balance']]];
  for (const r of rows) {
    if (r[2].length === 2) lines.push([[100, r[2][0]]]);
    const a = (r[3] < 0 ? '-' : '') + g(r[3]);
    lines.push([[40, r[0]], [100, r[2][r[2].length - 1]], [428 - W(a) - 6, '$'], [428 - W(a), a], [520 - W(g(r.b)) - 6, '$'], [520 - W(g(r.b)), g(r.b)]]);
  }
  handProbes.push({ id: 'us-dollar-split-bottom-wrap', expected: { kind: 'bank', rows: rows.map(r => [r[1], r[3]]) }, pages: [page(lines)] });
}

// H3 Indian statement with a Dr/Cr type column after a single Amount column, balance with Cr suffix; fake-bold duplicates on the header.
{
  const open = 45000.00; let b = open;
  const tx = [['03-06-2026', '2026-06-03', 'UPI/AMAZON PAY/ORDER 4411', 1299.00, 'DR'], ['07-06-2026', '2026-06-07', 'SALARY CREDIT JUN-26', 68500.00, 'CR'], ['12-06-2026', '2026-06-12', 'EMI DEBIT LOAN 77120', 14211.00, 'DR'], ['21-06-2026', '2026-06-21', 'CASH DEPOSIT BRANCH 0441', 5000.00, 'CR'], ['29-06-2026', '2026-06-29', 'SMS CHARGES', 17.70, 'DR']];
  const rows = tx.map(x => { b = r2(b + (x[4] === 'CR' ? x[3] : -x[3])); return { ...x, b }; });
  const hdr = [[40, 'Txn Date'], [110, 'Description'], [380, 'Amount'], [440, 'Dr/Cr'], [490, 'Balance']];
  handProbes.push({ id: 'in-drcr-type-column', expected: { kind: 'bank', rows: rows.map(r => [r[1], r[4] === 'CR' ? r[3] : -r[3]]) }, pages: [page([
    [[40, 'Narmada Co-operative Bank Ltd', { h: 12 }]], [[40, 'Account Statement for the period 01-06-2026 to 30-06-2026']], [[40, 'IFSC NCBL0000441']], [[40, 'Opening Balance'], [200, g(open) + ' Cr']], [[40, 'Closing Balance'], [200, g(b) + ' Cr']], null,
    [...hdr, ...hdr],
    ...rows.map(r => [[40, r[0]], [110, r[2]], [420 - W(g(r[3])), g(r[3])], [445, r[4]], [530 - W(g(r.b) + ' Cr'), g(r.b) + ' Cr']]),
  ])] });
}

// H4 US checking, two pages: page 2 repeats the header, page 1 ends with "Balance carried forward", page 2 starts with "Balance brought forward"; same-day rows leave the date blank; one merchant is "TOTAL WINE & MORE".
{
  const open = 640.12; let b = open;
  const tx = [['02/03', '2026-02-03', 'POS TOTAL WINE & MORE 1102', -64.99], ['', '2026-02-03', 'POS STARBUCKS 2231', -5.75], ['02/05', '2026-02-05', 'DEPOSIT ATM 0512', 400.00], ['02/09', '2026-02-09', 'ACH PGE WEB PMT', -120.33], ['02/12', '2026-02-12', 'ACH PAYROLL BRIGHTLINE', 1650.00], ['', '2026-02-12', 'TRANSFER TO SAVINGS', -500.00], ['02/18', '2026-02-18', 'POS SAFEWAY 1199', -87.20], ['02/25', '2026-02-25', 'CHECK 450', -75.00]];
  const rows = tx.map(x => { b = r2(b + x[3]); return { ...x, b }; });
  const hdr = [[40, 'Date'], [100, 'Description'], [330, 'Debits'], [410, 'Credits'], [490, 'Balance']];
  const line = r => [...(r[0] ? [[40, r[0]]] : []), [100, r[2]], ...(r[3] < 0 ? [[365 - W(g(r[3])), g(r[3])]] : [[445 - W(g(r[3])), g(r[3])]]), [530 - W(g(r.b)), g(r.b)]];
  const p1 = rows.slice(0, 4), p2 = rows.slice(4);
  handProbes.push({ id: 'us-2page-cf-bf-total-merchant', expected: { kind: 'bank', rows: rows.map(r => [r[1], r[3]]) }, pages: [
    page([[[40, 'Golden Gate Savings', { h: 12 }]], [[40, 'Statement period February 1, 2026 - February 28, 2026']], [[40, 'Previous Balance'], [200, g(open)]], [[40, 'New Balance'], [200, g(b)]], null, hdr, ...p1.map(line), [[100, 'Balance carried forward'], [530 - W(g(p1[3].b)), g(p1[3].b)]], null, [[40, 'Page 1 of 2']]]),
    page([hdr, [[100, 'Balance brought forward'], [530 - W(g(p1[3].b)), g(p1[3].b)]], ...p2.map(line), null, [[40, 'Page 2 of 2']]]),
  ] });
}

// H5 Card statement in credit at the start (overpaid): previous balance shown as "45.00 CR", payment-free month with a refund, negative closing.
{
  const tx = [['2026-07-03', '07/03', 'SHELL OIL 57444', 38.20], ['2026-07-09', '07/09', 'HOME DEPOT RETURN', -150.00], ['2026-07-18', '07/18', 'NETFLIX.COM', 15.49]];
  const prev = -45.00, nb = r2(prev + tx.reduce((a, x) => a + x[3], 0));
  handProbes.push({ id: 'card-in-credit-CR-balances', expected: { kind: 'card', rows: tx.map(x => [x[0], -x[3]]) }, pages: [page([
    [[40, 'Pioneer Visa Signature', { h: 12 }]], [[40, 'Statement Closing Date 07/25/2026']], [[40, 'Previous Balance'], [220, g(prev) + ' CR']], [[40, 'New Balance'], [220, g(nb) + (nb < 0 ? ' CR' : '')]], [[40, 'Minimum Payment Due'], [220, '$0.00']], [[40, 'Credit Limit'], [220, '$12,000']], null,
    [[40, 'Trans Date'], [110, 'Description'], [470, 'Amount']],
    ...tx.map(x => { const s = (x[3] < 0 ? '-' : '') + g(x[3]); return [[40, x[1]], [110, x[2]], [510 - W(s), s]]; }),
  ])] });
}
