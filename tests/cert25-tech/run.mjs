// cert25 probe runner. Prints one line per probe and a final "cert25: N correct, N flagged, N silent".
import fs from 'fs';
import { parseStatement, view, compare } from './lib.mjs';
import { extractPages } from '../../src/extract-node.mjs';
import hand1 from './probes.mjs'; import hand2 from './probes2.mjs'; import hand3 from './probes3.mjs';
const hand = [...hand1, ...hand2, ...hand3];
const verbose = process.argv.includes('-v');
const only = process.argv.find(a => !a.startsWith('-') && !a.endsWith('.mjs') && a !== process.argv[0]);
const probes = [...hand];
// PDF probes printed from HTML with headless Chrome (see make-pdfs.sh); expectations live beside them.
const pdfDir = new URL('./pdf/', import.meta.url).pathname;
if (fs.existsSync(pdfDir)) for (const f of fs.readdirSync(pdfDir).filter(f => f.endsWith('.pdf'))) {
  const meta = JSON.parse(fs.readFileSync(pdfDir + f.replace('.pdf', '.json'), 'utf8'));
  probes.push({ ...meta, name: 'PDF-' + f.replace('.pdf', ''), pages: await extractPages(new Uint8Array(fs.readFileSync(pdfDir + f))) });
}
let correct = 0, flagged = 0, silent = 0;
for (const p of probes) {
  if (only && !p.name.includes(only)) continue;
  const res = parseStatement(p.pages);
  const vw = view(res, { cardChoice: res.looksLikeCard ? (p.choice || 'negative') : null });
  let exp = p.exp;
  if (p.anySign) { const alt = exp.map(e => [e[0], -e[1], e[2]]); if (compare(vw, alt).amountsOK) exp = alt; }
  const c = compare(vw, exp);
  const green = vw.kind === 'good';
  let cls;
  if (c.amountsOK) { cls = 'correct'; correct++; }
  else if (green && !vw.warnings.some(w => w.startsWith('unread') || w.startsWith('pending') || w.startsWith('summary'))) { cls = 'SILENT'; silent++; }
  else { cls = 'flagged'; flagged++; }
  const note = [green ? 'GREEN' : vw.kind.toUpperCase(), vw.card ? 'card:' + vw.card : '', vw.liability ? 'liability' : '', p.expect && p.expect !== 'any' && ((p.expect === 'green') !== green) ? `(expected ${p.expect})` : ''].filter(Boolean).join(' ');
  console.log(`${cls.padEnd(8)} ${p.name.padEnd(52)} rows ${vw.csv.length}/${p.exp.length} ${note}${c.dateProbs.length ? ' DATES:' + c.dateProbs.slice(0, 3).join(',') : ''}`);
  if (verbose || cls !== 'correct') { console.log('   verdict: ' + vw.text); if (vw.warnings.length) console.log('   warnings: ' + vw.warnings.join(' ; ')); if (c.probs.length) console.log('   ' + c.probs.join('; ')); }
  if (verbose) for (const t of vw.csv) console.log(`     ${t.date} ${String(t.amount).padStart(10)}  ${t.description}`);
}
console.log(`cert25: ${correct} correct, ${flagged} flagged, ${silent} silent`);
