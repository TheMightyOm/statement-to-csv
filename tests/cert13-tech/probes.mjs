// Certifier-13 probes: realistic synthetic statements, built from data so the expected rows are exact.
// Each probe: { name, html, expected: [{ date, amount }], card, note }.
// Expected amounts: bank accounts money out negative; card statements as exported after choosing
// "Card charges as negative amounts" (charges negative, payments/credits positive).

const r2 = v => Math.round(v * 100) / 100;
const us = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = n => String(n).padStart(2, '0');
const D = {
  mmdd: iso => iso.slice(5, 7) + '/' + iso.slice(8, 10),
  mmddyy: iso => iso.slice(5, 7) + '/' + iso.slice(8, 10) + '/' + iso.slice(2, 4),
  ddmmyy: iso => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4),
  dMon: iso => +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1],
  ddMon: iso => iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1],
  ddMonyy: iso => iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] + ' ' + iso.slice(2, 4),
  monD: iso => MON[+iso.slice(5, 7) - 1] + ' ' + +iso.slice(8, 10),
  dMonYYYY: iso => +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4),
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const CSS = `
@page { size: letter; margin: 0.6in; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; color: #000; }
h1 { font-size: 14pt; margin: 0 0 4pt; } h2 { font-size: 10.5pt; margin: 14pt 0 4pt; }
table { border-collapse: collapse; width: 100%; } td, th { padding: 2.5pt 4pt; vertical-align: top; }
th { text-align: left; font-weight: bold; border-bottom: 0.5pt solid #000; } .n { text-align: right; white-space: nowrap; }
.sum td { padding: 1.5pt 4pt; } .small { font-size: 7.5pt; color: #333; } .pb { page-break-before: always; }
.box { border: 0.5pt solid #000; padding: 6pt; margin: 6pt 0; }
`;
const doc = body => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
// cols: [{ h, k, n (numeric), w }]; rows: objects keyed by k (strings, may contain <br>)
function table(cols, rows) {
  const head = '<tr>' + cols.map(c => `<th class="${c.n ? 'n' : ''}"${c.w ? ` style="width:${c.w}"` : ''}>${c.h}</th>`).join('') + '</tr>';
  const body = rows.map(r => '<tr>' + cols.map(c => `<td class="${c.n ? 'n' : ''}">${r[c.k] ?? ''}</td>`).join('') + '</tr>').join('');
  return `<table>${head}${body}</table>`;
}
// Running balances for bank rows: amount signed (+ in, - out).
function run(opening, rows, sign = 1) { let b = opening; return rows.map(r => { b = r2(b + sign * r.amt); return { ...r, bal: b }; }); }

const probes = [];

// P01 Chase-style checking: sections, all amounts positive, no balance column, checks paid with date after description, daily ending balance table.
{
  const open = 4210.33;
  const dep = [['2026-11-03', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2450.00], ['2026-11-17', 'Payroll Direct Dep ACME CORP PPD ID: 9111111101', 2450.00], ['2026-11-21', 'Zelle Payment From Maria Lopez Jpm99a1b2c3', 75.00]];
  const chk = [['1043', '2026-11-06', 1200.00], ['1044', '2026-11-19', 85.50]];
  const atm = [['2026-11-02', 'Card Purchase 11/01 Whole Foods Market #10234 Austin TX Card 4412', 86.42], ['2026-11-05', 'Card Purchase 11/04 Shell Oil 57442 Austin TX Card 4412', 41.07], ['2026-11-09', 'ATM Withdrawal 11/09 2200 S Lamar Blvd Austin TX Card 4412', 200.00], ['2026-11-14', 'Recurring Card Purchase 11/13 Netflix.Com Netflix.Com CA Card 4412', 15.49], ['2026-11-25', 'Card Purchase 11/24 Total Wine & More 412 Austin TX Card 4412', 64.18]];
  const ele = [['2026-11-01', 'Austin Energy Utility Payment PPD ID: 1746000001', 132.66], ['2026-11-15', 'Discover E-Payment 4471 Web ID: 2510020270', 650.00], ['2026-11-28', 'Geico Auto Ins Prem PPD ID: 9000000001', 141.20]];
  const fee = [['2026-11-30', 'Monthly Service Fee', 12.00]];
  const tot = a => r2(a.reduce((s, x) => s + x[x.length - 1], 0));
  const close = r2(open + tot(dep) - tot(chk) - tot(atm) - tot(ele) - tot(fee));
  const T3 = [{ h: 'DATE', k: 'd', w: '50pt' }, { h: 'DESCRIPTION', k: 'x' }, { h: 'AMOUNT', k: 'a', n: 1, w: '70pt' }];
  const sec = (title, arr) => `<h2>${title}</h2>` + table(T3, arr.map(x => ({ d: D.mmdd(x[0]), x: esc(x[1]), a: '$' + us(x[2]) }))) + `<table><tr><td><b>Total ${title.replace(/\b\w/g, c => c.toUpperCase()).toLowerCase().replace(/^\w/, c => c.toUpperCase())}</b></td><td class="n"><b>$${us(tot(arr))}</b></td></tr></table>`;
  const html = doc(`<h1>Chase Total Checking</h1><p>November 1, 2026 through November 30, 2026<br>Primary Account: 000000123456789</p>
  <h2>CHECKING SUMMARY</h2><table class="sum" style="width:60%"><tr><td></td><td class="n">INSTANCES</td><td class="n">AMOUNT</td></tr>
  <tr><td>Beginning Balance</td><td></td><td class="n">$${us(open)}</td></tr><tr><td>Deposits and Additions</td><td class="n">3</td><td class="n">${us(tot(dep))}</td></tr>
  <tr><td>Checks Paid</td><td class="n">2</td><td class="n">-${us(tot(chk))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="n">5</td><td class="n">-${us(tot(atm))}</td></tr>
  <tr><td>Electronic Withdrawals</td><td class="n">3</td><td class="n">-${us(tot(ele))}</td></tr><tr><td>Fees</td><td class="n">1</td><td class="n">-${us(tot(fee))}</td></tr>
  <tr><td><b>Ending Balance</b></td><td class="n">14</td><td class="n"><b>$${us(close)}</b></td></tr></table>
  ${sec('DEPOSITS AND ADDITIONS', dep)}
  <h2>CHECKS PAID</h2>${table([{ h: 'CHECK NO.', k: 'c', w: '60pt' }, { h: 'DESCRIPTION', k: 'x' }, { h: 'DATE PAID', k: 'd', w: '60pt' }, { h: 'AMOUNT', k: 'a', n: 1, w: '70pt' }], chk.map(x => ({ c: x[0], x: '^', d: D.mmdd(x[1]), a: '$' + us(x[2]) })))}
  <table><tr><td><b>Total Checks Paid</b></td><td class="n"><b>$${us(tot(chk))}</b></td></tr></table>
  ${sec('ATM & DEBIT CARD WITHDRAWALS', atm)}${sec('ELECTRONIC WITHDRAWALS', ele)}${sec('FEES', fee)}
  <h2>DAILY ENDING BALANCE</h2><table style="width:50%"><tr><th>DATE</th><th class="n">AMOUNT</th><th>DATE</th><th class="n">AMOUNT</th></tr><tr><td>11/03</td><td class="n">$6,300.18</td><td>11/30</td><td class="n">$${us(close)}</td></tr></table>`);
  const expected = [...dep.map(x => ({ date: x[0], amount: x[2] })), ...chk.map(x => ({ date: x[1], amount: -x[2] })), ...atm.map(x => ({ date: x[0], amount: -x[2] })), ...ele.map(x => ({ date: x[0], amount: -x[2] })), ...fee.map(x => ({ date: x[0], amount: -x[2] }))];
  probes.push({ name: 'P01-us-chase-sections', html, expected, unordered: true });
}

