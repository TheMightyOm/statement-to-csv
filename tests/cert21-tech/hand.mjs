// Hand-placed text items (as pdf.js reports them: x, y from the bottom-left, width, height) fed straight to parseStatement.
// Widths use a rough Helvetica estimate (0.5 em per character) at 9 pt.
const W = (s, h = 9) => s.length * h * 0.5;
const item = (str, x, y, h = 9) => ({ str, x, y, w: W(str, h), h });
const right = (str, xr, y, h = 9) => item(str, xr - W(str, h), y, h);
const f2 = n => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = n => Math.round(n * 100) / 100;
export const handSpecs = [];

// H1 UK card: "CR" printed as a separate text run after the amount, no Dr/Cr column heading
{
  const rows = [['21 Oct', 'SAINSBURYS S/MKTS', -42.18], ['28 Oct', 'PAYMENT RECEIVED - THANK YOU', 300.00], ['02 Nov', 'ASOS.COM LONDON', -79.00], ['06 Nov', 'ASOS.COM REFUND', 25.00], ['11 Nov', 'DELIVEROO LONDON', -21.65]];
  const prev = 300.00, nb = r2(prev - rows.reduce((a, r) => a + r[2], 0));
  let y = 760; const it = [];
  it.push(item('Platinum Card statement', 40, y, 14)); y -= 20;
  it.push(item('Statement period 19 Oct 2026 to 18 Nov 2026', 40, y)); y -= 14;
  it.push(item('Previous balance', 40, y), right('£' + f2(prev), 260, y)); y -= 12;
  it.push(item('New balance', 40, y), right('£' + f2(nb), 260, y)); y -= 12;
  it.push(item('Minimum payment', 40, y), right('£25.00', 260, y)); y -= 24;
  it.push(item('Date', 40, y), item('Description', 110, y), item('Amount', 470, y)); y -= 14;
  for (const r of rows) { it.push(item(r[0], 40, y), item(r[1], 110, y), right(f2(r[2]), 505, y)); if (r[2] > 0) it.push(item('CR', 512, y)); y -= 13; }
  handSpecs.push({ name: 'H1-uk-card-separate-CR-run', kind: 'card', pages: [{ items: it }], expect: rows.map(r => ({ date: '2026-' + (r[0].endsWith('Oct') ? '10' : '11') + '-' + r[0].slice(0, 2), amount: r[2] })) });
}

// H2 US checking, every word its own text item (word-positioned PDF), running balance, two pages
{
  const open = 1500.00;
  const rows = [['10/02', 'POS PURCHASE TARGET 00012 AUSTIN TX', -64.33], ['10/03', 'DIRECT DEPOSIT HEB PAYROLL', 1210.00], ['10/09', 'ONLINE PAYMENT AUSTIN ENERGY', -133.40], ['10/15', 'ATM WITHDRAWAL 6TH ST', -100.00],
    ['10/18', 'MOBILE CHECK DEPOSIT', 250.00], ['10/22', 'POS PURCHASE WHATABURGER 312', -14.22], ['10/27', 'ACH DEBIT STATE FARM INS', -98.75], ['10/30', 'SERVICE CHARGE', -5.00]];
  const words = (s, x, y) => { const out = []; let cx = x; for (const w of s.split(' ')) { out.push(item(w, cx, y)); cx += W(w) + 2.5; } return out; };
  let bal = open; const mk = (list, top) => { const it = []; let y = top; it.push(...words('Date', 40, y), ...words('Description', 90, y), ...words('Withdrawals', 360, y), ...words('Deposits', 440, y), ...words('Balance', 515, y)); y -= 14;
    for (const r of list) { bal = r2(bal + r[2]); it.push(item(r[0], 40, y), ...words(r[1], 90, y), right(f2(r[2]), r[2] < 0 ? 412 : 482, y), right(f2(bal), 560, y)); y -= 13; } return it; };
  const head = [...words('Lone Star Community Bank', 40, 770), ...words('Statement Period 10/01/2026 through 10/31/2026', 40, 755), ...words('Personal Checking Account 00451', 40, 742), ...words('Beginning Balance', 40, 728), right('$' + f2(open), 250, 728)];
  const p1 = [...head, ...mk(rows.slice(0, 5), 700), ...words('Page 1 of 2', 280, 40)];
  const p2 = [...mk(rows.slice(5), 740), ...words('Ending Balance', 40, 640), right('$' + f2(bal), 250, 640), ...words('Page 2 of 2', 280, 40)];
  handSpecs.push({ name: 'H2-us-word-items-2pg', kind: 'bank', pages: [{ items: p1 }, { items: p2 }], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// H3 Fake bold: header, summary and total lines drawn twice 0.6 pt apart (rows are plain)
{
  const open = 2200.00;
  const rows = [['11/03', 'PAYROLL ACME', 1800.00], ['11/05', 'RENT PAYMENT ZELLE', -1400.00], ['11/12', 'GROCERY OUTLET 22', -76.20], ['11/20', 'CITY WATER UTIL', -48.10]];
  const bold = (s, x, y, h) => [item(s, x, y, h), item(s, x + 0.6, y, h)];
  const close = r2(open + rows.reduce((a, r) => a + r[2], 0));
  const it = [...bold('Summit Savings Bank', 40, 770, 12), item('Checking Statement 11/01/2026 - 11/30/2026', 40, 752),
    ...bold('Beginning Balance', 40, 736, 9), ...bold('$' + f2(open), 220, 736, 9), ...bold('Ending Balance', 40, 722, 9), ...bold('$' + f2(close), 220, 722, 9),
    ...bold('Date', 40, 690, 9), ...bold('Description', 100, 690, 9), ...bold('Amount', 470, 690, 9)];
  let y = 676; for (const r of rows) { it.push(item(r[0], 40, y), item(r[1], 100, y), right((r[2] < 0 ? '-' : '') + f2(r[2]), 510, y)); y -= 13; }
  handSpecs.push({ name: 'H3-fake-bold-summary', kind: 'bank', pages: [{ items: it }], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// H4 Minus sign drawn as its own glyph run at the left edge of the amount column, opening/closing in summary, no running balance
{
  const open = 900.00;
  const rows = [['11/02', 'POS WALGREENS 1123', -22.41], ['11/06', 'PAYROLL DIRECT DEP', 1325.10], ['11/13', 'CHECK 2041', -300.00], ['11/21', 'ACH DEBIT COMCAST', -89.99]];
  const close = r2(open + rows.reduce((a, r) => a + r[2], 0));
  const it = [item('Prairie State Bank', 40, 770, 12), item('Statement Period 11/01/2026 through 11/30/2026 Checking Account 7781', 40, 752),
    item('Beginning Balance', 40, 736), right('$' + f2(open), 250, 736), item('Ending Balance', 40, 722), right('$' + f2(close), 250, 722),
    item('Date', 40, 690), item('Description', 100, 690), item('Amount', 460, 690)];
  let y = 676; for (const r of rows) { it.push(item(r[0], 40, y), item(r[1], 100, y), right(f2(r[2]), 515, y)); if (r[2] < 0) it.push(item('-', 462, y)); y -= 13; }
  handSpecs.push({ name: 'H4-detached-minus-glyph', kind: 'bank', pages: [{ items: it }], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}
