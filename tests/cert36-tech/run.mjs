// cert36 technical probes: realistic synthetic statements, judged with finalVerdict exactly as the page shows them.
// One line per statement: correct / flagged / SILENT, then a summary line.
import { page, row, judge, pdfPages } from './lib.mjs';

const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const d$ = v => '$' + m(v);
const results = [];
const add = r => { results.push(r); console.log(`${r.status === 'correct' ? 'correct' : r.status === 'SILENT' ? 'SILENT' : 'flagged'} ${r.name} :: ${r.note}`); };

// ------------------------------------------------------------ 1. US checking, Chase-like sections, debit card summary, daily ending balance grid
{
  const dep = [['11/03', 'Payroll Deposit ACME CORP PPD ID: 1234567', 2150.00], ['11/17', 'Payroll Deposit ACME CORP PPD ID: 1234567', 2150.00], ['11/21', 'Zelle Payment From Sam Lee 18273645', 60.00]];
  const atm = [['11/02', 'Card Purchase 11/01 Trader Joe S #123 Brooklyn NY Card 4821', 84.12], ['11/06', 'ATM Withdrawal 11/06 125 Court St Brooklyn NY Card 4821', 200.00], ['11/09', 'Card Purchase 11/08 Shell Oil 5744 Brooklyn NY Card 4821', 41.30], ['11/20', 'Recurring Card Purchase 11/20 Netflix.Com Netflix.Com CA Card 4821', 15.49]];
  const ele = [['11/04', 'Con Ed of NY Intell Ckin PPD ID: 9876543', 112.40], ['11/15', 'Chase Credit Crd Autopay PPD ID: 4760039224', 650.00], ['11/28', 'Venmo Payment 1029384756 Web ID: 3264681992', 25.00]];
  const fee = [['11/30', 'Monthly Service Fee', 12.00]];
  const open = 1834.27, sum = (a) => a.reduce((s, x) => s + x[2], 0);
  const close = open + sum(dep) - sum(atm) - sum(ele) - sum(fee);
  const C = [[40], [90], [560, 'r']];
  const sec = (title, rows, tot) => [[[40, title]], [[40, 'DATE'], [90, 'DESCRIPTION'], [560, 'AMOUNT', 'r']], ...rows.map(r => row(C, [r[0], r[1], d$(r[2])])), [[40, tot], [560, d$(sum(rows)), 'r']], null];
  const p1 = page([
    [[40, 'JPMorgan Chase Bank, N.A.'], [380, 'October 31, 2026 through November 30, 2026']],
    [[380, 'Primary Account: 000000123456789']],
    null,
    [[40, 'CHECKING SUMMARY'], [300, 'Chase Total Checking']],
    [[300, 'INSTANCES'], [560, 'AMOUNT', 'r']],
    [[40, 'Beginning Balance'], [560, d$(open), 'r']],
    [[40, 'Deposits and Additions'], [330, '3'], [560, m(sum(dep)), 'r']],
    [[40, 'ATM & Debit Card Withdrawals'], [330, '4'], [560, '-' + m(sum(atm)), 'r']],
    [[40, 'Electronic Withdrawals'], [330, '3'], [560, '-' + m(sum(ele)), 'r']],
    [[40, 'Fees'], [330, '1'], [560, '-' + m(sum(fee)), 'r']],
    [[40, 'Ending Balance'], [330, '11'], [560, d$(close), 'r']],
    null,
    ...sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions'),
    ...sec('ATM & DEBIT CARD WITHDRAWALS', atm, 'Total ATM & Debit Card Withdrawals'),
    [[40, 'ATM & DEBIT CARD SUMMARY']],
    [[40, 'Jordan Rivera Card 4821']],
    [[60, 'Total ATM Withdrawals & Debits'], [560, d$(200), 'r']],
    [[60, 'Total Card Purchases'], [560, d$(sum(atm) - 200), 'r']],
    [[60, 'Total Card Deposits & Credits'], [560, d$(0), 'r']],
    null,
    ...sec('ELECTRONIC WITHDRAWALS', ele, 'Total Electronic Withdrawals'),
    ...sec('FEES', fee, 'Total Fees'),
    [[40, 'DAILY ENDING BALANCE']],
    [[40, 'DATE'], [120, 'AMOUNT', 'r'], [200, 'DATE'], [290, 'AMOUNT', 'r'], [360, 'DATE'], [450, 'AMOUNT', 'r']],
    [[40, '11/02'], [120, m(open - 84.12), 'r'], [200, '11/03'], [290, m(open - 84.12 + 2150), 'r'], [360, '11/04'], [450, m(open - 84.12 + 2150 - 112.40), 'r']],
  ]);
  add(judge('us-chase-sections-debitcard', [p1], { kind: 'bank', amounts: [...dep.map(x => x[2]), ...atm.map(x => -x[2]), ...ele.map(x => -x[2]), ...fee.map(x => -x[2])] }));
}

// ------------------------------------------------------------ helper: running-balance bank table
function runBal(open, rows, k = 2) { let b = open; return rows.map(r => { b = Math.round((b + r[k]) * 100) / 100; return [...r, b]; }); }

