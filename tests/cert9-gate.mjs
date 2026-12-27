// Gate for certifier-9 probes (60 PDFs): no silent failures, at least 56 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert9.txt', import.meta.url), 'utf8');
const m = a.match(/cert9: (\d+) correct, (\d+) flagged\/wrong-visible, (\d+) silent/);
console.log('cert9 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[3] || +m[1] < 56) process.exitCode = 1;
