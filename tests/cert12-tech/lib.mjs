// cert12 probe helpers: build realistic synthetic statements as HTML, print to PDF with headless Chrome.
import fs from 'fs';
import { execFileSync } from 'child_process';
export const DIR = new URL('./', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const money = (v, opt = {}) => {
  const a = Math.abs(v).toLocaleString(opt.lakh ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (opt.cur || '') + a;
};
export const r2 = v => Math.round(v * 100) / 100;

export function page(body, css = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:Letter;margin:0.5in}
body{font-family:Helvetica,Arial,sans-serif;font-size:8.5pt;color:#111}
h1{font-size:14pt;margin:0 0 2px} h2{font-size:10pt;margin:14px 0 4px;text-transform:uppercase}
.muted{color:#555} table{border-collapse:collapse;width:100%} th{text-align:left;border-bottom:1px solid #333;padding:3px 5px;font-size:8pt;vertical-align:bottom}
td{padding:2px 5px;vertical-align:top} .n{text-align:right;white-space:nowrap} .tot td{border-top:1px solid #999;font-weight:bold}
.sum td{padding:1px 6px} .pb{page-break-before:always} .small{font-size:7pt;color:#555}
${css}</style></head><body>${body}
<p class="small">SYNTHETIC TEST DOCUMENT - NOT A REAL BANK - cert12 probe data. Customer service: call the number on your card. Page footer text.</p></body></html>`;
}
export const tr = cells => '<tr>' + cells.map(c => typeof c === 'object' && c !== null ? `<td class="${c.c || ''}">${c.t ?? ''}</td>` : `<td>${c ?? ''}</td>`).join('') + '</tr>';
export const th = cells => '<tr>' + cells.map(c => typeof c === 'object' ? `<th class="${c.c || ''}">${c.t}</th>` : `<th>${c}</th>`).join('') + '</tr>';
export const N = t => ({ t, c: 'n' });

export function build(name, html, expected) {
  fs.mkdirSync(DIR + 'out', { recursive: true });
  const h = DIR + 'out/' + name + '.html', p = DIR + 'out/' + name + '.pdf';
  fs.writeFileSync(h, html);
  fs.writeFileSync(DIR + 'out/' + name + '.json', JSON.stringify(expected, null, 1));
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', '--print-to-pdf=' + p, 'file://' + h], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  return p;
}
