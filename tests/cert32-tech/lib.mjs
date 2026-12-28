// cert32 probe helpers: build positioned text items, judge a parse the way the page does.
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

export const CW = 5; // character width used for item widths
// A page is a list of lines; a line is a list of [x, text, align]; align 'r' = x is the right edge.
export function page(lines, startY = 780, pitch = 14) {
  const items = []; let y = startY;
  for (const line of lines) {
    if (line === null) { y -= pitch; continue; } // blank spacer line
    for (const [x, text, align] of line) { if (text === '' || text == null) continue; const w = text.length * CW; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); }
    y -= pitch;
  }
  return { items };
}

export const money = (v, style = 'neg', cur = '') => {
  const abs = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), a = cur + abs;
  switch (style) {
    case 'abs': return a;
    case 'neg': return v < 0 ? '-' + a : a;
    case 'umin': return v < 0 ? '\u2212' + a : a;
    case 'paren': return v < 0 ? cur + '(' + abs + ')' : a;
    case 'trail': return v < 0 ? a + '-' : a;
    case 'crneg': return v < 0 ? a + ' CR' : a; // credits marked CR
    case 'crbal': return v >= 0 ? a + ' CR' : a + ' DR'; // AU-style balances
    case 'D': return v < 0 ? a + ' D' : a; // UK overdrawn balance
    default: throw new Error(style);
  }
};

const r2 = v => Math.round(v * 100) / 100;
export const running = (open, amts) => { let b = open; return amts.map(a => (b = r2(b + a))); };

// cardSignFor() from docs/app.js
function cardSign(res, txns, opening, closing, newestFirst, choice) {
  if (!res.looksLikeCard || !choice || choice === 'bank') return 1;
  return (choice === 'negative') === chargesArePositive(txns, opening, closing, newestFirst) ? -1 : 1;
}

function cmpRows(got, exp) {
  const issues = [];
  if (got.length !== exp.length) issues.push(`rows ${got.length}/${exp.length}`);
  const n = Math.min(got.length, exp.length);
  let amtBad = 0, dateBad = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(got[i].amount - exp[i].amt) > 0.004) amtBad++;
    if (exp[i].date && got[i].date !== exp[i].date) dateBad++;
  }
  if (amtBad) issues.push(`${amtBad} amount/sign wrong`);
  return { ok: !issues.length, issues, dateBad };
}

// Judge one statement. kind: 'bank' (expected amounts: money in positive), 'card' (expected: charges positive,
// payments/credits negative), 'loan' (abs amounts only; must not be green unless signs match bank view).
export function judge(c) {
  const res = parseStatement(c.pages, c.opts || {});
  const out = { id: c.id, title: c.title, results: [], cls: null, notes: [] };
  if (res.kind !== 'statement') {
    out.cls = c.expect.length ? 'flagged' : 'correct';
    out.results.push({ answer: '-', kind: res.kind, text: res.kind === 'no-rows' ? 'No transaction table found' : 'no text' });
    return out;
  }
  const typed = !!c.typed;
  const opening = typed && 'opening' in c.typed ? c.typed.opening : res.opening;
  const closing = typed && 'closing' in c.typed ? c.typed.closing : res.closing;
  const base = res.txns.map(t => ({ ...t }));
  const answers = res.looksLikeCard ? ['negative', 'positive', 'bank'] : [null];
  const exp = c.expect;
  const today = '2026-12-27';
  let silent = false, wrongVisible = false, greenWarn = false;
  for (const ans of answers) {
    const sign = cardSign(res, base, opening, closing, res.newestFirst, ans);
    const v = finalVerdict({ txns: base, opening, closing, newestFirst: res.newestFirst, res, typed, checkSign: res.balanceSign || 1, cardChoice: ans, cardSign: sign, flipped: false, today });
    const exported = base.map(t => ({ ...t, amount: t.amount * sign }));
    // CSV round-trip of the standard format, to be sure the file carries what the table shows.
    const csv = toCSV(exported, 'standard', 'ISO').trim().split('\r\n').slice(1).map(l => { const m = l.match(/^([^,]*),(?:"(?:[^"]|"")*"|[^,]*),(-?\d+\.\d{2})/); return m ? { date: m[1], amount: +m[2] } : { date: '', amount: NaN }; });
    let want, counts = true;
    if (c.kind === 'bank') {
      // On a bank account the right card answers are "not a card" or "charges negative" (money out negative).
      want = exp.map(e => ({ ...e }));
      if (ans === 'positive') counts = false; // reverses a bank account: not the suggested answer
    } else if (c.kind === 'card') {
      if (ans === 'negative' || ans === null) want = exp.map(e => ({ ...e, amt: -e.amt }));
      else if (ans === 'positive') want = exp.map(e => ({ ...e }));
      else { want = exp.map(e => ({ ...e, amt: c.printedChargesNegative ? -e.amt : e.amt })); }
      if (ans === null) counts = false; // the page refuses to download until a card answer is picked
    } else { // loan: compare magnitudes only
      want = exp.map(e => ({ ...e }));
    }
    const got = c.kind === 'loan' ? csv.map(x => ({ ...x, amount: Math.abs(x.amount) })) : csv;
    const w2 = c.kind === 'loan' ? want.map(e => ({ ...e, amt: Math.abs(e.amt) })) : want;
    const cmp = cmpRows(got, w2);
    const green = v.kind === 'good';
    out.results.push({ answer: ans || '-', verdict: v.kind, text: v.text, ok: cmp.ok, issues: cmp.issues.join('; '), dateBad: cmp.dateBad, counts });
    if (!counts) continue;
    // Green with wrong rows is silent unless a warning names exactly the rows that went missing.
    const missing = exp.length - got.length;
    if (!cmp.ok && green && res.summarySkipped && missing === res.summarySkipped && cmp.issues.length === 1) { greenWarn = true; out.notes.push(`green, but ${res.summarySkipped} rows dropped with the note "left out because they repeat rows already listed"`); }
    else if (!cmp.ok && green) silent = true;
    else if (!cmp.ok) wrongVisible = true;
    if (c.kind === 'loan' && green) out.notes.push('loan shown green');
  }
  // Non-card results: Flip signs must never leave a green verdict.
  if (!res.looksLikeCard) {
    const flippedT = base.map(t => ({ ...t, amount: -t.amount }));
    const vf = finalVerdict({ txns: flippedT, opening, closing, newestFirst: res.newestFirst, res, typed, checkSign: -(res.balanceSign || 1), flipped: true, today });
    out.results.push({ answer: 'flip', verdict: vf.kind, text: vf.text });
    if (vf.kind === 'good') { silent = true; out.notes.push('flipped result shown green'); }
  }
  out.cls = silent ? 'silent' : (wrongVisible || greenWarn) ? 'flagged' : 'correct';
  if (greenWarn && !silent) out.greenWarn = true;
  out.res = { looksLikeCard: res.looksLikeCard, cardConfidence: res.cardConfidence, bankLike: res.bankLike, opening: res.opening, closing: res.closing, liabilityHint: res.liabilityHint, flipped: res.flipped, unread: res.unread.length, pending: res.pendingSkipped, summarySkipped: res.summarySkipped, newestFirst: res.newestFirst, subst: res.balancesSubstituted, n: res.txns.length };
  out.txns = base;
  return out;
}
