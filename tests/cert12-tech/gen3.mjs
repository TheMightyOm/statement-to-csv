// cert12 extra probe: personal line of credit (balance owed rises with withdrawals) - same sign trap as p21.
import { page, tr, th, N, build, money as M, r2 } from './lib.mjs';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dmon = d => { const [y, m, dd] = d.split('-'); return `${MON[+m - 1]} ${+dd}`; };
const prev = 4200.00;
const tx = [{ date: '2026-11-04', desc: 'TRANSFER TO CHEQUING 1234', amt: -1500.00 }, { date: '2026-11-15', desc: 'PAYMENT FROM CHEQUING 1234', amt: 800.00 }, { date: '2026-11-30', desc: 'INTEREST', amt: -31.27 }];
let b = prev; const rows = tx.map(t => { b = r2(b - t.amt); return { ...t, bal: b }; });
const html = page(`<h1>Maple-ish Bank</h1><div>Personal Line of Credit statement</div><div>Statement period November 1, 2026 to November 30, 2026</div>
<table class="sum" style="width:55%">${tr(['Previous balance', N('$' + M(prev))])}${tr(['New balance', N('$' + M(b))])}${tr(['Authorized limit', N('$15,000.00')])}</table>
<table>${th(['Date', 'Description', N('Withdrawals ($)'), N('Deposits ($)'), N('Balance ($)')])}${tr(['Nov 1', 'Previous balance', '', '', N(M(prev))])}${rows.map(t => tr([dmon(t.date), t.desc, N(t.amt < 0 ? M(t.amt) : ''), N(t.amt > 0 ? M(t.amt) : ''), N(M(t.bal))])).join('')}</table>`);
build('p24_ca_line_of_credit', html, { kind: 'bank', txns: tx.map(t => ({ date: t.date, amt: t.amt })) });
