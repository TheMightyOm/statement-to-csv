// Random ordinary statements built as positioned text (no Chrome), judged like run.mjs. Prints silent results only. node fuzz.mjs [count] [seed]
import { parseStatement } from '../../src/parse.js';
import { evaluate, n2, sg } from './lib.mjs';
let seed = +(process.argv[3] || 65); const N = +(process.argv[2] || 3000);
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], amt = () => Math.round(100 * Math.exp(1.5 + rnd() * 5.5)) / 100;
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], r2 = v => Math.round(v * 100) / 100;
const SHOP = ['TESCO STORES 2281', 'SHELL 0918', 'AMAZON MKTPL', 'NETFLIX.COM', 'BOOTS 118', 'LIDL GB LEEDS', 'UBER TRIP', 'COSTCO WHSE 1101', 'IKEA', 'DELTA AIR LINES'];
const BOUT = [...SHOP, 'DIRECT DEBIT OCTOPUS ENERGY', 'STANDING ORDER RENT', 'TRANSFER TO SAVINGS 6620', 'ATM WITHDRAWAL', 'CHEQUE 000118', 'MONTHLY FEE', 'CREDIT CARD PAYMENT', 'MORTGAGE PAYMENT HALDEN'];
const BIN = ['SALARY ALDER CLINICS', 'TRANSFER FROM SAVINGS 6620', 'INTEREST PAID', 'DEPOSIT', 'J MARSH', 'CHILD BENEFIT', 'RETURNED DIRECT DEBIT OCTOPUS ENERGY'];
const w = (s, h = 9) => s.length * h * 0.5;
function build(rows, { title, kv, cols, page = 34 }) { // cols: [{h, x, right, f}]
  const pages = []; let items, y; const put = (s, x, right) => { if (s === '' || s == null) return; items.push({ str: s, x: right ? x - w(s) : x, y, w: w(s), h: 9 }); };
  const head = () => cols.forEach(c => put(c.h, c.x, c.right));
  const start = t => { items = []; pages.push({ items }); y = 780; put(t, 30); y -= 22; };
  start(title); put('Statement period 1 November 2026 to 30 November 2026', 30); y -= 18;
  for (const [k, v] of kv) { put(k, 30); put(v, 330, true); y -= 14; } y -= 10; head(); y -= 16;
  rows.forEach((r, i) => { if (i && i % page === 0) { start(title); head(); y -= 16; } cols.forEach(c => put(c.f(r, i), c.x, c.right)); y -= 14; });
  return pages;
}
const tally = {}, bad = {};
for (let k = 0; k < N; k++) {
  const kind = pick(['bank', 'bank', 'card']), n = 2 + Math.floor(rnd() * 14), L = []; let d = 1;
  for (let i = 0; i < n; i++) { d = Math.min(30, d + Math.floor(rnd() * 4)); const day = `2026-11-${String(d).padStart(2, '0')}`;
    if (kind === 'bank') { const isIn = rnd() < 0.3; L.push({ d: day, s: pick(isIn ? BIN : BOUT), v: isIn ? amt() : -amt() }); }
    else { const q = rnd(); L.push(q < 0.15 ? { d: day, s: 'PAYMENT RECEIVED THANK YOU', v: amt() } : { d: day, s: pick(SHOP), v: -amt() }); }
    if (rnd() < 0.15 && L[L.length - 1].v < 0) { const p = L[L.length - 1]; L.push({ d: day, s: p.s + pick([' REFUND', '']), v: -p.v }); } }
  const open = pick([0, amt() * 3, amt() * 3, kind === 'bank' ? -amt() : amt()]).toFixed(2) * 1; let b = open;
  const R = L.map((r, i) => ({ ...r, b: (b = r2(kind === 'bank' ? b + r.v : b - r.v)) })), close = b, dt = r => `${r.d.slice(8)} ${M[10]} 2026`;
  const balF = pick([sg, v => n2(v) + (v < 0 ? ' DR' : ''), v => n2(v) + (v < 0 ? '-' : '')]), withOC = rnd() < 0.85;
  let style, cols, title, kv = withOC ? [['Opening balance', balF(open)], ['Closing balance', balF(close)]] : [];
  const base = [{ h: 'Date', x: 30, f: dt }, { h: 'Description', x: 110, f: r => r.s }];
  const day = pick([0, 1]), balCol = { h: 'Balance', x: 560, right: 1, f: (r, i) => (day && R[i + 1]?.d === r.d ? '' : balF(r.b)) };
  if (kind === 'bank') { title = pick(['Current Account', 'Everyday Checking', 'Personal Account', 'Business Account', 'Savings Account']);
    style = pick(['cols+bal', 'cols', 'signed+bal', 'signed', 'marks', 'trail+bal']);
    if (style.startsWith('cols')) cols = [...base, { h: pick(['Money out', 'Withdrawals', 'Debit']), x: 400, right: 1, f: r => (r.v < 0 ? n2(r.v) : '') }, { h: pick(['Money in', 'Deposits', 'Credit']), x: 480, right: 1, f: r => (r.v > 0 ? n2(r.v) : '') }];
    else cols = [...base, { h: 'Amount', x: 460, right: 1, f: r => (style === 'marks' ? n2(r.v) + (r.v < 0 ? ' DR' : ' CR') : style.startsWith('trail') ? n2(r.v) + (r.v < 0 ? '-' : '') : sg(r.v)) }];
    if (style.endsWith('bal')) cols.push(balCol);
    if (style.startsWith('cols') && cols[2].h !== cols[2].h) cols = null;
  } else { title = 'Credit Card Statement'; style = pick(['minus', 'CR', 'chargesminus']); if (withOC) kv = [['Previous balance', balF === sg ? sg(open) : n2(open) + (open < 0 ? ' CR' : '')], ['New balance', balF === sg ? sg(close) : n2(close) + (close < 0 ? ' CR' : '')]]; kv.push(['Credit limit', '5,000.00'], ['Minimum payment', '25.00']);
    cols = [...base, { h: 'Amount', x: 500, right: 1, f: r => (style === 'minus' ? sg(-r.v) : style === 'CR' ? n2(r.v) + (r.v > 0 ? ' CR' : '') : sg(r.v)) }]; }
  const res = parseStatement(build(R, { title, kv, cols })), key = `${kind}/${style}${withOC ? '' : '/no-balances'}`;
  const e = evaluate('f' + k, res, L, kind === 'card' ? { card: true } : {}); (tally[key] ||= { correct: 0, warned: 0, flagged: 0, silent: 0 })[e.rightButWarned ? 'warned' : e.status]++;
  if (e.rightButWarned) { const t = e.text.replace(/[\d.,"]+/g, '#').slice(0, 110); bad[t] = (bad[t] || 0) + 1; }
  if (e.status === 'silent') console.log(`silent #${k} ${key} open=${open} close=${close}\n   want ${L.map(r => `${r.d.slice(8)} ${r.s} ${r.v}`).join(' | ').slice(0, 500)}\n   ${e.detail.slice(0, 600)}`);
}
console.table(tally); console.log(Object.entries(bad).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t, c]) => `${c}  ${t}`).join('\n'));
