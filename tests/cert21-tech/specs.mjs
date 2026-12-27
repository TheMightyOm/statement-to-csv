// cert21 probes: realistic synthetic statements. Expected amounts use the account holder's view:
// money in (deposits, card payments, refunds) positive, money out (withdrawals, card charges) negative.
const f2 = n => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = n => { const [i, d] = Math.abs(n).toFixed(2).split('.'); const last = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last + '.' + d; };
const r2 = n => Math.round(n * 100) / 100;
const CSS = `<style>@page{size:letter;margin:0.5in}body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111}
.pg{page-break-after:always}.pg:last-child{page-break-after:auto}h1{font-size:14pt;margin:0 0 4px}h2{font-size:10.5pt;margin:12px 0 4px}
table{border-collapse:collapse;table-layout:fixed;margin:2px 0}td,th{padding:2px 4px;vertical-align:top;overflow:hidden;white-space:nowrap}th{text-align:left;font-weight:bold;border-bottom:1px solid #555}
.r{text-align:right}.small{font-size:7.5pt;color:#444}.wrap{white-space:normal}</style>`;
// cols: [{h, w, a}] ; rows: arrays of cell strings (string may contain <br> for wrapped cells)
function table(cols, rows, opts = {}) {
  const th = opts.noHead ? '' : '<tr>' + cols.map(c => `<th class="${c.a === 'r' ? 'r' : ''}" style="width:${c.w}px">${c.h}</th>`).join('') + '</tr>';
  const tr = rows.map(r => '<tr>' + r.map((v, i) => `<td class="${cols[i].a === 'r' ? 'r' : ''}${String(v).includes('<br>') ? ' wrap' : ''}" style="width:${cols[i].w}px">${v}</td>`).join('') + '</tr>').join('');
  return `<table>${opts.noHead ? '<tr>' + cols.map(c => `<td style="width:${c.w}px;padding:0;height:0"></td>`).join('') + '</tr>' : ''}${th}${tr}</table>`;
}
const doc = pages => `<!doctype html><html><head><meta charset="utf-8">${CSS}</head><body>${pages.map(p => `<div class="pg">${p}</div>`).join('')}</body></html>`;
const sum = a => r2(a.reduce((s, x) => s + x, 0));

export const specs = [];

// ---------------------------------------------------------------- S01 US sectioned checking (Chase-like), 2 pages, positive amounts in sections
{
  const open = 4210.55;
  const dep = [['11/03', 'Payroll Acme Corp PPD ID: 9876543210', 1450.00], ['11/17', 'Payroll Acme Corp PPD ID: 9876543210', 1450.00], ['11/20', 'Zelle Payment From Maria Lopez Jpm99a1b2c3', 50.00]];
  const chk = [['1041', '11/05', 250.00], ['1042', '11/12', 175.00]];
  const card = [['11/02', 'Card Purchase 11/01 Trader Joe\'s #552 Brooklyn NY Card 4821', 84.12], ['11/04', 'Card Purchase 11/03 Shell Oil 57442 Brooklyn NY Card 4821', 41.30], ['11/09', 'ATM Withdrawal 11/09 1 Metrotech Ctr Brooklyn NY Card 4821', 60.00],
    ['11/14', 'Card Purchase 11/13 Netflix.Com Netflix.Com CA Card 4821', 15.49], ['11/21', 'Card Purchase 11/20 Whole Foods Mkt #10218 Brooklyn NY Card 4821', 96.07], ['11/25', 'Recurring Card Purchase 11/24 Spotify USA Card 4821', 15.49]];
  const elec = [['11/06', 'Con Ed of NY Intellicheck PPD ID: 2135960001', 142.20], ['11/15', 'Wells Fargo Home Mtg Auto Pay PPD ID: 9000197001', 988.00], ['11/27', 'Verizon Wireless Payments PPD ID: 4223344220', 50.00]];
  const fee = [['11/28', 'Monthly Service Fee', 12.00]];
  const tot = { dep: sum(dep.map(x => x[2])), chk: sum(chk.map(x => x[2])), card: sum(card.map(x => x[2])), elec: sum(elec.map(x => x[2])), fee: 12 };
  const close = r2(open + tot.dep - tot.chk - tot.card - tot.elec - tot.fee);
  const C3 = [{ h: 'DATE', w: 60 }, { h: 'DESCRIPTION', w: 420 }, { h: 'AMOUNT', w: 90, a: 'r' }];
  const sec = (title, rows, total, label) => `<h2>${title}</h2>` + table(C3, [...rows.map(r => [r[0], r[1], (r === rows[0] ? '$' : '') + f2(r[2])]), ...(label ? [['', `<b>${label}</b>`, `<b>$${f2(total)}</b>`]] : [])]);
  const p1 = `<h1>CHASE TOTAL CHECKING</h1><div>October 31, 2026 through November 28, 2026</div><div>Account Number: 000000817263544</div>
  <h2>CHECKING SUMMARY</h2>` + table([{ h: '', w: 260 }, { h: 'INSTANCES', w: 80, a: 'r' }, { h: 'AMOUNT', w: 100, a: 'r' }], [
    ['Beginning Balance', '', '$' + f2(open)], ['Deposits and Additions', '3', f2(tot.dep)], ['Checks Paid', '2', '-' + f2(tot.chk)], ['ATM &amp; Debit Card Withdrawals', '6', '-' + f2(tot.card)],
    ['Electronic Withdrawals', '3', '-' + f2(tot.elec)], ['Fees', '1', '-' + f2(tot.fee)], ['<b>Ending Balance</b>', '15', '<b>$' + f2(close) + '</b>']]) +
    sec('DEPOSITS AND ADDITIONS', dep, tot.dep, 'Total Deposits and Additions') +
    '<h2>CHECKS PAID</h2>' + table([{ h: 'CHECK NO.', w: 70 }, { h: 'DESCRIPTION', w: 250 }, { h: 'DATE PAID', w: 80 }, { h: 'AMOUNT', w: 90, a: 'r' }], [...chk.map(c => [c[0] + ' ^', '', c[1], '$' + f2(c[2])]), ['', '<b>Total Checks Paid</b>', '', '<b>$' + f2(tot.chk) + '</b>']]) +
    '<div class="small">^ An image of this check may be available for you to view on Chase.com.</div>' +
    sec('ATM &amp; DEBIT CARD WITHDRAWALS', card.slice(0, 4), 0, null) + '<div class="small" style="margin-top:30px">Page 1 of 2</div>';
  const p2 = `<div class="small">October 31, 2026 through November 28, 2026 &nbsp; Account Number: 000000817263544</div>` +
    sec('ATM &amp; DEBIT CARD WITHDRAWALS (continued)', card.slice(4), 0, null) + table(C3, [['', '<b>Total ATM &amp; Debit Card Withdrawals</b>', '<b>$' + f2(tot.card) + '</b>']], { noHead: true }) +
    sec('ELECTRONIC WITHDRAWALS', elec, tot.elec, 'Total Electronic Withdrawals') + sec('FEES', fee, 12, 'Total Fees') +
    '<h2>DAILY ENDING BALANCE</h2>' + table([{ h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, a: 'r' }, { h: 'DATE', w: 60 }, { h: 'AMOUNT', w: 90, a: 'r' }], [['11/02', '4,126.43', '11/14', '3,887.32'], ['11/03', '5,576.43', '11/15', '2,899.32']]) +
    '<h2>SERVICE CHARGE SUMMARY</h2><div>Monthly Service Fee $12.00. Other Service Charges $0.00. Total Service Fees $12.00</div><div class="small">Page 2 of 2</div>';
  const expect = [...dep.map(r => [r[0], r[2]]), ...chk.map(c => [c[1], -c[2]]), ...card.map(r => [r[0], -r[2]]), ...elec.map(r => [r[0], -r[2]]), ...fee.map(r => [r[0], -r[2]])].map(([d, a]) => ({ date: '2026-' + d.replace('/', '-'), amount: a }));
  specs.push({ name: 'S01-us-sectioned-checking-2pg', kind: 'bank', html: doc([p1, p2]), expect });
}

