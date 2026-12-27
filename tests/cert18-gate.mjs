// Gate for certifier-18 probes: no silent failures, at least 31 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert18.txt', import.meta.url), 'utf8');
const m = a.match(/cert18: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert18 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 31) process.exitCode = 1;
