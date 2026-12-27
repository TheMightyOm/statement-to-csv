import fs from 'fs'; import path from 'path';
import { extractPages } from '../src/extract-node.mjs';
import { parseStatement, toCSV, tableToCSV } from '../src/parse.js';
const dir = new URL('./fixtures/', import.meta.url).pathname;
let fail = 0; const only = process.argv[2];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf') && (!only || f.includes(only)))) {
  const exp = JSON.parse(fs.readFileSync(path.join(dir, f.replace('.pdf', '.json'))));
  const pw = (f.match(/^P\d-password-(\w+)\.pdf$/) || [])[1];
  const pages = await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, f))), pw);
  const r = parseStatement(pages);
  const errs = [];
  if (exp.expect === 'no-text') { if (r.kind !== 'no-text') errs.push('expected no-text, got ' + r.kind); }
  else if (exp.table) {
    const got = r.kind === 'no-rows' ? r.generic : [];
    const gs = JSON.stringify(got), es = JSON.stringify(exp.table);
    if (!gs.includes(JSON.stringify(exp.table[1]))) errs.push('generic table mismatch\n got ' + gs.slice(0, 400) + '\n exp ' + es.slice(0, 200));
  } else {
    if (r.kind !== 'statement') errs.push('kind ' + r.kind);
    const g = r.txns || [];
    if (g.length !== exp.rows.length) errs.push(`rows ${g.length} vs ${exp.rows.length}`);
    for (let i = 0; i < Math.min(g.length, exp.rows.length); i++) {
      const a = g[i], e = exp.rows[i];
      const bad = [];
      if (a.date !== e.date) bad.push(`date ${a.date}!=${e.date}`);
      if (a.description !== e.description) bad.push(`desc "${a.description}"!="${e.description}"`);
      if (Math.abs(a.amount - e.amount) > 0.001) bad.push(`amt ${a.amount}!=${e.amount}`);
      if (exp.has_balance && (e.balance === null ? a.balance !== null : Math.abs((a.balance ?? NaN) - e.balance) > 0.001)) bad.push(`bal ${a.balance}!=${e.balance}`);
      if (bad.length) errs.push(`row ${i}: ` + bad.join('; '));
      if (errs.length > 6) break;
    }
    if (exp.opening != null && r.opening !== exp.opening) errs.push(`opening ${r.opening} vs ${exp.opening}`);
    if (exp.closing != null && Math.abs((r.closing ?? NaN) - exp.closing) > 0.001) errs.push(`closing ${r.closing} vs ${exp.closing}`);
    if (r.check && (r.check.mismatches.length || (exp.opening != null && r.check.totalCheck !== true))) errs.push(`check mismatches=${r.check.mismatches.length} total=${r.check.totalCheck}`);
  }
  console.log((errs.length ? 'FAIL ' : 'PASS ') + f + (errs.length ? '\n  ' + errs.join('\n  ') : ` (${r.txns?.length ?? r.generic?.length ?? 0} rows)`));
  if (errs.length) fail++;
}
process.exit(fail ? 1 : 0);
