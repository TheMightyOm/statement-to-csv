// Gate for certifier-8 probes: 24 PDF statements correct, no silent.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert8.txt', import.meta.url), 'utf8');
const m = a.match(/cert8: (\d+) correct, (\d+) flagged-wrong, (\d+) silent/);
console.log('cert8 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 24) process.exitCode = 1;
