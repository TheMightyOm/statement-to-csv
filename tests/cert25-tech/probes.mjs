// cert25 hand-placed probes. Each returns { name, pages, exp: [[iso, amount(money in +), desc?]], choice, expect }.
// expect: 'green' (should verify), 'amber' (a documented amber/limit), or 'any'.
import { page } from './lib.mjs';
const m = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const mIN = v => { const s = Math.abs(v).toFixed(2); const [i, f] = s.split('.'); let r = i.slice(-3), rest = i.slice(0, -3); while (rest.length > 2) { r = rest.slice(-2) + ',' + r; rest = rest.slice(0, -2); } if (rest) r = rest + ',' + r; return r + '.' + f; };
const P = [];

// A. US checking, Chase-style sections with positive amounts, checks-paid table, daily ending balance grid.
{
  const dep = [['12/01', 'Payroll Direct Dep Acme Corp PPD ID: 9111111101', 2450.00], ['12/05', 'Zelle Payment From Maria Lopez Jpm99a1b2c3', 120.00], ['12/15', 'Payroll Direct Dep Acme Corp PPD ID: 9111111101', 2450.00], ['12/18', 'Remote Online Deposit 1', 310.25]];
  const chk = [['1041', '12/03', 85.00], ['1042', '12/09', 1250.00], ['1044', '12/16', 42.10]];
  const card = [['12/02', 'Card Purchase 12/01 Trader Joe S #123 Austin TX Card 4421', 64.18], ['12/02', 'Card Purchase 12/01 Shell Oil 5744 Austin TX Card 4421', 41.07], ['12/08', 'ATM Withdrawal 12/08 1200 S Congress Ave Austin TX Card 4421', 100.00], ['12/12', 'Card Purchase 12/11 Netflix.Com Netflix.Com CA Card 4421', 15.49], ['12/19', 'Card Purchase 12/18 H-E-B #432 Austin TX Card 4421', 128.44]];
  const elec = [['12/04', 'Austin Energy Utility Pymt PPD ID: 7746000005', 132.61], ['12/10', 'Chase Credit Crd Autopay PPD ID: 4760039224', 600.00], ['12/20', 'Geico Auto Insurance PPD ID: 9220341522', 118.20]];
  const fees = [['12/22', 'Monthly Service Fee', 12.00]];
  const open = 3120.55;
  const tin = dep.reduce((a, x) => a + x[2], 0), tchk = chk.reduce((a, x) => a + x[2], 0), tcard = card.reduce((a, x) => a + x[2], 0), tel = elec.reduce((a, x) => a + x[2], 0), tfee = 12;
  const close = Math.round((open + tin - tchk - tcard - tel - tfee) * 100) / 100;
  const L = [[[40, 'JPMorgan Chase Bank, N.A.']], [[40, 'November 23, 2026 through December 22, 2026']], [[40, 'Account Number: 000000123456789']], { gap: 10 },
    [[40, 'CHECKING SUMMARY'], [380, 'Chase Total Checking']], [[300, 'INSTANCES'], [470, 'AMOUNT', 'r']],
    [[40, 'Beginning Balance'], [470, '$' + m(open), 'r']], [[40, 'Deposits and Additions'], [320, String(dep.length)], [470, m(tin), 'r']],
    [[40, 'Checks Paid'], [320, '3'], [470, '-' + m(tchk), 'r']], [[40, 'ATM & Debit Card Withdrawals'], [320, '5'], [470, '-' + m(tcard), 'r']],
    [[40, 'Electronic Withdrawals'], [320, '3'], [470, '-' + m(tel), 'r']], [[40, 'Fees'], [320, '1'], [470, '-' + m(tfee), 'r']], [[40, 'Ending Balance'], [320, '16'], [470, '$' + m(close), 'r']], { gap: 14 },
    [[40, 'DEPOSITS AND ADDITIONS']], [[40, 'DATE'], [90, 'DESCRIPTION'], [520, 'AMOUNT', 'r']], ...dep.map(x => [[40, x[0]], [90, x[1]], [520, m(x[2]), 'r']]), [[40, 'Total Deposits and Additions'], [520, '$' + m(tin), 'r']], { gap: 14 },
    [[40, 'CHECKS PAID']], [[40, 'CHECK NO.'], [120, 'DESCRIPTION'], [380, 'DATE PAID'], [520, 'AMOUNT', 'r']], ...chk.map(x => [[40, x[0] + ' ^'], [380, x[1]], [520, '$' + m(x[2]), 'r']]), [[40, 'Total Checks Paid'], [520, '$' + m(tchk), 'r']],
    [[40, 'If you see a description in the Checks Paid section, it means that we received only electronic information about the check.']], { gap: 14 },
    [[40, 'ATM & DEBIT CARD WITHDRAWALS']], [[40, 'DATE'], [90, 'DESCRIPTION'], [520, 'AMOUNT', 'r']], ...card.map(x => [[40, x[0]], [90, x[1]], [520, m(x[2]), 'r']]), [[40, 'Total ATM & Debit Card Withdrawals'], [520, '$' + m(tcard), 'r']], { gap: 14 },
    [[40, 'ELECTRONIC WITHDRAWALS']], [[40, 'DATE'], [90, 'DESCRIPTION'], [520, 'AMOUNT', 'r']], ...elec.map(x => [[40, x[0]], [90, x[1]], [520, m(x[2]), 'r']]), [[40, 'Total Electronic Withdrawals'], [520, '$' + m(tel), 'r']], { gap: 14 },
    [[40, 'FEES']], [[40, 'DATE'], [90, 'DESCRIPTION'], [520, 'AMOUNT', 'r']], ...fees.map(x => [[40, x[0]], [90, x[1]], [520, '$' + m(x[2]), 'r']]), [[40, 'Total Fees'], [520, '$' + m(tfee), 'r']], { gap: 14 }];
  // daily ending balance grid
  const all = [...dep.map(x => [x[0], x[2]]), ...chk.map(x => [x[1], -x[2]]), ...card.map(x => [x[0], -x[2]]), ...elec.map(x => [x[0], -x[2]]), ...fees.map(x => [x[0], -x[2]])].sort((a, b) => a[0].localeCompare(b[0]));
  const days = []; let bal = open; for (const [d, a] of all) { bal = Math.round((bal + a) * 100) / 100; if (days.length && days[days.length - 1][0] === d) days[days.length - 1][1] = bal; else days.push([d, bal]); }
  L.push([[40, 'DAILY ENDING BALANCE']], [[40, 'DATE'], [180, 'AMOUNT', 'r'], [230, 'DATE'], [370, 'AMOUNT', 'r'], [420, 'DATE'], [560, 'AMOUNT', 'r']]);
  for (let i = 0; i < days.length; i += 3) L.push(days.slice(i, i + 3).flatMap((d, k) => [[40 + k * 190, d[0]], [180 + k * 190, m(d[1]), 'r']]));
  const exp = all.map(([d, a]) => ['2026-' + d.replace('/', '-'), a]);
  P.push({ name: 'A-us-chase-sections-checks-daily-grid', pages: [page(L)], exp, expect: 'green' });
}

