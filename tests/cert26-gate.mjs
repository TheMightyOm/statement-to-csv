// Gate for certifier-26 probes: no silent failures, at least 32 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert26.txt', import.meta.url), 'utf8');
const m = a.match(/cert26: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert26 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 32) process.exitCode = 1;
