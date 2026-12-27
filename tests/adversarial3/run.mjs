// Adversarial-3 runner. Classifies each layout as PASS / VISIBLE / SILENT / MISSING.
//   PASS    rows, dates, amounts and signs all right
//   VISIBLE something is wrong, but the verdict is "Check needed" / "Not verified" or a warning is shown
//   SILENT  something is wrong while the verdict is "Verified" and no warning is shown
//   MISSING no transactions produced (kind !== 'statement')
// Usage: node tests/adversarial3/run.mjs [filter] [-v]
import fs from 'fs'; import path from 'path';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, checkBalances } from '../../src/parse.js';
const dir = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2), verbose = args.includes('-v'), only = args.find(a => !a.startsWith('-'));
const TODAY = process.env.TODAY || '2026-12-27';
const eq = (a, b) => Math.abs(a - b) < 0.005;

function verdictOf(r) {
  const c = r.check, problems = [];
  if (c.mismatches.length) problems.push(`${c.mismatches.length} balance mismatches`);
  if (c.totalCheck === false) problems.push('total != closing');
  if (r.inOutCheck === false) problems.push('in/out totals differ');
  const checked = (c.hasBalance && c.checked > 0) || c.totalCheck === true || r.inOutCheck === true;
  return { verdict: problems.length ? 'Check needed' : checked ? 'Verified' : 'Not verified', problems };
}
function warningsOf(r) {
  const w = [];
  if (r.badDates) w.push(`badDates=${r.badDates}`);
  if (r.outOfPeriod) w.push(`outOfPeriod=${r.outOfPeriod}`);
  const fut = r.txns.filter(t => t.date > TODAY).length; if (fut) w.push(`future=${fut}`);
  if (r.dateOrderGuessed) w.push('dateOrderGuessed');
  if (r.pendingSkipped) w.push(`pendingSkipped=${r.pendingSkipped}`);
  if (r.unread?.length) w.push(`unread=${r.unread.length}`);
  return w;
}
// The app's card sign rule when the user picks "charges negative" (docs/app.js chargesArePositive/cardSignFor, 2026-12-27 11:32).
function appCardSign(r) {
  const c = checkBalances(r.txns, r.opening, r.closing, r.newestFirst);
  let chargesPositive;
  if (c.totalCheck === true) chargesPositive = true;
  else {
    const pays = r.txns.filter(x => /payment|thank you|autopay|credit|refund|return/i.test(x.description));
    if (pays.length) chargesPositive = pays.filter(x => x.amount < 0).length >= pays.length / 2;
    else chargesPositive = r.txns.filter(x => x.amount > 0).length >= r.txns.filter(x => x.amount < 0).length;
  }
  return chargesPositive ? -1 : 1;
}
// The verdict as the current docs/app.js computes it (adds "Partly verified" and limits the in/out check).
function appVerdict(r) {
  const c = checkBalances(r.txns, r.opening, r.closing, r.newestFirst);
  let inOut = null;
  if (r.inOut && (r.inOut.in != null || r.inOut.out != null) && !(c.hasBalance && c.checked) && c.totalCheck == null) {
    const pos = r.txns.filter(x => x.amount > 0).reduce((a, x) => a + x.amount, 0), neg = -r.txns.filter(x => x.amount < 0).reduce((a, x) => a + x.amount, 0);
    inOut = (r.inOut.in == null || Math.abs(pos - r.inOut.in) < 0.005) && (r.inOut.out == null || Math.abs(neg - r.inOut.out) < 0.005);
  }
  if (c.mismatches.length || c.totalCheck === false || inOut === false) return 'Check needed';
  const withBal = r.txns.map((x, i) => (x.balance != null ? i : -1)).filter(i => i >= 0);
  let uncovered = 0;
  if (c.hasBalance && r.opening == null && c.totalCheck !== true && withBal.length) uncovered = r.newestFirst ? r.txns.length - withBal[withBal.length - 1] : withBal[0] + 1;
  if (c.hasBalance && c.checked && uncovered > 0) return 'Partly verified';
  if ((c.hasBalance && c.checked) || c.totalCheck === true || inOut === true) return 'Verified';
  return 'Not verified';
}

// Match expected rows to output rows: exact, then same amount (date wrong), then same date (amount wrong).
function compare(exp, got) {
  const used = new Set(), pairs = [], errs = [], notes = [];
  const E = exp.map((e, i) => ({ ...e, i }));
  let left = [...E];
  const pass = (pred, tag) => {
    const rest = [];
    for (const e of left) {
      const j = got.findIndex((g, k) => !used.has(k) && pred(e, g));
      if (j < 0) { rest.push(e); continue; }
      used.add(j); pairs.push({ e, g: got[j], j, tag });
    }
    left = rest;
  };
  pass((e, g) => g.date === e.date && eq(g.amount, e.amount), 'ok');
  pass((e, g) => e.post && g.date === e.post && eq(g.amount, e.amount), 'post');
  pass((e, g) => eq(g.amount, e.amount) && Math.abs(Date.parse(g.date) - Date.parse(e.date)) < 400 * 864e5, 'date');
  pass((e, g) => g.date === e.date && eq(Math.abs(g.amount), Math.abs(e.amount)) && !eq(e.amount, 0), 'sign');
  pass((e, g) => g.date === e.date && !eq(g.amount, e.amount) && Math.abs(g.amount - e.amount) < Math.max(1, Math.abs(e.amount)) * 0.5, 'amount');
  for (const p of pairs) {
    if (p.tag === 'post') notes.push(`row ${p.e.i} uses post date ${p.g.date} (trans ${p.e.date})`);
    if (p.tag === 'date') errs.push(`row ${p.e.i} date ${p.g.date} != ${p.e.date} (${p.e.desc})`);
    if (p.tag === 'sign') errs.push(`row ${p.e.i} sign ${p.g.amount} != ${p.e.amount} (${p.e.desc})`);
    if (p.tag === 'amount') errs.push(`row ${p.e.i} amount ${p.g.amount} != ${p.e.amount} (${p.e.desc})`);
    if (!p.g.description.toLowerCase().includes(p.e.desc.toLowerCase())) notes.push(`row ${p.e.i} desc "${p.g.description.slice(0, 70)}" lacks "${p.e.desc}"`);
  }
  for (const e of left) if (!e.optional) errs.push(`missing row ${e.i}: ${e.date} ${e.amount} ${e.desc}`);
  got.forEach((g, k) => { if (!used.has(k)) errs.push(`extra row: ${g.date} ${g.amount} "${g.description.slice(0, 60)}"`); });
  // order: matched output indices should follow expected order
  const seq = pairs.sort((a, b) => a.e.i - b.e.i).map(p => p.j);
  if (seq.some((v, i) => i && v < seq[i - 1])) notes.push('row order differs from the statement');
  return { errs, notes };
}

