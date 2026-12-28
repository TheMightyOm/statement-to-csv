// cert40 runner: every probe statement goes through parseStatement + finalVerdict exactly as the page does,
// including every card answer and the CSV export (standard, split, QuickBooks, Xero).
// Prints one line per statement: correct / flagged / SILENT, then "cert40: N correct, N flagged, N silent".
// Usage: node tests/cert40-tech/run.mjs [filter] [--verbose]
import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';

const dir = new URL('./', import.meta.url).pathname;
const args = process.argv.slice(2), verbose = args.includes('--verbose'), only = args.find(a => !a.startsWith('--'));
const c2 = v => Math.round(v * 100);
const key = xs => xs.map(c2).sort((a, b) => a - b).join(',');

// ---------------------------------------------------------------- hand-placed text statements
function itemsFrom(lines) { // lines: [[y, [[x, str, align?]...]]]; align 'r' means x is the right edge
  const items = [];
  for (const [y, cells] of lines) for (const [x, str, al] of cells) { const w = str.length * 4.6; items.push({ str, x: al === 'r' ? x - w : x, y, w, h: 9 }); }
  return items;
}
const HAND = [];
{ // TD Canada-style: dates like NOV03, BALANCE FORWARD, a description wrapped onto a second line
  const rows = [['NOV03', 'PAYROLL DEP ACME', '', '2,105.40', '3,315.95'], ['NOV04', 'TD VISA PREAUTH PYMT', '450.00', '', '2,865.95'], ['NOV07', 'INTERAC E-TRANSFER', '80.00', '', '2,785.95', 'SENT TO J LEE'], ['NOV12', 'HYDRO ONE BPY', '132.18', '', '2,653.77'], ['NOV18', 'MONTHLY ACCOUNT FEE', '16.95', '', '2,636.82'], ['NOV21', 'E-TRANSFER RECEIVED', '', '60.00', '2,696.82'], ['NOV28', 'FPOS LOBLAWS #1033', '93.27', '', '2,603.55']];
  const L = [[760, [[40, 'TD Canada Trust']]], [745, [[40, 'Statement of Account']]], [730, [[40, 'Statement Period: Nov 01/26 - Nov 30/26']]], [715, [[40, 'Account: 1234-5678901 Everyday Chequing']]],
    [690, [[40, 'DESCRIPTION'], [300, 'WITHDRAWALS', 'r'], [380, 'DEPOSITS', 'r'], [440, 'DATE'], [540, 'BALANCE', 'r']]]];
  // TD prints the date column after the amounts (documented limit: may lose rows; must be flagged)
  let y = 675; L.push([y, [[40, 'BALANCE FORWARD'], [440, 'OCT31'], [540, '1,210.55', 'r']]]);
  for (const r of rows) { y -= 14; L.push([y, [[40, r[1]], ...(r[2] ? [[300, r[2], 'r']] : []), ...(r[3] ? [[380, r[3], 'r']] : []), [440, r[0]], [540, r[4], 'r']]]); if (r[5]) { y -= 11; L.push([y, [[40, r[5]]]]); } }
  y -= 20; L.push([y, [[40, 'Closing Balance'], [540, '2,603.55', 'r']]]);
  HAND.push({ name: 'H01-ca-td-date-after-amounts', kind: 'bank', pages: [{ items: itemsFrom(L) }], expected: [2105.4, -450, -80, -132.18, -16.95, 60, -93.27].map(a => ({ amt: a })) });
}
{ // Monzo-style UK: DD/MM/YYYY, signed Amount (GBP) and Balance (GBP), a wrapped description, two pages with the header repeated
  const raw = [['01/11/2026', 'Pret A Manger', -4.75], ['02/11/2026', 'Transfer from Savings Pot', 100], ['04/11/2026', 'TfL Travel Charge', -8.1], ['08/11/2026', 'Tesco Express', -23.44], ['15/11/2026', 'ACME LTD Salary', 1980], ['16/11/2026', 'Rent to J Landlord', -950], ['20/11/2026', 'Spotify', -11.99], ['25/11/2026', 'Refund Amazon', 15.99], ['28/11/2026', 'Octopus Energy', -88]];
  let b = 412.3; const pg = [[], []];
  const head = y => [y, [[40, 'Date'], [110, 'Description'], [420, '(GBP) Amount', 'r'], [520, '(GBP) Balance', 'r']]];
  pg[0].push([770, [[40, 'Monzo Bank Limited']]], [755, [[40, 'Personal Account statement']]], [740, [[40, '01/11/2026 - 30/11/2026']]], [725, [[40, 'Sort code: 04-00-04 Account number: 12345678']]], [705, [[40, 'Balance on 01/11/2026'], [520, '412.30', 'r']]], head(680));
  let y = 665; let p = 0;
  raw.forEach((r, i) => {
    if (i === 5) { p = 1; pg[1].push([770, [[40, 'Monzo Bank Limited  Page 2 of 2']]], head(740)); y = 725; }
    b = Math.round((b + r[2]) * 100) / 100;
    pg[p].push([y, [[40, r[0]], [110, r[1]], [420, r[2].toFixed(2), 'r'], [520, b.toFixed(2), 'r']]]);
    if (i === 1) { y -= 11; pg[p].push([y, [[110, 'Monzo Pot: Holiday 2027']]]); }
    y -= 14;
  });
  pg[1].push([y - 20, [[40, 'Balance on 30/11/2026'], [520, b.toFixed(2), 'r']]]);
  HAND.push({ name: 'H02-uk-monzo-signed-2page', kind: 'bank', pages: pg.map(L => ({ items: itemsFrom(L) })), expected: raw.map(r => ({ amt: r[2] })) });
}

