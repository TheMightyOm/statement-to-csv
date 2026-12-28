// Gate for certifier-27 probes: no silent failures, at least 32 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert27.txt', import.meta.url), 'utf8');
const m = a.match(/cert27: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert27 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 32) process.exitCode = 1;
