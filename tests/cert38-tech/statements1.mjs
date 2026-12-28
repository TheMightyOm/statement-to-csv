// cert38 probe statements, part 1: US/CA bank and card layouts as hand-placed text items.
import { Doc, m, mu, r2, withBalances } from './lib.mjs';
const sum = a => r2(a.reduce((s, x) => s + x, 0));
export const S = [];

// 1. Chase-style checking: unsigned amounts in titled sections, summary box, daily ending balance grid, fee box.
S.push({ name: 'us_checking_sections_daily_grid', build() {
  const dep = [['12/01', 'Payroll Direct Dep Acme Corp PPD ID: 9921', 2150.00], ['12/15', 'Payroll Direct Dep Acme Corp PPD ID: 9921', 2150.00], ['12/18', 'Remote Online Deposit 1', 340.25]];
  const atm = [['12/02', 'Card Purchase 12/01 Whole Foods #102 Austin TX Card 4410', 86.43], ['12/05', 'Card Purchase 12/04 Shell Oil 5744 Austin TX Card 4410', 41.10], ['12/09', 'ATM Withdrawal 12/09 1200 Congress Ave Austin TX', 200.00], ['12/12', 'Recurring Card Purchase 12/11 Netflix.Com Card 4410', 15.49], ['12/20', 'Card Purchase 12/19 Target T-1032 Austin TX Card 4410', 132.88]];
  const ele = [['12/03', 'Austin Energy Bill Pay PPD ID: 1746000', 142.17], ['12/10', 'Zelle Payment To Jordan Lee Jpm99ab3', 75.00], ['12/28', 'Capital One Crcardpmt PPD ID: 9279744', 1200.00]];
  const fee = [['12/27', 'Monthly Service Fee', 12.00]];
  const open = 3184.62; const close = r2(open + sum(dep.map(x => x[2])) - sum([...atm, ...ele, ...fee].map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'JPMorgan Chase Bank, N.A.'], [400, 'December 01, 2026 through December 28, 2026']]);
  d.row([[400, 'Primary Account: 000000123456789']]);
  d.gap(10).row([[40, 'CHECKING SUMMARY'], [300, 'Chase Total Checking']]);
  d.row([[300, 'INSTANCES'], [520, 'AMOUNT', 'r']]);
  d.row([[40, 'Beginning Balance'], [520, '$' + mu(open), 'r']]);
  d.row([[40, 'Deposits and Additions'], [330, '3'], [520, mu(sum(dep.map(x => x[2]))), 'r']]);
  d.row([[40, 'ATM & Debit Card Withdrawals'], [330, '5'], [520, '-' + mu(sum(atm.map(x => x[2]))), 'r']]);
  d.row([[40, 'Electronic Withdrawals'], [330, '3'], [520, '-' + mu(sum(ele.map(x => x[2]))), 'r']]);
  d.row([[40, 'Fees'], [330, '1'], [520, '-' + mu(12), 'r']]);
  d.row([[40, 'Ending Balance'], [330, '12'], [520, '$' + mu(close), 'r']]);
  const sec = (title, rows, total) => { d.gap(8).row([[40, title]]); d.row([[40, 'DATE'], [90, 'DESCRIPTION'], [520, 'AMOUNT', 'r']]); for (const [dt, ds, a] of rows) d.row([[40, dt], [90, ds], [520, mu(a), 'r']]); d.row([[40, total], [520, '$' + mu(sum(rows.map(x => x[2]))), 'r']]); };
  sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions');
  sec('ATM & DEBIT CARD WITHDRAWALS', atm, 'Total ATM & Debit Card Withdrawals');
  sec('ELECTRONIC WITHDRAWALS', ele, 'Total Electronic Withdrawals');
  sec('FEES', fee, 'Total Fees');
  d.gap(8).row([[40, 'DAILY ENDING BALANCE']]);
  d.row([[40, 'DATE'], [110, 'AMOUNT'], [200, 'DATE'], [270, 'AMOUNT'], [360, 'DATE'], [430, 'AMOUNT']]);
  d.row([[40, '12/01'], [150, '5,334.62', 'r'], [200, '12/02'], [310, '5,248.19', 'r'], [360, '12/03'], [470, '5,106.02', 'r']]);
  d.row([[40, '12/05'], [150, '5,064.92', 'r'], [200, '12/09'], [310, '4,864.92', 'r'], [360, '12/10'], [470, '4,789.92', 'r']]);
  d.gap(8).row([[40, 'SERVICE CHARGE SUMMARY']]);
  d.row([[40, 'Monthly Service Fee'], [520, '$12.00', 'r']]);
  d.row([[40, 'Other Service Charges'], [520, '$0.00', 'r']]);
  d.row([[40, 'Total Service Fees'], [520, '$12.00', 'r']]);
  return d.pages;
}, exp: { amounts: [2150, 2150, 340.25, -86.43, -41.10, -200, -15.49, -132.88, -142.17, -75, -1200, -12] } });

