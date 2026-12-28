// cert33 probe runner: prints one block per case and a final summary line.
import { cases } from './cases.mjs';
import { printPdf, judge } from './lib.mjs';
const only = process.argv[2];
const counts = { correct: 0, flagged: 0, silent: 0 };
for (const c of cases) {
  if (only && !c.name.includes(only)) continue;
  if (c.html) c.pdf = printPdf(c.name.replace(/^(C\d+)[bcf]-.*/, (m, n) => cases.find(x => x.name.startsWith(n + '-')).name), c.html);
  let r;
  try { r = await judge(c); } catch (e) { r = { name: c.name, cls: 'flagged', lines: ['ERROR ' + e.stack.split('\n').slice(0, 3).join(' ')] }; }
  counts[r.cls]++;
  console.log(`${r.cls.toUpperCase().padEnd(8)} ${r.name}\n  ${r.lines.join('\n  ')}`);
}
// CSV formula-injection and quoting checks on every export format
{
  const { toCSV } = await import('../../src/parse.js');
  const t = [{ date: '2026-11-02', description: '=HYPERLINK("http://x","y")', amount: -5, balance: 1, ref: '+1' }, { date: '2026-11-03', description: '@SUM(A1)', amount: 5, balance: 6, ref: '' }, { date: '2026-11-04', description: '-REFUND, "PART"', amount: 2, balance: 8, ref: '' }, { date: '2026-11-05', description: '\tTAB', amount: 1, balance: 9, ref: '' }];
  const bad = [];
  for (const f of ['standard', 'split', 'quickbooks', 'xero']) for (const line of toCSV(t, f, 'ISO').split('\r\n').slice(1).filter(Boolean)) { const desc = line.split(',').slice(1).join(','); if (/(^|,)"?[=+@\t-][A-Za-z"]/.test(desc.replace(/^[-\d.]+,/, ''))) bad.push(f + ': ' + line); }
  console.log('csv injection check: ' + (bad.length ? 'FAIL ' + bad.join(' | ') : 'ok (formula-leading text cells are prefixed with an apostrophe)'));
  console.log(toCSV(t, 'xero', 'DMY').trim());
}
console.log(`cert33: ${counts.correct} correct, ${counts.flagged} flagged, ${counts.silent} silent`);