// B. US card, Chase-style: summary, payment -, purchases +, fees/interest subsections, APR table, YTD totals.
{
  const rows = [['11/28', 'Payment Thank You - Web', -850.00], ['12/01', 'AMAZON MKTPL*ZX12AB3C4 Amzn.com/bill WA', 43.99], ['12/03', 'UBER *TRIP HELP.UBER.COM CA', 18.42], ['12/04', 'AMAZON MKTPL*RETURN Amzn.com/bill WA', -21.50], ['12/07', 'WHOLEFDS AUS 10223 AUSTIN TX', 87.31], ['12/11', 'DELTA AIR 0062384719320 DELTA.COM GA', 412.60], ['12/15', 'SPOTIFY USA 877-7781161 NY', 11.99], ['12/18', 'TST* FRANKLIN BBQ AUSTIN TX', 64.80]];
  const fee = [['12/21', 'LATE FEE', 0]].filter(x => x[2]);
  const intr = [['12/21', 'PURCHASE INTEREST CHARGE', 23.17]];
  const prev = 1876.40; const pay = 850, cred = 21.50, purch = rows.filter(r => r[2] > 0).reduce((a, r) => a + r[2], 0), it = 23.17;
  const nb = Math.round((prev - pay - cred + purch + it) * 100) / 100;
  const L = [[[40, 'Chase Freedom Unlimited'], [400, 'Manage your account online']], [[40, 'Opening/Closing Date 11/22/26 - 12/21/26']], [[40, 'ACCOUNT SUMMARY'], [330, 'PAYMENT INFORMATION']],
    [[40, 'Previous Balance'], [250, '$' + m(prev), 'r'], [330, 'New Balance'], [560, '$' + m(nb), 'r']], [[40, 'Payment, Credits'], [250, '-$' + m(pay + cred), 'r'], [330, 'Minimum Payment Due'], [560, '$40.00', 'r']],
    [[40, 'Purchases'], [250, '+$' + m(purch), 'r'], [330, 'Payment Due Date'], [560, '01/15/27', 'r']], [[40, 'Cash Advances'], [250, '$0.00', 'r']], [[40, 'Balance Transfers'], [250, '$0.00', 'r']], [[40, 'Fees Charged'], [250, '$0.00', 'r']], [[40, 'Interest Charged'], [250, '+$' + m(it), 'r']],
    [[40, 'New Balance'], [250, '$' + m(nb), 'r']], [[40, 'Credit Access Line'], [250, '$8,500', 'r']], [[40, 'Available Credit'], [250, '$' + m(8500 - nb), 'r']], { gap: 14 },
    [[40, 'ACCOUNT ACTIVITY']], [[40, 'Date of'], [90, 'Merchant Name or Transaction Description'], [560, '$ Amount', 'r']], [[40, 'Transaction']],
    [[90, 'PAYMENTS AND OTHER CREDITS']], ...rows.filter(r => r[2] < 0).map(r => [[40, r[0]], [90, r[1]], [560, '-' + m(r[2]), 'r']]),
    [[90, 'PURCHASE']], ...rows.filter(r => r[2] > 0).map(r => [[40, r[0]], [90, r[1]], [560, m(r[2]), 'r']]),
    [[90, 'INTEREST CHARGED']], ...intr.map(r => [[40, r[0]], [90, r[1]], [560, m(r[2]), 'r']]), [[90, 'TOTAL INTEREST FOR THIS PERIOD'], [560, '$' + m(it), 'r']], { gap: 10 },
    [[40, '2026 Totals Year-to-Date']], [[40, 'Total fees charged in 2026'], [300, '$39.00', 'r']], [[40, 'Total interest charged in 2026'], [300, '$187.22', 'r']], { gap: 10 },
    [[40, 'INTEREST CHARGES']], [[40, 'Your Annual Percentage Rate (APR) is the annual interest rate on your account.']],
    [[40, 'Balance Type'], [200, 'Annual'], [300, 'Balance'], [420, 'Interest'], [500, 'Days']], [[200, 'Percentage'], [300, 'Subject To'], [420, 'Charges'], [500, 'in Period']], [[200, 'Rate (APR)'], [300, 'Interest Rate']],
    [[40, 'PURCHASES']], [[40, 'Purchases'], [200, '27.49%(v)(d)'], [380, '$1,021.83', 'r'], [470, '$' + m(it), 'r'], [520, '30']], [[40, 'CASH ADVANCES']], [[40, 'Cash Advances'], [200, '29.99%(v)(d)'], [380, '- 0 -', 'r'], [470, '- 0 -', 'r'], [520, '30']]];
  const exp = [...rows.filter(r => r[2] < 0), ...rows.filter(r => r[2] > 0), ...intr].map(r => [(r[0] < '12' ? '2026-' : '2026-') + r[0].replace('/', '-'), -r[2]]);
  P.push({ name: 'B-us-card-sections-apr-table-ytd', pages: [page(L)], exp, choice: 'negative', expect: 'green' });
}

// C. UK current account: date printed once per day, balance only at end of day, goes overdrawn ("OD" balances).
{
  const days = [['03 Dec', [['Card payment to TESCO STORES 3297', -42.18], ['Card payment to COSTA COFFEE', -3.45]]], ['05 Dec', [['Direct debit to EE LIMITED', -38.00], ['Direct debit to COUNCIL TAX', -151.00]]],
    ['09 Dec', [['Standing order to J SMITH RENT', -650.00]]], ['12 Dec', [['Card payment to AMAZON.CO.UK', -27.99]]], ['15 Dec', [['Bank credit HMRC TAX REFUND', 84.20], ['Faster payment from A PATEL', 40.00]]],
    ['19 Dec', [['Cash withdrawal LINK ATM', -50.00]]], ['24 Dec', [['Bank credit EMPLOYER LTD SALARY', 1842.66]]], ['29 Dec', [['Direct debit to OCTOPUS ENERGY', -96.00]]]];
  const open = 712.35; let bal = open; const exp = [];
  const fb = b => b < 0 ? m(b) + ' OD' : m(b);
  const L = [[[40, 'Your account statement'], [400, 'Sort code 20-00-00']], [[40, 'Personal current account'], [400, 'Account 12345678']], [[40, '1 December - 31 December 2025']], { gap: 8 },
    [[40, 'Start balance'], [300, '£' + m(open), 'r']], { gap: 4 }, [[40, 'Date'], [100, 'Description'], [400, 'Money out', 'r'], [470, 'Money in', 'r'], [560, 'Balance', 'r']],
    [[40, '1 Dec'], [100, 'Start balance'], [560, fb(open), 'r']]];
  for (const [d, list] of days) {
    list.forEach(([desc, a], i) => {
      bal = Math.round((bal + a) * 100) / 100;
      const row = [[100, desc]]; if (i === 0) row.unshift([40, d]);
      row.push(a < 0 ? [400, m(a), 'r'] : [470, m(a), 'r']); if (i === list.length - 1) row.push([560, fb(bal), 'r']);
      L.push(row);
      const [dd, mon] = d.split(' '); exp.push([`2025-12-${dd}`, a]);
    });
  }
  L.push([[40, '31 Dec'], [100, 'End balance'], [560, fb(bal), 'r']], { gap: 6 }, [[40, 'End balance'], [300, '£' + m(bal), 'r']]);
  P.push({ name: 'C-uk-once-per-day-dates-overdrawn-OD', pages: [page(L)], exp, expect: 'green' });
}

