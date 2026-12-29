// Round 54 simulated customer: rows removed by hand that cancel out must not stay plain green, and TD Visa posting dates leave the description.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const judge = (txns, opening, closing, removed = []) => finalVerdict({ txns, opening, closing, newestFirst: false, res: { unread: [], dropped: [] }, today: '2026-12-29', removed }).kind;
const row = (amount, more = {}) => ({ date: '2026-10-01', description: 'ROW ' + amount, amount, balance: null, ...more });
const all = [row(650), row(-650), row(-100), row(40), row(-91.24)];
let n = 0; const check = (got, want, why) => { assert.equal(got, want, why); n++; };
check(judge(all, 500, 348.76), 'good', 'nothing changed');
check(judge(all.slice(2), 500, 348.76, all.slice(0, 2)), 'bad', 'a pair that cancels out was removed');
check(judge(all, 500, 348.76, [row(25)]), 'good', 'one extra row removed, and the total now agrees');
check(judge(all, 500, 348.76, [row(25), row(10)]), 'good', 'two extra rows removed');
check(judge(all.slice(1), 500, 348.76 - 650, []), 'good', 'control');
check(judge([...all.slice(1), row(650, { added: true, description: 'TYPED' })], 500, 348.76, [all[0]]), 'bad', 'one removed and the same amount typed in');
check(judge([row(-90, { readAmount: -100 }), ...all.slice(0, 2), row(40), row(-91.24)], 500, 348.76, [row(-10)]), 'bad', 'an edit and a removal that cancel out');
const beside = [row(650, { balance: 1150 }), row(-650, { balance: 500 }), row(-100, { balance: 400 }), row(40, { balance: 440 })];
check(judge(beside.slice(2), 500, 440, beside.slice(0, 2)), 'bad', 'neighbours removed under a running balance');
const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL('./cert14-tech/pdf/P24-td-visa-rows.pdf', import.meta.url)))));
check(r.txns.some(t => /^OCT \d|^NOV \d/.test(t.description)), false, 'posting dates left in descriptions');
console.log(n + ' round-54 customer tests passed');
