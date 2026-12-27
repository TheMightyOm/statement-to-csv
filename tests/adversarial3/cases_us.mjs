// US layouts (fictitious banks and people).
import { fd, money, round2, withBalances, lines, esc, doc } from './lib.mjs';

const T = (d, desc, amt, extra = {}) => ({ d, desc, amt, ...extra });
const sum = a => round2(a.reduce((s, t) => s + t.amt, 0));

// ---------------------------------------------------------------- 1. sectioned checking, positive amounts, sign by section
export function us_sections_checking() {
  const opening = 4210.55;
  const dep = [
    T('2026-11-02', 'Direct Deposit Acme Logistics Payroll PPD ID: 9111111101', 2150.00),
    T('2026-11-16', 'Direct Deposit Acme Logistics Payroll PPD ID: 9111111101', 2150.00),
    T('2026-11-20', 'Remote Online Deposit 1', 125.00),
  ];
  const atm = [
    T('2026-11-03', 'Card Purchase 11/01 Trader Joe\'s #552 Austin TX Card 4421', -86.42),
    T('2026-11-05', 'Card Purchase 11/04 Shell Oil 57442 Austin TX Card 4421', -48.10),
    T('2026-11-09', 'ATM Withdrawal 11/09 1200 Congress Ave Austin TX Card 4421', -200.00),
    T('2026-11-12', 'Card Purchase 11/11 Netflix.Com Netflix.Com CA Card 4421', -15.49),
    T('2026-11-12', 'Card Purchase 11/11 Netflix.Com Netflix.Com CA Card 4421', -15.49),
    T('2026-11-18', 'Card Purchase With Pin 11/18 HEB #023 Austin TX Card 4421', -132.87),
    T('2026-11-23', 'Card Purchase 11/21 Total Wine & More 1204 Austin TX Card 4421', -64.33),
    T('2026-11-27', 'Recurring Card Purchase 11/26 Spotify USA 877-778-1161 NY Card 4421', -11.99),
  ];
  const elec = [
    T('2026-11-01', 'Zelle Payment To Maria Lopez Jpm99Ab1234', -300.00),
    T('2026-11-04', 'Austin Energy Utility Pymt PPD ID: 1746000111', -142.18),
    T('2026-11-15', 'Capital Fin Loan Pmt PPD ID: 9000222333', -385.00),
    T('2026-11-28', 'Online Payment 4471029 To Harborline Card 9921', -650.00),
  ];
  const fees = [T('2026-11-30', 'Monthly Service Fee', -12.00)];
  const all = [...dep, ...atm, ...elec, ...fees];
  const closing = round2(opening + sum(all));
  const m = v => money(v);
  const sec = (title, rows, totalLabel) => `<div class="sec">${title}</div><table><tr class="hdr"><th style="width:70pt">DATE</th><th>DESCRIPTION</th><th class="n" style="width:90pt">AMOUNT</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'MM/DD')}</td><td>${esc(t.desc)}</td><td class="n">${m(Math.abs(t.amt))}</td></tr>`).join('\n')}
${totalLabel ? `<tr class="tot"><td colspan="2">${totalLabel}</td><td class="n">$${m(Math.abs(sum(rows)))}</td></tr>` : ''}</table>`;
  // daily ending balances
  const sorted = [...all].sort((a, b) => a.d.localeCompare(b.d));
  const daily = []; let b = opening;
  for (const t of sorted) { b = round2(b + t.amt); const last = daily[daily.length - 1]; if (last && last.d === t.d) last.b = b; else daily.push({ d: t.d, b }); }
  const dRows = []; for (let i = 0; i < daily.length; i += 3) dRows.push(daily.slice(i, i + 3));
  const pageHead = `<div class="small" style="display:flex;justify-content:space-between"><span>November 1, 2026 through November 30, 2026</span><span>Primary Account: 000000483921567</span></div>`;
  const body = `<div class="page">
<h1>Harborline Bank, N.A.</h1>${pageHead}
<div class="small">P O Box 182051 Columbus, OH 43218-2051<br>ROBERT T EXAMPLE<br>1400 LAVACA ST APT 12<br>AUSTIN TX 78701</div>
<div class="box"><b>CHECKING SUMMARY</b> &nbsp; Harborline Total Checking
<table style="width:60%"><tr><td></td><td class="r">INSTANCES</td><td class="r">AMOUNT</td></tr>
<tr><td>Beginning Balance</td><td></td><td class="r">$${m(opening)}</td></tr>
<tr><td>Deposits and Additions</td><td class="r">${dep.length}</td><td class="r">${m(sum(dep))}</td></tr>
<tr><td>ATM &amp; Debit Card Withdrawals</td><td class="r">${atm.length}</td><td class="r">${m(sum(atm))}</td></tr>
<tr><td>Electronic Withdrawals</td><td class="r">${elec.length}</td><td class="r">${m(sum(elec))}</td></tr>
<tr><td>Fees</td><td class="r">${fees.length}</td><td class="r">${m(sum(fees))}</td></tr>
<tr><td><b>Ending Balance</b></td><td class="r">${all.length}</td><td class="r"><b>$${m(closing)}</b></td></tr></table></div>
${sec('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions')}
${sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm.slice(0, 5), '')}
<div class="foot">Page 1 of 2 &nbsp;&nbsp; Member FDIC &nbsp; Equal Housing Lender</div></div>
<div class="page"><h1 style="font-size:11pt">Harborline Bank, N.A.</h1>${pageHead}
${sec('ATM &amp; DEBIT CARD WITHDRAWALS (continued)', atm.slice(5), 'Total ATM &amp; Debit Card Withdrawals')}
${sec('ELECTRONIC WITHDRAWALS', elec, 'Total Electronic Withdrawals')}
${sec('FEES', fees, 'Total Fees')}
<div class="sec">DAILY ENDING BALANCE</div><table><tr class="hdr"><th>DATE</th><th class="n">AMOUNT</th><th>DATE</th><th class="n">AMOUNT</th><th>DATE</th><th class="n">AMOUNT</th></tr>
${dRows.map(r => '<tr>' + r.map(x => `<td>${fd(x.d, 'MM/DD')}</td><td class="n">${m(x.b)}</td>`).join('') + '</tr>').join('\n')}</table>
<div class="foot">Page 2 of 2 &nbsp;&nbsp; Member FDIC &nbsp; Equal Housing Lender</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: all, opening, closing,
    notes: 'Chase-style sections, all amounts printed positive, sign only from section titles; section continues across a page with "(continued)" title; duplicate Netflix rows; "Total Wine" merchant; daily ending balance grid.' };
}

