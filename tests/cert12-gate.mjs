// Gate for certifier-12 probes: no silent failures, at least 22 of 24 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert12.txt', import.meta.url), 'utf8');
const m = a.match(/cert12: (\d+) correct, (\d+) flagged, (\d+) green-with-warning, (\d+) silent/);
console.log('cert12 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[4] || +m[1] < 22) process.exitCode = 1;
