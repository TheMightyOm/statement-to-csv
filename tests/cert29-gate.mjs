// Gate for certifier-29 probes: no silent failures, at least 27 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert29.txt', import.meta.url), 'utf8');
const m = a.match(/cert29: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert29 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 27) process.exitCode = 1;
