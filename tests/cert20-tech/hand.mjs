// Hand-placed text items (as pdf.js gives them: x, y from bottom-left, width, height).
const W = s => s.length * 4.4;
const line = (y, cells, h = 9) => cells.map(([x, str, right]) => ({ str, x: right ? x - W(str) : x, y, w: W(str), h }));
// "fake bold": every item drawn twice, the second 0.4pt to the right (rounds to a different x)
const bold = items => items.flatMap(i => [i, { ...i, x: i.x + 0.4 }]);

export const handSpecs = [];

// H1: US checking, Date | Description | Withdrawals | Deposits | Balance, every word drawn twice slightly offset
{
  const rows = [['10/02', 'PAYROLL ACME', null, 1500.00], ['10/05', 'KROGER 412', 82.15, null], ['10/09', 'AT&T WIRELESS', 95.00, null], ['10/20', 'ATM WITHDRAWAL', 100.00, null]];
  let bal = 640.00; const items = [];
  items.push(...line(760, [[40, 'Valley State Bank'], [40, '']].slice(0, 1)), ...line(748, [[40, 'Personal Checking  Statement period 10/01/2026 - 10/31/2026']]), ...line(736, [[40, 'Beginning balance'], [200, '640.00', true]]));
  const exp = [];
  items.push(...line(712, [[40, 'Date'], [90, 'Description'], [330, 'Withdrawals', true], [410, 'Deposits', true], [490, 'Balance', true]]));
  let y = 700;
  for (const [d, desc, wd, dep] of rows) { bal = Math.round((bal + (dep || 0) - (wd || 0)) * 100) / 100; exp.push({ date: '2026-' + d.replace('/', '-'), amount: dep || -wd });
    items.push(...line(y, [[40, d], [90, desc], ...(wd ? [[330, wd.toFixed(2), true]] : []), ...(dep ? [[410, dep.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','), true]] : []), [490, bal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','), true]])); y -= 12; }
  items.push(...line(y - 10, [[40, 'Ending balance'], [200, bal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','), true]]));
  handSpecs.push({ id: 'H1-fake-bold-offset-duplicates', kind: 'bank', rows: exp, pages: [{ items: bold(items) }] });
  handSpecs.push({ id: 'H2-same-without-bold', kind: 'bank', rows: exp, pages: [{ items }] });
}

// H3: card, amounts right-aligned, payment marked with trailing "CR", charges plain; New Balance printed above the table on the same line as the due date
{
  const items = [];
  items.push(...line(760, [[40, 'Summit Rewards Visa']]), ...line(748, [[40, 'Statement Closing Date 10/24/2026']]),
    ...line(736, [[40, 'Previous Balance'], [200, '$300.00', true], [260, 'Payment Due Date 11/18/2026'], [420, 'Minimum Payment Due $25.00']]),
    ...line(724, [[40, 'New Balance'], [200, '$354.80', true], [260, 'Credit Limit $2,000.00']]));
  items.push(...line(700, [[40, 'Tran Date'], [100, 'Post Date'], [160, 'Description'], [480, 'Amount', true]]));
  const rows = [['10/01', '10/02', 'PAYMENT THANK YOU', '300.00 CR', -300], ['10/04', '10/05', 'PANERA BREAD #601', '14.80', 14.8], ['10/12', '10/13', 'COSTCO GAS #0144', '40.00', 40], ['10/19', '10/20', 'TARGET T-1889', '300.00', 300]];
  let y = 688; const exp = [];
  for (const [d, p, desc, a, v] of rows) { items.push(...line(y, [[40, d], [100, p], [160, desc], [480, a, true]])); exp.push({ date: '2026-' + d.replace('/', '-'), amount: v }); y -= 12; }
  handSpecs.push({ id: 'H3-card-cr-payment-equal-amount-charge', kind: 'card', rows: exp, pages: [{ items }] });
}
