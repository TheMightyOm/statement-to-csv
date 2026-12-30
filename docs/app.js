import * as pdfjsLib from './vendor/pdf.min.mjs?v=9856402f';
import { parseStatement, toCSV, inRange, tableToCSV, checkBalances, parseAmount, parseDate } from './parse.js?v=9856402f';
import { typedSign, verdict, finalVerdict, chargesArePositive as chargesPositive, chargeEvidence, isCardPayment } from './verdict.js?v=9856402f';
import { toJournal, currencyCode } from './journal.js?v=9856402f';

pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs?v=9856402f';
// Start the PDF worker now, so the page keeps working if the connection drops after it loads.
const worker = new pdfjsLib.PDFWorker({ name: 'statement-to-csv' });

const $ = id => document.getElementById(id);
const fmt = v => v == null ? '' : (v < 0 ? '\u2212' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const state = {
  name: 'statement', bytes: null, pages: null, opts: {}, res: null, txns: [], opening: null, closing: null,
  userOpening: undefined, userClosing: undefined, newestFirst: false, flipped: false, cardChoice: null, cardSign: 1,
  generic: null, mismatch: new Set(), loadId: 0, removed: [],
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
$('pw').addEventListener('submit', e => { e.preventDefault(); open(state.loadId, $('pw-input').value).then(() => {
  if ($('pw').hidden && !$('result').hidden) { $('result').tabIndex = -1; $('result').focus({ preventScroll: true }); } // the box that had focus is gone
}); });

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
      status(''); $('pw-err').textContent = e.code === 2 ? 'That password is wrong. Try again.' : ''; if (e.code === 2) requestAnimationFrame(() => $('pw-err').scrollIntoView({ block: 'center' })); // next to the box, not a pop-up that can cover it
      return;
    }
    status('This file could not be opened as a PDF. It may be damaged. Try downloading the statement again.', true);
    return;
  }
  $('pw').hidden = true; $('pw-input').value = ''; // don't keep the password once the file is open
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i), tc = await page.getTextContent();
      pages.push({ items: tc.items.map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) })) });
    }
    await task.destroy(); // releases this document; the shared worker stays up
    if (id !== state.loadId) return;
    state.pages = pages; state.opts = {}; state.userOpening = undefined; state.userClosing = undefined; state.cardChoice = null; state.flipped = false; $('account').value = ''; $('from').value = $('to').value = ''; $('range').open = false;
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
    const words = (res.lines || []).map(l => l.text).join(' ');
    status(`No transaction table found in ${state.name}.pdf.${/\bprincipal\b/i.test(words) && /\binterest\b/i.test(words) ? ' Loan statements that split each payment into principal and interest can\'t be read yet.' : ''}${foreignWords(state.pages) ? ' It has only been tested with statements in English.' : ''}`);
    renderGeneric(); $('generic').hidden = false; return;
  }
  state.txns = res.txns.map(t => ({ ...t }));
  state.opening = state.userOpening !== undefined ? state.userOpening : res.opening;
  state.closing = state.userClosing !== undefined ? state.userClosing : res.closing;
  state.newestFirst = res.newestFirst;
  state.checkSign = (res.balanceSign || 1) * (state.flipped ? -1 : 1);
  state.removed = []; state.edits = [];
  if (state.flipped) for (const x of state.txns) x.amount = -x.amount; // keep a flip across re-reads
  $('flip').setAttribute('aria-pressed', String(state.flipped));
  $('open-in').value = state.opening == null ? '' : state.opening.toFixed(2);
  $('close-in').value = state.closing == null ? '' : state.closing.toFixed(2);
  for (const id of ['open-in', 'close-in']) $(id).classList.remove('bad-input');
  // Credit card statements: the user decides how charges appear in the file.
  $('card-choice').hidden = !res.looksLikeCard;
  $('flip').hidden = !!res.looksLikeCard && state.cardChoice !== 'bank';
  if (res.looksLikeCard) {
    for (const r of document.querySelectorAll('input[name="charges"]')) r.checked = r.value === state.cardChoice;
    const fs = $('card-choice'), bank = fs.querySelector('input[value="bank"]').closest('label');
    fs.append(bank); // fixed order: the two card answers first, "not a card" last
    const loan = res.loan;
    const label = { negative: loan ? 'Negative, and my payments positive. Usual for QuickBooks and Xero.' : 'Card charges as negative amounts (money out). Usual for spreadsheets, QuickBooks and Xero.', positive: loan ? 'Positive, and my payments negative, as a lender prints them.' : 'Card charges as positive amounts, and payments as negative.', bank: loan ? "It's not a loan or a card: keep every amount as shown." : "It's not a card statement: keep every amount as shown." };
    for (const lab of fs.querySelectorAll('label')) lab.childNodes[1].textContent = ' ' + label[lab.querySelector('input').value];
    $('card-q').textContent = loan ? 'This looks like a loan or line of credit. In the file, borrowing, interest and fees should be:' : res.cardConfidence === 'strong' && !res.bankLike && !res.liabilityHint ? 'This looks like a credit card statement. In the file, card charges should be:' : 'Is this a credit card statement? Choose how amounts should appear in the file:';
  }
  state.cardSign = cardSignFor();
  if (fresh) { setDateFormat(); status(`Read ${state.txns.length} transaction${state.txns.length === 1 ? '' : 's'} from ${state.name}.pdf.`); }
  $('result').hidden = false;
  for (const x of document.querySelectorAll('.hero .proof, .hero .proof-cap')) x.hidden = true;
  renderAssumptions();
  renderAll();
  syncDateControl();
  if (fresh) $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

