// cert12 extra probes: card with debit/credit/balance columns (fuzz finding), TD-style date-after-amounts, savings+checking combined.
import { page, tr, th, N, build, money as M, r2 } from './lib.mjs';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dmon = d => { const [y, m, dd] = d.split('-'); return `${dd} ${MON[+m - 1]}`; };
const sum = a => r2(a.reduce((s, x) => s + x.amt, 0));
// P21: credit card statement with Debit / Credit / Balance columns (balance = amount owed)
{
  const prev = 1204.10;
  const tx = [
    { date: '2026-11-03', desc: 'TESCO STORES 2231 DUBLIN', amt: -64.30 },
    { date: '2026-11-06', desc: 'PAYMENT RECEIVED - THANK YOU', amt: 1204.10 },
    { date: '2026-11-11', desc: 'RYANAIR DAC SWORDS', amt: -189.99 },
    { date: '2026-11-19', desc: 'CIRCLE K BALLSBRIDGE', amt: -55.00 },
    { date: '2026-11-25', desc: 'ARGOS RETAIL REFUND', amt: 24.99 },
  ];
  let b = prev; const rows = tx.map(t => { b = r2(b - t.amt); return { ...t, bal: b }; }); const nb = b;
  const html = page(`<h1>Irish-ish Bank Visa Credit Card</h1><div>Statement date 28 Nov 2026 &nbsp; Statement period 29 Oct 2026 to 28 Nov 2026</div>
<table class="sum" style="width:55%">${tr(['Previous balance', N('€' + M(prev))])}${tr(['New balance', N('€' + M(nb))])}${tr(['Minimum payment due', N('€25.00')])}${tr(['Credit limit', N('€6,000.00')])}${tr(['Payment due date', N('22 Dec 2026')])}</table>
<table>${th(['Date', 'Details', N('Debit €'), N('Credit €'), N('Balance €')])}${tr(['29 Oct', 'Balance from last statement', '', '', N(M(prev))])}${rows.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(M(t.bal))])).join('')}</table>`);
  build('p21_ie_card_debit_credit_balance', html, { kind: 'card', txns: tx.map(t => ({ date: t.date, amt: t.amt })) });
}
// P22: TD-style chequing: DESCRIPTION | WITHDRAWALS | DEPOSITS | DATE | BALANCE (documented limit: should be flagged)
{
  const open = 900.00;
  const tx = [
    { date: '2026-11-02', desc: 'TFR-TO C/C', amt: -250.00 }, { date: '2026-11-05', desc: 'PAYROLL DEP ACME', amt: 1820.45 },
    { date: '2026-11-09', desc: 'BELL CANADA BPY', amt: -95.20 }, { date: '2026-11-16', desc: 'SEND E-TFR ***xyz', amt: -60.00 }, { date: '2026-11-30', desc: 'MONTHLY ACCOUNT FEE', amt: -16.95 },
  ];
  let b = open; const rows = tx.map(t => { b = r2(b + t.amt); return { ...t, bal: b }; });
  const md = d => { const [y, m, dd] = d.split('-'); return `${MON[+m - 1].toUpperCase()}${dd}`; };
  const html = page(`<h1>TD-ish Canada Trust</h1><div>STATEMENT PERIOD: OCT 31/26 - NOV 30/26</div>
<table>${th(['DESCRIPTION', N('WITHDRAWALS'), N('DEPOSITS'), 'DATE', N('BALANCE')])}${tr(['BALANCE FORWARD', '', '', 'OCT31', N(M(open))])}${rows.map(t => tr([t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), md(t.date), N(M(t.bal))])).join('')}</table>`);
  build('p22_ca_td_date_after_amounts', html, { kind: 'bank', txns: tx.map(t => ({ date: t.date, amt: t.amt })) });
}
// P23: US combined checking + savings statement (documented: Check needed)
{
  const co = 1500, so = 8000;
  const ck = [{ date: '2026-11-04', desc: 'POS KROGER', amt: -80.12 }, { date: '2026-11-15', desc: 'DIRECT DEP ACME', amt: 1400.00 }, { date: '2026-11-20', desc: 'TRANSFER TO SAVINGS', amt: -300.00 }];
  const sv = [{ date: '2026-11-20', desc: 'TRANSFER FROM CHECKING', amt: 300.00 }, { date: '2026-11-30', desc: 'INTEREST PAID', amt: 2.15 }];
  const tbl = (o, list) => { let b = o; return `<table>${th(['Date', 'Description', N('Withdrawals'), N('Deposits'), N('Balance')])}${tr(['', 'Beginning Balance', '', '', N(M(o))])}${list.map(t => { b = r2(b + t.amt); return tr([t.date.slice(5).replace('-', '/'), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(M(b))]); }).join('')}${tr(['', 'Ending Balance', '', '', N(M(b))])}</table>`; };
  const html = page(`<h1>Combined-ish Bank</h1><div>Statement Period 11/01/2026 - 11/30/2026</div><h2>Premier Checking ...1111</h2>${tbl(co, ck)}<h2>Premier Savings ...2222</h2>${tbl(so, sv)}`);
  build('p23_us_combined_chk_sav', html, { kind: 'bank', txns: [...ck, ...sv].map(t => ({ date: t.date, amt: t.amt })) });
}
console.log('built extra');
