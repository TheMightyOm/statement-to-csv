// Gate for certifier-32 probes: no silent failures, at least 42 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert32.txt', import.meta.url), 'utf8');
const m = a.match(/cert32: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert32 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 42) process.exitCode = 1;
