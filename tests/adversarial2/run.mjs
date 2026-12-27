// Adversarial tester #2 harness: runs every tests/adversarial2/*.pdf through parseStatement and compares with the
// expected JSON written by make.py. Classifies each layout:
//   PASS     output matches (rows, dates, amounts, signs, balances, opening/closing)
//   MINOR    only description text differs, or an opening/closing that is printed was not found (left blank)
//   SILENT   wrong output, and no balance mismatch, no total mismatch, no unread-lines / date-order warning
//   VISIBLE  wrong output, and the on-page balance check or the total check flags it
//   WARNED   wrong output, flagged only by the unread-lines or date-order warning
//   MISSING  no transactions read (kind no-rows / no-text): the user sees "no table" or the generic table
// Usage: node tests/adversarial2/run.mjs [filter] [--verbose]
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';

const dir = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const only = args.find(a => !a.startsWith('--'));
const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const near = (a, b) => a != null && b != null && Math.abs(a - b) < 0.005;
const results = [];

for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'results.json' && (!only || f.includes(only))).sort()) {
  const exp = JSON.parse(fs.readFileSync(path.join(dir, f)));
  const pdf = path.join(dir, f.replace('.json', '.pdf'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  const r = parseStatement(pages);
  const major = [], minor = [];
  let cls;
  const got = r.txns || [];
  if (r.kind !== 'statement') {
    cls = 'MISSING';
    major.push(`kind=${r.kind}` + (r.generic ? ` (generic table ${r.generic.length} rows)` : ''));
  } else {
    if (got.length !== exp.rows.length) major.push(`row count ${got.length} vs expected ${exp.rows.length}`);
    // multiset of (date, amount): what is missing and what is extra
    const key = t => `${t.date} ${Number(t.amount).toFixed(2)}`;
    const pool = new Map(); for (const t of got) pool.set(key(t), (pool.get(key(t)) || 0) + 1);
    const missing = [];
    for (const t of exp.rows) { const k = key(t); if (pool.get(k)) pool.set(k, pool.get(k) - 1); else missing.push(`${k} ${t.description}`); }
    const extra = []; const pool2 = new Map(); for (const t of exp.rows) pool2.set(key(t), (pool2.get(key(t)) || 0) + 1);
    for (const t of got) { const k = key(t); if (pool2.get(k)) pool2.set(k, pool2.get(k) - 1); else extra.push(`${k} ${t.description}`); }
    if (missing.length) major.push(`expected rows not produced (date amount): ${missing.slice(0, 6).join(' | ')}${missing.length > 6 ? ` ...+${missing.length - 6}` : ''}`);
    if (extra.length) major.push(`rows produced that are wrong/extra: ${extra.slice(0, 6).join(' | ')}${extra.length > 6 ? ` ...+${extra.length - 6}` : ''}`);
    if (got.length === exp.rows.length) {
      const srt = l => exp.order_free ? [...l].sort((x, y) => key(x).localeCompare(key(y))) : l;
      const G = srt(got), E = srt(exp.rows);
      for (let i = 0; i < got.length; i++) {
        const a = G[i], e = E[i];
        if (exp.has_balance && !(e.balance == null ? a.balance == null : near(a.balance, e.balance))) major.push(`row ${i} balance ${a.balance} vs ${e.balance}`);
        if (norm(a.description) !== norm(e.description)) minor.push(`row ${i} desc "${a.description}" vs "${e.description}"`);
      }
    }
    for (const frag of exp.exclude || []) {
      const hit = got.filter(t => t.description.toLowerCase().includes(frag.toLowerCase()));
      if (hit.length) major.push(`excluded item counted: "${frag}" (${hit.length})`);
    }
    for (const k of ['opening', 'closing']) {
      const e = exp[k], a = r[k];
      if (e != null && a == null) minor.push(`${k} not found (expected ${e})`);
      else if (e != null && !near(a, e)) major.push(`${k} ${a} vs expected ${e}`);
      else if (e == null && a != null) major.push(`${k} ${a} read but none is printed`);
    }
    const visible = (r.check?.mismatches?.length || 0) > 0 || r.check?.totalCheck === false;
    const warned = (r.unread?.length || 0) > 0 || r.dateOrderGuessed;
    if (major.length) cls = visible ? 'VISIBLE' : warned ? 'WARNED' : 'SILENT';
    else cls = minor.length ? 'MINOR' : 'PASS';
    r._flags = { visible, warned, mismatches: r.check?.mismatches?.length || 0, checked: r.check?.checked || 0, totalCheck: r.check?.totalCheck ?? null,
      unread: r.unread?.length || 0, dateOrderGuessed: !!r.dateOrderGuessed, flipped: r.flipped, newestFirst: r.newestFirst, year: r.year };
  }
  const res = { name: f.replace('.json', ''), cls, rows: got.length, expected: exp.rows.length, major, minor, flags: r._flags || null,
    unread: (r.unread || []).map(u => u.text), opening: r.opening, closing: r.closing };
  results.push(res);
  const fl = r._flags;
  console.log(`${cls.padEnd(8)} ${res.name}  rows ${got.length}/${exp.rows.length}` + (fl ? `  [balances checked ${fl.checked}, mismatches ${fl.mismatches}, total ${fl.totalCheck}, unread ${fl.unread}${fl.dateOrderGuessed ? ', date-order warning' : ''}${fl.flipped ? ', flipped' : ''}]` : ''));
  for (const x of major.slice(0, verbose ? 99 : 4)) console.log('   ! ' + x);
  for (const x of minor.slice(0, verbose ? 99 : 2)) console.log('   ~ ' + x);
  if (verbose && res.unread.length) console.log('   unread: ' + res.unread.slice(0, 8).join(' || '));
  if (verbose && got.length) for (const t of got.slice(0, 40)) console.log(`     ${t.date} ${String(t.amount).padStart(10)} ${String(t.balance ?? '').padStart(10)}  ${t.description}`);
}
const tally = {}; for (const x of results) tally[x.cls] = (tally[x.cls] || 0) + 1;
console.log('\n' + Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ') + ` of ${results.length}`);
if (!only) fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(results, null, 1));
process.exit(results.some(x => !['PASS', 'MINOR'].includes(x.cls)) ? 1 : 0);
