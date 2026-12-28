// Gate for certifier-42 probes: no silent failures, at least 25 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert42.txt', import.meta.url), 'utf8');
const m = a.match(/cert42: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert42 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 25) process.exitCode = 1;