// ---------------------------------------------------------------- 2. BoA-style: signed amounts by section, checks section, fee + waiver
export function us_boa_sections() {
  const opening = 2345.67;
  const dep = [
    T('2026-11-05', ['ACME LOGISTICS DES:PAYROLL ID:000112233 INDN:EXAMPLE,ROBERT', 'CO ID:1112223334 PPD'], 1925.00),
    T('2026-11-19', ['ACME LOGISTICS DES:PAYROLL ID:000112233 INDN:EXAMPLE,ROBERT', 'CO ID:1112223334 PPD'], 1925.00),
  ];
  const wd = [
    T('2026-11-03', ['CHECKCARD 1102 WHOLEFDS MKT 10234 AUSTIN TX', '24431066307100012345678'], -87.45),
    T('2026-11-07', ['ONLINE BANKING TRANSFER TO CHK 4471 CONFIRMATION#', '2283746501'], -500.00),
    T('2026-11-10', 'VERIZON WIRELESS DES:PAYMENTS ID:4471230 INDN:ROBERT EXAMPLE', -96.40),
    T('2026-11-14', ['CHECKCARD 1113 AMAZON MKTPL*RT4KD1 AMZN.COM/BILLWA', '24692166317100045678901 RECURRING CKCD'], -34.99),
    T('2026-11-21', 'BKOFAMERICA ATM 11/21 #000004421 WITHDRWL CONGRESS AVE', -160.00),
    T('2026-11-24', 'ZELLE TRANSFER TO KIM JAMES CONF# 7hb2kd91x', -75.00),
    T('2026-11-28', ['PURCHASE 1127 HOME DEPOT #6543 ROUND ROCK TX'], -212.56),
  ];
  const checks = [T('2026-11-06', '', -250.00, { check: '1041' }), T('2026-11-19', '', -325.00, { check: '1043*' })];
  const fees = [T('2026-11-30', 'Monthly Maintenance Fee', -12.00), T('2026-11-30', 'Monthly Maintenance Fee Waiver', 12.00)];
  const all = [...dep, ...wd, ...checks, ...fees];
  const closing = round2(opening + sum(all));
  const sec = (title, rows, total) => `<div class="sec">${title}</div><table><tr class="hdr"><th style="width:60pt">Date</th><th>Description</th><th class="n" style="width:80pt">Amount</th></tr>
${rows.map(t => `<tr><td>${fd(t.d, 'MM/DD/YY')}</td><td>${lines(t.desc)}</td><td class="n">${money(t.amt)}</td></tr>`).join('\n')}
<tr class="tot"><td colspan="2">${total}</td><td class="n">${money(sum(rows), { cur: '$', neg: 'minus' })}</td></tr></table>`;
  const body = `<div class="page"><h1>Lakeshore Bank</h1>
<div>Your Adv Plus Banking</div><div>for November 1, 2026 to November 30, 2026 &nbsp;&nbsp; Account number: 4471 2290 1183</div>
<div class="small">ROBERT EXAMPLE | 88 OAK HOLLOW DR | AUSTIN TX 78745</div>
<div class="box"><b>Account summary</b><table style="width:65%">
<tr><td>Beginning balance on November 1, 2026</td><td class="r">$${money(opening)}</td></tr>
<tr><td>Deposits and other additions</td><td class="r">${money(sum(dep))}</td></tr>
<tr><td>Withdrawals and other subtractions</td><td class="r">${money(sum(wd))}</td></tr>
<tr><td>Checks</td><td class="r">${money(sum(checks))}</td></tr>
<tr><td>Service fees</td><td class="r">${money(sum(fees))}</td></tr>
<tr><td><b>Ending balance on November 30, 2026</b></td><td class="r"><b>$${money(closing)}</b></td></tr></table></div>
${sec('Deposits and other additions', dep, 'Total deposits and other additions')}
${sec('Withdrawals and other subtractions', wd, 'Total withdrawals and other subtractions')}
<div class="foot">Page 1 of 2</div></div>
<div class="page"><div class="small">ROBERT EXAMPLE | Account # 4471 2290 1183 | November 1, 2026 to November 30, 2026</div>
<div class="sec">Checks</div><table><tr class="hdr"><th style="width:60pt">Date</th><th style="width:70pt">Check #</th><th class="n" style="width:80pt">Amount</th><th></th></tr>
${checks.map(t => `<tr><td>${fd(t.d, 'MM/DD/YY')}</td><td>${t.check}</td><td class="n">${money(t.amt)}</td><td></td></tr>`).join('\n')}
<tr class="tot"><td colspan="2">Total checks</td><td class="n">${money(sum(checks), { cur: '$' })}</td><td></td></tr></table>
<div class="small">* There is a gap in sequential check numbers</div>
<div class="sec">Service fees</div><table><tr class="hdr"><th style="width:60pt">Date</th><th>Transaction description</th><th class="n" style="width:80pt">Amount</th></tr>
${fees.map(t => `<tr><td>${fd(t.d, 'MM/DD/YY')}</td><td>${t.desc}</td><td class="n">${money(t.amt)}</td></tr>`).join('\n')}
<tr class="tot"><td colspan="2">Total service fees</td><td class="n">$0.00</td></tr></table>
<div class="sec">Daily ledger balances</div><table style="width:80%"><tr class="hdr"><th>Date</th><th class="n">Balance ($)</th><th>Date</th><th class="n">Balance ($)</th></tr>
<tr><td>11/03</td><td class="n">${money(opening - 87.45)}</td><td>11/05</td><td class="n">${money(opening - 87.45 + 1925)}</td></tr></table>
<div class="foot">Page 2 of 2 &nbsp; Lakeshore Bank, N.A. Member FDIC.</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: all.map(t => t.check ? { ...t, key: t.check.replace('*', '') } : t), opening, closing,
    notes: 'BoA-style: withdrawals printed negative, deposits positive; two-line descriptions with long reference digits; check section with Check # only (one with *); fee and fee waiver on same day; daily ledger balances grid.' };
}

// ---------------------------------------------------------------- 3. Wells-style daily ending balance, 2 pages, wraps, duplicates
export function us_wells_daily() {
  const opening = 1234.56;
  const raw = [
    T('2026-11-02', ['Purchase authorized on 10/31 Heb Gas #412 Austin TX', 'S386304512345678 Card 6121'], -41.20),
    T('2026-11-02', ['Recurring Payment authorized on 11/01 Planet Fitness', '844-880-7180 NH S466305123456789 Card 6121'], -24.99),
    T('2026-11-03', 'Acme Logistics Payroll 261103 0001234567 Example Robert', 1810.33),
    T('2026-11-04', ['Online Transfer to Example R Way2Save Savings xxxxxx4471', 'Ref #Ib0Ghk7Ryd on 11/04/26'], -200.00),
    T('2026-11-05', 'Check', -425.00, { check: '1205' }),
    T('2026-11-06', ['Purchase authorized on 11/05 Torchy\'s Tacos Austin TX', 'S586309876543210 Card 6121'], -18.76),
    T('2026-11-09', 'Zelle to Kim J on 11/09 Ref #Rp0Abc12Def Rent Share', -650.00),
    T('2026-11-09', 'ATT Payment 110826 778899001Epay5 Robert Example', -85.12),
    T('2026-11-10', ['Purchase authorized on 11/08 Costco Whse #0681', 'Austin TX P00000000123456789 Card 6121'], -163.48),
    T('2026-11-12', 'Zelle to Kim J on 11/12 Ref #Rp0Xyz99Lmn Utilities', -50.00),
    T('2026-11-12', 'Zelle to Kim J on 11/12 Ref #Rp0Xyz99Lmn Utilities', -50.00),
    T('2026-11-13', 'Mobile Deposit : Ref Number :412130045678', 260.00),
    T('2026-11-16', ['Purchase authorized on 11/14 Amazon.com*Rt56Kd1', 'Amzn.com/Bill WA S306318765432109 Card 6121'], -29.99),
    T('2026-11-16', ['Purchase Return authorized on 11/15 Amazon.com', 'Amzn.com/Bill WA S616319876501234 Card 6121'], 29.99),
    T('2026-11-17', 'Acme Logistics Payroll 261117 0001234567 Example Robert', 1810.33),
    T('2026-11-18', 'Check', -120.00, { check: '1206' }),
    T('2026-11-19', ['Purchase authorized on 11/18 Spec\'s Liquor #12', 'Austin TX S386322233344455 Card 6121'], -38.41),
    T('2026-11-20', 'Texas Gas Service Bill Pay 112026 0099887766 Robert Example', -64.70),
    T('2026-11-23', ['Purchase authorized on 11/21 Whole Foods Market', 'Austin TX S466325566778899 Card 6121'], -97.15),
    T('2026-11-23', 'ATM Withdrawal authorized on 11/23 600 Congress Ave Austin TX 0004412 ATM ID 0090H Card 6121', -100.00),
    T('2026-11-24', 'Online Transfer From Example R Way2Save Savings xxxxxx4471 Ref #Ib0Lmn3Pqr', 300.00),
    T('2026-11-25', ['Purchase authorized on 11/24 Target T-1792', 'Austin TX S586328899001122 Card 6121'], -76.33),
    T('2026-11-27', 'Capital One Crcardpmt 261127 4Abc123Def45678 Robert Example', -400.00),
    T('2026-11-30', 'Monthly Service Fee', -10.00),
  ];
  const txns = withBalances(opening, raw);
  // daily balance only on last row of each day
  txns.forEach((t, i) => { t.showBal = !txns[i + 1] || txns[i + 1].d !== t.d; });
  const closing = txns[txns.length - 1].bal;
  const dep = raw.filter(t => t.amt > 0), wd = raw.filter(t => t.amt < 0);
  const head = `<tr class="hdr"><th style="width:38pt">Date</th><th style="width:42pt">Check<br>Number</th><th>Description</th><th class="n" style="width:62pt">Deposits/<br>Additions</th><th class="n" style="width:68pt">Withdrawals/<br>Subtractions</th><th class="n" style="width:62pt">Ending daily<br>balance</th></tr>`;
  const row = t => `<tr><td>${fd(t.d, 'M/D')}</td><td>${t.check || ''}</td><td>${lines(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.showBal ? money(t.bal) : ''}</td></tr>`;
  const p1 = txns.slice(0, 14), p2 = txns.slice(14);
  const foot = n => `<div class="foot">Sheet Seq = 0041871 &nbsp; Sheet 0000${n} of 00002 &nbsp;&nbsp; Prairie State Bank, N.A. Member FDIC</div>`;
  const body = `<div class="page"><h1>Prairie State Bank</h1><div>Everyday Checking &nbsp; November 30, 2026 &nbsp; Page 1 of 2</div>
<div class="small">ROBERT EXAMPLE<br>2207 BLUEBONNET LN<br>AUSTIN TX 78704</div>
<div class="box"><b>Activity summary</b><table style="width:55%">
<tr><td>Beginning balance on 11/1</td><td class="r">$${money(opening)}</td></tr>
<tr><td>Deposits/Additions</td><td class="r">${money(sum(dep))}</td></tr>
<tr><td>Withdrawals/Subtractions</td><td class="r">- ${money(-sum(wd))}</td></tr>
<tr><td><b>Ending balance on 11/30</b></td><td class="r"><b>$${money(closing)}</b></td></tr></table>
<div class="small">Account number: 9821004471 &nbsp; ROBERT EXAMPLE &nbsp; Texas account terms and conditions apply</div></div>
<div class="sec">Transaction history</div><table>${head}${p1.map(row).join('\n')}</table>${foot(1)}</div>
<div class="page"><div>November 30, 2026 &nbsp; Page 2 of 2</div><div class="sec">Transaction history (continued)</div>
<table>${head}${p2.map(row).join('\n')}
<tr class="tot"><td></td><td></td><td>Ending balance on 11/30</td><td></td><td></td><td class="n">${money(closing)}</td></tr>
<tr class="tot"><td></td><td></td><td>Totals</td><td class="n">$${money(sum(dep))}</td><td class="n">$${money(-sum(wd))}</td><td></td></tr></table>
<div class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>${foot(2)}</div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw.map(t => t.check ? { ...t, key: 'Check' } : t), opening, closing,
    notes: 'Wells-style: two-line headers, balance only on last row of each day, wrapped descriptions, check numbers, duplicate same-day Zelle rows, purchase + same-day return, Totals row.' };
}

