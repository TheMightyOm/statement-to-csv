// Round 51 customer review (freelancer in India): references reach the spreadsheet files, plus-marked credits, stray text in descriptions.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement, toCSV } from '../src/parse.js';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url)))));
let r = await read('cert13-tech/P09-in-hdfc.pdf');
for (const f of ['standard', 'split']) { const [head, first] = toCSV(r.txns, f).split('\r\n'); assert.ok(head.endsWith(',Balance,Reference') && first.endsWith(',0000630512345678'), f); }
assert.ok(!toCSV(r.txns, 'quickbooks').includes('Reference'));
r = await read('cert49-tech/out/in-credit-card-plus-sign-marks-credits-only.pdf');
assert.deepEqual(r.txns.map(t => t.amount), [1845.5, -699, -22000, 2310]); assert.equal(r.closing, 3436.5);
r = await read('cert50-tech/out/in-credit-card-C-and-D-letters-after-amount.pdf'); assert.equal(r.closing, 547.25);
const find = n => fs.readdirSync(new URL('.', import.meta.url), { recursive: true }).find(f => f.endsWith(n));
r = await read(find('in-savings-total-row-at-bottom-of-table.pdf')); assert.equal(r.txns[0].description, 'UPI/DR/630412/BIGBASKET/HDFC/PAY');
r = await read(find('us-checking-accounting-format-dollar-sign-at-left-edge.pdf')); assert.ok(r.txns.every(t => !/\$/.test(t.description)));
r = await read(find('S22-in-icici-inr-space-headers.pdf')); assert.ok(r.txns.every(t => t.ref === '' && !/^-/.test(t.description))); // S No. 1, 2, 3 is not a reference
console.log('5 round-51 customer tests passed');