// D. UK account overdrawn the whole month: every balance "OD", opening/closing as "Balance on ... OD".
{
  const rows = [['02 Dec 26', 'DEB  ASDA SUPERSTORE', -22.40], ['04 Dec 26', 'DD  SKY DIGITAL', -45.00], ['08 Dec 26', 'FPI  M JONES', 100.00], ['11 Dec 26', 'DEB  TFL TRAVEL CH', -8.10], ['17 Dec 26', 'CHG  OVERDRAFT INTEREST', -6.85], ['22 Dec 26', 'FPI  PART PAYMENT FROM SAVINGS', 50.00]];
  const open = -412.90; let bal = open;
  const L = [[[40, 'Classic Account'], [380, 'Statement number 112']], [[40, '01 December 2026 to 31 December 2026']], [[40, 'Balance on 01 December 2026'], [400, '£' + m(open) + ' OD', 'r']],
    [[40, 'Money In'], [400, '£150.00', 'r']], [[40, 'Money Out'], [400, '£82.35', 'r']], [[40, 'Balance on 31 December 2026'], [400, '£' + m(open + 150 - 82.35) + ' OD', 'r']], { gap: 8 },
    [[40, 'Date'], [110, 'Description'], [300, 'Type'], [420, 'Money In (£)', 'r'], [490, 'Money Out (£)', 'r'], [560, 'Balance (£)', 'r']]];
  const exp = [];
  for (const [d, desc, a] of rows) { bal = Math.round((bal + a) * 100) / 100; const [t, ...rest] = desc.split('  '); L.push([[40, d], [110, rest.join(' ')], [300, t], a > 0 ? [420, m(a), 'r'] : [490, m(a), 'r'], [560, m(bal) + ' OD', 'r']]); exp.push(['2026-12-' + d.slice(0, 2), a]); }
  P.push({ name: 'D-uk-overdrawn-all-month-OD-suffix', pages: [page(L)], exp, expect: 'green' });
}

// E. Canadian chequing across New Year, "Dec 30" dates, balance only on last row of each day.
{
  const days = [['Dec 19', [['Opening balance', null]]], ['Dec 22', [['Interac purchase - 1234 LOBLAWS #1021', -84.35], ['e-Transfer sent J TREMBLAY', -60.00]]], ['Dec 24', [['Payroll deposit ACME INC', 2210.40]]], ['Dec 29', [['Online Banking payment - 7766 HYDRO ONE', -142.18]]],
    ['Dec 31', [['Monthly fee', -16.95]]], ['Jan 2', [['Interac purchase - 4410 TIM HORTONS #55', -6.47], ['Online transfer to Deposit Account-1234', -500.00]]], ['Jan 15', [['Payroll deposit ACME INC', 2210.40]]]];
  const open = 1503.22; let bal = open; const exp = [];
  const L = [[[40, 'Royal Bank of Canada'], [380, 'Your account number: 01234-5678901']], [[40, 'From December 19, 2025 to January 19, 2026']], [[40, 'Summary of your account for this period']],
    [[40, 'Opening balance on December 19, 2025'], [500, '$' + m(open), 'r']]];
  const all = days.flatMap(([d, l]) => l.filter(x => x[1] != null).map(x => x[1]));
  const close = Math.round((open + all.reduce((a, b) => a + b, 0)) * 100) / 100;
  L.push([[40, 'Total deposits into your account'], [500, '+ ' + m(all.filter(x => x > 0).reduce((a, b) => a + b, 0)), 'r']], [[40, 'Total withdrawals from your account'], [500, '- ' + m(-all.filter(x => x < 0).reduce((a, b) => a + b, 0)), 'r']], [[40, 'Closing balance on January 19, 2026'], [500, '= $' + m(close), 'r']], { gap: 10 },
    [[40, 'Details of your account activity']], [[40, 'Date'], [100, 'Description'], [400, 'Withdrawals ($)', 'r'], [480, 'Deposits ($)', 'r'], [560, 'Balance ($)', 'r']]);
  for (const [d, list] of days) list.forEach(([desc, a], i) => {
    const row = [[100, desc]]; if (i === 0) row.unshift([40, d]);
    if (a == null) { row.push([560, m(bal), 'r']); L.push(row); return; }
    bal = Math.round((bal + a) * 100) / 100; row.push(a < 0 ? [400, m(a), 'r'] : [480, m(a), 'r']); if (i === list.length - 1) row.push([560, m(bal), 'r']); L.push(row);
    const [mo, dd] = d.split(' '); exp.push([(mo === 'Dec' ? '2025-12-' : '2026-01-') + dd.padStart(2, '0'), a]);
  });
  L.push([[100, 'Closing balance'], [560, m(bal), 'r']]);
  P.push({ name: 'E-ca-new-year-month-names-daily-balance', pages: [page(L)], exp, expect: 'green' });
}

// F. Australian CommBank: balances with CR/DR, OPENING/CLOSING BALANCE rows, dates "01 Dec", goes overdrawn.
{
  const rows = [['02 Dec', 'Direct Credit 012345 CENTRELINK', 412.50], ['03 Dec', 'Wdl ATM CBA ATM MELBOURNE CENTRAL VIC', -200.00], ['05 Dec', 'Transfer To J Citizen NetBank rent', -720.00], ['09 Dec', 'WOOLWORTHS 3341 CARLTON AU Card xx1234 Value Date: 07/12/2026', -96.20], ['15 Dec', 'Account Fee', -4.00], ['16 Dec', 'Direct Credit 401122 EMPLOYER PTY LTD WAGES', 1650.00]];
  const open = 455.30; let bal = open; const exp = [];
  const fb = b => '$' + m(b) + (b < 0 ? ' DR' : ' CR');
  const L = [[[40, 'Commonwealth Bank'], [380, 'BSB 06 2000'], [480, 'Account 1234 5678']], [[40, 'Statement Period 1 Dec 2026 - 20 Dec 2026']], [[40, 'Smart Access']], { gap: 8 },
    [[40, 'Date'], [100, 'Transaction'], [400, 'Debit', 'r'], [470, 'Credit', 'r'], [560, 'Balance', 'r']], [[40, '01 Dec'], [100, '2026 OPENING BALANCE'], [560, fb(open), 'r']]];
  for (const [d, desc, a] of rows) {
    bal = Math.round((bal + a) * 100) / 100;
    if (desc.includes('Value Date')) { const [p1, p2] = desc.split(' Card '); L.push([[40, d], [100, p1], a < 0 ? [400, m(a), 'r'] : [470, m(a), 'r'], [560, fb(bal), 'r']], [[100, 'Card ' + p2]]); }
    else L.push([[40, d], [100, desc], a < 0 ? [400, m(a), 'r'] : [470, m(a), 'r'], [560, fb(bal), 'r']]);
    exp.push(['2026-12-' + d.slice(0, 2), a]);
  }
  L.push([[40, '20 Dec'], [100, '2026 CLOSING BALANCE'], [560, fb(bal), 'r']]);
  // Note: the balance goes DR after the rent transfer.
  P.push({ name: 'F-au-commbank-cr-dr-balances', pages: [page(L)], exp, expect: 'green' });
}

