// Statement to CSV - parsing core. Pure functions, no network, no dependencies.
// Input: pages = [{ items: [{ str, x, y, w, h }] }] in PDF units (y grows upwards), as pdf.js gives them.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';

// ---------------------------------------------------------------- lines and cells
export function buildLines(items) {
  const its = items.filter(i => i.str && i.str.trim() !== '').map(i => ({ ...i, h: i.h || 8 }));
  its.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const it of its) {
    const tol = Math.max(2, it.h * 0.45);
    let line = lines.find(l => Math.abs(l.y - it.y) <= tol);
    if (!line) { line = { y: it.y, h: it.h, items: [] }; lines.push(line); }
    line.items.push(it);
    line.h = Math.max(line.h, it.h);
  }
  lines.sort((a, b) => b.y - a.y);
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x);
    const cells = [];
    for (const it of l.items) {
      const prev = cells[cells.length - 1];
      const gap = prev ? it.x - prev.x1 : Infinity;
      if (prev && gap <= Math.max(1.5, it.h * 0.45)) {
        prev.text += (gap > it.h * 0.12 && !prev.text.endsWith(' ') && !it.str.startsWith(' ') ? ' ' : '') + it.str;
        prev.x1 = Math.max(prev.x1, it.x + it.w);
      } else {
        cells.push({ text: it.str, x0: it.x, x1: it.x + it.w, y: l.y, h: it.h });
      }
    }
    for (const c of cells) c.text = c.text.replace(/\s+/g, ' ').trim();
    l.cells = cells.filter(c => c.text);
    l.text = l.cells.map(c => c.text).join('  ');
  }
  return lines.filter(l => l.cells.length);
}

// ---------------------------------------------------------------- dates
export function parseDate(s, order = 'MDY') {
  const t = s.trim().toLowerCase().replace(/,/g, '');
  let m;
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return mk(+m[1], +m[2], +m[3]);
  if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/))) {
    let a = +m[1], b = +m[2];
    const y = m[3] ? fixYear(+m[3]) : null;
    if (order === 'DMY') [a, b] = [b, a];
    return mk(y, a, b);
  }
  if ((m = t.match(new RegExp('^(\\d{1,2})[ -]?' + MON_RE + '(?:[ -]?(\\d{2}|\\d{4}))?$')))) return mk(m[3] ? fixYear(+m[3]) : null, MONTHS[m[2]], +m[1]);
  if ((m = t.match(new RegExp('^' + MON_RE + '[ -]?(\\d{1,2})(?:[ -](\\d{4}))?$')))) return mk(m[3] ? +m[3] : null, MONTHS[m[1]], +m[2]);
  return null;
  function mk(y, mo, d) { return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? { y, m: mo, d } : null; }
  function fixYear(y) { return y < 100 ? 2000 + y : y; }
}

// A cell may start with a date followed by other text ("12/03 Grocery Mart"). Split it.
export function splitLeadingDate(text, order) {
  const words = text.split(' ');
  for (let n = Math.min(3, words.length); n >= 1; n--) {
    const d = parseDate(words.slice(0, n).join(' '), order);
    if (d) return { date: d, rest: words.slice(n).join(' ') };
  }
  return null;
}

// ---------------------------------------------------------------- amounts
// Accepts: 1,234.56  -1,234.56  (1,234.56)  1,234.56-  +500.00  -.50  $12.30  -$12.30  $-12.30  12.00 CR  10.00 USD
const AMT_RE = /^([-+(])?\s*([-+])?\s*([$£€])?\s*([-+])?\s*(\d{1,3}(?:[,.]\d{3})*|\d+)?([.,])(\d{2})\s*(\))?\s*(-)?\s*(cr|dr|db)?\.?\s*(usd|gbp|eur|cad|aud)?$/i;
export function parseAmount(s, decimalComma = false) {
  const m = s.trim().match(AMT_RE);
  if (!m) return null;
  const [, lead, lead2, , lead3, intRaw = '', sep, dec, close, trail, markRaw] = m;
  if (decimalComma ? sep !== ',' : sep !== '.') return null;
  if (intRaw && /[,.]/.test(intRaw)) {
    const grp = intRaw.replace(/\d/g, '')[0];
    if (decimalComma ? grp !== '.' : grp !== ',') return null;
  }
  if (lead === '(' && close !== ')') return null;
  if (close === ')' && lead !== '(') return null;
  let v = parseFloat((intRaw.replace(/[,.]/g, '') || '0') + '.' + dec);
  const neg = lead === '(' || [lead, lead2, lead3].includes('-') || trail === '-';
  const mark = markRaw ? (markRaw.toLowerCase() === 'cr' ? 'CR' : 'DR') : null;
  if (neg) v = -v;
  return { value: v, mark, paren: lead === '(' };
}

