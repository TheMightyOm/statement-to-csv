// cert30 probes: realistic synthetic statements as hand-placed text items.
import { page, m, withBal, sum } from './lib.mjs';
const P = [];
const L = (...cells) => cells;
const Y = '2026';
const iso = (mm, dd, y = Y) => `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;

// ---------- P01 Chase-style checking: sections with positive amounts, no running balance
{
  const dep = [[11, 1, 'Direct Deposit ACME CORP PAYROLL PPD ID: 1234567890', 1600], [11, 15, 'Direct Deposit ACME CORP PAYROLL PPD ID: 1234567890', 1600]];
  const card = [[11, 3, "Card Purchase 11/02 Trader Joe's #552 Oakland CA Card 4410", 82.13], [11, 7, 'Card Purchase 11/06 Total Wine & More Emeryville CA Card 4410', 54.20], [11, 12, 'Non-Chase ATM Withdraw 11/12 1500 Broadway Oakland CA Card 4410', 200], [11, 20, 'Card Purchase 11/19 Shell Oil 57444 Berkeley CA Card 4410', 76.22]];
  const ele = [[11, 5, 'Zelle Payment To John Smith Jpm99a8b7c6', 250], [11, 25, 'Chase Credit Crd Autopay PPD ID: 4760039224', 1000]];
  const fee = [[11, 28, 'Monthly Service Fee', 12]];
  const open = 2410.17, close = open + 3200 - 412.55 - 1250 - 12;
  const sec = (title, rows, total, label) => [null, L([50, title]), L([50, 'DATE'], [100, 'DESCRIPTION'], [540, 'AMOUNT', 'r']), ...rows.map(r => L([50, `${String(r[0]).padStart(2, '0')}/${String(r[1]).padStart(2, '0')}`], [100, r[2]], [540, m(r[3]), 'r'])), L([50, label], [540, '$' + m(total), 'r'])];
  const lines = [L([50, 'JPMorgan Chase Bank, N.A.']), L([50, 'October 31, 2026 through November 28, 2026']), L([50, 'Primary Account: 000000123456789']), null, L([50, 'CHASE TOTAL CHECKING']), L([50, 'CHECKING SUMMARY']),
    L([50, 'Beginning Balance'], [540, '$' + m(open), 'r']), L([50, 'Deposits and Additions'], [540, '3,200.00', 'r']), L([50, 'ATM & Debit Card Withdrawals'], [540, '-412.55', 'r']), L([50, 'Electronic Withdrawals'], [540, '-1,250.00', 'r']), L([50, 'Fees'], [540, '-12.00', 'r']), L([50, 'Ending Balance'], [540, '$' + m(close), 'r']),
    ...sec('DEPOSITS AND ADDITIONS', dep, 3200, 'Total Deposits and Additions'), ...sec('ATM & DEBIT CARD WITHDRAWALS', card, 412.55, 'Total ATM & Debit Card Withdrawals'),
    ...sec('ELECTRONIC WITHDRAWALS', ele, 1250, 'Total Electronic Withdrawals'), ...sec('FEES', fee, 12, 'Total Fees')];
  P.push({ id: 'P01-chase-checking-sections', desc: 'US checking, positive amounts in titled sections, no running balance', kind: 'bank', pages: [page(lines)],
    exp: [...dep.map(r => [iso(r[0], r[1]), r[3]]), ...card.map(r => [iso(r[0], r[1]), -r[3]]), ...ele.map(r => [iso(r[0], r[1]), -r[3]]), ...fee.map(r => [iso(r[0], r[1]), -r[3]])] });
}

// ---------- P02 Wells Fargo-style: deposits column LEFT of withdrawals, end-of-day balance only, check numbers, 2 pages
{
  const open = 1234.56;
  const rows = withBal(open, [['11/3', 'Purchase authorized on 11/01 Safeway #1234 Concord CA S386305123456789 Card 9932', -64.18], ['11/3', 'ACME Corp Payroll 251103 0001234 Smith John', 2150.00], ['11/5', 'Check', -400.00, '1043'], ['11/5', 'PG&E Webonlinepymt 110526 1234567890', -142.77],
    ['11/10', 'Recurring Payment authorized on 11/09 Spotify USA 877-7781161 NY S466313', -11.99], ['11/12', 'ATM Withdrawal authorized on 11/12 2050 Mt Diablo Blvd Walnut Creek CA', -100.00], ['11/17', 'Online Transfer to Smith J Way2Save Savings xxxxxx4471 Ref #Ib0Lmn', -300.00],
    ['11/17', 'Zelle From Doe Jane on 11/17 Ref # Bacabc123 Rent Share', 650.00], ['11/24', 'Check', -1250.00, '1044'], ['11/28', 'Monthly Service Fee', -10.00]]);
  const close = rows[rows.length - 1][3];
  const hdr = L([50, 'Date'], [85, 'Check'], [125, 'Description'], [420, 'Deposits/', 'r'], [480, 'Withdrawals/', 'r'], [550, 'Ending daily', 'r']);
  const hdr2 = L([85, 'Number'], [420, 'Credits', 'r'], [480, 'Debits', 'r'], [550, 'balance', 'r']);
  const ln = (r, i, all) => { const last = !all[i + 1] || all[i + 1][0] !== r[0]; return L([50, r[0]], ...(r[4] ? [[85, r[4]]] : []), [125, r[1].slice(0, 52)], r[2] > 0 ? [420, m(r[2]), 'r'] : [480, m(r[2]), 'r'], ...(last ? [[550, m(r[3]), 'r']] : [])); };
  const all = rows.map((r, i) => ln(r, i, rows));
  const p1 = [L([50, 'Wells Fargo Everyday Checking']), L([50, 'November 30, 2026'], [400, 'Page 1 of 2']), L([50, 'Account number: 1234567890']), null, L([50, 'Activity summary']),
    L([50, 'Beginning balance on 11/1'], [300, '$' + m(open), 'r']), L([50, 'Deposits/Credits'], [300, m(2800), 'r']), L([50, 'Withdrawals/Debits'], [300, '- ' + m(2278.94), 'r']), L([50, 'Ending balance on 11/30'], [300, '$' + m(close), 'r']), null,
    L([50, 'Transaction history']), hdr, hdr2, ...all.slice(0, 6)];
  const p2 = [L([50, 'November 30, 2026'], [400, 'Page 2 of 2']), L([50, 'Transaction history (continued)']), hdr, hdr2, ...all.slice(6), L([50, 'Ending balance on 11/30'], [550, m(close), 'r']), L([50, 'Totals'], [420, '$2,800.00', 'r'], [480, '$2,278.94', 'r'])];
  P.push({ id: 'P02-wells-deposits-left', desc: 'US checking, credits column left of debits, daily balance, check numbers, 2 pages', kind: 'bank', pages: [page(p1), page(p2)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P03 HSBC UK: one date per day, balance at end of day, carried/brought forward between pages
{
  const open = 1523.40;
  const raw = [['03 Nov 26', 'DD', 'BRITISH GAS', -85.00], ['', 'VIS', 'TESCO STORES 3297', -42.17], ['', ')))', 'COSTA COFFEE', -3.45], ['05 Nov 26', 'CR', 'ACME LTD SALARY', 2150.00], ['07 Nov 26', 'SO', 'J SMITH RENT', -950.00], ['', 'VIS', 'TOTAL FITNESS GYM', -29.99],
    ['12 Nov 26', 'BP', 'COUNCIL TAX', -168.00], ['15 Nov 26', ')))', 'PRET A MANGER', -6.85], ['', 'VIS', 'AMAZON.CO.UK*AB12C', -24.99], ['20 Nov 26', 'DD', 'VODAFONE LTD', -32.00], ['26 Nov 26', 'ATM', 'CASH NOTEMC NOV26', -60.00], ['', 'VIS', 'SAINSBURYS S/MKTS', -51.86]];
  const rows = withBal(open, raw.map(r => [r[0], r[1] + ' ' + r[2], r[3]]));
  const close = rows[rows.length - 1][3];
  let lastDate = '03 Nov 26';
  const hdr = L([50, 'Date'], [110, 'Payment type and details'], [400, 'Paid out', 'r'], [470, 'Paid in', 'r'], [545, 'Balance', 'r']);
  const ln = (r, i) => { const endDay = !rows[i + 1] || raw[i + 1][0] !== ''; return L(...(raw[i][0] ? [[50, raw[i][0]]] : []), [110, raw[i][1]], [135, raw[i][2]], r[2] < 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], ...(endDay ? [[545, m(r[3]), 'r']] : [])); };
  const all = rows.map(ln);
  const cf = rows[5][3];
  const p1 = [L([50, 'HSBC UK Bank plc']), L([50, 'Your Statement']), L([50, 'HSBC Advance']), L([50, '1 November to 30 November 2026']), L([50, 'Sortcode'], [110, '40-11-62'], [200, 'Account Number'], [280, '12345678']), null, L([50, 'Account Summary']),
    L([50, 'Opening Balance'], [300, '£' + m(open), 'r']), L([50, 'Payments In'], [300, '£' + m(2150), 'r']), L([50, 'Payments Out'], [300, '£' + m(-sum(rows.filter(r => r[2] < 0))), 'r']), L([50, 'Closing Balance'], [300, '£' + m(close), 'r']), null,
    L([50, 'Your HSBC Advance details']), hdr, L([50, '01 Nov 26'], [110, 'BALANCE BROUGHT FORWARD'], [545, m(open), 'r']), ...all.slice(0, 6), L([110, 'BALANCE CARRIED FORWARD'], [545, m(cf), 'r'])];
  const p2 = [L([50, 'Your HSBC Advance details']), hdr, L([50, '07 Nov 26'], [110, 'BALANCE BROUGHT FORWARD'], [545, m(cf), 'r']), ...all.slice(6), L([110, 'BALANCE CARRIED FORWARD'], [545, m(close), 'r'])];
  P.push({ id: 'P03-hsbc-uk-cf-bf', desc: 'UK HSBC, dates on first row per day, end-of-day balances, CF/BF', kind: 'bank', pages: [page(p1), page(p2)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P04 Lloyds UK: Money In left of Money Out, type codes column, balance each row
{
  const open = 812.04;
  const raw = [['02 Nov 26', 'TESCO STORE 2041', 'DEB', -23.10], ['03 Nov 26', 'ACME PAYROLL', 'FPI', 1890.00], ['04 Nov 26', 'THAMES WATER', 'DD', -38.50], ['09 Nov 26', 'S SMITH SAVINGS', 'SO', -200.00], ['14 Nov 26', 'REFUND AMAZON', 'DEB', 15.99], ['21 Nov 26', 'EE LIMITED', 'DD', -41.00], ['28 Nov 26', 'INTEREST (GROSS)', 'BGC', 0.42]];
  const rows = withBal(open, raw.map(r => [r[0], r[1], r[3], r[2]]));
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Lloyds Bank']), L([50, 'Classic Account']), L([50, 'Sort code 30-94-57  Account number 12345678']), L([50, '01 November 2026 to 30 November 2026']), null,
    L([50, 'Balance on 01 November 2026'], [300, '£' + m(open), 'r']), L([50, 'Money In'], [300, '£' + m(sum(rows.filter(r => r[2] > 0))), 'r']), L([50, 'Money Out'], [300, '£' + m(-sum(rows.filter(r => r[2] < 0))), 'r']), L([50, 'Balance on 30 November 2026'], [300, '£' + m(close), 'r']), null,
    L([50, 'Your Transactions']), L([50, 'Date'], [110, 'Description'], [300, 'Type'], [410, 'Money In (£)', 'r'], [480, 'Money Out (£)', 'r'], [550, 'Balance (£)', 'r']),
    ...rows.map(r => L([50, r[0]], [110, r[1]], [300, r[4]], r[2] > 0 ? [410, m(r[2]), 'r'] : [480, m(r[2]), 'r'], [550, m(r[3]), 'r']))];
  P.push({ id: 'P04-lloyds-in-left', desc: 'UK Lloyds, Money In left of Money Out, type column, "Balance on" opening/closing', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P05 Chase Freedom card: payments/credits negative, purchases positive, interest table, YTD box
{
  const pay = [['11/14', 'Payment Thank You-Mobile', -1200.00], ['11/18', 'AMAZON MKTPL*RT5Y2 AMZN.COM/BILL WA', -50.40]];
  const pur = [['10/30', 'SQ *BLUE BOTTLE COFFEE Oakland CA', 6.75], ['11/02', 'WHOLEFDS OAK 10234 OAKLAND CA', 132.44], ['11/05', 'SHELL OIL 57444 BERKELEY CA', 58.10], ['11/09', 'NETFLIX.COM NETFLIX.COM CA', 15.49], ['11/16', 'UNITED 0162345678901 HOUSTON TX', 412.30], ['11/21', 'TRADER JOE S #146 OAKLAND CA', 88.21], ['11/26', 'COMCAST CALIFORNIA 800-COMCAST CA', 133.90]];
  const int = [['11/28', 'PURCHASE INTEREST CHARGE', 18.92]];
  const open = 1204.33, close = Math.round((open + sum(pay) + sum(pur) + sum(int)) * 100) / 100;
  const R = r => L([50, r[0]], [130, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']);
  const lines = [L([50, 'Chase Freedom Unlimited']), L([50, 'Manage your account online at: www.chase.com/cardhelp']), L([50, 'ACCOUNT SUMMARY'], [330, 'PAYMENT INFORMATION']),
    L([50, 'Previous Balance'], [280, '$' + m(open), 'r'], [330, 'New Balance'], [540, '$' + m(close), 'r']), L([50, 'Payment, Credits'], [280, '-$' + m(-sum(pay)), 'r'], [330, 'Minimum Payment Due'], [540, '$40.00', 'r']),
    L([50, 'Purchases'], [280, '+$' + m(sum(pur)), 'r'], [330, 'Payment Due Date'], [540, '12/25/26', 'r']), L([50, 'Cash Advances'], [280, '$0.00', 'r']), L([50, 'Balance Transfers'], [280, '$0.00', 'r']), L([50, 'Fees Charged'], [280, '$0.00', 'r']), L([50, 'Interest Charged'], [280, '+$' + m(18.92), 'r']),
    L([50, 'New Balance'], [280, '$' + m(close), 'r']), L([50, 'Opening/Closing Date'], [280, '10/29/26 - 11/28/26', 'r']), L([50, 'Credit Access Line'], [280, '$8,000', 'r']), L([50, 'Available Credit'], [280, '$7,179', 'r']), null,
    L([50, 'ACCOUNT ACTIVITY']), L([50, 'Date of'], [540, '$ Amount', 'r']), L([50, 'Transaction'], [130, 'Merchant Name or Transaction Description']),
    L([130, 'PAYMENTS AND OTHER CREDITS']), ...pay.map(R), L([130, 'PURCHASE']), ...pur.map(R), L([130, 'INTEREST CHARGED']), ...int.map(R), L([130, 'TOTAL INTEREST FOR THIS PERIOD'], [540, '$18.92', 'r']), null,
    L([130, '2026 Totals Year-to-Date']), L([130, 'Total fees charged in 2026'], [540, '$0.00', 'r']), L([130, 'Total interest charged in 2026'], [540, '$156.31', 'r']), null,
    L([50, 'INTEREST CHARGES']), L([50, 'Balance Type'], [200, 'Annual Percentage Rate (APR)'], [380, 'Balance Subject To Interest Rate'], [540, 'Interest Charges', 'r']),
    L([50, 'Purchases'], [200, '24.49%(v)(d)'], [380, '$927.12'], [540, '$18.92', 'r']), L([50, 'Cash Advances'], [200, '29.99%(v)(d)'], [380, '- 0 -'], [540, '$0.00', 'r'])];
  P.push({ id: 'P05-chase-card', desc: 'US card, payments negative, interest table, YTD totals, wrapped header', kind: 'card', pages: [page(lines)], exp: [...pay, ...pur, ...int].map(r => [null, r[2]]) });
}

// ---------- P06 Amex corporate: two cardmembers, per-member totals, payment received
{
  const pay = [['11/20/26*', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -3412.50]];
  const a = [['10/29/26', 'DELTA AIR LINES ATLANTA GA', 612.40], ['11/03/26', 'MARRIOTT CHICAGO DOWNTOWN CHICAGO IL', 418.22], ['11/04/26', 'UBER *TRIP HELP.UBER.COM CA', 38.15]];
  const b = [['11/08/26', 'HILTON GARDEN INN AUSTIN TX', 289.00], ['11/09/26', 'HERTZ RENT-A-CAR AUSTIN TX', 201.88], ['11/15/26', 'AMAZON WEB SERVICES AWS.AMAZON.CO WA', 628.00]];
  const nc = sum(a) + sum(b), open = 3412.50, close = Math.round((open - 3412.50 + nc) * 100) / 100;
  const R = r => L([50, r[0]], [120, r[1]], [540, r[2] < 0 ? '-$' + m(r[2]) : '$' + m(r[2]), 'r']);
  const lines = [L([50, 'American Express Corporate Card']), L([50, 'ACME INDUSTRIES INC'], [330, 'Closing Date 11/27/26']), L([50, 'Account Ending 1-01005']), null,
    L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'Payments/Credits'], [300, '-$' + m(3412.50), 'r']), L([50, 'New Charges'], [300, '+$' + m(nc), 'r']), L([50, 'Fees'], [300, '+$0.00', 'r']), L([50, 'New Balance'], [300, '=$' + m(close), 'r']), L([50, 'Payment Due Date'], [300, '12/22/26', 'r']), null,
    L([50, 'Payments'], [400, 'Details']), L([50, 'Date'], [120, 'Description'], [540, 'Amount', 'r']), ...pay.map(R), L([50, 'Total Payments'], [540, '-$3,412.50', 'r']), null,
    L([50, 'New Charges']), L([50, 'Date'], [120, 'Description'], [540, 'Amount', 'r']), L([50, 'JOHN Q SMITH'], [200, 'Card Ending 1-01005']), ...a.map(R), L([50, 'Total for JOHN Q SMITH'], [540, '$' + m(sum(a)), 'r']),
    L([50, 'JANE DOE'], [200, 'Card Ending 1-02003']), ...b.map(R), L([50, 'Total for JANE DOE'], [540, '$' + m(sum(b)), 'r']), L([50, 'Total New Charges'], [540, '$' + m(nc), 'r'])];
  P.push({ id: 'P06-amex-corporate', desc: 'Amex corporate card, 2 cardmembers with subtotals, no minimum payment', kind: 'card', pages: [page(lines)], exp: [...pay, ...a, ...b].map(r => [null, r[2]]) });
}

// ---------- P07 Synchrony store card: every amount positive, payments + returns in a credits section (documented limit)
{
  const cr = [['11/04', 'P932100AB4  PAYMENT - THANK YOU', -200.00], ['11/09', 'F1234567  RETURN AMAZON.COM AMZN.COM/BILL', -34.99]];
  const pu = [['10/28', 'F2345678  AMAZON.COM*2K4LM SEATTLE WA', 129.99], ['11/12', 'F3456789  AMAZON.COM*9PQ1R SEATTLE WA', 159.46]];
  const open = 642.18, close = Math.round((open + sum(cr) + sum(pu)) * 100) / 100;
  const R = r => L([50, r[0]], [100, r[1]], [540, m(r[2]), 'r']);
  const lines = [L([50, 'Amazon Store Card']), L([50, 'Billing Cycle from 10/23/2026 to 11/22/2026']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment Due'], [300, '$29.00', 'r']), L([50, 'Payment Due Date'], [300, '12/19/2026', 'r']), null,
    L([50, 'Summary of Account Activity']), L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, '(-) Payments'], [300, '$200.00', 'r']), L([50, '(-) Other Credits'], [300, '$34.99', 'r']), L([50, '(+) Purchases/Debits'], [300, '$' + m(sum(pu)), 'r']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Credit Limit'], [300, '$3,000.00', 'r']), null,
    L([50, 'Transaction Detail']), L([50, 'Date'], [100, 'Reference # / Description'], [540, 'Amount', 'r']), L([50, 'Payments, Credits and Adjustments']), ...cr.map(R), L([50, 'Purchases and Other Debits']), ...pu.map(R)];
  P.push({ id: 'P07-synchrony-all-positive', desc: 'Store card printing every amount positive, return in credits section (documented limit)', kind: 'card', pages: [page(lines)], exp: [...cr, ...pu].map(r => [null, r[2]]) });
}

// ---------- P08 Capital One-style card: horizontal payment summary, trans + post dates
{
  const pay = [['Nov 15', 'Nov 15', 'CAPITAL ONE MOBILE PYMT Authdate 15-Nov', -1523.99]];
  const tx = [['Oct 31', 'Nov 1', 'KROGER #0412 COLUMBUS OH', 87.62], ['Nov 3', 'Nov 4', 'SPEEDWAY 09412 COLUMBUS OH', 41.20], ['Nov 10', 'Nov 11', 'TARGET 00012345 COLUMBUS OH', 212.48], ['Nov 18', 'Nov 19', 'DOORDASH*CHIPOTLE SAN FRANCISCO CA', 23.00], ['Nov 22', 'Nov 23', 'APPLE.COM/BILL 866-712-7753 CA', 9.99], ['Nov 24', 'Nov 25', 'AMAZON.COM REFUND SEATTLE WA', -32.40], ['Nov 26', 'Nov 26', 'AMC 1234 ONLINE KANSAS CITY MO', 34.50]];
  const open = 1523.99, close = Math.round((open + sum(pay) + sum(tx)) * 100) / 100;
  const R = r => L([40, r[0]], [105, r[1]], [165, r[2]], [560, (r[3] < 0 ? '- $' : '$') + m(r[3]), 'r']);
  const lines = [L([50, 'Quicksilver Rewards Visa Signature Card ending in 7788']), L([50, 'Oct 27, 2026 - Nov 26, 2026'], [400, '30 days in Billing Cycle']), null,
    L([50, 'Payment Information']), L([50, 'New Balance'], [200, 'Minimum Payment Due'], [380, 'Due Date']), L([50, '$' + m(close)], [200, '$25.00'], [380, 'Dec 21, 2026']), null,
    L([30, 'Account Summary']), L([30, 'Previous Balance'], [118, 'Payments'], [165, 'Other Credits'], [237, 'Transactions'], [302, 'Cash Advances'], [372, 'Fees Charged'], [438, 'Interest Charged'], [580, 'New Balance', 'r']),
    L([30, '$' + m(open)], [118, '- $' + m(1523.99)], [180, '- $0.00'], [237, '+ $' + m(sum(tx))], [302, '+ $0.00'], [372, '+ $0.00'], [438, '+ $0.00'], [580, '= $' + m(close), 'r']),
    L([50, 'Credit Limit $5,000.00'], [300, 'Available Credit $4,566.70']), null,
    L([50, 'Transactions']), L([40, 'Trans Date'], [105, 'Post Date'], [165, 'Description'], [560, 'Amount', 'r']), L([50, 'JOHN SMITH #7788: Payments, Credits and Adjustments']), ...pay.map(R),
    L([50, 'JOHN SMITH #7788: Transactions']), ...tx.map(R), L([50, 'Total Transactions for This Period'], [540, '$' + m(sum(tx)), 'r'])];
  P.push({ id: 'P08-capone-horizontal', desc: 'Card with horizontal summary, trans+post dates, refund with "- $"', kind: 'card', pages: [page(lines)], exp: [...pay, ...tx].map(r => [null, r[3]]) });
}

// ---------- P09 Checking with a linked credit card box at the top (New balance figure first)
{
  const open = 3120.55;
  const rows = withBal(open, [['11/02', 'MOBILE DEPOSIT REF 4412', 480.00], ['11/04', 'POS PURCHASE KROGER 0412', -96.31], ['11/06', 'CREDIT CARD AUTOPAY PMT ENDING 4321', -1045.22], ['11/13', 'ACH CREDIT ACME PAYROLL', 2205.18], ['11/20', 'ATM WITHDRAWAL 11/20', -80.00], ['11/27', 'ONLINE TRANSFER TO SAVINGS', -500.00]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Fifth Third Bank']), L([50, 'Statement Period 11/01/2026 - 11/30/2026']), null, L([50, 'Your Fifth Third Credit Card'], [330, 'Card ending 4321']), L([50, 'New balance'], [300, '$1,045.22', 'r']), L([50, 'Minimum payment due'], [300, '$35.00', 'r']), L([50, 'Payment due date'], [300, '12/18/2026', 'r']), L([50, 'Credit limit'], [300, '$5,000.00', 'r']), null,
    L([50, 'Fifth Third Momentum Checking']), L([50, 'Beginning Balance'], [300, '$' + m(open), 'r']), L([50, 'Ending Balance'], [300, '$' + m(close), 'r']), null,
    L([50, 'Date'], [100, 'Description'], [400, 'Withdrawals', 'r'], [470, 'Deposits', 'r'], [545, 'Balance', 'r']), ...rows.map(r => L([50, r[0]], [100, r[1]], r[2] < 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P09-checking-linked-card-box', desc: 'Checking with a linked credit card box printed first', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P10 Credit union checking, single signed column, credit builder loan box
{
  const open = 640.12;
  const rows = withBal(open, [['11/01', 'Deposit Payroll ACME', 1210.40], ['11/03', 'Withdrawal POS WALMART #2231', -73.18], ['11/05', 'Withdrawal Transfer to Loan 0012 Credit Builder', -50.00], ['11/12', 'Withdrawal ACH VERIZON WIRELESS', -88.40], ['11/15', 'Deposit Payroll ACME', 1210.40], ['11/29', 'Dividend', 0.31]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Summit Community Credit Union']), L([50, 'Statement Period: 11/01/2026 to 11/30/2026']), null, L([50, 'Credit Builder Loan 0012']), L([50, 'Loan balance'], [300, '$412.00', 'r']), L([50, 'Next payment due date'], [300, '12/05/2026', 'r']), L([50, 'Payment amount'], [300, '$50.00', 'r']), null,
    L([50, 'Share Draft Checking 0009']), L([50, 'Previous Balance'], [300, m(open), 'r']), L([50, 'New Balance'], [300, m(close), 'r']), null,
    L([50, 'Date'], [100, 'Transaction Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), ...rows.map(r => L([50, r[0]], [100, r[1]], [470, m(r[2], { neg: 'minus' }), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P10-cu-credit-builder-box', desc: 'Credit union share draft, signed amount column, credit-builder loan box', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P11 RBC chequing: day-month names, balance on last row of day, "Opening balance on <date>"
{
  const open = 1842.10;
  const raw = [['3 Nov', 'Payroll Deposit ACME INC', 1475.00], ['', 'e-Transfer sent J SMITH', -120.00], ['5 Nov', 'Contactless Interac purchase - 1234 LOBLAWS 1012', -86.45], ['10 Nov', 'Online Banking payment - 5071 ROGERS', -95.00], ['', 'Misc Payment RBC CREDIT CARD', -800.00], ['17 Nov', 'Payroll Deposit ACME INC', 1475.00], ['24 Nov', 'Online transfer sent - 4412 TFSA', -1000.00], ['28 Nov', 'Monthly fee', -16.00]];
  const rows = withBal(open, raw);
  const close = rows[rows.length - 1][3];
  const tin = sum(rows.filter(r => r[2] > 0)), tout = -sum(rows.filter(r => r[2] < 0));
  const lines = [L([50, 'Your RBC personal banking account statement']), L([50, 'From October 31, 2026 to November 28, 2026']), L([50, 'RBC Day to Day Banking']), L([50, 'Your account number: 01234-5012345']), null,
    L([50, 'Summary of your account for this period']), L([50, 'Opening balance on October 31, 2026'], [400, '$' + m(open), 'r']), L([50, 'Total deposits into your account'], [400, '+ ' + m(tin), 'r']), L([50, 'Total withdrawals from your account'], [400, '- ' + m(tout), 'r']), L([50, 'Closing balance on November 28, 2026'], [400, '= $' + m(close), 'r']), null,
    L([50, 'Details of your account activity']), L([50, 'Date'], [100, 'Description'], [400, 'Withdrawals ($)', 'r'], [470, 'Deposits ($)', 'r'], [545, 'Balance ($)', 'r']), L([50, '31 Oct'], [100, 'Opening Balance'], [545, m(open), 'r']),
    ...rows.map((r, i) => { const endDay = !raw[i + 1] || raw[i + 1][0] !== ''; return L(...(raw[i][0] ? [[50, raw[i][0]]] : []), [100, r[1]], r[2] < 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], ...(endDay ? [[545, m(r[3]), 'r']] : [])); }),
    L([100, 'Closing Balance'], [545, m(close), 'r'])];
  P.push({ id: 'P11-rbc-chequing', desc: 'Canadian chequing, "3 Nov" dates, end-of-day balance', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P12 CommBank Smart Access: balances with CR, opening/closing rows inside the table
{
  const open = 1230.55;
  const rows = withBal(open, [['02 Oct', 'Direct Credit 123456 SALARY ACME PTY LTD', 2400.00], ['03 Oct', 'Transfer to xx4521 NetBank Rent', -1450.00], ['07 Oct', 'Wdl ATM CBA ATM SYDNEY CBD NS', -100.00], ['12 Oct', 'WOOLWORTHS 1234 SYDNEY NS AUS', -88.65, 'Card xx9912', 'Value Date: 10/10/2026'], ['18 Oct', 'Direct Debit 062934 AGL SALES PTY', -142.30, 'AGL123456789'], ['25 Oct', 'Fast Transfer From J Smith dinner', 45.00], ['31 Oct', 'Credit Interest', 0.15]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Commonwealth Bank']), L([50, 'Smart Access']), L([50, 'BSB 062-000  Account Number 1234 5678']), L([50, 'Statement Period 1 Oct 2026 - 31 Oct 2026']), L([50, 'Opening balance'], [300, '$' + m(open) + ' CR', 'r']), L([50, 'Closing balance'], [300, '$' + m(close) + ' CR', 'r']), null,
    L([50, 'Date'], [115, 'Transaction'], [400, 'Debit', 'r'], [470, 'Credit', 'r'], [545, 'Balance', 'r']), L([50, '01 Oct 2026'], [115, 'OPENING BALANCE'], [545, '$' + m(open) + ' CR', 'r']),
    ...rows.flatMap(r => [L([50, r[0]], [115, r[1]], r[2] < 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], [545, '$' + m(r[3]) + ' CR', 'r']), ...r.slice(4).map(t => L([115, t]))]), L([50, '31 Oct 2026'], [115, 'CLOSING BALANCE'], [545, '$' + m(close) + ' CR', 'r'])];
  P.push({ id: 'P12-commbank-cr-balances', desc: 'Australian everyday account, $x CR balances, opening/closing rows', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P13 Australian credit card: payments marked CR, balances DR-free, BPAY payment
{
  const tx = [['24 Sep', 'COLES 0712 PARRAMATTA', 64.30], ['29 Sep', 'BPAY PAYMENT - THANK YOU', -1000.00], ['02 Oct', 'AMAZON MARKETPLACE AU SYDNEY SOUTH', 39.95], ['06 Oct', 'QANTAS AIRWAYS MASCOT', 412.00], ['11 Oct', 'REFUND KMART 1043', -25.00], ['15 Oct', 'UBER *EATS HELP.UBER.COM', 33.80], ['21 Oct', 'INTEREST CHARGED ON PURCHASES', 21.40]];
  const open = 1412.30, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Commonwealth Bank Low Rate Mastercard']), L([50, 'Statement Period 22 Sep 2026 - 21 Oct 2026']), L([50, 'Opening balance'], [300, '$' + m(open), 'r']), L([50, 'Closing balance'], [300, '$' + m(close), 'r']),
    L([50, 'Minimum payment due'], [300, '$33.00', 'r']), L([50, 'Due date'], [300, '15 Nov 2026', 'r']), L([50, 'Credit limit'], [300, '$6,000.00', 'r']), null,
    L([50, 'Date'], [100, 'Transaction details'], [540, 'Amount (A$)', 'r']), ...tx.map(r => L([50, r[0]], [100, r[1]], [540, r[2] < 0 ? m(r[2]) + ' CR' : m(r[2]), 'r']))];
  P.push({ id: 'P13-au-card-cr', desc: 'Australian card, credits marked CR, charges unmarked', kind: 'card', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P14 HDFC savings: lakh grouping, value date, ref column, wrapped narrations, horizontal summary at end
{
  const open = 124000.00;
  const rows = withBal(open, [['02/10/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-627512345678-', -412.00, '0000627512345678', 'PAYMENT'], ['05/10/26', 'NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT LTD-', 60000.00, 'N278261234567890', 'SALARY OCT 2026'], ['08/10/26', 'ACH D- TP ACH ICICIPRULIFE-12345678', -5210.50, '0000004561239', ''],
    ['12/10/26', 'POS 416021XXXXXX1234 BIGBASKET', -2388.00, '0000428512345', ''], ['20/10/26', 'IMPS-628912345678-RAHUL SHARMA-SBIN-XXXXXXX1234-', -35000.00, '0000628912345678', 'RENT'], ['31/10/26', 'CREDIT INTEREST CAPITALISED', 512.00, '000000000000000', '']]);
  const close = rows[rows.length - 1][3];
  const I = v => m(v, { indian: true });
  const lines = [L([50, 'HDFC BANK LIMITED']), L([50, 'Account Branch : MUMBAI - FORT']), L([50, 'Savings Account'], [300, 'IFSC : HDFC0000060']), L([50, 'Statement From : 01/10/2026 To : 31/10/2026']), null,
    L([20, 'Date'], [70, 'Narration'], [270, 'Chq./Ref.No.'], [340, 'Value Dt'], [470, 'Withdrawal Amt.', 'r'], [535, 'Deposit Amt.', 'r'], [615, 'Closing Balance', 'r']),
    ...rows.flatMap(r => [L([20, r[0]], [70, r[1].slice(0, 38)], [270, r[4].slice(0, 16)], [340, r[0]], r[2] < 0 ? [470, I(r[2]), 'r'] : [535, I(r[2]), 'r'], [615, I(r[3]), 'r']), ...(r[1].length > 38 || r[5] ? [L([70, (r[1].slice(38) + r[5]).trim()])] : [])]),
    null, L([50, 'STATEMENT SUMMARY :-']), L([50, 'Opening Balance'], [160, 'Dr Count'], [230, 'Cr Count'], [320, 'Debits', 'r'], [420, 'Credits', 'r'], [520, 'Closing Bal', 'r']),
    L([50, I(open)], [160, '4'], [230, '2'], [320, I(-sum(rows.filter(r => r[2] < 0))), 'r'], [420, I(sum(rows.filter(r => r[2] > 0))), 'r'], [520, I(close), 'r'])];
  P.push({ id: 'P14-hdfc-savings', desc: 'Indian savings, lakh grouping, value date, wrapped narration, summary at end', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P15 Line of credit: advances/payments/balance columns
{
  const open = 24500.00;
  const rows = withBal(open, [['11/03/2026', 'ADVANCE ONLINE TRANSFER TO CHK 4410', 2000.00], ['11/15/2026', 'PAYMENT RECEIVED THANK YOU', -1350.00], ['11/30/2026', 'INTEREST CHARGE', 140.22]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Home Equity Line of Credit']), L([50, 'Statement Period 11/01/2026 - 11/30/2026']), L([50, 'Credit Limit'], [300, '$50,000.00', 'r']), L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment Due'], [300, '$350.00', 'r']), L([50, 'Payment Due Date'], [300, '12/20/2026', 'r']), null,
    L([50, 'Date'], [120, 'Description'], [400, 'Advances', 'r'], [470, 'Payments', 'r'], [545, 'Balance', 'r']), ...rows.map(r => L([50, r[0]], [120, r[1]], r[2] > 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P15-heloc', desc: 'HELOC with advances/payments/balance columns', kind: 'loan', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P16 Personal loan: single amount column, principal balance falling
{
  const open = 8200.00;
  const rows = withBal(open, [['11/01/2026', 'Interest', 61.50], ['11/05/2026', 'Payment - Thank You', -325.00], ['11/20/2026', 'Late Fee', 25.00]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Personal Loan Statement']), L([50, 'Loan Number 778812']), L([50, 'Statement Date 11/30/2026']), L([50, 'Principal Balance'], [300, '$' + m(close), 'r']), L([50, 'Payment Due Date'], [300, '12/05/2026', 'r']), L([50, 'Amount Due'], [300, '$325.00', 'r']), null,
    L([50, 'Opening balance'], [300, '$' + m(open), 'r']), L([50, 'Closing balance'], [300, '$' + m(close), 'r']), null,
    L([50, 'Date'], [120, 'Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), ...rows.map(r => L([50, r[0]], [120, r[1]], [470, m(r[2], { neg: 'minus' }), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P16-personal-loan', desc: 'Personal loan, signed amount column, balance owed', kind: 'loan', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P17 Online savings: credits LEFT of debits, interest summary box, APY line
{
  const open = 10000.00;
  const rows = withBal(open, [['11/04/2026', 'Online Transfer from Checking ****4410', 1000.00], ['11/18/2026', 'eCheck Withdrawal to Checking ****4410', -500.00], ['11/30/2026', 'Interest Paid', 35.62]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Ally Bank']), L([50, 'Online Savings Account ****7781']), L([50, 'Statement Period 11/01/2026 - 11/30/2026']), L([50, 'Beginning Balance'], [300, '$' + m(open), 'r']), L([50, 'Ending Balance'], [300, '$' + m(close), 'r']), null,
    L([50, 'Interest Summary']), L([50, 'Annual Percentage Yield Earned'], [300, '4.20%', 'r']), L([50, 'Interest Earned This Period'], [300, '$35.62', 'r']), L([50, 'Interest Paid Year-to-Date'], [300, '$380.15', 'r']), null,
    L([50, 'Activity']), L([50, 'Date'], [130, 'Description'], [400, 'Credits', 'r'], [470, 'Debits', 'r'], [545, 'Balance', 'r']), L([50, '11/01/2026'], [130, 'Beginning Balance'], [545, '$' + m(open), 'r']),
    ...rows.map(r => L([50, r[0]], [130, r[1]], r[2] > 0 ? [400, '$' + m(r[2]), 'r'] : [470, '-$' + m(r[2]), 'r'], [545, '$' + m(r[3]), 'r']))];
  P.push({ id: 'P17-online-savings', desc: 'Savings, credits column left, debits printed -$, interest summary', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P18 Online printout: pending section first, posted newest first with running balance
{
  const open = 2210.00;
  const chron = withBal(open, [['11/02/2026', 'ZELLE FROM MARIA LOPEZ', 120.00], ['11/05/2026', 'DEBIT CARD PURCHASE HEB #412 AUSTIN TX', -143.67], ['11/09/2026', 'ACH DEPOSIT ACME PAYROLL', 1988.10], ['11/14/2026', 'ACH DEBIT AUSTIN ENERGY', -121.40], ['11/21/2026', 'CHECK #208', -600.00]]);
  const close = chron[chron.length - 1][3];
  const posted = [...chron].reverse();
  const lines = [L([50, 'Frost Bank']), L([50, 'Personal Checking  ...3301']), L([50, 'Account activity 11/01/2026 to 11/30/2026']), L([50, 'Beginning balance'], [300, '$' + m(open), 'r']), L([50, 'Ending balance'], [300, '$' + m(close), 'r']), null,
    L([50, 'Pending transactions']), L([50, 'Date'], [130, 'Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), L([50, '11/30/2026'], [130, 'DEBIT CARD PURCHASE TORCHYS TACOS'], [470, '-18.40', 'r']), L([50, '11/29/2026'], [130, 'DEBIT CARD PURCHASE SHELL 4412'], [470, '-52.10', 'r']), null,
    L([50, 'Posted transactions']), L([50, 'Date'], [130, 'Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), ...posted.map(r => L([50, r[0]], [130, r[1]], [470, m(r[2], { neg: 'minus' }), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P18-pending-newest-first', desc: 'Online printout, pending section then posted newest first', kind: 'bank', pages: [page(lines)], exp: posted.map(r => [null, r[2]]) });
}

// ---------- P19 Multi-page, page 2 no headings, shifted 18pt, carried/brought forward lines
{
  const open = 905.30;
  const list = [['01/11/2026', 'CARD PAYMENT TO TESCO', -45.20], ['02/11/2026', 'DIRECT DEBIT OCTOPUS ENERGY', -96.00], ['04/11/2026', 'FASTER PAYMENT FROM A JONES', 250.00], ['06/11/2026', 'CARD PAYMENT TO DELIVEROO', -21.45], ['09/11/2026', 'STANDING ORDER TO LANDLORD', -775.00], ['12/11/2026', 'BANK GIRO CREDIT ACME LTD', 2100.00],
    ['15/11/2026', 'CARD PAYMENT TO TFL TRAVEL', -8.60], ['18/11/2026', 'CASH WITHDRAWAL LINK ATM', -40.00], ['22/11/2026', 'DIRECT DEBIT NETFLIX', -10.99], ['25/11/2026', 'CARD PAYMENT TO WAITROSE', -63.14], ['28/11/2026', 'INTEREST PAID', 0.31]];
  const rows = withBal(open, list);
  const close = rows[rows.length - 1][3], cf = rows[5][3];
  const R = r => L([50, r[0]], [115, r[1]], r[2] < 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], [545, m(r[3]), 'r']);
  const p1 = [L([50, 'Nationwide Building Society']), L([50, 'FlexDirect current account']), L([50, 'Statement period 01/11/2026 to 30/11/2026']), L([50, 'Opening balance'], [300, '£' + m(open), 'r']), L([50, 'Closing balance'], [300, '£' + m(close), 'r']), null,
    L([50, 'Date'], [115, 'Description'], [400, '£ Out', 'r'], [470, '£ In', 'r'], [545, '£ Balance', 'r']), L([115, 'Balance brought forward'], [545, m(open), 'r']), ...rows.slice(0, 6).map(R), L([115, 'Balance carried forward'], [545, m(cf), 'r']), null, L([50, 'Page 1 of 2'])];
  const p2 = [L([115, 'Balance brought forward'], [545, m(cf), 'r']), ...rows.slice(6).map(R), L([115, 'Balance carried forward'], [545, m(close), 'r']), null, L([50, 'Page 2 of 2'])];
  P.push({ id: 'P19-multipage-no-headings-shift', desc: 'UK multi-page, page 2 without headings shifted 18pt, CF/BF', kind: 'bank', pages: [page(p1), page(p2, { dx: 18 })], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P20 Transfers sections and card purchases sections, positive amounts, no running balance
{
  const tin = [['11/03', 'Online Transfer From Savings XXXXXX1122', 500.00], ['11/17', 'Online Transfer From Savings XXXXXX1122', 250.00]];
  const tout = [['11/08', 'Online Transfer To Brokerage XXXXXX9087', 1000.00]];
  const dep = [['11/14', 'Payroll ACME CORP', 2430.88]];
  const pur = [['11/04', 'Debit Card Purchase CVS/PHARMACY #1023', 23.19], ['11/09', 'Debit Card Purchase LYFT *RIDE', 17.40], ['11/22', 'Debit Card Purchase COSTCO WHSE #0475', 211.06]];
  const open = 1500.00, close = Math.round((open + sum(tin) - sum(tout) + sum(dep) - sum(pur)) * 100) / 100;
  const sec = (t, rows) => [null, L([50, t]), L([50, 'Date'], [100, 'Description'], [540, 'Amount', 'r']), ...rows.map(r => L([50, r[0]], [100, r[1]], [540, m(r[2]), 'r'])), L([50, 'Total ' + t], [540, m(sum(rows)), 'r'])];
  const lines = [L([50, 'Citizens Bank']), L([50, 'One Deposit Checking']), L([50, 'Statement Period Nov 1, 2026 - Nov 30, 2026']), L([50, 'Beginning Balance'], [300, '$' + m(open), 'r']), L([50, 'Ending Balance'], [300, '$' + m(close), 'r']),
    ...sec('Transfers In', tin), ...sec('Deposits', dep), ...sec('Transfers Out', tout), ...sec('Card Purchases', pur)];
  P.push({ id: 'P20-transfers-sections', desc: 'Transfers In / Transfers Out / Card Purchases sections, positive amounts', kind: 'bank', pages: [page(lines)], exp: [...tin.map(r => [null, r[2]]), ...dep.map(r => [null, r[2]]), ...tout.map(r => [null, -r[2]]), ...pur.map(r => [null, -r[2]])] });
}

// ---------- P21 US Bank-style: checks section with numbers + other withdrawals + deposits, Reg DD fee box
{
  const dep = [['Nov 3', 'Mobile Banking Deposit', 640.00], ['Nov 17', 'Electronic Deposit From ACME CORP REF=2611170012', 1912.55]];
  const chk = [['1201', 'Nov 6', 350.00], ['1202', 'Nov 13', 75.25], ['1204', 'Nov 20', 1200.00]];
  const wd = [['Nov 9', 'Electronic Withdrawal To XCEL ENERGY REF=2611090045', 104.12], ['Nov 24', 'Card 5512 Purchase KWIK TRIP 1234 EAU CLAIRE WI', 44.10], ['Nov 29', 'Overdraft Paid Fee', 36.00]];
  const open = 980.04, close = Math.round((open + sum(dep) - chk.reduce((s, r) => s + r[2], 0) - sum(wd)) * 100) / 100;
  const lines = [L([50, 'U.S. Bank']), L([50, 'Easy Checking']), L([50, 'Statement Period: Nov 1, 2026 through Nov 30, 2026']), L([50, 'Beginning Balance on Nov 1'], [300, '$' + m(open), 'r']), L([50, 'Ending Balance on Nov 30, 2026'], [300, '$' + m(close), 'r']), null,
    L([50, 'Customer Deposits']), L([50, 'Date'], [100, 'Description of Transaction'], [540, 'Amount', 'r']), ...dep.map(r => L([50, r[0]], [100, r[1]], [540, m(r[2]), 'r'])), L([50, 'Total Customer Deposits'], [540, '$' + m(sum(dep)), 'r']), null,
    L([50, 'Checks Presented Conventionally']), L([50, 'Check'], [110, 'Date'], [540, 'Amount', 'r']), ...chk.map(r => L([50, r[0]], [110, r[1]], [540, m(r[2]), 'r'])), L([50, 'Conventional Checks Paid (3)'], [540, '$' + m(1625.25), 'r']), null,
    L([50, 'Other Withdrawals']), L([50, 'Date'], [100, 'Description of Transaction'], [540, 'Amount', 'r']), ...wd.map(r => L([50, r[0]], [100, r[1]], [540, m(r[2]) + '-', 'r'])), L([50, 'Total Other Withdrawals'], [540, '$' + m(sum(wd)) + '-', 'r']), null,
    L([50, 'Total for this period'], [300, 'Total year-to-date']), L([50, 'Total Overdraft Fees'], [300, '$36.00', 'r'], [450, '$72.00', 'r']), L([50, 'Total Returned Item Fees'], [300, '$0.00', 'r'], [450, '$0.00', 'r'])];
  P.push({ id: 'P21-usbank-checks', desc: 'US checking: deposits, checks (number first), withdrawals with trailing minus, Reg DD fee box', kind: 'bank', pages: [page(lines)],
    exp: [...dep.map(r => [null, r[2]]), ...chk.map(r => [null, -r[2]]), ...wd.map(r => [null, -r[2]])] });
}

// ---------- P22 Rewards card: rewards box (balance words without "rewards" on the line) printed first
{
  const tx = [['11/02', 'COSTCO WHSE #0475', 182.40], ['11/06', 'PAYMENT RECEIVED - THANK YOU', -600.00], ['11/11', 'CHEVRON 0091234', 52.18], ['11/19', 'BEST BUY 00012345', 329.99], ['11/23', 'BEST BUY 00012345 RETURN', -49.99]];
  const open = 600.00, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Citi Double Cash Card']), L([50, 'Billing Period: 10/27/26-11/25/26']), null, L([50, 'ThankYou Points Summary']), L([50, 'Previous balance'], [300, '1,230', 'r']), L([50, 'Earned this period'], [300, '22.70', 'r']), L([50, 'New balance'], [300, '1,252.70', 'r']), null,
    L([50, 'Account Summary']), L([50, 'Previous balance'], [300, '$' + m(open), 'r']), L([50, 'Payments'], [300, '-$600.00', 'r']), L([50, 'Credits'], [300, '-$49.99', 'r']), L([50, 'Purchases'], [300, '+$' + m(564.57), 'r']), L([50, 'New balance'], [300, '$' + m(close), 'r']),
    L([50, 'Minimum payment due'], [300, '$41.00', 'r']), L([50, 'Payment due date'], [300, '12/22/26', 'r']), null,
    L([50, 'Sale'], [90, 'Post'], [130, 'Description'], [540, 'Amount', 'r']), L([50, 'date'], [90, 'date']), ...tx.map(r => L([50, r[0]], [90, r[0]], [130, r[1]], [540, r[2] < 0 ? '-$' + m(r[2]) : '$' + m(r[2]), 'r']))];
  P.push({ id: 'P22-rewards-box-first', desc: 'Rewards card with points box (Previous/New balance) printed before the account summary', kind: 'card', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P23 Card statement in credit at the end (overpaid), Discover-style
{
  const tx = [['Nov 04', 'Nov 04', 'INTERNET PAYMENT - THANK YOU', -145.00], ['Nov 12', 'Nov 13', 'SPOTIFY USA 877-7781161 NY', 11.99], ['Nov 20', 'Nov 21', 'GOOGLE *YouTube TV g.co/helppay# CA', 8.01]];
  const open = 45.00, close = Math.round((open + sum(tx)) * 100) / 100; // -80.00
  const lines = [L([50, 'Discover it Card']), L([50, 'Open to Close Date: 10/23/2026 - 11/22/2026']), L([50, 'Previous Balance'], [300, '$45.00', 'r']), L([50, 'Payments and Credits'], [300, '-$145.00', 'r']), L([50, 'Purchases'], [300, '+$20.00', 'r']), L([50, 'New Balance'], [300, '-$80.00', 'r']),
    L([50, 'Minimum Payment Due'], [300, '$0.00', 'r']), L([50, 'Credit Line'], [300, '$9,000', 'r']), null,
    L([50, 'Trans. date'], [100, 'Post date'], [160, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [100, r[1]], [160, r[2]], [540, r[3] < 0 ? '-$' + m(r[3]) : '$' + m(r[3]), 'r']))];
  P.push({ id: 'P23-card-credit-balance', desc: 'Card that ends in credit (overpaid): New Balance -$80.00', kind: 'card', pages: [page(lines)], exp: tx.map(r => [null, r[3]]) });
}

// ---------- P24 Combined credit-union statement: savings + checking each with running balance (documented: usually Check needed)
{
  const so = 500.00, co = 1320.00;
  const s = withBal(so, [['11/30', 'Dividend', 0.42]]);
  const c = withBal(co, [['11/03', 'Payroll ACME', 1100.00], ['11/09', 'POS HY-VEE #1123', -84.21], ['11/22', 'ACH MIDAMERICAN ENERGY', -95.50]]);
  const tb = (rows) => rows.map(r => L([50, r[0]], [100, r[1]], [470, m(r[2], { neg: 'minus' }), 'r'], [545, m(r[3]), 'r']));
  const lines = [L([50, 'Veridian Credit Union']), L([50, 'Statement Period 11/01/2026 - 11/30/2026']), null,
    L([50, 'Regular Share Savings 0001']), L([50, 'Beginning Balance'], [300, m(so), 'r']), L([50, 'Ending Balance'], [300, m(s[s.length - 1][3]), 'r']), L([50, 'Date'], [100, 'Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), ...tb(s), null,
    L([50, 'Share Draft Checking 0009']), L([50, 'Beginning Balance'], [300, m(co), 'r']), L([50, 'Ending Balance'], [300, m(c[c.length - 1][3]), 'r']), L([50, 'Date'], [100, 'Description'], [470, 'Amount', 'r'], [545, 'Balance', 'r']), ...tb(c)];
  P.push({ id: 'P24-combined-cu', desc: 'Combined savings + checking, each with running balance (documented limit)', kind: 'bank', pages: [page(lines)], exp: [...s, ...c].map(r => [null, r[2]]) });
}

// ---------- P25 Bank statement whose account name has no bank word, with Mastercard debit wording; total check only
{
  const tx = [['01 Nov', 'Card payment Pret A Manger', -7.45], ['03 Nov', 'Faster payment Acme Ltd', 2350.00], ['05 Nov', 'Direct debit Octopus Energy', -88.00], ['11 Nov', 'Card payment Uber', -14.20], ['16 Nov', 'Transfer to Pot Holiday', -300.00], ['24 Nov', 'Card payment Amazon', -42.99]];
  const open = 412.88, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Starling Bank']), L([50, 'Personal account statement']), L([50, '01/11/2026 - 30/11/2026']), L([50, 'Debit Mastercard ending 4412']), L([50, 'Opening balance'], [300, '£' + m(open), 'r']), L([50, 'Closing balance'], [300, '£' + m(close), 'r']), null,
    L([50, 'Date'], [110, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [110, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']))];
  P.push({ id: 'P25-uk-personal-mastercard', desc: 'UK "Personal account" with Debit Mastercard line, signed amounts, no running balance', kind: 'bank', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P26 Secured card: security deposit line in summary, payments marked with minus, a deposit-like credit
{
  const tx = [['10/30', 'WALGREENS #4471', 18.24], ['11/05', 'AUTOPAY PAYMENT', -150.00], ['11/12', 'KROGER FUEL #712', 41.03], ['11/18', 'STATEMENT CREDIT CASH BACK REDEMPTION', -10.00], ['11/24', 'ANNUAL FEE', 39.00]];
  const open = 150.00, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Platinum Secured Mastercard']), L([50, 'Statement Closing Date 11/27/2026'], [330, 'Billing Period 10/28/2026 - 11/27/2026']), L([50, 'Security Deposit'], [300, '$300.00', 'r']), L([50, 'Credit Limit'], [300, '$300.00', 'r']),
    L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment Due'], [300, '$25.00', 'r']), L([50, 'Payment Due Date'], [300, '12/22/2026', 'r']), null,
    L([50, 'Transactions']), L([50, 'Date'], [100, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [100, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']))];
  P.push({ id: 'P26-secured-card', desc: 'Secured card: "AUTOPAY PAYMENT" (no thank-you), cash-back statement credit, annual fee', kind: 'card', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P27 Combined checking + savings, no running balance, with an all-accounts total
{
  const ck = [['11/03', 'PAYROLL ACME CORP', 2100.00], ['11/07', 'POS PURCHASE MEIJER #212', -132.18], ['11/15', 'TRANSFER TO SAVINGS 0002', -500.00], ['11/22', 'ACH CONSUMERS ENERGY', -118.40]];
  const sv = [['11/15', 'TRANSFER FROM CHECKING 0001', 500.00], ['11/30', 'DIVIDEND', 1.12]];
  const co = 1400.00, so = 5000.00, cc = co + sum(ck), sc = so + sum(sv);
  const tb = rows => [L([50, 'Date'], [100, 'Description'], [540, 'Amount', 'r']), ...rows.map(r => L([50, r[0]], [100, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']))];
  const lines = [L([50, 'Lake Michigan Credit Union']), L([50, 'Statement Period 11/01/2026 - 11/30/2026']), null, L([50, 'Summary of all accounts']), L([50, 'Total beginning balance'], [300, m(co + so), 'r']), L([50, 'Total ending balance'], [300, m(cc + sc), 'r']), null,
    L([50, 'Max Checking 0001']), L([50, 'Beginning balance'], [300, m(co), 'r']), L([50, 'Ending balance'], [300, m(cc), 'r']), ...tb(ck), null,
    L([50, 'Prime Share Savings 0002']), L([50, 'Beginning balance'], [300, m(so), 'r']), L([50, 'Ending balance'], [300, m(sc), 'r']), ...tb(sv)];
  P.push({ id: 'P27-combined-all-accounts-total', desc: 'Combined checking + savings, no running balance, all-accounts totals (documented limit)', kind: 'bank', pages: [page(lines)], exp: [...ck, ...sv].map(r => [null, r[2]]) });
}

// ---------- P28 US fintech spending account: no bank word, "Visa debit card" line, benefit / app deposits, no running balance
{
  const tx = [['11/03/2026', 'SSA TREAS 310 XXSOC SEC', 1432.00], ['11/04/2026', 'DOLLAR GENERAL #4412', -23.17], ['11/06/2026', 'VENMO CASHOUT', 120.00], ['11/09/2026', 'SPEEDWAY 3321', -40.00], ['11/14/2026', 'WALGREENS #10221', -18.66], ['11/20/2026', 'ATM WITHDRAWAL MONEYPASS', -100.00]];
  const open = 82.40, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Current']), L([50, 'Spending Account Statement']), L([50, 'Statement Period: 11/01/2026 - 11/30/2026']), L([50, 'Visa Debit Card ending in 3317']), L([50, 'Beginning Balance'], [300, '$' + m(open), 'r']), L([50, 'Ending Balance'], [300, '$' + m(close), 'r']), null,
    L([50, 'Date'], [120, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [120, r[1]], [540, (r[2] < 0 ? '-$' : '$') + m(r[2]), 'r']))];
  P.push({ id: 'P28-us-spending-account-visa', desc: 'US fintech spending account with a Visa debit card line, no running balance, SSA/Venmo deposits', kind: 'bank', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P29 Card online activity, newest first, no running balance
{
  const tx = [['11/26/2026', 'STARBUCKS STORE 08812', 7.85], ['11/20/2026', 'ONLINE PAYMENT - THANK YOU', -450.00], ['11/17/2026', 'HOME DEPOT #6612', 214.33], ['11/09/2026', 'EXXONMOBIL 4471', 52.00], ['11/02/2026', 'H-E-B #44', 96.12]];
  const open = 450.00, close = Math.round((open + sum(tx)) * 100) / 100;
  const lines = [L([50, 'Bank of America Customized Cash Rewards Visa Signature']), L([50, 'Statement Closing Date 11/27/2026'], [330, 'Account # ending 0931']), L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'New Balance Total'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment Due'], [300, '$35.00', 'r']), L([50, 'Payment Due Date'], [300, '12/22/2026', 'r']), null,
    L([50, 'Posting Date'], [130, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [130, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']))];
  P.push({ id: 'P29-card-newest-first', desc: 'Card statement listing newest first, "New Balance Total"', kind: 'card', pages: [page(lines)], exp: tx.map(r => [null, r[2]]) });
}

// ---------- P30 Card over two pages: page 2 repeats "(continued)" heading and header, purchases continue
{
  const pay = [['11/10', 'PAYMENT THANK YOU', -900.00]];
  const pur = Array.from({ length: 14 }, (_, i) => [`11/${String(1 + i * 2).padStart(2, '0')}`, ['AMAZON MKTP US*2K4', 'WM SUPERCENTER #1129', 'CHICK-FIL-A #01822', 'SHELL OIL 5744', 'TARGET 00011', 'COSTCO GAS #0475', 'NETFLIX.COM'][i % 7], [23.49, 87.10, 12.38, 44.00, 61.25, 39.90, 15.49][i % 7]]);
  const open = 900.00, close = Math.round((open + sum(pay) + sum(pur)) * 100) / 100;
  const R = r => L([50, r[0]], [110, r[1]], [540, m(r[2], { neg: 'minus' }), 'r']);
  const H = L([50, 'Date'], [110, 'Description'], [540, 'Amount', 'r']);
  const p1 = [L([50, 'Wells Fargo Active Cash Visa Card']), L([50, 'Statement Period 10/31/2026 to 11/29/2026']), L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'Payments'], [300, '-$900.00', 'r']), L([50, 'Purchases, Balance Transfers & Other Charges'], [300, '+$' + m(sum(pur)), 'r']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment'], [300, '$40.00', 'r']), L([50, 'Payment Due Date'], [300, '12/26/2026', 'r']), null,
    L([50, 'Transactions']), H, L([50, 'Payments']), ...pay.map(R), L([50, 'Total Payments'], [540, '-$900.00', 'r']), L([50, 'Purchases, Balance Transfers & Other Charges']), ...pur.slice(0, 8).map(R), null, L([50, 'Page 1 of 2'])];
  const p2 = [L([50, 'Transactions (continued)']), H, L([50, 'Purchases, Balance Transfers & Other Charges (continued)']), ...pur.slice(8).map(R), L([50, 'TOTAL PURCHASES, BALANCE TRANSFERS & OTHER CHARGES FOR THIS PERIOD'], [540, '$' + m(sum(pur)), 'r']), null, L([50, 'Page 2 of 2'])];
  P.push({ id: 'P30-card-two-pages', desc: 'Card over two pages with continued headings', kind: 'card', pages: [page(p1), page(p2)], exp: [...pay, ...pur].map(r => [null, r[2]]) });
}

// ---------- P31 Card with undated interest and fee lines in their own sections
{
  const tx = [['Nov 2', 'ALDI 77012 CHARLOTTE NC', 64.18], ['Nov 9', 'ELECTRONIC PAYMENT', -75.00], ['Nov 21', 'DUKE ENERGY PAYMENT', 132.40]];
  const fee = [['', 'LATE FEE', 32.00]], int = [['', 'Interest Charge on Purchases', 27.81], ['', 'Interest Charge on Cash Advances', 0.00]];
  const open = 1688.20, close = Math.round((open + sum(tx) + 32 + 27.81) * 100) / 100;
  const lines = [L([50, 'Credit One Bank Platinum Visa']), L([50, 'Billing Cycle Oct 25, 2026 to Nov 24, 2026']), L([50, 'Previous Balance'], [300, '$' + m(open), 'r']), L([50, 'New Balance'], [300, '$' + m(close), 'r']), L([50, 'Minimum Payment Due'], [300, '$96.00', 'r']), L([50, 'Credit Limit'], [300, '$1,800.00', 'r']), null,
    L([50, 'Transactions']), L([50, 'Date'], [110, 'Description'], [540, 'Amount', 'r']), ...tx.map(r => L([50, r[0]], [110, r[1]], [540, m(r[2], { neg: 'minus' }), 'r'])),
    L([50, 'Fees']), ...fee.map(r => L([110, r[1]], [540, m(r[2]), 'r'])), L([50, 'Total Fees for This Period'], [540, '$32.00', 'r']), L([50, 'Interest Charged']), ...int.map(r => L([110, r[1]], [540, '$' + m(r[2]), 'r'])), L([50, 'Total Interest for This Period'], [540, '$27.81', 'r'])];
  P.push({ id: 'P31-card-undated-fee-interest', desc: 'Card with undated fee/interest lines, "ELECTRONIC PAYMENT", a utility bill paid by card', kind: 'card', pages: [page(lines)], exp: [...tx, ...fee, int[0]].map(r => [null, r[2]]) });
}

// ---------- P32 Savings with daily balance summary table and interest-rate tiers table at the end
{
  const open = 15220.10;
  const rows = withBal(open, [['11/05/2026', 'Deposit - Thank You', 750.00], ['11/12/2026', 'Withdrawal - Online Banking Transfer', -2000.00], ['11/30/2026', 'Interest Credit', 41.38]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'PNC Bank']), L([50, 'High Yield Savings']), L([50, 'For the period 11/01/2026 to 11/30/2026']), L([50, 'Beginning balance'], [300, m(open), 'r']), L([50, 'Ending balance'], [300, m(close), 'r']), null,
    L([50, 'Date'], [130, 'Description'], [400, 'Deposits', 'r'], [470, 'Withdrawals', 'r'], [545, 'Balance', 'r']), ...rows.map(r => L([50, r[0]], [130, r[1]], r[2] > 0 ? [400, m(r[2]), 'r'] : [470, m(r[2]), 'r'], [545, m(r[3]), 'r'])), null,
    L([50, 'Daily Balance Detail']), L([50, 'Date'], [150, 'Balance', 'r'], [200, 'Date'], [300, 'Balance', 'r']), L([50, '11/05'], [150, m(rows[0][3]), 'r'], [200, '11/12'], [300, m(rows[1][3]), 'r']), L([50, '11/30'], [150, m(close), 'r']), null,
    L([50, 'Interest Rate Summary']), L([50, 'Date'], [150, 'Balance Tier'], [300, 'Rate', 'r'], [400, 'APY', 'r']), L([50, '11/01'], [150, '$0.00 and above'], [300, '3.29%', 'r'], [400, '3.34%', 'r'])];
  P.push({ id: 'P32-savings-daily-balance-tiers', desc: 'Savings with daily balance grid and APY tier table after the activity', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P33 UK fintech "Personal account" with Debit Mastercard line and a running balance (guard should hold)
{
  const open = 412.88;
  const rows = withBal(open, [['01/11/2026', 'Pret A Manger', -7.45], ['03/11/2026', 'Acme Ltd', 2350.00], ['05/11/2026', 'Octopus Energy', -88.00], ['16/11/2026', 'Holiday pot', -300.00]]);
  const close = rows[rows.length - 1][3];
  const lines = [L([50, 'Monzo Bank Limited']), L([50, 'Personal account statement']), L([50, '01/11/2026 - 30/11/2026']), L([50, 'Debit Mastercard ending 4412']), L([50, 'Opening balance'], [300, '£' + m(open), 'r']), L([50, 'Closing balance'], [300, '£' + m(close), 'r']), null,
    L([50, 'Date'], [110, 'Description'], [470, '(GBP) Amount', 'r'], [545, '(GBP) Balance', 'r']), ...rows.map(r => L([50, r[0]], [110, r[1]], [470, m(r[2], { neg: 'minus' }), 'r'], [545, m(r[3]), 'r']))];
  P.push({ id: 'P33-uk-personal-mastercard-balance', desc: 'UK "Personal account" with Debit Mastercard line and running balance', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

// ---------- P34 TD Canada: NOV03 dates, overdrawn balance with OD, withdrawals/deposits columns
{
  const open = 120.50;
  const rows = withBal(open, [['NOV03', 'TIM HORTONS #2041', -4.85], ['NOV05', 'SEND E-TFR ***Qw9', -200.00], ['NOV07', 'PAYROLL DEP ACME', 1650.00], ['NOV12', 'MONTHLY ACCOUNT FEE', -16.95], ['NOV20', 'TD VISA PREAUTH PYMT', -900.00]]);
  const close = rows[rows.length - 1][3];
  const b = v => v < 0 ? m(v) + 'OD' : m(v);
  const lines = [L([50, 'TD Canada Trust']), L([50, 'TD Every Day Chequing Account']), L([50, 'Statement From OCT 31/26 to NOV 28/26']), null,
    L([50, 'DESCRIPTION'], [300, 'WITHDRAWALS', 'r'], [380, 'DEPOSITS', 'r'], [440, 'DATE'], [540, 'BALANCE', 'r']), L([50, 'STARTING BALANCE'], [440, 'OCT31'], [540, b(open), 'r']),
    ...rows.map(r => L([50, r[1]], r[2] < 0 ? [300, m(r[2]), 'r'] : [380, m(r[2]), 'r'], [440, r[0]], [540, b(r[3]), 'r'])), L([50, 'CLOSING BALANCE'], [440, 'NOV28'], [540, b(close), 'r'])];
  P.push({ id: 'P34-td-date-after-amounts', desc: 'TD Canada: date column after the amounts (documented: may lose rows, flagged)', kind: 'bank', pages: [page(lines)], exp: rows.map(r => [null, r[2]]) });
}

export default P;