// ---------------------------------------------------------------- 4. card crossing New Year, FX lines, fee, interest, APR table
export function us_card_yearcross() {
  const prev = 1284.10;
  const pay = [T('2025-12-21', 'AUTOMATIC PAYMENT - THANK YOU', 1284.10), T('2026-01-04', 'AMAZON MKTPL*RT4KD1 AMZN.COM/BILL WA', 50.00)];
  const pur = [
    T('2025-12-15', 'STARBUCKS STORE 08421 SEATTLE WA', -6.45),
    T('2025-12-18', 'UBER *TRIP HELP.UBER.COM CA', -23.18),
    T('2025-12-24', 'TARGET 00012345 BELLEVUE WA', -142.66),
    T('2025-12-27', 'HOTEL LISBOA CENTRO LISBOA', -130.50, { fx: ['12/27 EURO', '120.00 X 1.087500 (EXCHANGE RATE)'] }),
    T('2025-12-31', 'COSTCO WHSE #0012 ISSAQUAH WA', -210.34),
    T('2025-12-31', 'COSTCO WHSE #0012 ISSAQUAH WA', -210.34),
    T('2026-01-02', 'DELTA AIR 0062345678901 ATLANTA GA', -389.20),
    T('2026-01-09', 'SHELL OIL 57444 REDMOND WA', -52.40),
  ];
  const fees = [T('2025-12-27', 'FOREIGN TRANSACTION FEE', -3.92)];
  const intr = [T('2026-01-13', 'PURCHASE INTEREST CHARGE', -14.27)];
  const all = [...pay, ...pur, ...fees, ...intr];
  const newBal = round2(prev - sum(all));
  const r = t => `<tr><td style="width:60pt">${fd(t.d, 'MM/DD')}</td><td>${esc(t.desc)}</td><td class="n" style="width:80pt">${money(-t.amt)}</td></tr>` +
    (t.fx ? t.fx.map(x => `<tr><td></td><td style="padding-left:14pt">${esc(x)}</td><td></td></tr>`).join('') : '');
  const sub = s => `<tr><td colspan="3" style="font-weight:bold;padding-top:6pt">${s}</td></tr>`;
  const body = `<div class="page"><h1>Summit Card Services</h1><div>Summit Freedom Visa &nbsp; Account Number: XXXX XXXX XXXX 9921</div>
<div class="box"><b>ACCOUNT SUMMARY</b><table style="width:60%">
<tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr>
<tr><td>Payment, Credits</td><td class="r">-$${money(sum(pay))}</td></tr>
<tr><td>Purchases</td><td class="r">+$${money(-sum(pur))}</td></tr>
<tr><td>Cash Advances</td><td class="r">$0.00</td></tr>
<tr><td>Balance Transfers</td><td class="r">$0.00</td></tr>
<tr><td>Fees Charged</td><td class="r">+$${money(-sum(fees))}</td></tr>
<tr><td>Interest Charged</td><td class="r">+$${money(-sum(intr))}</td></tr>
<tr><td><b>New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr>
<tr><td>Opening/Closing Date</td><td class="r">12/14/25 - 01/13/26</td></tr>
<tr><td>Credit Access Line</td><td class="r">$8,500</td></tr>
<tr><td>Available Credit</td><td class="r">$${money(8500 - newBal)}</td></tr></table></div>
<div class="box"><b>PAYMENT INFORMATION</b><table style="width:60%"><tr><td>New Balance</td><td class="r">$${money(newBal)}</td></tr>
<tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr><tr><td>Payment Due Date</td><td class="r">02/10/26</td></tr></table></div>
<div class="sec">ACCOUNT ACTIVITY</div>
<table><tr class="hdr"><th>Date of<br>Transaction</th><th>Merchant Name or Transaction Description</th><th class="n">$ Amount</th></tr>
${sub('PAYMENTS AND OTHER CREDITS')}${pay.map(r).join('')}
${sub('PURCHASE')}${pur.map(r).join('')}
${sub('FEES CHARGED')}${fees.map(r).join('')}<tr><td></td><td><b>TOTAL FEES FOR THIS PERIOD</b></td><td class="n"><b>$${money(-sum(fees))}</b></td></tr>
${sub('INTEREST CHARGED')}${intr.map(r).join('')}<tr><td></td><td><b>TOTAL INTEREST FOR THIS PERIOD</b></td><td class="n"><b>$${money(-sum(intr))}</b></td></tr>
</table>
<div class="sec">2026 Totals Year-to-Date</div><table style="width:60%"><tr><td>Total fees charged in 2026</td><td class="r">$0.00</td></tr><tr><td>Total interest charged in 2026</td><td class="r">$${money(-sum(intr))}</td></tr></table>
<div class="sec">INTEREST CHARGES</div><table><tr class="hdr"><th>Balance Type</th><th class="r">Annual Percentage Rate (APR)</th><th class="r">Balance Subject To Interest Rate</th><th class="r">Interest Charges</th></tr>
<tr><td>Purchases</td><td class="r">21.49%(v)(d)</td><td class="r">$812.40</td><td class="r">$${money(-sum(intr))}</td></tr>
<tr><td>Cash Advances</td><td class="r">27.49%(v)(d)</td><td class="r">- 0 -</td><td class="r">- 0 -</td></tr></table>
<div class="foot">31 Days in Billing Period &nbsp; Page 1 of 1 &nbsp; Statement Date: 01/13/26</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: all, opening: prev, closing: newBal,
    notes: 'Chase-card style: period 12/14/25 - 01/13/26 with MM/DD dates crossing New Year; payment and return negative; FX detail lines (one starts with a date); duplicate Costco rows; fee and interest subsections with totals; APR table after activity.' };
}

// ---------------------------------------------------------------- 5. Amex-style card: asterisk dates, $ amounts, multi-line, FX description
export function us_card_amex() {
  const prev = 2104.33;
  const pays = [T('2026-11-02', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', 2104.33, { star: true })];
  const creds = [T('2026-11-10', ['AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA', 'MERCHANDISE RETURN'], 50.00)];
  const chg = [
    T('2026-11-03', ['WHOLEFDS MKT 10234 AUSTIN TX', 'GROCERY STORE'], -87.12),
    T('2026-11-05', ['LYFT *RIDE TUE 5PM SAN FRANCISCO CA', 'LYFT.COM'], -18.40),
    T('2026-11-08', ['BRITISH AIRWAYS LONDON', 'Foreign Spend Amount: 412.00 British Pounds', 'Commission Amount: 0.00', 'Currency Exchange Rate: 1.2913'], -532.02),
    T('2026-11-14', ['HILTON GARDEN INN DALLAS TX', 'LODGING'], -189.33),
    T('2026-11-20', ['DELTA AIR LINES ATLANTA GA', 'PASSENGER TICKET 0062345678901'], -412.80),
    T('2026-11-25', ['APPLE.COM/BILL 866-712-7753 CA', 'ICLOUD STORAGE'], -9.99),
    T('2026-11-25', ['APPLE.COM/BILL 866-712-7753 CA', 'ICLOUD STORAGE'], -9.99),
  ];
  const all = [...pays, ...creds, ...chg];
  const newBal = round2(prev - sum(all));
  const r = t => `<tr><td style="width:62pt">${fd(t.d, 'MM/DD/YY')}${t.star ? '*' : ''}</td><td>${lines(t.desc)}</td><td class="n" style="width:80pt">${money(-t.amt, { cur: '$', neg: 'minus' })}</td></tr>`;
  const tbl = rows => `<table><tr class="hdr"><th>Date</th><th>Description</th><th class="n">Amount</th></tr>${rows}</table>`;
  const body = `<div class="page"><h1>Bluewater Express</h1><div>Gold Card &nbsp; ROBERT EXAMPLE &nbsp; Closing Date 11/27/26 &nbsp; Account Ending 1-23456</div>
<div class="box"><table style="width:55%">
<tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr>
<tr><td>Payments/Credits</td><td class="r">-$${money(sum(pays) + sum(creds))}</td></tr>
<tr><td>New Charges</td><td class="r">+$${money(-sum(chg))}</td></tr>
<tr><td>Fees</td><td class="r">+$0.00</td></tr>
<tr><td>Interest Charged</td><td class="r">+$0.00</td></tr>
<tr><td><b>New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr>
<tr><td>Minimum Payment Due</td><td class="r">$40.00</td></tr>
<tr><td>Payment Due Date</td><td class="r">12/22/26</td></tr></table></div>
<div class="small">* Indicates posting date</div>
<div class="sec">Payments and Credits</div>
${tbl(`<tr><td colspan="3"><b>Payments</b></td></tr>${pays.map(r).join('')}<tr><td colspan="3"><b>Credits</b></td></tr>${creds.map(r).join('')}
<tr><td></td><td><b>Total Payments and Credits</b></td><td class="n"><b>-$${money(sum(pays) + sum(creds))}</b></td></tr>`)}
<div class="sec">New Charges</div><div class="small">ROBERT EXAMPLE &nbsp; Card Ending 1-23456</div>
${tbl(chg.map(r).join('') + `<tr><td></td><td><b>Total New Charges</b></td><td class="n"><b>$${money(-sum(chg))}</b></td></tr>`)}
<div class="sec">Fees</div><table><tr><td>Total Fees for this Period</td><td class="n">$0.00</td></tr></table>
<div class="sec">Interest Charged</div><table><tr><td>Total Interest Charged for this Period</td><td class="n">$0.00</td></tr></table>
<div class="sec">2026 Fees and Interest Totals Year-to-Date</div><table style="width:60%"><tr><td>Total Fees in 2026</td><td class="r">$0.00</td></tr><tr><td>Total Interest in 2026</td><td class="r">$0.00</td></tr></table>
<div class="foot">p. 1/1 &nbsp; Bluewater Express Centurion Bank &nbsp; Customer Care: 1-800-555-0199</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: all, opening: prev, closing: newBal,
    notes: 'Amex-style: "11/02/26*" date, "$" signed amounts, multi-line descriptions incl. foreign spend lines with decimals, duplicate Apple rows, separate payment/credit and charges tables.' };
}

