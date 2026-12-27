// Gate for certifier-16 probes: no silent failures, at least 19 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert16.txt', import.meta.url), 'utf8');
const m = a.match(/cert16: (\d+) correct, (\d+) correct-not-green, (\d+) flagged, (\d+) silent/);
console.log('cert16 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[4] || +m[1] < 19) process.exitCode = 1;
