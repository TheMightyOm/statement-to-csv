// Sign-strict checks. The probe runners compare amounts by size, so a sign mistake on a loan can pass them;
// these cases check the exact signed amounts and the verdict colour.
import fs from 'fs';
import { extractPages } from '../src/extract-node.mjs';
import { parseStatement } from '../src/parse.js';
import { finalVerdict } from '../src/verdict.js';
const here = new URL('./', import.meta.url).pathname;
const cases = [
  // A line of credit with Advances / Payments columns and no running balance: advances out, payments in, never plain green.
  { pdf: 'cert40-tech/pdf/S18-reserve-line-of-credit.pdf', amounts: [-300, 250, -18.32], green: false },
  // UK date-once-per-day rows with a running balance: an undated last row is a transaction whatever its words.
  { pdf: 'cert42-tech/pdf/barclays-no-closing-undated-cashback-last.pdf', amounts: [-31.2, 1500, -12, -30] },
  { pdf: 'cert42-tech/pdf/barclays-no-closing-undated-interest-aer-last.pdf', amounts: [-31.2, 1500, -12, 1.12] },
];
let pass = 0, fail = 0;
for (const c of cases) {
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(here + c.pdf))));
  const got = r.txns.map(t => t.amount);
  const v = finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign || 1 });
  const ok = JSON.stringify(got) === JSON.stringify(c.amounts) && (c.green !== false || v.kind !== 'good');
  if (ok) pass++; else { fail++; console.log('FAIL', c.pdf, got.join(' '), v.kind, v.text); }
}
console.log(`${pass} sign-strict tests passed, ${fail} failed`);
if (fail) process.exitCode = 1;
