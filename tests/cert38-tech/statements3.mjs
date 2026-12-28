// cert38 probe statements, part 3: more card and bank edge cases as text items.
import { Doc, m, mu, r2, withBalances } from './lib.mjs';
const sum = a => r2(a.reduce((s, x) => s + x, 0));
export const S = [];

// 21. Savings with a dated interest-rate history table after the transactions.
S.push({ name: 'us_savings_rate_history_table', build() {
  const rows = withBalances(10250.00, [{ d: '11/05', desc: 'TRANSFER FROM CHECKING 3301', amt: 500 }, { d: '11/19', desc: 'WITHDRAWAL TRANSFER TO CHECKING 3301', amt: -1200 }, { d: '11/30', desc: 'INTEREST PAID', amt: 31.84 }]);
  const d = new Doc();
  d.row([[40, 'High Yield Savings  Account ****8812'], [380, 'Statement period 11/01/2026 - 11/30/2026']]);
  d.row([[40, 'Beginning balance'], [300, '$' + mu(10250), 'r']]);
  d.row([[40, 'Ending balance'], [300, '$' + mu(rows.at(-1).bal), 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [430, 'Amount', 'r'], [540, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.d], [100, r.desc], [430, m(r.amt), 'r'], [540, m(r.bal), 'r']]);
  d.gap(8).row([[40, 'Interest rate history']]);
  d.row([[40, '11/01/2026'], [100, 'Rate 3.80%  APY 3.87%']]);
  d.row([[40, '11/14/2026'], [100, 'Rate 3.65%  APY 3.71%']]);
  d.row([[40, 'Interest earned this period'], [430, '$31.84', 'r']]);
  d.row([[40, 'Interest paid year to date'], [430, '$402.17', 'r']]);
  return d.pages;
}, exp: { amounts: [500, -1200, 31.84] } });

// 22. Multi-page card with repeated headers, "continued" banners, wrapped descriptions with a foreign-currency line.
S.push({ name: 'us_card_multipage_fx_wraps', build() {
  const rows = [['10/28', 'HOTEL LE MARAIS PARIS FR', 356.12, 'EURO 327.40 X 1.08773 (EXCHANGE RATE)'], ['10/29', 'FOREIGN TRANSACTION FEE', 10.68], ['10/30', 'SNCF PARIS', 92.15, 'EURO 84.72 X 1.08770 (EXCHANGE RATE)'],
    ['11/02', 'PAYMENT THANK YOU-WEB', -900.00], ['11/04', 'TRADER JOE S #552', 64.30], ['11/07', 'SPOTIFY USA', 11.99], ['11/09', 'SHELL OIL 12345', 48.00], ['11/12', 'CVS/PHARMACY #04512', 22.47],
    ['11/15', 'RETURN TRADER JOE S #552', -12.99], ['11/18', 'CHIPOTLE 2231', 13.85], ['11/21', 'COMCAST CABLE', 89.99]];
  const prev = 1120.40, nb = r2(prev + sum(rows.map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Visa Signature Card Statement'], [380, 'Billing Cycle 10/26/2026 - 11/24/2026']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Payment Due Date'], [560, '12/21/2026', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Minimum Payment Due'], [560, '$35.00', 'r']]);
  const head = () => d.row([[40, 'Trans'], [80, 'Post'], [130, 'Description'], [470, 'Reference', 'r'], [560, 'Amount', 'r']]);
  d.gap(8); head();
  rows.forEach(([dt, ds, a, wrap], i) => {
    if (i === 5) { d.row([[40, 'Continued on next page']]); d.newPage(); d.row([[40, 'Transactions (continued)']]); head(); }
    d.row([[40, dt], [80, dt], [130, ds], [470, '2441' + String(1000 + i), 'r'], [560, m(a), 'r']], wrap ? 10 : 13);
    if (wrap) d.row([[130, wrap]]);
  });
  d.row([[130, 'TOTAL FEES FOR THIS PERIOD'], [560, '$10.68', 'r']]);
  d.row([[130, 'TOTAL INTEREST FOR THIS PERIOD'], [560, '$0.00', 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [-356.12, -10.68, -92.15, 900, -64.30, -11.99, -48, -22.47, 12.99, -13.85, -89.99] } });

// 23. Card with Fees and Interest sections whose lines have no dates.
S.push({ name: 'us_card_undated_fee_interest_lines', build() {
  const rows = [['11/03', 'PAYMENT - THANK YOU', -55.00], ['11/08', 'GOOGLE *YouTube TV', 82.99], ['11/16', 'WALGREENS #1188', 17.42]];
  const prev = 2140.00, fees = 39.00, intr = 41.27; const nb = r2(prev + sum(rows.map(x => x[2])) + fees + intr);
  const d = new Doc();
  d.row([[40, 'Card Account Statement'], [380, 'Statement Closing Date 11/23/2026']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Payment Due Date'], [560, '12/18/2026', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Minimum Payment Due'], [560, '$102.00', 'r']]);
  d.gap(8).row([[40, 'Transactions']]);
  d.row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [560, m(a), 'r']]);
  d.row([[40, 'Fees']]);
  d.row([[100, 'LATE FEE'], [560, '39.00', 'r']]);
  d.row([[100, 'TOTAL FEES FOR THIS PERIOD'], [560, '$39.00', 'r']]);
  d.row([[40, 'Interest Charged']]);
  d.row([[100, 'INTEREST CHARGE ON PURCHASES'], [560, '41.27', 'r']]);
  d.row([[100, 'INTEREST CHARGE ON CASH ADVANCES'], [560, '0.00', 'r']]);
  d.row([[100, 'TOTAL INTEREST FOR THIS PERIOD'], [560, '$41.27', 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [55, -82.99, -17.42, -39, -41.27] } });

// 24. Business checking whose only listing of checks is a Checks Paid section (single column, numbered).
S.push({ name: 'us_business_checks_section_only', build() {
  const dep = [['12/01', 'DEPOSIT', 4200.00], ['12/15', 'DEPOSIT', 3150.75]];
  const chk = [['1201', '12/03', 820.00], ['1202', '12/09', 1250.00], ['1204', '12/16', 99.95]];
  const oth = [['12/05', 'ADP PAYROLL FEES', 61.40], ['12/20', 'IRS USATAXPYMT', 1500.00]];
  const open = 2480.60, close = r2(open + 7350.75 - 2169.95 - 1561.40);
  const d = new Doc();
  d.row([[40, 'Community Bank  Business Checking  Account ****5510'], [380, 'Statement Dates 12/01/26 thru 12/27/26']]);
  d.row([[40, 'Previous Balance'], [300, mu(open), 'r']]);
  d.row([[40, '2 Deposits/Credits'], [300, mu(7350.75), 'r']]);
  d.row([[40, '5 Checks/Debits'], [300, mu(3731.35), 'r']]);
  d.row([[40, 'Ending Balance'], [300, mu(close), 'r']]);
  d.gap(6).row([[40, 'DEPOSITS AND OTHER CREDITS']]);
  d.row([[40, 'Date'], [100, 'Description'], [520, 'Amount', 'r']]);
  for (const [dt, ds, a] of dep) d.row([[40, dt], [100, ds], [520, mu(a), 'r']]);
  d.gap(6).row([[40, 'CHECKS PAID']]);
  d.row([[40, 'Number'], [120, 'Date'], [520, 'Amount', 'r']]);
  for (const [n, dt, a] of chk) d.row([[40, n], [120, dt], [520, mu(a), 'r']]);
  d.gap(6).row([[40, 'OTHER DEBITS']]);
  d.row([[40, 'Date'], [100, 'Description'], [520, 'Amount', 'r']]);
  for (const [dt, ds, a] of oth) d.row([[40, dt], [100, ds], [520, mu(a), 'r']]);
  return d.pages;
}, exp: { amounts: [4200, 3150.75, -820, -1250, -99.95, -61.40, -1500] } });

// 25. Card statement where a refund equals a charge on the same card, all positive amounts, and the refund
// is labelled CREDIT (not refund/return): the all-positive card limit, should not be green.
S.push({ name: 'us_card_all_positive_credit_row', build() {
  const rows = [['11/02', 'MACYS 0021 DALLAS', 120.00], ['11/09', 'AUTOPAY PAYMENT THANK YOU', 300.00], ['11/12', 'MACYS 0021 DALLAS CREDIT', 40.00], ['11/20', 'ULTA BEAUTY 334', 58.20]];
  const prev = 400.00, nb = r2(prev + 120 - 300 - 40 + 58.20);
  const d = new Doc();
  d.row([[40, 'Store Card Statement'], [380, 'Closing Date 11/24/2026']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Minimum Payment Due'], [560, '$27.00', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Payment Due Date'], [560, '12/20/2026', 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [560, mu(a), 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [-120, 300, 40, -58.20] } });

// 26. Bank statement with a rewards-checking box ("cash back earned") and ATM fee refunds; running balance.
S.push({ name: 'us_rewards_checking_cashback_box', build() {
  const rows = withBalances(640.00, [{ d: '11/03', desc: 'DEBIT CARD PURCHASE HEB #112', amt: -71.20 }, { d: '11/04', desc: 'ATM FEE REFUND', amt: 3.50 }, { d: '11/10', desc: 'PAYROLL DIR DEP', amt: 1420.00 }, { d: '11/22', desc: 'DEBIT CARD PURCHASE AMAZON', amt: -38.45 }, { d: '11/30', desc: 'REWARDS CASH BACK CREDIT', amt: 5.12 }]);
  const d = new Doc();
  d.row([[40, 'Kasasa-style Cash Back Checking ****4410'], [380, 'Statement Period 11/01/2026 - 11/30/2026']]);
  d.row([[40, 'Beginning Balance'], [300, mu(640), 'r']]);
  d.row([[40, 'Ending Balance'], [300, mu(rows.at(-1).bal), 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [380, 'Withdrawals', 'r'], [460, 'Deposits', 'r'], [550, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.d], [100, r.desc], r.amt < 0 ? [380, mu(r.amt), 'r'] : null, r.amt > 0 ? [460, mu(r.amt), 'r'] : null, [550, mu(r.bal), 'r']]);
  d.gap(6).row([[100, 'Your rewards this cycle']]);
  d.row([[100, 'Cash back earned'], [460, '5.12', 'r']]);
  d.row([[100, 'ATM fee refunds'], [460, '3.50', 'r']]);
  return d.pages;
}, exp: { amounts: [-71.20, 3.50, 1420, -38.45, 5.12] } });
