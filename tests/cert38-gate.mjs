// Gate for certifier-38 probes: no silent failures, at least 21 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert38.txt', import.meta.url), 'utf8');
const m = a.match(/cert38: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert38 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 21) process.exitCode = 1;
