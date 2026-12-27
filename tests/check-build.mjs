// The site serves docs/parse.js; it must be identical to src/parse.js (run `npm run build`).
import fs from 'fs';
const a = fs.readFileSync(new URL('../src/parse.js', import.meta.url), 'utf8'), b = fs.readFileSync(new URL('../docs/parse.js', import.meta.url), 'utf8');
if (a !== b) { console.log('FAIL docs/parse.js is out of date: run npm run build'); process.exitCode = 1; } else console.log('build check: docs/parse.js matches src/parse.js');