// ---------------------------------------------------------------- 6. credit union mainframe monospace
export function us_cu_mono() {
  const opening = 1502.33;
  const raw = [
    T('2026-11-03', 'POS WITHDRAWAL 24 HOUR FITNESS #123 AUSTIN TX', -45.99),
    T('2026-11-04', 'ACH DEPOSIT ACME LOGISTICS PAYROLL', 1205.00),
    T('2026-11-06', '7-ELEVEN 34211 AUSTIN TX POS', -12.48),
    T('2026-11-09', 'SHARE DRAFT #0318', -220.00),
    T('2026-11-12', 'ATM WITHDRAWAL 4500 S LAMAR', -60.00),
    T('2026-11-12', 'ATM FEE', -2.50),
    T('2026-11-18', 'ACH DEPOSIT ACME LOGISTICS PAYROLL', 1205.00),
    T('2026-11-20', 'ACH WITHDRAWAL GEICO AUTO INS', -133.25),
    T('2026-11-23', 'TRANSFER TO SHARE 0001', -250.00),
    T('2026-11-30', 'DIVIDEND EARNED .05% APY', 0.42),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const pad = (s, n) => s.length >= n ? s : s + ' '.repeat(n - s.length);
  const lpad = (s, n) => s.length >= n ? s : ' '.repeat(n - s.length) + s;
  const amt = v => v > 0 && v < 1 ? money(v).replace(/^0/, '') : money(v);
  const L = [];
  L.push('RIVERBEND FEDERAL CREDIT UNION                       STATEMENT PERIOD 11/01/26 THRU 11/30/26');
  L.push('PO BOX 4400  AUSTIN TX 78765                         MEMBER NUMBER 0012345678');
  L.push('');
  L.push('ROBERT EXAMPLE');
  L.push('2207 BLUEBONNET LN');
  L.push('AUSTIN TX 78704');
  L.push('');
  L.push('SHARE DRAFT CHECKING                    ACCOUNT 0012345678-S0010');
  L.push('');
  L.push('DATE   TRANSACTION DESCRIPTION                          AMOUNT       BALANCE');
  L.push('11/01  PREVIOUS BALANCE                                            ' + lpad(money(opening), 10));
  for (const t of txns) L.push(fd(t.d, 'MM/DD') + '  ' + pad(t.desc, 45) + lpad(amt(t.amt), 12) + '  ' + lpad(money(t.bal), 10));
  L.push('11/30  NEW BALANCE                                                 ' + lpad(money(closing), 10));
  const dep = raw.filter(t => t.amt > 0), wd = raw.filter(t => t.amt < 0);
  L.push('');
  L.push(`       TOTAL DEPOSITS ${money(sum(dep))}    TOTAL WITHDRAWALS ${money(-sum(wd))}`);
  L.push('');
  L.push('       DIVIDEND YEAR TO DATE 4.61     FEDERALLY INSURED BY NCUA');
  const body = `<div class="page"><pre style="font-family:Courier, 'Courier New', monospace;font-size:8.5pt;line-height:1.35">${esc(L.join('\n'))}</pre><div class="foot">PAGE 1 OF 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing,
    notes: 'Mainframe monospace layout in <pre>; dated PREVIOUS BALANCE/NEW BALANCE rows; descriptions starting with digits after the date; ".42" amount without leading zero; TOTAL DEPOSITS/WITHDRAWALS line.' };
}

// ---------------------------------------------------------------- 7. online banking printout, newest first, Type column
export function us_online_newest() {
  const opening = 3120.00;
  const raw = [
    T('2026-10-01', 'ONLINE TRANSFER FROM SAV ...4471', 500.00, { type: 'CREDIT' }),
    T('2026-10-02', 'HEB #023 AUSTIN TX', -64.18, { type: 'DEBIT' }),
    T('2026-10-05', 'ACME LOGISTICS PAYROLL PPD', 1810.33, { type: 'CREDIT' }),
    T('2026-10-05', 'CITY OF AUSTIN UTIL WEB PMT', -151.02, { type: 'DEBIT' }),
    T('2026-10-08', 'CHECK 1207', -300.00, { type: 'CHECK' }),
    T('2026-10-13', 'AMAZON.COM*RT56KD1 SEATTLE WA', -42.17, { type: 'DEBIT' }),
    T('2026-10-13', 'AMAZON.COM*RT56KD1 SEATTLE WA', -42.17, { type: 'DEBIT' }),
    T('2026-10-19', 'ACME LOGISTICS PAYROLL PPD', 1810.33, { type: 'CREDIT' }),
    T('2026-10-21', 'MORTGAGE PMT CASCADE HOME LOANS', -1675.40, { type: 'DEBIT' }),
    T('2026-10-26', 'AMAZON.COM REFUND SEATTLE WA', 42.17, { type: 'CREDIT' }),
    T('2026-10-31', 'MONTHLY SERVICE CHARGE', -8.00, { type: 'DEBIT' }),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const shown = [...txns].reverse();
  const body = `<div class="page"><h1>Cascade Community Bank</h1><div>Account Activity &nbsp; Everyday Checking ...1234</div>
<div>Showing transactions from Oct 1, 2026 to Oct 31, 2026 &nbsp; Printed Nov 2, 2026</div>
<table style="margin-top:8pt"><tr class="hdr"><th style="width:80pt">Posting Date</th><th>Description</th><th style="width:60pt">Type</th><th class="n" style="width:80pt">Amount</th><th class="n" style="width:80pt">Balance</th></tr>
${shown.map(t => `<tr><td>${fd(t.d, 'Mon D, YYYY')}</td><td>${esc(t.desc)}</td><td>${t.type}</td><td class="n">${money(t.amt)}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="small" style="margin-top:8pt">Pending transactions are not shown. Balances shown are ledger balances at the end of each posting.</div>
<div class="foot">cascadecommunitybank.com &nbsp; Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: shown, opening, closing,
    notes: 'Online-banking printout: newest first, "Oct 31, 2026" dates, Type column with DEBIT/CREDIT/CHECK, signed amounts, duplicate Amazon rows and refund; no opening/closing labels.' };
}

// ---------------------------------------------------------------- 8. zero row, reversals in their own column, duplicates
export function us_zero_reversal() {
  const opening = 812.40;
  const raw = [
    T('2026-11-02', 'POS PURCHASE CORNER MARKET 0042 DALLAS TX', -23.50),
    T('2026-11-03', 'POS PURCHASE REVERSAL CORNER MARKET 0042 DALLAS TX', 23.50, { col: 'debitNeg' }),
    T('2026-11-04', 'ATM BALANCE INQUIRY 7-ELEVEN DALLAS TX', 0, { col: 'debit', optional: true }),
    T('2026-11-06', 'ACH CREDIT ACME LOGISTICS PAYROLL', 1200.00),
    T('2026-11-06', 'TRANSFER TO SAVINGS XXXXX8812', -100.00),
    T('2026-11-06', 'TRANSFER TO SAVINGS XXXXX8812', -100.00),
    T('2026-11-10', 'CHECK 2231', -300.00),
    T('2026-11-12', 'MOBILE DEPOSIT CHECK 0447', 150.00),
    T('2026-11-14', 'DEPOSITED ITEM RETURNED CHECK 0447', -150.00, { col: 'creditNeg' }),
    T('2026-11-14', 'RETURNED DEPOSIT ITEM FEE', -12.00),
    T('2026-11-16', 'RETURNED DEPOSIT ITEM FEE REFUND', 12.00),
    T('2026-11-30', 'INTEREST PAID', 0.07),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const cell = (t, which) => {
    if (which === 'debit') { if (t.col === 'debitNeg') return money(-t.amt); if (t.col === 'debit' || (t.amt < 0 && t.col !== 'creditNeg')) return money(-t.amt); return ''; }
    if (t.col === 'creditNeg') return money(t.amt);
    return t.amt > 0 && t.col !== 'debitNeg' ? money(t.amt) : '';
  };
  const body = `<div class="page"><h1>Oakridge Savings Bank</h1><div>Statement of Account &nbsp; Statement Period: 11/01/2026 - 11/30/2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; 4410 MAPLE AVE DALLAS TX 75219 &nbsp; Account: ******8811</div>
<table style="margin-top:10pt"><tr class="hdr"><th style="width:66pt">Date</th><th>Description</th><th class="n" style="width:70pt">Debits</th><th class="n" style="width:70pt">Credits</th><th class="n" style="width:76pt">Balance</th></tr>
<tr><td>11/01/2026</td><td>Beginning Balance</td><td></td><td></td><td class="n">${money(opening)}</td></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'MM/DD/YYYY')}</td><td>${esc(t.desc)}</td><td class="n">${cell(t, 'debit')}</td><td class="n">${cell(t, 'credit')}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}
<tr><td>11/30/2026</td><td>Ending Balance</td><td></td><td></td><td class="n">${money(closing)}</td></tr></table>
<div class="foot">Oakridge Savings Bank Member FDIC &nbsp; Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing,
    notes: 'Debit/Credit/Balance: purchase reversal as negative in Debits, returned deposit as negative in Credits, $0.00 balance inquiry row, duplicate transfers, fee + refund; dated Beginning/Ending Balance rows.' };
}

