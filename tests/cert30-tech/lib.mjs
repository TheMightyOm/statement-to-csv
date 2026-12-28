// cert30 probe helpers: hand-placed text items, running balances, and a judge that uses finalVerdict.
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const CW = 5;
// A line is an array of cells [x, text, align]; align 'r' means x is the right edge. null = blank line.
export function page(lines, { startY = 770, pitch = 13, dx = 0 } = {}) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= pitch; continue; }
    for (const [x, text, align] of line) { const w = text.length * CW; items.push({ str: text, x: (align === 'r' ? x - w : x) + dx, y, w, h: 9 }); }
    y -= pitch;
  }
  return { items };
}
export const m = (v, o = {}) => {
  const a = Math.abs(v);
  let s = o.indian ? indian(a) : a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (o.cur) s = o.cur + s;
  if (v < 0 && o.neg === 'minus') s = '-' + s;
  if (v < 0 && o.neg === 'paren') s = '(' + s + ')';
  if (v < 0 && o.neg === 'trail') s = s + '-';
  if (o.cr && v >= 0) s += ' CR';
  if (o.cr && v < 0) s += ' DR';
  return s;
};
function indian(a) { const [i, d] = a.toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; }
// Running balances: list of [date, desc, amount] -> [date, desc, amount, balance]
export function withBal(opening, list) { let b = opening; return list.map(([d, s, a, ...rest]) => { b = Math.round((b + a) * 100) / 100; return [d, s, a, b, ...rest]; }); }
export const sum = list => Math.round(list.reduce((s, r) => s + r[2], 0) * 100) / 100;

const TODAY = '2026-12-27';
// Simulates the page: card answer -> cardSign -> verdict -> exported CSV amounts.
export function judge(p) {
  const res = p.res || parseStatement(p.pages);
  const out = { id: p.id, desc: p.desc, lines: [], status: 'correct' };
  if (res.kind !== 'statement') {
    out.lines.push(`  kind=${res.kind} (page shows a no-table/no-text message)`);
    out.status = p.exp.length ? 'flagged' : 'correct';
    return out;
  }
  const expA = p.exp.map(e => e[1]);
  const choices = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  out.lines.push(`  rows ${res.txns.length}/${p.exp.length} card=${res.looksLikeCard}${res.looksLikeCard ? '(' + res.cardConfidence + ')' : ''} bankLike=${res.bankLike} liab=${res.liabilityHint} open=${res.opening} close=${res.closing} flipped=${res.flipped} sign=${res.balanceSign} unread=${res.unread.length} pend=${res.pendingSkipped} subst=${res.balancesSubstituted}`);
  // dates (not part of the silent definition, reported only)
  const dateBad = p.exp.filter((e, i) => e[0] && res.txns[i] && res.txns[i].date !== e[0]).length;
  if (dateBad) out.lines.push(`  note: ${dateBad} date(s) differ from expected (dates aren't checked by the tool)`);
  let worst = 'correct';
  for (const choice of choices) {
    const txns = res.txns.map(t => ({ ...t }));
    const cp = res.looksLikeCard ? chargesArePositive(txns, res.opening, res.closing, res.newestFirst) : true;
    const cardSign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === cp ? -1 : 1);
    const v = finalVerdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: choice, cardSign, flipped: false, today: TODAY });
    const csv = toCSV(txns.map(x => ({ ...x, amount: x.amount * cardSign })), 'standard');
    const got = parseCSV(csv).slice(1).map(r => +r[2]);
    // expected in the file for this answer
    let want;
    if (p.kind === 'card') want = choice === 'negative' ? expA.map(a => -a) : choice === 'positive' ? expA : null; // 'bank' on a real card: user error, not judged
    else if (p.kind === 'loan') want = 'either';
    else want = choice === 'positive' ? null : expA; // a bank statement asked the card question: the suggested answer (charges negative, money out) must keep bank signs; 'positive, as printed' is not judged
    const key = a => [...a].map(x => Math.round(x * 100)).sort((q, r) => q - r).join(',');
    let ok;
    if (want === null) ok = null;
    else if (want === 'either') ok = key(got) === key(expA) || key(got) === key(expA.map(a => -a));
    else ok = key(got) === key(want);
    let st = ok === null ? 'n/a' : ok ? 'correct' : v.kind === 'good' ? 'SILENT' : 'flagged';
    if (p.kind === 'loan' && ok && v.kind === 'good' && key(got) !== key(expA)) st = 'SILENT'; // green loan with reversed signs and no note
    out.lines.push(`  [${choice || 'no card q'}] ${st.padEnd(7)} ${v.kind.padEnd(4)} ${v.text.slice(0, 150)}`);
    if (st !== 'correct' && st !== 'n/a' && ok === false) {
      const g = [...got].sort((a, b) => a - b), w = [...want].sort((a, b) => a - b);
      out.lines.push(`     got  ${g.join(' ')}\n     want ${w.join(' ')}`);
    }
    if (st === 'SILENT') worst = 'silent'; else if (st === 'flagged' && worst !== 'silent') worst = 'flagged';
  }
  out.status = worst;
  return out;
}

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\r') {} else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