// ---------------------------------------------------------------- S02 US charge card (Amex-like) with foreign spend lines and interest
{
  const prev = 1245.67;
  const pay = [['11/10/26*', 'ONLINE PAYMENT - THANK YOU', 1245.67], ['11/14/26', 'AMAZON MARKETPLACE NA PA AMZN.COM/BILL WA REFUND', 23.99]];
  const ch = [['11/01/26', 'UBER TRIP HELP.UBER.COM CA', 18.40, null], ['11/05/26', 'HOTEL ADLON KEMPINSKI BERLIN', 412.33, 'Foreign Spend Amount: 379.00 Euros Commission Amount: 0.00<br>Currency Exchange Rate: 1.0879'],
    ['11/08/26', 'DELTA AIR LINES ATLANTA', 389.20, 'Passenger Ticket 0062145587412 From: JFK To: TXL'], ['11/19/26', 'WHOLEFDS NYC 10230 NEW YORK NY', 64.18, null], ['11/26/26', 'APPLE.COM/BILL CUPERTINO CA', 2.99, null]];
  const interest = 8.21;
  const newCh = sum(ch.map(c => c[2]));
  const nb = r2(prev - pay[0][2] - pay[1][2] + newCh + interest);
  const C = [{ h: 'Date', w: 70 }, { h: 'Description', w: 400 }, { h: 'Amount', w: 90, a: 'r' }];
  const p1 = `<h1>Blue Cash Preferred&reg; Card</h1><div>JANE Q DOE &nbsp; Closing Date 11/28/26 &nbsp; Account Ending 1-23456</div><div>Billing Period: 10/30/26 to 11/28/26</div>
  <h2>Account Summary</h2>` + table([{ h: '', w: 220 }, { h: '', w: 110, a: 'r' }], [['Previous Balance', '$' + f2(prev)], ['Payments/Credits', '-$' + f2(pay[0][2] + pay[1][2])], ['New Charges', '+$' + f2(newCh)], ['Fees', '+$0.00'], ['Interest Charged', '+$' + f2(interest)], ['<b>New Balance</b>', '<b>$' + f2(nb) + '</b>'], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/23/26']], { noHead: true }) +
    '<div class="small">Credit Limit $15,000.00 &nbsp; Available Credit $13,330.00</div>' +
    '<h2>Payments and Credits</h2>' + table(C, [...pay.map(p => [p[0], p[1], '-$' + f2(p[2])]), ['', '<b>Total Payments and Credits</b>', '<b>-$' + f2(pay[0][2] + pay[1][2]) + '</b>']]) +
    '<h2>New Charges</h2><div><b>JANE Q DOE</b> Card Ending 1-23456</div>' + table(C, [...ch.flatMap(c => [[c[0], c[1], '$' + f2(c[2])], ...(c[3] ? c[3].split('<br>').map(x => ['', x, '']) : [])]), ['', '<b>Total New Charges</b>', '<b>$' + f2(newCh) + '</b>']]) +
    '<h2>Fees</h2>' + table(C, [['', 'Total Fees for this Period', '$0.00']], { noHead: true }) +
    '<h2>Interest Charged</h2>' + table(C, [['', 'Interest Charge on Pay Over Time Purchases', '$' + f2(interest)], ['', '<b>Total Interest Charged for this Period</b>', '<b>$' + f2(interest) + '</b>']], { noHead: true }) +
    '<h2>2026 Fees and Interest Totals Year-to-Date</h2>' + table([{ h: '', w: 300 }, { h: 'Amount', w: 90, a: 'r' }], [['Total Fees in 2026', '$0.00'], ['Total Interest in 2026', '$31.44']]);
  const expect = [{ date: '2026-11-10', amount: 1245.67 }, { date: '2026-11-14', amount: 23.99 }, ...ch.map(c => ({ date: '2026-' + c[0].slice(0, 5).replace('/', '-'), amount: -c[2] })), { date: '2026-11-28', amount: -interest }];
  specs.push({ name: 'S02-us-amex-like-card-foreign-interest', kind: 'card', html: doc([p1]), expect });
}

// ---------------------------------------------------------------- S03 UK current account (Barclays-like), daily balance only, c/f b/f across 2 pages
{
  const start = 1234.56;
  const days = [
    ['3 Nov', [['Card payment to TESCO STORES 2041<br>On 01 Nov', -23.45], ['Card payment to TESCO STORES 2041<br>On 01 Nov', -23.45], ['Direct debit to THAMES WATER<br>Ref: 0012345678', -38.00]]],
    ['5 Nov', [['Received from HMRC TAX CREDITS', 212.40]]],
    ['10 Nov', [['Bill payment from J SMITH<br>Ref: RENT SHARE', 450.00], ['Card payment to PRET A MANGER<br>On 08 Nov', -6.85]]],
    ['14 Nov', [['Standing order to SAVINGS ACCT<br>Ref: SAVE', -150.00]]],
    ['17 Nov', [['Card payment to AMAZON.CO.UK*AB12C<br>On 15 Nov', -54.99], ['Refund from AMAZON.CO.UK', 12.99]]],
    ['24 Nov', [['Direct debit to EE LIMITED', -32.00], ['Card payment to TFL TRAVEL CH', -8.40]]],
    ['28 Nov', [['Salary from NORTHWIND LTD<br>Ref: NOV PAY', 2150.00], ['Cash machine withdrawal<br>LINK 28NOV 13:02', -100.00]]],
  ];
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 290 }, { h: 'Money out £', w: 80, a: 'r' }, { h: 'Money in £', w: 80, a: 'r' }, { h: 'Balance £', w: 85, a: 'r' }];
  let bal = start; const rowsFor = ds => { const out = []; for (const [d, list] of ds) list.forEach((t, i) => { bal = r2(bal + t[1]); out.push([i === 0 ? d : '', t[0], t[1] < 0 ? f2(t[1]) : '', t[1] > 0 ? f2(t[1]) : '', i === list.length - 1 ? f2(bal) : '']); }); return out; };
  const r1 = rowsFor(days.slice(0, 4)); const cf = bal; const r2rows = rowsFor(days.slice(4)); const end = bal;
  const allT = days.flatMap(([, l]) => l.map(t => t[1]));
  const mi = sum(allT.filter(x => x > 0)), mo = -sum(allT.filter(x => x < 0));
  const p1 = `<h1>Barclays Bank UK PLC</h1><div>Mr J Doe &nbsp; Sort Code 20-45-77 &nbsp; Account No 43521876</div><div>Your Barclays Bank Account statement &nbsp; 1 Nov - 30 Nov 2026</div>
  <h2>At a glance</h2>` + table([{ h: '', w: 140 }, { h: '', w: 100, a: 'r' }], [['Start balance', '£' + f2(start)], ['Money in', '£' + f2(mi)], ['Money out', '£' + f2(mo)], ['End balance', '£' + f2(end)]], { noHead: true }) +
    '<h2>Your transactions</h2>' + table(C, [['1 Nov', 'Start balance', '', '', f2(start)], ...r1, ['', 'Balance carried forward', '', '', f2(cf)]]) + '<div class="small">Barclays Bank UK PLC. Authorised by the Prudential Regulation Authority. Page 1 of 2</div>';
  const p2 = '<div class="small">Sort Code 20-45-77 Account No 43521876</div>' + table(C, [['', 'Balance brought forward', '', '', f2(cf)], ...r2rows, ['30 Nov', 'End balance', '', '', f2(end)]]) + '<div class="small">Page 2 of 2</div>';
  const dm = { '3 Nov': '03', '5 Nov': '05', '10 Nov': '10', '14 Nov': '14', '17 Nov': '17', '24 Nov': '24', '28 Nov': '28' };
  const expect = days.flatMap(([d, l]) => l.map(t => ({ date: '2026-11-' + dm[d], amount: t[1] })));
  specs.push({ name: 'S03-uk-barclays-daily-balance-cf-bf', kind: 'bank', html: doc([p1, p2]), expect });
}

// ---------------------------------------------------------------- S04 Canada chequing (RBC-like), balance on last row of each day
{
  const open = 2045.10;
  const rows = [['03 Nov', 'Payroll Deposit CANADIAN TIRE CORP', 1550.00], ['03 Nov', 'Interac purchase - 4821 LOBLAWS #1022', -112.37], ['07 Nov', 'Online Banking payment - 4407 ROGERS', -95.40],
    ['07 Nov', 'e-Transfer sent J TREMBLAY', -200.00], ['12 Nov', 'Insurance MANULIFE', -64.25], ['17 Nov', 'Payroll Deposit CANADIAN TIRE CORP', 1550.00], ['18 Nov', 'Cheque - 117', -1300.00],
    ['21 Nov', 'Visa Debit purchase - 4821 TIM HORTONS #3012', -4.85], ['21 Nov', 'Visa Debit refund - 4821 BEST BUY #922', 89.99], ['27 Nov', 'Monthly fee', -16.95]];
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 280 }, { h: 'Cheques &amp; Debits ($)', w: 100, a: 'r' }, { h: 'Deposits &amp; Credits ($)', w: 100, a: 'r' }, { h: 'Balance ($)', w: 85, a: 'r' }];
  let bal = open; const out = [];
  rows.forEach((r, i) => { bal = r2(bal + r[2]); const lastOfDay = !rows[i + 1] || rows[i + 1][0] !== r[0]; out.push([i && rows[i - 1][0] === r[0] ? '' : r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', lastOfDay ? f2(bal) : '']); });
  const dep = sum(rows.map(r => r[2]).filter(x => x > 0)), wd = -sum(rows.map(r => r[2]).filter(x => x < 0));
  const p = `<h1>RBC Royal Bank</h1><div>Your RBC personal banking account statement</div><div>From October 31, 2026 to November 28, 2026</div><div>RBC Day to Day Banking 01234-5678901</div>
  <h2>Summary of your account for this period</h2>` + table([{ h: '', w: 320 }, { h: '', w: 110, a: 'r' }], [['Your opening balance on October 31, 2026', '$' + f2(open)], ['Total deposits into your account', '+ ' + f2(dep)], ['Total withdrawals from your account', '- ' + f2(wd)], ['Your closing balance on November 28, 2026', '= $' + f2(bal)]], { noHead: true }) +
    '<h2>Details of your account activity</h2>' + table(C, [['31 Oct', 'Opening Balance', '', '', f2(open)], ...out, ['28 Nov', 'Closing Balance', '', '', f2(bal)]]);
  const mon = { Nov: '11', Oct: '10' };
  specs.push({ name: 'S04-ca-rbc-chequing', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + mon[r[0].slice(3)] + '-' + r[0].slice(0, 2), amount: r[2] })) });
}

