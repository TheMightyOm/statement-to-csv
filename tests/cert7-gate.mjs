// Gate for certifier-7 probes: 25 PDF statements must all be correct, hand-built cases must have no SILENT.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert7.txt', import.meta.url), 'utf8'), b = fs.readFileSync(new URL('./.out/cert7-hand.txt', import.meta.url), 'utf8');
const m = a.match(/cert7: (\d+)\/(\d+) correct, (\d+) silent/), h = b.match(/hand probes: (\d+)\/(\d+) correct, (\d+) silent/);
console.log(`cert7 probes: ${m ? m[0] : 'no summary'}; ${h ? h[0] : 'no hand summary'}`);
if (!m || !h || +m[3] || +h[3] || +m[1] < 25) process.exitCode = 1;
