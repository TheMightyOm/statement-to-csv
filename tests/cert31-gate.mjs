// Gate for certifier-31 probes: no silent failures, at least 74 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert31.txt', import.meta.url), 'utf8');
const m = a.match(/cert31: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert31 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 74) process.exitCode = 1;
