// cert30 technical certification probes. Prints one block per probe and a final summary line.
// Statuses: correct = every judged export matches; flagged = a wrong export, but the verdict is not green;
// silent = a wrong export (rows, amounts or signs) shown as green "Verified".
import fs from 'fs';
import { judge } from './lib.mjs';
import probes from './probes.mjs';
import { parseStatement } from '../../src/parse.js';
import { extractPages } from '../../src/extract-node.mjs';

const all = [...probes];
// PDFs printed from HTML by headless Chrome (see make-pdfs.sh); expectations in pdf/<name>.json
const pdfDir = new URL('./pdf/', import.meta.url).pathname;
if (fs.existsSync(pdfDir)) for (const f of fs.readdirSync(pdfDir).filter(f => f.endsWith('.pdf')).sort()) {
  const spec = JSON.parse(fs.readFileSync(pdfDir + f.replace(/\.pdf$/, '.json'), 'utf8'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdfDir + f)));
  all.push({ ...spec, id: 'H-' + f.replace(/\.pdf$/, ''), res: parseStatement(pages) });
}
const only = process.argv[2];
let correct = 0, flagged = 0, silent = 0;
for (const p of all) {
  if (only && !p.id.includes(only)) continue;
  const r = judge(p);
  console.log(`${r.status.toUpperCase().padEnd(8)} ${r.id}: ${r.desc}`);
  for (const l of r.lines) console.log(l);
  if (r.status === 'correct') correct++; else if (r.status === 'flagged') flagged++; else silent++;
}
console.log(`cert30: ${correct} correct, ${flagged} flagged, ${silent} silent`);
