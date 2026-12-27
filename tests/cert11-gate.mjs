// Gate for certifier-11 probes: no silent failures, at least 30 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert11.txt', import.meta.url), 'utf8');
const m = a.match(/cert11: (\d+) correct, (\d+) flagged, (\d+) green-with-warning, (\d+) silent/);
console.log('cert11 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[4] || +m[1] < 30) process.exitCode = 1;
