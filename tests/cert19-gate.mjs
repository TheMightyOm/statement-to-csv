// Gate for certifier-19 probes: no silent failures, at least 23 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert19.txt', import.meta.url), 'utf8');
const m = a.match(/cert19: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert19 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 23) process.exitCode = 1;
