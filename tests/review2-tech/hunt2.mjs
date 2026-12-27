// Review 2, batch 2: multi-page, carried-forward, date-format and vote edge cases.
import { parseStatement, checkBalances } from '../../src/parse.js';
const CW = 5;
function page(lines, startY = 760, lh = 14) {
  const items = []; let y = startY;
  for (const line of lines) { if (line === null) { y -= lh; continue; }
    for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); } y -= lh; }
  return { items };
}
function show(name, r, expect) {
  const c = r.kind === 'statement' ? checkBalances(r.txns, r.opening, r.closing, r.newestFirst) : null;
  const got = r.kind === 'statement' ? r.txns.map(t => [t.date, t.description, t.amount, t.balance]) : [];
  const wrong = [];
  if (expect) { if (got.length !== expect.length) wrong.push(`rows ${got.length} vs ${expect.length}`);
    expect.forEach((e, i) => { const g = got[i]; if (!g) return; if (e[0] !== undefined && g[0] !== e[0]) wrong.push(`row${i} date ${g[0]} vs ${e[0]}`); if (e[2] !== undefined && g[2] !== e[2]) wrong.push(`row${i} amt ${g[2]} vs ${e[2]}`); }); }
  const flagged = c && (c.mismatches.length > 0 || c.totalCheck === false);
  const cls = !wrong.length ? (flagged ? 'OK-but-FALSE-ALARM' : 'OK') : flagged ? 'VISIBLE' : (r.unread?.length || r.dateOrderGuessed) ? 'WARNED' : 'SILENT';
  console.log(`\n=== ${name}: ${cls}`);
  console.log(' open', r.opening, 'close', r.closing, 'order', r.dateOrder, 'guessed', r.dateOrderGuessed, 'year', JSON.stringify(r.year), 'unread', (r.unread || []).map(u => u.text));
  if (c) console.log(' check', JSON.stringify({ checked: c.checked, mism: c.mismatches, sum: c.sum, total: c.totalCheck }));
  for (const g of got) console.log('  ', JSON.stringify(g));
  if (wrong.length) console.log(' WRONG:', wrong.join('; '));
}
const HDR = [[50, 'Date'], [120, 'Description'], [330, 'Paid out', 'r'], [400, 'Paid in', 'r'], [470, 'Balance', 'r']];
const r3 = (d, desc, out, inn, bal) => [...(d ? [[50, d]] : []), [120, desc], ...(out ? [[330, out, 'r']] : []), ...(inn ? [[400, inn, 'r']] : []), ...(bal ? [[470, bal, 'r']] : [])];

