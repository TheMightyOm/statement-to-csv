// cert38 probe statements, part 2: UK/AU/IN layouts, liabilities, card edge cases.
import { Doc, m, mu, r2, withBalances } from './lib.mjs';
const sum = a => r2(a.reduce((s, x) => s + x, 0));
export const S = [];

// 11. UK current account, Money out / Money in / Balance, balance only on the last row of each day,
// carried/brought forward lines at the page break, header repeated on page 2.
S.push({ name: 'uk_current_account_cf_bf_daily_balance', build() {
  const rows = withBalances(1204.55, [
    { d: '1 Nov', desc: 'CARD PAYMENT TO TESCO STORES 2231', amt: -42.18 }, { d: '1 Nov', desc: 'DIRECT DEBIT TO COUNCIL TAX', amt: -138 },
    { d: '3 Nov', desc: 'FASTER PAYMENT FROM J SMITH RENT SHARE', amt: 450 }, { d: '6 Nov', desc: 'CARD PAYMENT TO TFL TRAVEL CH', amt: -6.8 },
    { d: '6 Nov', desc: 'CARD PAYMENT TO PRET A MANGER', amt: -4.95 }, { d: '12 Nov', desc: 'STANDING ORDER TO LANDLORD REF FLAT 2', amt: -950 },
    { d: '15 Nov', desc: 'BANK CREDIT ACME UK LTD SALARY', amt: 2311.62 }, { d: '19 Nov', desc: 'DIRECT DEBIT TO OCTOPUS ENERGY', amt: -96 },
    { d: '22 Nov', desc: 'CASH MACHINE WITHDRAWAL HIGH ST', amt: -40 }, { d: '27 Nov', desc: 'TRANSFER TO SAVINGS 20-11-44 33445566', amt: -500 }]);
  const d = new Doc();
  d.row([[40, 'Barclays-style Bank UK PLC'], [380, 'Statement 1 Nov - 30 Nov 2026']]);
  d.row([[40, 'Sort code 20-11-44  Account 12345678']]);
  d.row([[40, 'Start balance'], [300, '£' + mu(1204.55), 'r']]);
  d.row([[40, 'Money in'], [300, '£' + mu(2761.62), 'r']]);
  d.row([[40, 'Money out'], [300, '£' + mu(1777.93), 'r']]);
  d.row([[40, 'End balance'], [300, '£' + mu(rows.at(-1).bal), 'r']]);
  const head = () => d.row([[40, 'Date'], [95, 'Description'], [400, 'Money out', 'r'], [475, 'Money in', 'r'], [550, 'Balance', 'r']]);
  d.gap(8); head();
  d.row([[40, '1 Nov'], [95, 'Start balance'], [550, mu(1204.55), 'r']]);
  rows.forEach((r, i) => {
    if (i === 6) { d.row([[95, 'Balance carried forward'], [550, mu(rows[5].bal), 'r']]); d.newPage(); d.row([[40, 'Continued']]); head(); d.row([[95, 'Balance brought forward'], [550, mu(rows[5].bal), 'r']]); }
    const last = !rows[i + 1] || rows[i + 1].d !== r.d;
    d.row([[40, i > 0 && rows[i - 1].d === r.d && i !== 6 ? '' : r.d], [95, r.desc], r.amt < 0 ? [400, mu(r.amt), 'r'] : null, r.amt > 0 ? [475, mu(r.amt), 'r'] : null, last ? [550, mu(r.bal), 'r'] : null]);
  });
  d.row([[95, 'Balance carried forward'], [550, mu(rows.at(-1).bal), 'r']]);
  return d.pages;
}, exp: { amounts: [-42.18, -138, 450, -6.8, -4.95, -950, 2311.62, -96, -40, -500] } });

