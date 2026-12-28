// Hand-placed text items (as pdf.js gives them: x, y in PDF units, y up) for layouts that are hard to print from HTML.
const r2 = v => Math.round(v * 100) / 100;
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const W = 4.4; // average glyph width at 8pt
const it = (x, y, str, h = 8) => ({ str, x, y, w: str.length * W, h });
const right = (x1, y, str) => it(x1 - str.length * W, y, str); // right-aligned at x1
export const handStatements = [];

// H1. UK current account: balances with CR/DR printed as separate text runs, goes overdrawn, page 2 has no heading
// and its money columns sit 24pt further right.
{
  const open = 310.25;
  const rows = [['02 Nov', 'FPI ACME LTD SALARY 400012 1234', 1450], ['04 Nov', 'DD BRITISH GAS 8812', -96], ['06 Nov', 'DEB TESCO STORES 3021', -48.15], ['09 Nov', 'SO LANDLORD LTD RENT', -1650], ['12 Nov', 'DEB SHELL HAMMERSMITH', -55.10],
    ['16 Nov', 'FPO J SMITH REF LOAN', -40], ['20 Nov', 'FPI HMRC TAX REFUND', 88.20], ['27 Nov', 'DD EE LIMITED', -32], ['28 Nov', 'FPI ACME LTD BONUS', 250]];
  const pages = [{ items: [] }, { items: [] }];
  const P = pages[0].items;
  P.push(it(40, 760, 'Thameside Bank plc', 12), it(40, 744, 'Classic Account'), it(40, 732, 'Statement period 01 November 2026 to 30 November 2026'), it(40, 720, 'Sort code 30-99-11 Account number 01234567'));
  const cols = { date: 40, desc: 95, out: 400, inn: 470, bal: 545 };
  P.push(it(cols.date, 690, 'Date'), it(cols.desc, 690, 'Details'), right(cols.out, 690, 'Withdrawals'), right(cols.inn, 690, 'Deposits'), right(cols.bal, 690, 'Balance'));
  let y = 674, b = open;
  P.push(it(cols.date, y, '01 Nov'), it(cols.desc, y, 'BALANCE BROUGHT FORWARD'), right(cols.bal, y, m(open)), it(cols.bal + 3, y, 'CR'));
  const split = 5;
  rows.forEach((x, i) => {
    const pg = i < split ? 0 : 1, items = pages[pg].items, shift = pg ? 24 : 0;
    if (i === split) y = 740;
    y -= 14; b = r2(b + x[2]);
    items.push(it(cols.date, y, x[0]), it(cols.desc, y, x[1]));
    if (x[2] < 0) items.push(right(cols.out + shift, y, m(x[2]))); else items.push(right(cols.inn + shift, y, m(x[2])));
    items.push(right(cols.bal + shift, y, m(b)), it(cols.bal + shift + 3, y, b < 0 ? 'DR' : 'CR'));
  });
  pages[1].items.push(it(40, 770, 'Page 2 of 2'));
  y -= 14; pages[1].items.push(it(cols.desc, y, 'CLOSING BALANCE'), right(cols.bal + 24, y, m(b)), it(cols.bal + 27, y, b < 0 ? 'DR' : 'CR'));
  handStatements.push({ name: 'hand-uk-crdr-runs-overdrawn-p2-shifted', kind: 'bank', pages, exp: rows.map(x => ({ date: '2026-11-' + x[0].slice(0, 2), a: x[2] })), open, close: b });
}

