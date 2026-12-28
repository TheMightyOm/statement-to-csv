import * as pdfjsLib from './vendor/pdf.min.mjs?v=f07346fd';
import { parseStatement, toCSV, tableToCSV, checkBalances, parseAmount, parseDate } from './parse.js?v=f07346fd';
import { verdict, chargesArePositive as chargesPositive, chargeEvidence, isCardPayment } from './verdict.js?v=f07346fd';

pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs?v=f07346fd';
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
  $('toast').textContent = msg; $('toast').classList.toggle('err', err);
  // An action (Undo) appears beside the message and in the floating copy; the page doesn't scroll and focus stays put.
  // The floating copy is for sighted users only; screen readers get the status line (and its Undo) once.
  if (action) for (const host of [s, $('toast')]) { const b = el('button', 'link', action.label); b.type = 'button'; if (host !== s) b.tabIndex = -1; b.addEventListener('click', () => { action.run(); }); host.append(' ', b); }
  // If the status line above is out of view, show the same message at the bottom of the screen for a few seconds.
  const r = $('status').getBoundingClientRect(), t = $('toast');
  const off = r.bottom < 0 || r.top > innerHeight;
  t.hidden = !off || !msg;
  clearTimeout(status.timer);
  if (off && msg) status.timer = setTimeout(() => { t.hidden = true; }, action ? 9000 : 5000);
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
  let doc, task;
  try {
    // pdf.js may take ownership of the buffer, so give it a copy each time.
    task = pdfjsLib.getDocument({ data: state.bytes.slice(), password, worker, isEvalSupported: false, verbosity: 0 });
    doc = await task.promise;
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
    await task.destroy(); // releases this document; the shared worker stays up
    if (id !== state.loadId) return;
    state.pages = pages; state.opts = {}; state.userOpening = undefined; state.userClosing = undefined; state.cardChoice = null; state.flipped = false;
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
  state.checkSign = (res.balanceSign || 1) * (state.flipped ? -1 : 1);
  state.lastRemoved = null;
  if (state.flipped) for (const x of state.txns) x.amount = -x.amount; // keep a flip across re-reads
  $('flip').setAttribute('aria-pressed', String(state.flipped));
  $('open-in').value = state.opening == null ? '' : state.opening.toFixed(2);
  $('close-in').value = state.closing == null ? '' : state.closing.toFixed(2);
  for (const id of ['open-in', 'close-in']) $(id).classList.remove('bad-input');
  // Credit card statements: the user decides how charges appear in the file.
  $('card-choice').hidden = !res.looksLikeCard;
  $('flip').hidden = !!res.looksLikeCard;
  if (res.looksLikeCard) {
    for (const r of document.querySelectorAll('input[name="charges"]')) r.checked = r.value === state.cardChoice;
    const fs = $('card-choice'), bank = fs.querySelector('input[value="bank"]').closest('label');
    if (res.cardConfidence === 'strong') fs.append(bank); else fs.querySelector('legend').after(bank);
    for (const lab of fs.querySelectorAll('label')) lab.childNodes[1].textContent = lab.childNodes[1].textContent.replace(' Usual for QuickBooks and Xero.', '') + (lab.querySelector('input').value === 'negative' ? ' Usual for QuickBooks and Xero.' : '');
    $('card-q').textContent = res.cardConfidence === 'strong' ? 'This looks like a credit card statement. In the file, card charges should be:' : 'Is this a credit card statement? Choose how amounts should appear in the file:';
  }
  state.cardSign = cardSignFor();
  if (fresh) { $('datefmt').value = $('format').value === 'xero' ? (res.dateOrder === 'DMY' ? 'DMY' : 'MDY') : 'ISO'; status(`Read ${state.txns.length} transaction${state.txns.length === 1 ? '' : 's'} from ${state.name}.pdf.`); }
  $('result').hidden = false;
  for (const x of document.querySelectorAll('.hero .proof, .hero .proof-cap')) x.hidden = true;
  renderAssumptions();
  renderAll();
  syncDateControl();
  if (fresh) $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function renderAll() { renderSummary(); renderTable(); }
function undoRemove() {
  if (!state.lastRemoved) return;
  const { i, row } = state.lastRemoved;
  state.txns.splice(i, 0, row); state.lastRemoved = null; renderAll();
  const b = document.querySelector(`[data-key="${i}:del"]`); if (b) b.focus({ preventScroll: true });
  status(`Restored row ${i + 1}.`);
}
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && state.lastRemoved && !(document.activeElement && document.activeElement.isContentEditable)) { e.preventDefault(); undoRemove(); }
});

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
    const yl = el('label', '', r.year.source === 'user' ? 'Year of the latest transaction (set by you) ' : r.year.source === 'period' ? 'Year of the latest transaction (from the statement period) ' : 'Year of the latest transaction (guessed) ');
    const yi = el('input'); yi.id = 'year-in'; yi.inputMode = 'numeric'; yi.value = String(Math.max(...state.txns.map(t => +t.date.slice(0, 4))));
    yi.setAttribute('aria-label', 'Year of the latest transaction');
    yi.addEventListener('change', () => { const y = +yi.value; if (y >= 1990 && y <= 2099) reparse({ year: y }); else status(`"${yi.value}" isn't a year between 1990 and 2099.`, true); });
    yl.append(yi);
    box.append(yl);
  }
  const u = $('unread'); u.replaceChildren();
  if (r.unread && r.unread.length) {
    const sum = el('summary', '', r.unread.length === 1 ? '1 line in the table wasn\'t read as a transaction. Check it against your statement.' : `${r.unread.length} lines in the table weren't read as transactions. Check them against your statement.`);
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

function renderSummary() {
  const c = checkBalances(state.txns, state.opening, state.closing, state.newestFirst, state.checkSign || 1);
  const r = state.res;
  const eq = $('equation'); eq.replaceChildren();
  const term = (k, v) => { const s = el('span', 'term'); s.append(el('span', 'k', k), el('span', 'v', v)); return s; };
  const n = state.txns.length;
  if (state.opening != null) {
    eq.append(term('Opening', fmt(state.opening)), el('span', 'op', (state.checkSign || 1) * c.sum < 0 ? '\u2212' : '+'), term(`${n} transaction${n === 1 ? '' : 's'}`, fmt(Math.abs(c.sum))), el('span', 'op', '='), term(c.totalCheck === true ? 'Closing' : 'Closing (calculated)', fmt(state.opening + (state.checkSign || 1) * c.sum)));
    if (c.totalCheck === true) eq.append(el('span', 'ok', 'Total matches'));
    else if (c.totalCheck === false) eq.append(el('span', 'bad', `${state.userClosing !== undefined ? 'You entered' : 'Statement says'} ${fmt(state.closing)}`));
  } else {
    eq.append(term(`${n} transaction${n === 1 ? '' : 's'} total`, fmt(c.sum)));
  }
  const v = verdict({ txns: state.txns, opening: state.opening, closing: state.closing, newestFirst: state.newestFirst, res: { ...r, balanceSign: state.checkSign || 1, userFlipped: !!state.flipped }, typed: state.userOpening !== undefined || state.userClosing !== undefined });
  const blank = state.txns.filter(x => x.added && (x.description === 'New row' || !x.description || x.amount === 0)).length;
  if (blank && v.kind !== 'bad') { v.kind = 'bad'; v.text = `Check needed: ${blank === 1 ? 'the row you added is' : blank + ' rows you added are'} still blank.`; }
  // Balances can't check dates: if the dates are in doubt, the result is not shown as green.
  const today0 = new Date().toISOString().slice(0, 10);
  const dateDoubt = r.badDates || r.outOfPeriod || r.dateOrderGuessed || state.txns.some(x => x.date > today0) || (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today'));
  if (v.kind === 'good' && r.looksLikeCard && (r.cardConfidence !== 'strong' || r.bankLike) && state.cardChoice && state.cardChoice !== 'bank' && (state.cardSign || 1) === -1) { v.kind = 'bad'; v.text = "Amounts verified, but your card answer reverses every sign, and this statement may not be a card. If it's a bank account, choose \"It's not a card statement\"."; }
  if (v.kind === 'good' && r.looksLikeCard && state.cardChoice === 'bank' && r.cardConfidence === 'strong' && !r.bankLike) { v.kind = 'bad'; v.text = "Amounts verified as printed, but this looks like a credit card statement: with \"It's not a card statement\" chosen, charges keep the statement's sign. Check that suits your software."; }
  if (v.kind === 'good' && r.looksLikeCard && state.cardChoice && state.cardChoice !== 'bank') {
    // Safety net: a row that reads like a deposit should never carry the charge sign.
    const DEP = /\b(deposit|payroll|salary|direct dep|interest (paid|earned)|dividend|transfer from|mobile deposit)\b/i;
    const chargeSign = chargesPositive(state.txns, state.opening, state.closing, state.newestFirst) ? 1 : -1; // in the table's own signs
    const bad = state.txns.findIndex(x => DEP.test(x.description || '') && !isCardPayment(x.description || '') && Math.sign(x.amount) === chargeSign);
    if (bad >= 0) { v.kind = 'bad'; v.text = `Row ${bad + 1} reads like a deposit but has the charge sign. Check this really is a card statement; if it isn't, choose "It's not a card statement".`; }
  }
  if (v.kind === 'good' && r.looksLikeCard && state.cardChoice && state.cardChoice !== 'bank' && chargeEvidence(state.txns, state.opening, state.closing, state.newestFirst).conflict) { v.kind = 'bad'; v.text = chargeEvidence(state.txns, state.opening, state.closing, state.newestFirst).reason === 'credit' ? 'Check the card charges: this card was in credit at both ends, so the balances can\'t show which way charges go. Compare a charge in the table with your statement.' : "Check the card charges: the statement's balances and its payment rows point different ways. Compare a charge in the table with your statement."; }
  if (v.kind === 'good' && dateDoubt) { v.kind = 'bad'; v.text = 'Amounts verified, but check the dates: see the notes below.'; }
  if (state.flipped && v.kind !== 'good' && !/flipped/i.test(v.text)) v.text += ' Signs are flipped: press Flip signs again to undo.';
  const vp = $('verdict'); vp.textContent = v.text; vp.className = 'verdict ' + v.kind;
  // The total chip is green only when the whole result is: otherwise it would contradict the verdict.
  const chip = eq.querySelector('.ok'); if (chip && v.kind !== 'good') chip.className = 'okplain';
  $('flip').hidden = !!r.looksLikeCard; // always available outside card statements

  const note = $('check-note');
  note.className = 'check-note';
  note.textContent = '';
  if (c.hasBalance && c.checked) {
    if (!c.mismatches.length) note.textContent = (c.checked === 1 ? 'The printed balance matches the running total' : c.checked === 2 ? 'Both printed balances match the running total' : `All ${c.checked} printed balances match the running total`) + (c.totalCheck === false ? ", but the total doesn't reach the closing balance: check the closing figure and any rows after the last balance." : '.');
    else if (c.mismatches.length === c.checked && c.checked > 1) note.textContent = r.looksLikeCard ? 'None of the printed balances match. Compare a few rows with your statement.' : 'None of the printed balances match. Compare a few rows with your statement.';
    else note.textContent = "Mismatched rows are marked below: check the amount and its sign, or a row above may be missing.";
  } else if (c.totalCheck === false) {
    const flippedOk = Math.abs(state.opening - c.sum - state.closing) < 0.005;
    const diff = Math.round((state.closing - state.opening - c.sum) * 100) / 100;
    const suspect = state.txns.findIndex(x => Math.abs(Math.abs(x.amount) * 2 - Math.abs(diff)) < 0.005);
    const missing = state.txns.findIndex(x => Math.abs(Math.abs(x.amount) - Math.abs(diff)) < 0.005);
    const twins = state.txns.map((x, i) => i).filter(i => Math.abs(Math.abs(state.txns[i].amount) * 2 - Math.abs(diff)) < 0.005);
    if (!flippedOk && twins.length > 1) {
      const RF = /\b(refund|return(ed)?|reversal|credit|payment)\b/i;
      const pick = twins.filter(i => RF.test(state.txns[i].description || ''));
      const list = twins.map(i => i + 1).join(', ');
      note.textContent = `The difference (${fmt(diff)}) is twice the amount of rows ${list}: one of them probably has the wrong sign${pick.length === 1 ? ` (row ${pick[0] + 1} reads like a refund or payment)` : ''}. Compare each with your statement.`;
    }
    else if (!flippedOk && suspect >= 0) { note.textContent = `The difference (${fmt(diff)}) is twice row ${suspect + 1}'s amount: that row's sign is probably wrong.`; }
    else if (!flippedOk && missing >= 0) { note.textContent = `The difference (${fmt(diff)}) equals row ${missing + 1}'s amount: check whether that row is doubled or has the wrong sign, or a row of that size is missing.`; }
    else note.textContent = flippedOk && !r.looksLikeCard ? 'The total matches the closing balance only with every sign reversed. Check the opening and closing balances (one may have the wrong sign), then compare a few rows with your statement.' : 'A row may be missing or have the wrong sign. Compare with your statement before importing.';
  }

  // Date and coverage warnings: things the balance check cannot see.
  const w = [];
  if (r.badDates) w.push(`${r.badDates} date${r.badDates === 1 ? '' : 's'} ${r.numericDates ? `couldn't be read as ${r.dateOrder === 'MDY' ? 'month/day' : 'day/month'}. Switch the date order above.` : "couldn't be read. Compare those rows with your statement."}`);
  if (r.outOfPeriod) w.push(`${r.outOfPeriod} date${r.outOfPeriod === 1 ? ' falls' : 's fall'} outside the statement period. Check the year and the date order.`);
  const today = new Date().toISOString().slice(0, 10);
  const future = state.txns.filter(x => x.date > today).length;
  if (future) w.push(`${future} date${future === 1 ? ' is' : 's are'} in the future. Check the year.`);
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push("No statement period was found, so the year was guessed. Check it, and change it above if needed.");
  if (r.summarySkipped) w.push(`${r.summarySkipped} row${r.summarySkipped === 1 ? ' was' : 's were'} left out because they repeat rows already listed (a fee or summary table).`);
  if (r.looksLikeCard && state.cardChoice && state.cardSign === -1) w.push('The summary above uses the statement\'s own signs; the table and the file use your choice for card charges.');
  if (r.dateOrderGuessed) w.push("These dates could be month/day or day/month. Check a few against your statement.");
  if (r.pendingSkipped) w.push(r.pendingSkipped === 1 ? '1 pending transaction was left out, because it hasn\'t posted yet.' : `${r.pendingSkipped} pending transactions were left out, because they haven't posted yet.`);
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
    if (bad) idx.append(el('span', 'flag', ' \u26a0 doesn\'t match'));
    const per = state.res.period; if (per && (x.date < isoOf(per.start, -45) || x.date > isoOf(per.end, 15))) idx.append(el('span', 'flag', ' \u26a0 outside period'));
    tr.append(idx);
    tr.append(edit('date', x.date, i, 'date'), edit('description', x.description, i, 'desc'), edit('amount', fmt(x.amount * (state.cardSign || 1)), i, 'n amt'));
    if (hasBal) tr.append(el('td', 'n bal', x.balance == null ? '' : fmt(x.balance)));
    const del = el('td', 'del'); const b = el('button', '', '\u00d7'); b.type = 'button'; b.title = 'Remove this row'; b.setAttribute('aria-label', `Remove row ${i + 1}`); b.dataset.key = `${i}:del`;
    b.addEventListener('click', () => {
      const [row] = state.txns.splice(i, 1); state.lastRemoved = { i, row }; renderAll();
      const nextBtn = document.querySelector(`[data-key="${Math.min(i, state.txns.length - 1)}:del"]`); (nextBtn || $('add-row')).focus({ preventScroll: true });
      status(`Removed row ${i + 1}. Press Undo or ${/Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl+'}Z to put it back.`, false, { label: 'Undo', run: undoRemove });
    });
    del.append(b); tr.append(del);
    body.append(tr);
  });
  t.append(body);
}

function edit(field, text, i, cls) {
  const td = el('td', cls);
  const box = el('span', 'ed', text);
  try { box.contentEditable = 'plaintext-only'; } catch { box.contentEditable = 'true'; }
  if (box.contentEditable !== 'plaintext-only') box.contentEditable = 'true';
  box.spellcheck = false;
  box.setAttribute('role', 'textbox');
  box.setAttribute('aria-label', `${field} of row ${i + 1}`);
  box.dataset.key = `${i}:${field}`;
  // Spreadsheet-style editing: a freshly focused cell has all its text selected, and the first key typed replaces it.
  const selectAll = () => { if (document.activeElement !== box) return; const r = document.createRange(); r.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
  box.addEventListener('focus', () => { box.dataset.fresh = '1'; selectAll(); setTimeout(selectAll, 0); });
  box.addEventListener('mouseup', () => { if (box.dataset.fresh === '1') { selectAll(); box.dataset.fresh = '2'; } else delete box.dataset.fresh; });
  box.addEventListener('keydown', e => { if (box.dataset.fresh && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { selectAll(); delete box.dataset.fresh; } else if (/^(Arrow|Home|End|Backspace|Delete)/.test(e.key)) delete box.dataset.fresh; });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); state.refocus = box.dataset.key; box.blur(); } if (e.key === 'Escape') { box.textContent = text; box.blur(); } });
  box.addEventListener('blur', e => {
    const v = box.textContent.trim();
    if (v === text) return;
    const x = state.txns[i];
    if (field === 'amount') {
      const vv = v.replace(/\u2212/g, '-').replace(/^(-?[\d,]+)$/, '$1.00');
      const a = parseAmount(vv);
      if (!a) { box.textContent = text; setTimeout(() => box.focus(), 0); status(`"${v}" isn't an amount, so the previous value was kept. Use a number with two decimals, like -12.50.`, true); return; }
      x.amount = (a.mark === 'DR' ? -Math.abs(a.value) : a.mark === 'CR' ? Math.abs(a.value) : a.value) * (state.cardSign || 1);
    } else if (field === 'date') {
      const d = parseDate(v, state.res.dateOrder);
      if (!d || !d.y) { box.textContent = text; setTimeout(() => box.focus(), 0); status(`"${v}" isn't a full date, so the previous date was kept. Use 2026-12-31.`, true); return; }
      x.date = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    } else x.description = v;
    status('Saved your change.');
    let focusKey = (e.relatedTarget && e.relatedTarget.dataset ? e.relatedTarget.dataset.key : null) || state.refocus || null;
    state.refocus = null;
    if (field === 'date' && x.added) { // put an added row where its date belongs
      state.txns.splice(i, 1);
      let at = state.txns.findIndex(y => (state.newestFirst ? y.date < x.date : y.date > x.date));
      if (at < 0) at = state.txns.length;
      state.txns.splice(at, 0, x);
      focusKey = `${at}:description`; // keep the user on the row they're filling in
    }
    renderAll();
    if (focusKey) { const n = document.querySelector(`[data-key="${focusKey}"]`); if (n) { n.focus({ preventScroll: true }); const rg = document.createRange(); rg.selectNodeContents(n); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg); } }
  });
  td.append(box);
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
  state.checkSign = -(state.checkSign || 1); // Flip changes the sign convention; the balance checks stay consistent
}
$('flip').addEventListener('click', () => {
  flipAll();
  renderAll();
  status(state.flipped ? 'Signs flipped: money in and money out are swapped.' : 'Signs restored.');
});