// P02 Wells Fargo-style: two-line header, ending daily balance only on the day's last row, check number column.
{
  const open = 1830.12;
  const rows = [['2026-11-02', '', 'Purchase authorized on 10/31 Safeway #1234 Oakland CA S386305012345678 Card 9912', -54.31], ['2026-11-02', '', 'Online Transfer From Way2Save Savings xxxxxx4321 Ref #Ib0Fxyz', 500.00], ['2026-11-04', '2211', 'Check', -350.00], ['2026-11-06', '', 'Pg&E Webrecurring 110526 xxxxx6789 Jane Q Doe', -97.44], ['2026-11-06', '', 'Purchase authorized on 11/05 Chevron 0201234 Oakland CA S586310123456789 Card 9912', -48.20], ['2026-11-13', '', 'Gusto Pay 123456 111326 Xxxxx1234 Doe, Jane', 1984.55], ['2026-11-20', '', 'Recurring Payment authorized on 11/19 Spotify USA 877-7781161 NY S466324444444444 Card 9912', -11.99], ['2026-11-27', '', 'Monthly Service Fee', -10.00]];
  let b = open; const out = rows.map((x, i) => { b = r2(b + x[3]); const last = i === rows.length - 1 || rows[i + 1][0] !== x[0]; return { d: D.mmdd(x[0]).replace(/^0/, '').replace('/0', '/'), c: x[1], x: esc(x[2]), dep: x[3] > 0 ? us(x[3]) : '', wd: x[3] < 0 ? us(x[3]) : '', bal: last ? us(b) : '' }; });
  const close = b;
  const html = doc(`<h1>Everyday Checking</h1><p>Statement period activity summary<br>November 1, 2026 - November 30, 2026 &nbsp; Page 1 of 3</p>
  <table class="sum" style="width:55%"><tr><td>Beginning balance on 11/1</td><td class="n">$${us(open)}</td></tr><tr><td>Deposits/Additions</td><td class="n">2,484.55</td></tr><tr><td>Withdrawals/Subtractions</td><td class="n">- 571.94</td></tr><tr><td><b>Ending balance on 11/30</b></td><td class="n"><b>$${us(close)}</b></td></tr></table>
  <h2>Transaction history</h2>${table([{ h: '<br>Date', k: 'd', w: '34pt' }, { h: 'Check<br>Number', k: 'c', w: '40pt' }, { h: '<br>Description', k: 'x' }, { h: 'Deposits/<br>Additions', k: 'dep', n: 1, w: '58pt' }, { h: 'Withdrawals/<br>Subtractions', k: 'wd', n: 1, w: '62pt' }, { h: 'Ending daily<br>balance', k: 'bal', n: 1, w: '58pt' }], out)}
  <table><tr><td><b>Ending balance on 11/30</b></td><td class="n"><b>${us(close)}</b></td></tr><tr><td>Totals</td><td class="n">$2,484.55 &nbsp; $571.94</td></tr></table>`);
  probes.push({ name: 'P02-us-wells-daily', html, expected: rows.map(x => ({ date: x[0], amount: x[3] })) });
}

