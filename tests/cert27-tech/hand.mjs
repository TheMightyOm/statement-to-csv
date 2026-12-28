// cert27 hand-placed probes: text items as pdf.js reports them, for layouts HTML printing can't produce.
const CW = 4.4; // average glyph width at 8pt
const it = (str, x, y, h = 8) => ({ str, x, y, w: str.length * CW, h });
const right = (str, x1, y, h = 8) => it(str, x1 - str.length * CW, y, h); // right-aligned at x1
const glyphs = (str, x, y, h = 8) => [...str].map((ch, i) => ({ str: ch, x: x + i * CW, y, w: ch === ' ' ? CW : CW, h })).filter(g => g.str !== ' ');
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = v => Math.round(v * 100) / 100;
export const handProbes = [];

// H1: every glyph is its own text item (some report generators), Debits / Credits / Balance
{
  const items = []; let y = 740;
  const T = (s, x, yy = y, f = glyphs) => items.push(...f(s, x, yy));
  T('Mill River Savings Bank', 40); y -= 14; T('Statement Period: 03/01/2026 - 03/31/2026', 40); y -= 14;
  T('Beginning Balance', 40); T('$2,410.00', 200); y -= 12; const tx = [['03/03/2026', 'ACH DEPOSIT EMPLOYER PAYROLL', 1500], ['03/06/2026', 'DEBIT CARD STOP & SHOP 0421', -88.12], ['03/14/2026', 'CHECK #311', -400], ['03/22/2026', 'ONLINE TRANSFER TO SAVINGS', -250], ['03/30/2026', 'INTEREST', 0.41]];
  let bal = 2410; for (const [, , a] of tx) bal = r2(bal + a);
  T('Ending Balance', 40); T('$' + m(bal), 200); y -= 22;
  T('Date', 40); T('Description', 100); T('Debits', 330); T('Credits', 400); T('Balance', 470); y -= 12;
  bal = 2410; for (const [d, s, a] of tx) { bal = r2(bal + a); T(d, 40); T(s, 100); if (a < 0) items.push(...glyphs(m(a), 370 - m(a).length * CW, y)); else items.push(...glyphs(m(a), 440 - m(a).length * CW, y)); items.push(...glyphs(m(bal), 515 - m(bal).length * CW, y)); y -= 12; }
  handProbes.push({ name: 'h1-per-glyph-items', pages: [{ items }], exp: { kind: 'bank', rows: tx.map(([d, , a]) => ({ date: d, amount: a })) } });
}

// H2: "$" drawn as its own item at the column's left edge, minus signs drawn separately a few points left
{
  const items = []; let y = 740;
  items.push(it('Coastal Credit Union', 40, y)); y -= 14; items.push(it('Statement period 04/01/2026 to 04/30/2026', 40, y)); y -= 14;
  const open = 812.55; const tx = [['04/02', 'POS PURCHASE PUBLIX #1120', -54.21], ['04/07', 'DIRECT DEPOSIT US TREASURY 310', 1210.00], ['04/12', 'ATM WITHDRAWAL 7781', -60.00], ['04/19', 'BILL PAY FPL ELECTRIC', -133.48], ['04/28', 'DIVIDEND', 0.88]];
  let bal = open; for (const [, , a] of tx) bal = r2(bal + a);
  items.push(it('Previous Balance', 40, y), it('$', 200, y), right(m(open), 260, y)); y -= 12; items.push(it('New Balance', 40, y), it('$', 200, y), right(m(bal), 260, y)); y -= 22;
  items.push(it('Date', 40, y), it('Transaction Description', 90, y), it('Amount', 380, y), it('Balance', 470, y)); y -= 12;
  bal = open; for (const [d, s, a] of tx) { bal = r2(bal + a); items.push(it(d, 40, y), it(s, 90, y), it('$', 372, y), right(m(a), 430, y), it('$', 462, y), right(m(bal), 520, y)); if (a < 0) items.push(it('-', 430 - m(a).length * CW - 7, y)); y -= 12; }
  handProbes.push({ name: 'h2-dollar-and-minus-separate-items', pages: [{ items }], exp: { kind: 'bank', rows: tx.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a })) } });
}

// H3: amounts sit on a slightly different baseline than the date and description (3pt and 5pt lower)
{
  const items = []; let y = 740;
  items.push(it('Frontier Bank', 40, y)); y -= 14; items.push(it('Statement Period 05/01/2026 through 05/31/2026', 40, y)); y -= 14;
  const open = 1500; const tx = [['05/04', 'PAYROLL DEPOSIT', 980.00, 3], ['05/09', 'WALMART SUPERCENTER 4412', -122.35, 5], ['05/15', 'XCEL ENERGY AUTOPAY', -76.10, 3], ['05/23', 'CHECK 1020', -300.00, 5]];
  let bal = open; for (const [, , a] of tx) bal = r2(bal + a);
  items.push(it('Beginning Balance', 40, y), right(m(open), 260, y)); y -= 12; items.push(it('Ending Balance', 40, y), right(m(bal), 260, y)); y -= 22;
  items.push(it('Date', 40, y), it('Description', 90, y), it('Withdrawals', 330, y), it('Deposits', 410, y), it('Balance', 480, y)); y -= 16;
  bal = open; for (const [d, s, a, off] of tx) { bal = r2(bal + a); items.push(it(d, 40, y), it(s, 90, y), right(m(a), a < 0 ? 380 : 450, y - off), right(m(bal), 520, y - off)); y -= 18; }
  handProbes.push({ name: 'h3-amount-baseline-offset', pages: [{ items }], exp: { kind: 'bank', rows: tx.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a })) } });
}

// H4: card statement whose right sidebar prints "Minimum Payment Due $35.00" on the same line as a transaction row
{
  const items = []; let y = 740;
  items.push(it('Granite Visa Signature', 40, y)); y -= 14; items.push(it('Opening/Closing Date 04/02/26 - 05/01/26', 40, y)); y -= 14;
  const prev = 640.00; const tx = [['04/05', 'PAYMENT THANK YOU', -640.00], ['04/08', 'WHOLE FOODS #10233', 82.19], ['04/16', 'EXXON 4471', 38.50], ['04/24', 'HULU 877-8244858', 17.99]];
  let nb = prev; for (const [, , a] of tx) nb = r2(nb + a);
  items.push(it('Previous Balance', 40, y), right('$' + m(prev), 260, y)); y -= 12; items.push(it('New Balance', 40, y), right('$' + m(nb), 260, y)); y -= 22;
  items.push(it('Date of Transaction', 40, y), it('Merchant Name or Transaction Description', 110, y), it('$ Amount', 330, y)); y -= 12;
  tx.forEach(([d, s, a], i) => { items.push(it(d, 40, y), it(s, 110, y), right((a < 0 ? '-' : '') + m(a), 370, y)); if (i === 1) items.push(it('Minimum Payment Due', 430, y), right('$35.00', 570, y)); if (i === 2) items.push(it('Payment Due Date', 430, y), it('05/26/26', 530, y)); y -= 12; });
  handProbes.push({ name: 'h4-card-sidebar-on-row-line', pages: [{ items }], exp: { kind: 'card', rows: tx.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: -a })) } });
}
