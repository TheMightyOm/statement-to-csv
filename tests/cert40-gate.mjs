// Gate for certifier-40 probes: no silent failures, at least 32 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert40.txt', import.meta.url), 'utf8');
const m = a.match(/cert40: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert40 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 32) process.exitCode = 1;
