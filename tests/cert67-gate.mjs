// Gate for certifier-67 probes: at least 41 correct, and no silent failure.
import fs from 'fs';
const KNOWN = [];
const a = fs.readFileSync(new URL('./.out/cert67.txt', import.meta.url), 'utf8');
const m = a.match(/cert67: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []).filter(x => !KNOWN.includes(x.split(' ')[1]));
console.log('cert67 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 41) process.exitCode = 1;