// G. India HDFC: dd/mm/yy, Value Dt, Chq/Ref, lakh grouping, multi-line narrations, two pages, summary at end.
{
  const rows = [['01/12/26', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-633512345678-PAYMENT FROM PHONE', '0000633512345678', -486.00], ['02/12/26', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-SALARY DEC 2026-N336260012345', 'N336260012345', 185600.00],
    ['03/12/26', 'ACH D- TP ACH ICICIPRULIFE-123456789', '0000001234567', -12500.00], ['05/12/26', 'POS 416021XXXXXX1234 RELIANCE SMART', '0000634012345', -3245.60], ['07/12/26', 'IMPS-633712345678-RAHUL KUMAR-SBIN-XXXXXXX1234-RENT', '0000633712345678', -25000.00],
    ['10/12/26', 'ATW-416021XXXXXX1234-S1AW0123-MUMBAI', '0000000004321', -10000.00], ['12/12/26', 'UPI-ZOMATO LTD-ZOMATO.PAYU@AXISBANK-UTIB0000000-634612345678-ORDER', '0000634612345678', -712.40], ['15/12/26', 'CREDIT INTEREST CAPITALISED', '000000000000000', 1234.00],
    ['18/12/26', 'BIL/ONL/000123456789/ELECTRICITY/TATAPOWER', '0000000123456789', -2340.00], ['20/12/26', 'NEFT DR-SBIN0001234-SUNITA SHARMA-NETBANK, MUM-N354260098765-HOUSEHOLD', 'N354260098765', -40000.00],
    ['22/12/26', 'UPI-AMAZON PAY-AMAZONPAY@APL-UTIB0000100-635612345678-SHOPPING', '0000635612345678', -5499.00], ['26/12/26', 'CHQ DEP - CLEARING - MICR 400240002 - 000123', '0000000000123', 15000.00]];
  const open = 234567.89; let bal = open; const exp = [];
  const hdr = [[30, 'Date'], [80, 'Narration'], [260, 'Chq./Ref.No.'], [340, 'Value Dt'], [455, 'Withdrawal Amt.', 'r'], [525, 'Deposit Amt.', 'r'], [600, 'Closing Balance', 'r']];
  const mkRows = list => list.flatMap(([d, n, ref, a]) => { bal = Math.round((bal + a) * 100) / 100; exp.push(['20' + d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2), a]);
    const parts = n.match(/.{1,38}(-|$)/g) || [n];
    return [[[30, d], [80, parts[0]], [260, ref.slice(0, 16)], [340, d], a < 0 ? [455, mIN(a), 'r'] : [525, mIN(a), 'r'], [600, mIN(bal), 'r']], ...parts.slice(1).filter(Boolean).map(p => [[80, p]])]; });
  const p1 = [[[30, 'HDFC BANK LIMITED']], [[30, 'Statement of account'], [380, 'From : 01/12/2026 To : 31/12/2026']], [[30, 'Account No : 50100123456789'], [380, 'Currency : INR']], [[30, 'A/C Open Date : 12/03/2019'], [380, 'IFSC : HDFC0000123']], { gap: 8 }, hdr, ...mkRows(rows.slice(0, 7)), { gap: 12 }, [[250, 'Page No .: 1']]];
  const p2 = [[[30, 'HDFC BANK LIMITED']], [[30, 'Statement of account'], [380, 'From : 01/12/2026 To : 31/12/2026']], { gap: 8 }, hdr, ...mkRows(rows.slice(7)), { gap: 12 },
    [[30, 'STATEMENT SUMMARY :-']], [[30, 'Opening Balance'], [140, 'Dr Count'], [220, 'Cr Count'], [330, 'Debits'], [440, 'Credits'], [540, 'Closing Bal']],
    [[30, mIN(open)], [140, String(rows.filter(r => r[3] < 0).length)], [220, String(rows.filter(r => r[3] > 0).length)], [330, mIN(-rows.filter(r => r[3] < 0).reduce((a, r) => a + r[3], 0))], [440, mIN(rows.filter(r => r[3] > 0).reduce((a, r) => a + r[3], 0))], [540, mIN(bal)]],
    [[30, 'Generated On: 02/01/2027 10:12:45'], [380, 'Page No .: 2']]];
  P.push({ name: 'G-in-hdfc-two-pages-lakh-multiline', pages: [page(p1), page(p2)], exp, expect: 'green' });
}

// H. Credit union combined statement: Share Savings, Share Draft (checking) with multi-line descriptions, Auto Loan. Documented limit.
{
  const L = [[[40, 'Hometown Federal Credit Union'], [400, 'Statement Period 12/01/26 - 12/31/26']], [[40, 'Member Number 0012345']], { gap: 8 },
    [[40, 'REGULAR SHARE SAVINGS - 00']], [[40, 'Date'], [100, 'Transaction Description'], [420, 'Amount', 'r'], [520, 'Balance', 'r']],
    [[40, '12/01'], [100, 'Previous Balance'], [520, '525.10', 'r']], [[40, '12/15'], [100, 'Transfer From Share Draft 10'], [420, '50.00', 'r'], [520, '575.10', 'r']], [[40, '12/31'], [100, 'Dividend Earned'], [420, '0.24', 'r'], [520, '575.34', 'r']], [[40, '12/31'], [100, 'Ending Balance'], [520, '575.34', 'r']], { gap: 10 },
    [[40, 'SHARE DRAFT CHECKING - 10']], [[40, 'Date'], [100, 'Transaction Description'], [420, 'Amount', 'r'], [520, 'Balance', 'r']],
    [[40, '12/01'], [100, 'Previous Balance'], [520, '1,840.66', 'r']], [[40, '12/02'], [100, 'POS Withdrawal KROGER #0412'], [420, '-62.15', 'r'], [520, '1,778.51', 'r']], [[100, 'COLUMBUS OH 12/01 CARD 8812']],
    [[40, '12/05'], [100, 'ACH Deposit ACME CORP PAYROLL'], [420, '1,612.08', 'r'], [520, '3,390.59', 'r']], [[100, 'PPD ID 1234567890']], [[40, '12/15'], [100, 'Transfer To Share Savings 00'], [420, '-50.00', 'r'], [520, '3,340.59', 'r']],
    [[40, '12/16'], [100, 'Transfer To Loan 50'], [420, '-389.22', 'r'], [520, '2,951.37', 'r']], [[40, '12/31'], [100, 'Ending Balance'], [520, '2,951.37', 'r']], { gap: 10 },
    [[40, 'AUTO LOAN - 50'], [300, 'Annual Percentage Rate 5.49%']], [[40, 'Date'], [100, 'Transaction Description'], [300, 'Principal', 'r'], [360, 'Interest', 'r'], [420, 'Amount', 'r'], [520, 'Balance', 'r']],
    [[40, '12/01'], [100, 'Previous Balance'], [520, '14,220.00', 'r']], [[40, '12/16'], [100, 'Transfer From Share Draft 10'], [300, '324.17', 'r'], [360, '65.05', 'r'], [420, '389.22', 'r'], [520, '13,895.83', 'r']], [[40, '12/31'], [100, 'Ending Balance'], [520, '13,895.83', 'r']]];
  const exp = [['2026-12-15', 50], ['2026-12-31', 0.24], ['2026-12-02', -62.15], ['2026-12-05', 1612.08], ['2026-12-15', -50], ['2026-12-16', -389.22], ['2026-12-16', 389.22]];
  P.push({ name: 'H-cu-combined-share-draft-loan', pages: [page(L)], exp, expect: 'amber' });
}

