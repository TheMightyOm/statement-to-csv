// Random loan, mortgage and finance-agreement statements printed the lender's way: charges as a plus, payments as a minus.
// Exported as printed they are reversed for the account holder, so none may be plain green. usage: loan.mjs [seed] [count] [examples]
import { page, R } from './st.mjs'; import { parseStatement, judge } from './lib.mjs';
let s = +process.argv[2] || 1; const N = +process.argv[3] || 20000;
const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], L = (x, t) => [x, t], m = v => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','), amt = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
const TITLE = ['Statement', 'Account Statement', 'Annual Statement', 'Finance Agreement Statement', 'Hire Purchase Statement', 'Your agreement', 'Personal Loan Statement', 'Credit Agreement', 'Pay Later Account', 'Dental Plan Account', 'Retail Instalment Contract', 'Mortgage Statement', 'Business Growth Facility', 'Student Finance Account', 'Equipment Lease', 'Northgate Motor Finance', 'Car Payment Plan', 'Customer Account Activity'];
const METHOD = ['Direct Debit', 'DD', 'Standing order', 'Debit card payment', 'Card payment', 'Bank transfer', 'Faster payment', 'Payment', 'Payment received', 'Payment by Direct Debit', 'Online payment', 'ACH payment', 'Autopay', 'Repayment', 'Instalment', 'Monthly payment', 'BPAY payment', 'Payment - ACH withdrawal', 'ACH withdrawal payment', 'Cheque payment', 'Payment - thank you', 'EMI'];
const PAYEE = ['', '', '', 'Barclays Bank PLC', 'Visa 4417', 'NatWest', 'J Smith', 'MR A PATEL', 'Chase checking 8841', 'from current account 2210', 'ref 88120', 'No. 14 of 60', 'Mastercard ending 0091', 'Santander UK', 'Commonwealth Bank', 'thank you'];
const COST = ['Interest', 'Interest charged', 'Monthly interest', 'INTEREST', 'Interest for the month', 'Finance charge', 'Interest accrued', 'Interest charge', 'Daily interest', 'Interest at 9.9%'], EXTRA = ['Late payment fee', 'Valuation', 'Arrears letter', 'Attorney costs', 'Service plan', 'Payment protection', 'Collateral Protection Insurance', 'Concrete mix 80 lb x 12', 'Decking boards', 'Solicitor costs', 'Survey', 'Legal costs recovered', 'Arrangement fee', 'Statement fee', 'Goods - gas boiler', 'Drawdown', 'Insurance premium', 'Delivery charge', 'Admin fee', 'Treatment - crown'];
const GOODS = ['Oak sofa', 'Corner sofa 3 seat', 'Dental treatment', 'Delivery', 'Laptop 15 inch', 'Gas boiler', 'Mattress king', 'Amount financed', 'New purchase', 'Engagement ring'];
const EXTRA_OUT = ['Goodwill adjustment', 'Fee waived', 'Overpayment', 'Settlement discount'];
const agg = {}, ex = {}; let g = 0, w = 0;
for (let it = 0; it < N; it++) {
  const free = rnd() < .35; // interest-free plans: goods and payments only, no charge ever added
  const running = rnd() < .5, mixed = rnd() < .2, meth = pick(METHOD), payee = pick(PAYEE), T = [], open = pick([0, amt(500, 40000), amt(500, 9000)]), c = [];
  const months = 1 + Math.floor(rnd() * 4); let bal = open;
  const add = (d, t, a) => { bal = Math.round((bal + a) * 100) / 100; T.push([d, t, a, bal]); };
  if (!open) add('01/07/2026', free ? pick(GOODS) : pick(EXTRA), amt(900, 5000));
  for (let k = 0; k < months; k++) {
    const mo = String(8 + k).padStart(2, '0'), pay = () => `${mixed ? pick(METHOD) : meth} ${mixed ? pick(PAYEE) : payee}`.trim();
    if (rnd() < .92) add(`05/${mo}/2026`, pay(), -amt(40, 400));
    if (free) { if (rnd() < .15) add(`12/${mo}/2026`, pick(GOODS), amt(10, 900)); continue; }
    if (rnd() < .12) add(`12/${mo}/2026`, pick(EXTRA), amt(10, 90));
    if (rnd() < .08) add(`15/${mo}/2026`, pick(EXTRA_OUT), -amt(5, 30));
    add(`28/${mo}/2026`, mixed ? pick(COST) : COST[it % COST.length], amt(4, 160));
  }
  if (T.length < 2 || !T.some(t => t[2] < 0) || Math.abs(bal - open) < .005) continue;
  c.push([L(40, pick(TITLE))], [L(40, pick(['Opening balance', 'Previous balance', 'Balance brought forward'])), R(500, m(open))], [L(40, pick(['Closing balance', 'New balance', 'Closing balance'])), R(500, m(bal))]);
  c.push([L(40, 'Date'), L(120, 'Description'), R(420, 'Amount'), ...(running ? [R(500, 'Balance')] : [])]);
  for (const [d, t, a, b] of T) c.push([L(40, d), L(120, t), R(420, m(a)), ...(running ? [R(500, m(b))] : [])]);
  const r = parseStatement([page(c)], { dateOrder: 'DMY' }); if (r.kind !== 'statement') continue;
  const v = judge(r, r.looksLikeCard ? { cardChoice: 'bank', cardSign: 1 } : {}), got = r.txns.map(t => t.amount), rev = got.length === T.length && got.every((x, i) => Math.abs(x - T[i][2]) < .005);
  if (v.kind === 'good') { g++; if (rev || !got.every((x, i) => Math.abs(x + T[i][2]) < .005)) { w++; const k = `GREEN-WRONG ${running ? 'running' : 'totals'}${mixed ? ' mixed' : ''}`; agg[k] = (agg[k] || 0) + 1; (ex[k] ??= []).push(c.map(x => x.map(y => y[1] ?? y.t).join(' | ')).join('\n   ')); } }
}
console.log({ N, g, w }); for (const [k, n] of Object.entries(agg)) console.log(n, k);
for (const k in ex) for (const e of ex[k].slice(0, +process.argv[4] || 2)) console.log(k + '\n   ' + e);
if (w) process.exitCode = 1;