// ---------------------------------------------------------------- S05 Australia (CommBank-like): balances with CR/DR, goes overdrawn
{
  const open = 320.40;
  const rows = [['02 Oct', 'Direct Debit 123456 TELSTRA', -89.00], ['04 Oct', 'Wdl ATM CBA ATM SYDNEY CBD', -200.00], ['06 Oct', 'Card xx4821 COLES 0458 SYDNEY AUS Value Date: 04/10/2026', -76.65],
    ['10 Oct', 'Transfer from xx7788 CommBank app Rent', 600.00], ['15 Oct', 'Direct Credit 301500 ACME PTY LTD SALARY', 2340.55], ['16 Oct', 'Card xx4821 WOOLWORTHS 1234 SYDNEY', -132.10], ['22 Oct', 'Transfer to other Bank NetBank Rent payment', -1450.00], ['31 Oct', 'Account Fee', -4.00]];
  const C = [{ h: 'Date', w: 55 }, { h: 'Transaction', w: 290 }, { h: 'Debit', w: 80, a: 'r' }, { h: 'Credit', w: 80, a: 'r' }, { h: 'Balance', w: 100, a: 'r' }];
  const bfmt = v => '$' + f2(v) + (v < 0 ? ' DR' : ' CR');
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', bfmt(bal)]; });
  // make it go overdrawn: insert an early big debit
  const p = `<h1>Commonwealth Bank</h1><div>Smart Access &nbsp; BSB 062-692 &nbsp; Account Number 1023 4567</div><div>Statement Period 1 Oct 2026 - 31 Oct 2026</div><div>Opening balance ${bfmt(open)} &nbsp; Closing balance ${bfmt(bal)}</div>` +
    table(C, [['01 Oct 2026', 'OPENING BALANCE', '', '', bfmt(open)], ...out, ['31 Oct 2026', 'CLOSING BALANCE', '', '', bfmt(bal)]]);
  specs.push({ name: 'S05-au-commbank-cr-dr-balances-overdrawn', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-10-' + r[0].slice(0, 2), amount: r[2] })) });
}

// ---------------------------------------------------------------- S06 India (HDFC-like): dd/mm/yy, wrapped narration, lakh grouping, horizontal summary
{
  const open = 110250.00;
  const rows = [['03/11/26', 'UPI-SWIGGY-SWIGGY@ICICI-ICIC0000001-<br>412345678901-PAYMENT FROM PHONE', '0000412345678901', '03/11/26', -486.00], ['05/11/26', 'NEFT CR-HDFC0000240-ACME SOFTWARE PVT<br>LTD-SALARY NOV 2026', 'N309262345678', '05/11/26', 85000.00],
    ['07/11/26', 'ATW-512345XXXXXX4821-S1ANMU02-MUMBAI', '0000000000004821', '07/11/26', -10000.00], ['12/11/26', 'ACH D- TP ACH ICICIPRULIFE-123456789', '0000003210987654', '12/11/26', -12500.50],
    ['15/11/26', 'POS 512345XXXXXX4821 BIGBAZAAR MUMBAI', '0000412398765432', '15/11/26', -3215.00], ['21/11/26', 'IMPS-632512345678-RAHUL SHARMA-SBIN-<br>XXXXXXX1234-RENT', '0000632512345678', '21/11/26', -18000.00], ['28/11/26', 'CREDIT INTEREST CAPITALISED', '000000000000000', '28/11/26', 412.00]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[4]); return [r[0], r[1], r[2], r[3], r[4] < 0 ? lakh(r[4]) : '', r[4] > 0 ? lakh(r[4]) : '', lakh(bal)]; });
  const dr = -sum(rows.map(r => r[4]).filter(x => x < 0)), cr = sum(rows.map(r => r[4]).filter(x => x > 0));
  const C = [{ h: 'Date', w: 52 }, { h: 'Narration', w: 215 }, { h: 'Chq./Ref.No.', w: 92 }, { h: 'Value Dt', w: 50 }, { h: 'Withdrawal Amt.', w: 72, a: 'r' }, { h: 'Deposit Amt.', w: 66, a: 'r' }, { h: 'Closing Balance', w: 75, a: 'r' }];
  const p = `<h1>HDFC BANK</h1><div>Account Branch : ANDHERI EAST &nbsp; IFSC : HDFC0000240 &nbsp; Account No : 50100123456789</div><div>Statement From : 01/11/2026 To : 30/11/2026</div>` + table(C, out) +
    '<h2>STATEMENT SUMMARY :-</h2>' + table([{ h: 'Opening Balance', w: 100, a: 'r' }, { h: 'Dr Count', w: 60, a: 'r' }, { h: 'Cr Count', w: 60, a: 'r' }, { h: 'Debits', w: 100, a: 'r' }, { h: 'Credits', w: 100, a: 'r' }, { h: 'Closing Bal', w: 100, a: 'r' }], [[lakh(open), '5', '2', lakh(dr), lakh(cr), lakh(bal)]]) +
    '<div class="small">Generated On: 01/12/2026 10:15:22 &nbsp; This is a computer generated statement and does not require signature.</div>';
  const iso = d => '20' + d.slice(6, 8) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2);
  specs.push({ name: 'S06-in-hdfc-wrapped-lakh', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: iso(r[0]), amount: r[4] })) });
}