function detectDecimalComma(lines) {
  let dot = 0, comma = 0;
  for (const l of lines) for (const c of l.cells) {
    if (parseAmount(c.text, false)) dot++;
    else if (parseAmount(c.text, true)) comma++;
  }
  return comma > dot * 2 && comma >= 3;
}

// Date order evidence comes only from date-shaped tokens: the first cell of a line, and full
// three-part dates anywhere in the text. Amounts like 45.00 are never counted.
function detectDateOrder(lines, amt) {
  let dmy = 0, mdy = 0;
  const vote = (a, b) => { if (a > 12 && b <= 12) dmy++; if (b > 12 && a <= 12) mdy++; };
  for (const l of lines) {
    const first = l.cells[0]?.text.split(' ')[0] || '';
    if (!amt(first)) {
      const m = first.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$/) || first.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
      if (m) vote(+m[1], +m[2]);
    }
    for (const m of l.text.matchAll(/(?<![\d.,])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?![\d])/g)) vote(+m[1], +m[2]);
  }
  if (dmy === 0 && mdy === 0) {
    const ukish = lines.some(l => /£|sort code|building society|\bplc\b/i.test(l.text));
    return { order: ukish ? 'DMY' : 'MDY', guessed: true };
  }
  return { order: dmy > mdy ? 'DMY' : 'MDY', guessed: false };
}

