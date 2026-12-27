// Gate for certifier-16 probes: no silent failures, at least 19 correct.
import fs from 'fs';
const a = fs.readFileSync(new URL('./.out/cert16.txt', import.meta.url), 'utf8');
const m = a.match(/cert16: (\d+) correct, (\d+) correct-not-green, (\d+) flagged, (\d+) silent/);
console.log('cert16 probes: ' + (m ? m[0] : 'no summary'));
if (!m || +m[4] || +m[1] + +m[2] < 19) process.exitCode = 1; // since round 17 loans and credit lines are correct but amber (sign-convention note)