// ---------------------------------------------------------------- S07 Credit union share draft with trailing-minus amounts and in-table previous/new balance
{
  const prev = 812.40;
  const rows = [['11/03', 'POS PURCHASE KROGER #0415 COLUMBUS OH', -67.12], ['11/04', 'ACH DEPOSIT STATE OF OHIO PAYROLL', 1600.00], ['11/06', 'SHARE DRAFT #2214', -425.00], ['11/10', 'ACH DEBIT AEP OHIO ELECTRIC BILL', -118.43],
    ['11/14', 'ATM WITHDRAWAL 1200 MORSE RD', -80.00], ['11/18', 'TRANSFER TO SHARE 00 SAVINGS', -200.00], ['11/22', 'POS PURCHASE SPEEDWAY 4471', -38.50], ['11/30', 'DIVIDEND EARNED', 0.41]];
  let bal = prev; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) + '-' : (r[2] < 1 ? '.' + r[2].toFixed(2).split('.')[1] : f2(r[2])), f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Transaction Description', w: 330 }, { h: 'Amount', w: 90, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p = `<h1>Buckeye Community Federal Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Member Number 0045123</div><h2>SHARE DRAFT CHECKING &nbsp; 0012</h2>` +
    table(C, [['11/01', 'PREVIOUS BALANCE', '', f2(prev)], ...out, ['11/30', 'NEW BALANCE', '', f2(bal)]]) +
    '<div class="small">Dividend Rate .05% &nbsp; Annual Percentage Yield Earned .05% &nbsp; Dividends paid year-to-date 4.18</div><div class="small">Federally insured by NCUA</div>';
  specs.push({ name: 'S07-cu-share-draft-trailing-minus', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S08 HELOC (line of credit): Advances | Payments | Balance owed
{
  const prev = 12400.00;
  const rows = [['11/05', 'ADVANCE - ONLINE TRANSFER TO CHECKING', 2000.00, 0], ['11/15', 'PAYMENT - THANK YOU', 0, 350.00], ['11/20', 'ADVANCE - CHECK 501', 1200.00, 0], ['11/28', 'FINANCE CHARGE', 85.12, 0]];
  let bal = prev; const out = rows.map(r => { bal = r2(bal + r[2] - r[3]); return [r[0], r[1], r[2] ? f2(r[2]) : '', r[3] ? f2(r[3]) : '', f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 290 }, { h: 'Advances', w: 85, a: 'r' }, { h: 'Payments', w: 85, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p = `<h1>Home Equity Line of Credit Statement</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Account 7700123456</div>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Credit Limit', '$50,000.00'], ['Previous Balance', '$' + f2(prev)], ['New Balance', '$' + f2(bal)], ['Minimum Payment Due', '$412.50'], ['Payment Due Date', '12/25/2026']], { noHead: true }) +
    '<h2>Transaction Activity</h2>' + table(C, out);
  // liability view (as for a card): advances and charges add to what is owed (-), payments reduce it (+); the reverse is also accepted
  specs.push({ name: 'S08-heloc-advances-payments', kind: 'loan', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] ? -r[2] : r[3] })) });
}

// ---------------------------------------------------------------- S09 Card with every amount positive, payment and refund in a credits section (Capital One-like)
{
  const prev = 640.12;
  const cred = [['Nov 12', 'CAPITAL ONE MOBILE PYMT', 640.12], ['Nov 18', 'TARGET.COM RETURN', 34.99]];
  const tx = [['Nov 2', 'STARBUCKS STORE 08812 SEATTLE WA', 6.45], ['Nov 7', 'COSTCO WHSE #0012 SEATTLE WA', 214.73], ['Nov 13', 'TARGET.COM * 800-591-3869 MN', 34.99], ['Nov 21', 'SHELL OIL 57441 SEATTLE WA', 48.20]];
  const nb = r2(prev - sum(cred.map(c => c[2])) + sum(tx.map(t => t[2])));
  const C = [{ h: 'Trans Date', w: 70 }, { h: 'Description', w: 380 }, { h: 'Amount', w: 90, a: 'r' }];
  const p = `<h1>Capital One Quicksilver Card</h1><div>Oct 25, 2026 - Nov 24, 2026 | 31 days in Billing Cycle</div>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', '$' + f2(prev)], ['Payments', '- $' + f2(cred[0][2])], ['Other Credits', '- $' + f2(cred[1][2])], ['Transactions', '+ $' + f2(sum(tx.map(t => t[2])))], ['New Balance', '= $' + f2(nb)], ['Minimum Payment Due', '$25.00'], ['Credit Limit', '$3,000.00']], { noHead: true }) +
    '<h2>Payments, Credits and Adjustments</h2>' + table(C, cred.map(c => [c[0], c[1], '$' + f2(c[2])])) +
    '<h2>Transactions</h2>' + table(C, tx.map(c => [c[0], c[1], '$' + f2(c[2])]));
  const d = s => '2026-11-' + s.slice(4).padStart(2, '0');
  specs.push({ name: 'S09-card-all-positive-with-return', kind: 'card', html: doc([p]), expect: [...cred.map(c => ({ date: d(c[0]), amount: c[2] })), ...tx.map(c => ({ date: d(c[0]), amount: -c[2] }))] });
}

// ---------------------------------------------------------------- S10 Online-banking activity print, newest first, signed amounts with +$ / -$
{
  const open = 2000.00;
  const chrono = [['10/02/2026', 'ZELLE TO ALEX KIM', -120.00], ['10/05/2026', 'DIRECT DEP GUSTO PAYROLL', 1842.17], ['10/09/2026', 'PURCHASE AMZN Mktp US*2K4', -63.89], ['10/14/2026', 'ONLINE TRANSFER TO SAV ...4410', -500.00],
    ['10/20/2026', 'PURCHASE SAFEWAY #1882', -97.55], ['10/24/2026', 'ATM CASH DEPOSIT', 260.00], ['10/29/2026', 'BILL PAY PG&amp;E', -134.20]];
  let bal = open; const rows = chrono.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], (r[2] < 0 ? '-$' : '+$') + f2(r[2]), '$' + f2(bal)]; });
  const C = [{ h: 'Date', w: 80 }, { h: 'Description', w: 320 }, { h: 'Amount', w: 90, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p = `<h1>Account Activity</h1><div>Everyday Checking ...8812 &nbsp; Statement period 10/01/2026 - 10/31/2026</div><div>Beginning balance $${f2(open)} &nbsp;&nbsp; Ending balance $${f2(bal)}</div>` + table(C, [...rows].reverse());
  specs.push({ name: 'S10-us-activity-newest-first-signed', kind: 'bank', html: doc([p]), expect: chrono.map(r => ({ date: r[0].slice(6) + '-' + r[0].slice(0, 2) + '-' + r[0].slice(3, 5), amount: r[2] })) });
}

// ---------------------------------------------------------------- S11 UK credit card (Barclaycard-like): credits marked CR, £ amounts
{
  const prev = 512.30;
  const rows = [['21 Oct', 'SAINSBURYS S/MKTS LONDON', -42.18], ['24 Oct', 'TRAINLINE.COM LONDON', -63.40], ['28 Oct', 'PAYMENT RECEIVED - THANK YOU', 512.30], ['02 Nov', 'ASOS.COM LONDON', -79.00], ['06 Nov', 'ASOS.COM REFUND', 25.00], ['11 Nov', 'DELIVEROO LONDON', -21.65], ['15 Nov', 'NETFLIX.COM', -10.99]];
  const nb = r2(prev - sum(rows.map(r => r[1] && r[2])));
  const C = [{ h: 'Date', w: 60 }, { h: 'Description', w: 380 }, { h: 'Amount', w: 100, a: 'r' }];
  const p = `<h1>Barclaycard Platinum</h1><div>Statement date 18 Nov 2026 &nbsp; Statement period 19 Oct 2026 to 18 Nov 2026</div>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous balance', '£' + f2(prev)], ['Payments &amp; credits', '£' + f2(537.30) + ' CR'], ['New spending', '£' + f2(217.22)], ['New balance', '£' + f2(nb)], ['Minimum payment', '£25.00'], ['Credit limit', '£4,500.00']], { noHead: true }) +
    '<h2>Your transactions</h2>' + table(C, rows.map(r => [r[0], r[1], '£' + f2(r[2]) + (r[2] > 0 ? ' CR' : '')]));
  const mm = { Oct: '10', Nov: '11' };
  specs.push({ name: 'S11-uk-barclaycard-cr-credits', kind: 'card', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + mm[r[0].slice(3)] + '-' + r[0].slice(0, 2), amount: r[2] })) });
}

// ---------------------------------------------------------------- S12 UK (Lloyds-like): 3 pages, Type column, Money In before Money Out, "Balance on" summary
{
  const start = 845.20;
  const T = [['01 Nov 26', 'TESCO STORES 3145', 'DEB', -18.60], ['02 Nov 26', 'NATIONWIDE BS', 'DD', -650.00], ['03 Nov 26', 'J BLOGGS RENT', 'FPI', 300.00], ['04 Nov 26', 'SKY DIGITAL', 'DD', -45.50], ['06 Nov 26', 'COSTA COFFEE 41022', 'DEB', -3.95],
    ['08 Nov 26', 'BRITISH GAS', 'DD', -88.00], ['10 Nov 26', 'CASH HIGH ST 10NOV', 'CPT', -40.00], ['12 Nov 26', 'AMAZON.CO.UK', 'DEB', -17.49], ['14 Nov 26', 'COUNCIL TAX', 'SO', -142.00], ['15 Nov 26', 'ACME LTD PAYROLL', 'BGC', 1985.33],
    ['17 Nov 26', 'WAITROSE 0442', 'DEB', -56.21], ['19 Nov 26', 'TFL TRAVEL CHARGE', 'DEB', -12.80], ['20 Nov 26', 'SAVINGS TRANSFER', 'TFR', -250.00], ['22 Nov 26', 'BOOTS 1123', 'DEB', -9.99], ['24 Nov 26', 'VODAFONE LTD', 'DD', -27.00],
    ['26 Nov 26', 'SPOTIFY', 'DEB', -11.99], ['27 Nov 26', 'HMRC REFUND', 'BGC', 64.20], ['28 Nov 26', 'ARGOS LTD', 'DEB', -34.99], ['29 Nov 26', 'GREGGS 2211', 'DEB', -4.10], ['30 Nov 26', 'INTEREST (GROSS)', 'BGC', 0.12]];
  let bal = start; const rows = T.map(r => { bal = r2(bal + r[3]); return [r[0], r[1], r[2], r[3] > 0 ? f2(r[3]) : '', r[3] < 0 ? f2(r[3]) : '', f2(bal)]; });
  const C = [{ h: 'Date', w: 62 }, { h: 'Description', w: 230 }, { h: 'Type', w: 40 }, { h: 'Money In (£)', w: 80, a: 'r' }, { h: 'Money Out (£)', w: 80, a: 'r' }, { h: 'Balance (£)', w: 80, a: 'r' }];
  const mi = sum(T.map(r => r[3]).filter(x => x > 0)), mo = -sum(T.map(r => r[3]).filter(x => x < 0));
  const head = `<div class="small">Lloyds Bank plc &nbsp; Classic Account &nbsp; Sort code 30-94-55 Account number 12345678</div>`;
  const p1 = `<h1>Your Account</h1>${head}<div>01 November 2026 to 30 November 2026</div>` + table([{ h: '', w: 260 }, { h: '', w: 100, a: 'r' }], [['Balance on 01 November 2026', '£' + f2(start)], ['Money In', '£' + f2(mi)], ['Money Out', '£' + f2(mo)], ['Balance on 30 November 2026', '£' + f2(bal)]], { noHead: true }) +
    '<h2>Your Transactions</h2>' + table(C, rows.slice(0, 7)) + '<div class="small">Page 1 of 3</div>';
  const p2 = head + table(C, rows.slice(7, 14)) + '<div class="small">Page 2 of 3</div>';
  const p3 = head + table(C, rows.slice(14)) + '<div class="small">Transaction types: BGC Bank Giro Credit, CPT Cashpoint, DD Direct Debit, DEB Debit Card, FPI Faster Payment In, SO Standing Order, TFR Transfer. Page 3 of 3</div>';
  specs.push({ name: 'S12-uk-lloyds-3pg-type-col-in-before-out', kind: 'bank', html: doc([p1, p2, p3]), expect: T.map(r => ({ date: '2026-11-' + r[0].slice(0, 2), amount: r[3] })) });
}

// ---------------------------------------------------------------- S13 US (BofA-like): signed sections, sub-heading, checks table, daily ledger balances
{
  const open = 3412.08;
  const dep = [['11/03/26', 'ACME INC DES:PAYROLL ID:XXXXX4521 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2100.00], ['11/17/26', 'ACME INC DES:PAYROLL ID:XXXXX4521 INDN:DOE,JANE CO ID:XXXXX12345 PPD', 2100.00]];
  const wd = [['11/04/26', 'CHECKCARD 1103 STARBUCKS STORE 01234 CHICAGO IL', -5.75], ['11/06/26', 'CHECKCARD 1105 JEWEL OSCO 3412 CHICAGO IL', -88.32], ['11/10/26', 'COMED DES:UTIL PYMT ID:000012345 INDN:JANE DOE PPD', -96.60], ['11/20/26', 'Online Banking transfer to SAV 4410 Confirmation# 1234567', -1000.00], ['11/25/26', 'ZELLE TO SMITH JOHN ON 11/25 REF #PP0ABCD12', -125.00]];
  const chk = [['11/09/26', '2201', -300.00], ['11/23/26', '2202', -300.00]];
  const all = [...dep, ...wd].map(r => r[2]).concat(chk.map(c => c[2]));
  const close = r2(open + sum(all));
  const C = [{ h: 'Date', w: 60 }, { h: 'Description', w: 420 }, { h: 'Amount', w: 90, a: 'r' }];
  const p1 = `<h1>Your Adv Plus Banking</h1><div>for November 1, 2026 to November 30, 2026 &nbsp; Account number: 4351 2234 5512</div><h2>Account summary</h2>` +
    table([{ h: '', w: 320 }, { h: '', w: 100, a: 'r' }], [['Beginning balance on November 1, 2026', '$' + f2(open)], ['Deposits and other additions', f2(4200)], ['Withdrawals and other subtractions', '-' + f2(-sum(wd.map(r => r[2])))], ['Checks', '-600.00'], ['Service fees', '-0.00'], ['Ending balance on November 30, 2026', '$' + f2(close)]], { noHead: true }) +
    '<h2>Deposits and other additions</h2>' + table(C, [...dep.map(r => [r[0], r[1], f2(r[2])]), ['', '<b>Total deposits and other additions</b>', '<b>$4,200.00</b>']]) +
    '<h2>Withdrawals and other subtractions</h2><div>Card account # XXXX XXXX XXXX 4821</div>' + table(C, [...wd.slice(0, 2).map(r => [r[0], r[1], '-' + f2(r[2])])]) + '<div>Other subtractions</div>' + table(C, [...wd.slice(2).map(r => [r[0], r[1], '-' + f2(r[2])]), ['', '<b>Total withdrawals and other subtractions</b>', '<b>-$' + f2(-sum(wd.map(r => r[2]))) + '</b>']]) +
    '<h2>Checks</h2>' + table([{ h: 'Date', w: 60 }, { h: 'Check #', w: 80 }, { h: 'Amount', w: 90, a: 'r' }], [...chk.map(c => [c[0], c[1], '-' + f2(c[2])]), ['', '<b>Total checks</b>', '<b>-$600.00</b>']]) +
    '<h2>Service fees</h2><div>Your Adv Plus Banking monthly maintenance fee was waived this period.</div><div>Total service fees -$0.00</div>' +
    '<h2>Daily ledger balances</h2>' + table([{ h: 'Date', w: 60 }, { h: 'Balance ($)', w: 90, a: 'r' }, { h: 'Date', w: 60 }, { h: 'Balance($)', w: 90, a: 'r' }], [['11/03', f2(open + 2100), '11/10', '5,021.41'], ['11/04', '5,506.33', '11/17', '7,121.41']]);
  const iso = d => '20' + d.slice(6) + '-' + d.slice(0, 2) + '-' + d.slice(3, 5);
  specs.push({ name: 'S13-us-bofa-signed-sections-checks', kind: 'bank', html: doc([p1]), expect: [...dep, ...wd].map(r => ({ date: iso(r[0]), amount: r[2] })).concat(chk.map(c => ({ date: iso(c[0]), amount: c[2] }))) });
}

// ---------------------------------------------------------------- S14 Card starting in credit (Discover-like): previous balance negative
{
  const prev = -25.00;
  const pay = [['Nov 18', 'Nov 18', 'INTERNET PAYMENT - THANK YOU', 200.00]];
  const pur = [['Nov 01', 'Nov 02', 'KINDLE SVCS*2K8 888-802-3080 WA', 9.99], ['Nov 06', 'Nov 07', 'TRADER JOE S #552 BROOKLYN NY', 54.21], ['Nov 13', 'Nov 14', 'LYFT *RIDE TUE 8PM SAN FRANCISCO CA', 23.40], ['Nov 20', 'Nov 21', 'CVS/PHARMACY #01234 BROOKLYN NY', 17.85]];
  const nb = r2(prev - 200 + sum(pur.map(p => p[3])));
  const C = [{ h: 'Trans. Date', w: 65 }, { h: 'Post Date', w: 60 }, { h: 'Description', w: 340 }, { h: 'Amount', w: 90, a: 'r' }];
  const p = `<h1>Discover it&reg; Card</h1><div>Open to Close Date: 10/28/2026 - 11/27/2026 &nbsp; Account ending in 4821</div>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', '-$' + f2(prev)], ['Payments and Credits', '-$200.00'], ['Purchases', '+$' + f2(sum(pur.map(p => p[3])))], ['New Balance', (nb < 0 ? '-$' : '$') + f2(nb)], ['Minimum Payment Due', '$0.00'], ['Credit Line', '$8,000.00']], { noHead: true }) +
    '<h2>Transactions</h2>' + table(C, [['', '', '<b>PAYMENTS AND CREDITS</b>', ''], ...pay.map(r => [r[0], r[1], r[2], '-$' + f2(r[3])]), ['', '', '<b>PURCHASES</b>', ''], ...pur.map(r => [r[0], r[1], r[2], '$' + f2(r[3])])]);
  const d = s => '2026-11-' + s.slice(4);
  specs.push({ name: 'S14-card-discover-starts-in-credit', kind: 'card', html: doc([p]), expect: [...pay.map(r => ({ date: d(r[0]), amount: r[3] })), ...pur.map(r => ({ date: d(r[0]), amount: -r[3] }))] });
}

// ---------------------------------------------------------------- S15 Canada (TD-like): date column after the amounts (documented limit)
{
  const open = 1504.22;
  const rows = [['NOV03', 'PAYROLL DEP ACME', 0, 1820.00], ['NOV05', 'TFR-TO 4410221', 300.00, 0], ['NOV09', 'HYDRO ONE BPY', 112.45, 0], ['NOV14', 'TIM HORTONS #00', 3.85, 0], ['NOV22', 'E-TRANSFER CA***Y8N', 0, 60.00], ['NOV28', 'MONTHLY ACCOUNT FEE', 16.95, 0]];
  let bal = open; const out = rows.map(r => { bal = r2(bal - r[2] + r[3]); return [r[1], r[2] ? f2(r[2]) : '', r[3] ? f2(r[3]) : '', r[0], f2(bal)]; });
  const C = [{ h: 'DESCRIPTION', w: 250 }, { h: 'WITHDRAWALS', w: 90, a: 'r' }, { h: 'DEPOSITS', w: 90, a: 'r' }, { h: 'DATE', w: 60 }, { h: 'BALANCE', w: 90, a: 'r' }];
  const p = `<h1>TD Canada Trust</h1><div>STATEMENT PERIOD: OCT 31/26 - NOV 28/26 &nbsp; Account 1234-5678901</div><div>Statement From - OCT 31 2026 to NOV 28 2026</div>` + table(C, [['BALANCE FORWARD', '', '', 'OCT31', f2(open)], ...out]);
  specs.push({ name: 'S15-ca-td-date-after-amounts', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(3), amount: r[3] - r[2] })) });
}