// Card statements: the choice changes how amounts are shown and exported, not the checks, which always
// use the statement's own signs. Charges are the most common kind of row.
function cardSignFor() {
  if (!state.res.looksLikeCard || !state.cardChoice || state.cardChoice === 'bank') return 1;
  return (state.cardChoice === 'negative') === chargesPositive(state.txns, state.opening, state.closing, state.newestFirst) ? -1 : 1;
}
for (const r of document.querySelectorAll('input[name="charges"]')) r.addEventListener('change', () => {
  state.cardChoice = r.value; state.cardSign = cardSignFor(); renderAll();
  if (r.value === 'bank') { status('Every amount will be exported as shown.'); return; }
  const pos = chargesPositive(state.txns, state.opening, state.closing, state.newestFirst);
  const charge = state.txns.find(x => !isCardPayment(x.description) && !/refund|return|reversal|credit/i.test(x.description) && (pos ? x.amount > 0 : x.amount < 0));
  const shown = charge ? charge.amount * state.cardSign : null;
  status(charge ? `In the file, a charge such as "${charge.description.slice(0, 40)}" will be ${fmt(shown)}.` : 'Your choice is applied to the table and the file.');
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
    if (!e.target.value.trim()) { state[user] = undefined; state[key] = key === 'opening' ? state.res.opening : state.res.closing; e.target.value = state[key] == null ? '' : state[key].toFixed(2); e.target.classList.remove('bad-input'); renderSummary(); renderTable(); status('Restored the balance printed on the statement.'); return; }
    const a = readBalanceInput(e.target.value);
    e.target.classList.toggle('bad-input', !a);
    e.target.setAttribute('aria-invalid', String(!a));
    if (!a) { status(`"${e.target.value}" isn't an amount, so the previous figure was kept. Use a number like 1,250.00.`, true); e.target.value = state[key] == null ? '' : state[key].toFixed(2); e.target.classList.remove('bad-input'); e.target.setAttribute('aria-invalid', 'false'); return; }
    state[key] = a.value; state[user] = a.value; state.cardSign = cardSignFor();
    e.target.value = a.value.toFixed(2); // show two decimals
    renderSummary(); renderTable();
    status(`${key === 'opening' ? 'Opening' : 'Closing'} balance set to ${fmt(a.value)}. The check now uses it.`); // replaces any earlier error
  });
}

