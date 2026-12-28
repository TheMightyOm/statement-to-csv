// cert25 second batch: layouts aimed at sign conventions, day headers and wrapped rows.
import { page } from './lib.mjs';
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const P = [];
const run = (open, rows) => { let b = open; return rows.map(r => (b = Math.round((b + r.a) * 100) / 100)); };

// X. UK "Classic" account (no account-type words), BGC/FPI deposits, a credit card summary box at the foot. Documented limit.
{
  const rows = [['01 Dec 25', 'BGC', 'ACME LTD', 1650.00], ['02 Dec 25', 'DD', 'BRITISH GAS', -64.00], ['04 Dec 25', 'DEB', 'TESCO STORES 2231', -31.45], ['09 Dec 25', 'FPI', 'R SHAH', 25.00], ['12 Dec 25', 'SO', 'LANDLORD RENT', -800.00], ['18 Dec 25', 'DD', 'LLOYDS BANK CREDIT CARD', -120.00]].map(r => ({ d: r[0], t: r[1], s: r[2], a: r[3] }));
  const open = 300.00; const bals = run(open, rows);
  const L = [[[40, 'Lloyds Bank'], [380, 'Sort code 30-00-00  Account number 12345678']], [[40, 'Classic'], [380, '01 December 2025 to 31 December 2025']], [[40, 'Balance on 01 December 2025'], [300, '£' + m(open), 'r']], [[40, 'Balance on 31 December 2025'], [300, '£' + m(bals[bals.length - 1]), 'r']], { gap: 6 },
    [[40, 'Date'], [110, 'Description'], [280, 'Type'], [410, 'In (£)', 'r'], [480, 'Out (£)', 'r'], [560, 'Balance (£)', 'r']], ...rows.map((r, i) => [[40, r.d], [110, r.s], [280, r.t], r.a > 0 ? [410, m(r.a), 'r'] : [480, m(r.a), 'r'], [560, m(bals[i]), 'r']]), { gap: 10 },
    [[40, 'Your Lloyds Bank Platinum Mastercard']], [[40, 'Statement balance'], [300, '£412.10', 'r']], [[40, 'Minimum payment'], [300, '£25.00', 'r']], [[40, 'Payment due date'], [300, '14 Jan 26', 'r']]];
  P.push({ name: 'X-uk-classic-no-account-words-card-box', pages: [page(L)], exp: rows.map(r => ['2025-12-' + r.d.slice(0, 2), r.a]), documented: 'card summary box', expect: 'any' });
}
// X2. Same account, no card box, but one wrapped description line mentions a minimum payment.
{
  const rows = [['01 Dec 25', 'BGC', 'ACME LTD', 1650.00], ['02 Dec 25', 'DD', 'BRITISH GAS', -64.00], ['04 Dec 25', 'DEB', 'TESCO STORES 2231', -31.45], ['09 Dec 25', 'FPI', 'R SHAH', 25.00], ['12 Dec 25', 'SO', 'LANDLORD RENT', -800.00], ['18 Dec 25', 'FPO', 'AMEX', -120.00]].map(r => ({ d: r[0], t: r[1], s: r[2], a: r[3] }));
  const open = 300.00; const bals = run(open, rows);
  const L = [[[40, 'Monzo Bank'], [380, 'Sort code 04-00-04  Account number 12345678']], [[40, 'Personal Account statement'], [380, '01 December 2025 to 31 December 2025']], [[40, 'Balance on 01 December 2025'], [300, '£' + m(open), 'r']], [[40, 'Balance on 31 December 2025'], [300, '£' + m(bals[bals.length - 1]), 'r']], { gap: 6 },
    [[40, 'Date'], [110, 'Description'], [280, 'Type'], [410, 'In (£)', 'r'], [480, 'Out (£)', 'r'], [560, 'Balance (£)', 'r']]];
  rows.forEach((r, i) => { L.push([[40, r.d], [110, r.s], [280, r.t], r.a > 0 ? [410, m(r.a), 'r'] : [480, m(r.a), 'r'], [560, m(bals[i]), 'r']]); if (r.s === 'AMEX') L.push([[110, 'Reference: MINIMUM PAYMENT DEC']]); });
  P.push({ name: 'X2-uk-personal-account-wrapped-minimum-payment-ref', pages: [page(L)], exp: rows.map(r => ['2025-12-' + r.d.slice(0, 2), r.a]), expect: 'green' });
}
// Y. Online statement grouped by day headers ("Monday, December 1, 2025"), rows without dates.
{
  const days = [['Monday, December 1, 2025', [['Whole Foods Market', -54.21], ['Lyft Ride', -12.80]]], ['Wednesday, December 3, 2025', [['Direct deposit ACME CORP', 2100.00]]], ['Friday, December 5, 2025', [['Transfer to Savings', -300.00], ['Spotify', -11.99], ['Chevron 0098', -46.10]]]];
  const open = 412.55; let b = open; const exp = [];
  const L = [[[40, 'Capital One 360 Checking ...1234'], [380, 'Statement period Dec 1 - Dec 7, 2025']], [[40, 'Opening balance'], [300, '$' + m(open), 'r']], { gap: 6 }, [[40, 'Description'], [430, 'Amount', 'r'], [540, 'Balance', 'r']]];
  for (const [h, list] of days) { L.push([[40, h]]); for (const [d, a] of list) { b = Math.round((b + a) * 100) / 100; L.push([[60, d], [430, (a < 0 ? '- ' : '+ ') + '$' + m(a), 'r'], [540, '$' + m(b), 'r']]); exp.push(['2025-12-' + h.match(/(\d+),/)[1].padStart(2, '0'), a]); } }
  L.push([[40, 'Closing balance'], [300, '$' + m(b), 'r']]);
  P.push({ name: 'Y-day-header-groups-no-date-column', pages: [page(L)], exp, expect: 'any' });
}
// Z. HSBC UK: date once per day, entries spanning two lines with the amounts on the last line.
{
  const ents = [['10 Dec 25', 'DD', ['BRITISH GAS', 'REF 88123456'], -45.00], [null, 'VIS', ['TESCO STORES 3297', 'LONDON'], -23.10], ['12 Dec 25', 'CR', ['ACME LTD', 'SALARY DEC'], 2200.00], [null, ')))', ['PRET A MANGER'], -6.95], ['15 Dec 25', 'BP', ['J SMITH', 'RENT DEC'], -900.00]];
  const open = 512.40; let b = open; const exp = []; let last;
  const L = [[[40, 'HSBC UK'], [380, 'Your Statement']], [[40, 'HSBC Advance'], [380, '1 December to 31 December 2025']], [[40, 'Opening Balance'], [300, m(open), 'r']], [[40, 'Payments In'], [300, '2,200.00', 'r']], [[40, 'Payments Out'], [300, '975.05', 'r']], [[40, 'Closing Balance'], [300, m(open + 2200 - 975.05), 'r']], { gap: 6 },
    [[40, 'Date'], [110, 'Pay m e nt type and details'.replace(/ /g, '').replace('typeand', ' type and ').replace('Payment', 'Payment')], [430, 'Paid out', 'r'], [490, 'Paid in', 'r'], [560, 'Balance', 'r']], [[40, '01 Dec 25'], [110, 'BALANCE BROUGHT FORWARD'], [560, m(open), 'r']]];
  ents.forEach((e, k) => {
    const [d, t, lines, a] = e; if (d) last = d; b = Math.round((b + a) * 100) / 100; exp.push(['2025-12-' + last.slice(0, 2), a]);
    const endOfDay = k === ents.length - 1 || ents[k + 1][0];
    lines.forEach((ln, i) => { const row = []; if (i === 0 && d) row.push([40, d]); if (i === 0) row.push([110, t]); row.push([140, ln]); if (i === lines.length - 1) { row.push(a < 0 ? [430, m(a), 'r'] : [490, m(a), 'r']); if (endOfDay) row.push([560, m(b), 'r']); } L.push(row); });
  });
  L.push([[40, '31 Dec 25'], [110, 'BALANCE CARRIED FORWARD'], [560, m(b), 'r']]);
  P.push({ name: 'Z-hsbc-amount-on-last-line-of-entry', pages: [page(L)], exp, expect: 'green' });
}
// AA. Bank of America: sections with negative withdrawals, page 2 "- continued", daily ledger balances, totals.
{
  const dep = [['12/01/25', 'ACME CORP DES:PAYROLL ID:000123 INDN:DOE,JANE CO ID:1234567890 PPD', 1844.20], ['12/15/25', 'ACME CORP DES:PAYROLL ID:000123 INDN:DOE,JANE CO ID:1234567890 PPD', 1844.20], ['12/16/25', 'Zelle payment from TOM DOE Conf# a1b2c3', 60.00]];
  const wd = [['12/02/25', 'CHECKCARD 1201 SAFEWAY #1234 SAN JOSE CA 24431234', -71.18], ['12/03/25', 'PGANDE DES:WEB ONLINE ID:12345 INDN:JANE DOE CO ID:1234 WEB', -133.42], ['12/05/25', 'CHECKCARD 1204 COSTCO WHSE #0423 SAN JOSE CA', -240.66], ['12/09/25', 'Online Banking transfer to SAV 4412 Confirmation# 1234567', -500.00], ['12/11/25', 'BKOFAMERICA ATM 12/11 #000001234 WITHDRWL SAN JOSE', -200.00], ['12/18/25', 'CHECKCARD 1217 TRADER JOE S #212 SAN JOSE CA', -58.03], ['12/19/25', 'VENMO DES:PAYMENT ID:1234567 INDN:JANE DOE WEB', -45.00]];
  const fee = [['12/19/25', 'Monthly Maintenance Fee', -12.00]];
  const open = 2214.73; const tin = dep.reduce((a, x) => a + x[2], 0), tw = wd.reduce((a, x) => a + x[2], 0), tf = -12; const close = Math.round((open + tin + tw + tf) * 100) / 100;
  const row = x => [[40, x[0]], [100, x[1]], [560, (x[2] < 0 ? '-' : '') + m(x[2]), 'r']];
  const p1 = [[[40, 'Bank of America'], [380, 'Your Adv Plus Banking']], [[40, 'for December 1, 2025 to December 20, 2025'], [380, 'Account number: 0000 1234 5678']], [[40, 'Account summary']],
    [[40, 'Beginning balance on December 1, 2025'], [330, '$' + m(open), 'r']], [[40, 'Deposits and other additions'], [330, m(tin), 'r']], [[40, 'Withdrawals and other subtractions'], [330, '-' + m(tw), 'r']], [[40, 'Checks'], [330, '-0.00', 'r']], [[40, 'Service fees'], [330, '-12.00', 'r']], [[40, 'Ending balance on December 20, 2025'], [330, '$' + m(close), 'r']], { gap: 8 },
    [[40, 'Deposits and other additions']], [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']], ...dep.map(row), [[40, 'Total deposits and other additions'], [560, '$' + m(tin), 'r']], { gap: 6 },
    [[40, 'Withdrawals and other subtractions']], [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']], ...wd.slice(0, 4).map(row), [[480, 'continued on the next page']]];
  const all = [...dep, ...wd, ...fee].sort((a, b) => a[0].localeCompare(b[0])); const days = []; let b = open; for (const x of all) { b = Math.round((b + x[2]) * 100) / 100; if (days.length && days[days.length - 1][0] === x[0]) days[days.length - 1][1] = b; else days.push([x[0], b]); }
  const p2 = [[[40, 'JANE DOE ! Account # 0000 1234 5678 ! December 1, 2025 to December 20, 2025']], [[40, 'Withdrawals and other subtractions - continued']], [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']], ...wd.slice(4).map(row), [[40, 'Total withdrawals and other subtractions'], [560, '-$' + m(tw), 'r']], { gap: 6 },
    [[40, 'Service fees']], [[40, 'Date'], [100, 'Transaction description'], [560, 'Amount', 'r']], ...fee.map(row), [[40, 'Total service fees'], [560, '-$12.00', 'r']], { gap: 6 },
    [[40, 'Daily ledger balances']], [[40, 'Date'], [170, 'Balance ($)', 'r'], [220, 'Date'], [350, 'Balance($)', 'r'], [400, 'Date'], [530, 'Balance ($)', 'r']]];
  for (let i = 0; i < days.length; i += 3) p2.push(days.slice(i, i + 3).flatMap((d, k) => [[40 + k * 180, d[0].slice(0, 5)], [170 + k * 180, m(d[1]), 'r']]));
  const exp = [...dep, ...wd, ...fee].map(x => ['2025-' + x[0].slice(0, 5).replace('/', '-'), x[2]]);
  P.push({ name: 'AA-boa-sections-continued-daily-ledger', pages: [page(p1), page(p2)], exp, expect: 'green' });
}
// AB. SBI India: "1 Dec 2025" dates, Txn/Value date, Ref column, Debit/Credit/Balance, a long description wrapping three lines.
{
  const rows = [['1 Dec 2025', 'BY TRANSFER-UPI/CR/533512345678/RAMESH/SBIN/ramesh@sbi/Payment', 'TRANSFER FROM 4897691162094', 0, 5000.00], ['3 Dec 2025', 'TO TRANSFER-UPI/DR/533712345678/BIGBASKET/HDFC/bigbasket@hdfc/Groceries order 7781', 'TRANSFER TO 4897736162091', 2316.50, 0], ['8 Dec 2025', 'ATM WDL-ATM CASH 1234 SBI ANDHERI WEST MUMBAI', '', 10000, 0], ['15 Dec 2025', 'BY TRANSFER-NEFT*HDFC0000240*N349251234567*ACME SOFTWARE', 'TRANSFER FROM 3199412044306', 0, 98500.00], ['20 Dec 2025', 'DEBIT-ACHDr NACH00000000012345 LIC OF INDIA', '', 6200, 0]];
  const open = 45230.15; let b = open; const exp = [];
  const fmtIN = v => { const s = v.toFixed(2); const [i, f] = s.split('.'); let r = i.slice(-3), rest = i.slice(0, -3); while (rest.length > 2) { r = rest.slice(-2) + ',' + r; rest = rest.slice(0, -2); } if (rest) r = rest + ',' + r; return r + '.' + f; };
  const L = [[[30, 'State Bank of India']], [[30, 'Account Statement from 1 Dec 2025 to 31 Dec 2025']], [[30, 'Account Number : 00000012345678901'], [330, 'IFS Code : SBIN0001234']], [[30, 'Balance as on 1 Dec 2025 :'], [300, fmtIN(open), 'r']], { gap: 6 },
    [[30, 'Txn Date'], [85, 'Value'], [135, 'Description'], [300, 'Ref No./Cheque'], [440, 'Debit', 'r'], [500, 'Credit', 'r'], [580, 'Balance', 'r']], [[85, 'Date'], [300, 'No.']]];
  for (const [d, desc, ref, db, cr] of rows) {
    b = Math.round((b - db + cr) * 100) / 100; const parts = desc.match(/.{1,30}/g); const rp = ref ? ref.match(/.{1,16}/g) : [];
    L.push([[30, d], [85, d], [135, parts[0]], ...(rp[0] ? [[300, rp[0]]] : []), db ? [440, fmtIN(db), 'r'] : [500, fmtIN(cr), 'r'], [580, fmtIN(b), 'r']]);
    for (let i = 1; i < Math.max(parts.length, rp.length); i++) L.push([...(parts[i] ? [[135, parts[i]]] : []), ...(rp[i] ? [[300, rp[i]]] : [])]);
    const mo = { Dec: '12' }[d.split(' ')[1]]; exp.push(['2025-' + mo + '-' + d.split(' ')[0].padStart(2, '0'), cr - db]);
  }
  L.push([[30, 'Balance as on 31 Dec 2025 :'], [300, fmtIN(b), 'r']]);
  P.push({ name: 'AB-in-sbi-long-wrapped-desc-ref-column', pages: [page(L)], exp, expect: 'green' });
}
// AC. US Amex card, two card members with subtotals, credits as "-$", "Fees" and "Interest Charged" with totals, period crossing New Year.
{
  const a = [['12/20/25', 'AMAZON.COM AMZN.COM/BILL WA', 63.18], ['12/28/25', 'UBER EATS SAN FRANCISCO CA', 31.40], ['01/04/26', 'AMAZON.COM AMZN.COM/BILL WA RETURN', -22.99]];
  const b = [['12/22/25', 'LULULEMON ATHLETICA NEW YORK NY', 128.00], ['01/09/26', 'STARBUCKS STORE 01234 NEW YORK NY', 7.45]];
  const pay = [['01/02/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1240.55]];
  const prev = 1240.55; const tot = [...a, ...b, ...pay].reduce((s, x) => s + x[2], 0) + 19.04; const nb = Math.round((prev + tot) * 100) / 100;
  const row = x => [[40, x[0]], [110, x[1]], [560, (x[2] < 0 ? '-$' : '$') + m(x[2]), 'r']];
  const L = [[[40, 'Blue Cash Preferred Card'], [380, 'Closing Date 01/16/26']], [[40, 'New Balance'], [300, '$' + m(nb), 'r'], [330, 'Minimum Payment Due'], [560, '$40.00', 'r']], [[40, 'Payment Due Date'], [300, '02/10/26', 'r']],
    [[40, 'Previous Balance'], [300, '$' + m(prev), 'r']], [[40, 'Payments/Credits'], [300, '-$' + m(1240.55 + 22.99), 'r']], [[40, 'New Charges'], [300, '+$' + m(63.18 + 31.40 + 128 + 7.45), 'r']], [[40, 'Fees'], [300, '+$0.00', 'r']], [[40, 'Interest Charged'], [300, '+$19.04', 'r']], { gap: 6 },
    [[40, 'Payments'], [380, 'Details']], [[40, 'Date'], [110, 'Description'], [560, 'Amount', 'r']], ...pay.map(row), [[40, 'Total Payments'], [560, '-$1,240.55', 'r']], { gap: 4 },
    [[40, 'Credits']], [[40, 'Date'], [110, 'Description'], [560, 'Amount', 'r']], ...a.filter(x => x[2] < 0).map(row), [[40, 'Total Credits'], [560, '-$22.99', 'r']], { gap: 4 },
    [[40, 'New Charges']], [[40, 'JANE DOE'], [380, 'Card Ending 1-23456']], [[40, 'Date'], [110, 'Description'], [560, 'Amount', 'r']], ...a.filter(x => x[2] > 0).map(row), [[40, 'Total for JANE DOE'], [560, '$' + m(94.58), 'r']],
    [[40, 'JOHN DOE'], [380, 'Card Ending 1-23464']], ...b.map(row), [[40, 'Total for JOHN DOE'], [560, '$' + m(135.45), 'r']], { gap: 4 },
    [[40, 'Interest Charged']], [[40, 'Date'], [110, 'Description'], [560, 'Amount', 'r']], [[40, '01/16/26'], [110, 'Interest Charge on Purchases'], [560, '$19.04', 'r']], [[40, 'Total Interest Charged for this Period'], [560, '$19.04', 'r']]];
  const exp = [...pay, ...a.filter(x => x[2] < 0), ...a.filter(x => x[2] > 0), ...b, ['01/16/26', '', 19.04]].map(x => ['20' + x[0].slice(6) + '-' + x[0].slice(0, 5).replace('/', '-'), -x[2]]);
  P.push({ name: 'AC-amex-two-members-subtotals-new-year', pages: [page(L)], exp, choice: 'negative', expect: 'green' });
}
// AD. Statement whose page 2 starts with the rest of page 1's last description; balances signed with trailing minus when overdrawn.
{
  const r = [['12/01', ['POS PURCHASE MEIJER #212'], -61.30], ['12/02', ['ACH CREDIT STATE OF MICH UNEMP'], 362.00], ['12/04', ['RETURNED ITEM FEE'], -34.00], ['12/05', ['ACH DEBIT CONSUMERS ENERGY', 'BILL PAYMENT 112233'], -188.17], ['12/09', ['ATM DEPOSIT'], 200.00]];
  const open = 120.40; const bals = run(open, r.map(x => ({ a: x[2] })));
  const fb = v => m(v) + (v < 0 ? '-' : '');
  const row = (x, i, lines = x[1]) => [[[40, x[0]], [100, lines[0]], [450, m(x[2]) + (x[2] < 0 ? '-' : ''), 'r'], [560, fb(bals[i]), 'r']], ...lines.slice(1).map(t => [[100, t]])];
  const p1 = [[[40, 'Lake Michigan Credit Union'], [380, 'Statement Period 12/01/25 to 12/31/25']], [[40, 'Max Checking 0012']], [[40, 'Beginning Balance'], [300, m(open), 'r']], [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']], ...r.slice(0, 4).flatMap((x, i) => i === 3 ? row(x, i, [x[1][0]]) : row(x, i)), { gap: 30 }, [[280, 'Page 1 of 2']]];
  const p2 = [[[40, 'Lake Michigan Credit Union'], [380, 'Max Checking 0012']], [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']], [[100, r[3][1][1]]], ...row(r[4], 4), [[40, 'Ending Balance'], [300, fb(bals[4]), 'r']], [[280, 'Page 2 of 2']]];
  P.push({ name: 'AD-page-break-inside-description-trailing-minus-od', pages: [page(p1), page(p2)], exp: r.map(x => ['2025-' + x[0].replace('/', '-'), x[2]]), expect: 'green' });
}
// AE. Line of credit with Debit/Credit columns where draws are debits (money owed goes up) - lender's view. Should be amber.
{
  const rows = [['12/02/25', 'Draw - transfer to chequing', 2500.00, 0], ['12/16/25', 'Payment received', 0, 900.00], ['12/31/25', 'Interest', 61.20, 0]];
  let b = 8000.00; const L = [[[40, 'Scotiabank ScotiaLine Personal Line of Credit'], [380, 'Statement period Dec 1 - Dec 31, 2025']], [[40, 'Opening balance'], [300, '$8,000.00', 'r']], [[40, 'Date'], [110, 'Description'], [400, 'Debits', 'r'], [480, 'Credits', 'r'], [560, 'Balance', 'r']]];
  const exp = []; for (const [d, s, db, cr] of rows) { b = Math.round((b + db - cr) * 100) / 100; L.push([[40, d], [110, s], db ? [400, m(db), 'r'] : [480, m(cr), 'r'], [560, m(b), 'r']]); exp.push(['2025-' + d.slice(0, 5).replace('/', '-'), db ? -db : cr]); }
  L.push([[40, 'Closing balance'], [300, '$' + m(b), 'r']]);
  P.push({ name: 'AE-ca-line-of-credit-debit-credit-cols', pages: [page(L)], exp, expect: 'amber', anySign: true });
}
// AF. Monzo-style with pots: "Money out"/"Money in" columns before Balance, signed negative "Money out", pot transfers.
{
  const rows = [['01/12/2025', 'Transfer from Savings Pot', 150.00], ['02/12/2025', 'Pret A Manger London GBR', -7.25], ['05/12/2025', 'Transfer to Bills Pot', -400.00], ['08/12/2025', 'Faster payment from K OKAFOR Ref: dinner', 22.50], ['11/12/2025', 'Uber *Trip help.uber.com', -14.90]];
  const open = 520.00; const bals = run(open, rows.map(r => ({ a: r[2] })));
  const L = [[[40, 'Monzo'], [380, '01/12/2025 - 31/12/2025']], [[40, 'Personal account statement']], [[40, 'Balance at 01/12/2025'], [300, '£' + m(open), 'r']], [[40, 'Balance at 31/12/2025'], [300, '£' + m(bals[bals.length - 1]), 'r']],
    [[40, 'Date'], [110, 'Description'], [420, 'Money out (£)', 'r'], [490, 'Money in (£)', 'r'], [560, 'Balance (£)', 'r']], ...rows.map((r, i) => [[40, r[0]], [110, r[1]], r[2] < 0 ? [420, '-' + m(r[2]), 'r'] : [490, m(r[2]), 'r'], [560, m(bals[i]), 'r']])];
  P.push({ name: 'AF-monzo-ddmmyyyy-negative-money-out', pages: [page(L)], exp: rows.map(r => ['2025-12-' + r[0].slice(0, 2), r[2]]), expect: 'green' });
}
export default P;
