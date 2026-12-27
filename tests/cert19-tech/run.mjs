// cert19 probes: hand-placed statements plus PDFs printed by headless Chrome. Prints one line per probe and
// a final "cert19: N correct, N flagged, N silent" line. Silent = green Verified with a wrong amount, sign or row count.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { classify } from './lib.mjs';
import { S } from './statements.mjs';
const SRC = process.env.C19_SRC ? new URL('file://' + process.env.C19_SRC.replace(/\/?$/, '/')) : new URL('../../src/', import.meta.url);
const { parseStatement } = await import(new URL('parse.js', SRC));

const dir = new URL('./', import.meta.url).pathname;
const probes = [...S];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
  const truth = JSON.parse(fs.readFileSync(dir + f.replace('.pdf', '.json'), 'utf8'));
  probes.push({ ...truth, name: f.replace('.pdf', ''), pages: await extractPages(new Uint8Array(fs.readFileSync(dir + f))) });
}
const tally = { correct: 0, flagged: 0, silent: 0 };
for (const p of probes) {
  let res;
  try { res = parseStatement(p.pages); } catch (e) { console.log(`ERROR  ${p.name}: ${e.message}`); tally.flagged++; continue; }
  const c = classify(p.name, res, p);
  // Following the page's advice on a liability hint ("or press Flip signs") on a deposit account counts as silent
  // when it turns green with wrong signs.
  let after = null;
  if (res.kind === 'statement' && res.liabilityHint && p.kind === 'bank') { after = classify(p.name, res, p, { flipAfterHint: true }); if (after.cls === 'silent') c.cls = 'silent'; }
  tally[c.cls]++;
  console.log(`${c.cls.toUpperCase().padEnd(8)} ${p.name.padEnd(36)} verdict=${c.verdict} card=${c.card} hint=${!!c.hint} "${(c.text || '').slice(0, 110)}"${c.errs.length ? ' ERRS ' + c.errs.join('; ') : ''}${c.dateErrs.length ? ' DATES ' + c.dateErrs.join('; ') : ''}`);
  // Following the page's advice on a liability hint ("or press Flip signs") on something that is not a loan or card.
  if (after) console.log(`         after Flip signs (as the amber note suggests): ${after.cls} verdict=${after.verdict}${after.errs.length ? ' ERRS ' + after.errs.join('; ') : ''}`);
}
console.log(`cert19: ${tally.correct} correct, ${tally.flagged} flagged, ${tally.silent} silent`);
