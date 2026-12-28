// cert23 hand-placed text-item probes (pdf.js coordinates: y grows upwards).
export const hand = [];
const it = (str, x, y, w) => ({ str, x, y, w: w ?? str.length * 4.4, h: 8 });
const R = (str, xr, y) => it(str, xr - str.length * 4.4, y); // right-aligned
const line = (y, cells) => cells.map(([s, x, al]) => al === 'r' ? R(s, x, y) : it(s, x, y));
const r2 = v => Math.round(v * 100) / 100;

// H1 US credit-union Visa: payments and credits with trailing minus, foreign fee line with a percentage on a dated row
{
  const rows = [['11/02', 'PAYMENT RECEIVED THANK YOU', -600.00], ['11/04', 'MEIJER #219 GRAND RAPIDS MI', 84.12], ['11/08', 'BOOKING.COM AMSTERDAM NL', 312.40], ['11/08', 'FOREIGN TRANSACTION FEE 1.00%', 3.12],
    ['11/15', 'MEIJER #219 RETURN', -20.00], ['11/21', 'SPEEDWAY 4421 HOLLAND MI', 41.05]];
  const open = 812.33, close = r2(open + rows.reduce((s, r) => s + r[2], 0));
  const items = [...line(760, [['LMCU VISA PLATINUM', 40]]), ...line(748, [['Statement Closing Date 11/25/2026', 40]]), ...line(736, [['Previous Balance', 40], [open.toFixed(2), 300, 'r']]),
    ...line(724, [['New Balance', 40], [close.toFixed(2), 300, 'r']]), ...line(712, [['Minimum Payment Due', 40], ['25.00', 300, 'r']]), ...line(700, [['Payment Due Date', 40], ['12/20/2026', 260]]), ...line(688, [['Credit Limit', 40], ['5,000.00', 300, 'r']]),
    ...line(660, [['Trans Date', 40], ['Description', 110], ['Amount', 470, 'r']])];
  rows.forEach((r, i) => items.push(...line(646 - i * 12, [[r[0], 40], [r[1], 110], [Math.abs(r[2]).toLocaleString('en-US', { minimumFractionDigits: 2 }) + (r[2] < 0 ? '-' : ''), 470 + (r[2] < 0 ? 4.4 : 0), 'r']])));
  hand.push({ id: 'H1-cu-visa-trailing-minus-fx-pct', truth: 'card', pages: [{ items }], expected: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r2(-r[2]) })) });
}
// H2 UK date-once current account: undated same-day fee row containing a percentage, balance only at day end
{
  const open = 500.00, rows = [['3 Nov', 'CARD PAYMENT TO AMAZON.DE ON 01 NOV', -40.00], ['', 'NON-STERLING TRANSACTION FEE 2.99%', -1.20], ['5 Nov', 'SALARY NORTHWIND LTD', 1200.00], ['9 Nov', 'DIRECT DEBIT EE LTD', -30.00]];
  let b = open; const bal = rows.map(r => (b = r2(b + r[2])));
  const items = [...line(760, [['Lloyds Bank plc', 40]]), ...line(748, [['01 November 2026 to 30 November 2026', 40]]), ...line(736, [['Sort code 30-00-00', 40]]), ...line(724, [['Balance brought forward', 40], [open.toFixed(2), 300, 'r']]),
    ...line(712, [['Balance carried forward', 40], [b.toFixed(2), 300, 'r']]), ...line(690, [['Date', 40], ['Description', 100], ['Money Out (£)', 390, 'r'], ['Money In (£)', 460, 'r'], ['Balance (£)', 540, 'r']])];
  rows.forEach((r, i) => { const last = i === rows.length - 1 || rows[i + 1][0]; items.push(...line(676 - i * 12, [[r[0], 40], [r[1], 100], ...(r[2] < 0 ? [[(-r[2]).toFixed(2), 390, 'r']] : [[r[2].toFixed(2), 460, 'r']]), ...(last ? [[bal[i].toFixed(2), 540, 'r']] : [])].filter(c => c[0]))); });
  hand.push({ id: 'H2-uk-date-once-pct-fee-row', truth: 'bank', pages: [{ items }], expected: rows.map((r, i) => ({ date: '2026-11-' + String(i < 2 ? 3 : i === 2 ? 5 : 9).padStart(2, '0'), amount: r[2] })) });
}
// H3 date-once, no running balance: undated same-day row of merchant "TOTAL ENERGIES" whose amount equals the day's sum so far
{
  const open = 300.00, rows = [['12 Nov', 'CARD PAYMENT TO TESCO STORES', -25.00], ['', 'CARD PAYMENT TO TOTAL ENERGIES', -25.00], ['14 Nov', 'FASTER PAYMENT FROM A SMITH', 60.00]];
  const close = r2(open + rows.reduce((s, r) => s + r[2], 0));
  const items = [...line(760, [['Metro Bank', 40]]), ...line(748, [['Statement period 1 Nov 2026 to 30 Nov 2026', 40]]), ...line(736, [['Opening balance', 40], [open.toFixed(2), 300, 'r']]), ...line(724, [['Closing balance', 40], [close.toFixed(2), 300, 'r']]),
    ...line(700, [['Date', 40], ['Transaction', 100], ['Amount', 470, 'r']])];
  rows.forEach((r, i) => items.push(...line(686 - i * 12, [[r[0], 40], [r[1], 100], [r[2].toFixed(2), 470, 'r']].filter(c => c[0]))));
  hand.push({ id: 'H3-total-merchant-equals-groupsum', truth: 'bank', pages: [{ items }], expected: [{ date: '2026-11-12', amount: -25 }, { date: '2026-11-12', amount: -25 }, { date: '2026-11-14', amount: 60 }] });
}
// H4 two pages with brought/carried forward; page 2 header line mentions APR (an overdraft rate note) so its table could be ignored
{
  const open = 1000.00, p1 = [['02/11/2026', 'DD BRITISH GAS', -80.00], ['06/11/2026', 'BGC SALARY', 900.00]], p2 = [['12/11/2026', 'DEB SAINSBURYS', -45.50], ['20/11/2026', 'SO RENT', -700.00]];
  let b = open; const B = r => (b = r2(b + r[2]));
  const hdr = (y, extra) => line(y, [['Date', 40], ['Details', 120], ['Paid out', 390, 'r'], ['Paid in', 460, 'r'], ['Balance', 540, 'r'], ...(extra ? [[extra, 560]] : [])]);
  const i1 = [...line(760, [['Santander Everyday Current Account', 40]]), ...line(748, [['Your statement for 1st Nov 2026 to 30th Nov 2026', 40]]), ...line(736, [['Sort code 09-01-28', 40]]), ...hdr(700), ...line(686, [['01/11/2026', 40], ['Balance brought forward', 120], [open.toFixed(2), 540, 'r']])];
  p1.forEach((r, i) => i1.push(...line(674 - i * 12, [[r[0], 40], [r[1], 120], r[2] < 0 ? [(-r[2]).toFixed(2), 390, 'r'] : [r[2].toFixed(2), 460, 'r'], [B(r).toFixed(2), 540, 'r']])));
  const cf1 = b; i1.push(...line(640, [['Balance carried forward', 120], [cf1.toFixed(2), 540, 'r']]));
  const i2 = [...line(760, [['Arranged overdraft interest 0% EAR on first £500, then 39.94% EAR / APR representative', 40]]), ...hdr(730), ...line(716, [['Balance brought forward', 120], [cf1.toFixed(2), 540, 'r']])];
  p2.forEach((r, i) => i2.push(...line(704 - i * 12, [[r[0], 40], [r[1], 120], r[2] < 0 ? [(-r[2]).toFixed(2), 390, 'r'] : [r[2].toFixed(2), 460, 'r'], [B(r).toFixed(2), 540, 'r']])));
  i2.push(...line(670, [['Balance carried forward', 120], [b.toFixed(2), 540, 'r']]));
  hand.push({ id: 'H4-uk-bf-cf-2page-apr-note', truth: 'bank', pages: [{ items: i1 }, { items: i2 }], expected: [...p1, ...p2].map(r => ({ date: r[0].split('/').reverse().join('-'), amount: r[2] })) });
}
// H5 like H4, but page 1 ends with a short footer mentioning pending items just before page 2's repeated header
{
  const open = 1000.00, p1 = [['02/11/2026', 'DD BRITISH GAS', -80.00], ['06/11/2026', 'BGC SALARY', 900.00]], p2 = [['12/11/2026', 'DEB SAINSBURYS', -45.50], ['20/11/2026', 'SO RENT', -700.00]];
  let b = open; const B = r => (b = r2(b + r[2]));
  const hdr = y => line(y, [['Date', 40], ['Details', 120], ['Paid out', 390, 'r'], ['Paid in', 460, 'r'], ['Balance', 540, 'r']]);
  const i1 = [...line(760, [['Santander Everyday Current Account', 40]]), ...line(748, [['Your statement for 1st Nov 2026 to 30th Nov 2026', 40]]), ...hdr(700), ...line(686, [['01/11/2026', 40], ['Balance brought forward', 120], [open.toFixed(2), 540, 'r']])];
  p1.forEach((r, i) => i1.push(...line(674 - i * 12, [[r[0], 40], [r[1], 120], r[2] < 0 ? [(-r[2]).toFixed(2), 390, 'r'] : [r[2].toFixed(2), 460, 'r'], [B(r).toFixed(2), 540, 'r']])));
  const cf1 = b; i1.push(...line(640, [['Balance carried forward', 120], [cf1.toFixed(2), 540, 'r']]), ...line(60, [['Pending card payments are not shown', 40]]));
  const i2 = [...hdr(730), ...line(716, [['Balance brought forward', 120], [cf1.toFixed(2), 540, 'r']])];
  p2.forEach((r, i) => i2.push(...line(704 - i * 12, [[r[0], 40], [r[1], 120], r[2] < 0 ? [(-r[2]).toFixed(2), 390, 'r'] : [r[2].toFixed(2), 460, 'r'], [B(r).toFixed(2), 540, 'r']])));
  i2.push(...line(670, [['Balance carried forward', 120], [b.toFixed(2), 540, 'r']]));
  hand.push({ id: 'H5-uk-bf-cf-pending-footer', truth: 'bank', pages: [{ items: i1 }, { items: i2 }], expected: [...p1, ...p2].map(r => ({ date: r[0].split('/').reverse().join('-'), amount: r[2] })) });
}
// H6 like H4 with the summary closing balance only (no per-page carried forward) and page 2 rows printed without a repeated header
{
  const open = 1000.00, p1 = [['02/11/2026', 'DD BRITISH GAS', -80.00], ['06/11/2026', 'BGC SALARY', 900.00]], p2 = [['12/11/2026', 'DEB SAINSBURYS', -45.50], ['20/11/2026', 'SO RENT', -700.00]];
  let b = open; const B = r => (b = r2(b + r[2]));
  const all = [...p1, ...p2]; const close = r2(open + all.reduce((s, r) => s + r[2], 0));
  const i1 = [...line(760, [['Halifax Reward Current Account', 40]]), ...line(748, [['1 November 2026 to 30 November 2026', 40]]), ...line(736, [['Balance on 01 November 2026', 40], [open.toFixed(2), 300, 'r']]), ...line(724, [['Balance on 30 November 2026', 40], [close.toFixed(2), 300, 'r']]),
    ...line(700, [['Date', 40], ['Description', 120], ['Type', 330], ['Money In (£)', 420, 'r'], ['Money Out (£)', 490, 'r'], ['Balance (£)', 560, 'r']])];
  const rowL = (y, r) => line(y, [[r[0], 40], [r[1], 120], [r[2] < 0 ? 'DD' : 'FPI', 330], r[2] > 0 ? [r[2].toFixed(2), 420, 'r'] : [(-r[2]).toFixed(2), 490, 'r'], [B(r).toFixed(2), 560, 'r']]);
  p1.forEach((r, i) => i1.push(...rowL(686 - i * 12, r)));
  const i2 = []; p2.forEach((r, i) => i2.push(...rowL(740 - i * 12, r)));
  hand.push({ id: 'H6-uk-halifax-type-col-in-before-out', truth: 'bank', pages: [{ items: i1 }, { items: i2 }], expected: all.map(r => ({ date: r[0].split('/').reverse().join('-'), amount: r[2] })) });
}
