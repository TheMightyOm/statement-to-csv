import * as pdfjsLib from './vendor/pdf.min.mjs';
import { parseStatement, toCSV, tableToCSV, checkBalances, parseAmount, parseDate } from './parse.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';
// Start the PDF worker now, so the page keeps working if the connection drops after it loads.
const worker = new pdfjsLib.PDFWorker({ name: 'statement-to-csv' });

const $ = id => document.getElementById(id);
const fmt = v => v == null ? '' : (v < 0 ? '\u2212' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const state = {
  name: 'statement', bytes: null, pages: null, opts: {}, res: null, txns: [], opening: null, closing: null,
  userOpening: undefined, userClosing: undefined, newestFirst: false, flipped: false, cardChoice: null, cardSign: 1,
  generic: null, mismatch: new Set(), loadId: 0, lastRemoved: null,
};

// ---------------------------------------------------------------- file input
$('file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) load(f); });
const drop = $('drop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => {
  const files = [...e.dataTransfer.files];
  if (!files.length) return;
  load(files[0], files.length > 1 ? `One file at a time: converting ${files[0].name}.` : '');
});
$('pw').addEventListener('submit', e => { e.preventDefault(); open(state.loadId, $('pw-input').value); });

function status(msg, err = false, action) {
  const s = $('status'); s.textContent = msg; s.classList.toggle('err', err);
  if (action) { const b = el('button', 'link', action.label); b.type = 'button'; b.addEventListener('click', action.run); s.append(' ', b); }
}

async function load(file, note = '') {
  const id = ++state.loadId;
  $('result').hidden = true; $('generic').hidden = true; $('pw').hidden = true;
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { status(`"${file.name}" isn't a PDF. Choose a .pdf file.`, true); return; }
  if (file.size > 50 * 1024 * 1024) { status('That PDF is over 50 MB. Split it into smaller statements and try again.', true); return; }
  state.name = file.name.replace(/\.pdf$/i, '') || 'statement';
  state.bytes = new Uint8Array(await file.arrayBuffer());
  if (id !== state.loadId) return;
  if (note) status(note);
  open(id);
}

async function open(id, password) {
  status('Reading the PDF on your computer\u2026');
  let doc;
  try {
    // pdf.js may take ownership of the buffer, so give it a copy each time.
    doc = await pdfjsLib.getDocument({ data: state.bytes.slice(), password, worker, isEvalSupported: false, verbosity: 0 }).promise;
  } catch (e) {
    if (id !== state.loadId) return;
    if (e && e.name === 'PasswordException') {
      $('pw').hidden = false; $('pw-input').value = ''; $('pw-input').focus();
      status(e.code === 2 ? 'That password is wrong. Try again.' : '', e.code === 2);
      return;
    }
    status('This file could not be opened as a PDF. It may be damaged. Try downloading the statement again.', true);
    return;
  }
  $('pw').hidden = true;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      pages.push({ items: tc.items.map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) })) });
    }
    await doc.destroy();
    if (id !== state.loadId) return;
    state.pages = pages; state.opts = {}; state.userOpening = undefined; state.userClosing = undefined; state.cardChoice = null;
    show(parseStatement(pages), true);
  } catch (e) {
    status('Something went wrong while reading this PDF. Please report the layout using the link below (without attaching the file).', true);
    console.error(e);
  }
}