// ---------------------------------------------------------------- 9. card where refunds outnumber charges
export function us_card_refund_heavy() {
  const prev = 600.00;
  const credits = [
    T('2026-11-08', 'INTERNET PAYMENT - THANK YOU', 600.00, { post: '2026-11-08' }),
    T('2026-11-12', 'REI #45 AUSTIN TX RETURN', 189.95, { post: '2026-11-13' }),
    T('2026-11-19', 'NORDSTROM #0412 AUSTIN TX RETURN', 74.50, { post: '2026-11-20' }),
  ];
  const purch = [
    T('2026-11-03', 'REI #45 AUSTIN TX', -189.95, { post: '2026-11-04' }),
    T('2026-11-21', 'CHEVRON 0204512 AUSTIN TX', -48.22, { post: '2026-11-22' }),
  ];
  const all = [...credits, ...purch];
  const newBal = round2(prev - sum(all));
  const r = t => `<tr><td style="width:56pt">${fd(t.d, 'Mon D')}</td><td style="width:56pt">${fd(t.post, 'Mon D')}</td><td>${esc(t.desc)}</td><td class="n" style="width:80pt">${money(-t.amt, { cur: '$', neg: 'minus' })}</td></tr>`;
  const body = `<div class="page"><h1>Pinecrest Card</h1><div>Open Date: Oct 26, 2026 - Close Date: Nov 25, 2026 &nbsp; Account ending in 6603</div>
<div class="box"><table style="width:55%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr>
<tr><td>Payments and Credits</td><td class="r">-$${money(sum(credits))}</td></tr>
<tr><td>Purchases</td><td class="r">+$${money(-sum(purch))}</td></tr>
<tr><td>Fees and Interest Charged</td><td class="r">+$0.00</td></tr>
<tr><td><b>New Balance</b></td><td class="r"><b>${money(newBal, { cur: '$', neg: 'minus' })}</b></td></tr>
<tr><td>Minimum Payment Due</td><td class="r">$0.00</td></tr></table>
<div class="small">A negative New Balance is a credit balance. No payment is due.</div></div>
<div class="sec">Transactions</div>
<table><tr class="hdr"><th>Trans. date</th><th>Post date</th><th>Description</th><th class="n">Amount</th></tr>
<tr><td colspan="4"><b>Payments and Credits</b></td></tr>${credits.map(r).join('')}
<tr><td colspan="4"><b>Purchases</b></td></tr>${purch.map(r).join('')}</table>
<div class="foot">Pinecrest Card is issued by Pinecrest Bank. Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: all, opening: prev, closing: newBal,
    notes: 'Discover-style card with more credits (payment + 2 returns) than charges; negative new balance (credit balance). Tests the app\'s card sign choice, which assumes charges are the most common row.' };
}

// ---------------------------------------------------------------- 10. amounts vertically centred/bottom over wrapped descriptions
export function us_valign() {
  const opening = 640.00;
  const raw = [
    T('2026-11-02', ['POINT OF SALE WITHDRAWAL', 'HEB #023 1000 E 41ST ST', 'AUSTIN TX'], -54.61, { va: 'middle' }),
    T('2026-11-03', ['EXTERNAL DEPOSIT', 'ACME LOGISTICS - PAYROLL'], 1405.22, { va: 'bottom' }),
    T('2026-11-05', ['EXTERNAL WITHDRAWAL', 'CITY OF AUSTIN - UTILITY'], -131.90, { va: 'bottom' }),
    T('2026-11-05', ['SHARE DRAFT 1102'], -80.00, { va: 'top' }),
    T('2026-11-09', ['POINT OF SALE WITHDRAWAL', 'AMAZON MKTPLACE PMTS', 'AMZN.COM/BILL WA'], -27.55, { va: 'middle' }),
    T('2026-11-13', ['WITHDRAWAL TRANSFER', 'TO SHARE 0001 SAVINGS'], -300.00, { va: 'bottom' }),
    T('2026-11-17', ['EXTERNAL DEPOSIT', 'ACME LOGISTICS - PAYROLL'], 1405.22, { va: 'bottom' }),
    T('2026-11-20', ['POINT OF SALE WITHDRAWAL', 'TORCHYS TACOS 0042', 'AUSTIN TX'], -21.37, { va: 'middle' }),
    T('2026-11-24', ['EXTERNAL WITHDRAWAL', 'GEICO - AUTO INS', 'ID 0012345678'], -133.25, { va: 'middle' }),
    T('2026-11-30', ['DIVIDEND'], 0.38, { va: 'top' }),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Bluebonnet Credit Union</h1><div>Statement Period: 11/01/2026 to 11/30/2026</div>
<div class="small">ROBERT EXAMPLE &nbsp; Member #88120</div>
<div class="box"><table style="width:50%"><tr><td>Beginning Balance</td><td class="r">$${money(opening)}</td></tr><tr><td>Ending Balance</td><td class="r">$${money(closing)}</td></tr></table></div>
<div class="sec">REGULAR CHECKING</div>
<table><tr class="hdr"><th style="width:62pt">Date</th><th>Transaction Description</th><th class="n" style="width:72pt">Withdrawals</th><th class="n" style="width:72pt">Deposits</th><th class="n" style="width:72pt">Balance</th></tr>
${txns.map(t => `<tr style="border-bottom:0.3pt solid #ccc"><td style="vertical-align:top">${fd(t.d, 'MM/DD/YYYY')}</td><td style="vertical-align:top">${lines(t.desc)}</td><td class="n" style="vertical-align:${t.va}">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n" style="vertical-align:${t.va}">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n" style="vertical-align:${t.va}">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Federally insured by NCUA &nbsp; Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing,
    notes: 'Date top-aligned, amounts centred or bottom-aligned across 2-3 line descriptions.' };
}

