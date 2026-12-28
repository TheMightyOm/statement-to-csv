// cert24 synthetic statements. Every bank, name and number is invented test data.
import { doc, esc, money, fmtD, withBalances, sum, R, table } from './lib.mjs';
const out = [];
const add = (name, html, rows, o = {}) => out.push({ name, html, rows: rows.map(r => ({ date: r.date, amt: r.amt })), ...o });
const T = (s) => `<div class="muted">SAMPLE STATEMENT - TEST DATA ONLY - NOT A REAL BANK</div>${s}`;

// ---------------------------------------------------------------- S01 UK, HSBC-like, two pages, date once a day, balance at end of day, BF/CF
function ukDaily(name, opts = {}) {
  const opening = 1842.17;
  const rows = withBalances([
    R('2026-03-02', 'DD THAMES WATER', -38.50), R('2026-03-02', 'VIS TESCO STORES 2041 LONDON', -54.23),
    R('2026-03-03', 'CR ACME LTD SALARY', 2450.00), R('2026-03-03', 'SO MR J SMITH RENT', -950.00),
    R('2026-03-05', ')))  PRET A MANGER', -6.85), R('2026-03-06', 'BP BRITISH GAS', -72.10), R('2026-03-06', 'VIS AMAZON.CO.UK*2K4', -23.99),
    R('2026-03-09', 'ATM CASH NOTEMACHINE', -40.00), R('2026-03-10', 'TFR FROM SAVINGS 40112233', 300.00), R('2026-03-11', 'DD COUNCIL TAX', -145.00),
    R('2026-03-12', 'VIS SAINSBURYS S/MKTS', -61.47), R('2026-03-13', 'CR HMRC TAX REFUND', 214.60), R('2026-03-16', 'DD VODAFONE LTD', -25.00),
    R('2026-03-16', 'VIS SHELL GARAGE', -58.12), R('2026-03-18', 'BP DVLA VEHICLE TAX', -15.75), R('2026-03-20', 'CHQ 100234', -120.00),
    R('2026-03-23', 'VIS NETFLIX.COM', -10.99), R('2026-03-25', 'CR INTEREST', 0.42), R('2026-03-27', 'DD TV LICENCE MBP', -13.25), R('2026-03-30', 'VIS WAITROSE 812', -44.30),
  ], opening);
  const closing = rows[rows.length - 1].bal;
  const pin = rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0), pout = -rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0);
  const cols = [{ h: 'Date', w: '62px' }, { h: 'Payment type and details' }, { h: 'Paid out', cls: 'n' }, { h: 'Paid in', cls: 'n' }, { h: 'Balance', cls: 'n' }];
  const body = (list, bf, cf) => {
    let html = `<table><tr>${cols.map(c => `<th class="${c.cls || ''}" style="${c.w ? 'width:' + c.w : ''}">${c.h}</th>`).join('')}</tr>`;
    html += `<tr><td>${fmtD(list[0].date, 'DD Mon YY')}</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="n">${money(bf)}</td></tr>`;
    list.forEach((r, i) => {
      const firstOfDay = i === 0 || list[i - 1].date !== r.date, lastOfDay = i === list.length - 1 || list[i + 1].date !== r.date;
      const [type, ...rest] = r.desc.split(' ');
      html += `<tr><td>${firstOfDay && i > 0 ? fmtD(r.date, 'DD Mon YY') : ''}</td><td><span style="display:inline-block;width:34px">${esc(type)}</span>${esc(rest.join(' ').trim())}</td><td class="n">${r.amt < 0 ? money(r.amt) : ''}</td><td class="n">${r.amt > 0 ? money(r.amt) : ''}</td><td class="n">${lastOfDay ? money(r.bal) : ''}</td></tr>`;
    });
    if (cf != null) html += `<tr><td></td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="n">${money(cf)}</td></tr>`;
    return html + '</table>';
  };
  const p1 = rows.slice(0, 10), p2 = rows.slice(10);
  const html = doc(T(`<h1>Westmoor Bank plc</h1><div>Your Bank Account details</div><div class="muted">Sort Code 40-11-22 &nbsp; Account Number 12345678</div>
  <div>Statement period 1 March to 31 March 2026</div>
  <table class="box" style="width:300px"><tr><td>Opening Balance</td><td class="n">£${money(opening)}</td></tr><tr><td>Payments In</td><td class="n">£${money(pin)}</td></tr><tr><td>Payments Out</td><td class="n">£${money(pout)}</td></tr><tr><td>Closing Balance</td><td class="n">£${money(closing)}</td></tr></table>
  <h2>Your Bank Account details</h2>${opts.note ? `<div>${opts.note}</div>` : ''}
  ${body(p1, opening, p1[p1.length - 1].bal)}<div class="small">Page 1 of 2</div>
  <div class="pb"><h2>Your Bank Account details (continued)</h2>${body(p2, p1[p1.length - 1].bal, null)}
  <div class="small">Page 2 of 2. Westmoor Bank plc is authorised by the Prudential Regulation Authority.</div></div>`));
  // day-dated rows: the first row of page 1 carries the BF date, so the first txn has no printed date: same day
  add(name, html, rows, opts.extra || {});
}
ukDaily('S01-uk-hsbc-like-daily-bf-cf');
ukDaily('S24-uk-pending-note-above-table', { note: 'Pending card payments are not shown', extra: { probe: 'pending note above the first page table' } });

// ---------------------------------------------------------------- S03 Barclays-like, wrapped descriptions, start/end balance rows
{
  const opening = 612.40;
  const rows = withBalances([
    R('2026-03-02', 'Card Payment to Tesco Stores 3301 On 28 Feb', -23.18), R('2026-03-02', 'Direct Debit to Octopus Energy Ref: 99812233', -86.00),
    R('2026-03-04', 'Bill Payment from J Patel Ref: Rent Share', 425.00), R('2026-03-06', 'Card Payment to Costa Coffee On 05 Mar', -3.95),
    R('2026-03-09', 'Received From Northfield Payroll Ltd Salary', 1987.33), R('2026-03-10', 'Standing Order to Savings Ref: Pot', -200.00),
    R('2026-03-13', 'Card Payment to Trainline.com On 12 Mar', -41.20), R('2026-03-17', 'Direct Debit to EE Limited Ref: Q5521', -32.00),
    R('2026-03-20', 'Cash Machine Withdrawal Barclays Bank On 20 Mar', -60.00), R('2026-03-24', 'Refund From Asos.com', 19.99),
    R('2026-03-27', 'Card Payment to Uber Trip On 26 Mar', -12.47), R('2026-03-31', 'Interest Paid Gross', 0.18),
  ], opening);
  const closing = rows[rows.length - 1].bal;
  let t = `<table><tr><th style="width:52px">Date</th><th>Description</th><th class="n">Money out</th><th class="n">Money in</th><th class="n">Balance</th></tr>
  <tr><td>1 Mar</td><td>Start balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>`;
  for (const r of rows) {
    const m = r.desc.match(/^(.*?)( On \d.*| Ref: .*)?$/);
    t += `<tr><td>${fmtD(r.date, 'D Mon')}</td><td>${esc(m[1])}${m[2] ? `<br>${esc(m[2].trim())}` : ''}</td><td class="n">${r.amt < 0 ? money(r.amt) : ''}</td><td class="n">${r.amt > 0 ? money(r.amt) : ''}</td><td class="n">${money(r.bal)}</td></tr>`;
  }
  t += `<tr><td>31 Mar</td><td>End balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>`;
  add('S03-uk-barclays-like-wrapped', doc(T(`<h1>Harbour Bank UK</h1><div>Personal Current Account</div><div>1 Mar - 31 Mar 2026</div><div class="muted">Sort code 20-00-00 Account 11223344</div>
  <h2>Your transactions</h2>${t}<div class="small">Harbour Bank UK PLC. Registered in England.</div>`)), rows.map(r => ({ ...r })), { descCheck: rows.map(r => r.desc) });
}