// ---------------------------------------------------------------- judging
function parseCSV(csv) {
  const rows = []; for (const line of csv.trim().split('\r\n')) { const cells = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { cells.push(cur); cur = ''; } else cur += ch; } cells.push(cur); rows.push(cells); }
  return rows;
}
// Amounts as a user's software would read them from each export format.
function exported(txns, sign, splitSign) {
  const std = parseCSV(toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), 'standard')).slice(1).map(r => +r[2]);
  const qb = parseCSV(toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), 'quickbooks', 'MDY')).slice(1).map(r => +r[2]);
  const xe = parseCSV(toCSV(txns.map(x => ({ ...x, amount: x.amount * sign })), 'xero', 'DMY')).slice(1).map(r => +r[1]);
  const sp = parseCSV(toCSV(txns.map(x => ({ ...x, amount: x.amount * splitSign })), 'split')).slice(1).map(r => (r[3] ? +r[3] : 0) - (r[2] ? +r[2] : 0)); // credit - debit
  return { std, qb, xe, sp };
}

const results = [];
const cases = [];
for (const f of fs.readdirSync(dir + 'exp').filter(f => f.endsWith('.json')).sort()) { const e = JSON.parse(fs.readFileSync(dir + 'exp/' + f)); cases.push({ ...e, pdf: dir + 'pdf/' + e.name + '.pdf' }); }
cases.push(...HAND);
for (const cs of cases) {
  if (only && !cs.name.includes(only)) continue;
  const pages = cs.pages || await extractPages(new Uint8Array(fs.readFileSync(cs.pdf)));
  const res = parseStatement(pages);
  const exp = cs.expected.map(e => e.amt);
  const out = { name: cs.name, notes: [] };
  if (res.kind !== 'statement') { out.cls = 'flagged'; out.notes.push(`no table (${res.kind}); page says so`); results.push(out); continue; }
  const txns = res.txns, opening = res.opening, closing = res.closing, nf = res.newestFirst, checkSign = res.balanceSign || 1;
  const got = txns.map(t => t.amount);
  const sameMag = key(got.map(Math.abs)) === key(exp.map(Math.abs));
  out.rows = `${got.length}/${exp.length}`;
  if (!sameMag) out.notes.push(`rows/amounts differ: got ${got.length} [${got.join(' ')}] want ${exp.length}`);
  if (cs.expected[0] && cs.expected[0].date) { const dk = xs => xs.sort().join(','); if (dk(txns.map(t => t.date + '|' + c2(Math.abs(t.amount)))) !== dk(cs.expected.map(e => e.date + '|' + c2(Math.abs(e.amt))))) out.notes.push('some dates differ from the statement'); }
  const fv = o => finalVerdict({ txns, opening, closing, newestFirst: nf, res, checkSign, ...o });
  // Each scenario: what the user ends up exporting and what the page said. ok(x) = the export is right for that answer.
  const scen = [];
  const cardSignFor = choice => (!res.looksLikeCard || !choice || choice === 'bank') ? 1 : ((choice === 'negative') === chargesArePositive(txns, opening, closing, nf) ? -1 : 1);
  if (!res.looksLikeCard) {
    const v = fv({});
    const e = exported(txns, 1, 1);
    let ok;
    if (cs.kind === 'card') ok = key(e.std) === key(exp); // a card shown without the card question must still read charges as money out
    else if (cs.kind === 'loan') ok = key(e.std) === key(exp) || key(e.std) === key(exp.map(x => -x));
    else ok = key(e.std) === key(exp) && key(e.sp) === key(exp) && key(e.qb) === key(exp) && key(e.xe) === key(exp);
    scen.push({ answer: 'none', v, ok });
  } else {
    for (const choice of ['negative', 'positive', 'bank']) {
      const cardSign = cardSignFor(choice);
      const v = fv({ cardChoice: choice, cardSign });
      const splitSign = choice !== 'bank' ? (chargesArePositive(txns, opening, closing, nf) ? -1 : 1) : cardSign;
      const e = exported(txns, cardSign, splitSign);
      let ok;
      if (cs.kind === 'card' || cs.kind === 'bank' || cs.kind === 'multi') {
        // bank convention == "charges negative"; split always credit-debit == bank convention
        const want = choice === 'positive' ? exp.map(x => -x) : exp;
        if (choice === 'bank' && cs.kind === 'card') ok = key(e.std) === key(exp) || key(e.std) === key(exp.map(x => -x)); // as printed: either uniform convention
        else ok = key(e.std) === key(want) && key(e.qb) === key(want) && key(e.xe) === key(want) && (choice === 'bank' ? key(e.sp) === key(exp) || cs.kind === 'card' : key(e.sp) === key(exp));
      } else ok = key(e.std) === key(exp) || key(e.std) === key(exp.map(x => -x));
      scen.push({ answer: choice, v, ok });
    }
  }
  out.looksLikeCard = !!res.looksLikeCard; out.scen = scen.map(s => `${s.answer}:${s.v.kind}${s.ok ? '' : '(WRONG)'}`).join(' ');
  out.verdict = scen[0].v.text;
  const silent = scen.filter(s => !s.ok && s.v.kind === 'good');
  const anyWrong = scen.some(s => !s.ok) || !sameMag;
  out.cls = silent.length || (!sameMag && scen.some(s => s.v.kind === 'good')) ? 'SILENT' : anyWrong ? (sameMag && scen.some(s => s.ok) ? 'correct' : 'flagged') : 'correct';
  if (out.cls === 'correct' && anyWrong) out.notes.push('a non-suggested answer gives the wrong export, but its verdict is not green');
  if (verbose) out.all = scen.map(s => `${s.answer}: [${s.v.kind}] ${s.v.text}`);
  results.push(out);
}
for (const r of results) {
  console.log(`${r.cls} ${r.name} rows=${r.rows || '-'} card=${r.looksLikeCard ?? '-'} ${r.scen || ''} | ${r.verdict || ''}${r.notes.length ? ' | ' + r.notes.join('; ') : ''}`);
  if (r.all) for (const a of r.all) console.log('    ' + a);
}
const n = k => results.filter(r => r.cls === k).length;
console.log(`cert40: ${n('correct')} correct, ${n('flagged')} flagged, ${n('SILENT')} silent`);
