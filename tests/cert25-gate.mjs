// Gate for certifier-25 probes: no silent failures, at least 38 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert25.txt', import.meta.url), 'utf8');
const m = a.match(/cert25: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert25 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 38) process.exitCode = 1;