function syncDateControl() {
  const f = $('format').value, sel = $('datefmt'), note = $('date-note');
  const iso = sel.querySelector('option[value="ISO"]');
  sel.disabled = false;
  iso.disabled = f === 'xero' || f === 'quickbooks';
  if ((f === 'xero' || f === 'quickbooks') && sel.value === 'ISO') sel.value = state.res && state.res.dateOrder === 'DMY' ? 'DMY' : 'MDY';
  note.textContent = f === 'quickbooks' ? 'QuickBooks: 12/31/2026 for US companies, 31/12/2026 for UK, Australian and (usually) Canadian ones. Match your QuickBooks date setting.' : f === 'xero' ? "Xero needs your organisation's date style: 31/12/2026 for UK, AU, NZ and most Canadian organisations, 12/31/2026 for US. Check your Xero region settings." : '';
  note.hidden = !note.textContent;
}
$('format').addEventListener('change', syncDateControl);

$('add-row').addEventListener('click', () => {
  const last = state.txns[state.txns.length - 1];
  state.txns.push({ date: last ? last.date : new Date().toISOString().slice(0, 10), description: 'New row', amount: 0, balance: null, ref: '', added: true });
  renderAll();
  const cells = document.querySelectorAll('#table tbody tr:last-child .ed');
  if (cells[0]) cells[0].focus();
  status('Added a row at the end. Type its date (it moves into place), description and amount. If the statement prints no closing balance, type it in the Closing balance box to verify the total.');
});

