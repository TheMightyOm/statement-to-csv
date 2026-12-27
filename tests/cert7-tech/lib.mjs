// cert7 probe builder: HTML statements (printed to PDF by headless Chrome) with exact expected rows.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const m2 = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); const last3 = i.slice(-3), rest = i.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3 + '.' + d; };
const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;margin:36px;color:#111}
h1{font-size:15pt;margin:0 0 4px} h2{font-size:11pt;margin:16px 0 4px} .hdr p{margin:2px 0}
table{border-collapse:collapse;width:100%;margin-top:4px} th{text-align:left;border-bottom:1px solid #444;padding:3px 6px;font-weight:bold}
td{padding:3px 6px;vertical-align:top} td.r,th.r{text-align:right} .pb{page-break-before:always} .sum td{padding:2px 6px} .small{font-size:8pt;color:#444}`;
// sections: [{ title?, pageBreak?, cols:[{h, r?}], rows:[[...cells]] , after?: html }]
export function html(title, headHtml, sections, footHtml = '') {
  let b = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="hdr">${headHtml}</div>`;
  for (const s of sections) {
    if (s.pageBreak) b += '<div class="pb"></div>';
    if (s.pre) b += s.pre;
    if (s.title) b += `<h2>${esc(s.title)}</h2>`;
    b += '<table><thead><tr>' + s.cols.map(c => `<th${c.r ? ' class="r"' : ''}${c.w ? ` style="width:${c.w}"` : ''}>${esc(c.h)}</th>`).join('') + '</tr></thead><tbody>';
    for (const r of s.rows) b += '<tr>' + r.map((v, i) => `<td${s.cols[i] && s.cols[i].r ? ' class="r"' : ''}>${v == null ? '' : String(v).split('\n').map(esc).join('<br>')}</td>`).join('') + '</tr>';
    b += '</tbody></table>' + (s.after || '');
  }
  return b + footHtml + '</body></html>';
}
