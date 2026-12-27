import * as pdfjsLib from './vendor/pdf.min.mjs';
import { parseStatement, toCSV, tableToCSV, checkBalances, parseAmount, parseDate } from './parse.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';
// Start the PDF worker now, so the page keeps working if the connection drops after it loads.
const worker = new pdfjsLib.PDFWorker({ name: 'statement-to-csv' });

const $ = id => document.getElementById(id);
const fmt = v => v == null ? '' : (v < 0 ? '\u2212' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const state = { name: 'statement', bytes: null, pages: null, opts: {}, res: null, txns: [], opening: null, closing: null, newestFirst: false, flipped: false, generic: null, mismatch: new Set(), loadId: 0 };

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
    state.pages = pages; state.opts = {};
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
  state.opening = res.opening; state.closing = res.closing; state.newestFirst = res.newestFirst; state.flipped = false;
  $('flip').setAttribute('aria-pressed', 'false');
  $('open-in').value = res.opening == null ? '' : res.opening.toFixed(2);
  $('close-in').value = res.closing == null ? '' : res.closing.toFixed(2);
  for (const id of ['open-in', 'close-in']) $(id).classList.remove('bad-input');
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
  // Date order (only matters for numeric dates like 03/04)
  if (r.numericDates) {
  const order = el('label', '', 'Dates read as ');
  const sel = el('select'); sel.id = 'order-sel';
  for (const [v, t] of [['MDY', 'month/day (US)'], ['DMY', 'day/month (UK)']]) { const o = el('option', '', t); o.value = v; sel.append(o); }
  sel.value = r.dateOrder;
  sel.addEventListener('change', () => reparse({ dateOrder: sel.value }));
  order.append(sel);
  box.append(order);
  }
  // Year
  if (r.year && r.year.assumed) {
    const yl = el('label', '', r.year.source === 'period' ? 'Year from the statement period, latest ' : 'Year assumed, latest ');
    const yi = el('input'); yi.id = 'year-in'; yi.inputMode = 'numeric'; yi.value = String(Math.max(...state.txns.map(t => +t.date.slice(0, 4))));
    yi.setAttribute('aria-label', 'Year of the latest transaction');
    yi.addEventListener('change', () => { const y = +yi.value; if (y >= 1990 && y <= 2099) reparse({ year: y }); else status(`"${yi.value}" isn't a year between 1990 and 2099.`, true); });
    yl.append(yi);
    box.append(yl);
  }
  if (r.dateOrderGuessed) {
    const p = el('p', 'warn-inline', "This statement's dates could be month/day or day/month. Check a few dates against your statement and switch if needed.");
    box.append(p);
  }
  // Unread lines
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
  const res = parseStatement(state.pages, state.opts);
  show(res, false);
  status('Re-read the statement with your setting. Any edits you made were reset.');
}

function renderSummary() {
  const c = checkBalances(state.txns, state.opening, state.closing, state.newestFirst);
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

  const note = $('check-note');
  note.className = 'check-note';
  const unread = state.res.unread?.length ? ` ${state.res.unread.length} unread line${state.res.unread.length === 1 ? '' : 's'} may explain it.` : '';
  if (c.hasBalance && c.checked) {
    if (!c.mismatches.length) { note.textContent = `All ${c.checked} printed balances match the running total.`; note.classList.add('good'); }
    else if (c.mismatches.length === c.checked && c.checked > 1) { note.textContent = `None of the printed balances match. The signs may be reversed: try Flip signs.`; note.classList.add('warn'); }
    else { note.textContent = `${c.mismatches.length} row${c.mismatches.length === 1 ? " doesn't" : "s don't"} match the running balance. They're marked below: check the amount and its sign, or a row above it may be missing.${unread}`; note.classList.add('warn'); }
  } else if (c.totalCheck === true) {
    note.textContent = 'The transactions add up to the closing balance. This statement has no running balance column, so rows are not checked one by one.'; note.classList.add('good');
  } else if (c.totalCheck === false) {
    const flippedOk = Math.abs(state.opening - c.sum - state.closing) < 0.005;
    note.textContent = flippedOk
      ? "The total matches the closing balance only with every sign reversed: use Flip signs."
      : `The transactions don't add up to the closing balance. A row may be missing or have the wrong sign. Compare with your statement before importing.${unread}`;
    note.classList.add('warn');
  } else {
    note.textContent = "This statement has no running balance, and its opening and closing balances weren't found. Enter them below to check the total.";
  }
  if (!c.hasBalance && state.txns.some(x => /payment|thank you/i.test(x.description))) {
    note.textContent += ' Card statement? Charges are kept as printed. QuickBooks and Xero usually expect charges as negative amounts: use Flip signs if yours are positive.';
  }
  state.mismatch = new Set(c.mismatches);
}

