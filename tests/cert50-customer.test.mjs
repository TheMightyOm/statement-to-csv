// Round 50 customer review (New Zealand bookkeeper): wrapped names stay with their row, references are kept, drawdown columns are read.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url)))));
let r = await read('cert48-tech/out/au-everyday-statement-opening-closing-rows-three-line-wrap.pdf');
const d = r.txns.map(t => t.description);
assert.ok(d.includes('Eftpos Refund 05Nov Kmart') && d.includes('Atm Withdrawal 15Nov Newtown') && d.includes('Osko Payment From A Nguyen Dinner') && d.includes('Periodical Payment To Savings'), d.join(' / '));
r = await read('cert48-tech/out/nz-everyday-particulars-code-reference-columns.pdf');
assert.ok(r.txns.some(t => t.description === 'DC Reversal Flat 4' && t.ref === '4'));
r = await read('cert48-tech/out/au-line-of-credit-drawdowns-repayments-columns.pdf');
assert.deepEqual(r.txns.map(t => t.amount), [-5000, 800, -46.18]);
r = await read('cert49-tech/out/nz-credit-card-merchant-refund-same-name-cr.pdf');
assert.equal(r.txns[0].description, 'AIR NEW ZEALAND AUCKLAND');
console.log('4 round-50 customer tests passed');
