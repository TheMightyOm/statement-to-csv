// Gate for certifier-37 probes: no silent failures, at least 33 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert37.txt', import.meta.url), 'utf8');
const m = a.match(/cert37: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert37 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 33) process.exitCode = 1;
