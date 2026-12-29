// Round 55 quality director: an overdrawn balance printed "- $2,400.00" must not reverse the rows; footnote marks, scanned pages with a
// typed footer, a file holding the same statement twice, and dated lines that weren't read.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const pagesOf = f => extractPages(new Uint8Array(fs.readFileSync(new URL('./' + f, import.meta.url))));
const run = pages => { const r = parseStatement(pages); return { a: r.txns.map(t => t.amount).sort((x, y) => x - y), k: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today: '2026-12-29' }).kind }; };
let n = 0; const check = (got, want, why) => { assert.deepEqual(got, want, why); n++; };
for (const f of ['S1-overdrawn-minus-space-signed', 'S2-overdrawn-minus-space-sections', 'S3-overdrawn-minus-no-space-control']) check(run(await pagesOf(`cert55-director/${f}.pdf`)), { a: [-3200, -86.4, -42, 4150], k: 'good' }, f);
check(run(await pagesOf('cert55-director/S4-uk-footnoted-fee-and-refund.pdf')), { a: [-30, -20, -12, 12], k: 'good' }, 'footnote marks');
check(run(await pagesOf('cert55-director/S5-picture-page-with-typed-footer.pdf')).k, 'bad', 'scanned page with a footer');
// The same overdrawn month with nothing at all to say the balance is owed: the page must say it reversed the signs.
const bare = (await pagesOf('cert55-director/S1-overdrawn-minus-space-signed.pdf')).map(p => ({ ...p, items: p.items.map(i => ({ ...i, str: i.str.replace(/^[-\u2212\u2013]\s+(?=\$)/, '') })) }));
check(run(bare).k, 'bad', 'no mark on the balances');
check(run(await pagesOf('cert53-tech/out/edge-checking-round-amounts-without-cents-and-a-status-column.pdf')).k, 'bad', 'dated lines not read');
console.log(n + ' round-55 director tests passed');
