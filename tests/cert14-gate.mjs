// Gate for certifier-14 probes: no silent failures, at least 25 correct (the single-column HELOC is deliberately flagged, not auto-flipped, since round 15).
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert14.txt', import.meta.url), 'utf8');
const m = a.match(/cert14: (\d+) correct, (\d+) flagged, (\d+) silent/);
console.log('cert14 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 25) process.exitCode = 1;
