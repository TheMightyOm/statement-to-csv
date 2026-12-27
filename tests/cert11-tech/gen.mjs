// cert11 probe generator: synthetic statements (HTML) + expected rows (JSON). Run: node gen.mjs
import fs from 'fs';
const OUT = new URL('./cases/', import.meta.url).pathname;
const CSS = `body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#111;margin:32px}
h1{font-size:14pt;margin:0 0 4px} h2{font-size:10pt;margin:14px 0 4px} .m{color:#555;font-size:8pt}
table{border-collapse:collapse;width:100%;margin-top:6px} th{text-align:left;border-bottom:1px solid #444;padding:3px 5px;font-size:8pt;vertical-align:bottom}
td{padding:3px 5px;vertical-align:top} .n{text-align:right;white-space:nowrap} .sum{width:55%} .pb{page-break-before:always}`;
const r2 = v => Math.round(v * 100) / 100;
function money(v, { lakh = false, cur = '', neg = 'minus', blankZero = false } = {}) {
  if (v == null) return '';
  const a = Math.abs(v).toFixed(2); let [i, d] = a.split('.');
  if (lakh && i.length > 3) { const last = i.slice(-3); let rest = i.slice(0, -3); rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ','); i = rest + ',' + last; }
  else i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const s = cur + i + '.' + d;
  if (v >= 0) return s;
  return neg === 'minus' ? '-' + s : neg === 'trail' ? s + '-' : neg === 'paren' ? '(' + s + ')' : neg === 'curminus' ? '-' + s : s;
}
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const p2 = n => String(n).padStart(2, '0');
const D = iso => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
const fmt = {
  mmdd: i => { const { m, d } = D(i); return `${p2(m)}/${p2(d)}`; },
  md: i => { const { m, d } = D(i); return `${m}/${d}`; },
  mmddyy: i => { const { y, m, d } = D(i); return `${p2(m)}/${p2(d)}/${String(y).slice(2)}`; },
  ddmmyy: i => { const { y, m, d } = D(i); return `${p2(d)}/${p2(m)}/${String(y).slice(2)}`; },
  ddmmyyyy: i => { const { y, m, d } = D(i); return `${p2(d)}/${p2(m)}/${y}`; },
  dMon: i => { const { m, d } = D(i); return `${d} ${MON[m - 1]}`; },
  ddMon: i => { const { m, d } = D(i); return `${p2(d)} ${MON[m - 1]}`; },
  ddMonyy: i => { const { y, m, d } = D(i); return `${p2(d)} ${MON[m - 1]} ${String(y).slice(2)}`; },
  dMonyyyy: i => { const { y, m, d } = D(i); return `${d} ${MON[m - 1]} ${y}`; },
  MONdd: i => { const { m, d } = D(i); return `${MON[m - 1].toUpperCase()}${p2(d)}`; },
  MON_dd: i => { const { m, d } = D(i); return `${MON[m - 1].toUpperCase()} ${p2(d)}`; },
};
const page = (body) => `<!doctype html><html><head><meta charset='utf-8'><style>${CSS}</style></head><body>${body}</body></html>`;
function table(heads, rows) {
  const th = heads.map(h => `<th class='${h.n ? 'n' : ''}' ${h.w ? `style='width:${h.w}'` : ''}>${h.t}</th>`).join('');
  const tr = rows.map(r => '<tr>' + r.map((c, i) => `<td class='${heads[i] && heads[i].n ? 'n' : ''}'>${c ?? ''}</td>`).join('') + '</tr>').join('');
  return `<table><tr>${th}</tr>${tr}</table>`;
}
const cases = [];
function add(id, kind, html, rows, note = '') { cases.push({ id, kind, note }); fs.writeFileSync(OUT + id + '.html', page(html)); fs.writeFileSync(OUT + id + '.json', JSON.stringify({ id, kind, note, rows: rows.map(t => ({ date: t.d, amount: r2(t.a), desc: t.desc.replace(/<br>/g, ' ') })) }, null, 1)); }
// running balances
function withBal(open, txns) { let b = open; return txns.map(t => { b = r2(b + t.a); return { ...t, bal: b }; }); }
const sum = txns => r2(txns.reduce((a, t) => a + t.a, 0));
// end-of-day only balances
const lastOfDay = (rows, i) => i === rows.length - 1 || rows[i + 1].d !== rows[i].d;
const DISC = `<div class='m'>SYNTHETIC TEST STATEMENT - NOT A REAL BANK - generated test data</div>`;