// P03 Bank of America-style card: transaction and posting dates, reference and account number columns, payments negative.
{
  const prev = 1245.10;
  const pay = [['2026-11-08', '2026-11-08', 'PAYMENT - THANK YOU', '8841', '1234', -1245.10]];
  const pur = [['2026-10-29', '2026-10-31', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', '2201', '1234', 38.97], ['2026-11-02', '2026-11-03', 'STARBUCKS STORE 05591 SEATTLE WA', '5512', '1234', 6.45], ['2026-11-10', '2026-11-12', 'DELTA AIR 0062391234567 ATLANTA GA', '9921', '1234', 412.60], ['2026-11-15', '2026-11-16', 'AMAZON MKTPLACE PMTS AMZN.COM/BILL WA', '3312', '1234', -21.99], ['2026-11-21', '2026-11-22', 'TRADER JOE S #552 SEATTLE WA', '7781', '1234', 73.18]];
  const tp = r2(pay.reduce((s, x) => s + x[5], 0)), tu = r2(pur.reduce((s, x) => s + x[5], 0));
  const nb = r2(prev + tp + tu);
  const cols = [{ h: 'Transaction<br>Date', k: 'a', w: '50pt' }, { h: 'Posting<br>Date', k: 'b', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Reference Number', k: 'r', w: '60pt' }, { h: 'Account<br>Number', k: 'n', w: '40pt' }, { h: 'Amount', k: 'm', n: 1, w: '60pt' }];
  const rw = x => ({ a: D.mmdd(x[0]), b: D.mmdd(x[1]), x: x[2], r: x[3], n: x[4], m: (x[5] < 0 ? '-' : '') + us(x[5]) });
  const html = doc(`<h1>Customized Cash Rewards Visa Signature</h1><p>October 26 - November 25, 2026</p>
  <div class="box"><b>Account Summary</b><table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="n">$${us(prev)}</td></tr><tr><td>Payments and Other Credits</td><td class="n">-$${us(-tp + 21.99)}</td></tr><tr><td>Purchases and Adjustments</td><td class="n">$${us(tu + 21.99)}</td></tr><tr><td>Fees Charged</td><td class="n">$0.00</td></tr><tr><td>Interest Charged</td><td class="n">$0.00</td></tr><tr><td><b>New Balance Total</b></td><td class="n"><b>$${us(nb)}</b></td></tr><tr><td>Total Credit Line</td><td class="n">$9,500.00</td></tr><tr><td>Total Minimum Payment Due</td><td class="n">$35.00</td></tr><tr><td>Payment Due Date</td><td class="n">12/22/2026</td></tr></table></div>
  <h2>Transactions</h2>${table(cols, [])}<p><b>Payments and Other Credits</b></p>${table(cols, pay.map(rw))}<table><tr><td><b>TOTAL PAYMENTS AND OTHER CREDITS FOR THIS PERIOD</b></td><td class="n"><b>-$${us(tp)}</b></td></tr></table>
  <p><b>Purchases and Adjustments</b></p>${table(cols, pur.map(rw))}<table><tr><td><b>TOTAL PURCHASES AND ADJUSTMENTS FOR THIS PERIOD</b></td><td class="n"><b>$${us(tu)}</b></td></tr></table>
  <h2>Interest Charge Calculation</h2><table><tr><th>Balance Type</th><th>Annual Percentage Rate (APR)</th><th class="n">Balance Subject to Interest Rate</th><th class="n">Interest Charges</th></tr><tr><td>Purchases</td><td>22.24% V</td><td class="n">$0.00</td><td class="n">$0.00</td></tr></table>`);
  probes.push({ name: 'P03-us-boa-card', html, card: true, expected: [...pay, ...pur].map(x => ({ date: x[0], amount: -x[5] })) });
}

// P04 Capital One-style card: every amount positive, payments and a merchant credit in their own section (documented limit: should not be green-and-wrong).
{
  const prev = 812.40;
  const pay = [['2026-11-05', 'CAPITAL ONE ONLINE PYMT AUTHDATE 11-05', 812.40], ['2026-11-18', 'BESTBUY 00012345 RICHFIELD MN', 129.99]];
  const trx = [['2026-10-30', 'COSTCO WHSE #0123 SAN DIEGO CA', 212.33], ['2026-11-07', 'UBER *TRIP HELP.UBER.COM CA', 24.18], ['2026-11-12', 'BESTBUY 00012345 RICHFIELD MN', 129.99], ['2026-11-20', 'CHIPOTLE 1411 SAN DIEGO CA', 13.85]];
  const nb = r2(prev - 812.40 - 129.99 + 212.33 + 24.18 + 129.99 + 13.85);
  const cols = [{ h: 'Trans Date', k: 'a', w: '50pt' }, { h: 'Post Date', k: 'b', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'm', n: 1, w: '60pt' }];
  const rw = x => ({ a: D.monD(x[0]), b: D.monD(x[0]), x: x[1], m: '$' + us(x[2]) });
  const html = doc(`<h1>Quicksilver Card | Visa Signature</h1><p>Oct 27, 2026 - Nov 26, 2026 | 31 days in Billing Cycle</p>
  <div class="box"><table class="sum" style="width:70%"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
  <tr><td>$${us(prev)}</td><td>- $812.40</td><td>- $129.99</td><td>+ $380.35</td><td>+ $0.00</td><td>+ $0.00</td><td>+ $0.00</td><td>= $${us(nb)}</td></tr></table>
  <p>Credit Limit $5,000.00 &nbsp; Available Credit $${us(5000 - nb)} &nbsp; Minimum Payment Due $25.00</p></div>
  <h2>Payments, Credits and Adjustments</h2>${table(cols, pay.map(rw))}
  <h2>Transactions</h2>${table(cols, trx.map(rw))}<table><tr><td><b>Total Transactions for This Period</b></td><td class="n"><b>$380.35</b></td></tr></table>`);
  probes.push({ name: 'P04-us-capone-allpositive-refund', html, card: true, expected: [...pay.map(x => ({ date: x[0], amount: x[2] })), ...trx.map(x => ({ date: x[0], amount: -x[2] }))], unordered: true });
}

// P05 Barclays-style UK current account: date printed only on the first row of each day, Start balance row.
{
  const open = 1523.10;
  const rows = [['2026-11-02', 'Card Payment to Tesco Stores 3412 On 31 Oct', -42.17], ['2026-11-02', 'Direct Debit to Thames Water Ref: 9912345', -38.50], ['2026-11-03', 'Bill Payment from J SMITH Ref: Rent Share', 450.00], ['2026-11-07', 'Card Payment to Pret A Manger On 06 Nov', -7.85], ['2026-11-07', 'Card Payment to Total Fitness On 06 Nov', -29.99], ['2026-11-07', 'Cash Machine Withdrawal at Barclays Kings Cross', -60.00], ['2026-11-25', 'Received From Acme Ltd Salary', 2310.44], ['2026-11-28', 'Standing Order to Savings Account', -300.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Barclays Bank UK PLC</h1><p>Your Barclays Bank Account statement &nbsp; 1 Nov - 30 Nov 2026<br>Sort Code 20-00-00 &nbsp; Account No 12345678</p>
  <table class="sum" style="width:50%"><tr><td>Start balance</td><td class="n">£${us(open)}</td></tr><tr><td>Money in</td><td class="n">£2,760.44</td></tr><tr><td>Money out</td><td class="n">£478.51</td></tr><tr><td>End balance</td><td class="n">£${us(rr[rr.length - 1].bal)}</td></tr></table>
  <h2>Your transactions</h2>${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Money out £', k: 'o', n: 1, w: '60pt' }, { h: 'Money in £', k: 'i', n: 1, w: '60pt' }, { h: 'Balance £', k: 'b', n: 1, w: '60pt' }],
    [{ d: D.dMon('2026-11-01'), x: 'Start balance', b: us(open) }, ...rows.map((x, i) => ({ d: i && rows[i - 1][0] === x[0] ? '' : D.dMon(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) }))])}`);
  probes.push({ name: 'P05-uk-barclays', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P06 HSBC-style UK, two pages, balance only at day end, brought/carried forward, wrapped details with type codes.
{
  const open = 2104.55;
  const rows = [['2026-11-03', 'VIS SAINSBURYS S/MKTS<br>LONDON', -63.12], ['2026-11-03', 'DD BRITISH GAS<br>8500123456', -71.00], ['2026-11-05', 'CR ACME CONSULTING LTD<br>INV 1043', 1800.00], ['2026-11-09', 'BP J BLOGGS<br>DINNER', -45.00], ['2026-11-12', 'ATM CASH NOTEMACHINE<br>12NOV MANCHESTER', -100.00], ['2026-11-12', 'VIS AMAZON.CO.UK*AB12C<br>AMAZON.CO.UK', -19.99],
    ['2026-11-16', 'DD VODAFONE LIMITED<br>7123456789', -32.00], ['2026-11-20', 'SO MR A SMITH<br>RENT', -950.00], ['2026-11-24', 'CR HMRC TAX REFUND', 212.40], ['2026-11-27', 'VIS TFL TRAVEL CH<br>TFL.GOV.UK/CP', -8.10]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const cols = [{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Payment type and details', k: 'x' }, { h: 'Paid out', k: 'o', n: 1, w: '55pt' }, { h: 'Paid in', k: 'i', n: 1, w: '55pt' }, { h: 'Balance', k: 'b', n: 1, w: '60pt' }];
  const rw = (x, i) => ({ d: i && rows[i - 1][0] === x[0] ? '' : D.ddMonyy(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: i === rows.length - 1 || rows[i + 1][0] !== x[0] ? us(rr[i].bal) : '' });
  const all = rows.map(rw), cut = 5; // page break after 12 Nov first row? keep a day together
  const bcf = rr[cut - 1].bal;
  const html = doc(`<h1>HSBC UK</h1><p>Your Statement &nbsp; 1 November to 30 November 2026<br>Account Name MR J BLOGGS &nbsp; Sortcode 40-11-22 &nbsp; Account Number 31234567</p>
  <table class="sum" style="width:55%"><tr><td>Opening Balance</td><td class="n">£${us(open)}</td></tr><tr><td>Payments In</td><td class="n">£2,012.40</td></tr><tr><td>Payments Out</td><td class="n">£1,289.21</td></tr><tr><td>Closing Balance</td><td class="n">£${us(rr[rr.length - 1].bal)}</td></tr></table>
  <h2>Your Bank Account details</h2>${table(cols, [{ d: D.ddMonyy('2026-11-01'), x: 'BALANCE BROUGHT FORWARD', b: us(open) }, ...all.slice(0, cut).map((r, i) => i === cut - 1 ? { ...r, b: us(bcf) } : r), { x: 'BALANCE CARRIED FORWARD', b: us(bcf) }])}
  <p class="small">Page 1 of 2</p><div class="pb"></div><h2>Your Bank Account details (continued)</h2>${table(cols, [{ d: '', x: 'BALANCE BROUGHT FORWARD', b: us(bcf) }, ...all.slice(cut), { x: 'BALANCE CARRIED FORWARD', b: us(rr[rr.length - 1].bal) }])}<p class="small">Page 2 of 2</p>`);
  probes.push({ name: 'P06-uk-hsbc-2page', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })), note: 'row 5 (12 Nov ATM) and row 6 (12 Nov Amazon) are split by the page break' });
}

// P07 RBC-style Canadian chequing: ($) headers, Opening/Closing Balance rows, daily balances, wrapped descriptions.
{
  const open = 3320.78;
  const rows = [['2026-11-03', 'Online Banking payment - 4321<br>ROGERS', -98.31], ['2026-11-03', 'Contactless Interac purchase - 1123<br>TIM HORTONS #2', -4.27], ['2026-11-06', 'Payroll Deposit<br>MAPLE TECH INC', 2615.40], ['2026-11-10', 'e-Transfer sent<br>A LEE', -120.00], ['2026-11-14', 'Interac purchase - 8812<br>LOBLAWS 1056', -143.62], ['2026-11-14', 'Monthly fee', -4.00], ['2026-11-20', 'Mortgage payment<br>RBC MORTGAGE', -1450.00], ['2026-11-27', 'e-Transfer received<br>K PATEL', 60.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Royal Bank of Canada</h1><p>Your RBC personal banking account statement<br>From October 31, 2026 to November 30, 2026</p>
  <table class="sum" style="width:55%"><tr><td>Your opening balance on October 31, 2026</td><td class="n">$${us(open)}</td></tr><tr><td>Total deposits into your account</td><td class="n">+ 2,675.40</td></tr><tr><td>Total withdrawals from your account</td><td class="n">- 1,820.20</td></tr><tr><td>Your closing balance on November 30, 2026</td><td class="n">= $${us(rr[rr.length - 1].bal)}</td></tr></table>
  <h2>Details of your account activity</h2>${table([{ h: 'Date', k: 'd', w: '40pt' }, { h: 'Description', k: 'x' }, { h: 'Cheques &amp; Debits ($)', k: 'o', n: 1, w: '75pt' }, { h: 'Deposits &amp; Credits ($)', k: 'i', n: 1, w: '75pt' }, { h: 'Balance ($)', k: 'b', n: 1, w: '60pt' }],
    [{ d: D.ddMon('2026-10-31'), x: 'Opening Balance', b: us(open) }, ...rows.map((x, i) => ({ d: i && rows[i - 1][0] === x[0] ? '' : D.ddMon(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: i === rows.length - 1 || rows[i + 1][0] !== x[0] ? us(rr[i].bal) : '' })), { d: D.ddMon('2026-11-30'), x: 'Closing Balance', b: us(rr[rr.length - 1].bal) }])}`);
  probes.push({ name: 'P07-ca-rbc', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P08 CommBank-style Australian: balances with CR / DR suffix, crossing into overdraft, OPENING/CLOSING BALANCE rows.
{
  const open = 412.50;
  const rows = [['2026-11-02', 'Direct Debit 123456 AGL SALES PTY LTD', -188.40], ['2026-11-04', 'Woolworths 3021 Sydney NS AUS Card xx4412 Value Date: 02/11/2026', -96.15], ['2026-11-05', 'Transfer to xx9921 CommBank app Rent', -650.00], ['2026-11-08', 'Salary ACME PTY LTD', 2988.10], ['2026-11-15', 'Opal Travel Sydney AUS Card xx4412', -20.00], ['2026-11-22', 'Fast Transfer From J Citizen Dinner', 35.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const cb = v => '$' + us(v) + (v < 0 ? ' DR' : ' CR');
  const html = doc(`<h1>Commonwealth Bank</h1><p>Smart Access &nbsp; BSB 062-000 &nbsp; Account Number 1234 5678<br>Statement Period 1 Nov 2026 - 30 Nov 2026</p>
  <table class="sum" style="width:70%"><tr><td>Opening balance</td><td>Total credits</td><td>Total debits</td><td>Closing balance</td></tr><tr><td>${cb(open)}</td><td>+ $3,023.10</td><td>- $954.55</td><td>= ${cb(rr[rr.length - 1].bal)}</td></tr></table>
  <h2>Transactions</h2>${table([{ h: 'Date', k: 'd', w: '40pt' }, { h: 'Transaction', k: 'x' }, { h: 'Debit', k: 'o', n: 1, w: '60pt' }, { h: 'Credit', k: 'i', n: 1, w: '60pt' }, { h: 'Balance', k: 'b', n: 1, w: '75pt' }],
    [{ d: D.ddMon('2026-11-01'), x: '2026 OPENING BALANCE', b: cb(open) }, ...rows.map((x, i) => ({ d: D.ddMon(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: cb(rr[i].bal) })), { d: D.ddMon('2026-11-30'), x: '2026 CLOSING BALANCE', b: cb(rr[rr.length - 1].bal) }])}`);
  probes.push({ name: 'P08-au-cba-crdr', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P09 HDFC-style Indian savings: dd/mm/yy, lakh grouping, value date, horizontal summary at the end.
{
  const open = 184520.35;
  const rows = [['2026-11-01', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-630512345678-PAYMENT', '0000630512345678', -486.00], ['2026-11-03', 'NEFT CR-HDFC0000001-ACME SOFTWARE PVT LTD-NOV SALARY', 'HDFCN26307123456', 145000.00], ['2026-11-05', 'ACH D- TP ACH ICICIPRULIFE-1234567', '0000001234567', -12500.00], ['2026-11-09', 'POS 416021XXXXXX1234 BIGBAZAAR PUNE', '0000631234567890', -3245.60], ['2026-11-15', 'IMPS-631512345678-RAHUL SHARMA-SBIN-XXXXXXX1234-RENT', '0000631512345678', -32000.00], ['2026-11-21', 'CREDIT INTEREST CAPITALISED', '000000000000000', 1012.00], ['2026-11-28', 'ATW-416021XXXXXX1234-S1ANPN12-PUNE', '0000000012345', -10000.00]];
  const rr = run(open, rows.map(x => ({ amt: x[3] })));
  const dr = rows.filter(x => x[3] < 0), cr = rows.filter(x => x[3] > 0);
  const html = doc(`<h1>HDFC BANK</h1><p>Statement of account &nbsp; Account Branch : PUNE - BANER &nbsp; IFSC : HDFC0001234<br>Statement From : 01/11/2026 To : 30/11/2026</p>
  ${table([{ h: 'Date', k: 'd', w: '42pt' }, { h: 'Narration', k: 'x' }, { h: 'Chq./Ref.No.', k: 'r', w: '75pt' }, { h: 'Value Dt', k: 'v', w: '42pt' }, { h: 'Withdrawal Amt.', k: 'o', n: 1, w: '60pt' }, { h: 'Deposit Amt.', k: 'i', n: 1, w: '60pt' }, { h: 'Closing Balance', k: 'b', n: 1, w: '65pt' }],
    rows.map((x, i) => ({ d: D.ddmmyy(x[0]), x: x[1], r: x[2], v: D.ddmmyy(x[0]), o: x[3] < 0 ? inr(x[3]) : '', i: x[3] > 0 ? inr(x[3]) : '', b: inr(rr[i].bal) })))}
  <h2>STATEMENT SUMMARY :-</h2><table style="width:90%"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${inr(open)}</td><td>${dr.length}</td><td>${cr.length}</td><td>${inr(dr.reduce((s, x) => s - x[3], 0))}</td><td>${inr(cr.reduce((s, x) => s + x[3], 0))}</td><td>${inr(rr[rr.length - 1].bal)}</td></tr></table>`);
  probes.push({ name: 'P09-in-hdfc', html, expected: rows.map(x => ({ date: x[0], amount: x[3] })) });
}

// P10 SBI-style Indian: Txn Date / Value Date with month names, Ref No./Cheque No., opening balance in header block.
{
  const open = 23410.00;
  const rows = [['2026-11-02', 'BY TRANSFER-UPI/CR/630611112222/PRIYA S/SBIN/priya@oksbi/Payment', 'TRANSFER FROM 4897691162091', 1500.00], ['2026-11-04', 'TO TRANSFER-UPI/DR/630822223333/BHARAT PETRO/HDFC/bpcl@hdfcbank/Fuel', 'TRANSFER TO 4897736162093', -2000.00], ['2026-11-10', 'ATM WDL-ATM CASH 1234 SBI BANDRA MUMBAI', '', -5000.00], ['2026-11-18', 'BY TRANSFER-NEFT*HDFC0000240*N321261234567*ACME INDIA', 'TRANSFER FROM 3199413044308', 62000.00], ['2026-11-25', 'DEBIT-ACHDr NACH00000000012345 LIC OF INDIA', '', -4210.50]];
  const rr = run(open, rows.map(x => ({ amt: x[3] })));
  const html = doc(`<h1>State Bank of India</h1><table class="sum" style="width:70%"><tr><td>Account Name</td><td>: Mr. RAJESH KUMAR</td></tr><tr><td>Branch</td><td>: BANDRA (W)</td></tr><tr><td>IFS Code</td><td>: SBIN0001234</td></tr><tr><td>Balance as on 1 Nov 2026</td><td>: ${inr(open)}</td></tr></table>
  <p>Account Statement from 1 Nov 2026 to 30 Nov 2026</p>
  ${table([{ h: 'Txn Date', k: 'd', w: '50pt' }, { h: 'Value Date', k: 'v', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Ref No./Cheque No.', k: 'r', w: '80pt' }, { h: 'Debit', k: 'o', n: 1, w: '55pt' }, { h: 'Credit', k: 'i', n: 1, w: '55pt' }, { h: 'Balance', k: 'b', n: 1, w: '60pt' }],
    rows.map((x, i) => ({ d: D.dMonYYYY(x[0]), v: D.dMonYYYY(x[0]), x: x[1], r: x[2], o: x[3] < 0 ? inr(x[3]) : '', i: x[3] > 0 ? inr(x[3]) : '', b: inr(rr[i].bal) })))}
  <p>Balance as on 30 Nov 2026 : ${inr(rr[rr.length - 1].bal)}</p>`);
  probes.push({ name: 'P10-in-sbi', html, expected: rows.map(x => ({ date: x[0], amount: x[3] })) });
}

// P11 US credit union: one signed amount column, running balance, newest first.
{
  const open = 905.66;
  const rows = [['2026-11-01', 'Deposit Shared Branch', 300.00], ['2026-11-04', 'Withdrawal POS #4401 KROGER #622 COLUMBUS OH', -77.31], ['2026-11-09', 'Withdrawal ACH VENMO TYPE: PAYMENT', -40.00], ['2026-11-15', 'Deposit ACH OHIO STATE UNIV TYPE: PAYROLL', 1422.18], ['2026-11-22', 'Withdrawal Transfer To Loan 0012', -385.20], ['2026-11-30', 'Deposit Dividend 0.05%', 0.41]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const shown = rows.map((x, i) => ({ d: D.mmddyy(x[0]), x: x[1], a: (x[2] < 0 ? '-' : '') + us(x[2]), b: us(rr[i].bal) })).reverse();
  const html = doc(`<h1>Buckeye Community Federal Credit Union</h1><p>Statement Period: 11/01/2026 - 11/30/2026</p>
  <h2>Share Draft Checking 0009</h2><table class="sum" style="width:60%"><tr><td>Beginning Balance</td><td class="n">${us(open)}</td><td>Ending Balance</td><td class="n">${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Transaction Description', k: 'x' }, { h: 'Amount', k: 'a', n: 1, w: '60pt' }, { h: 'Balance', k: 'b', n: 1, w: '60pt' }], shown)}`);
  probes.push({ name: 'P11-us-cu-newest-first', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })).reverse() });
}

// P12 Home-equity line of credit with Debits / Credits columns; balance is the amount owed.
{
  const open = 18250.00;
  const rows = [['2026-11-03', 'ADVANCE - ONLINE TRANSFER TO CHK 4412', -5000.00], ['2026-11-15', 'PAYMENT RECEIVED - THANK YOU', 412.37], ['2026-11-30', 'INTEREST CHARGE', -118.64]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })), -1);
  const html = doc(`<h1>Home Equity Line of Credit</h1><p>Statement Period 11/01/2026 to 11/30/2026 &nbsp; Line of credit: $50,000.00</p>
  <table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${us(open)}</td></tr><tr><td>New Balance</td><td class="n">$${us(rr[rr.length - 1].bal)}</td></tr><tr><td>Minimum Payment Due</td><td class="n">$412.37</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Debits', k: 'o', n: 1, w: '60pt' }, { h: 'Credits', k: 'i', n: 1, w: '60pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }],
    rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P12-us-heloc-debit-credit', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P13 Personal line of credit with one Amount column printed from the lender's side (advances positive), balance owed.
{
  const open = 2400.00;
  const rows = [['2026-11-02', 'ADVANCE TO CHECKING', 1500.00], ['2026-11-16', 'PAYMENT - THANK YOU', -250.00], ['2026-11-30', 'FINANCE CHARGE', 38.21]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Personal Line of Credit</h1><p>Statement Period: 11/01/2026 - 11/30/2026 &nbsp; Credit Limit $10,000.00</p>
  <table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${us(open)}</td></tr><tr><td>New Balance</td><td class="n">$${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'a', n: 1, w: '60pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }],
    rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], a: (x[2] < 0 ? '-' : '') + us(x[2]), b: us(rr[i].bal) })))}`);
  // Same convention as P12 (advances negative from the borrower's side) — the page may legitimately keep printed signs.
  probes.push({ name: 'P13-us-loc-single-amount', html, expected: rows.map(x => ({ date: x[0], amount: -x[2] })), conventionOnly: true });
}

// P14 Chase-style card: ACCOUNT ACTIVITY, payments negative, fees and interest sections, year-to-date totals.
{
  const prev = 2210.05;
  const rows = [['2026-11-04', 'Payment Thank You-Mobile', -2210.05, 'PAYMENTS AND OTHER CREDITS'], ['2026-11-09', 'AMAZON.COM*ZK3LP12A1 AMZN.COM/BILL WA', -18.40, null], ['2026-10-28', 'WHOLEFDS LMR 10234 AUSTIN TX', 52.11, 'PURCHASE'], ['2026-11-02', 'UBER *EATS HELP.UBER.COM CA', 31.77, null], ['2026-11-12', 'HEB #023 AUSTIN TX', 104.60, null], ['2026-11-19', 'SOUTHWES 5262123456789 800-435-9792 TX', 289.96, null], ['2026-11-25', 'LATE FEE', 40.00, 'FEES CHARGED'], ['2026-11-25', 'PURCHASE INTEREST CHARGE', 21.37, 'INTEREST CHARGED']];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const html = doc(`<h1>Chase Freedom Unlimited</h1><p>Opening/Closing Date 10/26/26 - 11/25/26</p>
  <div class="box"><b>ACCOUNT SUMMARY</b><table class="sum" style="width:60%"><tr><td>Previous Balance</td><td class="n">$${us(prev)}</td></tr><tr><td>Payment, Credits</td><td class="n">-$2,228.45</td></tr><tr><td>Purchases</td><td class="n">+$478.44</td></tr><tr><td>Fees Charged</td><td class="n">+$40.00</td></tr><tr><td>Interest Charged</td><td class="n">+$21.37</td></tr><tr><td><b>New Balance</b></td><td class="n"><b>$${us(nb)}</b></td></tr><tr><td>Credit Access Line</td><td class="n">$12,000</td></tr><tr><td>Available Credit</td><td class="n">$${us(12000 - nb)}</td></tr></table>
  <p>Payment Due Date: 12/22/26 &nbsp; Minimum Payment Due: $95.00</p></div>
  <h2>ACCOUNT ACTIVITY</h2><table><tr><th style="width:70pt">Date of<br>Transaction</th><th>Merchant Name or Transaction Description</th><th class="n" style="width:60pt">$ Amount</th></tr>
  ${rows.map(x => (x[3] ? `<tr><td></td><td><b>${x[3]}</b></td><td></td></tr>` : '') + `<tr><td>${D.mmdd(x[0])}</td><td>${x[1]}</td><td class="n">${(x[2] < 0 ? '-' : '') + us(x[2])}</td></tr>`).join('')}
  <tr><td></td><td><b>TOTAL FEES FOR THIS PERIOD</b></td><td class="n"><b>$40.00</b></td></tr><tr><td></td><td><b>TOTAL INTEREST FOR THIS PERIOD</b></td><td class="n"><b>$21.37</b></td></tr></table>
  <h2>2026 Totals Year-to-Date</h2><table style="width:50%"><tr><td>Total fees charged in 2026</td><td class="n">$80.00</td></tr><tr><td>Total interest charged in 2026</td><td class="n">$63.14</td></tr></table>`);
  probes.push({ name: 'P14-us-chase-card', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}

// P15 Barclaycard-style UK card: payments marked CR, new balance in credit (overpaid).
{
  const prev = 320.00;
  const rows = [['2026-11-04', 'Payment By Direct Debit - Thank You', -500.00], ['2026-11-06', 'TESCO STORES 2041 READING', 61.30], ['2026-11-14', 'TRAINLINE.COM LONDON', 48.50], ['2026-11-21', 'NETFLIX.COM AMSTERDAM', 10.99], ['2026-11-22', 'TRAINLINE.COM LONDON REFUND', -14.00]];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const html = doc(`<h1>Barclaycard Platinum Visa</h1><p>Your statement 1 Nov - 30 Nov 2026</p>
  <table class="sum" style="width:55%"><tr><td>Previous balance</td><td class="n">£${us(prev)}</td></tr><tr><td>Payments</td><td class="n">£500.00 CR</td></tr><tr><td>New balance</td><td class="n">£${us(nb)}${nb < 0 ? ' CR' : ''}</td></tr><tr><td>Credit limit</td><td class="n">£3,500.00</td></tr><tr><td>Minimum payment</td><td class="n">£0.00</td></tr></table>
  <h2>Your transactions</h2>${table([{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'a', n: 1, w: '70pt' }], rows.map(x => ({ d: D.ddMon(x[0]), x: x[1], a: '£' + us(x[2]) + (x[2] < 0 ? ' CR' : '') })))}`);
  probes.push({ name: 'P15-uk-barclaycard-credit-balance', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}

// P16 US checking crossing New Year, MM/DD dates, withdrawals before deposits.
{
  const open = 1288.90;
  const rows = [['2025-12-16', 'POS DEBIT TARGET 00012345 MINNEAPOLIS MN', -86.20], ['2025-12-22', 'ACH CREDIT EMPLOYER INC PAYROLL', 1950.00], ['2025-12-29', 'CHECK 3301', -400.00], ['2026-01-02', 'ACH DEBIT XCEL ENERGY UTIL PYMT', -121.43], ['2026-01-09', 'POS DEBIT CUB FOODS 1601 ST PAUL MN', -63.05], ['2026-01-13', 'ATM CASH WITHDRAWAL 1200 NICOLLET MALL', -80.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>U.S. Bank Easy Checking</h1><p>Statement Period: Dec 15, 2025 through Jan 14, 2026</p>
  <table class="sum" style="width:55%"><tr><td>Beginning Balance on Dec 15</td><td class="n">$${us(open)}</td></tr><tr><td>Ending Balance on Jan 14, 2026</td><td class="n">$${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Withdrawals', k: 'o', n: 1, w: '65pt' }, { h: 'Deposits', k: 'i', n: 1, w: '65pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }],
    rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P16-us-cross-new-year', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P17 US checking, two pages, header repeated, page footer, last row of the statement on page 2 only, no closing balance row in the table.
{
  const open = 640.12;
  const rows = [['2026-11-01', 'ONLINE TRANSFER FROM SAVINGS 0091', 200.00], ['2026-11-02', 'DEBIT CARD PURCHASE 1101 TARGET T-1234 PHOENIX AZ', -38.44], ['2026-11-04', 'DEBIT CARD PURCHASE 1103 TOTAL WINE AND MORE 0412', -52.10], ['2026-11-07', 'ZELLE TO SMITH JOHN 4.50 PIZZA SPLIT', -4.50], ['2026-11-10', 'DIRECT DEPOSIT INTUIT PAYROLL', 1210.77], ['2026-11-13', 'APS ELECTRIC PAYMENT', -98.06], ['2026-11-18', 'DEBIT CARD PURCHASE 1117 FRYS FOOD 0661', -77.73], ['2026-11-26', 'OVERDRAFT PROTECTION TRANSFER FEE', -12.00], ['2026-11-29', 'DEBIT CARD PURCHASE 1128 CIRCLE K 2741', -25.36]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const cols = [{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'a', n: 1, w: '65pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }];
  const rw = (x, i) => ({ d: D.mmdd(x[0]), x: x[1], a: (x[2] < 0 ? '-' : '') + us(x[2]), b: us(rr[i].bal) });
  const html = doc(`<h1>Desert Financial</h1><p>Statement period 11/01/2026 to 11/30/2026</p>
  <table class="sum" style="width:55%"><tr><td>Previous balance</td><td class="n">$${us(open)}</td></tr><tr><td>Deposits</td><td class="n">$1,410.77</td></tr><tr><td>Withdrawals</td><td class="n">$308.19</td></tr></table>
  ${table(cols, rows.slice(0, 6).map(rw))}<p class="small">Page 1 of 2 &nbsp; Member NCUA</p><div class="pb"></div>${table(cols, rows.slice(6).map((x, i) => rw(x, i + 6)))}<p class="small">Page 2 of 2</p>`);
  probes.push({ name: 'P17-us-2page-no-closing', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P18 Nationwide-style UK: £ headers, "Balance from statement N dated" opening line, multiple rows a day.
{
  const open = 1234.56;
  const rows = [['2026-11-02', 'Contactless Payment COSTA COFFEE', -3.95], ['2026-11-02', 'Direct debit COUNCIL TAX', -142.00], ['2026-11-09', 'Bank credit ACME LTD', 2051.30], ['2026-11-16', 'Payment to Mortgage', -876.12], ['2026-11-23', 'Visa purchase ASDA SUPERSTORE', -88.41], ['2026-11-30', 'Interest', 0.87]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Nationwide FlexAccount</h1><p>Statement no: 13 &nbsp; Statement date: 30 November 2026<br>Sort code 07-00-93 &nbsp; Account no 12345678</p>
  <table class="sum" style="width:60%"><tr><td>Balance from statement 12 dated 31/10/2026</td><td class="n">£${us(open)}</td></tr><tr><td>Total paid in</td><td class="n">£2,052.17</td></tr><tr><td>Total paid out</td><td class="n">£1,110.48</td></tr><tr><td>Closing balance</td><td class="n">£${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: '£Out', k: 'o', n: 1, w: '60pt' }, { h: '£In', k: 'i', n: 1, w: '60pt' }, { h: '£Balance', k: 'b', n: 1, w: '65pt' }],
    [{ d: '', x: 'Balance from statement 12 dated 31/10/2026', b: us(open) }, ...rows.map((x, i) => ({ d: i && rows[i - 1][0] === x[0] ? '' : D.ddMon(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) }))])}`);
  probes.push({ name: 'P18-uk-nationwide', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P19 ANZ-style Australian: ($) headers, page totals, blank rows, OPENING BALANCE row, TOTALS AT END OF PERIOD.
{
  const open = 5120.40;
  const rows = [['2026-11-03', 'VISA DEBIT PURCHASE CARD 4412 COLES 0721 MELBOURNE', -84.30], ['2026-11-03', 'PAYMENT TO TELSTRA BPAY 23796', -79.00], ['2026-11-10', 'PAY/SALARY FROM ACME PTY LTD', 3410.00], ['2026-11-17', 'TRANSFER TO CBA PAYID SMITH J', -500.00], ['2026-11-24', 'ANZ ATM COLLINS ST MELBOURNE', -200.00], ['2026-11-28', 'ACCOUNT SERVICING FEE', -5.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>ANZ Access Advantage</h1><p>Statement Period 01 NOV 2026 TO 30 NOV 2026 &nbsp; Branch Number (BSB) 013-006</p>
  <table class="sum" style="width:75%"><tr><td>Opening Balance</td><td>Total Deposits</td><td>Total Withdrawals</td><td>Closing Balance</td></tr><tr><td>$${us(open)}</td><td>+ $3,410.00</td><td>- $868.30</td><td>= $${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '40pt' }, { h: 'Transaction Details', k: 'x' }, { h: 'Withdrawals ($)', k: 'o', n: 1, w: '65pt' }, { h: 'Deposits ($)', k: 'i', n: 1, w: '65pt' }, { h: 'Balance ($)', k: 'b', n: 1, w: '65pt' }],
    [{ d: D.ddMon('2026-11-01').toUpperCase(), x: 'OPENING BALANCE', b: us(open) }, ...rows.map((x, i) => ({ d: D.ddMon(x[0]).toUpperCase(), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })), { x: 'TOTALS AT END OF PERIOD', o: '$868.30', i: '$3,410.00', b: '' }])}`);
  probes.push({ name: 'P19-au-anz', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P20 Amex-style card: payments -$, foreign spend second line with a currency amount under the description, fees/interest sections.
{
  const prev = 1530.00;
  const rows = [['2026-11-03', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -1530.00, ''], ['2026-11-05', 'HOTEL LE MARAIS PARIS', 412.88, '380.00<br>Euro'], ['2026-11-11', 'BLUE BOTTLE COFFEE OAKLAND CA', 6.75, ''], ['2026-11-18', 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA', 64.12, ''], ['2026-11-26', 'FOREIGN TRANSACTION FEE', 11.39, '']];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const html = doc(`<h1>Blue Cash Everyday Card</h1><p>Closing Date 11/29/26 &nbsp; Account Ending 9-41005</p>
  <div class="box"><table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${us(prev)}</td></tr><tr><td>Payments/Credits</td><td class="n">-$1,530.00</td></tr><tr><td>New Charges</td><td class="n">+$483.75</td></tr><tr><td>Fees</td><td class="n">+$11.39</td></tr><tr><td>Interest Charged</td><td class="n">+$0.00</td></tr><tr><td><b>New Balance</b></td><td class="n"><b>$${us(nb)}</b></td></tr><tr><td>Minimum Payment Due</td><td class="n">$40.00</td></tr></table></div>
  <h2>Detail</h2>${table([{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Foreign Spend', k: 'f', w: '70pt' }, { h: 'Amount', k: 'a', n: 1, w: '70pt' }], rows.map(x => ({ d: D.mmddyy(x[0]) + '*'.repeat(x[0] === '2026-11-03' ? 1 : 0), x: x[1], f: x[3], a: (x[2] < 0 ? '-' : '') + '$' + us(x[2]) })))}`);
  probes.push({ name: 'P20-us-amex-foreign', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}


// ---------------------------------------------------------------- batch 2: harder layouts
// P21 US checking: left-aligned headers over right-aligned numbers, overdraft balances in parentheses.
{
  const open = 85.20;
  const rows = [['2026-11-02', 'POS PURCHASE WALMART #2211 DALLAS TX', -112.48], ['2026-11-03', 'OVERDRAFT ITEM FEE', -35.00], ['2026-11-06', 'MOBILE DEPOSIT REF 4471', 600.00], ['2026-11-12', 'ACH WITHDRAWAL T-MOBILE PCS SVC', -95.00], ['2026-11-20', 'ACH DEPOSIT SSA TREAS 310 XXSOC SEC', 1402.00], ['2026-11-24', 'CHECK #208', -1900.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const pb = v => v < 0 ? '(' + us(v) + ')' : us(v);
  const cols = `<tr><th style="width:45pt">Date</th><th>Description</th><th style="width:80pt">Withdrawals</th><th style="width:80pt">Deposits</th><th style="width:80pt">Balance</th></tr>`;
  const html = doc(`<h1>Frost Bank Personal Checking</h1><p>Statement Period 11/01/2026 - 11/30/2026</p><p>Beginning Balance $${us(open)} &nbsp;&nbsp; Ending Balance $${pb(rr[rr.length - 1].bal)}</p>
  <table>${cols}${rows.map((x, i) => `<tr><td>${D.mmdd(x[0])}</td><td>${x[1]}</td><td class="n" style="padding-right:30pt">${x[2] < 0 ? us(x[2]) : ''}</td><td class="n" style="padding-right:30pt">${x[2] > 0 ? us(x[2]) : ''}</td><td class="n" style="padding-right:20pt">${pb(rr[i].bal)}</td></tr>`).join('')}</table>`);
  probes.push({ name: 'P21-us-leftheaders-paren-overdraft', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P22 US checking with slash headers "Withdrawals/Debits" and "Deposits/Credits".
{
  const open = 2000.00;
  const rows = [['2026-11-03', 'DEBIT CARD KROGER 0412', -54.12], ['2026-11-05', 'PAYROLL ACME', 1500.00], ['2026-11-11', 'ONLINE PMT CITI CARD', -600.00], ['2026-11-19', 'ATM WITHDRAWAL', -60.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>First Horizon Checking</h1><p>Statement Period 11/01/2026 through 11/30/2026</p><p>Beginning Balance $${us(open)}<br>Ending Balance $${us(rr[rr.length - 1].bal)}</p>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Withdrawals/Debits', k: 'o', n: 1, w: '80pt' }, { h: 'Deposits/Credits', k: 'i', n: 1, w: '80pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }], rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P22-us-slash-headers', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P23 US card with separate Charges and Payments/Credits columns, no balance column.
{
  const prev = 640.00;
  const rows = [['2026-11-04', 'PAYMENT RECEIVED THANK YOU', -640.00], ['2026-11-06', 'SHELL OIL 1234', 45.10], ['2026-11-13', 'AMAZON.COM', 88.20], ['2026-11-19', 'AMAZON.COM RETURN', -20.00], ['2026-11-25', 'SAFEWAY 0991', 66.35]];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const html = doc(`<h1>Platinum Rewards Mastercard</h1><p>Statement Closing Date 11/28/2026 &nbsp; Billing Period 10/29/2026 - 11/28/2026</p>
  <table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${us(prev)}</td></tr><tr><td>New Balance</td><td class="n">$${us(nb)}</td></tr><tr><td>Credit Limit</td><td class="n">$4,000.00</td></tr><tr><td>Minimum Payment Due</td><td class="n">$25.00</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Charges', k: 'o', n: 1, w: '70pt' }, { h: 'Payments/Credits', k: 'i', n: 1, w: '80pt' }], rows.map(x => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] > 0 ? us(x[2]) : '', i: x[2] < 0 ? us(x[2]) : '' })))}`);
  probes.push({ name: 'P23-us-card-charges-payments-cols', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}

// P24 HDFC-style Indian credit card: Amount (in Rs.) with Cr on credits, horizontal summary with Total Dues.
{
  const prev = 18450.00;
  const rows = [['2026-10-20', 'PAYMENT RECEIVED - NETBANKING (Ref# 00000000000000000123)', -18450.00], ['2026-10-23', 'AMAZON PAY INDIA PRIVA BANGALORE', 2399.00], ['2026-11-02', 'SWIGGY BANGALORE', 486.50], ['2026-11-08', 'INDIAN OIL PETROL PUMP PUNE', 3000.00], ['2026-11-08', 'FUEL SURCHARGE WAIVER', -30.00], ['2026-11-12', 'MAKEMYTRIP INDIA PVT LTD NEW DELHI', 12540.00]];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const html = doc(`<h1>HDFC Bank Regalia Credit Card Statement</h1><p>Statement Date : 15/11/2026 &nbsp; Payment Due Date : 05/12/2026 &nbsp; Credit Limit 3,00,000 &nbsp; Available Credit Limit 2,81,580.50</p>
  <table style="width:95%"><tr><td>Opening Balance</td><td>Payment/ Credits</td><td>Purchase/ Debits</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${inr(prev)}</td><td>${inr(18480)}</td><td>${inr(18425.50)}</td><td>0.00</td><td>${inr(nb)}</td></tr></table>
  <p>Minimum Amount Due ${inr(920)}</p><h2>Domestic Transactions</h2>
  ${table([{ h: 'Date', k: 'd', w: '55pt' }, { h: 'Transaction Description', k: 'x' }, { h: 'Amount (in Rs.)', k: 'a', n: 1, w: '80pt' }], rows.map(x => ({ d: D.ddmmyy(x[0]).replace(/\/(\d\d)$/, '/20$1'), x: x[1], a: inr(x[2]) + (x[2] < 0 ? ' Cr' : '') })))}`);
  probes.push({ name: 'P24-in-hdfc-card', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}

// P25 BoA-style card whose cycle crosses New Year, period printed "December 26, 2025 - January 25, 2026".
{
  const prev = 410.00;
  const rows = [['2026-01-05', '2026-01-05', 'PAYMENT - THANK YOU', -410.00], ['2025-12-27', '2025-12-29', 'BEST BUY 00001234 PORTLAND OR', 249.99], ['2025-12-31', '2026-01-02', 'FRED-MEYER #0123 PORTLAND OR', 63.40], ['2026-01-14', '2026-01-15', 'NETFLIX.COM LOS GATOS CA', 15.49]];
  const nb = r2(prev + rows.reduce((s, x) => s + x[3], 0));
  const cols = [{ h: 'Transaction<br>Date', k: 'a', w: '50pt' }, { h: 'Posting<br>Date', k: 'b', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'm', n: 1, w: '60pt' }];
  const html = doc(`<h1>BankAmericard Visa</h1><p>December 26, 2025 - January 25, 2026</p>
  <table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="n">$${us(prev)}</td></tr><tr><td>New Balance Total</td><td class="n">$${us(nb)}</td></tr><tr><td>Total Minimum Payment Due</td><td class="n">$25.00</td></tr><tr><td>Total Credit Line</td><td class="n">$3,000</td></tr></table>
  <h2>Transactions</h2>${table(cols, rows.map(x => ({ a: D.mmdd(x[0]), b: D.mmdd(x[1]), x: x[2], m: (x[3] < 0 ? '-' : '') + us(x[3]) })))}`);
  probes.push({ name: 'P25-us-card-cross-year', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[3] })) });
}

// P26 Monzo-style UK: dd/mm/yyyy with every day <= 12, (GBP) headers, no pound sign, no period line.
{
  const open = 312.40;
  const rows = [['2026-11-01', 'Pret A Manger', -4.25], ['2026-11-03', 'Transfer from J Smith', 50.00], ['2026-11-05', 'Tesco', -23.18], ['2026-11-08', 'Salary ACME LTD', 1840.00], ['2026-11-10', 'Rent', -900.00], ['2026-11-12', 'Uber', -11.60]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Monzo Bank Limited</h1><p>Personal Account statement &nbsp; Account number 12345678</p>
  ${table([{ h: 'Date', k: 'd', w: '60pt' }, { h: 'Description', k: 'x' }, { h: '(GBP) Amount', k: 'a', n: 1, w: '70pt' }, { h: '(GBP) Balance', k: 'b', n: 1, w: '70pt' }], rows.map((x, i) => ({ d: x[0].slice(8, 10) + '/' + x[0].slice(5, 7) + '/' + x[0].slice(0, 4), x: x[1], a: (x[2] < 0 ? '-' : '') + us(x[2]), b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P26-uk-monzo-ambiguous-dates', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })), datesMatter: true });
}

// P27 US card with a Pending section above posted transactions.
{
  const prev = 300.00;
  const rows = [['2026-11-03', 'AUTOPAY PAYMENT - THANK YOU', -300.00], ['2026-11-09', 'TARGET 00012345 MIAMI FL', 42.80], ['2026-11-17', 'PUBLIX #1234 MIAMI FL', 77.15]];
  const nb = r2(prev + rows.reduce((s, x) => s + x[2], 0));
  const cols = [{ h: 'Date', k: 'd', w: '50pt' }, { h: 'Description', k: 'x' }, { h: 'Amount', k: 'a', n: 1, w: '60pt' }];
  const html = doc(`<h1>Citi Double Cash Card</h1><p>Billing Period: 10/28/26-11/27/26</p>
  <table class="sum" style="width:55%"><tr><td>Previous balance</td><td class="n">$${us(prev)}</td></tr><tr><td>New balance</td><td class="n">$${us(nb)}</td></tr><tr><td>Minimum payment due</td><td class="n">$25.00</td></tr><tr><td>Credit Limit</td><td class="n">$6,000</td></tr></table>
  <h2>Pending transactions</h2>${table(cols, [{ d: '11/26', x: 'SHELL OIL 57444 MIAMI FL', a: '$38.00' }])}
  <h2>Account activity</h2>${table(cols, rows.map(x => ({ d: D.mmdd(x[0]), x: x[1], a: (x[2] < 0 ? '-' : '') + '$' + us(x[2]) })))}`);
  probes.push({ name: 'P27-us-card-pending', html, card: true, expected: rows.map(x => ({ date: x[0], amount: -x[2] })) });
}

// P28 TD-style Canadian: date column after the amounts (documented limit: must not be green-and-wrong).
{
  const open = 1500.00;
  const rows = [['2026-11-03', 'TIM HORTONS #1234', -3.45], ['2026-11-05', 'PAYROLL DEP', 1200.00], ['2026-11-10', 'HYDRO ONE', -140.00], ['2026-11-18', 'E-TRANSFER', -75.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>TD Canada Trust</h1><p>Statement From - OCT 31/26 To - NOV 30/26</p>
  ${table([{ h: 'DESCRIPTION', k: 'x' }, { h: 'WITHDRAWALS', k: 'o', n: 1, w: '70pt' }, { h: 'DEPOSITS', k: 'i', n: 1, w: '70pt' }, { h: 'DATE', k: 'd', w: '45pt' }, { h: 'BALANCE', k: 'b', n: 1, w: '70pt' }],
    [{ x: 'BALANCE FORWARD', d: 'OCT31', b: us(open) }, ...rows.map((x, i) => ({ x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', d: MON[+x[0].slice(5, 7) - 1].toUpperCase() + x[0].slice(8, 10), b: us(rr[i].bal) }))])}`);
  probes.push({ name: 'P28-ca-td-date-after', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P29 US savings: interest row last, no closing balance anywhere, the last row has no printed balance.
{
  const open = 10250.00;
  const rows = [['2026-11-04', 'TRANSFER FROM CHECKING 4412', 500.00, true], ['2026-11-19', 'TRANSFER TO CHECKING 4412', -1200.00, true], ['2026-11-30', 'INTEREST PAID', 17.43, false]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Ally Online Savings</h1><p>Statement Period 11/01/2026 - 11/30/2026</p><p>Beginning Balance $${us(open)}</p>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Credits', k: 'i', n: 1, w: '70pt' }, { h: 'Debits', k: 'o', n: 1, w: '70pt' }, { h: 'Balance', k: 'b', n: 1, w: '70pt' }], rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? '-$' + us(x[2]) : '', i: x[2] > 0 ? '$' + us(x[2]) : '', b: x[3] ? '$' + us(rr[i].bal) : '' })))}`);
  probes.push({ name: 'P29-us-savings-last-row-no-balance', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P30 UK Lloyds-style: Date | Description | Type | Money In (£) | Money Out (£) | Balance (£), type codes column, in before out.
{
  const open = 742.18;
  const rows = [['2026-11-02', 'TESCO STORES 6123', 'DEB', -31.40], ['2026-11-04', 'ACME LTD', 'BGC', 1650.00], ['2026-11-06', 'EE LIMITED', 'DD', -42.00], ['2026-11-11', 'NATWEST SAVINGS', 'TFR', -200.00], ['2026-11-21', 'MR J BROWN', 'FPI', 25.00], ['2026-11-29', 'AMAZON.CO.UK REFUND', 'DEB', 12.99]];
  const rr = run(open, rows.map(x => ({ amt: x[3] })));
  const html = doc(`<h1>Lloyds Bank Classic Account</h1><p>01 November 2026 to 30 November 2026 &nbsp; Sort Code 30-00-00</p>
  <table class="sum" style="width:55%"><tr><td>Balance on 01 November 2026</td><td class="n">£${us(open)}</td></tr><tr><td>Money In</td><td class="n">£1,687.99</td></tr><tr><td>Money Out</td><td class="n">£273.40</td></tr><tr><td>Balance on 30 November 2026</td><td class="n">£${us(rr[rr.length - 1].bal)}</td></tr></table>
  ${table([{ h: 'Date', k: 'd', w: '55pt' }, { h: 'Description', k: 'x' }, { h: 'Type', k: 't', w: '30pt' }, { h: 'Money In (£)', k: 'i', n: 1, w: '65pt' }, { h: 'Money Out (£)', k: 'o', n: 1, w: '65pt' }, { h: 'Balance (£)', k: 'b', n: 1, w: '65pt' }], rows.map((x, i) => ({ d: x[0].slice(8, 10) + ' ' + MON[+x[0].slice(5, 7) - 1] + ' ' + x[0].slice(2, 4), x: x[1], t: x[2], o: x[3] < 0 ? us(x[3]) : '', i: x[3] > 0 ? us(x[3]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P30-uk-lloyds-type-col', html, expected: rows.map(x => ({ date: x[0], amount: x[3] })) });
}

// P31 Same slash headers as P22, but a month with no deposits (a bills-only account).
{
  const open = 3150.00;
  const rows = [['2026-11-01', 'ACH DEBIT STATE FARM INSURANCE', -142.18], ['2026-11-05', 'ACH DEBIT CITY OF AUSTIN UTILITIES', -96.40], ['2026-11-15', 'ACH DEBIT WELLS FARGO HOME MTG', -1610.25], ['2026-11-28', 'MONTHLY MAINTENANCE FEE', -5.00]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Credit Union of Texas - Bill Pay Checking</h1><p>Statement Period 11/01/2026 through 11/30/2026</p><p>Beginning Balance $${us(open)}<br>Ending Balance $${us(rr[rr.length - 1].bal)}</p>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Withdrawals/Debits', k: 'o', n: 1, w: '80pt' }, { h: 'Deposits/Credits', k: 'i', n: 1, w: '80pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }], rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P31-us-slash-headers-no-deposits', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

// P32 "Checks/Debits" and "Deposits/Credits" headers, deposits-only month on a savings account.
{
  const open = 500.00;
  const rows = [['2026-11-07', 'TRANSFER FROM CHECKING', 250.00], ['2026-11-21', 'TRANSFER FROM CHECKING', 250.00], ['2026-11-30', 'DIVIDEND', 1.12]];
  const rr = run(open, rows.map(x => ({ amt: x[2] })));
  const html = doc(`<h1>Members First Credit Union - Regular Savings</h1><p>Statement Period 11/01/2026 through 11/30/2026</p><p>Previous Balance $${us(open)}<br>New Balance $${us(rr[rr.length - 1].bal)}</p>
  ${table([{ h: 'Date', k: 'd', w: '45pt' }, { h: 'Description', k: 'x' }, { h: 'Credits/Deposits', k: 'i', n: 1, w: '80pt' }, { h: 'Checks/Debits', k: 'o', n: 1, w: '80pt' }, { h: 'Balance', k: 'b', n: 1, w: '65pt' }], rows.map((x, i) => ({ d: D.mmdd(x[0]), x: x[1], o: x[2] < 0 ? us(x[2]) : '', i: x[2] > 0 ? us(x[2]) : '', b: us(rr[i].bal) })))}`);
  probes.push({ name: 'P32-us-slash-headers-deposits-only', html, expected: rows.map(x => ({ date: x[0], amount: x[2] })) });
}

export default probes;