// ---------------------------------------------------------------- results
function show(res, fresh) {
  state.res = res;
  if (res.kind === 'no-text') { status("This PDF has no text in it, so it's probably a scan or a photo. This tool reads text-based PDFs, the kind you download from online banking.", true); return; }
  if (res.kind === 'no-rows') {
    state.generic = res.generic;
    if (!res.generic.length) { status('No table of transactions was found in this PDF.', true); return; }
    status(`No transaction table found in ${state.name}.pdf.`);
    renderGeneric(); $('generic').hidden = false; return;
  }
  state.txns = res.txns.map(t => ({ ...t }));
  state.opening = state.userOpening !== undefined ? state.userOpening : res.opening;
  state.closing = state.userClosing !== undefined ? state.userClosing : res.closing;
  state.newestFirst = res.newestFirst;
  state.lastRemoved = null;
  if (state.flipped) for (const x of state.txns) x.amount = -x.amount; // keep a flip across re-reads
  $('flip').setAttribute('aria-pressed', String(state.flipped));
  $('open-in').value = state.opening == null ? '' : state.opening.toFixed(2);
  $('close-in').value = state.closing == null ? '' : state.closing.toFixed(2);
  for (const id of ['open-in', 'close-in']) $(id).classList.remove('bad-input');
  // Credit card statements: the user decides how charges appear in the file.
  $('card-choice').hidden = !res.looksLikeCard;
  $('flip').hidden = !!res.looksLikeCard;
  if (res.looksLikeCard) for (const r of document.querySelectorAll('input[name="charges"]')) r.checked = r.value === state.cardChoice;
  state.cardSign = cardSignFor();
  if (fresh) status(`Read ${state.txns.length} transactions from ${state.name}.pdf.`);
  $('result').hidden = false;
  renderAssumptions();
  renderAll();
  syncDateControl();
  if (fresh) $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function renderAll() { renderSummary(); renderTable(); }

function renderAssumptions() {
  const r = state.res;
  const box = $('assume'); box.replaceChildren();
  if (r.numericDates) {
    const order = el('label', '', 'Dates read as ');
    const sel = el('select'); sel.id = 'order-sel';
    for (const [v, t] of [['MDY', 'month/day (US)'], ['DMY', 'day/month (UK)']]) { const o = el('option', '', t); o.value = v; sel.append(o); }
    sel.value = r.dateOrder;
    sel.addEventListener('change', () => reparse({ dateOrder: sel.value }));
    order.append(sel);
    box.append(order);
  }
  if (r.year && r.year.assumed) {
    const yl = el('label', '', r.year.source === 'period' ? 'Year from the statement period, latest ' : 'Year assumed, latest ');
    const yi = el('input'); yi.id = 'year-in'; yi.inputMode = 'numeric'; yi.value = String(Math.max(...state.txns.map(t => +t.date.slice(0, 4))));
    yi.setAttribute('aria-label', 'Year of the latest transaction');
    yi.addEventListener('change', () => { const y = +yi.value; if (y >= 1990 && y <= 2099) reparse({ year: y }); else status(`"${yi.value}" isn't a year between 1990 and 2099.`, true); });
    yl.append(yi);
    box.append(yl);
  }
  const u = $('unread'); u.replaceChildren();
  if (r.unread && r.unread.length) {
    const sum = el('summary', '', `${r.unread.length} line${r.unread.length === 1 ? '' : 's'} in the table ${r.unread.length === 1 ? "wasn't" : "weren't"} read as transactions. Check them against your statement.`);
    const ul = el('ul');
    for (const x of r.unread.slice(0, 50)) ul.append(el('li', '', `Page ${x.page}: ${x.text}`));
    u.append(sum, ul); u.hidden = false;
  } else u.hidden = true;
}

function reparse(change) {
  state.opts = { ...state.opts, ...change };
  let res;
  try { res = parseStatement(state.pages, state.opts); }
  catch (e) { console.error(e); status('That setting could not be applied to this statement. The previous result is still shown.', true); return; }
  show(res, false);
  status('Re-read the statement with your setting. Row edits and removed rows were reset; balances you typed and Flip signs were kept.');
}

// The verdict: "Verified" only when every row is covered by numbers the statement prints (or the user typed).
function verdictFor(c) {
  const r = state.res;
  const typed = state.userOpening !== undefined || state.userClosing !== undefined;
  const source = typed ? 'the balances you entered' : 'the balances printed on the statement';
  // Money in / money out totals from the statement's summary, recomputed from the current rows.
  let inOut = null;
  if (r.inOut && (r.inOut.in != null || r.inOut.out != null) && !(c.hasBalance && c.checked) && c.totalCheck == null) {
    const pos = state.txns.filter(x => x.amount > 0).reduce((a, x) => a + x.amount, 0), neg = -state.txns.filter(x => x.amount < 0).reduce((a, x) => a + x.amount, 0);
    inOut = (r.inOut.in == null || Math.abs(pos - r.inOut.in) < 0.005) && (r.inOut.out == null || Math.abs(neg - r.inOut.out) < 0.005);
  }
  const problems = [];
  if (c.mismatches.length) problems.push(`${c.mismatches.length} row${c.mismatches.length === 1 ? " doesn't" : "s don't"} match the running balance`);
  if (c.totalCheck === false) problems.push("the rows don't add up to the closing balance");
  if (inOut === false) problems.push(`money in and out don't match the statement's totals (in ${fmt(r.inOut.in)}, out ${fmt(r.inOut.out)})`);
  if (problems.length) return { kind: 'bad', text: 'Check needed: ' + problems.join('; ') + '.' };
  // Running balance with no opening balance: rows before the first printed balance are not covered.
  // Rows up to and including the first printed balance (in date order) can't be checked without an opening balance.
  const withBal = state.txns.map((x, i) => (x.balance != null ? i : -1)).filter(i => i >= 0);
  let uncovered = 0;
  if (c.hasBalance && state.opening == null && c.totalCheck !== true && withBal.length) uncovered = state.newestFirst ? state.txns.length - withBal[withBal.length - 1] : withBal[0] + 1;
  if (c.hasBalance && c.checked && uncovered > 0) return { kind: 'bad', text: `Partly verified: ${uncovered} row${uncovered === 1 ? " can't" : "s can't"} be checked because the opening balance wasn't found. Enter it below to check every row.` };
  if ((c.hasBalance && c.checked) || c.totalCheck === true) return { kind: 'good', text: `Verified: the amounts agree with ${source}.` };
  if (inOut === true) return { kind: 'good', text: "Verified: money in and money out match the totals printed on the statement." };
  return { kind: 'none', text: "Not verified: this statement doesn't print balances or totals that could be found, so the amounts can't be checked. Enter its opening and closing balance below, or compare the total by hand." };
}

function renderSummary() {
  const c = checkBalances(state.txns, state.opening, state.closing, state.newestFirst);
  const r = state.res;
  const eq = $('equation'); eq.replaceChildren();
  const term = (k, v) => { const s = el('span', 'term'); s.append(el('span', 'k', k), el('span', 'v', v)); return s; };
  const n = state.txns.length;
  if (state.opening != null) {
    eq.append(term('Opening', fmt(state.opening)), el('span', 'op', '+'), term(`${n} transaction${n === 1 ? '' : 's'}`, fmt(c.sum)), el('span', 'op', '='), term('Closing', fmt(state.opening + c.sum)));
    if (c.totalCheck === true) eq.append(el('span', 'ok', 'Balances'));
    else if (c.totalCheck === false) eq.append(el('span', 'bad', `Statement says ${fmt(state.closing)}`));
  } else {
    eq.append(term(`${n} transaction${n === 1 ? '' : 's'} total`, fmt(c.sum)));
  }
  const v = verdictFor(c);
  const vp = $('verdict'); vp.textContent = v.text; vp.className = 'verdict ' + v.kind;

  const note = $('check-note');
  note.className = 'check-note';
  note.textContent = '';
  if (c.hasBalance && c.checked) {
    if (!c.mismatches.length) note.textContent = `All ${c.checked} printed balances match the running total.`;
    else if (c.mismatches.length === c.checked && c.checked > 1) note.textContent = 'None of the printed balances match. The signs may be reversed: try Flip signs.';
    else note.textContent = "Mismatched rows are marked below: check the amount and its sign, or a row above may be missing.";
  } else if (c.totalCheck === false) {
    const flippedOk = Math.abs(state.opening - c.sum - state.closing) < 0.005;
    note.textContent = flippedOk ? 'The total matches the closing balance only with every sign reversed: use Flip signs.' : 'A row may be missing or have the wrong sign. Compare with your statement before importing.';
  }

  // Date and coverage warnings: things the balance check cannot see.
  const w = [];
  if (r.badDates) w.push(`${r.badDates} date${r.badDates === 1 ? '' : 's'} couldn't be read as ${r.dateOrder === 'MDY' ? 'month/day' : 'day/month'}. Switch the date order above.`);
  if (r.outOfPeriod) w.push(`${r.outOfPeriod} date${r.outOfPeriod === 1 ? ' falls' : 's fall'} outside the statement period. Check the year and the date order.`);
  const today = new Date().toISOString().slice(0, 10);
  const future = state.txns.filter(x => x.date > today).length;
  if (future) w.push(`${future} date${future === 1 ? ' is' : 's are'} in the future. Check the year.`);
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push("No statement period was found, so the year was guessed. Check it, and change it above if needed.");
  if (r.summarySkipped) w.push(`${r.summarySkipped} row${r.summarySkipped === 1 ? ' was' : 's were'} left out because they repeat rows already listed (a fee or summary table).`);
  if (r.dateOrderGuessed) w.push("These dates could be month/day or day/month. Check a few against your statement.");
  if (r.pendingSkipped) w.push(`${r.pendingSkipped} pending transaction${r.pendingSkipped === 1 ? ' was' : 's were'} left out, because they haven't posted yet.`);
  if (r.unread?.length) w.push(`${r.unread.length} table line${r.unread.length === 1 ? " wasn't" : "s weren't"} read. They're listed above.`);
  const ul = $('warnings'); ul.replaceChildren(...w.map(t => el('li', '', t))); ul.hidden = !w.length;
  state.mismatch = new Set(c.mismatches);
}

function renderTable() {
  const t = $('table'); t.replaceChildren();
  const hasBal = state.txns.some(x => x.balance != null);
  t.classList.toggle('no-bal', !hasBal);
  const head = el('tr');
  head.append(el('th', 'n idx', '#'), el('th', 'date', 'Date'), el('th', 'desc', 'Description'), el('th', 'n amt', 'Amount'));
  if (hasBal) head.append(el('th', 'n bal', 'Balance'));
  head.append(el('th', 'del', el('span', 'sr', 'Remove')));
  t.append(el('thead', '', head));
  const body = el('tbody');
  state.txns.forEach((x, i) => {
    const bad = state.mismatch.has(i);
    const tr = el('tr', bad ? 'mismatch' : '');
    const idx = el('td', 'idx n', String(i + 1));
    if (bad) idx.append(el('span', 'sr', ' (balance does not match)'));
    tr.append(idx);
    tr.append(edit('date', x.date, i, 'date'), edit('description', x.description, i, 'desc'), edit('amount', fmt(x.amount * (state.cardSign || 1)), i, 'n amt'));
    if (hasBal) tr.append(el('td', 'n bal', x.balance == null ? '' : fmt(x.balance)));
    const del = el('td', 'del'); const b = el('button', '', '\u00d7'); b.type = 'button'; b.title = 'Remove this row'; b.setAttribute('aria-label', `Remove row ${i + 1}`);
    b.addEventListener('click', () => {
      const [row] = state.txns.splice(i, 1); state.lastRemoved = { i, row }; renderAll();
      status(`Removed row ${i + 1}.`, false, { label: 'Undo', run: () => { if (!state.lastRemoved) return; state.txns.splice(state.lastRemoved.i, 0, state.lastRemoved.row); state.lastRemoved = null; renderAll(); status(`Restored row ${i + 1}.`); } });
    });
    del.append(b); tr.append(del);
    body.append(tr);
  });
  t.append(body);
}

function edit(field, text, i, cls) {
  const td = el('td', cls, text);
  try { td.contentEditable = 'plaintext-only'; } catch { td.contentEditable = 'true'; }
  if (td.contentEditable !== 'plaintext-only') td.contentEditable = 'true';
  td.spellcheck = false;
  td.setAttribute('aria-label', `${field} of row ${i + 1}`);
  td.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); td.blur(); } if (e.key === 'Escape') { td.textContent = text; td.blur(); } });
  td.addEventListener('blur', e => {
    const v = td.textContent.trim();
    if (v === text) return;
    const x = state.txns[i];
    if (field === 'amount') {
      const a = parseAmount(v.replace(/\u2212/g, '-'));
      if (!a) { td.textContent = text; status(`"${v}" isn't an amount, so the previous value was kept. Use a number with two decimals, like -12.50.`, true); return; }
      x.amount = (a.mark === 'DR' ? -Math.abs(a.value) : a.mark === 'CR' ? Math.abs(a.value) : a.value) * (state.cardSign || 1);
    } else if (field === 'date') {
      const d = parseDate(v, state.res.dateOrder);
      if (!d || !d.y) { td.textContent = text; status(`"${v}" isn't a full date, so the previous date was kept. Use 2026-12-31.`, true); return; }
      x.date = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    } else x.description = v;
    status('Saved your change.');
    // If the click that ended the edit was on a Remove button, don't rebuild the table under it.
    if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('td.del')) { renderSummary(); return; }
    renderAll();
  });
  return td;
}