// ---------------------------------------------------------------- S04 Lloyds-like: Money In before Money Out, Type column, "Balance on" summary
{
  const opening = 2310.05;
  const rows = withBalances([
    R('2026-03-02', 'NORTHGATE COUNCIL', -132.00, { type: 'DD' }), R('2026-03-03', 'SAINSBURYS SACAT 0401', -45.66, { type: 'DEB' }),
    R('2026-03-04', 'BLUEWAVE LTD WAGES', 2240.18, { type: 'BGC' }), R('2026-03-04', 'L PEARSON', -50.00, { type: 'FPO' }),
    R('2026-03-09', 'A KHAN DINNER', 18.50, { type: 'FPI' }), R('2026-03-11', 'MORTGAGE PAYMENT', -1104.33, { type: 'DD' }),
    R('2026-03-14', 'AMAZON PRIME*RT55', -8.99, { type: 'DEB' }), R('2026-03-18', 'CLUB LLOYDS FEE', -3.00, { type: 'CHG' }),
    R('2026-03-21', 'SAVINGS TRANSFER', -150.00, { type: 'SO' }), R('2026-03-26', 'CASHBACK REWARD', 4.20, { type: 'FPI' }),
  ], opening);
  const closing = rows[rows.length - 1].bal;
  const mi = rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0), mo = -rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0);
  const t = table([{ h: 'Date', f: r => fmtD(r.date, 'DD Mon YY') }, { h: 'Description', f: r => esc(r.desc) }, { h: 'Type', f: r => r.type },
    { h: 'Money In (£)', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : '' }, { h: 'Money Out (£)', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : '' }, { h: 'Balance (£)', cls: 'n', f: r => money(r.bal) }], rows);
  add('S04-uk-lloyds-like-in-before-out', doc(T(`<h1>Marlow Savings Bank</h1><div>Classic Account</div><div class="muted">Sort code 30-90-90 Account number 00112233</div>
  <table class="box" style="width:330px"><tr><td>Balance on 01 March 2026</td><td class="n">£${money(opening)}</td></tr><tr><td>Money In</td><td class="n">£${money(mi)}</td></tr><tr><td>Money Out</td><td class="n">£${money(mo)}</td></tr><tr><td>Balance on 31 March 2026</td><td class="n">£${money(closing)}</td></tr></table>
  <h2>Your Transactions</h2>${t}`)), rows);
}

// ---------------------------------------------------------------- S05 Chase-like sections, positive amounts, no balance column, two pages
{
  const opening = 3120.44;
  const dep = [R('2026-03-02', 'Payroll Acme Corp PPD ID: 1234567890', 2050.00), R('2026-03-16', 'Payroll Acme Corp PPD ID: 1234567890', 2050.00), R('2026-03-20', 'Zelle Payment From J Smith Wfct0Abc12', 25.00)];
  const chk = [R('2026-03-05', 'Check 1021', -150.00, { no: '1021' }), R('2026-03-19', 'Check 1022', -80.00, { no: '1022' })];
  const atm = [R('2026-03-03', 'Card Purchase 03/02 Whole Foods Austin TX Card 1234', -84.12), R('2026-03-04', 'Card Purchase 03/03 Shell Oil 5743 Austin TX Card 1234', -45.10),
    R('2026-03-09', 'ATM Withdrawal 03/09 1000 Congress Ave Austin TX Card 1234', -100.00), R('2026-03-12', 'Card Purchase 03/11 Amazon.com*2K4 Amzn.com/Bill WA Card 1234', -37.99),
    R('2026-03-22', 'Card Purchase 03/21 H-E-B #123 Austin TX Card 1234', -112.40), R('2026-03-27', 'Recurring Card Purchase 03/26 Netflix.com CA Card 1234', -15.49)];
  const elec = [R('2026-03-01', 'Austin Energy Utility Bill PPD ID: 7460001', -132.55), R('2026-03-05', 'Chase Credit Crd Autopay PPD ID: 4760039224', -640.00),
    R('2026-03-15', 'Zelle Payment To Landlord Jpm99Ak1', -1450.00), R('2026-03-28', 'Geico Insurance PPD ID: 1234', -98.20)];
  const fee = [R('2026-03-31', 'Monthly Service Fee', -12.00)];
  const all = [...dep, ...chk, ...atm, ...elec, ...fee];
  const closing = Math.round((opening + sum(all)) * 100) / 100;
  const sec = (title, list, cont) => `<h2>${title}${cont ? ' (continued)' : ''}</h2>` + table([{ h: 'DATE', w: '60px', f: r => fmtD(r.date, 'MD') }, { h: 'DESCRIPTION', f: r => esc(r.desc) }, { h: 'AMOUNT', cls: 'n', f: r => '$' + money(r.amt) }], list);
  const tot = (label, list) => `<table><tr><td><b>Total ${label}</b></td><td class="n"><b>$${money(sum(list))}</b></td></tr></table>`;
  const html = doc(T(`<h1>Lone Star National Bank</h1><div>March 1, 2026 through March 31, 2026</div><div class="muted">Primary Account: 000000123456789</div>
  <h2>CHECKING SUMMARY &nbsp; Total Checking</h2><table class="box" style="width:420px"><tr><td></td><td class="n">INSTANCES</td><td class="n">AMOUNT</td></tr>
  <tr><td>Beginning Balance</td><td></td><td class="n">$${money(opening)}</td></tr><tr><td>Deposits and Additions</td><td class="n">3</td><td class="n">${money(sum(dep))}</td></tr>
  <tr><td>Checks Paid</td><td class="n">2</td><td class="n">-${money(sum(chk))}</td></tr><tr><td>ATM &amp; Debit Card Withdrawals</td><td class="n">6</td><td class="n">-${money(sum(atm))}</td></tr>
  <tr><td>Electronic Withdrawals</td><td class="n">4</td><td class="n">-${money(sum(elec))}</td></tr><tr><td>Fees</td><td class="n">1</td><td class="n">-${money(sum(fee))}</td></tr>
  <tr><td>Ending Balance</td><td class="n">16</td><td class="n">$${money(closing)}</td></tr></table>
  ${sec('DEPOSITS AND ADDITIONS', dep)}${tot('Deposits and Additions', dep)}
  <h2>CHECKS PAID</h2>${table([{ h: 'CHECK NO.', f: r => r.no }, { h: 'DATE PAID', f: r => fmtD(r.date, 'MD') }, { h: 'AMOUNT', cls: 'n', f: r => '$' + money(r.amt) }], chk, { style: 'width:340px' })}${tot('Checks Paid', chk)}
  ${sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm.slice(0, 4))}<div class="small">Page 1 of 2</div>
  <div class="pb">${sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm.slice(4), true)}${tot('ATM &amp; Debit Card Withdrawals', atm)}
  ${sec('ELECTRONIC WITHDRAWALS', elec)}${tot('Electronic Withdrawals', elec)}${sec('FEES', fee)}${tot('Fees', fee)}
  <h2>DAILY ENDING BALANCE</h2><table style="width:420px"><tr><th>DATE</th><th class="n">AMOUNT</th><th>DATE</th><th class="n">AMOUNT</th></tr>
  <tr><td>03/01</td><td class="n">2,987.89</td><td>03/12</td><td class="n">3,412.11</td></tr><tr><td>03/02</td><td class="n">5,037.89</td><td>03/31</td><td class="n">${money(closing)}</td></tr></table>
  <div class="small">Page 2 of 2</div></div>`));
  add('S05-us-chase-like-sections-2pages', html, [...dep, ...chk, ...atm, ...elec, ...fee]);
}

// ---------------------------------------------------------------- S06 BofA-like signed amounts, sections, ledger balance grid
{
  const opening = 845.12;
  const dep = [R('2026-03-06', 'MOBILE DEPOSIT REF NUMBER :608110', 300.00), R('2026-03-13', 'GUSTO DES:PAYROLL ID:7781 INDN:DOE CO ID:9XX PPD', 1612.77), R('2026-03-27', 'GUSTO DES:PAYROLL ID:7781 INDN:DOE CO ID:9XX PPD', 1612.77)];
  const wd = [R('2026-03-02', 'CHECKCARD 0301 TRADER JOES #552 SEATTLE WA', -64.31), R('2026-03-03', 'PSE&amp;G DES:UTIL PYMT ID:442 PPD', -91.40), R('2026-03-10', 'BKOFAMERICA ATM 03/10 #000123 WITHDRWL SEATTLE', -200.00),
    R('2026-03-15', 'ZELLE TRANSFER TO RIVERA M CONF# 9k2', -700.00), R('2026-03-23', 'CHECKCARD 0322 SPOTIFY USA', -11.99), R('2026-03-29', 'Online Banking transfer to SAV 4411 Confirmation# 1', -250.00)];
  const chks = [R('2026-03-18', 'Check 304', -125.00, { no: '304' })];
  const fees = [R('2026-03-31', 'Monthly Maintenance Fee', -4.95)];
  const closing = Math.round((opening + sum([...dep, ...wd, ...chks, ...fees])) * 100) / 100;
  const sec = (title, list, totLabel) => `<h2>${title}</h2>` + table([{ h: 'Date', w: '70px', f: r => fmtD(r.date, 'MDYY') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => (r.amt < 0 ? '-' : '') + money(r.amt) }], list) + `<table><tr><td><b>${totLabel}</b></td><td class="n"><b>${sum(list) < 0 ? '-' : ''}$${money(sum(list))}</b></td></tr></table>`;
  const html = doc(T(`<h1>Cascade Bank</h1><div>Your Advantage Plus Banking</div><div>for March 1, 2026 to March 31, 2026</div><div class="muted">Account number: 0000 1111 2222</div>
  <h2>Account summary</h2><table class="box" style="width:420px"><tr><td>Beginning balance on March 1, 2026</td><td class="n">$${money(opening)}</td></tr><tr><td>Deposits and other credits</td><td class="n">${money(sum(dep))}</td></tr>
  <tr><td>Withdrawals and other debits</td><td class="n">-${money(sum(wd))}</td></tr><tr><td>Checks</td><td class="n">-${money(sum(chks))}</td></tr><tr><td>Service fees</td><td class="n">-${money(sum(fees))}</td></tr><tr><td><b>Ending balance on March 31, 2026</b></td><td class="n"><b>$${money(closing)}</b></td></tr></table>
  ${sec('Deposits and other credits', dep, 'Total deposits and other credits')}${sec('Withdrawals and other debits', wd, 'Total withdrawals and other debits')}
  <h2>Checks</h2>${table([{ h: 'Date', f: r => fmtD(r.date, 'MDYY') }, { h: 'Check #', f: r => r.no }, { h: 'Amount', cls: 'n', f: r => '-' + money(r.amt) }], chks, { style: 'width:340px' })}<table><tr><td><b>Total checks</b></td><td class="n"><b>-$125.00</b></td></tr></table>
  ${sec('Service fees', fees, 'Total service fees')}
  <h2>Daily ledger balances</h2><table style="width:440px"><tr><th>Date</th><th class="n">Balance ($)</th><th>Date</th><th class="n">Balance($)</th></tr><tr><td>03/02</td><td class="n">780.81</td><td>03/18</td><td class="n">1,321.47</td></tr></table>`));
  add('S06-us-bofa-like-signed-sections', html, [...dep, ...wd, ...chks, ...fees]);
}

