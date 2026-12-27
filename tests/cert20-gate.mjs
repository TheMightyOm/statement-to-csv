// Gate for certifier-20 probes: no silent failures, at least 24 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert20.txt', import.meta.url), 'utf8');
const m = a.match(/cert20: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert20 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 24) process.exitCode = 1;
