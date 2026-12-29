// Gate for certifier-50 probes: at least 36 correct and no silent failure.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert50.txt', import.meta.url), 'utf8');
const m = a.match(/cert50: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []);
console.log('cert50 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 36) process.exitCode = 1;
