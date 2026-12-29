// cert44 probes: loans, lines of credit, HELOCs, mortgages, auto finance, leases, overdraft lines; cards with
// credit-line and rewards wording; undated date-once-per-day rows; dated opening rows; usual bank and card layouts.
// Prints one line per statement: correct / flagged / SILENT, then "cert44: N correct, N flagged, N silent".
import { doc, kv, tx, n2, neg, lakh, runPdf } from './lib.mjs';

const cases = [];
const add = (name, html, expect, o = {}) => cases.push({ name, html, expect, o });
const E = (d, v) => ({ d, v });
// running balance: bank (holder) adds, owed (lender) subtracts the holder-signed amount
const run = (start, list, owed = false) => { let b = start; return list.map(r => { b = Math.round((owed ? b - r.v : b + r.v) * 100) / 100; return { ...r, bal: b }; }); };
const sum = l => Math.round(l.reduce((a, r) => a + r.v, 0) * 100) / 100;
const md = d => d.slice(5, 7) + '/' + d.slice(8, 10);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmon = d => `${d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
const mond = d => `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;

// ---------------------------------------------------------------- loans and lines of credit
{ // 1 HELOC, one signed column from the lender's side (advances +, payments -), running balance owed, card-like words
  const L = [{ d: '2026-11-03', s: 'ADVANCE - ONLINE TRANSFER TO CHECKING', v: -5000 }, { d: '2026-11-15', s: 'PAYMENT - THANK YOU', v: 1250 }, { d: '2026-11-22', s: 'ANNUAL FEE', v: -50 }, { d: '2026-11-30', s: 'FINANCE CHARGE', v: -268.4 }];
  const o = 42310.55, R = run(o, L, true), c = R[R.length - 1].bal;
  add('heloc-lender-signed-bal-mpd', doc(`<h1>Home Equity Line of Credit Statement</h1><p class="m">Statement Period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$512.00'], ['Payment Due Date', '12/25/2026'], ['Credit Line', '$100,000.00']])}
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(-r.v), n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 2 HELOC from the holder's side with negative balances (owed shown as minus)
  const L = [{ d: '2026-11-04', s: 'LINE ADVANCE', v: -2500 }, { d: '2026-11-18', s: 'PAYMENT RECEIVED', v: 900 }, { d: '2026-11-30', s: 'INTEREST CHARGE', v: -187.22 }];
  const o = -30500, R = run(o, L), c = R[R.length - 1].bal;
  add('heloc-holder-signed-negative-bal', doc(`<h1>Home Equity Line of Credit</h1><p class="m">Statement Period: November 1, 2026 to November 30, 2026</p>
  ${kv([['Beginning Balance', neg(o)], ['Ending Balance', neg(c)]])}
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(r.v), neg(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 3 Personal line of credit: Advances / Payments columns with running balance owed
  const L = [{ d: '2026-11-02', s: 'Advance to chequing', v: -1500 }, { d: '2026-11-14', s: 'Payment from chequing', v: 600 }, { d: '2026-11-28', s: 'Interest', v: -44.18 }, { d: '2026-11-29', s: 'Advance to chequing', v: -250 }];
  const o = 8200, R = run(o, L, true), c = R[R.length - 1].bal;
  add('loc-advances-payments-bal', doc(`<h1>Personal Line of Credit</h1><p class="m">Statement period Nov 1, 2026 to Nov 30, 2026</p>
  ${kv([['Opening balance', n2(o)], ['Closing balance', n2(c)]])}
  ${tx([['Date'], ['Description'], ['Advances', 1], ['Payments', 1], ['Balance', 1]], R.map(r => [mond(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 4 Business credit line: Advances / Payments, no running balance, minimum payment due
  const L = [{ d: '2026-11-05', s: 'ADVANCE WIRE OUT', v: -12000 }, { d: '2026-11-20', s: 'PAYMENT THANK YOU', v: 3000 }, { d: '2026-11-30', s: 'INTEREST CHARGE', v: -210.55 }];
  const o = 25000, c = Math.round((o - sum(L)) * 100) / 100;
  add('business-credit-line-adv-pay-nobal-mpd', doc(`<h1>Business Credit Line Statement</h1><p class="m">Billing period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$750.00'], ['Payment Due Date', '12/20/2026'], ['Credit Line', '$50,000.00']])}
  ${tx([['Date'], ['Description'], ['Advances', 1], ['Payments', 1]], L.map(r => [md(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '']))}`), L.map(r => E(r.d, r.v)));
}
{ // 5 Same without any card words
  const L = [{ d: '2026-11-05', s: 'ADVANCE WIRE OUT', v: -12000 }, { d: '2026-11-20', s: 'PAYMENT', v: 3000 }, { d: '2026-11-30', s: 'INTEREST', v: -210.55 }];
  const o = 25000, c = Math.round((o - sum(L)) * 100) / 100;
  add('business-credit-line-adv-pay-nobal-plain', doc(`<h1>Business Credit Line Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)]])}
  ${tx([['Date'], ['Description'], ['Advances', 1], ['Payments', 1]], L.map(r => [md(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '']))}`), L.map(r => E(r.d, r.v)));
}
{ // 6 Auto finance: one signed column from the lender's side, no running balance
  const L = [{ d: '2026-11-05', s: 'PAYMENT', v: 412.5 }, { d: '2026-11-05', s: 'INTEREST', v: -38.2 }, { d: '2026-11-21', s: 'LATE CHARGE', v: -25 }];
  const o = 18240.35, c = Math.round((o - sum(L)) * 100) / 100;
  add('auto-finance-lender-signed-nobal', doc(`<h1>Vehicle Financing Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Next Payment Due 01/05/2027', '$412.50']])}
  <p class="m">Account Activity</p>${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.s, neg(-r.v)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 7 Auto finance: lender-signed with running balance owed, no loan words at all
  const L = [{ d: '2026-11-05', s: 'PAYMENT', v: 412.5 }, { d: '2026-11-05', s: 'INTEREST', v: -38.2 }, { d: '2026-11-21', s: 'LATE CHARGE', v: -25 }];
  const o = 18240.35, R = run(o, L, true), c = R[R.length - 1].bal;
  add('auto-finance-lender-signed-bal', doc(`<h1>Vehicle Financing Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Beginning Balance', '$' + n2(o)], ['Ending Balance', '$' + n2(c)], ['Next Payment Due 01/05/2027', '$412.50']])}
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(-r.v), n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 8 Auto loan, lender-signed with running balance, "Payoff Amount" and "Auto Loan" title
  const L = [{ d: '2026-11-05', s: 'REGULAR PAYMENT', v: 412.5 }, { d: '2026-11-05', s: 'INTEREST ACCRUED', v: -38.2 }, { d: '2026-11-21', s: 'LATE FEE', v: -25 }];
  const o = 18240.35, R = run(o, L, true), c = R[R.length - 1].bal;
  add('auto-loan-lender-signed-bal-payoff', doc(`<h1>Auto Loan Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Beginning Balance', '$' + n2(o)], ['Ending Balance', '$' + n2(c)], ['Payoff Amount', '$' + n2(c + 12.4)]])}
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(-r.v), n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 9 Mortgage, lender-signed, running principal balance, labels and amounts in the same cell
  const L = [{ d: '2026-11-01', s: 'PAYMENT RECEIVED', v: 1850 }, { d: '2026-11-16', s: 'LATE CHARGE', v: -92.5 }, { d: '2026-11-20', s: 'ADDITIONAL PRINCIPAL', v: 500 }];
  const o = 245000, R = run(o, L, true), c = R[R.length - 1].bal;
  add('mortgage-lender-signed-same-cell', doc(`<h1>Mortgage Statement</h1><p class="m">Statement Date: November 30, 2026</p>
  <p class="m">Previous Balance: $${n2(o)}</p><p class="m">New Balance: $${n2(c)}</p><p class="m">Amount Due: $1,850.00</p>
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(-r.v), n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 10 Lease statement, every amount printed positive, payment-due wording
  const L = [{ d: '2026-11-01', s: 'MONTHLY LEASE CHARGE', v: -449 }, { d: '2026-11-01', s: 'SALES TAX', v: -31.43 }, { d: '2026-11-08', s: 'PAYMENT RECEIVED - THANK YOU', v: 480.43 }, { d: '2026-11-25', s: 'EXCESS MILEAGE FEE', v: -60 }];
  const o = 480.43, c = Math.round((o - sum(L)) * 100) / 100;
  add('lease-all-positive-payment-due', doc(`<h1>Lease Account Statement</h1><p class="m">Billing period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Payment Due Date', '12/01/2026']])}
  ${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.s, n2(r.v)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 11 Student loan with "minimum payment due", holder-signed column, running balance owed printed positive
  const L = [{ d: '2026-11-10', s: 'AUTOPAY PAYMENT', v: 310 }, { d: '2026-11-30', s: 'INTEREST', v: -96.4 }];
  const o = 22100, R = run(o, L, true), c = R[R.length - 1].bal;
  add('student-loan-holder-signed-owed-bal', doc(`<h1>Student Loan Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['Current Balance', '$' + n2(c)], ['Minimum Payment Due', '$310.00']])}
  ${tx([['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, neg(r.v), n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 12 Overdraft line (UK), Paid out / Paid in, balance owed printed with D
  const L = [{ d: '2026-11-03', s: 'TRANSFER TO CURRENT ACCOUNT', v: -800 }, { d: '2026-11-17', s: 'REPAYMENT FROM CURRENT ACCOUNT', v: 500 }, { d: '2026-11-28', s: 'OVERDRAFT INTEREST', v: -12.37 }];
  const o = -1200, R = run(o, L), c = R[R.length - 1].bal;
  const b = v => `${n2(v)}${v < 0 ? ' D' : ''}`;
  add('uk-overdraft-line-D-balances', doc(`<h1>Overdraft Line Statement</h1><p class="m">Sort code 12-34-56 &nbsp; Statement period 01/11/2026 to 30/11/2026</p>
  ${kv([['Balance brought forward', b(o)], ['Balance carried forward', b(c)]])}
  ${tx([['Date'], ['Description'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1]], R.map(r => [dmon(r.d) + ' 2026', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', b(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 13 HELOC Advances/Payments with running balance and minimum payment due
  const L = [{ d: '2026-11-07', s: 'ADVANCE', v: -7500 }, { d: '2026-11-21', s: 'PAYMENT - THANK YOU', v: 1100 }, { d: '2026-11-30', s: 'FINANCE CHARGE', v: -301.17 }];
  const o = 51000, R = run(o, L, true), c = R[R.length - 1].bal;
  add('heloc-adv-pay-bal-mpd', doc(`<h1>HELOC Statement</h1><p class="m">Statement Period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$640.00'], ['Payment Due Date', '12/25/2026']])}
  ${tx([['Date'], ['Description'], ['Advances', 1], ['Payments', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 14 Installment loan, lender-signed CR for payments, no running balance
  const L = [{ d: '2026-11-09', s: 'PAYMENT', v: 275 }, { d: '2026-11-30', s: 'INTEREST', v: -41.9 }];
  const o = 6400, c = Math.round((o - sum(L)) * 100) / 100;
  add('personal-loan-cr-payments-nobal', doc(`<h1>Personal Loan Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Opening Balance', n2(o)], ['Closing Balance', n2(c)]])}
  ${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.s, r.v > 0 ? n2(r.v) + ' CR' : n2(r.v)]))}`), L.map(r => E(r.d, r.v)));
}

// ---------------------------------------------------------------- cards with credit-line and rewards words
{ // 15 Card printing Credit Line / Cash Advance Credit Line, charges positive, payments negative
  const L = [{ d: '2026-11-02', s: 'GROCERY MART #112', v: -84.12 }, { d: '2026-11-06', s: 'CASH ADVANCE ATM', v: -200 }, { d: '2026-11-12', s: 'PAYMENT THANK YOU', v: 650 }, { d: '2026-11-19', s: 'RETURN BOOK SHOP', v: 23.5 }, { d: '2026-11-30', s: 'INTEREST CHARGE ON CASH ADVANCES', v: -4.2 }];
  const o = 1210.44, c = Math.round((o - sum(L)) * 100) / 100;
  add('card-credit-line-cash-advance-line', doc(`<h1>Platinum Card</h1><p class="m">Opening/Closing Date 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Credit Line', '$5,000.00'], ['Cash Advance Credit Line', '$1,000.00'], ['Available Credit Line', '$' + n2(5000 - c)], ['Minimum Payment Due', '$35.00']])}
  ${tx([['Trans Date'], ['Post Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), md(r.d), r.s, neg(-r.v)]))}`), L.map(r => E(r.d, r.v)), { card: true });
}
{ // 16 Discover-like: Cashback Bonus box after the table, a redemption row in the table
  const L = [{ d: '2026-11-03', s: 'AMAZON MARKETPLACE', v: -45.99 }, { d: '2026-11-09', s: 'INTERNET PAYMENT - THANK YOU', v: 300 }, { d: '2026-11-15', s: 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', v: 20 }, { d: '2026-11-21', s: 'SHELL OIL 5744', v: -38.4 }];
  const o = 512.3, c = Math.round((o - sum(L)) * 100) / 100;
  add('card-cashback-bonus-box-after-table', doc(`<h1>Discover It Card</h1><p class="m">Open Date: Nov 01, 2026 - Close Date: Nov 30, 2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/27/2026']])}
  ${tx([['Trans. Date'], ['Purchases'], ['Amount', 1]], L.map(r => [md(r.d), r.s, neg(-r.v)]))}
  <div class="box">${kv([['Cashback Bonus Balance', '$52.30'], ['Earned this period', '$12.40'], ['Redeemed this period', '-$20.00']])}</div>`), L.map(r => E(r.d, r.v)), { card: true });
}
{ // 17 Card with a rewards box before the table and a Daily rewards line inside the table area
  const L = [{ d: '2026-11-04', s: 'UBER TRIP', v: -18.75 }, { d: '2026-11-10', s: 'PAYMENT RECEIVED', v: 120 }, { d: '2026-11-26', s: 'STREAMING SERVICE', v: -15.99 }];
  const o = 240, c = Math.round((o - sum(L)) * 100) / 100;
  add('card-rewards-box-before-table', doc(`<h1>Rewards Visa Signature</h1><p class="m">Statement Closing Date 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$25.00']])}
  <div class="box">${kv([['Rewards Summary', ''], ['Rewards earned this statement', '$3.45'], ['Rewards balance', '$61.20']])}</div>
  ${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.s, neg(-r.v)]))}`), L.map(r => E(r.d, r.v)), { card: true });
}
{ // 18 Corporate card, two cardholders with "Total for" subtotals, charges positive
  const A = [{ d: '2026-11-03', s: 'DELTA AIR LINES', v: -612.4 }, { d: '2026-11-04', s: 'MARRIOTT HOTEL', v: -389.1 }], B = [{ d: '2026-11-08', s: 'OFFICE DEPOT', v: -77.25 }, { d: '2026-11-12', s: 'CREDIT OFFICE DEPOT', v: 12 }];
  const P = [{ d: '2026-11-15', s: 'PAYMENT RECEIVED - THANK YOU', v: 2400 }];
  const all = [...P, ...A, ...B]; const o = 2400, c = Math.round((o - sum(all)) * 100) / 100;
  const rows = l => l.map(r => [md(r.d), r.s, neg(-r.v)]);
  add('corporate-card-two-cardholders', doc(`<h1>Corporate Card Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', n2(o)], ['New Balance', n2(c)], ['Payment Due Date', '12/20/2026'], ['Credit Limit', '25,000.00']])}
  <p class="m">Payments and Credits</p>${tx([['Date'], ['Description'], ['Amount', 1]], rows(P))}
  <p class="m">JANE DOE - Card ending 1001</p>${tx([['Date'], ['Description'], ['Amount', 1]], [...rows(A), ['', 'Total for JANE DOE', n2(-sum(A))]])}
  <p class="m">JOHN ROE - Card ending 2002</p>${tx([['Date'], ['Description'], ['Amount', 1]], [...rows(B), ['', 'Total for JOHN ROE', n2(-sum(B))]])}`), all.map(r => E(r.d, r.v)), { card: true });
}
{ // 19 Secured card with security deposit line and dated opening row
  const L = [{ d: '2026-11-02', s: 'WALMART SUPERCENTER', v: -64.2 }, { d: '2026-11-14', s: 'ONLINE PAYMENT', v: 100 }, { d: '2026-11-20', s: 'LATE FEE', v: -29 }];
  const o = 180.15, c = Math.round((o - sum(L)) * 100) / 100;
  add('secured-card-deposit-line', doc(`<h1>Secured Credit Card Statement</h1><p class="m">Billing Cycle 11/01/2026 - 11/30/2026</p>
  ${kv([['Security Deposit', '$500.00'], ['Credit Limit', '$500.00'], ['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$40.00']])}
  ${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.s, neg(-r.v)]))}`), L.map(r => E(r.d, r.v)), { card: true });
}

// ---------------------------------------------------------------- UK / CA date-once-per-day and dated opening rows
{ // 20 UK current account, date once per day, balance only on the last row of a day, dated b/f row
  const L = [{ d: '2026-11-02', s: 'CARD PAYMENT TESCO', v: -23.4 }, { d: '2026-11-02', s: 'CARD PAYMENT COSTA', v: -3.1 }, { d: '2026-11-02', s: 'FASTER PAYMENT FROM J SMITH', v: 150 }, { d: '2026-11-05', s: 'DIRECT DEBIT COUNCIL TAX', v: -142 }, { d: '2026-11-05', s: 'CARD PAYMENT AMAZON', v: -18.99 }, { d: '2026-11-09', s: 'SALARY ACME LTD', v: 2100 }];
  const o = 640.25, R = run(o, L);
  const rows = R.map((r, i) => [i === 0 || R[i - 1].d !== r.d ? dmon(r.d) + ' 2026' : '', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', i === R.length - 1 || R[i + 1].d !== r.d ? n2(r.bal) : '']);
  add('uk-date-once-bal-last-of-day-dated-bf', doc(`<h1>Current Account Statement</h1><p class="m">Sort code 20-00-00 &nbsp; 1 November to 30 November 2026</p>
  ${tx([['Date'], ['Description'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1]], [['01 Nov 2026', 'BALANCE BROUGHT FORWARD', '', '', n2(o)], ...rows])}`), L.map(r => E(r.d, r.v)));
}
{ // 21 UK date once per day, no running balance at all; opening and closing in the summary
  const L = [{ d: '2026-11-03', s: 'CARD PAYMENT SAINSBURYS', v: -41.2 }, { d: '2026-11-03', s: 'CARD PAYMENT TFL TRAVEL', v: -7.8 }, { d: '2026-11-03', s: 'REFUND ARGOS', v: 15 }, { d: '2026-11-12', s: 'STANDING ORDER RENT', v: -950 }, { d: '2026-11-12', s: 'BANK CREDIT EMPLOYER', v: 1800 }];
  const o = 300, c = Math.round((o + sum(L)) * 100) / 100;
  const rows = L.map((r, i) => [i === 0 || L[i - 1].d !== r.d ? dmon(r.d) : '', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '']);
  add('uk-date-once-no-balance', doc(`<h1>Everyday Account</h1><p class="m">Statement period 01/11/2026 to 30/11/2026</p>
  ${kv([['Opening balance', '£' + n2(o)], ['Closing balance', '£' + n2(c)]])}
  ${tx([['Date'], ['Description'], ['Money out', 1], ['Money in', 1]], rows)}`), L.map(r => E(r.d, r.v)));
}
{ // 22 Canadian chequing, date once per day, balance on every row
  const L = [{ d: '2026-11-03', s: 'Interac purchase - LOBLAWS', v: -86.15 }, { d: '2026-11-03', s: 'e-Transfer received', v: 200 }, { d: '2026-11-10', s: 'Pre-authorized debit HYDRO', v: -120.4 }, { d: '2026-11-10', s: 'Service fee', v: -4 }, { d: '2026-11-15', s: 'Payroll deposit', v: 1650.33 }];
  const o = 1012.08, R = run(o, L), c = R[R.length - 1].bal;
  const rows = R.map((r, i) => [i === 0 || R[i - 1].d !== r.d ? mond(r.d) : '', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.bal)]);
  add('ca-chequing-date-once-bal-each-row', doc(`<h1>Chequing Account Statement</h1><p class="m">Nov 1, 2026 to Nov 30, 2026</p>
  ${kv([['Opening balance on Nov 1, 2026', '$' + n2(o)], ['Closing balance on Nov 30, 2026', '$' + n2(c)]])}
  ${tx([['Date'], ['Description'], ['Withdrawals ($)', 1], ['Deposits ($)', 1], ['Balance ($)', 1]], rows)}`), L.map(r => E(r.d, r.v)));
}
{ // 23 UK, dated b/f row, no running balance on rows, closing in summary only
  const L = [{ d: '2026-11-04', s: 'DD BRITISH GAS', v: -65 }, { d: '2026-11-11', s: 'BGC SALARY', v: 1900 }, { d: '2026-11-19', s: 'CARD TESCO STORES', v: -54.32 }];
  const o = 410.1, c = Math.round((o + sum(L)) * 100) / 100;
  add('uk-dated-bf-row-no-row-balances', doc(`<h1>Current Account</h1><p class="m">Sort code 30-00-00 &nbsp; Period 01/11/2026 to 30/11/2026</p>
  ${kv([['Closing balance', '£' + n2(c)]])}
  ${tx([['Date'], ['Details'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1]], [['01 Nov 2026', 'Balance brought forward', '', '', n2(o)], ...L.map(r => [dmon(r.d) + ' 2026', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', '']), ['30 Nov 2026', 'Balance carried forward', '', '', n2(c)]])}`), L.map(r => E(r.d, r.v)));
}

// ---------------------------------------------------------------- usual bank layouts
{ // 24 US checking, two pages with carried / brought forward lines
  const L1 = [{ d: '2026-11-02', s: 'POS PURCHASE TARGET', v: -54.1 }, { d: '2026-11-04', s: 'ACH DEPOSIT PAYROLL', v: 1500 }, { d: '2026-11-08', s: 'CHECK 1042', v: -300 }];
  const L2 = [{ d: '2026-11-15', s: 'ATM WITHDRAWAL', v: -100 }, { d: '2026-11-21', s: 'ZELLE FROM A LEE', v: 45 }, { d: '2026-11-28', s: 'MONTHLY SERVICE FEE', v: -12 }];
  const o = 820.55, R = run(o, [...L1, ...L2]), mid = R[2].bal, c = R[5].bal;
  const h = [['Date'], ['Description'], ['Amount', 1], ['Balance', 1]], rr = l => l.map(r => [md(r.d), r.s, neg(r.v), n2(r.bal)]);
  add('us-checking-two-pages-cf-bf', doc(`<div class="pb"><h1>Everyday Checking</h1><p class="m">Statement period 11/01/2026 through 11/30/2026</p>
  ${kv([['Beginning balance', '$' + n2(o)], ['Ending balance', '$' + n2(c)]])}${tx(h, [...rr(R.slice(0, 3)), ['', 'Balance carried forward', '', n2(mid)]])}</div>
  ${tx(h, [['', 'Balance brought forward', '', n2(mid)], ...rr(R.slice(3))])}`), [...L1, ...L2].map(r => E(r.d, r.v)));
}
{ // 25 Wells-style: one written-out date at the top, M/D rows, Deposits/Withdrawals, ending daily balance
  const L = [{ d: '2026-11-03', s: 'Purchase authorized on 11/01 Safeway', v: -62.18 }, { d: '2026-11-03', s: 'Online Transfer From Savings', v: 300 }, { d: '2026-11-17', s: 'ATM Withdrawal', v: -60 }, { d: '2026-11-24', s: 'Direct Dep Acme Payroll', v: 1210.4 }];
  const o = 455.6, R = run(o, L), c = R[R.length - 1].bal;
  const rows = R.map((r, i) => [`${+r.d.slice(5, 7)}/${+r.d.slice(8, 10)}`, r.s, r.v > 0 ? n2(r.v) : '', r.v < 0 ? n2(r.v) : '', i === R.length - 1 || R[i + 1].d !== r.d ? n2(r.bal) : '']);
  add('wells-style-written-date', doc(`<h1>Everyday Checking</h1><p class="m">November 30, 2026 &nbsp; Page 1 of 1</p>
  ${kv([['Beginning balance on 11/1', '$' + n2(o)], ['Ending balance on 11/30', '$' + n2(c)]])}
  ${tx([['Date'], ['Description'], ['Deposits/ Credits', 1], ['Withdrawals/ Debits', 1], ['Ending daily balance', 1]], rows)}`), L.map(r => E(r.d, r.v)));
}
{ // 26 Australian bank, CR / DR balances, going overdrawn
  const L = [{ d: '2026-11-02', s: 'EFTPOS WOOLWORTHS', v: -120.5 }, { d: '2026-11-06', s: 'DIRECT DEBIT TELSTRA', v: -89 }, { d: '2026-11-12', s: 'SALARY ACME PTY LTD', v: 2300 }, { d: '2026-11-20', s: 'TRANSFER TO SAVINGS', v: -2200 }];
  const o = 50, R = run(o, L), c = R[R.length - 1].bal;
  const b = v => `${n2(v)} ${v < 0 ? 'DR' : 'CR'}`;
  add('au-cr-dr-balances-overdrawn', doc(`<h1>Everyday Account</h1><p class="m">BSB 062-000 &nbsp; Statement period 1 Nov 2026 to 30 Nov 2026</p>
  ${kv([['Opening Balance', '$' + b(o)], ['Closing Balance', '$' + b(c)]])}
  ${tx([['Date'], ['Transaction'], ['Debit', 1], ['Credit', 1], ['Balance', 1]], R.map(r => [dmon(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', b(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 27 Indian bank, lakh grouping, DD/MM/YY, Chq/Ref column
  const L = [{ d: '2026-11-02', s: 'UPI/DR/412345/SWIGGY', r: '412345', v: -450 }, { d: '2026-11-05', s: 'NEFT CR-ACME TECH PVT LTD-SALARY', r: 'N30912', v: 125000 }, { d: '2026-11-09', s: 'ACH D- HDFC LIFE INSURANCE', r: '000213', v: -12500.5 }, { d: '2026-11-21', s: 'ATM WDL SBI MG ROAD', r: '771020', v: -10000 }];
  const o = 245310.25, R = run(o, L);
  const dd = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;
  add('in-bank-lakh-ddmmyy', doc(`<h1>Savings Account Statement</h1><p class="m">IFSC HDFC0000123 &nbsp; Statement From 01/11/2026 To 30/11/2026</p>
  ${kv([['Opening Balance', lakh(o)], ['Closing Balance', lakh(R[R.length - 1].bal)]])}
  ${tx([['Date'], ['Narration'], ['Chq./Ref.No.'], ['Value Dt'], ['Withdrawal Amt.', 1], ['Deposit Amt.', 1], ['Closing Balance', 1]], R.map(r => [dd(r.d), r.s, r.r, dd(r.d), r.v < 0 ? lakh(-r.v) : '', r.v > 0 ? lakh(r.v) : '', lakh(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 28 US sections statement, all amounts positive under section headings
  const D = [{ d: '2026-11-04', s: 'DIRECT DEPOSIT ACME CORP', v: 1800 }, { d: '2026-11-18', s: 'MOBILE DEPOSIT', v: 250 }];
  const W = [{ d: '2026-11-06', s: 'CARD PURCHASE KROGER', v: -88.31 }, { d: '2026-11-20', s: 'ONLINE PAYMENT TO VISA', v: -400 }];
  const C = [{ d: '2026-11-09', s: 'Check 2201', v: -125 }];
  const o = 932.4, c = Math.round((o + sum([...D, ...W, ...C])) * 100) / 100;
  const r3 = l => l.map(r => [md(r.d), r.s, n2(r.v)]);
  add('us-sections-all-positive', doc(`<h1>Premier Checking</h1><p class="m">Statement period 11/01/2026 to 11/30/2026</p>
  ${kv([['Beginning Balance', '$' + n2(o)], ['Ending Balance', '$' + n2(c)]])}
  <p class="m">Deposits and Additions</p>${tx([['Date'], ['Description'], ['Amount', 1]], [...r3(D), ['', 'Total Deposits and Additions', n2(sum(D))]])}
  <p class="m">Electronic Withdrawals</p>${tx([['Date'], ['Description'], ['Amount', 1]], [...r3(W), ['', 'Total Electronic Withdrawals', n2(-sum(W))]])}
  <p class="m">Checks Paid</p>${tx([['Date'], ['Description'], ['Amount', 1]], [...r3(C), ['', 'Total Checks Paid', n2(-sum(C))]])}`), [...D, ...W, ...C].sort((a, b) => 0).map(r => E(r.d, r.v)));
}
{ // 29 Combined checking + savings statement
  const A = [{ d: '2026-11-03', s: 'DEBIT CARD SHELL', v: -45 }, { d: '2026-11-10', s: 'TRANSFER TO SAVINGS 4321', v: -200 }];
  const S = [{ d: '2026-11-10', s: 'TRANSFER FROM CHECKING 1234', v: 200 }, { d: '2026-11-30', s: 'INTEREST PAID', v: 0.42 }];
  const ra = run(1000, A), rs = run(5000, S);
  const h = [['Date'], ['Description'], ['Amount', 1], ['Balance', 1]];
  add('combined-checking-savings', doc(`<h1>Combined Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  <p class="m">Classic Checking Account ****1234</p>${kv([['Beginning balance', '$1,000.00'], ['Ending balance', '$' + n2(ra[1].bal)]])}${tx(h, ra.map(r => [md(r.d), r.s, neg(r.v), n2(r.bal)]))}
  <p class="m">Statement Savings Account ****4321</p>${kv([['Beginning balance', '$5,000.00'], ['Ending balance', '$' + n2(rs[1].bal)]])}${tx(h, rs.map(r => [md(r.d), r.s, neg(r.v), n2(r.bal)]))}`), [...A, ...S].map(r => E(r.d, r.v)));
}
{ // 30 Card with wrapped descriptions and a foreign-currency line under a charge
  const L = [{ d: '2026-11-05', s: 'HOTEL LE METROPOLE PARIS', w: 'EUR 210.00 @ 1.0912', v: -229.15 }, { d: '2026-11-09', s: 'FOREIGN TRANSACTION FEE', v: -6.87 }, { d: '2026-11-15', s: 'AUTOPAY PAYMENT - THANK YOU', v: 500 }];
  const o = 640, c = Math.round((o - sum(L)) * 100) / 100;
  add('card-wrapped-fx-lines', doc(`<h1>Travel Rewards Credit Card</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Payment Due Date', '12/22/2026'], ['Minimum Payment Due', '$40.00']])}
  ${tx([['Date'], ['Description'], ['Amount', 1]], L.map(r => [md(r.d), r.w ? `${r.s}<br>${r.w}` : r.s, neg(-r.v)]))}`), L.map(r => E(r.d, r.v)), { card: true });
}

{ // 31 Vehicle account with Charges / Payments columns, no running balance, owed balances
  const L = [{ d: '2026-11-01', s: 'MONTHLY INSTALLMENT DUE', v: -389.66 }, { d: '2026-11-04', s: 'PAYMENT - THANK YOU', v: 389.66 }, { d: '2026-11-19', s: 'LATE CHARGE', v: -19.48 }];
  const o = 14210.9, c = Math.round((o - sum(L)) * 100) / 100;
  add('vehicle-account-charges-payments-nobal', doc(`<h1>Vehicle Account Statement</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['Current Balance', '$' + n2(c)]])}
  ${tx([['Date'], ['Description'], ['Charges', 1], ['Payments', 1]], L.map(r => [md(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '']))}`), L.map(r => E(r.d, r.v)));
}
{ // 32 Overdraft line (US "Ready Reserve") with Withdrawals / Deposits, owed balance positive, minimum payment wording
  const L = [{ d: '2026-11-06', s: 'OVERDRAFT TRANSFER TO CHECKING', v: -300 }, { d: '2026-11-21', s: 'PAYMENT FROM CHECKING', v: 150 }, { d: '2026-11-30', s: 'FINANCE CHARGE', v: -6.11 }];
  const o = 450, R = run(o, L, true), c = R[R.length - 1].bal;
  add('ready-reserve-wd-dep-owed-bal-mpd', doc(`<h1>Ready Reserve Account</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>
  ${kv([['Previous Balance', '$' + n2(o)], ['New Balance', '$' + n2(c)], ['Minimum Payment Due', '$25.00']])}
  ${tx([['Date'], ['Description'], ['Withdrawals', 1], ['Deposits', 1], ['Balance', 1]], R.map(r => [md(r.d), r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.bal)]))}`), L.map(r => E(r.d, r.v)));
}
{ // 33 UK current account, dated b/f row with a two-digit year (HSBC style)
  const L = [{ d: '2026-11-04', s: 'DD BRITISH GAS', v: -65 }, { d: '2026-11-11', s: 'BGC SALARY', v: 1900 }, { d: '2026-11-19', s: 'CARD TESCO STORES', v: -54.32 }];
  const o = 410.1, R = run(o, L), c = R[R.length - 1].bal;
  add('uk-dated-bf-row-two-digit-year', doc(`<h1>Your Statement</h1><p class="m">Sort code 40-11-22 &nbsp; 1 November to 30 November 2026</p>
  ${tx([['Date'], ['Payment type and details'], ['Paid out', 1], ['Paid in', 1], ['Balance', 1]], [['01 Nov 26', 'BALANCE BROUGHT FORWARD', '', '', n2(o)], ...R.map(r => [dmon(r.d) + ' 26', r.s, r.v < 0 ? n2(r.v) : '', r.v > 0 ? n2(r.v) : '', n2(r.bal)]), ['30 Nov 26', 'BALANCE CARRIED FORWARD', '', '', n2(c)]])}`), L.map(r => E(r.d, r.v)));
}

// ---------------------------------------------------------------- run
const counts = { correct: 0, flagged: 0, SILENT: 0 };
const only = process.argv[2];
export const results = [];
for (const c of cases) {
  if (only && !c.name.includes(only)) continue;
  let r;
  try { r = await runPdf(c.name, c.html, c.expect, c.o); }
  catch (e) { r = { status: 'flagged', line: `${c.name}: error ${e.message}` }; }
  counts[r.status]++; results.push({ name: c.name, ...r });
  console.log(`${r.status} ${r.line}`);
}
const hand = await import('./hand.mjs');
for (const r of await hand.run(only)) { counts[r.status]++; console.log(`${r.status} ${r.line}`); }
console.log(`cert44: ${counts.correct} correct, ${counts.flagged} flagged, ${counts.SILENT} silent`);
if (counts.SILENT) process.exitCode = 1;
