// Generates tests/adversarial3/{html,pdf,expected}. Usage: node tests/adversarial3/gen.mjs [filter]
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import * as US from './cases_us.mjs'; import * as INTL from './cases_intl.mjs'; import * as MORE from './cases_more.mjs';
import { round2 } from './lib.mjs';
const dir = path.dirname(new URL(import.meta.url).pathname);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];
const cases = { ...US, ...INTL, ...MORE };
let n = 0;
for (const [name, fn] of Object.entries(cases)) {
  if (only && !name.includes(only)) continue;
  const c = fn();
  const id = String(++n).padStart(2, '0');
  const base = name;
  const htmlPath = path.join(dir, 'html', base + '.html'), pdfPath = path.join(dir, 'pdf', base + '.pdf');
  fs.writeFileSync(htmlPath, c.html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--print-to-pdf=' + pdfPath, 'file://' + htmlPath], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  const key = t => t.key || (Array.isArray(t.desc) ? t.desc[0] : t.desc).replace(/^[)\s]+/, '').split(/\s+/).slice(0, 2).join(' ');
  const expected = { name, region: c.region, kind: c.kind, notes: c.notes, opening: c.opening, closing: c.closing,
    txns: c.txns.map(t => ({ date: t.d, ...(t.post ? { post: t.post } : {}), amount: round2(t.amt) + 0, desc: key(t), ...(t.optional ? { optional: true } : {}) })) };
  fs.writeFileSync(path.join(dir, 'expected', base + '.json'), JSON.stringify(expected, null, 1));
  console.log('made', base, c.txns.length, 'rows');
}
