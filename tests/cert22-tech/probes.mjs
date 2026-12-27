// cert22 probes: realistic synthetic statements (HTML printed to PDF by headless Chrome).
// Each probe: { id, kind: 'bank'|'card'|'loan', html, rows: [{date, amount}] } where amount is what the
// exported CSV should hold after following the page's recommendation (bank: money in +, out -;
// card with "charges negative": charges -, payments/refunds +; loan: either convention, if consistent).
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = iso => iso.slice(5, 7) + '/' + iso.slice(8, 10);
const dmon = iso => `${+iso.slice(8, 10)} ${MON[+iso.slice(5, 7) - 1]}`;
const ddmon = iso => `${iso.slice(8, 10)} ${MON[+iso.slice(5, 7) - 1]}`;
const mond = iso => `${MON[+iso.slice(5, 7) - 1]} ${iso.slice(8, 10)}`;
const dmy2 = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
const CSS = `@page{size:letter;margin:0.5in}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#000;margin:0}
table{border-collapse:collapse;width:100%;table-layout:fixed;margin:2px 0 8px}th{text-align:left;font-weight:bold;border-bottom:1px solid #000;padding:2px 4px;vertical-align:bottom}
td{padding:2px 4px;vertical-align:top}.r{text-align:right}.pb{page-break-before:always}h1{font-size:13pt;margin:0 0 4px}h2{font-size:10pt;margin:10px 0 2px}
.sum td{padding:1px 4px}.small{font-size:7pt;color:#333}.box{border:1px solid #000;padding:4px;margin:4px 0}`;
const html = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;
// cols: [[label, widthPct, right?]], rows: arrays of cell strings
const tbl = (cols, rows, cls = '') => `<table class="${cls}"><colgroup>${cols.map(c => `<col style="width:${c[1]}%">`).join('')}</colgroup>${cols.some(c => c[0]) ? `<thead><tr>${cols.map(c => `<th class="${c[2] ? 'r' : ''}">${c[0]}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i] && cols[i][2] ? 'r' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const sum = pairs => tbl([['', 40], ['', 20, 1], ['', 40]], pairs.map(([a, b]) => [a, b, '']), 'sum');
const run = (open, rows) => { let b = open; return rows.map(r => { b = Math.round((b + r.amount) * 100) / 100; return { ...r, bal: b }; }); };
const lastOfDay = rows => rows.map((r, i) => ({ ...r, showBal: i === rows.length - 1 || rows[i + 1].date !== r.date }));
const T = (date, desc, amount, extra = {}) => ({ date, desc, amount, ...extra });

export const probes = [];
const add = p => probes.push(p);

// ---------------------------------------------------------------- 1. US checking, positive amounts in sections, daily balance grid
{
  const dep = [T('2026-10-17', 'Payroll Deposit ACME LOGISTICS PPD ID: 9111111101', 2125.00), T('2026-10-24', 'Remote Online Deposit 1', 310.55), T('2026-10-31', 'Payroll Deposit ACME LOGISTICS PPD ID: 9111111101', 2125.00)];
  const chk = [T('2026-10-22', '1043', -250.00), T('2026-11-05', '1044', -200.00)];
  const atm = [T('2026-10-19', 'Card Purchase 10/18 Whole Foods Mkt #10234 Austin TX Card 4421', -86.17), T('2026-10-21', 'ATM Withdrawal 10/21 1200 Congress Ave Austin TX Card 4421', -100.00), T('2026-10-27', 'Card Purchase 10/26 Heb #594 Austin TX Card 4421', -126.31), T('2026-11-08', 'Recurring Card Purchase 11/08 Netflix.com Netflix.com CA Card 4421', -15.49)];
  const el = [T('2026-10-20', '10/20 Online Payment 1234567890 To City Of Austin Utilities', -164.22), T('2026-11-01', 'Orig CO Name:Lakeview Mortgage Orig ID:1234567890 Desc Date:Nov 01 CO Entry Descr:Mtg Pymt', -1733.67), T('2026-11-10', 'Zelle Payment To Dana Ruiz Jpm99a1b2c3', -60.00)];
  const fee = [T('2026-11-13', 'Monthly Service Fee', -12.00)];
  const open = 3215.40;
  const all = [...dep, ...chk, ...atm, ...el, ...fee];
  const close = Math.round((open + all.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const total = (l, rows) => `<tr><td></td><td><b>Total ${l}</b></td><td class="r"><b>$${m(rows.reduce((a, r) => a + r.amount, 0))}</b></td></tr>`;
  const sec = (title, rows, label) => `<h2>${title}</h2>` + tbl([['DATE', 10], ['DESCRIPTION', 72], ['AMOUNT', 18, 1]], rows.map(r => [md(r.date), r.desc, (r === rows[0] ? '$' : '') + m(r.amount)])).replace('</tbody>', total(label, rows) + '</tbody>');
  const chron = [...all].sort((a, b) => a.date.localeCompare(b.date));
  let bal = open; const daily = []; for (const d of [...new Set(chron.map(r => r.date))]) { bal = Math.round((bal + chron.filter(r => r.date === d).reduce((a, r) => a + r.amount, 0)) * 100) / 100; daily.push([md(d), m(bal)]); }
  const grid = []; for (let i = 0; i < daily.length; i += 3) grid.push([...(daily[i] || ['', '']), ...(daily[i + 1] || ['', '']), ...(daily[i + 2] || ['', ''])]);
  add({ id: 'C01-us-checking-sections-grid', kind: 'bank', html: html('C01', `<h1>Northgate Bank, N.A.</h1><p>October 16, 2026 through November 13, 2026<br>Primary Account: 000000412345678</p>
<h2>CHECKING SUMMARY</h2>${sum([['Beginning Balance', '$' + m(open)], ['Deposits and Additions', m(4560.55)], ['Checks Paid', '-450.00'], ['ATM &amp; Debit Card Withdrawals', '-' + m(327.97)], ['Electronic Withdrawals', '-' + m(1957.89)], ['Fees', '-12.00'], ['Ending Balance', '$' + m(close)]])}
${sec('DEPOSITS AND ADDITIONS', dep, 'Deposits and Additions')}
<h2>CHECKS PAID</h2>${tbl([['CHECK NO.', 14], ['DESCRIPTION', 42], ['DATE PAID', 22], ['AMOUNT', 22, 1]], chk.map(r => [r.desc + ' ^', '', md(r.date), '$' + m(r.amount)]))}<p><b>Total Checks Paid $450.00</b></p>
${sec('ATM &amp; DEBIT CARD WITHDRAWALS', atm, 'ATM &amp; Debit Card Withdrawals')}
${sec('ELECTRONIC WITHDRAWALS', el, 'Electronic Withdrawals')}
${sec('FEES', fee, 'Fees')}
<h2>DAILY ENDING BALANCE</h2>${tbl([['DATE', 10], ['AMOUNT', 23, 1], ['DATE', 10], ['AMOUNT', 23, 1], ['DATE', 10], ['AMOUNT', 24, 1]], grid)}`),
    rows: [...dep, ...chk, ...atm, ...el, ...fee] });
}

// ---------------------------------------------------------------- 2. UK current account, balance once a day, wrapped "On dd Mon"
{
  const open = 1204.33;
  const rows = lastOfDay(run(open, [
    T('2026-11-03', 'Card payment to TESCO STORES 3297<br>On 01 Nov', -45.20), T('2026-11-03', 'Direct debit to THAMES WATER<br>Ref: 8834-221', -38.00), T('2026-11-03', 'Card payment to TFL TRAVEL CH<br>On 02 Nov', -7.80),
    T('2026-11-05', 'Bill payment from J SMITH<br>Ref: RENT SHARE', 450.00), T('2026-11-07', 'Card payment to AMAZON.CO.UK*R82KT<br>On 05 Nov', -23.99),
    T('2026-11-14', 'Bank credit ACME UK LTD<br>SALARY NOV', 2400.00), T('2026-11-14', 'Standing order to LANDLORD PROPERTIES<br>Ref: FLAT 4B', -1150.00),
    T('2026-11-18', 'Card payment to SAINSBURYS S/MKTS<br>On 16 Nov', -62.14), T('2026-11-21', 'Direct debit to EE LIMITED', -35.00), T('2026-11-21', 'Cash machine withdrawal<br>BARCLAYS ISLINGTON On 20 Nov', -60.00),
    T('2026-11-28', 'Card payment to PRET A MANGER<br>On 26 Nov', -8.45), T('2026-11-28', 'Interest paid', 0.37)]));
  const close = rows[rows.length - 1].bal;
  add({ id: 'C02-uk-current-daily-balance', kind: 'bank', html: html('C02', `<h1>Your current account statement</h1><p>Mr J Smith<br>Sort code 20-00-00 &nbsp; Account no. 12345678<br>Statement period 1 Nov 2026 - 30 Nov 2026</p>
${sum([['Start balance', '£' + m(open)], ['Money in', '£' + m(2850.37)], ['Money out', '£' + m(1430.58)], ['End balance', '£' + m(close)]])}
<h2>Your transactions</h2>${tbl([['Date', 10], ['Description', 50], ['Money out £', 13, 1], ['Money in £', 13, 1], ['Balance £', 14, 1]], [['1 Nov', 'Start balance', '', '', m(open)], ...rows.map((r, i) => [i && rows[i - 1].date === r.date ? '' : dmon(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', r.showBal ? m(r.bal) : '']), ['30 Nov', 'End balance', '', '', m(close)]])}
<p class="small">Barclays-style layout. Your deposit is eligible for protection by the Financial Services Compensation Scheme.</p>`), rows });
}

// ---------------------------------------------------------------- 3. Canada chequing, three pages, repeated header, opening/closing rows
{
  const open = 2877.19; const list = [];
  const descs = [['Payroll Deposit NORTHWIND CORP', 1845.33], ['Interac purchase - 4471 LOBLAWS #1033', -94.12], ['Online Banking payment - 6612 HYDRO ONE', -121.40], ['e-Transfer sent A PATEL', -75.00], ['Interac purchase - 1182 SHELL C09981', -58.70], ['Monthly fee', -4.00], ['Insurance MANULIFE', -88.15], ['Contactless Interac purchase - 2231 TIM HORTONS', -3.89], ['e-Transfer received M LEE', 120.00], ['Mortgage payment RBC MTG', -1420.66], ['Online transfer to deposit account-0123', -200.00], ['GST CANADA', 124.25]];
  let day = 10, mon = 10;
  for (let i = 0; i < 44; i++) { const [d, a] = descs[i % descs.length]; list.push(T(`2026-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`, d, Math.round((a * (1 + (i % 5) * 0.03)) * 100) / 100)); if (i % 2) { day++; if (day > 31) { day = 1; mon = 11; } } }
  const rows = lastOfDay(run(open, list)); const close = rows[rows.length - 1].bal;
  const cols = [['Date', 10], ['Description', 48], ['Cheques &amp; Debits ($)', 14, 1], ['Deposits &amp; Credits ($)', 14, 1], ['Balance ($)', 14, 1]];
  const cells = r => [dmon(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', r.showBal ? m(r.bal) : ''];
  const chunks = [rows.slice(0, 16), rows.slice(16, 32), rows.slice(32)];
  const body = chunks.map((c, k) => `${k ? '<div class="pb"></div><p>Your account statement (continued) &nbsp; Page ' + (k + 1) + ' of 3</p>' : `<h1>Your Chequing Account Statement</h1><p>From October 10, 2026 to November 9, 2026<br>Your account number: 01234 5012345</p>${sum([['Your opening balance on October 10, 2026', '$' + m(open)], ['Total deposits into your account', '+ ' + m(rows.filter(r => r.amount > 0).reduce((a, r) => a + r.amount, 0))], ['Total withdrawals from your account', '- ' + m(-rows.filter(r => r.amount < 0).reduce((a, r) => a + r.amount, 0))], ['Your closing balance on November 9, 2026', '= $' + m(close)]])}<h2>Details of your account activity</h2>`}${tbl(cols, [...(k === 0 ? [['', 'Opening Balance', '', '', m(open)]] : []), ...c.map(cells), ...(k === 2 ? [['', 'Closing Balance', '', '', m(close)]] : [])])}${k < 2 ? '<p class="small">continued on next page</p>' : ''}`).join('');
  add({ id: 'C03-ca-chequing-3-pages', kind: 'bank', html: html('C03', body), rows });
}

// ---------------------------------------------------------------- 4. Australia, balances with CR / DR suffix, dips overdrawn
{
  const open = 412.50;
  const rows = run(open, [T('2026-10-02', 'Wdl ATM CBA ATM SYDNEY CENTRAL NS AUS', -200.00), T('2026-10-03', 'Direct Debit 062934 TELSTRA LIMITED', -89.00), T('2026-10-05', 'Card xx4421 WOOLWORTHS 1234 SYDNEY AU Value Date: 03/10/2026', -210.70), T('2026-10-08', 'Transfer from xx9912 CommBank app Pay day', 1650.00), T('2026-10-09', 'Direct Debit 123456 AGL RETAIL ENERGY', -143.22), T('2026-10-15', 'Card xx4421 COLES 0742 SURRY HILLS AU', -96.45), T('2026-10-22', 'Transfer To J Citizen NetBank Rent', -780.00), T('2026-10-31', 'Credit Interest', 0.42)]);
  const close = rows[rows.length - 1].bal; const b = v => '$' + m(v) + (v < 0 ? ' DR' : ' CR');
  add({ id: 'C04-au-crdr-balances', kind: 'bank', html: html('C04', `<h1>Statement 14 (Page 1 of 1)</h1><p>Account Number 06 2000 12345678 &nbsp; BSB 062-000<br>Statement Period 1 Oct 2026 - 31 Oct 2026<br>Smart Access</p>
${tbl([['Date', 10], ['Transaction', 50], ['Debit', 13, 1], ['Credit', 13, 1], ['Balance', 14, 1]], [['01 Oct', '2026 OPENING BALANCE', '', '', b(open)], ...rows.map(r => [ddmon(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', b(r.bal)]), ['31 Oct', '2026 CLOSING BALANCE', '', '', b(close)]])}
<p>Opening balance - Total debits + Total credits = Closing balance</p>${tbl([['', 25, 1], ['', 25, 1], ['', 25, 1], ['', 25, 1]], [[b(open), '$' + m(1519.37), '$' + m(1650.42), b(close)]])}`), rows });
}

// ---------------------------------------------------------------- 5. India, HDFC-style, value date, ref no, lakh grouping, wrapped UPI narrations
{
  const open = 45210.55;
  const rows = run(open, [
    T('2026-10-02', 'UPI-SWIGGY-SWIGGY8@YBL-YESB0000001-<br>627512345678-PAYMENT FROM PHONE', -486.00, { ref: '0000627512345678' }),
    T('2026-10-03', 'NEFT CR-HDFC0000001-NORTHWIND TECH PVT<br>LTD-SALARY OCT 2026-N276261234567', 125000.00, { ref: 'N276261234567' }),
    T('2026-10-05', 'ACH D- TP ACH ICICIPRULIFE-1234567', -12500.00, { ref: '0000001234567' }),
    T('2026-10-13', 'UPI-RAHUL SHARMA-RAHUL.S@OKICICI-<br>ICIC0001234-628612345678-RENT', -28000.00, { ref: '0000628612345678' }),
    T('2026-10-14', 'POS 512345XXXXXX1234 BIGBASKET POS<br>DEBIT', -3215.40, { ref: '0000628712345678' }),
    T('2026-10-21', 'ATW-512345XXXXXX1234-S1ANBG12-<br>BANGALORE', -10000.00, { ref: '0000001234' }),
    T('2026-10-25', 'IMPS-628912345678-PRIYA K-SBIN-<br>XXXXXXX1234-GIFT', 5000.00, { ref: '0000628912345678' }),
    T('2026-10-28', 'CC 000512345XXXXXX1234 AUTOPAY<br>SI-TAD', -98128.80, { ref: '0000000000000000' })]);
  const close = rows[rows.length - 1].bal;
  const dr = rows.filter(r => r.amount < 0), cr = rows.filter(r => r.amount > 0);
  add({ id: 'C05-in-hdfc-value-date-lakh', kind: 'bank', html: html('C05', `<h1>Statement of account</h1><p>Account No : 50100123456789 &nbsp; IFSC : HDFC0000123<br>Statement From : 01/10/2026 To : 31/10/2026</p>
${tbl([['Date', 9], ['Narration', 33], ['Chq./Ref.No.', 15], ['Value Dt', 9], ['Withdrawal Amt.', 11, 1], ['Deposit Amt.', 11, 1], ['Closing Balance', 12, 1]], rows.map(r => [dmy2(r.date), r.desc, r.ref, dmy2(r.date), r.amount < 0 ? lakh(r.amount) : '', r.amount > 0 ? lakh(r.amount) : '', lakh(r.bal)]))}
<p><b>STATEMENT SUMMARY :-</b></p>${tbl([['Opening Balance', 18, 1], ['Dr Count', 12, 1], ['Cr Count', 12, 1], ['Debits', 18, 1], ['Credits', 18, 1], ['Closing Bal', 22, 1]], [[lakh(open), String(dr.length), String(cr.length), lakh(dr.reduce((a, r) => a + r.amount, 0)), lakh(cr.reduce((a, r) => a + r.amount, 0)), lakh(close)]])}
<p class="small">Generated On: 01-Nov-2026 Generated By: 12345678 Requesting Branch Code: NET</p>`), rows });
}

// ---------------------------------------------------------------- 6. US charge card, payments and refunds with -$
{
  const prev = 1245.67;
  const pays = [T('2026-11-02', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', 1245.67), T('2026-11-09', 'ACME OUTDOOR SUPPLY BOULDER CO REFUND', 45.00)];
  const ch = [T('2026-10-27', 'BLUE BOTTLE COFFEE OAKLAND CA', -6.75), T('2026-10-29', 'UBER TRIP HELP.UBER.COM CA', -23.18), T('2026-11-01', 'ACME OUTDOOR SUPPLY BOULDER CO', -189.99), T('2026-11-06', 'DELTA AIR LINES ATLANTA GA<br>Ticket Number: 00612345678901 Passenger: J SAMPLE', -412.40), T('2026-11-12', 'WHOLEFDS MKT 10234 AUSTIN TX', -97.31), T('2026-11-18', 'SPOTIFY USA NEW YORK NY', -11.99), T('2026-11-20', 'SHELL OIL 57444 HOUSTON TX', -54.80), T('2026-11-22', 'AMAZON MARKEPLACE NA PA SEATTLE WA', -97.00)];
  const charges = -ch.reduce((a, r) => a + r.amount, 0), credits = 1290.67;
  const close = Math.round((prev - credits + charges) * 100) / 100;
  const row = r => [md(r.date) + '/26', r.desc, (r.amount > 0 ? '-$' : '$') + m(r.amount)];
  add({ id: 'C06-us-charge-card-minus-credits', kind: 'card', html: html('C06', `<h1>Blue Cash Everyday® Card</h1><p>Closing Date 11/24/26 &nbsp; Account Ending 1-41005</p>
<div class="box">${sum([['Previous Balance', '$' + m(prev)], ['Payments/Credits', '-$' + m(credits)], ['New Charges', '+$' + m(charges)], ['Fees', '+$0.00'], ['Interest Charged', '+$0.00'], ['New Balance', '$' + m(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/22/26']])}</div>
<h2>Payments and Credits</h2>${tbl([['Date', 12], ['Description', 68], ['Amount', 20, 1]], pays.map(row))}<p><b>Total Payments and Credits -$${m(credits)}</b></p>
<h2>New Charges</h2>${tbl([['Date', 12], ['Description', 68], ['Amount', 20, 1]], ch.map(row))}<p><b>Total New Charges $${m(charges)}</b></p>`), rows: [...pays, ...ch] });
}

// ---------------------------------------------------------------- 7. UK credit card, payments and refunds marked CR
{
  const prev = 612.40;
  const rows = [T('2026-10-26', 'PAYMENT RECEIVED - THANK YOU', 612.40), T('2026-10-27', 'TESCO STORES 2231 LONDON', -45.99), T('2026-10-30', 'TRAINLINE.COM EDINBURGH', -87.40), T('2026-11-02', 'ZARA UK LONDON', -59.99), T('2026-11-06', 'ZARA UK LONDON REFUND', 29.99), T('2026-11-11', 'DELIVEROO LONDON', -24.50), T('2026-11-15', 'BOOTS 1123 MANCHESTER', -18.20), T('2026-11-19', 'NETFLIX.COM AMSTERDAM', -10.99), T('2026-11-21', 'SHELL CAMDEN 4421', -61.83)];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  add({ id: 'C07-uk-credit-card-cr', kind: 'card', html: html('C07', `<h1>Your credit card statement</h1><p>Statement date 24 November 2026 &nbsp; Card number 4929 **** **** 1234</p>
${sum([['Previous balance', '£' + m(prev)], ['New balance', '£' + m(close)], ['Minimum payment', '£25.00'], ['Payment due', '19 December 2026'], ['Credit limit', '£3,500.00']])}
<h2>Your transactions</h2>${tbl([['Date', 12], ['Description', 68], ['Amount £', 20, 1]], rows.map(r => [ddmon(r.date), r.desc, m(r.amount) + (r.amount > 0 ? 'CR' : '')]))}`), rows });
}

// ---------------------------------------------------------------- 8. US card with foreign-currency lines, fees and interest sections, YTD totals
{
  const prev = 2104.88;
  const pay = [T('2026-11-15', 'Payment Thank You-Mobile', 2104.88)];
  const pur = [T('2026-10-24', 'TST* DISHOOM COVENT GARDEN LONDON', -64.31, { fx: '10/23 POUND STERLING<br>49.40 X 1.301821 (EXCHG RATE)' }), T('2026-10-25', 'HOTEL LUTETIA PARIS FR', -623.45, { fx: '10/24 EURO<br>568.15 X 1.097333 (EXCHG RATE)' }), T('2026-10-30', 'AMTRAK .COM 1234567890 WASHINGTON DC', -142.00), T('2026-11-04', 'COSTCO WHSE #0123 SAN DIEGO CA', -318.77), T('2026-11-09', 'TRADER JOE S #555 SAN DIEGO CA', -71.24), T('2026-11-17', 'SQ *BLUE BOTTLE OAKLAND CA', -9.25)];
  const fees = [T('2026-10-25', 'FOREIGN TRANSACTION FEE', -18.70), T('2026-10-24', 'FOREIGN TRANSACTION FEE', -1.93)];
  const purchases = -pur.reduce((a, r) => a + r.amount, 0), feeT = 20.63;
  const close = Math.round((prev - 2104.88 + purchases + feeT) * 100) / 100;
  const r3 = r => [md(r.date), r.desc + (r.fx ? '<br>' + r.fx : ''), (r.amount > 0 ? '-' : '') + m(r.amount)];
  add({ id: 'C08-us-card-fx-lines-fees', kind: 'card', html: html('C08', `<h1>Sapphire Preferred Card Statement</h1><p>Opening/Closing Date 10/22/26 - 11/21/26<br>Account Number: XXXX XXXX XXXX 1234</p>
<div class="box"><b>ACCOUNT SUMMARY</b>${sum([['Previous Balance', '$' + m(prev)], ['Payment, Credits', '-$' + m(2104.88)], ['Purchases', '+$' + m(purchases)], ['Cash Advances', '$0.00'], ['Balance Transfers', '$0.00'], ['Fees Charged', '+$' + m(feeT)], ['Interest Charged', '$0.00'], ['New Balance', '$' + m(close)], ['Credit Access Line', '$12,000'], ['Payment Due Date', '12/18/26'], ['Minimum Payment Due', '$40.00']])}</div>
<h2>ACCOUNT ACTIVITY</h2>${tbl([['Date of Transaction', 14], ['Merchant Name or Transaction Description', 66], ['$ Amount', 20, 1]], [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(r3), ['', '<b>PURCHASE</b>', ''], ...pur.map(r3), ['', '<b>FEES CHARGED</b>', ''], ...fees.map(r3), ['', '<b>TOTAL FEES FOR THIS PERIOD</b>', '$' + m(feeT)], ['', '<b>INTEREST CHARGED</b>', ''], ['', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '$0.00']])}
<p><b>2026 Totals Year-to-Date</b><br>Total fees charged in 2026 $41.26<br>Total interest charged in 2026 $0.00</p>`), rows: [...pay, ...pur, ...fees] });
}

// ---------------------------------------------------------------- 9. Credit union combined statement: share savings + share draft (documented limit)
{
  const o1 = 520.14, o2 = 1876.40;
  const s = run(o1, [T('2026-10-31', 'Dividend Deposit', 0.43), T('2026-10-15', 'Transfer From Share Draft 0009', 25.00)].sort((a, b) => a.date.localeCompare(b.date)));
  const d = run(o2, [T('2026-10-03', 'ACH Debit COMCAST CABLE', -89.99), T('2026-10-07', 'Share Draft #2201', -150.00), T('2026-10-15', 'Transfer To Regular Share 0001', -25.00), T('2026-10-16', 'ACH Credit STATE OF OHIO PAYROLL', 1612.88), T('2026-10-22', 'POS Debit KROGER #921 COLUMBUS OH', -76.34)]);
  const sec = (name, o, rows) => `<h2>${name}</h2>` + tbl([['Date', 10], ['Description', 50], ['Withdrawals', 13, 1], ['Deposits', 13, 1], ['Balance', 14, 1]], [['10/01', 'Previous Balance', '', '', m(o)], ...rows.map(r => [md(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', m(r.bal)]), ['10/31', 'New Balance', '', '', m(rows[rows.length - 1].bal)]]);
  add({ id: 'C09-cu-combined-share-draft', kind: 'bank', limit: 'combined statements', html: html('C09', `<h1>Buckeye Community Federal Credit Union</h1><p>Statement Period: 10/01/2026 - 10/31/2026 &nbsp; Member Number 123456</p>${sec('REGULAR SHARE SAVINGS - 0001', o1, s)}${sec('SHARE DRAFT CHECKING - 0009', o2, d)}`), rows: [...s, ...d] });
}

// ---------------------------------------------------------------- 10. HELOC with Advances / Payments / Balance (owed)
{
  const prev = 12500.00;
  const list = [T('2026-10-05', 'Advance - Online Transfer to Checking x0009', 2000.00), T('2026-10-15', 'Payment - Thank You', -300.00), T('2026-10-20', 'Advance - Check 5012', 750.00), T('2026-10-31', 'Interest Charge', 88.42)];
  const rows = run(prev, list); const close = rows[rows.length - 1].bal;
  add({ id: 'C10-heloc-advances-payments', kind: 'loan', html: html('C10', `<h1>Home Equity Line of Credit Statement</h1><p>Statement Period 10/01/2026 - 10/31/2026 &nbsp; Account 7788990011</p>
${sum([['Credit Limit', '$50,000.00'], ['Previous Balance', '$' + m(prev)], ['New Balance', '$' + m(close)], ['Minimum Payment Due', '$187.50'], ['Payment Due Date', '11/25/2026']])}
${tbl([['Date', 10], ['Description', 50], ['Advances', 13, 1], ['Payments', 13, 1], ['Balance', 14, 1]], rows.map(r => [md(r.date), r.desc, r.amount > 0 ? m(r.amount) : '', r.amount < 0 ? m(r.amount) : '', m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 11. Personal loan, signed amount + principal balance
{
  const open = 10137.40;
  const rows = run(open, [T('2026-10-15', 'Payment Received - ACH', -425.00), T('2026-10-31', 'Interest Charged', 58.27), T('2026-11-14', 'Payment Received - ACH', -425.00)]);
  add({ id: 'C11-personal-loan-signed', kind: 'loan', html: html('C11', `<h1>Personal Loan Statement</h1><p>Loan Number 556677 &nbsp; Statement Date November 15, 2026<br>Statement period October 16, 2026 to November 15, 2026</p>
${sum([['Beginning Balance', '$' + m(open)], ['Ending Balance', '$' + m(rows[2].bal)], ['Next Payment Due', '$425.00']])}
${tbl([['Date', 12], ['Description', 52], ['Amount', 18, 1], ['Balance', 18, 1]], rows.map(r => [md(r.date) + '/2026', r.desc, (r.amount < 0 ? '-' : '') + m(r.amount), m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 12. Online-banking printout, newest first, signed -$, no opening/closing lines
{
  const chron = run(2210.00, [T('2026-11-02', 'ONLINE TRANSFER FROM SAV ...4410', 300.00), T('2026-11-03', 'PURCHASE AUTHORIZED ON 11/02 TARGET 0001 ST PAUL MN', -64.18), T('2026-11-05', 'XCEL ENERGY-MN UTIL PAYMENT', -112.40), T('2026-11-06', 'PAYROLL GENERAL MILLS DIRECT DEP', 1988.12), T('2026-11-09', 'VENMO PAYMENT 1023456789', -40.00), T('2026-11-12', 'CHECK # 3301', -275.00), T('2026-11-15', 'ATM WITHDRAWAL 11/15 NICOLLET MALL', -80.00), T('2026-11-18', 'SPOTIFY P2D9A1B2C3', -11.99)]);
  const rows = [...chron].reverse();
  add({ id: 'C12-online-newest-first-signed', kind: 'bank', html: html('C12', `<h1>Account Activity</h1><p>Everyday Checking ...1234 &nbsp; Transactions from 11/01/2026 to 11/20/2026</p>
${tbl([['Date', 12], ['Description', 52], ['Amount', 18, 1], ['Balance', 18, 1]], rows.map(r => [md(r.date) + '/2026', r.desc, (r.amount < 0 ? '-$' : '$') + m(r.amount), '$' + m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 13. Wells-style: check number column, ending daily balance, wrapped two-line header, totals row
{
  const open = 1512.06;
  const rows = lastOfDay(run(open, [T('2026-10-02', 'Purchase authorized on 09/30 Shell Oil 57444 Houston TX S386275123456789 Card 1234', -48.21), T('2026-10-02', 'Mobile Deposit : Ref Number :012345678901', 250.00), T('2026-10-06', 'Comcast 8772345 Cable Pmt 123456 J Sample', -129.99), T('2026-10-09', 'Acme Corp Payroll 100926 xxxxx1234 Sample J', 1500.00, { ck: '' }), T('2026-10-14', 'Check', -450.00, { ck: '1205' }), T('2026-10-14', 'Online Transfer to Sample J Way2Save xxxxxx4410 Ref #Ib0F3X Savings', -100.00), T('2026-10-23', 'Acme Corp Payroll 102326 xxxxx1234 Sample J', 1500.00), T('2026-10-27', 'Monthly Service Fee', -10.00), T('2026-10-29', 'Purchase authorized on 10/28 H-E-B #594 Austin TX P0000000123456 Card 1234', -201.73)]));
  const close = rows[rows.length - 1].bal; const dep = rows.filter(r => r.amount > 0).reduce((a, r) => a + r.amount, 0), wd = -rows.filter(r => r.amount < 0).reduce((a, r) => a + r.amount, 0);
  add({ id: 'C13-wells-ending-daily-balance', kind: 'bank', html: html('C13', `<h1>Everyday Checking</h1><p>October 31, 2026 &nbsp; Page 1 of 2<br>Statement period activity summary</p>
${sum([['Beginning balance on 10/1', '$' + m(open)], ['Deposits/Additions', m(dep)], ['Withdrawals/Subtractions', '- ' + m(wd)], ['Ending balance on 10/31', '$' + m(close)]])}
<h2>Transaction history</h2>${tbl([['Date', 7], ['Check<br>Number', 8], ['Description', 49], ['Deposits/<br>Credits', 12, 1], ['Withdrawals/<br>Debits', 12, 1], ['Ending daily<br>balance', 12, 1]], [...rows.map(r => [md(r.date).replace(/^0/, '').replace('/0', '/'), r.ck || '', r.desc, r.amount > 0 ? m(r.amount) : '', r.amount < 0 ? m(r.amount) : '', r.showBal ? m(r.bal) : '']), ['', '', '<b>Ending balance on 10/31</b>', '', '', '<b>' + m(close) + '</b>'], ['', '', '<b>Totals</b>', '<b>$' + m(dep) + '</b>', '<b>$' + m(wd) + '</b>', '']])}
<p class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</p>`), rows });
}

// ---------------------------------------------------------------- 14. Credit union mainframe, trailing minus, .21 dividends, PREVIOUS/NEW BALANCE rows
{
  const open = 2340.15;
  const rows = run(open, [T('2026-10-03', 'POS WITHDRAWAL KROGER #442 COLUMBUS OH', -87.12), T('2026-10-05', 'ACH DEPOSIT STATE OF OHIO PAYROLL', 1402.66), T('2026-10-09', 'SHARE DRAFT 000231', -60.00), T('2026-10-12', 'ACH WITHDRAWAL AEP OHIO ELECTRIC', -131.09), T('2026-10-19', 'ATM WITHDRAWAL 4400 BROAD ST', -40.00), T('2026-10-26', 'ACH WITHDRAWAL NATIONWIDE INS', -98.50), T('2026-10-31', 'DIVIDEND', 0.21)]);
  const close = rows[rows.length - 1].bal;
  const f = v => (Math.abs(v) < 1 ? m(v).replace(/^0/, '') : m(v)) + (v < 0 ? '-' : '');
  add({ id: 'C14-cu-trailing-minus-dividend', kind: 'bank', html: html('C14', `<h1 style="font-family:Courier New,monospace">FIRST BUCKEYE FCU</h1><p style="font-family:Courier New,monospace">STATEMENT PERIOD 10/01/26 THRU 10/31/26<br>SHARE DRAFT CHECKING ACCT 0009</p>
<div style="font-family:Courier New,monospace">${tbl([['POSTING DATE', 14], ['DESCRIPTION', 50], ['AMOUNT', 18, 1], ['BALANCE', 18, 1]], [['10/01', 'PREVIOUS BALANCE', '', m(open)], ...rows.map(r => [md(r.date), r.desc, f(r.amount), m(r.bal)]), ['10/31', 'NEW BALANCE', '', m(close)]])}</div>`), rows });
}

// ---------------------------------------------------------------- 15. Sections the parser has no word for: "Transfers In" / "Transfers Out"
{
  const open = 800.00;
  const tin = [T('2026-11-03', 'From Savings ****4410', 500.00), T('2026-11-17', 'From Savings ****4410', 250.00)];
  const pur = [T('2026-11-04', 'TARGET T-1234 MINNEAPOLIS MN', -54.12), T('2026-11-11', 'CUB FOODS #1650 ST PAUL MN', -88.40)];
  const tout = [T('2026-11-05', 'To Brokerage ****7781', -300.00), T('2026-11-20', 'To Loan ****0032 Auto Payment', -312.44)];
  const close = Math.round((open + [...tin, ...pur, ...tout].reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const sec = (t, rows) => `<h2>${t}</h2>` + tbl([['Date', 12], ['Description', 68], ['Amount', 20, 1]], rows.map(r => [md(r.date), r.desc, m(r.amount)]));
  add({ id: 'C15-transfers-in-out-sections', kind: 'bank', html: html('C15', `<h1>Lakes Area Bank</h1><p>Statement period November 1, 2026 - November 30, 2026<br>Checking ****1234</p>${sum([['Beginning balance', '$' + m(open)], ['Ending balance', '$' + m(close)]])}${sec('Transfers In', tin)}${sec('Card Purchases', pur)}${sec('Transfers Out', tout)}`), rows: [...tin, ...pur, ...tout] });
}

// ---------------------------------------------------------------- 16. Balance forward row, no closing line, fee + fee refund pair
{
  const open = 1045.22;
  const rows = run(open, [T('2026-11-02', 'POS PURCHASE MENARDS 3321 EAU CLAIRE WI', -1210.55), T('2026-11-02', 'OVERDRAFT FEE', -35.00), T('2026-11-03', 'DEPOSIT BRANCH 004', 600.00), T('2026-11-04', 'OVERDRAFT FEE REFUND', 35.00), T('2026-11-10', 'ACH CREDIT MAYO CLINIC PAYROLL', 2210.40), T('2026-11-12', 'CHECK 1188', -95.00), T('2026-11-19', 'ACH DEBIT XCEL ENERGY', -142.17)]);
  add({ id: 'C16-balance-forward-fee-refund', kind: 'bank', html: html('C16', `<h1>Chippewa Valley Bank</h1><p>Statement Date 11/30/2026 &nbsp; Account 223344<br>Period 11/01/2026 through 11/30/2026</p>
${tbl([['Date', 10], ['Description', 50], ['Debits', 13, 1], ['Credits', 13, 1], ['Balance', 14, 1]], [['11/01', 'BALANCE FORWARD', '', '', m(open)], ...rows.map(r => [md(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', (r.bal < 0 ? '-' : '') + m(r.bal)])])}`), rows });
}

// ---------------------------------------------------------------- 17. US card ending in credit ("125.00 CR" new balance)
{
  const prev = 25.00;
  const rows = [T('2026-11-01', 'ONLINE PAYMENT - THANK YOU', 300.00), T('2026-11-04', 'STARBUCKS STORE 01234 SEATTLE WA', -6.45), T('2026-11-09', 'REI #12 SEATTLE WA', -118.55), T('2026-11-16', 'PCC COMMUNITY MARKETS SEATTLE WA', -25.00)];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100; // -125.00
  add({ id: 'C17-us-card-ends-in-credit', kind: 'card', html: html('C17', `<h1>Visa Signature Statement</h1><p>Statement Closing Date 11/21/2026 &nbsp; Billing period 10/22/2026 - 11/21/2026</p>
${sum([['Previous Balance', '$' + m(prev)], ['Payments and Credits', '-$300.00'], ['Purchases', '+$150.00'], ['New Balance', '$' + m(close) + ' CR'], ['Minimum Payment Due', '$0.00'], ['Credit Limit', '$8,000.00']])}
${tbl([['Trans Date', 12], ['Description', 68], ['Amount', 20, 1]], rows.map(r => [md(r.date), r.desc, (r.amount > 0 ? '-' : '') + m(r.amount)]))}`), rows });
}

// ---------------------------------------------------------------- 18. UK two pages, brought/carried forward, page 2 without a header
{
  const open = 3120.88; const list = [];
  const d = [['DD BRITISH GAS', -96.00], ['CARD ASDA SUPERSTORE LEEDS', -71.24], ['FPI J BLOGGS RENT SHARE', 425.00], ['CARD GREGGS 0123', -3.45], ['SO SAVINGS POT', -150.00], ['CARD COSTA COFFEE', -4.10], ['BGC NHS PAYROLL', 2311.09], ['DD COUNCIL TAX LEEDS CC', -158.00], ['CARD ARGOS LTD', -39.99], ['ATM HALIFAX HEADINGLEY', -40.00]];
  for (let i = 0; i < 30; i++) list.push(T(`2026-11-${String(2 + Math.floor(i * 0.9)).padStart(2, '0')}`, d[i % 10][0], Math.round(d[i % 10][1] * (1 + (i % 3) * 0.05) * 100) / 100));
  const rows = run(open, list); const p1 = rows.slice(0, 18), p2 = rows.slice(18);
  const cols = [['Date', 11], ['Description', 49], ['Paid out', 13, 1], ['Paid in', 13, 1], ['Balance', 14, 1]];
  const cells = r => [ddmon(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', m(r.bal)];
  add({ id: 'C18-uk-bf-cf-page2-no-header', kind: 'bank', html: html('C18', `<h1>Classic Account</h1><p>Statement period 01 November 2026 to 30 November 2026<br>Sort code 11-22-33 Account number 44556677</p>
${tbl(cols, [['01 Nov', 'BALANCE BROUGHT FORWARD', '', '', m(open)], ...p1.map(cells), ['', 'BALANCE CARRIED FORWARD', '', '', m(p1[p1.length - 1].bal)]])}<p class="small">Page 1 of 2</p>
<div class="pb"></div><p>Classic Account &nbsp; Sort code 11-22-33 Account number 44556677</p>${tbl([['', 11], ['', 49], ['', 13, 1], ['', 13, 1], ['', 14, 1]], [['', 'BALANCE BROUGHT FORWARD', '', '', m(p1[p1.length - 1].bal)], ...p2.map(cells), ['', 'BALANCE CARRIED FORWARD', '', '', m(rows[rows.length - 1].bal)]])}<p class="small">Page 2 of 2</p>`), rows });
}

// ---------------------------------------------------------------- 19. Australian credit card with Debits / Credits columns, no balance column
{
  const open = 1004.50;
  const rows = [T('2026-10-03', 'PAYMENT - THANK YOU', 1004.50), T('2026-10-04', 'WOOLWORTHS 3311 BONDI JUNCTN', -84.20), T('2026-10-08', 'QANTAS AIRWAYS MASCOT', -389.00), T('2026-10-12', 'BUNNINGS 4123 ALEXANDRIA', -142.65), T('2026-10-19', 'QANTAS AIRWAYS MASCOT REFUND', 120.00), T('2026-10-25', 'UBER *EATS SYDNEY', -36.40), T('2026-10-30', 'INTERNATIONAL TRANSACTION FEE', -2.75)];
  const close = Math.round((open - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  add({ id: 'C19-au-credit-card-dr-cr-cols', kind: 'card', html: html('C19', `<h1>Low Rate Mastercard Statement</h1><p>Statement period 01/10/2026 to 31/10/2026 &nbsp; Card number 5123 XXXX XXXX 9876</p>
${sum([['Opening balance', '$' + m(open)], ['Closing balance', '$' + m(close)], ['Credit limit', '$6,000.00'], ['Minimum payment due', '$' + m(close * 0.02)], ['Payment due date', '25/11/2026']])}
${tbl([['Date', 12], ['Transaction details', 58], ['Debits', 15, 1], ['Credits', 15, 1]], rows.map(r => [ddmon(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '']))}`), rows });
}

// ---------------------------------------------------------------- 20. US checking: amounts inside descriptions, running balance
{
  const open = 640.12;
  const rows = run(open, [T('2026-11-03', 'Zelle payment to J SMITH for "$25.00 pizza 11/02"; Conf# T0ABC12', -25.00), T('2026-11-04', 'Venmo cashout 1,200.00 req 22 / 1 of 2', 600.00), T('2026-11-06', 'Purchase 11/05 SQ *FARMERS MKT 3.5% fee incl', -41.60), T('2026-11-12', 'Mobile check deposit #1001 $300.00', 300.00), T('2026-11-15', 'Transfer to SAV 4410 recurring $50.00/mo', -50.00)]);
  add({ id: 'C20-amounts-in-descriptions', kind: 'bank', html: html('C20', `<h1>Riverbend Savings Bank</h1><p>Statement period 11/01/2026 - 11/30/2026</p>${sum([['Beginning balance', '$' + m(open)], ['Ending balance', '$' + m(rows[rows.length - 1].bal)]])}
${tbl([['Date', 10], ['Description', 52], ['Withdrawals', 12, 1], ['Deposits', 12, 1], ['Balance', 14, 1]], rows.map(r => [md(r.date), r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '', m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 21. India SBI-style, "Balance as on" lines, full dates, multi-line descriptions
{
  const open = 12345.67;
  const rows = run(open, [T('2026-11-03', 'TO TRANSFER-UPI/DR/631212345678/<br>RAMESH K/SBIN/ramesh@sbi/Payment', -1500.00, { ref: 'TRANSFER TO<br>4897691162094' }), T('2026-11-05', 'BY TRANSFER-NEFT*ICIC0000104*<br>N309261234567*NORTHWIND IN', 42000.00, { ref: 'TRANSFER<br>FROM 9918' }), T('2026-11-09', 'ATM WDL-ATM CASH 4521 MG<br>ROAD BANGALORE', -5000.00, { ref: '' }), T('2026-11-15', 'DEBIT-ACHDr HDFC0000001<br>CC BILL PAY', -18210.30, { ref: '' }), T('2026-11-30', 'CREDIT INTEREST', 41.12, { ref: '' })]);
  const fd = iso => `${+iso.slice(8, 10)} ${MON[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
  add({ id: 'C21-in-sbi-balance-as-on', kind: 'bank', html: html('C21', `<h1>Account Statement</h1><p>Account Number : 00000012345678901 &nbsp; IFSC Code : SBIN0001234<br>Balance as on 1 Nov 2026 : ${lakh(open)}</p><p>Account Statement from 1 Nov 2026 to 30 Nov 2026</p>
${tbl([['Txn Date', 10], ['Value Date', 10], ['Description', 32], ['Ref No./Cheque No.', 15], ['Debit', 10, 1], ['Credit', 10, 1], ['Balance', 13, 1]], rows.map(r => [fd(r.date), fd(r.date), r.desc, r.ref, r.amount < 0 ? lakh(r.amount) : '', r.amount > 0 ? lakh(r.amount) : '', lakh(r.bal)]))}
<p>Balance as on 30 Nov 2026 : ${lakh(rows[rows.length - 1].bal)}</p>`), rows });
}

// ---------------------------------------------------------------- 22. US card, two cardholders with per-card subtotals, undated interest line
{
  const prev = 980.00;
  const pay = [T('2026-11-05', 'ONLINE PAYMENT, THANK YOU', 980.00)];
  const c1 = [T('2026-10-25', 'SAFEWAY #1234 DENVER CO', -88.12), T('2026-11-02', 'XCEL ENERGY 800-895-4999 CO', -97.40), T('2026-11-10', 'KING SOOPERS #0012 DENVER CO', -126.81)];
  const c2 = [T('2026-10-29', 'TARGET 00012345 LAKEWOOD CO', -45.10), T('2026-11-14', 'PANERA BREAD #601 DENVER CO', -14.22)];
  const intr = [T('2026-11-21', 'INTEREST CHARGED TO STANDARD PURCH', -8.41)];
  const all = [...pay, ...c1, ...c2, ...intr];
  const close = Math.round((prev - all.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const r3 = r => [mond(r.date).replace(' ', '/').replace(/^(\w+)\//, (x, mo) => String(MON.indexOf(mo) + 1).padStart(2, '0') + '/'), r.desc, (r.amount > 0 ? '-$' : '$') + m(r.amount)];
  const st = rows => '$' + m(-rows.reduce((a, r) => a + r.amount, 0));
  add({ id: 'C22-us-card-two-cardholders', kind: 'card', html: html('C22', `<h1>Citi Double Cash® Card</h1><p>Billing Period: 10/22/26-11/21/26</p>
${sum([['Previous balance', '$' + m(prev)], ['Payments', '-$' + m(980)], ['Credits', '-$0.00'], ['Purchases', '+$' + m(371.65)], ['Fees', '+$0.00'], ['Interest', '+$8.41'], ['New balance', '$' + m(close)], ['Minimum payment due', '$41.00'], ['Payment due date', 'Dec 17, 2026'], ['Credit Limit', '$7,500']])}
<h2>Account Summary</h2>${tbl([['Sale Date', 12], ['Description', 68], ['Amount', 20, 1]], [['', '<b>Payments, Credits and Adjustments</b>', ''], ...pay.map(r3), ['', '<b>Standard Purchases</b>', ''], ['', 'JOHN Q SAMPLE Card ending in 1234', ''], ...c1.map(r3), ['', 'Transactions this cycle (card 1234) ' + st(c1), ''], ['', 'JANE SAMPLE Card ending in 9876', ''], ...c2.map(r3), ['', 'Transactions this cycle (card 9876) ' + st(c2), ''], ['', '<b>Fees Charged</b>', ''], ['', 'TOTAL FEES CHARGED FOR THIS PERIOD', '$0.00'], ['', '<b>Interest Charged</b>', ''], ['', intr[0].desc, '$' + m(intr[0].amount)], ['', 'TOTAL INTEREST CHARGED FOR THIS PERIOD', '$8.41']])}`), rows: all });
}

// ---------------------------------------------------------------- 23. Canadian card, trans + post date, spend categories column
{
  const prev = 623.11;
  const rows = [T('2026-11-03', 'TIM HORTONS #2231 TORONTO ON', -4.25, { cat: 'Restaurants', post: '2026-11-04' }), T('2026-11-05', 'LOBLAWS #1033 TORONTO ON', -118.62, { cat: 'Retail and Grocery', post: '2026-11-06' }), T('2026-11-10', 'PAYMENT THANK YOU/PAIEMENT MERCI', 623.11, { cat: '', post: '2026-11-10' }), T('2026-11-12', 'PRESTO FARE/LX8823 TORONTO ON', -10.00, { cat: 'Transportation', post: '2026-11-13' }), T('2026-11-15', 'CANADIAN TIRE #142 TORONTO ON', -67.79, { cat: 'Home and Office Improvement', post: '2026-11-17' }), T('2026-11-19', 'CANADIAN TIRE #142 TORONTO ON', 22.60, { cat: 'Home and Office Improvement', post: '2026-11-20' })];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  add({ id: 'C23-ca-card-trans-post-category', kind: 'card', html: html('C23', `<h1>Dividend Visa Infinite Card</h1><p>Statement period Oct 22 to Nov 21, 2026 &nbsp; Statement date November 21, 2026</p>
${sum([['Previous balance', '$' + m(prev)], ['Payments', '-$' + m(623.11)], ['Other credits', '-$' + m(22.60)], ['Purchases and debits', '$' + m(200.66)], ['Total balance', '$' + m(close)], ['Minimum payment', '$10.00'], ['Credit limit', '$5,000.00'], ['Payment due date', 'Dec 12, 2026']])}
<h2>Your transactions</h2>${tbl([['Trans date', 10], ['Post date', 10], ['Description', 44], ['Spend Categories', 22], ['Amount($)', 14, 1]], rows.map(r => [mond(r.date), mond(r.post), r.desc, r.cat, (r.amount > 0 ? '-' : '') + m(r.amount)]))}`), rows });
}

// ---------------------------------------------------------------- 24. UK savings with money in/out totals only (no balances per row, no opening/closing)
{
  const rows = [T('2026-11-01', 'TRANSFER FROM CURRENT ACCOUNT', 200.00), T('2026-11-15', 'TRANSFER TO CURRENT ACCOUNT', -350.00), T('2026-11-20', 'TRANSFER FROM CURRENT ACCOUNT', 200.00), T('2026-11-30', 'INTEREST', 12.48)];
  add({ id: 'C24-uk-savings-in-out-totals', kind: 'bank', html: html('C24', `<h1>Easy Access Saver</h1><p>Statement period 01/11/2026 to 30/11/2026 &nbsp; Sort code 30-90-01</p>
${sum([['Total money in', '£412.48'], ['Total money out', '£350.00']])}
${tbl([['Date', 14], ['Description', 56], ['Money out', 15, 1], ['Money in', 15, 1]], rows.map(r => [ddmon(r.date) + ' 26', r.desc, r.amount < 0 ? m(r.amount) : '', r.amount > 0 ? m(r.amount) : '']))}`), rows });
}

// ---------------------------------------------------------------- 25. Card printing every amount positive in sections, with a return (documented limit)
{
  const prev = 500.00;
  const pc = [T('2026-11-05', 'INTERNET PAYMENT - THANK YOU', 500.00), T('2026-11-09', 'TARGET T-2231 RETURN', 25.00)];
  const pu = [T('2026-10-24', 'TARGET T-2231 DENVER CO', -64.80), T('2026-10-30', 'CHIPOTLE 1187 DENVER CO', -13.45), T('2026-11-12', 'COMCAST DENVER CO', -89.99)];
  const close = Math.round((prev - [...pc, ...pu].reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const sec = (t, rows) => `<h2>${t}</h2>` + tbl([['Trans. Date', 12], ['Post Date', 12], ['Description', 56], ['Amount', 20, 1]], rows.map(r => [md(r.date), md(r.date), r.desc, '$' + m(r.amount)]));
  add({ id: 'C25-card-all-positive-sections-return', kind: 'card', limit: 'all-positive card layouts', html: html('C25', `<h1>Cashback Card Statement</h1><p>Open to Close Date: 10/22/2026 - 11/21/2026</p>${sum([['Previous Balance', '$' + m(prev)], ['Payments and Credits', '-$525.00'], ['Purchases', '+$168.24'], ['New Balance', '$' + m(close)], ['Minimum Payment Due', '$35.00'], ['Payment Due Date', '12/18/2026']])}${sec('PAYMENTS AND CREDITS', pc)}${sec('PURCHASES', pu)}`), rows: [...pc, ...pu] });
}

// ---------------------------------------------------------------- 26. Card on two pages with repeated header and the APR / interest table at the end
{
  const prev = 1045.22; const list = [T('2026-10-28', 'AUTOMATIC PAYMENT - THANK YOU', 200.00)];
  const mer = ['AMAZON.COM*2K4L1 AMZN.COM/BILL WA', 'SHELL OIL 12345678 PHOENIX AZ', 'FRYS FOOD #0123 PHOENIX AZ', 'NETFLIX.COM LOS GATOS CA', 'IN-N-OUT TEMPE TEMPE AZ', 'HOME DEPOT #0456 MESA AZ', 'WALGREENS #1234 PHOENIX AZ'];
  for (let i = 0; i < 34; i++) list.push(T(`2026-${i < 12 ? '10' : '11'}-${String(i < 12 ? 23 + Math.floor(i * 0.7) : 1 + Math.floor((i - 12) * 0.9)).padStart(2, '0')}`, mer[i % 7], -Math.round((12.5 + i * 7.31) * 100) / 100));
  list.push(T('2026-11-21', 'PURCHASE INTEREST CHARGE', -18.71));
  const close = Math.round((prev - list.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const r3 = r => [md(r.date), r.desc, (r.amount > 0 ? '-' : '') + m(r.amount)];
  const cols = [['Date of Transaction', 14], ['Merchant Name or Transaction Description', 66], ['$ Amount', 20, 1]];
  add({ id: 'C26-card-2-pages-apr-table', kind: 'card', html: html('C26', `<h1>Freedom Card Statement</h1><p>Opening/Closing Date 10/22/26 - 11/21/26</p>${sum([['Previous Balance', '$' + m(prev)], ['Payment, Credits', '-$200.00'], ['Purchases', '+$' + m(-list.slice(1, -1).reduce((a, r) => a + r.amount, 0))], ['Interest Charged', '+$18.71'], ['New Balance', '$' + m(close)], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/18/26']])}
<h2>ACCOUNT ACTIVITY</h2>${tbl(cols, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], r3(list[0]), ['', '<b>PURCHASE</b>', ''], ...list.slice(1, 22).map(r3)])}
<div class="pb"></div><h2>ACCOUNT ACTIVITY (CONTINUED)</h2>${tbl(cols, [...list.slice(22, -1).map(r3), ['', '<b>INTEREST CHARGED</b>', ''], r3(list[list.length - 1]), ['', '<b>TOTAL INTEREST FOR THIS PERIOD</b>', '$18.71']])}
<h2>INTEREST CHARGES</h2><p>Your Annual Percentage Rate (APR) is the annual interest rate on your account.</p>${tbl([['Balance Type', 25], ['Annual Percentage Rate (APR)', 25, 1], ['Balance Subject To Interest Rate', 25, 1], ['Interest Charges', 25, 1]], [['PURCHASES', '', '', ''], ['Purchases', '20.49%(v)(d)', '$1,096.43', '$18.71'], ['CASH ADVANCES', '', '', ''], ['Cash Advances', '29.24%(v)(d)', '- 0 -', '- 0 -']])}`), rows: list });
}

// ---------------------------------------------------------------- 27. India, unsigned amount + Dr/Cr column + balance with Cr
{
  const open = 18250.00;
  const rows = run(open, [T('2026-11-02', 'UPI/P2M/631234567890/ZOMATO LTD', -642.00), T('2026-11-04', 'NEFT/AXISP00123456/NORTHWIND IN/SAL', 68500.00), T('2026-11-08', 'ATM-CASH/AXIS BANK MG ROAD', -5000.00), T('2026-11-15', 'ECS/HOME LOAN EMI/HDFC LTD', -31250.00), T('2026-11-21', 'INT.PD:01-08-2026 TO 31-10-2026', 102.00)]);
  add({ id: 'C27-in-amount-drcr-column', kind: 'bank', html: html('C27', `<h1>Statement of Account</h1><p>Statement Period : 01-11-2026 to 30-11-2026 &nbsp; IFSC : UTIB0000123</p>${sum([['Opening Balance', lakh(open) + ' Cr'], ['Closing Balance', lakh(rows[rows.length - 1].bal) + ' Cr']])}
${tbl([['Tran Date', 12], ['Particulars', 50], ['Amount', 14, 1], ['Dr/Cr', 8], ['Balance', 16, 1]], rows.map(r => [`${r.date.slice(8)}-${r.date.slice(5, 7)}-${r.date.slice(0, 4)}`, r.desc, lakh(r.amount), r.amount < 0 ? 'Dr' : 'Cr', lakh(r.bal) + ' Cr']))}`), rows });
}

// ---------------------------------------------------------------- 28. Posted table with balances, then a pending table that must be left out
{
  const open = 952.10;
  const rows = run(open, [T('2026-11-03', 'Debit Card Purchase - TRADER JOES 552 ARLINGTON VA', -54.21), T('2026-11-06', 'Deposit from EMPLOYER INC PAYROLL', 1840.00), T('2026-11-11', 'Withdrawal to DOMINION ENERGY', -133.65), T('2026-11-19', 'Zelle money sent to SAM LEE', -45.00), T('2026-11-30', 'Monthly Interest Paid', 0.88)]);
  add({ id: 'C28-posted-then-pending-table', kind: 'bank', html: html('C28', `<h1>360 Checking</h1><p>Statement period Nov 1 - Nov 30, 2026</p>${sum([['Opening Balance', '$' + m(open)], ['Closing Balance', '$' + m(rows[rows.length - 1].bal)]])}
<h2>Transactions</h2>${tbl([['Date', 12], ['Description', 48], ['Category', 12], ['Amount', 14, 1], ['Balance', 14, 1]], [['Nov 1', 'Opening Balance', '', '', '$' + m(open)], ...rows.map(r => [mond(r.date).replace(' 0', ' '), r.desc, r.amount < 0 ? 'Debit' : 'Credit', (r.amount < 0 ? '- ' : '+ ') + '$' + m(r.amount), '$' + m(r.bal)]), ['Nov 30', 'Closing Balance', '', '', '$' + m(rows[rows.length - 1].bal)]])}
<h2>Pending transactions</h2>${tbl([['Date', 12], ['Description', 60], ['Amount', 28, 1]], [['Nov 30', 'Debit Card Purchase - SHELL 0912 ARLINGTON VA', '- $41.07'], ['Nov 30', 'Debit Card Purchase - CVS 2231', '- $12.99']])}`), rows });
}

// ---------------------------------------------------------------- 29. Canadian personal line of credit: Withdrawals / Payments / Balance owing
{
  const prev = 3400.00;
  const rows = run(prev, [T('2026-10-04', 'Transfer to chequing 0123', 1500.00), T('2026-10-15', 'Payment - thank you', -250.00), T('2026-10-31', 'Interest', 31.86)]);
  add({ id: 'C29-ca-personal-loc', kind: 'loan', html: html('C29', `<h1>Personal Line of Credit Statement</h1><p>From October 1, 2026 to October 31, 2026</p>${sum([['Credit line', '$10,000.00'], ['Previous balance', '$' + m(prev)], ['New balance', '$' + m(rows[2].bal)], ['Minimum payment', '$' + m(78.35)]])}
${tbl([['Date', 12], ['Description', 46], ['Withdrawals ($)', 14, 1], ['Payments ($)', 14, 1], ['Balance ($)', 14, 1]], [['Oct 1', 'Previous balance', '', '', m(prev)], ...rows.map(r => [mond(r.date).replace(' 0', ' '), r.desc, r.amount > 0 ? m(r.amount) : '', r.amount < 0 ? m(r.amount) : '', m(r.bal)])])}`), rows });
}

// ---------------------------------------------------------------- 30. UK app bank: (GBP) Amount / (GBP) Balance with Unicode minus and pots
{
  const open = 230.45;
  const rows = run(open, [T('2026-11-01', 'Pret A Manger London GBR', -6.25), T('2026-11-01', 'Transfer to pot: Bills', -400.00), T('2026-11-02', 'ACME UK LTD Salary', 2150.00), T('2026-11-04', 'Transfer from pot: Holiday', 120.00), T('2026-11-09', 'TfL Travel Charge TFL.gov.uk/CP GBR', -14.10), T('2026-11-20', 'Spotify Stockholm SWE', -11.99)]);
  add({ id: 'C30-uk-app-bank-unicode-minus', kind: 'bank', html: html('C30', `<h1>Personal Account statement</h1><p>01/11/2026 - 30/11/2026 &nbsp; Sort code: 04-00-04 &nbsp; Account number: 12345678</p>${sum([['Balance on 01/11/2026', '£' + m(open)], ['Balance on 30/11/2026', '£' + m(rows[rows.length - 1].bal)]])}
${tbl([['Date', 14], ['Description', 50], ['(GBP) Amount', 18, 1], ['(GBP) Balance', 18, 1]], rows.map(r => [`${r.date.slice(8)}/${r.date.slice(5, 7)}/${r.date.slice(0, 4)}`, r.desc, (r.amount < 0 ? '\u2212' : '') + m(r.amount), (r.bal < 0 ? '\u2212' : '') + m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 31. Newest-first statement with an opening / closing summary
{
  const open = 1830.00;
  const chron = run(open, [T('2026-11-02', 'Card payment Lidl GB', -41.20), T('2026-11-05', 'Salary NORTHWIND', 1900.00), T('2026-11-08', 'Direct Debit Octopus Energy', -88.00), T('2026-11-15', 'Card payment Uber', -12.70), T('2026-11-22', 'Transfer to J Doe', -250.00), T('2026-11-28', 'Card payment Waitrose', -63.15)]);
  const rows = [...chron].reverse();
  add({ id: 'C31-newest-first-with-summary', kind: 'bank', html: html('C31', `<h1>GBP Statement</h1><p>Generated on the 01 Dec 2026<br>From 1 November 2026 to 30 November 2026</p>${tbl([['Product', 25], ['Opening balance', 19, 1], ['Money out', 19, 1], ['Money in', 18, 1], ['Closing balance', 19, 1]], [['Account (Current Account)', '£' + m(open), '£' + m(455.05), '£' + m(1900), '£' + m(chron[5].bal)]])}
<h2>Account transactions from 1 November 2026 to 30 November 2026</h2>${tbl([['Date', 18], ['Description', 46], ['Money out', 12, 1], ['Money in', 12, 1], ['Balance', 12, 1]], rows.map(r => [`${+r.date.slice(8)} ${MON[+r.date.slice(5, 7) - 1]} 2026`, r.desc, r.amount < 0 ? '£' + m(r.amount) : '', r.amount > 0 ? '£' + m(r.amount) : '', '£' + m(r.bal)]))}`), rows });
}

// ---------------------------------------------------------------- 32. Card with balance transfers and "balance" words in descriptions
{
  const prev = 0.00;
  const rows = [T('2026-10-25', 'BALANCE TRANSFER FROM OTHER BANK ****1188', -2500.00), T('2026-10-25', 'BALANCE TRANSFER FEE', -75.00), T('2026-11-02', 'NEW BALANCE ATHLETICS #212 BOSTON MA', -129.99), T('2026-11-10', 'PAYMENT RECEIVED THANK YOU', 300.00), T('2026-11-14', 'NEW BALANCE ATHLETICS #212 BOSTON MA RETURN', 129.99)];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  add({ id: 'C32-card-balance-words-in-rows', kind: 'card', html: html('C32', `<h1>Platinum Card</h1><p>Statement Closing Date: 11/21/2026 &nbsp; Billing Cycle: 10/22/2026 - 11/21/2026</p>${sum([['Previous Balance', '$' + m(prev)], ['New Balance', '$' + m(close)], ['Credit Limit', '$10,000'], ['Minimum Payment Due', '$' + m(51.50)]])}
${tbl([['Trans Date', 12], ['Post Date', 12], ['Reference Number', 18], ['Description', 40], ['Amount', 18, 1]], rows.map((r, i) => [md(r.date), md(r.date), '2469216' + (1000 + i * 37), r.desc, (r.amount > 0 ? '-' : '') + m(r.amount)]))}`), rows });
}

// ---------------------------------------------------------------- 33-34. Hand-placed text items (no PDF): per-glyph items with baseline jitter
function glyphs(str, x, y, size = 8) { const out = []; let cx = x; for (const ch of str) { if (ch !== ' ') out.push({ str: ch, x: cx, y, w: size * 0.5, h: size }); cx += size * 0.5; } return out; }
function right(str, x1, y, size = 8) { return glyphs(str, x1 - str.length * size * 0.5, y, size); }
{
  const open = 512.00; const rows = run(open, [T('2026-11-02', 'GROCERY OUTLET 4411', -73.18), T('2026-11-05', 'PAYROLL NORTHWIND', 1210.00), T('2026-11-09', 'CITY WATER UTIL', -61.40), T('2026-11-16', 'ATM WITHDRAWAL', -100.00), T('2026-11-23', 'CHECK 2210', -350.00)]);
  const items = [...glyphs('Statement period 11/01/2026 - 11/30/2026', 40, 760), ...glyphs('Beginning balance', 40, 740), ...right(m(open), 300, 740), ...glyphs('Ending balance', 40, 728), ...right(m(rows[rows.length - 1].bal), 300, 728),
    ...glyphs('Date', 40, 700), ...glyphs('Description', 90, 700), ...right('Withdrawals', 380, 700), ...right('Deposits', 460, 700), ...right('Balance', 550, 700)];
  rows.forEach((r, i) => { const y = 686 - i * 13, j = (i % 2) * 1.2; items.push(...glyphs(md(r.date), 40, y), ...glyphs(r.desc, 90, y), ...right(m(r.amount), r.amount < 0 ? 380 : 460, y - j), ...right(m(r.bal), 550, y - j)); });
  add({ id: 'C33-hand-per-glyph-jitter', kind: 'bank', pages: [{ items }], rows });
}
{
  // Card statement as per-word items, payments with trailing "CR", amounts drawn twice (fake bold), no year in dates
  const prev = 300.00; const rows = [T('2026-11-03', 'PAYMENT THANK YOU', 300.00), T('2026-11-04', 'SHELL 0441', -42.10), T('2026-11-08', 'SAFEWAY 1123', -88.75), T('2026-11-13', 'SAFEWAY 1123 REFUND', 10.00)];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const W = (str, x, y) => str.split(' ').reduce((acc, w) => { acc.items.push({ str: w, x: acc.x, y, w: w.length * 4.4, h: 8 }); acc.x += w.length * 4.4 + 2.2; return acc; }, { items: [], x }).items;
  const items = [...W('Statement Closing Date 11/21/2026', 40, 760), ...W('Previous Balance', 40, 740), ...W('$' + m(prev), 260, 740), ...W('New Balance', 40, 728), ...W('$' + m(close), 260, 728), ...W('Minimum Payment Due', 40, 716), ...W('$25.00', 260, 716), ...W('Credit Limit', 40, 704), ...W('$5,000.00', 260, 704),
    ...W('Date', 40, 680), ...W('Description', 100, 680), ...W('Amount', 500, 680)];
  rows.forEach((r, i) => { const y = 666 - i * 12, a = m(r.amount) + (r.amount > 0 ? ' CR' : ''); items.push(...W(md(r.date), 40, y), ...W(r.desc, 100, y), ...W(a, 530 - a.length * 4.4, y), ...W(a, 530 - a.length * 4.4, y)); });
  add({ id: 'C34-hand-card-cr-fake-bold', kind: 'card', pages: [{ items }], rows });
}
{
  // Same card, but every word is its own text run with wide gaps, so "CR" is a separate cell, payments with trailing "CR", amounts drawn twice (fake bold), no year in dates
  const prev = 300.00; const rows = [T('2026-11-03', 'PAYMENT THANK YOU', 300.00), T('2026-11-04', 'SHELL 0441', -42.10), T('2026-11-08', 'SAFEWAY 1123', -88.75), T('2026-11-13', 'SAFEWAY 1123 REFUND', 10.00)];
  const close = Math.round((prev - rows.reduce((a, r) => a + r.amount, 0)) * 100) / 100;
  const W = (str, x, y) => str.split(' ').reduce((acc, w) => { acc.items.push({ str: w, x: acc.x, y, w: w.length * 4.4, h: 8 }); acc.x += (w.length + 1) * 4.4; return acc; }, { items: [], x }).items;
  const items = [...W('Statement Closing Date 11/21/2026', 40, 760), ...W('Previous Balance', 40, 740), ...W('$' + m(prev), 260, 740), ...W('New Balance', 40, 728), ...W('$' + m(close), 260, 728), ...W('Minimum Payment Due', 40, 716), ...W('$25.00', 260, 716), ...W('Credit Limit', 40, 704), ...W('$5,000.00', 260, 704),
    ...W('Date', 40, 680), ...W('Description', 100, 680), ...W('Amount', 500, 680)];
  rows.forEach((r, i) => { const y = 666 - i * 12, a = m(r.amount) + (r.amount > 0 ? ' CR' : ''); items.push(...W(md(r.date), 40, y), ...W(r.desc, 100, y), ...W(a, 530 - a.length * 4.4, y), ...W(a, 530 - a.length * 4.4, y)); });
  add({ id: 'C35-hand-card-cr-in-own-cell', kind: 'card', pages: [{ items }], rows });
}
