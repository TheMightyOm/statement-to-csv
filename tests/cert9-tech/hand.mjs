// cert9 hand-placed probes (text items fed straight to parseStatement).
import { parseStatement } from '../../src/parse.js';
import { pageView } from './run-lib.mjs';
const L = (y, cells) => cells.map(([x, s]) => ({ str: s, x, y, w: s.length * 4.6, h: 9 }));
const probes = [];
// H1: everyday account with no bank words, Visa Debit footer: must not be called a card strongly
{
  let y = 760; const it = [];
  it.push(...L(y, [[40, 'Everyday Account Statement']])); y -= 14;
  it.push(...L(y, [[40, 'Statement period 1 Nov 2026 to 30 Nov 2026']])); y -= 20;
  it.push(...L(y, [[40, 'Date'], [100, 'Transaction details'], [380, 'Debit'], [450, 'Credit'], [520, 'Balance']])); y -= 14;
  const rows = [['01 Nov', 'Opening balance', '', '', '500.00'], ['03 Nov', 'ONLINE PAYMENT TO VISA CARD 1234', '200.00', '', '300.00'], ['05 Nov', 'SALARY ACME', '', '1,500.00', '1,800.00'], ['09 Nov', 'EFTPOS COLES', '45.10', '', '1,754.90']];
  for (const r of rows) { it.push(...L(y, r.map((s, i) => [[40, 100, 380, 450, 520][i], s]).filter(c => c[1]))); y -= 14; }
  it.push(...L(y - 20, [[40, 'Your Visa Debit card can be used anywhere Visa is accepted. Purchases appear on this statement.']]));
  probes.push({ name: 'H1-everyday-visa-debit-footer', pages: [{ items: it }], exp: [['2026-11-03', -200], ['2026-11-05', 1500], ['2026-11-09', -45.10]] });
}
// H2: same with a promo line containing "credit limit" (strong card term) and no bank words
{
  const it = probes[0].pages[0].items.slice();
  it.push(...L(560, [[40, 'Need more? Apply for a Low Rate credit card with a credit limit from $1,000.']]));
  probes.push({ name: 'H2-everyday-credit-limit-promo', pages: [{ items: it }], exp: probes[0].exp });
}
for (const p of probes) {
  const res = parseStatement(p.pages);
  const pv = pageView(res);
  const got = pv.out.map(t => [t.date, t.amount]);
  const ok = JSON.stringify(got) === JSON.stringify(p.exp.map(([d, a]) => [d, a]));
  const raw = JSON.stringify(res.txns.map(t => [t.date, t.amount])) === JSON.stringify(p.exp);
  console.log(p.name, '| card:', res.looksLikeCard, res.cardConfidence, '| verdict:', pv.kind, pv.text.slice(0, 60), '| warn:', pv.warn.join(','), '| raw ok:', raw, '| after "negative":', ok);
}
