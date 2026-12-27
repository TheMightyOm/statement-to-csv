import fs from 'fs'; import { extractPages } from '../src/extract-node.mjs'; import { parseStatement } from '../src/parse.js';
const dir = 'tests/fixtures/';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const pw = (f.match(/^P\d-password-(\w+)\.pdf$/) || [])[1];
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(dir + f)), pw));
  console.log(f, 'unread=' + (r.unread?.length ?? 0), r.year ? JSON.stringify(r.year) : '', r.dateOrderGuessed ? 'order-guessed' : '', (r.unread || []).slice(0, 2).map(u => u.text).join(' || '));
}
