// cert35 probe harness: hand-placed text items -> parseStatement -> the page's own pipeline
// (card answer -> cardSign, finalVerdict, standard and split exports), judged against ground truth.
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

// ---------- page builder: y grows upwards like PDF; one call per line
export class Doc {
  constructor() { this.pages = []; this.newPage(); }
  newPage() { this.cur = { items: [] }; this.pages.push(this.cur); this.y = 760; return this; }
  // cells: [x, text, 'r'?] ; 'r' means x is the right edge
  line(cells, { h = 8, gap = 12 } = {}) {
    for (const [x, text, al] of cells) {
      if (text == null || text === '') continue;
      const w = String(text).length * h * 0.5;
      this.cur.items.push({ str: String(text), x: al === 'r' ? x - w : x, y: this.y, w, h });
    }
    this.y -= gap; return this;
  }
  blank(n = 1) { this.y -= 12 * n; return this; }
}
export const money = (v, { sign = 'minus', cur = '' } = {}) => {
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (v >= 0) return cur + s;
  return sign === 'paren' ? `(${cur}${s})` : sign === 'trail' ? `${cur}${s}-` : sign === 'cr' ? `${cur}${s} CR` : `-${cur}${s}`;
};
export const inr = v => { // Indian grouping 1,23,456.78
  const [i, d] = Math.abs(v).toFixed(2).split('.');
  const last3 = i.slice(-3), rest = i.slice(0, -3);
  return (v < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d;
};
export const r2 = v => Math.round(v * 100) / 100;

// ---------- judging
const ms = a => a.map(v => r2(v).toFixed(2)).sort().join('|');
function exportsFor(res, txns, choice) {
  const opening = res.opening, closing = res.closing, nf = res.newestFirst;
  let cardSign = 1;
  if (res.looksLikeCard && choice && choice !== 'bank') cardSign = (choice === 'negative') === chargesArePositive(txns, opening, closing, nf) ? -1 : 1;
  const splitSign = res.looksLikeCard && choice && choice !== 'bank' ? (chargesArePositive(txns, opening, closing, nf) ? -1 : 1) : cardSign;
  const std = txns.map(x => r2(x.amount * cardSign));
  const split = toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split').trim().split(/\r\n/).slice(1).map(l => {
    const c = l.match(/("([^"]|"")*"|[^,]*)/g).filter((_, i) => i % 2 === 0); // naive but fine for our descriptions
    return c;
  });
  const splitSigned = txns.map(x => r2(x.amount * splitSign));
  const v = finalVerdict({ txns, opening, closing, newestFirst: nf, res, typed: false, checkSign: res.balanceSign || 1, cardChoice: choice, cardSign, flipped: false, today: '2026-12-27' });
  return { cardSign, std, splitSigned, v };
}

// truth: { rows: [signed amounts, money in to the holder positive], card: bool }
export function judge(name, pages, truth) {
  let res;
  try { res = parseStatement(pages); } catch (e) { return { line: `flagged ${name}: parser threw ${e.message}`, kind: 'flagged' }; }
  if (res.kind !== 'statement') return { line: `flagged ${name}: kind=${res.kind} (no table shown as converted)`, kind: 'flagged' };
  const txns = res.txns.map(t => ({ ...t }));
  const T = truth.rows.map(r2);
  const notes = [];
  const answers = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  let silent = [], primaryGood = false, primaryCorrect = false;
  for (const a of answers) {
    const e = exportsFor(res, txns, a);
    let expStd, expSplit = T;
    if (!res.looksLikeCard) expStd = T;
    else if (truth.card) { if (a === 'negative') expStd = T; else if (a === 'positive') expStd = T.map(v => -v); else { expStd = truth.printed ? truth.printed.map(r2) : null; expSplit = expStd; } }
    else { expStd = a === 'positive' ? T.map(v => -v) : T; }
    const okStd = expStd == null ? null : ms(e.std) === ms(expStd) && e.std.length === expStd.length;
    const okSplit = expSplit == null ? null : ms(e.splitSigned) === ms(expSplit);
    const good = e.v.kind === 'good';
    const isPrimary = !res.looksLikeCard || (truth.card ? a === 'negative' : a === 'bank');
    if (isPrimary) { primaryGood = good; primaryCorrect = okStd !== false && okSplit !== false; }
    notes.push(`${a || 'n/a'}:${e.v.kind}${okStd === false ? ' STD-WRONG' : ''}${okSplit === false ? ' SPLIT-WRONG' : ''}`);
    if (good && (okStd === false || okSplit === false)) silent.push(`${a || 'export'} green but ${okStd === false ? 'standard' : 'split'} export wrong`);
    if (isPrimary || a === null) notes.push(`"${e.v.text.slice(0, 110)}"`);
  }
  const rowsInfo = `rows ${txns.length}/${T.length}`;
  const card = res.looksLikeCard ? ` card=${res.cardConfidence}` : '';
  if (silent.length) return { line: `SILENT ${name}: ${silent.join('; ')} | ${rowsInfo}${card} | ${notes.join(' ')}`, kind: 'silent', res };
  if (primaryGood && primaryCorrect) return { line: `correct ${name}: ${rowsInfo}${card} | ${notes.join(' ')}`, kind: 'correct', res };
  return { line: `flagged ${name}: ${primaryCorrect ? 'rows right, not green' : 'WRONG rows, not green'} | ${rowsInfo}${card} | ${notes.join(' ')}`, kind: 'flagged', res };
}
