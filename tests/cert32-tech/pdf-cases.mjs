// cert32 PDF probes: statements printed to PDF by headless Chrome (make-pdfs.mjs), read with pdf.js like the page.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
const dir = new URL('./pdf/', import.meta.url).pathname;
export default function () {
  if (!fs.existsSync(dir + 'expect.json')) return [];
  return JSON.parse(fs.readFileSync(dir + 'expect.json', 'utf8')).map(async c => ({ ...c, pages: await extractPages(new Uint8Array(fs.readFileSync(dir + c.file))) }));
}
