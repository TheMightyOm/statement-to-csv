// Gate for certifier-52 probes: at least 39 correct and no silent failure.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert52.txt', import.meta.url), 'utf8');
const m = a.match(/cert52: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []);
console.log('cert52 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 39) process.exitCode = 1;