// I. HELOC: Advances / Payments / Balance owed. Expect the liability amber note.
{
  const rows = [['12/03', 'Advance - Online Transfer to Checking', 5000, 0], ['12/15', 'Payment - Thank You', 0, 1200], ['12/21', 'Interest Charge', 98.14, 0]];
  let bal = 42150.00; const open = bal;
  const L = [[[40, 'Home Equity Line of Credit Statement'], [400, 'Closing Date 12/21/26']], [[40, 'Credit Limit'], [250, '$75,000.00', 'r'], [330, 'Payment Due Date'], [560, '01/15/27', 'r']], [[40, 'Previous Balance'], [250, '$' + m(open), 'r'], [330, 'Minimum Payment Due'], [560, '$412.00', 'r']]];
  const exp = []; const body = [];
  for (const [d, desc, adv, pay] of rows) { bal = Math.round((bal + adv - pay) * 100) / 100; body.push([[40, d], [100, desc], adv ? [400, m(adv), 'r'] : [480, m(pay), 'r'], [560, m(bal), 'r']]); exp.push(['2026-' + d.replace('/', '-'), adv ? adv : -pay]); }
  L.push([[40, 'New Balance'], [250, '$' + m(bal), 'r']], { gap: 8 }, [[40, 'Date'], [100, 'Description'], [400, 'Advances', 'r'], [480, 'Payments', 'r'], [560, 'Balance', 'r']], ...body);
  // exp here uses "advance = +" (money borrowed, balance up). Either convention is defensible; we only require it is not green.
  P.push({ name: 'I-heloc-advances-payments-balance', pages: [page(L)], exp, expect: 'amber', anySign: true });
}

// J. Multi-page US statement, no repeated heading on page 2, carried/brought forward lines.
{
  const open = 980.00; let bal = open; const exp = [];
  const r1 = [['12/01', 'DEBIT CARD PURCHASE WALGREENS #1234', -12.49], ['12/02', 'ACH CREDIT IRS TREAS 310 TAX REF', 412.00], ['12/03', 'CHECK # 2231', -300.00], ['12/05', 'DEBIT CARD PURCHASE STARBUCKS #2211', -6.75], ['12/05', 'DEBIT CARD PURCHASE STARBUCKS #2211', -6.75], ['12/08', 'ONLINE TRANSFER TO SAVINGS XXXX9921', -150.00]];
  const r2 = [['12/10', 'ACH DEBIT VERIZON WIRELESS PAYMENTS', -89.99], ['12/12', 'ATM CASH DEPOSIT 115 MAIN ST', 260.00], ['12/16', 'DEBIT CARD PURCHASE TARGET 00012345', -54.20], ['12/19', 'ACH CREDIT EMPLOYER INC DIR DEP', 1388.10], ['12/22', 'SERVICE CHARGE', -5.00]];
  const row = ([d, desc, a]) => { bal = Math.round((bal + a) * 100) / 100; exp.push(['2026-' + d.replace('/', '-'), a]); return [[40, d], [100, desc], [470, (a < 0 ? '-' : '') + m(a), 'r'], [560, m(bal), 'r']]; };
  const p1 = [[[40, 'First Community Bank'], [400, 'Statement Date 12/22/2026']], [[40, 'Statement Period 11/23/2026 - 12/22/2026']], [[40, 'Beginning Balance'], [300, '$' + m(open), 'r']], { gap: 6 },
    [[40, 'Date'], [100, 'Description'], [470, 'Amount', 'r'], [560, 'Balance', 'r']], ...r1.map(row), [[100, 'Balance Carried Forward'], [560, m(bal), 'r']], { gap: 20 }, [[280, 'Page 1 of 2']]];
  const p2 = [[[40, 'First Community Bank'], [400, 'Account 0000123456']], [[100, 'Balance Brought Forward'], [560, m(bal), 'r']], ...r2.map(row), { gap: 6 }, [[40, 'Ending Balance'], [300, '$' + m(bal), 'r']], [[280, 'Page 2 of 2']]];
  P.push({ name: 'J-multipage-no-header-p2-carried-forward-dup-coffee', pages: [page(p1), page(p2)], exp, expect: 'green' });
}

