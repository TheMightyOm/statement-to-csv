// print parsed rows of one probe
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
const f = process.argv[2];
const res = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(f))));
console.log(res.kind, 'open', res.opening, 'close', res.closing, 'card', res.looksLikeCard, res.cardConfidence, 'nf', res.newestFirst, 'order', res.dateOrder, 'year', JSON.stringify(res.year), 'inOut', JSON.stringify(res.inOut));
for (const t of res.txns || []) console.log(t.date, String(t.amount).padStart(10), String(t.balance ?? '').padStart(10), '|', t.description);
console.log('unread', JSON.stringify(res.unread));
