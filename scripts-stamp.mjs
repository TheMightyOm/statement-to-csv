// Build: copy the parser and verdict into docs/ and stamp script URLs with a content hash,
// so a deploy never mixes cached old files with new ones.
import fs from 'fs'; import crypto from 'crypto';
fs.copyFileSync('src/parse.js', 'docs/parse.js'); fs.copyFileSync('src/verdict.js', 'docs/verdict.js'); fs.copyFileSync('src/journal.js', 'docs/journal.js');
const h = crypto.createHash('sha1').update(['docs/style.css', 'docs/app.js', 'docs/parse.js', 'docs/verdict.js', 'docs/journal.js', 'docs/vendor/pdf.min.mjs'].map(f => fs.readFileSync(f, 'utf8').replace(/\?v=[0-9a-f]{8}/g, '')).join('')).digest('hex').slice(0, 8);
const stamp = (file, re) => fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(re, (m, a) => `${a}?v=${h}`));
stamp('docs/index.html', /(app\.js|style\.css)(?:\?v=[0-9a-f]{8})?/g);
stamp('docs/app.js', /(\.\/(?:parse|verdict|journal)\.js|\.\/vendor\/pdf(?:\.worker)?\.min\.mjs)(?:\?v=[0-9a-f]{8})?/g);
// verdict.js imports parse.js; keep both copies identical to src for the build check, so only stamp the docs copy's import
stamp('docs/verdict.js', /(\.\/parse\.js)(?:\?v=[0-9a-f]{8})?/g);
console.log('stamped ' + h);
