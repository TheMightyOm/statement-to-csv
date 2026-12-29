// Gate for certifier-44 probes: no silent failures, at least 18 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert44.txt', import.meta.url), 'utf8');
const m = a.match(/cert44: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert44 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 18) process.exitCode = 1;
