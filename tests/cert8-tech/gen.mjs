// cert8 technical probes: realistic synthetic statements rendered as HTML, printed to PDF by headless Chrome.
// Writes <name>.html, <name>.json (expected rows) and <name>.pdf into this folder.
import fs from 'fs'; import { execFileSync } from 'child_process';
const dir = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let seed = 8;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = a => a[Math.floor(rnd() * a.length)];
const r2 = v => Math.round(v * 100) / 100;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = n => String(n).padStart(2, '0');
const money = (v, { cur = '', indian = false } = {}) => {
  const a = Math.abs(v).toFixed(2); let [i, d] = a.split('.');
  if (indian && i.length > 3) { const last = i.slice(-3); let rest = i.slice(0, -3); const g = []; while (rest.length > 2) { g.unshift(rest.slice(-2)); rest = rest.slice(0, -2); } if (rest) g.unshift(rest); i = g.join(',') + ',' + last; }
  else i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return cur + i + '.' + d;
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// txns: [{date:'2026-04-03', desc:['line1','line2'], amt}] in date order
function gen(n, y, m, opts) {
  const { debits, credits, creditEvery = 6, start = 2, end = 28, max = 300 } = opts;
  const out = []; const days = [];
  for (let i = 0; i < n; i++) days.push(start + Math.floor(rnd() * (end - start + 1)));
  days.sort((a, b) => a - b);
  for (let i = 0; i < n; i++) {
    const credit = creditEvery > 0 && i % creditEvery === 3;
    const amt = credit ? r2(200 + rnd() * 2400) : -r2(3 + rnd() * max);
    out.push({ date: `${y}-${p2(m)}-${p2(days[i])}`, desc: pick(credit ? credits : debits), amt });
  }
  return out;
}

function page(css, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 0.5in; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; }
table { border-collapse: collapse; width: 100%; }
th { text-align: left; font-weight: bold; padding: 3px 4px; border-bottom: 1px solid #555; }
td { padding: 2px 4px; vertical-align: top; }
.r { text-align: right; } .b { font-weight: bold; } .pb { page-break-before: always; }
h1 { font-size: 14pt; margin: 0 0 4px; } h2 { font-size: 10.5pt; margin: 12px 0 4px; }
.sum td { padding: 1px 4px; } .small { font-size: 7.5pt; color: #444; }
${css}</style></head><body>${body}</body></html>`;
}
const tbl = (cols, rows, cls = '') => `<table class="${cls}"><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}" style="${c.w ? 'width:' + c.w : ''}">${c.label}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map((c, i) => `<td class="${c.r ? 'r' : ''}">${r[i] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const desc = d => (Array.isArray(d) ? d : [d]).map(esc).join('<br>');
const specs = [];
const add = (name, html, exp) => specs.push({ name, html, exp });
const sum = a => r2(a.reduce((s, t) => s + t.amt, 0));

const US_DEB = [['Card Purchase 04/01 Starbucks Store 10234 Seattle WA', 'Card 4417'], 'Card Purchase With Pin Safeway #1488 Bellevue WA', 'Zelle Payment To Jordan Lee Jpm99a1b2c', ['Online Payment 1180234 To Puget Sound Energy'], 'ATM Withdrawal 04/09 1200 4th Ave Seattle WA', 'Amazon.com*2K4LM1 Amzn.com/bill WA', 'Comcast Cable Recurring', 'Shell Oil 57442 Redmond WA', ['Venmo Payment 1023948123', 'Web ID: 3264681992'], 'Target T-1342 Kirkland WA', 'Monthly Service Fee'];
const US_CRED = ['Payroll Acme Corp PPD ID: 9111111101', 'Remote Online Deposit 1', 'Zelle Payment From Sam Rivera Wfct0x1', 'IRS Treas 310 Tax Ref'];

// ---------------------------------------------------------------- S01 Chase-style checking, 2 pages, running balance, no year
{
  const t = gen(28, 2026, 4, { debits: US_DEB, credits: US_CRED });
  const open = 3512.40; let bal = open; const rows = [['', 'Beginning Balance', '', money(open, { cur: '$' })]];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(5, 7)}/${x.date.slice(8)}`, desc(x.desc), (x.amt < 0 ? '-' : '') + money(x.amt), money(bal)]); }
  rows.push(['', 'Ending Balance', '', money(bal, { cur: '$' })]);
  const cols = [{ label: 'DATE', w: '50px' }, { label: 'DESCRIPTION' }, { label: 'AMOUNT', r: 1, w: '80px' }, { label: 'BALANCE', r: 1, w: '80px' }];
  const dep = sum(t.filter(x => x.amt > 0)), wd = sum(t.filter(x => x.amt < 0));
  const html = page('', `<h1>JPMorgan Chase Bank, N.A.</h1><p>April 1, 2026 through April 30, 2026<br>Primary Account: 000000123456789</p>
<h2>CHECKING SUMMARY</h2><table class="sum" style="width:50%"><tr><td>Beginning Balance</td><td class="r">$${money(open)}</td></tr><tr><td>Deposits and Additions</td><td class="r">${money(dep)}</td></tr><tr><td>Electronic Withdrawals</td><td class="r">-${money(wd)}</td></tr><tr><td class="b">Ending Balance</td><td class="r b">$${money(bal)}</td></tr></table>
<h2>TRANSACTION DETAIL</h2>${tbl(cols, rows.slice(0, 16))}<p class="small">Page 1 of 2</p>
<div class="pb"></div><p>April 1, 2026 through April 30, 2026 &nbsp; Primary Account: 000000123456789</p><h2>TRANSACTION DETAIL (continued)</h2>${tbl(cols, rows.slice(16))}<p class="small">Page 2 of 2</p>`);
  add('S01-us-chase-checking-2pg', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S02 BoA-style sectioned checking, signed amounts, no balance column
{
  const dep = gen(4, 2026, 4, { debits: US_DEB, credits: US_CRED, creditEvery: 1 }).map(x => ({ ...x, amt: Math.abs(x.amt) }));
  for (const x of dep) x.desc = pick(US_CRED);
  const wd = gen(10, 2026, 4, { debits: US_DEB, credits: US_DEB, creditEvery: 0 });
  const checks = [{ date: '2026-04-08', desc: 'Check 1043', amt: -250.00 }, { date: '2026-04-21', desc: 'Check 1044', amt: -132.17 }];
  const fee = [{ date: '2026-04-30', desc: 'Monthly Maintenance Fee', amt: -12.00 }];
  const open = 2000; const all = [...dep, ...wd, ...checks, ...fee]; const close = r2(open + sum(all));
  const d = x => `${x.date.slice(5, 7)}/${x.date.slice(8)}/${x.date.slice(2, 4)}`;
  const sec = (title, list, col2 = 'Description') => `<h2>${title}</h2>${tbl([{ label: 'Date', w: '60px' }, { label: col2 }, { label: 'Amount', r: 1, w: '90px' }], list.map(x => [d(x), col2 === 'Description' ? desc(x.desc) : x.desc.replace('Check ', ''), (x.amt < 0 ? '-' : '') + money(x.amt)]))}<p class="b">Total ${title.toLowerCase()} &nbsp; ${sum(list) < 0 ? '-' : ''}$${money(sum(list))}</p>`;
  const html = page('', `<h1>Bank of America</h1><p>Your Adv Plus Banking<br>for April 1, 2026 to April 30, 2026 &nbsp; Account number: 0000 1234 5678</p>
<h2>Account summary</h2><table class="sum" style="width:60%"><tr><td>Beginning balance on April 1, 2026</td><td class="r">$${money(open)}</td></tr><tr><td>Deposits and other additions</td><td class="r">${money(sum(dep))}</td></tr><tr><td>Withdrawals and other subtractions</td><td class="r">-${money(sum(wd))}</td></tr><tr><td>Checks</td><td class="r">-${money(sum(checks))}</td></tr><tr><td>Service fees</td><td class="r">-${money(sum(fee))}</td></tr><tr><td class="b">Ending balance on April 30, 2026</td><td class="r b">$${money(close)}</td></tr></table>
${sec('Deposits and other additions', dep)}${sec('Withdrawals and other subtractions', wd)}${sec('Checks', checks, 'Check #')}${sec('Service fees', fee)}`);
  all.sort((a, b) => 0);
  add('S02-us-boa-sectioned', html, { rows: [...dep, ...wd, ...checks, ...fee], opening: open, closing: close });
}

// ---------------------------------------------------------------- S03 credit union checking, withdrawals/deposits columns, no balance column, "Card Services" footer
{
  const t = gen(14, 2026, 5, { debits: US_DEB, credits: US_CRED, start: 1, end: 30 });
  const open = 1250; const close = r2(open + sum(t));
  const rows = t.map(x => [`${x.date.slice(5, 7)}/${x.date.slice(8)}`, desc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '']);
  const html = page('', `<h1>Evergreen Community Credit Union</h1><p>Statement Period: 05/01/2026 - 05/31/2026<br>Member Number: 554433</p>
<h2>Share Draft Checking</h2><table class="sum" style="width:45%"><tr><td>Previous Balance</td><td class="r">${money(open)}</td></tr><tr><td>New Balance</td><td class="r">${money(close)}</td></tr></table>
${tbl([{ label: 'Date', w: '50px' }, { label: 'Transaction Description' }, { label: 'Withdrawals', r: 1, w: '90px' }, { label: 'Deposits', r: 1, w: '90px' }], rows)}
<p class="small">Lost or stolen debit card? Call Card Services at 800-555-0142, 24 hours a day. Federally insured by NCUA.</p>`);
  add('S03-us-cu-card-services-footer', html, { rows: t, opening: open, closing: close });
}

// ---------------------------------------------------------------- S04 Capital One-style card
{
  const pay = [{ date: '2026-03-28', desc: 'CAPITAL ONE ONLINE PYMT AUTHDATE 03-28', amt: 1200 }, { date: '2026-04-02', desc: 'AMAZON.COM REFUND', amt: 45.99 }];
  const ch = gen(12, 2026, 3, { debits: ['STARBUCKS STORE 10234 SEATTLEWA', 'UBER *TRIP HELP.UBER.COMCA', 'WHOLEFDS RDM 10234 REDMONDWA', 'NETFLIX.COM LOS GATOSCA', 'CHEVRON 0091234 BELLEVUEWA', 'AMAZON.COM*2K4LM1 AMZN.COM/BILLWA'], credits: ['X'], creditEvery: 0, start: 16, end: 31 });
  ch.forEach((x, i) => { if (i > 7) x.date = `2026-04-${p2(1 + i - 7)}`; });
  const prev = 1845.20; const charges = -sum(ch); const nb = r2(prev - 1200 - 45.99 + charges);
  const d = x => `${MON[+x.date.slice(5, 7) - 1]} ${+x.date.slice(8)}`;
  const html = page('', `<h1>Capital One</h1><p>Quicksilver Card | Visa Signature ending in 4417<br>Mar 15, 2026 - Apr 14, 2026 | 31 days in Billing Cycle</p>
<table class="sum" style="width:55%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments</td><td class="r">- $1,200.00</td></tr><tr><td>Other Credits</td><td class="r">- $45.99</td></tr><tr><td>Transactions</td><td class="r">+ $${money(charges)}</td></tr><tr><td>Fees Charged</td><td class="r">+ $0.00</td></tr><tr><td>Interest Charged</td><td class="r">+ $0.00</td></tr><tr><td class="b">New Balance</td><td class="r b">= $${money(nb)}</td></tr></table>
<p>Minimum Payment Due $35.00 &nbsp; Payment Due Date May 9, 2026 &nbsp; Credit Limit $8,000.00</p>
<h2>Transactions</h2><h2>Payments, Credits and Adjustments</h2>${tbl([{ label: 'Trans Date', w: '60px' }, { label: 'Post Date', w: '60px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '90px' }], pay.map(x => [d(x), d(x), esc(x.desc), '- $' + money(x.amt)]))}
<h2>JANE Q CUSTOMER #4417: Transactions</h2>${tbl([{ label: 'Trans Date', w: '60px' }, { label: 'Post Date', w: '60px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '90px' }], ch.map(x => [d(x), d(x), esc(x.desc), '$' + money(x.amt)]))}
<p class="b">Total Transactions for This Period &nbsp; $${money(charges)}</p>`);
  // expected: charges negative, payments/credits positive
  add('S04-us-capone-card', html, { card: true, rows: [...pay, ...ch], opening: prev, closing: nb });
}

// ---------------------------------------------------------------- S05 Amex-style card, mm/dd/yy, foreign spend line
{
  const rows = [
    { date: '2026-03-17', desc: ['AUTOPAY PAYMENT RECEIVED - THANK YOU'], amt: 1500.00 },
    { date: '2026-03-18', desc: ['DELTA AIR LINES ATLANTA GA', 'Passenger Ticket'], amt: -684.20 },
    { date: '2026-03-21', desc: ['HOTEL LE PETIT PARIS FR', '412.50 Euro', 'Includes conversion fee'], amt: -458.61 },
    { date: '2026-03-25', desc: ['UBER EATS SAN FRANCISCO CA'], amt: -38.44 },
    { date: '2026-03-29', desc: ['BLUE BOTTLE COFFEE OAKLAND CA'], amt: -12.75 },
    { date: '2026-04-02', desc: ['AMAZON MARKETPLACE AMZN.COM/BILL WA', 'Credit'], amt: 60.00 },
    { date: '2026-04-06', desc: ['COSTCO WHSE #0012 SEATTLE WA'], amt: -226.10 },
    { date: '2026-04-11', desc: ['SPOTIFY USA NEW YORK NY'], amt: -11.99 },
  ];
  const prev = 2100.00; const pays = 1560.00; const newCh = r2(-sum(rows.filter(x => x.amt < 0))); const nb = r2(prev - pays + newCh);
  const d = x => `${x.date.slice(5, 7)}/${x.date.slice(8)}/${x.date.slice(2, 4)}`;
  const html = page('', `<h1>American Express</h1><p>Blue Cash Preferred Card<br>Closing Date 04/14/26 &nbsp; Account Ending 1-01009</p>
<table class="sum" style="width:50%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments/Credits</td><td class="r">-$${money(pays)}</td></tr><tr><td>New Charges</td><td class="r">+$${money(newCh)}</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>Interest Charged</td><td class="r">+$0.00</td></tr><tr><td class="b">New Balance</td><td class="r b">=$${money(nb)}</td></tr></table>
<p>Minimum Payment Due $40.00 &nbsp; Payment Due Date 05/09/26</p>
<h2>Detail</h2>${tbl([{ label: 'Date', w: '60px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '90px' }], rows.map(x => [d(x) + (x.amt > 0 ? '' : '*'), desc(x.desc), (x.amt > 0 ? '-$' : '$') + money(x.amt)]))}`);
  add('S05-us-amex-card', html, { card: true, rows, opening: prev, closing: nb });
}

// ---------------------------------------------------------------- S06 Chase-style card with interest section
{
  const pay = [{ date: '2026-04-05', desc: 'Payment Thank You-Mobile', amt: 500.00 }, { date: '2026-04-09', desc: 'TARGET.COM RETURN', amt: 20.00 }];
  const pur = [{ date: '2026-03-16', desc: 'TST* PIZZERIA BIANCO PHOENIX AZ', amt: -48.20 }, { date: '2026-03-19', desc: 'APPLE.COM/BILL 866-712-7753 CA', amt: -2.99 }, { date: '2026-03-24', desc: 'TRADER JOE S #123 SCOTTSDALE AZ', amt: -96.41 }, { date: '2026-04-01', desc: 'SOUTHWES 5262412345678 800-435-9792 TX', amt: -389.60 }, { date: '2026-04-10', desc: 'HOME DEPOT #0466 TEMPE AZ', amt: -102.98 }];
  const intr = [{ date: '2026-04-14', desc: 'PURCHASE INTEREST CHARGE', amt: -12.34 }];
  const prev = 1000; const nb = r2(prev - 520 + 640.18 + 12.34);
  const d = x => `${x.date.slice(5, 7)}/${x.date.slice(8)}`;
  const cols = [{ label: 'Date of Transaction', w: '90px' }, { label: 'Merchant Name or Transaction Description' }, { label: '$ Amount', r: 1, w: '80px' }];
  const html = page('', `<h1>Chase Freedom Unlimited</h1><p>Opening/Closing Date 03/15/26 - 04/14/26<br>Account Number: XXXX XXXX XXXX 1234</p>
<h2>ACCOUNT SUMMARY</h2><table class="sum" style="width:50%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payment, Credits</td><td class="r">-$520.00</td></tr><tr><td>Purchases</td><td class="r">+$640.18</td></tr><tr><td>Cash Advances</td><td class="r">$0.00</td></tr><tr><td>Balance Transfers</td><td class="r">$0.00</td></tr><tr><td>Fees Charged</td><td class="r">$0.00</td></tr><tr><td>Interest Charged</td><td class="r">+$12.34</td></tr><tr><td class="b">New Balance</td><td class="r b">$${money(nb)}</td></tr></table>
<p>Payment Due Date: 05/11/26 &nbsp; Minimum Payment Due: $40.00</p>
<h2>ACCOUNT ACTIVITY</h2>${tbl(cols, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(x => [d(x), esc(x.desc), '-' + money(x.amt)]), ['', '<b>PURCHASE</b>', ''], ...pur.map(x => [d(x), esc(x.desc), money(x.amt)]), ['', '<b>INTEREST CHARGED</b>', ''], ...intr.map(x => [d(x), esc(x.desc), money(x.amt)])])}
<p>Total fees charged in 2026 $0.00<br>Total interest charged in 2026 $31.20</p>`);
  add('S06-us-chase-card-interest', html, { card: true, rows: [...pay, ...pur, ...intr], opening: prev, closing: nb });
}

// ---------------------------------------------------------------- S07 Barclays-style UK current account
{
  const t = gen(16, 2026, 4, { debits: [['Card Payment to Tesco Stores 3297', 'On 02 Apr'], 'Direct Debit to Thames Water', 'Card Payment to Pret A Manger', ['Bill Payment to J Smith', 'Ref: Rent April'], 'Direct Debit to Vodafone Ltd', 'Contactless Payment Costa Coffee', 'Standing Order to Savings'], credits: ['Bank Giro Credit Acme Ltd Salary', 'Received From A Patel Dinner'], max: 180 });
  const open = 1420.55; let bal = open; const rows = [['1 Apr', 'Start balance', '', '', money(open)]];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${+x.date.slice(8)} Apr`, desc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', money(bal)]); }
  rows.push(['30 Apr', 'End balance', '', '', money(bal)]);
  const html = page('', `<h1>Barclays Bank UK PLC</h1><p>Mr J Smith &nbsp; Sort code 20-00-00 &nbsp; Account 12345678<br>1 Apr - 30 Apr 2026</p>
<table class="sum" style="width:50%"><tr><td>Start balance</td><td class="r">£${money(open)}</td></tr><tr><td>Money in</td><td class="r">£${money(sum(t.filter(x => x.amt > 0)))}</td></tr><tr><td>Money out</td><td class="r">£${money(-sum(t.filter(x => x.amt < 0)))}</td></tr><tr><td>End balance</td><td class="r">£${money(bal)}</td></tr></table>
<h2>Your transactions</h2>${tbl([{ label: 'Date', w: '50px' }, { label: 'Description' }, { label: 'Money out £', r: 1, w: '80px' }, { label: 'Money in £', r: 1, w: '80px' }, { label: 'Balance £', r: 1, w: '80px' }], rows)}`);
  add('S07-uk-barclays-current', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S08 HSBC-style UK: date once per day, type codes, balance at end of day, carried forward across pages
{
  const t = gen(24, 2026, 3, { debits: [['DD', 'BRITISH GAS'], ['VIS', 'SAINSBURYS S/MKTS', 'LONDON'], [')))', 'PRET A MANGER'], ['BP', 'J SMITH RENT'], ['VIS', 'AMAZON* MK1234', 'AMAZON.CO.UK'], ['DD', 'COUNCIL TAX']], credits: [['CR', 'ACME LTD SALARY'], ['CR', 'HMRC TAX REFUND']], max: 160, start: 2, end: 30 });
  const open = 812.30; let bal = open; const rows = [['01 Mar 26', '', 'BALANCE BROUGHT FORWARD', '', '', money(open)]];
  const mk = (list, carry) => {
    const out = [];
    list.forEach((x, i) => {
      bal = r2(bal + x.amt);
      const firstOfDay = i === 0 || list[i - 1].date !== x.date; const lastOfDay = i === list.length - 1 || list[i + 1].date !== x.date;
      const dd = x.desc;
      out.push([firstOfDay ? `${x.date.slice(8)} Mar 26` : '', dd[0], dd.slice(1).map(esc).join('<br>'), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', lastOfDay ? money(bal) + (bal < 0 ? ' D' : '') : '']);
    });
    return out;
  };
  const p1 = mk(t.slice(0, 13)); const cf1 = bal;
  const p2r = mk(t.slice(13));
  const cols = [{ label: 'Date', w: '60px' }, { label: 'Payment type and details', w: '30px' }, { label: '' }, { label: 'Paid out', r: 1, w: '70px' }, { label: 'Paid in', r: 1, w: '70px' }, { label: 'Balance', r: 1, w: '80px' }];
  const html = page('th:nth-child(2){white-space:nowrap}', `<h1>HSBC UK</h1><p>Your Statement &nbsp; 1 March to 31 March 2026<br>Sort Code 40-11-22 &nbsp; Account Number 71234567</p>
<table class="sum" style="width:50%"><tr><td>Opening Balance</td><td class="r">£${money(open)}</td></tr><tr><td>Payments In</td><td class="r">£${money(sum(t.filter(x => x.amt > 0)))}</td></tr><tr><td>Payments Out</td><td class="r">£${money(-sum(t.filter(x => x.amt < 0)))}</td></tr><tr><td>Closing Balance</td><td class="r">£${money(bal)}</td></tr></table>
<h2>Your Bank Account details</h2>${tbl(cols, [...rows, ...p1, ['', '', 'BALANCE CARRIED FORWARD', '', '', money(cf1)]])}
<div class="pb"></div><p>Your Statement &nbsp; 1 March to 31 March 2026</p>${tbl(cols, [['', '', 'BALANCE BROUGHT FORWARD', '', '', money(cf1)], ...p2r, ['31 Mar 26', '', 'BALANCE CARRIED FORWARD', '', '', money(bal)]])}`);
  add('S08-uk-hsbc-daily-cf', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S09 Monzo-style, DD/MM/YYYY, signed amount
{
  const t = gen(15, 2026, 6, { debits: ['Tfl Travel Charge', 'Deliveroo', 'Pot transfer: Holiday', 'Netflix', 'Lidl GB London', 'Gym Group'], credits: ['Faster payment from ACME LTD', 'Monzo Interest'], max: 90, start: 1, end: 30 });
  const open = 245.10; let bal = open; const rows = t.map(x => { bal = r2(bal + x.amt); return [`${x.date.slice(8)}/${x.date.slice(5, 7)}/${x.date.slice(0, 4)}`, esc(x.desc), (x.amt < 0 ? '-' : '') + money(x.amt), money(bal)]; });
  const html = page('', `<h1>Monzo Bank Limited</h1><p>Personal Account statement<br>01/06/2026 - 30/06/2026 &nbsp; Sort code: 04-00-04 &nbsp; Account number: 12345678</p>
<p>Balance on 01/06/2026: £${money(open)} &nbsp;&nbsp; Balance on 30/06/2026: £${money(bal)}</p>
${tbl([{ label: 'Date', w: '70px' }, { label: 'Description' }, { label: '(GBP) Amount', r: 1, w: '90px' }, { label: '(GBP) Balance', r: 1, w: '90px' }], rows)}`);
  add('S09-uk-monzo-ddmmyyyy', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S10 TD Canada-style: date column right of amounts, MONDD dates
{
  const t = gen(14, 2026, 4, { debits: ['TIM HORTONS #2341', 'PRE-AUTH PMT ROGERS', 'INTERAC E-TRF SENT', 'LOBLAWS 1023', 'MONTHLY ACCOUNT FEE', 'TFR-TO 5123456'], credits: ['PAYROLL DEP ACME INC', 'E-TRANSFER RECEIVED'], max: 200 });
  const open = 2210.00; let bal = open; const rows = [['BALANCE FORWARD', '', '', 'MAR31', money(open)]];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([esc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', MON[+x.date.slice(5, 7) - 1].toUpperCase() + x.date.slice(8), money(bal)]); }
  const html = page('', `<h1>TD Canada Trust</h1><p>STATEMENT OF ACCOUNT &nbsp; Account Type: TD ALL-INCLUSIVE BANKING PLAN<br>Statement period: March 31, 2026 to April 30, 2026 &nbsp; Branch No. 1234 Account No. 5123456</p>
${tbl([{ label: 'DESCRIPTION' }, { label: 'CHEQUE/DEBIT', r: 1, w: '85px' }, { label: 'DEPOSIT/CREDIT', r: 1, w: '85px' }, { label: 'DATE', w: '50px' }, { label: 'BALANCE', r: 1, w: '80px' }], rows)}
<p>Closing Balance ${money(bal)}</p>`);
  add('S10-ca-td-date-right', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S11 RBC-style: date once per day, balance at end of day
{
  const t = gen(18, 2026, 4, { debits: ['Contactless Interac purchase - 1234 METRO 512', 'Online Banking payment - 4321 HYDRO ONE', 'Monthly fee', 'e-Transfer sent J LEE', 'Interac purchase - 9981 SHOPPERS'], credits: ['Payroll Deposit ACME INC', 'e-Transfer received S PATEL'], max: 160, start: 1, end: 29 });
  const open = 4120.75; let bal = open; const rows = [['', 'Opening Balance', '', '', money(open)]];
  t.forEach((x, i) => { bal = r2(bal + x.amt); const first = i === 0 || t[i - 1].date !== x.date, last = i === t.length - 1 || t[i + 1].date !== x.date; rows.push([first ? `${+x.date.slice(8)} Apr` : '', esc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', last ? money(bal) : '']); });
  rows.push(['', 'Closing Balance', '', '', money(bal)]);
  const html = page('', `<h1>Royal Bank of Canada</h1><p>RBC Day to Day Banking<br>From March 31, 2026 to April 30, 2026 &nbsp; Your account number: 01234-5012345</p>
<h2>Details of your account activity</h2>${tbl([{ label: 'Date', w: '50px' }, { label: 'Description' }, { label: 'Withdrawals ($)', r: 1, w: '90px' }, { label: 'Deposits ($)', r: 1, w: '90px' }, { label: 'Balance ($)', r: 1, w: '80px' }], rows)}`);
  add('S11-ca-rbc-daily', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S12 CommBank-style AU: balance with CR suffix
{
  const t = gen(14, 2026, 3, { debits: ['Woolworths 1234 Sydney', 'Transfer to xx1234 CommBank app', 'Direct Debit 123456 Telstra', 'Opal Card Sydney', 'Account Fee'], credits: ['Salary ACME PTY LTD', 'Transfer from xx9876'], max: 220 });
  const open = 980.40; let bal = open; const rows = [['01 Mar', 'OPENING BALANCE', '', '', '$' + money(open) + ' CR']];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(8)} Mar`, esc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', '$' + money(bal) + (bal < 0 ? ' DR' : ' CR')]); }
  rows.push(['31 Mar', 'CLOSING BALANCE', '', '', '$' + money(bal) + ' CR']);
  const html = page('', `<h1>Commonwealth Bank</h1><p>Smart Access &nbsp; BSB 062-000 &nbsp; Account Number 1234 5678<br>Period 1 Mar 2026 - 31 Mar 2026</p>
${tbl([{ label: 'Date', w: '50px' }, { label: 'Transaction' }, { label: 'Debit', r: 1, w: '80px' }, { label: 'Credit', r: 1, w: '80px' }, { label: 'Balance', r: 1, w: '100px' }], rows)}`);
  add('S12-au-commbank-cr', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S13 NAB-style AU: goes overdrawn, Cr/Dr suffix, dd/mm/yy
{
  const t = [
    { date: '2026-03-02', desc: 'EFTPOS Coles 0456 Melbourne', amt: -84.15 }, { date: '2026-03-03', desc: 'Direct Debit AGL Energy', amt: -212.60 },
    { date: '2026-03-05', desc: 'Internet Transfer Rent', amt: -650.00 }, { date: '2026-03-09', desc: 'EFTPOS Bunnings 6612', amt: -45.90 },
    { date: '2026-03-12', desc: 'Salary ACME PTY LTD', amt: 2350.00 }, { date: '2026-03-16', desc: 'BPAY Optus Mobile', amt: -65.00 },
    { date: '2026-03-20', desc: 'Overdrawn Fee', amt: -10.00 }, { date: '2026-03-27', desc: 'EFTPOS Chemist Warehouse', amt: -27.35 },
  ];
  const open = 512.20; let bal = open; const rows = [['', 'Opening balance', '', '', money(open) + ' Cr']];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(8)}/${x.date.slice(5, 7)}/${x.date.slice(2, 4)}`, esc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', money(bal) + (bal < 0 ? ' Dr' : ' Cr')]); }
  const html = page('', `<h1>National Australia Bank</h1><p>NAB Classic Banking &nbsp; BSB 083-004 &nbsp; Account 12-345-6789<br>Statement starts 1 March 2026 &nbsp; Statement ends 31 March 2026</p>
<table class="sum" style="width:50%"><tr><td>Opening balance</td><td class="r">$${money(open)} Cr</td></tr><tr><td>Closing balance</td><td class="r">$${money(bal)} ${bal < 0 ? 'Dr' : 'Cr'}</td></tr></table>
${tbl([{ label: 'Date', w: '60px' }, { label: 'Particulars' }, { label: 'Debits', r: 1, w: '80px' }, { label: 'Credits', r: 1, w: '80px' }, { label: 'Balance', r: 1, w: '90px' }], rows)}`);
  add('S13-au-nab-overdrawn', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S14 HDFC-style India: narration wraps, ref col, value date, lakh amounts, summary at end
{
  const t = [
    { date: '2026-04-01', desc: ['UPI-SWIGGY-SWIGGY@ICICI-ICIC0DC0099-', '609112345678-PAYMENT FROM PHONE'], ref: '0000609112345678', amt: -412.00 },
    { date: '2026-04-02', desc: ['NEFT CR-HDFC0000001-ACME TECHNOLOGIES PVT', 'LTD-SALARY APR'], ref: 'HDFCN52026040212', amt: 125000.00 },
    { date: '2026-04-03', desc: ['ACH D- TP ACH BAJAJFINANCE-12345678'], ref: '0000012345678912', amt: -8250.00 },
    { date: '2026-04-05', desc: ['POS 416021XXXXXX1234 BIG BAZAAR POS DEBIT'], ref: '0000609512345678', amt: -3120.45 },
    { date: '2026-04-09', desc: ['UPI-RAHUL SHARMA-RAHUL@OKAXIS-UTIB0001234-', '609912345678-RENT'], ref: '0000609912345678', amt: -22000.00 },
    { date: '2026-04-15', desc: ['ATW-416021XXXXXX1234-S1ANMU12-MUMBAI'], ref: '0000001512345678', amt: -5000.00 },
    { date: '2026-04-21', desc: ['IMPS-610112345678-PRIYA-SBIN-XXXXXXX1234-', 'GIFT'], ref: '0000610112345678', amt: 1500.00 },
    { date: '2026-04-28', desc: ['CREDIT INTEREST CAPITALISED'], ref: '000000000000000', amt: 312.00 },
  ];
  const open = 48210.55; let bal = open; const rows = [];
  const d = x => `${x.date.slice(8)}/${x.date.slice(5, 7)}/${x.date.slice(2, 4)}`;
  for (const x of t) { bal = r2(bal + x.amt); rows.push([d(x), desc(x.desc), x.ref, d(x), x.amt < 0 ? money(x.amt, { indian: true }) : '', x.amt > 0 ? money(x.amt, { indian: true }) : '', money(bal, { indian: true })]); }
  const dr = t.filter(x => x.amt < 0), cr = t.filter(x => x.amt > 0);
  const html = page('td{font-size:8pt}', `<h1>HDFC BANK Ltd.</h1><p>Statement of account &nbsp; Account No : 50100123456789 &nbsp; A/C Open Date : 12/06/2019<br>Statement From : 01/04/2026 To : 30/04/2026</p>
${tbl([{ label: 'Date', w: '55px' }, { label: 'Narration' }, { label: 'Chq./Ref.No.', w: '110px' }, { label: 'Value Dt', w: '55px' }, { label: 'Withdrawal Amt.', r: 1, w: '75px' }, { label: 'Deposit Amt.', r: 1, w: '75px' }, { label: 'Closing Balance', r: 1, w: '80px' }], rows)}
<h2>STATEMENT SUMMARY :-</h2><table class="sum"><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr><tr><td>${money(open, { indian: true })}</td><td>${dr.length}</td><td>${cr.length}</td><td>${money(-sum(dr), { indian: true })}</td><td>${money(sum(cr), { indian: true })}</td><td>${money(bal, { indian: true })}</td></tr></table>`);
  add('S14-in-hdfc-wrapped', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S15 ICICI-style India: "(INR )" headers, S No. column
{
  const t = [
    { date: '2026-05-02', desc: 'UPI/612212345678/Zomato Ltd/zomato@hdfc', amt: -654.00 }, { date: '2026-05-03', desc: 'NEFT-ACME SOLUTIONS PVT LTD-SALARY', amt: 98000.00 },
    { date: '2026-05-06', desc: 'BIL/ONL/000123456/TATA POWER/MUM', amt: -2310.00 }, { date: '2026-05-10', desc: 'ATM/CASH WDL/MUMBAI ANDHERI', amt: -10000.00 },
    { date: '2026-05-18', desc: 'UPI/613812345678/Amit Verma/amit@ybl', amt: 750.00 }, { date: '2026-05-25', desc: 'ACH/HDFC LIFE INSURANCE/987654', amt: -4500.00 },
  ];
  const open = 21500.00; let bal = open; const d = x => `${x.date.slice(8)}/${x.date.slice(5, 7)}/${x.date.slice(0, 4)}`;
  const rows = t.map((x, i) => { bal = r2(bal + x.amt); return [String(i + 1), d(x), d(x), '-', esc(x.desc), x.amt < 0 ? money(x.amt, { indian: true }) : '0.00', x.amt > 0 ? money(x.amt, { indian: true }) : '0.00', money(bal, { indian: true })]; });
  const html = page('td{font-size:8pt}', `<h1>ICICI Bank Limited</h1><p>Detailed Statement &nbsp; Account Number 000101234567 &nbsp; Transaction Date from 01/05/2026 to 31/05/2026</p><p>Opening Balance: ${money(open, { indian: true })}</p>
${tbl([{ label: 'S No.', w: '30px' }, { label: 'Value Date', w: '60px' }, { label: 'Transaction Date', w: '60px' }, { label: 'Cheque Number', w: '50px' }, { label: 'Transaction Remarks' }, { label: 'Withdrawal Amount (INR )', r: 1, w: '75px' }, { label: 'Deposit Amount (INR )', r: 1, w: '75px' }, { label: 'Balance (INR )', r: 1, w: '80px' }], rows)}`);
  add('S15-in-icici-inr-headers', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S16 SBI-style India: Txn Date / Value Date / Ref No./Cheque No.
{
  const t = [
    { date: '2026-04-01', desc: 'BY TRANSFER-NEFT*HDFC0000123*N091261234*ACME', amt: 54000.00 }, { date: '2026-04-04', desc: 'TO TRANSFER-UPI/DR/609412345678/BigBasket', amt: -1840.25 },
    { date: '2026-04-07', desc: 'ATM WDL-ATM CASH 1234 SBI CONNAUGHT PLACE', amt: -6000.00 }, { date: '2026-04-12', desc: 'DEBIT-ACHDr NACH00000012345 LIC OF INDIA', amt: -3245.00 },
    { date: '2026-04-19', desc: 'TO TRANSFER-INB IMPS612012345678/Neha', amt: -2500.00 }, { date: '2026-04-30', desc: 'CREDIT INTEREST', amt: 210.00 },
  ];
  const open = 12000.00; let bal = open; const d = x => `${+x.date.slice(8)} ${MON[+x.date.slice(5, 7) - 1]} ${x.date.slice(0, 4)}`;
  const rows = t.map(x => { bal = r2(bal + x.amt); return [d(x), d(x), esc(x.desc), 'TRANSFER FROM 1234567', x.amt < 0 ? money(x.amt, { indian: true }) : '', x.amt > 0 ? money(x.amt, { indian: true }) : '', money(bal, { indian: true })]; });
  const html = page('td{font-size:8pt}', `<h1>State Bank of India</h1><p>Account Statement from 1 Apr 2026 to 30 Apr 2026<br>Account Number 00000012345678901 &nbsp; IFS Code SBIN0001234</p><p>Balance as on 1 Apr 2026 : ${money(open, { indian: true })}</p>
${tbl([{ label: 'Txn Date', w: '60px' }, { label: 'Value Date', w: '60px' }, { label: 'Description' }, { label: 'Ref No./Cheque No.', w: '90px' }, { label: 'Debit', r: 1, w: '75px' }, { label: 'Credit', r: 1, w: '75px' }, { label: 'Balance', r: 1, w: '80px' }], rows)}<p>Balance as on 30 Apr 2026 : ${money(bal, { indian: true })}</p>`);
  add('S16-in-sbi-ref-col', html, { rows: t, opening: open, closing: bal });
}

// ---------------------------------------------------------------- S17 Citi-style card: Sale Date / Post Date
{
  const pay = [{ date: '2026-04-03', desc: 'ONLINE PAYMENT, THANK YOU', amt: 350.00 }];
  const pur = [{ date: '2026-03-12', desc: 'COSTCO WHSE #0101 NEW YORK NY', amt: -142.80 }, { date: '2026-03-20', desc: 'MTA*NYCT PAYGO NEW YORK NY', amt: -2.90 }, { date: '2026-03-28', desc: 'DUANE READE #14102 NEW YORK NY', amt: -18.65 }, { date: '2026-04-05', desc: 'SEAMLESS*JOES PIZZA 800-987-9530 NY', amt: -31.40 }];
  const prev = 612.50; const nb = r2(prev - 350 + 195.75);
  const d = x => `${x.date.slice(5, 7)}/${x.date.slice(8)}`;
  const cols = [{ label: 'Sale Date', w: '55px' }, { label: 'Post Date', w: '55px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '80px' }];
  const html = page('', `<h1>Citi Double Cash Card</h1><p>Billing Period: 03/11/26-04/09/26<br>Account number ending in: 5512</p>
<table class="sum" style="width:50%"><tr><td>Previous balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments</td><td class="r">-$350.00</td></tr><tr><td>Credits</td><td class="r">-$0.00</td></tr><tr><td>Purchases</td><td class="r">+$195.75</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>Interest</td><td class="r">+$0.00</td></tr><tr><td class="b">New balance</td><td class="r b">$${money(nb)}</td></tr></table>
<p>Minimum payment due: $25.00 &nbsp; Payment due date: 05/06/26 &nbsp; Credit Limit: $5,000</p>
<h2>Payments, Credits and Adjustments</h2>${tbl(cols, pay.map(x => [d(x), d(x), esc(x.desc), '-$' + money(x.amt)]))}
<h2>Standard Purchases</h2>${tbl(cols, pur.map(x => [d(x), d(x), esc(x.desc), '$' + money(x.amt)]))}
<h2>Fees Charged</h2><p>TOTAL FEES FOR THIS PERIOD $0.00</p><h2>Interest Charged</h2><p>TOTAL INTEREST FOR THIS PERIOD $0.00</p>`);
  add('S17-us-citi-sale-date', html, { card: true, rows: [...pay, ...pur], opening: prev, closing: nb });
}

// ---------------------------------------------------------------- S18 US credit union, newest first, Type column with Debit/Credit words
{
  const t = gen(12, 2026, 7, { debits: ['POS PURCHASE KROGER #412', 'ACH DEBIT GEICO AUTO', 'SHARE DRAFT #2231', 'POS PURCHASE SHELL OIL', 'ACH DEBIT VERIZON WIRELESS'], credits: ['ACH CREDIT EMPLOYER PAYROLL', 'DIVIDEND'], max: 250, start: 1, end: 30 });
  const open = 905.00; let bal = open; const rows = [];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(5, 7)}/${x.date.slice(8)}/${x.date.slice(0, 4)}`, esc(x.desc), x.amt < 0 ? 'Debit' : 'Credit', money(x.amt), money(bal)]); }
  rows.reverse();
  const html = page('', `<h1>Lakeside Federal Credit Union</h1><p>Statement Period 07/01/2026 through 07/31/2026<br>Member 0099812</p>
<p>Beginning Balance $${money(open)} &nbsp;&nbsp; Ending Balance $${money(bal)}</p>
${tbl([{ label: 'Date', w: '70px' }, { label: 'Description' }, { label: 'Type', w: '50px' }, { label: 'Amount', r: 1, w: '80px' }, { label: 'Balance', r: 1, w: '80px' }], rows)}`);
  add('S18-us-cu-newest-type-col', html, { rows: [...t].reverse(), opening: open, closing: bal });
}

// ---------------------------------------------------------------- S19 Lloyds-style UK: Type column, Money In before Money Out, (£) headers
{
  const t = gen(14, 2026, 5, { debits: [['DEB', 'TESCO STORES 2041'], ['DD', 'EE LIMITED'], ['SO', 'J SMITH RENT'], ['FPO', 'A PATEL'], ['CPT', 'LNK HIGH ST ATM']], credits: [['FPI', 'ACME LTD PAYROLL'], ['BGC', 'HMRC CHILD BENEFIT']], max: 140, start: 1, end: 30 });
  const open = 640.00; let bal = open; const rows = [];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(8)} May 26`, esc(x.desc[1]), x.desc[0], x.amt > 0 ? money(x.amt) : '', x.amt < 0 ? money(x.amt) : '', money(bal)]); }
  const html = page('', `<h1>Lloyds Bank</h1><p>Classic Account &nbsp; Sort Code 30-94-12 &nbsp; Account Number 12345678<br>01 May 2026 to 31 May 2026</p>
<p>Balance on 01 May 2026 £${money(open)} &nbsp; Money In £${money(sum(t.filter(x => x.amt > 0)))} &nbsp; Money Out £${money(-sum(t.filter(x => x.amt < 0)))} &nbsp; Balance on 31 May 2026 £${money(bal)}</p>
${tbl([{ label: 'Date', w: '65px' }, { label: 'Description' }, { label: 'Type', w: '40px' }, { label: 'Money In (£)', r: 1, w: '80px' }, { label: 'Money Out (£)', r: 1, w: '80px' }, { label: 'Balance (£)', r: 1, w: '80px' }], rows)}`);
  add('S19-uk-lloyds-type-in-before-out', html, { rows: t.map(x => ({ ...x, desc: x.desc[1] })), opening: open, closing: bal });
}
// ---------------------------------------------------------------- S20 Scotiabank-style CA: "Amounts withdrawn ($)", no year, period with month names
{
  const t = gen(12, 2026, 4, { debits: ['POS Purchase SOBEYS #412', 'Bill payment BELL CANADA', 'Service charge', 'MB-Transfer to 12345 00412', 'Insurance MANULIFE'], credits: ['Deposit PAYROLL ACME', 'MB-Transfer from 98765'], max: 200 });
  const open = 1503.20; let bal = open; const rows = [['Apr 1', 'Opening Balance', '', '', money(open)]];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${MON[3]} ${+x.date.slice(8)}`, esc(x.desc), x.amt < 0 ? money(x.amt) : '', x.amt > 0 ? money(x.amt) : '', money(bal)]); }
  rows.push(['Apr 30', 'Closing Balance', '', '', money(bal)]);
  const html = page('', `<h1>Scotiabank</h1><p>Basic Bank Account &nbsp; Transit 12345 &nbsp; Account 0012345<br>Statement Period Apr 1, 2026 to Apr 30, 2026</p>
${tbl([{ label: 'Date', w: '50px' }, { label: 'Transactions' }, { label: 'Amounts withdrawn ($)', r: 1, w: '95px' }, { label: 'Amounts deposited ($)', r: 1, w: '95px' }, { label: 'Balance ($)', r: 1, w: '80px' }], rows)}`);
  add('S20-ca-scotia-apr-period', html, { rows: t, opening: open, closing: bal });
}
// ---------------------------------------------------------------- S21 Navy Federal-style US: trailing minus, Amount($) Balance($)
{
  const t = gen(12, 2026, 8, { debits: ['POS Debit- Debit Card 1234 08-02-26 Publix #1123', 'ACH Debit Geico Auto Pay', 'Transfer To Shares', 'POS Debit- Debit Card 1234 Exxonmobil 4412'], credits: ['Deposit - ACH Paid From DFAS-Cleveland Army Act Pay', 'Dividend'], max: 180, start: 1, end: 30 });
  const open = 1208.11; let bal = open; const rows = [['08-01', 'Beginning Balance', '', money(open)]];
  for (const x of t) { bal = r2(bal + x.amt); rows.push([`${x.date.slice(5, 7)}-${x.date.slice(8)}`, esc(x.desc), money(x.amt) + (x.amt < 0 ? '-' : ''), money(bal)]); }
  rows.push(['08-31', 'Ending Balance', '', money(bal)]);
  const html = page('', `<h1>Navy Federal Credit Union</h1><p>Statement of Account &nbsp; Statement Period 08/01/26 - 08/31/26<br>Access No. 1234567</p>
<h2>Everyday Checking - 7012345678</h2>${tbl([{ label: 'Date', w: '50px' }, { label: 'Transaction Detail' }, { label: 'Amount($)', r: 1, w: '90px' }, { label: 'Balance($)', r: 1, w: '90px' }], rows)}`);
  add('S21-us-nfcu-trailing-minus', html, { rows: t, opening: open, closing: bal });
}
// ---------------------------------------------------------------- S22 US checking without balance column, overdraft line of credit summary ("Credit limit", "Available credit")
{
  const t = gen(10, 2026, 6, { debits: US_DEB, credits: US_CRED, start: 1, end: 30 });
  const open = 845.00; const close = r2(open + sum(t));
  const rows = t.map(x => [`${x.date.slice(5, 7)}/${x.date.slice(8)}`, desc(x.desc), x.amt > 0 ? money(x.amt) : '', x.amt < 0 ? money(x.amt) : '']);
  const html = page('', `<h1>First Community Bank</h1><p>Statement Period 06/01/2026 through 06/30/2026<br>Essential Checking &nbsp; Account ending 4471</p>
<table class="sum" style="width:55%"><tr><td>Beginning Balance</td><td class="r">$${money(open)}</td></tr><tr><td>Ending Balance</td><td class="r">$${money(close)}</td></tr></table>
<h2>Overdraft Line of Credit</h2><table class="sum" style="width:55%"><tr><td>Credit Limit</td><td class="r">$1,000.00</td></tr><tr><td>Available Credit</td><td class="r">$1,000.00</td></tr></table>
<h2>Account Activity</h2>${tbl([{ label: 'Date', w: '50px' }, { label: 'Description' }, { label: 'Credits', r: 1, w: '90px' }, { label: 'Debits', r: 1, w: '90px' }], rows)}`);
  add('S22-us-checking-odloc-no-balance', html, { rows: t, opening: open, closing: close });
}
// ---------------------------------------------------------------- S23 Discover-style card crossing New Year, month-name period
{
  const rows = [
    { date: '2026-12-16', desc: 'INTERNET PAYMENT - THANK YOU', amt: 800.00 }, { date: '2026-12-18', desc: 'KROGER #423 DALLAS TX', amt: -88.12 },
    { date: '2026-12-22', desc: 'BEST BUY 00012345 PLANO TX', amt: -649.99 }, { date: '2026-12-29', desc: 'AMAZON MKTPL*ZX12 AMZN.COM/BILLWA', amt: -42.18 },
    { date: '2027-01-03', desc: 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', amt: 25.00 }, { date: '2027-01-08', desc: 'H-E-B #589 AUSTIN TX', amt: -133.47 },
  ];
  const prev = 1210.00; const nb = r2(prev - sum(rows));
  const d = x => `${MON[+x.date.slice(5, 7) - 1]} ${+x.date.slice(8)}`;
  const html = page('', `<h1>Discover it Card</h1><p>Account ending in 6011<br>Open Date: Dec 15, 2026 - Close Date: Jan 14, 2027</p>
<table class="sum" style="width:50%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments and Credits</td><td class="r">-$825.00</td></tr><tr><td>Purchases</td><td class="r">+$${money(88.12 + 649.99 + 42.18 + 133.47)}</td></tr><tr><td class="b">New Balance</td><td class="r b">$${money(nb)}</td></tr></table>
<p>Minimum Payment Due $35.00 &nbsp; Payment Due Date February 8, 2027</p>
<h2>Transactions</h2>${tbl([{ label: 'Trans. date', w: '60px' }, { label: 'Post date', w: '60px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '80px' }], rows.map(x => [d(x), d(x), esc(x.desc), (x.amt > 0 ? '-$' : '$') + money(x.amt)]))}`);
  add('S23-us-discover-newyear', html, { card: true, rows, opening: prev, closing: nb });
}
// ---------------------------------------------------------------- S24 Barclaycard-style UK card: CR-marked payments, statement date in April
{
  const rows = [
    { date: '2026-03-20', desc: 'PAYMENT, THANK YOU', amt: 400.00 }, { date: '2026-03-22', desc: 'SAINSBURYS SACAT 0123 LONDON', amt: -54.30 },
    { date: '2026-03-30', desc: 'TRAINLINE.COM LONDON', amt: -86.40 }, { date: '2026-04-03', desc: 'ASOS.COM REFUND', amt: 22.00 },
    { date: '2026-04-09', desc: 'JOHN LEWIS 0441 OXFORD ST', amt: -129.00 },
  ];
  const prev = 512.75; const nb = r2(prev - sum(rows));
  const d = x => `${+x.date.slice(8)} ${MON[+x.date.slice(5, 7) - 1]}`;
  const html = page('', `<h1>Barclaycard</h1><p>Statement date 14 Apr 2026 &nbsp; Account number ending 4402</p>
<table class="sum" style="width:50%"><tr><td>Previous balance</td><td class="r">£${money(prev)}</td></tr><tr><td>New balance</td><td class="r">£${money(nb)}</td></tr><tr><td>Credit limit</td><td class="r">£3,000.00</td></tr><tr><td>Minimum payment</td><td class="r">£25.00</td></tr></table>
<h2>Your transactions</h2>${tbl([{ label: 'Date', w: '55px' }, { label: 'Description' }, { label: 'Amount', r: 1, w: '90px' }], rows.map(x => [d(x), esc(x.desc), '£' + money(x.amt) + (x.amt > 0 ? ' CR' : '')]))}`);
  add('S24-uk-barclaycard-cr', html, { card: true, rows, opening: prev, closing: nb });
}

const only = process.argv[2];
for (const s of specs) {
  if (only && !s.name.includes(only)) continue;
  const h = dir + s.name + '.html', p = dir + s.name + '.pdf';
  fs.writeFileSync(h, s.html);
  fs.writeFileSync(dir + s.name + '.json', JSON.stringify({ ...s.exp, rows: s.exp.rows.map(r => ({ date: r.date, desc: Array.isArray(r.desc) ? r.desc.join(' ') : r.desc, amt: r.amt })) }, null, 1));
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  console.log('wrote', s.name);
}
