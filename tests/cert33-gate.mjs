// Gate for certifier-33 probes: no silent failures, at least 34 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert33.txt', import.meta.url), 'utf8');
const m = a.match(/cert33: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert33 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 34) process.exitCode = 1;
