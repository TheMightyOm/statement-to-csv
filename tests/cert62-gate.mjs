// Gate for certifier-62 probes: at least 31 correct, and no silent failure.
import fs from 'fs';
const KNOWN = [];
const a = fs.readFileSync(new URL('./.out/cert62.txt', import.meta.url), 'utf8');
const m = a.match(/cert62: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []).filter(x => !KNOWN.includes(x.split(' ')[1]));
console.log('cert62 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 31) process.exitCode = 1;
