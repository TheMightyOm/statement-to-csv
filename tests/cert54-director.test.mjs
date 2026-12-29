// Round 54 quality director: typing only the opening balance must not clear a warning about missing rows; reversed signs, a second
// cheque without a date and a refund worded as a total must not be plain green.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
let n = 0;
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url)))));
const judge = (r, more = {}) => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29', ...more });
for (const f of ['cert54-director/D8-page2-picture-no-balances.pdf', 'cert54-director/E4-closing-line-disagrees.pdf', 'cert50-director/D4-page2-picture.pdf', ...fs.readdirSync(new URL('./cert51-director/', import.meta.url)).filter(x => /^S1.*pdf$/.test(x)).map(x => 'cert51-director/' + x), ...fs.readdirSync(new URL('./cert52-director/', import.meta.url)).filter(x => /^D4.*pdf$/.test(x)).map(x => 'cert52-director/' + x)]) {
  const r = await read(f), first = r.txns[0], opening = r.opening ?? (first.balance != null ? Math.round((first.balance - first.amount) * 100) / 100 : 0);
  assert.notEqual(judge(r).kind, 'good', f + ' as read'); assert.notEqual(judge(r, { opening, typed: true, typedClosing: false }).kind, 'good', f + ' with the opening typed'); n++;
}
for (const f of ['cert54-director/G7-second-cheque-last-row.pdf', 'cert54-director/H5-second-cheque-mid-table.pdf', 'cert53-tech/out/edge-business-account-overdrawn-amount-printed-without-any-mark.pdf', 'cert53-tech/out/edge-uk-card-undated-fee-line-worded-total-and-its-refund-cr.pdf']) { assert.equal(judge(await read(f)).kind, 'bad', f); n++; }
const h = await read('cert54-director/H5-second-cheque-mid-table.pdf'); assert.ok(h.unread.some(u => /000124/.test(u.text)), 'the lost cheque is listed'); n++;
console.log(n + ' round-54 director tests passed');