function renderTable() {
  const t = $('table'); t.replaceChildren();
  const hasBal = state.txns.some(x => x.balance != null);
  const head = el('tr');
  head.append(el('th', 'n', '#'), el('th', '', 'Date'), el('th', '', 'Description'), el('th', 'n', 'Amount'));
  if (hasBal) head.append(el('th', 'n', 'Balance'));
  head.append(el('th', '', el('span', 'sr', 'Remove')));
  t.append(el('thead', '', head));
  const body = el('tbody');
  state.txns.forEach((x, i) => {
    const bad = state.mismatch.has(i);
    const tr = el('tr', bad ? 'mismatch' : '');
    const idx = el('td', 'idx n', String(i + 1));
    if (bad) idx.append(el('span', 'sr', ' (balance does not match)'));
    tr.append(idx);
    tr.append(edit('date', x.date, i, 'date'), edit('description', x.description, i, ''), edit('amount', fmt(x.amount), i, 'n'));
    if (hasBal) tr.append(el('td', 'n', fmt(x.balance)));
    const del = el('td', 'del'); const b = el('button', '', '\u00d7'); b.type = 'button'; b.title = 'Remove this row'; b.setAttribute('aria-label', `Remove row ${i + 1}`);
    b.addEventListener('click', () => {
      const [row] = state.txns.splice(i, 1); renderAll();
      status(`Removed row ${i + 1}.`, false, { label: 'Undo', run: () => { state.txns.splice(i, 0, row); renderAll(); status(`Restored row ${i + 1}.`); } });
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
  td.setAttribute('role', 'textbox');
  td.setAttribute('aria-label', `${field} of row ${i + 1}`);
  td.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); td.blur(); } if (e.key === 'Escape') { td.textContent = text; td.blur(); } });
  td.addEventListener('blur', () => {
    const v = td.textContent.trim();
    if (v === text) return;
    const x = state.txns[i];
    if (field === 'amount') {
      const a = parseAmount(v.replace(/\u2212/g, '-'));
      if (!a) { td.textContent = text; status(`"${v}" isn't an amount, so the previous value was kept. Use a number with two decimals, like -12.50.`, true); return; }
      x.amount = a.mark === 'DR' ? -Math.abs(a.value) : a.mark === 'CR' ? Math.abs(a.value) : a.value;
    } else if (field === 'date') {
      const d = parseDate(v, state.res.dateOrder);
      if (!d || !d.y) { td.textContent = text; status(`"${v}" isn't a full date, so the previous date was kept. Use 2026-12-31.`, true); return; }
      x.date = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    } else x.description = v;
    status('Saved your change.');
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
$('flip').addEventListener('click', () => {
  state.flipped = !state.flipped;
  $('flip').setAttribute('aria-pressed', String(state.flipped));
  for (const x of state.txns) x.amount = -x.amount;
  renderAll();
  status(state.flipped ? 'Signs flipped: money in and money out are swapped.' : 'Signs restored.');
});
for (const [id, key] of [['open-in', 'opening'], ['close-in', 'closing']]) {
  $(id).addEventListener('change', e => {
    const v = e.target.value.trim().replace(/\u2212/g, '-');
    const a = v ? parseAmount(v) || (/^-?\d+$/.test(v) ? { value: +v } : null) : null;
    const bad = !!(v && !a);
    e.target.classList.toggle('bad-input', bad);
    e.target.toggleAttribute('aria-invalid', bad);
    if (bad) { status(`"${v}" isn't an amount. Use a number like 1250.00.`, true); return; }
    state[key] = a ? a.value : null;
    renderSummary(); renderTable();
  });
}
function syncDateControl() {
  const qb = $('format').value === 'quickbooks';
  $('datefmt').disabled = qb;
  $('date-note').hidden = !qb;
}
$('format').addEventListener('change', syncDateControl);
$('download').addEventListener('click', () => {
  const f = $('format').value;
  const csv = toCSV(state.txns, f, $('datefmt').value);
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