// ---------------------------------------------------------------- S07 Wells-like: Check Number column, ending daily balance, Totals row
{
  const opening = 1502.33;
  const rows = withBalances([
    R('2026-03-02', 'Purchase authorized on 02/28 Safeway #1711 Portland OR S386059', -58.22), R('2026-03-02', 'Recurring Payment authorized on 03/01 Comcast 800-266-2278 PA', -89.99),
    R('2026-03-04', 'Deposit', 400.00, { no: '' }), R('2026-03-05', 'Check', -275.00, { no: '1487' }), R('2026-03-09', 'Acme Payroll Dir Dep 260309 xxxxx4410 Doe, Jane', 1880.12),
    R('2026-03-09', 'ATM Withdrawal authorized on 03/08 1300 SW 5th Ave Portland OR', -60.00), R('2026-03-17', 'Online Transfer to Doe J Way2Save xxxxxx8890 Ref #Ib0abc', -300.00),
    R('2026-03-23', 'Purchase Return authorized on 03/22 Target T-1234 Portland OR', 22.15), R('2026-03-30', 'Monthly Service Fee', -10.00),
  ], opening);
  const closing = rows[rows.length - 1].bal;
  let t = `<table><tr><th style="width:42px">Date</th><th style="width:48px">Check Number</th><th>Description</th><th class="n">Deposits/ Additions</th><th class="n">Withdrawals/ Subtractions</th><th class="n">Ending daily balance</th></tr>`;
  rows.forEach((r, i) => { const last = i === rows.length - 1 || rows[i + 1].date !== r.date; const [m, d] = r.date.slice(5).split('-').map(Number);
    t += `<tr><td>${m}/${d}</td><td>${r.no || ''}</td><td>${esc(r.desc)}</td><td class="n">${r.amt > 0 ? money(r.amt) : ''}</td><td class="n">${r.amt < 0 ? money(r.amt) : ''}</td><td class="n">${last ? money(r.bal) : ''}</td></tr>`; });
  t += `<tr><td colspan="3">Ending balance on 3/31</td><td></td><td></td><td class="n">${money(closing)}</td></tr><tr><td colspan="3"><b>Totals</b></td><td class="n"><b>$${money(rows.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0))}</b></td><td class="n"><b>$${money(-rows.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0))}</b></td><td></td></tr></table>`;
  add('S07-us-wells-like-check-col-daily', doc(T(`<h1>Columbia River Bank</h1><div>Everyday Checking</div><div>Statement period activity summary: March 1, 2026 - March 31, 2026</div>
  <table class="box" style="width:340px"><tr><td>Beginning balance on 3/1</td><td class="n">$${money(opening)}</td></tr><tr><td>Ending balance on 3/31</td><td class="n">$${money(closing)}</td></tr></table>
  <h2>Transaction history</h2>${t}`)), rows);
}

// ---------------------------------------------------------------- S08 Capital-One-like card: cardholder groups, "- $500.00" payments
{
  const prev = 1240.55;
  const pay = [R('2026-03-08', 'CAPITAL ONE MOBILE PYMT', 500.00), R('2026-03-22', 'CREDIT-CASH BACK REWARD', 25.00)];
  const tx = [R('2026-02-27', 'STARBUCKS STORE 01234 DENVER CO', -6.45), R('2026-03-01', 'KING SOOPERS #0012 DENVER CO', -122.81), R('2026-03-03', 'UBER *TRIP HELP.UBER.COM CA', -18.20),
    R('2026-03-10', 'DELTA AIR 0062345678901 ATLANTA GA', -412.60), R('2026-03-14', 'AMZN Mktp US*2K4AB1 Amzn.com/bill WA', -54.99), R('2026-03-19', 'CHEWY.COM 800-672-4399 FL', -48.17)];
  const tx2 = [R('2026-03-05', 'SHELL OIL 57444 BOULDER CO', -51.02), R('2026-03-18', 'TARGET 00012345 DENVER CO', -33.86)];
  const interest = 18.42;
  const all = [...pay, ...tx, ...tx2, R('2026-03-24', 'Interest Charge on Purchases', -interest)];
  const newBal = Math.round((prev - sum(all)) * 100) / 100;
  const tbl = (list, neg) => table([{ h: 'Trans Date', w: '58px', f: r => fmtD(r.date, 'Mon D') }, { h: 'Post Date', w: '58px', f: r => fmtD(r.date, 'Mon D') }, { h: 'Description', f: r => esc(r.desc) }, { h: 'Amount', cls: 'n', f: r => (neg ? '- ' : '') + '$' + money(r.amt) }], list);
  const html = doc(T(`<h1>Summit Card Bank</h1><div>Quicksilver Card | Visa Signature ending in 4417</div><div>Feb 25, 2026 - Mar 24, 2026 | 28 days in Billing Cycle</div>
  <table class="box" style="width:100%;white-space:nowrap"><tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
  <tr><td>$${money(prev)}</td><td>- $500.00</td><td>- $25.00</td><td>+ $${money(-sum([...tx, ...tx2]))}</td><td>+ $0.00</td><td>+ $0.00</td><td>+ $${money(interest)}</td><td>= $${money(newBal)}</td></tr></table>
  <table class="box" style="width:300px"><tr><td>Payment Due Date</td><td class="n">Apr 18, 2026</td></tr><tr><td>Minimum Payment Due</td><td class="n">$35.00</td></tr><tr><td>Credit Limit</td><td class="n">$5,000.00</td></tr><tr><td>Available Credit</td><td class="n">$${money(5000 - newBal)}</td></tr></table>
  <h2>Transactions</h2><div><b>JANE DOE #4417: Payments, Credits and Adjustments</b></div>${tbl(pay, true)}
  <div><b>JANE DOE #4417: Transactions</b></div>${tbl(tx, false)}<div><b>JOHN DOE #9902: Transactions</b></div>${tbl(tx2, false)}
  <table><tr><td><b>Total Transactions for This Period</b></td><td class="n"><b>$${money(-sum([...tx, ...tx2]))}</b></td></tr></table>
  <h2>Fees</h2><table><tr><td>Total Fees for This Period</td><td class="n">$0.00</td></tr></table>
  <h2>Interest Charged</h2><table><tr><td>Interest Charge on Purchases</td><td class="n">$${money(interest)}</td></tr><tr><td>Interest Charge on Cash Advances</td><td class="n">$0.00</td></tr><tr><td><b>Total Interest for This Period</b></td><td class="n"><b>$${money(interest)}</b></td></tr></table>
  <h2>Totals Year-to-Date</h2><table><tr><td>Total Fees charged in 2026</td><td class="n">$0.00</td></tr><tr><td>Total Interest charged in 2026</td><td class="n">$31.07</td></tr></table>
  <h2>Interest Charge Calculation</h2><table><tr><th>Type of Balance</th><th>Annual Percentage Rate (APR)</th><th class="n">Balance Subject to Interest Rate</th><th class="n">Interest Charge</th></tr><tr><td>Purchases</td><td>29.99%</td><td class="n">$824.10</td><td class="n">$${money(interest)}</td></tr><tr><td>Cash Advances</td><td>29.99%</td><td class="n">$0.00</td><td class="n">$0.00</td></tr></table>`));
  add('S08-us-capone-like-card-groups', html, [...pay, ...tx, ...tx2, R('2026-03-24', 'Interest', -interest)], { card: true });
}

