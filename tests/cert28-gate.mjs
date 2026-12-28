// Gate for certifier-28 probes: no silent failures, at least 30 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert28.txt', import.meta.url), 'utf8');
const m = a.match(/cert28: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert28 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 30) process.exitCode = 1;
