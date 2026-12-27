// cert12 fuzz: random but realistic statements as hand-placed text items, fed straight to parseStatement.
// Looks for SILENT failures: exported amounts/signs wrong while the page would show a green verdict with no warning.
import { parseStatement } from '../../src/parse.js';
import { pageView } from './view.mjs';
let seed = +(process.argv[2] || 1); const N = +(process.argv[3] || 400);
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // mulberry32
const pick = a => a[Math.floor(rnd() * a.length)];
const r2 = v => Math.round(v * 100) / 100;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULLMON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const p2 = n => String(n).padStart(2, '0');
const W = (s, fs) => s.length * fs * 0.5;
const fm = (v, lakh) => Math.abs(v).toLocaleString(lakh ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MERCH = ['GROCERY MART #12', 'SHELL OIL 5744', 'AMAZON MKTPLACE', 'NETFLIX.COM', 'CITY WATER UTILITY', 'PAYROLL ACME INC', 'ZELLE TO J SMITH', 'ATM WITHDRAWAL MAIN ST', 'TRANSFER FROM SAVINGS', 'COFFEE CORNER', 'PHARMACY 22', 'ELECTRIC CO ONLINE PMT', 'INSURANCE PREMIUM', 'MOBILE DEPOSIT', 'RESTAURANT 88', 'HARDWARE DEPOT', 'TOTAL WINE & MORE', 'BALANCE TRANSFER FEE', 'INTEREST PAID'];

function genOne(i) {
  const region = pick(['US', 'US', 'UK', 'CA', 'AU', 'IN']);
  const kind = rnd() < 0.3 ? 'card' : 'bank';
  const dmy = region !== 'US' && region !== 'CA' ? true : false;
  const lakh = region === 'IN' && rnd() < 0.7;
  const dateStyle = pick(dmy ? ['dd/mm', 'dd Mon', 'dd/mm/yyyy', 'dd-Mon-yy'] : ['mm/dd', 'Mon dd', 'mm/dd/yyyy', 'mm/dd/yy']);
  const layout = kind === 'card' ? pick(['signed', 'signed', 'crsuffix', 'split', 'paren']) : pick(['split', 'split', 'signed', 'trailing', 'paren', 'drcr', 'sections']);
  const cardNeg = kind === 'card' && rnd() < (+process.env.CARDNEG || 0.35); // card printout in bank convention: charges negative
  const hasBal = kind === 'bank' ? (layout === 'sections' ? false : rnd() < 0.75) : rnd() < 0.1;
  const dailyBal = hasBal && rnd() < 0.25;
  const summary = rnd() < 0.85;
  const newestFirst = !summary ? rnd() < 0.3 : rnd() < 0.08;
  const wrap = rnd() < 0.4;
  const pages = rnd() < 0.35 ? 2 : 1;
  const bfcf = pages === 2 && hasBal && rnd() < 0.5;
  const y0 = 2026, m0 = Math.floor(rnd() * 11) + 1; // period month 1..11 (so the period ends within 2026, not in the future)
  const fs = 8;
  // transactions
  const n = 5 + Math.floor(rnd() * 14);
  const tx = [];
  for (let k = 0; k < n; k++) {
    const d = 1 + Math.floor(rnd() * 27);
    let amt = r2((rnd() < 0.15 ? 1000 + rnd() * 4000 : rnd() * 400) + 0.01);
    const out = kind === 'card' ? rnd() < 0.8 : rnd() < 0.7;
    if (kind === 'card' && !out) amt = r2(amt + 100);
    tx.push({ d, m: m0, amt: out ? -amt : amt, desc: pick(MERCH) + (kind === 'card' && !out && rnd() < 0.6 ? '' : ''), pay: false });
  }
  if (kind === 'card') { const pay = tx.find(t => t.amt > 0); if (pay) { pay.desc = pick(['PAYMENT - THANK YOU', 'AUTOPAY PAYMENT RECEIVED', 'ONLINE PAYMENT THANK YOU']); pay.pay = true; } }
  tx.sort((a, b) => a.d - b.d);
  const open = r2((kind === 'card' ? 200 : 500) + rnd() * 3000);
  // balances: bank = open + sum; card owed = open - sum (charges negative in convention)
  let b = open; for (const t of tx) { b = r2(kind === 'card' ? b - t.amt : b + t.amt); t.bal = b; }
  const close = b;
  const dateStr = t => {
    const y = y0;
    switch (dateStyle) {
      case 'dd/mm': return `${p2(t.d)}/${p2(t.m)}`; case 'dd Mon': return `${p2(t.d)} ${MON[t.m - 1]}`; case 'dd/mm/yyyy': return `${p2(t.d)}/${p2(t.m)}/${y}`; case 'dd-Mon-yy': return `${p2(t.d)}-${MON[t.m - 1]}-26`;
      case 'mm/dd': return `${p2(t.m)}/${p2(t.d)}`; case 'Mon dd': return `${MON[t.m - 1]} ${t.d}`; case 'mm/dd/yyyy': return `${p2(t.m)}/${p2(t.d)}/${y}`; case 'mm/dd/yy': return `${p2(t.m)}/${p2(t.d)}/26`;
    }
  };
  // printed sign of an amount (statement's own convention): bank prints money out negative; card prints charges positive
  const printed = t => kind === 'card' && !cardNeg ? -t.amt : t.amt;
  const amtStr = v => {
    const a = fm(v, lakh);
    switch (layout) {
      case 'signed': return (v < 0 ? '-' : '') + a; case 'trailing': return a + (v < 0 ? '-' : ''); case 'paren': return v < 0 ? `(${a})` : a;
      case 'drcr': return a + (v < 0 ? ' DR' : ' CR'); case 'crsuffix': return a + (v < 0 ? ' CR' : '');
    }
    return a;
  };
  const balStr = v => kind === 'card' ? fm(v) : (layout === 'drcr' ? fm(v) + (v < 0 ? ' DR' : ' CR') : (v < 0 ? '-' : '') + fm(v, lakh));
  const items = []; const pagesOut = [];
  let y = 750, pg = [];
  const put = (str, x, yy, right = false) => { const w = W(str, fs); pg.push({ str, x: right ? x - w : x, y: yy, w, h: fs }); };
  const nl = (k = 1) => { y -= 12 * k; };
  const lastDay = new Date(Date.UTC(y0, m0, 0)).getUTCDate();
  const per = dmy ? `${p2(1)}/${p2(m0)}/${y0} to ${lastDay}/${p2(m0)}/${y0}` : `${FULLMON[m0 - 1]} 1, ${y0} through ${FULLMON[m0 - 1]} ${lastDay}, ${y0}`;
  put(kind === 'card' ? pick(['Platinum Rewards Card', 'Cashback Visa', 'Store Card Statement']) : pick(['Everyday Checking', 'Current Account', 'Chequing Account', 'Savings Account']), 40, y); nl();
  put('Statement period ' + per, 40, y); nl();
  if (kind === 'card') { put('Minimum Payment Due', 40, y); put('$25.00', 300, y, true); nl(); put('Credit Limit', 40, y); put('$5,000.00', 300, y, true); nl(); }
  if (summary) {
    const oL = kind === 'card' ? pick(['Previous Balance', 'Previous statement balance', 'Opening balance']) : pick(['Beginning Balance', 'Opening balance', 'Previous Balance', 'Balance brought forward']);
    const cL = kind === 'card' ? pick(['New Balance', 'Closing balance', 'New balance']) : pick(['Ending Balance', 'Closing balance', 'New Balance']);
    put(oL, 40, y); put(fm(open), 300, y, true); nl();
    if (rnd() < 0.5) { put(kind === 'card' ? 'Payments and credits' : 'Total deposits', 40, y); put(fm(tx.filter(t => t.amt > 0).reduce((s, t) => s + t.amt, 0)), 300, y, true); nl(); put(kind === 'card' ? 'Purchases' : 'Total withdrawals', 40, y); put(fm(-tx.filter(t => t.amt < 0).reduce((s, t) => s + t.amt, 0)), 300, y, true); nl(); }
    put(cL, 40, y); put(fm(close), 300, y, true); nl();
  }
  if (rnd() < 0.3) { put('Earn 2% cash back on dining. Offer ends soon. Fees from $4.99. Learn more at www.example.com', 40, y); nl(); }
  nl();
  // columns
  const X = { date: 40, desc: 110, c1: 400, c2: 470, c3: 545 };
  const head = () => {
    put('Date', X.date, y); put(pick(['Description', 'Transaction details', 'Details', 'Particulars']), X.desc, y);
    if (layout === 'split' || layout === 'sections' && false) { put(kind === 'card' ? 'Debits' : pick(['Withdrawals', 'Debits', 'Money out', 'Paid out']), X.c1, y, true); put(kind === 'card' ? 'Credits' : pick(['Deposits', 'Credits', 'Money in', 'Paid in']), X.c2, y, true); if (hasBal) put('Balance', X.c3, y, true); }
    else { put('Amount', X.c2, y, true); if (hasBal) put('Balance', X.c3, y, true); }
    nl();
  };
  const rowsIn = newestFirst ? [...tx].reverse() : tx;
  const putRow = (t, idx, list) => {
    const showBal = hasBal && (!dailyBal || (newestFirst ? idx === 0 || list[idx - 1].d !== t.d : idx === list.length - 1 || list[idx + 1].d !== t.d));
    put(dateStr(t), X.date, y); put(t.desc, X.desc, y);
    const v = printed(t);
    if (layout === 'split') { if (kind === 'card') { if (v > 0) put(fm(v), X.c1, y, true); else put(fm(v), X.c2, y, true); } else { if (v < 0) put(fm(v, lakh), X.c1, y, true); else put(fm(v, lakh), X.c2, y, true); } }
    else if (layout === 'sections') put(fm(v), X.c2, y, true);
    else put(amtStr(v), X.c2, y, true);
    if (showBal) put(balStr(t.bal), X.c3, y, true);
    nl();
    if (wrap && rnd() < 0.35) { put(pick(['REF 0012345', 'CARD 1234', 'ON 12 NOV', 'Web ID 3264681992', 'PPD ID 9000111']), X.desc, y); nl(); }
  };
  if (layout === 'sections') {
    const dep = rowsIn.filter(t => printed(t) > 0), wd = rowsIn.filter(t => printed(t) < 0);
    // sections print every amount positive
    const sec = (title, list, sign) => { if (!list.length) return; put(title, 40, y); nl(); head(); list.forEach((t, idx) => { put(dateStr(t), X.date, y); put(t.desc, X.desc, y); put(fm(t.amt), X.c2, y, true); nl(); }); put('Total ' + title.toLowerCase(), X.desc, y); put(fm(list.reduce((s, t) => s + Math.abs(t.amt), 0)), X.c2, y, true); nl(2); };
    sec(pick(['Deposits and Additions', 'Deposits and other credits', 'Credits']), dep); sec(pick(['Withdrawals and Subtractions', 'Other Withdrawals', 'Debits', 'Electronic Withdrawals', 'Card Purchases']), wd);
  } else {
    head();
    if (hasBal && rnd() < 0.5) { put(dateStr(rowsIn[0]), X.date, y); put(pick(['Opening balance', 'Beginning balance', 'BALANCE BROUGHT FORWARD']), X.desc, y); put(balStr(open), X.c3, y, true); nl(); }
    const cut = pages === 2 ? Math.ceil(rowsIn.length / 2) : rowsIn.length;
    rowsIn.forEach((t, idx) => {
      if (idx === cut) {
        if (bfcf) { put('BALANCE CARRIED FORWARD', X.desc, y); put(balStr(rowsIn[idx - 1].bal), X.c3, y, true); }
        put('Page 1 of 2', 40, 30); pagesOut.push({ items: pg }); pg = []; y = 750; put('Statement period ' + per, 40, y); nl(2);
        if (rnd() < 0.8) head();
        if (bfcf) { put('BALANCE BROUGHT FORWARD', X.desc, y); put(balStr(rowsIn[idx - 1].bal), X.c3, y, true); nl(); }
      }
      putRow(t, idx, rowsIn);
    });
  }
  if (rnd() < 0.3 && kind === 'bank') { nl(); put('Daily Balance Summary', 40, y); nl(); put('Date', 40, y); put('Balance', 200, y, true); put('Date', 260, y); put('Balance', 420, y, true); nl(); for (let k = 0; k < Math.min(4, tx.length); k += 2) { put(dateStr(tx[k]), 40, y); put(fm(tx[k].bal), 200, y, true); if (tx[k + 1]) { put(dateStr(tx[k + 1]), 260, y); put(fm(tx[k + 1].bal), 420, y, true); } nl(); } }
  pagesOut.push({ items: pg });
  const want = tx.map(t => ({ date: `${y0}-${p2(t.m)}-${p2(t.d)}`, amt: t.amt }));
  return { name: `f${i}_${region}_${kind}${cardNeg ? 'NEG' : ''}_${layout}${hasBal ? '_bal' : ''}${dailyBal ? 'D' : ''}${summary ? '_sum' : ''}${newestFirst ? '_nf' : ''}${pages === 2 ? '_2p' : ''}${bfcf ? 'bf' : ''}_${dateStyle.replace(/\W/g, '')}`, kind, pages: pagesOut, want };
}

const key = a => a.map(x => x.toFixed(2)).sort().join(',');
const tally = { ok: 0, flagged: 0, greenWarn: 0, silent: 0, notVerifiedWrong: 0 }; const bad = [];
for (let i = 0; i < N; i++) {
  const s = genOne(i);
  let res; try { res = parseStatement(s.pages); } catch (e) { bad.push(`CRASH ${s.name}: ${e.message}`); tally.flagged++; continue; }
  if (res.kind !== 'statement') { tally.flagged++; bad.push(`NOROWS ${s.name}`); continue; }
  const v = pageView(res, { kind: s.kind });
  const got = v.exported.map(t => t.amount), want = s.want.map(t => t.amt);
  const ok = got.length === want.length && key(got) === key(want);
  if (ok) { tally.ok++; continue; }
  const tag = v.v.kind === 'good' ? (v.warn.length ? 'GREEN+WARN' : 'SILENT') : 'FLAGGED';
  if (tag === 'SILENT') tally.silent++; else if (tag === 'GREEN+WARN') tally.greenWarn++; else tally.flagged++;
  bad.push(`${tag} ${s.name}: ${got.length}/${want.length} ${v.v.kind} "${v.v.text.slice(0, 70)}" card=${res.looksLikeCard ? res.cardConfidence : '-'} sign=${v.cardSign} warn=[${v.warn}]\n   got  ${got.join(' ')}\n   want ${want.join(' ')}`);
}
console.log(bad.join('\n'));
console.log(`fuzz seed ${process.argv[2] || 1}: ${JSON.stringify(tally)} of ${N}`);