function renderGeneric() {
  const t = $('gtable'); t.replaceChildren();
  const body = el('tbody');
  for (const row of state.generic) { const tr = el('tr'); row.forEach(v => tr.append(el('td', '', v))); body.append(tr); }
  t.append(body);
}

// ---------------------------------------------------------------- controls
function flipAll() {
  state.flipped = !state.flipped;
  $('flip').setAttribute('aria-pressed', String(state.flipped));
  for (const x of state.txns) x.amount = -x.amount;
  if (state.lastRemoved) state.lastRemoved.row.amount = -state.lastRemoved.row.amount;
}
$('flip').addEventListener('click', () => {
  flipAll();
  renderAll();
  status(state.flipped ? 'Signs flipped: money in and money out are swapped.' : 'Signs restored.');
});

// Card statements: the choice changes how amounts are shown and exported, not the checks, which always
// use the statement's own signs. Charges are the most common kind of row.
function chargesArePositive() {
  // 1. If the rows reconcile with the card's previous and new balance, charges are the positive rows.
  const c = checkBalances(state.txns, state.opening, state.closing, state.newestFirst);
  if (c.totalCheck === true) return true; // a card's balance grows with charges
  // 2. Otherwise payments ("PAYMENT", "THANK YOU", "AUTOPAY", "CREDIT") have the opposite sign to charges.
  const pays = state.txns.filter(x => /payment|thank you|autopay|credit|refund|return/i.test(x.description));
  if (pays.length) return pays.filter(x => x.amount < 0).length >= pays.length / 2;
  // 3. Last resort: charges are the most common kind of row.
  return state.txns.filter(x => x.amount > 0).length >= state.txns.filter(x => x.amount < 0).length;
}
function cardSignFor() {
  if (!state.res.looksLikeCard || !state.cardChoice) return 1;
  return (state.cardChoice === 'negative') === chargesArePositive() ? -1 : 1;
}
for (const r of document.querySelectorAll('input[name="charges"]')) r.addEventListener('change', () => {
  state.cardChoice = r.value; state.cardSign = cardSignFor(); renderTable();
  status(r.value === 'negative' ? 'Card charges will be shown and exported as negative amounts.' : 'Card charges will be shown and exported as positive amounts, as printed.');
});

