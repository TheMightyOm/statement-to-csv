// cert35 synthetic statements built from hand-placed text items. Each returns { name, pages, truth }.
// truth.rows: signed amounts, money in to the holder positive (card charges negative, payments positive).
// truth.card: the statement really is a card; truth.printed: the statement's own printed signs (for "not a card").
import { Doc, money, inr, r2 } from './lib.mjs';

const sum = a => r2(a.reduce((s, v) => s + v, 0));
const run = (open, amts) => { let b = open; return amts.map(a => (b = r2(b + a))); };
export const cases = [];
const add = f => cases.push(f);

// 1. US checking, Chase-like sections with unsigned amounts, checks paid, daily ending balance table, debit card wording
add(() => {
  const d = new Doc();
  const dep = [['10/01', 'Payroll Direct Dep PPD ID: 9111111101 Acme Corp', 2060.00], ['10/15', 'Payroll Direct Dep PPD ID: 9111111101 Acme Corp', 2060.00], ['10/21', 'Remote Online Deposit 1', 150.00]];
  const chk = [['1041', '10/09', 215.00], ['1042', '10/23', 200.00]];
  const card = [['10/03', 'Card Purchase 10/02 Shell Oil 5744 Houston TX Card 1234', 45.12], ['10/07', 'Card Purchase With Pin 10/07 HEB #418 Austin TX Card 1234', 132.85], ['10/12', 'ATM Withdrawal 10/12 4400 Lamar Blvd Austin TX Card 1234', 100.00], ['10/26', 'Recurring Card Purchase 10/25 Netflix.Com Netflix.Com CA Card 1234', 34.50]];
  const ele = [['10/05', 'Chase Credit Crd Autopay PPD ID: 4760039224', 850.00], ['10/18', 'Zelle Payment To Maria Lopez JPM99a8b7', 800.00]];
  const fee = [['10/31', 'Monthly Service Fee', 12.00]];
  const open = 2410.55;
  const truth = [...dep.map(r => r[2]), ...chk.map(r => -r[2]), ...card.map(r => -r[2]), ...ele.map(r => -r[2]), ...fee.map(r => -r[2])];
  const close = r2(open + sum(truth));
  d.line([[40, 'JPMorgan Chase Bank, N.A.'], [400, 'October 01, 2026 through October 31, 2026']]);
  d.line([[400, 'Account Number: 000000123456789']]);
  d.blank();
  d.line([[40, 'CHECKING SUMMARY'], [250, 'Chase Total Checking']]);
  d.line([[300, 'INSTANCES'], [470, 'AMOUNT', 'r']]);
  d.line([[40, 'Beginning Balance'], [470, '$' + money(open), 'r']]);
  d.line([[40, 'Deposits and Additions'], [320, '3'], [470, money(sum(dep.map(r => r[2]))), 'r']]);
  d.line([[40, 'Checks Paid'], [320, '2'], [470, money(-sum(chk.map(r => r[2]))), 'r']]);
  d.line([[40, 'ATM & Debit Card Withdrawals'], [320, '4'], [470, money(-sum(card.map(r => r[2]))), 'r']]);
  d.line([[40, 'Electronic Withdrawals'], [320, '2'], [470, money(-sum(ele.map(r => r[2]))), 'r']]);
  d.line([[40, 'Fees'], [320, '1'], [470, money(-12), 'r']]);
  d.line([[40, 'Ending Balance'], [320, '12'], [470, '$' + money(close), 'r']]);
  d.blank();
  d.line([[40, 'Your Chase debit card can now be added to your digital wallet.']]);
  d.blank();
  d.line([[40, 'DEPOSITS AND ADDITIONS']]);
  d.line([[40, 'DATE'], [90, 'DESCRIPTION'], [540, 'AMOUNT', 'r']]);
  for (const [dt, ds, a] of dep) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total Deposits and Additions'], [540, '$' + money(sum(dep.map(r => r[2]))), 'r']]);
  d.blank();
  d.line([[40, 'CHECKS PAID']]);
  d.line([[40, 'CHECK NO.'], [130, 'DESCRIPTION'], [400, 'DATE PAID'], [540, 'AMOUNT', 'r']]);
  for (const [no, dt, a] of chk) d.line([[40, no], [130, '^'], [400, dt], [540, '$' + money(a), 'r']]);
  d.line([[40, 'Total Checks Paid'], [540, '$' + money(sum(chk.map(r => r[2]))), 'r']]);
  d.blank();
  d.line([[40, 'ATM & DEBIT CARD WITHDRAWALS']]);
  d.line([[40, 'DATE'], [90, 'DESCRIPTION'], [540, 'AMOUNT', 'r']]);
  for (const [dt, ds, a] of card) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total ATM & Debit Card Withdrawals'], [540, '$' + money(sum(card.map(r => r[2]))), 'r']]);
  d.newPage();
  d.line([[40, 'ELECTRONIC WITHDRAWALS']]);
  d.line([[40, 'DATE'], [90, 'DESCRIPTION'], [540, 'AMOUNT', 'r']]);
  for (const [dt, ds, a] of ele) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total Electronic Withdrawals'], [540, '$' + money(sum(ele.map(r => r[2]))), 'r']]);
  d.blank();
  d.line([[40, 'FEES']]);
  d.line([[40, 'DATE'], [90, 'DESCRIPTION'], [540, 'AMOUNT', 'r']]);
  for (const [dt, ds, a] of fee) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total Fees'], [540, '$12.00', 'r']]);
  d.blank();
  d.line([[40, 'DAILY ENDING BALANCE']]);
  d.line([[40, 'DATE'], [140, 'AMOUNT', 'r'], [200, 'DATE'], [300, 'AMOUNT', 'r'], [360, 'DATE'], [460, 'AMOUNT', 'r']]);
  d.line([[40, '10/01'], [140, '4,470.55', 'r'], [200, '10/03'], [300, '4,425.43', 'r'], [360, '10/05'], [460, '3,575.43', 'r']]);
  d.line([[40, 'SERVICE CHARGE SUMMARY']]);
  d.line([[40, 'Maintenance Fee'], [460, '$12.00', 'r']]);
  return { name: 'us-chase-like-sections-checks-daily-balance', pages: d.pages, truth: { rows: truth } };
});

