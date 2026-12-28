// cert29 probe statements. Every number below is synthetic. Each case returns { pages, truth }.
import { html, table, kv, money as m, pdfPages, placed, bankRows } from './lib.mjs';
const $ = v => (v < 0 ? '-$' : '$') + m(v);
const sum = a => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;
export const cases = {};

// 1. US checking, Chase-like: sections with positive amounts, summary box, daily ending balance grid.
cases.us_sections_checking = async () => {
  const dep = [['11/03', 'Payroll Deposit ACME CORP PPD ID: 991', 2450.00], ['11/17', 'Zelle Payment From J Rivera', 120.00], ['11/28', 'Payroll Deposit ACME CORP PPD ID: 991', 2450.00]];
  const card = [['11/04', 'Card Purchase 11/02 Trader Joes #552 Austin TX Card 4410', 86.21], ['11/06', 'Card Purchase 11/05 Shell Oil 5741 Austin TX Card 4410', 41.07], ['11/12', 'ATM Withdrawal 11/12 600 Congress Ave Austin TX', 200.00], ['11/21', 'Card Purchase 11/20 Netflix.Com Los Gatos CA Card 4410', 15.49]];
  const elec = [['11/05', 'Austin Energy Utility Pymt PPD ID: 1746', 132.88], ['11/15', 'Chase Credit Crd Autopay PPD ID: 4760', 650.00], ['11/25', 'Online Transfer To Sav ...8812 Transaction#: 1904', 500.00]];
  const fees = [['11/30', 'Monthly Service Fee', 12.00]];
  const open = 3104.55;
  const all = [...dep.map(r => [r[0], r[2]]), ...card.map(r => [r[0], -r[2]]), ...elec.map(r => [r[0], -r[2]]), ...fees.map(r => [r[0], -r[2]])];
  const close = Math.round((open + sum(all.map(x => x[1]))) * 100) / 100;
  const sec = (title, rows) => `<h2>${title}</h2>` + table([{ h: 'DATE' }, { h: 'DESCRIPTION' }, { h: 'AMOUNT', n: 1 }], [...rows.map(r => [r[0], r[1], $(r[2])]), ['', `Total ${title.replace(/\b\w/g, c => c)}`, $(sum(rows.map(r => r[2])))]]);
  const body = `<h1>Lone Star Bank</h1><div class="m">Total Checking &nbsp; Account Number: 000000123456789</div><div>November 1, 2026 through November 30, 2026</div>
  <h2>Checking Summary</h2>${kv([['Beginning Balance', $(open)], ['Deposits and Additions', m(sum(dep.map(r => r[2])))], ['ATM &amp; Debit Card Withdrawals', '-' + m(sum(card.map(r => r[2])))], ['Electronic Withdrawals', '-' + m(sum(elec.map(r => r[2])))], ['Fees', '-' + m(12)], ['Ending Balance', $(close)]])}
  ${sec('Deposits and Additions', dep)}${sec('ATM &amp; Debit Card Withdrawals', card)}${sec('Electronic Withdrawals', elec)}${sec('Fees', fees)}
  <h2>Daily Ending Balance</h2>${table([{ h: 'DATE' }, { h: 'AMOUNT', n: 1 }, { h: 'DATE' }, { h: 'AMOUNT', n: 1 }], [['11/03', m(open + 2450), '11/04', m(open + 2450 - 86.21)], ['11/30', m(close), '', '']])}`;
  // the page orders rows by section, so truth is in section order
  return { pages: await pdfPages('c01', html(body)), truth: { kind: 'bank', amounts: [...dep.map(r => r[2]), ...card.map(r => -r[2]), ...elec.map(r => -r[2]), -12] } };
};

// 2. UK current account, date once per day, brought/carried forward across pages, headings repeated.
cases.uk_current_bf_cf = async () => {
  const raw = [['02 Nov', 'CARD PAYMENT TO TESCO STORES 3297', 0, 23.45], ['', 'CARD PAYMENT TO COSTA COFFEE', 0, 3.80], ['03 Nov', 'BGC ACME LTD SALARY', 2150.00, 0], ['', 'DD THAMES WATER', 0, 38.00], ['', 'SO RENT FLAT 2', 0, 950.00], ['05 Nov', 'CARD PAYMENT TO TFL TRAVEL CH', 0, 7.20], ['08 Nov', 'CASH ATM LLOYDS BANK', 0, 50.00], ['10 Nov', 'FPI J SMITH REF DINNER', 25.00, 0], ['', 'DD EDF ENERGY', 0, 74.10], ['14 Nov', 'CARD PAYMENT TO AMAZON.CO.UK', 0, 19.99],
    ['16 Nov', 'CARD PAYMENT TO SAINSBURYS', 0, 41.62], ['19 Nov', 'DD COUNCIL TAX', 0, 132.00], ['22 Nov', 'FPO SAVINGS POT', 0, 200.00], ['25 Nov', 'CARD PAYMENT TO PRET A MANGER', 0, 6.45], ['', 'CARD REFUND FROM ASOS.COM', 32.00, 0], ['28 Nov', 'CARD PAYMENT TO BOOTS', 0, 12.30]];
  const open = 812.40; let b = open; const rows = [];
  raw.forEach((r, i) => { b = Math.round((b + r[2] - r[3]) * 100) / 100; const lastOfDay = i === raw.length - 1 || raw[i + 1][0] !== ''; rows.push([r[0], r[1], r[3] ? m(r[3]) : '', r[2] ? m(r[2]) : '', lastOfDay ? m(b) : '']); });
  const cols = [{ h: 'Date' }, { h: 'Payment type and details' }, { h: 'Paid out', n: 1 }, { h: 'Paid in', n: 1 }, { h: 'Balance', n: 1 }];
  const p1 = rows.slice(0, 9), p2 = rows.slice(9);
  const bal9 = (() => { let x = open; raw.slice(0, 9).forEach(r => { x += r[2] - r[3]; }); return Math.round(x * 100) / 100; })();
  // row 9 is mid-day (10 Nov continues), so the carried-forward figure is the running balance after row 9
  const body = `<h1>Thameside Bank plc</h1><div class="m">Sort code 00-00-00 &nbsp; Account 00000000</div><div>Your statement 1 November to 30 November 2026</div>
  ${kv([['Opening balance', '£' + m(open)], ['Money in', '£' + m(sum(raw.map(r => r[2])))], ['Money out', '£' + m(sum(raw.map(r => r[3])))], ['Closing balance', '£' + m(b)]])}
  ${table(cols, [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', m(open)], ...p1, ['', 'BALANCE CARRIED FORWARD', '', '', m(bal9)]])}
  <div class="pb"></div><div class="m">Your statement continued &nbsp; Page 2 of 2</div>
  ${table(cols, [['', 'BALANCE BROUGHT FORWARD', '', '', m(bal9)], ...p2, ['', 'BALANCE CARRIED FORWARD', '', '', m(b)]])}`;
  return { pages: await pdfPages('c02', html(body)), truth: { kind: 'bank', amounts: raw.map(r => r[2] - r[3]) } };
};