function readBalanceInput(v) {
  v = v.trim().replace(/\u2212/g, '-');
  if (!v) return { value: null };
  const a = parseAmount(v) || parseAmount(v.replace(/(\d)$/, '$1.00')) || (/^-?[\d,]+$/.test(v) ? { value: +v.replace(/,/g, '') } : null);
  if (!a) return null;
  return { value: a.mark === 'DR' ? -Math.abs(a.value) : a.value };
}
for (const [id, key, user] of [['open-in', 'opening', 'userOpening'], ['close-in', 'closing', 'userClosing']]) {
  $(id).addEventListener('change', e => {
    const a = readBalanceInput(e.target.value);
    e.target.classList.toggle('bad-input', !a);
    e.target.toggleAttribute('aria-invalid', !a);
    if (!a) { status(`"${e.target.value}" isn't an amount. Use a number like 1,250.00.`, true); return; }
    state[key] = a.value; state[user] = a.value;
    renderSummary(); renderTable();
  });
}

function syncDateControl() {
  const f = $('format').value, sel = $('datefmt'), note = $('date-note');
  const iso = sel.querySelector('option[value="ISO"]');
  sel.disabled = f === 'quickbooks';
  iso.disabled = f === 'xero';
  if (f === 'xero' && sel.value === 'ISO') sel.value = state.res && state.res.dateOrder === 'MDY' && !/£|€/.test(JSON.stringify(state.res.inOut || '')) ? 'MDY' : 'DMY';
  note.textContent = f === 'quickbooks' ? 'QuickBooks uses 12/31/2026 dates.' : f === 'xero' ? "Xero needs your organisation's date style: 31/12/2026 (UK, AU, NZ) or 12/31/2026 (US)." : '';
  note.hidden = !note.textContent;
}
$('format').addEventListener('change', syncDateControl);

