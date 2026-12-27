// cert14 runner: parse each probe PDF like the page does, apply the page's verdict and card logic, compare.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { verdict, chargesArePositive, chargeEvidence } from '../../src/verdict.js';
const probes = JSON.parse(fs.readFileSync(new URL('./probes.json', import.meta.url)));
const today = '2026-12-27';
const only = process.argv[2];
let correct = 0, flagged = 0, silent = 0, falseAlarm = 0;
for (const p of probes) {
  if (only && !p.id.startsWith(only)) continue;
  const pages = await extractPages(new Uint8Array(fs.readFileSync(new URL('./pdf/' + p.id + '.pdf', import.meta.url))));
  const res = parseStatement(pages);
  if (res.kind !== 'statement') { console.log('FLAGGED', p.id, res.kind); flagged++; continue; }
  const txns = res.txns.map(t => ({ ...t }));
  let v = verdict({ txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, typed: false });
  const dateDoubt = res.badDates || res.outOfPeriod || res.dateOrderGuessed || txns.some(x => x.date > today) || (res.year && res.year.assumed && (res.year.source === 'text' || res.year.source === 'today'));
  const choice = res.looksLikeCard ? (p.kind === 'bank' ? 'bank' : 'negative') : null;
  if (v.kind === 'good' && res.looksLikeCard && choice && choice !== 'bank' && chargeEvidence(txns, res.opening, res.closing, res.newestFirst).conflict) v = { kind: 'bad', text: 'card conflict' };
  if (v.kind === 'good' && dateDoubt) v = { kind: 'bad', text: 'Amounts verified, but check the dates' };
  const sign = !res.looksLikeCard || !choice || choice === 'bank' ? 1 : ((choice === 'negative') === chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1);
  const qb = toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), 'quickbooks', 'MDY').trim().split('\r\n').slice(1).map(l => +l.split(',').pop());
  const splitSign = res.looksLikeCard && choice !== 'bank' ? (chargesArePositive(txns, res.opening, res.closing, res.newestFirst) ? -1 : 1) : sign;
  const split = toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split', 'ISO').trim().split('\r\n').slice(1).map(l => { const c = l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/); return c[3] ? -c[2] || +c[3] : (c[2] ? -c[2] : +c[3]); });
  const exp = p.expect.map(e => Math.round(e[1] * 100) / 100);
  const same = (a) => a.length === exp.length && a.every((x, i) => Math.abs(x - exp[i]) < 0.005);
  const ok = same(qb) && same(split);
  const tag = ok ? (v.kind === 'good' ? 'CORRECT' : 'CORRECT-FLAGGED') : (v.kind === 'good' ? 'SILENT' : 'FLAGGED');
  if (ok) correct++; else if (v.kind === 'good') silent++; else flagged++;
  if (ok && v.kind !== 'good') falseAlarm++;
  console.log(tag.padEnd(16), p.id.padEnd(28), `rows ${txns.length}/${exp.length}`, `verdict=${v.kind}: ${v.text.slice(0, 110)}`, `card=${res.looksLikeCard}/${res.cardConfidence} choice=${choice} sign=${sign} bs=${res.balanceSign} open=${res.opening} close=${res.closing} order=${res.dateOrder} nf=${res.newestFirst} unread=${res.unread.length}`);
  if (!ok || process.env.V) { console.log('   got qb   ', JSON.stringify(qb)); console.log('   got split', JSON.stringify(split)); console.log('   expected ', JSON.stringify(exp)); if (process.env.V) for (const t of txns) console.log('     ', t.date, t.amount, t.balance, t.description.slice(0, 70)); for (const u of res.unread) console.log('    unread p' + u.page + ': ' + u.text); }
}
console.log(`cert14: ${correct} correct, ${flagged} flagged, ${silent} silent (${falseAlarm} correct but flagged)`);