// ---------------------------------------------------------------- header detection
const ROLE_WORDS = [
  ['date2', /^(post(ing|ed)?|value|effective|settlement|process(ed)?)\s*date$/i],
  ['date', /^(trans(action)?\.?\s*)?date$|^date(\s*(posted|paid|of\s+transaction))?$|^(trans|tran|txn)\.?\s*date$/i],
  ['balance', /^(running\s*)?balance$|^(ending\s*)?daily\s*balance$|^balance\s*(after|remaining)?$/i],
  ['num', /^(number|no\.?|check\s*(no\.?|number|#)|chq\s*no\.?|ref(erence)?\s*(no\.?)?|serial\s*no\.?)$/i],
  ['debit', /^(debits?|withdrawals?|paid\s*out|money\s*out|out|payments?\s*(and|&)\s*debits?|withdrawals?\s*(and|&)\s*debits?|withdrawals?\s*\/\s*subtractions|subtractions|charges?|outgoing|debit\s*amount|amount\s*debited|dr|withdrawal\s*amount)$/i],
  ['credit', /^(credits?|deposits?|paid\s*in|money\s*in|in|deposits?\s*(and|&)\s*(other\s*)?credits?|deposits?\s*\/\s*additions|additions|incoming|credit\s*amount|amount\s*credited|cr|deposit\s*amount)$/i],
  ['amount', /^(amount|transaction\s*amount|amt)$/i],
  ['description', /^(description|details?|transaction(s)?|transaction\s*details|particulars|payee|memo|narrative|merchant|reference|description\s*of\s*transaction|merchant\s*name(\s*or\s*transaction\s*description)?)$/i],
];
function normHeader(text) {
  return text.replace(/\((?:£|\$|€|gbp|usd|eur|cad|aud)\)/gi, ' ').replace(/[£$€]/g, ' ').replace(/[:*]/g, ' ').replace(/\s+/g, ' ').trim();
}
function roleOf(text) {
  const t = normHeader(text);
  if (!t) return null;
  for (const [role, re] of ROLE_WORDS) if (re.test(t)) return role;
  return null;
}

function splitHeaderCells(line) {
  const out = [];
  for (const c of line.cells) {
    const r0 = roleOf(c.text);
    if (r0) { out.push({ ...c, role: r0 }); continue; }
    // A merged cell like "Date Description": find role phrases inside it, positioned proportionally.
    const words = c.text.split(' ');
    const per = (c.x1 - c.x0) / Math.max(1, c.text.length);
    let pos = 0, i = 0; const found = [];
    while (i < words.length) {
      let matched = false;
      for (let n = Math.min(5, words.length - i); n >= 1; n--) {
        const phrase = words.slice(i, i + n).join(' ');
        const r = roleOf(phrase);
        if (r && !(n === 1 && /^(in|out|cr|dr|no\.?)$/i.test(normHeader(phrase)) && words.length > 1)) {
          const x0 = c.x0 + pos * per;
          found.push({ text: phrase, x0, x1: x0 + phrase.length * per, y: c.y, h: c.h, role: r });
          pos += phrase.length + 1; i += n; matched = true; break;
        }
      }
      if (!matched) { pos += words[i].length + 1; i++; }
    }
    if (found.length) out.push(...found); else out.push({ ...c, role: null });
  }
  return out;
}

function findHeader(line) {
  if (line.cells.length < 2) return null;
  const cells = splitHeaderCells(line);
  if (!cells.some(c => c.role === 'date') && cells.some(c => c.role === 'date2')) cells.find(c => c.role === 'date2').role = 'date';
  const roles = cells.map(c => c.role).filter(Boolean);
  const numeric = roles.filter(r => ['debit', 'credit', 'amount', 'balance'].includes(r)).length;
  if (!roles.includes('date') || numeric < 1 || cells.length < 3) return null;
  if (cells.filter(c => !c.role).length > 2) return null;
  return cells.filter(c => c.role);
}

// ---------------------------------------------------------------- main
const OPEN_RE = /(opening|beginning|previous|starting|start)\s+balance|balance\s+(brought|b\/f|forward)|brought\s+forward/i;
const CLOSE_RE = /(closing|ending|new|end)\s+balance|balance\s+(carried|c\/f)|carried\s+forward/i;
const TOTAL_RE = /^(sub)?totals?(\s+(of\s+)?(deposits|withdrawals|debits|credits|checks|fees|interest|purchases|payments|charges|additions|subtractions|for|this|amount|balance|transactions|paid|money|card|atm|electronic|other|daily|new|cash|returns)\b|\s*[:$£€]|\s*$)/i;
const NOISE_RE = /^(page \d+( of \d+)?|continued( on next page| overleaf)?|statement continued)\b/i;
const FOOTER_RE = /(member fdic|equal housing|page \d+ of|continued|www\.|\.com\b|customer service|call us|statement continues|important information)/i;
const DEP_WORDS = /(deposits|additions|credits|money in|paid in|payments received)/i;
const WD_WORDS = /(withdrawals|subtractions|debits|checks paid|cheques|fees|purchases|charges|money out|paid out|card transactions)/i;

export function parseStatement(pages, opts = {}) {
  const allLines = [];
  pages.forEach((p, pi) => buildLines(p.items).forEach(l => { l.page = pi + 1; allLines.push(l); }));
  const totalChars = allLines.reduce((n, l) => n + l.text.length, 0);
  if (totalChars < 20) return { kind: 'no-text', txns: [], lines: allLines };

  const decimalComma = opts.decimalComma ?? detectDecimalComma(allLines);
  const amt = s => parseAmount(s, decimalComma);
  const det = detectDateOrder(allLines, amt);
  const order = opts.dateOrder ?? det.order;
  const dateOrderGuessed = opts.dateOrder ? false : det.guessed;

  let opening = null, closing = null;
  for (const l of allLines) {
    if (opening == null) opening = amountAfter(l.text, OPEN_RE, amt, decimalComma);
    if (closing == null) closing = amountAfter(l.text, CLOSE_RE, amt, decimalComma);
  }
  const period = findPeriod(allLines, order);

  let header = null, prevHeader = null, recent = [];
  const txns = [], unread = [];
  let last = null, lastLine = null, lastDate = null, section = 0;
  for (const l of allLines) {
    const h = findHeader(l);
    if (h) {
      prevHeader = header;
      header = buildColumns(h);
      const title = recent.length ? recent[recent.length - 1] : null;
      const titleText = title && !title.cells.some(c => amt(c.text)) && !TOTAL_RE.test(title.text) ? title.text : '';
      const dep = DEP_WORDS.test(titleText), wd = WD_WORDS.test(titleText);
      if (dep !== wd) header.sectionSign = wd ? -1 : 1;
      else header.sectionSign = prevHeader && sameLayout(prevHeader, header) && !titleText ? prevHeader.sectionSign : 0;
      header.section = header.sectionSign === (prevHeader && prevHeader.sectionSign) && !titleText && prevHeader && sameLayout(prevHeader, header) ? prevHeader.section : ++section;
      recent = []; last = null;
      continue;
    }
    recent.push(l);
    if (!header) continue;
    if (NOISE_RE.test(l.text)) { last = null; continue; }

    const row = readRow(l, header, order, amt);
    const lead = row.text || '';
    if (TOTAL_RE.test(lead) && !row.date) { last = null; continue; }
    if (!row.date && (CLOSE_RE.test(lead) || CLOSE_RE.test(l.text)) && !row.move) { last = null; continue; }
    if (row.kind === 'skip') { if (row.balance != null && opening == null && txns.length === 0) opening = row.balance; last = null; continue; }
    if (row.kind === 'txn') {
      if (!row.date) row.date = lastDate;
      if (!row.date) { unread.push({ page: l.page, text: l.text }); continue; }
      row.page = l.page; row.section = header.section; row.sectionSign = header.sectionSign;
      row.hasBalanceCol = header.numeric.some(c => c.role === 'balance');
      txns.push(row); last = row; lastLine = l; lastDate = row.date;
      continue;
    }
    if (row.kind === 'cont' && last && l.page === lastLine.page && lastLine.y - l.y <= lastLine.h * 2.2 && !FOOTER_RE.test(row.text)) {
      last.description = (last.description + ' ' + row.text).trim();
      lastLine = l;
      continue;
    }
    if (row.date || row.anyNum) unread.push({ page: l.page, text: l.text });
    last = null;
  }

  if (!txns.length) return { kind: 'no-rows', txns: [], lines: allLines, opening, closing, unread, generic: genericTable(allLines) };

  // years
  const yearInfo = assignYears(txns, period, allLines, opts.year);

  // section signs: only when every amount in the section is an unmarked positive in a single amount column
  const bySection = new Map();
  for (const t of txns) { if (!bySection.has(t.section)) bySection.set(t.section, []); bySection.get(t.section).push(t); }
  for (const list of bySection.values()) {
    const t0 = list[0];
    if (t0.sectionSign !== -1 || t0.hasBalanceCol) continue;
    if (list.every(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value > 0)) for (const t of list) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value };
  }

  // signs: CR-only or DR-only marking means unmarked amounts are the opposite kind
  const single = txns.filter(t => t.amountRaw);
  const anyCR = single.some(t => t.amountRaw.mark === 'CR'), anyDR = single.some(t => t.amountRaw.mark === 'DR');
  const unmarkedSign = anyCR && !anyDR ? -1 : anyDR && !anyCR ? 1 : 0;
  for (const t of txns) t.amount = rawSigned(t, unmarkedSign);

  const hasBalance = txns.some(t => t.balance != null);
  let flipped = false, newestFirst = false;
  if (hasBalance) {
    const tries = [[1, false], [-1, false], [1, true], [-1, true]].map(([sg, desc]) => ({ sg, desc, m: scoreBalance(txns, opening, sg, desc).matched }));
    const best = tries.reduce((a, b) => (b.m > a.m ? b : a));
    newestFirst = best.desc;
    if (best.sg === -1) { flipped = true; for (const t of txns) t.amount = -t.amount; }
  } else {
    newestFirst = isDescending(txns);
  }
  if (opts.flip) { flipped = !flipped; for (const t of txns) t.amount = -t.amount; }

  const orderAmbiguous = dateOrderGuessed && txns.some(t => t.dateNumeric && t.date.m <= 12 && t.date.d <= 12);
  const out = txns.map(t => ({ date: iso(t.date), description: t.description, amount: round2(t.amount), balance: t.balance ?? null, page: t.page }));
  return { kind: 'statement', txns: out, opening, closing, flipped, decimalComma, dateOrder: order, dateOrderGuessed: orderAmbiguous, numericDates: txns.some(t => t.dateNumeric),
    year: yearInfo, newestFirst, unread, check: checkBalances(out, opening, closing, newestFirst), lines: allLines };
}

function sameLayout(a, b) {
  return a.numeric.map(c => c.role).join() === b.numeric.map(c => c.role).join();
}

function isDescending(txns) {
  let up = 0, down = 0;
  for (let i = 1; i < txns.length; i++) {
    const a = txns[i - 1].date, b = txns[i].date;
    const ka = (a.y || 0) * 400 + a.m * 32 + a.d, kb = (b.y || 0) * 400 + b.m * 32 + b.d;
    if (kb > ka) up++; else if (kb < ka) down++;
  }
  return down > up * 2;
}

// Remove date tokens before looking for the balance amount, so "Opening balance 11/01 1,000.00" reads 1,000.00.
function amountAfter(text, re, amt, decimalComma) {
  const m = text.match(re);
  if (!m) return null;
  let after = text.slice(m.index + m[0].length);
  after = after.replace(new RegExp('\\b' + MON_RE + '\\s+\\d{1,2}(st|nd|rd|th)?,?(\\s+\\d{4})?', 'gi'), ' ')
    .replace(/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/g, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  const tokRe = decimalComma
    ? /[-+(]?[$£€]?-?(?:\d{1,3}(?:\.\d{3})+|\d+)?,\d{2}\)?-?(?:\s?(?:CR|DR))?/i
    : /[-+(]?[$£€]?-?(?:\d{1,3}(?:,\d{3})+|\d+)?\.\d{2}\)?-?(?:\s?(?:CR|DR))?/i;
  const tok = after.match(tokRe);
  if (!tok) return null;
  const a = amt(tok[0]);
  if (!a) return null;
  return a.mark === 'DR' ? -Math.abs(a.value) : a.value;
}

function buildColumns(cells) {
  const cols = cells.map(c => ({ role: c.role, x0: c.x0, x1: c.x1, cx: (c.x0 + c.x1) / 2 }));
  cols.sort((a, b) => a.x0 - b.x0);
  return { cols, date: cols.find(c => c.role === 'date'), date2: cols.find(c => c.role === 'date2'), desc: cols.find(c => c.role === 'description'),
    numeric: cols.filter(c => ['debit', 'credit', 'amount', 'balance'].includes(c.role)) };
}

// Assign amount tokens to numeric columns keeping left-to-right order, minimising total distance.
function assignNumbers(tokens, columns) {
  const k = tokens.length, m = columns.length;
  if (!k || k > m) return null;
  const dist = (t, c) => Math.min(Math.abs(t.x1 - c.x1), Math.abs((t.x0 + t.x1) / 2 - c.cx), Math.abs(t.x0 - c.x0));
  const INF = 1e9, dp = Array.from({ length: k + 1 }, () => new Array(m + 1).fill(INF));
  for (let j = 0; j <= m; j++) dp[0][j] = 0;
  for (let i = 1; i <= k; i++) for (let j = i; j <= m; j++) dp[i][j] = Math.min(dp[i][j - 1], dp[i - 1][j - 1] + dist(tokens[i - 1], columns[j - 1]));
  const out = []; let i = k, j = m;
  while (i > 0) { if (dp[i][j] === dp[i][j - 1] && j > i) j--; else { out.unshift(columns[j - 1]); i--; j--; } }
  const worst = Math.max(...tokens.map((t, n) => dist(t, out[n])));
  return worst < 120 ? out : null;
}

function readRow(l, header, order, amt) {
  const numericLeft = header.numeric.length ? Math.min(...header.numeric.map(c => c.x0)) : Infinity;
  const descLeft = header.desc ? header.desc.x0 : (header.date ? header.date.x1 + 4 : 0);
  const near = (c, col) => col && c.x0 < col.x1 + 30 && c.x1 > col.x0 - 20;
  let date = null, dateNumeric = false; const desc = []; const numTokens = [];
  for (let i = 0; i < l.cells.length; i++) {
    const c = l.cells[i];
    if (!date && (header.date ? near(c, header.date) && c.x0 < descLeft + 2 : i === 0)) {
      const whole = parseDate(c.text, order);
      const d = whole ? { date: whole, rest: '' } : splitLeadingDate(c.text, order);
      if (d) { date = d.date; dateNumeric = /^\d{1,2}[/.-]\d{1,2}/.test(c.text); if (d.rest) desc.push(d.rest); continue; }
    }
    if (header.date2 && near(c, header.date2) && parseDate(c.text, order)) continue;
    const a = amt(c.text);
    if (a && c.x1 > numericLeft - 40 && c.x0 > descLeft - 2) { numTokens.push({ ...c, a }); continue; }
    desc.push(c.text);
  }
  const text = desc.join(' ').trim();
  let nums = {}, anyNum = numTokens.length > 0;
  if (numTokens.length) {
    const cols = assignNumbers(numTokens, header.numeric);
    if (cols) cols.forEach((col, n) => { nums[col.role] = numTokens[n].a; });
    else return { kind: 'other', date, text: (text + ' ' + numTokens.map(t => t.text).join(' ')).trim(), anyNum: true };
  }
  const move = nums.debit || nums.credit || nums.amount;
  if (OPEN_RE.test(text)) return { kind: 'skip', date, text, move, balance: nums.balance ? signedBal(nums.balance) : null };
  if (move && (date || text)) {
    return { kind: 'txn', date, dateNumeric, text, description: text, move, debit: nums.debit, credit: nums.credit, amountRaw: nums.amount,
      balance: nums.balance ? signedBal(nums.balance) : null };
  }
  if (!date && !anyNum && text && l.cells[0].x0 >= descLeft - 6 && l.cells[l.cells.length - 1].x1 <= numericLeft + 4) return { kind: 'cont', text };
  return { kind: 'other', date, text, anyNum, move };
}

function signedBal(a) { return a.mark === 'DR' ? -Math.abs(a.value) : a.value; }

function rawSigned(t, unmarkedSign) {
  if (t.debit || t.credit) return (t.credit ? Math.abs(t.credit.value) : 0) - (t.debit ? Math.abs(t.debit.value) : 0);
  const a = t.amountRaw;
  if (a.mark === 'CR') return Math.abs(a.value);
  if (a.mark === 'DR') return -Math.abs(a.value);
  if (unmarkedSign) return unmarkedSign * Math.abs(a.value);
  return a.value;
}

// Walk transactions oldest to newest, carrying the last printed balance forward, so statements that
// print a balance only on some rows (daily ending balance) are still checked.
function walkBalances(txns, opening, sign, desc, fn) {
  const idx = [...txns.keys()]; if (desc) idx.reverse();
  let running = opening;
  for (const i of idx) {
    const t = txns[i];
    if (running != null) running += sign * t.amount;
    if (t.balance != null) {
      if (running != null) fn(i, Math.abs(running - t.balance) < 0.005);
      running = t.balance;
    }
  }
}

function scoreBalance(txns, opening, sign, desc) {
  let matched = 0;
  walkBalances(txns, opening, sign, desc, (i, ok) => { if (ok) matched++; });
  return { matched };
}

export function checkBalances(txns, opening, closing, newestFirst = false) {
  const hasBalance = txns.some(t => t.balance != null);
  const mismatches = [];
  let checked = 0;
  if (hasBalance) walkBalances(txns, opening, 1, newestFirst, (i, ok) => { checked++; if (!ok) mismatches.push(i); });
  mismatches.sort((a, b) => a - b);
  const sum = round2(txns.reduce((s, t) => s + t.amount, 0));
  const totalCheck = opening != null && closing != null ? Math.abs(opening + sum - closing) < 0.005 : null;
  return { hasBalance, checked, mismatches, sum, totalCheck, opening, closing };
}

// ---------------------------------------------------------------- years
// Full dates (with a year) in the text, never bare 4-digit numbers such as ZIP+4 codes or street numbers.
function fullDatesIn(text, order) {
  const out = [];
  const push = (y, m, d) => { if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1990 && y <= 2099) out.push({ y, m, d }); };
  for (const x of text.matchAll(new RegExp('\\b' + MON_RE + '\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b', 'gi'))) push(+x[3], MONTHS[x[1].toLowerCase().replace('.', '')], +x[2]);
  for (const x of text.matchAll(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?[ -]' + MON_RE + ',?[ -](\\d{4})\\b', 'gi'))) push(+x[3], MONTHS[x[2].toLowerCase().replace('.', '')], +x[1]);
  for (const x of text.matchAll(/(?<![\d.,-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d])/g)) {
    let a = +x[1], b = +x[2]; if (order === 'DMY') [a, b] = [b, a];
    push(x[3].length === 2 ? 2000 + +x[3] : +x[3], a, b);
  }
  for (const x of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) push(+x[1], +x[2], +x[3]);
  for (const x of text.matchAll(new RegExp('\\b' + MON_RE + '\\s+(\\d{4})\\b', 'gi'))) {
    const mo = MONTHS[x[1].toLowerCase().replace('.', '')];
    push(+x[2], mo, new Date(Date.UTC(+x[2], mo, 0)).getUTCDate()); // "September 2026" -> last day of month
  }
  return out;
}
const dnum = d => Date.UTC(d.y, d.m - 1, d.d) / 864e5;

function findPeriod(lines, order) {
  const KEY = /(statement|period|closing|cycle|through|thru|from|ending|as of|opening|beginning|billing|date)/i;
  let found = [];
  for (const l of lines.slice(0, 80)) if (KEY.test(l.text)) found.push(...fullDatesIn(l.text, order));
  if (!found.length) return null;
  found.sort((a, b) => dnum(a) - dnum(b));
  return { start: found[0], end: found[found.length - 1] };
}

function assignYears(txns, period, lines, forcedYear) {
  const missing = txns.some(t => !t.date.y);
  if (!missing) return { source: 'dates', assumed: false };
  if (forcedYear) {
    // The user's chosen year is the year of the latest transaction; earlier months roll back a year.
    const end = { y: forcedYear, m: Math.max(...txns.map(t => t.date.m)), d: 31 };
    const wrap = txns.some(t => t.date.m === 12) && txns.some(t => t.date.m === 1);
    for (const t of txns) if (!t.date.y) t.date = { ...t.date, y: wrap && t.date.m >= 7 ? forcedYear - 1 : forcedYear };
    return { source: 'user', assumed: true, year: forcedYear, end };
  }
  if (period) {
    const lo = dnum(period.start) - 40, hi = dnum(period.end) + 20;
    for (const t of txns) {
      if (t.date.y) continue;
      let best = null, bd = Infinity;
      for (const y of [period.end.y - 1, period.end.y, period.end.y + 1]) {
        const v = dnum({ y, m: t.date.m, d: t.date.d });
        const dd = v < lo ? lo - v : v > hi ? v - hi : 0;
        if (dd < bd) { bd = dd; best = y; }
      }
      t.date = { ...t.date, y: best };
    }
    return { source: 'period', assumed: true, year: period.end.y };
  }
  // No statement period found: use the most common full-date year, rolling over at New Year in row order.
  const counts = {};
  for (const l of lines) for (const d of fullDatesIn(l.text, 'MDY')) counts[d.y] = (counts[d.y] || 0) + 1;
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  let year = best ? +best[0] : new Date().getFullYear(), prevM = null;
  const base = year;
  for (const t of txns) {
    if (t.date.y) { year = t.date.y; prevM = t.date.m; continue; }
    if (prevM != null) { if (t.date.m < prevM - 6) year++; else if (t.date.m > prevM + 6) year--; }
    t.date = { ...t.date, y: year }; prevM = t.date.m;
  }
  return { source: best ? 'text' : 'today', assumed: true, year: base };
}

function iso(d) { return `${String(d.y).padStart(4, '0')}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
function round2(v) { return Math.round(v * 100) / 100; }

// ---------------------------------------------------------------- generic tables (non-statement PDFs)
export function genericTable(lines) {
  if (!lines.length) return [];
  const template = [...lines].sort((a, b) => b.cells.length - a.cells.length)[0];
  const cols = template.cells.map(c => ({ x0: c.x0, x1: c.x1, cx: (c.x0 + c.x1) / 2 }));
  const rows = [];
  for (const l of lines) {
    if (l.cells.length < Math.max(2, Math.ceil(cols.length / 2))) continue;
    const row = new Array(cols.length).fill('');
    for (const c of l.cells) {
      let bi = 0, bd = Infinity;
      cols.forEach((k, i) => {
        const overlap = Math.min(k.x1, c.x1) - Math.max(k.x0, c.x0);
        const d = overlap > 0 ? -overlap : Math.min(Math.abs(k.x0 - c.x0), Math.abs(k.x1 - c.x1));
        if (d < bd) { bd = d; bi = i; }
      });
      row[bi] = row[bi] ? row[bi] + ' ' + c.text : c.text;
    }
    rows.push(row);
  }
  return rows;
}

// ---------------------------------------------------------------- CSV
const FORMULA = /^[=+\-@\t\r]/;
function cell(v, text) {
  let s = v == null ? '' : String(v);
  if (text && FORMULA.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function fmtDate(isoDate, f) {
  const [y, m, d] = isoDate.split('-');
  return f === 'MDY' ? `${m}/${d}/${y}` : f === 'DMY' ? `${d}/${m}/${y}` : isoDate;
}
export function toCSV(txns, format = 'standard', dateFormat = 'ISO') {
  const rows = [];
  const money = v => v == null ? '' : v.toFixed(2);
  const hasBal = txns.some(t => t.balance != null);
  if (format === 'quickbooks') {
    rows.push(['Date', 'Description', 'Amount']);
    for (const t of txns) rows.push([fmtDate(t.date, 'MDY'), cell(t.description, true), money(t.amount)]);
  } else if (format === 'xero') {
    rows.push(['*Date', '*Amount', 'Payee', 'Description', 'Reference']);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat === 'ISO' ? 'DMY' : dateFormat), money(t.amount), '', cell(t.description, true), '']);
  } else if (format === 'split') {
    rows.push(['Date', 'Description', 'Debit', 'Credit', ...(hasBal ? ['Balance'] : [])]);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat), cell(t.description, true), t.amount < 0 ? money(-t.amount) : '', t.amount > 0 ? money(t.amount) : '', ...(hasBal ? [money(t.balance)] : [])]);
  } else {
    rows.push(['Date', 'Description', 'Amount', ...(hasBal ? ['Balance'] : [])]);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat), cell(t.description, true), money(t.amount), ...(hasBal ? [money(t.balance)] : [])]);
  }
  return rows.map(r => r.join(',')).join('\r\n') + '\r\n';
}
export function tableToCSV(rows) {
  const numeric = v => /^[-+]?\(?[$£€]?\d[\d,]*(\.\d+)?\)?$/.test(String(v).trim());
  return rows.map(r => r.map(v => cell(v, !numeric(v))).join(',')).join('\r\n') + '\r\n';
}
