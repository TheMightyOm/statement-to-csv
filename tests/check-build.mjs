// The site serves docs/parse.js; it must be identical to src/parse.js (run `npm run build`).
import fs from 'fs';
const a = fs.readFileSync(new URL('../src/parse.js', import.meta.url), 'utf8'), b = fs.readFileSync(new URL('../docs/parse.js', import.meta.url), 'utf8');
const va = fs.readFileSync(new URL('../src/verdict.js', import.meta.url), 'utf8'), vb = fs.readFileSync(new URL('../docs/verdict.js', import.meta.url), 'utf8').replace(/\?v=[0-9a-f]{8}/g, '');
const ja = fs.readFileSync(new URL('../src/journal.js', import.meta.url), 'utf8'), jb = fs.readFileSync(new URL('../docs/journal.js', import.meta.url), 'utf8');
if (a !== b || va !== vb || ja !== jb) { console.log('FAIL docs/parse.js is out of date: run npm run build'); process.exitCode = 1; } else console.log('build check: docs/parse.js matches src/parse.js');