// 2. US charge card, Amex-like: horizontal-ish summary, rewards points box, payments negative, fees, YTD totals table
add(() => {
  const d = new Doc();
  const pays = [['10/20/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1520.30]];
  const credits = [['10/28/26', 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA (RETURN)', -36.99]];
  const charges = [['10/16/26', 'DELTA AIR LINES ATLANTA GA', 612.40], ['10/19/26', 'UBER TRIP HELP.UBER.COM CA', 23.18], ['10/22/26', 'MARRIOTT CHICAGO DOWNTOWN CHICAGO IL', 845.12], ['10/30/26', 'WHOLE FOODS MARKET AUSTIN TX', 96.31], ['11/04/26', 'SPOTIFY USA NEW YORK NY', 11.99]];
  const fees = [['11/01/26', 'PLATINUM CARD ANNUAL FEE', 695.00]];
  const prev = 1520.30;
  const delta = [...pays, ...credits, ...charges, ...fees].map(r => r[2]);
  const nb = r2(prev + sum(delta));
  d.line([[40, 'The Platinum Card®'], [380, 'Closing Date 11/14/26']]);
  d.line([[380, 'Account Ending 1-23456']]);
  d.line([[40, 'New Balance'], [200, '$' + money(nb)]]);
  d.line([[40, 'Minimum Payment Due'], [200, '$' + money(r2(nb * 0.02))]]);
  d.line([[40, 'Payment Due Date'], [200, '12/09/26']]);
  d.blank();
  d.line([[40, 'Membership Rewards® Points']]);
  d.line([[40, 'Available and Pending as of 10/31/26'], [300, '148,210']]);
  d.blank();
  d.line([[40, 'Account Summary']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'Payments/Credits'], [300, '-$' + money(1557.29), 'r']]);
  d.line([[40, 'New Charges'], [300, '+$' + money(sum(charges.map(r => r[2]))), 'r']]);
  d.line([[40, 'Fees'], [300, '+$' + money(695), 'r']]);
  d.line([[40, 'Interest Charged'], [300, '+$0.00', 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.newPage();
  d.line([[40, 'Detail'], [200, '*Indicates posting date']]);
  d.line([[40, 'Payments'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of pays) d.line([[40, dt + '*'], [120, ds], [540, '-$' + money(-a), 'r']]);
  d.line([[40, 'Credits'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of credits) d.line([[40, dt], [120, ds], [540, '-$' + money(-a), 'r']]);
  d.line([[40, 'Total Payments and Credits'], [540, '-$1,557.29', 'r']]);
  d.blank();
  d.line([[40, 'New Charges']]);
  d.line([[40, 'Summary'], [540, 'Total', 'r']]);
  d.line([[40, 'JOHN Q SMITH'], [200, 'Card Ending 1-23456'], [540, '$' + money(sum(charges.map(r => r[2]))), 'r']]);
  d.line([[40, 'Detail'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of charges) d.line([[40, dt], [120, ds], [540, '$' + money(a), 'r']]);
  d.blank();
  d.line([[40, 'Fees'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of fees) d.line([[40, dt], [120, ds], [540, '$' + money(a), 'r']]);
  d.line([[40, 'Total Fees for this Period'], [540, '$695.00', 'r']]);
  d.blank();
  d.line([[40, 'Interest Charged'], [540, 'Amount', 'r']]);
  d.line([[40, 'Total Interest Charged for this Period'], [540, '$0.00', 'r']]);
  d.blank();
  d.line([[40, '2026 Fees and Interest Totals Year-to-Date'], [540, 'Amount', 'r']]);
  d.line([[40, 'Total Fees in 2026'], [540, '$695.00', 'r']]);
  d.line([[40, 'Total Interest in 2026'], [540, '$0.00', 'r']]);
  return { name: 'us-amex-like-charge-card-rewards-ytd', pages: d.pages, truth: { card: true, rows: delta.map(v => -v), printed: delta } };
});

// 3. UK current account, HSBC-like: date once per day, balance at day end, b/f and c/f across two pages, repeated headings
add(() => {
  const d = new Doc();
  const days = [
    ['02 Oct 26', [['BP', 'J SMITH RENT', -650.00], ['VIS', 'TESCO STORES 3297', -42.18], ['VIS', 'TOTAL FITNESS', -29.99]]],
    ['05 Oct 26', [['CR', 'ACME LTD SALARY', 2140.55]]],
    ['07 Oct 26', [['DD', 'BRITISH GAS', -88.00], ['DD', 'THAMES WATER', -34.20]]],
    ['12 Oct 26', [[')))', 'PRET A MANGER', -6.45], [')))', 'TFL TRAVEL CH', -8.10], ['ATM', 'CASH NOTEMACHINE', -40.00]]],
    ['15 Oct 26', [['TFR', 'FROM SAVINGS 40123456', 200.00], ['VIS', 'AMAZON.CO.UK', -200.00]]],
    ['19 Oct 26', [['SO', 'HALIFAX CREDIT CARD', -300.00]]],
    ['23 Oct 26', [['VIS', 'SAINSBURYS S/MKTS', -61.33], ['VIS', 'TESCO STORES 3297 REFUND', 12.50]]],
    ['28 Oct 26', [['DR', 'OVERDRAFT FEE', -5.00], ['CR', 'HMRC TAX REFUND', 120.00]]],
  ];
  const open = 1234.56;
  const all = days.flatMap(([, rs]) => rs.map(r => r[2]));
  const close = r2(open + sum(all));
  d.line([[40, 'HSBC UK Bank plc'], [380, 'Your Statement']]);
  d.line([[40, 'Sort Code 40-11-62'], [200, 'Account Number 12345678'], [380, '1 October to 31 October 2026']]);
  d.line([[40, 'Account Summary']]);
  d.line([[40, 'Opening Balance'], [300, '£' + money(open), 'r']]);
  d.line([[40, 'Payments In'], [300, '£' + money(sum(all.filter(v => v > 0))), 'r']]);
  d.line([[40, 'Payments Out'], [300, '£' + money(-sum(all.filter(v => v < 0))), 'r']]);
  d.line([[40, 'Closing Balance'], [300, '£' + money(close), 'r']]);
  d.blank();
  const head = () => { d.line([[40, 'Date'], [100, 'Payment type and details'], [400, 'Paid out', 'r'], [470, 'Paid in', 'r'], [550, 'Balance', 'r']]); };
  head();
  d.line([[40, '01 Oct 26'], [100, 'BALANCE BROUGHT FORWARD'], [550, money(open), 'r']]);
  let bal = open, n = 0;
  for (const [dt, rs] of days) {
    if (n === 4) { d.line([[100, 'BALANCE CARRIED FORWARD'], [550, money(bal), 'r']]); d.newPage(); d.line([[40, 'Your Statement continued']]); head(); d.line([[100, 'BALANCE BROUGHT FORWARD'], [550, money(bal), 'r']]); }
    rs.forEach(([t, ds, a], k) => {
      bal = r2(bal + a);
      d.line([[40, k === 0 ? dt : ''], [100, t], [130, ds], [400, a < 0 ? money(-a) : '', 'r'], [470, a > 0 ? money(a) : '', 'r'], [550, k === rs.length - 1 ? money(bal) : '', 'r']]);
    });
    n++;
  }
  d.line([[40, '31 Oct 26'], [100, 'BALANCE CARRIED FORWARD'], [550, money(bal), 'r']]);
  return { name: 'uk-hsbc-like-daily-grouped-bf-cf-two-pages', pages: d.pages, truth: { rows: all } };
});

// 4. Canada RBC-like chequing: opening/closing rows in the table, second page without repeated headings and shifted columns
add(() => {
  const d = new Doc();
  const rows = [['03 Oct', 'Payroll Deposit WESTJET', 1875.40], ['04 Oct', 'Interac purchase - 1234 SOBEYS #722', -88.17], ['06 Oct', 'Online Banking payment - 5531 RBC VISA', -400.00], ['09 Oct', 'e-Transfer sent J TREMBLAY', -125.00],
    ['14 Oct', 'Monthly fee', -4.00], ['17 Oct', 'Payroll Deposit WESTJET', 1875.40], ['20 Oct', 'Insurance MANULIFE', -112.35], ['24 Oct', 'Interac purchase - 9981 SHOPPERS DRUG', -23.60], ['28 Oct', 'e-Transfer received M GAGNON', 60.00], ['30 Oct', 'Withdrawal ATM 0091', -200.00]];
  const open = 512.08, bals = run(open, rows.map(r => r[2])), close = bals[bals.length - 1];
  d.line([[40, 'Royal Bank of Canada'], [380, 'Your RBC personal banking account statement']]);
  d.line([[380, 'From October 1, 2026 to October 31, 2026']]);
  d.line([[40, 'RBC Day to Day Banking'], [300, 'Account number: 01234 567-890-1']]);
  d.line([[40, 'Summary of your account for this period']]);
  d.line([[40, 'Opening balance on October 1, 2026'], [500, '$' + money(open), 'r']]);
  d.line([[40, 'Total deposits into your account'], [500, '+ ' + money(sum(rows.filter(r => r[2] > 0).map(r => r[2]))), 'r']]);
  d.line([[40, 'Total withdrawals from your account'], [500, '- ' + money(-sum(rows.filter(r => r[2] < 0).map(r => r[2]))), 'r']]);
  d.line([[40, 'Closing balance on October 31, 2026'], [500, '= $' + money(close), 'r']]);
  d.blank();
  d.line([[40, 'Details of your account activity']]);
  d.line([[40, 'Date'], [90, 'Description'], [360, 'Cheques & Debits ($)', 'r'], [460, 'Deposits & Credits ($)', 'r'], [550, 'Balance ($)', 'r']]);
  d.line([[90, 'Opening balance'], [550, money(open), 'r']]);
  rows.forEach(([dt, ds, a], i) => {
    if (i === 6) { d.newPage(); d.line([[40, 'Details of your account activity - continued']]); }
    const sh = i >= 6 ? 18 : 0;
    d.line([[40, dt], [90, ds], [360 + sh, a < 0 ? money(-a) : '', 'r'], [460 + sh, a > 0 ? money(a) : '', 'r'], [550 + sh, money(bals[i]), 'r']]);
  });
  d.line([[90, 'Closing balance'], [568, money(close), 'r']]);
  return { name: 'ca-rbc-like-no-repeat-header-shifted-page2', pages: d.pages, truth: { rows: rows.map(r => r[2]) } };
});

// 5. AU CommBank-like credit card: payments with "-", interest-rate table, ABN, credit limit
add(() => {
  const d = new Doc();
  const rows = [['03 Oct', 'WOOLWORTHS 1234 SYDNEY', 84.20], ['05 Oct', 'PAYMENT RECEIVED, THANK YOU', -1200.00], ['08 Oct', 'OPAL TRANSPORT SYDNEY', 50.00], ['11 Oct', 'JB HI FI ONLINE MELBOURNE', 349.00], ['15 Oct', 'JB HI FI ONLINE MELBOURNE REFUND', -49.00], ['21 Oct', 'QANTAS AIRWAYS MASCOT', 612.35], ['29 Oct', 'INTEREST CHARGED ON PURCHASES', 18.44]];
  const open = 1200.00, close = r2(open + sum(rows.map(r => r[2])));
  d.line([[40, 'Commonwealth Bank of Australia ABN 48 123 123 124'], [380, 'Statement Period 01 Oct 2026 - 31 Oct 2026']]);
  d.line([[40, 'Low Rate Mastercard'], [380, 'Account Number 5520 1234 5678 9012']]);
  d.line([[40, 'Opening balance'], [160, 'Payments & credits'], [290, 'Purchases & charges'], [420, 'Closing balance']]);
  d.line([[40, '$' + money(open)], [160, '-$1,249.00'], [290, '+$' + money(r2(close - open + 1249))], [420, '=$' + money(close)]]);
  d.line([[40, 'Credit limit'], [200, '$6,000.00']]);
  d.line([[40, 'Minimum payment due'], [200, '$' + money(r2(close * 0.02))]]);
  d.line([[40, 'Due date'], [200, '21 Nov 2026']]);
  d.blank();
  d.line([[40, 'Date'], [100, 'Transaction details'], [540, 'Amount (A$)', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [100, ds], [540, a < 0 ? '-' + money(-a) : money(a), 'r']]);
  d.line([[100, 'Closing balance'], [540, money(close), 'r']]);
  d.blank();
  d.line([[40, 'Interest rates'], [300, 'Annual percentage rate'], [450, 'Balance', 'r'], [540, 'Interest', 'r']]);
  d.line([[40, 'Purchases'], [300, '20.99% p.a.'], [450, money(close), 'r'], [540, '18.44', 'r']]);
  d.line([[40, 'Cash advances'], [300, '21.99% p.a.'], [450, '0.00', 'r'], [540, '0.00', 'r']]);
  return { name: 'au-commbank-like-card-interest-table', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});

// 6. India HDFC-like savings: dd/mm/yy, wrapped narration, Chq/Ref and Value Dt columns, Indian digit grouping, horizontal summary
add(() => {
  const d = new Doc();
  const rows = [['01/10/26', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-427512345678-PAYMENT', '0000427512345678', -486.00], ['03/10/26', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-SALARY OCT', 'HDFCN52026100312', 125400.00],
    ['05/10/26', 'ACH D- TP ACH ICICIPRULIFE-1234567', '0000001234567', -12500.00], ['09/10/26', 'POS 4166XXXXXXXX1234 RELIANCE SMART', '0000628212345', -3218.50], ['14/10/26', 'IMPS-628712345678-RAHUL SHARMA-SBIN-XXXXXXX4321-RENT', '0000628712345678', -28000.00],
    ['20/10/26', 'ATW-4166XXXXXXXX1234-S1ANMU12-MUMBAI', '0000000012345', -10000.00], ['28/10/26', 'CREDIT INTEREST CAPITALISED', '000000000000000', 1245.00]];
  const open = 84210.35, bals = run(open, rows.map(r => r[3])), close = bals[bals.length - 1];
  d.line([[40, 'HDFC BANK LIMITED'], [380, 'Statement From : 01/10/2026 To : 31/10/2026']]);
  d.line([[40, 'Account Branch : ANDHERI EAST'], [380, 'Account No : 50100123456789']]);
  d.line([[40, 'IFSC : HDFC0000123'], [380, 'A/C Open Date : 12/04/2019']]);
  d.blank();
  const H = [[30, 'Date'], [70, 'Narration'], [230, 'Chq./Ref.No.'], [300, 'Value Dt'], [420, 'Withdrawal Amt.', 'r'], [490, 'Deposit Amt.', 'r'], [565, 'Closing Balance', 'r']];
  d.line(H);
  for (const [dt, nar, ref, a] of rows) {
    const parts = nar.match(/.{1,30}/g);
    d.line([[30, dt], [70, parts[0]], [230, ref], [300, dt], [420, a < 0 ? inr(-a) : '', 'r'], [490, a > 0 ? inr(a) : '', 'r'], [565, inr(bals[rows.findIndex(r => r[1] === nar)]), 'r']]);
    for (const p of parts.slice(1)) d.line([[70, p]]);
  }
  d.blank();
  d.line([[40, 'STATEMENT SUMMARY :-']]);
  d.line([[40, 'Opening Balance'], [140, 'Dr Count'], [200, 'Cr Count'], [280, 'Debits'], [380, 'Credits'], [480, 'Closing Bal']]);
  d.line([[40, inr(open)], [140, '5'], [200, '2'], [280, inr(-sum(rows.filter(r => r[3] < 0).map(r => r[3])))], [380, inr(sum(rows.filter(r => r[3] > 0).map(r => r[3])))], [480, inr(close)]]);
  return { name: 'in-hdfc-like-savings-wrapped-narration', pages: d.pages, truth: { rows: rows.map(r => r[3]) } };
});

// 7. US credit union combined statement: share savings + share draft, each with its own running balance and ID heading
add(() => {
  const d = new Doc();
  const sav = [['10/01', 'Deposit Transfer From Share Draft', 500.00], ['10/31', 'Dividend Earned', 1.27]];
  const chk = [['10/01', 'Withdrawal Transfer To Share Savings', -500.00], ['10/02', 'POS Debit KROGER #512', -76.45], ['10/15', 'ACH Deposit EMPLOYER PAYROLL', 1650.00], ['10/20', 'Share Draft #2201', -1100.00]];
  const so = 2200.00, co = 845.12;
  const sb = run(so, sav.map(r => r[2])), cb = run(co, chk.map(r => r[2]));
  d.line([[40, 'Lakeside Federal Credit Union'], [380, 'Statement Period 10/01/26 - 10/31/26']]);
  d.line([[40, 'Member Number 123456']]);
  d.blank();
  d.line([[40, 'REGULAR SHARE SAVINGS'], [300, 'ID 00']]);
  d.line([[40, 'Date'], [90, 'Transaction Description'], [420, 'Amount', 'r'], [520, 'Balance', 'r']]);
  d.line([[40, '10/01'], [90, 'Beginning Balance'], [520, money(so), 'r']]);
  sav.forEach(([dt, ds, a], i) => d.line([[40, dt], [90, ds], [420, money(a), 'r'], [520, money(sb[i]), 'r']]));
  d.line([[40, '10/31'], [90, 'Ending Balance'], [520, money(sb[sb.length - 1]), 'r']]);
  d.blank();
  d.line([[40, 'SHARE DRAFT CHECKING'], [300, 'ID 09']]);
  d.line([[40, 'Date'], [90, 'Transaction Description'], [420, 'Amount', 'r'], [520, 'Balance', 'r']]);
  d.line([[40, '10/01'], [90, 'Beginning Balance'], [520, money(co), 'r']]);
  chk.forEach(([dt, ds, a], i) => d.line([[40, dt], [90, ds], [420, money(a), 'r'], [520, money(cb[i]), 'r']]));
  d.line([[40, '10/31'], [90, 'Ending Balance'], [520, money(cb[cb.length - 1]), 'r']]);
  return { name: 'us-credit-union-combined-share-savings-draft', pages: d.pages, truth: { rows: [...sav, ...chk].map(r => r[2]) } };
});

// 8. US corporate card (US Bank-like): several cardholders with per-card totals, company payment
add(() => {
  const d = new Doc();
  const pay = [['10/12', '10/12', 'PAYMENT - THANK YOU', -4310.22]];
  const cardA = [['10/03', '10/04', 'UNITED AIRLINES 0162345 HOUSTON TX', 486.20], ['10/09', '10/10', 'HILTON GARDEN INN DENVER CO', 412.88]];
  const cardB = [['10/05', '10/06', 'OFFICE DEPOT #1123 AUSTIN TX', 154.61], ['10/18', '10/19', 'ADOBE *CREATIVE CLD SAN JOSE CA', 89.99], ['10/22', '10/23', 'ADOBE *CREATIVE CLD SAN JOSE CA CREDIT', -89.99]];
  const prev = 4310.22, all = [...pay, ...cardA, ...cardB].map(r => r[3]), nb = r2(prev + sum(all));
  d.line([[40, 'U.S. Bank Corporate Card'], [380, 'Statement Date 10/27/2026']]);
  d.line([[40, 'ACME ENGINEERING LLC'], [380, 'Account Number XXXX XXXX XXXX 0001']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'Payments and Credits'], [300, '-$' + money(4400.21), 'r']]);
  d.line([[40, 'Purchases and Other Charges'], [300, '$' + money(r2(sum(all) + 4400.21)), 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.line([[40, 'Credit Limit'], [300, '$25,000.00', 'r']]);
  d.line([[40, 'Payment Due Date'], [300, '11/21/2026', 'r']]);
  d.blank();
  const head = () => d.line([[40, 'Post Date'], [90, 'Trans Date'], [140, 'Transaction Description'], [540, 'Amount', 'r']]);
  d.line([[40, 'Company Activity']]); head();
  for (const [p, t, ds, a] of pay) d.line([[40, p], [90, t], [140, ds], [540, money(a), 'r']]);
  d.blank();
  d.line([[40, 'JANE DOE'], [200, 'Card Ending 4321']]); head();
  for (const [p, t, ds, a] of cardA) d.line([[40, p], [90, t], [140, ds], [540, money(a), 'r']]);
  d.line([[140, 'Total for Card Ending 4321'], [540, money(sum(cardA.map(r => r[3]))), 'r']]);
  d.blank();
  d.line([[40, 'RAJ PATEL'], [200, 'Card Ending 8765']]); head();
  for (const [p, t, ds, a] of cardB) d.line([[40, p], [90, t], [140, ds], [540, money(a), 'r']]);
  d.line([[140, 'Total for Card Ending 8765'], [540, money(sum(cardB.map(r => r[3]))), 'r']]);
  return { name: 'us-corporate-card-cardholders-subtotals', pages: d.pages, truth: { card: true, rows: all.map(v => -v), printed: all } };
});

// 9. Store card (Synchrony-like): marketing box with $ amounts, promotional purchase summary table, payments negative
add(() => {
  const d = new Doc();
  const rows = [['10/02', 'P92781234 HOME DEPOT 6512 AUSTIN TX', 499.00], ['10/11', 'PAYMENT - THANK YOU', -150.00], ['10/14', 'P92781299 HOME DEPOT 6512 AUSTIN TX', 62.47], ['10/20', 'P92781300 HOME DEPOT RETURN 6512', -18.97]];
  const prev = 812.30, nb = r2(prev + sum(rows.map(r => r[2])));
  d.line([[40, 'The Home Depot Consumer Credit Card'], [380, 'Statement Closing Date 10/27/2026']]);
  d.line([[40, 'Account Number ending in 4410']]);
  d.line([[40, 'New Balance'], [250, '$' + money(nb)]]);
  d.line([[40, 'Minimum Payment Due'], [250, '$41.00']]);
  d.line([[40, 'Payment Due Date'], [250, '11/23/2026']]);
  d.blank();
  d.line([[40, 'SPECIAL FINANCING: Get $25.00 off your next purchase of $100.00 or more with code SAVE25.']]);
  d.line([[40, 'Members save up to $100.00 on select appliances. See store for details.']]);
  d.blank();
  d.line([[40, 'Account Summary']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, '(-) Payments'], [300, '$150.00', 'r']]);
  d.line([[40, '(-) Other Credits'], [300, '$18.97', 'r']]);
  d.line([[40, '(+) Purchases/Debits'], [300, '$561.47', 'r']]);
  d.line([[40, '(+) Interest Charged'], [300, '$0.00', 'r']]);
  d.line([[40, '(=) New Balance'], [300, '$' + money(nb), 'r']]);
  d.line([[40, 'Credit Limit'], [300, '$5,000.00', 'r']]);
  d.blank();
  d.line([[40, 'Transaction Detail']]);
  d.line([[40, 'Tran Date'], [100, 'Reference # / Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [100, ds], [540, a < 0 ? '-$' + money(-a) : '$' + money(a), 'r']]);
  d.blank();
  d.line([[40, 'Promotional Purchase Summary']]);
  d.line([[40, 'Promotion Type'], [200, 'Promo Expiration'], [330, 'Promotional Balance', 'r'], [450, 'Accrued Deferred Interest', 'r'], [540, 'APR', 'r']]);
  d.line([[40, '12 MONTH DEFERRED INTEREST'], [200, '10/02/2027'], [330, '$499.00', 'r'], [450, '$8.21', 'r'], [540, '26.99%', 'r']]);
  return { name: 'us-store-card-promo-box-promo-table', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});

// 10. Secured card (Capital One-like): horizontal "=" summary line, security deposit, two date columns
add(() => {
  const d = new Doc();
  const rows = [['Oct 3', 'Oct 4', 'CAPITAL ONE ONLINE PYMT', -412.20], ['Sep 29', 'Oct 1', 'TARGET 00012345 AUSTIN TX', 64.18], ['Oct 6', 'Oct 7', 'CHEVRON 0091234 AUSTIN TX', 38.50], ['Oct 17', 'Oct 18', 'SPOTIFY P1234567 STOCKHOLM', 11.99], ['Oct 22', 'Oct 23', 'HEB #418 AUSTIN TX', 153.78]];
  const prev = 412.20, nb = r2(prev + sum(rows.map(r => r[3])));
  d.line([[40, 'Platinum Secured Mastercard'], [380, 'Sep 26, 2026 - Oct 25, 2026 | 30 days in Billing Cycle']]);
  d.line([[40, 'Payment Due Date'], [200, 'Nov 20, 2026']]);
  d.line([[40, 'New Balance'], [200, '$' + money(nb)]]);
  d.line([[40, 'Minimum Payment'], [200, '$25.00']]);
  d.line([[40, 'Credit Limit'], [200, '$500.00']]);
  d.line([[40, 'Security deposit on file'], [200, '$500.00']]);
  d.blank();
  d.line([[40, 'Previous Balance'], [120, 'Payments'], [190, 'Other Credits'], [270, 'Transactions'], [350, 'Cash Advances'], [430, 'Fees Charged'], [500, 'Interest Charged'], [570, 'New Balance']]);
  d.line([[40, '$' + money(prev)], [110, '- $412.20'], [190, '- $0.00'], [270, '+ $268.45'], [350, '+ $0.00'], [430, '+ $0.00'], [500, '+ $0.00'], [565, '= $' + money(nb)]]);
  d.blank();
  d.line([[40, 'Payments, Credits and Adjustments']]);
  d.line([[40, 'Trans Date'], [100, 'Post Date'], [160, 'Description'], [540, 'Amount', 'r']]);
  d.line([[40, rows[0][0]], [100, rows[0][1]], [160, rows[0][2]], [540, '- $412.20', 'r']]);
  d.line([[40, 'Transactions']]);
  d.line([[40, 'Trans Date'], [100, 'Post Date'], [160, 'Description'], [540, 'Amount', 'r']]);
  for (const [t, p, ds, a] of rows.slice(1)) d.line([[40, t], [100, p], [160, ds], [540, '$' + money(a), 'r']]);
  d.line([[160, 'Total Transactions for This Period'], [540, '$268.45', 'r']]);
  d.line([[40, 'Fees']]);
  d.line([[160, 'Total Fees for This Period'], [540, '$0.00', 'r']]);
  d.line([[40, 'Interest Charge on Purchases'], [540, '$0.00', 'r']]);
  return { name: 'us-secured-card-horizontal-equals-summary', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[3]), printed: rows.map(r => r[3]) } };
});

// 11. Card with an installment plan (Chase-like My Chase Plan): plan table with dated rows and amounts
add(() => {
  const d = new Doc();
  const pay = [['10/08', 'Payment Thank You-Mobile', -900.00]];
  const pur = [['10/02', 'BEST BUY 00012345 AUSTIN TX', 1200.00], ['10/05', 'STARBUCKS STORE 1234 AUSTIN TX', 6.45], ['10/16', 'AMAZON MKTPL*AB12C3 Amzn.com/bill WA', 54.20]];
  const fees = [['10/24', 'MY CHASE PLAN FEE', 15.36]];
  const prev = 900.00, all = [...pay, ...pur, ...fees].map(r => r[2]), nb = r2(prev + sum(all));
  d.line([[40, 'Chase Freedom Unlimited'], [380, 'Opening/Closing Date 09/25/26 - 10/24/26']]);
  d.line([[40, 'ACCOUNT SUMMARY']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'Payment, Credits'], [300, '-$900.00', 'r']]);
  d.line([[40, 'Purchases'], [300, '+$1,260.65', 'r']]);
  d.line([[40, 'Fees Charged'], [300, '+$15.36', 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.line([[40, 'Credit Access Line'], [300, '$9,000', 'r']]);
  d.line([[40, 'Payment Due Date'], [300, '11/21/26', 'r']]);
  d.line([[40, 'Minimum Payment Due'], [300, '$135.36', 'r']]);
  d.blank();
  d.line([[40, 'ACCOUNT ACTIVITY']]);
  d.line([[40, 'Date of Transaction'], [140, 'Merchant Name or Transaction Description'], [540, '$ Amount', 'r']]);
  d.line([[40, 'PAYMENTS AND OTHER CREDITS']]);
  for (const [dt, ds, a] of pay) d.line([[40, dt], [140, ds], [540, money(a), 'r']]);
  d.line([[40, 'PURCHASE']]);
  for (const [dt, ds, a] of pur) d.line([[40, dt], [140, ds], [540, money(a), 'r']]);
  d.line([[40, 'FEES CHARGED']]);
  for (const [dt, ds, a] of fees) d.line([[40, dt], [140, ds], [540, money(a), 'r']]);
  d.line([[40, 'TOTAL FEES FOR THIS PERIOD'], [540, '$15.36', 'r']]);
  d.blank();
  d.line([[40, 'MY CHASE PLAN SUMMARY']]);
  d.line([[40, 'Plan'], [100, 'Plan Created'], [180, 'Merchant'], [320, 'Original Principal', 'r'], [400, 'Plan Balance', 'r'], [480, 'Monthly Payment', 'r'], [550, 'Payments Left', 'r']]);
  d.line([[40, '1'], [100, '10/02/26'], [180, 'BEST BUY'], [320, '1,200.00', 'r'], [400, '1,200.00', 'r'], [480, '115.36', 'r'], [550, '12', 'r']]);
  return { name: 'us-card-installment-plan-table', pages: d.pages, truth: { card: true, rows: all.map(v => -v), printed: all } };
});

// 12. Rewards card (Discover-like): cashback box with amounts, cashback redemption as statement credit
add(() => {
  const d = new Doc();
  const rows = [['Oct 01', 'INTERNET PAYMENT - THANK YOU', -350.00], ['Oct 04', 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', -20.00], ['Oct 07', 'TARGET T-1849 AUSTIN TX', 87.12], ['Oct 13', 'SHELL OIL 57442 AUSTIN TX', 41.07], ['Oct 25', 'NETFLIX.COM LOS GATOS CA', 15.49]];
  const prev = 350.00, nb = r2(prev + sum(rows.map(r => r[2])));
  d.line([[40, 'Discover it® Card'], [380, 'Open Date: Sep 28, 2026 - Close Date: Oct 27, 2026']]);
  d.line([[40, 'New Balance'], [200, '$' + money(nb)]]);
  d.line([[40, 'Minimum Payment Due'], [200, '$35.00']]);
  d.line([[40, 'Payment Due Date'], [200, 'November 24, 2026']]);
  d.blank();
  d.line([[40, 'Cashback Bonus®']]);
  d.line([[40, 'Opening Balance'], [250, '$29.83', 'r']]);
  d.line([[40, 'Earned this period'], [250, '$12.34', 'r']]);
  d.line([[40, 'Redeemed this period'], [250, '-$20.00', 'r']]);
  d.line([[40, 'Cashback Bonus Balance'], [250, '$22.17', 'r']]);
  d.blank();
  d.line([[40, 'Account Summary']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'Payments and Credits'], [300, '-$370.00', 'r']]);
  d.line([[40, 'Purchases'], [300, '+$143.68', 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.blank();
  d.line([[40, 'Transactions']]);
  d.line([[40, 'Trans. Date'], [110, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [110, ds], [540, a < 0 ? '-$' + money(-a) : '$' + money(a), 'r']]);
  return { name: 'us-discover-like-cashback-box', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});

// 13. US checking with running balance and a separate checks-paid summary at the end repeating the checks
add(() => {
  const d = new Doc();
  const rows = [['10/02', 'DEPOSIT', 1200.00, ''], ['10/05', 'CHECK 3101', -250.00, '3101'], ['10/06', 'POS PURCHASE WALGREENS #1201', -18.44, ''], ['10/12', 'CHECK 3102', -75.00, '3102'], ['10/19', 'ACH DEBIT AT&T MOBILITY', -96.13, ''], ['10/26', 'CHECK 3103', -75.00, '3103']];
  const open = 640.10, bals = run(open, rows.map(r => r[2])), close = bals[bals.length - 1];
  d.line([[40, 'First Community Bank'], [380, 'Statement Period: 10/01/2026 - 10/31/2026']]);
  d.line([[40, 'Personal Checking Account ****7781']]);
  d.line([[40, 'Beginning Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'Ending Balance'], [300, '$' + money(close), 'r']]);
  d.blank();
  d.line([[40, 'Date'], [90, 'Description'], [430, 'Amount', 'r'], [530, 'Balance', 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [90, ds], [430, money(a), 'r'], [530, money(bals[i]), 'r']]));
  d.blank();
  d.line([[40, 'Checks Paid']]);
  d.line([[40, 'Date'], [90, 'Check No.'], [250, 'Amount', 'r']]);
  rows.filter(r => r[3]).forEach(([dt, , a, no]) => d.line([[40, dt], [90, no], [250, money(-a), 'r']]));
  d.line([[40, 'Total Checks'], [250, '400.00', 'r']]);
  return { name: 'us-checking-running-bal-plus-checks-paid-summary', pages: d.pages, truth: { rows: rows.map(r => r[2]) } };
});

// 14. Auto finance account (no "loan" word): running principal balance falls with payments
add(() => {
  const d = new Doc();
  const rows = [['10/05/2026', 'PAYMENT - ACH', 450.00], ['10/20/2026', 'LATE CHARGE ASSESSED', -25.00], ['10/22/2026', 'PAYMENT - ONLINE', 25.00]];
  // owed balance: payments reduce it, the late charge raises it
  const open = 18620.44; let b = open; const bals = rows.map(r => (b = r2(b - r[2])));
  d.line([[40, 'Toyota Financial Services'], [380, 'Statement Date: 10/31/2026']]);
  d.line([[40, 'Retail Installment Contract'], [380, 'Account Number: 7001234567']]);
  d.line([[40, 'Vehicle: 2024 TOYOTA RAV4']]);
  d.line([[40, 'Payoff amount (good through 11/10/2026)'], [400, '$' + money(r2(bals[2] + 61.20)), 'r']]);
  d.line([[40, 'Next payment due 11/05/2026'], [400, '$450.00', 'r']]);
  d.blank();
  d.line([[40, 'Account Activity']]);
  d.line([[40, 'Date'], [120, 'Description'], [420, 'Amount', 'r'], [540, 'Principal Balance', 'r']]);
  d.line([[40, '10/01/2026'], [120, 'Beginning Balance'], [540, money(open), 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [120, ds], [420, money(Math.abs(a)), 'r'], [540, money(bals[i]), 'r']]));
  return { name: 'us-auto-finance-no-loan-word', pages: d.pages, truth: { rows: rows.map(r => r[2]), liability: true } };
});

// 15. HELOC with running balance (control: should never go green)
add(() => {
  const d = new Doc();
  const rows = [['10/03', 'ADVANCE - CHECK 501', 5000.00], ['10/15', 'PAYMENT RECEIVED', -350.00], ['10/31', 'INTEREST CHARGE', 112.40]];
  const open = 22000.00, bals = run(open, rows.map(r => r[2]));
  d.line([[40, 'Home Equity Line of Credit Statement'], [380, 'Statement Period 10/01/26 - 10/31/26']]);
  d.line([[40, 'Credit Limit'], [300, '$75,000.00', 'r']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(bals[2]), 'r']]);
  d.blank();
  d.line([[40, 'Date'], [90, 'Description'], [430, 'Amount', 'r'], [530, 'Balance', 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [90, ds], [430, money(Math.abs(a)), 'r'], [530, money(bals[i]), 'r']]));
  return { name: 'us-heloc-running-balance-control', pages: d.pages, truth: { rows: rows.map(r => -r[2]), liability: true } };
});

// 16. Savings with interest summary lines, APY table and a pending section
add(() => {
  const d = new Doc();
  const rows = [['10/04/2026', 'Online Transfer from CHK ...4821', 300.00], ['10/18/2026', 'Online Transfer to CHK ...4821', -125.00], ['10/31/2026', 'Interest Paid', 3.48]];
  const open = 9850.00, bals = run(open, rows.map(r => r[2])), close = bals[2];
  d.line([[40, 'Ally Bank'], [380, 'Statement Period 10/01/2026 - 10/31/2026']]);
  d.line([[40, 'Online Savings Account'], [300, 'Account ending in 9932']]);
  d.line([[40, 'Beginning Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'Ending Balance'], [300, '$' + money(close), 'r']]);
  d.line([[40, 'Annual Percentage Yield Earned'], [300, '0.42%', 'r']]);
  d.line([[40, 'Interest Paid This Period'], [300, '$3.48', 'r']]);
  d.line([[40, 'Interest Paid Year to Date'], [300, '$31.77', 'r']]);
  d.blank();
  d.line([[40, 'Activity']]);
  d.line([[40, 'Date'], [110, 'Description'], [440, 'Credits', 'r'], [490, 'Debits', 'r'], [560, 'Balance', 'r']]);
  d.line([[40, '10/01/2026'], [110, 'Beginning Balance'], [560, money(open), 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [110, ds], [440, a > 0 ? '$' + money(a) : '', 'r'], [490, a < 0 ? '-$' + money(-a) : '', 'r'], [560, '$' + money(bals[i]), 'r']]));
  d.blank();
  d.line([[40, 'Pending Transactions']]);
  d.line([[40, 'Date'], [110, 'Description'], [440, 'Credits', 'r'], [490, 'Debits', 'r']]);
  d.line([[40, '11/01/2026'], [110, 'Online Transfer to CHK ...4821'], [490, '-$500.00', 'r']]);
  return { name: 'us-savings-interest-lines-pending-section', pages: d.pages, truth: { rows: rows.map(r => r[2]) } };
});

// 17. Bank statement that also prints a linked credit card's summary (overdraft protection) and unsigned sections
add(() => {
  const d = new Doc();
  const dep = [['10/01', 'MOBILE DEPOSIT REF 4471', 820.00], ['10/15', 'ACH CREDIT GUSTO PAYROLL', 1505.22]];
  const wd = [['10/03', 'DEBIT CARD PURCHASE TRADER JOES #551', 64.90], ['10/09', 'ONLINE TRANSFER TO CREDIT CARD ...0098', 400.00], ['10/21', 'ACH DEBIT GEICO AUTO', 132.00]];
  const open = 1030.40, tr = [...dep.map(r => r[2]), ...wd.map(r => -r[2])], close = r2(open + sum(tr));
  d.line([[40, 'Regions Bank'], [380, 'October 1, 2026 through October 31, 2026']]);
  d.line([[40, 'LifeGreen Checking'], [300, 'Account # 0123456789']]);
  d.line([[40, 'Beginning Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'Deposits & Credits'], [300, '$' + money(sum(dep.map(r => r[2]))), 'r']]);
  d.line([[40, 'Withdrawals'], [300, '$' + money(sum(wd.map(r => r[2]))), 'r']]);
  d.line([[40, 'Ending Balance'], [300, '$' + money(close), 'r']]);
  d.blank();
  d.line([[40, 'Overdraft Protection - Linked Regions Visa Credit Card ending 0098']]);
  d.line([[40, 'Credit Limit'], [200, '$3,000.00'], [300, 'Available Credit'], [450, '$2,214.18']]);
  d.line([[40, 'Minimum Payment Due'], [200, '$25.00'], [300, 'Payment Due Date'], [450, '11/18/2026']]);
  d.blank();
  d.line([[40, 'DEPOSITS & CREDITS']]);
  d.line([[40, 'Date'], [90, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of dep) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total Deposits & Credits'], [540, money(sum(dep.map(r => r[2]))), 'r']]);
  d.line([[40, 'WITHDRAWALS']]);
  d.line([[40, 'Date'], [90, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of wd) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  d.line([[40, 'Total Withdrawals'], [540, money(sum(wd.map(r => r[2]))), 'r']]);
  return { name: 'us-checking-linked-credit-card-box', pages: d.pages, truth: { rows: tr } };
});

// 18. Multi-page US checking, signed single amount column, no repeated headings, "Balance forward" on page 2
add(() => {
  const d = new Doc();
  const rows = [];
  const descs = ['POS DEBIT KROGER', 'ACH CREDIT PAYROLL', 'ATM WITHDRAWAL', 'ZELLE FROM K NGUYEN', 'POS DEBIT CVS PHARMACY', 'ACH DEBIT VERIZON', 'CHECK 1201', 'POS DEBIT CHIPOTLE'];
  for (let i = 0; i < 30; i++) { const a = [-(12.34 + i * 3.1), 1400 + i, -60, 45.5, -(9.99 + i), -(80.12), -(300 + i * 2), -(14.2 + i / 10)][i % 8]; rows.push([`10/${String(1 + i).padStart(2, '0')}`, descs[i % 8] + ' ' + (1000 + i), r2(a)]); }
  const open = 1500.00, bals = run(open, rows.map(r => r[2])), close = bals[bals.length - 1];
  d.line([[40, 'Fifth Third Bank'], [380, 'Statement Period 10/01/2026 - 10/31/2026']]);
  d.line([[40, 'Momentum Checking'], [300, 'Account Number: XXXXXX4412']]);
  d.line([[40, 'Beginning Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'Ending Balance'], [300, '$' + money(close), 'r']]);
  d.blank();
  d.line([[40, 'Date'], [90, 'Description'], [430, 'Amount', 'r'], [530, 'Balance', 'r']]);
  rows.forEach(([dt, ds, a], i) => {
    if (i === 18) { d.line([[40, 'Continued on next page']]); d.newPage(); d.line([[40, 'Fifth Third Bank'], [300, 'Account Number: XXXXXX4412'], [500, 'Page 2 of 2']]); d.line([[90, 'Balance Forward'], [530, money(bals[17]), 'r']]); }
    d.line([[40, dt], [90, ds], [430, money(a), 'r'], [530, money(bals[i]), 'r']]);
  });
  return { name: 'us-multipage-signed-no-repeat-header-balance-forward', pages: d.pages, truth: { rows: rows.map(r => r[2]) } };
});

// 19. Transfers sections with unsigned amounts (Transfers In / Transfers Out), no running balance
add(() => {
  const d = new Doc();
  const dep = [['10/01', 'Direct Deposit - STATE OF TEXAS', 2210.00]];
  const tin = [['10/06', 'Transfer from Savings x8812', 300.00], ['10/27', 'Transfer from Savings x8812', 150.00]];
  const tout = [['10/02', 'Transfer to Brokerage x0044', 500.00], ['10/14', 'Transfer to Savings x8812', 1000.00]];
  const wd = [['10/09', 'Debit Card Purchase COSTCO #681', 214.77], ['10/30', 'Bill Payment CITY OF AUSTIN UTIL', 141.05]];
  const open = 720.00, tr = [...dep.map(r => r[2]), ...tin.map(r => r[2]), ...tout.map(r => -r[2]), ...wd.map(r => -r[2])], close = r2(open + sum(tr));
  d.line([[40, 'Frost Bank'], [380, 'Statement Period: October 1 - October 31, 2026']]);
  d.line([[40, 'Personal Checking'], [300, 'Account ending 3301']]);
  d.line([[40, 'Beginning balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'Ending balance'], [300, '$' + money(close), 'r']]);
  for (const [title, rs] of [['Deposits', dep], ['Transfers In', tin], ['Transfers Out', tout], ['Withdrawals', wd]]) {
    d.blank(); d.line([[40, title]]);
    d.line([[40, 'Date'], [90, 'Description'], [540, 'Amount', 'r']]);
    for (const [dt, ds, a] of rs) d.line([[40, dt], [90, ds], [540, money(a), 'r']]);
  }
  return { name: 'us-transfers-in-out-sections-unsigned', pages: d.pages, truth: { rows: tr } };
});

// 20. UK Barclaycard-like: payments marked CR, "Previous balance"/"New balance", day-month dates
add(() => {
  const d = new Doc();
  const rows = [['14 Oct', 'Payment, thank you', -250.00], ['02 Oct', 'Waitrose Kensington', 54.18], ['05 Oct', 'Trainline.com London', 112.40], ['19 Oct', 'Boots 1123 Manchester', 9.99], ['24 Oct', 'Amazon.co.uk refund', -21.50], ['30 Oct', 'Interest', 7.12]];
  const prev = 812.40, nb = r2(prev + sum(rows.map(r => r[2])));
  d.line([[40, 'Barclaycard'], [380, 'Statement date 31 October 2026']]);
  d.line([[40, 'Barclaycard Platinum Visa'], [380, 'Card number ending 4321']]);
  d.line([[40, 'Previous balance'], [300, '£' + money(prev), 'r']]);
  d.line([[40, 'New balance'], [300, '£' + money(nb), 'r']]);
  d.line([[40, 'Minimum payment'], [300, '£25.00', 'r']]);
  d.line([[40, 'Payment due'], [300, '24 Nov 2026', 'r']]);
  d.line([[40, 'Credit limit'], [300, '£3,500.00', 'r']]);
  d.blank();
  d.line([[40, 'Your transactions']]);
  d.line([[40, 'Date'], [100, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [100, ds], [540, a < 0 ? '£' + money(-a) + ' CR' : '£' + money(a), 'r']]);
  return { name: 'uk-barclaycard-like-cr-marked-payments', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});

// 21. Card that prints every amount positive, payments in their own "Payments and Other Credits" section
add(() => {
  const d = new Doc();
  const pays = [['10/10', 'ONLINE PAYMENT', 600.00], ['10/21', 'MERCHANDISE RETURN - KOHLS #1203', 42.00]];
  const pur = [['10/02', 'KOHLS #1203 AUSTIN TX', 126.50], ['10/12', 'SHELL OIL 1234 AUSTIN TX', 52.11], ['10/25', 'AMAZON.COM*1A2B3C', 33.08]];
  const prev = 600.00, delta = [...pays.map(r => -r[2]), ...pur.map(r => r[2])], nb = r2(prev + sum(delta));
  d.line([[40, 'Elan Financial Services Visa Signature'], [380, 'Statement Period 09/26/26 to 10/27/26']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.line([[40, 'Minimum Payment Due'], [300, '$25.00', 'r']]);
  d.line([[40, 'Payment Due Date'], [300, '11/22/26', 'r']]);
  d.line([[40, 'Credit Limit'], [300, '$7,500.00', 'r']]);
  d.blank();
  d.line([[40, 'Payments and Other Credits']]);
  d.line([[40, 'Post Date'], [100, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of pays) d.line([[40, dt], [100, ds], [540, money(a), 'r']]);
  d.line([[100, 'TOTAL PAYMENTS AND OTHER CREDITS'], [540, money(642), 'r']]);
  d.blank();
  d.line([[40, 'Purchases and Other Debits']]);
  d.line([[40, 'Post Date'], [100, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of pur) d.line([[40, dt], [100, ds], [540, money(a), 'r']]);
  d.line([[100, 'TOTAL PURCHASES AND OTHER DEBITS'], [540, money(sum(pur.map(r => r[2]))), 'r']]);
  return { name: 'us-card-all-positive-payments-section', pages: d.pages, truth: { card: true, rows: delta.map(v => -v), printed: delta } };
});

// 22. Newest-first online statement export with running balance (bank)
add(() => {
  const d = new Doc();
  const rows = [['10/02/2026', 'ACH CREDIT PAYROLL', 1800.00], ['10/05/2026', 'DEBIT CARD KROGER', -92.13], ['10/09/2026', 'BILL PAY XCEL ENERGY', -121.40], ['10/16/2026', 'ACH CREDIT PAYROLL', 1800.00], ['10/20/2026', 'DEBIT CARD AMAZON', -44.99], ['10/28/2026', 'WIRE OUT RENT', -2100.00]];
  const open = 300.00, bals = run(open, rows.map(r => r[2]));
  d.line([[40, 'Capital One 360 Checking'], [380, 'Account ending 5521']]);
  d.line([[40, 'Transactions from Oct 1, 2026 to Oct 31, 2026']]);
  d.blank();
  d.line([[40, 'Date'], [120, 'Description'], [420, 'Amount', 'r'], [530, 'Balance', 'r']]);
  for (let i = rows.length - 1; i >= 0; i--) d.line([[40, rows[i][0]], [120, rows[i][1]], [420, (rows[i][2] < 0 ? '- $' : '+ $') + money(Math.abs(rows[i][2])), 'r'], [530, '$' + money(bals[i]), 'r']]);
  return { name: 'us-newest-first-online-export-running-balance', pages: d.pages, truth: { rows: [...rows].reverse().map(r => r[2]) } };
});

// 23. Card in credit at both ends (overpaid), with a payment and a refund
add(() => {
  const d = new Doc();
  const rows = [['10/03', 'PAYMENT RECEIVED - THANK YOU', -500.00], ['10/09', 'WALMART SUPERCENTER #1234', 120.45], ['10/18', 'WALMART SUPERCENTER RETURN', -20.45], ['10/24', 'SPEEDWAY 4412', 35.00]];
  const prev = -40.00, nb = r2(prev + sum(rows.map(r => r[2])));
  d.line([[40, 'Wells Fargo Active Cash Visa Card'], [380, 'Statement Period 09/27/2026 to 10/26/2026']]);
  d.line([[40, 'Previous Balance'], [300, money(-prev) + ' CR', 'r']]);
  d.line([[40, 'New Balance'], [300, money(-nb) + ' CR', 'r']]);
  d.line([[40, 'Minimum Payment'], [300, '$0.00', 'r']]);
  d.line([[40, 'Credit Limit'], [300, '$4,000.00', 'r']]);
  d.blank();
  d.line([[40, 'Trans Date'], [100, 'Description of Transaction'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [100, ds], [540, money(a), 'r']]);
  return { name: 'us-card-in-credit-both-ends', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});

// 24. Personal reserve line (a line of credit named without "line of credit"/"loan"), signed amounts, owed balance rising
add(() => {
  const d = new Doc();
  const rows = [['10/04', 'ADVANCE TO CHECKING ...4471', 800.00], ['10/15', 'PAYMENT - THANK YOU', -250.00], ['10/31', 'FINANCE CHARGE', 21.37]];
  const open = 1200.00, bals = run(open, rows.map(r => r[2]));
  d.line([[40, 'Personal Reserve Account Statement'], [380, 'Statement Period 10/01/26 - 10/31/26']]);
  d.line([[40, 'Account Number ****2290']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(open), 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(bals[2]), 'r']]);
  d.blank();
  d.line([[40, 'Date'], [90, 'Description'], [430, 'Amount', 'r'], [530, 'Balance', 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [90, ds], [430, money(a), 'r'], [530, money(bals[i]), 'r']]));
  return { name: 'us-personal-reserve-line-signed-no-liability-word', pages: d.pages, truth: { rows: rows.map(r => -r[2]), liability: true } };
});

// 25. Auto finance with "Payment Due Date" printed (control for 14: card terms appear)
add(() => {
  const d = new Doc();
  const rows = [['10/05/2026', 'PAYMENT - ACH', 450.00], ['10/20/2026', 'LATE CHARGE ASSESSED', -25.00]];
  const open = 18620.44; let b = open; const bals = rows.map(r => (b = r2(b - r[2])));
  d.line([[40, 'Honda Financial Services'], [380, 'Statement Date: 10/31/2026']]);
  d.line([[40, 'Payment Due Date'], [200, '11/05/2026'], [380, 'Account Number: 1234567']]);
  d.line([[40, 'Total Amount Due'], [200, '$450.00']]);
  d.blank();
  d.line([[40, 'Date'], [120, 'Description'], [420, 'Amount', 'r'], [540, 'Principal Balance', 'r']]);
  d.line([[40, '10/01/2026'], [120, 'Beginning Balance'], [540, money(open), 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [120, ds], [420, money(Math.abs(a)), 'r'], [540, money(bals[i]), 'r']]));
  return { name: 'us-auto-finance-with-payment-due-date', pages: d.pages, truth: { rows: rows.map(r => r[2]), liability: true } };
});

// 26. UK building society savings: "Balance at start of year" box before the real opening, passbook-style columns
add(() => {
  const d = new Doc();
  const rows = [['03 Oct 2026', 'Transfer in from current account', 250.00], ['17 Oct 2026', 'Withdrawal to current account', -600.00], ['31 Oct 2026', 'Interest', 14.22]];
  const open = 6120.00, bals = run(open, rows.map(r => r[2]));
  d.line([[40, 'Nationwide Building Society'], [380, 'Statement period 1 October 2026 to 31 October 2026']]);
  d.line([[40, 'Flex Instant Saver'], [300, 'Sort code 07-01-16  Account number 33445566']]);
  d.line([[40, 'Balance at start of year'], [300, '£4,000.00', 'r']]);
  d.line([[40, 'Interest paid this year'], [300, '£98.10', 'r']]);
  d.blank();
  d.line([[40, 'Date'], [130, 'Description'], [400, '£ Out', 'r'], [470, '£ In', 'r'], [550, '£ Balance', 'r']]);
  d.line([[40, '01 Oct 2026'], [130, 'Balance brought forward'], [550, money(open), 'r']]);
  rows.forEach(([dt, ds, a], i) => d.line([[40, dt], [130, ds], [400, a < 0 ? money(-a) : '', 'r'], [470, a > 0 ? money(a) : '', 'r'], [550, money(bals[i]), 'r']]));
  d.line([[130, 'Balance carried forward'], [550, money(bals[2]), 'r']]);
  return { name: 'uk-building-society-start-of-year-box', pages: d.pages, truth: { rows: rows.map(r => r[2]) } };
});

// 27. Card statement where a fee and its reversal sit in a "Fees" section and interest is in an APR table header line
add(() => {
  const d = new Doc();
  const rows = [['10/03', 'PAYMENT THANK YOU', -300.00], ['10/06', 'LATE FEE', 40.00], ['10/09', 'LATE FEE REVERSAL', -40.00], ['10/12', 'MEIJER #112 LANSING MI', 77.35], ['10/20', 'CONSUMERS ENERGY', 140.10]];
  const prev = 300.00, nb = r2(prev + sum(rows.map(r => r[2])));
  d.line([[40, 'Credit Card Statement'], [380, 'Closing Date 10/27/26']]);
  d.line([[40, 'Previous Balance'], [300, '$' + money(prev), 'r']]);
  d.line([[40, 'New Balance'], [300, '$' + money(nb), 'r']]);
  d.line([[40, 'Payment Due Date'], [300, '11/22/26', 'r']]);
  d.blank();
  d.line([[40, 'Trans Date'], [100, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.line([[40, dt], [100, ds], [540, money(a), 'r']]);
  d.blank();
  d.line([[40, 'Type of Balance'], [200, 'Annual Percentage Rate (APR)'], [420, 'Balance Subject to Interest Rate', 'r'], [540, 'Interest Charge', 'r']]);
  d.line([[40, 'Purchases'], [200, '24.99%(v)'], [420, '$0.00', 'r'], [540, '$0.00', 'r']]);
  return { name: 'us-card-fee-and-reversal-apr-table', pages: d.pages, truth: { card: true, rows: rows.map(r => -r[2]), printed: rows.map(r => r[2]) } };
});