// ---------------------------------------------------------------- S16 US regional bank: overdrawn, Reg DD fee box, pending section at the end
{
  const open = 210.15;
  const rows = [['11/02', 'POS DEBIT WALMART #1127', -142.30], ['11/03', 'ACH DEBIT GEICO AUTO', -188.60], ['11/03', 'OVERDRAFT ITEM FEE', -35.00], ['11/05', 'MOBILE DEPOSIT', 400.00], ['11/12', 'POS DEBIT DOLLAR GENERAL', -22.15], ['11/19', 'ACH CREDIT SSA TREAS 310', 1104.00], ['11/24', 'CHECK 1188', -650.00]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', bal < 0 ? '-' + f2(bal) : f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 290 }, { h: 'Withdrawals', w: 85, a: 'r' }, { h: 'Deposits', w: 85, a: 'r' }, { h: 'Balance', w: 85, a: 'r' }];
  const p = `<h1>First Prairie Bank</h1><div>Statement Period: 11/01/2026 through 11/30/2026 &nbsp; Basic Checking ****3309</div><div>Beginning Balance $${f2(open)} &nbsp; Ending Balance $${f2(bal)}</div><h2>Account Activity</h2>` + table(C, out) +
    '<h2>Overdraft and Returned Item Fees</h2>' + table([{ h: '', w: 260 }, { h: 'Total for this period', w: 120, a: 'r' }, { h: 'Total year-to-date', w: 120, a: 'r' }], [['Total Overdraft Fees', '$35.00', '$105.00'], ['Total Returned Item Fees', '$0.00', '$0.00']]) +
    '<h2>Pending Transactions</h2><div class="small">Pending transactions have not posted and are not included in your balance.</div>' + table([{ h: 'Date', w: 55 }, { h: 'Description', w: 290 }, { h: 'Amount', w: 85, a: 'r' }], [['11/30', 'POS DEBIT SHELL OIL', '-41.00'], ['11/30', 'POS DEBIT KROGER', '-63.18']]);
  specs.push({ name: 'S16-us-overdrawn-regdd-pending', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S17 US card (Chase-like): merchant header, YTD totals, interest table with APR
{
  const prev = 1200.00;
  const pay = [['11/12', 'Payment Thank You-Mobile', -1200.00]];
  const pur = [['10/30', 'AMAZON MKTPL*ZT4RK1 Amzn.com/bill WA', 45.67], ['11/02', 'UBER *EATS HELP.UBER.COM CA', 31.20], ['11/09', 'CHEVRON 0204312 DALLAS TX', 52.10], ['11/16', 'H-E-B #622 DALLAS TX', 118.04], ['11/24', 'AMAZON MKTPL*RE4QA0 Amzn.com/bill WA', -19.99]];
  const nb = r2(prev - 1200 + sum(pur.map(p => p[2])));
  const C = [{ h: 'Date of Transaction', w: 85 }, { h: 'Merchant Name or Transaction Description', w: 380 }, { h: '$ Amount', w: 80, a: 'r' }];
  const p = `<h1>Chase Freedom Unlimited</h1><div>Opening/Closing Date 10/29/26 - 11/28/26 &nbsp; Account Number: XXXX XXXX XXXX 4821</div><h2>ACCOUNT SUMMARY</h2>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', '$' + f2(prev)], ['Payment, Credits', '-$' + f2(1219.99)], ['Purchases', '+$' + f2(247.01)], ['Cash Advances', '$0.00'], ['Fees Charged', '$0.00'], ['Interest Charged', '$0.00'], ['New Balance', '$' + f2(nb)], ['Credit Access Line', '$9,000'], ['Available Credit', '$8,773.02']], { noHead: true }) +
    '<div>Payment Due Date: 12/25/26 &nbsp; Minimum Payment Due: $40.00</div><h2>ACCOUNT ACTIVITY</h2>' +
    table(C, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(r => [r[0], r[1], f2(r[2]).replace(/^/, '-')]), ['', '<b>PURCHASE</b>', ''], ...pur.map(r => [r[0], r[1], (r[2] < 0 ? '-' : '') + f2(r[2])])]) +
    '<h2>2026 Totals Year-to-Date</h2><div>Total fees charged in 2026 $0.00</div><div>Total interest charged in 2026 $0.00</div><div>Year-to-date totals do not reflect any fee or interest refunds you may have received.</div>' +
    '<h2>INTEREST CHARGES</h2>' + table([{ h: 'Balance Type', w: 160 }, { h: 'Annual Percentage Rate (APR)', w: 140, a: 'r' }, { h: 'Balance Subject To Interest Rate', w: 150, a: 'r' }, { h: 'Interest Charges', w: 90, a: 'r' }], [['PURCHASES', '', '', ''], ['Purchases', '20.49%(v)(d)', '- 0 -', '- 0 -'], ['CASH ADVANCES', '', '', ''], ['Cash Advances', '29.99%(v)(d)', '- 0 -', '- 0 -']]);
  const yr = d => (d.startsWith('10') ? '2026-' : '2026-') + d.replace('/', '-');
  specs.push({ name: 'S17-us-chase-card-ytd-apr', kind: 'card', html: doc([p]), expect: [...pay.map(r => ({ date: yr(r[0]), amount: -r[2] })), ...pur.map(r => ({ date: yr(r[0]), amount: -r[2] }))] });
}

// ---------------------------------------------------------------- S18 India (ICICI-like): headers with "(INR )", S No. column
{
  const open = 45200.00;
  const rows = [['02/11/2026', 'UPI/632145879012/Grocery/swiggy@axis', -742.00], ['04/11/2026', 'NEFT-AXOIC12345-ACME TECH SALARY', 92000.00], ['09/11/2026', 'BIL/ONL/000123/ELECTRICITY/MSEDCL', -2310.00], ['15/11/2026', 'ATM/CASH WDL/MUMBAI ANDHERI', -5000.00], ['22/11/2026', 'UPI/632199887766/Rent/ramesh@okhdfc', -25000.00]];
  let bal = open; const out = rows.map((r, i) => { bal = r2(bal + r[2]); return [String(i + 1), r[0], r[0], '', r[1], r[2] < 0 ? lakh(r[2]) : '0.00', r[2] > 0 ? lakh(r[2]) : '0.00', lakh(bal)]; });
  const C = [{ h: 'S No.', w: 30 }, { h: 'Value Date', w: 62 }, { h: 'Transaction Date', w: 62 }, { h: 'Cheque Number', w: 50 }, { h: 'Transaction Remarks', w: 200 }, { h: 'Withdrawal Amount (INR )', w: 70, a: 'r' }, { h: 'Deposit Amount (INR )', w: 70, a: 'r' }, { h: 'Balance (INR )', w: 75, a: 'r' }];
  const p = `<h1>ICICI Bank</h1><div>Statement of Transactions in Savings Account Number: 000401234567 for the period November 01, 2026 - November 30, 2026</div><div>Opening Balance INR ${lakh(open)} &nbsp; Closing Balance INR ${lakh(bal)}</div>` + table(C, out);
  const iso = d => d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2);
  specs.push({ name: 'S18-in-icici-inr-headers', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: iso(r[0]), amount: r[2] })) });
}

// ---------------------------------------------------------------- S19 US bank: "Ledger Balance" column header, debit/credit columns
{
  const open = 980.00;
  const rows = [['11/02/2026', 'DEBIT CARD PURCHASE PUBLIX #1123', -61.20], ['11/04/2026', 'PAYROLL DIRECT DEPOSIT', 1250.00], ['11/09/2026', 'ONLINE BILL PAY FPL', -140.33], ['11/16/2026', 'DEBIT CARD PURCHASE TARGET', -38.12], ['11/23/2026', 'TRANSFER FROM SAVINGS', 200.00]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', f2(bal)]; });
  const C = [{ h: 'Date', w: 70 }, { h: 'Description', w: 270 }, { h: 'Debits', w: 85, a: 'r' }, { h: 'Credits', w: 85, a: 'r' }, { h: 'Ledger Balance', w: 90, a: 'r' }];
  const p = `<h1>Sunshine State Bank</h1><div>Statement Period 11/01/2026 to 11/30/2026 &nbsp; Personal Checking 4410</div><div>Beginning Balance $${f2(open)} &nbsp; Ending Balance $${f2(bal)}</div>` + table(C, out);
  specs.push({ name: 'S19-us-ledger-balance-header', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: r[0].slice(6) + '-' + r[0].slice(0, 2) + '-' + r[0].slice(3, 5), amount: r[2] })) });
}

// ---------------------------------------------------------------- S20 US bank, wrapped 3-line descriptions with amount-like text, one Amount column with (parens)
{
  const open = 5000.00;
  const rows = [['10/03', 'WIRE TRANSFER OUT<br>BNF: GLOBAL SUPPLIES LTD REF 88.40 INV 2231<br>FEE INCLUDED USD 25.00', -2525.00], ['10/08', 'DEPOSIT', 3200.00], ['10/15', 'ATM WITHDRAWAL<br>INCL ATM FEE 3.00', -203.00], ['10/21', 'CHECK 3301', -410.75], ['10/30', 'INTEREST PAYMENT', 1.12]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? '(' + f2(r[2]) + ')' : f2(r[2]), f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 330 }, { h: 'Amount', w: 90, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p = `<h1>Harbor Business Bank</h1><div>Business Checking ...7781 &nbsp; Statement period October 1, 2026 - October 31, 2026</div><div>Previous statement balance $${f2(open)}</div><div>Closing balance $${f2(bal)}</div>` + table(C, out);
  specs.push({ name: 'S20-us-business-wrapped-amountlike-parens', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S21 US card (Chase-like) with per-card "TRANSACTIONS THIS CYCLE" subtotal lines
{
  const prev = 980.45;
  const pay = [['11/14', 'AUTOMATIC PAYMENT - THANK YOU', -980.45]];
  const a = [['11/01', 'NEW BALANCE #0412 BOSTON MA', 119.99], ['11/06', 'STOP &amp; SHOP 0441 BOSTON MA', 72.31], ['11/20', 'MBTA-FARE 617-222-3200 MA', 22.50]];
  const b = [['11/09', 'AIRBNB * HMXQ2 SAN FRANCISCO CA', 312.80], ['11/22', 'AMAZON MKTPL*9P2 Amzn.com/bill WA', 27.14]];
  const nb = r2(prev - 980.45 + sum([...a, ...b].map(x => x[2])));
  const C = [{ h: 'Date of Transaction', w: 85 }, { h: 'Merchant Name or Transaction Description', w: 380 }, { h: '$ Amount', w: 80, a: 'r' }];
  const p = `<h1>Chase Sapphire Preferred</h1><div>Opening/Closing Date 10/27/26 - 11/26/26</div>` + table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', '$' + f2(prev)], ['Payment, Credits', '-$' + f2(980.45)], ['Purchases', '+$' + f2(sum([...a, ...b].map(x => x[2])))], ['New Balance', '$' + f2(nb)], ['Minimum Payment Due', '$40.00'], ['Payment Due Date', '12/23/26']], { noHead: true }) +
    '<h2>ACCOUNT ACTIVITY</h2>' + table(C, [['', '<b>PAYMENTS AND OTHER CREDITS</b>', ''], ...pay.map(r => [r[0], r[1], '-' + f2(r[2])]), ['', '<b>PURCHASE</b>', ''], ['', '<b>JANE DOE</b>', ''], ...a.map(r => [r[0], r[1], f2(r[2])]), ['', 'JANE DOE TRANSACTIONS THIS CYCLE (CARD 4821) $' + f2(sum(a.map(x => x[2]))), ''],
      ['', '<b>JOHN DOE</b>', ''], ...b.map(r => [r[0], r[1], f2(r[2])]), ['', 'JOHN DOE TRANSACTIONS THIS CYCLE (CARD 7730) $' + f2(sum(b.map(x => x[2]))), '']]) +
    '<div>INCLUDING PAYMENTS RECEIVED</div>';
  specs.push({ name: 'S21-us-chase-card-two-cardholders-cycle-subtotals', kind: 'card', html: doc([p]), expect: [...pay, ...a, ...b].map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: -r[2] })) });
}

// ---------------------------------------------------------------- S22 US Bank card: Ref # column, credits marked CR, "TOTAL THIS PERIOD" lines
{
  const prev = 455.10;
  const cr = [['11/05', '11/05', '7412', 'PAYMENT THANK YOU', 455.10], ['11/18', '11/19', '2290', 'BEST BUY 00012 RETURN', 64.99]];
  const ch = [['11/02', '11/03', '8823', 'CUB FOODS #1234 MINNEAPOLIS MN', 88.15], ['11/10', '11/11', '1190', 'XCEL ENERGY-NSP 800-895-4999 MN', 104.70], ['11/16', '11/17', '6641', 'BEST BUY 00012 RICHFIELD MN', 64.99]];
  const nb = r2(prev - sum(cr.map(x => x[4])) + sum(ch.map(x => x[4])));
  const C = [{ h: 'Trans Date', w: 55 }, { h: 'Post Date', w: 55 }, { h: 'Ref #', w: 45 }, { h: 'Transaction Description', w: 300 }, { h: 'Amount', w: 90, a: 'r' }];
  const p = `<h1>U.S. Bank Visa&reg; Platinum Card</h1><div>Open Date: 10/24/2026 Closing Date: 11/23/2026</div>` + table([{ h: '', w: 220 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', '$' + f2(prev)], ['Payments', '- $455.10'], ['Other Credits', '- $64.99'], ['Purchases and Other Debits', '+ $' + f2(sum(ch.map(x => x[4])))], ['New Balance', '= $' + f2(nb)], ['Minimum Payment Due', '$25.00'], ['Payment Due Date', '12/20/2026']], { noHead: true }) +
    '<h2>Transactions</h2><div><b>Payments and Other Credits</b></div>' + table(C, [...cr.map(r => [r[0], r[1], r[2], r[3], '$' + f2(r[4]) + 'CR']), ['', '', '', '<b>TOTAL THIS PERIOD</b>', '<b>$' + f2(sum(cr.map(x => x[4]))) + 'CR</b>']]) +
    '<div><b>Purchases and Other Debits</b></div>' + table(C, [...ch.map(r => [r[0], r[1], r[2], r[3], '$' + f2(r[4])]), ['', '', '', '<b>TOTAL THIS PERIOD</b>', '<b>$' + f2(sum(ch.map(x => x[4]))) + '</b>']]);
  specs.push({ name: 'S22-us-bank-card-ref-cr-totals', kind: 'card', html: doc([p]), expect: [...cr.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[4] })), ...ch.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: -r[4] }))] });
}

// ---------------------------------------------------------------- S23 Wells Fargo-like: two-line headers, check number column, ending daily balance
{
  const open = 1876.42;
  const rows = [['11/3', '', 'Edeposit in Branch/Store 11/03/26 10:14:22 Am 4400 Main St', 500.00], ['11/3', '', 'Purchase authorized on 11/01 Safeway #1611 Oakland CA S386305 Card 4821', -54.28], ['11/6', '1503', 'Check', -210.00],
    ['11/12', '', 'PG&amp;E Web Online Nov 26 1234567890 Jane Doe', -122.18], ['11/12', '', 'Zelle From Patel R on 11/12 Ref # Bacabc123', 75.00], ['11/20', '', 'Acme Corp Payroll 112026 000123 Jane Doe', 1630.50], ['11/27', '', 'Monthly Service Fee', -10.00]];
  let bal = open; const out = rows.map((r, i) => { bal = r2(bal + r[3]); const last = !rows[i + 1] || rows[i + 1][0] !== r[0]; return [r[0], r[1], r[2], r[3] > 0 ? f2(r[3]) : '', r[3] < 0 ? f2(r[3]) : '', last ? f2(bal) : '']; });
  const C = [{ h: 'Date', w: 40 }, { h: 'Check<br>Number', w: 50 }, { h: 'Description', w: 290 }, { h: 'Deposits/<br>Credits', w: 70, a: 'r' }, { h: 'Withdrawals/<br>Debits', w: 75, a: 'r' }, { h: 'Ending daily<br>balance', w: 75, a: 'r' }];
  const p = `<h1>Everyday Checking</h1><div>November 30, 2026 &nbsp; Page 1 of 2</div><h2>Activity summary</h2>` + table([{ h: '', w: 260 }, { h: '', w: 100, a: 'r' }], [['Beginning balance on 11/1', '$' + f2(open)], ['Deposits/Additions', f2(2205.50)], ['Withdrawals/Subtractions', '- ' + f2(396.46)], ['Ending balance on 11/30', '$' + f2(bal)]], { noHead: true }) +
    '<h2>Transaction history</h2>' + table(C, [...out, ['', '', '<b>Ending balance on 11/30</b>', '', '', '<b>' + f2(bal) + '</b>'], ['', '', '<b>Totals</b>', '<b>$2,205.50</b>', '<b>$396.46</b>', '']]) +
    '<div class="small">The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>';
  specs.push({ name: 'S23-us-wells-two-line-headers-daily', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(3).padStart(2, '0'), amount: r[3] })) });
}

// ---------------------------------------------------------------- S24 India (Axis-like): extra "Init. Br" column, balances with Cr suffix
{
  const open = 23410.75;
  const rows = [['01-11-2026', '', 'UPI/P2M/632100112233/AMAZON PAY/Payment', -1299.00, '4512'], ['03-11-2026', '', 'NEFT/AXISP00123456/INFOSYS LTD/SALARY', 68500.00, '0123'], ['06-11-2026', '000045', 'CLG/RAJESH KUMAR/HDFC BANK', -15000.00, '4512'],
    ['10-11-2026', '', 'ECS/TATA AIA LIFE/PREMIUM', -4200.00, '0000'], ['19-11-2026', '', 'ATM-CASH-AXIS/BANDRA WEST', -2000.00, '0398'], ['30-11-2026', '', 'Int.Pd:01-08-2026 to 31-10-2026', 188.00, '0123']];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[3]); return [r[0], r[1], r[2], r[3] < 0 ? lakh(r[3]) : '', r[3] > 0 ? lakh(r[3]) : '', lakh(bal) + 'Cr', r[4]]; });
  const C = [{ h: 'Tran Date', w: 62 }, { h: 'Chq No', w: 45 }, { h: 'Particulars', w: 230 }, { h: 'Debit', w: 70, a: 'r' }, { h: 'Credit', w: 70, a: 'r' }, { h: 'Balance', w: 80, a: 'r' }, { h: 'Init. Br', w: 40 }];
  const p = `<h1>AXIS BANK</h1><div>Statement of Account No :917010012345678 for the period (From : 01-11-2026 To : 30-11-2026)</div><div>IFSC Code : UTIB0000123</div>` +
    table(C, [['', '', 'OPENING BALANCE', '', '', lakh(open) + 'Cr', ''], ...out, ['', '', 'TRANSACTION TOTAL', lakh(-sum(rows.map(r => r[3]).filter(x => x < 0))), lakh(sum(rows.map(r => r[3]).filter(x => x > 0))), '', ''], ['', '', 'CLOSING BALANCE', '', '', lakh(bal) + 'Cr', '']]);
  const iso = d => d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2);
  specs.push({ name: 'S24-in-axis-init-br-cr-suffix', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: iso(r[0]), amount: r[3] })) });
}

// ---------------------------------------------------------------- S25 Canada personal line of credit (Scotia-like): balance owing rises with withdrawals
{
  const open = 8200.00;
  const rows = [['Nov 4', 'CHEQUE 012', -1500.00], ['Nov 10', 'TRANSFER FROM CHEQUING PAYMENT', 400.00], ['Nov 18', 'CASH WITHDRAWAL BRANCH', -600.00], ['Nov 30', 'INTEREST', -61.37]];
  let bal = open; const out = rows.map(r => { bal = r2(bal - r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Transactions', w: 290 }, { h: 'Amounts withdrawn ($)', w: 100, a: 'r' }, { h: 'Amounts deposited ($)', w: 100, a: 'r' }, { h: 'Balance ($)', w: 85, a: 'r' }];
  const p = `<h1>Scotiabank</h1><div>ScotiaLine&reg; Personal Line of Credit &nbsp; Statement period Nov 1, 2026 - Nov 30, 2026</div><div>Authorized credit limit $25,000.00</div>` + table(C, [['Nov 1', 'Opening Balance', '', '', f2(open)], ...out, ['Nov 30', 'Closing Balance', '', '', f2(bal)]]);
  specs.push({ name: 'S25-ca-scotialine-loc-balance-owing', kind: 'loan', html: doc([p]), expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(4).padStart(2, '0'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S26 Credit union share draft + a Visa summary block on the same statement (no bank words)
{
  const prev = 1320.55;
  const dep = [['11/04', 'ACH CREDIT OHIO STATE UNIV PAYROLL', 1410.22], ['11/18', 'ZELLE FROM KAREN MILLER', 60.00]];
  const wd = [['11/05', 'SHARE DRAFT #1188', 300.00], ['11/09', 'POS DEBIT KROGER #521', 87.40], ['11/23', 'ACH DEBIT VERIZON WIRELESS', 75.10]];
  const nb = r2(prev + sum(dep.map(x => x[2])) - sum(wd.map(x => x[2])));
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 360 }, { h: 'Amount', w: 90, a: 'r' }];
  const p = `<h1>Hometown Members Credit Union</h1><div>Statement Period: 11/01/26 - 11/30/26 &nbsp; Member #44102</div><h2>SHARE DRAFT 0010</h2>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', f2(prev)], ['New Balance', f2(nb)]], { noHead: true }) +
    '<h3>Deposits</h3>' + table(C, dep.map(r => [r[0], r[1], f2(r[2])])) + '<h3>Withdrawals</h3>' + table(C, wd.map(r => [r[0], r[1], f2(r[2])])) +
    '<h2>VISA PLATINUM 0080</h2>' + table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Credit Limit', '5,000.00'], ['Available Credit', '4,612.80'], ['Payment Due Date', '12/20/26'], ['Minimum Payment Due', '25.00']], { noHead: true }) +
    '<div class="small">Your Visa transactions are shown on a separate statement.</div>';
  specs.push({ name: 'S26-cu-share-draft-with-visa-summary', kind: 'bank', html: doc([p]), expect: [...dep.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })), ...wd.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: -r[2] }))] });
}

