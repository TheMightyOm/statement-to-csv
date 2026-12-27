// Gate for certifier-10 probes: no silent failures, at least 25 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert10.txt', import.meta.url), 'utf8');
const m = a.match(/cert10: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert10 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 25) process.exitCode = 1;