// ---------------------------------------------------------------- 11. checking crossing New Year, no years on rows
export function us_yearcross_checking() {
  const opening = 2210.00;
  const raw = [
    T('2025-12-16', 'DEBIT CARD PURCHASE HOLIDAY DEPOT HOUSTON TX', -84.12),
    T('2025-12-19', 'DIRECT DEP GULF REFINING PAYROLL', 1950.00),
    T('2025-12-22', 'DEBIT CARD PURCHASE TOYS 4 ALL HOUSTON TX', -212.40),
    T('2025-12-26', 'ONLINE BILL PAY CENTERPOINT ENERGY', -118.77),
    T('2025-12-31', 'INTEREST PAYMENT', 1.12),
    T('2026-01-02', 'DIRECT DEP GULF REFINING PAYROLL', 1950.00),
    T('2026-01-05', 'CHECK #3310', -1450.00),
    T('2026-01-09', 'DEBIT CARD PURCHASE KROGER #0341 HOUSTON TX', -96.58),
    T('2026-01-12', 'ATM WITHDRAWAL 2201 MAIN ST HOUSTON', -100.00),
    T('2026-01-15', 'SERVICE CHARGE', -6.00),
  ];
  const txns = withBalances(opening, raw);
  const closing = txns[txns.length - 1].bal;
  const body = `<div class="page"><h1>Gulf Coast National Bank</h1>
<div>Statement Period December 16, 2025 through January 15, 2026</div><div class="small">ANNA EXAMPLE &nbsp; Account Number 0044129980</div>
<div class="box"><table style="width:55%"><tr><td>Previous Balance</td><td class="r">${money(opening)}</td></tr>
<tr><td>Deposits / Credits</td><td class="r">${money(sum(raw.filter(t => t.amt > 0)))}</td></tr><tr><td>Withdrawals / Debits</td><td class="r">${money(-sum(raw.filter(t => t.amt < 0)))}</td></tr>
<tr><td>Ending Balance</td><td class="r">${money(closing)}</td></tr></table></div>
<table><tr class="hdr"><th style="width:44pt">Date</th><th>Description</th><th class="n" style="width:76pt">Withdrawals</th><th class="n" style="width:76pt">Deposits</th><th class="n" style="width:76pt">Balance</th></tr>
${txns.map(t => `<tr><td>${fd(t.d, 'MM/DD')}</td><td>${esc(t.desc)}</td><td class="n">${t.amt < 0 ? money(-t.amt) : ''}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${money(t.bal)}</td></tr>`).join('\n')}</table>
<div class="foot">Member FDIC &nbsp; Page 1 of 1</div></div>`;
  return { region: 'US', kind: 'bank', size: 'Letter', html: doc({ body }), txns: raw, opening, closing, notes: 'Checking statement crossing New Year with MM/DD dates; "Previous Balance" summary label.' };
}

