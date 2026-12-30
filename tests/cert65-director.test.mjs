// Round 65 director: a page titled "Credit Card Statement" is a card, whatever its balances are called or its shops are named. Round 65 technical:
// words in the rows ("Payroll", "Mastercard ending 8821") don't prove a bank account when the page never names one.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargesArePositive } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url)))));
for (const f of fs.readdirSync(new URL('./cert65-director/', import.meta.url)).filter(f => f.startsWith('D'))) {
  const r = await read('./cert65-director/' + f); assert.equal(r.looksLikeCard, true, f);
  const p = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst); assert.equal(p === true || p?.positive === true, true, f + ': charges are the positive amounts');
}
assert.deepEqual((await read('./cert65-director/B8-payments-deposits-columns.pdf')).txns.map(t => t.amount), [-30.5, 900, -45]); // "Payments | Deposits | Balance"
assert.equal((await read('./cert65-director/B7-zero-balance-account.pdf')).looksLikeCard, false);
const later = fs.readdirSync(new URL('./cert65-tech/out/', import.meta.url)).find(f => f.startsWith('au-tap-later') && f.endsWith('.pdf')), r = await read('./cert65-tech/out/' + later);
const v = finalVerdict({ txns: r.txns, opening: 411.30, closing: 448, newestFirst: r.newestFirst, res: r, typed: true, typedClosing: true, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
assert.notEqual(v.kind, 'good'); // typing the true balances must not turn a lender's signs green
console.log('round-65 director: card titles win, "Payments" columns are read, and typed balances keep the lender warning');
