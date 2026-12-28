// cert24 hand-placed text items (pdf.js-like: x, y in points, y grows upwards). Invented data.
const W = (s, h) => s.length * h * 0.5;
const item = (x, y, str, h = 8) => ({ str, x, y, w: W(str, h), h });
const right = (x1, y, str, h = 8) => item(x1 - W(str, h), y, str, h);
const money = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const out = [];

// H1: single signed Amount column where the minus sign is its own text run, set apart from the digits
{
  const opening = 1000, rows = [['03/02', 'GROCERY OUTLET', -45.10], ['03/05', 'PAYROLL DEPOSIT', 1200.00], ['03/09', 'RENT PAYMENT', -900.00], ['03/12', 'COFFEE HOUSE', -4.50], ['03/20', 'REFUND ONLINE STORE', 19.99]];
  const items = [item(40, 760, 'Riverside Bank'), item(40, 745, 'Statement period 03/01/2026 - 03/31/2026'), item(40, 730, 'Beginning balance'), right(560, 730, money(opening)),
    item(40, 700, 'Date'), item(100, 700, 'Description'), right(470, 700, 'Amount'), right(560, 700, 'Balance')];
  let b = opening, y = 685; const exp = [];
  for (const [d, t, a] of rows) { b = Math.round((b + a) * 100) / 100; items.push(item(40, y, d), item(100, y, t), right(470, y, money(a)), right(560, y, money(b))); if (a < 0) items.push(item(470 - W(money(a), 8) - 14, y, '-')); exp.push({ date: '2026-' + d.replace('/', '-'), amt: a }); y -= 14; }
  items.push(item(40, y - 6, 'Ending balance'), right(560, y - 6, money(b)));
  out.push({ name: 'H1-minus-sign-separate-run', pages: [{ items }], rows: exp });
}

// H2: card, "$" printed at the left of the amount column as its own run, credits marked CR in a separate run 18pt right
{
  const prev = 300, rows = [['03/01', 'PAYMENT RECEIVED THANK YOU', 300.00], ['03/03', 'BOOKSHOP DOWNTOWN', -42.00], ['03/07', 'FUEL STATION 22', -38.40], ['03/11', 'BOOKSHOP DOWNTOWN', 12.00], ['03/19', 'PHARMACY 9', -9.99]];
  const items = [item(40, 760, 'Example Card Services'), item(40, 745, 'Statement period 02/22/2026 to 03/21/2026'), item(40, 730, 'Previous balance'), right(560, 730, '$' + money(prev)),
    item(40, 716, 'Minimum payment due'), right(560, 716, '$25.00'), item(40, 702, 'Credit limit'), right(560, 702, '$3,000.00'),
    item(40, 680, 'Date'), item(100, 680, 'Description'), right(520, 680, 'Amount')];
  let y = 665, bal = prev; const exp = [];
  for (const [d, t, a] of rows) { bal = Math.round((bal - a) * 100) / 100; items.push(item(40, y, d), item(100, y, t), item(440, y, '$'), right(520, y, money(a))); if (a > 0) items.push(item(538, y, 'CR')); exp.push({ date: '2026-' + d.replace('/', '-'), amt: a }); y -= 14; }
  items.push(item(40, y - 6, 'New balance'), right(520, y - 6, '$' + money(bal)));
  out.push({ name: 'H2-card-dollar-and-cr-runs', pages: [{ items }], rows: exp, card: true });
}

// H3: two pages with BF/CF; page 1's column headings are one text run, page 2's are separate runs
{
  const opening = 2500;
  const mk = (list, startBal, pageNo, merged, last) => {
    const items = [item(40, 770, 'Fernhill Bank plc'), item(40, 756, 'Statement 1 March 2026 to 31 March 2026'), item(40, 742, `Page ${pageNo} of 2`)];
    if (pageNo === 1) items.push(item(40, 728, 'Opening balance'), right(560, 728, '£' + money(opening)));
    if (merged) items.push({ str: 'Date      Details                                                              Paid out         Paid in          Balance', x: 40, y: 700, w: 520, h: 8 });
    else items.push(item(40, 700, 'Date'), item(100, 700, 'Details'), right(400, 700, 'Paid out'), right(480, 700, 'Paid in'), right(560, 700, 'Balance'));
    let y = 686, b = startBal; items.push(item(100, y, 'Balance brought forward'), right(560, y, money(b))); y -= 14;
    const exp = [];
    for (const [d, t, a] of list) { b = Math.round((b + a) * 100) / 100; items.push(item(40, y, d), item(100, y, t), right(a < 0 ? 400 : 480, y, money(a)), right(560, y, money(b))); exp.push({ date: '2026-03-' + d.split(' ')[0].padStart(2, '0'), amt: a }); y -= 14; }
    items.push(item(100, y, last ? 'Closing balance' : 'Balance carried forward'), right(560, y, money(b)));
    return { items, b, exp };
  };
  const p1 = mk([['2 Mar', 'Card payment SUPERMARKET', -61.20], ['4 Mar', 'Salary NORTHWIND LTD', 2100.00], ['6 Mar', 'Direct debit COUNCIL', -140.00], ['9 Mar', 'Transfer to savings', -500.00]], opening, 1, true, false);
  const p2 = mk([['12 Mar', 'Card payment FUEL', -48.75], ['18 Mar', 'Direct debit MOBILE', -22.00], ['25 Mar', 'Refund RETAILER', 15.49]], p1.b, 2, false, true);
  out.push({ name: 'H3-merged-heading-run-page1', pages: [{ items: p1.items }, { items: p2.items }], rows: [...p1.exp, ...p2.exp] });
}

// H4: card with an authorisations-on-hold box above the posted transactions
{
  const prev = 120.00, rows = [['03/02', 'PAYMENT THANK YOU', 120.00], ['03/04', 'GROCER 12', -55.30], ['03/08', 'STREAMING SVC', -15.99], ['03/15', 'HARDWARE STORE', -72.10]];
  const items = [item(40, 770, 'Sample Card Co'), item(40, 756, 'Statement period 02/21/2026 - 03/20/2026'), item(40, 742, 'Previous Balance'), right(560, 742, '$' + money(prev)),
    item(40, 728, 'Payment Due Date 04/15/2026'), item(40, 714, 'Minimum Payment Due'), right(560, 714, '$25.00'),
    item(40, 690, 'Authorizations pending'), item(40, 676, 'Date'), item(100, 676, 'Description'), right(560, 676, 'Amount'),
    item(40, 662, '03/19'), item(100, 662, 'HOTEL HOLD'), right(560, 662, '200.00'),
    item(40, 636, 'Transactions'), item(40, 622, 'Date'), item(100, 622, 'Description'), right(560, 622, 'Amount')];
  let y = 608, bal = prev; const exp = [];
  for (const [d, t, a] of rows) { bal = Math.round((bal - a) * 100) / 100; items.push(item(40, y, d), item(100, y, t), right(560, y, (a > 0 ? '-' : '') + money(a))); exp.push({ date: '2026-' + d.replace('/', '-'), amt: a }); y -= 14; }
  items.push(item(40, y - 6, 'New Balance'), right(560, y - 6, '$' + money(bal)));
  out.push({ name: 'H4-card-pending-auth-box', pages: [{ items }], rows: exp, card: true });
}
export default out;
