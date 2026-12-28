// cert28 hand-placed text items (pdf.js-shaped: x, y baseline, w, h). Numbers are right-aligned at column edges.
const W = s => s.length * 4.6;
const L = (x, str) => ({ str, x, w: W(str), h: 9 });
const R = (right, str) => ({ str, x: right - W(str), w: W(str), h: 9 });
function page(lines, y0 = 760, pitch = 14) { const items = []; lines.forEach((l, i) => { for (const it of l) items.push({ ...it, y: it.y ?? y0 - i * pitch }); }); return { items }; }
const money = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = v => Math.round(v * 100) / 100;

export const cases = [];

// H1: debit / credit / balance, where the deposit and balance runs merge into one text item in tight rows.
{
  const tx = [['11/02/2026', 'POS DEBIT GROCERY OUTLET', -54.21], ['11/04/2026', 'ACH CREDIT ACME PAYROLL', 900.00], ['11/09/2026', 'CHECK 2210', -300.00], ['11/12/2026', 'ACH CREDIT IRS TREAS 310 TAX REF', 412.00], ['11/20/2026', 'ATM WITHDRAWAL', -60.00]];
  let b = 569.65; const lines = [[L(40, 'Sample Bank'), L(300, 'Statement Period 11/01/2026 - 11/30/2026')], [L(40, 'Beginning Balance'), R(560, '569.65')], [L(40, 'Ending Balance'), R(560, money(569.65 + tx.reduce((a, x) => a + x[2], 0)))], [],
    [L(40, 'Date'), L(110, 'Description'), R(420, 'Debits'), R(490, 'Credits'), R(560, 'Balance')]];
  for (const x of tx) { b = r2(b + x[2]); const cells = [L(40, x[0]), L(110, x[1])]; if (x[2] < 0) cells.push(R(420, money(x[2])), R(560, money(b))); else { const s = money(x[2]) + ' ' + money(b); cells.push({ str: s, x: 560 - W(s), w: W(s), h: 9 }); } lines.push(cells); }
  cases.push({ name: 'h1-merged-credit-balance-run', pages: [page(lines)], truth: { kind: 'bank', rows: tx.map(x => ({ date: x[0].slice(6) + '-' + x[0].slice(0, 2) + '-' + x[0].slice(3, 5), amt: x[2] })) } });
}

// H2: "fake bold" PDF (each run drawn twice at the same spot) with two genuine identical transactions.
{
  const tx = [['10/03', 'SQ *COFFEE BAR', -4.50], ['10/03', 'SQ *COFFEE BAR', -4.50], ['10/10', 'DEPOSIT', 250.00], ['10/18', 'ELECTRIC CO', -88.10]];
  let b = 100.00; const lines = [[L(40, 'Sample Credit Union'), L(300, 'Statement Period 10/01/2026 to 10/31/2026')], [L(40, 'Share Draft Checking')], [L(40, 'Date'), L(110, 'Description'), R(450, 'Amount'), R(560, 'Balance')], [L(40, '10/01'), L(110, 'Beginning Balance'), R(560, '100.00')]];
  for (const x of tx) { b = r2(b + x[2]); lines.push([L(40, x[0]), L(110, x[1]), R(450, (x[2] < 0 ? '-' : '') + money(x[2])), R(560, money(b))]); }
  lines.push([L(40, '10/31'), L(110, 'Ending Balance'), R(560, money(b))]);
  const p = page(lines); p.items = p.items.flatMap(it => [it, { ...it }]);
  cases.push({ name: 'h2-fake-bold-identical-rows', pages: [p], truth: { kind: 'bank', rows: tx.map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] })) } });
}

// H3: page 2 laid out wider (no repeated heading), signed amounts with balance; opening and closing in summary.
{
  const tx1 = [['09/02', 'PAYROLL ACME', 1800.00], ['09/05', 'RENT', -1400.00], ['09/09', 'GROCER', -66.66]];
  const tx2 = [['09/15', 'GAS', -40.00], ['09/22', 'PAYROLL ACME', 1800.00], ['09/29', 'INSURANCE', -210.34]];
  let b = 300.00; const open = b;
  const p1 = [[L(40, 'Sample Bank'), L(300, 'Statement period September 1, 2026 to September 30, 2026')], [L(40, 'Opening balance'), R(560, money(open))], [L(40, 'Closing balance'), R(560, money(open + [...tx1, ...tx2].reduce((a, x) => a + x[2], 0)))], [], [L(40, 'Date'), L(110, 'Description'), R(450, 'Amount'), R(560, 'Balance')]];
  for (const x of tx1) { b = r2(b + x[2]); p1.push([L(40, x[0]), L(110, x[1]), R(450, (x[2] < 0 ? '-' : '') + money(x[2])), R(560, money(b))]); }
  const p2 = [[L(30, 'Account activity continued')]];
  for (const x of tx2) { b = r2(b + x[2]); p2.push([L(30, x[0]), L(90, x[1]), R(610, (x[2] < 0 ? '-' : '') + money(x[2])), R(740, money(b))]); }
  cases.push({ name: 'h3-page2-wider-no-heading', pages: [page(p1), page(p2)], truth: { kind: 'bank', rows: [...tx1, ...tx2].map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] })) } });
}

// H4: card statement whose description cells contain numbers that look like amounts (cashback, unit price).
{
  const tx = [['11/03', 'WALMART #1123 CASHBACK 20.00', 74.12], ['11/07', 'PAYMENT - THANK YOU', -300.00], ['11/12', 'GALLONS 12.50 @ 3.59 SHELL', 44.88]];
  const prev = 412.30, nb = r2(prev + tx.reduce((a, x) => a + x[2], 0));
  const lines = [[L(40, 'Sample Card'), L(300, 'Billing Period 10/16/2026 - 11/15/2026')], [L(40, 'Previous Balance'), R(560, '$' + money(prev))], [L(40, 'New Balance'), R(560, '$' + money(nb))], [L(40, 'Minimum Payment Due'), R(560, '$25.00')], [L(40, 'Payment Due Date'), R(560, '12/10/2026')], [],
    [L(40, 'Date'), L(110, 'Description'), R(560, 'Amount')]];
  for (const x of tx) lines.push([L(40, x[0]), L(110, x[1]), R(560, (x[2] < 0 ? '-' : '') + money(x[2]))]);
  cases.push({ name: 'h4-card-numbers-in-description', pages: [page(lines)], truth: { kind: 'card', rows: tx.map(x => ({ date: '2026-' + x[0].slice(0, 2) + '-' + x[0].slice(3), amt: x[2] })) } });
}
