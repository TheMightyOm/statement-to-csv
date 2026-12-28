// cert31 randomized layouts (seeded, so the same PDFs every run). Exported as extra cases for run.mjs.
import { dfmt, money } from './cases.mjs';
let seed = 3101;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = a => a[Math.floor(rnd() * a.length)];
const p2 = n => String(n).padStart(2, '0');
const DESC_OUT = ['TOTAL WINE &amp; MORE 1123', 'NEW BALANCE ATHLETICS #44', 'BALANCE TRANSFER FEE', 'POS PURCHASE PAYMENT CENTER', 'ONLINE PAYMENT TO VERIZON', 'ACH DEBIT IRS USATAXPYMT', 'CHECK 4412', 'INTEREST CHARGE', 'TRANSFER TO SAVINGS', 'ATM WITHDRAWAL 200 MAIN ST', 'CREDIT ONE BANK PYMT', 'AMAZON.COM*RT4 AMZN.COM/BILL', 'OPENING DAY TICKETS', 'PREVIOUS ORDER ADJ', 'CLOSING COSTS ESCROW', 'SERVICE CHARGE', 'TOTAL BY VERIZON 4.50 GB', 'DEPOSIT HOLD FEE', 'KFC 1234 (DRIVE THRU)', 'PAYPAL *STEAM GAMES'];
const DESC_IN = ['DIRECT DEPOSIT ACME PAYROLL', 'MOBILE DEPOSIT', 'ZELLE FROM K NGUYEN', 'REFUND AMAZON', 'INTEREST PAID', 'TRANSFER FROM SAVINGS', 'CASH DEPOSIT BRANCH 12', 'IRS TREAS 310 TAX REF', 'VENMO CASHOUT', 'CREDIT ADJUSTMENT'];
const DATEF = [['MM/DD', 'US'], ['MM/DD/YYYY', 'US'], ['Mon DD', 'US'], ['DD Mon', 'UK'], ['DD/MM/YYYY', 'UK'], ['DD Mon YYYY', 'UK'], ['DD-Mon-YY', 'UK']];
const NEG = ['-', '()', 'trail', 'DR'];
const CSS = `<style>@page{size:letter;margin:0.6in}body{font-family:Helvetica,Arial,sans-serif;font-size:${pick(['8.5pt', '9pt', '10pt'])};}table{border-collapse:collapse;width:100%}th{text-align:left;border-bottom:1px solid #333;padding:3px}td{padding:3px;vertical-align:top}.r{text-align:right}</style>`;

