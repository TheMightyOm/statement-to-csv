// Gate for certifier-41 probes: no silent failures, at least 31 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert41.txt', import.meta.url), 'utf8');
const m = a.match(/cert41: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert41 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 31) process.exitCode = 1;