$('download').addEventListener('click', () => {
  if (state.res.looksLikeCard && !state.cardChoice) {
    status('Choose how card charges should appear in the file first (above the format box).', true);
    $('card-choice').querySelector('input').focus();
    return;
  }
  const v = $('verdict').classList.contains('bad') || $('verdict').classList.contains('none');
  const blank = state.txns.some(x => x.description === 'New row' || (x.amount === 0 && !x.description));
  if ((v || blank) && !state.downloadAnyway) {
    status(v ? ($('verdict').classList.contains('none') ? 'This result could not be verified: check the signs and totals against your statement. Download anyway?' : 'This result still needs checking (see above). Download it anyway?') : 'A row you added is still blank. Download anyway?', true,
      { label: 'Download anyway', run: () => { state.downloadAnyway = true; $('download').click(); state.downloadAnyway = false; } });
    return;
  }
  const f = $('format').value;
  const sign = state.cardSign || 1;
  const splitSign = f === 'split' && state.res.looksLikeCard && state.cardChoice !== 'bank' ? (chargesPositive(state.txns, state.opening, state.closing, state.newestFirst) ? -1 : 1) : sign;
  const csv = toCSV(state.txns.map(x => ({ ...x, amount: x.amount * splitSign })), f, $('datefmt').value);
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

function isoOf(d, days) { const t = new Date(Date.UTC(d.y, d.m - 1, d.d + days)); return t.toISOString().slice(0, 10); }

function el(tag, cls = '', content) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content instanceof Node) e.append(content); else if (content != null) e.textContent = content;
  return e;
}