// H2. US card across New Year: dates without a year, statement period 12/15/2025 - 01/14/2026.
{
  const prev = 640.12;
  const rows = [['12/16', 'AMAZON.COM*2K4AB AMZN.COM/BILL WA', -54.99], ['12/22', 'PAYMENT THANK YOU', 640.12], ['12/24', 'BEST BUY 00012 DENVER CO', -329.99], ['12/31', 'KING SOOPERS #12 DENVER CO', -88.41], ['01/03', 'BEST BUY 00012 DENVER CO RETURN', 49.99], ['01/09', 'XCEL ENERGY ONLINE PMT', -112.30]];
  const close = r2(prev - rows.reduce((s, x) => s + x[2], 0));
  const P = [];
  P.push(it(40, 760, 'Front Range Rewards Visa', 12), it(40, 744, 'Statement period 12/15/2025 - 01/14/2026'));
  P.push(it(40, 728, 'Previous Balance'), right(250, 728, '$' + m(prev)), it(300, 728, 'Payment Due Date'), right(520, 728, '02/08/2026'));
  P.push(it(40, 716, 'New Balance'), right(250, 716, '$' + m(close)), it(300, 716, 'Minimum Payment Due'), right(520, 716, '$25.00'));
  P.push(it(40, 704, 'Credit Limit'), right(250, 704, '$7,500.00'));
  P.push(it(40, 680, 'Trans Date'), it(110, 680, 'Description'), right(540, 680, 'Amount'));
  let y = 680;
  for (const x of rows) { y -= 14; P.push(it(40, y, x[0]), it(110, y, x[1]), right(540, y, (x[2] > 0 ? '-' : '') + '$' + m(x[2]))); }
  handStatements.push({ name: 'hand-us-card-new-year', kind: 'card', pages: [{ items: P }], exp: rows.map(x => ({ date: (x[0].startsWith('12') ? '2025-' : '2026-') + x[0].replace('/', '-'), a: x[2], p: -Math.sign(x[2]) })), open: prev, close });
}

// H3. Combined checking + savings statement with per-account and "Total" summary balances.
{
  const ck = { open: 1000, rows: [['11/03', 'PAYROLL ACME', 900], ['11/08', 'TRANSFER TO SAVINGS 5678', -200], ['11/15', 'GROCERY OUTLET 12', -150], ['11/22', 'CITY WATER UTIL', -300]] };
  const sv = { open: 5000, rows: [['11/08', 'TRANSFER FROM CHECKING 1234', 200], ['11/30', 'INTEREST PAID', 10]] };
  for (const a of [ck, sv]) a.close = r2(a.open + a.rows.reduce((s, x) => s + x[2], 0));
  const P = [];
  P.push(it(40, 760, 'Prairie State Bank', 12), it(40, 744, 'Statement period 11/01/2026 - 11/30/2026'));
  P.push(it(40, 724, 'Account summary'), it(250, 724, 'Beginning balance'), it(400, 724, 'Ending balance'));
  P.push(it(40, 712, 'Everyday Checking ...1234'), right(330, 712, m(ck.open)), right(480, 712, m(ck.close)));
  P.push(it(40, 700, 'Statement Savings ...5678'), right(330, 700, m(sv.open)), right(480, 700, m(sv.close)));
  P.push(it(40, 688, 'Total'), right(330, 688, m(ck.open + sv.open)), right(480, 688, m(r2(ck.close + sv.close))));
  let y = 660;
  for (const [title, a] of [['Everyday Checking ...1234', ck], ['Statement Savings ...5678', sv]]) {
    P.push(it(40, y, title)); y -= 14;
    P.push(it(40, y, 'Date'), it(90, y, 'Description'), right(420, y, 'Amount'), right(520, y, 'Balance')); y -= 14;
    P.push(it(90, y, 'Beginning balance'), right(520, y, m(a.open))); let b = a.open;
    for (const x of a.rows) { y -= 14; b = r2(b + x[2]); P.push(it(40, y, x[0]), it(90, y, x[1]), right(420, y, (x[2] < 0 ? '-' : '') + m(x[2])), right(520, y, m(b))); }
    y -= 14; P.push(it(90, y, 'Ending balance'), right(520, y, m(b))); y -= 24;
  }
  handStatements.push({ name: 'hand-combined-total-summary', kind: 'bank', pages: [{ items: P }], exp: [...ck.rows, ...sv.rows].map(x => ({ date: '2026-' + x[0].replace('/', '-'), a: x[2] })), multi: true });
}