// K. Online activity printout, newest first, with "Pending" section on top and running balance; no opening/closing.
{
  const posted = [['12/22/2026', 'ZELLE FROM SMITH JOHN ON 12/22 REF # PP0ABCD123', 75.00], ['12/21/2026', 'PURCHASE AUTHORIZED ON 12/19 COSTCO WHSE #0123 S582 CARD 9912', -211.37], ['12/19/2026', 'ACME PAYROLL 261219 DIR DEP', 1950.00], ['12/18/2026', 'RECURRING PAYMENT AUTHORIZED ON 12/17 NETFLIX.COM CARD 9912', -15.49], ['12/16/2026', 'ONLINE TRANSFER TO SAVINGS REF #IB0XYZ', -400.00], ['12/15/2026', 'ATM WITHDRAWAL AUTHORIZED ON 12/15 MAIN ST', -60.00]];
  let bal = 2410.18; const bals = []; for (const p of posted) { bals.push(bal); bal = Math.round((bal - p[2]) * 100) / 100; }
  const L = [[[40, 'Account Activity - Everyday Checking ...9912']], [[40, 'Pending transactions']], [[40, 'Date'], [130, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']],
    [[40, '12/23/2026'], [130, 'PURCHASE AUTHORIZED ON 12/23 SHELL OIL 57444'], [450, '-48.10', 'r']], [[40, '12/23/2026'], [130, 'PURCHASE AUTHORIZED ON 12/23 CHIPOTLE 2211'], [450, '-14.85', 'r']], { gap: 8 },
    [[40, 'Posted transactions']], [[40, 'Date'], [130, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']], ...posted.map((p, i) => [[40, p[0]], [130, p[1]], [450, (p[2] < 0 ? '-' : '') + m(p[2]), 'r'], [560, m(bals[i]), 'r']])];
  const exp = posted.map(p => [p[0].slice(6) + '-' + p[0].slice(0, 2) + '-' + p[0].slice(3, 5), p[2]]);
  P.push({ name: 'K-online-newest-first-pending-section', pages: [page(L)], exp, expect: 'any' });
}

// L. PNC-style sections, one with an ambiguous heading ("ATM / Debit Card Transactions"), no balances, balance summary.
{
  const dep = [['12/05', 'Direct Deposit - Payroll Acme Inc', 2104.33], ['12/19', 'Direct Deposit - Payroll Acme Inc', 2104.33]];
  const atm = [['12/03', 'POS Purchase 4421 Giant Eagle Pittsburgh PA', 73.12], ['12/09', 'ATM Withdrawal 4421 PNC Bank Market Sq', 80.00], ['12/14', 'POS Purchase 4421 Sheetz 0412 Monroeville PA', 38.60]];
  const oth = [['12/02', 'ACH Web Duquesne Light Co Bill Pay', 104.55], ['12/10', 'Online Transfer To Virtual Wallet Reserve', 500.00]];
  const open = 812.40; const tin = dep.reduce((a, x) => a + x[2], 0), tout = [...atm, ...oth].reduce((a, x) => a + x[2], 0); const close = Math.round((open + tin - tout) * 100) / 100;
  const L = [[[40, 'PNC Bank'], [380, 'For the period 12/01/2026 to 12/22/2026']], [[40, 'Virtual Wallet Spend Statement'], [380, 'Primary account number: XX-XXXX-1234']], [[40, 'Balance Summary']],
    [[40, 'Beginning'], [140, 'Deposits and'], [250, 'Checks and other'], [370, 'Ending']], [[40, 'balance'], [140, 'other additions'], [250, 'deductions'], [370, 'balance']], [[40, m(open)], [140, m(tin)], [250, m(tout)], [370, m(close)]], { gap: 10 },
    [[40, 'Activity Detail']], [[40, 'Deposits and Other Additions']], [[40, 'Date'], [100, 'Amount'], [180, 'Description']], ...dep.map(x => [[40, x[0]], [160, m(x[2]), 'r'], [180, x[1]]]),
    [[40, 'ATM / Debit Card Transactions']], [[40, 'Date'], [100, 'Amount'], [180, 'Description']], ...atm.map(x => [[40, x[0]], [160, m(x[2]), 'r'], [180, x[1]]]),
    [[40, 'Online and Electronic Banking Deductions']], [[40, 'Date'], [100, 'Amount'], [180, 'Description']], ...oth.map(x => [[40, x[0]], [160, m(x[2]), 'r'], [180, x[1]]])];
  const exp = [...dep.map(x => [x[0], x[2]]), ...atm.map(x => [x[0], -x[2]]), ...oth.map(x => [x[0], -x[2]])].map(([d, a]) => ['2026-' + d.replace('/', '-'), a]);
  P.push({ name: 'L-pnc-amount-left-of-description-ambiguous-section', pages: [page(L)], exp, expect: 'any', documented: 'Amount columns printed to the left of the description' });
}

// M. UK Amex-style card: credits marked CR, foreign-currency detail line with an amount, DMY numeric dates.
{
  const rows = [['14.11.26', 'PAYMENT RECEIVED - THANK YOU', 640.00, 'CR'], ['16.11.26', 'SAINSBURYS S/MKTS LONDON', 54.12], ['20.11.26', 'HOTEL ARTS BARCELONA', 312.48, null, 'EUR 360.00 @ 1.1521'], ['22.11.26', 'TRAINLINE.COM LONDON', 23.60], ['25.11.26', 'JOHN LEWIS REFUND', 45.00, 'CR'], ['01.12.26', 'NON-STERLING TRANSACTION FEE', 9.37], ['05.12.26', 'DELIVEROO LONDON', 28.45]];
  const prev = 702.10; const nb = Math.round((prev + rows.reduce((a, r) => a + (r[3] ? -r[2] : r[2]), 0)) * 100) / 100;
  const L = [[[40, 'American Express Preferred Rewards Gold'], [400, 'Statement date 12.12.26']], [[40, 'Previous Balance'], [250, '£' + m(prev), 'r'], [330, 'Minimum Payment'], [560, '£' + m(Math.max(25, nb * 0.03)), 'r']],
    [[40, 'Payments & Credits'], [250, '£' + m(685), 'r'], [330, 'Payment due by'], [560, '06.01.27', 'r']], [[40, 'New Charges'], [250, '£' + m(nb - prev + 685), 'r']], [[40, 'New Balance'], [250, '£' + m(nb), 'r']], { gap: 8 },
    [[40, 'Date'], [110, 'Transaction details'], [520, 'Amount £', 'r']]];
  const exp = [];
  for (const r of rows) { L.push([[40, r[0]], [110, r[1]], [520, m(r[2]) + (r[3] ? ' CR' : ''), 'r']]); if (r[4]) L.push([[110, r[4]]]); exp.push(['20' + r[0].slice(6) + '-' + r[0].slice(3, 5) + '-' + r[0].slice(0, 2), r[3] ? r[2] : -r[2]]); }
  P.push({ name: 'M-uk-amex-cr-credits-fx-line', pages: [page(L)], exp, choice: 'negative', expect: 'green' });
}

// N. Wells Fargo style: Deposits/Credits and Withdrawals/Debits, ending daily balance, check number column, wrapped descriptions.
{
  const days = [['12/1', [['', 'Mobile Deposit : Ref Number :312020112233', 450.00]]], ['12/2', [['', 'Purchase authorized on 11/30 Safeway #1234', -82.10, 'Oakland CA S386334567 Card 1234'], ['', 'Comcast Cable Comm Xfinity 261202', -89.99]]],
    ['12/4', [['3301', 'Check', -1450.00]]], ['12/8', [['', 'Recurring Transfer to Way2Save Savings Ref #Op0Abc', -25.00], ['', 'ATM Withdrawal authorized on 12/08 Broadway Oakland', -40.00]]], ['12/15', [['', 'Gusto Payroll 261215 Net Pay', 2311.42]]], ['12/18', [['', 'Monthly Service Fee', -10.00]]]];
  const open = 1210.55; let bal = open; const exp = [];
  const L = [[[40, 'Wells Fargo Everyday Checking'], [400, 'December 22, 2026']], [[40, 'Statement period activity summary']], [[40, 'Beginning balance on 11/23'], [300, '$' + m(open), 'r']]];
  const all = days.flatMap(d => d[1].map(x => x[2]));
  const close = Math.round((open + all.reduce((a, b) => a + b, 0)) * 100) / 100;
  L.push([[40, 'Deposits/Credits'], [300, m(all.filter(x => x > 0).reduce((a, b) => a + b, 0)), 'r']], [[40, 'Withdrawals/Debits'], [300, '- ' + m(-all.filter(x => x < 0).reduce((a, b) => a + b, 0)), 'r']], [[40, 'Ending balance on 12/22'], [300, '$' + m(close), 'r']], { gap: 8 },
    [[40, 'Transaction history']], [[300, 'Deposits/'], [380, 'Withdrawals/'], [500, 'Ending daily']], [[40, 'Date'], [70, 'Check'], [110, 'Description'], [350, 'Credits', 'r'], [440, 'Debits', 'r'], [540, 'balance', 'r']], [[70, 'Number']]);
  for (const [d, list] of days) list.forEach(([ck, desc, a, wrap], i) => { bal = Math.round((bal + a) * 100) / 100; const row = [[40, d], [110, desc], a > 0 ? [350, m(a), 'r'] : [440, m(a), 'r']]; if (ck) row.push([70, ck]); if (i === list.length - 1) row.push([540, (bal < 0 ? '-' : '') + m(bal), 'r']); L.push(row); if (wrap) L.push([[110, wrap]]); exp.push(['2026-12-' + d.split('/')[1].padStart(2, '0'), a]); });
  L.push([[40, 'Ending balance on 12/22'], [540, m(bal), 'r']], [[40, 'Totals'], [350, '$' + m(all.filter(x => x > 0).reduce((a, b) => a + b, 0)), 'r'], [440, '$' + m(-all.filter(x => x < 0).reduce((a, b) => a + b, 0)), 'r']]);
  P.push({ name: 'N-wells-ending-daily-balance-check-col', pages: [page(L)], exp, expect: 'green' });
}

// O. Savings with interest-rate history table (dates + rates), interest paid YTD, transfers section.
{
  const rows = [['12/01', 'Transfer from Checking ...1234', 500.00], ['12/10', 'Transfer to Checking ...1234', -1200.00], ['12/31', 'Interest Paid', 14.37]];
  const open = 8211.40; let bal = open; const exp = [];
  const L = [[[40, 'Ally Bank'], [400, 'Statement Period 12/01/2025 - 12/31/2025']], [[40, 'Online Savings Account ...5678']], [[40, 'Beginning Balance'], [300, '$' + m(open), 'r']], [[40, 'Interest Paid Year to Date'], [300, '$176.02', 'r']], [[40, 'Annual Percentage Yield Earned'], [300, '3.40%', 'r']], { gap: 6 },
    [[40, 'Interest Rate History']], [[40, 'Effective Date'], [200, 'Interest Rate'], [320, 'APY']], [[40, '11/14/2025'], [200, '3.35%'], [320, '3.40%']], [[40, '12/05/2025'], [200, '3.30%'], [320, '3.35%']], { gap: 6 },
    [[40, 'Activity']], [[40, 'Date'], [100, 'Description'], [400, 'Credits', 'r'], [480, 'Debits', 'r'], [560, 'Balance', 'r']], [[40, '12/01'], [100, 'Beginning Balance'], [560, m(open), 'r']]];
  for (const [d, desc, a] of rows) { bal = Math.round((bal + a) * 100) / 100; L.push([[40, d], [100, desc], a > 0 ? [400, '$' + m(a), 'r'] : [480, '-$' + m(a), 'r'], [560, '$' + m(bal), 'r']]); exp.push(['2025-' + d.replace('/', '-'), a]); }
  L.push([[40, 'Ending Balance'], [300, '$' + m(bal), 'r']]);
  P.push({ name: 'O-ally-savings-rate-history-dollar-signs', pages: [page(L)], exp, expect: 'green' });
}

// Q. Auto loan statement (single amount column, principal balance). Loan: should not be green.
{
  const L = [[[40, 'Capital Auto Finance'], [400, 'Statement Date 12/20/2026']], [[40, 'Loan Number 7700123'], [400, 'Payment Due Date 01/10/2027']], [[40, 'Previous Principal Balance'], [300, '$18,402.11', 'r']], [[40, 'Amount Due'], [300, '$462.30', 'r']], { gap: 6 },
    [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r'], [560, 'Principal Balance', 'r']], [[40, '12/08'], [100, 'Payment Received - Thank You'], [450, '462.30', 'r'], [560, '18,021.47', 'r']], [[40, '12/08'], [100, 'Interest Paid'], [450, '81.66', 'r']]];
  P.push({ name: 'Q-auto-loan-single-amount', pages: [page(L)], exp: [['2026-12-08', -462.30]], expect: 'amber', anySign: true, documented: 'Loan statements' });
}

// R. Card statement with every amount positive, a sectioned layout, plus a refund in the purchases section.
{
  const pays = [['12/02', 'AUTOPAY PAYMENT - THANK YOU', 300.00]];
  const purch = [['11/25', 'COSTCO WHSE #0412', 152.33], ['11/29', 'BEST BUY 00011234', 499.99], ['12/03', 'BEST BUY 00011234 RETURN', 499.99], ['12/09', 'EXXONMOBIL 4455', 48.20]];
  const prev = 1012.00; const nb = Math.round((prev - 300 + 152.33 + 499.99 - 499.99 + 48.20) * 100) / 100;
  const L = [[[40, 'Citi Custom Cash Card'], [400, 'Billing Period: 11/22/26-12/21/26']], [[40, 'Previous balance'], [300, '$' + m(prev), 'r']], [[40, 'Payments'], [300, '-$300.00', 'r']], [[40, 'Credits'], [300, '-$499.99', 'r']], [[40, 'Purchases'], [300, '+$700.52', 'r']], [[40, 'New balance'], [300, '$' + m(nb), 'r']],
    [[40, 'Minimum payment due'], [300, '$41.00', 'r']], [[40, 'Payment due date'], [300, '01/16/27', 'r']], { gap: 6 },
    [[40, 'Payments, Credits and Adjustments']], [[40, 'Sale'], [80, 'Post'], [130, 'Description'], [540, 'Amount', 'r']], [[40, 'date'], [80, 'date']], ...pays.map(r => [[40, r[0]], [80, r[0]], [130, r[1]], [540, '$' + m(r[2]), 'r']]),
    [[40, 'Standard Purchases']], [[40, 'Sale'], [80, 'Post'], [130, 'Description'], [540, 'Amount', 'r']], [[40, 'date'], [80, 'date']], ...purch.map(r => [[40, r[0]], [80, r[0]], [130, r[1]], [540, '$' + m(r[2]), 'r']])];
  const exp = [['2026-12-02', 300], ['2026-11-25', -152.33], ['2026-11-29', -499.99], ['2026-12-03', 499.99], ['2026-12-09', -48.20]];
  P.push({ name: 'R-citi-all-positive-refund-in-purchases', pages: [page(L)], exp, choice: 'negative', expect: 'any', documented: 'every amount as positive' });
}

// S. Corporate card (Brex-like): statement balance due, no min payment; charges positive, payments negative, a refund negative.
{
  const rows = [['Dec 01', 'AWS EMEA aws.amazon.co', 1204.18], ['Dec 03', 'Payment - Thank you', -8450.00], ['Dec 06', 'Figma Inc', 75.00], ['Dec 08', 'Delta Air Lines', 642.30], ['Dec 10', 'Delta Air Lines refund', -120.00], ['Dec 14', 'WeWork', 1800.00]];
  const prev = 8450.00; const nb = Math.round((prev + rows.reduce((a, r) => a + r[1 + 1], 0)) * 100) / 100;
  const L = [[[40, 'Brex Card Statement'], [400, 'Statement period Dec 1 - Dec 15, 2026']], [[40, 'Previous statement balance'], [300, '$' + m(prev), 'r']], [[40, 'New statement balance'], [300, '$' + m(nb), 'r']], [[40, 'Statement balance of $' + m(nb) + ' is due Jan 5, 2027']], { gap: 6 },
    [[40, 'Date'], [110, 'Description'], [540, 'Amount', 'r']], ...rows.map(r => [[40, r[0]], [110, r[1]], [540, (r[2] < 0 ? '-$' : '$') + m(r[2]), 'r']])];
  const exp = rows.map(r => ['2026-12-' + r[0].slice(4), -r[2]]);
  P.push({ name: 'S-corporate-card-statement-balance-due', pages: [page(L)], exp, choice: 'negative', expect: 'green' });
}

// T. Bank statement with a credit card summary box (bank+card combined), deposits with plain wording.
{
  const rows = [['12/02', 'ZELLE PMT FROM K NGUYEN', 300.00], ['12/04', 'VENMO CASHOUT', 212.50], ['12/06', 'KROGER #412', -88.12], ['12/10', 'MOBILE CHECK DEP #1199', 640.00], ['12/16', 'XFER TO VISA CARD ...8812', -500.00]];
  const open = 640.00; let bal = open; const exp = [];
  const L = [[[40, 'Summit Credit Union'], [400, 'Statement period 12/01/2026 - 12/20/2026']], [[40, 'Your Visa Platinum card summary']], [[40, 'Credit limit'], [300, '$5,000.00', 'r']], [[40, 'Minimum payment due'], [300, '$35.00', 'r']], [[40, 'Payment due date'], [300, '01/12/2027', 'r']], { gap: 6 },
    [[40, 'Primary Checking ...4432']], [[40, 'Previous balance'], [300, '$' + m(open), 'r']], [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']]];
  for (const [d, desc, a] of rows) { bal = Math.round((bal + a) * 100) / 100; L.push([[40, d], [100, desc], [450, (a < 0 ? '-' : '') + m(a), 'r'], [560, m(bal), 'r']]); exp.push(['2026-' + d.replace('/', '-'), a]); }
  L.push([[40, 'Ending balance'], [300, '$' + m(bal), 'r']]);
  P.push({ name: 'T-checking-with-card-summary-box', pages: [page(L)], exp, choice: 'negative', expect: 'any', documented: 'card summary box: choose not a card' });
}

// U. US bank, single Amount column with negatives as trailing minus, balances, and a Total line in the table; two identical rows same day.
{
  const rows = [['12/01', 'POS DEBIT  STARBUCKS 0812', -5.75], ['12/01', 'POS DEBIT  STARBUCKS 0812', -5.75], ['12/02', 'DEPOSIT', 1000.00], ['12/07', 'ACH DEBIT  STATE FARM INS', -142.66], ['12/11', 'WIRE TRANSFER IN  REF 2612110045', 2500.00], ['12/14', 'CHECK 1501', -900.00]];
  const open = 155.10; let bal = open; const exp = [];
  const L = [[[40, 'Frost Bank'], [400, 'Statement ending 12/15/2026']], [[40, 'Opening balance 11/16/2026'], [300, m(open), 'r']], { gap: 6 }, [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r'], [560, 'Balance', 'r']]];
  for (const [d, desc, a] of rows) { bal = Math.round((bal + a) * 100) / 100; L.push([[40, d], [100, desc.replace('  ', ' ')], [450, m(a) + (a < 0 ? '-' : ''), 'r'], [560, m(bal), 'r']]); exp.push(['2026-' + d.replace('/', '-'), a]); }
  L.push([[100, 'Total'], [450, m(rows.reduce((a, r) => a + r[2], 0)), 'r']], [[40, 'Closing balance 12/15/2026'], [300, m(bal), 'r']]);
  P.push({ name: 'U-trailing-minus-dup-rows-total-line', pages: [page(L)], exp, expect: 'green' });
}

// V. Combined checking + savings with no running balances (sections per account), second account idle.
{
  const ck = [['12/03', 'Deposit', 400.00], ['12/09', 'Debit card purchase ALDI 54', -61.22], ['12/12', 'Transfer to Savings ...7788', -100.00]];
  const sv = [['12/12', 'Transfer from Checking ...4455', 100.00], ['12/31', 'Interest', 0.08]];
  const L = [[[40, 'Community First Bank combined statement'], [380, 'Statement Period 12/01/2026 - 12/31/2026']], [[40, 'Checking ...4455']], [[40, 'Beginning balance'], [300, '1,200.00', 'r']], [[40, 'Ending balance'], [300, '1,438.78', 'r']],
    [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r']], ...ck.map(r => [[40, r[0]], [100, r[1]], [450, (r[2] < 0 ? '-' : '') + m(r[2]), 'r']]), { gap: 8 },
    [[40, 'Savings ...7788']], [[40, 'Beginning balance'], [300, '2,000.00', 'r']], [[40, 'Ending balance'], [300, '2,100.08', 'r']], [[40, 'Date'], [100, 'Description'], [450, 'Amount', 'r']], ...sv.map(r => [[40, r[0]], [100, r[1]], [450, m(r[2]), 'r']])];
  const exp = [...ck, ...sv].map(r => ['2026-' + r[0].replace('/', '-'), r[2]]);
  P.push({ name: 'V-combined-checking-savings-no-balances', pages: [page(L)], exp, expect: 'amber', documented: 'Combined statements' });
}

// W. UK credit card (Barclaycard-style) with "Payment received" credits as "-", interest rate table with amounts, DMY day-month-name.
{
  const rows = [['02 Nov', 'Payment, Thank You', -250.00], ['04 Nov', 'Tesco Stores 2241, Leeds', 63.20], ['09 Nov', 'Netflix.com, Amsterdam', 10.99], ['15 Nov', 'Ryanair, Dublin', 89.99], ['21 Nov', 'Interest', 12.44]];
  const prev = 1480.00; const nb = Math.round((prev + rows.reduce((a, r) => a + r[2], 0)) * 100) / 100;
  const L = [[[40, 'Barclaycard Platinum'], [400, 'Statement date 23 Nov 2026']], [[40, 'Previous balance'], [300, '£' + m(prev), 'r']], [[40, 'New balance'], [300, '£' + m(nb), 'r']], [[40, 'Minimum payment'], [300, '£25.00', 'r']], [[40, 'Credit limit'], [300, '£3,000.00', 'r']], { gap: 6 },
    [[40, 'Your transactions']], [[40, 'Date'], [110, 'Description'], [540, 'Amount', 'r']], ...rows.map(r => [[40, r[0]], [110, r[1]], [540, (r[2] < 0 ? '-' : '') + '£' + m(r[2]), 'r']]), { gap: 8 },
    [[40, 'Interest rates']], [[40, 'Type'], [200, 'Rate p.a.'], [350, 'Balance', 'r'], [470, 'Interest', 'r']], [[40, 'Purchases'], [200, '24.9%'], [350, '£598.40', 'r'], [470, '£12.44', 'r']], [[40, 'Cash'], [200, '27.9%'], [350, '£0.00', 'r'], [470, '£0.00', 'r']]];
  const exp = rows.map(r => ['2026-11-' + r[0].slice(0, 2), -r[2]]);
  P.push({ name: 'W-uk-barclaycard-rate-table', pages: [page(L)], exp, choice: 'negative', expect: 'green' });
}
export default P;