$('add-row').addEventListener('click', () => {
  const last = state.txns[state.txns.length - 1];
  state.txns.push({ date: last ? last.date : new Date().toISOString().slice(0, 10), description: 'New row', amount: 0, balance: null, ref: '' });
  renderAll();
  const cells = document.querySelectorAll('#table tbody tr:last-child td[contenteditable]');
  if (cells[1]) cells[1].focus();
  status('Added a row at the end. Type its date, description and amount.');
});

$('download').addEventListener('click', () => {
  if (state.res.looksLikeCard && !state.cardChoice) {
    status('Choose how card charges should appear in the file first (above the format box).', true);
    $('card-choice').querySelector('input').focus();
    return;
  }
  const v = $('verdict').classList.contains('bad');
  const blank = state.txns.some(x => x.description === 'New row' || (x.amount === 0 && !x.description));
  if ((v || blank) && !state.downloadAnyway) {
    status(v ? "This result still needs checking (see above). Download it anyway?" : 'A row you added is still blank. Download anyway?', true,
      { label: 'Download anyway', run: () => { state.downloadAnyway = true; $('download').click(); state.downloadAnyway = false; } });
    return;
  }
  const f = $('format').value;
  const sign = state.cardSign || 1;
  const csv = toCSV(state.txns.map(x => ({ ...x, amount: x.amount * sign })), f, $('datefmt').value);
  save(csv, `${state.name}${f === 'standard' ? '' : '-' + f}.csv`, f === 'standard' || f === 'split');
});
$('download-generic').addEventListener('click', () => save(tableToCSV(state.generic), `${state.name}-table.csv`, true));

function save(text, name, bom) {
  const blob = new Blob([bom ? '\ufeff' + text : text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  status(`Downloaded ${name}.`);
}

function el(tag, cls = '', content) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content instanceof Node) e.append(content); else if (content != null) e.textContent = content;
  return e;
}
