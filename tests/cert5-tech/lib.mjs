// cert5-tech helpers: build statement HTML with known truth, and classify results like the page does.
export const us = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = v => { // Indian lakh grouping
  const [i, d] = Math.abs(v).toFixed(2).split('.');
  const last3 = i.slice(-3), rest = i.slice(0, -3);
  return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d;
};
export const r2 = v => Math.round(v * 100) / 100;

const CSS = `@page { size: Letter; margin: 0.5in; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; color: #111; }
h1 { font-size: 14pt; margin: 0 0 4px; } h2 { font-size: 10.5pt; margin: 14px 0 4px; }
p { margin: 2px 0; }
table { border-collapse: collapse; width: 100%; margin-top: 4px; }
th { text-align: left; font-weight: bold; border-bottom: 1px solid #444; padding: 3px 6px; }
td { padding: 3px 6px; vertical-align: top; }
th.r, td.r { text-align: right; }
.sum td { padding: 2px 6px; }
.small { font-size: 7.5pt; color: #444; }`;

// spec: { title, intro: [html lines], blocks: [{ h2?, cols: [[label, cls, width]], rows: [[cells]] } | { html }], foot: [html] }
export function html(spec) {
  const parts = [`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${spec.css || ''}</style></head><body>`];
  parts.push(`<h1>${spec.title}</h1>`);
  for (const l of spec.intro || []) parts.push(l.startsWith('<') ? l : `<p>${l}</p>`);
  for (const b of spec.blocks) {
    if (b.html) { parts.push(b.html); continue; }
    if (b.h2) parts.push(`<h2>${b.h2}</h2>`);
    parts.push('<table><thead><tr>' + b.cols.map(([l, c, w]) => `<th class="${c || ''}"${w ? ` style="width:${w}"` : ''}>${l}</th>`).join('') + '</tr></thead><tbody>');
    for (const r of b.rows) parts.push('<tr>' + r.map((v, i) => `<td class="${b.cols[i][1] || ''}">${v ?? ''}</td>`).join('') + '</tr>');
    parts.push('</tbody></table>');
  }
  for (const l of spec.foot || []) parts.push(`<p class="small">${l}</p>`);
  parts.push('</body></html>');
  return parts.join('\n');
}

// Hand-placed text items, one array per line: [x, text, 'r' for right-aligned]
export function page(lines, startY = 760, cw = 5) {
  const items = []; let y = startY;
  for (const line of lines) { for (const [x, text, align] of line) { const w = text.length * cw; items.push({ str: text, x: align === 'r' ? x - w : x, y, w, h: 10 }); } y -= 14; }
  return { items };
}