// 12. Australian bank with CR/DR balance suffixes, goes overdrawn mid-period.
S.push({ name: 'au_bank_cr_dr_balances_overdrawn', build() {
  const rows = withBalances(212.30, [
    { d: '03 Nov', desc: 'EFTPOS WOOLWORTHS 3104 SYDNEY', amt: -96.4 }, { d: '05 Nov', desc: 'BPAY ORIGIN ENERGY 112233', amt: -188.25 },
    { d: '07 Nov', desc: 'OSKO PAYMENT FROM A NGUYEN', amt: 60 }, { d: '10 Nov', desc: 'DISHONOUR FEE', amt: -10 },
    { d: '14 Nov', desc: 'SALARY BLUEGUM PTY LTD', amt: 3120.55 }, { d: '20 Nov', desc: 'TRANSFER TO NETBANK SAVER 4471', amt: -1000 }]);
  const f = b => mu(b) + (b < 0 ? ' DR' : ' CR');
  const d = new Doc();
  d.row([[40, 'Commonwealth-style Bank of Australia'], [360, 'Statement period 1 Nov 2026 - 30 Nov 2026']]);
  d.row([[40, 'BSB 062-000  Account Number 1234 5678']]);
  d.row([[40, 'Opening balance'], [300, '$' + f(212.30), 'r']]);
  d.row([[40, 'Closing balance'], [300, '$' + f(rows.at(-1).bal), 'r']]);
  d.gap(8).row([[40, 'Date'], [95, 'Transaction'], [380, 'Debit', 'r'], [450, 'Credit', 'r'], [550, 'Balance', 'r']]);
  d.row([[40, '01 Nov'], [95, 'OPENING BALANCE'], [550, '$' + f(212.30), 'r']]);
  for (const r of rows) d.row([[40, r.d], [95, r.desc], r.amt < 0 ? [380, mu(r.amt), 'r'] : null, r.amt > 0 ? [450, mu(r.amt), 'r'] : null, [550, '$' + f(r.bal), 'r']]);
  d.row([[40, '30 Nov'], [95, 'CLOSING BALANCE'], [550, '$' + f(rows.at(-1).bal), 'r']]);
  return d.pages;
}, exp: { amounts: [-96.4, -188.25, 60, -10, 3120.55, -1000] } });

