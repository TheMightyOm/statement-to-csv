// node tests/cert31-tech/dump.mjs <case-id> : print parsed rows and key fields
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { cases } from './cases.mjs';
const dir = path.dirname(new URL(import.meta.url).pathname);
const c = cases.find(x => x.id.includes(process.argv[2]));
const pages = c.pages || await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, 'pdf', c.id + '.pdf'))));
const r = parseStatement(pages);
console.log(c.id, { kind: r.kind, opening: r.opening, closing: r.closing, flipped: r.flipped, card: r.looksLikeCard, conf: r.cardConfidence, bankLike: r.bankLike, liab: r.liabilityHint, sub: r.balancesSubstituted, inOut: r.inOut, check: r.check && { ...r.check }, unread: r.unread, year: r.year, period: r.period });
for (const t of r.txns || []) console.log(t.date, String(t.amount).padStart(10), String(t.balance ?? '').padStart(10), t.description);
if (process.argv[3]) for (const l of r.lines) console.log(l.page, Math.round(l.y), l.cells.map(c => `[${Math.round(c.x0)}-${Math.round(c.x1)}]${c.text}`).join(' '));
