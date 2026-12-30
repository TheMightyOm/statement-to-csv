// Control for the silent cards: the same PDFs with the word AUTOPAY replaced in the extracted text. If the signs come right, that word is the cause.
import fs from 'fs'; import { extractPages } from '../../src/extract-node.mjs'; import { parseStatement } from '../../src/parse.js'; import { chargeEvidence } from '../../src/verdict.js';
const out = new URL('./out/', import.meta.url).pathname;
for (const f of fs.readdirSync(out).filter(f => /^us-(rewards-visa-activity|mastercard-activity).*pdf$/.test(f))) for (const w of [null, 'BILL']) {
  const pages = await extractPages(new Uint8Array(fs.readFileSync(out + f))); if (w) for (const p of pages) for (const i of p.items) i.str = i.str.replace('AUTOPAY', w);
  const r = parseStatement(pages), e = chargeEvidence(r.txns, r.opening, r.closing, r.newestFirst);
  console.log(w || 'as printed', f.slice(0, 95), 'charges positive per tool:', e.positive, 'conflict:', !!e.conflict, 'first row', r.txns[0].amount);
}
