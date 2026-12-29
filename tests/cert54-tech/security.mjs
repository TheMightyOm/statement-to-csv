// cert54: formula-injection checks on every CSV format and the plain-table export.
import { toCSV, tableToCSV } from '../../src/parse.js';
const bad = ['=HYPERLINK("http://x.test","a")', '+1+cmd|calc', '-2+3+cmd', '@SUM(A1)', '\t=1+1', '\u00a0=1+1', '\uff1d1+1', '"=1+1', 'a,b\r\n=1+1', '<img src=x onerror=alert(1)>', 'SHOP;=1+1'];
const tx = bad.map((d, i) => ({ date: '2026-11-02', description: d, ref: d, amount: -1 - i, balance: 5 }));
const parse = s => { const R = [[]]; let c = '', q = false; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { R.at(-1).push(c); c = ''; } else if (ch === '\n') { R.at(-1).push(c.replace(/\r$/, '')); c = ''; R.push([]); } else c += ch; } return R.slice(0, -1); };
let fail = 0;
for (const f of ['standard', 'split', 'quickbooks', 'xero', 'table']) {
  const R = parse(f === 'table' ? tableToCSV(bad.map(b => [b, '-12.00'])) : toCSV(tx, f)), w = R[0].length;
  const live = R.slice(f === 'table' ? 0 : 1).flat().filter(c => /^\s*[=+@\-\uff1d]/.test(c) && !/^-?\d+(\.\d+)?$/.test(c));
  if (live.length || R.some(r => r.length !== w) || R.length !== bad.length + (f === 'table' ? 0 : 1)) { fail++; console.log('FAIL', f, live); } else console.log('ok', f, R.length, 'lines');
}
console.log('semicolon case, unquoted in a semicolon-locale spreadsheet:', toCSV([tx.at(-1)], 'quickbooks').split('\r\n')[1]);
process.exit(fail ? 1 : 0);