// A. UK two-page statement with "Balance carried forward" at the foot of page 1 and "brought forward" atop page 2
{
  const p1 = page([
    [[50, 'Northshire Bank plc   Sort code 11-22-33   Statement 1 March 2026 to 31 March 2026']],
    HDR,
    r3('02 Mar 26', 'BALANCE BROUGHT FORWARD', null, null, '500.00'),
    r3('03 Mar 26', 'TESCO', '20.00', null, '480.00'),
    r3('10 Mar 26', 'SALARY', null, '1,000.00', '1,480.00'),
    r3(null, 'BALANCE CARRIED FORWARD', null, null, '1,480.00'),
    [[50, 'Northshire Bank plc is authorised by the Prudential Regulation Authority']],
  ]);
  const p2 = page([
    HDR,
    r3('10 Mar 26', 'BALANCE BROUGHT FORWARD', null, null, '1,480.00'),
    r3('20 Mar 26', 'RENT', '700.00', null, '780.00'),
    r3('28 Mar 26', 'BOOTS', '30.00', null, '750.00'),
    r3(null, 'BALANCE CARRIED FORWARD', null, null, '750.00'),
  ]);
  show('A UK multi-page carried forward', parseStatement([p1, p2]), [['2026-03-03', , -20], ['2026-03-10', , 1000], ['2026-03-20', , -700], ['2026-03-28', , -30]]);
}
// A2. Same, page 2 has no repeated header and first row of page 2 is undated (same day as last row of page 1)
{
  const p1 = page([
    [[50, 'Northshire Bank plc   Statement 1 March 2026 to 31 March 2026']],
    [[50, 'Opening balance 500.00']], [[50, 'Closing balance 750.00']],
    HDR,
    r3('03 Mar 26', 'TESCO', '20.00', null, '480.00'),
    r3('10 Mar 26', 'SALARY', null, '1,000.00', '1,480.00'),
    [[50, 'Northshire Bank plc is authorised by the Prudential Regulation Authority']],
  ]);
  const p2 = page([
    r3(null, 'COSTA', '5.00', null, '1,475.00'),
    r3('20 Mar 26', 'RENT', '695.00', null, '780.00'),
    r3('28 Mar 26', 'BOOTS', '30.00', null, '750.00'),
  ]);
  show('A2 page 2 without header, undated first row', parseStatement([p1, p2]), [['2026-03-03'], ['2026-03-10'], ['2026-03-10', , -5], ['2026-03-20'], ['2026-03-28']]);
}
// B. Weekday-prefixed dates on some rows
{
  const H = [[50, 'Date'], [130, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const rr = (d, desc, a, b) => [[50, d], [130, desc], [380, a, 'r'], [470, b, 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period March 1, 2026 to March 31, 2026']], [[50, 'Opening balance 100.00']],
    H, rr('Mon, Mar 2', 'Coffee', '-4.00', '96.00'), rr('Tue, Mar 3', 'Lunch', '-10.00', '86.00'), rr('Fri, Mar 13', 'Pay', '100.00', '186.00'),
  ])]);
  show('B weekday-prefixed dates', r, [['2026-03-02'], ['2026-03-03'], ['2026-03-13']]);
}
// C. Ordinal day dates "4th Mar"
{
  const H = [[50, 'Date'], [130, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const rr = (d, desc, a, b) => [[50, d], [130, desc], [380, a, 'r'], [470, b, 'r']];
  const r = parseStatement([page([
    [[50, 'Statement 1 March 2026 to 31 March 2026']], [[50, 'Opening balance 100.00']],
    H, rr('2nd Mar', 'Coffee', '-4.00', '96.00'), rr('3rd Mar', 'Lunch', '-10.00', '86.00'), rr('13th Mar', 'Pay', '100.00', '186.00'),
  ])]);
  show('C ordinal dates', r, [['2026-03-02'], ['2026-03-03'], ['2026-03-13']]);
}
// D. US statement, all day numbers <= 12, footer "24/7" line votes DMY
{
  const H = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const rr = (d, desc, a, b) => [[50, d], [120, desc], [380, a, 'r'], [470, b, 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period March 1, 2026 to March 31, 2026']], [[50, 'Beginning balance 100.00']],
    H, rr('03/02', 'Coffee', '-4.00', '96.00'), rr('03/05', 'Lunch', '-10.00', '86.00'), rr('03/09', 'Pay', '100.00', '186.00'),
    [[50, '24/7 customer service: call 1-800-555-0100 or visit us online']],
  ])]);
  show('D US dates<=12 with "24/7" footer', r, [['2026-03-02'], ['2026-03-05'], ['2026-03-09']]);
}
// E. Two monthly statements concatenated in one PDF (bank "download Jan-Feb" bundle)
{
  const H = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const rr = (d, desc, a, b) => [[50, d], [120, desc], [380, a, 'r'], [470, b, 'r']];
  const p1 = page([[[50, 'Statement period 01/01/2026 to 01/31/2026']], [[50, 'Beginning balance 100.00']], [[50, 'Ending balance 90.00']], H, rr('01/15', 'A', '-10.00', '90.00')]);
  const p2 = page([[[50, 'Statement period 02/01/2026 to 02/28/2026']], [[50, 'Beginning balance 90.00']], [[50, 'Ending balance 70.00']], H, rr('02/15', 'B', '-20.00', '70.00')]);
  show('E two statements in one PDF', parseStatement([p1, p2]), [['2026-01-15', , -10], ['2026-02-15', , -20]]);
}
// F. Card: closing date and due date share a line; dates without year cross New Year (summary box layout)
{
  const r = parseStatement([page([
    [[50, 'Opening/Closing Date 12/15/25 - 01/14/26'], [330, 'Payment Due Date 02/08/26']],
    [[50, 'Previous Balance $100.00'], [330, 'Minimum Payment Due $25.00']],
    [[50, 'New Balance $170.00']],
    [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']],
    [[50, '12/20'], [120, 'GIFT SHOP'], [380, '40.00', 'r']], [[50, '01/05'], [120, 'FUEL'], [380, '30.00', 'r']],
  ])]);
  show('F card summary box: period + due date on one line', r, [['2025-12-20', , 40], ['2026-01-05', , 30]]);
}
// G. Statement where the transaction table has no opening row and the first row is a deposit in a Debit/Credit layout
//    plus a second account section (savings) with its own header and the same layout (should be separate, not chained)
// H. Amount column holding "1,234.56" and a separate CR/DR column ("Dr/Cr" header)
{
  const H = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r'], [400, 'Dr/Cr'], [480, 'Balance', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 01/03/2026 to 31/03/2026']], [[50, 'Opening balance 100.00']],
    H, [[50, '02/03/2026'], [120, 'ATM'], [380, '40.00', 'r'], [400, 'Dr'], [480, '60.00', 'r']], [[50, '15/03/2026'], [120, 'Salary'], [380, '500.00', 'r'], [400, 'Cr'], [480, '560.00', 'r']],
  ])]);
  show('H separate Dr/Cr column', r, [['2026-03-02', , -40], ['2026-03-15', , 500]]);
}
// I. Time stamp in date cell (fintech): "03/02/2026 14:32"
{
  const H = [[50, 'Date'], [140, 'Description'], [380, 'Amount', 'r'], [470, 'Balance', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']],
    H, [[50, '03/02/2026 14:32'], [140, 'Coffee'], [380, '-4.00', 'r'], [470, '96.00', 'r']], [[50, '03/15/2026 09:05'], [140, 'Pay'], [380, '100.00', 'r'], [470, '196.00', 'r']],
  ])]);
  show('I date with time', r, [['2026-03-02'], ['2026-03-15']]);
}
// J. Pending / authorisation section listed after posted transactions with same header (should not be in CSV or should be flagged)
{
  const H = [[50, 'Date'], [120, 'Description'], [380, 'Amount', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Previous balance 100.00']], [[50, 'New balance 140.00']],
    [[50, 'Transactions']], H, [[50, '03/02'], [120, 'Shop'], [380, '40.00', 'r']],
    [[50, 'Pending transactions (not included in balance)']], H, [[50, '03/31'], [120, 'Hotel hold'], [380, '200.00', 'r']],
  ])]);
  show('J pending section', r, [['2026-03-02', , 40]]);
}
// K. Running balance column, newest-first, no opening found: first-printed (newest) row unverifiable
// L. Same-y two-column page: account summary on the right side at the same y as transaction rows (sidebar)
{
  const H = [[50, 'Date'], [100, 'Description'], [260, 'Amount', 'r'], [330, 'Balance', 'r']];
  const r = parseStatement([page([
    [[50, 'Statement period 03/01/2026 to 03/31/2026']], [[50, 'Opening balance 100.00']],
    [...H, [400, 'Account summary']],
    [[50, '03/02'], [100, 'Coffee'], [260, '-4.00', 'r'], [330, '96.00', 'r'], [400, 'Deposits'], [560, '100.00', 'r']],
    [[50, '03/09'], [100, 'Pay'], [260, '100.00', 'r'], [330, '196.00', 'r'], [400, 'Fees'], [560, '0.00', 'r']],
  ])]);
  show('L sidebar on same lines as rows', r, [['2026-03-02', , -4], ['2026-03-09', , 100]]);
}
