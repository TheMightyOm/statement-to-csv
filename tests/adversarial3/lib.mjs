// Helpers for adversarial-3 synthetic statements. All names, numbers and accounts are fictitious.
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function fd(iso, style) {
  const [y, m, d] = iso.split('-').map(Number);
  const p = n => String(n).padStart(2, '0');
  const yy = p(y % 100);
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  switch (style) {
    case 'MM/DD': return `${p(m)}/${p(d)}`;
    case 'M/D': return `${m}/${d}`;
    case 'MM/DD/YY': return `${p(m)}/${p(d)}/${yy}`;
    case 'MM/DD/YYYY': return `${p(m)}/${p(d)}/${y}`;
    case 'DD/MM/YY': return `${p(d)}/${p(m)}/${yy}`;
    case 'DD/MM/YYYY': return `${p(d)}/${p(m)}/${y}`;
    case 'DD-MM-YYYY': return `${p(d)}-${p(m)}-${y}`;
    case 'DD-Mon-YY': return `${p(d)}-${MON[m - 1]}-${yy}`;
    case 'DD Mon': return `${p(d)} ${MON[m - 1]}`;
    case 'D Mon': return `${d} ${MON[m - 1]}`;
    case 'DD Mon YY': return `${p(d)} ${MON[m - 1]} ${yy}`;
    case 'DD Mon YYYY': return `${p(d)} ${MON[m - 1]} ${y}`;
    case 'D Mon YYYY': return `${d} ${MON[m - 1]} ${y}`;
    case 'Mon D': return `${MON[m - 1]} ${d}`;
    case 'Mon. D': return `${MON[m - 1]}. ${d}`;
    case 'MON DD': return `${MON[m - 1].toUpperCase()} ${p(d)}`;
    case 'MON D': return `${MON[m - 1].toUpperCase()} ${d}`;
    case 'Mon D, YYYY': return `${MON[m - 1]} ${d}, ${y}`;
    case 'Month D, YYYY': return `${MONTH[m - 1]} ${d}, ${y}`;
    case 'D Month YYYY': return `${d} ${MONTH[m - 1]} ${y}`;
    case 'Dth Mon': return `${ord(d)} ${MON[m - 1]}`;
    case 'YYYY-MM-DD': return iso;
    default: throw new Error('style ' + style);
  }
}

// Money formatting. v is the printed value (sign as the statement prints it).
export function money(v, o = {}) {
  const { cur = '', neg = 'minus', indian = false, sep = true, plus = false } = o;
  const a = Math.abs(v);
  let [i, f] = a.toFixed(2).split('.');
  if (sep) {
    if (indian && i.length > 3) { const last = i.slice(-3); let rest = i.slice(0, -3); rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ','); i = rest + ',' + last; }
    else i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  const body = cur + i + '.' + f;
  if (v < 0) {
    if (neg === 'minus') return '-' + body;
    if (neg === 'minus-after-cur') return cur ? '-' + cur + i + '.' + f : '-' + body;
    if (neg === 'paren') return '(' + body + ')';
    if (neg === 'trail') return body + '-';
    if (neg === 'CR') return body + ' CR';
    if (neg === 'DR') return body + ' DR';
    if (neg === 'D') return body + ' D';
    if (neg === 'Dr') return body + ' Dr';
    if (neg === 'none') return body;
  }
  return (plus && v > 0 ? '+' : '') + body;
}

export const round2 = v => Math.round(v * 100) / 100;

// Attach running balances.
export function withBalances(opening, txns) {
  let b = opening;
  return txns.map(t => { b = round2(b + t.amt); return { ...t, bal: b }; });
}

export function expectedRows(txns, extra = {}) {
  return txns.map(t => ({ date: t.d, amount: round2(t.amt), desc: t.key || (Array.isArray(t.desc) ? t.desc[0] : t.desc).split(' ').slice(0, 2).join(' '), ...(t.optional ? { optional: true } : {}) }));
}

export function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
export function lines(desc) { return (Array.isArray(desc) ? desc : [desc]).map(esc).join('<br>'); }

export function doc({ size = 'Letter', css = '', body, font = 'Helvetica, Arial, sans-serif', fontSize = '9pt' }) {
  const h = size === 'Letter' ? '10.2in' : '27.2cm';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page { size: ${size}; margin: ${size === 'Letter' ? '0.4in 0.5in' : '1.2cm 1.4cm'}; }
* { box-sizing: border-box; }
body { margin: 0; font-family: ${font}; font-size: ${fontSize}; color: #111; }
.page { position: relative; height: ${h}; page-break-after: always; overflow: hidden; }
.page:last-child { page-break-after: auto; }
.foot { position: absolute; bottom: 0; left: 0; right: 0; font-size: 7pt; color: #444; border-top: 0.5pt solid #999; padding-top: 3pt; }
table { border-collapse: collapse; width: 100%; }
th { text-align: left; font-weight: bold; padding: 3pt 5pt; vertical-align: bottom; }
td { padding: 2.5pt 5pt; vertical-align: top; }
.n { text-align: right; white-space: nowrap; }
.r { text-align: right; }
.hdr { border-bottom: 1pt solid #000; }
.sec { font-weight: bold; font-size: 10pt; margin: 10pt 0 3pt; }
.tot td { font-weight: bold; border-top: 0.5pt solid #000; }
.box { border: 0.75pt solid #333; padding: 6pt 8pt; margin: 6pt 0 10pt; }
.box table td { padding: 1.5pt 4pt; }
h1 { font-size: 15pt; margin: 0 0 4pt; } h2 { font-size: 11pt; margin: 8pt 0 4pt; }
.small { font-size: 7.5pt; color: #333; }
${css}
</style></head><body>${body}</body></html>`;
}