// 2. Chase-style card: payments/credits negative, purchases positive, rewards points box, interest table, YTD totals,
// and a cash-back box printed after the transactions inside the activity area.
S.push({ name: 'us_card_activity_cashback_box_after_rows', build() {
  const pay = [['12/08', 'Payment Thank You-Mobile', -1245.10], ['12/14', 'AMZN Mktp US Refund', -36.20]];
  const pur = [['11/26', 'STARBUCKS STORE 08812 SEATTLE WA', 6.45], ['11/29', 'COSTCO WHSE #0012 ISSAQUAH WA', 214.37], ['12/02', 'UBER *TRIP HELP.UBER.COM CA', 23.18], ['12/06', 'AMZN Mktp US*2K4L19 Amzn.com/bill WA', 36.20], ['12/11', 'DELTA AIR 0062148899 ATLANTA GA', 412.60], ['12/19', 'SAFEWAY #1544 SEATTLE WA', 92.11]];
  const prev = 1245.10; const nb = r2(prev + sum([...pay, ...pur].map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Manage your account online at www.chase.com/cardhelp']]);
  d.row([[40, 'ACCOUNT SUMMARY'], [330, 'Opening/Closing Date 11/23/26 - 12/22/26']]);
  d.row([[40, 'Previous Balance'], [260, '$' + mu(prev), 'r'], [330, 'Payment Due Date'], [560, '01/19/27', 'r']]);
  d.row([[40, 'Payment, Credits'], [260, '-$' + mu(-sum(pay.map(x => x[2]))), 'r'], [330, 'Minimum Payment Due'], [560, '$40.00', 'r']]);
  d.row([[40, 'Purchases'], [260, '+$' + mu(sum(pur.map(x => x[2]))), 'r'], [330, 'Credit Access Line'], [560, '$9,000', 'r']]);
  d.row([[40, 'Cash Advances'], [260, '$0.00', 'r'], [330, 'Available Credit'], [560, '$8,169', 'r']]);
  d.row([[40, 'Fees Charged'], [260, '$0.00', 'r']]);
  d.row([[40, 'Interest Charged'], [260, '$0.00', 'r']]);
  d.row([[40, 'New Balance'], [260, '$' + mu(nb), 'r']]);
  d.gap(8).row([[40, 'ACCOUNT ACTIVITY']]);
  d.row([[40, 'Date of'], [560, '$ Amount', 'r']], 10);
  d.row([[40, 'Transaction'], [110, 'Merchant Name or Transaction Description']]);
  d.row([[40, 'PAYMENTS AND OTHER CREDITS']]);
  for (const [dt, ds, a] of pay) d.row([[40, dt], [110, ds], [560, m(a), 'r']]);
  d.row([[40, 'PURCHASE']]);
  for (const [dt, ds, a] of pur) d.row([[40, dt], [110, ds], [560, m(a), 'r']]);
  d.gap(6).row([[40, 'CASH BACK REWARDS']]);
  d.row([[110, 'Cash back earned this period'], [560, '$8.42', 'r']]);
  d.row([[110, 'Total cash back available'], [560, '$61.30', 'r']]);
  d.gap(8).row([[40, '2026 Totals Year-to-Date']]);
  d.row([[40, 'Total fees charged in 2026'], [560, '$0.00', 'r']]);
  d.row([[40, 'Total interest charged in 2026'], [560, '$0.00', 'r']]);
  d.gap(8).row([[40, 'INTEREST CHARGES']]);
  d.row([[40, 'Balance Type'], [220, 'Annual Percentage Rate (APR)'], [400, 'Balance Subject To Interest Rate'], [560, 'Interest Charges', 'r']]);
  d.row([[40, 'Purchases'], [220, '22.49%(v)(d)'], [470, '- 0 -', 'r'], [560, '- 0 -', 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [1245.10, 36.20, -6.45, -214.37, -23.18, -36.20, -412.60, -92.11] } });

// 3. Same card without the cash-back lines (control for #2).
S.push({ name: 'us_card_activity_plain', build() {
  const pages = S[1].build();
  pages[0].items = pages[0].items.filter(i => !/cash back/i.test(i.str) && !['$8.42', '$61.30'].includes(i.str));
  return pages;
}, exp: { card: true, amounts: [1245.10, 36.20, -6.45, -214.37, -23.18, -36.20, -412.60, -92.11] } });

// 4. Checking with running balance, a linked credit-builder card box and transfers to other accounts.
S.push({ name: 'us_checking_linked_builder_card_box', build() {
  const rows = withBalances(812.40, [
    { d: '11/02', desc: 'DIRECT DEPOSIT GUSTO PAYROLL', amt: 1625.33 }, { d: '11/03', desc: 'TRANSFER TO SAVINGS XXXX4471', amt: -200 },
    { d: '11/05', desc: 'TRANSFER TO CREDIT BUILDER CARD ****9012', amt: -150 }, { d: '11/09', desc: 'POS PURCHASE KROGER #455', amt: -63.28 },
    { d: '11/12', desc: 'VENMO CASHOUT', amt: 45.00 }, { d: '11/16', desc: 'ATM WITHDRAWAL 4410 MAIN ST', amt: -60 },
    { d: '11/20', desc: 'TRANSFER FROM SAVINGS XXXX4471', amt: 100 }, { d: '11/24', desc: 'SPECTRUM BILL PAY', amt: -89.99 },
    { d: '11/27', desc: 'DIRECT DEPOSIT GUSTO PAYROLL', amt: 1625.33 }, { d: '11/30', desc: 'INTEREST PAID', amt: 0.12 }]);
  const d = new Doc();
  d.row([[40, 'Chime-style Bank'], [380, 'Statement period: Nov 1 - Nov 30, 2026']]);
  d.row([[40, 'Checking Account ****3320']]);
  d.row([[40, 'Beginning balance'], [300, '$812.40', 'r']]);
  d.row([[40, 'Ending balance'], [300, '$' + mu(rows.at(-1).bal), 'r']]);
  d.gap(8).row([[40, 'Your Credit Builder Card ****9012']]);
  d.row([[40, 'Minimum payment due'], [300, '$0.00', 'r']]);
  d.row([[40, 'Payment due date'], [300, 'Dec 15, 2026', 'r']]);
  d.row([[40, 'Credit limit'], [300, '$150.00', 'r']]);
  d.row([[40, 'Statement balance'], [300, '$118.62', 'r']]);
  d.gap(8).row([[40, 'Transactions']]);
  d.row([[40, 'Date'], [100, 'Description'], [430, 'Amount', 'r'], [540, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.d], [100, r.desc], [430, m(r.amt), 'r'], [540, m(r.bal), 'r']]);
  return d.pages;
}, exp: { amounts: [1625.33, -200, -150, -63.28, 45, -60, 100, -89.99, 1625.33, 0.12] } });

// 5. Credit union savings + dividend, running balance, dividend summary lines and APY inside the table area.
S.push({ name: 'us_cu_share_savings_dividends', build() {
  const rows = withBalances(4210.00, [
    { d: '12/01', desc: 'Deposit Shared Branch', amt: 500 }, { d: '12/08', desc: 'Withdrawal Transfer To Share Draft 0009', amt: -350 },
    { d: '12/15', desc: 'Deposit ACH IRS TREAS 310 TAX REF', amt: 812.00 }, { d: '12/22', desc: 'Withdrawal Transfer To Share Draft 0009', amt: -1000 },
    { d: '12/27', desc: 'Dividend Earned', amt: 3.41 }]);
  const d = new Doc();
  d.row([[40, 'Lakeview Federal Credit Union'], [380, 'Statement Period 12/01/26 - 12/27/26']]);
  d.row([[40, 'Member Number 88812']]);
  d.gap(6).row([[40, 'REGULAR SHARE SAVINGS  Suffix 00']]);
  d.row([[40, 'Date'], [100, 'Transaction Description'], [380, 'Withdrawals', 'r'], [460, 'Deposits', 'r'], [550, 'Balance', 'r']]);
  d.row([[40, '12/01'], [100, 'Beginning Balance'], [550, mu(4210), 'r']]);
  for (const r of rows) d.row([[40, r.d], [100, r.desc], r.amt < 0 ? [380, mu(r.amt), 'r'] : null, r.amt > 0 ? [460, mu(r.amt), 'r'] : null, [550, mu(r.bal), 'r']]);
  d.row([[40, '12/27'], [100, 'Ending Balance'], [550, mu(rows.at(-1).bal), 'r']]);
  d.row([[100, 'Dividends paid this period'], [460, '3.41', 'r']]);
  d.row([[100, 'Dividends paid year to date'], [460, '41.08', 'r']]);
  d.row([[100, 'Annual Percentage Yield Earned 0.75%']]);
  return d.pages;
}, exp: { amounts: [500, -350, 812, -1000, 3.41] } });

// 6. Canadian chequing (RBC-like), dd Mon dates, opening/closing rows in the table, page 2 without repeated header.
S.push({ name: 'ca_chequing_two_pages_no_repeat_header', build() {
  const rows = withBalances(2045.18, [
    { d: '02 Nov', desc: 'Payroll Deposit MAPLE LOGISTICS', amt: 2310.44 }, { d: '03 Nov', desc: 'Interac purchase - 4410 LOBLAWS 1033', amt: -118.40 },
    { d: '03 Nov', desc: 'Online Banking transfer - 5521', amt: -500 }, { d: '07 Nov', desc: 'e-Transfer sent J TREMBLAY', amt: -60 },
    { d: '10 Nov', desc: 'Contactless Interac purchase - TIM HORTONS', amt: -4.25 }, { d: '14 Nov', desc: 'Insurance TD INSURANCE', amt: -146.20 },
    { d: '16 Nov', desc: 'Payroll Deposit MAPLE LOGISTICS', amt: 2310.44 }, { d: '18 Nov', desc: 'Mortgage payment RBC MORTGAGE', amt: -1622.75 },
    { d: '21 Nov', desc: 'e-Transfer received M GAGNON', amt: 85 }, { d: '25 Nov', desc: 'Monthly fee', amt: -16.95 },
    { d: '28 Nov', desc: 'Bill payment HYDRO ONE', amt: -133.08 }, { d: '30 Nov', desc: 'Deposit interest', amt: 0.21 }]);
  const d = new Doc();
  d.row([[40, 'Royal-style Bank of Canada'], [360, 'From November 1, 2026 to November 30, 2026']]);
  d.row([[40, 'Your account number: 01234-5012345']]);
  d.row([[40, 'Opening balance on November 1, 2026'], [550, '$' + mu(2045.18), 'r']]);
  d.row([[40, 'Closing balance on November 30, 2026'], [550, '= $' + mu(rows.at(-1).bal), 'r']]);
  d.gap(6).row([[40, 'Details of your account activity']]);
  d.row([[40, 'Date'], [100, 'Description'], [390, 'Withdrawals ($)', 'r'], [470, 'Deposits ($)', 'r'], [550, 'Balance ($)', 'r']]);
  d.row([[40, '01 Nov'], [100, 'Opening Balance'], [550, mu(2045.18), 'r']]);
  rows.forEach((r, i) => { if (i === 7) { d.row([[40, 'Please retain this statement for your records. Page 1 of 2']]); d.newPage(); d.row([[40, 'Royal-style Bank of Canada  Account 01234-5012345  Page 2 of 2']]); d.gap(10); }
    const lastOfDay = !rows[i + 1] || rows[i + 1].d !== r.d;
    d.row([[40, r.d], [100, r.desc], r.amt < 0 ? [390, mu(r.amt), 'r'] : null, r.amt > 0 ? [470, mu(r.amt), 'r'] : null, lastOfDay ? [550, mu(r.bal), 'r'] : null]); });
  d.row([[40, '30 Nov'], [100, 'Closing Balance'], [550, mu(rows.at(-1).bal), 'r']]);
  return d.pages;
}, exp: { amounts: [2310.44, -118.40, -500, -60, -4.25, -146.20, 2310.44, -1622.75, 85, -16.95, -133.08, 0.21] } });

// 7. Corporate card memo statement: no minimum payment, employee sections with totals, company billed.
S.push({ name: 'us_corporate_card_memo_statement', build() {
  const a = [['11/04', '11/05', 'HILTON GARDEN INN DENVER CO', 418.22], ['11/05', '11/06', 'UNITED AIRLINES 0162 HOUSTON TX', 612.40], ['11/06', '11/07', 'HERTZ CAR RENTAL DENVER', 288.15], ['11/12', '11/13', 'UNITED AIRLINES CREDIT 0162', -612.40]];
  const b = [['11/09', '11/10', 'ZOOM.US 888-799-9666 CA', 149.90], ['11/18', '11/19', 'STAPLES 00114 BOSTON MA', 63.27]];
  const prev = 2210.55, pay = -2210.55; const nb = r2(prev + pay + sum([...a, ...b].map(x => x[3])));
  const d = new Doc();
  d.row([[40, 'Corporate Card Statement - Company Billed'], [380, 'Statement Closing Date 11/25/2026']]);
  d.row([[40, 'Company: NORTHWIND TRADERS LLC'], [380, 'Billing Cycle 10/26/2026 - 11/25/2026']]);
  d.row([[40, 'Previous Balance'], [300, mu(prev), 'r']]);
  d.row([[40, 'Payments'], [300, m(pay), 'r']]);
  d.row([[40, 'New Activity'], [300, mu(sum([...a, ...b].map(x => x[3]))), 'r']]);
  d.row([[40, 'New Balance'], [300, mu(nb), 'r']]);
  d.row([[40, 'This is a memo statement. Your company pays this account directly. Do not remit.']]);
  d.gap(8).row([[40, 'Trans Date'], [100, 'Post Date'], [160, 'Description'], [560, 'Amount', 'r']]);
  d.row([[40, '11/15'], [100, '11/15'], [160, 'PAYMENT RECEIVED - COMPANY ACH'], [560, m(pay), 'r']]);
  d.row([[40, 'Employee: DANA WHITFIELD  Account ending 4021']]);
  for (const [t, p, ds, v] of a) d.row([[40, t], [100, p], [160, ds], [560, m(v), 'r']]);
  d.row([[160, 'Total for DANA WHITFIELD'], [560, mu(sum(a.map(x => x[3]))), 'r']]);
  d.row([[40, 'Employee: RAVI MENON  Account ending 4039']]);
  for (const [t, p, ds, v] of b) d.row([[40, t], [100, p], [160, ds], [560, m(v), 'r']]);
  d.row([[160, 'Total for RAVI MENON'], [560, mu(sum(b.map(x => x[3]))), 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [2210.55, -418.22, -612.40, -288.15, 612.40, -149.90, -63.27], printed: [-2210.55, 418.22, 612.40, 288.15, -612.40, 149.90, 63.27] } });

// 8. Store card printing every amount positive, a payment and no refunds, promo plan box.
S.push({ name: 'us_store_card_all_positive_promo_box', build() {
  const rows = [['11/03', 'KOHLS #0412 PLANO TX', 84.99], ['11/10', 'PAYMENT - THANK YOU', 150.00], ['11/17', 'KOHLS.COM ONLINE ORDER 33918', 46.50], ['11/21', 'KOHLS #0412 PLANO TX', 129.00]];
  const prev = 310.40, nb = r2(prev + 84.99 - 150 + 46.50 + 129);
  const d = new Doc();
  d.row([[40, 'Kohl\'s-style Charge Account Statement'], [380, 'Billing Period 10/25/26 to 11/24/26']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Payment Due Date'], [560, '12/19/26', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Minimum Payment Due'], [560, '$35.00', 'r']]);
  d.row([[40, 'Credit Limit'], [300, '$1,500.00', 'r']]);
  d.gap(8).row([[40, 'Promotional Balances']]);
  d.row([[40, 'Promo Description'], [300, 'Expires'], [560, 'Promo Balance', 'r']]);
  d.row([[40, 'No Interest if Paid in Full 6 Mo'], [300, '04/2027'], [560, '$129.00', 'r']]);
  d.gap(8).row([[40, 'Transactions']]);
  d.row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [560, mu(a), 'r']]);
  d.row([[100, 'Total Fees for This Period'], [560, '$0.00', 'r']]);
  d.row([[100, 'Total Interest for This Period'], [560, '$0.00', 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [-84.99, 150, -46.50, -129], printed: [84.99, -150, 46.50, 129] } });

// 9. Checking with a check register table repeating checks from the main table (balance column in main).
S.push({ name: 'us_checking_checks_paid_repeat', build() {
  const rows = withBalances(1500, [
    { d: '12/02', desc: 'DEPOSIT', amt: 900 }, { d: '12/04', desc: 'CHECK 1043', amt: -125 }, { d: '12/07', desc: 'CHECK 1044', amt: -60.5 },
    { d: '12/09', desc: 'DEBIT CARD PURCHASE HOME DEPOT', amt: -212.19 }, { d: '12/14', desc: 'CHECK 1046', amt: -300 }, { d: '12/20', desc: 'ACH CREDIT STATE FARM REFUND', amt: 48.10 }]);
  const d = new Doc();
  d.row([[40, 'First Community Bank'], [380, 'Statement Period 12/01/2026 - 12/27/2026']]);
  d.row([[40, 'Business Checking  Account Number ****7781']]);
  d.row([[40, 'Beginning Balance'], [300, mu(1500), 'r']]);
  d.row([[40, 'Ending Balance'], [300, mu(rows.at(-1).bal), 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [380, 'Debits', 'r'], [460, 'Credits', 'r'], [550, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.d], [100, r.desc], r.amt < 0 ? [380, mu(r.amt), 'r'] : null, r.amt > 0 ? [460, mu(r.amt), 'r'] : null, [550, mu(r.bal), 'r']]);
  d.gap(8).row([[40, 'Checks Paid']]);
  d.row([[40, 'Check No.'], [120, 'Date Paid'], [300, 'Amount', 'r']]);
  d.row([[40, '1043'], [120, '12/04'], [300, '125.00', 'r']]);
  d.row([[40, '1044'], [120, '12/07'], [300, '60.50', 'r']]);
  d.row([[40, '1046*'], [120, '12/14'], [300, '300.00', 'r']]);
  d.row([[40, '* Indicates a break in check sequence']]);
  return d.pages;
}, exp: { amounts: [900, -125, -60.5, -212.19, -300, 48.10] } });

// 10. Combined statement: checking + savings, each with its own section and masked number, total lines.
S.push({ name: 'us_combined_checking_savings_totals', build() {
  const ck = [['11/03', 'PAYROLL ACME', 1800], ['11/05', 'ONLINE TRANSFER TO SAV ...8812', -400], ['11/12', 'CARD PURCHASE TRADER JOES', -77.31], ['11/20', 'BILL PAY XFINITY', -95]];
  const sv = [['11/05', 'ONLINE TRANSFER FROM CHK ...3301', 400], ['11/30', 'INTEREST PAYMENT', 1.92]];
  const ckO = 950.00, svO = 6200.00; const ckC = r2(ckO + sum(ck.map(x => x[2]))), svC = r2(svO + sum(sv.map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Wells-style Bank'], [380, 'Statement period 11/01/2026 - 11/30/2026']]);
  d.row([[40, 'Summary of accounts']]);
  d.row([[40, 'Account'], [300, 'Beginning balance', 'r'], [450, 'Ending balance', 'r']]);
  d.row([[40, 'Everyday Checking ...3301'], [300, mu(ckO), 'r'], [450, mu(ckC), 'r']]);
  d.row([[40, 'Way2Save Savings ...8812'], [300, mu(svO), 'r'], [450, mu(svC), 'r']]);
  d.row([[40, 'Total beginning balance'], [300, mu(ckO + svO), 'r']]);
  d.row([[40, 'Total ending balance'], [450, mu(ckC + svC), 'r']]);
  const sec = (title, o, c, rows) => { d.gap(8).row([[40, title]]); d.row([[40, 'Beginning balance on 11/1'], [300, '$' + mu(o), 'r']]); d.row([[40, 'Ending balance on 11/30'], [300, '$' + mu(c), 'r']]);
    d.row([[40, 'Date'], [100, 'Description'], [400, 'Deposits/Credits', 'r'], [520, 'Withdrawals/Debits', 'r']]);
    for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], a > 0 ? [400, mu(a), 'r'] : null, a < 0 ? [520, mu(a), 'r'] : null]); };
  sec('Everyday Checking  Account number ...3301', ckO, ckC, ck);
  sec('Way2Save Savings  Account number ...8812', svO, svC, sv);
  return d.pages;
}, exp: { multi: true, amounts: [1800, -400, -77.31, -95, 400, 1.92] } });
