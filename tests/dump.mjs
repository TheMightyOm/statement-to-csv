import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';
const data = new Uint8Array(fs.readFileSync(process.argv[2]));
const doc = await getDocument({ data, verbosity: 0 }).promise;
const p = await doc.getPage(+(process.argv[3]||1));
const tc = await p.getTextContent();
for (const it of tc.items.slice(0, +(process.argv[4]||40))) console.log(JSON.stringify({s: it.str, x: +it.transform[4].toFixed(1), y: +it.transform[5].toFixed(1), w: +it.width.toFixed(1), h: +it.height.toFixed(1), eol: it.hasEOL}));
console.log('pages', doc.numPages, 'items', tc.items.length);
