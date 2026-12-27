// Gate for adversarial round 2: no new SILENT failures, and at least 29 of 41 layouts with correct rows.
// a26 / a26b show signs only by colour, which PDF text cannot carry; the app labels them "not verified".
import fs from 'fs';
const r = JSON.parse(fs.readFileSync(new URL('./adversarial2/results.json', import.meta.url)));
const known = new Set(['a26_colour_only_signs', 'a26b_colour_only_signs_no_note']);
const silent = r.filter(x => x.cls.startsWith('SILENT') && !known.has(x.name));
const good = r.filter(x => x.cls.startsWith('PASS') || x.cls.startsWith('MINOR')).length;
console.log(`adversarial2: ${good}/${r.length} correct rows, ${silent.length} new silent`);
if (silent.length || good < 29) process.exitCode = 1;