// ---------------------------------------------------------------- 12. Wells-card-like: Credits and Charges columns, reference numbers
export function us_card_two_cols() {
  const prev = 455.10;
  const rows = [
    T('2026-11-04', 'ONLINE PAYMENT THANK YOU', 455.10, { post: '2026-11-04', ref: 'F3740009X00CHGDDA' }),
    T('2026-11-02', 'SAFEWAY #1612 DENVER CO', -73.28, { post: '2026-11-03', ref: '2443106B2009VR4W1' }),
    T('2026-11-07', 'XCEL ENERGY-PSCO 800-481-4700 CO', -96.14, { post: '2026-11-08', ref: '2469216B9008KQ3L2' }),
    T('2026-11-11', 'KING SOOPERS #0094 DENVER CO', -58.80, { post: '2026-11-12', ref: '2443106BJ00HX2W7A' }),
    T('2026-11-15', 'KING SOOPERS #0094 DENVER CO RETURN', 12.99, { post: '2026-11-16', ref: '7443106BN00JX6P1C' }),
    T('2026-11-22', 'UNITED 0162345678901 HOUSTON TX', -318.60, { post: '2026-11-23', ref: '2443106BW00PL9Z4D' }),
    T('2026-11-28', 'INTEREST CHARGE ON PURCHASES', -0.00, { post: '2026-11-28', ref: '', optional: true }),
  ];
  const all = rows.filter(t => t.amt !== 0);
  const newBal = round2(prev - sum(rows));
  const r = t => `<tr><td>${fd(t.d, 'MM/DD')}</td><td>${fd(t.post, 'MM/DD')}</td><td style="font-size:7.5pt">${t.ref}</td><td>${esc(t.desc)}</td><td class="n">${t.amt > 0 ? money(t.amt) : ''}</td><td class="n">${t.amt <= 0 ? money(-t.amt) : ''}</td></tr>`;
  const body = `<div class="page"><h1>Frontier Bank Visa Signature</h1><div>Statement Period 10/29/2026 to 11/28/2026 &nbsp; Account Number Ending in 4410</div>
<div class="box"><table style="width:55%"><tr><td>Previous Balance</td><td class="r">$${money(prev)}</td></tr><tr><td>- Payments</td><td class="r">$455.10</td></tr>
<tr><td>- Other Credits</td><td class="r">$12.99</td></tr><tr><td>+ Purchases, Balance Transfers &amp; Other Charges</td><td class="r">$${money(73.28 + 96.14 + 58.80 + 318.60)}</td></tr>
<tr><td>+ Interest Charged</td><td class="r">$0.00</td></tr><tr><td><b>= New Balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr></table></div>
<div class="sec">Transactions</div>
<table><tr class="hdr"><th style="width:40pt">Trans<br>Date</th><th style="width:40pt">Post<br>Date</th><th style="width:100pt">Reference Number</th><th>Description</th><th class="n" style="width:62pt">Credits</th><th class="n" style="width:62pt">Charges</th></tr>
<tr><td colspan="6"><b>Payments</b></td></tr>${r(rows[0])}
<tr><td colspan="6"><b>Other Credits</b></td></tr>${r(rows[4])}
<tr><td colspan="6"><b>Purchases, Balance Transfers &amp; Other Charges</b></td></tr>${[rows[1], rows[2], rows[3], rows[5]].map(r).join('')}
<tr><td colspan="6"><b>Interest Charged</b></td></tr>${r(rows[6])}
<tr><td></td><td></td><td></td><td><b>TOTAL INTEREST FOR THIS PERIOD</b></td><td></td><td class="n">$0.00</td></tr></table>
<div class="foot">Page 1 of 1</div></div>`;
  const printed = [rows[0], rows[4], rows[1], rows[2], rows[3], rows[5], rows[6]];
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: printed, opening: prev, closing: newBal,
    notes: 'Wells-card-like: Trans/Post dates, alphanumeric Reference Number column, separate Credits and Charges columns, grouped by section (not date order), a $0.00 interest row.' };
}

