// Gate for certifier-17 probes: no silent failures, at least 23 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert17.txt', import.meta.url), 'utf8');
const m = a.match(/cert17: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert17 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 23) process.exitCode = 1;
