// Gate for adversarial round 3 (45 layouts by an independent tester): no SILENT, at least 38 PASS.
import fs from 'fs';
const out = fs.readFileSync(new URL('./adversarial3/last.txt', import.meta.url), 'utf8').split('\n');
const count = k => out.filter(l => l.startsWith(k)).length;
const pass = count('PASS'), silent = count('SILENT');
console.log(`adversarial3: ${pass}/45 pass, ${silent} silent`);
if (silent || pass < 38) process.exitCode = 1;
