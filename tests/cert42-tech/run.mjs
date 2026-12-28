// cert42 probe runner: one line per statement (correct / flagged / SILENT), then a summary line.
// correct = rows and signs right in every judged scenario; flagged = something wrong but never shown green;
// SILENT = a wrong export shown as green "Verified".
import S from './statements.mjs';
import { pdfFor, parseFile, simulate, warnings, r2 } from './lib.mjs';
import hand from './hand.mjs';

const verbose = process.argv.includes('-v');
const only = process.argv.find(a => !a.startsWith('-') && !a.endsWith('.mjs') && a !== process.argv[0]);
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
let nC = 0, nF = 0, nS = 0;

async function judge(st, res) {
  const notes = [];
  if (res.kind !== 'statement') { return { cls: 'flagged', notes: ['kind=' + res.kind] }; }
  const e = st.expect;
  const scen = [];
  if (st.kind === 'card') {
    if (res.looksLikeCard) {
      for (const ch of ['negative', 'positive']) {
        const s = simulate(res, ch);
        const want = ch === 'negative' ? e.map(x => -x) : e;
        const splitOk = same(s.split, e.map(x => -x)); // split: charges are Debit (negative), credits Credit
        scen.push({ name: ch, ok: same(s.std, want) && splitOk, green: s.v.kind === 'good', v: s.v.text, detail: !same(s.std, want) ? `std ${JSON.stringify(s.std)}` : !splitOk ? `split ${JSON.stringify(s.split)}` : '' });
      }
      const sb = simulate(res, 'bank'); notes.push(`bank-answer: ${sb.v.kind}`);
    } else {
      const s = simulate(res, null);
      const ok = same(s.std, e.map(x => -x));
      scen.push({ name: 'no-card-q', ok, green: s.v.kind === 'good', v: s.v.text, detail: ok ? '' : `std ${JSON.stringify(s.std)}` });
    }
  } else {
    const choices = res.looksLikeCard ? ['bank', 'negative', 'positive'] : [null];
    for (const ch of choices) {
      const s = simulate(res, ch);
      let ok = same(s.std, e) && same(s.split, e);
      if (st.kind === 'loan' && !ok && same(s.std, e.map(x => -x)) && s.v.kind !== 'good') ok = 'convention';
      scen.push({ name: ch || 'plain', ok, green: s.v.kind === 'good', v: s.v.text, detail: ok === true ? '' : `std ${JSON.stringify(s.std)}` });
    }
  }
  const silent = scen.filter(s => s.ok !== true && s.green);
  const cls = silent.length ? 'SILENT' : scen.every(s => s.ok === true) ? 'correct' : 'flagged';
  return { cls, scen, notes };
}

const all = [...S.map(s => ({ ...s, file: () => pdfFor(s.name, s.html) })), ...hand];
for (const st of all) {
  if (only && !st.name.includes(only)) continue;
  let res;
  try { res = st.pages ? (await import('../../src/parse.js')).parseStatement(st.pages) : (await parseFile(st.file())).res; }
  catch (err) { console.log(`flagged ${st.name} crashed: ${err.message}`); nF++; continue; }
  const j = await judge(st, res);
  if (j.cls === 'correct') nC++; else if (j.cls === 'flagged') nF++; else nS++;
  const w = res.kind === 'statement' ? warnings(res, res.txns) : [];
  const sc = (j.scen || []).map(s => `[${s.name}: ${s.ok === true ? 'ok' : s.ok || 'WRONG'} ${s.green ? 'GREEN' : 'amber'}${s.ok !== true || verbose ? ' "' + s.v.slice(0, 110) + '"' : ''}${s.detail ? ' ' + s.detail : ''}]`).join(' ');
  console.log(`${j.cls} ${st.name} rows=${res.txns ? res.txns.length : 0}/${st.expect.length} card=${res.looksLikeCard}${res.cardConfidence ? '(' + res.cardConfidence + ')' : ''} liab=${res.liabilityHint} ${sc} ${[...j.notes, ...w].join(', ')}`);
  if (verbose && res.txns) for (const t of res.txns) console.log(`   ${t.date} ${t.amount.toFixed(2).padStart(10)} ${t.balance == null ? '' : t.balance.toFixed(2).padStart(10)}  ${t.description}`);
  if (verbose && res.unread && res.unread.length) console.log('   unread: ' + res.unread.map(u => u.text).join(' | '));
  if (verbose) console.log(`   opening=${res.opening} closing=${res.closing} sub=${res.balancesSubstituted} multi=${res.multiAccount} year=${JSON.stringify(res.year)}`);
}
console.log(`cert42: ${nC} correct, ${nF} flagged, ${nS} silent`);
