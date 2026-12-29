// Gate for certifier-51 probes: at least 35 correct and no silent failure.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert51.txt', import.meta.url), 'utf8');
const m = a.match(/cert51: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []);
console.log('cert51 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 35) process.exitCode = 1;