// ---------------------------------------------------------------- S09 Amex-like: Payments / Credits / New Charges, -$ payments, "=" new balance
{
  const prev = 2210.00;
  const pays = [R('2026-03-04', 'MOBILE PAYMENT - THANK YOU', 2210.00)];
  const credits = [R('2026-03-12', 'NORDSTROM #0427 SEATTLE WA', 89.00)];
  const charges = [R('2026-02-21', 'BLUE BOTTLE COFFEE OAKLAND CA', -7.25), R('2026-02-24', 'LYFT *RIDE TUE 8PM SAN FRANCISCO CA', -23.40), R('2026-03-02', 'WHOLEFDS OAK 10111 OAKLAND CA', -156.32),
    R('2026-03-07', 'MARRIOTT SAN DIEGO DOWNTOWN SAN DIEGO CA', -688.14), R('2026-03-11', 'NORDSTROM #0427 SEATTLE WA', -89.00), R('2026-03-16', 'APPLE.COM/BILL 866-712-7753 CA', -2.99)];
  const fees = [R('2026-03-18', 'Annual Membership Fee', -250.00)];
  const newBal = Math.round((prev - sum([...pays, ...credits, ...charges, ...fees])) * 100) / 100;
  const tbl = (list, neg) => table([{ h: 'Date', w: '70px', f: r => fmtD(r.date, 'MDYY') + '*' }, { h: 'Description', f: r => esc(r.desc) }, { h: 'Amount', cls: 'n', f: r => (neg ? '-$' : '$') + money(r.amt) }], list);
  const html = doc(T(`<h1>Meridian Express</h1><div>Gold Card</div><div>Closing Date 03/20/26 &nbsp; Account Ending 7-31009</div>
  <h2>Account Summary</h2><table class="box" style="width:300px"><tr><td>Previous Balance</td><td class="n">$${money(prev)}</td></tr><tr><td>Payments/Credits</td><td class="n">-$${money(2299)}</td></tr>
  <tr><td>New Charges</td><td class="n">+$${money(-sum(charges))}</td></tr><tr><td>Fees</td><td class="n">+$250.00</td></tr><tr><td>Interest Charged</td><td class="n">+$0.00</td></tr><tr><td><b>New Balance</b></td><td class="n"><b>=$${money(newBal)}</b></td></tr>
  <tr><td>Minimum Payment Due</td><td class="n">$${money(newBal)}</td></tr><tr><td>Payment Due Date</td><td class="n">04/14/26</td></tr></table>
  <h2>Payments</h2><div class="small">Details</div>${tbl(pays, true)}<table><tr><td><b>Total Payments</b></td><td class="n"><b>-$${money(2210)}</b></td></tr></table>
  <h2>Credits</h2>${tbl(credits, true)}<table><tr><td><b>Total Credits</b></td><td class="n"><b>-$89.00</b></td></tr></table>
  <h2>New Charges</h2>${tbl(charges, false)}<table><tr><td><b>Total New Charges</b></td><td class="n"><b>$${money(-sum(charges))}</b></td></tr></table>
  <h2>Fees</h2>${tbl(fees, false)}<table><tr><td><b>Total Fees for this Period</b></td><td class="n"><b>$250.00</b></td></tr></table>
  <h2>Interest Charged</h2><table><tr><td><b>Total Interest Charged for this Period</b></td><td class="n"><b>$0.00</b></td></tr></table>
  <div class="small">* Indicates posting date</div><h2>2026 Fees and Interest Totals Year-to-Date</h2><table><tr><td>Total Fees in 2026</td><td class="n">$250.00</td></tr><tr><td>Total Interest in 2026</td><td class="n">$0.00</td></tr></table>`));
  add('S09-us-amex-like-sections', html, [...pays, ...credits, ...charges, ...fees], { card: true });
}

// ---------------------------------------------------------------- S10 Discover-like: Category column, interest table, YTD totals
{
  const prev = 612.88;
  const rows = [R('2026-03-01', 'INTERNET PAYMENT - THANK YOU', 612.88), R('2026-02-26', 'PANERA BREAD #600 COLUMBUS OH', -14.27, { cat: 'Restaurants' }), R('2026-03-02', 'KROGER #423 COLUMBUS OH', -88.04, { cat: 'Supermarkets' }),
    R('2026-03-06', 'SPEEDWAY 0554 COLUMBUS OH', -41.75, { cat: 'Gasoline' }), R('2026-03-12', 'BEST BUY 00012 COLUMBUS OH', -329.99, { cat: 'Merchandise' }),
    R('2026-03-15', 'BEST BUY 00012 COLUMBUS OH RETURN', 49.99, { cat: 'Merchandise' }), R('2026-03-19', 'HULU 877-8244858 CA', -17.99, { cat: 'Services' }), R('2026-03-22', 'CASHBACK BONUS REDEMPTION PYMT/STMT CRDT', 10.00, { cat: 'Awards' })];
  const newBal = Math.round((prev - sum(rows)) * 100) / 100;
  const t = table([{ h: 'Trans. date', w: '52px', f: r => fmtD(r.date, 'MD') }, { h: 'Description', f: r => esc(r.desc) }, { h: 'Category', f: r => r.cat || 'Payments and Credits' }, { h: 'Amount', cls: 'n', f: r => (r.amt > 0 ? '-' : '') + '$' + money(r.amt) }], rows);
  add('S10-us-discover-like-category', doc(T(`<h1>Lakeshore Card</h1><div>Open Date: Feb 24, 2026 - Close Date: Mar 23, 2026</div><div class="muted">Account ending in 6620</div>
  <h2>Account Summary</h2><table class="box" style="width:320px"><tr><td>Previous Balance</td><td class="n">$${money(prev)}</td></tr><tr><td>Payments and Credits</td><td class="n">-$${money(672.87)}</td></tr><tr><td>Purchases</td><td class="n">+$${money(492.04)}</td></tr>
  <tr><td>Interest Charged</td><td class="n">+$0.00</td></tr><tr><td><b>New Balance</b></td><td class="n"><b>$${money(newBal)}</b></td></tr><tr><td>Minimum Payment Due</td><td class="n">$35.00</td></tr><tr><td>Payment Due Date</td><td class="n">April 19, 2026</td></tr><tr><td>Credit Line</td><td class="n">$8,000</td></tr></table>
  <h2>Transactions</h2>${t}
  <h2>Fees and Interest Charged</h2><table><tr><td>Total Fees for this Period</td><td class="n">$0.00</td></tr><tr><td>Total Interest for this Period</td><td class="n">$0.00</td></tr></table>
  <h2>2026 Totals Year-to-Date</h2><table><tr><td>Total fees charged in 2026</td><td class="n">$29.00</td></tr><tr><td>Total interest charged in 2026</td><td class="n">$45.67</td></tr></table>
  <h2>Interest Charge Calculation</h2><table><tr><th>Type of Balance</th><th>Annual Percentage Rate (APR)</th><th class="n">Balance Subject to Interest Rate</th><th class="n">Interest Charge</th></tr><tr><td>Purchases</td><td>22.99% V</td><td class="n">$0.00</td><td class="n">$0.00</td></tr><tr><td>Cash Advances</td><td>29.99% V</td><td class="n">$0.00</td><td class="n">$0.00</td></tr></table>`)), rows, { card: true });
}

// ---------------------------------------------------------------- S11 RBC-like Canada: day-once dates, opening/closing rows, ($) headings
{
  const opening = 4210.66;
  const rows = withBalances([
    R('2026-03-02', 'Online Banking payment - 4821 HYDRO ONE', -144.30), R('2026-03-02', 'Interac purchase - 3341 LOBLAWS 1123', -67.42), R('2026-03-04', 'Payroll Deposit MAPLE TECH INC', 2615.40),
    R('2026-03-06', 'e-Transfer sent J TREMBLAY', -80.00), R('2026-03-06', 'Monthly fee', -4.00), R('2026-03-11', 'Insurance MANULIFE', -61.25), R('2026-03-16', 'e-Transfer received A SINGH', 150.00),
    R('2026-03-18', 'Contactless Interac purchase - 1180 TIM HORTONS', -3.89), R('2026-03-23', 'Cheque - 117', -900.00), R('2026-03-30', 'Online transfer to deposit account-0912', -500.00),
  ], opening);
  const closing = rows[rows.length - 1].bal;
  let t = `<table><tr><th style="width:50px">Date</th><th>Description</th><th class="n">Cheques &amp; Debits ($)</th><th class="n">Deposits &amp; Credits ($)</th><th class="n">Balance ($)</th></tr><tr><td>1 Mar</td><td>Opening Balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>`;
  rows.forEach((r, i) => { const first = i === 0 || rows[i - 1].date !== r.date, last = i === rows.length - 1 || rows[i + 1].date !== r.date;
    t += `<tr><td>${first ? fmtD(r.date, 'D Mon') : ''}</td><td>${esc(r.desc)}</td><td class="n">${r.amt < 0 ? money(r.amt) : ''}</td><td class="n">${r.amt > 0 ? money(r.amt) : ''}</td><td class="n">${last ? money(r.bal) : ''}</td></tr>`; });
  t += `<tr><td>31 Mar</td><td>Closing Balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>`;
  add('S11-ca-rbc-like-chequing', doc(T(`<h1>Northern Maple Bank</h1><div>Your account statement</div><div>From March 1, 2026 to March 31, 2026</div><div class="muted">Day to Day Banking - Chequing account 01234-5678901</div>
  <table class="box" style="width:330px"><tr><td>Your opening balance on March 1, 2026</td><td class="n">$${money(opening)}</td></tr><tr><td>Total deposits into your account</td><td class="n">+ ${money(2765.40)}</td></tr><tr><td>Total withdrawals from your account</td><td class="n">- ${money(1760.86)}</td></tr><tr><td>Your closing balance on March 31, 2026</td><td class="n">= $${money(closing)}</td></tr></table>
  <h2>Details of your account activity</h2>${t}`)), rows);
}

