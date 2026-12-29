// Gate for certifier-53 probes: at least 37 correct, and no silent failure apart from two known ones.
// Known: an overdrawn balance printed with nothing that says so, and a fee and its refund both worded "Total ...".
import fs from 'fs';
const KNOWN = ['edge-business-account-overdrawn-amount-printed-without-any-mark', 'edge-uk-card-undated-fee-line-worded-total-and-its-refund-cr'];
const a = fs.readFileSync(new URL('./.out/cert53.txt', import.meta.url), 'utf8');
const m = a.match(/cert53: (\d+) correct, (\d+) flagged, (\d+) silent/);
const silent = (a.match(/^silent \S+/gm) || []).filter(x => !KNOWN.includes(x.split(' ')[1]));
console.log('cert53 probes: ' + (m ? m[0] : 'no summary') + (silent.length ? ' NEW: ' + silent.join(', ') : ''));
if (!m || silent.length || +m[1] < 37) process.exitCode = 1;
