// Gate for certifier-39 probes: no silent failures, at least 19 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert39.txt', import.meta.url), 'utf8');
const m = a.match(/cert39: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert39 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 19) process.exitCode = 1;
