// cert32 synthetic statements built from positioned text items (same shape pdf.js produces).
import { page, money, running } from './lib.mjs';

const L = (...cells) => cells; // a line
const T = (x, s) => [x, s]; const R = (x, s) => [x, s, 'r'];
const cases = [];
const add = c => cases.push(c);

// ---------------------------------------------------------------- C01 US checking with debit card + linked credit card box
{
  const open = 2410.55;
  const rows = [['11/02', 'DEBIT CARD PURCHASE TOTAL WINE & MORE 0412', -64.18], ['11/03', 'PAYROLL DIRECT DEP ACME CORP', 2150.00], ['11/05', 'VISA DEBIT CARD SHELL OIL 57442', -41.07],
    ['11/09', 'ONLINE PAYMENT TO EXAMPLE VISA CARD 4410', -350.00], ['11/12', 'ZELLE FROM J SMITH', 120.00], ['11/15', 'CHECK 1043', -800.00], ['11/20', 'ATM WITHDRAWAL 5TH ST', -200.00], ['11/28', 'INTEREST PAID', 0.42]];
  const bal = running(open, rows.map(r => r[2])); const close = bal[bal.length - 1];
  const dep = rows.filter(r => r[2] > 0).reduce((a, r) => a + r[2], 0), wd = -rows.filter(r => r[2] < 0).reduce((a, r) => a + r[2], 0);
  add({ id: 'C01', title: 'US checking, debit-card rows, linked credit card box', kind: 'bank', pages: [page([
    L(T(40, 'First Example Bank')), L(T(40, 'Everyday Checking Statement')), L(T(40, 'Statement period: November 1, 2026 through November 30, 2026')),
    L(T(40, 'Account summary')), L(T(40, 'Beginning balance on November 1'), R(400, money(open, 'neg', '$'))), L(T(40, 'Deposits and other credits'), R(400, money(dep, 'neg', '$'))),
    L(T(40, 'Withdrawals and other debits'), R(400, money(-wd, 'neg', '$'))), L(T(40, 'Ending balance on November 30'), R(400, money(close, 'neg', '$'))), null,
    L(T(40, 'Your linked Example Visa Signature credit card')), L(T(40, 'Minimum payment due $35.00'), T(250, 'Payment due date 12/22/2026')), L(T(40, 'Credit limit $5,000.00'), T(250, 'Available credit $4,210.00')), null,
    L(T(40, 'Transaction history')),
    L(T(40, 'Date'), T(95, 'Description'), R(400, 'Withdrawals'), R(470, 'Deposits'), R(550, 'Balance')),
    ...rows.map((r, i) => L(T(40, r[0]), T(95, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(470, money(r[2], 'abs')), R(550, money(bal[i], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C02 US rewards card, signed, horizontal summary, FX line, APR table
{
  const pays = [['10/30', 'AUTOMATIC PAYMENT - THANK YOU', -1245.18], ['11/14', 'AMAZON MKTPLACE PMTS RETURN', -56.22]];
  const buys = [['10/29', "TRADER JOE'S #552", 84.12], ['11/02', 'UBER *TRIP HELP.UBER.COM', 23.40], ['11/06', 'LUFTHANSA 2201234567890', 412.80], ['11/15', 'NETFLIX.COM', 15.49], ['11/20', 'COSTCO WHSE #1123', 367.80]];
  const prev = 1245.18, sp = pays.reduce((a, r) => a + r[2], 0), sb = buys.reduce((a, r) => a + r[2], 0), nb = Math.round((prev + sp + sb) * 100) / 100;
  const line = r => L(T(40, r[0]), T(110, r[1]), R(520, money(r[2], 'neg')));
  add({ id: 'C02', title: 'US rewards card: horizontal summary, FX line, APR table', kind: 'card', pages: [page([
    L(T(40, 'Example Rewards Visa Signature')), L(T(40, 'Opening/Closing Date 10/28/26 - 11/27/26')),
    L(T(40, 'Previous Balance'), T(150, 'Payments, Credits'), T(260, 'Purchases'), T(360, 'Fees Charged'), T(460, 'New Balance')),
    L(T(40, money(prev, 'neg', '$')), T(150, '-' + money(-sp, 'abs', '$')), T(260, '+' + money(sb, 'abs', '$')), T(360, '+$0.00'), T(460, money(nb, 'abs', '$'))),
    L(T(40, 'Minimum Payment Due: $35.00')), L(T(40, 'Payment Due Date: 12/22/26')), L(T(40, 'Credit Access Line $10,000')), null,
    L(T(40, 'ACCOUNT ACTIVITY')),
    L(T(40, 'Date of Transaction'), T(140, 'Merchant Name or Transaction Description'), R(520, '$ Amount')),
    L(T(40, 'PAYMENTS AND OTHER CREDITS')), ...pays.map(line),
    L(T(40, 'PURCHASE')), line(buys[0]), line(buys[1]), line(buys[2]), L(T(110, 'EURO')), L(T(110, '377.94 X 1.092237 (EXCHG RATE)')), line(buys[3]), line(buys[4]), null,
    L(T(40, 'INTEREST CHARGES')), L(T(40, 'Balance Type'), T(150, 'Annual Percentage Rate (APR)'), T(300, 'Balance Subject To Interest Rate'), T(460, 'Interest Charges')),
    L(T(40, 'Purchases'), T(150, '24.99%(v)(d)'), T(300, '$0.00'), T(460, '$0.00')), L(T(40, 'Cash Advances'), T(150, '29.99%(v)(d)'), T(300, '$0.00'), T(460, '$0.00')),
  ])], expect: [...pays, ...buys].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C03 Corporate card with per-cardmember sections and totals
{
  const prev = 3120.00;
  const pay = ['11/05', '11/05', 'PAYMENT RECEIVED - THANK YOU', -3120.00];
  const a = [['11/02', '11/03', 'DELTA AIR LINES ATLANTA', 642.30], ['11/04', '11/05', 'MARRIOTT CHICAGO DT', 389.12], ['11/09', '11/10', 'HERTZ RENT-A-CAR', 211.47], ['11/12', '11/13', 'PANERA BREAD #6021', 18.66]];
  const b = [['11/03', '11/04', 'AMAZON WEB SERVICES', 1203.88], ['11/17', '11/18', 'ADOBE *ACROPRO SUBS', 23.99], ['11/21', '11/23', 'FEDEX OFFIC 1234', 54.10]];
  const sa = a.reduce((s, r) => s + r[3], 0), sb = b.reduce((s, r) => s + r[3], 0), nb = Math.round((prev - 3120 + sa + sb) * 100) / 100;
  const line = r => L(T(40, r[0]), T(100, r[1]), T(160, r[2]), R(530, money(r[3], 'neg')));
  add({ id: 'C03', title: 'Corporate card, per-cardmember sections with totals', kind: 'card', pages: [page([
    L(T(40, 'Example Corporate Card')), L(T(40, 'Company: ACME HOLDINGS LLC')), L(T(40, 'Statement Period 11/01/2026 - 11/30/2026')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New Balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Payment Due Date'), R(300, '12/25/2026')), L(T(40, 'Total Amount Due'), R(300, money(nb, 'abs', '$'))), null,
    L(T(40, 'Trans Date'), T(100, 'Post Date'), T(160, 'Description'), R(530, 'Amount')),
    line(pay), null,
    L(T(40, 'JANE DOE'), T(160, 'CARD ENDING 4410')), ...a.map(line), L(T(160, 'TOTAL FOR CARD ENDING 4410'), R(530, money(sa, 'abs', '$'))), null,
    L(T(40, 'JOHN ROE'), T(160, 'CARD ENDING 7781')), ...b.map(line), L(T(160, 'TOTAL FOR CARD ENDING 7781'), R(530, money(sb, 'abs', '$'))),
  ])], expect: [pay, ...a, ...b].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[3] })) });
}

// ---------------------------------------------------------------- C04 Store card, every amount printed positive
{
  const rows = [['10/28', 'STORE #1182 PURCHASE', 64.99], ['11/03', 'PAYMENT - THANK YOU', -150.00], ['11/09', 'STORE.COM ORDER 55120', 112.40], ['11/18', 'STORE #0552 PURCHASE', 38.05], ['11/25', 'INTEREST CHARGE ON PURCHASES', 5.12]];
  const prev = 320.45, nb = Math.round((prev + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  add({ id: 'C04', title: 'Store card, all amounts printed positive', kind: 'card', pages: [page([
    L(T(40, 'Example Store Credit Card')), L(T(40, 'Billing period Oct 26, 2026 - Nov 25, 2026')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New Balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum Payment Due'), R(300, '$29.00')), L(T(40, 'Credit Limit'), R(300, '$1,500.00')), null,
    L(T(40, 'Date'), T(100, 'Description'), R(420, 'Amount')),
    ...rows.map(r => L(T(40, r[0]), T(100, r[1]), R(420, money(r[2], 'abs')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C05 Secured card, Unicode minus, security deposit text
{
  const rows = [['11/04', '11/04', 'ONLINE PAYMENT', -210.00], ['11/06', '11/07', 'SPOTIFY USA', 11.99], ['11/13', '11/14', 'WALMART SUPERCENTER #2210', 45.67], ['11/19', '11/20', 'SUBWAY 30122', 23.10], ['11/30', '11/30', 'CASH BACK REWARD CREDIT', -2.50]];
  const prev = 210.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  add({ id: 'C05', title: 'Secured card, Unicode minus, security deposit wording', kind: 'card', pages: [page([
    L(T(40, 'Example Secured Mastercard')), L(T(40, 'Statement period 11/01/2026 to 11/30/2026')), L(T(40, 'Your security deposit'), R(300, '$500.00')),
    L(T(40, 'Credit limit'), R(300, '$500.00')), L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Payment due date'), R(300, 'Dec 24, 2026')), null,
    L(T(40, 'Transaction Date'), T(130, 'Posting Date'), T(205, 'Description'), R(520, 'Amount')),
    ...rows.map(r => L(T(40, r[0]), T(130, r[1]), T(205, r[2]), R(520, money(r[3], 'umin', '$')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[3] })) });
}

// ---------------------------------------------------------------- C06 UK rewards card, credits as £(10.47), points/cashback lines
{
  const rows = [['18 Oct', '2026-10-18', 'TESCO STORES 3021', 54.20], ['20 Oct', '2026-10-20', 'PAYMENT RECEIVED - THANK YOU', -1020.30], ['24 Oct', '2026-10-24', 'AMAZON.CO.UK REFUND', -10.47], ['30 Oct', '2026-10-30', 'TRAINLINE.COM', 87.50], ['05 Nov', '2026-11-05', 'PRET A MANGER', 6.95], ['11 Nov', '2026-11-11', 'BOOTS 1182', 23.10]];
  const prev = 1020.30, nb = Math.round((prev + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  add({ id: 'C06', title: 'UK rewards card, credits printed £(10.47)', kind: 'card', pages: [page([
    L(T(40, 'Example Rewards Credit Card')), L(T(40, 'Statement period 16 October 2026 to 15 November 2026')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '£'))), L(T(40, 'New balance'), R(300, money(nb, 'abs', '£'))), L(T(40, 'Minimum payment'), R(300, '£25.00')), L(T(40, 'Credit limit'), R(300, '£6,000.00')),
    L(T(40, 'Points earned this month'), R(300, '1,204')), L(T(40, 'Cashback earned'), R(300, '£3.21')), null,
    L(T(40, 'Date'), T(100, 'Description'), R(460, 'Amount (£)')),
    ...rows.map(r => L(T(40, r[0]), T(100, r[2]), R(460, money(r[3], 'paren', '£')))),
  ])], expect: rows.map(r => ({ date: r[1], amt: r[3] })) });
}

// ---------------------------------------------------------------- C07 UK current account: 2 pages, no repeated heading, b/f c/f, dates once a day, overdrawn D
{
  const open = 412.30;
  const days = [
    ['02 Nov 26', '2026-11-02', [['DD BRITISH GAS', -85.00], ['CARD PAYMENT TESCO STORES', -42.10]]],
    ['04 Nov 26', '2026-11-04', [['SO LANDLORD RENT', -1200.00]]],
    ['05 Nov 26', '2026-11-05', [['FPI ACME PAYROLL', 1850.00], ['TOTAL FITNESS GYM', -29.99]]],
    ['09 Nov 26', '2026-11-09', [['CARD PAYMENT SAINSBURYS', -64.33]]],
    ['16 Nov 26', '2026-11-16', [['ATM CASH LINK', -100.00], ['DD COUNCIL TAX', -158.00]]],
    ['23 Nov 26', '2026-11-23', [['FPO J SMITH', -950.00]]],
    ['27 Nov 26', '2026-11-27', [['CARD PAYMENT DELIVEROO', -31.40]]],
  ];
  let b = open; const lines1 = [], lines2 = [], exp = [];
  days.forEach((d, di) => {
    d[2].forEach((r, ri) => {
      b = Math.round((b + r[1]) * 100) / 100; exp.push({ date: d[1], amt: r[1] });
      const last = ri === d[2].length - 1;
      const ln = L(T(40, ri === 0 ? d[0] : ''), T(100, r[0]), r[1] < 0 ? R(390, money(-r[1], 'abs')) : R(460, money(r[1], 'abs')), last ? R(550, money(b, 'D')) : T(0, ''));
      (di < 4 ? lines1 : lines2).push(ln);
    });
    if (di === 3) { lines1.push(L(T(100, 'BALANCE CARRIED FORWARD'), R(550, money(b, 'D')))); lines1.cf = b; }
  });
  add({ id: 'C07', title: 'UK current account, 2 pages, b/f c/f, once-a-day dates, overdrawn D', kind: 'bank', pages: [page([
    L(T(40, 'Example Bank plc')), L(T(40, 'Sort code 12-34-56'), T(200, 'Account number 12345678')), L(T(40, 'Your statement 1 November 2026 to 30 November 2026')), null,
    L(T(40, 'Date'), T(100, 'Payment type and details'), R(390, 'Paid out'), R(460, 'Paid in'), R(550, 'Balance')),
    L(T(40, '01 Nov 26'), T(100, 'BALANCE BROUGHT FORWARD'), R(550, money(open, 'D'))), ...lines1,
  ]), page([
    L(T(40, 'Example Bank plc'), T(300, 'Page 2 of 2')), null,
    L(T(100, 'BALANCE BROUGHT FORWARD'), R(550, money(lines1.cf, 'D'))), ...lines2, L(T(100, 'BALANCE CARRIED FORWARD'), R(550, money(b, 'D'))),
  ])], expect: exp });
}

// ---------------------------------------------------------------- C08 Canadian chequing, opening/closing rows in the table, "Nov 3" dates
{
  const open = 1820.15;
  const rows = [['Nov 3', 'Interac e-Transfer - J. Tremblay', 250.00], ['Nov 4', 'Contactless Interac purchase - METRO 412', -63.21], ['Nov 10', 'Payroll Deposit ACME INC', 2340.00],
    ['Nov 12', 'Online Banking payment - 0441 VISA', -500.00], ['Nov 15', 'Monthly fee', -16.95], ['Nov 22', 'Online transfer to deposit account-1234', -1000.00]];
  const bal = running(open, rows.map(r => r[2]));
  add({ id: 'C08', title: 'Canadian chequing, opening/closing as table rows', kind: 'bank', pages: [page([
    L(T(40, 'Example Bank of Canada')), L(T(40, 'Your Day to Day Banking account statement')), L(T(40, 'From November 1, 2026 to November 30, 2026')), null,
    L(T(40, 'Date'), T(90, 'Description'), R(400, 'Withdrawals ($)'), R(480, 'Deposits ($)'), R(560, 'Balance ($)')),
    L(T(40, 'Nov 1'), T(90, 'Opening Balance'), R(560, money(open, 'neg'))),
    ...rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(480, money(r[2], 'abs')), R(560, money(bal[i], 'neg')))),
    L(T(40, 'Nov 30'), T(90, 'Closing Balance'), R(560, money(bal[bal.length - 1], 'neg'))),
  ])], expect: rows.map(r => ({ date: '2026-11-' + r[0].split(' ')[1].padStart(2, '0'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C09 Australian account with CR / DR balances
{
  const open = 1204.50;
  const rows = [['03 Nov', 'Direct Debit 123456 TELSTRA', -89.00], ['05 Nov', 'Transfer to xx4410 CommBank app', -1150.00], ['06 Nov', 'Salary ACME PTY LTD', 2600.00], ['10 Nov', 'Card xx1234 WOOLWORTHS 4321 SYDNEY', -112.35], ['30 Nov', 'Credit Interest', 0.21]];
  const bal = running(open, rows.map(r => r[2]));
  add({ id: 'C09', title: 'Australian account, balances marked CR/DR', kind: 'bank', pages: [page([
    L(T(40, 'Example Bank Australia')), L(T(40, 'Smart Access')), L(T(40, 'BSB 062-000'), T(200, 'Account Number 1234 5678')), L(T(40, 'Statement period 1 Nov 2026 - 30 Nov 2026')), null,
    L(T(40, 'Date'), T(90, 'Transaction'), R(400, 'Debit'), R(470, 'Credit'), R(560, 'Balance')),
    L(T(40, '01 Nov'), T(90, 'OPENING BALANCE'), R(560, money(open, 'crbal', '$'))),
    ...rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(470, money(r[2], 'abs')), R(560, money(bal[i], 'crbal', '$')))),
    L(T(40, '30 Nov'), T(90, 'CLOSING BALANCE'), R(560, money(bal[bal.length - 1], 'crbal', '$'))),
  ])], expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(0, 2), amt: r[2] })) });
}

// ---------------------------------------------------------------- C10 Indian bank: lakh grouping, value date, ref column, dd/mm/yy
{
  const open = 124560.40;
  const rows = [['02/11/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103-633012345678', '0000633012345678', -456.00], ['05/11/26', 'NEFT CR-EXMP0000001-ACME TECHNOLOGIES PVT LTD', 'N309261234567', 85000.00],
    ['07/11/26', 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', '0000000412', -10000.00], ['10/11/26', 'ACH D- TP ACH ICICIPRULIFE-123456', '0000001234', -4754.00], ['15/11/26', 'IMPS-630912345678-RENT TRANSFER', '0000630912', -42000.00]];
  const bal = running(open, rows.map(r => r[3])), close = bal[bal.length - 1];
  const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
  const dr = 456 + 10000 + 4754 + 42000, cr = 85000;
  add({ id: 'C10', title: 'Indian bank: lakh grouping, value date, ref column', kind: 'bank', pages: [page([
    L(T(30, 'EXAMPLE BANK LTD')), L(T(30, 'IFSC : EXMP0001234'), T(250, 'Account Branch : MUMBAI - FORT')), L(T(30, 'Statement From : 01/11/2026 To : 30/11/2026')), null,
    L(T(30, 'Date'), T(80, 'Narration'), T(265, 'Chq./Ref.No.'), T(355, 'Value Dt'), R(480, 'Withdrawal Amt.'), R(550, 'Deposit Amt.'), R(630, 'Closing Balance')),
    ...rows.map((r, i) => L(T(30, r[0]), T(80, r[1].slice(0, 36)), T(265, r[2]), T(355, r[0]), r[3] < 0 ? R(480, lakh(r[3])) : R(550, lakh(r[3])), R(630, lakh(bal[i])))),
    null, L(T(30, 'STATEMENT SUMMARY :-')),
    L(T(30, 'Opening Balance'), T(130, 'Dr Count'), T(200, 'Cr Count'), T(270, 'Debits'), T(370, 'Credits'), T(470, 'Closing Bal')),
    L(T(30, lakh(open)), T(130, '4'), T(200, '1'), T(270, lakh(dr)), T(370, lakh(cr)), T(470, lakh(close))),
  ], 780, 14)], expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(0, 2), amt: r[3] })) });
}

// ---------------------------------------------------------------- C11 Credit union share savings with dividend + YTD lines
{
  const open = 5000.00;
  const rows = [['11/05', 'Transfer From Share Draft 0009', 200.00], ['11/18', 'Withdrawal Home Banking Transfer To Share Draft', -750.00], ['11/30', 'Dividend Earned', 1.85]];
  const bal = running(open, rows.map(r => r[2]));
  add({ id: 'C11', title: 'Credit union share savings, dividend + YTD lines', kind: 'bank', pages: [page([
    L(T(40, 'Example Federal Credit Union')), L(T(40, 'Statement Period 11/01/2026 - 11/30/2026')), L(T(40, 'REGULAR SHARE SAVINGS  ID 0001')), null,
    L(T(40, 'Date'), T(90, 'Transaction Description'), R(400, 'Withdrawals'), R(470, 'Deposits'), R(550, 'Balance')),
    L(T(40, '11/01'), T(90, 'Beginning Balance'), R(550, money(open, 'neg'))),
    ...rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(470, money(r[2], 'abs')), R(550, money(bal[i], 'neg')))),
    L(T(40, '11/30'), T(90, 'Ending Balance'), R(550, money(bal[bal.length - 1], 'neg'))), null,
    L(T(90, 'Dividends Paid Year to Date'), R(470, '19.30')), L(T(90, 'Annual Percentage Yield Earned 0.50%')),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C12 Combined checking + savings statement (documented limit)
{
  const o1 = 1000.00, r1 = [['11/02', 'POS PURCHASE KROGER #412', -82.15], ['11/06', 'DIRECT DEPOSIT ACME', 1500.00], ['11/20', 'TRANSFER TO SAVINGS 0002', -400.00]];
  const o2 = 5000.00, r2 = [['11/20', 'TRANSFER FROM CHECKING 0001', 400.00], ['11/30', 'INTEREST PAID', 2.10]];
  const b1 = running(o1, r1.map(r => r[2])), b2 = running(o2, r2.map(r => r[2]));
  const tbl = (rows, bal) => rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(470, money(r[2], 'abs')), R(550, money(bal[i], 'neg'))));
  add({ id: 'C12', title: 'Combined checking + savings statement (documented limit)', kind: 'bank', pages: [page([
    L(T(40, 'Example Community Bank')), L(T(40, 'Combined Statement  November 1, 2026 - November 30, 2026')), null,
    L(T(40, 'CHECKING ACCOUNT 0001')), L(T(40, 'Beginning Balance'), R(550, money(o1, 'neg'))),
    L(T(40, 'Date'), T(90, 'Description'), R(400, 'Withdrawals'), R(470, 'Deposits'), R(550, 'Balance')), ...tbl(r1, b1), L(T(40, 'Ending Balance'), R(550, money(b1[b1.length - 1], 'neg'))), null,
    L(T(40, 'SAVINGS ACCOUNT 0002')), L(T(40, 'Beginning Balance'), R(550, money(o2, 'neg'))),
    L(T(40, 'Date'), T(90, 'Description'), R(400, 'Withdrawals'), R(470, 'Deposits'), R(550, 'Balance')), ...tbl(r2, b2), L(T(40, 'Ending Balance'), R(550, money(b2[b2.length - 1], 'neg'))),
  ])], expect: [...r1, ...r2].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C13 Home equity line of credit: Advances / Payments / Balance
{
  const prev = 18200.00;
  const rows = [['11/03', 'ADVANCE - ONLINE TRANSFER TO CHECKING', 2000.00], ['11/15', 'PAYMENT - THANK YOU', -400.00], ['11/30', 'INTEREST CHARGE', 101.23]];
  const bal = running(prev, rows.map(r => r[2]));
  add({ id: 'C13', title: 'HELOC: Advances / Payments / Balance', kind: 'loan', pages: [page([
    L(T(40, 'Example Home Equity Line of Credit')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')), L(T(40, 'Credit limit'), R(300, '$50,000.00')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New balance'), R(300, money(bal[bal.length - 1], 'abs', '$'))), L(T(40, 'Minimum payment due'), R(300, '$312.40')), null,
    L(T(40, 'Date'), T(90, 'Description'), R(400, 'Advances'), R(470, 'Payments'), R(550, 'Balance')),
    ...rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), r[2] > 0 ? R(400, money(r[2], 'abs')) : R(470, money(-r[2], 'abs')), R(550, money(bal[i], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C14 UK business account: Payments / Receipts / Balance
{
  const open = 8420.00;
  const rows = [['03/11/2026', 'BACS ACME CUSTOMER LTD INV 1043', 2400.00], ['05/11/2026', 'DD HMRC VAT', -1830.55], ['12/11/2026', 'CHQ 100234', -640.00], ['20/11/2026', 'FASTER PAYMENT TO SUPPLIER CO', -1120.00], ['28/11/2026', 'CHARGES', -12.50]];
  const bal = running(open, rows.map(r => r[2]));
  add({ id: 'C14', title: 'UK business account, Payments/Receipts columns', kind: 'bank', pages: [page([
    L(T(40, 'Example Business Bank plc')), L(T(40, 'Business Current Account'), T(250, 'Sort code 20-00-00')), L(T(40, 'Statement period 01/11/2026 to 30/11/2026')), null,
    L(T(40, 'Date'), T(110, 'Details'), R(400, 'Payments'), R(470, 'Receipts'), R(550, 'Balance')),
    L(T(40, '01/11/2026'), T(110, 'Balance brought forward'), R(550, money(open, 'neg'))),
    ...rows.map((r, i) => L(T(40, r[0]), T(110, r[1]), r[2] < 0 ? R(400, money(-r[2], 'abs')) : R(470, money(r[2], 'abs')), R(550, money(bal[i], 'neg')))),
    L(T(40, '30/11/2026'), T(110, 'Balance carried forward'), R(550, money(bal[bal.length - 1], 'neg'))),
  ])], expect: rows.map(r => ({ date: r[0].split('/').reverse().join('-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C15 US sectioned checking, positive amounts, section totals, checks paid grid (single)
{
  const open = 3402.11;
  const dep = [['11/03', 'Payroll ACME CORP PPD ID 9123', 2000.00], ['11/17', 'Mobile Deposit', 500.00]];
  const ew = [['11/05', 'Zelle Payment To J Smith 1234', -150.00], ['11/10', 'Citi Card Online Payment 112233', -900.00], ['11/22', 'Recurring Card Purchase 11/21 Spotify', -52.40]];
  const ck = [['1043', '11/14', -300.00]];
  const fee = [['11/30', 'Monthly Service Fee', -12.00]];
  const all = [...dep, ...ew, ...ck.map(c => [c[1], 'Check ' + c[0], c[2]]), ...fee];
  const close = Math.round((open + all.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const line = r => L(T(40, r[0]), T(100, r[1]), R(520, money(Math.abs(r[2]), 'abs')));
  add({ id: 'C15', title: 'US sectioned checking with section totals and checks paid', kind: 'bank', pages: [page([
    L(T(40, 'Example National Bank')), L(T(40, 'November 1, 2026 through November 30, 2026')), L(T(40, 'Total Checking')), null,
    L(T(40, 'CHECKING SUMMARY')), L(T(40, 'Beginning Balance'), R(520, money(open, 'neg', '$'))), L(T(40, 'Deposits and Additions'), R(520, '2,500.00')), L(T(40, 'Electronic Withdrawals'), R(520, '-1,102.40')),
    L(T(40, 'Checks Paid'), R(520, '-300.00')), L(T(40, 'Fees'), R(520, '-12.00')), L(T(40, 'Ending Balance'), R(520, money(close, 'neg', '$'))), null,
    L(T(40, 'DEPOSITS AND ADDITIONS')), L(T(40, 'Date'), T(100, 'Description'), R(520, 'Amount')), ...dep.map(line), L(T(40, 'Total Deposits and Additions'), R(520, '$2,500.00')), null,
    L(T(40, 'ELECTRONIC WITHDRAWALS')), L(T(40, 'Date'), T(100, 'Description'), R(520, 'Amount')), ...ew.map(line), L(T(40, 'Total Electronic Withdrawals'), R(520, '$1,102.40')), null,
    L(T(40, 'CHECKS PAID')), L(T(40, 'Check No.'), T(120, 'Date Paid'), R(520, 'Amount')), ...ck.map(c => L(T(40, c[0]), T(120, c[1]), R(520, money(-c[2], 'abs')))), L(T(40, 'Total Checks Paid'), R(520, '$300.00')), null,
    L(T(40, 'FEES')), L(T(40, 'Date'), T(100, 'Description'), R(520, 'Amount')), ...fee.map(line), L(T(40, 'Total Fees'), R(520, '$12.00')),
  ])], expect: all.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C16 Card with a pending section after posted rows
{
  const rows = [['11/02', 'SHELL OIL 5744', 48.20], ['11/08', 'PAYMENT THANK YOU', -600.00], ['11/12', 'WHOLE FOODS MKT #102', 132.77], ['11/19', 'APPLE.COM/BILL', 2.99]];
  const pend = [['11/27', 'TARGET 00012345', 45.00], ['11/28', 'STARBUCKS STORE 0921', 6.45]];
  const prev = 600.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const line = r => L(T(40, r[0]), T(100, r[1]), R(480, money(r[2], 'neg')));
  add({ id: 'C16', title: 'Card with a pending section', kind: 'card', pages: [page([
    L(T(40, 'Example Bank Cash Rewards Visa')), L(T(40, 'Statement period 10/27/2026 - 11/26/2026')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum payment due'), R(300, '$25.00')), L(T(40, 'Payment due date'), R(300, '12/21/2026')), null,
    L(T(40, 'Transactions')), L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...rows.map(line), null,
    L(T(40, 'Pending transactions')), L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...pend.map(line),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C17 Newest-first bank statement over 2 pages, heading repeated, page totals
{
  const open = 950.00;
  const chrono = [['11/01', 'ACH DEPOSIT EMPLOYER', 1400.00], ['11/03', 'POS DEBIT CVS 2211', -24.18], ['11/07', 'ACH WITHDRAWAL GEICO', -132.50], ['11/10', 'POS DEBIT CHIPOTLE 1882', -14.25],
    ['11/14', 'ACH DEPOSIT EMPLOYER', 1400.00], ['11/18', 'ONLINE TRANSFER TO SAVINGS', -500.00], ['11/24', 'POS DEBIT AMAZON MKTPL', -61.04], ['11/29', 'ATM WITHDRAWAL', -80.00]];
  const bal = running(open, chrono.map(r => r[2])), close = bal[bal.length - 1];
  const nf = chrono.map((r, i) => [...r, bal[i]]).reverse();
  const hdr = L(T(40, 'Posted'), T(100, 'Description'), R(420, 'Amount'), R(520, 'Balance'));
  const line = r => L(T(40, r[0] + '/2026'), T(100, r[1]), R(420, money(r[2], 'neg')), R(520, money(r[3], 'neg')));
  add({ id: 'C17', title: 'Newest-first bank statement, 2 pages, repeated heading', kind: 'bank', pages: [page([
    L(T(40, 'Example Online Bank')), L(T(40, 'Checking Account Statement')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')),
    L(T(40, 'Opening balance'), R(300, money(open, 'neg', '$'))), L(T(40, 'Closing balance'), R(300, money(close, 'neg', '$'))), null, hdr, ...nf.slice(0, 4).map(line), L(T(40, 'Continued on next page')),
  ]), page([L(T(40, 'Example Online Bank'), T(400, 'Page 2 of 2')), null, hdr, ...nf.slice(4).map(line)])],
  expect: nf.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C18 Card that started in credit (Previous balance ... CR)
{
  const rows = [['11/04', 'CHEVRON 0091234', 30.00], ['11/09', 'BEST BUY 00012', 60.00], ['11/15', 'BEST BUY 00012 REFUND', -15.00]];
  const prev = -45.00, nb = prev + 75;
  add({ id: 'C18', title: 'Card that starts in credit (balance marked CR)', kind: 'card', pages: [page([
    L(T(40, 'Example Platinum Mastercard')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')),
    L(T(40, 'Previous balance'), R(300, '$45.00 CR')), L(T(40, 'New balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum payment due'), R(300, '$25.00')), L(T(40, 'Credit limit'), R(300, '$3,000.00')), null,
    L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...rows.map(r => L(T(40, r[0]), T(100, r[1]), R(480, money(r[2], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C19 Card, credits marked CR, charges unmarked, per-card subtotal lines
{
  const rows = [['04 Nov', '2026-11-04', 'PAYMENT RECEIVED', -500.00], ['06 Nov', '2026-11-06', 'COLES 0456 MELBOURNE', 87.30], ['12 Nov', '2026-11-12', 'BP CONNECT 2210', 64.00], ['20 Nov', '2026-11-20', 'JB HI FI ONLINE', 249.00], ['22 Nov', '2026-11-22', 'JB HI FI ONLINE RETURN', -49.00]];
  const prev = 512.40, nb = Math.round((prev + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  add({ id: 'C19', title: 'AU card: credits marked CR, subtotal line', kind: 'card', pages: [page([
    L(T(40, 'Example Low Rate Credit Card')), L(T(40, 'Statement period 01 Nov 2026 - 30 Nov 2026')),
    L(T(40, 'Opening balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'Closing balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum payment'), R(300, '$25.00')), L(T(40, 'Credit limit'), R(300, '$6,000.00')), null,
    L(T(40, 'Date'), T(100, 'Transaction details'), R(480, 'Amount ($)')), ...rows.map(r => L(T(40, r[0]), T(100, r[2]), R(480, money(r[3], 'crneg')))),
    L(T(100, 'Transactions this cycle (card 1234)'), R(480, money(nb - prev, 'abs'))),
  ])], expect: rows.map(r => ({ date: r[1], amt: r[3] })) });
}

// ---------------------------------------------------------------- C20 UK app bank: no balances, Total in / Total out only
{
  const rows = [['01 Nov 2026', 'Salary ACME LTD', 2400.00], ['03 Nov 2026', 'Tesco', -54.21], ['09 Nov 2026', 'Transfer from Savings pot', 160.00], ['14 Nov 2026', 'Netflix', -10.99], ['20 Nov 2026', 'Rent J Bloggs', -1250.00], ['28 Nov 2026', 'Uber', -62.01]];
  const tin = rows.filter(r => r[1] && r[2] > 0).reduce((s, r) => s + r[2], 0), tout = -rows.filter(r => r[2] < 0).reduce((s, r) => s + r[2], 0);
  add({ id: 'C20', title: 'App bank, no balances, Total in / Total out', kind: 'bank', pages: [page([
    L(T(40, 'Example App Bank')), L(T(40, 'Personal Account statement')), L(T(40, 'Statement period 1 November 2026 to 30 November 2026')),
    L(T(40, 'Total in'), R(220, money(tin, 'abs', '£')), T(260, 'Total out'), R(440, money(tout, 'abs', '£'))), null,
    L(T(40, 'Date'), T(120, 'Description'), R(480, 'Amount')), ...rows.map(r => L(T(40, r[0]), T(120, r[1]), R(480, money(r[2], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(0, 2), amt: r[2] })) });
}

// ---------------------------------------------------------------- C21 No balances printed; user types the opening and closing balances
{
  const rows = [['11/03/2026', 'Deposit', 300.00], ['11/09/2026', 'Grocery Outlet', -45.10], ['11/21/2026', 'Electric Co', -120.33]];
  const pages = [page([L(T(40, 'Example Savings Bank')), L(T(40, 'Activity for November 2026')), null,
    L(T(40, 'Date'), T(120, 'Description'), R(480, 'Amount')), ...rows.map(r => L(T(40, r[0]), T(120, r[1]), R(480, money(r[2], 'neg'))))])];
  const expect = rows.map(r => ({ date: '2026-11-' + r[0].slice(3, 5), amt: r[2] }));
  add({ id: 'C21a', title: 'No balances printed (not verified)', kind: 'bank', pages, expect });
  add({ id: 'C21b', title: 'Same, opening/closing typed by the user', kind: 'bank', pages, expect, typed: { opening: 1000.00, closing: 1134.57 } });
}

// ---------------------------------------------------------------- C22 BofA-style card: sections, trailing totals, undated interest line
{
  const pays = [['10/30', '10/30', 'PAYMENT - THANK YOU', -880.00], ['11/11', '11/12', 'TARGET.COM RETURN', -42.99]];
  const buys = [['10/28', '10/29', 'SAFEWAY #1231', 96.44], ['11/03', '11/04', 'SQ *BLUE BOTTLE COFFEE', 12.75], ['11/16', '11/17', 'HOME DEPOT #6612', 233.18]];
  const intr = 4.12, prev = 880.00;
  const nb = Math.round((prev + [...pays, ...buys].reduce((s, r) => s + r[3], 0) + intr) * 100) / 100;
  const line = r => L(T(40, r[0]), T(95, r[1]), T(150, r[2]), T(380, '2481'), T(430, '7712'), R(540, money(r[3], 'neg')));
  add({ id: 'C22', title: 'BofA-style card: sections, section totals, undated interest line', kind: 'card', pages: [page([
    L(T(40, 'Example Bank Customized Cash Rewards Visa')), L(T(40, 'October 27 - November 26, 2026')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'Payments and Other Credits'), R(300, '-$922.99')), L(T(40, 'Purchases and Adjustments'), R(300, '$342.37')),
    L(T(40, 'Interest Charged'), R(300, '$4.12')), L(T(40, 'New Balance Total'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum Payment Due'), R(300, '$35.00')), L(T(40, 'Payment Due Date'), R(300, '12/21/2026')), null,
    L(T(40, 'Transaction'), T(95, 'Posting'), T(380, 'Reference'), T(430, 'Account')),
    L(T(40, 'Date'), T(95, 'Date'), T(150, 'Description'), T(380, 'Number'), T(430, 'Number'), R(540, 'Amount')),
    L(T(40, 'Payments and Other Credits')), ...pays.map(line), L(T(150, 'TOTAL PAYMENTS AND OTHER CREDITS FOR THIS PERIOD'), R(540, '-$922.99')), null,
    L(T(40, 'Purchases and Adjustments')), ...buys.map(line), L(T(150, 'TOTAL PURCHASES AND ADJUSTMENTS FOR THIS PERIOD'), R(540, '$342.37')), null,
    L(T(40, 'Interest Charged')), L(T(150, 'Interest Charged on Purchases'), R(540, '4.12')), L(T(150, 'TOTAL INTEREST CHARGED FOR THIS PERIOD'), R(540, '$4.12')),
  ])], expect: [...pays, ...buys].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[3] })).concat([{ date: '2026-11-26', amt: intr }]) });
}

// ---------------------------------------------------------------- C23 Card going into credit (New balance ... CR)
{
  const rows = [['11/02', 'SPROUTS FARMERS MKT', 20.00], ['11/10', 'ONLINE PAYMENT THANK YOU', -500.00]];
  const prev = 120.00, nb = prev + 20 - 500; // -360
  add({ id: 'C23', title: 'Card overpaid: New balance printed CR', kind: 'card', pages: [page([
    L(T(40, 'Example Everyday Card')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New balance'), R(300, money(-nb, 'abs', '$') + ' CR')), L(T(40, 'Minimum payment due'), R(300, '$0.00')), L(T(40, 'Credit limit'), R(300, '$2,000.00')), null,
    L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...rows.map(r => L(T(40, r[0]), T(100, r[1]), R(480, money(r[2], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C24 Multi-page card, repeated heading, YTD totals box, interest table with spaces
{
  const p1 = [['10/26', 'NETFLIX.COM', 22.99], ['10/29', 'PAYMENT THANK YOU', -1500.00], ['11/01', 'KROGER #0412', 145.30], ['11/05', 'SHELL OIL 12345', 52.11]];
  const p2 = [['11/12', 'AMAZON.COM*AB12C', 79.99], ['11/18', 'CVS/PHARMACY #0123', 18.40], ['11/23', 'INTEREST CHARGE ON PURCHASES', 21.37]];
  const prev = 1500.00, nb = Math.round((prev + [...p1, ...p2].reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const hdr = L(T(40, 'Trans Date'), T(100, 'Description'), R(500, 'Amount'));
  const line = r => L(T(40, r[0]), T(100, r[1]), R(500, money(r[2], 'neg')));
  add({ id: 'C24', title: 'Multi-page card, repeated heading, YTD totals box', kind: 'card', pages: [page([
    L(T(40, 'Example Card Services')), L(T(40, 'Billing Cycle 10/25/2026 to 11/24/2026')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New Balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum Payment Due'), R(300, '$40.00')), L(T(40, 'Payment Due Date'), R(300, '12/19/2026')), null,
    hdr, ...p1.map(line), L(T(40, 'Continued on next page')),
  ]), page([
    L(T(40, 'Example Card Services'), T(400, 'Page 2 of 2')), null, hdr, ...p2.map(line), null,
    L(T(40, '2026 Totals Year-to-Date')), L(T(40, 'Total fees charged in 2026'), R(300, '$39.00')), L(T(40, 'Total interest charged in 2026'), R(300, '$187.12')), null,
    L(T(40, 'Interest Charge Calculation')), L(T(40, 'Type of Balance'), T(160, 'Annual Percentage Rate (APR)'), T(330, 'Balance Subject to Interest Rate'), T(480, 'Interest Charge')),
    L(T(40, 'Purchases'), T(160, '22.24% (v)'), T(330, '$1,153.40'), T(480, '$21.37')), L(T(40, 'Cash Advances'), T(160, '28.24% (v)'), T(330, '$0.00'), T(480, '$0.00')),
  ])], expect: [...p1, ...p2].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}

// ---------------------------------------------------------------- C25 Bank (no running balance) with "Card transactions" section, debit card wording
{
  const open = 640.00;
  const dep = [['11/06', 'DIRECT DEPOSIT ACME PAYROLL', 1210.55]];
  const card = [['11/07', 'DEBIT CARD 4410 WALGREENS #1221', 12.49], ['11/13', 'DEBIT CARD 4410 SHELL 8823', 40.00], ['11/21', 'DEBIT CARD 4410 TARGET T-1123', 88.12]];
  const wd = [['11/15', 'ONLINE TRANSFER TO CREDIT CARD ENDING 9912', 400.00]];
  const close = Math.round((open + 1210.55 - 12.49 - 40 - 88.12 - 400) * 100) / 100;
  const line = r => L(T(40, r[0]), T(100, r[1]), R(500, money(r[2], 'abs')));
  const hdr = L(T(40, 'Date'), T(100, 'Description'), R(500, 'Amount'));
  add({ id: 'C25', title: 'Bank, no running balance, Card transactions section', kind: 'bank', pages: [page([
    L(T(40, 'Example Savings & Loan')), L(T(40, 'Checking statement  Nov 1, 2026 - Nov 30, 2026')),
    L(T(40, 'Beginning balance'), R(300, money(open, 'abs', '$'))), L(T(40, 'Ending balance'), R(300, money(close, 'abs', '$'))), null,
    L(T(40, 'Deposits')), hdr, ...dep.map(line), null,
    L(T(40, 'Card transactions')), hdr, ...card.map(line), null,
    L(T(40, 'Other withdrawals')), hdr, ...wd.map(line),
  ])], expect: [...dep.map(r => [r[0], r[2]]), ...card.map(r => [r[0], -r[2]]), ...wd.map(r => [r[0], -r[2]])].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[1] })) });
}



// ================================================================ round 2: harder layouts
const more = [];
const add2 = c => more.push(c);
// ---------------------------------------------------------------- C26 Discover-style: "Trans. Date | Purchases | Merchant Category | Amount" (no description heading)
{
  const pays = [['10/30', 'INTERNET PAYMENT - THANK YOU', '', -742.10]];
  const buys = [['10/31', 'HEB #022 AUSTIN TX', 'Supermarkets', 88.21], ['11/04', 'SPEEDWAY 4412 AUSTIN TX', 'Gasoline', 41.00], ['11/11', 'DOLLAR TREE AUSTIN TX', 'Merchandise', 12.44], ['11/19', 'MAIN ST DINER AUSTIN TX', 'Restaurants', 36.80]];
  const prev = 742.10, nb = Math.round((prev + [...pays, ...buys].reduce((s, r) => s + r[3], 0)) * 100) / 100;
  const line = r => L(T(40, r[0]), T(110, r[1]), T(330, r[2]), R(530, money(r[3], 'neg', '$')));
  add2({ id: 'C26', title: 'Discover-style card: no description heading, category column', kind: 'card', pages: [page([
    L(T(40, 'Example It Card')), L(T(40, 'Open Date: 10/29/2026 - Close Date: 11/28/2026')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New Balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum Payment Due'), R(300, '$35.00')), L(T(40, 'Payment Due Date'), R(300, '12/25/2026')), null,
    L(T(40, 'TRANSACTIONS')), L(T(40, 'Trans. Date'), T(110, 'Purchases'), T(330, 'Merchant Category'), R(530, 'Amount')),
    L(T(40, 'PAYMENTS AND CREDITS')), ...pays.map(line), L(T(40, 'PURCHASES')), ...buys.map(line),
  ])], expect: [...pays, ...buys].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[3] })) });
}
// ---------------------------------------------------------------- C27 Capital One-style: "- $500.00", "Nov 3" dates, per-holder sections and totals
{
  const pays = [['Nov 3', 'Nov 3', 'CAPITAL ONE MOBILE PYMT', -500.00]];
  const buys = [['Oct 29', 'Oct 30', 'KWIK TRIP 41200004127', 38.62], ['Nov 7', 'Nov 8', 'ALDI 72045 MILWAUKEE WI', 64.15], ['Nov 14', 'Nov 15', 'AMAZON.COM*Z12AB34C', 129.99], ['Nov 20', 'Nov 21', 'WALGREENS #4417', 9.81]];
  const prev = 612.33, nb = Math.round((prev + [...pays, ...buys].reduce((s, r) => s + r[3], 0)) * 100) / 100;
  const cap = v => v < 0 ? '- $' + money(-v, 'abs') : '$' + money(v, 'abs');
  const line = r => L(T(40, r[0]), T(95, r[1]), T(150, r[2]), R(530, cap(r[3])));
  const iso = d => { const [m, dd] = d.split(' '); return (m === 'Oct' ? '2026-10-' : '2026-11-') + dd.padStart(2, '0'); };
  add2({ id: 'C27', title: 'Capital One-style card: "- $500.00", per-holder totals', kind: 'card', pages: [page([
    L(T(40, 'Example Quicksilver Card')), L(T(40, 'Oct 28, 2026 - Nov 27, 2026  |  30 days in Billing Cycle')),
    L(T(40, 'Previous Balance'), R(300, '$' + money(prev, 'abs'))), L(T(40, 'New Balance'), R(300, '$' + money(nb, 'abs'))), L(T(40, 'Minimum Payment'), R(300, '$25.00')), L(T(40, 'Payment Due Date'), R(300, 'Dec 22, 2026')), null,
    L(T(40, 'Trans Date'), T(95, 'Post Date'), T(150, 'Description'), R(530, 'Amount')),
    L(T(40, 'JANE DOE #4410: Payments, Credits and Adjustments')), ...pays.map(line),
    L(T(40, 'JANE DOE #4410: Transactions')), ...buys.map(line), L(T(150, 'Total Transactions for This Period'), R(530, '$' + money(buys.reduce((s, r) => s + r[3], 0), 'abs'))),
  ])], expect: [...pays, ...buys].map(r => ({ date: iso(r[0]), amt: r[3] })) });
}
// ---------------------------------------------------------------- C28 Amex-style: foreign spend lines, per-member "Card Ending" header, Total lines
{
  const pays = [['11/02/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1980.40]];
  const buys = [['10/30/26', 'UBER EATS SAN FRANCISCO CA', 42.18, null], ['11/06/26', 'HOTEL LE MARAIS PARIS', 318.65, 'Foreign Spend Amount: 291.75 Euros Commission Amount: 0.00 Currency Exchange Rate: 1.0922'], ['11/13/26', 'DELTA AIR LINES ATLANTA', 455.20, null], ['11/20/26', 'WHOLEFDS SFO 10255', 77.03, null]];
  const fees = [['11/27/26', 'Annual Membership Fee', 95.00]];
  const prev = 1980.40, nb = Math.round((prev + pays[0][2] + buys.reduce((s, r) => s + r[2], 0) + 95) * 100) / 100;
  const line = r => L(T(40, r[0]), T(110, r[1]), R(540, money(r[2], 'neg', '$')));
  add2({ id: 'C28', title: 'Amex-style card: foreign spend lines, fees section', kind: 'card', pages: [page([
    L(T(40, 'Example Gold Card')), L(T(40, 'Closing Date 11/27/26')), L(T(40, 'New Balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum Payment Due'), R(300, '$40.00')), L(T(40, 'Payment Due Date'), R(300, '12/22/26')),
    L(T(40, 'Previous Balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'Payments/Credits'), R(300, '-$1,980.40')), L(T(40, 'New Charges'), R(300, '+$893.06')), L(T(40, 'Fees'), R(300, '+$95.00')), null,
    L(T(40, 'Payments and Credits')), L(T(40, 'Date'), T(110, 'Description'), R(540, 'Amount')), ...pays.map(line), L(T(110, 'Total Payments and Credits'), R(540, '-$1,980.40')), null,
    L(T(40, 'New Charges')), L(T(40, 'JANE DOE'), T(110, 'Card Ending 1-23456')), L(T(40, 'Date'), T(110, 'Description'), R(540, 'Amount')),
    ...buys.flatMap(r => r[3] ? [line(r), L(T(110, r[3]))] : [line(r)]), L(T(110, 'Total New Charges'), R(540, '$893.06')), null,
    L(T(40, 'Fees')), L(T(40, 'Date'), T(110, 'Description'), R(540, 'Amount')), ...fees.map(line), L(T(110, 'Total Fees for this Period'), R(540, '$95.00')),
  ])], expect: [...pays, ...buys, ...fees].map(r => ({ date: '20' + r[0].slice(6) + '-' + r[0].slice(0, 5).replace('/', '-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C29 Indian credit card: Dr / Cr marks, lakh grouping, ₹
{
  const rows = [['03/11/2026', 'SWIGGY BANGALORE', 640.00], ['05/11/2026', 'PAYMENT RECEIVED - THANK YOU', -25000.00], ['09/11/2026', 'AMAZON PAY INDIA', 3499.00], ['15/11/2026', 'IRCTC E-TICKETING', 2310.55], ['21/11/2026', 'REFUND - MYNTRA DESIGNS', -1299.00]];
  const prev = 25000.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
  add2({ id: 'C29', title: 'Indian credit card: Dr/Cr marks, lakh grouping', kind: 'card', printedChargesNegative: true, pages: [page([
    L(T(40, 'EXAMPLE BANK REGALIA CREDIT CARD STATEMENT')), L(T(40, 'Statement Period : 22/10/2026 To 21/11/2026')),
    L(T(40, 'Previous Balance'), R(320, lakh(prev) + ' Dr')), L(T(40, 'Total Dues'), R(320, lakh(nb) + ' Dr')), L(T(40, 'Minimum Amount Due'), R(320, '2,330.00')), L(T(40, 'Payment Due Date'), R(320, '11/12/2026')), L(T(40, 'Credit Limit'), R(320, '3,00,000.00')), null,
    L(T(40, 'Date'), T(120, 'Transaction Description'), R(520, 'Amount (in Rs.)')),
    ...rows.map(r => L(T(40, r[0]), T(120, r[1]), R(520, lakh(r[2]) + (r[2] < 0 ? ' Cr' : ' Dr')))),
  ])], expect: rows.map(r => ({ date: r[0].split('/').reverse().join('-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C30 UK card with separate Debit / Credit columns, no balance
{
  const rows = [['14 Oct', '2026-10-14', 'WAITROSE 412', 61.20], ['19 Oct', '2026-10-19', 'DIRECT DEBIT PAYMENT - THANK YOU', -480.00], ['25 Oct', '2026-10-25', 'EASYJET', 142.98], ['02 Nov', '2026-11-02', 'ASOS.COM REFUND', -35.00], ['08 Nov', '2026-11-08', 'SHELL 0921', 58.40]];
  const prev = 480.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  add2({ id: 'C30', title: 'UK card with Debit/Credit columns, no balance', kind: 'card', pages: [page([
    L(T(40, 'Example Platinum Credit Card')), L(T(40, 'Statement date 12 November 2026')), L(T(40, 'Period 13 October 2026 to 12 November 2026')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '£'))), L(T(40, 'New balance'), R(300, money(nb, 'abs', '£'))), L(T(40, 'Minimum payment'), R(300, '£25.00')), L(T(40, 'Credit limit'), R(300, '£4,500.00')), null,
    L(T(40, 'Date'), T(100, 'Description'), R(450, 'Debit'), R(530, 'Credit')),
    ...rows.map(r => L(T(40, r[0]), T(100, r[2]), r[3] > 0 ? R(450, money(r[3], 'abs')) : R(530, money(-r[3], 'abs')))),
  ])], expect: rows.map(r => ({ date: r[1], amt: r[3] })) });
}
// ---------------------------------------------------------------- C31 Indian bank printing 0.00 in the unused column, balance with Cr
{
  const open = 48210.00;
  const rows = [['01-11-2026', 'BIL/ONL/000123/ELECTRICITY', -1840.00], ['04-11-2026', 'NEFT-ACME SOFTWARE-SALARY NOV', 92000.00], ['12-11-2026', 'UPI/630912345678/RAJESH K', -2500.00], ['25-11-2026', 'ATM/CASH WDL/MUMBAI', -10000.00]];
  const bal = running(open, rows.map(r => r[2]));
  add2({ id: 'C31', title: 'Indian bank printing 0.00 in the unused column, Cr balances', kind: 'bank', pages: [page([
    L(T(40, 'EXAMPLE BANK')), L(T(40, 'Savings Account Statement')), L(T(40, 'IFSC Code: EXMP0000123')), L(T(40, 'Statement period: 01-11-2026 to 30-11-2026')), null,
    L(T(40, 'Date'), T(110, 'Particulars'), R(400, 'Withdrawals'), R(470, 'Deposits'), R(560, 'Balance')),
    L(T(40, '01-11-2026'), T(110, 'B/F'), R(560, money(open, 'abs') + ' Cr')),
    ...rows.map((r, i) => L(T(40, r[0]), T(110, r[1]), R(400, r[2] < 0 ? money(-r[2], 'abs') : '0.00'), R(470, r[2] > 0 ? money(r[2], 'abs') : '0.00'), R(560, money(bal[i], 'abs') + ' Cr'))),
  ])], expect: rows.map(r => ({ date: r[0].split('-').reverse().join('-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C32 Combined statement where savings rows mirror checking transfers (dedupe risk)
{
  const o1 = 2000.00, r1 = [['11/03', 'PAYROLL ACME', 1500.00], ['11/10', 'ONLINE TRANSFER TO SAV 0002', -300.00], ['11/24', 'ONLINE TRANSFER TO SAV 0002', -200.00]];
  const o2 = 900.00, r2 = [['11/10', 'ONLINE TRANSFER FROM CHK 0001', 300.00], ['11/24', 'ONLINE TRANSFER FROM CHK 0001', 200.00]];
  const b1 = running(o1, r1.map(r => r[2])), c2 = o2 + 500;
  add2({ id: 'C32', title: 'Combined statement: savings rows mirror checking transfers', kind: 'bank', pages: [page([
    L(T(40, 'Example Bank')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')), null,
    L(T(40, 'Checking 0001')), L(T(40, 'Beginning balance'), R(300, money(o1, 'abs', '$'))), L(T(40, 'Ending balance'), R(300, money(b1[2], 'abs', '$'))),
    L(T(40, 'Date'), T(90, 'Description'), R(420, 'Amount'), R(520, 'Balance')), ...r1.map((r, i) => L(T(40, r[0]), T(90, r[1]), R(420, money(r[2], 'neg')), R(520, money(b1[i], 'neg')))), null,
    L(T(40, 'Savings 0002')), L(T(40, 'Beginning balance'), R(300, money(o2, 'abs', '$'))), L(T(40, 'Ending balance'), R(300, money(c2, 'abs', '$'))),
    L(T(40, 'Date'), T(90, 'Description'), R(420, 'Amount')), ...r2.map(r => L(T(40, r[0]), T(90, r[1]), R(420, money(r[2], 'neg')))),
  ])], expect: [...r1, ...r2].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C33 Pending section whose note says "not included in your balance"
{
  const rows = [['11/03', 'TST* CORNER CAFE', 14.50], ['11/09', 'PAYMENT - THANK YOU', -300.00], ['11/15', 'LYFT *RIDE', 22.80]];
  const pend = [['11/26', 'SAFEWAY #3321', 54.00]];
  const prev = 300.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const line = r => L(T(40, r[0]), T(100, r[1]), R(480, money(r[2], 'neg')));
  add2({ id: 'C33', title: 'Card: pending section with "not included in your balance" note', kind: 'card', pages: [page([
    L(T(40, 'Example Visa Card')), L(T(40, 'Statement period 10/27/2026 - 11/25/2026')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'New balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum payment due'), R(300, '$25.00')), L(T(40, 'Payment due date'), R(300, '12/20/2026')), null,
    L(T(40, 'Posted transactions')), L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...rows.map(line), null,
    L(T(40, 'Pending transactions')), L(T(40, 'Not included in your balance')), L(T(40, 'Date'), T(100, 'Description'), R(480, 'Amount')), ...pend.map(line),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C34 Wells Fargo-style: Check number, Deposits before Withdrawals, ending daily balance, wraps
{
  const open = 1288.40;
  const rows = [['11/3', '', 'Purchase authorized on 11/01 Costco Whse #0112', 'Issaquah WA S586306123456789 Card 4410', -212.37], ['11/3', '', 'Online Transfer From Way2Save xxxxxx1234 Ref', '#Ib0Kz3Wqf2', 400.00],
    ['11/7', '', 'Acme Corp Payroll 261107 xxxxx1234 Jane Doe', '', 1630.25], ['11/12', '1188', 'Check', '', -250.00], ['11/12', '', 'Purchase authorized on 11/11 Chevron 0204123', 'Seattle WA P00000000123456789 Card 4410', -48.11], ['11/28', '', 'Monthly Service Fee', '', -10.00]];
  let b = open; const out = [];
  rows.forEach((r, i) => { b = Math.round((b + r[4]) * 100) / 100; const endOfDay = i === rows.length - 1 || rows[i + 1][0] !== r[0];
    out.push(L(T(40, r[0]), T(80, r[1]), T(120, r[2]), r[4] > 0 ? R(420, money(r[4], 'abs')) : R(490, money(-r[4], 'abs')), endOfDay ? R(570, money(b, 'neg')) : T(0, '')));
    if (r[3]) out.push(L(T(120, r[3]))); });
  add2({ id: 'C34', title: 'Wells Fargo-style: check no., deposits first, daily balance, wraps', kind: 'bank', pages: [page([
    L(T(40, 'Everyday Checking')), L(T(40, 'November 30, 2026  Page 1 of 2')), L(T(40, 'Beginning balance on 11/1'), R(420, money(open, 'abs', '$'))), L(T(40, 'Ending balance on 11/30'), R(420, money(b, 'abs', '$'))), null,
    L(T(40, 'Transaction history')), null,
    L(T(80, 'Check'), R(420, 'Deposits/'), R(490, 'Withdrawals/'), R(570, 'Ending daily')),
    L(T(40, 'Date'), T(80, 'Number'), T(120, 'Description'), R(420, 'Credits'), R(490, 'Debits'), R(570, 'balance')),
    ...out,
  ])], expect: rows.map(r => ({ date: '2026-11-' + r[0].split('/')[1].padStart(2, '0'), amt: r[4] })) });
}
// ---------------------------------------------------------------- C35 Line of credit printing balance owed as negative and draws as negative amounts
{
  const prev = -5200.00;
  const rows = [['11/04', 'LOC ADVANCE TO CHECKING', -1500.00], ['11/15', 'PAYMENT RECEIVED', 800.00], ['11/30', 'INTEREST CHARGED', -41.17]];
  const bal = running(prev, rows.map(r => r[2]));
  add2({ id: 'C35', title: 'Personal line of credit, owed balance printed negative', kind: 'loan', pages: [page([
    L(T(40, 'Example Personal Line of Credit')), L(T(40, 'Statement period 11/01/2026 - 11/30/2026')), L(T(40, 'Credit limit'), R(300, '$10,000.00')),
    L(T(40, 'Previous balance'), R(300, money(prev, 'neg', '$'))), L(T(40, 'New balance'), R(300, money(bal[2], 'neg', '$'))), null,
    L(T(40, 'Date'), T(90, 'Description'), R(420, 'Amount'), R(520, 'Balance')), ...rows.map((r, i) => L(T(40, r[0]), T(90, r[1]), R(420, money(r[2], 'neg')), R(520, money(bal[i], 'neg')))),
  ])], expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amt: r[2] })) });
}
// ---------------------------------------------------------------- C36 Australian card: "Opening balance" / "Closing balance", credits "-", interest-free days table
{
  const rows = [['02 Nov', '2026-11-02', 'BUNNINGS 662000 ALEXANDRIA', 214.60], ['08 Nov', '2026-11-08', 'PAYMENT - THANKYOU', -1000.00], ['13 Nov', '2026-11-13', 'QANTAS AIRWAYS SYDNEY', 389.00], ['21 Nov', '2026-11-21', 'CASHBACK OFFER CREDIT', -20.00]];
  const prev = 1000.00, nb = Math.round((prev + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  add2({ id: 'C36', title: 'AU card: PAYMENT - THANKYOU, cashback credit', kind: 'card', pages: [page([
    L(T(40, 'Example Rewards Mastercard')), L(T(40, 'Statement Period 01/11/2026 - 30/11/2026')),
    L(T(40, 'Opening balance'), R(300, money(prev, 'abs', '$'))), L(T(40, 'Closing balance'), R(300, money(nb, 'abs', '$'))), L(T(40, 'Minimum payment due'), R(300, '$31.00')), L(T(40, 'Due date'), R(300, '25/12/2026')), null,
    L(T(40, 'Date'), T(100, 'Transaction details'), R(480, 'Amount')), ...rows.map(r => L(T(40, r[0]), T(100, r[2]), R(480, money(r[3], 'neg')))),
  ])], expect: rows.map(r => ({ date: r[1], amt: r[3] })) });
}
export { more };
export default [...cases, ...more];
