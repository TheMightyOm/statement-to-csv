// Gate for certifier-46 probes: no silent failures, at least 28 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert46.txt', import.meta.url), 'utf8');
const m = a.match(/cert46: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert46 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 28) process.exitCode = 1;
