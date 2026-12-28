// cert38 technical probes. One line per statement: correct / flagged / SILENT, then a summary line.
// correct = rows, amounts and exported signs right (every card answer and format) and the verdict green;
// flagged = not green (visible), whatever the rows; SILENT = green while rows, amounts or exported signs are wrong.
import fs from 'fs';
import { judge } from './lib.mjs';
import { extractPages } from '../../src/extract-node.mjs';
import { S as S1 } from './statements1.mjs';
import { S as S2 } from './statements2.mjs';
import { S as S3 } from './statements3.mjs';
import { S as S4 } from './statements4.mjs';

const here = new URL('.', import.meta.url).pathname;
const all = [...S1, ...S2, ...S3, ...S4].map(s => ({ ...s, pages: s.build() }));
// Text PDFs printed by headless Chrome from the HTML files in pdf/
const pdfExp = {
  uk_building_society_savings: { amounts: [500, -2000, 1000, -750, 12.30] },
  ca_premier_account_card_box: { amounts: [250, -84.31, 3100, -95, -100, -120.44] },
  us_card_long_repeated_thead: (() => { const j = JSON.parse(fs.readFileSync(here + 'pdf/us_card_long_repeated_thead.json')); return { card: true, amounts: j.amounts.map(x => Math.round(x * 100) / 100), printed: j.printed }; })(),
};
for (const [name, exp] of Object.entries(pdfExp)) all.push({ name: 'pdf_' + name, pages: await extractPages(new Uint8Array(fs.readFileSync(here + 'pdf/' + name + '.pdf'))), exp });

const n = { correct: 0, flagged: 0, SILENT: 0 };
for (const s of all) {
  const r = judge(s.name, s.pages, s.exp);
  let line = r.line;
  if (s.exp.multi && r.res && r.cls === 'correct') line += ' NOTE: several accounts merged under a green verdict';
  if (s.exp.liability && r.cls === 'correct') line += ' NOTE: liability shown green';
  n[r.cls]++;
  console.log(line);
}
console.log(`cert38: ${n.correct} correct, ${n.flagged} flagged, ${n.SILENT} silent`);
