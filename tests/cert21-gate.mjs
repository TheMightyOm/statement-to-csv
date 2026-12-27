// Gate for certifier-21 probes: no silent failures, at least 28 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert21.txt', import.meta.url), 'utf8');
const m = a.match(/cert21: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert21 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 28) process.exitCode = 1;
