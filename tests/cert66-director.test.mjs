// Round 66: a page that says how much is due is a debt even with "Payroll" among its rows; "2 items 1,000.00" is a subtotal; a page's end balance is not the
// statement's; a running balance decides a card's direction, not a shop's "AUTOPAY"; an undated interest line keeps its own day.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict, chargesArePositive } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url)))));
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
for (const f of ['S1-charge-account-payroll', 'S1b-same-without-payroll']) assert.match(verdict(await read(`./cert66-director/${f}.pdf`)).text, /may be a loan, line of credit or card/, f);
const s2 = await read('./cert66-director/S2-zero-balance-subtotals.pdf'); assert.deepEqual(s2.txns.map(t => t.amount), [700, 300, -400, -600]); assert.equal(verdict(s2).kind, 'good');
const s3 = await read('./cert66-director/S3-page-end-balance-page2-picture.pdf'); assert.equal(s3.closing, null); assert.notEqual(verdict(s3).kind, 'good');
const dir = './cert66-tech/out/', files = fs.readdirSync(new URL(dir, import.meta.url)).filter(f => f.endsWith('.pdf'));
for (const f of files.filter(f => /^us-(rewards-visa|mastercard)-activity/.test(f))) { const r = await read(dir + f), p = chargesArePositive(r.txns, r.opening, r.closing, r.newestFirst); assert.equal(p === true || p?.positive === true, true, f); }
const day = await read(dir + files.find(f => f.startsWith('uk-card-date-printed-once-a-day-with-an-interest-charge-in-the-middle')));
assert.deepEqual(day.txns.slice(0, 3).map(t => t.date), ['2026-11-02', '2026-11-02', '2026-11-02']);
console.log('round-66 director and technical: debts, subtotals, page balances, autopay bills and interest dates');
