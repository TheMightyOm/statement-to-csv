// Gate for certifier-30 probes: no silent failures, at least 38 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert30.txt', import.meta.url), 'utf8');
const m = a.match(/cert30: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert30 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 38) process.exitCode = 1;