// ---------------------------------------------------------------- S12 TD-like Canada: date column after the amounts (documented limit)
{
  const opening = 1200.00;
  const rows = withBalances([R('2026-03-03', 'TFR-TO C/C', -300.00), R('2026-03-05', 'PAY ACME LTD', 1450.55), R('2026-03-09', 'BELL CANADA BPY', -88.13), R('2026-03-12', 'POS PURCHASE METRO 0412', -45.60), R('2026-03-20', 'MONTHLY ACCOUNT FEE', -16.95), R('2026-03-27', 'SEND E-TFR ***Wq7', -120.00)], opening);
  const t = table([{ h: 'DESCRIPTION', f: r => r.desc }, { h: 'WITHDRAWALS', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : '' }, { h: 'DEPOSITS', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : '' }, { h: 'DATE', f: r => fmtD(r.date, 'Mon D').toUpperCase().replace(' ', '') }, { h: 'BALANCE', cls: 'n', f: r => money(r.bal) }],
    [{ raw: `<tr><td>BALANCE FORWARD</td><td></td><td></td><td>MAR01</td><td class="n">${money(opening)}</td></tr>` }, ...rows]);
  add('S12-ca-td-like-date-after-amounts', doc(T(`<h1>Dominion Trust Bank</h1><div>STATEMENT OF ACCOUNT</div><div>Statement Period: Mar 01/26 - Mar 31/26</div><div class="muted">Everyday Chequing Account 1234-5678901</div>${t}`)), rows, { limit: 'date after amounts' });
}

// ---------------------------------------------------------------- S13 CommBank-like AU: CR/DR balances, overdrawn mid-month
{
  const opening = 312.40;
  const rows = withBalances([R('2026-03-02', 'Direct Debit 112233 AGL SALES', -188.15), R('2026-03-03', 'Wdl ATM CBA ATM SYDNEY 2000', -200.00), R('2026-03-05', 'Transfer from xx1122 NetBank Rent', 650.00),
    R('2026-03-05', 'Card xx4567 WOOLWORTHS 1234 BONDI', -94.30), R('2026-03-12', 'Salary ACME PTY LTD', 3120.77), R('2026-03-14', 'Transfer to other Bank NetBank Landlord', -1950.00), R('2026-03-21', 'Card xx4567 OPAL TRAVEL SYDNEY', -40.00), R('2026-03-28', 'Credit Interest', 0.11)], opening);
  const closing = rows[rows.length - 1].bal;
  const b = v => `$${money(v)} ${v < 0 ? 'DR' : 'CR'}`;
  const t = table([{ h: 'Date', w: '50px', f: r => fmtD(r.date, 'DD Mon') }, { h: 'Transaction', f: r => esc(r.desc) }, { h: 'Debit', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : '' }, { h: 'Credit', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : '' }, { h: 'Balance', cls: 'n', f: r => b(r.bal) }],
    [{ raw: `<tr><td>01 Mar</td><td>OPENING BALANCE</td><td></td><td></td><td class="n">${b(opening)}</td></tr>` }, ...rows, { raw: `<tr><td>31 Mar</td><td>CLOSING BALANCE</td><td></td><td></td><td class="n">${b(closing)}</td></tr>` }]);
  add('S13-au-commbank-like-cr-dr', doc(T(`<h1>Harbourside Bank of Australia</h1><div>Smart Access</div><div>Statement Period 1 Mar 2026 - 31 Mar 2026</div><div class="muted">BSB 062-000 Account Number 1234 5678</div>
  <div>Opening balance ${b(opening)} &nbsp; Total credits $${money(3770.88)} &nbsp; Total debits $${money(2472.45)} &nbsp; Closing balance ${b(closing)}</div>${t}`)), rows);
}

// ---------------------------------------------------------------- S14 ANZ-like AU: totals at end of page and period, BF on page 2
{
  const opening = 5020.00;
  const rows = withBalances([R('2026-03-02', 'VISA DEBIT PURCHASE CARD 1234 COLES 0456 MELBOURNE', -76.20), R('2026-03-03', 'PAYMENT TO ORIGIN ENERGY', -210.00), R('2026-03-04', 'PAY/SALARY FROM BLUESKY PTY', 2840.10),
    R('2026-03-06', 'ANZ INTERNET BANKING FUNDS TFER TO SAVINGS', -1000.00), R('2026-03-09', 'EFTPOS PURCHASE BUNNINGS 7712', -64.95), R('2026-03-12', 'ACCOUNT SERVICING FEE', -5.00),
    R('2026-03-16', 'VISA DEBIT PURCHASE CARD 1234 MYKI TOPUP', -50.00), R('2026-03-18', 'TRANSFER FROM M NGUYEN', 120.00), R('2026-03-23', 'DIRECT DEBIT TELSTRA', -89.00), R('2026-03-30', 'CREDIT INTEREST PAID', 1.02)], opening);
  const closing = rows[rows.length - 1].bal;
  const p1 = rows.slice(0, 6), p2 = rows.slice(6);
  const cols = [{ h: 'Date', w: '50px', f: r => fmtD(r.date, 'DD Mon').toUpperCase() }, { h: 'Transaction Details', f: r => r.desc }, { h: 'Withdrawals ($)', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : 'blank' }, { h: 'Deposits ($)', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : 'blank' }, { h: 'Balance ($)', cls: 'n', f: r => money(r.bal) }];
  const tot = (list, label) => ({ raw: `<tr><td></td><td><b>${label}</b></td><td class="n">$${money(-list.filter(r => r.amt < 0).reduce((a, r) => a + r.amt, 0))}</td><td class="n">$${money(list.filter(r => r.amt > 0).reduce((a, r) => a + r.amt, 0))}</td><td class="n">$${money(list[list.length - 1].bal)}</td></tr>` });
  const html = doc(T(`<h1>Southern Cross Banking Group</h1><div>ANZ-style Access Advantage</div><div>Statement starts 1 March 2026 &nbsp; Statement ends 31 March 2026</div><div class="muted">Branch Number (BSB) 013-000 Account Number 1234-56789</div>
  ${table(cols, [{ raw: `<tr><td>01 MAR</td><td>OPENING BALANCE</td><td class="n">blank</td><td class="n">blank</td><td class="n">${money(opening)}</td></tr>` }, ...p1, tot(p1, 'TOTALS AT END OF PAGE')]).replace(/>blank</g, '><')}
  <div class="pb">${table(cols, [{ raw: `<tr><td></td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="n">${money(p1[p1.length - 1].bal)}</td></tr>` }, ...p2, tot(p2, 'TOTALS AT END OF PAGE'), tot(rows, 'TOTALS AT END OF PERIOD')]).replace(/>blank</g, '><')}</div>`));
  add('S14-au-anz-like-page-totals', html, rows);
}