// 13. Indian savings account (HDFC-like): lakh grouping, value date, ref column, wrapped narrations, summary after table.
S.push({ name: 'in_savings_value_date_ref_wrapped', build() {
  const rows = withBalances(184520.75, [
    { d: '01/11/26', desc: 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000103', w: '-631412345678-PAYMENT FROM PHONE', ref: '0000631412345678', amt: -486 },
    { d: '03/11/26', desc: 'NEFT CR-CITI0000002-ACME TECH PVT', w: 'LTD-SALARY NOV 2026', ref: 'CITIN26110345', amt: 142500 },
    { d: '05/11/26', desc: 'ACH D- TP ACH HDFCLIFE-1987654', ref: '0000002345678901', amt: -12450 },
    { d: '12/11/26', desc: 'IMPS-631612-RAHUL K-SBIN0001234', w: '-RENT SPLIT', ref: '0000631612000111', amt: -18000 },
    { d: '20/11/26', desc: 'ATW-512967XXXXXX1234-S1ANBG12', ref: '0000000000004321', amt: -10000 },
    { d: '28/11/26', desc: 'CREDIT INTEREST CAPITALISED', ref: '000000000000000', amt: 1462.33 }]);
  const d = new Doc(4.4);
  d.row([[40, 'HDFC-style BANK LTD'], [380, 'Statement From : 01/11/2026 To : 30/11/2026']]);
  d.row([[40, 'Account No : 50100123456789'], [380, 'IFSC : HDFC0001234']]);
  d.gap(6).row([[30, 'Date'], [80, 'Narration'], [255, 'Chq./Ref.No.'], [335, 'Value Dt'], [440, 'Withdrawal Amt.', 'r'], [505, 'Deposit Amt.', 'r'], [575, 'Closing Balance', 'r']]);
  for (const r of rows) { d.row([[30, r.d], [80, r.desc], [255, r.ref], [335, r.d], r.amt < 0 ? [440, mu(r.amt), 'r'] : null, r.amt > 0 ? [505, mu(r.amt), 'r'] : null, [575, mu(r.bal), 'r']], r.w ? 10 : 13); if (r.w) d.row([[80, r.w]]); }
  d.gap(8).row([[40, 'STATEMENT SUMMARY :-']]);
  d.row([[40, 'Opening Balance'], [160, 'Dr Count'], [240, 'Cr Count'], [330, 'Debits'], [430, 'Credits'], [520, 'Closing Bal']]);
  d.row([[40, mu(184520.75)], [160, '4'], [240, '2'], [330, mu(40936)], [430, mu(143962.33)], [520, mu(rows.at(-1).bal)]]);
  return d.pages;
}, exp: { amounts: [-486, 142500, -12450, -18000, -10000, 1462.33] } });

// 14. Reserve line / overdraft line of credit: Advances and Payments columns, balance owed grows with advances.
S.push({ name: 'us_reserve_line_advances_payments', build() {
  let b = 640.00; const rows = [['11/04', 'ADVANCE TO CHECKING ****1102', 300, 0], ['11/15', 'PAYMENT FROM CHECKING - THANK YOU', 0, 250], ['11/22', 'ADVANCE TO CHECKING ****1102', 120, 0], ['11/30', 'FINANCE CHARGE', 9.87, 0]].map(([dt, ds, adv, pay]) => { b = r2(b + adv - pay); return { dt, ds, adv, pay, b }; });
  const d = new Doc();
  d.row([[40, 'Reserve Line Statement'], [380, 'Statement Period 11/01/2026 - 11/30/2026']]);
  d.row([[40, 'Previous balance'], [300, mu(640), 'r'], [340, 'Credit line'], [560, '$2,500.00', 'r']]);
  d.row([[40, 'New balance'], [300, mu(b), 'r'], [340, 'Minimum payment due'], [560, '$25.00', 'r']]);
  d.row([[340, 'Payment due date'], [560, '12/25/2026', 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [380, 'Advances', 'r'], [460, 'Payments', 'r'], [550, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.dt], [100, r.ds], r.adv ? [380, mu(r.adv), 'r'] : null, r.pay ? [460, mu(r.pay), 'r'] : null, [550, mu(r.b), 'r']]);
  return d.pages;
}, exp: { liability: true, amounts: [-300, 250, -120, -9.87] } });

// 15. Card that starts in credit (previous balance CR) and ends owing; credits marked CR.
S.push({ name: 'uk_card_prev_balance_in_credit_cr_marks', build() {
  const rows = [['04 Nov', 'AMAZON.CO.UK*HX12', 24.99], ['09 Nov', 'SAINSBURYS 0451 LONDON', 61.20], ['13 Nov', 'REFUND JOHN LEWIS', -15.00], ['21 Nov', 'TRAINLINE.COM', 88.40], ['25 Nov', 'DIRECT DEBIT PAYMENT - THANK YOU', -40.00]];
  const prev = -30.00; const nb = r2(prev + sum(rows.map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Credit Card Statement'], [380, 'Statement date 28 November 2026']]);
  d.row([[40, 'Previous balance'], [300, '£' + mu(prev) + ' CR', 'r'], [340, 'Minimum payment'], [560, '£5.00', 'r']]);
  d.row([[40, 'New balance'], [300, '£' + mu(nb), 'r'], [340, 'Payment due date'], [560, '22 Dec 2026', 'r']]);
  d.row([[40, 'Credit limit'], [300, '£3,000.00', 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [560, a < 0 ? mu(a) + ' CR' : mu(a), 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [-24.99, -61.20, 15, -88.40, 40] } });

// 16. Newest-first checking with running balance and a pending section on top (online printout style).
S.push({ name: 'us_newest_first_pending_on_top', build() {
  const chrono = withBalances(2210.00, [
    { d: '12/01/2026', desc: 'ZELLE FROM PAT KIM', amt: 120 }, { d: '12/03/2026', desc: 'WALMART SUPERCENTER #1123', amt: -54.62 },
    { d: '12/08/2026', desc: 'VERIZON WIRELESS AUTOPAY', amt: -88.10 }, { d: '12/12/2026', desc: 'PAYROLL CITY OF MESA', amt: 1890.40 },
    { d: '12/19/2026', desc: 'CHECK #2231', amt: -400 }, { d: '12/22/2026', desc: 'MONTHLY MAINTENANCE FEE', amt: -5 }]);
  const d = new Doc();
  d.row([[40, 'Account Activity - Checking ...6612'], [380, 'Statement period 12/01/2026 - 12/24/2026']]);
  d.row([[40, 'Beginning balance $2,210.00'], [300, 'Ending balance $' + mu(chrono.at(-1).bal)]]);
  d.gap(6).row([[40, 'Pending transactions']]);
  d.row([[40, 'Date'], [130, 'Description'], [430, 'Amount', 'r'], [540, 'Balance', 'r']]);
  d.row([[40, '12/24/2026'], [130, 'AMAZON MKTPLACE PMTS'], [430, '-29.99', 'r']]);
  d.row([[40, '12/23/2026'], [130, 'SHELL OIL 57442'], [430, '-38.00', 'r']]);
  d.gap(6).row([[40, 'Posted transactions']]);
  d.row([[40, 'Date'], [130, 'Description'], [430, 'Amount', 'r'], [540, 'Balance', 'r']]);
  for (const r of [...chrono].reverse()) d.row([[40, r.d], [130, r.desc], [430, m(r.amt), 'r'], [540, m(r.bal), 'r']]);
  return d.pages;
}, exp: { amounts: [-5, -400, 1890.40, -88.10, -54.62, 120] } });

// 17. Auto lease statement with charges/payments columns and balance due (liability).
S.push({ name: 'us_auto_lease_charges_payments', build() {
  let b = 0; const rows = [['11/01', 'MONTHLY LEASE PAYMENT DUE', 489.22, 0], ['11/01', 'SALES TAX', 36.69, 0], ['11/05', 'PAYMENT RECEIVED - ACH', 0, 525.91], ['11/20', 'LATE CHARGE REVERSAL', 0, 0.01]].map(([dt, ds, c, p]) => { b = r2(b + c - p); return { dt, ds, c, p, b }; });
  const d = new Doc();
  d.row([[40, 'Auto Lease Account Statement'], [380, 'Statement Date 11/25/2026']]);
  d.row([[40, 'Lease account 556677001'], [380, 'Payment due date 12/01/2026']]);
  d.row([[40, 'Previous balance'], [300, '0.00', 'r']]);
  d.row([[40, 'Current balance'], [300, m(b), 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [380, 'Charges', 'r'], [460, 'Payments', 'r'], [550, 'Balance', 'r']]);
  for (const r of rows) d.row([[40, r.dt], [100, r.ds], r.c ? [380, mu(r.c), 'r'] : null, r.p ? [460, mu(r.p), 'r'] : null, [550, m(r.b), 'r']]);
  return d.pages;
}, exp: { liability: true, amounts: [-489.22, -36.69, 525.91, 0.01] } });

// 18. Card with installment plan table after the activity (plan rows carry dates and three amounts).
S.push({ name: 'us_card_installment_plan_table', build() {
  const rows = [['11/02', 'BEST BUY 00012345', 1199.99], ['11/06', 'PAYMENT THANK YOU', -300.00], ['11/14', 'APPLE.COM/BILL', 9.99], ['11/20', 'PLAN FEE - LAPTOP PLAN', 13.20]];
  const prev = 820.50, nb = r2(prev + sum(rows.map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Card Statement'], [380, 'Closing Date 11/24/2026']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Payment Due Date'], [560, '12/21/2026', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Minimum Payment Due'], [560, '$112.40', 'r']]);
  d.gap(8).row([[40, 'Trans Date'], [110, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [110, ds], [560, m(a), 'r']]);
  d.gap(8).row([[40, 'Your Plans']]);
  d.row([[40, 'Plan'], [150, 'Created'], [300, 'Original amount', 'r'], [400, 'Remaining', 'r'], [560, 'Monthly payment', 'r']]);
  d.row([[40, 'LAPTOP PLAN'], [150, '11/02/2026'], [300, '1,199.99', 'r'], [400, '1,199.99', 'r'], [560, '113.20', 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [-1199.99, 300, -9.99, -13.20] } });

// 19. Checking with Transfers In / Transfers Out sections, a Reg DD fee box, no running balance.
S.push({ name: 'us_checking_transfer_sections_regdd_box', build() {
  const ins = [['11/02', 'Transfer from Savings x4471', 250], ['11/18', 'Transfer from Brokerage x0098', 1000]];
  const outs = [['11/05', 'Transfer to Savings x4471', 100], ['11/25', 'Transfer to Loan x7720', 315.40]];
  const wd = [['11/10', 'POS Debit COSTCO 0117', 188.20], ['11/22', 'Overdraft Fee', 35]];
  const open = 412.11, close = r2(open + 1250 - 415.40 - 223.20);
  const d = new Doc();
  d.row([[40, 'Regional Bank  Personal Checking ****2290'], [380, 'Statement Period 11/01/26 - 11/30/26']]);
  d.row([[40, 'Beginning Balance'], [300, mu(open), 'r']]);
  d.row([[40, 'Ending Balance'], [300, mu(close), 'r']]);
  const sec = (t, rows) => { d.gap(6).row([[40, t]]); d.row([[40, 'Date'], [100, 'Description'], [520, 'Amount', 'r']]); for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [520, mu(a), 'r']]); };
  sec('Transfers In', ins); sec('Transfers Out', outs); sec('Withdrawals and Other Debits', wd);
  d.gap(6).row([[300, 'Total for this period', 'r'], [450, 'Total year-to-date', 'r']]);
  d.row([[40, 'Total Overdraft Fees'], [300, '$35.00', 'r'], [450, '$70.00', 'r']]);
  d.row([[40, 'Total Returned Item Fees'], [300, '$0.00', 'r'], [450, '$0.00', 'r']]);
  return d.pages;
}, exp: { amounts: [250, 1000, -100, -315.40, -188.20, -35] } });

// 20. Card statement with a horizontal payment summary (labels one line, amounts next) and Amex-like card member sections.
S.push({ name: 'us_card_horizontal_summary_member_sections', build() {
  const a = [['11/03', 'WHOLEFDS MKT 10452', 132.44], ['11/09', 'LYFT *RIDE TUE 8PM', 18.75]];
  const b = [['11/12', 'NETFLIX.COM', 22.99], ['11/16', 'TARGET 00012211', 74.10]];
  const pay = [['11/14', 'AUTOPAY PAYMENT - THANK YOU', -650.00]];
  const prev = 650.00; const nb = r2(prev + sum([...a, ...b, ...pay].map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Platinum-style Card'], [380, 'Closing Date 11/24/26']]);
  d.row([[40, 'Previous Balance'], [140, 'Payments/Credits'], [250, 'New Charges'], [340, 'Fees'], [400, 'Interest Charged'], [500, 'New Balance']]);
  d.row([[40, '$' + mu(prev)], [140, '-$650.00'], [250, '+$' + mu(sum([...a, ...b].map(x => x[2])))], [340, '+$0.00'], [400, '+$0.00'], [500, '$' + mu(nb)]]);
  d.row([[40, 'Minimum Payment Due $40.00'], [300, 'Payment Due Date 12/19/26']]);
  d.gap(8).row([[40, 'Payments']]);
  d.row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, v] of pay) d.row([[40, dt], [100, ds], [560, '-$' + mu(v), 'r']]);
  d.row([[40, 'Total Payments'], [560, '-$650.00', 'r']]);
  d.gap(6).row([[40, 'New Charges']]);
  d.row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  d.row([[40, 'J SMITH  Card Ending 1-01005']]);
  for (const [dt, ds, v] of a) d.row([[40, dt], [100, ds], [560, '$' + mu(v), 'r']]);
  d.row([[40, 'A SMITH  Card Ending 1-02013']]);
  for (const [dt, ds, v] of b) d.row([[40, dt], [100, ds], [560, '$' + mu(v), 'r']]);
  d.row([[40, 'Total New Charges'], [560, '$' + mu(sum([...a, ...b].map(x => x[2]))), 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [650, -132.44, -18.75, -22.99, -74.10], printed: [-650, 132.44, 18.75, 22.99, 74.10] } });
