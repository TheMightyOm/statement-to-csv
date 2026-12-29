// Gate for certifier-48 probes: at least 36 correct and no silent failure but the known contrived one (undated fees printed as plain text
// away from the amount column, waived in one sum).
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert48.txt', import.meta.url), 'utf8');
const m = a.match(/cert48: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []).filter(x => !x.includes('edge-undated-fees-and-combined-waiver-amounts-in-wrong-place'));
console.log('cert48 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 36) process.exitCode = 1;