// ---------------------------------------------------------------- S27 AU (NAB-like): Particulars, "Cr"/"Dr" balance suffix, brought forward, 2 pages
{
  const open = 640.00;
  const rows = [['3 Oct 2026', 'EFTPOS BUNNINGS 742 MELBOURNE', -129.95], ['5 Oct 2026', 'SALARY DEPOSIT ACME PTY LTD', 2810.40], ['8 Oct 2026', 'BPAY AGL ENERGY 1234567', -233.10], ['12 Oct 2026', 'INTERNET TRANSFER TO RENTER', -1650.00],
    ['15 Oct 2026', 'EFTPOS ALDI 41 MELBOURNE', -61.82], ['20 Oct 2026', 'ATM WITHDRAWAL NAB SWANSTON ST', -200.00], ['26 Oct 2026', 'OSKO PAYMENT FROM J NGUYEN', 45.00], ['30 Oct 2026', 'ACCOUNT KEEPING FEE', -5.00]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? f2(r[2]) : '', r[2] > 0 ? f2(r[2]) : '', f2(bal) + (bal < 0 ? ' Dr' : ' Cr')]; });
  const C = [{ h: 'Date', w: 70 }, { h: 'Particulars', w: 280 }, { h: 'Debits', w: 80, a: 'r' }, { h: 'Credits', w: 80, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p1 = `<h1>NAB Classic Banking</h1><div>BSB number 083-004 &nbsp; Account number 12-345-6789</div><div>Statement starts 1 October 2026 &nbsp; Statement ends 31 October 2026</div><div>Opening balance $${f2(open)} Cr &nbsp; Total credits $${f2(2855.40)} &nbsp; Total debits $${f2(2279.87)} &nbsp; Closing balance $${f2(bal)} Cr</div>` +
    table(C, [['1 Oct 2026', 'Brought forward', '', '', f2(open) + ' Cr'], ...out.slice(0, 4), ['', 'Carried forward', '', '', out[3][4]]]);
  const p2 = table(C, [['', 'Brought forward', '', '', out[3][4]], ...out.slice(4)]);
  specs.push({ name: 'S27-au-nab-cr-suffix-bf-cf', kind: 'bank', html: doc([p1, p2]), expect: rows.map(r => ({ date: '2026-10-' + r[0].split(' ')[0].padStart(2, '0'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S28 UK NatWest-like: Type column, "Paid In" before "Withdrawn", balance with OD
{
  const open = 120.50;
  const rows = [['02 NOV 2026', 'D/D', 'OCTOPUS ENERGY', -96.00], ['04 NOV 2026', 'POS', '4821 02NOV26 C , TESCO STORES 6011 , LONDON GB', -48.37], ['07 NOV 2026', 'BAC', 'NORTHWIND LTD , SALARY', 1720.00], ['11 NOV 2026', 'CHQ', '100234', -400.00], ['21 NOV 2026', 'OTR', 'CALL REF.NO. 1234 , J DOE , FP 21/11/26 1022', -1400.00], ['28 NOV 2026', 'POS', '4821 26NOV26 , UBER *TRIP , LONDON GB', -14.20]];
  let bal = open; const out = rows.map(r => { bal = r2(bal + r[3]); return [r[0], r[1], r[2], r[3] > 0 ? f2(r[3]) : '', r[3] < 0 ? f2(r[3]) : '', f2(bal) + (bal < 0 ? 'OD' : '')]; });
  const C = [{ h: 'Date', w: 70 }, { h: 'Type', w: 35 }, { h: 'Description', w: 250 }, { h: 'Paid In(£)', w: 75, a: 'r' }, { h: 'Withdrawn(£)', w: 80, a: 'r' }, { h: 'Balance(£)', w: 80, a: 'r' }];
  const p = `<h1>NatWest</h1><div>Select Account &nbsp; Sort Code 60-01-73 Account Number 11223344</div><div>Period Covered 01 NOV 2026 to 30 NOV 2026</div><div>Previous Balance £${f2(open)} &nbsp; Paid In £${f2(1720)} &nbsp; Withdrawn £${f2(1958.57)} &nbsp; New Balance £${f2(bal)}${bal < 0 ? 'OD' : ''}</div>` +
    table(C, [['01 NOV 2026', '', 'BROUGHT FORWARD', '', '', f2(open)], ...out]);
  specs.push({ name: 'S28-uk-natwest-type-od-balance', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-11-' + r[0].slice(0, 2), amount: r[3] })) });
}

// ---------------------------------------------------------------- S29 Credit union share draft with running balance + auto loan summary (no "checking"/"savings" words)
{
  const prev = 912.30;
  const rows = [['11/02', 'ACH CREDIT FRANKLIN COUNTY PR', 1288.40], ['11/04', 'SHARE DRAFT #3021', -250.00], ['11/08', 'POS DEBIT MEIJER #233 COLUMBUS', -96.14], ['11/12', 'LOAN PAYMENT TRANSFER TO 0140', -412.00],
    ['11/16', 'ZELLE FROM MARCUS BELL', 40.00], ['11/24', 'ACH DEBIT COLUMBIA GAS OH', -71.65]];
  let bal = prev; const out = rows.map(r => { bal = r2(bal + r[2]); return [r[0], r[1], r[2] < 0 ? '-' + f2(r[2]) : f2(r[2]), f2(bal)]; });
  const C = [{ h: 'Date', w: 55 }, { h: 'Transaction Description', w: 330 }, { h: 'Amount', w: 90, a: 'r' }, { h: 'Balance', w: 90, a: 'r' }];
  const p = `<h1>Scioto Valley Federal Credit Union</h1><div>Statement Period 11/01/2026 - 11/30/2026 &nbsp; Member Number 0078812</div><h2>SHARE DRAFT 0010</h2>` +
    table(C, [['11/01', 'PREVIOUS BALANCE', '', f2(prev)], ...out, ['11/30', 'NEW BALANCE', '', f2(bal)]]) +
    '<h2>AUTO LOAN 0140</h2>' + table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Principal Balance', '14,260.33'], ['Payment Due Date', '12/12/2026'], ['Payment Amount', '412.00'], ['Interest Rate', '6.240%']], { noHead: true }) +
    '<div class="small">Federally insured by NCUA</div>';
  specs.push({ name: 'S29-cu-share-draft-running-bal-with-loan-summary', kind: 'bank', html: doc([p]), expect: rows.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })) });
}

// ---------------------------------------------------------------- S30 Credit union share draft (sections) + Visa summary, deposits without "deposit/payroll" words
{
  const prev = 1320.55;
  const dep = [['11/04', 'ACH CREDIT OHIO STATE UNIV', 1410.22], ['11/18', 'ZELLE FROM KAREN MILLER', 60.00]];
  const wd = [['11/05', 'SHARE DRAFT #1188', 300.00], ['11/09', 'POS DEBIT KROGER #521', 87.40], ['11/23', 'ACH DEBIT VERIZON WIRELESS', 75.10]];
  const nb = r2(prev + sum(dep.map(x => x[2])) - sum(wd.map(x => x[2])));
  const C = [{ h: 'Date', w: 55 }, { h: 'Description', w: 360 }, { h: 'Amount', w: 90, a: 'r' }];
  const p = `<h1>Hometown Members Credit Union</h1><div>Statement Period: 11/01/26 - 11/30/26 &nbsp; Member #44102</div><h2>SHARE DRAFT 0010</h2>` +
    table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Previous Balance', f2(prev)], ['New Balance', f2(nb)]], { noHead: true }) +
    '<h3>Deposits</h3>' + table(C, dep.map(r => [r[0], r[1], f2(r[2])])) + '<h3>Withdrawals</h3>' + table(C, wd.map(r => [r[0], r[1], f2(r[2])])) +
    '<h2>VISA PLATINUM 0080</h2>' + table([{ h: '', w: 200 }, { h: '', w: 100, a: 'r' }], [['Credit Limit', '5,000.00'], ['Available Credit', '4,612.80'], ['Payment Due Date', '12/20/26'], ['Minimum Payment Due', '25.00']], { noHead: true }) +
    '<div class="small">Your Visa transactions are shown on a separate statement.</div>';
  specs.push({ name: 'S30-cu-share-draft-visa-summary-no-deposit-words', kind: 'bank', html: doc([p]), expect: [...dep.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: r[2] })), ...wd.map(r => ({ date: '2026-' + r[0].replace('/', '-'), amount: -r[2] }))] });
}
