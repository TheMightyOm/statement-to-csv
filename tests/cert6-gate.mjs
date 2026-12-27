// Gate for certifier-6 probes (21 statements): no SILENT failures.
import fs from 'fs';
const out = fs.readFileSync(new URL('./.out/cert6.txt', import.meta.url), 'utf8').split('\n');
const silent = out.filter(l => l.startsWith('SILENT')).length, pass = out.filter(l => l.startsWith('PASS')).length;
console.log(`cert6 probes: ${pass} pass, ${silent} silent`);
if (silent || pass < 20) process.exitCode = 1;
