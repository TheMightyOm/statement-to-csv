// cert24 helpers: build statement HTML from row lists, so the expected answer comes from the same data.
// Row convention everywhere: amount < 0 is money out of the customer's pocket (bank convention);
// for card statements a charge is negative and a payment positive, which is what the page should export
// after the recommended choice ("Card charges as negative amounts").
export const CSS = `body{font-family:Helvetica,Arial,sans-serif;font-size:9pt;color:#111;margin:0}
@page{size:letter;margin:0.5in}
h1{font-size:14pt;margin:0 0 4px} h2{font-size:10.5pt;margin:14px 0 4px} .muted{color:#555;font-size:8pt}
table{border-collapse:collapse;width:100%;margin-top:6px} th{text-align:left;border-bottom:1px solid #444;padding:3px 5px;font-size:8.5pt;vertical-align:bottom}
td{padding:3px 5px;vertical-align:top} .n{text-align:right;white-space:nowrap} .pb{page-break-before:always}
.box td{padding:1px 5px} .small{font-size:7.5pt;color:#444}`;
export const doc = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const money = (v, o = {}) => {
  const a = Math.abs(v), s = a.toLocaleString(o.indian ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (o.cur || '') + s;
};
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtD(iso, f) {
  const [y, m, d] = iso.split('-').map(Number);
  const p = n => String(n).padStart(2, '0');
  switch (f) {
    case 'MD': return `${p(m)}/${p(d)}`;
    case 'MDY': return `${p(m)}/${p(d)}/${y}`;
    case 'MDYY': return `${p(m)}/${p(d)}/${String(y).slice(2)}`;
    case 'DMY': return `${p(d)}/${p(m)}/${y}`;
    case 'DMYY': return `${p(d)}/${p(m)}/${String(y).slice(2)}`;
    case 'D Mon': return `${d} ${MON[m - 1]}`;
    case 'DD Mon': return `${p(d)} ${MON[m - 1]}`;
    case 'DD Mon YY': return `${p(d)} ${MON[m - 1]} ${String(y).slice(2)}`;
    case 'D Mon YYYY': return `${d} ${MON[m - 1]} ${y}`;
    case 'Mon D': return `${MON[m - 1]} ${d}`;
    case 'DD-Mon-YYYY': return `${p(d)}-${MON[m - 1]}-${y}`;
    default: return iso;
  }
}
// running balances (bank convention: balance moves by +amount; liability: balance moves by -amount)
export function withBalances(rows, opening, liability = false) {
  let b = opening; return rows.map(r => { b = Math.round((b + (liability ? -r.amt : r.amt)) * 100) / 100; return { ...r, bal: b }; });
}
export const sum = rows => Math.round(rows.reduce((a, r) => a + r.amt, 0) * 100) / 100;
export const R = (date, desc, amt, extra = {}) => ({ date, desc, amt, ...extra });
// generic table: cols = [{h, cls, f: row => html}]
export function table(cols, rows, o = {}) {
  const head = `<tr>${cols.map(c => `<th class="${c.cls || ''}" style="${c.w ? 'width:' + c.w : ''}">${c.h}</th>`).join('')}</tr>`;
  const body = rows.map(r => r.raw ? r.raw : `<tr>${cols.map(c => `<td class="${c.cls || ''}">${c.f(r)}</td>`).join('')}</tr>`).join('');
  return `<table${o.style ? ` style="${o.style}"` : ''}>${o.noHead ? '' : head}${body}</table>`;
}
