// cert38 probe helpers: hand-placed text items (pdf.js coordinates, y grows upwards) and a judge that
// mirrors the page (docs/app.js): card sign, split-export sign, finalVerdict, toCSV.
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const m = v => (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mu = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const r2 = v => Math.round(v * 100) / 100;

export class Doc {
  constructor(cw = 4.8) { this.pages = []; this.cw = cw; this.newPage(); }
  newPage() { this.cur = { items: [] }; this.pages.push(this.cur); this.y = 760; return this; }
  t(x, s, right = false, h = 9) { const w = s.length * this.cw * h / 9; this.cur.items.push({ str: s, x: right ? x - w : x, y: this.y, w, h }); return this; }
  // cells: [x, text] left-aligned, or [x, text, 'r'] right-aligned at x
  row(cells, dy = 13) { for (const c of cells) if (c && c[1] != null && c[1] !== '') this.t(c[0], c[1], c[2] === 'r'); this.y -= dy; return this; }
  gap(n = 10) { this.y -= n; return this; }
}

const parseCSV = text => text.replace(/^\ufeff/, '').trim().split('\r\n').map(line => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; });

// The amounts a user's file would carry, read back from the CSV text the page builds.
export function exportAmounts(res, txns, choice, format) {
  const looks = res.looksLikeCard;
  const pos = chargesArePositive(txns, res.opening, res.closing, res.newestFirst);
  const cardSign = !looks || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === pos ? -1 : 1);
  const splitSign = format === 'split' && looks && choice && choice !== 'bank' ? (pos ? -1 : 1) : cardSign;
  const csv = toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), format, format === 'standard' || format === 'split' ? 'ISO' : 'MDY');
  const rows = parseCSV(csv); const head = rows.shift();
  if (format === 'split') { const d = head.indexOf('Debit'), c = head.indexOf('Credit'); return { cardSign, csv, amts: rows.map(r => (r[c] ? +r[c] : 0) - (r[d] ? +r[d] : 0)) }; }
  const a = head.findIndex(h => /amount/i.test(h));
  return { cardSign, csv, amts: rows.map(r => +r[a]) };
}

const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
const sameSet = (a, b) => a.length === b.length && same([...a].sort((p, q) => p - q), [...b].sort((p, q) => p - q));

// exp: { amounts: bank convention (money in +, out -; card charges -), card: bool, printed?: statement's own signs }
export function judge(name, pages, exp) {
  let res;
  try { res = parseStatement(pages); } catch (e) { return { line: `flagged ${name}: parser threw ${e.message}`, cls: 'flagged' }; }
  if (res.kind !== 'statement') return { line: `flagged ${name}: kind=${res.kind} (page says no table / no text)`, cls: 'flagged' };
  const txns = res.txns.map(t => ({ ...t }));
  const choices = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  const notes = []; let silent = false, allRight = true, primaryGood = false;
  for (const choice of choices) {
    const ex1 = exportAmounts(res, txns, choice, 'standard');
    const v = finalVerdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: choice, cardSign: ex1.cardSign, flipped: false });
    const good = v.kind === 'good';
    const judged = [];
    for (const fmt of ['standard', 'split', 'quickbooks', 'xero']) {
      const ex = fmt === 'standard' ? ex1 : exportAmounts(res, txns, choice, fmt);
      let want;
      if (exp.card) {
        if (!res.looksLikeCard) want = fmt === 'split' ? exp.amounts : (exp.printed || exp.amounts); // no question: as printed is acceptable in one column; split must still put charges in Debit
        else if (choice === 'bank') continue; // a wrong answer by the user: not judged
        else want = fmt === 'split' || choice === 'negative' ? exp.amounts : exp.amounts.map(x => -x);
      } else {
        if (choice === 'positive') continue; // meaningless for a bank account
        want = exp.amounts;
      }
      const ok = same(ex.amts, want);
      const okSet = !ok && sameSet(ex.amts, want);
      judged.push({ fmt, ok: ok || okSet });
      if (!(ok || okSet)) { allRight = false; if (good) silent = true; notes.push(`[${choice || '-'}/${fmt}] ${good ? 'GREEN' : v.kind} got ${ex.amts.length} rows [${ex.amts.slice(0, 8).join(', ')}${ex.amts.length > 8 ? '...' : ''}] want ${want.length} [${want.slice(0, 8).join(', ')}${want.length > 8 ? '...' : ''}]`); }
    }
    if (choice === null || choice === 'negative') primaryGood = good;
    notes.push(`(${choice || 'no card question'}: ${v.kind}: ${v.text.slice(0, 120)})`);
  }
  const cls = silent ? 'SILENT' : allRight && primaryGood ? 'correct' : 'flagged';
  return { cls, line: `${cls} ${name}: rows=${txns.length} opening=${res.opening} closing=${res.closing} card=${res.looksLikeCard ? res.cardConfidence : 'no'} ${allRight ? 'rows+signs right' : 'ROWS/SIGNS WRONG'} ${notes.join(' ')}`, res };
}

// Running-balance bank table helper: rows [{d, desc, amt, wrap?}] -> rows with balance
export function withBalances(opening, rows) { let b = opening; return rows.map(r => { b = r2(b + r.amt); return { ...r, bal: b }; }); }