const files = fs.readdirSync(path.join(dir, 'expected')).filter(f => f.endsWith('.json') && (!only || f.includes(only))).sort();
const results = [];
for (const f of files) {
  const exp = JSON.parse(fs.readFileSync(path.join(dir, 'expected', f)));
  const pdf = path.join(dir, 'pdf', f.replace('.json', '.pdf'));
  const pages = await extractPages(new Uint8Array(fs.readFileSync(pdf)));
  let r;
  try { r = parseStatement(pages); } catch (e) { results.push({ name: exp.name, cls: 'MISSING', detail: 'exception ' + e.message, exp }); continue; }
  if (r.kind !== 'statement') { results.push({ name: exp.name, cls: 'MISSING', detail: `kind=${r.kind}`, exp, r }); continue; }
  const { verdict, problems } = verdictOf(r);
  const warns = warningsOf(r);
  let cmp, sign = 1, cardNote = '';
  if (exp.kind === 'card') {
    const a = compare(exp.txns, r.txns), b = compare(exp.txns, r.txns.map(t => ({ ...t, amount: -t.amount })));
    if (b.errs.length < a.errs.length) { cmp = b; sign = -1; } else cmp = a;
    // What the user actually downloads after choosing "charges negative".
    const cs = appCardSign(r);
    if (r.looksLikeCard) {
      const exported = compare(exp.txns, r.txns.map(t => ({ ...t, amount: t.amount * cs })));
      if (!cmp.errs.length && exported.errs.length) { cmp = { errs: [`app card choice "negative" exports wrong signs (${exported.errs.length} rows): ${exported.errs[0]}`], notes: cmp.notes }; }
      cardNote = `card prompt shown; parser sign ${sign > 0 ? 'money-in +' : 'as printed'}; app export sign x${cs}`;
    } else {
      cardNote = 'card prompt NOT shown';
      if (sign === -1 && !cmp.errs.length) cmp = { errs: ['card not detected and every sign is reversed (charges positive) with no card prompt'], notes: cmp.notes };
    }
  } else cmp = compare(exp.txns, r.txns);
  const wrong = cmp.errs.length > 0;
  const cls = !wrong ? 'PASS' : (verdict === 'Verified' && !warns.length ? 'SILENT' : 'VISIBLE');
  const av = appVerdict(r), appWarn = [...warns];
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) appWarn.push('yearGuessed');
  if (r.summarySkipped) appWarn.push('summarySkipped=' + r.summarySkipped);
  const clsApp = !wrong ? 'PASS' : (av === 'Verified' && !appWarn.length ? 'SILENT' : 'VISIBLE');
  results.push({ name: exp.name, region: exp.region, kind: exp.kind, cls, clsApp, appVerdict: av, appWarn, verdict, problems, warns, errs: cmp.errs, notes: cmp.notes, cardNote, rows: r.txns.length, exp, r,
    opening: r.opening, closing: r.closing });
}

for (const x of results) {
  const tag = x.cls.padEnd(7);
  if (x.cls === 'MISSING') { console.log(`${tag} ${x.name}  ${x.detail}`); continue; }
  console.log(`${tag} ${x.name}${x.clsApp !== x.cls || x.appVerdict !== x.verdict ? ` [app now: ${x.appVerdict}, ${x.clsApp}]` : ''}  verdict=${x.verdict}${x.problems.length ? ' (' + x.problems.join(', ') + ')' : ''} warnings=[${x.warns.join(', ')}] rows=${x.rows}/${x.exp.txns.length} open=${x.opening} close=${x.closing}${x.cardNote ? ' | ' + x.cardNote : ''}`);
  for (const e of x.errs.slice(0, verbose ? 99 : 6)) console.log('     ERR  ' + e);
  if (verbose) for (const n of x.notes) console.log('     note ' + n);
  if (verbose && x.r?.unread?.length) for (const u of x.r.unread) console.log('     unread p' + u.page + ': ' + u.text);
}
const count = k => results.filter(x => x.cls === k).length;
console.log(`\n${results.length} layouts: PASS ${count('PASS')}  VISIBLE ${count('VISIBLE')}  SILENT ${count('SILENT')}  MISSING ${count('MISSING')}`);
const countApp = k => results.filter(x => (x.clsApp || x.cls) === k).length;
console.log(`with the current docs/app.js verdict: PASS ${countApp('PASS')}  VISIBLE ${countApp('VISIBLE')}  SILENT ${countApp('SILENT')}  MISSING ${countApp('MISSING')}`);
if (args.includes('--json')) fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(results.map(({ r, exp, ...x }) => x), null, 1));
