// Hand-placed text items (as pdf.js gives them) for layouts that are awkward to print from HTML.
const W = 5.0; // approx width per character at 9pt
const it = (str, x, y, right = false) => ({ str, x: right ? x - str.length * W : x, y, w: str.length * W, h: 9 });
const m2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = v => Math.round(v * 100) / 100;

export function handProbes() {
  const out = [];
  // HP1: two-page checking; page 2 has no headings and every column sits 38pt further right; brought-forward line on page 2.
  {
    let bal = 2200.00; const open = bal;
    const rows = [['11/02', 'ACH CREDIT GUSTO PAYROLL', 1840.22], ['11/03', 'DEBIT CARD KING SOOPERS 0122', -76.41], ['11/05', 'ONLINE TRANSFER TO SAV 3391', -500.00], ['11/07', 'CHECK 3301', -220.00], ['11/09', 'DEBIT CARD NEW BALANCE BOULDER', -112.50], ['11/12', 'ACH DEBIT XCEL ENERGY', -91.17], ['11/14', 'ZELLE FROM K PATEL', 60.00], ['11/18', 'DEBIT CARD SAFEWAY 1520', -48.90], ['11/21', 'ACH DEBIT STATE FARM INS', -144.00], ['11/25', 'ATM WITHDRAWAL 1201 PEARL', -80.00]];
    const withBal = rows.map(([d, s, a]) => { bal = r2(bal + a); return [d, s, a, bal]; });
    const p1 = [it('Elevations Credit Union', 40, 760), it('Statement Period 11/01/2026 - 11/30/2026', 40, 745), it('Checking 0020', 40, 730),
      it('Beginning Balance', 40, 712), it('$' + m2(open), 300, 712, true), it('Ending Balance', 340, 712), it('$' + m2(bal), 560, 712, true),
      it('Date', 40, 690), it('Description', 90, 690), it('Withdrawals', 400, 690, true), it('Deposits', 480, 690, true), it('Balance', 560, 690, true)];
    let y = 675;
    withBal.slice(0, 6).forEach(([d, s, a, b]) => { p1.push(it(d, 40, y), it(s, 90, y), it(m2(a), a < 0 ? 400 : 480, y, true), it(m2(b), 560, y, true)); y -= 14; });
    p1.push(it('Balance carried forward', 90, y), it(m2(withBal[5][3]), 560, y, true));
    const p2 = [it('Page 2 of 2', 40, 770), it('Balance brought forward', 128, 750), it(m2(withBal[5][3]), 598, 750, true)];
    y = 735;
    withBal.slice(6).forEach(([d, s, a, b]) => { p2.push(it(d, 78, y), it(s, 128, y), it(m2(a), a < 0 ? 438 : 518, y, true), it(m2(b), 598, y, true)); y -= 14; });
    out.push({ name: 'HP1-cu-page2-shifted-no-heading', pages: [{ items: p1 }, { items: p2 }], rows: rows.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a })) });
  }
  // HP2: card with foreign-currency detail lines under some rows (the foreign amount sits left of the amount column).
  {
    const open = 820.00;
    const rows = [['11/03', 'PAYMENT THANK YOU', 820.00], ['11/04', 'HOTEL LISBOA CENTRO LISBON', -212.37, '195.00 EUR'], ['11/06', 'FOREIGN TRANSACTION FEE', -6.37], ['11/08', 'PINGO DOCE 0412 LISBON', -32.10, '29.47 EUR'], ['11/15', 'WHOLE FOODS MKT 10412', -64.88]];
    const close = r2(open - rows.reduce((s, r) => s + r[2], 0));
    const p = [it('Capital One Venture Card', 40, 760), it('Nov 1, 2026 - Nov 30, 2026 | 30 days in Billing Cycle', 40, 745),
      it('Previous Balance', 40, 725), it('Payments', 140, 725), it('Other Credits', 230, 725), it('Transactions', 320, 725), it('Fees Charged', 410, 725), it('New Balance', 500, 725),
      it('$' + m2(open), 40, 711), it('- $' + m2(820), 140, 711), it('- $0.00', 230, 711), it('+ $' + m2(309.35), 320, 711), it('+ $6.37', 410, 711), it('= $' + m2(close), 500, 711),
      it('Minimum Payment Due $25.00', 40, 695), it('Payment Due Date Dec 26, 2026', 250, 695),
      it('Trans Date', 40, 670), it('Post Date', 95, 670), it('Description', 150, 670), it('Amount', 560, 670, true)];
    let y = 655;
    for (const [d, s, a, fx] of rows) {
      p.push(it(d, 40, y), it(d, 95, y), it(s, 150, y), it((a > 0 ? '- $' : '$') + m2(a), 560, y, true)); y -= 12;
      if (fx) { p.push(it(fx, 150, y), it('Exchange Rate: 1.08909', 260, y)); y -= 12; }
    }
    out.push({ name: 'HP2-card-foreign-currency-lines', card: true, pages: [{ items: p }], rows: rows.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a })) });
  }
  // HP3: tight table where amount and balance are one text run, with negative balances in parentheses (overdrawn).
  {
    let bal = 45.10; const open = bal;
    const rows = [['11/02', 'POS PURCHASE WALGREENS 1102', -60.00], ['11/03', 'OVERDRAFT FEE', -35.00], ['11/05', 'DIRECT DEPOSIT US TREASURY 310', 612.00], ['11/09', 'POS PURCHASE MEIJER 223', -101.44]];
    const p = [it('Fifth Third Momentum Checking', 40, 760), it('Statement Period 11/01/2026 - 11/30/2026', 40, 745), it('Beginning Balance $' + m2(open), 40, 730),
      it('Date', 40, 700), it('Description', 90, 700), it('Amount', 470, 700, true), it('Balance', 560, 700, true)];
    let y = 685;
    for (const [d, s, a] of rows) { bal = r2(bal + a); const bs = bal < 0 ? '(' + m2(bal) + ')' : m2(bal); const as = a < 0 ? '-' + m2(a) : m2(a); const txt = as + '  ' + bs; p.push(it(d, 40, y), it(s, 90, y), { str: as + ' ' + bs, x: 560 - txt.length * W, y, w: txt.length * W, h: 9 }); y -= 14; }
    p.push(it('Ending Balance $' + m2(bal), 40, y - 10));
    out.push({ name: 'HP3-tight-amount-balance-parens-overdrawn', pages: [{ items: p }], rows: rows.map(([d, , a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a })) });
  }
  return out;
}