// ---------------------------------------------------------------- 13. Citi-like: all amounts positive, sign only from section heading
export function us_card_sections_positive() {
  const prev = 980.00;
  const pay = [T('2026-11-06', 'ONLINE PAYMENT, THANK YOU', 980.00), T('2026-11-12', 'BEST BUY 00010447 AUSTIN TX CREDIT', 64.99)];
  const pur = [
    T('2026-10-28', 'BEST BUY 00010447 AUSTIN TX', -64.99),
    T('2026-11-01', 'WHOLE FOODS MARKET AUSTIN TX', -102.33),
    T('2026-11-09', 'SOUTHWES 5262345678901 DALLAS TX', -287.96),
    T('2026-11-17', 'H-E-B #023 AUSTIN TX', -71.40),
    T('2026-11-21', 'SPOTIFY USA NEW YORK NY', -11.99),
  ];
  const all = [...pay, ...pur];
  const newBal = round2(prev - sum(all));
  const post = d => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  for (const t of all) t.post = post(t.d);
  const r = t => `<tr><td style="width:44pt">${fd(t.d, 'MM/DD')}</td><td style="width:44pt">${fd(t.post, 'MM/DD')}</td><td>${esc(t.desc)}</td><td class="n" style="width:80pt">$${money(Math.abs(t.amt))}</td></tr>`;
  const body = `<div class="page"><h1>Keystone Card</h1><div>Billing Period: 10/27/26-11/25/26 &nbsp; Account number ending in: 7734</div>
<div class="box"><table style="width:55%"><tr><td>Previous balance</td><td class="r">$${money(prev)}</td></tr><tr><td>Payments</td><td class="r">-$980.00</td></tr><tr><td>Credits</td><td class="r">-$64.99</td></tr>
<tr><td>Purchases</td><td class="r">+$${money(-sum(pur))}</td></tr><tr><td>Fees</td><td class="r">+$0.00</td></tr><tr><td>Interest</td><td class="r">+$0.00</td></tr>
<tr><td><b>New balance</b></td><td class="r"><b>$${money(newBal)}</b></td></tr></table></div>
<div class="sec">Payments, Credits and Adjustments</div><table><tr class="hdr"><th>Sale<br>Date</th><th>Post<br>Date</th><th>Description</th><th class="n">Amount</th></tr>${pay.map(r).join('')}</table>
<div class="sec">Standard Purchases</div><table><tr class="hdr"><th>Sale<br>Date</th><th>Post<br>Date</th><th>Description</th><th class="n">Amount</th></tr>${pur.map(r).join('')}
<tr class="tot"><td></td><td></td><td>Total standard purchases for this period</td><td class="n">$${money(-sum(pur))}</td></tr></table>
<div class="foot">Page 1 of 1 &nbsp; Customer Service 1-888-555-0142</div></div>`;
  return { region: 'US', kind: 'card', size: 'Letter', html: doc({ body }), txns: all, opening: prev, closing: newBal,
    notes: 'Citi-like card: "Sale Date" header, every amount printed positive, payments/credits vs purchases told apart only by section heading.' };
}