// Common statement words in French, German, Spanish, Italian, Dutch or Portuguese, to explain why nothing was found.
const foreignWords = pages => (pages.map(p => p.items.map(i => i.str).join(' ')).join(' ').match(/\b(solde|relev[e\u00e9]|libell[e\u00e9]|kontoauszug|buchung(stag)?|saldo|umsatz|fecha|cuenta|extracto|estratto|conto|datum|bedrag|omschrijving|extrato|conta|d[e\u00e9]bit(o|os)?s? et|cr[e\u00e9]dito)\b/gi) || []).length >= 2;

function renderAll() { renderSummary(); renderTable(); }
function undoRemove() {
  if (!state.removed.length) return;
  const { i, row } = state.removed.pop(); state.edits.splice(state.edits.lastIndexOf('removed'), 1);
  state.txns.splice(i, 0, row); renderAll();
  const b = document.querySelector(`[data-key="${i}:del"]`); if (b) b.focus({ preventScroll: true });
  status(`Restored row ${i + 1}.` + (state.removed.length ? ` Undo again to restore ${state.removed.length === 1 ? 'the other removed row' : 'the other ' + state.removed.length + ' removed rows'}.` : ''), false, state.removed.length ? { label: 'Undo', run: undoRemove } : undefined);
}
function undoEdit() {
  const { row, was } = state.edits.pop(), i = state.txns.indexOf(row);
  if (i < 0) return;
  Object.assign(row, was); renderAll();
  status(`Undid the change to row ${i + 1}.`);
}
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && state.edits?.length) {
    const a = document.activeElement; // inside a cell, Cmd/Ctrl+Z undoes typing first; with nothing typed it restores the removed row
    if (a && a.isContentEditable && a.textContent.trim() !== a.dataset.orig) return;
    e.preventDefault(); if (state.edits[state.edits.length - 1] === 'removed') undoRemove(); else undoEdit();
  }
});

