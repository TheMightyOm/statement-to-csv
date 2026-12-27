import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
export async function extractPages(data, password) {
  const doc = await getDocument({ data, password, verbosity: 0, isEvalSupported: false }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push({ items: tc.items.map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) })) });
  }
  return pages;
}