export const fuzzCases = [];
for (let n = 0; n < 36; n++) {
  const layout = pick(['signed-bal', 'dc-bal', 'dc-nobal', 'sections', 'signed-nobal']);
  const [df, region] = pick(DATEF);
  const negStyle = layout === 'dc-bal' || layout === 'dc-nobal' || layout === 'sections' ? '-' : pick(NEG);
  const balStyle = pick(['-', '()', 'trail']);
  const cur = region === 'UK' ? pick(['', '£']) : pick(['', '$']);
  const open = Math.round(rnd() * 400000) / 100 + (rnd() < 0.15 ? -500 : 0);
  const k = 6 + Math.floor(rnd() * 22);
  const rows = [];
  let day = 1;
  for (let i = 0; i < k; i++) {
    day = Math.min(30, day + (rnd() < 0.4 ? 0 : 1 + Math.floor(rnd() * 2)));
    const inflow = rnd() < 0.3;
    const amt = Math.round((inflow ? 50 + rnd() * 2500 : 1 + rnd() * (rnd() < 0.2 ? 3000 : 180)) * 100) / 100;
    rows.push([`2026-11-${p2(day)}`, inflow ? pick(DESC_IN) : pick(DESC_OUT), inflow ? amt : -amt]);
  }
  if (rnd() < 0.3) { const j = Math.floor(rnd() * rows.length); rows.splice(j + 1, 0, [...rows[j]]); } // a legit duplicate
  let b = open; const bals = rows.map(r => (b = Math.round((b + r[2]) * 100) / 100));
  const close = bals[bals.length - 1];
  const periodLine = region === 'UK' ? `Statement period 01/11/2026 to 30/11/2026${pick(['', ' &nbsp; Sort code 30-90-12'])}` : `Statement Period 11/01/2026 - 11/30/2026`;
  const summary = layout === 'signed-nobal' && rnd() < 0.3 ? '' : `<table style="width:55%"><tr><td>${pick(['Opening balance', 'Beginning Balance', 'Previous Balance', 'Balance at start'])}</td><td class="r">${cur}${money(open, balStyle)}</td></tr><tr><td>${pick(['Closing balance', 'Ending Balance', 'New Balance', 'Balance at end'])}</td><td class="r">${cur}${money(close, balStyle)}</td></tr></table>`;
  const D = r => dfmt(r[0], df);
  let body = '';
  const T = (heads, trs) => `<table><thead><tr>${heads.map(([h, r, w]) => `<th class="${r ? 'r' : ''}" style="width:${w || 'auto'}">${h}</th>`).join('')}</tr></thead><tbody>${trs.map(tr => `<tr>${tr.map((v, i) => `<td class="${heads[i][1] ? 'r' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const outH = pick(['Withdrawals', 'Debits', 'Money out', 'Paid out', 'Withdrawal Amt.']), inH = pick(['Deposits', 'Credits', 'Money in', 'Paid in', 'Deposit Amt.']);
  if (layout === 'signed-bal') body = T([['Date', 0, '12%'], ['Description', 0, '52%'], ['Amount', 1], ['Balance', 1]], rows.map((r, i) => [D(r), r[1], cur + money(r[2], negStyle), money(bals[i], balStyle)]));
  if (layout === 'signed-nobal') body = T([['Date', 0, '12%'], ['Description', 0, '66%'], ['Amount', 1]], rows.map(r => [D(r), r[1], money(r[2], negStyle)]));
  if (layout === 'dc-bal') body = T([['Date', 0, '12%'], ['Description', 0, '44%'], [outH, 1], [inH, 1], ['Balance', 1]], rows.map((r, i) => [D(r), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '', money(bals[i], balStyle)]));
  if (layout === 'dc-nobal') body = T([['Date', 0, '12%'], ['Description', 0, '52%'], [outH, 1], [inH, 1]], rows.map(r => [D(r), r[1], r[2] < 0 ? money(-r[2]) : '', r[2] > 0 ? money(r[2]) : '']));
  if (layout === 'sections') {
    const ins = rows.filter(r => r[2] > 0), outs = rows.filter(r => r[2] < 0);
    body = `<h3>${pick(['Deposits and Other Credits', 'Deposits', 'Credits', 'Money In'])}</h3>` + T([['Date', 0, '12%'], ['Description', 0, '66%'], ['Amount', 1]], ins.map(r => [D(r), r[1], money(r[2])])) +
      `<h3>${pick(['Withdrawals and Other Debits', 'Withdrawals', 'Debits', 'Money Out', 'Electronic Withdrawals'])}</h3>` + T([['Date', 0, '12%'], ['Description', 0, '66%'], ['Amount', 1]], outs.map(r => [D(r), r[1], money(-r[2])]));
  }
  if (layout === 'sections' && !summary) continue;
  const html = `<!doctype html><html><head><meta charset="utf-8">${CSS}</head><body><h2>${pick(['Everyday Account', 'Personal Account Statement', 'Account Statement', 'Statement of Account'])}</h2><p>${periodLine}</p>${summary}<br>${body}</body></html>`;
  fuzzCases.push({ id: `f${p2(n)}-${layout}-${df.replace(/\W/g, '')}-${negStyle === '-' ? 'm' : negStyle === '()' ? 'p' : negStyle}`, kind: 'bank', html, rows, opening: open });
}
