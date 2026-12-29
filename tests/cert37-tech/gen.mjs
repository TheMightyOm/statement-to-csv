// Writes each probe statement as HTML and prints it to a text PDF with headless Chrome.
import fs from 'fs'; import { execFileSync } from 'child_process';
import { cases } from './cases.mjs';
const dir = new URL('.', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];
for (const c of cases) {
  if (only && c.name !== only) continue;
  const h = `${dir}html/${c.name}.html`, p = `${dir}pdf/${c.name}.pdf`;
  fs.writeFileSync(h, c.html);
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, `file://${h}`], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  console.log('wrote', c.name);
}
