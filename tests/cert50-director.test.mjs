// Round 50 quality director: the shop New Balance, a page that is only a picture, and undated interest rows.
import fs from 'fs'; import assert from 'assert'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert50-director/' + f, import.meta.url)))));
let r = await read('D1-new-balance-bank.pdf');
assert.deepEqual(r.txns.map(t => t.amount).sort((a, b) => a - b), [-89.99, -30, 89.99, 1000]);
r = await read('D6-new-balance-card-autopay.pdf'); // charges as printed, before the card question is answered
const s = r.txns.map(t => t.amount); assert.ok(s[0] * s[2] < 0 && s[0] * s[1] > 0 && s[0] * s[3] > 0 && r.closing > 0, s.join());
r = await read('D4-page2-picture.pdf'); assert.ok(r.carriedOnly && r.emptyPages.includes(2));
r = await read('D3-uk-undated-interest.pdf'); assert.equal(r.txns[1].date.slice(5), '10-05');
console.log('4 round-50 director tests passed');
