// Hand-placed text items (pdf.js-style, y grows upwards) fed straight to parseStatement.
const it = (str, x, y) => ({ str, x, y, w: str.length * 4.6, h: 9 });
const line = (y, cells) => cells.map(([s, x]) => it(s, x, y));

// H1: HSBC-style end-of-day balances, every row dated, a wrapped description, newest-last, with a closing balance.
const h1 = [
  ...line(780, [['HSample Bank plc', 40]]), ...line(765, [['Statement period 1 to 30 November 2026', 40]]),
  ...line(750, [['Opening Balance', 40], ['£500.00', 200], ['Closing Balance', 300], ['£1,353.20', 460]]),
  ...line(720, [['Date', 40], ['Payment type and details', 100], ['Paid out', 360], ['Paid in', 430], ['Balance', 500]]),
  ...line(705, [['04 Nov 26', 40], ['BP RATE 2.5% PROMO FUEL', 100], ['45.00', 370]]),
  ...line(693, [['04 Nov 26', 40], ['ACME LTD WAGES', 100], ['1,000.00', 430], ['1,455.00', 500]]),
  ...line(681, [['18 Nov 26', 40], ['DD INSTALLMENT PLAN PAYMENT', 100], ['101.80', 365], ['1,353.20', 500]]),
  ...line(669, [['', 40], ['NETFLIX PLAN REF 4412', 100]]),
];
export default [
  { name: 'hand-hsbc-dated-endofday', kind: 'bank', pages: [{ items: h1.filter(i => i.str) }], expect: [-45.00, 1000.00, -101.80] },
];
