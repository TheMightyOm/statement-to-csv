// cert66 fuzz: random but plausible statements built straight as pdf.js text items (no Chrome), judged with the same rules as the probes.
// node tests/cert66-tech/fuzz.mjs [count] [seed]   prints every silent result, and wrong dates or descriptions under a green verdict.
import { parseStatement } from '../../src/parse.js';
import { evaluate, n2 } from './lib.mjs';
let seed = +(process.argv[3] || 1); const N = +(process.argv[2] || 2000);
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p, r2 = v => Math.round(v * 100) / 100;
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const OUTS = ['Tesco Stores 2210', 'Direct Debit Thames Water', 'Shell 0417', 'Netflix.com', 'Rent Dunmore Lettings', 'ATM Withdrawal High St', 'Card payment to Boots', 'Standing order J Bloggs', 'Council Tax', 'Amazon Mktplace', 'Total Wine 118', 'Transfer to Savings', 'Gym membership', 'Monthly account fee', 'Loan repayment 2204', 'Credit card payment Visa', 'Balance Gym', 'Mortgage payment', 'Insurance premium', 'Online payment Verizon'];
const INS = ['Salary Tideway Ltd', 'Direct deposit Mercy Health', 'Transfer from Savings', 'Interest paid', 'Payment from A Rahman', 'Faster payment received', 'Cheque deposit', 'Tax refund', 'Child benefit', 'Cash deposit'];
const REF = ['refund', 'reversal', 'returned', ''];
const CARDOUT = ['Tesco Stores', 'Shell 0417', 'Netflix.com', 'Amazon Mktplace', 'Delta Air', 'Uber Trip', 'Verizon Wireless Autopay', 'Hotel Marlow', 'Annual fee', 'Interest charge', 'Cash advance fee', 'Balance transfer fee'];
const CARDIN = ['Payment - thank you', 'Direct debit payment', 'Payment received', 'Online payment', 'Autopay payment', 'BPAY payment'];
const LOANOUT = ['Interest charged', 'Late fee', 'Drawdown', 'Account fee', 'Advance'], LOANIN = ['Payment received', 'Repayment', 'Direct debit', 'Instalment', 'Extra payment'];
function make() {
  const kind = pick(['bank', 'bank', 'bank', 'card', 'loan']), n = 2 + Math.floor(rnd() * 12), L = [];
  let day = 1 + Math.floor(rnd() * 3);
  while (L.length < n) {
    const d = `2026-11-${String(day).padStart(2, '0')}`, amt = r2(chance(.2) ? pick([20, 50, 100, 250]) : 3 + rnd() * (chance(.2) ? 3000 : 200));
    const inP = kind === 'bank' ? .3 : .25;
    if (chance(inP)) L.push({ d, s: pick(kind === 'bank' ? INS : kind === 'card' ? CARDIN : LOANIN), v: amt });
    else { const s = pick(kind === 'bank' ? OUTS : kind === 'card' ? CARDOUT : LOANOUT); L.push({ d, s, v: -amt }); if (chance(.15)) L.push({ d, s: (s + ' ' + pick(REF)).trim(), v: amt }); }
    if (chance(.75)) day = Math.min(28, day + Math.floor(rnd() * 4));
  }
  const total = r2(L.reduce((a, r) => a + r.v, 0));
  let open = pick([0, r2(rnd() * 3000), r2(rnd() * 3000), r2(200 + rnd() * 800), r2(-rnd() * 900)]);
  if (chance(.07)) open = r2(Math.abs(open));
  // open/close from the printer's side: money held (bank) or money owed (card, loan)
  const side = kind === 'bank' ? 1 : -1; if (kind === 'loan') open = Math.abs(open) + 1500;
  let b = open; const R = L.map(r => ({ ...r, b: (b = r2(b + side * r.v)) })), close = b;
  const eu = chance(.5), df = pick(eu ? [d => `${+d.slice(8)} Nov 2026`, d => `${d.slice(8)}/11/2026`, d => `${d.slice(8)} Nov`, d => `${d.slice(8)}-Nov-2026`] : [d => `11/${d.slice(8)}/2026`, d => `11/${d.slice(8)}`, d => `Nov ${+d.slice(8)}`, d => d]);
  const cy = eu ? pick(['£', '€', '']) : pick(['$', '']);
  const neg = pick([v => '-' + cy + n2(v), v => cy + '-' + n2(v), v => cy + n2(v) + '-', v => '(' + cy + n2(v) + ')', v => '\u2212' + cy + n2(v)]);
  const bneg = pick([neg, v => n2(v) + ' DR', v => n2(v) + ' OD', v => n2(v) + 'D', neg]), f = v => cy + n2(v), bal = v => (v < 0 ? bneg(-v) : f(v));
  const style = pick(kind === 'card' ? ['signed', 'signed', 'CR', 'cols', 'sections'] : kind === 'loan' ? ['signed', 'cols', 'CR'] : ['signed', 'signed', 'cols', 'cols', 'colsrev', 'sections', 'DRCR']);
  const running = pick(kind === 'card' ? ['none', 'none', 'none', 'each'] : ['none', 'each', 'dayend', 'none']);
  const title = pick(kind === 'bank' ? ['Current Account', 'Everyday Checking', 'Joint Account', 'Business Account', 'Savings Account', 'Premier Account Statement'] : kind === 'card' ? ['Visa Credit Card', 'Rewards Mastercard Statement', 'Platinum Card', 'Your credit card statement'] : ['Personal Loan Statement', 'Line of Credit', 'Car Finance Statement', 'Home Loan', 'Flexible Credit Account']);
  const [ol, cl] = pick(kind === 'bank' ? [['Opening balance', 'Closing balance'], ['Beginning balance', 'Ending balance'], ['Previous balance', 'New balance'], ['Balance brought forward', 'Balance carried forward'], ['Start balance', 'End balance']] : [['Previous balance', 'New balance'], ['Opening balance', 'Closing balance'], ['Balance from last statement', 'New balance']]);
  const where = pick(['kv', 'kv', 'table', 'both', 'openonly']);
  const pages = [{ items: [] }]; let y = 780;
  const put = (str, x, right) => { if (str === '' || str == null) return; const w = String(str).length * 4.6; pages[pages.length - 1].items.push({ str: String(str), x: right ? x - w : x, y, w, h: 9 }); };
  const nl = (k = 14) => { y -= k; if (y < 60) { pages.push({ items: [] }); y = 780; head(); } };
  const O = kind === 'bank' ? pick(['Money out', 'Paid out', 'Withdrawals', 'Debits', 'Debit']) : pick(['Debit', 'Debits', 'Charges']), I = { 'Money out': 'Money in', 'Paid out': 'Paid in', Withdrawals: 'Deposits', Debits: 'Credits', Debit: 'Credit', Charges: 'Payments' }[O];
  const two = style === 'cols' || style === 'colsrev', cx = [430, 495, 565];
  const head = () => { put('Date', 40); put('Description', 110); if (two) { put(style === 'cols' ? O : I, cx[0], 1); put(style === 'cols' ? I : O, cx[1], 1); } else put('Amount', cx[1], 1); if (running !== 'none') put('Balance', cx[2], 1); nl(); };
  put(title, 40); nl(); put(pick(['1 November 2026 to 30 November 2026', 'November 1, 2026 - November 30, 2026']), 40); nl(20);
  if (where !== 'table') { put(ol, 40); put(bal(open), 260, 1); nl(); if (where !== 'openonly') { put(cl, 40); put(bal(close), 260, 1); nl(); } nl(6); }
  // printed amount: bank from the holder's side, card and loan from the lender's side
  const printed = r => side * r.v, one = r => { const v = printed(r); if (style === 'CR') return r.v > 0 ? f(r.v) + pick([' CR']) : f(r.v); if (style === 'DRCR') return f(r.v) + (r.v > 0 ? ' CR' : ' DR'); return v < 0 ? neg(-v) : f(v); };
  const once = chance(.3); let prev = '', order = L;
  const row = (r, i) => { const d = df(r.d); if (!once || d !== prev || y > 760) put(d, 40); prev = d; put(r.s, 110); if (two) put(f(r.v), (style === 'cols') === (r.v < 0) ? cx[0] : cx[1], 1); else put(one(r), cx[1], 1); if (running === 'each' || (running === 'dayend' && R[i + 1]?.d !== r.d)) put(bal(r.b), cx[2], 1); nl(); };
  if (style === 'sections') {
    const A = R.filter(r => r.v > 0), B = R.filter(r => r.v < 0), tA = kind === 'bank' ? 'Deposits and other credits' : 'Payments and credits', tB = kind === 'bank' ? 'Withdrawals and other debits' : 'Purchases and charges'; order = [];
    for (const [t, X] of chance(.5) ? [[tA, A], [tB, B]] : [[tB, B], [tA, A]]) { if (!X.length) continue; nl(6); put(t, 40); nl(); put('Date', 40); put('Description', 110); put('Amount', cx[1], 1); nl(); prev = ''; for (const r of X) { put(df(r.d), 40); put(r.s, 110); put(f(r.v), cx[1], 1); nl(); order.push(r); } if (chance(.6)) { put('Total ' + t.toLowerCase(), 110); put(f(X.reduce((a, r) => a + Math.abs(r.v), 0)), cx[1], 1); nl(); } }
  } else {
    head(); const rb = running !== 'none';
    if (where === 'table' || where === 'both') { put(ol, 110); put(bal(open), rb ? cx[2] : cx[1], 1); nl(); }
    R.forEach(row);
    if (where === 'table' || where === 'both') { put(cl, 110); put(bal(close), rb ? cx[2] : cx[1], 1); nl(); }
  }
  return { pages, expect: order, o: kind === 'card' ? { card: true } : kind === 'loan' ? { loan: true } : {}, tag: `${kind} ${style} run=${running} where=${where} once=${once} "${title}" ${ol} o=${open} c=${close}` };
}
const n = { correct: 0, flagged: 0, silent: 0 }; let shown = 0, dates = 0, warned = 0; const why = {};
for (let i = 0; i < N; i++) {
  const c = make(), res = parseStatement(c.pages); let r;
  try { r = evaluate('f' + i, res, c.expect, c.o); } catch (e) { console.log('THREW', c.tag, e.message); continue; }
  n[r.status]++; if (r.rightButWarned) { warned++; const k = c.o.loan ? 'loan' : c.o.card ? 'card' : 'bank'; const t = k + ': ' + r.text.replace(/[\d,.]+/g, '#').slice(0, 90); why[t] = (why[t] || 0) + 1; }
  const bad = r.status === 'silent' || (r.datesBad && r.status === 'correct') || r.quiet;
  if (r.datesBad && r.status === 'correct') dates++;
  if (bad && shown++ < 12) { console.log(`--- ${r.status}${r.quiet ? ' quiet' : ''}${r.datesBad ? ' dates' : ''} #${i} ${c.tag}\n    ${r.detail}`); if (process.argv.includes('-d')) for (const l of res.lines || []) console.log('      | ' + l.text); else console.log('    want ' + c.expect.map(e => e.s + ' ' + e.v).join('; ')); }
}
console.log(n, 'wrong dates under a pass:', dates, 'right but warned:', warned); console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12));