// ---------------- B01 US Chase-style checking: single signed amount + balance, card-purchase descriptions containing dates
{
  const open = 2841.17;
  const t = [
    { d: '2026-11-02', desc: 'Card Purchase 10/31 Starbucks Store 10245 Seattle WA Card 4821', a: -6.45 },
    { d: '2026-11-02', desc: 'Card Purchase With Pin 11/01 Safeway #1523 Seattle WA Card 4821', a: -84.12 },
    { d: '2026-11-03', desc: 'Acme Corp Payroll PPD ID: 9111111101', a: 2350.00 },
    { d: '2026-11-05', desc: 'Zelle Payment To Jordan Lee Jpm99a1b2c3', a: -120.00 },
    { d: '2026-11-09', desc: 'Puget Sound Energy Online Pmt 7731 Web ID: 1910016450', a: -142.37 },
    { d: '2026-11-12', desc: 'ATM Withdrawal 11/12 1201 3rd Ave Seattle WA Card 4821', a: -200.00 },
    { d: '2026-11-16', desc: 'Card Purchase 11/14 Amazon Mktpl*Zz12Ab3 Amzn.Com/Bill WA Card 4821', a: -37.99 },
    { d: '2026-11-17', desc: 'Acme Corp Payroll PPD ID: 9111111101', a: 2350.00 },
    { d: '2026-11-20', desc: 'Wells Fargo Card Ccpymt PPD ID: 9000016431', a: -1450.00 },
    { d: '2026-11-24', desc: 'Card Purchase 11/22 Costco Whse #0001 Seattle WA Card 4821', a: -213.58 },
    { d: '2026-11-27', desc: 'Monthly Service Fee', a: -12.00 },
    { d: '2026-11-30', desc: 'Interest Payment', a: 0.41 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Chase-style Bank</h1>${DISC}<div>November 1, 2026 through November 30, 2026</div><div>Account Number: 000000123456789</div>
<h2>CHECKING SUMMARY</h2><table class='sum'><tr><td>Beginning Balance</td><td class='n'>$${money(open)}</td></tr><tr><td>Deposits and Additions</td><td class='n'>${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Electronic Withdrawals</td><td class='n'>${money(sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Ending Balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>TRANSACTION DETAIL</h2>` + table([{ t: 'DATE' }, { t: 'DESCRIPTION', w: '60%' }, { t: 'AMOUNT', n: 1 }, { t: 'BALANCE', n: 1 }],
    [['', 'Beginning Balance', '', '$' + money(open)], ...b.map(x => [fmt.mmdd(x.d), x.desc, money(x.a), money(x.bal)]), ['', 'Ending Balance', '', '$' + money(close)]]);
  add('B01-us-chase-checking', 'bank', html, t);
}
// ---------------- B02 US BofA-style sections, withdrawals printed negative, no balance column, checks section
{
  const open = 5123.40;
  const dep = [{ d: '2026-10-03', desc: 'GUSTO DES:PAYROLL ID:7HS71 INDN:SAM RIVERA CO ID:9138864001 PPD', a: 3120.55 }, { d: '2026-10-17', desc: 'GUSTO DES:PAYROLL ID:7HS72 INDN:SAM RIVERA CO ID:9138864001 PPD', a: 3120.55 }, { d: '2026-10-21', desc: 'Online Banking transfer from SAV 4410 Confirmation# 2281734', a: 500.00 }];
  const wd = [{ d: '2026-10-02', desc: 'CHECKCARD 1001 TRADER JOE S #552 AUSTIN TX 24431066274', a: -64.18 }, { d: '2026-10-06', desc: 'AUSTIN ENERGY DES:UTIL PYMT ID:33412 INDN:SAM RIVERA CO ID:1746000164 WEB', a: -118.40 }, { d: '2026-10-14', desc: 'Zelle payment to MARIA LOPEZ Conf# a1b2c3d4e', a: -75.00 }, { d: '2026-10-28', desc: 'BKOFAMERICA ATM 10/28 #000004421 WITHDRWL CONGRESS AVE AUSTIN TX', a: -300.00 }];
  const chk = [{ d: '2026-10-09', desc: 'Check 1042', a: -1850.00 }, { d: '2026-10-23', desc: 'Check 1043', a: -95.25 }];
  const fee = [{ d: '2026-10-31', desc: 'Monthly Maintenance Fee', a: -12.00 }];
  const all = [...dep, ...wd, ...chk, ...fee];
  const close = r2(open + sum(all));
  const sec = (title, list, total, totalLabel) => `<h2>${title}</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '70%' }, { t: 'Amount', n: 1 }], [...list.map(x => [fmt.mmddyy(x.d), x.desc, money(x.a)]), ['', `<b>${totalLabel}</b>`, `<b>${money(total, { cur: '$' }).replace('$-', '-$')}</b>`]]);
  const html = `<h1>Sample Bank of America-style</h1>${DISC}<div>Your Adv Plus Banking for October 1, 2026 to October 31, 2026</div><div>Account number: 0000 1111 2222</div>
<h2>Account summary</h2><table class='sum'><tr><td>Beginning balance on October 1, 2026</td><td class='n'>$${money(open)}</td></tr><tr><td>Deposits and other additions</td><td class='n'>${money(sum(dep))}</td></tr><tr><td>Withdrawals and other subtractions</td><td class='n'>${money(sum(wd))}</td></tr><tr><td>Checks</td><td class='n'>${money(sum(chk))}</td></tr><tr><td>Service fees</td><td class='n'>${money(sum(fee))}</td></tr><tr><td>Ending balance on October 31, 2026</td><td class='n'>$${money(close)}</td></tr></table>`
    + sec('Deposits and other additions', dep, sum(dep), 'Total deposits and other additions') + sec('Withdrawals and other subtractions', wd, sum(wd), 'Total withdrawals and other subtractions')
    + `<h2>Checks</h2>` + table([{ t: 'Date' }, { t: 'Check #' }, { t: 'Amount', n: 1 }], [...chk.map(x => [fmt.mmddyy(x.d), x.desc.replace('Check ', ''), money(x.a)]), ['', '<b>Total checks</b>', '<b>' + money(sum(chk)) + '</b>']])
    + sec('Service fees', fee, sum(fee), 'Total service fees');
  add('B02-us-bofa-sections-checks', 'bank', html, all.sort((a, b) => 0), 'checks table has no description column');
}
// ---------------- B03 US Wells-style: check number col, deposits/withdrawals, ending daily balance only, m/d dates
{
  const open = 1980.62;
  const t = [
    { d: '2026-09-01', desc: 'Purchase authorized on 08/30 Heb #602 San Antonio TX S386243 Card 9901', a: -58.20 },
    { d: '2026-09-01', desc: 'Recurring Payment authorized on 08/31 Netflix.Com Los Gatos CA Card 9901', a: -15.49 },
    { d: '2026-09-02', desc: 'City of San Antonio Payroll 090226 xxxxx4410', a: 1904.33 },
    { d: '2026-09-08', chk: '2214', desc: 'Check', a: -650.00 },
    { d: '2026-09-08', desc: 'Cps Energy Bill Pay 090826 Sam Rivera', a: -134.77 },
    { d: '2026-09-15', desc: 'Mobile Deposit : Ref Number :112150033512', a: 240.00 },
    { d: '2026-09-16', desc: 'City of San Antonio Payroll 091626 xxxxx4410', a: 1904.33 },
    { d: '2026-09-22', chk: '2215', desc: 'Check', a: -82.50 },
    { d: '2026-09-22', desc: 'Purchase authorized on 09/20 Shell Oil 5744 San Antonio TX Card 9901', a: -41.08 },
    { d: '2026-09-22', desc: 'Online Transfer to Rivera S Way2Save xxxxxx2271 Ref #Ib0Kd2', a: -300.00 },
    { d: '2026-09-30', desc: 'Monthly Service Fee', a: -10.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Wells Fargo-style</h1>${DISC}<div>Everyday Checking</div><div>September 30, 2026 &nbsp; Page 1 of 2</div>
<h2>Activity summary</h2><table class='sum'><tr><td>Beginning balance on 9/1</td><td class='n'>$${money(open)}</td></tr><tr><td>Deposits/Additions</td><td class='n'>${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Withdrawals/Subtractions</td><td class='n'>- ${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Ending balance on 9/30</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Transaction history</h2>` + table([{ t: 'Date' }, { t: 'Check<br>Number' }, { t: 'Description', w: '48%' }, { t: 'Deposits/<br>Credits', n: 1 }, { t: 'Withdrawals/<br>Debits', n: 1 }, { t: 'Ending daily<br>balance', n: 1 }],
    [...b.map((x, i) => [fmt.md(x.d), x.chk || '', x.desc, x.a > 0 ? money(x.a) : '', x.a < 0 ? money(-x.a) : '', lastOfDay(b, i) ? money(x.bal) : '']), ['', '', '<b>Ending balance on 9/30</b>', '', '', '<b>' + money(close) + '</b>'], ['', '', '<b>Totals</b>', '<b>$' + money(sum(t.filter(x => x.a > 0))) + '</b>', '<b>$' + money(-sum(t.filter(x => x.a < 0))) + '</b>', '']]);
  add('B03-us-wells-daily-checkno', 'bank', html, t.map(x => x.chk ? { ...x, desc: 'Check ' + x.chk } : x));
}
// ---------------- B04 UK Barclays-style: money out / money in / balance, "Start balance", wrapped descriptions
{
  const open = 1245.30;
  const t = [
    { d: '2026-10-01', desc: 'Direct Debit to Thames Water<br>Ref: 0012345678', a: -38.50 },
    { d: '2026-10-01', desc: 'Card Payment to Tesco Stores 3051<br>On 29 Sep', a: -52.17 },
    { d: '2026-10-03', desc: 'Received From Acme Ltd<br>Ref: Salary Sep', a: 2480.00 },
    { d: '2026-10-06', desc: 'Standing Order to J Smith<br>Ref: Rent', a: -950.00 },
    { d: '2026-10-09', desc: 'Card Payment to Tfl Travel Ch<br>On 08 Oct', a: -7.40 },
    { d: '2026-10-14', desc: 'Bill Payment to Barclaycard<br>Ref: 4929********1234', a: -300.00 },
    { d: '2026-10-20', desc: 'Cash Machine Withdrawal<br>Barclays Oxford St On 19 Oct', a: -60.00 },
    { d: '2026-10-27', desc: 'Direct Debit to Council Tax<br>Ref: 99887766', a: -142.00 },
    { d: '2026-10-31', desc: 'Interest Paid Gross', a: 0.86 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Barclays-style</h1>${DISC}<div>Barclays Bank UK PLC style &nbsp; Current Account</div><div>1 Oct - 31 Oct 2026</div><div>Sort Code 20-00-00 Account No 12345678</div>
<h2>Your balance</h2><table class='sum'><tr><td>Start balance</td><td class='n'>£${money(open)}</td></tr><tr><td>Money in</td><td class='n'>£${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Money out</td><td class='n'>£${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>End balance</td><td class='n'>£${money(close)}</td></tr></table>
<h2>Your transactions</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '50%' }, { t: 'Money out £', n: 1 }, { t: 'Money in £', n: 1 }, { t: 'Balance £', n: 1 }],
    [[fmt.dMon('2026-10-01'), 'Start balance', '', '', money(open)], ...b.map((x, i) => [i && b[i - 1].d === x.d ? '' : fmt.dMon(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', money(x.bal)])]);
  add('B04-uk-barclays-out-in', 'bank', html, t);
}
// ---------------- B05 UK HSBC-style: date once per day, end-of-day balance, D overdrawn suffix, type codes
{
  const open = 412.10;
  const t = [
    { d: '2026-08-03', desc: 'DD EE LIMITED', a: -35.00 },
    { d: '2026-08-03', desc: 'VIS SAINSBURYS S/MKTS<br>LONDON', a: -46.92 },
    { d: '2026-08-03', desc: ')))  COSTA COFFEE', a: -3.85 },
    { d: '2026-08-05', desc: 'BP BRITISH GAS', a: -88.00 },
    { d: '2026-08-05', desc: 'SO LANDLORD RENT', a: -650.00 },
    { d: '2026-08-12', desc: 'ATM CASH HSBC AUG12', a: -40.00 },
    { d: '2026-08-15', desc: 'CR ACME LTD SALARY', a: 2210.45 },
    { d: '2026-08-15', desc: 'VIS AMAZON.CO.UK*1A2B3<br>AMAZON.CO.UK', a: -24.99 },
    { d: '2026-08-28', desc: 'DR OVERDRAFT INTEREST', a: -1.84 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const bal = v => money(Math.abs(v)) + (v < 0 ? ' D' : '');
  const html = `<h1>Sample HSBC-style</h1>${DISC}<div>HSBC UK style Bank Account</div><div>1 August to 31 August 2026</div><div>Sortcode 40-00-00 Account Number 11223344</div>
<h2>Your Bank Account details</h2><table class='sum'><tr><td>Opening Balance</td><td class='n'>${money(open)}</td></tr><tr><td>Payments In</td><td class='n'>${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Payments Out</td><td class='n'>${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Closing Balance</td><td class='n'>${money(close)}</td></tr></table>
<h2>Your Bank Account details</h2>` + table([{ t: 'Date' }, { t: 'Payment type and details', w: '45%' }, { t: 'Paid out', n: 1 }, { t: 'Paid in', n: 1 }, { t: 'Balance', n: 1 }],
    [['01 Aug 26', 'BALANCE BROUGHT FORWARD', '', '', bal(open)], ...b.map((x, i) => [i && b[i - 1].d === x.d ? '' : fmt.ddMonyy(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', lastOfDay(b, i) ? bal(x.bal) : '']), ['31 Aug 26', 'BALANCE CARRIED FORWARD', '', '', bal(close)]]);
  // make an overdrawn moment: rent pushes negative on 08-05
  add('B05-uk-hsbc-daygroups-D', 'bank', html, t);
}
// ---------------- B06 UK Lloyds-style: Money In BEFORE Money Out, type column
{
  const open = 3021.55;
  const t = [
    { d: '2026-09-01', ty: 'DD', desc: 'OCTOPUS ENERGY 1234567', a: -96.00 },
    { d: '2026-09-02', ty: 'DEB', desc: 'WAITROSE 821 CD 5521', a: -61.34 },
    { d: '2026-09-05', ty: 'FPI', desc: 'R PATEL LUNCH REF 77', a: 18.50 },
    { d: '2026-09-12', ty: 'FPO', desc: 'MORTGAGE CO 900112 REF SEP', a: -1104.20 },
    { d: '2026-09-15', ty: 'DEB', desc: 'TRAINLINE.COM CD 5521', a: -42.10 },
    { d: '2026-09-26', ty: 'BGC', desc: 'NHS TRUST PAYROLL', a: 2654.81 },
    { d: '2026-09-29', ty: 'CPT', desc: 'LLOYDS BANK HIGH ST', a: -50.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Lloyds-style</h1>${DISC}<div>Classic Account</div><div>01 September 2026 to 30 September 2026</div><div>Sort code 30-00-00 Account number 87654321</div>
<table class='sum'><tr><td>Balance on 01 September 2026</td><td class='n'>£${money(open)}</td></tr><tr><td>Money In</td><td class='n'>£${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Money Out</td><td class='n'>£${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Balance on 30 September 2026</td><td class='n'>£${money(close)}</td></tr></table>
<h2>Your Transactions</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '40%' }, { t: 'Type' }, { t: 'Money In (£)', n: 1 }, { t: 'Money Out (£)', n: 1 }, { t: 'Balance (£)', n: 1 }],
    b.map(x => [fmt.ddMonyy(x.d), x.desc, x.ty, x.a > 0 ? money(x.a) : 'blank', x.a < 0 ? money(-x.a) : 'blank', money(x.bal)]));
  add('B06-uk-lloyds-in-before-out', 'bank', html, t, 'blank written as word "blank" like Lloyds exports');
}
// ---------------- B07 Canada TD-style: Description | Withdrawals | Deposits | Date | Balance, dates NOV03
{
  const open = 1502.88;
  const t = [
    { d: '2026-11-03', desc: 'TIM HORTONS #2241', a: -4.27 },
    { d: '2026-11-03', desc: 'PAYROLL DEP ACME', a: 2105.10 },
    { d: '2026-11-07', desc: 'TFR-TO 6224512', a: -500.00 },
    { d: '2026-11-12', desc: 'HYDRO ONE MSP', a: -121.66 },
    { d: '2026-11-19', desc: 'E-TRANSFER ***Ab4', a: 60.00 },
    { d: '2026-11-25', desc: 'LOBLAWS #1022', a: -143.92 },
    { d: '2026-11-30', desc: 'MONTHLY ACCOUNT FEE', a: -16.95 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample TD Canada Trust-style</h1>${DISC}<div>Statement of Account</div><div>OCT 31/26 - NOV 30/26</div><div>Branch No. 1234 Account No. 6123456</div>
` + table([{ t: 'DESCRIPTION', w: '40%' }, { t: 'WITHDRAWALS', n: 1 }, { t: 'DEPOSITS', n: 1 }, { t: 'DATE' }, { t: 'BALANCE', n: 1 }],
    [['BALANCE FORWARD', '', '', 'OCT31', money(open)], ...b.map((x, i) => [x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', fmt.MONdd(x.d), lastOfDay(b, i) ? money(x.bal) : ''])]);
  add('B07-ca-td-date-after-desc', 'bank', html, t);
}
// ---------------- B08 Canada RBC-style: opening balance row, end-of-day balances, d Mon dates
{
  const open = 820.00;
  const t = [
    { d: '2026-10-02', desc: 'Interac purchase - 4410 SHOPPERS DRUG M', a: -23.45 },
    { d: '2026-10-02', desc: 'Payroll Deposit ACME INC', a: 1840.22 },
    { d: '2026-10-06', desc: 'Online Banking payment - 1122<br>ROGERS', a: -95.00 },
    { d: '2026-10-15', desc: 'e-Transfer sent J DOE<br>Ab12Cd', a: -250.00 },
    { d: '2026-10-16', desc: 'Payroll Deposit ACME INC', a: 1840.22 },
    { d: '2026-10-21', desc: 'Contactless Interac purchase - 1234<br>METRO 123', a: -88.76 },
    { d: '2026-10-31', desc: 'Monthly fee', a: -4.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample RBC-style</h1>${DISC}<div>Your RBC personal banking account statement</div><div>From October 1, 2026 to October 31, 2026</div><div>Your account number: 01234-5012345</div>
<h2>Summary of your account for this period</h2><table class='sum'><tr><td>Opening balance on October 1, 2026</td><td class='n'>$${money(open)}</td></tr><tr><td>Total deposits into your account</td><td class='n'>+ ${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Total withdrawals from your account</td><td class='n'>- ${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Closing balance on October 31, 2026</td><td class='n'>= $${money(close)}</td></tr></table>
<h2>Details of your account activity</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '45%' }, { t: 'Withdrawals ($)', n: 1 }, { t: 'Deposits ($)', n: 1 }, { t: 'Balance ($)', n: 1 }],
    [['01 Oct', 'Opening Balance', '', '', money(open)], ...b.map((x, i) => [i && b[i - 1].d === x.d ? '' : fmt.ddMon(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', lastOfDay(b, i) ? money(x.bal) : '']), ['', 'Closing Balance', '', '', money(close)]]);
  add('B08-ca-rbc-daily', 'bank', html, t);
}
// ---------------- B09 AU CommBank-style: balance with CR/DR suffix, $ signs, opening/closing rows
{
  const open = 145.20;
  const t = [
    { d: '2026-07-01', desc: 'Direct Debit 123456 TELSTRA', a: -89.00 },
    { d: '2026-07-01', desc: 'Woolworths 1234 Sydney AU<br>Card xx1234 Value Date: 29/06/2026', a: -97.65 },
    { d: '2026-07-03', desc: 'Salary ACME PTY LTD', a: 3150.40 },
    { d: '2026-07-09', desc: 'Transfer To R Chen<br>CommBank App Rent', a: -1600.00 },
    { d: '2026-07-14', desc: 'Opal Transport Sydney', a: -50.00 },
    { d: '2026-07-22', desc: 'Fast Transfer From M Chen<br>dinner', a: 45.00 },
    { d: '2026-07-31', desc: 'Credit Interest', a: 0.12 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const bal = v => '$' + money(Math.abs(v)) + (v < 0 ? ' DR' : ' CR');
  const html = `<h1>Sample CommBank-style</h1>${DISC}<div>Smart Access</div><div>Period 1 Jul 2026 - 31 Jul 2026</div><div>BSB 062-000 Account Number 1234 5678</div>
` + table([{ t: 'Date' }, { t: 'Transaction', w: '50%' }, { t: 'Debit', n: 1 }, { t: 'Credit', n: 1 }, { t: 'Balance', n: 1 }],
    [['01 Jul', '2026 OPENING BALANCE', '', '', bal(open)], ...b.map(x => [fmt.ddMon(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? '$' + money(x.a) : '', bal(x.bal)]), ['31 Jul', '2026 CLOSING BALANCE', '', '', bal(close)]]);
  // first debits make it overdrawn: 145.20-89-97.65 = -41.45 DR
  add('B09-au-cba-crdr-balance', 'bank', html, t);
}
// ---------------- B10 AU NAB-style: Particulars, Cr/Dr suffix lowercase, d Mon yyyy, brought forward
{
  const open = 5210.00;
  const t = [
    { d: '2026-06-02', desc: 'EFTPOS COLES 0456 MELBOURNE', a: -112.30 },
    { d: '2026-06-05', desc: 'INTERNET BPAY ORIGIN ENERGY 445566', a: -210.55 },
    { d: '2026-06-11', desc: 'ACME PTY LTD PAY 0611', a: 2788.00 },
    { d: '2026-06-18', desc: 'ATM WITHDRAWAL NAB BOURKE ST', a: -100.00 },
    { d: '2026-06-25', desc: 'ACME PTY LTD PAY 0625', a: 2788.00 },
    { d: '2026-06-30', desc: 'ACCOUNT FEE', a: -5.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample NAB-style</h1>${DISC}<div>NAB Classic Banking style</div><div>Statement starts 1 June 2026 &nbsp; Statement ends 30 June 2026</div>
<table class='sum'><tr><td>Opening balance</td><td class='n'>$${money(open)} Cr</td></tr><tr><td>Total credits</td><td class='n'>$${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Total debits</td><td class='n'>$${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Closing balance</td><td class='n'>$${money(close)} Cr</td></tr></table>
<h2>Transaction Details</h2>` + table([{ t: 'Date' }, { t: 'Particulars', w: '48%' }, { t: 'Debits', n: 1 }, { t: 'Credits', n: 1 }, { t: 'Balance', n: 1 }],
    [['1 Jun 2026', 'Brought forward', '', '', money(open) + ' Cr'], ...b.map(x => [fmt.dMonyyyy(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', money(x.bal) + ' Cr']), ['30 Jun 2026', 'Carried forward', '', '', money(close) + ' Cr']]);
  add('B10-au-nab-cr-suffix', 'bank', html, t);
}
// ---------------- B11 India HDFC-style: dd/mm/yy, narration wraps, ref no, value date, lakh grouping, summary as horizontal table
{
  const open = 184520.35;
  const t = [
    { d: '2026-11-01', ref: '0000430512345678', desc: 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-<br>430512345678-PAYMENT FROM PHONE', a: -486.00 },
    { d: '2026-11-03', ref: '0000430733321111', desc: 'UPI-RAHUL SHARMA-RAHUL@OKHDFC-<br>HDFC0001234-430733321111-RENT', a: -25000.00 },
    { d: '2026-11-05', ref: 'MB05112026', desc: 'NEFT CR-CITI0100000-ACME TECH PVT<br>LTD-SALARY NOV 2026', a: 145230.00 },
    { d: '2026-11-14', ref: '0000431844556677', desc: 'POS 512345XXXXXX1234 RELIANCE<br>SMART BANGALORE', a: -3412.50 },
    { d: '2026-11-21', ref: 'ATW-512345XXXXXX', desc: 'ATW-512345XXXXXX1234-S1ANBG01-<br>BANGALORE', a: -10000.00 },
    { d: '2026-11-28', ref: '000000000000000', desc: 'CREDIT INTEREST CAPITALISED', a: 312.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const L = v => money(v, { lakh: true });
  const html = `<h1>Sample HDFC Bank-style</h1>${DISC}<div>Account No : 50100123456789 &nbsp; A/C Open Date : 01/04/2019</div><div>Statement From : 01/11/2026 To : 30/11/2026</div><div>Savings Account</div>
` + table([{ t: 'Date' }, { t: 'Narration', w: '34%' }, { t: 'Chq./Ref.No.' }, { t: 'Value Dt' }, { t: 'Withdrawal Amt.', n: 1 }, { t: 'Deposit Amt.', n: 1 }, { t: 'Closing Balance', n: 1 }],
    b.map(x => [fmt.ddmmyy(x.d), x.desc, x.ref, fmt.ddmmyy(x.d), x.a < 0 ? L(-x.a) : '', x.a > 0 ? L(x.a) : '', L(x.bal)]))
    + `<h2>STATEMENT SUMMARY :-</h2>` + table([{ t: 'Opening Balance', n: 1 }, { t: 'Dr Count', n: 1 }, { t: 'Cr Count', n: 1 }, { t: 'Debits', n: 1 }, { t: 'Credits', n: 1 }, { t: 'Closing Bal', n: 1 }], [[L(open), '4', '2', L(-sum(t.filter(x => x.a < 0))), L(sum(t.filter(x => x.a > 0))), L(close)]]);
  add('B11-in-hdfc-lakh-summary-after', 'bank', html, t);
}
// ---------------- B12 India ICICI-style: S No. first, value date + transaction date, cheque col, (INR) headers
{
  const open = 52340.10;
  const t = [
    { d: '2026-10-04', desc: 'UPI/428712345678/Zomato Ltd/zomato@hdfcbank/Payment', a: -654.00 },
    { d: '2026-10-07', desc: 'BIL/INFT/EDC2210334/ELECTRICITY BESCOM', a: -1845.00 },
    { d: '2026-10-10', desc: 'NEFT-ACME SOFTWARE PVT LTD-SALARY OCT', a: 98500.00 },
    { d: '2026-10-16', desc: 'ATM/CASH WDL/16-10-26/MG ROAD', a: -5000.00 },
    { d: '2026-10-23', desc: 'MMT/IMPS/429612345678/Rent/PRIYA K', a: -18000.00 },
    { d: '2026-10-30', desc: 'Int.Pd:01-07-2026 to 30-09-2026', a: 402.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const L = v => money(v, { lakh: true });
  const html = `<h1>Sample ICICI Bank-style</h1>${DISC}<div>Detailed Statement</div><div>Transactions List - SAMPLE NAME (INR) - 000401234567 - from 01/10/2026 to 31/10/2026</div><div>Savings Account</div>
` + table([{ t: 'S No.' }, { t: 'Value Date' }, { t: 'Transaction Date' }, { t: 'Cheque Number' }, { t: 'Transaction Remarks', w: '30%' }, { t: 'Withdrawal Amount (INR )', n: 1 }, { t: 'Deposit Amount (INR )', n: 1 }, { t: 'Balance (INR )', n: 1 }],
    b.map((x, i) => [String(i + 1), fmt.ddmmyyyy(x.d), fmt.ddmmyyyy(x.d), '', x.desc, x.a < 0 ? L(-x.a) : '0.00', x.a > 0 ? L(x.a) : '0.00', L(x.bal)]));
  add('B12-in-icici-serial-zeros', 'bank', html, t, 'opening balance only implied');
}
// ---------------- B13 US credit union newest-first export
{
  const open = 932.18;
  const t = [
    { d: '2026-11-01', desc: 'POS DEBIT KROGER #481 COLUMBUS OH', a: -71.22 },
    { d: '2026-11-04', desc: 'ACH CREDIT STATE OF OHIO PAYROLL', a: 1688.40 },
    { d: '2026-11-04', desc: 'ACH DEBIT AEP OHIO BILLPAY', a: -102.95 },
    { d: '2026-11-11', desc: 'SHARE DRAFT 0231', a: -400.00 },
    { d: '2026-11-18', desc: 'ACH CREDIT STATE OF OHIO PAYROLL', a: 1688.40 },
    { d: '2026-11-20', desc: 'TRANSFER TO SHARE 01', a: -250.00 },
    { d: '2026-11-26', desc: 'POS DEBIT SPEEDWAY 0412 COLUMBUS OH', a: -38.17 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Federal Credit Union</h1>${DISC}<div>Statement Period: 11/01/2026 - 11/30/2026</div><div>Member Number 0012345 &nbsp; Checking (Share Draft) 0009</div>
<table class='sum'><tr><td>Previous Balance</td><td class='n'>${money(open)}</td></tr><tr><td>Ending Balance</td><td class='n'>${money(close)}</td></tr></table>
<h2>Account Activity (newest first)</h2>` + table([{ t: 'Posted' }, { t: 'Description', w: '55%' }, { t: 'Amount', n: 1 }, { t: 'Balance', n: 1 }],
    [...b].reverse().map(x => [fmt.mmddyy(x.d), x.desc, money(x.a), money(x.bal)]));
  add('B13-us-cu-newest-first', 'bank', html, [...t].reverse());
}
// ---------------- B14 UK Monzo-style: dd/mm/yyyy, signed amounts, page 2 header repeat
{
  const open = 640.00;
  const t = [];
  const descs = ['Pret A Manger', 'TfL Travel Charge', 'Spotify', 'Transfer from Pot', 'Deliveroo', 'Salary ACME LTD', 'Rent J Smith', 'Boots', 'Uber *Trip', 'Amazon'];
  const amts = [-4.95, -8.10, -11.99, 150.00, -23.40, 2105.66, -1200.00, -9.47, -14.22, -31.98];
  for (let i = 0; i < 26; i++) { const day = 1 + Math.floor(i * 30 / 26); t.push({ d: `2026-09-${p2(day)}`, desc: descs[i % 10] + (i >= 10 ? ' ' + (i + 100) : ''), a: amts[i % 10] }); }
  const b = withBal(open, t), close = r2(open + sum(t));
  const hd = [{ t: 'Date' }, { t: 'Description', w: '55%' }, { t: '(GBP) Amount', n: 1 }, { t: '(GBP) Balance', n: 1 }];
  const html = `<h1>Sample Monzo-style</h1>${DISC}<div>Personal Account statement</div><div>01/09/2026 - 30/09/2026</div><div>Sort code: 04-00-04 Account number: 12345678</div>
<table class='sum'><tr><td>Opening balance</td><td class='n'>£${money(open)}</td></tr><tr><td>Closing balance</td><td class='n'>£${money(close)}</td></tr></table>`
    + table(hd, b.slice(0, 14).map(x => [fmt.ddmmyyyy(x.d), x.desc, money(x.a), money(x.bal)])) + `<div class='m'>Monzo Bank Limited is a company registered in England No. 09446231. Page 1 of 2</div><div class='pb'></div>`
    + table(hd, b.slice(14).map(x => [fmt.ddmmyyyy(x.d), x.desc, money(x.a), money(x.bal)])) + `<div class='m'>Page 2 of 2</div>`;
  add('B14-uk-monzo-signed-2pages', 'bank', html, t);
}
// ---------------- B15 US savings with ambiguous-free year crossing: Dec 2025 - Jan 2026, MM/DD, deposits/withdrawals cols
{
  const open = 10450.00;
  const t = [
    { d: '2025-12-17', desc: 'Online Transfer From Chk ...4410', a: 500.00 },
    { d: '2025-12-24', desc: 'Withdrawal Transfer To Chk ...4410', a: -1200.00 },
    { d: '2025-12-31', desc: 'Interest Paid', a: 31.44 },
    { d: '2026-01-02', desc: 'Online Transfer From Chk ...4410', a: 500.00 },
    { d: '2026-01-14', desc: 'Withdrawal Transfer To Chk ...4410', a: -250.00 },
  ];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Online Savings</h1>${DISC}<div>Statement Period 12/16/2025 - 01/15/2026</div><div>High Yield Savings ...7781</div>
<table class='sum'><tr><td>Beginning Balance</td><td class='n'>$${money(open)}</td></tr><tr><td>Ending Balance</td><td class='n'>$${money(close)}</td></tr></table>
` + table([{ t: 'Date' }, { t: 'Description', w: '50%' }, { t: 'Withdrawals', n: 1 }, { t: 'Deposits', n: 1 }, { t: 'Balance', n: 1 }],
    b.map(x => [fmt.mmdd(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', money(x.bal)]));
  add('B15-us-savings-new-year', 'bank', html, t);
}
// ================= CARDS (amount: + charge, - payment/credit)
// ---------------- C01 Amex-style: -$ payments, foreign spend detail lines containing amounts
{
  const prev = 1243.88;
  const t = [
    { d: '2026-10-28', desc: 'AUTOPAY PAYMENT RECEIVED - THANK YOU', a: -1243.88 },
    { d: '2026-10-21', desc: 'WHOLE FOODS MARKET #10235 NEW YORK NY', a: 87.42 },
    { d: '2026-10-24', desc: 'DELTA AIR LINES ATLANTA GA<br>Ticket Number: 00612345678901 Passenger: SAMPLE NAME', a: 412.60 },
    { d: '2026-10-30', desc: 'HOTEL LE MARAIS PARIS FR<br>45.00 Euro', a: 49.14 },
    { d: '2026-11-04', desc: 'UBER TRIP HELP.UBER.COM CA', a: 23.18 },
    { d: '2026-11-09', desc: 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA<br>RETURN', a: -35.99 },
    { d: '2026-11-12', desc: 'BLUE BOTTLE COFFEE BROOKLYN NY', a: 6.75 },
  ];
  const close = r2(prev + sum(t));
  const pay = t.filter(x => x.a < 0 && /PAYMENT/.test(x.desc)), cr = t.filter(x => x.a < 0 && !/PAYMENT/.test(x.desc)), ch = t.filter(x => x.a > 0);
  const html = `<h1>Sample Amex-style Card</h1>${DISC}<div>Closing Date 11/16/26 &nbsp; Account Ending 1-23456</div>
<table class='sum'><tr><td>New Balance</td><td class='n'>$${money(close)}</td></tr><tr><td>Minimum Payment Due</td><td class='n'>$40.00</td></tr><tr><td>Payment Due Date</td><td>12/11/26</td></tr></table>
<h2>Account Summary</h2><table class='sum'><tr><td>Previous Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payments/Credits</td><td class='n'>-$${money(-sum([...pay, ...cr]))}</td></tr><tr><td>New Charges</td><td class='n'>+$${money(sum(ch))}</td></tr><tr><td>Fees</td><td class='n'>+$0.00</td></tr><tr><td>Interest Charged</td><td class='n'>+$0.00</td></tr><tr><td>New Balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Payments</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], pay.map(x => [fmt.mmddyy(x.d), x.desc, '-$' + money(-x.a)]))
    + `<h2>Credits</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], cr.map(x => [fmt.mmddyy(x.d), x.desc, '-$' + money(-x.a)]))
    + `<h2>New Charges</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], ch.map(x => [fmt.mmddyy(x.d), x.desc, '$' + money(x.a)]));
  add('C01-us-amex-foreign-line', 'card', html, [...pay, ...cr, ...ch]);
}
// ---------------- C02 Chase-style card crossing new year, section headings, interest line without date, YTD totals box
{
  const prev = 2210.45;
  const pay = [{ d: '2026-01-05', desc: 'Payment Thank You - Web', a: -800.00 }];
  const pur = [{ d: '2025-12-16', desc: 'TARGET 00012345 MINNEAPOLIS MN', a: 64.31 }, { d: '2025-12-22', desc: 'SQ *BLUE DOOR PUB MINNEAPOLIS MN', a: 48.20 }, { d: '2025-12-30', desc: 'SPOTIFY USA 877-7781234 NY', a: 11.99 }, { d: '2026-01-03', desc: 'COSTCO GAS #0123 ST PAUL MN', a: 42.88 }, { d: '2026-01-11', desc: 'AMAZON.COM*AB12CD3E4 AMZN.COM/BILL WA', a: 129.99 }];
  const int = [{ d: '2026-01-15', desc: 'PURCHASE INTEREST CHARGE', a: 31.77, nodate: true }];
  const all = [...pay, ...pur, ...int];
  const close = r2(prev + sum(all));
  const H = [{ t: 'Date of<br>Transaction' }, { t: 'Merchant Name or Transaction Description', w: '60%' }, { t: '$ Amount', n: 1 }];
  const html = `<h1>Sample Chase-style Credit Card</h1>${DISC}<div>Opening/Closing Date 12/16/25 - 01/15/26</div><div>Credit Access Line $8,000 &nbsp; Available Credit $${money(8000 - close)}</div>
<h2>ACCOUNT SUMMARY</h2><table class='sum'><tr><td>Previous Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payment, Credits</td><td class='n'>-$${money(-sum(pay))}</td></tr><tr><td>Purchases</td><td class='n'>+$${money(sum(pur))}</td></tr><tr><td>Cash Advances</td><td class='n'>$0.00</td></tr><tr><td>Fees Charged</td><td class='n'>$0.00</td></tr><tr><td>Interest Charged</td><td class='n'>+$${money(sum(int))}</td></tr><tr><td>New Balance</td><td class='n'>$${money(close)}</td></tr></table>
<div>Payment Due Date: 02/12/26 &nbsp; Minimum Payment Due: $45.00</div>
<h2>ACCOUNT ACTIVITY</h2>` + table(H, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]), ['', '<b>PURCHASE</b>', ''], ...pur.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]), ['', '<b>INTEREST CHARGED</b>', ''], ...int.map(x => ['', x.desc, money(x.a)]), ['', 'TOTAL INTEREST FOR THIS PERIOD', '$' + money(sum(int))]])
    + `<h2>2026 Totals Year-to-Date</h2><table class='sum'><tr><td>Total fees charged in 2026</td><td class='n'>$0.00</td></tr><tr><td>Total interest charged in 2026</td><td class='n'>$31.77</td></tr></table>
<h2>INTEREST CHARGES</h2>` + table([{ t: 'Balance Type' }, { t: 'Annual Percentage Rate (APR)', n: 1 }, { t: 'Balance Subject To Interest Rate', n: 1 }, { t: 'Interest Charges', n: 1 }], [['Purchases', '24.99%(v)(d)', '$1,522.10', '$31.77'], ['Cash Advances', '29.99%(v)(d)', '-0-', '-0-']]);
  add('C02-us-chase-card-newyear', 'card', html, all.map(x => x.nodate ? { ...x } : x), 'interest row has no date; expected period end 2026-01-15');
}
// ---------------- C03 Citi-style card: sale/post date, -$ payment, merchant descriptions containing "ONLINE PAYMENT"/"AUTOPAY"
{
  const prev = 980.10;
  const t = [
    { d: '2026-09-04', p: '2026-09-04', desc: 'ONLINE PAYMENT, THANK YOU', a: -980.10 },
    { d: '2026-08-29', p: '2026-08-30', desc: 'CITY OF PHOENIX WATER ONLINE PAYMENT AZ', a: 78.40 },
    { d: '2026-09-02', p: '2026-09-03', desc: 'SRP ELECTRIC ONLINE PAYMENT 602-236-8888 AZ', a: 141.12 },
    { d: '2026-09-07', p: '2026-09-08', desc: 'FRYS FOOD #0661 PHOENIX AZ', a: 93.57 },
    { d: '2026-09-13', p: '2026-09-14', desc: 'CHEVRON 0202233 PHOENIX AZ', a: 47.01 },
    { d: '2026-09-20', p: '2026-09-21', desc: 'COX COMM PHX AUTOPAY 888-566-7751 AZ', a: 89.99 },
  ];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample Citi-style Card</h1>${DISC}<div>Billing Period: 08/25/26-09/24/26</div><div>Minimum payment due: $41.00 &nbsp; Payment due date: 10/21/26 &nbsp; Credit Limit: $6,500</div>
<table class='sum'><tr><td>Previous balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payments</td><td class='n'>-$${money(980.10)}</td></tr><tr><td>Purchases</td><td class='n'>+$${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>New balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Account Summary</h2>` + table([{ t: 'Sale<br>Date' }, { t: 'Post<br>Date' }, { t: 'Description', w: '60%' }, { t: 'Amount', n: 1 }], [['', '', '<b>Payments, Credits and Adjustments</b>', ''], ...t.filter(x => x.a < 0).map(x => [fmt.mmdd(x.d), fmt.mmdd(x.p), x.desc, '-$' + money(-x.a)]), ['', '', '<b>Standard Purchases</b>', ''], ...t.filter(x => x.a > 0).map(x => [fmt.mmdd(x.d), fmt.mmdd(x.p), x.desc, '$' + money(x.a)])]);
  add('C03-us-citi-billpay-merchants', 'card', html, t, 'merchant charges paid online contain ONLINE PAYMENT/AUTOPAY');
}
// ---------------- C04 Canada RBC Visa-style: MON DD dates, two date cols, foreign currency line
{
  const prev = 1530.42;
  const t = [
    { d: '2026-10-18', p: '2026-10-19', desc: 'SAFEWAY #4931 VANCOUVER BC', a: 76.33 },
    { d: '2026-10-22', p: '2026-10-23', desc: 'AMAZON.COM SEATTLE WA<br>Foreign Currency-USD 25.00 Exchange rate-1.392000', a: 34.80 },
    { d: '2026-10-29', p: '2026-10-29', desc: 'PAYMENT - THANK YOU / PAIEMENT - MERCI', a: -1530.42 },
    { d: '2026-11-03', p: '2026-11-04', desc: 'PETRO-CANADA 98211 BURNABY BC', a: 61.05 },
    { d: '2026-11-09', p: '2026-11-10', desc: 'NETFLIX.COM 866-579-7172 ON', a: 20.99 },
    { d: '2026-11-12', p: '2026-11-13', desc: 'SAFEWAY #4931 VANCOUVER BC - REFUND', a: -12.49 },
  ];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample RBC Visa-style</h1>${DISC}<div>STATEMENT FROM OCT 16 TO NOV 15, 2026</div><div>Credit limit $7,500.00 &nbsp; Minimum payment $${money(10)}</div>
<table class='sum'><tr><td>PREVIOUS STATEMENT BALANCE</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payments &amp; credits</td><td class='n'>-$${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Purchases &amp; debits</td><td class='n'>$${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>NEW BALANCE</td><td class='n'>$${money(close)}</td></tr></table>
` + table([{ t: 'TRANSACTION<br>DATE' }, { t: 'POSTING<br>DATE' }, { t: 'ACTIVITY DESCRIPTION', w: '55%' }, { t: 'AMOUNT ($)', n: 1 }], t.map(x => [fmt.MON_dd(x.d), fmt.MON_dd(x.p), x.desc, (x.a < 0 ? '-' : '') + '$' + money(Math.abs(x.a))]));
  add('C04-ca-rbc-visa-fx-line', 'card', html, t);
}
// ---------------- C05 UK card: CR suffix on payments, dd Mon dates, statement period crosses month
{
  const prev = 642.18;
  const t = [
    { d: '2026-10-17', desc: 'NETFLIX.COM LONDON', a: 10.99 },
    { d: '2026-10-20', desc: 'PAYMENT RECEIVED - THANK YOU', a: -642.18 },
    { d: '2026-10-25', desc: 'SAINSBURYS 0123 LONDON', a: 58.30 },
    { d: '2026-11-02', desc: 'RYANAIR DUBLIN', a: 129.98 },
    { d: '2026-11-06', desc: 'JOHN LEWIS REFUND', a: -45.00 },
    { d: '2026-11-11', desc: 'SHELL KINGS CROSS', a: 66.12 },
  ];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample UK Credit Card</h1>${DISC}<div>Statement date 15 November 2026 &nbsp; Statement period 16 Oct 2026 - 15 Nov 2026</div><div>Credit limit £3,000.00 &nbsp; Minimum payment £25.00 &nbsp; Payment due 10 December 2026</div>
<table class='sum'><tr><td>Previous balance</td><td class='n'>£${money(prev)}</td></tr><tr><td>New balance</td><td class='n'>£${money(close)}</td></tr></table>
<h2>Your transactions</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '60%' }, { t: 'Amount', n: 1 }], t.map(x => [fmt.ddMon(x.d), x.desc, money(Math.abs(x.a)) + (x.a < 0 ? ' CR' : '')]));
  add('C05-uk-card-cr-suffix', 'card', html, t);
}
// ---------------- C06 AU CBA card: trailing minus for payments, opening/closing balance names
{
  const prev = 2045.50;
  const t = [
    { d: '2026-08-02', desc: 'PAYMENT RECEIVED, THANK YOU', a: -2045.50 },
    { d: '2026-08-04', desc: 'WOOLWORTHS 3311 BONDI', a: 143.27 },
    { d: '2026-08-09', desc: 'QANTAS AIRWAYS MASCOT', a: 389.00 },
    { d: '2026-08-15', desc: 'UBER *EATS SYDNEY', a: 41.60 },
    { d: '2026-08-21', desc: 'BUNNINGS 6400 ALEXANDRIA', a: 77.85 },
    { d: '2026-08-27', desc: 'INTERNATIONAL TRANSACTION FEE', a: 2.10 },
  ];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample CommBank-style Credit Card</h1>${DISC}<div>Statement Period 01 Aug 2026 - 31 Aug 2026</div><div>Credit limit $10,000 &nbsp; Minimum payment due $${money(40)} &nbsp; Due date 25 Sep 2026</div>
<table class='sum'><tr><td>Opening balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Closing balance</td><td class='n'>$${money(close)}</td></tr></table>
` + table([{ t: 'Date' }, { t: 'Transaction details', w: '60%' }, { t: 'Amount (A$)', n: 1 }], t.map(x => [fmt.ddMon(x.d), x.desc, money(Math.abs(x.a)) + (x.a < 0 ? '-' : '')]));
  add('C06-au-cba-card-trailing-minus', 'card', html, t);
}
// ---------------- C07 India HDFC card: dd/mm/yyyy, Cr suffix, lakh grouping, Total Dues
{
  const prev = 48210.00;
  const t = [
    { d: '2026-10-19', desc: 'AMAZON PAY INDIA PRIVATE BANGALORE', a: 2349.00 },
    { d: '2026-10-22', desc: 'NETBANKING TRANSFER (Ref# 00000099887766)', a: -48210.00 },
    { d: '2026-10-28', desc: 'MAKEMYTRIP INDIA PVT LTD NEW DELHI', a: 112450.00 },
    { d: '2026-11-02', desc: 'SWIGGY BANGALORE', a: 612.00 },
    { d: '2026-11-09', desc: 'IGST-CI@18%', a: 18.00 },
    { d: '2026-11-14', desc: 'MAKEMYTRIP INDIA PVT LTD NEW DELHI CANCELLATION', a: -10200.00 },
  ];
  const close = r2(prev + sum(t));
  const L = v => money(v, { lakh: true });
  const html = `<h1>Sample HDFC-style Credit Card</h1>${DISC}<div>Statement Date: 17/11/2026 &nbsp; Billing Period 18/10/2026 - 17/11/2026</div><div>Credit Limit 3,00,000 &nbsp; Available Credit Limit 1,94,981 &nbsp; Minimum Amount Due 5,260.00</div>
<table class='sum'><tr><td>Previous Statement Dues</td><td class='n'>${L(prev)}</td></tr><tr><td>Payments/Credits</td><td class='n'>${L(58410)}</td></tr><tr><td>Purchases/Debits</td><td class='n'>${L(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Total Dues</td><td class='n'>${L(close)}</td></tr></table>
<h2>Domestic Transactions</h2>` + table([{ t: 'Date' }, { t: 'Transaction Description', w: '60%' }, { t: 'Amount (in Rs.)', n: 1 }], t.map(x => [fmt.ddmmyyyy(x.d), x.desc, L(Math.abs(x.a)) + (x.a < 0 ? ' Cr' : '')]));
  add('C07-in-hdfc-card-cr-lakh', 'card', html, t);
}

// ======== batch 2
// ---------------- C08 Capital One-style: "Mon d" dates, "- $" payments, undated interest lines, YTD box, cardholder sub-table
{
  const prev = 1185.40;
  const pay = [{ d: '2026-10-29', p: '2026-10-29', desc: 'CAPITAL ONE MOBILE PYMT', a: -400.00 }];
  const tx = [{ d: '2026-10-19', p: '2026-10-20', desc: 'KING SOOPERS #0123 DENVER CO', a: 54.11 }, { d: '2026-10-25', p: '2026-10-26', desc: 'XCEL ENERGY 800-895-4999 MN', a: 96.30 }, { d: '2026-11-02', p: '2026-11-03', desc: 'REI #12 DENVER CO', a: 189.95 }, { d: '2026-11-10', p: '2026-11-11', desc: 'CHIPOTLE 1123 DENVER CO', a: 13.85 }];
  const int = [{ d: '2026-11-17', desc: 'Interest Charge on Purchases', a: 18.42 }];
  const all = [...pay, ...tx, ...int];
  const close = r2(prev + sum(all));
  const H = [{ t: 'Trans Date' }, { t: 'Post Date' }, { t: 'Description', w: '60%' }, { t: 'Amount', n: 1 }];
  const md = i => { const { m, d } = D(i); return `${MON[m - 1]} ${d}`; };
  const html = `<h1>Sample Capital One-style Card</h1>${DISC}<div>Oct 18, 2026 - Nov 17, 2026 | 31 days in Billing Cycle</div><div>Payment Due Date Dec 14, 2026 &nbsp; Minimum Payment Due $35.00 &nbsp; Credit Limit $3,000.00</div>
<h2>Account Summary</h2><table class='sum'><tr><td>Previous Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payments</td><td class='n'>- $${money(400)}</td></tr><tr><td>Other Credits</td><td class='n'>- $0.00</td></tr><tr><td>Transactions</td><td class='n'>+ $${money(sum(tx))}</td></tr><tr><td>Cash Advances</td><td class='n'>+ $0.00</td></tr><tr><td>Fees Charged</td><td class='n'>+ $0.00</td></tr><tr><td>Interest Charged</td><td class='n'>+ $${money(sum(int))}</td></tr><tr><td>New Balance</td><td class='n'>= $${money(close)}</td></tr></table>
<h2>Transactions</h2><h2>Payments, Credits and Adjustments</h2>` + table(H, pay.map(x => [md(x.d), md(x.p), x.desc, '- $' + money(-x.a)]))
  + `<h2>SAM RIVERA #1234: Transactions</h2>` + table(H, [...tx.map(x => [md(x.d), md(x.p), x.desc, '$' + money(x.a)]), ['', '', 'SAM RIVERA #1234: Total Transactions', '$' + money(sum(tx))]])
  + `<h2>Total Transactions for This Period</h2><div class='n'>$${money(sum(tx))}</div><h2>Fees</h2>` + table(H, [['', '', 'Total Fees for This Period', '$0.00']])
  + `<h2>Interest Charged</h2>` + table(H, [['', '', 'Interest Charge on Purchases', '$' + money(18.42)], ['', '', 'Interest Charge on Cash Advances', '$0.00'], ['', '', 'Interest Charge on Other Balances', '$0.00'], ['', '', 'Total Interest for This Period', '$' + money(18.42)]])
  + `<h2>Totals Year-to-Date</h2><table class='sum'><tr><td>Total Fees charged in 2026</td><td class='n'>$0.00</td></tr><tr><td>Total Interest charged in 2026</td><td class='n'>$61.27</td></tr></table>`;
  add('C08-us-capone-undated-interest', 'card', html, all, 'interest line undated: expect cycle end');
}
// ---------------- C09 first card statement, no payment yet, one merchant billed via AUTOPAY
{
  const prev = 0;
  const t = [{ d: '2026-11-03', desc: 'TRADER JOES #123 PORTLAND OR', a: 61.20 }, { d: '2026-11-06', desc: 'PGE AUTOPAY 800-542-8818 OR', a: 112.48 }, { d: '2026-11-12', desc: 'NEW SEASONS MARKET PORTLAND OR', a: 38.90 }, { d: '2026-11-21', desc: 'SHELL OIL 57444 PORTLAND OR', a: 44.00 }];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample Visa Signature Card</h1>${DISC}<div>Statement Closing Date 11/24/2026 &nbsp; Billing Cycle 10/25/2026 - 11/24/2026</div><div>Credit Limit $5,000 &nbsp; Minimum Payment Due $25.00 &nbsp; Payment Due Date 12/19/2026</div>
<table class='sum'><tr><td>Previous Balance</td><td class='n'>$0.00</td></tr><tr><td>Purchases</td><td class='n'>+$${money(sum(t))}</td></tr><tr><td>New Balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Transactions</h2>` + table([{ t: 'Trans Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], t.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]));
  add('C09-us-first-card-autopay-merchant', 'card', html, t, 'merchant contains AUTOPAY; no real payment this cycle');
}
// ---------------- C10 Apple Card-style: Daily Cash column (percent + $) between description and amount
{
  const t = [{ d: '2026-10-02', desc: 'UBER *EATS 8005928996 CA USA', a: 42.10, dc: '2%', dcv: 0.84 }, { d: '2026-10-07', desc: 'APPLE.COM/BILL ONE APPLE PARK WAY CUPERTINO', a: 9.99, dc: '3%', dcv: 0.30 }, { d: '2026-10-15', desc: 'WALGREENS #4411 CHICAGO IL', a: 18.45, dc: '1%', dcv: 0.18 }, { d: '2026-10-26', desc: 'NIKE.COM 800-806-6453 OR', a: 120.00, dc: '3%', dcv: 3.60 }];
  const pay = [{ d: '2026-10-12', desc: 'ACH Deposit Internet transfer from account ending in 4410', a: -310.22 }];
  const prev = 310.22;
  const close = r2(prev + sum(t) + sum(pay));
  const html = `<h1>Sample Apple Card-style</h1>${DISC}<div>Statement Oct 1 - Oct 31, 2026</div><div>Total Balance $${money(close)} &nbsp; Minimum Payment Due $${money(25)} &nbsp; Payment Due Date Nov 30, 2026</div>
<table class='sum'><tr><td>Previous Monthly Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>Payments &amp; Credits</td><td class='n'>-$${money(310.22)}</td></tr><tr><td>New Charges</td><td class='n'>$${money(sum(t))}</td></tr><tr><td>Interest Charged</td><td class='n'>$0.00</td></tr><tr><td>Total Balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Payments</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], [...pay.map(x => [fmt.ddmmyyyy(x.d).split('/').slice(1, 2).concat([]).length ? `${p2(D(x.d).m)}/${p2(D(x.d).d)}/${D(x.d).y}` : '', x.desc, '-$' + money(-x.a)]), ['', 'Total payments for this period', '-$' + money(310.22)]])
  + `<h2>Transactions</h2>` + table([{ t: 'Date' }, { t: 'Description', w: '55%' }, { t: 'Daily Cash', n: 1 }, { t: 'Amount', n: 1 }], [...t.map(x => [`${p2(D(x.d).m)}/${p2(D(x.d).d)}/${D(x.d).y}`, x.desc, `${x.dc} &nbsp; $${money(x.dcv)}`, '$' + money(x.a)]), ['', 'Total Daily Cash this month', '$' + money(4.92), ''], ['', 'Total charges, credits and returns', '', '$' + money(sum(t))]]);
  add('C10-us-applecard-dailycash-col', 'card', html, [...pay, ...t], 'Daily Cash column holds $ amounts');
}
// ---------------- C11 card, middle vertical alignment, long wrapped descriptions (total-only check)
{
  const prev = 512.00;
  const t = [{ d: '2026-09-02', desc: 'PAYMENT RECEIVED - THANK YOU', a: -512.00 }, { d: '2026-09-04', desc: 'BOOKING.COM HOTEL RESERVATION<br>AMSTERDAM NL<br>EUR 210.00 RATE 1.0950', a: 229.95 }, { d: '2026-09-04', desc: 'TFL TRAVEL CH', a: 6.80 }, { d: '2026-09-11', desc: 'AIRBNB * HMQ1234567<br>SAN FRANCISCO CA', a: 344.10 }, { d: '2026-09-18', desc: 'STARBUCKS', a: 5.25 }, { d: '2026-09-22', desc: 'MARKS &amp; SPENCER PLC<br>LONDON GB<br>GBP 41.00 RATE 1.3120', a: 53.79 }];
  const close = r2(prev + sum(t));
  const html = `<style>td{vertical-align:middle !important}</style><h1>Sample Travel Rewards Card</h1>${DISC}<div>Statement period 08/28/2026 to 09/27/2026</div><div>Minimum payment due $35.00 &nbsp; Credit limit $9,000</div>
<table class='sum'><tr><td>Previous balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>New balance</td><td class='n'>$${money(close)}</td></tr></table>
` + table([{ t: 'Date' }, { t: 'Description', w: '55%' }, { t: 'Amount', n: 1 }], t.map(x => [fmt.mmdd(x.d), x.desc, (x.a < 0 ? '-' : '') + money(Math.abs(x.a))]));
  add('C11-us-card-valign-middle-fx', 'card', html, t);
}
// ---------------- B16 Chase-style checking sections (positive withdrawals), counts in summary, daily ending balance grid
{
  const open = 3410.22;
  const dep = [{ d: '2026-10-01', desc: 'Remote Online Deposit 1', a: 450.00 }, { d: '2026-10-15', desc: 'Acme Corp Payroll PPD ID: 9111111101', a: 2210.50 }];
  const atm = [{ d: '2026-10-04', desc: 'Card Purchase 10/03 Kroger #842 Dallas TX Card 1234', a: 88.14 }, { d: '2026-10-09', desc: 'ATM Withdrawal 10/09 3100 Main St Dallas TX Card 1234', a: 100.00 }, { d: '2026-10-21', desc: 'Card Purchase 10/20 Netflix.Com Netflix.Com CA Card 1234', a: 15.49 }];
  const ele = [{ d: '2026-10-05', desc: 'Txu Energy Retail Online Pmt 4410 Web ID: 1351234567', a: 141.88 }, { d: '2026-10-27', desc: 'Chase Credit Crd Autopay PPD ID: 4760039224', a: 650.00 }];
  const fees = [{ d: '2026-10-31', desc: 'Monthly Service Fee', a: 12.00 }];
  const all = [...dep, ...atm.map(x => ({ ...x, a: -x.a })), ...ele.map(x => ({ ...x, a: -x.a })), ...fees.map(x => ({ ...x, a: -x.a }))];
  const close = r2(open + sum(all));
  const H = [{ t: 'DATE' }, { t: 'DESCRIPTION', w: '70%' }, { t: 'AMOUNT', n: 1 }];
  const sec = (title, list, totalLabel) => `<h2>${title}</h2>` + table(H, [...list.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]), ['', `<b>${totalLabel}</b>`, '<b>$' + money(sum(list)) + '</b>']]);
  // daily ending balances
  const byDay = new Map(); let b = open; for (const x of [...all].sort((p, q) => p.d < q.d ? -1 : 1)) { b = r2(b + x.a); byDay.set(x.d, b); }
  const days = [...byDay.entries()]; const grid = []; for (let i = 0; i < days.length; i += 3) grid.push(days.slice(i, i + 3).flatMap(([d, v]) => [fmt.mmdd(d), money(v)]));
  const html = `<h1>Sample Chase-style Total Checking</h1>${DISC}<div>October 01, 2026 through October 31, 2026</div><div>Account Number: 000000987654321</div>
<h2>CHECKING SUMMARY</h2>` + table([{ t: '' }, { t: 'INSTANCES', n: 1 }, { t: 'AMOUNT', n: 1 }], [['Beginning Balance', '', '$' + money(open)], ['Deposits and Additions', '2', money(sum(dep))], ['ATM &amp; Debit Card Withdrawals', '3', '-' + money(sum(atm))], ['Electronic Withdrawals', '2', '-' + money(sum(ele))], ['Fees', '1', '-' + money(sum(fees))], ['Ending Balance', '8', '$' + money(close)]])
  + sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions') + sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm, 'Total ATM &amp; Debit Card Withdrawals') + sec('ELECTRONIC WITHDRAWALS', ele, 'Total Electronic Withdrawals') + sec('FEES', fees, 'Total Fees')
  + `<h2>DAILY ENDING BALANCE</h2>` + table([{ t: 'DATE' }, { t: 'AMOUNT', n: 1 }, { t: 'DATE' }, { t: 'AMOUNT', n: 1 }, { t: 'DATE' }, { t: 'AMOUNT', n: 1 }], grid);
  add('B16-us-chase-sections-daily-grid', 'bank', html, all);
}
// ---------------- B17 UK Starling-style: dd/mm/yyyy, only days <= 12 in rows, period numeric; In before Out; type col
{
  const open = 1210.00;
  const t = [{ d: '2026-10-01', ty: 'DIRECT DEBIT', desc: 'VODAFONE LTD', a: -22.00 }, { d: '2026-10-03', ty: 'FASTER PAYMENT', desc: 'ACME LTD SALARY', a: 1980.00 }, { d: '2026-10-05', ty: 'CONTACTLESS', desc: 'GREGGS PLC', a: -3.45 }, { d: '2026-10-08', ty: 'STANDING ORDER', desc: 'RENT A LANDLORD', a: -875.00 }, { d: '2026-10-11', ty: 'ONLINE PAYMENT', desc: 'AMAZON EU SARL', a: -16.99 }, { d: '2026-10-12', ty: 'CHIP &amp; PIN', desc: 'ASDA STORES', a: -64.20 }];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Starling-style</h1>${DISC}<div>Personal Current Account statement</div><div>Statement period: 01/10/2026 - 31/10/2026</div>
<table class='sum'><tr><td>Opening Balance</td><td class='n'>£${money(open)}</td></tr><tr><td>Closing Balance</td><td class='n'>£${money(close)}</td></tr></table>
` + table([{ t: 'DATE' }, { t: 'TYPE' }, { t: 'TRANSACTION', w: '35%' }, { t: 'IN', n: 1 }, { t: 'OUT', n: 1 }, { t: 'ACCOUNT BALANCE', n: 1 }], b.map(x => [fmt.ddmmyyyy(x.d), x.ty, x.desc, x.a > 0 ? '£' + money(x.a) : '', x.a < 0 ? '£' + money(-x.a) : '', '£' + money(x.bal)]));
  add('B17-uk-starling-in-out-lowdays', 'bank', html, t);
}
// ---------------- B18 AU Westpac-style: dd/mm/yy rows all days <= 12, period in words
{
  const open = 3300.00;
  const t = [{ d: '2026-05-02', desc: 'DEPOSIT ONLINE 1234567 FROM SAVINGS', a: 200.00 }, { d: '2026-05-04', desc: 'WITHDRAWAL MOBILE 7654321 BPAY AGL', a: -188.70 }, { d: '2026-05-07', desc: 'DEBIT CARD PURCHASE ALDI STORES 47 PARRAMATTA', a: -52.34 }, { d: '2026-05-09', desc: 'DEPOSIT ACME PTY LTD WAGES', a: 2240.18 }, { d: '2026-05-11', desc: 'WITHDRAWAL-OSKO PAYMENT 99887766 K NGUYEN', a: -400.00 }];
  const b = withBal(open, t), close = r2(open + sum(t));
  const html = `<h1>Sample Westpac-style</h1>${DISC}<div>Westpac Choice</div><div>Statement period 1 May 2026 to 31 May 2026</div><div>BSB 032-000 Account No 123456</div>
<table class='sum'><tr><td>Opening Balance</td><td class='n'>$${money(open)}</td></tr><tr><td>Total Credits</td><td class='n'>+ $${money(sum(t.filter(x => x.a > 0)))}</td></tr><tr><td>Total Debits</td><td class='n'>- $${money(-sum(t.filter(x => x.a < 0)))}</td></tr><tr><td>Closing Balance</td><td class='n'>= $${money(close)}</td></tr></table>
` + table([{ t: 'DATE' }, { t: 'TRANSACTION DESCRIPTION', w: '50%' }, { t: 'DEBIT', n: 1 }, { t: 'CREDIT', n: 1 }, { t: 'BALANCE', n: 1 }], [['', 'OPENING BALANCE', '', '', money(open)], ...b.map(x => [fmt.ddmmyy(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', money(x.bal)]), ['', 'CLOSING BALANCE', '', '', money(close)]]);
  add('B18-au-westpac-lowdays-words-period', 'bank', html, t);
}
// ---------------- B19 India Axis-style: dd-mm-yyyy, trailing Init. Br column with branch codes, OPENING BALANCE row
{
  const open = 23456.70;
  const t = [{ d: '2026-11-02', chq: '', desc: 'UPI/P2M/430612345678/BIGBASKET/UPI', a: -1289.00, br: '1234' }, { d: '2026-11-05', chq: '', desc: 'NEFT/AXISP00123/ACME INFOTECH/SALARY', a: 87650.00, br: '0987' }, { d: '2026-11-09', chq: '000121', desc: 'CLG/RAJESH KUMAR/HDFC BANK', a: -15000.00, br: '1234' }, { d: '2026-11-17', chq: '', desc: 'ATM-CASH/AXIS BANK/KORAMANGALA', a: -4000.00, br: '0456' }, { d: '2026-11-26', chq: '', desc: 'Int.Pd:15-08-2026 to 15-11-2026', a: 211.00, br: '1234' }];
  const b = withBal(open, t), close = r2(open + sum(t));
  const L = v => money(v, { lakh: true });
  const dash = i => { const { y, m, d } = D(i); return `${p2(d)}-${p2(m)}-${y}`; };
  const html = `<h1>Sample Axis Bank-style</h1>${DISC}<div>Statement of Account No :917010012345678 for the period (From : 01-11-2026 To : 30-11-2026)</div><div>Savings Account</div>
` + table([{ t: 'Tran Date' }, { t: 'Chq No' }, { t: 'Particulars', w: '38%' }, { t: 'Debit', n: 1 }, { t: 'Credit', n: 1 }, { t: 'Balance', n: 1 }, { t: 'Init.<br>Br', n: 1 }], [['', '', 'OPENING BALANCE', '', '', L(open), ''], ...b.map(x => [dash(x.d), x.chq, x.desc, x.a < 0 ? L(-x.a) : '', x.a > 0 ? L(x.a) : '', L(x.bal), x.br]), ['', '', 'TRANSACTION TOTAL', L(-sum(t.filter(x => x.a < 0))), L(sum(t.filter(x => x.a > 0))), '', ''], ['', '', 'CLOSING BALANCE', '', '', L(close), '']]);
  add('B19-in-axis-branch-col', 'bank', html, t);
}
// ---------------- B20 Canada Scotiabank-style: Mon d dates, overdrawn balance trailing minus, opening balance row
{
  const open = 210.55;
  const t = [{ d: '2026-09-02', desc: 'Point of sale purchase SOBEYS #722 HALIFAX NS', a: -96.40 }, { d: '2026-09-03', desc: 'Bill payment ROGERS WIRELESS', a: -150.00 }, { d: '2026-09-08', desc: 'Payroll deposit ACME LTD', a: 1620.00 }, { d: '2026-09-15', desc: 'Interac e-Transfer from J MACDONALD', a: 35.00 }, { d: '2026-09-28', desc: 'Service charge', a: -16.95 }];
  const b = withBal(open, t), close = r2(open + sum(t));
  const md = i => { const { m, d } = D(i); return `${MON[m - 1]} ${d}`; };
  const html = `<h1>Sample Scotiabank-style</h1>${DISC}<div>Basic Banking Plan</div><div>Sep 1, 2026 to Sep 30, 2026</div>
` + table([{ t: 'Date' }, { t: 'Transactions', w: '45%' }, { t: 'Amounts<br>withdrawn ($)', n: 1 }, { t: 'Amounts<br>deposited ($)', n: 1 }, { t: 'Balance ($)', n: 1 }], [['Sep 1', 'Opening Balance', '', '', money(open)], ...b.map(x => [md(x.d), x.desc, x.a < 0 ? money(-x.a) : '', x.a > 0 ? money(x.a) : '', money(x.bal, { neg: 'trail' })]), ['Sep 30', 'Closing Balance', '', '', money(close)]]);
  add('B20-ca-scotia-trailing-minus-bal', 'bank', html, t);
}
// ---------------- B21 US bank: parentheses debits, balance, page 2 begins with "Balance Forward"
{
  const open = 640.00;
  const t = [];
  const items = [['DEBIT CARD PURCHASE PUBLIX #1123 TAMPA FL', -48.12], ['ACH DEPOSIT TAMPA GENERAL PAYROLL', 1450.00], ['ONLINE TRANSFER TO SAVINGS XXXX5521', -200.00], ['DEBIT CARD PURCHASE WAWA 5112 TAMPA FL', -31.60], ['CHECK #305', -120.00], ['ACH DEBIT TECO ENERGY BILL', -97.43]];
  for (let i = 0; i < 24; i++) t.push({ d: `2026-08-${p2(1 + i)}`, desc: items[i % 6][0], a: items[i % 6][1] });
  const b = withBal(open, t), close = r2(open + sum(t));
  const H = [{ t: 'Date' }, { t: 'Description', w: '60%' }, { t: 'Amount', n: 1 }, { t: 'Balance', n: 1 }];
  const row = x => [fmt.mmddyy(x.d), x.desc, money(x.a, { neg: 'paren' }), money(x.bal, { neg: 'paren' })];
  const html = `<h1>Sample Community Bank</h1>${DISC}<div>Statement Period 08/01/2026 - 08/31/2026</div><table class='sum'><tr><td>Beginning Balance</td><td class='n'>${money(open)}</td></tr><tr><td>Ending Balance</td><td class='n'>${money(close)}</td></tr></table>`
    + table(H, b.slice(0, 13).map(row)) + `<div class='m'>Continued on next page</div><div class='pb'></div><div>Sample Community Bank &nbsp; Page 2 of 2</div>`
    + table(H, [['', 'Balance Forward', '', money(b[12].bal)], ...b.slice(13).map(row)]);
  add('B21-us-paren-debits-balance-forward', 'bank', html, t);
}


// ======== batch 3: card charge-direction evidence
// ---------------- C12 clean variant of C03: two biller charges contain "ONLINE PAYMENT", one real payment
{
  const prev = 760.00;
  const t = [{ d: '2026-10-03', desc: 'PAYMENT THANK YOU', a: -760.00 }, { d: '2026-09-28', desc: 'SPECTRUM ONLINE PAYMENT 855-707-7328 TX', a: 79.99 }, { d: '2026-10-02', desc: 'ATMOS ENERGY ONLINE PAYMENT 888-286-6700 TX', a: 64.12 }, { d: '2026-10-09', desc: 'HEB #0412 AUSTIN TX', a: 102.75 }, { d: '2026-10-16', desc: 'TORCHYS TACOS AUSTIN TX', a: 24.30 }];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample Rewards Visa</h1>${DISC}<div>Statement Closing Date 10/24/2026 &nbsp; Billing Cycle 09/25/2026 - 10/24/2026</div><div>Credit Limit $4,000 &nbsp; Minimum Payment Due $35.00</div>
<table class='sum'><tr><td>Previous Balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>New Balance</td><td class='n'>$${money(close)}</td></tr></table>
<h2>Transactions</h2>` + table([{ t: 'Trans Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], t.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]));
  add('C12-us-card-two-biller-online-payment', 'card', html, t);
}
// ---------------- C13 payment descriptor without "payment" words (Apple-Card-like ACH transfer), one biller with ONLINE PAYMENT
{
  const prev = 420.00;
  const t = [{ d: '2026-10-05', desc: 'ACH DEPOSIT INTERNET TRANSFER FROM ACCOUNT ENDING IN 4410', a: -420.00 }, { d: '2026-10-07', desc: 'CITY OF AUSTIN UTILITIES ONLINE PAYMENT TX', a: 133.40 }, { d: '2026-10-12', desc: 'WHOLE FOODS MARKET AUSTIN TX', a: 58.21 }, { d: '2026-10-20', desc: 'UBER *TRIP HELP.UBER.COM CA', a: 17.65 }];
  const close = r2(prev + sum(t));
  const html = `<h1>Sample Cash Back Card</h1>${DISC}<div>Statement period 09/26/2026 - 10/25/2026</div><div>Credit limit $6,000 &nbsp; Minimum payment due $25.00</div>
<table class='sum'><tr><td>Previous balance</td><td class='n'>$${money(prev)}</td></tr><tr><td>New balance</td><td class='n'>$${money(close)}</td></tr></table>
` + table([{ t: 'Date' }, { t: 'Description', w: '65%' }, { t: 'Amount', n: 1 }], t.map(x => [fmt.mmdd(x.d), x.desc, money(x.a)]));
  add('C13-us-card-ach-payment-biller', 'card', html, t);
}

fs.writeFileSync(OUT + 'index.json', JSON.stringify(cases, null, 1));
console.log('wrote', cases.length, 'cases');
