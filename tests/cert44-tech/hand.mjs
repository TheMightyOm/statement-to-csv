// Hand-placed text items fed straight to parseStatement (as pdf.js would give them).
import { runItems, n2, neg } from './lib.mjs';

const W = (s, h) => s.length * h * 0.5;
// lines: [[ [text, x, align('l'|'r')], ... ], ...] top to bottom; returns one page of items
function page(lines, { top = 760, pitch = 14, h = 9 } = {}) {
  const items = []; let y = top;
  for (const l of lines) {
    if (l === null) { y -= pitch; continue; }
    for (const [t, x, a] of l) { const w = W(t, h); items.push({ str: t, x: a === 'r' ? x - w : x, y, w, h }); }
    y -= pitch;
  }
  return { items };
}
const E = (d, v) => ({ d, v });

export async function run(only) {
  const out = [];
  const add = (name, pages, expect, o) => { if (only && !name.includes(only)) return; const r = runItems(name, pages, expect, o); out.push({ name, ...r }); };

  { // H1 Credit line account, lender-signed single column, no running balance, summary label and amount in one text run
    const L = [['11/04', 'ADVANCE TO CHECKING', -3000], ['11/18', 'PAYMENT', 750], ['11/30', 'INTEREST', -61.33]];
    const o = 9400, c = o - L.reduce((a, r) => a + r[2], 0);
    add('hand-credit-line-lender-signed-same-run', [page([
      [['Credit Line Account Statement', 40]], [['Statement period 11/01/2026 - 11/30/2026', 40]], null,
      [['Previous Balance $' + n2(o), 40]], [['New Balance $' + n2(c), 40]], null,
      [['Date', 40], ['Description', 100], ['Amount', 540, 'r']],
      ...L.map(r => [[r[0], 40], [r[1], 100], [neg(-r[2]), 540, 'r']]),
    ])], L.map(r => E('2026-' + r[0].replace('/', '-'), r[2])));
  }
  { // H2 Canadian chequing, date once per day, no running balance, undated rows
    const L = [['Nov 3', 'Interac purchase METRO', -54.2], ['', 'Interac purchase PETRO-CANADA', -61], ['', 'e-Transfer received', 120], ['Nov 12', 'Insurance premium', -88.5], ['', 'Payroll deposit', 1400]];
    const o = 700, c = o + L.reduce((a, r) => a + r[2], 0);
    const ds = ['2026-11-03', '2026-11-03', '2026-11-03', '2026-11-12', '2026-11-12'];
    add('hand-ca-date-once-undated-no-bal', [page([
      [['Chequing Account', 40]], [['Nov 1, 2026 to Nov 30, 2026', 40]], null,
      [['Opening balance', 40], ['$' + n2(o), 300, 'r']], [['Closing balance', 40], ['$' + n2(c), 300, 'r']], null,
      [['Date', 40], ['Description', 100], ['Withdrawals', 470, 'r'], ['Deposits', 550, 'r']],
      ...L.map(r => [...(r[0] ? [[r[0], 40]] : []), [r[1], 100], ...(r[2] < 0 ? [[n2(r[2]), 470, 'r']] : [[n2(r[2]), 550, 'r']])]),
    ])], L.map((r, i) => E(ds[i], r[2])));
  }
  { // H3 HELOC holder-signed single column with "Minimum Payment Due" label and amount in one run, owed balance positive
    const L = [['11/02', 'LINE ADVANCE', -4000], ['11/20', 'PAYMENT - THANK YOU', 820], ['11/30', 'FINANCE CHARGE', -155.1]];
    let b = 12000; const R = L.map(r => (b = Math.round((b - r[2]) * 100) / 100, [...r, b]));
    add('hand-heloc-holder-signed-owed-bal-mpd-same-run', [page([
      [['Home Equity Line of Credit', 40]], [['Statement Period 11/01/2026 - 11/30/2026', 40]], null,
      [['Previous Balance $12,000.00', 40]], [['New Balance $' + n2(b), 40]], [['Minimum Payment Due $250.00', 40]], null,
      [['Date', 40], ['Description', 100], ['Amount', 470, 'r'], ['Balance', 550, 'r']],
      ...R.map(r => [[r[0], 40], [r[1], 100], [neg(r[2]), 470, 'r'], [n2(r[3]), 550, 'r']]),
    ])], L.map(r => E('2026-' + r[0].replace('/', '-'), r[2])));
  }
  { // H4 UK current account, date once per day, own running balance on every row, undated rows
    const L = [['03 Nov', 'CARD PAYMENT TO ASDA', -32.1], ['', 'CARD PAYMENT TO BOOTS', -8.99], ['10 Nov', 'FASTER PAYMENT RECEIVED', 250], ['', 'DIRECT DEBIT EE LTD', -25]];
    let b = 500; const R = L.map(r => (b = Math.round((b + r[2]) * 100) / 100, [...r, b]));
    const ds = ['2026-11-03', '2026-11-03', '2026-11-10', '2026-11-10'];
    add('hand-uk-date-once-undated-own-bal', [page([
      [['Current Account', 40]], [['Sort code 40-00-00', 40]], [['Statement period 1 November 2026 to 30 November 2026', 40]], null,
      [['Date', 40], ['Description', 100], ['Paid out', 400, 'r'], ['Paid in', 470, 'r'], ['Balance', 550, 'r']],
      [['01 Nov', 40], ['BALANCE BROUGHT FORWARD', 100], ['500.00', 550, 'r']],
      ...R.map(r => [...(r[0] ? [[r[0], 40]] : []), [r[1], 100], r[2] < 0 ? [n2(r[2]), 400, 'r'] : [n2(r[2]), 470, 'r'], [n2(r[3]), 550, 'r']]),
    ])], L.map((r, i) => E(ds[i], r[2])));
  }
  return out;
}
