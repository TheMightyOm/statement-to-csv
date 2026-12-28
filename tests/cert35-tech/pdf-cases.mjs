// Text PDFs printed from HTML with headless Chrome (pdf/*.html -> pdf/*.pdf), read with the same pdf.js extraction.
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
const dir = new URL('./pdf/', import.meta.url).pathname;
const load = async f => extractPages(new Uint8Array(fs.readFileSync(dir + f)));
export async function pdfCases() {
  return [
    { name: 'pdf-us-wells-fargo-like-daily-balance-totals-row', pages: await load('wf.pdf'), truth: { rows: [-54.21, -100, 1756.40, -1200, -89.17, 89.17, -850, 1756.40, -143.08, -200, -10, -514] } },
    { name: 'pdf-uk-monzo-like-signed-fx-line-two-pages', pages: await load('monzo.pdf'), truth: { rows: [-7.20, 1950, -1100, -4.95, -130.50, -100, 100, -38.21, -10.99, -194.75] } },
    { name: 'pdf-us-citi-like-card-boxes-apr-table', pages: await load('citi.pdf'), truth: { card: true, rows: [1204.18, 25, -118.40, -312.66, -98.12, -207.74], printed: [-1204.18, -25, 118.40, 312.66, 98.12, 207.74] } },
  ];
}
