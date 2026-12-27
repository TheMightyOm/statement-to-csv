// Adversarial runner: parse every tests/adversarial/out/*.pdf and compare with its .json.
// Classes: PASS, SILENT (wrong output, balance check green or absent), VISIBLE (check flags it),
// MISSING (no rows found). Usage: node tests/adversarial/run.mjs [filter] [--verbose]
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances } from '../../src/parse.js';

const dir = new URL('./out/', import.meta.url).pathname;
const args = process.argv.slice(2); const verbose = args.includes('--verbose'); const only = args.find(a => !a.startsWith('--'));
const norm = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const normLoose = s => norm(s).replace(/- /g, '-');
const results = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.pdf') && (!only || f.includes(only))).sort()) {
  const exp = JSON.parse(fs.readFileSync(path.join(dir, f.replace('.pdf', '.json'))));
  const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(path.join(dir, f)))));
  const res = { name: exp.name, kind: r.kind, n: r.txns.length, expN: exp.txns.length, errs: [] };
  if (r.kind !== 'statement') {
    res.cls = 'MISSING'; res.errs.push(`kind=${r.kind}, generic rows=${(r.generic || []).length}`);
    results.push(res); continue;
  }
  const c = checkBalances(r.txns, r.opening, r.closing, r.newestFirst);
  res.check = { hasBalance: c.hasBalance, checked: c.checked, mismatches: c.mismatches.length, totalCheck: c.totalCheck, opening: r.opening, closing: r.closing, flipped: r.flipped, newestFirst: r.newestFirst, dateOrder: r.dateOrder, decimalComma: r.decimalComma };
  // card statements: accept either global sign
  let g = r.txns;
  if (exp.sign === 'card') {
    const same = exp.txns.filter((e, i) => g[i] && Math.abs(g[i].amount - e.amount) < 0.001).length;
    const neg = exp.txns.filter((e, i) => g[i] && Math.abs(-g[i].amount - e.amount) < 0.001).length;
    if (neg > same) { g = g.map(t => ({ ...t, amount: -t.amount })); res.note = 'card amounts output with opposite global sign (accepted)'; }
  }
  if (g.length !== exp.txns.length) res.errs.push(`rows ${g.length} vs expected ${exp.txns.length}`);
  const used = new Set();
  let dateErr = 0, amtErr = 0, balErr = 0, descErr = 0;
  // align by index; also report extra / missing rows by matching amount+date
  for (let i = 0; i < Math.max(g.length, exp.txns.length); i++) {
    const a = g[i], e = exp.txns[i];
    if (!a || !e) continue;
    const bad = [];
    if (a.date !== e.date) { bad.push(`date ${a.date} != ${e.date}`); dateErr++; }
    if (Math.abs(a.amount - e.amount) > 0.001) { bad.push(`amount ${a.amount} != ${e.amount}`); amtErr++; }
    if (exp.has_balance && (e.balance == null ? a.balance != null : a.balance == null || Math.abs(a.balance - e.balance) > 0.001)) { bad.push(`balance ${a.balance} != ${e.balance}`); balErr++; }
    const na = norm(a.description), ne = norm(e.description);
    if (na !== ne && normLoose(a.description) === normLoose(e.description)) { res.cosmetic = (res.cosmetic || 0) + 1; }
    else if (na !== ne && !(exp.desc_note && (na.includes(ne) || ne.includes(na) || na.split(' ').sort().join(' ') === ne.split(' ').sort().join(' ')))) { bad.push(`desc "${a.description}" != "${e.description}"`); descErr++; }
    if (bad.length) res.errs.push(`row ${i}: ${bad.join('; ')}`);
  }
  if (exp.opening != null && (r.opening == null || Math.abs(r.opening - exp.opening) > 0.001)) res.errs.push(`opening ${r.opening} vs ${exp.opening}`);
  if (exp.closing != null && (r.closing == null || Math.abs(r.closing - exp.closing) > 0.001)) res.errs.push(`closing ${r.closing} vs ${exp.closing}`);
  res.counts = { dateErr, amtErr, balErr, descErr };
  const flagged = c.mismatches.length > 0 || c.totalCheck === false;
  const warned = (r.unread && r.unread.length > 0) || r.dateOrderGuessed;
  res.unread = (r.unread || []).length; res.dateOrderGuessed = !!r.dateOrderGuessed; res.year = r.year;
  const verified = (c.hasBalance && c.checked > 0 && !c.mismatches.length) || c.totalCheck === true;
  const wrongData = res.errs.some(x => !/^(opening|closing) /.test(x));
  if (!res.errs.length) res.cls = 'PASS';
  else if (!wrongData) res.cls = flagged ? 'VISIBLE (opening/closing only)' : 'PASS*';
  else if (flagged) res.cls = 'VISIBLE';
  else if (warned) res.cls = 'WARNED (' + [res.unread ? res.unread + ' unread lines' : '', res.dateOrderGuessed ? 'date order guessed' : ''].filter(Boolean).join(', ') + ')';
  else res.cls = verified ? 'SILENT (check says OK)' : 'SILENT (unchecked)';
  if (res.cls === 'PASS' && res.cosmetic) res.cls = 'PASS (cosmetic)';
  res.first = r.txns.slice(0, 3);
  results.push(res);
}
for (const r of results) {
  console.log(`${r.cls.padEnd(24)} ${r.name}  rows ${r.n}/${r.expN}` + (r.check ? `  check=${JSON.stringify(r.check)} unread=${r.unread} guessed=${r.dateOrderGuessed} year=${JSON.stringify(r.year)}` : ''));
  for (const e of r.errs.slice(0, verbose ? 99 : 8)) console.log('    ' + e);
  if (r.note) console.log('    note: ' + r.note);
}
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(results, null, 1));
const notPass = results.filter(r => !r.cls.startsWith('PASS'));
console.log(`adversarial: ${results.length - notPass.length}/${results.length} pass`);
if (notPass.length) process.exitCode = 1;