function renderAssumptions() {
  const r = state.res;
  const box = $('assume'); box.replaceChildren();
  if (r.numericDates) {
    const order = el('label', '', 'Dates read as ');
    const sel = el('select'); sel.id = 'order-sel';
    for (const [v, t] of [['MDY', 'month/day (US)'], ['DMY', 'day/month (most other countries)']]) { const o = el('option', '', t); o.value = v; sel.append(o); }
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

function renderSummary() { syncRange();
  if (state.userOpening !== undefined || state.userClosing !== undefined) state.checkSign = typedSign(state.txns, state.opening, state.closing, state.newestFirst, state.checkSign || 1, state.res.looksLikeCard);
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
  const v = finalVerdict({ txns: state.txns, opening: state.opening, closing: state.closing, newestFirst: state.newestFirst, res: r,
    typed: state.userOpening !== undefined || state.userClosing !== undefined, typedClosing: state.userClosing !== undefined, checkSign: state.checkSign || 1, cardChoice: state.cardChoice, cardSign: state.cardSign || 1, flipped: !!state.flipped, removed: state.removed.map(x => x.row) });
  const vp = $('verdict'); vp.textContent = v.text; vp.className = 'verdict ' + v.kind;
  // The total chip is green only when the whole result is: otherwise it would contradict the verdict.
  const chip = eq.querySelector('.ok'); if (chip && v.kind !== 'good') chip.className = 'okplain';
  $('flip').hidden = !!r.looksLikeCard && state.cardChoice !== 'bank'; // a card's signs are set by its own question

  const note = $('check-note');
  note.className = 'check-note';
  note.textContent = '';
  if (c.hasBalance && c.checked) {
    if (!c.mismatches.length) note.textContent = (c.checked === 1 ? 'The printed balance matches the running total' : c.checked === 2 ? 'Both printed balances match the running total' : `All ${c.checked} printed balances match the running total`) + (c.totalCheck === false ? ", but the total doesn't reach the closing balance: check the closing figure and any rows after the last balance." : '.');
    else if (c.mismatches.length === c.checked && c.checked > 1) note.textContent = r.looksLikeCard ? 'None of the printed balances match. Compare a few rows with your statement.' : 'None of the printed balances match. Compare a few rows with your statement.';
    else note.textContent = state.res.multiAccount || state.res.currencies?.length > 1 ? "Mismatched rows are marked below. The first row of each account is often marked even when it's right." : "Mismatched rows are marked below: check the amount and its sign, or a row above may be missing.";
  } else if (c.totalCheck === false) {
    const flippedOk = Math.abs(state.opening - c.sum - state.closing) < 0.005;
    const diff = Math.round((state.closing - state.opening - c.sum) * 100) / 100;
    const suspect = state.txns.findIndex(x => Math.abs(Math.abs(x.amount) * 2 - Math.abs(diff)) < 0.005);
    const missing = state.txns.findIndex(x => Math.abs(Math.abs(x.amount) - Math.abs(diff)) < 0.005);
    const twins = state.txns.map((x, i) => i).filter(i => Math.abs(Math.abs(state.txns[i].amount) * 2 - Math.abs(diff)) < 0.005);
    if (state.removed.length && (suspect >= 0 || missing >= 0)) note.textContent = `The difference (${fmt(diff)}) may come from the row${state.removed.length === 1 ? '' : 's'} you removed by hand. Check that before changing any other row.`;
    else if (!flippedOk && twins.length > 1) {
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
  if (r.emptyPages?.length) { const many = r.emptyPages.length > 1; w.push(`Page${many ? 's' : ''} ${r.emptyPages.join(', ')} ${many ? 'have' : 'has'} no readable text. If ${many ? 'they aren\'t' : 'it isn\'t'} blank, any transactions there are missing from this table.`); }
  if (state.removed.length) w.push(`You removed ${state.removed.length} row${state.removed.length === 1 ? '' : 's'} by hand (${state.removed.slice(0, 5).map(x => fmt(x.row.amount)).join(', ')}${state.removed.length > 5 ? ', \u2026' : ''}). ${state.removed.length === 1 ? 'It is' : 'They are'} not in the file.`);
  const removedNote = state.removed.length ? w[w.length - 1] : null;
  if (r.cards?.length > 1) w.push(`This bill lists transactions under ${r.cards.length} cards (ending ${r.cards.slice(0, 6).join(', ')}). They are in one list, and the file doesn't say which card each row is from.`);
  if (r.badDates) w.push(`${r.badDates} date${r.badDates === 1 ? '' : 's'} ${r.numericDates ? `couldn't be read as ${r.dateOrder === 'MDY' ? 'month/day' : 'day/month'}. Switch the date order above.` : "couldn't be read. Compare those rows with your statement."}`);
  if (r.outOfPeriod) w.push(`${r.outOfPeriod} date${r.outOfPeriod === 1 ? ' falls' : 's fall'} well outside the statement period. Check the year and the date order.`);
  const today = new Date().toISOString().slice(0, 10);
  const future = state.txns.filter(x => x.date > today).length;
  if (future) w.push(`${future} date${future === 1 ? ' is' : 's are'} in the future. Check the year.`);
  if (r.year && r.year.assumed && (r.year.source === 'text' || r.year.source === 'today')) w.push("No statement period was found, so the year was guessed. Check it, and change it above if needed.");
  if (r.summarySkipped) w.push(`${r.summarySkipped} row${r.summarySkipped === 1 ? ' was' : 's were'} left out because a later table repeats rows already listed, like a fee summary. If they are real transactions, compare with your statement.`);
  if (r.looksLikeCard && state.cardChoice && state.cardSign === -1) w.push('The summary above uses the statement\'s own signs; the table and the file use your choice for charges and payments.');
  else if (state.checkSign === -1 && !r.looksLikeCard) w.push('The summary above uses the statement\'s own signs, which are the opposite of the signs in the table and the file.');
  if (r.dateOrderGuessed) w.push("These dates could be month/day or day/month. Check a few against your statement.");
  if (r.pendingSkipped) w.push(r.pendingSkipped === 1 ? '1 pending transaction was left out, because it hasn\'t posted yet.' : `${r.pendingSkipped} pending transactions were left out, because they haven't posted yet.`);
  const ul = $('warnings'); ul.replaceChildren(...w.map(t => {
    const li = el('li', '', t);
    if (t === removedNote) { const b = el('button', 'link', state.removed.length === 1 ? 'Put it back' : 'Put the last one back'); b.type = 'button'; b.addEventListener('click', undoRemove); li.append(' ', b); } // phones have no Ctrl key
    return li;
  })); ul.hidden = !w.length;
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
    if (x.edited && !x.added) idx.append(el('span', 'edited', ' edited'));
    if (x.ref && !x.description.includes(x.ref)) tr.querySelector('.desc').append(el('span', 'ref', `Ref ${x.ref}`));
    if (hasBal) tr.append(el('td', 'n bal', x.balance == null ? '' : fmt(x.balance)));
    const del = el('td', 'del'); const b = el('button', '', '\u00d7'); b.type = 'button'; b.title = 'Remove this row'; b.setAttribute('aria-label', `Remove row ${i + 1}`); b.dataset.key = `${i}:del`;
    b.addEventListener('click', () => {
      const [row] = state.txns.splice(i, 1);
      const unused = row.added && !row.amount && (!row.description || row.description === 'New row'); // a blank row added here and taken away again was never on the statement
      if (!unused) { state.removed.push({ i, row }); state.edits.push('removed'); }
      renderAll();
      const nextBtn = document.querySelector(`[data-key="${Math.min(i, state.txns.length - 1)}:del"]`); (nextBtn || $('add-row')).focus({ preventScroll: true });
      if (unused) status('Removed the blank row.');
      else status(`Removed row ${i + 1}. ${matchMedia('(pointer: coarse)').matches ? 'Press Undo' : `Press Undo or ${/Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl+'}Z`} to put it back.`, false, { label: 'Undo', run: undoRemove });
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
  box.dataset.key = `${i}:${field}`; box.dataset.orig = text;
  // Spreadsheet-style editing: a freshly focused cell has all its text selected, and the first key typed replaces it.
  const selectAll = () => { if (document.activeElement !== box) return; const r = document.createRange(); r.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
  box.addEventListener('focus', () => { box.dataset.fresh = '1'; selectAll(); setTimeout(selectAll, 0); });
  box.addEventListener('mouseup', () => { if (box.dataset.fresh === '1') { selectAll(); box.dataset.fresh = '2'; } else delete box.dataset.fresh; });
  box.addEventListener('keydown', e => { if (box.dataset.fresh && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { selectAll(); delete box.dataset.fresh; } else if (/^(Arrow|Home|End|Backspace|Delete)/.test(e.key)) delete box.dataset.fresh; });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); state.refocus = box.dataset.key; box.blur(); } if (e.key === 'Escape') { box.textContent = text; box.blur(); } });
  box.addEventListener('blur', e => {
    const v = box.textContent.trim();
    if (v === text) { if (state.refocus === box.dataset.key) { state.refocus = null; setTimeout(() => box.focus({ preventScroll: true }), 0); } return; } // Enter with nothing changed keeps the cell focused
    const x = state.txns[i], was = { date: x.date, description: x.description, amount: x.amount, readAmount: x.readAmount, edited: x.edited };
    if (field === 'amount') {
      const vv = v.replace(/\u2212/g, '-').replace(/^(-?[\d,]+)$/, '$1.00');
      const a = parseAmount(vv);
      if (!a) { box.textContent = text; setTimeout(() => box.focus(), 0); status(`"${v}" isn't an amount, so the previous value was kept. Use a number with two decimals, like -12.50.`, true); return; }
      // CR is money to the account holder: on a card shown with charges positive, a credit is negative.
      const crSign = state.res.looksLikeCard && state.cardChoice === 'positive' ? -1 : 1;
      if (x.readAmount == null && !x.added) x.readAmount = x.amount; // what the PDF said, to mark the row and to doubt edits that cancel out
      x.amount = (a.mark === 'DR' ? -crSign * Math.abs(a.value) : a.mark === 'CR' ? crSign * Math.abs(a.value) : a.value) * (state.cardSign || 1);
    } else if (field === 'date') {
      const d = parseDate(v, state.res.dateOrder);
      if (!d || !d.y) { box.textContent = text; setTimeout(() => box.focus(), 0); status(`"${v}" isn't a complete, real date, so the previous date was kept. Write dates like 2026-12-31.`, true); return; }
      x.date = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    } else x.description = v;
    x.edited = true; state.edits.push({ row: x, was });
    status('Saved your change.', false, { label: 'Undo', run: () => { if (state.edits.length && state.edits[state.edits.length - 1].row === x) undoEdit(); } });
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
  for (const x of state.txns) { x.amount = -x.amount; if (x.readAmount != null) x.readAmount = -x.readAmount; }
  for (const r of state.removed) r.row.amount = -r.row.amount;
  for (const { was } of state.edits) if (was) { was.amount = -was.amount; if (was.readAmount != null) was.readAmount = -was.readAmount; }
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
  if (r.value !== 'bank' && state.flipped) flipAll(); // the card answers set the signs themselves
  state.cardChoice = r.value; state.cardSign = cardSignFor(); renderAll();
  if (r.value === 'bank') { status(state.res.sumReversed ? 'Check the signs: read the note above the table.' : 'Every amount will be exported as shown.'); return; }
  const pos = chargesPositive(state.txns, state.opening, state.closing, state.newestFirst);
  const charge = state.txns.find(x => !isCardPayment(x.description) && !/refund|return|reversal|credit/i.test(x.description) && (pos ? x.amount > 0 : x.amount < 0));
  const shown = charge ? charge.amount * state.cardSign : null;
  status(charge ? `In the file, a charge such as "${charge.description.slice(0, 40)}" will be ${fmt(shown)}.` : 'Your choice is applied to the table and the file.');
});

function readBalanceInput(v) {
  v = v.trim().replace(/\u2212/g, '-');
  if (!v) return { value: null };
  if (/^\D*(\d{1,3}(\.\d{3})+|\d+),\d{1,2}\D*$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); // 1250,33 and 1.250,33: a decimal comma
  const a = parseAmount(v) || parseAmount(v.replace(/(\.\d)$/, '$10')) || parseAmount(v.replace(/(\d)$/, '$1.00')) || (/^-?\d{1,3}(,\d{2,3})*,\d{3}$|^-?\d+$/.test(v) ? { value: +v.replace(/,/g, '') } : null);
  if (!a) return null;
  return { value: a.mark === 'DR' ? -Math.abs(a.value) : a.value };
}
for (const [id, key, user] of [['open-in', 'opening', 'userOpening'], ['close-in', 'closing', 'userClosing']]) {
  $(id).addEventListener('change', e => {
    if (!e.target.value.trim()) { state[user] = undefined; state[key] = key === 'opening' ? state.res.opening : state.res.closing; e.target.value = state[key] == null ? '' : state[key].toFixed(2); e.target.classList.remove('bad-input'); renderSummary(); renderTable(); status(state[key] == null ? 'Cleared. The statement prints no balance to use instead.' : 'Back to the balance found on the statement.'); return; }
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

// QuickBooks and Xero don't get 2026-12-31 here, so start from the statement's own style. A style you pick stays for later files, until the page is closed.
const picked = {};
const dateGroup = () => ($('format').value === 'xero' || $('format').value === 'quickbooks' ? 'app' : 'sheet');
function setDateFormat() {
  $('datefmt').value = picked[dateGroup()] || (dateGroup() === 'app' ? (state.res && state.res.exportOrder === 'DMY' ? 'DMY' : 'MDY') : 'ISO');
}
$('datefmt').addEventListener('change', () => { picked[dateGroup()] = $('datefmt').value; syncDateControl(); });

const isJournal = f => f === 'hledger' || f === 'beancount';
function syncDateControl() {
  const f = $('format').value, sel = $('datefmt'), note = $('date-note');
  const iso = sel.querySelector('option[value="ISO"]');
  sel.disabled = false;
  $('date-label').hidden = isJournal(f); $('currency-label').hidden = !isJournal(f); $('account-label').hidden = f !== 'standard' && f !== 'split'; // journals always use 2026-12-31
  $('download').textContent = isJournal(f) ? 'Download journal' : 'Download CSV';
  iso.disabled = f === 'xero' || f === 'quickbooks';
  setDateFormat();
  note.textContent = f === 'quickbooks' ? 'QuickBooks: 12/31/2026 for US companies, 31/12/2026 for UK, Irish, Australian, New Zealand and (usually) Canadian ones. Match your QuickBooks date setting.' : f === 'xero' ? "Xero needs your organisation's date style: 31/12/2026 for UK, Irish, AU, NZ and most Canadian organisations, 12/31/2026 for US. Check your Xero region settings." : '';
  if (note.textContent) note.textContent = `5 October will be written ${sel.value === 'DMY' ? '05/10/2026' : '10/05/2026'}. ` + note.textContent;
  note.hidden = !note.textContent;
}
$('format').addEventListener('change', syncDateControl);

// Part of a statement, to fill a gap in a bank feed: only the file gets shorter, the check still covers every row.
function syncRange() {
  const from = $('from').value, to = $('to').value, note = $('range-note'), all = state.txns.length, n = inRange(state.txns, from, to).length;
  const undated = from || to ? state.txns.filter(t => !t.date).length : 0;
  note.textContent = !from && !to ? '' : from && to && from > to ? 'The first date is after the second one, so no dated rows match.' : `The file will have ${n} of ${all} rows.${undated ? ` ${undated} without a date ${undated === 1 ? 'is' : 'are'} included.` : ''} The check above still covers the whole statement.`;
  note.hidden = !note.textContent;
}
for (const id of ['from', 'to']) $(id).addEventListener('input', syncRange);
$('range-clear').addEventListener('click', () => { $('from').value = $('to').value = ''; syncRange(); });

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
    status('Choose how charges should appear in the file first (above the format box).', true);
    $('card-choice').querySelector('input').focus();
    return;
  }
  if (isJournal($('format').value) && !currencyCode($('currency').value)) {
    status('Type the statement\'s currency as a three-letter code, such as USD, GBP or CAD.', true);
    $('currency').focus();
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
  // Split columns name the direction themselves: on a card, charges are money out (Debit) and payments money in (Credit),
  // whatever sign was chosen for single-column formats. Journals need the same: a charge always lowers the account.
  const splitSign = (f === 'split' || isJournal(f)) && state.res.looksLikeCard && state.cardChoice && state.cardChoice !== 'bank' ? (chargesPositive(state.txns, state.opening, state.closing, state.newestFirst) ? -1 : 1) : sign;
  const picked = isJournal(f) ? state.txns : inRange(state.txns, $('from').value, $('to').value); // a journal carries both balances, so it needs every row
  if (!picked.length) { status('No rows fall between those dates. Change them, or choose "All dates".', true); $('range').open = true; $('from').focus(); return; }
  const rows = picked.map(x => ({ ...x, amount: x.amount * splitSign }));
  if (isJournal(f)) {
    const text = toJournal(rows, { format: f, currency: $('currency').value, card: state.res.looksLikeCard && state.cardChoice !== 'bank', opening: state.opening, closing: state.closing, verified: $('verdict').classList.contains('good'), isPayment: isCardPayment });
    save(text, `${state.name}.${f === 'hledger' ? 'journal' : 'beancount'}`, false, 'text/plain');
    return;
  }
  const csv = toCSV(rows, f, $('datefmt').value, $('account').value);
  const part = picked.length < state.txns.length ? `-${$('from').value || 'start'}-to-${$('to').value || 'end'}` : '';
  save(csv, `${state.name}${part}${f === 'standard' ? '' : '-' + f}.csv`, f === 'standard' || f === 'split');
});
$('download-generic').addEventListener('click', () => save(tableToCSV(state.generic), `${state.name}-table.csv`, true));

function save(text, name, bom, type = 'text/csv') {
  const blob = new Blob([bom ? '\ufeff' + text : text], { type: type + ';charset=utf-8' });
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