// ---------------------------------------------------------------- S15 HDFC-like India: ref and value-date columns, Indian grouping, summary at the end
{
  const opening = 182345.60;
  const rows = withBalances([R('2026-03-01', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0YBLUPI-606012345678-PAYMENT FROM PHONE', -486.00, { ref: '0000606012345678' }), R('2026-03-02', 'NEFT CR-CITI0000001-ACME SOFTWARE PVT LTD-SALARY MAR', 145600.00, { ref: 'CITIN26031234567' }),
    R('2026-03-04', 'ACH D- TP ACH HDFCLIFE-1234567', -12500.00, { ref: '0000000012345' }), R('2026-03-07', 'POS 416021XXXXXX1234 RELIANCE SMART', -3218.45, { ref: '0000607123456' }),
    R('2026-03-10', 'IMPS-606912345678-RAHUL S-SBIN-XXXXXXX1234-RENT', -32000.00, { ref: '0000606912345678' }), R('2026-03-15', 'ATW-416021XXXXXX1234-S1ANMU12-MUMBAI', -10000.00, { ref: '0000001234' }),
    R('2026-03-21', 'UPI-AMAZON PAY-AMAZONUPI@APL-UTIB0000100-607012345678-REFUND', 1299.00, { ref: '0000607012345678' }), R('2026-03-28', 'CREDIT INTEREST CAPITALISED', 512.00, { ref: '000000000000000' })], opening);
  const closing = rows[rows.length - 1].bal;
  const I = v => money(v, { indian: true });
  const t = table([{ h: 'Date', w: '52px', f: r => fmtD(r.date, 'DMYY') }, { h: 'Narration', w: '220px', f: r => esc(r.desc) }, { h: 'Chq./Ref.No.', f: r => r.ref }, { h: 'Value Dt', f: r => fmtD(r.date, 'DMYY') }, { h: 'Withdrawal Amt.', cls: 'n', f: r => r.amt < 0 ? I(r.amt) : '' }, { h: 'Deposit Amt.', cls: 'n', f: r => r.amt > 0 ? I(r.amt) : '' }, { h: 'Closing Balance', cls: 'n', f: r => I(r.bal) }], rows);
  const dr = rows.filter(r => r.amt < 0), cr = rows.filter(r => r.amt > 0);
  add('S15-in-hdfc-like-wrapped-narration', doc(T(`<h1>Deccan Commercial Bank Ltd</h1><div>Statement of account From : 01/03/2026 To : 31/03/2026</div><div class="muted">Account No : 50100012345678 &nbsp; IFSC : DCBK0000123 &nbsp; Savings Account</div>${t}
  <h2>STATEMENT SUMMARY :-</h2><table><tr><td>Opening Balance</td><td class="n">Dr Count</td><td class="n">Cr Count</td><td class="n">Debits</td><td class="n">Credits</td><td class="n">Closing Bal</td></tr>
  <tr><td>${I(opening)}</td><td class="n">${dr.length}</td><td class="n">${cr.length}</td><td class="n">${I(-sum(dr))}</td><td class="n">${I(sum(cr))}</td><td class="n">${I(closing)}</td></tr></table>`)), rows);
}

// ---------------------------------------------------------------- S16 ICICI-like: S No., value date before transaction date, (INR) headings
{
  const opening = 54210.25;
  const rows = withBalances([R('2026-03-02', 'UPI/606112345678/Grocery/bigbasket@ici/ICICI Bank', -2311.50), R('2026-03-05', 'NEFT-HDFCH00123456-INFOSYS LIMITED-SALARY', 98450.00), R('2026-03-06', 'BIL/INFT/EDC1234567/ELECTRICITY BESCOM', -1874.00),
    R('2026-03-09', 'ATM/CASH WDL/03-03-26/12:33:00/BANGALORE', -5000.00), R('2026-03-17', 'MMT/IMPS/606612345678/Rent March/MR K RAO', -28000.00), R('2026-03-31', 'Int.Pd:01-01-2026 to 31-03-2026', 403.00)], opening);
  const t = table([{ h: 'S No.', f: r => String(rows.indexOf(r) + 1) }, { h: 'Value Date', f: r => fmtD(r.date, 'DMY') }, { h: 'Transaction Date', f: r => fmtD(r.date, 'DMY') }, { h: 'Cheque Number', f: () => '' }, { h: 'Transaction Remarks', w: '200px', f: r => esc(r.desc) },
    { h: 'Withdrawal Amount (INR )', cls: 'n', f: r => r.amt < 0 ? money(r.amt, { indian: true }) : '0.00' }, { h: 'Deposit Amount (INR )', cls: 'n', f: r => r.amt > 0 ? money(r.amt, { indian: true }) : '0.00' }, { h: 'Balance (INR )', cls: 'n', f: r => money(r.bal, { indian: true }) }], rows);
  add('S16-in-icici-like-two-dates-zero-fill', doc(T(`<h1>Kaveri Bank</h1><div>Detailed Statement</div><div>Transaction Date from 01/03/2026 to 31/03/2026</div><div class="muted">Account Number 000101234567 - INR - Savings Account &nbsp; IFSC KVRB0000001</div>
  <div>Opening balance: ${money(opening, { indian: true })}</div>${t}`)), rows);
}

// ---------------------------------------------------------------- S17 US credit union combined: share savings + share draft (documented limit: expect not green)
{
  const sv0 = 500.00, ck0 = 1211.09;
  const sv = withBalances([R('2026-03-01', 'Deposit Transfer From Share Draft 0010', 100.00), R('2026-03-31', 'Dividend Earned 0.10%', 0.05)], sv0);
  const ck = withBalances([R('2026-03-01', 'Withdrawal Transfer To Share Savings 0001', -100.00), R('2026-03-03', 'ACH Deposit STATE OF MN PAYROLL', 1733.20), R('2026-03-07', 'POS Withdrawal CUB FOODS #1234 ST PAUL MN', -76.55),
    R('2026-03-14', 'Share Draft #2011', -350.00), R('2026-03-21', 'ACH Withdrawal XCEL ENERGY PAYMENT', -102.33), R('2026-03-28', 'Courtesy Pay Fee', -25.00)], ck0);
  const tb = (list, b0, b1) => table([{ h: 'Trans Date', w: '60px', f: r => fmtD(r.date, 'MDY') }, { h: 'Description', f: r => esc(r.desc) }, { h: 'Amount', cls: 'n', f: r => (r.amt < 0 ? '-' : '') + money(r.amt) }, { h: 'Balance', cls: 'n', f: r => money(r.bal) }],
    [{ raw: `<tr><td>03/01/2026</td><td>Beginning Balance</td><td></td><td class="n">${money(b0)}</td></tr>` }, ...list, { raw: `<tr><td>03/31/2026</td><td>Ending Balance</td><td></td><td class="n">${money(b1)}</td></tr>` }]);
  add('S17-us-cu-combined-two-accounts', doc(T(`<h1>Prairie Members Credit Union</h1><div>Statement Period 03/01/2026 - 03/31/2026</div><div class="muted">Member Number 123456</div>
  <h2>Share Savings 0001</h2>${tb(sv, sv0, sv[sv.length - 1].bal)}<h2>Share Draft Checking 0010</h2>${tb(ck, ck0, ck[ck.length - 1].bal)}`)), [...sv, ...ck], { limit: 'combined statement' });
}

// ---------------------------------------------------------------- S18 HELOC: advances raise the balance (expect amber sign note, not green)
{
  const opening = 18250.00;
  const rows = withBalances([R('2026-03-04', 'ADVANCE - ONLINE TRANSFER TO CHECKING', -5000.00), R('2026-03-15', 'PAYMENT - THANK YOU', 650.00), R('2026-03-15', 'INTEREST CHARGE', -101.37), R('2026-03-25', 'ADVANCE - CHECK 0004', -1200.00)], opening, true);
  const closing = rows[rows.length - 1].bal;
  const t = table([{ h: 'Date', w: '60px', f: r => fmtD(r.date, 'MDY') }, { h: 'Description', f: r => r.desc }, { h: 'Advances', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : '' }, { h: 'Payments', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : '' }, { h: 'Balance', cls: 'n', f: r => money(r.bal) }],
    [{ raw: `<tr><td>03/01/2026</td><td>Previous Balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>` }, ...rows]);
  add('S18-us-heloc-advances-payments', doc(T(`<h1>Granite Savings Bank</h1><div>Home Equity Line of Credit Statement</div><div>Billing Period 03/01/2026 - 03/31/2026</div>
  <table class="box" style="width:320px"><tr><td>Credit Limit</td><td class="n">$50,000.00</td></tr><tr><td>Previous Balance</td><td class="n">$${money(opening)}</td></tr><tr><td>New Balance</td><td class="n">$${money(closing)}</td></tr><tr><td>Minimum Payment Due</td><td class="n">$412.00</td></tr></table>${t}`)), rows, { liability: true });
}

// ---------------------------------------------------------------- S19 online printout: newest first, pending section with balances blank
{
  const rowsChrono = withBalances([R('2026-03-10', 'DEBIT CARD PURCHASE STARBUCKS', -5.75), R('2026-03-11', 'DIRECT DEPOSIT ACME PAYROLL', 1500.00), R('2026-03-12', 'ONLINE TRANSFER TO SAVINGS', -200.00), R('2026-03-13', 'ATM WITHDRAWAL', -60.00), R('2026-03-14', 'DEBIT CARD PURCHASE TARGET', -42.18)], 900.00);
  const posted = [...rowsChrono].reverse();
  const pend = [R('2026-03-16', 'DEBIT CARD PURCHASE SHELL', -38.00), R('2026-03-15', 'DEBIT CARD PURCHASE CHIPOTLE', -12.45)];
  const tb = list => table([{ h: 'Date', w: '70px', f: r => fmtD(r.date, 'MDY') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => (r.amt < 0 ? '-' : '') + '$' + money(r.amt) }, { h: 'Balance', cls: 'n', f: r => r.bal != null ? '$' + money(r.bal) : '' }], list);
  add('S19-us-online-newest-first-pending', doc(T(`<h1>Riverbend Bank Online</h1><div>Account Activity - Checking ...4410</div><div class="muted">Printed 03/16/2026</div>
  <h2>Pending Transactions</h2>${tb(pend)}<h2>Posted Transactions</h2>${tb(posted)}`)), posted, { probe: 'pending rows must be left out' });
}

// ---------------------------------------------------------------- S20 Chase-like card: FX lines with amounts under the merchant, dated interest rows
{
  const prev = 1830.25;
  const pay = [R('2026-03-05', 'Payment Thank You-Mobile', 1830.25)];
  const pur = [R('2026-02-25', 'LUFTHANSA 2205412345678 KOELN', -842.10, { fx: 'EURO<br>777.00 X 1.083783784 (EXCHG RATE)' }), R('2026-02-27', 'CAFE CENTRAL WIEN', -23.91, { fx: 'EURO<br>22.06 X 1.083862194 (EXCHG RATE)' }),
    R('2026-03-04', 'FOREIGN TRANSACTION FEE', -0.72), R('2026-03-09', 'TST* SWEETGREEN NEW YORK NY', -16.43), R('2026-03-16', 'NYCT PAYGO NEW YORK NY', -2.90), R('2026-03-20', 'CVS/PHARMACY #01234 NEW YORK NY', -27.66)];
  const intr = [R('2026-03-24', 'PURCHASE INTEREST CHARGE', -14.08)];
  const newBal = Math.round((prev - sum([...pay, ...pur, ...intr])) * 100) / 100;
  const row = r => `<tr><td>${fmtD(r.date, 'MD')}</td><td>${esc(r.desc)}${r.fx ? `<br>${r.fx}` : ''}</td><td class="n">${(r.amt > 0 ? '-' : '') + money(r.amt)}</td></tr>`;
  const head = (t) => `<tr><td colspan="3"><b>${t}</b></td></tr>`;
  const html = doc(T(`<h1>Liberty Card Services</h1><div>Sapphire-style Preferred Visa</div><div>Opening/Closing Date 02/25/26 - 03/24/26</div>
  <h2>ACCOUNT SUMMARY</h2><table class="box" style="width:320px"><tr><td>Previous Balance</td><td class="n">$${money(prev)}</td></tr><tr><td>Payment, Credits</td><td class="n">-$${money(1830.25)}</td></tr><tr><td>Purchases</td><td class="n">+$${money(-sum(pur))}</td></tr>
  <tr><td>Interest Charged</td><td class="n">+$14.08</td></tr><tr><td>New Balance</td><td class="n">$${money(newBal)}</td></tr><tr><td>Payment Due Date</td><td class="n">04/21/26</td></tr><tr><td>Minimum Payment Due</td><td class="n">$40.00</td></tr><tr><td>Credit Access Line</td><td class="n">$15,000</td></tr></table>
  <h2>ACCOUNT ACTIVITY</h2><table><tr><th style="width:70px">Date of Transaction</th><th>Merchant Name or Transaction Description</th><th class="n">$ Amount</th></tr>
  ${head('PAYMENTS AND OTHER CREDITS')}${pay.map(row).join('')}${head('PURCHASE')}${pur.map(row).join('')}${head('INTEREST CHARGED')}${intr.map(row).join('')}</table>
  <table><tr><td>TOTAL INTEREST FOR THIS PERIOD</td><td class="n">$14.08</td></tr></table>
  <h2>2026 Totals Year-to-Date</h2><table><tr><td>Total fees charged in 2026</td><td class="n">$0.72</td></tr><tr><td>Total interest charged in 2026</td><td class="n">$29.41</td></tr><tr><td>Year-to-date totals do not reflect any fee or interest refunds you may have received.</td><td></td></tr></table>
  <h2>INTEREST CHARGES</h2><table><tr><th>Balance Type</th><th>Annual Percentage Rate (APR)</th><th class="n">Balance Subject To Interest Rate</th><th class="n">Interest Charges</th></tr><tr><td>Purchases</td><td>21.49%(v)(d)</td><td class="n">$795.80</td><td class="n">$14.08</td></tr><tr><td>Cash Advances</td><td>28.24%(v)(d)</td><td class="n">- 0 -</td><td class="n">- 0 -</td></tr></table>`));
  add('S20-us-chase-like-card-fx-lines', html, [...pay, ...pur, ...intr], { card: true });
}

// ---------------------------------------------------------------- S21 two pages, page 2 repeats no headings and sits at other x positions
{
  const opening = 980.00;
  const rows = withBalances(Array.from({ length: 22 }, (_, i) => { const d = String(2 + i).padStart(2, '0'); const a = [-(12.5 + i * 3.17), 640 + i, -(48.2 + i)][i % 3]; return R(`2026-03-${d}`, ['POS PURCHASE GROCER #' + i, 'ACH CREDIT EMPLOYER INC', 'BILL PAY CITY UTILITIES'][i % 3], Math.round(a * 100) / 100); }), opening);
  const closing = rows[rows.length - 1].bal;
  const r1 = rows.slice(0, 12), r2 = rows.slice(12);
  const tb = (list, head, style) => table([{ h: 'Date', w: '60px', f: r => fmtD(r.date, 'MDY') }, { h: 'Description', f: r => r.desc }, { h: 'Debits', cls: 'n', f: r => r.amt < 0 ? money(r.amt) : '' }, { h: 'Credits', cls: 'n', f: r => r.amt > 0 ? money(r.amt) : '' }, { h: 'Balance', cls: 'n', f: r => money(r.bal) }], list, { noHead: !head, style });
  add('S21-us-no-repeat-heading-shifted', doc(T(`<h1>Ozark Community Bank</h1><div>Statement Period: 03/01/2026 through 03/31/2026</div><div class="muted">Free Checking Account 99887766</div>
  <div>Beginning Balance $${money(opening)} &nbsp;&nbsp; Ending Balance $${money(closing)}</div>${tb(r1, true)}<div class="pb">${tb(r2, false, 'width:86%;margin-left:7%')}</div>`)), rows);
}

// ---------------------------------------------------------------- S22 UK card: credits marked CR, charges unmarked
{
  const prev = 742.18;
  const rows = [R('2026-02-20', 'PAYMENT RECEIVED - THANK YOU', 742.18), R('2026-02-22', 'TFL TRAVEL CH TFL.GOV.UK/CP', -8.10), R('2026-02-25', 'ASDA SUPERSTORE LEEDS', -63.47), R('2026-03-01', 'BOOTS 1182 LEEDS', -12.99),
    R('2026-03-04', 'BOOTS 1182 LEEDS REFUND', 12.99), R('2026-03-09', 'RYANAIR DUBLIN', -128.40), R('2026-03-14', 'INTEREST', -6.02)];
  const newBal = Math.round((prev - sum(rows)) * 100) / 100;
  const t = table([{ h: 'Transaction date', w: '70px', f: r => fmtD(r.date, 'DD Mon') }, { h: 'Posting date', w: '70px', f: r => fmtD(r.date, 'DD Mon') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => '£' + money(r.amt) + (r.amt > 0 ? ' CR' : '') }], rows);
  add('S22-uk-card-cr-credits', doc(T(`<h1>Albion Card</h1><div>Statement date 16 March 2026</div><div>Statement period 17 February 2026 to 16 March 2026</div>
  <table class="box" style="width:330px"><tr><td>Previous balance</td><td class="n">£${money(prev)}</td></tr><tr><td>New balance</td><td class="n">£${money(newBal)}</td></tr><tr><td>Minimum payment</td><td class="n">£25.00</td></tr><tr><td>Payment due date</td><td class="n">10 April 2026</td></tr><tr><td>Credit limit</td><td class="n">£4,500.00</td></tr></table>
  <h2>Your transactions</h2>${t}`)), rows, { card: true });
}

// ---------------------------------------------------------------- S23 Indian credit card: payments marked Cr, total dues
{
  const prev = 18450.00;
  const rows = [R('2026-02-21', 'BBPS PAYMENT RECEIVED - THANK YOU', 18450.00), R('2026-02-23', 'ZOMATO GURGAON', -642.00), R('2026-02-28', 'AMAZON PAY INDIA BANGALORE', -3299.00),
    R('2026-03-04', 'IRCTC WEB BOOKING NEW DELHI', -1874.55), R('2026-03-09', 'CASHBACK CREDIT', 150.00), R('2026-03-12', 'IGST-CI@18%', -54.00), R('2026-03-15', 'INDIAN OIL PETROL PUMP', -2200.00)];
  const dues = Math.round((prev - sum(rows)) * 100) / 100;
  const t = table([{ h: 'Date', w: '70px', f: r => fmtD(r.date, 'DMY') }, { h: 'Transaction Description', f: r => r.desc }, { h: 'Amount (in Rs.)', cls: 'n', f: r => money(r.amt, { indian: true }) + (r.amt > 0 ? ' Cr' : '') }], rows);
  add('S23-in-card-cr-payments', doc(T(`<h1>Ganga Bank Credit Card</h1><div>Statement for the period 21/02/2026 to 20/03/2026</div>
  <table class="box" style="width:520px"><tr><td>Opening Balance</td><td>Payment/ Credits</td><td>Purchase/ Debits</td><td>Finance Charges</td><td>Total Dues</td></tr><tr><td>${money(prev, { indian: true })}</td><td>${money(18600, { indian: true })}</td><td>${money(8069.55, { indian: true })}</td><td>0.00</td><td>${money(dues, { indian: true })}</td></tr></table>
  <table class="box" style="width:300px"><tr><td>Minimum Amount Due</td><td class="n">${money(400, { indian: true })}</td></tr><tr><td>Payment Due Date</td><td class="n">09/04/2026</td></tr><tr><td>Credit Limit</td><td class="n">2,00,000.00</td></tr></table>
  <h2>Domestic Transactions</h2>${t}`)), rows, { card: true });
}

// ---------------------------------------------------------------- S25 UK daily layout, pending notice worded as a sentence-ish heading (variant of S24)
ukDaily('S25-uk-pending-heading-variant', { note: 'Transactions (pending items not included)', extra: { probe: 'pending phrase in the table title' } });

// ---------------------------------------------------------------- S26 UK daily layout: an undated same-day row that prints a percentage
{
  const opening = 920.00;
  const rows = withBalances([R('2026-03-02', 'VIS CARREFOUR PARIS', -84.10), R('2026-03-02', 'NON-STERLING TRANSACTION FEE 2.75%', -2.31), R('2026-03-04', 'CR PAYROLL NORTHWIND', 1320.00),
    R('2026-03-09', 'DD SKY DIGITAL', -45.00), R('2026-03-31', 'CR GROSS INTEREST', 1.12), R('2026-03-31', 'CREDIT INTEREST 1.50% AER', 0.38)], opening);
  let t = `<table><tr><th style="width:62px">Date</th><th>Payment type and details</th><th class="n">Paid out</th><th class="n">Paid in</th><th class="n">Balance</th></tr><tr><td>01 Mar 26</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class="n">${money(opening)}</td></tr>`;
  rows.forEach((r, i) => { const first = i === 0 || rows[i - 1].date !== r.date, last = i === rows.length - 1 || rows[i + 1].date !== r.date;
    t += `<tr><td>${first ? fmtD(r.date, 'DD Mon YY') : ''}</td><td>${esc(r.desc)}</td><td class="n">${r.amt < 0 ? money(r.amt) : ''}</td><td class="n">${r.amt > 0 ? money(r.amt) : ''}</td><td class="n">${last ? money(r.bal) : ''}</td></tr>`; });
  t += `<tr><td>31 Mar 26</td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class="n">${money(rows[rows.length - 1].bal)}</td></tr></table>`;
  add('S26-uk-undated-percent-rows', doc(T(`<h1>Westmoor Bank plc</h1><div>Statement period 1 March to 31 March 2026</div><div class="muted">Sort Code 40-11-22</div>${t}`)), rows);
}

// ---------------------------------------------------------------- S27 US card that prints every amount positive, sections decide; a refund in the credits section
{
  const prev = 980.40;
  const pc = [R('2026-03-06', 'ONLINE PAYMENT THANK YOU', 980.40), R('2026-03-11', 'REI #12 SEATTLE WA RETURN', 64.99)];
  const pu = [R('2026-02-27', 'REI #12 SEATTLE WA', -64.99), R('2026-03-02', 'COSTCO WHSE #0001 SEATTLE WA', -211.48), R('2026-03-09', 'PCC NATURAL MARKETS', -38.20), R('2026-03-18', 'ALASKA AIR 0271234567', -289.60)];
  const newBal = Math.round((prev - sum([...pc, ...pu])) * 100) / 100;
  const tb = list => table([{ h: 'Trans Date', w: '60px', f: r => fmtD(r.date, 'MD') }, { h: 'Post Date', w: '60px', f: r => fmtD(r.date, 'MD') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => '$' + money(r.amt) }], list);
  add('S27-us-card-all-positive-sections', doc(T(`<h1>Evergreen Card Bank</h1><div>Statement Closing Date 03/24/2026 &nbsp; Billing period 02/25/2026 - 03/24/2026</div>
  <table class="box" style="width:300px"><tr><td>Previous Balance</td><td class="n">$${money(prev)}</td></tr><tr><td>New Balance</td><td class="n">$${money(newBal)}</td></tr><tr><td>Minimum Payment Due</td><td class="n">$25.00</td></tr><tr><td>Credit Limit</td><td class="n">$6,000.00</td></tr></table>
  <h2>Payments and Other Credits</h2>${tb(pc)}<h2>Purchases and Adjustments</h2>${tb(pu)}`)), [...pc, ...pu], { card: true, limit: 'all-positive card' });
}

// ---------------------------------------------------------------- S28 SBI/Axis-like: branch code after the balance, value date column, Dr/Cr balances
{
  const opening = 25010.40;
  const rows = withBalances([R('2026-03-03', 'BY TRANSFER-NEFT*HDFC0000001*N0623*ACME', 61250.00), R('2026-03-05', 'TO TRANSFER-UPI/DR/606512/ELECTRIC/SBIN', -2140.00), R('2026-03-12', 'ATM WDL-ATM CASH 1234 MUMBAI', -8000.00), R('2026-03-20', 'TO CLG-CHQ 000123 LIC OF INDIA', -15600.00), R('2026-03-31', 'CREDIT INTEREST', 210.00)], opening);
  const t = table([{ h: 'Tran Date', w: '78px', f: r => `<span style="white-space:nowrap">${fmtD(r.date, 'DD-Mon-YYYY')}</span>` }, { h: 'Value Date', w: '78px', f: r => `<span style="white-space:nowrap">${fmtD(r.date, 'DD-Mon-YYYY')}</span>` }, { h: 'Particulars', f: r => r.desc }, { h: 'Debit', cls: 'n', f: r => r.amt < 0 ? money(r.amt, { indian: true }) : '' }, { h: 'Credit', cls: 'n', f: r => r.amt > 0 ? money(r.amt, { indian: true }) : '' }, { h: 'Balance', cls: 'n', f: r => money(r.bal, { indian: true }) + 'Cr' }, { h: 'Init. Br', f: () => '1234' }],
    [{ raw: `<tr><td></td><td></td><td>OPENING BALANCE</td><td></td><td></td><td class="n">${money(opening, { indian: true })}Cr</td><td></td></tr>` }, ...rows]);
  add('S28-in-axis-like-branch-col', doc(T(`<h1>Konkan National Bank</h1><div>Statement of Account No : 912010012345678 for the period (From : 01-03-2026 To : 31-03-2026)</div><div class="muted">IFSC Code: KNBK0001234 &nbsp; Savings Account</div>${t}
  <div>CLOSING BALANCE ${money(rows[rows.length - 1].bal, { indian: true })}Cr</div>`)), rows);
}

// ---------------------------------------------------------------- S29 card across New Year, no years printed on rows
{
  const prev = 455.10;
  const rows = [R('2025-12-18', 'AUTOPAY PAYMENT - THANK YOU', 455.10), R('2025-12-16', 'MACYS #123 CHICAGO IL', -129.00), R('2025-12-22', 'JEWEL OSCO 3412 CHICAGO', -77.31), R('2025-12-30', 'UNITED 0161234567890', -388.20), R('2026-01-02', 'AMC ONLINE 4421', -32.50), R('2026-01-09', 'WALGREENS #1234', -14.86)];
  const newBal = Math.round((prev - sum(rows)) * 100) / 100;
  const t = table([{ h: 'Trans Date', w: '60px', f: r => fmtD(r.date, 'MD') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => (r.amt > 0 ? '-' : '') + money(r.amt) }], rows);
  add('S29-us-card-new-year', doc(T(`<h1>Lakefront Card</h1><div>Statement period 12/15/2025 to 01/14/2026</div><table class="box" style="width:300px"><tr><td>Previous balance</td><td class="n">$${money(prev)}</td></tr><tr><td>New balance</td><td class="n">$${money(newBal)}</td></tr><tr><td>Payment due date</td><td class="n">02/08/2026</td></tr><tr><td>Minimum payment due</td><td class="n">$35.00</td></tr></table>${t}`)), rows, { card: true });
}

// ---------------------------------------------------------------- S30 credit union share draft: sections with no balance column, "Transfers" section with outgoing transfers
{
  const opening = 1500.00;
  const dep = [R('2026-03-03', 'ACH DEPOSIT MAYO CLINIC PAYROLL', 2210.45)];
  const tr = [R('2026-03-05', 'TRANSFER TO SHARE 0001', -300.00), R('2026-03-19', 'TRANSFER TO LOAN 0140', -415.22)];
  const wd = [R('2026-03-08', 'POS HY-VEE ROCHESTER MN', -96.40), R('2026-03-22', 'ACH XCEL ENERGY', -88.10)];
  const closing = Math.round((opening + sum([...dep, ...tr, ...wd])) * 100) / 100;
  const tb = list => table([{ h: 'Date', w: '60px', f: r => fmtD(r.date, 'MDY') }, { h: 'Description', f: r => r.desc }, { h: 'Amount', cls: 'n', f: r => money(r.amt) }], list);
  add('S30-us-cu-transfers-section-positive', doc(T(`<h1>Bluff Country Credit Union</h1><div>Statement Period 03/01/2026 - 03/31/2026</div><h2>SHARE DRAFT 0010</h2><div>Beginning Balance $${money(opening)} &nbsp; Ending Balance $${money(closing)}</div>
  <h2>Deposits</h2>${tb(dep)}<h2>Transfers</h2>${tb(tr)}<h2>Withdrawals</h2>${tb(wd)}`)), [...dep, ...tr, ...wd]);
}

export default out;
