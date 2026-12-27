// cert18 runner: parses every probe in pdf/ (and the hand-placed probes in hand.mjs), simulates what the
// page shows (verdict, date doubts, card question with the recommended choice) and checks the exported
// amounts. Prints a final line "cert18: N correct, N flagged, N silent".
// correct = every exported amount and sign right; flagged = something wrong (or unverifiable) and the page
// does not show green Verified; silent = an exported amount or sign is wrong while the page shows green.
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargeEvidence, chargesArePositive } from '../../src/verdict.js';
import { handProbes } from './hand.mjs';

const dir = path.join(path.dirname(new URL(import.meta.url).pathname), 'pdf');
const TODAY = '2026-12-27';

export function simulate(res, truthKind) {
  const txns = res.txns.map(t => ({ ...t }));
  const opening = res.opening, closing = res.closing, checkSign = res.balanceSign || 1;
  const v = verdict({ txns, opening, closing, newestFirst: res.newestFirst, res: { ...res, balanceSign: checkSign, userFlipped: false }, typed: false });
  // Card question: the strong prompt marks negative charges as usual for QuickBooks and Xero, so the user takes it;
  // the weak prompt makes no recommendation, so the user answers truthfully (card -> negative, bank -> bank).
  let cardChoice = null;
  if (res.looksLikeCard) cardChoice = res.cardConfidence === 'strong' || truthKind === 'card' ? 'negative' : 'bank'; // strong prompt: the user takes the option the page marks as usual
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > TODAY) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  let kind = v.kind, text = v.text;
  if (kind === 'good' && res.looksLikeCard && cardChoice && cardChoice !== 'bank' && chargeEvidence(txns, opening, closing, res.newestFirst).conflict) { kind = 'bad'; text = 'card conflict'; }
  if (kind === 'good' && dateDoubt) { kind = 'bad'; text = 'Amounts verified, but check the dates'; }
  const cardSign = !res.looksLikeCard || !cardChoice || cardChoice === 'bank' ? 1 : (cardChoice === 'negative') === chargesArePositive(txns, opening, closing, res.newestFirst) ? -1 : 1;
  const exported = txns.map(t => ({ ...t, amount: t.amount * cardSign }));
  return { kind, text, cardChoice, cardSign, exported, csv: toCSV(exported, 'standard', 'ISO') };
}

function judge(id, res, exp) {
  if (res.kind !== 'statement') return { id, cls: 'flagged', why: 'kind ' + res.kind };
  const sim = simulate(res, exp.kind);
  const got = sim.exported.map(t => [t.date, t.amount]);
  const want = exp.rows;
  const key = r => r[0] + '|' + r[1].toFixed(2);
  let amountsOk, datesOk;
  if (exp.unordered) {
    const a = got.map(r => r[1].toFixed(2)).sort(), b = want.map(r => r[1].toFixed(2)).sort();
    amountsOk = JSON.stringify(a) === JSON.stringify(b);
    datesOk = JSON.stringify(got.map(key).sort()) === JSON.stringify(want.map(key).sort());
  } else {
    amountsOk = got.length === want.length && got.every((r, i) => Math.abs(r[1] - want[i][1]) < 0.005);
    datesOk = got.length === want.length && got.every((r, i) => r[0] === want[i][0]);
  }
  const green = sim.kind === 'good';
  // Loans and lines of credit have no single right sign convention: right means "as printed" or flipped consistently, and the page must not be green-without-note.
  if (exp.kind === 'loan' && !amountsOk) { const neg = got.length === want.length && got.every((r, i) => Math.abs(r[1] + want[i][1]) < 0.005); if (neg) amountsOk = true; }
  let cls = amountsOk ? 'correct' : green ? 'silent' : 'flagged';
  const detail = amountsOk ? '' : `\n    got  ${JSON.stringify(got.map(r => r[1]))}\n    want ${JSON.stringify(want.map(r => r[1]))}`;
  // A bank statement asked about as a card with the strong prompt: what if the user takes the recommended "negative" option?
  let risk = '';
  if (exp.kind === 'bank' && res.looksLikeCard && res.cardConfidence === 'strong') {
    const alt = simulate(res, 'card'); const wrong = alt.exported.some((t, i) => want[i] && Math.abs(t.amount - want[i][1]) > 0.005);
    risk = `\n    strong card prompt on a bank statement; recommended choice -> ${alt.kind === 'good' ? 'GREEN' : alt.kind} with ${wrong ? 'WRONG signs' : 'right signs'}`;
  }
  return { id, cls, green, risk, verdict: sim.text, datesOk, card: res.looksLikeCard ? `${res.cardConfidence}/${sim.cardChoice}/sign${sim.cardSign}` : '-', liab: res.liabilityHint, rows: `${got.length}/${want.length}`, detail };
}

const results = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf')).sort()) {
  const id = f.replace('.pdf', '');
  const exp = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, f))));
  results.push(judge(id, parseStatement(pages), exp));
}
for (const h of handProbes) results.push(judge('H-' + h.id, parseStatement(h.pages, h.opts || {}), h.expected));

for (const r of results) console.log(`${r.cls.toUpperCase().padEnd(8)} ${r.id.padEnd(34)} rows ${r.rows}  card=${r.card} liab=${!!r.liab} dates=${r.datesOk ? 'ok' : 'WRONG'}  | ${r.verdict}${r.detail || ''}${r.risk || ''}`);
const n = k => results.filter(r => r.cls === k).length;
console.log(`cert18: ${n('correct')} correct, ${n('flagged')} flagged, ${n('silent')} silent`);