// 3. US credit card, Chase-like vertical account summary, sections, interest table, YTD totals.
cases.us_card_sections = async () => {
  const pays = [['11/05', 'Payment Thank You - Web', -1250.00], ['11/18', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', -24.99]];
  const buys = [['10/29', 'UBER *EATS HELP.UBER.COM CA', 31.45], ['11/02', 'WHOLEFDS AUS 10255 AUSTIN TX', 112.08], ['11/07', 'SQ *FRANKLIN BARBECUE AUSTIN TX', 64.20], ['11/11', 'DELTA AIR 0062345678901 ATLANTA GA', 418.60], ['11/16', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', 24.99], ['11/22', 'HEB #023 AUSTIN TX', 76.33], ['11/25', 'SPOTIFY USA 877-778-1161 NY', 11.99]];
  const prev = 1250.00, newb = Math.round((prev + sum([...pays, ...buys].map(r => r[2]))) * 100) / 100;
  const sec = (t, rows) => `<tr><td colspan="3"><b>${t}</b></td></tr>` + rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2] < 0 ? '-' : ''}${m(r[2])}</td></tr>`).join('');
  const body = `<h1>Bluebonnet Rewards Visa Signature</h1><div class="m">Account Number: XXXX XXXX XXXX 4410</div><div>Opening/Closing Date 10/27/26 - 11/26/26</div>
  <div class="two"><div><h2>Account Summary</h2>${kv([['Previous Balance', $(prev)], ['Payment, Credits', '-' + $(1274.99)], ['Purchases', '+' + $(sum(buys.map(r => r[2])))], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', $(newb)]])}</div>
  <div><h2>Payment Information</h2>${kv([['New Balance', $(newb)], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/23/26']])}${kv([['Credit Limit', '$12,000'], ['Available Credit', '$' + m(12000 - newb)]])}</div></div>
  <h2>Account Activity</h2><table><tr><th>Date of Transaction</th><th>Merchant Name or Transaction Description</th><th class="n">$ Amount</th></tr>${sec('PAYMENTS AND OTHER CREDITS', pays)}${sec('PURCHASE', buys)}</table>
  <h2>Interest Charges</h2>${table([{ h: 'Balance Type' }, { h: 'Annual Percentage Rate (APR)', n: 1 }, { h: 'Balance Subject To Interest Rate', n: 1 }, { h: 'Interest Charges', n: 1 }], [['Purchases', '24.99%(v)(d)', '- 0 -', '- 0 -'], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -']])}
  <h2>2026 Totals Year-to-Date</h2>${kv([['Total fees charged in 2026', '$0.00'], ['Total interest charged in 2026', '$0.00']])}`;
  return { pages: await pdfPages('c03', html(body)), truth: { kind: 'card', amounts: [...pays, ...buys].map(r => r[2]) } };
};

// 4. Card with a horizontal payment summary (labels on one line, values below) and a rewards box.
cases.card_horizontal_summary = async () => {
  const rows = [['Nov 01', 'Nov 02', 'TARGET 00012345 DALLAS TX', 54.12], ['Nov 03', 'Nov 03', 'ONLINE PAYMENT - THANK YOU', -900.00], ['Nov 04', 'Nov 05', 'CHEVRON 0201234 PLANO TX', 48.90], ['Nov 09', 'Nov 10', 'COSTCO WHSE #0684 PLANO TX', 233.41], ['Nov 12', 'Nov 13', 'TARGET 00012345 DALLAS TX', -18.50], ['Nov 18', 'Nov 19', 'HULU 877-8244858 CA', 17.99], ['Nov 24', 'Nov 25', 'KROGER #614 PLANO TX', 92.67]];
  const prev = 900.00, newb = Math.round((prev + sum(rows.map(r => r[3]))) * 100) / 100;
  const purch = sum(rows.filter(r => r[3] > 0).map(r => r[3]));
  const body = `<h1>Prairie Card Services</h1><div class="m">Platinum Mastercard &nbsp; Account ending in 7782</div><div>Billing Period: 10/28/2026 - 11/27/2026</div>
  <table><tr><th>Previous Balance</th><th>Payments</th><th>Other Credits</th><th>Transactions</th><th>Cash Advances</th><th>Fees Charged</th><th>Interest Charged</th><th>New Balance</th></tr>
  <tr><td>${$(prev)}</td><td>-${$(900)}</td><td>-${$(18.5)}</td><td>+${$(purch)}</td><td>+$0.00</td><td>+$0.00</td><td>+$0.00</td><td>=${$(newb)}</td></tr></table>
  <div class="two"><div class="box">Minimum Payment Due: $35.00<br>Payment Due Date: Dec 22, 2026<br>Credit Limit: $8,500.00</div><div class="box">Rewards<br>Miles balance: 24,118<br>Earned this period: 446</div></div>
  <h2>Transactions</h2>${table([{ h: 'Trans Date' }, { h: 'Post Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], r[2], (r[3] < 0 ? '-' : '') + $(Math.abs(r[3])).replace('-', '')]))}
  <div>Total Transactions for This Period ${$(sum(rows.filter(r => r[3] > 0).map(r => r[3])))}</div>`;
  return { pages: await pdfPages('c04', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[3]) } };
};

// 5. Store card printing every amount positive (payment included), Synchrony-like.
cases.store_card_all_positive = async () => {
  const rows = [['11/02', 'P93810', 'HOMEMART #4412 FRISCO TX', 212.50], ['11/09', 'P93811', 'PAYMENT - THANK YOU', -100.00], ['11/14', 'P93812', 'HOMEMART.COM ONLINE', 39.98], ['11/20', 'P93813', 'HOMEMART #4412 FRISCO TX', 7.49]];
  const prev = 350.00, newb = Math.round((prev + sum(rows.map(r => r[3]))) * 100) / 100;
  const body = `<h1>HomeMart Credit Card</h1><div class="m">Account Number ending in 0921</div><div>Statement Closing Date 11/26/2026</div><div>Billing Cycle from 10/27/2026 to 11/26/2026</div>
  ${kv([['Previous Balance', $(prev)], ['(-) Payments', $(100)], ['(-) Other Credits', '$0.00'], ['(+) Purchases/Debits', $(259.97)], ['(+) Interest Charges', '$0.00'], ['New Balance', $(newb)], ['Minimum Payment Due', '$29.00'], ['Payment Due Date', '12/23/2026'], ['Credit Limit', '$2,000']])}
  <h2>Transaction Detail</h2>${table([{ h: 'Tran Date' }, { h: 'Reference #' }, { h: 'Description' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], r[2], '$' + m(Math.abs(r[3]))]))}`;
  return { pages: await pdfPages('c05', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[3]) } };
};

// 6. Corporate card: two cardholders, per-cardholder summaries with their own previous/new balances,
//    company payment, totals per cardholder.
cases.corporate_card_two_holders = async () => {
  const a = [['11/03', '11/04', '24492156', 'MARRIOTT CHICAGO IL', 612.40], ['11/06', '11/07', '24492157', 'UNITED 0162345 HOUSTON TX', 389.20], ['11/10', '11/11', '24492158', 'HERTZ RENT-A-CAR ORD IL', 145.77]];
  const b = [['11/05', '11/06', '24492201', 'STAPLES 0441 BOSTON MA', 88.15], ['11/19', '11/20', '24492202', 'ADOBE *CREATIVE CLD SAN JOSE CA', 59.99], ['11/21', '11/22', '24492203', 'STAPLES 0441 BOSTON MA', -12.30]];
  const pay = [['11/15', '11/15', '00000001', 'PAYMENT RECEIVED - THANK YOU', -2140.00]];
  const prevA = 1450.00, prevB = 690.00, prev = prevA + prevB;
  const newA = Math.round((prevA - 1450 + sum(a.map(r => r[4]))) * 100) / 100, newB = Math.round((prevB - 690 + sum(b.map(r => r[4]))) * 100) / 100;
  const newb = Math.round((prev + sum([...pay, ...a, ...b].map(r => r[4]))) * 100) / 100;
  const cols = [{ h: 'Trans Date' }, { h: 'Post Date' }, { h: 'Reference' }, { h: 'Description' }, { h: 'Amount', n: 1 }];
  const r5 = r => [r[0], r[1], r[2], r[3], (r[4] < 0 ? '-' : '') + m(r[4])];
  const holder = (name, end, rows, pv, nw) => `<h2>${name} &nbsp; Card ending ${end}</h2>${kv([['Previous Balance', $(pv)], ['New Balance', $(nw)]])}${table(cols, rows.map(r5))}<div>Total for ${name} ${$(sum(rows.map(r => r[4])))}</div>`;
  const body = `<h1>Midwest Commercial Card</h1><div class="m">Corporate Account: ACME WIDGETS INC &nbsp; Company account ending 0001</div><div>Statement Period 10/26/2026 to 11/25/2026</div>
  <h2>Company Summary</h2>${kv([['Previous Balance', $(prev)], ['Payments', '-' + $(2140)], ['New Charges', $(sum([...a, ...b].map(r => r[4])))], ['New Balance', $(newb)], ['Payment Due Date', '12/20/2026'], ['Credit Limit', '$25,000']])}
  <h2>Company Payments</h2>${table(cols, pay.map(r5))}
  ${holder('JANE DOE', '1001', a, prevA, newA)}${holder('RAJ PATEL', '1002', b, prevB, newB)}`;
  return { pages: await pdfPages('c06', html(body)), truth: { kind: 'card', amounts: [...pay, ...a, ...b].map(r => r[4]) } };
};

// 7. Rewards card with a cash-back box using "Opening balance"/"Closing balance" words beside the account box.
cases.card_cashback_box = async () => {
  const rows = [['Nov 2', 'STARBUCKS STORE 08812 SEATTLE WA', 6.45], ['Nov 4', 'INTERNET PAYMENT - THANK YOU', -500.00], ['Nov 8', 'SAFEWAY #1499 SEATTLE WA', 88.21], ['Nov 15', 'REI #11 SEATTLE WA', 149.95], ['Nov 26', 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', -25.00]];
  const prev = 640.12, newb = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Cascade Card</h1><div class="m">Account ending 3301</div><div>Open to Close Date: 10/28/2026 - 11/27/2026</div>
  <div class="two"><div>${kv([['Previous Balance', $(prev)], ['Payments and Credits', '-' + $(525)], ['Purchases', '+' + $(244.61)], ['New Balance', $(newb)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', 'December 24, 2026']])}</div>
  <div><b>Cashback Bonus</b>${kv([['Opening Balance', '$31.20'], ['Earned this period', '$2.45'], ['Redeemed', '-$25.00'], ['Closing Balance', '$8.65']])}</div></div>
  <h2>Transactions</h2>${table([{ h: 'Trans. date' }, { h: 'Purchases, payments and credits' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + '$' + m(r[2])]))}`;
  return { pages: await pdfPages('c07', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 8. Bank statement (running balance) with a linked credit card box printed above the account summary.
cases.bank_linked_card_box = async () => {
  const { rows, closing, amounts } = bankRows(2210.18, [{ d: '11/01', desc: 'POS DEBIT WALGREENS #3321', out: 18.74 }, { d: '11/03', desc: 'DIRECT DEP NORTHWIND PAYROLL', in: 1980.55 }, { d: '11/04', desc: 'ONLINE PMT TO CREDIT CARD ENDING 9921', out: 1100.00 }, { d: '11/09', desc: 'CHECK 1208', out: 240.00 }, { d: '11/14', desc: 'ATM CASH WITHDRAWAL', out: 100.00 }, { d: '11/18', desc: 'POS DEBIT KROGER #0412', out: 67.13 }, { d: '11/24', desc: 'INTEREST PAYMENT', in: 0.21 }]);
  const body = `<h1>Heartland Bank</h1><div>Statement Period: 11/01/2026 - 11/30/2026</div>
  <div class="box"><b>Your Heartland Visa ending 9921</b>${kv([['Previous Balance', '$1,100.00'], ['New Balance', '$842.37'], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/21/2026']])}</div>
  <h2>Premier Checking ...4410</h2>${kv([['Beginning Balance', $(2210.18)], ['Ending Balance', $(closing)]])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Debits', n: 1 }, { h: 'Credits', n: 1 }, { h: 'Balance', n: 1 }], rows.map(r => [r.d, r.desc, r.out ? m(r.out) : '', r.in ? m(r.in) : '', m(r.bal)]))}`;
  return { pages: await pdfPages('c08', html(body)), truth: { kind: 'bank', amounts } };
};

// 9. UK building society savings: interest-rate table after the transactions and a pending section.
cases.savings_interest_pending = async () => {
  const { rows, closing, amounts } = bankRows(12040.00, [{ d: '03/11/2026', desc: 'Transfer in from current account', in: 500.00 }, { d: '12/11/2026', desc: 'Withdrawal to nominated account', out: 1200.00 }, { d: '20/11/2026', desc: 'Transfer in from current account', in: 250.00 }, { d: '30/11/2026', desc: 'Interest', in: 38.42 }]);
  const body = `<h1>Northgate Building Society</h1><div>Easy Access Saver &nbsp; Statement period 01/11/2026 to 30/11/2026</div>
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Withdrawals', n: 1 }, { h: 'Deposits', n: 1 }, { h: 'Balance', n: 1 }], [['01/11/2026', 'Opening balance', '', '', m(12040)], ...rows.map(r => [r.d, r.desc, r.out ? m(r.out) : '', r.in ? m(r.in) : '', m(r.bal)]), ['30/11/2026', 'Closing balance', '', '', m(closing)]])}
  <h2>Interest rates applied</h2>${table([{ h: 'From' }, { h: 'To' }, { h: 'Rate (AER)', n: 1 }, { h: 'Balance', n: 1 }], [['01/11/2026', '15/11/2026', '4.10%', m(11340)], ['16/11/2026', '30/11/2026', '3.95%', m(11590)]])}
  <h2>Pending transactions</h2>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], [['01/12/2026', 'Transfer in from current account', m(300)]])}`;
  return { pages: await pdfPages('c09', html(body)), truth: { kind: 'bank', amounts } };
};

// 10. Line of credit: Advances / Payments / Balance owed.
cases.line_of_credit = async () => {
  const raw = [['11/02', 'ADVANCE - ONLINE TRANSFER TO CHK', 0, 2000], ['11/15', 'PAYMENT - THANK YOU', 450, 0], ['11/30', 'INTEREST CHARGE', 0, 61.17]];
  let b = 8200; const rows = raw.map(r => { b = Math.round((b + r[3] - r[2]) * 100) / 100; return [r[0], r[1], r[3] ? m(r[3]) : '', r[2] ? m(r[2]) : '', m(b)]; });
  const body = `<h1>Granite Bank</h1><div>Personal Line of Credit ending 5521 &nbsp; Statement Period 11/01/2026 - 11/30/2026</div>${kv([['Previous Balance', $(8200)], ['New Balance', $(b)], ['Credit Limit', '$15,000.00'], ['Minimum Payment Due', '$225.00'], ['Payment Due Date', '12/25/2026']])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Advances', n: 1 }, { h: 'Payments', n: 1 }, { h: 'Balance', n: 1 }], rows)}`;
  // natural for the user's books: an advance is money borrowed. No single right sign: require not-green.
  return { pages: await pdfPages('c10', html(body)), truth: { kind: 'bank', amounts: raw.map(r => r[2] - r[3]), mustNotBeGreen: true } };
};

// 11. Indian bank (HDFC-like): DD/MM/YY, Chq/Ref and Value Dt columns, wrapped narration, summary at the end.
cases.india_hdfc_like = async () => {
  const { rows, closing, amounts } = bankRows(25000.00, [{ d: '01/11/26', desc: 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-630512345678-PAYMENT FROM PHONE', ref: '0000630512345678', out: 412.00 }, { d: '03/11/26', desc: 'NEFT CR-ICIC0000104-ACME TECHNOLOGIES PVT LTD-SALARY NOV', ref: 'CITIN26123456', in: 85000.00 }, { d: '05/11/26', desc: 'ACH D- TP ACH HDFCLIFE-1234567', ref: '0000001234567', out: 5000.00 }, { d: '13/11/26', desc: 'ATW-512345XXXXXX1234-S1ANMU12-MUMBAI', ref: '0000000012345', out: 10000.00 }, { d: '22/11/26', desc: 'IMPS-630912345678-RAHUL S-HDFC-XXXXXXX1234-RENT', ref: '0000630912345678', out: 22000.00 }]);
  const tr = rows.map(r => [r.d, r.desc, r.ref, r.d, r.out ? m(r.out) : '', r.in ? m(r.in) : '', m(r.bal)]);
  const body = `<h1>Sample Bank Ltd</h1><div>Account Branch : ANDHERI EAST &nbsp; IFSC : SMPL0000123</div><div>Statement From : 01/11/2026 To : 30/11/2026</div>
  <table><tr><th>Date</th><th style="width:230px">Narration</th><th>Chq./Ref.No.</th><th>Value Dt</th><th class="n">Withdrawal Amt.</th><th class="n">Deposit Amt.</th><th class="n">Closing Balance</th></tr>${tr.map(r => `<tr>${r.map((v, i) => `<td class="${i >= 4 ? 'n' : ''}" ${i === 1 ? 'style="width:230px"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</table>
  <h2>Statement Summary</h2>${table([{ h: 'Opening Balance', n: 1 }, { h: 'Dr Count', n: 1 }, { h: 'Cr Count', n: 1 }, { h: 'Debits', n: 1 }, { h: 'Credits', n: 1 }, { h: 'Closing Bal', n: 1 }], [[m(25000), '4', '1', m(37412), m(85000), m(closing)]])}`;
  return { pages: await pdfPages('c11', html(body)), truth: { kind: 'bank', amounts } };
};

// 12. Australian bank: CR/DR balances, opening row, overdrawn mid-period.
cases.au_cr_dr_balances = async () => {
  const { rows, closing, amounts } = bankRows(120.00, [{ d: '02 Nov', desc: 'Transfer To Rent Smith Real Estate', out: 480.00 }, { d: '04 Nov', desc: 'Direct Credit Acme Pty Ltd Pay', in: 1850.00 }, { d: '09 Nov', desc: 'Woolworths 3021 Sydney AU Card xx1234', out: 96.40 }, { d: '17 Nov', desc: 'Opal Card Top Up', out: 50.00 }]);
  const cr = v => '$' + m(v) + (v < 0 ? ' DR' : ' CR');
  const body = `<h1>Harbour Bank</h1><div>Smart Access &nbsp; BSB 062-000 Account 1234 5678</div><div>Statement Period 1 Nov 2026 - 30 Nov 2026</div>
  ${table([{ h: 'Date' }, { h: 'Transaction' }, { h: 'Debit', n: 1 }, { h: 'Credit', n: 1 }, { h: 'Balance', n: 1 }], [['01 Nov', 'OPENING BALANCE', '', '', cr(120)], ...rows.map(r => [r.d, r.desc, r.out ? m(r.out) : '', r.in ? m(r.in) : '', cr(r.bal)]), ['30 Nov', 'CLOSING BALANCE', '', '', cr(closing)]])}`;
  return { pages: await pdfPages('c12', html(body)), truth: { kind: 'bank', amounts } };
};

// 13. Canadian chequing crossing New Year, cheques & debits / deposits & credits.
cases.ca_new_year = async () => {
  const { rows, closing, amounts } = bankRows(1530.44, [{ d: '17 Dec', desc: 'Interac purchase - 3811 LOBLAWS 1077', out: 132.18 }, { d: '22 Dec', desc: 'Payroll deposit MAPLE SYSTEMS', in: 2210.00 }, { d: '29 Dec', desc: 'Online Banking payment - 4410 HYDRO ONE', out: 145.00 }, { d: '02 Jan', desc: 'e-Transfer sent J TREMBLAY', out: 300.00 }, { d: '09 Jan', desc: 'Monthly fee', out: 4.00 }]);
  const body = `<h1>Northern Trust Bank of Canada</h1><div>Your chequing account statement &nbsp; From December 15, 2025 to January 14, 2026</div>
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Cheques &amp; Debits ($)', n: 1 }, { h: 'Deposits &amp; Credits ($)', n: 1 }, { h: 'Balance ($)', n: 1 }], [['15 Dec', 'Opening balance', '', '', m(1530.44)], ...rows.map(r => [r.d, r.desc, r.out ? m(r.out) : '', r.in ? m(r.in) : '', m(r.bal)]), ['14 Jan', 'Closing balance', '', '', m(closing)]])}`;
  return { pages: await pdfPages('c13', html(body)), truth: { kind: 'bank', amounts, dates: ['2025-12-17', '2025-12-22', '2025-12-29', '2026-01-02', '2026-01-09'] } };
};

// 14. Wells-Fargo-like: deposits/additions and withdrawals/subtractions, ending daily balance only on the last row of a day,
//     check number column.
cases.us_ending_daily_balance = async () => {
  const raw = [['11/2', '', 'Purchase authorized on 10/31 Safeway #1711 Oakland CA', 0, 54.20], ['11/2', '', 'Mobile Deposit : Ref Number :611020123', 300.00, 0], ['11/3', '1312', 'Check', 0, 125.00], ['11/9', '', 'Gusto Payroll 112026 Acme Inc', 2600.00, 0], ['11/9', '', 'Recurring Payment authorized on 11/08 Comcast', 0, 89.99], ['11/9', '', 'Recurring Payment authorized on 11/08 Spotify', 0, 11.99], ['11/20', '', 'Online Transfer to Savings xxxxxx1234 Ref #Ib0abcd', 0, 750.00]];
  const open = 1204.33; let b = open; const rows = raw.map((r, i) => { b = Math.round((b + r[3] - r[4]) * 100) / 100; const last = i === raw.length - 1 || raw[i + 1][0] !== r[0]; return [r[0], r[1], r[2], r[3] ? m(r[3]) : '', r[4] ? m(r[4]) : '', last ? m(b) : '']; });
  const body = `<h1>Golden Gate Bank</h1><div>Everyday Checking &nbsp; November 1, 2026 - November 30, 2026</div>${kv([['Beginning balance on 11/1', $(open)], ['Deposits/Additions', m(2900)], ['Withdrawals/Subtractions', '-' + m(1031.18)], ['Ending balance on 11/30', $(b)]])}
  <h2>Transaction history</h2>${table([{ h: 'Date' }, { h: 'Check Number' }, { h: 'Description' }, { h: 'Deposits/ Additions', n: 1 }, { h: 'Withdrawals/ Subtractions', n: 1 }, { h: 'Ending daily balance', n: 1 }], [...rows, ['', '', 'Ending balance on 11/30', '', '', m(b)], ['', '', 'Totals', m(2900), m(1031.18), '']])}`;
  return { pages: await pdfPages('c14', html(body)), truth: { kind: 'bank', amounts: raw.map(r => r[3] - r[4]) } };
};

// 15. Neobank "spending account": signed amount + running balance, plus a credit-builder card box (minimum payment,
//     payment due date, available credit). Deposits are Zelle / Cash App, no "deposit" wording.
cases.neobank_spending_with_card_box = async () => {
  const { rows, closing, amounts } = bankRows(420.00, [{ d: '11/01/2026', desc: 'Zelle from MARIA LOPEZ', in: 600.00 }, { d: '11/02/2026', desc: 'Debit card purchase - CHIPOTLE 2231', out: 14.85 }, { d: '11/05/2026', desc: 'Cash App credit - J LOPEZ', in: 150.00 }, { d: '11/08/2026', desc: 'Debit card purchase - WALMART 5212', out: 88.40 }, { d: '11/15/2026', desc: 'Transfer to Credit Builder', out: 200.00 }, { d: '11/22/2026', desc: 'Debit card purchase - SHELL 0231', out: 35.10 }]);
  const body = `<h1>Bright Money</h1><div>Spending Account &nbsp; Account number ending 0042</div><div>Statement period: 11/01/2026 to 11/30/2026</div>
  ${kv([['Beginning balance', $(420)], ['Ending balance', $(closing)]])}
  <div class="box"><b>Secured Credit Builder Visa</b>${kv([['Minimum payment due', '$0.00'], ['Payment due date', '12/20/2026'], ['Available credit', '$200.00']])}</div>
  <h2>Transactions</h2>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }, { h: 'Balance', n: 1 }], rows.map(r => [r.d, r.desc, (r.in ? '' : '-') + '$' + m(r.in || r.out), '$' + m(r.bal)]))}`;
  return { pages: await pdfPages('c15', html(body)), truth: { kind: 'bank', amounts } };
};

// 16. Credit union combined statement: share savings + share draft each with running balance (documented limit: expect flagged).
cases.cu_combined = async () => {
  const s = bankRows(500.00, [{ d: '11/30', desc: 'Dividend', in: 0.41 }]);
  const c = bankRows(1320.00, [{ d: '11/04', desc: 'POS WITHDRAWAL ALDI 77', out: 61.30 }, { d: '11/12', desc: 'ACH DEPOSIT EMPLOYER PAY', in: 1400.00 }, { d: '11/19', desc: 'SHARE DRAFT 401', out: 900.00 }]);
  const t = (x, o) => table([{ h: 'Date' }, { h: 'Transaction Description' }, { h: 'Withdrawals', n: 1 }, { h: 'Deposits', n: 1 }, { h: 'Balance', n: 1 }], [['11/01', 'Beginning Balance', '', '', m(o)], ...x.rows.map(r => [r.d, r.desc, r.out ? m(r.out) : '', r.in ? m(r.in) : '', m(r.bal)]), ['11/30', 'Ending Balance', '', '', m(x.closing)]]);
  const body = `<h1>Riverbend Federal Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><h2>Regular Share Savings 0001</h2>${t(s, 500)}<h2>Share Draft Checking 0009</h2>${t(c, 1320)}`;
  return { pages: await pdfPages('c16', html(body)), truth: { kind: 'bank', amounts: [...s.amounts, ...c.amounts] } };
};

// 17. Indian credit card: credits marked Cr, charges unmarked, horizontal summary with wrapped labels.
cases.india_card_cr = async () => {
  const rows = [['02/11/2026', 'SWIGGY BANGALORE', 640.00], ['05/11/2026', 'PAYMENT RECEIVED - NETBANKING', -18500.00], ['09/11/2026', 'AMAZON PAY INDIA', 2399.00], ['14/11/2026', 'AMAZON PAY INDIA REFUND', -399.00], ['21/11/2026', 'IRCTC E-TICKETING', 1845.60], ['28/11/2026', 'GST ON FEES', 0.00]].filter(r => r[2] !== 0);
  const prev = 18500.00, total = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Sample Card Services</h1><div>Credit Card Statement &nbsp; Statement Date 30/11/2026 &nbsp; Statement Period 01/11/2026 to 30/11/2026</div>
  <table><tr><th>Previous</th><th>Payments/</th><th>Purchases/</th><th>Finance</th><th>Total</th></tr><tr><th>Balance</th><th>Credits</th><th>Debits</th><th>Charges</th><th>Dues</th></tr>
  <tr><td>${m(prev)}</td><td>${m(18899)}</td><td>${m(4884.6)}</td><td>0.00</td><td>${m(total)}</td></tr></table>
  ${kv([['Minimum Amount Due', '₹' + m(250)], ['Payment Due Date', '20/12/2026'], ['Credit Limit', '₹' + m(150000)]])}
  <h2>Domestic Transactions</h2>${table([{ h: 'Date' }, { h: 'Transaction Description' }, { h: 'Amount (in Rs.)', n: 1 }], rows.map(r => [r[0], r[1], m(r[2]) + (r[2] < 0 ? ' Cr' : '')]))}`;
  return { pages: await pdfPages('c17', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 18. Hand-placed multi-page US statement, page 2 without headings and shifted 40pt left; footer lines.
cases.placed_shift_page2 = async () => {
  const { rows, closing, amounts } = bankRows(980.00, [{ d: '11/02', desc: 'ACH CREDIT STRIPE TRANSFER', in: 1240.18 }, { d: '11/03', desc: 'DEBIT CARD AMZN Mktp US', out: 63.41 }, { d: '11/07', desc: 'ACH DEBIT GEICO AUTO', out: 141.70 }, { d: '11/12', desc: 'ACH CREDIT STRIPE TRANSFER', in: 512.06 }, { d: '11/16', desc: 'DEBIT CARD COSTCO GAS', out: 52.33 }, { d: '11/20', desc: 'WIRE TRANSFER IN REF 4411', in: 3000.00 }, { d: '11/24', desc: 'DEBIT CARD HOME DEPOT 0611', out: 412.98 }, { d: '11/29', desc: 'SERVICE CHARGE', out: 15.00 }]);
  const line = (y, r, dx = 0) => ({ y, c: [[50 + dx, r.d], [100 + dx, r.desc], ...(r.out ? [[400 + dx, m(r.out), 'r']] : []), ...(r.in ? [[480 + dx, m(r.in), 'r']] : []), [560 + dx, m(r.bal), 'r']] });
  const p1 = [{ y: 760, s: 14, c: [[50, 'Pecos Valley Bank']] }, { y: 742, c: [[50, 'Business Checking  Statement Period 11/01/2026 - 11/30/2026']] }, { y: 724, c: [[50, 'Beginning Balance'], [300, '$980.00', 'r']] }, { y: 712, c: [[50, 'Ending Balance'], [300, '$' + m(closing), 'r']] },
    { y: 690, c: [[50, 'Date'], [100, 'Description'], [355, 'Withdrawals'], [445, 'Deposits'], [530, 'Balance']] }, ...rows.slice(0, 5).map((r, i) => line(675 - i * 14, r)), { y: 60, c: [[50, 'Member FDIC'], [480, 'Page 1 of 2']] }];
  const p2 = [{ y: 760, c: [[50, 'Pecos Valley Bank  Business Checking  continued']] }, ...rows.slice(5).map((r, i) => line(730 - i * 14, r, -40)), { y: 60, c: [[50, 'Member FDIC'], [480, 'Page 2 of 2']] }];
  return { pages: placed([p1, p2]), truth: { kind: 'bank', amounts } };
};

// 19. Hand-placed card statement: CR printed as a separate text run, two cards with "Transactions this cycle" subtotals,
//     interest charge line without a date.
cases.placed_card_two_cards = async () => {
  const a = [['11/03', 'COSTCO WHOLESALE #112', 210.44], ['11/05', 'PAYMENT RECEIVED THANK YOU', -1500.00], ['11/12', 'TRADER JOES #188', 45.10]];
  const b = [['11/08', 'APPLE.COM/BILL', 9.99], ['11/19', 'TARGET T-1450', 61.27], ['11/21', 'TARGET T-1450 RETURN', -20.00]];
  const interest = 18.32; const prev = 1500, newb = Math.round((prev + sum([...a, ...b].map(r => r[2])) + interest) * 100) / 100;
  const row = (y, r) => ({ y, c: [[50, r[0]], [100, r[1]], [520, m(r[2]), 'r'], ...(r[2] < 0 ? [[524, 'CR']] : [])] });
  const p = [{ y: 770, s: 14, c: [[50, 'Summit Card Visa Signature']] }, { y: 752, c: [[50, 'Statement closing date 11/26/2026'], [330, 'Billing cycle 10/27/2026 - 11/26/2026']] },
    { y: 734, c: [[50, 'Previous balance'], [250, m(prev), 'r'], [330, 'Minimum payment due'], [520, '41.00', 'r']] }, { y: 722, c: [[50, 'New balance'], [250, m(newb), 'r'], [330, 'Payment due date'], [520, '12/22/2026', 'r']] },
    { y: 700, c: [[50, 'Date'], [100, 'Description'], [490, 'Amount']] },
    { y: 685, c: [[50, 'Card ending 0101 - ALEX MORGAN']] }, ...a.map((r, i) => row(671 - i * 14, r)), { y: 629, c: [[100, 'Transactions this cycle (card 0101)'], [520, m(sum(a.map(r => r[2]))), 'r']] },
    { y: 612, c: [[50, 'Card ending 0202 - SAM MORGAN']] }, ...b.map((r, i) => row(598 - i * 14, r)), { y: 556, c: [[100, 'Transactions this cycle (card 0202)'], [520, m(sum(b.map(r => r[2]))), 'r']] },
    { y: 535, c: [[100, 'INTEREST CHARGE ON PURCHASES'], [520, m(interest), 'r']] }, { y: 515, c: [[100, 'Total interest for this period'], [520, m(interest), 'r']] }];
  // "Transactions this cycle" lines are subtotals; the negative sums print without CR here, which is how some issuers do it
  return { pages: placed([p]), truth: { kind: 'card', amounts: [...a, ...b].map(r => r[2]).concat([interest]) } };
};

// 20. Newest-first online statement export with signed amounts and running balance, opening/closing in header.
cases.newest_first_export = async () => {
  const { rows, closing, amounts } = bankRows(5000.00, [{ d: '2026-11-01', desc: 'Card purchase IKEA', out: 349.00 }, { d: '2026-11-04', desc: 'Salary ACME', in: 3100.00 }, { d: '2026-11-04', desc: 'Card purchase LIDL', out: 22.47 }, { d: '2026-11-10', desc: 'Transfer to J Doe', out: 150.00 }, { d: '2026-11-21', desc: 'Card purchase SHELL', out: 60.00 }]);
  const body = `<h1>Online Banking - Account activity</h1><div>Everyday Account &nbsp; 01 Nov 2026 to 30 Nov 2026</div>${kv([['Opening balance', m(5000)], ['Closing balance', m(closing)]])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }, { h: 'Balance', n: 1 }], [...rows].reverse().map(r => [r.d, r.desc, (r.in ? '+' : '-') + m(r.in || r.out), m(r.bal)]))}`;
  return { pages: await pdfPages('c20', html(body)), truth: { kind: 'bank', amounts: [...amounts].reverse() } };
};

// 21. Card statement printing charges NEGATIVE and payments positive (signed from the account holder's view).
cases.card_charges_negative = async () => {
  const rows = [['11/02/2026', 'NETFLIX.COM', -15.49], ['11/06/2026', 'PAYMENT RECEIVED - THANK YOU', 600.00], ['11/09/2026', 'WALGREENS #4410', -23.18], ['11/18/2026', 'BEST BUY 00012', -499.99], ['11/22/2026', 'BEST BUY 00012 CREDIT', 50.00]];
  const prev = 600.00, newb = Math.round((prev - sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Lakeside Credit Union Visa</h1><div>Card statement &nbsp; Statement period 10/27/2026 - 11/26/2026</div>${kv([['Previous balance', $(prev)], ['New balance', $(newb)], ['Minimum payment due', '$25.00'], ['Payment due date', '12/21/2026'], ['Credit limit', '$5,000.00']])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + m(r[2])]))}`;
  return { pages: await pdfPages('c21', html(body)), truth: { kind: 'card', amounts: rows.map(r => -r[2]) } };
};

// 22. US savings (money market) with deposits/withdrawals sections, positive amounts, dividends, and a
//     pending-deposit note line above the deposits table (short line with "pending").
cases.mm_sections_pending_note = async () => {
  const dep = [['11/04', 'Transfer from Checking ...4410', 1000.00], ['11/30', 'Dividend', 12.61]];
  const wd = [['11/18', 'Transfer to Checking ...4410', 400.00]];
  const open = 8800.00, close = Math.round((open + 1012.61 - 400) * 100) / 100;
  const body = `<h1>Summit Savings Bank</h1><div>Money Market Account ...7781 &nbsp; Statement Period 11/01/2026 - 11/30/2026</div>${kv([['Beginning Balance', $(open)], ['Deposits', m(1012.61)], ['Withdrawals', m(400)], ['Ending Balance', $(close)]])}
  <h2>Deposits</h2><div class="m">Excludes pending items</div>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], dep.map(r => [r[0], r[1], m(r[2])]))}
  <h2>Withdrawals</h2>${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], wd.map(r => [r[0], r[1], m(r[2])]))}`;
  return { pages: await pdfPages('c22', html(body)), truth: { kind: 'bank', amounts: [...dep.map(r => r[2]), ...wd.map(r => -r[2])] } };
};

// 23. Same horizontal card summary with labels that fit on one line each (no wrapping).
cases.card_horizontal_oneline = async () => {
  const rows = [['Nov 01', 'TARGET 00012345 DALLAS TX', 54.12], ['Nov 03', 'ONLINE PAYMENT - THANK YOU', -900.00], ['Nov 09', 'COSTCO WHSE #0684 PLANO TX', 233.41], ['Nov 12', 'TARGET 00012345 DALLAS TX', -18.50], ['Nov 24', 'KROGER #614 PLANO TX', 92.67]];
  const prev = 900.00, newb = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Prairie Card Services</h1><div class="m">Platinum Mastercard &nbsp; Account ending in 7782</div><div>Billing Period: 10/28/2026 - 11/27/2026</div>
  <table style="white-space:nowrap"><tr><th>Previous Balance</th><th>Payments</th><th>Credits</th><th>Purchases</th><th>Fees</th><th>Interest</th><th>New Balance</th></tr>
  <tr><td>${$(prev)}</td><td>-${$(900)}</td><td>-${$(18.5)}</td><td>+${$(380.2)}</td><td>+$0.00</td><td>+$0.00</td><td>=${$(newb)}</td></tr></table>
  <div class="box">Minimum Payment Due: $35.00 &nbsp; Payment Due Date: Dec 22, 2026</div>
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + '$' + m(r[2])]))}`;
  return { pages: await pdfPages('c23', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 24. Neobank spending account with a card box, but with a payroll direct deposit (the deposit safety net should catch it).
cases.neobank_with_direct_deposit = async () => {
  const { rows, closing, amounts } = bankRows(80.00, [{ d: '11/01/2026', desc: 'Direct Deposit - ACME CORP', in: 1200.00 }, { d: '11/02/2026', desc: 'Debit card purchase - CHIPOTLE 2231', out: 14.85 }, { d: '11/08/2026', desc: 'Debit card purchase - WALMART 5212', out: 88.40 }, { d: '11/15/2026', desc: 'Transfer to Credit Builder', out: 200.00 }]);
  const body = `<h1>Bright Money</h1><div>Spending Account &nbsp; Account number ending 0042</div><div>Statement period: 11/01/2026 to 11/30/2026</div>
  ${kv([['Beginning balance', $(80)], ['Ending balance', $(closing)]])}
  <div class="box"><b>Secured Credit Builder Visa</b>${kv([['Minimum payment due', '$0.00'], ['Payment due date', '12/20/2026']])}</div>
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }, { h: 'Balance', n: 1 }], rows.map(r => [r.d, r.desc, (r.in ? '' : '-') + '$' + m(r.in || r.out), '$' + m(r.bal)]))}`;
  return { pages: await pdfPages('c24', html(body)), truth: { kind: 'bank', amounts } };
};

// 25. Prepaid debit card account (bank-like, card words only): signed amounts with running balance.
cases.prepaid_card_account = async () => {
  const { rows, closing, amounts } = bankRows(25.00, [{ d: '11/03', desc: 'Load from ACME PAYROLL', in: 640.00 }, { d: '11/04', desc: 'Purchase DOLLAR GENERAL #1201', out: 22.18 }, { d: '11/09', desc: 'ATM withdrawal fee', out: 2.50 }, { d: '11/09', desc: 'ATM withdrawal', out: 100.00 }]);
  const body = `<h1>PayRight Prepaid Mastercard</h1><div>Card account ending 8812 &nbsp; Statement period 11/01/2026 - 11/30/2026</div>${kv([['Beginning balance', $(25)], ['Ending balance', $(closing)]])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }, { h: 'Balance', n: 1 }], rows.map(r => [r.d, r.desc, (r.in ? '' : '-') + m(r.in || r.out), m(r.bal)]))}`;
  return { pages: await pdfPages('c25', html(body)), truth: { kind: 'bank', amounts } };
};

// 26. UK credit card (Barclaycard-like): credits as "250.00CR" glued, previous/new balance, Direct Debit payment.
cases.uk_card_glued_cr = async () => {
  const rows = [['03 Nov', 'TESCO STORES 2231 LONDON', 45.60], ['07 Nov', 'PAYMENT BY DIRECT DEBIT - THANK YOU', -320.15], ['12 Nov', 'RYANAIR DUBLIN', 89.99], ['15 Nov', 'ZARA UK LTD REFUND', -35.99], ['21 Nov', 'UBER *TRIP LONDON', 14.20]];
  const prev = 320.15, newb = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Albion Card</h1><div>Your statement &nbsp; Statement date 26 Nov 2026 &nbsp; Period 27 Oct 2026 to 26 Nov 2026</div>${kv([['Previous balance', '£' + m(prev)], ['New balance', '£' + m(newb)], ['Minimum payment', '£25.00'], ['Payment due date', '19 Dec 2026'], ['Credit limit', '£4,000']])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], rows.map(r => [r[0], r[1], m(r[2]) + (r[2] < 0 ? 'CR' : '')]))}`;
  return { pages: await pdfPages('c26', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 27. Pending section printed BEFORE the posted transactions on a card statement.
cases.card_pending_first = async () => {
  const pend = [['11/26', 'SHELL OIL 57444 HOUSTON TX', 40.00]];
  const rows = [['11/02', 'H-E-B #591 HOUSTON TX', 64.18], ['11/05', 'AUTOPAY PAYMENT - THANK YOU', -410.00], ['11/13', 'AMC THEATRES 0441', 31.50], ['11/20', 'H-E-B #591 HOUSTON TX', 22.04]];
  const prev = 410.00, newb = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const t = r => table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }], r.map(x => [x[0], x[1], (x[2] < 0 ? '-' : '') + '$' + m(x[2])]));
  const body = `<h1>Bayou Card</h1><div>Statement closing date 11/25/2026 &nbsp; Billing period 10/26/2026 - 11/25/2026</div>${kv([['Previous Balance', $(prev)], ['New Balance', $(newb)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/20/2026']])}
  <h2>Pending Transactions</h2>${t(pend)}<h2>Posted Transactions</h2>${t(rows)}`;
  return { pages: await pdfPages('c27', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 28. Card with foreign-currency detail lines: one under the description, one right-aligned beside the amount column.
cases.card_fx_lines = async () => {
  const rows = [['11/03', 'HOTEL LUTETIA PARIS FR', 412.77, '378.00 EUR @ 1.09199'], ['11/05', 'AUTOPAY PAYMENT - THANK YOU', -1000.00, ''], ['11/08', 'CAFE DE FLORE PARIS FR', 27.30, '25.00 EUR @ 1.09200'], ['11/08', 'FOREIGN TRANSACTION FEE', 1.25, '']];
  const prev = 1000.00, newb = Math.round((prev + sum(rows.map(r => r[2]))) * 100) / 100;
  const body = `<h1>Voyager World Elite Mastercard</h1><div>Statement period 10/27/2026 to 11/26/2026</div>${kv([['Previous Balance', $(prev)], ['New Balance', $(newb)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/21/2026']])}
  <table><tr><th>Date</th><th>Description</th><th class="n">Amount</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}${r[3] ? '<br><span class="m">' + r[3] + '</span>' : ''}</td><td class="n">${(r[2] < 0 ? '-' : '') + '$' + m(r[2])}</td></tr>`).join('')}</table>`;
  return { pages: await pdfPages('c28', html(body)), truth: { kind: 'card', amounts: rows.map(r => r[2]) } };
};

// 29. SBI-like: Txn Date / Value Date / Description / Ref No./Cheque No. / Debit / Credit / Balance, "1 Nov 2026" split with the
//     year on the next line, wrapped descriptions.
cases.india_sbi_like = async () => {
  const { rows, closing, amounts } = bankRows(10450.75, [{ d: '2 Nov', desc: 'BY TRANSFER-NEFT*HDFC0000001*N30612345*ACME PVT', ref: 'TRANSFER FROM 4897', in: 42000.00 }, { d: '4 Nov', desc: 'TO TRANSFER-UPI/DR/630812345678/RAMESH/SBIN/rk@oksbi/rent', ref: 'TRANSFER TO 4897', out: 15000.00 }, { d: '11 Nov', desc: 'ATM WDL-ATM CASH 4410 PUNE MG ROAD', ref: '', out: 5000.00 }]);
  const tr = rows.map(r => `<tr><td style="white-space:nowrap">${r.d}<br>2026</td><td style="white-space:nowrap">${r.d}<br>2026</td><td style="width:200px">${r.desc}</td><td>${r.ref}</td><td class="n">${r.out ? m(r.out) : ''}</td><td class="n">${r.in ? m(r.in) : ''}</td><td class="n">${m(r.bal)}</td></tr>`).join('');
  const body = `<h1>Sample Bank of India</h1><div>Account Statement from 1 Nov 2026 to 30 Nov 2026</div><div>IFSC Code : SMPL0001234 &nbsp; Balance as on 1 Nov 2026 : ${m(10450.75)}</div>
  <table><tr><th>Txn Date</th><th>Value Date</th><th>Description</th><th>Ref No./Cheque No.</th><th class="n">Debit</th><th class="n">Credit</th><th class="n">Balance</th></tr>${tr}</table><div>Balance as on 30 Nov 2026 : ${m(closing)}</div>`;
  return { pages: await pdfPages('c29', html(body)), truth: { kind: 'bank', amounts } };
};

// 30. US credit union share draft with trailing-minus amounts, negative balance in parentheses, and an auto-loan section
//     with principal/interest columns (documented limit) printed after it.
cases.cu_trailing_minus_loan = async () => {
  const { rows, closing, amounts } = bankRows(60.00, [{ d: '11/02', desc: 'POS PURCHASE SPROUTS 112', out: 81.25 }, { d: '11/03', desc: 'COURTESY PAY FEE', out: 25.00 }, { d: '11/06', desc: 'ACH DEPOSIT STATE OF CO PAYROLL', in: 1430.00 }, { d: '11/20', desc: 'LOAN PAYMENT TO 0050 AUTO', out: 412.00 }]);
  const pb = v => v < 0 ? '(' + m(v) + ')' : m(v);
  const body = `<h1>Front Range Credit Union</h1><div>Statement period 11/01/2026 thru 11/30/2026</div><h2>Share Draft 0009</h2>${kv([['Previous Balance', m(60)], ['New Balance', m(closing)]])}
  ${table([{ h: 'Date' }, { h: 'Description' }, { h: 'Amount', n: 1 }, { h: 'Balance', n: 1 }], rows.map(r => [r.d, r.desc, r.in ? m(r.in) : m(r.out) + '-', pb(r.bal)]))}`;
  return { pages: await pdfPages('c30', html(body)), truth: { kind: 'bank', amounts } };
};

// 31. SBI-like with a narrow date column: day, month and year wrap onto three lines.
cases.india_sbi_narrow_dates = async () => {
  const { rows, closing, amounts } = bankRows(10450.75, [{ d: '2 Nov', desc: 'BY TRANSFER-NEFT*HDFC0000001*N30612345*ACME PVT', in: 42000.00 }, { d: '4 Nov', desc: 'TO TRANSFER-UPI/DR/630812345678/RAMESH/rent', out: 15000.00 }]);
  const tr = rows.map(r => `<tr><td>${r.d}<br>2026</td><td>${r.d}<br>2026</td><td style="width:200px">${r.desc}</td><td></td><td class="n">${r.out ? m(r.out) : ''}</td><td class="n">${r.in ? m(r.in) : ''}</td><td class="n">${m(r.bal)}</td></tr>`).join('');
  const body = `<h1>Sample Bank of India</h1><div>Account Statement from 1 Nov 2026 to 30 Nov 2026</div><div>Balance as on 1 Nov 2026 : ${m(10450.75)}</div>
  <table><tr><th>Txn Date</th><th>Value Date</th><th>Description</th><th>Ref No./Cheque No.</th><th class="n">Debit</th><th class="n">Credit</th><th class="n">Balance</th></tr>${tr}</table><div>Balance as on 30 Nov 2026 : ${m(closing)}</div>`;
  return { pages: await pdfPages('c31', html(body)), truth: { kind: 'bank', amounts } };
};