// ------------------------------------------------------------ 2. Wells Fargo-like: check number column, daily balance only, checks summary list
{
  const rows = runBal(3120.55, [
    ['11/3', 'Deposit Made In A Branch/Store', 450.00, '', true], ['11/3', 'Check', -125.00, '1041', false], ['11/3', 'Purchase authorized on 11/01 Safeway #1234 Oakland CA S386305713612345 Card 7702', -63.18, '', true],
    ['11/7', 'Check', -1450.00, '1042', true], ['11/12', 'Online Transfer From Way2Save Savings xxxxxx4410 Ref #Ib0Ff2Kq3X', 300.00, '', false], ['11/12', 'PG&E Web Online 111226 3394851200 Jordan Rivera', -98.76, '', true],
    ['11/18', 'Check', -40.00, '1043', true], ['11/25', 'Gusto Pay 123456 261125 Jordan Rivera', 1985.40, '', false], ['11/25', 'Monthly Service Fee', -10.00, '', true]]);
  const C = [[40], [100], [150], [430, 'r'], [500, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Wells Fargo Everyday Checking'], [400, 'November 30, 2026']], [[40, 'Account number: 1234567890']],
    [[40, 'Statement period activity summary']],
    [[60, 'Beginning balance on 11/1'], [400, d$(3120.55), 'r']],
    [[60, 'Deposits/Additions'], [400, m(2735.40), 'r']],
    [[60, 'Withdrawals/Subtractions'], [400, '- ' + m(1786.94), 'r']],
    [[60, 'Ending balance on 11/30'], [400, d$(rows[rows.length - 1][5]), 'r']],
    null, [[40, 'Transaction history']], null,
    [[40, 'Date'], [100, 'Check'], [150, 'Description'], [430, 'Deposits/', 'r'], [500, 'Withdrawals/', 'r'], [565, 'Ending daily', 'r']],
    [[100, 'Number'], [430, 'Credits', 'r'], [500, 'Debits', 'r'], [565, 'balance', 'r']],
    ...rows.flatMap(r => {
      const desc = r[1].length > 46 ? [r[1].slice(0, 46), r[1].slice(46)] : [r[1]];
      return [row(C, [r[0], r[3], desc[0], r[2] > 0 ? m(r[2]) : '', r[2] < 0 ? m(r[2]) : '', r[4] ? m(r[5]) : '']), ...(desc[1] ? [-3, [[150, desc[1].trim()]]] : [])];
    }),
    [[40, 'Ending balance on 11/30'], [565, m(rows[rows.length - 1][5]), 'r']],
    [[40, 'Totals'], [430, d$(2735.40), 'r'], [500, d$(1786.94), 'r']],
    null,
    [[40, 'Summary of checks written (checks listed are also displayed in the preceding Transaction history)']],
    [[40, 'Number'], [120, 'Date'], [240, 'Amount', 'r']],
    [[40, '1041'], [120, '11/3'], [240, '125.00', 'r']], [[40, '1042'], [120, '11/7'], [240, '1,450.00', 'r']], [[40, '1043'], [120, '11/18'], [240, '40.00', 'r']],
    null,
    [[40, 'Monthly service fee summary']],
    [[40, 'The fee was charged because the minimum daily balance of $500.00 was not met.']],
  ]);
  add(judge('us-wf-checks-daily-balance', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 3. UK Barclays-like, 2 pages, no repeated heading, date once per day, b/f and c/f
{
  const rows1 = runBal(1204.33, [['3 Nov', 'Card Payment to Tesco Stores 3211 On 01 Nov', -42.17], ['', 'Direct Debit to Thames Water Ref: 8812345', -38.00], ['5 Nov', 'Bill Payment from J Smith Ref: Rent Share', 450.00], ['', 'Card Payment to Tfl Travel Ch On 04 Nov', -7.40], ['9 Nov', 'Direct Debit to Vodafone Ltd', -22.00], ['12 Nov', 'Cash Machine Withdrawal Barclays Islington', -60.00]]);
  const rows2 = runBal(rows1[rows1.length - 1][3], [['14 Nov', 'Card Payment to Pret A Manger On 13 Nov', -6.85], ['20 Nov', 'Received From Acme Ltd Salary', 2310.00], ['', 'Standing Order to Landlord Ref: Flat 2', -1150.00], ['28 Nov', 'Card Payment to Amazon.co.uk On 27 Nov', -24.99]]);
  const C = [[40], [90], [420, 'r'], [490, 'r'], [565, 'r']];
  const dayLast = (rs, i) => i === rs.length - 1 || rs[i + 1][0] !== '';
  const body = rs => rs.map((r, i) => row(C, [r[0], r[1], r[2] < 0 ? m(r[2]) : '', r[2] > 0 ? m(r[2]) : '', dayLast(rs, i) ? m(r[3]) : '']));
  const cf = rows1[rows1.length - 1][3], close = rows2[rows2.length - 1][3];
  const p1 = page([
    [[40, 'Barclays Bank UK PLC'], [380, 'Statement 1 Nov - 30 Nov 2026']], [[40, 'Sort Code 20-00-00  Account No 12345678']],
    [[40, 'Your balance at close of business 30 Nov 2026'], [565, '£' + m(close), 'r']],
    null,
    [[40, 'Date'], [90, 'Description'], [420, 'Money out £', 'r'], [490, 'Money in £', 'r'], [565, 'Balance £', 'r']],
    [[40, '1 Nov'], [90, 'Start balance'], [565, m(1204.33), 'r']],
    ...body(rows1),
    [[90, 'Balance carried forward'], [565, m(cf), 'r']],
    [[40, 'Page 1 of 2']],
  ]);
  const p2 = page([
    [[40, 'Barclays Bank UK PLC'], [380, 'Sort Code 20-00-00  Account No 12345678']],
    null,
    [[90, 'Balance brought forward'], [565, m(cf), 'r']],
    ...body(rows2),
    [[90, 'Balance carried forward'], [565, m(close), 'r']],
    [[40, 'Page 2 of 2']],
  ]);
  add(judge('uk-barclays-2page-bf-cf-no-repeat-heading', [p1, p2], { kind: 'bank', amounts: [...rows1, ...rows2].map(r => r[2]) }));
}

// ------------------------------------------------------------ 4. UK Lloyds-like Type column, wrapped descriptions crossing into the Type column
{
  const rows = runBal(856.02, [['02 Nov 26', 'TESCO STORES 6143', 'DEB', -31.45], ['03 Nov 26', 'BRITISH GAS SERVICES LIMITED REF 8500123456', 'DD', -64.00], ['07 Nov 26', 'ACME LTD SALARY NOV', 'BGC', 2045.11], ['10 Nov 26', 'J BLOGGS RENT FLAT 4 HIGH STREET ISLINGTON', 'SO', -900.00], ['15 Nov 26', 'TRANSFER FROM SAVINGS 30-99-50 87654321', 'FPI', 150.00], ['22 Nov 26', 'LNK SAINSBURYS ISLINGTON CD 4412', 'CPT', -40.00]], 3);
  const C = [[40], [100], [300], [400, 'r'], [480, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Lloyds Bank'], [360, 'Classic Account']], [[40, 'Sort code 30-99-50  Account number 12345678']], [[40, 'Statement period 01 November 2026 to 30 November 2026']],
    [[40, 'Balance on 01 November 2026'], [565, '£' + m(856.02), 'r']],
    [[40, 'Money In'], [565, '£' + m(2195.11), 'r']], [[40, 'Money Out'], [565, '£' + m(1035.45), 'r']],
    [[40, 'Balance on 30 November 2026'], [565, '£' + m(rows[rows.length - 1][4]), 'r']],
    null,
    [[40, 'Date'], [100, 'Description'], [300, 'Type'], [400, 'Money In (£)', 'r'], [480, 'Money Out (£)', 'r'], [565, 'Balance (£)', 'r']],
    ...rows.flatMap(r => {
      const desc = r[1].length > 30 ? [r[1].slice(0, 30), r[1].slice(30).trim()] : [r[1]];
      return [row(C, [r[0], desc[0], r[2], r[3] > 0 ? m(r[3]) : '', r[3] < 0 ? m(r[3]) : '', m(r[4])]), ...(desc[1] ? [-3, [[100, desc[1] + ' CONTINUED REFERENCE 4481']]] : [])];
    }),
  ]);
  add(judge('uk-lloyds-type-column-wraps', [p1], { kind: 'bank', amounts: rows.map(r => r[3]) }));
}

// ------------------------------------------------------------ 5. Canada RBC-like chequing, opening/closing rows in table, Interac e-Transfers
{
  const rows = runBal(2410.10, [['3 Nov', 'Interac e-Transfer - 2611030001 Jamie Wu', 120.00], ['4 Nov', 'Contactless Interac purchase - 4521 LOBLAWS 1033', -88.42], ['10 Nov', 'Payroll Deposit ACME CANADA INC', 2288.31], ['14 Nov', 'Online Banking payment - 8812 ROGERS', -95.20], ['14 Nov', 'Online Banking transfer - 4410', -500.00], ['28 Nov', 'Monthly fee', -4.00]]);
  const C = [[40], [100], [400, 'r'], [480, 'r'], [565, 'r']];
  const close = rows[rows.length - 1][3];
  const p1 = page([
    [[40, 'Royal Bank of Canada'], [360, 'From October 31, 2026 to November 30, 2026']], [[40, 'RBC Advantage Banking  Your account number: 01234-5678901']],
    [[40, 'Summary of your account for this period']],
    [[40, 'Opening balance on October 31, 2026'], [565, d$(2410.10), 'r']],
    [[40, 'Total deposits into your account'], [565, '+ ' + m(2408.31), 'r']],
    [[40, 'Total withdrawals from your account'], [565, '- ' + m(687.62), 'r']],
    [[40, 'Closing balance on November 30, 2026'], [565, '= ' + d$(close), 'r']],
    null,
    [[40, 'Details of your account activity']],
    [[40, 'Date'], [100, 'Description'], [400, 'Withdrawals ($)', 'r'], [480, 'Deposits ($)', 'r'], [565, 'Balance ($)', 'r']],
    [[40, '31 Oct'], [100, 'Opening Balance'], [565, m(2410.10), 'r']],
    ...rows.map((r, i) => row(C, [r[0] === (rows[i - 1] || [])[0] ? '' : r[0], r[1], r[2] < 0 ? m(r[2]) : '', r[2] > 0 ? m(r[2]) : '', (rows[i + 1] || [])[0] === r[0] ? '' : m(r[3])])),
    [[40, '30 Nov'], [100, 'Closing Balance'], [565, m(close), 'r']],
  ]);
  add(judge('ca-rbc-chequing-in-table-open-close', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 6. Australia CommBank-like, CR/DR balances, goes overdrawn
{
  const rows = runBal(312.40, [['01 Nov', 'Wdl ATM CBA ATM CENTRAL STN NSW 123456', -200.00], ['03 Nov', 'Direct Debit 012345 AGL SALES PTY LTD', -184.55], ['06 Nov', 'Transfer from xx4410 NetBank savings', 150.00], ['11 Nov', 'Salary ACME PTY LTD 4471', 2650.00], ['15 Nov', 'Woolworths 1044 Sydney AU Card xx2231 Value Date: 13/11/2026', -95.30], ['26 Nov', 'Account Fee', -4.00]]);
  const bal = v => '$' + m(v) + (v < 0 ? ' DR' : ' CR');
  const C = [[40], [100], [420, 'r'], [490, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Commonwealth Bank'], [380, 'Statement Period 1 Nov 2026 - 30 Nov 2026']], [[40, 'Smart Access  BSB 062-000  Account Number 1234 5678']],
    [[40, 'Opening balance'], [200, bal(312.40)], [300, 'Total debits'], [380, '$' + m(483.85)], [440, 'Total credits'], [500, '$' + m(2800)], [565, '']],
    [[40, 'Closing balance'], [200, bal(rows[rows.length - 1][3])]],
    null,
    [[40, 'Date'], [100, 'Transaction'], [420, 'Debit', 'r'], [490, 'Credit', 'r'], [565, 'Balance', 'r']],
    [[40, '01 Nov'], [100, '2026 OPENING BALANCE'], [565, bal(312.40), 'r']],
    ...rows.map(r => row(C, [r[0], r[1], r[2] < 0 ? m(r[2]) : '', r[2] > 0 ? m(r[2]) : '', bal(r[3])])),
    [[40, '30 Nov'], [100, '2026 CLOSING BALANCE'], [565, bal(rows[rows.length - 1][3]), 'r']],
  ]);
  add(judge('au-cba-cr-dr-balances-overdrawn', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 7. India HDFC-like, value date + ref columns, lakh grouping, wrapped narration, horizontal summary
{
  const inr = v => Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rows = runBal(184520.75, [['01/11/26', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-630512345678-PAYMENT FROM PHONE', '0000630512345678', '01/11/26', -486.00], ['03/11/26', 'NEFT CR-CITI0100000-ACME TECHNOLOGIES PVT LTD-SALARY NOV 2026', 'CITIN26304512345', '03/11/26', 125400.00], ['05/11/26', 'ACH D- TP ACH HDFCLTD-1234567890', '0000001234567890', '05/11/26', -32150.00], ['12/11/26', 'POS 416021XXXXXX1234 BIGBASKET', '0000630012345671', '12/11/26', -2318.40], ['20/11/26', 'ATW-416021XXXXXX1234-S1ANMU12-MUMBAI', '0000000000004471', '20/11/26', -10000.00]], 4);
  const C = [[20], [65], [243], [330], [455, 'r'], [525, 'r'], [612, 'r']];
  const close = rows[rows.length - 1][5];
  const p1 = page([
    [[30, 'HDFC BANK LIMITED'], [360, 'Statement From : 01/11/2026 To : 30/11/2026']], [[30, 'Account No : 50100123456789  A/C Open Date : 01/04/2019  IFSC : HDFC0000123']],
    null,
    [[20, 'Date'], [65, 'Narration'], [243, 'Chq./Ref.No.'], [330, 'Value Dt'], [455, 'Withdrawal Amt.', 'r'], [525, 'Deposit Amt.', 'r'], [612, 'Closing Balance', 'r']],
    ...rows.flatMap(r => { const a = r[1].slice(0, 36), b = r[1].slice(36); return [row(C, [r[0], a, r[2], r[3], r[4] < 0 ? inr(r[4]) : '', r[4] > 0 ? inr(r[4]) : '', inr(r[5])]), ...(b ? [-3, [[65, b]]] : [])]; }),
    null,
    [[30, 'STATEMENT SUMMARY :-']],
    [[30, 'Opening Balance'], [140, 'Dr Count'], [220, 'Cr Count'], [320, 'Debits'], [420, 'Credits'], [520, 'Closing Bal']],
    [[30, inr(184520.75)], [140, '4'], [220, '1'], [320, inr(44954.40)], [420, inr(125400)], [520, inr(close)]],
  ]);
  add(judge('in-hdfc-value-date-lakh-wraps', [p1], { kind: 'bank', amounts: rows.map(r => r[4]) }));
}

// ------------------------------------------------------------ 8. US Chase-like credit card: summary, sections, undated interest, YTD totals, APR table, rewards box
{
  const pay = [['11/12', 'Payment Thank You-Mobile', -650.00]], cred = [['11/14', 'AMAZON MKTPL*RT4KD92J1 Amzn.com/bill WA (RETURN)', -23.99]];
  const pur = [['11/02', 'UBER   *TRIP HELP.UBER.COM CA', 18.40], ['11/05', 'WHOLEFDS BRK 10234 BROOKLYN NY', 96.12], ['11/09', 'DELTA AIR 0062312345678 ATLANTA GA', 412.60], ['11/20', 'SPOTIFY USA 877-7781161 NY', 11.99]];
  const interest = 14.07, open = 1288.45;
  const sum = a => a.reduce((s, x) => s + x[2], 0);
  const close = Math.round((open + sum(pay) + sum(cred) + sum(pur) + interest) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const p1 = page([
    [[40, 'Chase Sapphire Preferred'], [360, 'Opening/Closing Date 10/27/26 - 11/26/26']],
    [[40, 'ACCOUNT SUMMARY'], [360, 'PAYMENT INFORMATION']],
    [[40, 'Account Number: XXXX XXXX XXXX 4417'], [360, 'New Balance'], [560, d$(close), 'r']],
    [[40, 'Previous Balance'], [250, d$(open), 'r'], [360, 'Payment Due Date'], [560, '12/21/26', 'r']],
    [[40, 'Payment, Credits'], [250, '-' + d$(673.99), 'r'], [360, 'Minimum Payment Due'], [560, d$(40), 'r']],
    [[40, 'Purchases'], [250, '+' + d$(sum(pur)), 'r']],
    [[40, 'Cash Advances'], [250, d$(0), 'r']], [[40, 'Balance Transfers'], [250, d$(0), 'r']], [[40, 'Fees Charged'], [250, d$(0), 'r']],
    [[40, 'Interest Charged'], [250, '+' + d$(interest), 'r']],
    [[40, 'New Balance'], [250, d$(close), 'r']],
    [[40, 'Credit Limit'], [250, d$(15000), 'r']], [[40, 'Available Credit'], [250, d$(15000 - close), 'r']],
    null,
    [[40, 'ULTIMATE REWARDS SUMMARY']],
    [[40, 'Previous points balance'], [250, '48,211', 'r']], [[40, '+ 1 Pt/$1 earned on all purchases'], [250, '539', 'r']], [[40, 'Total points available for redemption'], [250, '48,750', 'r']],
    null,
    [[40, 'ACCOUNT ACTIVITY']],
    [[40, 'Date of'], [100, 'Merchant Name or Transaction Description'], [560, '$ Amount', 'r']], [[40, 'Transaction']],
    [[40, 'PAYMENTS AND OTHER CREDITS']], ...[...pay, ...cred].map(r => row(C, [r[0], r[1], '-' + m(r[2])])),
    [[40, 'PURCHASE']], ...pur.map(r => row(C, [r[0], r[1], m(r[2])])),
    [[40, 'INTEREST CHARGED']], [[100, 'PURCHASE INTEREST CHARGE'], [560, m(interest), 'r']], [[100, 'TOTAL INTEREST FOR THIS PERIOD'], [560, d$(interest), 'r']],
    null,
    [[40, '2026 Totals Year-to-Date']], [[40, 'Total fees charged in 2026'], [300, d$(0), 'r']], [[40, 'Total interest charged in 2026'], [300, d$(102.55), 'r']],
    null,
    [[40, 'INTEREST CHARGES']],
    [[40, 'Balance Type'], [200, 'Annual Percentage Rate (APR)'], [380, 'Balance Subject To Interest Rate'], [560, 'Interest Charges', 'r']],
    [[40, 'PURCHASES']], [[40, 'Purchases'], [200, '21.49%(v)(d)'], [380, d$(796.20)], [560, d$(interest), 'r']],
    [[40, 'CASH ADVANCES']], [[40, 'Cash Advances'], [200, '29.99%(v)(d)'], [380, '- 0 -'], [560, '- 0 -', 'r']],
  ]);
  add(judge('us-chase-card-sections-rewards-apr', [p1], { kind: 'card', amounts: [...pay, ...cred, ...pur].map(r => -(-r[2])).map((v, i) => i < 2 ? v : v).concat([interest]) }));
}

// ------------------------------------------------------------ 9. Amex-like: horizontal summary, cardmember subsections, Plan It, foreign currency lines
{
  const pays = [['11/05/26', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1210.40]];
  const ch1 = [['10/29/26', 'UBER TRIP HELP.UBER.COM CA', 31.22], ['11/02/26', 'HOTEL LISBOA LISBON PRT', 245.67], ['11/10/26', 'BLUE BOTTLE COFFEE OAKLAND CA', 8.75]];
  const ch2 = [['11/04/26', 'APPLE.COM/BILL 866-712-7753 CA', 2.99], ['11/18/26', 'TST* SOUTHSIDE BBQ AUSTIN TX', 64.30]];
  const fees = [['11/26/26', 'PLAN FEE - PLAN IT 0001 BEST BUY', 1.73]];
  const sum = a => a.reduce((s, x) => s + x[2], 0);
  const open = 1210.40, newCh = sum(ch1) + sum(ch2), close = Math.round((open + sum(pays) + newCh + sum(fees)) * 100) / 100;
  const C = [[40], [120], [560, 'r']];
  const p1 = page([
    [[40, 'Blue Cash Preferred® Card'], [380, 'Closing Date 11/26/26'], [380, '']], [[40, 'Jordan Rivera  Account Ending 7-81003']],
    [[40, 'New Balance'], [200, d$(close)], [380, 'Minimum Payment Due'], [520, d$(40)]],
    [[40, 'Payment Due Date'], [200, '12/21/26']],
    null,
    [[40, 'Account Summary']],
    [[40, 'Previous Balance'], [140, 'Payments/Credits'], [250, 'New Charges'], [340, 'Fees'], [420, 'Interest Charged'], [520, 'New Balance']],
    [[40, d$(open)], [140, '-' + d$(1210.40)], [250, '+' + d$(newCh)], [340, '+' + d$(sum(fees))], [420, '+$0.00'], [520, '= ' + d$(close)]],
    null,
    [[40, 'Detail'], [300, '*Indicates posting date']],
    [[40, 'Payments'], [560, 'Amount', 'r']],
    ...pays.map(r => row(C, [r[0] + '*', r[1], '-' + d$(r[2])])),
    null,
    [[40, 'New Charges']],
    [[40, 'Summary'], [560, 'Total', 'r']],
    [[40, 'Jordan Rivera Card Ending 7-81003'], [560, d$(sum(ch1)), 'r']],
    [[40, 'Sam Rivera Card Ending 7-82001'], [560, d$(sum(ch2)), 'r']],
    null,
    [[40, 'Detail']],
    [[40, 'Jordan Rivera'], [200, 'Card Ending 7-81003'], [560, 'Amount', 'r']],
    row(C, [ch1[0][0], ch1[0][1], d$(ch1[0][2])]),
    row(C, [ch1[1][0], ch1[1][1], d$(ch1[1][2])]), [[120, 'EURO 210.00 x 1.169857 (Exchange Rate)']], [[120, 'Foreign Spend Amount: 210.00 Euro  Commission Amount: 0.00']],
    row(C, [ch1[2][0], ch1[2][1], d$(ch1[2][2])]),
    [[40, 'Sam Rivera'], [200, 'Card Ending 7-82001'], [560, 'Amount', 'r']],
    ...ch2.map(r => row(C, [r[0], r[1], d$(r[2])])),
    null,
    [[40, 'Fees']], ...fees.map(r => row(C, [r[0], r[1], d$(r[2])])), [[40, 'Total Fees for this Period'], [560, d$(sum(fees)), 'r']],
    null,
    [[40, 'Interest Charged']], [[40, 'Total Interest Charged for this Period'], [560, d$(0), 'r']],
    null,
    [[40, 'Plan It'], [200, 'Plan 0001  BEST BUY  Created 08/14/26  Original Principal $1,199.99  Remaining Principal $899.99  Monthly Payment $101.73']],
  ]);
  add(judge('us-amex-horizontal-cardmembers-planit-fx', [p1], { kind: 'card', amounts: [...pays, ...ch1, ...ch2, ...fees].map(r => r[2]) }));
}

// ------------------------------------------------------------ 10. Store card (Synchrony-like): all amounts positive, sections, promo financing table
{
  const pays = [['11/08', 'PAYMENT - THANK YOU', 150.00]];
  const pur = [['10/30', 'AMAZON.COM*2K4LP03J2 AMZN.COM/BILL WA', 64.99], ['11/11', 'AMAZON.COM*9R1TT77Q0 AMZN.COM/BILL WA', 129.50], ['11/24', 'PRIME VIDEO*2X0LK AMZN.COM/BILL WA', 5.99]];
  const sum = a => a.reduce((s, x) => s + x[2], 0);
  const open = 842.17, close = Math.round((open - 150 + sum(pur)) * 100) / 100;
  const C = [[40], [90], [480], [560, 'r']];
  const p1 = page([
    [[40, 'Amazon Store Card'], [380, 'Statement Closing Date 11/27/2026']], [[40, 'Account Number ending in 6621']],
    [[40, 'Summary of Account Activity'], [330, 'Payment Information']],
    [[40, 'Previous Balance'], [250, d$(open), 'r'], [330, 'New Balance'], [560, d$(close), 'r']],
    [[40, '- Payments'], [250, d$(150), 'r'], [330, 'Total Minimum Payment Due'], [560, d$(35), 'r']],
    [[40, '- Other Credits'], [250, d$(0), 'r'], [330, 'Payment Due Date'], [560, 'December 22, 2026', 'r']],
    [[40, '+ Purchases/Debits'], [250, d$(sum(pur)), 'r']],
    [[40, '+ Interest Charged'], [250, d$(0), 'r']],
    [[40, '= New Balance'], [250, d$(close), 'r']],
    [[40, 'Credit Limit'], [250, d$(3000), 'r']],
    null,
    [[40, 'Transaction Detail']],
    [[40, 'Tran Date'], [90, 'Reference #'], [180, 'Description'], [560, 'Amount', 'r']],
    [[40, 'Payments']], ...pays.map(r => row([[40], [90], [180], [560, 'r']], [r[0], 'P9283712HX', r[1], m(r[2])])), [[40, 'Total Payments'], [560, d$(150), 'r']],
    [[40, 'Purchases and Other Debits']], ...pur.map((r, i) => row([[40], [90], [180], [560, 'r']], [r[0], '55432' + i + '18KX', r[1], m(r[2])])), [[40, 'Total Purchases and Other Debits'], [560, d$(sum(pur)), 'r']],
    null,
    [[40, 'Promotional Financing Summary']],
    [[40, 'Promotion Description'], [220, 'Expiration Date'], [330, 'Promotional Balance'], [450, 'Accrued Deferred Interest']],
    [[40, '12 MONTHS NO INTEREST IF PAID IN FULL'], [220, '09/14/2027'], [330, d$(412.50)], [450, d$(38.21)]],
    [[40, 'Total Fees Charged This Period'], [560, d$(0), 'r']], [[40, 'Total Interest Charged This Period'], [560, d$(0), 'r']],
  ]);
  add(judge('us-store-card-all-positive-promo-table', [p1], { kind: 'card', amounts: [-150, ...pur.map(r => r[2])] }));
}

// ------------------------------------------------------------ 11. Secured card with cash back box printed under the transactions
{
  const rows = [['11/03', 'PAYMENT RECEIVED - THANK YOU', -100.00], ['11/06', 'SAFEWAY #1499 SEATTLE WA', 54.20], ['11/15', 'SHELL OIL 5744 SEATTLE WA', 38.75], ['11/22', 'TARGET 00012345 SEATTLE WA', 22.10]];
  const open = 212.66, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const p1 = page([
    [[40, 'Discover it® Secured Credit Card'], [380, 'Open to Close Date: 10/24/2026 - 11/23/2026']],
    [[40, 'Account Summary']],
    [[40, 'Previous Balance'], [300, d$(open), 'r']], [[40, 'Payments and Credits'], [300, '-' + d$(100), 'r']], [[40, 'Purchases'], [300, '+' + d$(115.05), 'r']],
    [[40, 'New Balance'], [300, d$(close), 'r']], [[40, 'Minimum Payment Due'], [300, d$(35), 'r']], [[40, 'Payment Due Date'], [300, '12/20/2026', 'r']],
    [[40, 'Credit Line'], [300, d$(500), 'r']], [[40, 'Security Deposit'], [300, d$(500), 'r']],
    null,
    [[40, 'Transactions']],
    [[40, 'Trans. date'], [100, 'Purchases'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], r[2] < 0 ? '-' + d$(r[2]) : d$(r[2])])),
    [[40, 'Total Fees for this Period'], [560, d$(0), 'r']],
    null,
    [[40, 'Cashback Bonus®']],
    [[40, 'Opening Balance'], [560, d$(12.40), 'r']],
    [[40, 'Earned this period'], [560, d$(1.15), 'r']],
    [[40, 'Redeemed this period'], [560, '-' + d$(0), 'r']],
    [[40, 'Cashback Bonus balance'], [560, d$(13.55), 'r']],
  ]);
  add(judge('us-secured-card-cashback-box-after-table', [p1], { kind: 'card', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 12. Corporate card, several cardholders, per-cardholder totals, company summary
{
  const a = [['11/02', '11/03', 'MARRIOTT CHICAGO DOWNTOWN', 412.88], ['11/03', '11/04', 'UNITED AIRLINES 0162345', 586.20]];
  const b = [['11/05', '11/06', 'STAPLES 00123 BOSTON MA', 89.47], ['11/14', '11/15', 'AMAZON WEB SERVICES', 231.04], ['11/16', '11/17', 'STAPLES 00123 BOSTON MA CREDIT', -12.99]];
  const pay = [['11/10', '11/10', 'PAYMENT - THANK YOU', -2104.55]];
  const sum = x => x.reduce((s, r) => s + r[3], 0);
  const open = 2104.55, close = Math.round((open + sum(a) + sum(b) + sum(pay)) * 100) / 100;
  const C = [[40], [90], [140], [560, 'r']];
  const line = r => row(C, [r[0], r[1], r[2], r[3] < 0 ? m(r[3]) + ' CR' : m(r[3])]);
  const p1 = page([
    [[40, 'U.S. Bank Corporate Card'], [380, 'Statement Date 11/25/2026']], [[40, 'Company: Northwind Traders LLC  Account: XXXX-XXXX-XXXX-0001']],
    [[40, 'Company Summary']],
    [[40, 'Previous Balance'], [300, d$(open), 'r']], [[40, 'Payments'], [300, m(2104.55) + ' CR', 'r']], [[40, 'Purchases and Other Charges'], [300, d$(sum(a) + sum(b) + 12.99), 'r']], [[40, 'Credits'], [300, m(12.99) + ' CR', 'r']],
    [[40, 'New Balance'], [300, d$(close), 'r']], [[40, 'Payment Due Date'], [300, '12/20/2026', 'r']], [[40, 'Credit Limit'], [300, d$(25000), 'r']],
    null,
    [[40, 'Company Payments']],
    [[40, 'Post'], [90, 'Tran'], [140, 'Transaction Description'], [560, 'Amount', 'r']], [[40, 'Date'], [90, 'Date']],
    ...pay.map(line),
    null,
    [[40, 'Cardholder: ALEX MORGAN  Card Ending 4410']],
    [[40, 'Post'], [90, 'Tran'], [140, 'Transaction Description'], [560, 'Amount', 'r']], [[40, 'Date'], [90, 'Date']],
    ...a.map(line), [[140, 'Total for ALEX MORGAN'], [560, d$(sum(a)), 'r']],
    null,
    [[40, 'Cardholder: PRIYA SHAH  Card Ending 4428']],
    [[40, 'Post'], [90, 'Tran'], [140, 'Transaction Description'], [560, 'Amount', 'r']], [[40, 'Date'], [90, 'Date']],
    ...b.map(line), [[140, 'Total for PRIYA SHAH'], [560, d$(sum(b)), 'r']],
  ]);
  add(judge('us-corporate-card-cardholders-cr', [p1], { kind: 'card', amounts: [...pay, ...a, ...b].map(r => r[3]) }));
}

// ------------------------------------------------------------ 13. PNC Virtual Wallet-like combined Spend / Reserve / Growth, no running balance, wallet totals
{
  const spend = [['11/03', 'ACH Credit ACME CORP PAYROLL', 1800.00], ['11/05', 'Debit Card Purchase TRADER JOES 552', -73.40], ['11/12', 'Online Transfer To Growth XXXXX5678', -200.00], ['11/20', 'ACH Web DUKE ENERGY 1234', -121.15]];
  const growth = [['11/12', 'Online Transfer From Spend XXXXX1234', 200.00], ['11/30', 'Interest Payment', 0.84]];
  const sum = x => x.reduce((s, r) => s + r[2], 0);
  const so = 1503.22, go = 5020.00, sc = Math.round((so + sum(spend)) * 100) / 100, gc = Math.round((go + sum(growth)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const sec = (title, rows) => [[[40, title]], [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']], ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])])), null];
  const p1 = page([
    [[40, 'PNC Bank  Virtual Wallet Statement'], [380, 'For the period 11/01/2026 to 11/30/2026']],
    [[40, 'Virtual Wallet Balance Summary']],
    [[40, 'Spend  Account Number: XX-XXXX-1234'], [300, 'Beginning balance'], [420, d$(so), 'r'], [460, 'Ending balance'], [570, d$(sc), 'r']],
    [[40, 'Growth  Account Number: XX-XXXX-5678'], [300, 'Beginning balance'], [420, d$(go), 'r'], [460, 'Ending balance'], [570, d$(gc), 'r']],
    [[40, 'Total Virtual Wallet'], [300, 'Total beginning balance'], [420, d$(so + go), 'r'], [460, 'Total ending balance'], [570, d$(sc + gc), 'r']],
    null,
    [[40, 'Spend Activity Detail']],
    ...sec('Deposits and Other Additions / Withdrawals and Other Subtractions', spend),
    [[40, 'Growth Activity Detail']],
    ...sec('Deposits and Other Additions / Withdrawals and Other Subtractions', growth),
  ]);
  add(judge('us-pnc-virtual-wallet-spend-growth-merged', [p1], { kind: 'bank', amounts: spend.map(r => r[2]) }));
}

// ------------------------------------------------------------ 14. Credit union: share savings + share draft with running balances, ID suffixes
{
  const sav = runBal(500.00, [['11/01', 'Deposit Dividend 0.050%', 0.02], ['11/15', 'Withdrawal Transfer To Share Draft 0010', -100.00]]);
  const chk = runBal(820.10, [['11/03', 'Withdrawal POS #123456 KROGER #412', -66.32], ['11/15', 'Deposit Transfer From Share 0001', 100.00], ['11/21', 'Withdrawal ACH CAPITAL ONE TYPE: ONLINE PMT', -250.00]]);
  const C = [[40], [100], [420, 'r'], [565, 'r']];
  const sec = (title, open, rows) => [[[40, title]], [[40, 'Date'], [100, 'Transaction Description'], [420, 'Amount', 'r'], [565, 'Balance', 'r']], [[40, '11/01'], [100, 'Beginning Balance'], [565, m(open), 'r']], ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2]), m(r[3])])), [[40, '11/30'], [100, 'Ending Balance'], [565, m(rows[rows.length - 1][3]), 'r']], null];
  const p1 = page([
    [[40, 'Lakeside Federal Credit Union'], [380, 'Statement Period 11/01/2026 - 11/30/2026']], [[40, 'Member Number 0045123']],
    null,
    ...sec('ID 0001 PRIMARY SHARE SAVINGS', 500.00, sav),
    ...sec('ID 0010 SHARE DRAFT CHECKING', 820.10, chk),
  ]);
  add(judge('cu-share-savings-and-draft', [p1], { kind: 'bank', amounts: sav.map(r => r[2]) }));
}

// ------------------------------------------------------------ 15. Bank statement, signed amount, no balance column, relationship box with linked credit card + auto loan
{
  const rows = [['11/02', 'Mobile Deposit', 250.00], ['11/04', 'ACME CORP DIR DEP', 1620.45], ['11/06', 'POS DEBIT CVS/PHARMACY #0921', -18.66], ['11/10', 'ONLINE PMT CAPITAL ONE VISA', -300.00], ['11/12', 'AUTO LOAN PAYMENT 5555', -389.21], ['11/19', 'VENMO CASHOUT', 85.00], ['11/25', 'POS DEBIT SHELL 5744', -44.10]];
  const open = 912.30, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const p1 = page([
    [[40, 'Regional Bank'], [380, 'Statement Period 11/01/2026 - 11/30/2026']],
    [[40, 'Relationship Summary']],
    [[40, 'Essential Checking ...1234'], [300, 'Ending balance'], [560, d$(close), 'r']],
    [[40, 'Visa Signature Credit Card ...9876'], [300, 'Minimum payment due'], [560, d$(35), 'r']],
    [[40, 'Visa Signature Credit Card ...9876'], [300, 'Payment due date'], [560, '12/15/2026', 'r']],
    [[40, 'Auto Loan ...5555'], [300, 'Principal balance'], [560, d$(12345.67), 'r']],
    null,
    [[40, 'Essential Checking ...1234']],
    [[40, 'Beginning balance'], [560, d$(open), 'r']], [[40, 'Ending balance'], [560, d$(close), 'r']],
    [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])])),
  ]);
  add(judge('us-bank-linked-card-and-loan-box', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 16. Neobank cash account (no bank words) with Credit Builder secured card box
{
  const rows = [['Nov 01', 'ACME CORP DIR DEP', 1410.22], ['Nov 03', 'SPOTIFY P1A2B3C4', -11.99], ['Nov 05', 'SSA TREAS 310 XXSOC SEC', 940.00], ['Nov 09', 'MOVE TO CREDIT BUILDER', -200.00], ['Nov 14', 'WALMART SUPERCENTER 4421', -87.35], ['Nov 20', 'VENMO CASHOUT', 60.00]];
  const open = 104.90, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [120], [560, 'r']];
  const p1 = page([
    [[40, 'Brightside Cash Account Statement'], [380, 'November 1, 2026 - November 30, 2026']],
    [[40, 'Opening balance'], [560, d$(open), 'r']], [[40, 'Closing balance'], [560, d$(close), 'r']],
    null,
    [[40, 'Credit Builder Secured Visa ending 0042']],
    [[40, 'Statement balance'], [560, d$(200), 'r']], [[40, 'Minimum payment due'], [560, d$(0), 'r']], [[40, 'Payment due date'], [560, 'Dec 15, 2026', 'r']],
    null,
    [[40, 'Transactions']],
    [[40, 'Date'], [120, 'Description'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '+') + d$(r[2])])),
  ]);
  add(judge('neobank-cash-account-credit-builder-box', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 17. Auto finance contract with running balance (no loan words)
{
  const rows = runBal(18422.10, [['11/01', 'Finance charge', 98.44], ['11/05', 'Payment received - ACH', -455.12], ['11/20', 'Late charge waived', 0.00]].filter(r => r[2] !== 0));
  const C = [[40], [100], [420, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Velocity Auto Finance'], [380, 'Statement Date 11/30/2026']], [[40, 'Vehicle: 2023 Honda CR-V  Contract ending 7781']],
    [[40, 'Contract balance as of 10/31/2026'], [565, d$(18422.10), 'r']],
    null,
    [[40, 'Date'], [100, 'Activity'], [420, 'Amount', 'r'], [565, 'Balance', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], m(r[2]), m(r[3])])),
  ]);
  add(judge('auto-finance-running-balance', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) /* balance view: charges +, payment - (convention is ambiguous for loans) */ }));
}

// ------------------------------------------------------------ 18. Savings with pending section after posted rows, interest summary lines
{
  const rows = runBal(10250.00, [['11/04', 'Transfer from Checking ...1234', 500.00], ['11/18', 'Withdrawal to Checking ...1234', -1200.00], ['11/30', 'Interest Paid', 37.62]]);
  const C = [[40], [100], [420, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Ally Bank  Online Savings Account ••••4410'], [380, 'Statement Period 11/01/2026 - 11/30/2026']],
    [[40, 'Beginning Balance'], [565, d$(10250), 'r']], [[40, 'Ending Balance'], [565, d$(rows[2][3]), 'r']],
    [[40, 'Annual Percentage Yield Earned'], [565, '4.20%', 'r']], [[40, 'Interest Paid This Period'], [565, d$(37.62), 'r']], [[40, 'Interest Paid Year-to-Date'], [565, d$(398.01), 'r']],
    null,
    [[40, 'Activity']],
    [[40, 'Date'], [100, 'Description'], [420, 'Amount', 'r'], [565, 'Balance', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + d$(r[2]), d$(r[3])])),
    null,
    [[40, 'Pending Transactions']],
    [[40, 'Date'], [100, 'Description'], [420, 'Amount', 'r']],
    [[40, '11/30'], [100, 'Transfer from Checking ...1234'], [420, '$250.00', 'r']],
  ]);
  add(judge('savings-pending-after-posted-interest-lines', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 19. India HDFC credit card: Cr marks, reward points column, horizontal summary
{
  const rows = [['02/11/2026', 'SWIGGY BANGALORE', 12, 486.00], ['05/11/2026', 'PAYMENT RECEIVED - NETBANKING (Ref# 00000123)', 0, -18250.00], ['09/11/2026', 'AMAZON PAY INDIA BANGALORE', 64, 3199.00], ['14/11/2026', 'IRCTC WEB NEW DELHI', 21, 1062.40], ['21/11/2026', 'REFUND AMAZON PAY INDIA', -8, -499.00]];
  const inr = v => Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const open = 18250.00, close = Math.round((open + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  const C = [[40], [130], [430, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'HDFC Bank Credit Card Statement'], [380, 'Statement Date: 25/11/2026']], [[40, 'Card No: 4321 XXXX XXXX 1234']],
    [[40, 'Payment Due Date'], [200, 'Total Dues'], [330, 'Minimum Amount Due']], [[40, '15/12/2026'], [200, inr(close)], [330, inr(200)]],
    [[40, 'Credit Limit'], [200, 'Available Credit Limit']], [[40, inr(150000)], [200, inr(150000 - close)]],
    null,
    [[40, 'Account Summary']],
    [[40, 'Opening Balance'], [150, 'Payment/Credits'], [270, 'Purchase/Debits'], [390, 'Finance Charges'], [500, 'Total Dues']],
    [[40, inr(open)], [150, inr(18749)], [270, inr(4747.40)], [390, inr(0)], [500, inr(close)]],
    null,
    [[40, 'Domestic Transactions']],
    [[40, 'Date'], [130, 'Transaction Description'], [430, 'Reward Points', 'r'], [565, 'Amount (in Rs.)', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], r[2] ? String(r[2]) : '', inr(r[3]) + (r[3] < 0 ? ' Cr' : '')])),
  ]);
  add(judge('in-hdfc-card-cr-marks-reward-points', [p1], { kind: 'card', amounts: rows.map(r => r[3]) }));
}

// ------------------------------------------------------------ 20. Reserve line of credit attached to checking: Advances / Payments / Balance owed
{
  const rows = runBal(1500.00, [['11/03', 'Overdraft Protection Advance', 220.00], ['11/15', 'Payment From Checking', -300.00], ['11/30', 'Interest Charge', 22.81]]);
  const C = [[40], [100], [400, 'r'], [480, 'r'], [565, 'r']];
  const p1 = page([
    [[40, 'Citizens Bank  Checking Plus Reserve Line Statement'], [380, 'Statement Period 11/01/2026 - 11/30/2026']],
    [[40, 'Credit limit'], [300, d$(5000), 'r']], [[40, 'Previous balance'], [300, d$(1500), 'r']], [[40, 'New balance'], [300, d$(rows[2][3]), 'r']], [[40, 'Minimum payment due'], [300, d$(50), 'r']],
    null,
    [[40, 'Date'], [100, 'Description'], [400, 'Advances', 'r'], [480, 'Payments', 'r'], [565, 'Balance', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], r[2] > 0 ? m(r[2]) : '', r[2] < 0 ? m(r[2]) : '', m(r[3])])),
  ]);
  add(judge('reserve-line-advances-payments-balance', [p1], { kind: 'card', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 21. Multi-page card, repeated heading, continued lines, foreign fees, newest first
{
  const p1rows = [['11/24', 'COSTCO WHSE #0123 SEATTLE WA', 212.44], ['11/21', 'FOREIGN TRANSACTION FEE', 3.12], ['11/20', 'BOOKING.COM AMSTERDAM NLD', 104.10], ['11/18', 'ONLINE PAYMENT - THANK YOU', -900.00]];
  const p2rows = [['11/11', 'STARBUCKS STORE 1234 SEATTLE WA', 6.45], ['11/06', 'REI #11 SEATTLE WA', 89.95], ['11/02', 'REI #11 SEATTLE WA RETURN', -45.00]];
  const all = [...p1rows, ...p2rows];
  const open = 1150.00, close = Math.round((open + all.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const head = [[40, 'Trans Date'], [100, 'Description'], [560, 'Amount', 'r']];
  const p1 = page([
    [[40, 'Capital One  Quicksilver Card ending in 3301'], [380, 'Oct 26, 2026 - Nov 25, 2026']],
    [[40, 'Previous Balance'], [300, d$(open), 'r']], [[40, 'New Balance'], [300, d$(close), 'r']], [[40, 'Minimum Payment Due'], [300, d$(41), 'r']], [[40, 'Payment Due Date'], [300, 'Dec 20, 2026', 'r']],
    null, [[40, 'Transactions']], head,
    ...p1rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '- ' : '') + d$(r[2])])),
    [[40, 'Continued on next page']],
  ]);
  const p2 = page([
    [[40, 'Capital One  Quicksilver Card ending in 3301'], [380, 'Page 2 of 3']],
    [[40, 'Transactions (Continued)']], head,
    ...p2rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '- ' : '') + d$(r[2])])),
    [[40, 'Total Transactions for This Period'], [560, d$(all.reduce((s, r) => s + r[2], 0)), 'r']],
  ]);
  add(judge('us-capone-card-2page-repeated-heading-newest-first', [p1, p2], { kind: 'card', amounts: all.map(r => r[2]) }));
}


// ------------------------------------------------------------ 13b/13c. Combined checking + savings, masked numbers with dashes; with and without a total line
for (const withTotal of [true, false]) {
  const chk = [['11/03', 'ACH Credit ACME CORP PAYROLL', 1800.00], ['11/05', 'Debit Card Purchase TRADER JOES 552', -73.40], ['11/12', 'Online Transfer To Savings XX-XXXX-5678', -200.00], ['11/20', 'ACH Web DUKE ENERGY 1234', -121.15]];
  const sav = [['11/12', 'Online Transfer From Checking XX-XXXX-1234', 200.00], ['11/30', 'Interest Payment', 0.84]];
  const sum = x => x.reduce((s, r) => s + r[2], 0);
  const so = 1503.22, go = 5020.00, sc = Math.round((so + sum(chk)) * 100) / 100, gc = Math.round((go + sum(sav)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const sec = rows => [[[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']], ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])])), null];
  const p1 = page([
    [[40, 'Combined Statement of Accounts'], [380, 'For the period 11/01/2026 to 11/30/2026']],
    [[40, 'Performance Checking  Account Number: XX-XXXX-1234'], [300, 'Beginning balance'], [420, d$(so), 'r'], [460, 'Ending balance'], [570, d$(sc), 'r']],
    [[40, 'Performance Savings  Account Number: XX-XXXX-5678'], [300, 'Beginning balance'], [420, d$(go), 'r'], [460, 'Ending balance'], [570, d$(gc), 'r']],
    ...(withTotal ? [[[40, 'Total of all accounts'], [300, 'Total beginning balance'], [420, d$(so + go), 'r'], [460, 'Total ending balance'], [570, d$(sc + gc), 'r']]] : []),
    null,
    [[40, 'Performance Checking Activity']], ...sec(chk),
    [[40, 'Performance Savings Activity']], ...sec(sav),
  ]);
  add(judge('us-combined-checking-savings-dashed-numbers' + (withTotal ? '-with-total' : '-no-total'), [p1], { kind: 'bank', amounts: chk.map(r => r[2]) }));
}

// ------------------------------------------------------------ 9b. Amex-like with a Date / Description / Amount heading in the detail
{
  const rows = [['11/05/26*', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1210.40], ['10/29/26', 'UBER TRIP HELP.UBER.COM CA', 31.22], ['11/02/26', 'HOTEL LISBOA LISBON PRT', 245.67], ['11/10/26', 'BLUE BOTTLE COFFEE OAKLAND CA', 8.75], ['11/26/26', 'PLAN FEE - PLAN IT 0001 BEST BUY', 1.73]];
  const open = 1210.40, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [120], [560, 'r']];
  const p1 = page([
    [[40, 'Platinum Card®'], [380, 'Closing Date 11/26/26']],
    [[40, 'New Balance'], [200, d$(close)], [380, 'Minimum Payment Due'], [520, d$(40)]], [[40, 'Payment Due Date'], [200, '12/21/26']],
    [[40, 'Previous Balance'], [140, 'Payments/Credits'], [250, 'New Charges'], [340, 'Fees'], [420, 'Interest Charged'], [520, 'New Balance']],
    [[40, d$(open)], [140, '-' + d$(1210.40)], [250, '+' + d$(285.64)], [340, '+' + d$(1.73)], [420, '+$0.00'], [520, '= ' + d$(close)]],
    null,
    [[40, 'Date'], [120, 'Description'], [560, 'Amount', 'r']],
    [[40, 'Payments']], row(C, [rows[0][0], rows[0][1], '-' + d$(rows[0][2])]),
    [[40, 'New Charges']], ...rows.slice(1, 4).map(r => row(C, [r[0], r[1], d$(r[2])])), -3, [[120, 'EURO 210.00 x 1.169857 (Exchange Rate)']],
    [[40, 'Fees']], row(C, [rows[4][0], rows[4][1], d$(rows[4][2])]), [[40, 'Total Fees for this Period'], [560, d$(1.73), 'r']],
    [[40, 'Plan It'], [200, 'Plan 0001  BEST BUY  Original Principal $1,199.99  Remaining Principal $899.99  Monthly Payment $101.73']],
  ]);
  add(judge('us-amex-with-heading-fx-planit', [p1], { kind: 'card', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 16b. Neobank boundary: same as 16 but the paycheck says PAYROLL
{
  const rows = [['Nov 01', 'ACME CORP PAYROLL', 1410.22], ['Nov 03', 'SPOTIFY P1A2B3C4', -11.99], ['Nov 09', 'MOVE TO CREDIT BUILDER', -200.00], ['Nov 14', 'WALMART SUPERCENTER 4421', -87.35]];
  const open = 104.90, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [120], [560, 'r']];
  const p1 = page([
    [[40, 'Brightside Cash Account Statement'], [380, 'November 1, 2026 - November 30, 2026']],
    [[40, 'Opening balance'], [560, d$(open), 'r']], [[40, 'Closing balance'], [560, d$(close), 'r']],
    [[40, 'Credit Builder Secured Visa ending 0042']], [[40, 'Minimum payment due'], [560, d$(0), 'r']], [[40, 'Payment due date'], [560, 'Dec 15, 2026', 'r']],
    null, [[40, 'Date'], [120, 'Description'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '+') + d$(r[2])])),
  ]);
  add(judge('neobank-cash-account-credit-builder-payroll-word', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}


// ------------------------------------------------------------ 16c. Online bank, Visa Debit mention (weak card clue), totals reconcile, plain deposit wording
{
  const rows = [['11/02', 'GUSTO DIR DEP NORTHWIND', 1322.18], ['11/04', 'NETFLIX.COM 866-579-7172', -15.49], ['11/09', 'IRS TREAS 310 TAX REF', 412.00], ['11/12', 'WHOLE FOODS MKT 10234', -64.20], ['11/20', 'ATM WITHDRAWAL 7-ELEVEN', -60.00]];
  const open = 220.15, close = Math.round((open + rows.reduce((s, r) => s + r[2], 0)) * 100) / 100;
  const C = [[40], [100], [560, 'r']];
  const p1 = page([
    [[40, 'Northstar Online Bank  Statement'], [380, 'Statement period 11/01/2026 - 11/30/2026']],
    [[40, 'Your Visa Debit ending 7731']],
    [[40, 'Opening balance'], [560, d$(open), 'r']], [[40, 'Closing balance'], [560, d$(close), 'r']],
    null, [[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])])),
  ]);
  add(judge('online-bank-visa-debit-weak-card-clue', [p1], { kind: 'bank', amounts: rows.map(r => r[2]) }));
}

// ------------------------------------------------------------ 26. UK card, DMY, payments marked CR, credit balance never reached
{
  const rows = [['04 Nov', '05 Nov', 'SAINSBURYS S/MKTS LONDON', 38.20], ['09 Nov', '10 Nov', 'PAYMENT RECEIVED - THANK YOU', -400.00], ['12 Nov', '13 Nov', 'TRAINLINE.COM LONDON', 64.35], ['19 Nov', '20 Nov', 'ASOS.COM REFUND', -22.00], ['22 Nov', '23 Nov', 'DELIVEROO LONDON', 19.85]];
  const open = 612.44, close = Math.round((open + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  const C = [[40], [100], [160], [560, 'r']];
  const gbp = v => '£' + m(v);
  const p1 = page([
    [[40, 'Barclaycard Platinum Visa'], [380, 'Statement date 25 November 2026']], [[40, 'Account number ending 4471']],
    [[40, 'Previous balance'], [300, gbp(open), 'r']], [[40, 'New balance'], [300, gbp(close), 'r']], [[40, 'Minimum payment'], [300, gbp(25), 'r']], [[40, 'Payment due by'], [300, '20 Dec 2026', 'r']], [[40, 'Credit limit'], [300, gbp(4000), 'r']],
    null, [[40, 'Your transactions']],
    [[40, 'Transaction date'], [100, 'Posting date'], [160, 'Description'], [560, 'Amount', 'r']],
    ...rows.map(r => row(C, [r[0], r[1], r[2], r[3] < 0 ? gbp(r[3]) + ' CR' : gbp(r[3])])),
  ]);
  add(judge('uk-barclaycard-dmy-cr-payments', [p1], { kind: 'card', amounts: rows.map(r => r[3]) }));
}
// ------------------------------------------------------------ 27. Canada RBC Visa-like: two dates, Month DD, negative payments with $ after minus
{
  const rows = [['OCT 28', 'OCT 30', 'TIM HORTONS #2231 TORONTO ON', 4.85], ['NOV 03', 'NOV 04', 'PAYMENT - THANK YOU / PAIEMENT - MERCI', -850.00], ['NOV 07', 'NOV 08', 'COSTCO WHOLESALE W1234 TORONTO ON', 213.47], ['NOV 15', 'NOV 17', 'PRESTO FARE/VFQK8M1 TORONTO ON', 3.30], ['NOV 21', 'NOV 22', 'AMZN Mktp CA*RT6YH0 WWW.AMAZON.CAON', 41.98]];
  const open = 1004.11, close = Math.round((open + rows.reduce((s, r) => s + r[3], 0)) * 100) / 100;
  const C = [[40], [110], [180], [560, 'r']];
  const p1 = page([
    [[40, 'RBC Avion Visa Infinite'], [360, 'STATEMENT FROM OCT 23 TO NOV 22, 2026']],
    [[40, 'Previous Account Balance'], [300, d$(open), 'r']], [[40, 'Payments & credits'], [300, '-' + d$(850), 'r']], [[40, 'Purchases & debits'], [300, d$(263.60), 'r']],
    [[40, 'NEW BALANCE'], [300, d$(close), 'r']], [[40, 'Minimum Payment'], [300, d$(10), 'r']], [[40, 'Payment Due Date'], [300, 'DEC 13, 2026', 'r']], [[40, 'Credit Limit'], [300, d$(12000), 'r']],
    null,
    [[40, 'TRANSACTION'], [110, 'POSTING'], [180, 'ACTIVITY DESCRIPTION'], [560, 'AMOUNT ($)', 'r']], [[40, 'DATE'], [110, 'DATE']],
    ...rows.map(r => row(C, [r[0], r[1], r[2], (r[3] < 0 ? '-' : '') + d$(r[3])])),
  ]);
  add(judge('ca-rbc-visa-two-dates-month-names', [p1], { kind: 'card', amounts: rows.map(r => r[3]) }));
}
// ------------------------------------------------------------ 22-25: HTML printed to PDF by Chrome (real pdf.js extraction)
const css = 'body{font-family:Helvetica,Arial,sans-serif;font-size:10px;margin:36px} table{border-collapse:collapse;width:100%} td,th{padding:3px 6px;text-align:left} .n{text-align:right} h1{font-size:16px} h2{font-size:12px;margin-top:14px}';
const tbl = (head, rows) => `<table><tr>${head.map(h => `<th class="${h[1] || ''}">${h[0]}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${head[i][1] || ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
{
  // 22. Monzo-like UK: single signed amount + balance, pots transfers
  const rows = runBal(431.20, [['01/11/2026', 'Pret A Manger', -4.95], ['02/11/2026', 'Transfer from Holiday pot', 200.00], ['04/11/2026', 'ACME LTD', 2210.00], ['04/11/2026', 'Transfer to Bills pot', -900.00], ['10/11/2026', 'Uber', -12.40], ['19/11/2026', 'Refund from Amazon', 18.99], ['27/11/2026', 'Sainsbury’s', -46.31]]);
  const html = `<html><head><style>${css}</style></head><body><h1>Monzo Bank Ltd — Personal Account</h1><p>Sort code 04-00-04 · Account number 12345678</p><p>Statement period 01/11/2026 - 30/11/2026</p>
  <p>Balance at start of period £${m(431.20)}<br>Balance at end of period £${m(rows[rows.length - 1][3])}</p>
  ${tbl([['Date'], ['Description'], ['Amount (GBP)', 'n'], ['Balance (GBP)', 'n']], rows.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2]), m(r[3])]))}</body></html>`;
  add(judge('pdf-uk-monzo-signed-amount-pots', await pdfPages('monzo', html), { kind: 'bank', amounts: rows.map(r => r[2]) }));
}
{
  // 23. Discover-like card printed from HTML, payments negative, interest line, rewards box below
  const rows = [['Nov 02', 'Nov 02', 'INTERNET PAYMENT - THANK YOU', -250.00], ['Nov 05', 'Nov 06', 'TRADER JOE S #552 QPS BROOKLYN NY', 61.18], ['Nov 13', 'Nov 14', 'NYCT PAYGO NEW YORK NY', 2.90], ['Nov 19', 'Nov 20', 'AMAZON.COM AMZN.COM/BILL WA RETURN', -19.99], ['Nov 22', 'Nov 23', 'CHEWY.COM 800-672-4399 FL', 48.60]];
  const open = 503.11, interest = 7.42, close = Math.round((open + rows.reduce((s, r) => s + r[3], 0) + interest) * 100) / 100;
  const html = `<html><head><style>${css}</style></head><body><h1>Discover it® Card</h1><p>Account ending 1234 · Open to Close Date: 10/24/2026 - 11/23/2026</p>
  <table><tr><td>Previous Balance</td><td class="n">$${m(open)}</td><td>New Balance</td><td class="n">$${m(close)}</td></tr><tr><td>Payments and Credits</td><td class="n">-$${m(269.99)}</td><td>Minimum Payment Due</td><td class="n">$35.00</td></tr><tr><td>Purchases</td><td class="n">+$${m(112.68)}</td><td>Payment Due Date</td><td class="n">12/20/2026</td></tr><tr><td>Interest Charged</td><td class="n">+$${m(interest)}</td><td>Credit Line</td><td class="n">$6,000.00</td></tr></table>
  <h2>Transactions</h2>${tbl([['Trans. date'], ['Post date'], ['Description'], ['Amount', 'n']], rows.map(r => [r[0], r[1], r[2], (r[3] < 0 ? '-$' : '$') + m(r[3])]))}
  <h2>Interest Charge Calculation</h2>${tbl([['Type of Balance'], ['Annual Percentage Rate (APR)', 'n'], ['Balance Subject to Interest Rate', 'n'], ['Interest Charge', 'n']], [['Purchases', '18.24% V', '$489.20', '$7.42']])}
  <p>Interest charge on purchases &nbsp; $${m(interest)}</p>
  <h2>Cashback Bonus</h2><p>Earned this period $1.13 · Cashback Bonus balance $22.80</p></body></html>`;
  add(judge('pdf-us-discover-card-interest-calc', await pdfPages('discover', html), { kind: 'card', amounts: [...rows.map(r => r[3]), interest] }));
}
{
  // 24. Credit union checking from HTML: Deposits / Withdrawals sections unsigned, checks section, dividends, overdraft fee + refund same day
  const dep = [['11/03', 'ACH DEPOSIT GUSTO PAYROLL', 1488.20], ['11/16', 'OVERDRAFT FEE REFUND', 30.00], ['11/30', 'DIVIDEND', 0.31]];
  const wd = [['11/05', 'POS PURCHASE SAFEWAY 1499', 92.44], ['11/16', 'OVERDRAFT FEE', 30.00], ['11/21', 'ACH WITHDRAWAL XCEL ENERGY', 88.10]];
  const ck = [['11/09', '2031', 600.00], ['11/14', '2032', 45.00]];
  const sum = x => x.reduce((s, r) => s + r[r.length - 1], 0);
  const open = 455.18, close = Math.round((open + sum(dep) - sum(wd) - sum(ck)) * 100) / 100;
  const html = `<html><head><style>${css}</style></head><body><h1>Front Range Credit Union</h1><p>Statement Period: 11/01/2026 through 11/30/2026</p><h2>Checking Account ****4471</h2>
  <p>Beginning Balance $${m(open)}<br>Ending Balance $${m(close)}</p>
  <h2>Deposits and Other Credits</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], dep.map(r => [r[0], r[1], m(r[2])]))}<p>Total Deposits and Other Credits $${m(sum(dep))}</p>
  <h2>Withdrawals and Other Debits</h2>${tbl([['Date'], ['Description'], ['Amount', 'n']], wd.map(r => [r[0], r[1], m(r[2])]))}<p>Total Withdrawals and Other Debits $${m(sum(wd))}</p>
  <h2>Checks Cleared</h2>${tbl([['Date'], ['Check No.'], ['Amount', 'n']], ck.map(r => [r[0], r[1], m(r[2])]))}<p>Total Checks Cleared $${m(sum(ck))}</p>
  <h2>Fee Summary</h2>${tbl([['Description'], ['This Period', 'n'], ['Year-to-Date', 'n']], [['Total Overdraft Fees', '$30.00', '$60.00'], ['Total Returned Item Fees', '$0.00', '$0.00']])}</body></html>`;
  add(judge('pdf-cu-sections-checks-fee-refund-pair', await pdfPages('cu', html), { kind: 'bank', amounts: [...dep.map(r => r[2]), ...wd.map(r => -r[2]), ...ck.map(r => -r[2])] }));
}
{
  // 25. Two-page HTML bank statement, header repeated, brought-forward line, newest first, debit/credit columns, transfers section
  const rowsAsc = runBal(6020.00, [['2026-11-02', 'TRANSFER IN FROM SAVINGS 4410', 1000.00], ['2026-11-03', 'DEBIT CARD COSTCO 0123', -244.18], ['2026-11-08', 'ZELLE TO PAT KIM', -75.00], ['2026-11-12', 'PAYROLL NORTHWIND', 3010.55], ['2026-11-15', 'DEBIT CARD HOME DEPOT 4412', -311.02], ['2026-11-19', 'TRANSFER OUT TO SAVINGS 4410', -500.00], ['2026-11-23', 'CHECK 1088', -160.00], ['2026-11-27', 'DEBIT CARD SHELL 5744', -51.77]]);
  const desc = [...rowsAsc].reverse();
  const tr = r => [r[0], r[1], r[2] < 0 ? m(r[2]) : '', r[2] > 0 ? m(r[2]) : '', m(r[3])];
  const H = [['Date'], ['Description'], ['Debit', 'n'], ['Credit', 'n'], ['Balance', 'n']];
  const close = rowsAsc[rowsAsc.length - 1][3];
  const html = `<html><head><style>${css} .pb{page-break-after:always}</style></head><body><div class="pb"><h1>First Harbor Bank — Premier Checking</h1><p>Account ending 1234 · Statement period 2026-11-01 to 2026-11-30</p><p>Opening balance $${m(6020)} · Closing balance $${m(close)}</p>
  ${tbl(H, desc.slice(0, 4).map(tr))}<p>Balance carried forward $${m(desc[3][3] - desc[3][2])}</p></div>
  <div><p>First Harbor Bank — Premier Checking · page 2</p>${tbl(H, [['', 'Balance brought forward', '', '', m(desc[3][3] - desc[3][2])], ...desc.slice(4).map(tr)])}</div></body></html>`;
  add(judge('pdf-two-page-newest-first-bf', await pdfPages('twopage', html), { kind: 'bank', amounts: desc.map(r => r[2]) }));
}

const n = s => results.filter(r => r.status === s).length;
console.log(`cert36: ${n('correct')} correct, ${n('flagged')} flagged, ${n('SILENT')} silent`);
