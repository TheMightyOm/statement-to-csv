// Statement to CSV - parsing core. Pure functions, no network, no dependencies.
// Input: pages = [{ items: [{ str, x, y, w, h }] }] in PDF units (y grows upwards), as pdf.js gives them.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';

// ---------------------------------------------------------------- lines and cells
export function buildLines(items) {
  // Drop exact duplicates drawn at the same spot ("fake bold" PDFs draw each word twice).
  const seenAt = new Set();
  const its = items.filter(i => i.str && i.str.trim() !== '').filter(i => {
    const key = i.str + '|' + Math.round(i.x) + '|' + Math.round(i.y);
    if (seenAt.has(key)) return false; seenAt.add(key); return true;
  }).map(i => ({ ...i, h: i.h || 8 }));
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
  const t = s.trim().toLowerCase().replace(/,/g, '')
    .replace(/^(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?\s+/, '')
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, '$1');
  let m;
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return mk(+m[1], +m[2], +m[3]);
  if (/^\d{1,2}\.\d{1,2}$/.test(t)) return null; // 4.20 is an amount
  if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/))) {
    let a = +m[1], b = +m[2];
    const y = m[3] ? fixYear(+m[3]) : null;
    if (order === 'DMY') [a, b] = [b, a];
    return mk(y, a, b);
  }
  if ((m = t.match(new RegExp('^(\\d{1,2})[ -]?' + MON_RE + '(?:[ -]?(\\d{2}|\\d{4}))?$')))) return mk(m[3] ? fixYear(+m[3]) : null, MONTHS[m[2]], +m[1]);
  if ((m = t.match(new RegExp('^' + MON_RE + '[ -]?(\\d{1,2})(?:[ -](\\d{4}))?$')))) return mk(m[3] ? +m[3] : null, MONTHS[m[1]], +m[2]);
  return null;
  function mk(y, mo, d) { const dim = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; return mo >= 1 && mo <= 12 && d >= 1 && d <= dim[mo - 1] ? { y, m: mo, d } : null; }
  function fixYear(y) { return y < 100 ? 2000 + y : y; }
}

// A cell may start with a date followed by other text ("12/03 Grocery Mart"). Split it.
export function splitLeadingDate(text, order) {
  const words = text.split(' ');
  for (let n = Math.min(4, words.length); n >= 1; n--) {
    const d = parseDate(words.slice(0, n).join(' '), order);
    if (!d) continue;
    if (n > 1 && n < words.length && /^\d{2}$/.test(words[n - 1]) && /^[A-Za-z]/.test(words[n] || '')) {
      const shorter = parseDate(words.slice(0, n - 1).join(' '), order);
      if (shorter) return { date: shorter, rest: words.slice(n - 1).join(' ') };
    }
    return { date: d, rest: words.slice(n).join(' ') };
  }
  return null;
}

// ---------------------------------------------------------------- amounts
// Accepts: 1,234.56  -1,234.56  (1,234.56)  1,234.56-  +500.00  -.50  $12.30  -$12.30  $-12.30  12.00 CR  10.00 USD
const AMT_RE = /^([-+(])?\s*([-+])?\s*([$£€₹]|rs\.?|inr)?\s*([-+])?\s*(\d{1,3}(?:[,.]\d{3})*|\d{1,2}(?:,\d{2})+,\d{3}|\d+)?([.,])(\d{2})\s*(\))?\s*(-)?\s*(cr|dr|db|od|o\/d|c|d|overdrawn)?\.?\s*(usd|gbp|eur|cad|aud|inr)?$/i;
// "R412.08", "US$45.00", "S$ 3.20": the currency in front is dropped, the sign before it is kept.
const bareCurrency = s => s.replace(/(^|[\s(+\-\u2212\u2013])(?:(?:US|CA|C|A|AU|NZ|S|HK)\$\s?(?=[-+\u2212\d.])|Rs\.?\s?(?=[-\u2212]?\d[\d,]*\.\d\d\b)|R\s?(?=[-\u2212]?\d[\d,. ]*[.,]\d\d\b)|(?:CHF|ZAR|SGD|NZD)\s?(?=[-+\u2212\d]))/g, '$1');
export function parseAmount(s, decimalComma = false) {
  const m = bareCurrency(s.trim()).replace(/(\d\)?-?)\s?[*\u2020\u2021\u00a7\u00b9\u00b2\u00b3\u2070-\u2079]{1,2}$/, '$1').replace(/^([^$£€]*\d)\s?[€£$]$/, '$1').replace(/^([$£€₹])\s*\(/, '(').replace(/[\u2212\u2013\u2010\u2011](?=\s*[$£€₹]?\s*\d|\.)/g, '-').replace(/^(.*\d)\s*\+$/, '+$1').match(AMT_RE); // "£(10.47)" is (10.47)
  if (!m) return null;
  const [, lead, lead2, , lead3, intRaw = '', sep, dec, close, trail, markRaw] = m;
  if (decimalComma ? sep !== ',' : sep !== '.') return null;
  if (intRaw && /[,.]/.test(intRaw)) {
    const grps = intRaw.replace(/\d/g, '');
    if (new Set(grps).size > 1) return null;
    if (decimalComma ? grps[0] !== '.' : grps[0] !== ',') return null;
  }
  if (lead === '(' && close !== ')') return null;
  if (close === ')' && lead !== '(') return null;
  let v = parseFloat((intRaw.replace(/[,.]/g, '') || '0') + '.' + dec);
  const neg = lead === '(' || [lead, lead2, lead3].includes('-') || trail === '-';
  const mark = markRaw ? (/^cr?$/i.test(markRaw) ? 'CR' : 'DR') : null; // DR, DB, OD and D all mean money out / overdrawn
  if (neg) v = -v;
  return { value: v, mark, paren: lead === '(', plus: !neg && [lead, lead2, lead3].includes('+') };
}

// "1 234.56" and "1 234,56" (French Canada, much of Europe): when the statement groups thousands with spaces and never with
// commas, close the gaps, or "1 234.56" would be read as a stray 1 and an amount of 234.56.
function joinSpaceThousands(lines) {
  const cells = lines.flatMap(l => l.cells);
  const count = re => cells.filter(c => re.test(c.text)).length;
  const spaced = count(/^[-+(\u2212\u2013]?\s?[A-Z]?[$£€]?\s?\d{1,3}(?: \d{3})+[.,]\d{2}\s?[$€]?\)?-?(?:\s?(?:CR|DR|OD))?$/i);
  // Only amounts standing in their own cell count: a footer ("insured up to R100,000.00") or a description ("USD 1250.00") says nothing about the columns.
  const other = count(/^[-+(\u2212\u2013]?\s?[$£€]?\s?(\d{1,3}(?:([.,])\d{3}(?!\2))+[.,]\d{2}|\d{4,}[.,]\d{2})\s?[$€]?\)?-?(?:\s?(?:CR|DR|OD))?$/i);
  if (spaced < 2) return false;
  if (other * 3 >= spaced) return other > 0; // both styles in the columns: read as printed, and say so
  const re = /(?<![\d.,\/]|\d-)(?<!\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|check|cheque|no)[a-z]*\.? )\d{1,3}(?: \d{3})+(?=[.,]\d{2}(?!\d))/gi;
  for (const l of lines) {
    for (const c of l.cells) c.text = c.text.replace(re, m => m.replace(/ /g, ''));
    l.text = l.cells.map(c => c.text).join('  ');
  }
  return false;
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
    if (!amt(first) && l.cells.some(c => amt(c.text))) {
      const m = first.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$/) || first.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
      if (m) vote(+m[1], +m[2]);
    }
    for (const m of l.text.matchAll(/(?<![\d.,])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d.,])/g)) vote(+m[1], +m[2]);
  }
  if (dmy === 0 && mdy === 0) {
    const ukish = lines.some(l => /£|₹|\bgbp\b|sort code|building society|\bplc\b|\bbsb\b|\baud\b|pty\.? ltd|\babn\b|\bifsc\b|\binr\b|\bgst\b/i.test(l.text));
    return { order: ukish ? 'DMY' : 'MDY', guessed: true };
  }
  return { order: dmy > mdy ? 'DMY' : 'MDY', guessed: dmy + mdy < 2 };
}

// Day/month or month/day for the accounting-app files: the style of the statement's own dates, then its currency and bank codes.
// "2 Oct 2026" is day-first even though it needs no order to be read.
function exportOrder(lines, order, settled) {
  // Canadian banks print "Oct 5" and "10/05" as often as "05 Oct", but Intuit's Canadian help asks for dd/mm/yyyy.
  if (lines.some(l => /\bchequing\b|\binterac\b|\bcanad(a|ian)\b|\bcdic\b|\bCAD\b/i.test(l.text))) return 'DMY';
  if (settled) return order;
  let day = 0, month = 0;
  for (const l of lines) {
    const first = l.cells[0]?.text || '';
    if (new RegExp('^\\d{1,2}(st|nd|rd|th)?[ -]?' + MON_RE + '(?![a-z])', 'i').test(first)) day++;
    else if (new RegExp('^' + MON_RE + '[ -]?\\d{1,2}(?!\\d)', 'i').test(first)) month++;
  }
  if (day !== month) return day > month ? 'DMY' : 'MDY';
  const has = re => lines.some(l => re.test(l.text));
  return has(/£|₹|sort code|\biban\b|\bbsb\b|\bifsc\b/i) || (has(/€|\beur\b/i) && !has(/\$/)) ? 'DMY' : order;
}

// ---------------------------------------------------------------- header detection
const ROLE_WORDS = [
  ['date2', /^(post(ing|ed)?|value|effective|settlement|process(ed)?)\s*(date|dt\.?)$|^(post|process)(ed)?$|^date\s+(processed|posted|cleared)$/i],
  ['date', /^sale$|^(trans(action)?\.?\s*|sale\s*|purchase\s*)?(date|dt\.?)$|^date\s*paid$|^date(\s*(posted|paid|of\s+transaction))?$|^(trans|tran|txn)\.?\s*date$/i],
  ['balance', /^(running\s*|closing\s*|available\s*)?bal(ance)?\.?$|^balance\s+(owing|owed|due)$|^(ending\s*)?daily\s*balance$|^balance\s*(after|remaining)?$/i],
  ['num', /^s\.?\s*no\.?$|^sr\.?\s*no\.?$|^card\s*(used|no\.?|number)$|^((ref|chq|cheque|check)\.?\s*(no\.?|number|#)?\s*\/?\s*)+(ref|chq|cheque|check)?\.?\s*(no\.?)?$|^(number|no\.?|check\s*(no\.?|number|#)|chq\s*no\.?|ref(erence)?\s*(no\.?)?|serial\s*no\.?)$/i],
  ['debit', /^amounts?\s+(debited|deducted|withdrawn|taken)\s+from\s+(your|the)\s+account$|^(debits?|withdrawals?(,?\s*(and\s+|&\s*)?(interest|fees?|charges?|purchases?)\b)+|disbursements?|draw-?\s?downs?|(amount\s+)?borrow(ed|ings?)|withdrawals?|distributions?|payments?\s*[-\u2013]\s*out|payments?\s+out|paid\s*out|(money|funds)\s*out|funds\s+advanced|out|payments?\s*(and|&)\s*debits?|withdrawals?\s*(and|&)\s*debits?|withdrawals?\s*\/\s*subtractions|advances?|withdrawals?\s*\/\s*debits?|debits?\s*\/\s*withdrawals?|(checks|cheques)\s*\/\s*debits?|withdrawn|(amounts?\s*)?subtracted|amounts?\s*(deducted|withdrawn)(\s*from\s*your\s*account)?|cheques?\s*(\/|&|and)\s*debits?|subtractions|charges?|outgoing|debit\s*amount|amount\s*debited|dr|withdrawal\s*(amount|amt\.?)|debit\s*amt\.?)$/i],
  ['credit', /^amounts?\s+(credited|added|deposited|paid)\s+(in)?to\s+(your|the)\s+account$|^(credits?|repayments?|deposits?|lodg[e]?ments?|contributions?|invested|payments?\s*[-\u2013]\s*in|payments?\s+in|receipts?|paid\s*in|(money|funds)\s*in|payments?\s+received|in|deposits?\s*(and|&)\s*(other\s*)?credits?|deposits?\s*\/\s*additions|credits?\s*\/\s*deposits?|payments?\s*\/\s*credits?|deposits?\s*\/\s*credits?|amounts?\s*(added|deposited)(\s*to\s*your\s*account)?|additions|incoming|credit\s*amount|amount\s*credited|cr|deposit\s*(amount|amt\.?)|credit\s*amt\.?)$/i],
  ['amount', /^(debits\s*\/\s*credits|amount|transaction\s*amount|amt|(withdrawal|debit)s?\s*\(dr\.?\)\s*\/\s*(deposit|credit)s?\s*\(cr\.?\))$/i],
  ['drcr', /^(dr\s*\/\s*cr|cr\s*\/\s*dr|type|d\/c|debit\s*\/\s*credit)$/i],
  ['description', /^(description|details?|transaction(s)?|transaction\s*(details|description)|particulars|payee|memo|narrative|narration|remarks|merchant|reference|description\s*of\s*transaction|merchant\s*name(\s*or\s*transaction\s*description)?|(?!.*\b(date|amount|balance|debit|credit)\b)[a-z ]{0,30}\b(details|description))$/i],
];
function normHeader(text) {
  return text.replace(/\((?:£|(?:us|ca|cdn|c|au|a|nz)?\s?\$|€|₹|gbp|usd|eur|cad|aud|inr|rs\.?)\)/gi, ' ').replace(/[£$€]/g, ' ').replace(/[:*]/g, ' ').replace(/\s+/g, ' ').trim();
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
    if (/^(vat|gst|hst|tax)\b(?!.*\bdate\b)|\baccrued\b/i.test(normHeader(c.text))) { out.push({ ...c, role: null }); continue; } // for information only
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
        if (r && !(n === 1 && /^(in|out|cr|dr|no\.?|type)$/i.test(normHeader(phrase)) && words.length > 1)) {
          const x0 = c.x0 + pos * per;
          found.push({ text: phrase, before: words.slice(Math.max(0, i - 2), i).join(' '), x0, x1: x0 + phrase.length * per, y: c.y, h: c.h, role: r });
          pos += phrase.length + 1; i += n; matched = true; break;
        }
      }
      if (!matched) { pos += words[i].length + 1; i++; }
    }
    if (found.length) out.push(...found); else out.push({ ...c, role: null });
  }
  // Beside a money-out column (Advances, Withdrawals, Purchases), a bare "Payments" column is money paid in.
  if (out.some(c => c.role === 'debit') && !out.some(c => c.role === 'credit'))
    for (const c of out) if (!c.role && /^payments?(\s*received)?$/i.test(normHeader(c.text))) c.role = 'credit';
  // Between "Debits", "Credits" and "Balance", a "Charges" column is the bank's own fee on that line, not a second money-out column.
  const feeName = /^(bank\s+|service\s+)?(fees?|charges?)$/i;
  if (['credit', 'balance'].every(r => out.some(c => c.role === r)) && out.some(c => c.role === 'debit' && !feeName.test(normHeader(c.text))))
    for (const c of out) if (c.role === 'debit' && feeName.test(normHeader(c.text))) c.role = null;
  // Beside a money-in column (Receipts), a bare "Payments" column is money paid out.
  if (out.some(c => c.role === 'credit' && /receipt/i.test(c.text)) && !out.some(c => c.role === 'debit'))
    for (const c of out) if (!c.role && /^payments?$/i.test(normHeader(c.text))) c.role = 'debit';
  return out;
}

function findHeader(line) {
  if (line.cells.length < 2) return null;
  if (/minimum (re)?payment|credit limit|payment due|available credit/i.test(line.text)) return null; // a card's payment box, not a table
  if (/\b(credit|debit)\s+card\s+(number|no\b)/i.test(line.text) && /\bstatement\s+date\b/i.test(line.text)) return null; // "Credit Card Number XXXX 18  Statement Date 24 Nov"
  const cells = splitHeaderCells(line);
  if (!cells.some(c => c.role === 'date') && cells.some(c => c.role === 'date2')) cells.find(c => c.role === 'date2').role = 'date';
  // A plain "Payments" column is whatever the column beside it isn't: out beside "Deposits", in beside "Charges".
  const pays = cells.filter(c => !c.role && /^payments?$/i.test(normHeader(c.text))), has = r => cells.some(c => c.role === r);
  if (pays.length === 1 && has('credit') !== has('debit')) pays[0].role = has('credit') ? 'debit' : 'credit';
  const roles = cells.map(c => c.role).filter(Boolean);
  const numeric = roles.filter(r => ['debit', 'credit', 'amount', 'balance'].includes(r)).length;
  if (cells.length === 2 && roles.includes('date') && roles.includes('amount')) cells.find(c => c.role === 'amount').role = 'balance'; // DATE | AMOUNT with no description: a daily balance table
  if (cells.length === 2 && roles.includes('date') && (roles.includes('balance') || roles.includes('amount'))) return { cells: cells.filter(c => c.role), extra: '' }; // daily balance table
  if (!roles.includes('date') || numeric < 1 || cells.length < 3) return null;
  const other = cells.filter(c => !c.role);
  if (other.length > 2) return null;
  return { cells: cells.filter(c => c.role), extra: other.map(c => c.text).join(' ') };
}

function mergeLines(group) {
  const cells = [];
  for (const l of group) for (const c of l.cells) {
    const hit = cells.find(k => Math.min(k.x1, c.x1) - Math.max(k.x0, c.x0) > Math.min(c.x1 - c.x0, k.x1 - k.x0) * 0.3);
    if (hit) { hit.text = hit.text + ' ' + c.text; hit.x0 = Math.min(hit.x0, c.x0); hit.x1 = Math.max(hit.x1, c.x1); }
    else cells.push({ ...c });
  }
  cells.sort((a, b) => a.x0 - b.x0);
  return { ...group[0], cells, text: cells.map(c => c.text).join('  ') };
}

// "Total in £226.75  Total out £133.59", "Money in ... Money out ...", "Total deposits ... Total withdrawals ...".
function findInOutTotals(lines, amt, decimalComma) {
  const IN = /\b(total|money|paid)\s+(in|deposits(\s+and\s+(other\s+)?(credits|additions))?|credits|paid in)\b/i;
  const OUT = /\b(total|money|paid)\s+(out|withdrawals(\s+and\s+(other\s+)?(debits|subtractions))?|debits|paid out)\b/i;
  let tin = null, tout = null;
  for (const l of lines.slice(0, 60)) {
    const first = l.cells[0]?.text || '';
    if (parseDate(first, 'MDY') || parseDate(first, 'DMY') || splitLeadingDate(first, 'MDY')) continue; // a transaction row
    if (!l.cells.some(c => IN.test(c.text.slice(0, 24)) || OUT.test(c.text.slice(0, 24)))) continue; // label must start a cell
    if (tin == null) { const v = amountAfter(l.text, IN, amt, decimalComma); if (v != null) tin = Math.abs(v); }
    if (tout == null) { const v = amountAfter(l.text, OUT, amt, decimalComma); if (v != null) tout = Math.abs(v); }
  }
  return { in: tin, out: tout };
}

function isTotal(text, date, amount, groupSum, balRow, columns) {
  if (!text) return false;
  if (TOTAL_RE.test(text) && !date) return true;
  if (/^closing\s+totals?$/i.test(text.trim())) return true; // "Nov 30  Closing totals  1,200.00  1,200.00"
  if (!date && /^\s*total\s+(overdraft|returned\s+item|nsf|paid\s+item|insufficient)/i.test(text)) return true; // Reg DD fee summary box
  if (!date && /^\s*transactions\s+this\s+cycle\b/i.test(text)) return true; // card subtotal per card number
  if (!date && amount != null && !columns && /\bcard\s+ending\b/i.test(text) && (Math.abs(amount - groupSum) < 0.005 || !/\b(payment|pmt|transfer|purchase|refund|reversal|withdrawal)\s+(to|from|at|on|with|by)\b/i.test(text))) return true; // a card's subtotal; in money in / money out columns it is a purchase
  if (!date && /only the minimum payment|you will pay off the balance|estimated total of|minimum payment warning|\(savings\s*=|if you (make|pay)\b.*\beach month/i.test(text)) return true; // the card's minimum-payment warning table
  if (!date && /^\s*(arranged\s+)?overdraft limit|^\s*credit limit|^\s*available credit|fee period|monthly service fee summary|\byou paid\b/i.test(text)) return true; // limits and fee summaries are not transactions
  if (!date && !balRow && /\d{1,2}\.\d{1,3}\s?%/.test(text) && /\b(rates?|apr|ear)\b/i.test(text) && !/^\s*interest\b(?!\s+rates?\b)|interest\s+(paid|credited|earned|charged)/i.test(text)) return true; // interest-rate table lines, not interest payments
  if (!date && !balRow && (amount == null || /^\s*(your\s+|total\s+|new\s+)?(cash\s*back|rewards?|points|daily\s+cash)\b/i.test(text)) && /cash\s*back|rewards?\s+(earned|balance|summary|available)|points\s+(earned|balance|available)/i.test(text)) return true; // a box label starts with the word; "TESCO STORES CASHBACK" on an undated row is a transaction // rewards boxes are not transactions // per-cardmember summary line (with its amount)
  if (!date && amount != null && groupSum > 0 && Math.abs(amount - groupSum) < 0.005 && /^\d+\s+(items?|transactions?|entries|deposits?|credits?|debits?|checks?|cheques?|withdrawals?|payments?)$/i.test(text.trim())) return true; // "2 items 1,000.00"
  if (/\b(sub)?total:?$/i.test(text.trim()) && !date) return true;
  if (/totals?\s+(at|to)\s+end\s+of\s+(page|period|statement)|page\s+totals?/i.test(text)) return true;
  // "TOTAL SERVICE STN" is a merchant; a total line's amount equals the sum of the rows above it.
  if (/\btotals?\b/i.test(text) && !date && (amount == null || (groupSum === 0 && /^(grand\s+|account\s+|statement\s+|period\s+)?(sub-?)?totals?(\s+(for|of|this|debits|credits|withdrawals|deposits|deductions|fees|interest|charges|payments|purchases|amount|period|transactions|new|balance|activity)\b|\s*[:$£€(\-]|\s+\d|\s*$)/i.test(text)) || Math.abs(amount - groupSum) < 0.005)) return true;
  if (!date && /\btotal\s+(transactions|fees|interest|purchases|payments|charges|deposits|withdrawals|credits|debits|for this period|this period|new charges)\b/i.test(text)) return true;
  if (!date && /^(deposits|withdrawals|checks|cheques|debits|credits|fees|dividends|other)\b[a-z &]*\(\d+\)$/i.test(text)) return true;
  return false;
}

// Opening and closing balances: "Opening balance 1,000.00", a horizontal summary with labels on one
// line and amounts under them on the next, or "Balance as on <date>" lines (first = opening, last = closing).
function findBalances(lines, amt, decimalComma) {
  let opening = null, closing = null, cf = false; const openC = [], closeC = [], mid = [], totals = [];
  const EXCLB = /(rewards?|points|miles|cash ?back|credit limit|available credit|minimum payment|past due|year-to-date|ytd)/i;
  for (const l0 of lines) {
    // Drop "Minimum Payment Due $25.00"-style label/amount pairs, keep the rest of the line.
    const keep = []; for (let i = 0; i < l0.cells.length; i++) { if (EXCLB.test(l0.cells[i].text)) { if (l0.cells[i + 1] && amt(l0.cells[i + 1].text)) i++; continue; } keep.push(l0.cells[i]); }
    const l = { ...l0, cells: keep, text: keep.map(c => c.text).join('  ') };
    if (!keep.length || EXCLB.test(l.text)) continue;
    const first = l.cells[0]?.text || '';
    if ((parseDate(first, 'MDY') || parseDate(first, 'DMY') || splitLeadingDate(first, 'MDY')) && l.cells.some(c => amt(c.text))) continue;
    const oc = amountAfter(l.text, OPEN_RE, amt, decimalComma) ?? (OPEN_RE.test(l.text) && /\bbal(ance)?\s+nil\.?$/i.test(l.text) ? 0 : null); if (oc != null) openC.push(oc);
    if (opening == null && oc === 0) opening = 0; // "OPENING BALANCE  Nil"
    // 'Total beginning balance' / 'Total ending balance': all accounts added together, never one account's figure.
    if (/\btotal\b(?!\s+(credits?|debits?|deposits?|withdrawals?|payments?|fees?|charges|interest|money|paid)\b)/i.test(l.text)) { if (oc != null) totals.push(oc); const tc = amountAfter(l.text, CLOSE_RE, amt, decimalComma, 'last'); if (tc != null) totals.push(tc); }
    // Page-to-page carried/brought-forward figures: usable as a fallback, but never proof that every row was read.
    if (/brought\s+forward|b\/f|carried\s+forward|c\/f/i.test(l.text)) { const mv = amountAfter(l.text, /brought\s+forward|b\/f|carried\s+forward|c\/f/i, amt, decimalComma, 'last'); if (mv != null) mid.push(mv); }
    const ccand = amountAfter(l.text, CLOSE_RE, amt, decimalComma, 'last'); if (ccand != null) closeC.push(ccand);
    if (opening == null) opening = amountAfter(l.text, OPEN_RE, amt, decimalComma);
    const c = amountAfter(l.text, CLOSE_RE, amt, decimalComma, 'last');
    if (c == null) continue;
    if (/carried\s+forward|c\/f/i.test(l.text)) { closing = c; cf = true; } // last carried-forward wins
    else if (closing == null) closing = c;
  }
  for (let i = 0; i < lines.length - 1 && (opening == null || closing == null); i++) {
    const l = lines[i], next = lines[i + 1];
    if (next.page !== l.page || l.y - next.y > l.h * 2.6) continue;
    // "Txn Date, Narration, Withdrawal, Deposit, Closing Balance" over a dated row: the running balance column of the table, not the final balance.
    if (l.cells.length >= 4 && l.cells.some(c => /\bdate\b/i.test(c.text)) && (parseDate(next.cells[0].text, 'DMY') || parseDate(next.cells[0].text, 'MDY')) && next.cells.some(c => /[a-z]{3}/i.test(c.text))) continue;
    for (const c of l.cells) {
      const isOpen = OPEN_RE.test(c.text) && !amt(c.text), isClose = CLOSE_RE.test(c.text) && !amt(c.text);
      if (!isOpen && !isClose) continue;
      if (!OPEN_RE.test(c.text) && !CLOSE_RE.test(c.text)) continue;
      const cx = (c.x0 + c.x1) / 2;
      let best = null, bd = Infinity;
      for (const k of next.cells) {
        const a = amt(k.text.replace(/^[=+]\s*/, ''));
        if (!a) continue;
        const d = Math.abs((k.x0 + k.x1) / 2 - cx);
        if (d < bd) { bd = d; best = a; }
      }
      if (best && bd < 80) {
        const v = best.mark === 'DR' ? -Math.abs(best.value) : best.value;
        if (isOpen) openC.push(v); if (isClose) closeC.push(v);
        if (isOpen && opening == null) opening = v;
        if (isClose && closing == null) closing = v;
      }
    }
  }
  // Horizontal summaries whose labels wrap onto two lines ("Previous / Balance", "Total Amount / due")
  // above a line of three or more amounts.
  const H_OPEN = /^(previous|opening|last|prior)\s+(statement\s+|month'?s?\s+)?balance$/i;
  const H_CLOSE = /^(new|closing|ending|current|statement)\s+balance$|^total\s+(amount\s+)?(due|dues|outstanding)$|^balance\s+due$/i;
  for (let i = 0; i + 2 < lines.length && (opening == null || closing == null); i++) {
    const a1 = lines[i], a2 = lines[i + 1], v = lines[i + 2];
    if (a1.page !== v.page || a2.page !== v.page || a1.y - v.y > a1.h * 4.5) continue;
    const vals = v.cells.filter(k => amt(k.text.replace(/^[=+\-]\s*/, '')));
    if (vals.length < 3 || vals.length !== v.cells.length || a1.cells.some(c => amt(c.text)) || a2.cells.some(c => amt(c.text))) continue;
    for (const c of a1.cells) {
      const cx = (c.x0 + c.x1) / 2;
      const under = a2.cells.filter(k => Math.abs((k.x0 + k.x1) / 2 - cx) < 40);
      const label = [c.text, ...under.map(k => k.text)].join(' ').replace(/\s+/g, ' ').trim();
      const isOpen = H_OPEN.test(label), isClose = H_CLOSE.test(label);
      if (!isOpen && !isClose) continue;
      let best = null, bd = Infinity;
      for (const k of vals) { const d = Math.abs((k.x0 + k.x1) / 2 - cx); if (d < bd) { bd = d; best = amt(k.text.replace(/^[=+\-]\s*/, '')); } }
      if (!best || bd >= 80) continue;
      const val = best.mark === 'DR' ? -Math.abs(best.value) : best.value;
      if (isOpen && opening == null) { opening = val; openC.push(val); }
      if (isClose && closing == null) { closing = val; closeC.push(val); }
    }
  }
  const asOn = [], asOnDates = [];
  lines.forEach((l, i) => {
    // "Balance on 30 November 2026" at the end of a line, its amount alone on the next one
    const next = lines[i + 1], wrapped = /balance\s+(as\s+)?(on|at|of)\s+[\w\s/.,-]{4,20}$/i.test(l.text) && !amt(l.cells[l.cells.length - 1].text) && next && next.page === l.page && l.y - next.y <= l.h * 2.6 && next.cells.length === 1 && amt(next.cells[0].text);
    const parts = (wrapped ? l.text + ' ' + next.text : l.text).split(/(?=balance\s+(?:as\s+)?(?:on|at|of)\b)/i); for (const part of parts) { const v = amountAfter(part, /balance\s+(as\s+)?(on|at|of)\b/i, amt, decimalComma); if (v != null) { asOn.push(v); asOnDates.push(part.match(/^balance\s+(?:as\s+)?(?:on|at|of)\s+(\d{1,2}(?:st|nd|rd|th)?[\s\/.-]+[a-z\d]+[\s\/.,-]+\d{2,4}|[a-z]{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{4}-\d\d-\d\d)(?![\d,.]*\d)/i)?.[1]); } }
  });
  // The dates say which one is the opening balance; a page may print the latest first.
  const when = ['DMY', 'MDY'].map(o => asOnDates.map(d => { const x = d && parseDate(d.replace(/(\d)(st|nd|rd|th)\b/i, '$1'), o); return x ? iso(x) : null; })).find(list => list.every(Boolean));
  if (when && asOn.length >= 2 && when[0] > when[when.length - 1]) asOn.reverse();
  if (asOn.length >= 2) { if (opening == null) opening = asOn[0]; if (closing == null) closing = asOn[asOn.length - 1]; openC.push(asOn[0]); closeC.push(asOn[asOn.length - 1]); }
  return { opening, closing, openC, closeC, mid, totals };
}

// Description-only lines belong to the nearest transaction row, if they are closer than a row pitch.
// This handles both top-aligned wraps and vertically centred cells, and leaves sub-headings alone.
function attachContinuations(txns, conts) {
  const gaps = [];
  for (let i = 1; i < txns.length; i++) if (txns[i].page === txns[i - 1].page) gaps.push(txns[i - 1].y - txns[i].y);
  gaps.sort((a, b) => a - b);
  const pitch = gaps.length ? gaps[Math.floor(gaps.length * 0.25)] : 20; // typical single-row spacing
  const limit = h => Math.max(pitch * 0.72, h * 1.35);
  // Layout direction: wrapped lines before a section's first row belong below (bottom-aligned rows);
  // lines after its last row belong above (top-aligned rows).
  let before = 0, after = 0;
  for (const c of conts) {
    const sec = txns.filter(t => t.page === c.page && t.section === c.section);
    if (!sec.length) continue;
    if (c.y > Math.max(...sec.map(t => t.y))) before++; else if (c.y < Math.min(...sec.map(t => t.y))) after++;
  }
  // Lines clearly closer to the row above than to the row below, and none the other way, mean every row starts its own block: a line
  // left halfway by a blank one still belongs to the row above.
  let up = 0, down = 0;
  for (const c of conts) {
    const sec = txns.filter(t => t.page === c.page && t.section === c.section).map(t => t.y - c.y);
    const above = Math.min(...sec.filter(d => d > 0)), below = Math.min(...sec.filter(d => d < 0).map(d => -d));
    if (above < below * 0.6) up++; else if (below < above * 0.6) down++;
  }
  const mode = before >= 2 && after === 0 ? 'next' : before === 0 && up >= 2 && down === 0 ? 'above' : 'nearest';
  // Members are transaction lines plus continuation lines already attached; attach in passes so a
  // three-line description chains line by line.
  const members = txns.map(t => ({ y: t.y, page: t.page, section: t.section, t }));
  let pending = [...conts], changed = true;
  while (pending.length && changed) {
    changed = false;
    const rest = [];
    for (const c of pending) {
      let best = null, bd = Infinity;
      for (const m of members) {
        if (m.page !== c.page || m.section !== c.section) continue;
        if (mode === 'next' && m.y > c.y) continue; // bottom-aligned: a wrapped line belongs to the row at or below it
        if (mode === 'above' && m.y < c.y) continue;
        const d = Math.abs(m.y - c.y);
        if (d < bd || (d === bd && m.y > c.y)) { bd = d; best = m; }
      }
      // A description that ends mid-token ("TRANSFER-", "NEFT*", "UPI/") continues on the line below it.
      const above = members.filter(m => m.page === c.page && m.section === c.section && m.y > c.y).sort((a, b) => a.y - b.y)[0];
      if (above && /[-*\/&:,]$/.test((above.t.below.length ? above.t.below[above.t.below.length - 1].text : above.t.description || '').trim()) && above.y - c.y <= limit(c.h) * 1.6) { best = above; bd = above.y - c.y; }
      if (best && bd <= (mode === 'next' ? limit(c.h) * 2.2 : limit(c.h))) {
        (c.y > best.t.y ? best.t.above : best.t.below).push(c);
        members.push({ y: c.y, page: c.page, section: c.section, t: best.t });
        changed = true;
      } else rest.push(c);
    }
    pending = rest;
  }
  for (const t of txns) {
    const parts = [...t.above.sort((a, b) => b.y - a.y).map(c => c.text), t.description, ...t.below.sort((a, b) => b.y - a.y).map(c => c.text)];
    t.description = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }
}

// ---------------------------------------------------------------- main
const OPEN_RE = /(?:\d{4}\s+)?(opening|beginning|previous|prior|starting|start)\s+(statement\s+|monthly\s+|account\s+|total\s+|principal\s+|loan\s+|ledger\s+)?(bal(ance)?|dues)\b|balance\s+from\s+(previous\s+|last\s+)?statement|last\s+(statement|month['’]?s?(\s+statement)?)\s+balance|balance\s+last\s+statement|balance\s+at\s+(the\s+)?start(?!\s+of\s+(the\s+)?(year|tax))(\s+of\s+(the\s+)?(period|statement))?|balance\s+(brought|b\/f|forward)|brought\s+forward/i;
const CLOSE_RE = /(?<!\b(?:previous|prior|opening|beginning|last)\s)(closing|ending|new|end|total)\s+(statement\s+|account\s+|principal\s+|loan\s+|ledger\s+)?bal(ance)?\b|balance\s+this\s+statement|balance\s+at\s+(the\s+)?close(\s+of\s+business)?|balance\s+at\s+(the\s+)?end(?!\s+of\s+(the\s+)?(year|tax|page))(\s+of\s+(the\s+)?(period|statement))?|total\s+dues|total\s+outstanding\b(?!\s+(principal|loan|cheques?|checks?|items?|deposits?|authori[sz]ations?))|balance\s+(carried|c\/f)|carried\s+forward/i;
const TOTAL_RE = /^(sub)?totals?(\s+(of\s+)?(deposits|withdrawals|debits|credits|checks|fees|interest|purchases|payments|charges|additions|subtractions|for|this|amount|balance|transactions|paid|money|card|atm|electronic|other|daily|new|cash|returns)\b|\s*[:$£€]|\s*$)/i;
const NOISE_RE = /^(page \d+( of \d+)?|continued( on (the )?next page| overleaf| from| on)?|statement continued)\b/i;
const FOOTER_RE = /(member fdic|equal housing|page \d+ of|customer service|call us|statement continues|important information|^continued\b)/i;
export const PAY_RE = /^(cc|card)\s+payment\s+(via\s+|by\s+|-\s*)?(net\s?banking|upi|neft|imps|bbps|billdesk|autopay)\b|payment\s*[-\u2013]?\s*thank\s*you|thank\s*you|\bautopay\b|payment\s+received|(automatic|giro|online|internet|mobile|electronic|direct\s+debit)\s+payment\b|^payment\b|^repayment\b|^bpay\b|^faster\s+payment\b|^(ach|eft)\s+payment\s*$|\bpa?ymt\b|\b(web|auto|online|mobile|internet|electronic)\s*pmt\b|^pmt\b|internet\s+transfer\s+from\s+account|transfer\s+from\s+(checking|savings|account)\s+ending/i;
export const NOT_PAY_RE = /\bfee\b|charge|interest|protection|insurance|paymentus/i;
const DEP_WORDS = /(deposits|additions|credits|money in|paid in|payments received|incoming|payments? in\b|transfers? in\b|interest (earned|paid)|dividends?)/i;
const WD_WORDS = /(outgoing|payments? out\b|transfers? out\b|withdrawals|subtractions|deductions|debits|checks paid|\bchecks\b|cheques|fees|purchases|charges|money out|paid out|card transactions|payments)/i;

// "Easy Access Saver", "Cash ISA", "Savings Account Statement"; not a shop or fuel card's "Fuel savings" line.
const saverName = t => /^(\S+ ){0,4}(isa|saver|savings)( statement| account)*$/i.test(t) && !/\b(fuel|fleet|total|loyalty|member|store|card|your|instant|coupon|gas)\s+savings$/i.test(t);

export function parseStatement(pages, opts = {}) {
  const allLines = [];
  pages.forEach((p, pi) => buildLines(p.items).forEach(l => { l.page = pi + 1; allLines.push(l); }));
  const totalChars = allLines.reduce((n, l) => n + l.text.length, 0);
  if (totalChars < 20) return { kind: 'no-text', txns: [], lines: allLines };

  // "412.00(Dr)" (India) is "412.00 DR".
  for (const l of allLines) if (/\d[.,]\d{2}\s?\((?:cr|dr)\.?\)/i.test(l.text)) {
    for (const c of l.cells) c.text = c.text.replace(/(\d[.,]\d{2})\s?\((cr|dr)\.?\)(?=\s|$)/gi, '$1 $2');
    l.text = l.cells.map(c => c.text).join('  ');
  }
  // A sort code such as 09-01-28 is not a date.
  for (const l of allLines) if (/sort\s*code\W{0,3}\d\d-\d\d-\d\d/i.test(l.text)) {
    for (const c of l.cells) c.text = c.text.replace(/(sort\s*code\W{0,3}|^)(\d\d)-(\d\d)-(\d\d)(?!\d)/i, '$1$2$3$4');
    l.text = l.cells.map(c => c.text).join('  ');
  }
  // "11/12/26*": the mark points to a footnote ("*Indicates posting date").
  for (const l of allLines) if (l.cells.length && /^[\w/.\- ]{4,12}?\s?[*\u2020\u2021]/.test(l.cells[0].text)) {
    const bare = l.cells[0].text.replace(/^(\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?|[a-z]{3,9}\.? \d{1,2}|\d{1,2} [a-z]{3,9})\s?[*\u2020\u2021]+(?=\s|$)/i, '$1');
    if (bare !== l.cells[0].text) { l.cells[0].text = bare; l.text = l.cells.map(c => c.text).join('  '); }
  }
  const mixedThousands = joinSpaceThousands(allLines);
  const decimalComma = opts.decimalComma ?? detectDecimalComma(allLines);
  const amt = s => parseAmount(s, decimalComma);
  // "476.62" with "OD" printed in a column of its own beside it: the letters belong to the balance.
  for (const l of allLines) {
    const n = l.cells.length, od = l.cells[n - 1], bal = l.cells[n - 2];
    if (n < 3 || !/^o\/?d$/i.test(od.text.trim()) || !amt(bal.text) || amt(bal.text).mark || od.x0 - bal.x1 > l.h * 6) continue;
    bal.text += ' ' + od.text.trim(); bal.x1 = od.x1; l.cells.pop(); l.text = l.cells.map(c => c.text).join('  ');
  }
  const det = detectDateOrder(allLines, amt);
  const order = opts.dateOrder ?? det.order;
  // "Payments | Card Number | Amount" over dated rows (American Express): the first heading names the table, not its column of dates.
  for (let i = 0; i < allLines.length - 1; i++) {
    const h = allLines[i], n = h.cells.length, r = allLines[i + 1];
    if (n < 2 || n > 3 || !/^(payments?|credits?|payments and( other)? credits|refunds?|fees)$/i.test(h.cells[0].text.trim()) || !/^amount$/i.test(h.cells[n - 1].text.trim()) || (n === 3 && !/^(card (number|no\.?)|description|details)$/i.test(h.cells[1].text.trim()))) continue;
    if (r.page !== h.page || r.cells.length < 3 || !parseDate(r.cells[0].text, order) || !amt(r.cells[r.cells.length - 1].text)) continue;
    const name = { ...h, cells: [h.cells[0]], text: h.cells[0].text, y: h.y + 0.1 };
    const cells = [{ ...h.cells[0], text: 'Date', x0: r.cells[0].x0, x1: r.cells[0].x1 }, { ...r.cells[1], text: 'Description' }, h.cells[n - 1]];
    allLines.splice(i, 1, name, { ...h, cells, text: cells.map(c => c.text).join('  ') }); i++;
  }
  const dateOrderGuessed = opts.dateOrder ? false : det.guessed;

  let { opening, closing, openC, closeC, mid, totals } = findBalances(allLines, amt, decimalComma);
  let period = findPeriod(allLines, order);
  if (period && period.order && period.order !== order && !opts.dateOrder && det.guessed) return parseStatement(pages, { ...opts, dateOrder: period.order });

  let header = null, prevHeader = null, recent = [], ignoring = false, tail = null, inSummary = false, recap = false; const tabled = [], skippedRows = [];
  let alignedPage = null, baseHeader = null;
  const txns = [], unread = [], conts = []; let openCol = null, closeCol = null, cardCredit = false, bottomOpen = null;
  let lastDate = null, section = 0, titleSince = false, pendingDate = null, groupSum = 0, badDates = 0, pendingSkipped = 0, summarySkipped = 0, skipNextBalanceWord = false;
  const pendingLines = new Set();
  // "Details, Service Fee, Debits, Credits, Date, Balance" with dates like "11 02": the date stands after the amounts, month first, no slash. Move it
  // to the front and name the month. Which part is the month shows in the column itself: it changes less often than the day.
  allLines.forEach((h, i) => {
    const d = h.cells.find(c => /^date$/i.test(normHeader(c.text)));
    if (!d || h.cells.indexOf(d) < 3 || !h.cells.some(c => /^balance$/i.test(normHeader(c.text))) || h.cells.some(c => amt(c.text))) return;
    const rows = [];
    for (let j = i + 1; j < allLines.length; j++) { const c = allLines[j].cells.find(x => /^\d{2} \d{2}$/.test(x.text.trim()) && Math.abs((x.x0 + x.x1) / 2 - (d.x0 + d.x1) / 2) < 8); if (c) rows.push({ j, c, a: +c.text.trim().slice(0, 2), b: +c.text.trim().slice(3) }); }
    const kinds = k => new Set(rows.map(r => r[k])).size, monthFirst = kinds('a') < kinds('b');
    if (rows.length < 2 || kinds('a') === kinds('b') || rows.some(r => (monthFirst ? r.a : r.b) > 12 || (monthFirst ? r.a : r.b) < 1)) return;
    const edge = Math.min(...h.cells.map(c => c.x0)) - 60;
    for (const { j, c, a, b } of rows) {
      const l = allLines[j], rest = l.cells.filter(x => x !== c && !/^#+$/.test(x.text.trim()));
      const cells = [{ ...c, text: `${monthFirst ? b : a} ${MONTH_NAMES[(monthFirst ? a : b) - 1]}`, x0: edge, x1: edge + 30 }, ...rest];
      allLines[j] = { ...l, cells, text: cells.map(y => y.text).join('  ') };
    }
    const cells = [{ ...d, x0: edge, x1: edge + 30 }, ...h.cells.filter(c => c !== d)];
    allLines[i] = { ...h, cells, text: cells.map(y => y.text).join('  ') };
  });
  // A summary table ("Product, Opening balance, Money out, Money in, Closing balance") further down, before a second currency's rows, holds totals, not rows.
  const totalsOnly = new Set();
  allLines.forEach((l, i) => {
    if (!/\bopening balance\b/i.test(l.text) || !/\bclosing balance\b/i.test(l.text) || l.cells.length < 3 || l.cells.some(c => amt(c.text))) return;
    for (const m of allLines.slice(i + 1, i + 6)) { if (m.cells.filter(c => amt(c.text)).length < 3 || parseDate(m.cells[0].text, order)) break; totalsOnly.add(m); }
  });
  for (let li = 0; li < allLines.length; li++) {
    let l = allLines[li];
    if (totalsOnly.has(l)) continue;
    let h = findHeader(l), used = 0;
    // A line that starts with a date is a transaction ("11/02/2026 POINT OF SALE WITHDRAWAL"), never a column heading.
    if (h && l.cells[0] && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order))) h = null;
    // Headers that wrap onto two or three lines ("Transaction / Date", "Withdrawal / Amt."): keep the
    // version that finds the most columns.
    const plain = g => g.every(x => !x.cells.some(c => amt(c.text) || parseDate(c.text, order)));
    if (plain([l]) && (l.cells.length >= 2 || /^(date|transaction|trans\.?|posting|value|withdrawals?|deposits?|money|paid|debits?|credits?|balance)\b/i.test(l.cells[0].text)) && l.cells.some(c => roleOf(c.text) || /^(transaction|trans\.?|txn|posting|value|withdrawals?|withdrawn|deposits?|deposited|amounts?|money|paid|debit|credit|closing|running|ending|available|date of|date|merchant name|sale)$/i.test(c.text))) {
      for (const k of [1, 2, 3]) {
        const group = allLines.slice(li, li + k + 1);
        if (group.length !== k + 1 || !group.every(g => g.page === l.page) || l.y - group[k].y > l.h * (k + 1.6) || !plain(group)) continue;
        const merged = mergeLines(group);
        const m = findHeader(merged);
        // a merged cell built from a one-cell first line must read as one column name ("Date of Transaction")
        const lone = l.cells.length === 1 ? merged.cells.find(c => c.x0 <= l.cells[0].x1 && c.x1 >= l.cells[0].x0) : null;
        const realDate = x => x && x.cells.some(c => c.role === 'date' && !/post|value|effective|process/i.test(c.text));
        if (m && (!lone || roleOf(lone.text)) && (!h || m.cells.length > h.cells.length || (m.cells.length === h.cells.length && realDate(m) && !realDate(h)))) { h = m; used = k; }
      }
    }
    if (h) {
      li += used;
      prevHeader = header && !header.ignore ? header : prevHeader;
      header = buildColumns(h.cells); header.page = l.page; alignedPage = null;
      let above = recent.length ? recent[recent.length - 1] : null;
      if (above && recent.length > 1 && !above.cells.some(c => amt(c.text)) && /[.!?]$/.test(above.text.trim())) above = recent[recent.length - 2];
      const headingLike = x => x.split(/\s+/).length <= 8 && !/[.!?]$/.test(x.trim()) && !/\bshown\b|\bmeans\b|\bincluded\b/i.test(x);
      // The holders' names printed again at the top of a later page ("RENEE A DOBBS AND MARCUS DOBBS") start no new section.
      const nameWords = x => x.toLowerCase().split(/[^a-z']+/).filter(w => w && !/^(and|or|mr|mrs|ms)$/.test(w));
      const holderAgain = !!above && !!prevHeader && above.page > 1 && !/\d/.test(above.text) && !allLines.some(x => x.page === above.page && x.y > above.y + 1)
        && !/\b(accounts?|savings?|checking|chequing|current|deposits?|credits?|debits?|withdrawals?|payments?|checks?|cheques?|fees?|charges?|interest|transactions?|activity|purchases?|transfers?|card|loan|pending|statement|summary)\b/i.test(above.text)
        && (seen => nameWords(above.text).length >= 2 && nameWords(above.text).every(w => seen.has(w)))(new Set(allLines.slice(0, 8).filter(x => x.page === 1).flatMap(x => nameWords(x.text))));
      const aboveText = above && !holderAgain && !above.cells.some(c => amt(c.text)) && !TOTAL_RE.test(above.text) && !/page \d/i.test(above.text) && headingLike(above.text) ? above.text : '';
      const titleText = (h.extra + ' ' + aboveText).trim();
      const ctx3 = recent.slice(-3).map(x => x.text).join(' ') + ' ' + h.extra;
      const headingLines = recent.slice(-3).filter(x => x.page === l.page && !x.cells.some(c => amt(c.text)) && x.text.split(/\s+/).length <= 6 && !/[.!?]$/.test(x.text.trim())).map(x => x.text);
      // "No pending transactions" and "Posted" end whatever pending heading stood above them.
      const settled = headingLines.findLastIndex(x => /^no\s+(pending|recent)\b|^(posted|completed|cleared|booked)( transactions?| activity)?:?$/i.test(x.trim()));
      const headingCtx = headingLines.slice(settled + 1).join(' ') + ' ' + h.extra;
      header.pending = /^\s*(pending|((debit|credit)\s+)?(card\s+)?(authori[sz]ation\s+)?holds)\b/i.test(headingCtx.trim()) || recent.slice(-2).some(x => x.page === l.page && !x.cells.some(c => amt(c.text)) && x.text.split(/\s+/).length <= 12 && !/[.!?]$/.test(x.text.trim()) && /^(upcoming|declined|future|forthcoming)\s+(card\s+)?(payments?|transactions?|direct debits|standing orders|items)\b|\bdue to leave your account\b/i.test(x.text.trim())) || (/\bpending\b|not yet posted|authori[sz]ations?\s+(pending|on hold)/i.test(headingCtx) && !/exclud|not\s+(yet\s+)?includ|does\s+not\s+(show|include)|are\s+not\s+shown|\bappear\b|(when|once|after)\s+(they\s+|it\s+)?(are\s+|is\s+|have\s+|has\s+)?(been\s+)?post/i.test(headingCtx)); // a heading that starts with Pending names a pending table
      // A table with money in, money out and balance columns is the account itself, whatever stands above it ("Plan: Plus").
      const accountTable = !!header.desc && header.numeric.some(c => c.role === 'balance') && header.numeric.some(c => /^(debit|credit|amount)$/.test(c.role)) && !/loan|outstanding|principal|install?ment|remaining/i.test(l.text);
      const firstRow = allLines.slice(li + 1, li + 6).find(x => x.page === l.page && x.cells.length > 2 && (parseDate(x.cells[0].text, order) || splitLeadingDate(x.cells[0].text, order)));
      if (accountTable && header.pending && firstRow && firstRow.cells.filter(c => amt(c.text)).length >= 2 && !/^\s*pending( transactions?)?\s*$/i.test(headingCtx.trim())) header.pending = false; // pending items carry no running balance
      header.ignore = header.pending || /\bAPR\b|annual percentage rate|\bpromotional\s+balance\b|\bdeferred\s+(interest|balance)\b/i.test(l.text) || (/your plans|install?ment plans?|plan balance|minimum payment warning|if you make (only )?the minimum/i.test(l.text + ' ' + h.extra) || /minimum payment warning|if you make (only )?the minimum/i.test(headingCtx) || !accountTable && headingLines.some(x => /^\s*(your\s+)?(plans?\b(?!\s*[:\-\u2013]|.*\baccount\b)|install?ment\s+plans?|plan\s+balances?)/i.test(x))) || (!header.desc && header.numeric.every(c => c.role === 'balance')) || (!header.desc && /daily (ending )?balance|balance summary|daily balance|year[- ]end|annual summary|monthly summary|year[- ]to[- ]date summary/i.test(titleText + ' ' + headingCtx)) || (header.cols.filter(c => c.role === 'date').length > 1 && !header.desc);
      ignoring = header.ignore;
      // Deposits that bounced are money out, and beside them, your own checks sent back unpaid are money in again.
      const depBack = /\bcredits?\s+reversed\b|\breversed\s+credits?\b|\b(returned|reversed|unpaid)\s+deposit(s|ed)\b|\bdeposit(s|ed(\s+(items?|checks?))?)\s+(returned|reversed)\b/i.test(titleText);
      const checkBack = !depBack && /\b(debits?|withdrawals?)\s+reversed\b|\breversed\s+(debits?|withdrawals?)\b/i.test(titleText) || !depBack && /\breturned\s+(checks|cheques)\b|\b(checks|cheques)\s+returned\b/i.test(titleText) && allLines.some(l => /^\W*((returned|reversed|unpaid)\s+deposit(s|ed)\b|deposit(s|ed(\s+(items?|checks?))?)\s+(returned|reversed)\b)/i.test(l.text));
      const dep = checkBack || (!depBack && DEP_WORDS.test(titleText)), wd = depBack || (!checkBack && WD_WORDS.test(titleText) && !/received|thank you|incoming|payments? in\b|transfers? in\b|^\s*payments\s*$/i.test(titleText));
      const feeHead = l.cells.find(c => !header.numeric.some(k => Math.abs(k.x0 - c.x0) < 3) && /^(bank\s+|service\s+)?(fees?|charges?)$/i.test(normHeader(c.text)));
      // VAT inside the amount beside it, and charges that build up until a later row takes them, are for information: they move no balance.
      header.infoCols = l.cells.filter(c => /^(vat|gst|hst|tax)\b|\baccrued\b/i.test(normHeader(c.text))).map(c => ({ x0: c.x0, x1: c.x1, cx: (c.x0 + c.x1) / 2 }));
      header.feeCol = feeHead && { x0: feeHead.x0, x1: feeHead.x1, cx: (feeHead.x0 + feeHead.x1) / 2 };
      // A "Type" column that also says Transfer or Dividend, beside amounts with their own minus signs, names kinds of rows: "Credit" there marks no sign.
      const kinds = header.cols.find(k => k.role === 'drcr' && /^type$/i.test(normHeader(k.text)));
      if (kinds) { const below = allLines.slice(li + 1).filter(x => x.page === l.page), at = below.flatMap(x => x.cells.filter(c => Math.abs(c.x0 - kinds.x0) < 6 && /^[a-z][a-z ]+$/i.test(c.text))); header.typeWords = at.some(c => !/^(dr|cr|d|c|debit|credit)\.?$/i.test(c.text)) && below.some(x => x.cells.some(c => /^[-\u2212(]\s*\S*\d/.test(c.text) && amt(c.text))); }
      const same = prevHeader && sameLayout(prevHeader, header);
      if (dep !== wd) header.sectionSign = wd ? -1 : 1;
      else header.sectionSign = same && !aboveText.trim() ? prevHeader.sectionSign : 0; // inherit only across a page break with no heading
      header.sectionTitle = titleText || (same ? prevHeader.sectionTitle : '');
      header.section = same && dep === wd && !aboveText.trim() ? prevHeader.section : ++section;
      recent = []; titleSince = !!aboveText.trim(); pendingDate = null; groupSum = 0;
      continue;
    }
    recent.push(l);
    if (!header) {
      // A dated row with an amount and a balance above the first column heading (a page printed without one) is a missed row.
      if (l.cells.length >= 3 && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order)) && amt(l.cells[l.cells.length - 1].text) && /[a-z]{3}/i.test(l.cells[1].text) && !parseDate(l.cells[1].text, order) && !/balance|payment|\bdue\b|total|limit/i.test(l.text)) unread.push({ page: l.page, text: l.text });
      continue;
    }
    // A page that doesn't repeat the column headings may be laid out at a different width: if its dated
    // rows' amounts form as many columns as the heading has money columns, line them up left to right.
    if (header.page != null && l.page !== header.page && alignedPage !== l.page) {
      alignedPage = l.page;
      if (!baseHeader || baseHeader.page !== header.page) baseHeader = header;
      const base = baseHeader, rows = allLines.filter(x => x.page === l.page && x.cells[0] && (parseDate(x.cells[0].text, order) || splitLeadingDate(x.cells[0].text, order)));
      const edges = rows.flatMap(x => x.cells.filter(c => /\d[.,]\d{2}\)?(\s*(cr|dr))?$/i.test(c.text) && amt(c.text)).map(c => c.x1)).sort((p, q) => p - q);
      const clusters = []; for (const e of edges) { const k = clusters[clusters.length - 1]; if (k && e - k.max < 10) { k.max = e; k.n++; } else clusters.push({ min: e, max: e, n: 1 }); }
      const num = [...base.numeric].sort((p, q) => p.x0 - q.x0);
      const fits = rows.every(x => x.cells.filter(c => /\d[.,]\d{2}$/.test(c.text) && amt(c.text)).every(c => num.some(n => c.x1 > n.x0 - 25 && c.x0 < n.x1 + 30)));
      if (!fits && clusters.length === num.length && clusters.every(k => k.n >= 1)) {
        const shifted = new Map(num.map((n, k) => { const x1 = clusters[k].max, w = Math.max(n.x1 - n.x0, 30); return [n, { ...n, x0: x1 - w, x1, cx: x1 - w / 2 }]; }));
        const cols = base.cols.map(cc => shifted.get(cc) || cc);
        header = { ...base, cols, numeric: base.numeric.map(n => shifted.get(n)), page: base.page };
      } else header = base;
    }
    if (ignoring && !header.pending && l.cells[0] && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order))) { const vals = l.cells.map(c => amt(c.text)).filter(Boolean); if (vals.length === 1) skippedRows.push({ text: l.text, amount: vals[0].mark === 'CR' ? -Math.abs(vals[0].value) : vals[0].value }); }
    // Under an ignored table that ended on an earlier page, or one with only dates and balances, a row with a description is a missed transaction.
    // "Paid last month / Paid year to date" heads a mortgage form's breakdown of payments already listed above.
    if (header && !l.cells.some(c => amt(c.text)) && l.cells.length <= 4 && /\bpaid\b.*\b(year[- ]to[- ]date|ytd)\b/i.test(l.text)) { ignoring = true; continue; }
    // "Transaction type / Number / Free / Unit price / Fee charged": a price list for the month's fees, which the account table already holds.
    if (header && !ignoring && !/\d/.test(l.text) && /\b(unit (price|cost|fee)|(price|cost|fee) (per|each)|per[- ]item)\b/i.test(l.text) && /\b(number|free|quantity|qty|volume)\b/i.test(l.text) && !l.cells.some(c => amt(c.text))) { ignoring = true; continue; }
    if (ignoring && !header.pending && (l.page !== header.page || (header.numeric.length === 1 && l.cells.filter(c => amt(c.text)).length === 2)) && l.cells.length >= 3 && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order)) && amt(l.cells[l.cells.length - 1].text) && /[a-z]{3}/i.test(l.cells[1].text) && !parseDate(l.cells[1].text, order) && !/balance|\bdue\b|total|limit/i.test(l.text)) unread.push({ page: l.page, text: l.text });
    if (ignoring) { if (header.pending && l.cells.some(c => amt(c.text)) && l.cells[0] && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order))) { pendingSkipped++; pendingLines.add(l); } continue; } // count pending rows, not their wrapped lines
    if (NOISE_RE.test(l.text) && !((/^continued\s+[a-z]/i.test(l.text) && !/^continued\s+(on|from|over)/i.test(l.text) || /^page\s+\d+\s+(?!of\b)[a-z]/i.test(l.text)) && l.cells.length > 1 && amt(l.cells[l.cells.length - 1].text))) continue; // "CONTINUED CARE PHARMACY 24.60" is a purchase
    // A CR or DR printed as its own text run just right of an amount belongs to that amount.
    if (l.cells.some(c => /^(cr|dr)$/i.test(c.text))) {
      const merged = [];
      for (const c of l.cells) { const p = merged[merged.length - 1]; if (p && /^(cr|dr)$/i.test(c.text) && amt(p.text) && c.x0 - p.x1 < 15) merged[merged.length - 1] = { ...p, text: p.text + ' ' + c.text, x1: c.x1 }; else merged.push(c); }
      l = { ...l, cells: merged, text: merged.map(c => c.text).join('  ') };
    }

    // SBI-style rows print the year of each date on the next line, beside the wrapped description:
    // a line whose only date-column cells are bare years and that has no money amount is a continuation.
    if (header.desc) {
      const years = l.cells.filter(c => /^(19|20)\d{2}$/.test(c.text) && c.x1 <= header.desc.x0 + 2);
      const rest = l.cells.filter(c => !years.includes(c));
      if (years.length && rest.length && rest.every(c => c.x0 >= header.desc.x0 - 2) && !rest.some(c => /\d[.,]\d{2}\)?(\s*(cr|dr))?$/i.test(c.text))) {
        conts.push({ page: l.page, y: l.y, h: l.h, text: rest.map(c => c.text).join(' '), section: header.section });
        continue;
      }
    }
    const near = (c, k) => Math.min(Math.abs(c.x1 - k.x1), Math.abs((c.x0 + c.x1) / 2 - k.cx));
    if (header.infoCols?.length && header.numeric.length) {
      const kept = l.cells.filter(c => !amt(c.text) || !header.infoCols.some(i => header.numeric.every(k => near(c, i) < near(c, k))));
      if (kept.length < l.cells.length && kept.filter(c => amt(c.text)).length >= Math.min(2, header.numeric.length)) l = allLines[li] = { ...l, cells: kept, text: kept.map(c => c.text).join('  ') };
    }
    // "Money In / Money Out / Fee / Balance": the bank's fee sits on the payment's own line. It becomes a row of its own, so both amounts keep their size.
    const feeCol = header.numeric.some(c => c.role === 'balance') && header.numeric.length > 1 && header.feeCol;
    if (feeCol && !l.feeSplit) {
      const feeCell = l.cells.find(c => amt(c.text) && header.numeric.every(k => near(c, feeCol) < near(c, k)));
      const others = l.cells.filter(c => c !== feeCell && amt(c.text)), balCell = others[others.length - 1], out = header.numeric.find(k => k.role === 'debit' || k.role === 'amount');
      const words = l.cells.find(c => /[a-z]{2}/i.test(c.text) && !parseDate(c.text, order));
      if (feeCell && out && words && others.length === 2 && Math.abs(amt(feeCell.text).value) >= 0.005) {
        const wide = feeCell.x1 - feeCell.x0, line = (cells, text) => ({ ...l, cells, text, feeSplit: true });
        const main = l.cells.filter(c => c !== feeCell && c !== balCell);
        const fee = l.cells.filter(c => c !== words && c !== balCell && c !== feeCell && !amt(c.text)).concat({ ...words, text: 'Fee: ' + words.text }, { ...feeCell, x0: out.x1 - wide, x1: out.x1 }, balCell).sort((a, b) => a.x0 - b.x0);
        allLines.splice(li, 1, line(main, main.map(c => c.text).join('  ')), line(fee, fee.map(c => c.text).join('  '))); li--; continue;
      }
    }
    const row = readRow(l, header, order, amt);
    if (l.cells.length > 1 && !l.cells.some(c => amt(c.text)) && /^(this\s+(month|period|statement)|(total\s+)?year[- ]to[- ]date)$/i.test(l.cells[l.cells.length - 1].text.trim())) recap = true;
    const lead = row.text || '';
    if (row.kind === 'txn') tabled.push({ row, lead, text: l.text, sign: header.sectionSign === -1 ? -1 : 1 });
    if (row.badDate) { badDates++; unread.push({ page: l.page, text: l.text }); continue; }
    // "Closing totals 395.70 539.12 1,646.08": both columns and the balance in one row is the table's last line, not a transaction.
    if (row.kind === 'txn' && row.debit && row.credit && row.balance != null && /^((closing|ending)\s+totals?|totals?(\s+balance)?(\s+carried\s+forward)?)\s*:?$/i.test(lead)) {
      closeC.push(row.balance); if (closing == null) closing = row.balance; tail = { balance: row.balance, after: txns.length }; continue;
    }
    // A row with an amount and its own running balance is a transaction, whatever its words ("INTEREST PAID 2.75% (AER)", "CASHBACK TESCO").
    const balRow = row.kind === 'txn' && row.balance != null;
    // Interest-rate tables ("Purchases 21.49%(v) $1,234.56 $12.34"): undated lines with a percentage are not transactions.
    if (!balRow && /\d{1,2}\.\d{1,3}\s?%\s*\(|^(purchases|cash advances?|balance transfers?|standard purchases)\b.*\d%/i.test(l.text) && !(parseDate(l.cells[0]?.text || '', order) || splitLeadingDate(l.cells[0]?.text || '', order))) continue;
    // An undated row whose printed balance follows from the row before it by its own amount is a transaction, whatever its words say.
    let proven = false;
    if (balRow && !row.date && lastDate && Math.abs(rawSigned(row, 0)) >= 0.005) {
      let sum = rawSigned(row, 0), k = txns.length - 1;
      while (k >= 0 && txns[k].balance == null) sum += rawSigned(txns[k--], 0);
      proven = k >= 0 && Math.abs(txns[k].balance + sum - row.balance) < 0.005;
      // On a page that marks only money in ("149.13 CR"), an amount without a mark is money out.
      if (!proven && k >= 0 && txns.concat(row).some(t => t.amountRaw?.mark === 'CR') && !txns.concat(row).some(t => t.amountRaw?.mark === 'DR')) {
        const crOnly = t => t.amountRaw ? (t.amountRaw.mark === 'CR' ? 1 : -1) * Math.abs(t.amountRaw.value) : rawSigned(t, 0);
        proven = Math.abs(txns[k].balance + [row, ...txns.slice(k + 1)].reduce((a, t) => a + crOnly(t), 0) - row.balance) < 0.005;
      }
    }
    if (!proven && !row.date && l.cells.some(c => amt(c.text)) && /^(payments?|(other |payments and (other )?)credits|purchases( (and|&) (other )?(debits|charges))?|other (debits|charges))$/i.test(lead.trim())) continue; // a group name with its subtotal
    // "SUBTOTAL: 166.40" with the figure in the balance column is the balance after the row above it.
    if (!row.date && /^sub-?\s?totals?\s*:?$/i.test(lead.trim())) {
      const bal = header.numeric.find(k => k.role === 'balance'), figs = l.cells.filter(c => amt(c.text)), prev = txns[txns.length - 1];
      if (bal && header.numeric.length > 1 && figs.length === 1 && header.numeric.every(k => k === bal || Math.abs(figs[0].x1 - bal.x1) < Math.abs(figs[0].x1 - k.x1))) {
        const v = amt(figs[0].text); if (prev && prev.balance == null) prev.balance = signedBal(v);
        tail = { balance: signedBal(v), after: txns.length }; continue;
      }
    }
    // "Foreign amount 102.50 EUR" under a purchase explains the amount above it; it is not another one.
    if (!balRow && !row.date && txns.length && /^((foreign|original|local|overseas)\s+(currency\s+)?(amount|value|spend)|amount in (foreign|original|local) currency)\b/i.test(l.text.trim()) && !/[a-z]{4,}/i.test(l.text.trim().replace(/^((foreign|original|local|overseas)\s+(currency\s+)?(amount|value|spend)|amount in (foreign|original|local) currency)\b/i, '').replace(/\b(exchange|conver\w+|currency|rate|dollars?|euros?|pounds?|with|fees?|from|sterling|francs?|yen|kron\w+|transaction|amount|spend|date)\b/gi, ''))) { if (tabled[tabled.length - 1]?.row === row) tabled.pop(); txns[txns.length - 1].below.push({ y: l.y, text: l.cells.map(c => c.text).join(' ') }); continue; }
    if (!proven && isTotal(lead, row.date, row.kind === 'txn' ? Math.abs(rawSigned(row, 0)) : null, groupSum, balRow, !!(row.debit || row.credit) || header.numeric.some(k => k.role === 'balance'))) { titleSince = true; groupSum = 0; continue; }
    if (!balRow && !row.date && l.cells.some(c => /^\s*\d{1,2}(\.\d{1,3})?\s?%\s*$|^\s*(about\s+)?\d{1,2}\s+(years?|months?)\s*$/i.test(c.text))) { titleSince = true; groupSum = 0; continue; } // a rate table's row (a cell that is only a percentage) or a minimum-payment warning row ("3 years")
    if ((CLOSE_RE.test(lead) || CLOSE_RE.test(l.text) || /balance\s+carried|carried\s+forward/i.test(lead)) && !row.move && !OPEN_RE.test(lead)) {
      const amts = l.cells.map(c => amt(c.text)).filter(Boolean); if (amts.length) { const v = signedBal(amts[amts.length - 1]); closeC.push(v); tail = { balance: v, after: txns.length }; }
      continue;
    }
    // A closing / new balance printed as a row with the figure in the amount column ("NEW BALANCE 213.10").
    if (row.kind === 'txn' && !row.date && /^(new|closing|ending|end)\s+(statement\s+)?bal(ance)?$/i.test(lead)) { closeC.push(rawSigned(row, 0)); if (closing == null) closing = rawSigned(row, 0); continue; }
    // "New Balance" with a date and a figure that isn't the statement's closing balance is the shoe shop.
    const shoeShop = row.date && /^new\s+balance$/i.test(lead) && closing != null && Math.abs(Math.abs(rawSigned(row, 0)) - Math.abs(closing)) >= 0.005;
    // "Balance carried forward" in the amount column is the running total, not a payment, when it equals what the rows add up to.
    if (row.kind === 'txn' && row.date && !row.balance && opening != null && /^bal(ance)?\s+carried\s+forward$/i.test(lead) && Math.abs(rawSigned(row, 0) - opening - txns.reduce((a, t) => a + rawSigned(t, 0), 0)) < 0.005) { const v = rawSigned(row, 0); closeC.push(v); closing = v; continue; }
    if (row.kind === 'txn' && row.date && !shoeShop && /^(new|closing|ending)\s+(statement\s+)?bal(ance)?$/i.test(lead) && !row.balance) { closeCol = row.credit ? 'credit' : row.debit ? 'debit' : null; closeC.push(rawSigned(row, 0)); if (closing == null) closing = rawSigned(row, 0); continue; }
    // Interest summaries inside a savings table are not transactions.
    if (!proven && !row.date && /(interest|dividends?)\s+(paid|earned)\s+(this\s+(period|statement)|year\s+to\s+date)|year[- ]to[- ]date/i.test(lead)) continue;
    // A wrapped "Opening / balance" label: one word plus a balance figure.
    if (row.kind !== 'txn' && /^(opening|closing|previous|new)$/i.test(lead) && row.anyNum) { const amts = l.cells.map(c => amt(c.text)).filter(Boolean); if (amts.length) { const v = signedBal(amts[amts.length - 1]); if (/^(opening|previous)$/i.test(lead)) { openC.push(v); if (opening == null && !txns.length) opening = v; } else closeC.push(v); } skipNextBalanceWord = true; continue; }
    if (row.kind !== 'txn' && row.date && !row.anyNum && (/page \d|statement (date|period)|(?<!\b(?:to|from|payee|ref) )account (number|no)\b|primary account|\bthr(ough|u)\s+(\d{1,2}[\/.\-]\d|\d{1,2}(st|nd|rd|th)?\s+[a-z]{3}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d)/i.test(l.text) || fullDatesIn(l.text, order, true).length >= 2)) continue;
    if (row.kind === 'skip') { if (row.balance != null) { tail = { balance: row.balance, after: txns.length }; openC.push(row.balance); if (row.col && !txns.length) openCol = row.col; if (OPEN_RE.test(row.text || '')) bottomOpen = { balance: row.balance, after: txns.length }; if (!txns.length && (opening == null || (opening !== row.balance && mid.includes(opening) && /^(opening|beginning|starting)\s+bal/i.test((row.text || '').trim())))) opening = row.balance; } if (row.date) lastDate = row.date; continue; }
    if (row.kind === 'txn') {
      if (!row.date && pendingDate && pendingDate.page === l.page && pendingDate.y - l.y <= l.h * 2.6) {
        // Date and description on one line, amount on the next (vertically centred cells).
        row.date = pendingDate.date; row.description = (pendingDate.text + ' ' + row.description).trim(); row.dateNumeric = pendingDate.dateNumeric;
        unread.splice(unread.indexOf(pendingDate.unreadRef), 1);
      }
      // The next account's own summary ("Beginning balance on 11/1", "Deposits/Additions", "Ending balance on 11/30") printed under this account's columns.
      if (row.date) inSummary = recap = false;
      else if (!proven && !balRow) {
        const says = (row.description || '').trim(), start = /^(beginning|opening|starting|previous)\s+balance\b/i.test(says), end = inSummary && /^(ending|closing|new)\s+balance\b/i.test(says);
        if (start || inSummary) { tabled.pop(); if (start) openC.push(Math.abs(rawSigned(row, 0))); if (end) closeC.push(Math.abs(rawSigned(row, 0))); inSummary = !end; continue; }
        // "Fees at a glance: Fee | This month": undated amounts that were all listed above with their dates.
        if (recap && txns.some(t => !t.undated && Math.abs(Math.abs(rawSigned(t, 0)) - Math.abs(rawSigned(row, 0))) < 0.005)) { tabled.pop(); summarySkipped++; continue; }
      }
      // An undated line with only a cheque number and an amount, right below a dated row, is a second cheque that day: say it wasn't read.
      if (!proven && !row.date && lastDate && Math.abs(rawSigned(row, 0)) >= 0.005 && /^\d{3,8}$/.test((row.description || '').trim())) { unread.push({ page: l.page, text: l.text, cheque: true }); continue; }
      if (!proven && !row.date && (Math.abs(rawSigned(row, 0)) < 0.005 || row.wordless || !/[a-z]/i.test(row.description))) continue; // undated $0.00 or wordless lines are summaries
      if (!row.date && row.debit && row.credit) { unread.push({ page: l.page, text: l.text }); continue; } // a figure in both money columns and no date: a line of a summary box
      row.undated = !row.date;
      if (!row.date && period && (titleSince ? /interest|fee|charge/i : /\binterest\s+charge\b/i).test(row.description)) { row.endDated = lastDate; row.underTitle = titleSince; row.date = period.end; row.yearInferred = true; } // card interest and fee lines
      // A dated row further down the same table shows that the line above it belonged to its own day, not to the end of the period.
      else if (row.date) for (let k = txns.length - 1; k >= 0 && txns[k].undated && txns[k].section === header.section; k--) if (txns[k].endDated) { txns[k].date = txns[k].endDated; txns[k].yearInferred = false; txns[k].endDated = null; }
      if (!row.date) row.date = lastDate;
      if (!row.date) { unread.push({ page: l.page, text: l.text }); continue; }
      row.page = l.page; row.y = l.y; row.h = l.h; row.section = header.section; row.sectionSign = header.sectionSign; row.sectionTitle = header.sectionTitle;
      row.hasBalanceCol = header.numeric.some(c => c.role === 'balance');
      row.above = []; row.below = [];
      txns.push(row); if (!row.endDated) lastDate = row.date; titleSince = false; pendingDate = null; groupSum += Math.abs(rawSigned(row, 0));
      continue;
    }
    if (row.kind === 'cont' && skipNextBalanceWord && /^bal(ance)?$/i.test(row.text)) { skipNextBalanceWord = false; continue; }
    skipNextBalanceWord = false;
    // "Transfer to A Khan   200": a whole number under an amount column, on a line of its own, may be a row. Say so instead of dropping it.
    const lastCell = l.cells[l.cells.length - 1];
    if (row.kind !== 'txn' && !row.date && !row.anyNum && l.cells.length === 2 && lastDate && /[a-z]{3}/i.test(l.cells[0].text) && /^[$£€]?\d{1,3}(,\d{3})*$/.test(lastCell.text.trim()) && header.numeric.some(c => c.role !== 'balance' && Math.abs(c.x1 - lastCell.x1) < 8)) unread.push({ page: l.page, text: l.text, whole: true });
    if (row.kind === 'cont') { if (!FOOTER_RE.test(row.text)) conts.push({ page: l.page, y: l.y, h: l.h, text: row.text, section: header.section }); continue; }
    if (row.date && !row.anyNum) {
      const ref = { page: l.page, text: l.text };
      unread.push(ref);
      pendingDate = { page: l.page, y: l.y, date: row.date, text: row.text, dateNumeric: row.dateNumeric, unreadRef: ref };
      continue;
    }
    // "C/F 2,83,167.75" at the foot of a page: nothing was missed when it repeats the balance of the row above.
    const cf = !row.date && l.cells.length === 2 && /^(balance\s+)?(c\/f(wd)?|carried\s+(forward|over|down))\.?$/i.test(l.cells[0].text.trim()) && amt(l.cells[1].text);
    if (cf && txns.length && txns[txns.length - 1].balance != null && Math.abs(Math.abs(cf.value) - Math.abs(txns[txns.length - 1].balance)) < 0.005) continue;
    if (row.date || row.anyNum) { unread.push({ page: l.page, text: l.text }); continue; }
    // A line with text only that is not attached to a row: a section title or note.
    if (txns.length && txns[txns.length - 1].page === l.page) titleSince = true;
  }

  attachContinuations(txns, conts);
  // Table rows with an amount that a rule above took for a balance, total or notice. Two that cancel out can't be seen in the totals.
  const kept = new Set(txns), listed = new Set(unread.map(u => u.text));
  const dropped = tabled.filter(x => !kept.has(x.row) && !listed.has(x.text) && !/^\d+\s+(items?|transactions?|entries)$/i.test(x.lead.trim()) && !/^(sub)?-?totals?\s+(of\s+|for\s+)?(your\s+)?(deposits?|withdrawals?|debits?|credits?|che(ck|que)s?|fees?|interest|purchases?|payments?|charges?|additions|subtractions|this|amounts?|money|paid|in|out|other|electronic)\b/i.test(x.lead)).map(x => ({ text: x.text, amount: round2(x.sign * rawSigned(x.row, 0)), printed: round2(rawSigned(x.row, 0)), mark: x.row.amountRaw?.mark || null })).concat(skippedRows);

  // The same when the statement prints each date once: other rows without a date follow their day, so an interest line right under them does too.
  for (const t of txns) if (t.endDated && !t.underTitle && txns.some(x => x !== t && x.undated && !x.endDated && x.section === t.section)) { t.date = t.endDated; t.yearInferred = false; t.endDated = null; }
  if (!txns.length) return { kind: 'no-rows', txns: [], lines: allLines, opening, closing, unread, badDates, generic: genericTable(allLines) };

  // years
  const yearInfo = assignYears(txns, period, allLines, opts.year);

  // A card statement that prints every amount positive: payment rows are the opposite of charges.
  // Not on a bank statement: headings like "Deposits and additions" and "Electronic withdrawals" already give the direction, and an ad
  // or an overdraft box can say "credit limit".
  const signedSections = txns.some(t => t.sectionSign) && allLines.some(l => l.text.length < 60 && !l.cells.some(c => amt(c.text)) && /\bwithdrawals?\b|\bdeposits? (and|&)|^\s*deposits?\s*$|\bchecks paid\b/i.test(l.text));
  // Some amounts printed with a plus, the rest bare, no minus anywhere: the plus is what marks money in.
  const withAmount = txns.filter(t => t.amountRaw);
  const plus = withAmount.filter(t => t.amountRaw.plus);
  if (plus.length && plus.length < withAmount.length && withAmount.every(t => !t.amountRaw.mark && t.amountRaw.value >= 0 && !t.sectionSign)) for (const t of plus) t.amountRaw = { ...t.amountRaw, mark: 'CR' };
  if (!signedSections && !txns.some(t => (t.amountRaw && (t.amountRaw.value < 0 || t.amountRaw.mark)) || t.debit || t.credit) && allLines.some(l => /minimum (re)?payment|credit limit|payment due|available credit/i.test(l.text))) {
    // "VERIZON AUTOPAY" may be a bill charged to the card: when the balances agree only if the payments that name a company stay charges, they do.
    const payRow = t => t.amountRaw && PAY_RE.test(t.description) && !NOT_PAY_RE.test(t.description), ownPay = t => payRow(t) && namesNobody((t.description || '').replace(/thankyou/gi, 'thank you'));
    const gap = pick => Math.abs(txns.reduce((v, t) => v + (pick(t) ? -1 : 1) * rawSigned(t, 0), opening - closing));
    const isPayRow = opening != null && closing != null && gap(payRow) >= 0.005 && gap(ownPay) < 0.005 ? ownPay : payRow;
    for (const t of txns) if (isPayRow(t)) { t.amountRaw = { ...t.amountRaw, value: -Math.abs(t.amountRaw.value) }; t.payNegated = true; }
    // The rest of a "Payments and other credits" section (a store credit) is money back too, when that is what makes the total agree.
    const off = () => txns.reduce((v, t) => v + rawSigned(t, 0), opening - closing);
    // No balances to check against: the section's own title decides.
    if (opening == null || closing == null) for (const t of txns) if (!t.payNegated && t.amountRaw && t.amountRaw.value > 0 && /payments?\b.*\bcredits?\b|\bcredits?\b.*\bpayments?\b|\breturns?\b.*\bcredits?\b/i.test(t.sectionTitle || '') && !/charge|purchase|debit/i.test(t.sectionTitle) && txns.some(x => x.payNegated && x.section === t.section) && txns.some(x => x.section !== t.section)) { t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value }; t.payNegated = t.inCredits = true; }
    const inPaySection = txns.filter(t => !t.payNegated && t.amountRaw && txns.some(x => x.payNegated && x.section === t.section) && txns.some(x => x.section !== t.section));
    if (opening != null && closing != null && inPaySection.length && Math.abs(off()) >= 0.005 && Math.abs(off() - 2 * inPaySection.reduce((v, t) => v + t.amountRaw.value, 0)) < 0.005)
      for (const t of inPaySection) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value };
  }
  // Section signs apply only when the statement never shows a sign itself and the section has a
  // single amount column, no balance column, and only positive unmarked amounts.
  const bySection = new Map();
  for (const t of txns) { if (!bySection.has(t.section)) bySection.set(t.section, []); bySection.get(t.section).push(t); }
  // A lone negative in a deposits section (a correction) is not the statement printing its own signs.
  // Half the section negative: the rows' words say whether the signs are printed from the holder's side; without words, a charge comes
  // before its refund. If the section also adds up to nothing, no total can confirm it.
  let signRisk = false;
  const halfPrinted = list => {
    if (list.some(t => !t.amountRaw)) return false;
    let agree = 0;
    for (const t of list) { const d = t.description || '', up = t.amountRaw.value > 0; if (/adjustment|correct(ion|ed)|\bvoid(ed)?\b/i.test(d)) agree += up ? 1 : -1; else if (IN_ROW.test(d) && !OUT_ROW.test(d)) agree += up ? 1 : -1; else if (OUT_ROW.test(d) && !IN_ROW.test(d)) agree += up ? -1 : 1; }
    if (!agree && Math.abs(list.reduce((a, t) => a + t.amountRaw.value, 0)) < 0.005) signRisk = true;
    return agree ? agree > 0 : list[0].amountRaw.value < 0;
  };
  const explicitSigns = txns.some(t => t.amountRaw && t.amountRaw.mark) || [...bySection.values()].some(list => {
    const neg = list.filter(t => t.amountRaw && t.amountRaw.value < 0).length;
    return neg && !(list[0].sectionSign !== 0 && neg * 2 <= list.length && list.length >= 2) || neg * 2 === list.length && list[0].sectionSign === -1 && halfPrinted(list); // half and half: a charge and its refund, or a reversal // a lone reversal in a named section
  });
  for (const list of bySection.values()) {
    const t0 = list[0];
    // An unnamed section ("Account Transfers") on a sections statement whose every row says "Transfer to" is money out.
    const transfersOut = t0.sectionSign === 0 && [...bySection.values()].some(x => x[0].sectionSign) && list.every(t => /\btransfers?\s+(to|out)\b/i.test(t.description || ''));
    // A mixed transfers section (to and from, all printed positive): sign each row by its wording.
    if (!explicitSigns && !t0.hasBalanceCol && t0.sectionSign === 0 && !transfersOut && [...bySection.values()].some(x => x[0].sectionSign) && list.every(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value > 0 && /\btransfers?\s+(to|out|from|in)\b/i.test(t.description || ''))) {
      for (const t of list) if (/\btransfers?\s+(to|out)\b/i.test(t.description || '')) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value };
      continue;
    }
    if (explicitSigns || (t0.sectionSign !== -1 && !transfersOut) || t0.hasBalanceCol) continue;
    if (list.every(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value > 0)) for (const t of list) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value };
    // A withdrawals section with one reversal printed negative: the reversal is money back, the rest money out.
    else if (t0.sectionSign === -1 && list.length >= 2 && list.every(t => t.amountRaw && !t.amountRaw.mark) && list.filter(t => t.amountRaw.value < 0).length * 2 <= list.length) for (const t of list) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value };
  }

  // One plain amount column, no sign or mark anywhere, and a balance on every row: when each balance moves by exactly its row's amount, the way it moves is the direction.
  // Only when the page mixes both: a loan whose rows are all payments prints them plain too, and the fit against the balances below settles those.
  let signsByBalance = false;
  if (opening != null && txns.length > 1 && txns.every(t => t.amountRaw && !t.amountRaw.mark && !t.amountRaw.plus && !t.amountRaw.paren && t.amountRaw.value >= 0 && !t.sectionSign && t.balance != null)) {
    const moves = list => { let b = opening; return list.map(t => { const d = t.balance - b; b = t.balance; return Math.abs(Math.abs(d) - t.amountRaw.value) < 0.005 ? d : null; }); };
    for (const list of [txns, [...txns].reverse()]) {
      const d = moves(list); if (d.includes(null)) continue;
      if (d.some(x => x < 0) && d.some(x => x > 0)) { signsByBalance = true; list.forEach((t, i) => { if (d[i] < 0) t.amountRaw = { ...t.amountRaw, value: -t.amountRaw.value }; }); }
      break;
    }
  }
  // signs: CR-only or DR-only marking means unmarked amounts are the opposite kind
  const single = txns.filter(t => t.amountRaw);
  const anyCR = single.some(t => t.amountRaw.mark === 'CR'), anyDR = single.some(t => t.amountRaw.mark === 'DR');
  const unmarkedSign = anyCR && !anyDR ? -1 : anyDR && !anyCR ? 1 : 0;
  for (const t of txns) t.amount = rawSigned(t, unmarkedSign);
  // A negative figure in a debit (or credit) column is a reversal when other rows in that column are positive.
  const debVals = txns.filter(t => t.debit).map(t => t.debit.value), credVals = txns.filter(t => t.credit).map(t => t.credit.value);
  const mixedDeb = debVals.some(v => v < 0) && debVals.some(v => v > 0), mixedCred = credVals.some(v => v < 0) && credVals.some(v => v > 0);
  // Unless it is the reversals that are positive: then the column prints money out as a minus.
  const inDeb = txns.filter(t => t.debit && !t.credit), undone = t => /revers|refund|waive|cancel|correct|credit back|rebate/i.test(t.description || ''); // not "returned": a returned cheque charge is a charge
  const minusOut = mixedDeb && inDeb.some(undone) && inDeb.every(t => undone(t) ? t.debit.value > 0 : t.debit.value < 0);
  if (mixedDeb && !minusOut && !inDeb.some(undone) && !txns.some(t => t.balance != null) && Math.abs(debVals.reduce((a, v) => a + v, 0)) < 0.005) signRisk = true; // nothing says which one is the reversal
  if (minusOut) for (const t of inDeb) t.amount = t.debit.value;
  else for (const t of txns) {
    if (mixedDeb && t.debit && t.debit.value < 0 && !t.credit) t.amount = Math.abs(t.debit.value);
    if (mixedCred && t.credit && t.credit.value < 0 && !t.debit) t.amount = -Math.abs(t.credit.value);
  }

  const hasBalance = txns.some(t => t.balance != null);
  // A closing row at the end of the table, or "balance forward" after the last row (Irish and some UK banks), is the closing balance, but only when it agrees with the
  // rows: the same words also open a second account.
  let closeConflict = null; // a closing balance printed after the last row that the rows don't reach: a row is missing or wrong
  if (tail && txns.length && tail.after === txns.length && !isDescending(txns)) {
    const last = [...txns].reverse().find(t => t.balance != null);
    const end = last ? last.balance : opening != null ? round2(opening + txns.reduce((a, t) => a + t.amount, 0)) : null;
    if (end != null && Math.abs(end - tail.balance) < 0.005) closing = closing ?? tail.balance;
    else if (end != null && last && (closing == null || Math.abs(closing - tail.balance) >= 0.005)) closeConflict = tail.balance;
  }
  let sumReversed = false, reversedMix = false; // the statement printed plus and minus amounts, and the balances say the opposite
  // Newest first: the opening balance is the last row of the list.
  if (opening == null && bottomOpen && txns.length > 1 && bottomOpen.after === txns.length && isDescending(txns)) opening = bottomOpen.balance;
  let flipped = false, newestFirst = false, balanceSign = 1, liabilityHint = false;
  // A deposit account named in a summary line (not an ad, not a payment instruction): loan words there are overdraft boxes or ads.
  const loanLine = allLines.findIndex(l => { const f = l.cells[0]?.text || ''; return !(parseDate(f, order) || splitLeadingDate(f, order)) && l.text.length < 90 && !/\blinked\b|\boffset\b/i.test(l.text) && /line of credit|\b(personal|auto|car|vehicle|student|business|home|property|investment)\s+loan\b|loan (statement|account|activity)|\b(purchase|finance) plan\b|\btrade (current |credit )?account\b|\bheloc\b|home equity|reserve line|\b(overdraft|credit|cash|ready) reserve\b|overdraft line|mortgage (annual |yearly )?(statement|account|summary)|\blease (statement|account)\b|principal balance|\bcredit line (account|statement)|\b(vehicle|auto|car|equipment) financ(e|ing)\b|\bfinancing (account|statement)|interest[- ]free credit|\b(credit|finance|loan|instal?lment) agreement\b|\bpayment plan (statement|account)/i.test(l.text) && !/\bapply\b|offer|learn more|www\.|introductory|ask (us|in branch|about)|pre-?approved|switch to|borrow|could help|talk to us|need a|thinking (of|about)|credit[- ]builder|credit card|cash advance/i.test(l.text); });
  const loanTitle = loanLine >= 0;
  const depositLine = re => allLines.findIndex(l => { const f = l.cells[0]?.text || ''; return !/\bmortgages\b|\binsurance\b|\bloans\b|\binvestments\b/i.test(l.text) && !(parseDate(f, order) || splitLeadingDate(f, order)) && !/\bapply\b|offer|learn more|www\.|introductory|rates? from|ask (us|in branch|about)|pre-?approved|switch to|borrow|talk to us|need a|rates?\b/i.test(l.text) && !/\b(pay(ment)?s?|autopay|direct debit|collected|withdrawn|taken|deducted|debited|linked|to|from|earned|dividends?)\b/i.test(l.text) && re.test(l.text.replace(/savings bank|savings (and|&) loan/gi, ' ')); });
  // A statement titled as a loan stays a loan: deposit words further down name an offset, repayment or discount account. Under a deposit
  // account's own title, a loan line is an overdraft box or an ad.
  const depositWords = re => { const at = depositLine(re); return at >= 0 && !(loanTitle && loanLine <= at); };
  const depositAccount = depositWords(/checking|chequing|current account|savings|deposit account|building society|everyday account|spending account|transaction account|share draft|regular share|share savings|money market|certificate|\bbsb\b|\bifsc\b/i);
  // "Building society" or a BSB names the lender as easily as a deposit account, so it can't cancel a loan title.
  const depositNamed = depositWords(/checking|chequing|current account|savings|deposit account|everyday account|spending account|transaction account|\bsaver\b|\breserve account\b|share draft|regular share|share savings|money market|certificate/i);
  if (hasBalance) {
    const tries = [[1, false], [1, true], [-1, false], [-1, true]].map(([sg, desc]) => ({ sg, desc, m: scoreBalance(txns, opening, sg, desc).matched }));
    const best = tries.reduce((a, b) => (b.m > a.m ? b : a));
    newestFirst = best.desc;
    const liabilityWords = allLines.some(l => { const f = l.cells[0]?.text || ''; return !(parseDate(f, order) || splitLeadingDate(f, order)) && /line of credit|credit line|\bloan\b|\bheloc\b|home equity|credit card|credit limit|minimum (re)?payment|amount owed|balance owed|principal balance|payoff|install?ment contract|amount financed|finance charge|reserve line|\b(overdraft|credit|cash|ready) reserve\b|overdraft line|\blease\b|mortgage/i.test(l.text) && !(/\b(pmt|payment)\b/i.test(l.text) && !/minimum (re)?payment|payment due|amount financed|finance charge/i.test(l.text)) && !/\bapply\b|offer|learn more|www\.|introductory|rates?\b|ask (us|in branch|about)|pre-?approved|switch to|borrow|could help|talk to us|need a|thinking (of|about)|credit[- ]builder/i.test(l.text); });
    if (best.sg === -1 && txns.some(t => t.debit || t.credit)) { balanceSign = -1; liabilityHint = true; } // money owed: keep the printed column signs and say so // money owed: the printed columns already give the direction
    else if (best.sg === -1 && liabilityWords && depositAccount) { flipped = true; liabilityHint = true; for (const t of txns) t.amount = -t.amount; } // loan and deposit words both: flip to match the balances, but never go green
    else if (best.sg === -1 && liabilityWords) { balanceSign = -1; liabilityHint = true; } // a loan printed the other way: keep the signs and say so
    else if (best.sg === -1 && !txns.some(t => t.amountRaw?.plus)) { reversedMix = txns.some(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value < 0) && txns.some(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value > 0); flipped = true; for (const t of txns) t.amount = -t.amount; }
    else if (liabilityWords && !depositNamed && !txns.some(t => t.debit || t.credit) && txns.filter(t => t.balance != null).every(t => t.balance >= 0)) {
      liabilityHint = true; // never flip on words alone: keep the printed signs and let the page ask
    }
  } else {
    newestFirst = isDescending(txns);
  }
  {
    const sum = round2(txns.reduce((a, t) => a + t.amount, 0));
    // "Current balance", "Total balance", "Total outstanding balance": other names for the closing balance, trusted only when the rows add up to it.
    if (closing == null && opening != null && sum && !hasBalance) for (const l of allLines) {
      if (l.text.length > 90 || !/\b(balance|amount\s+(owing|owed)|total\s+(amount\s+)?(due|dues|payable))\b/i.test(l.text) || /previous|opening|beginning|available|average|minimum|credit limit|last statement|daily|overdue|past due/i.test(l.text)) continue;
      const vals = l.cells.map(c => amt(c.text.replace(/\s*=$/, ''))).filter(Boolean);
      if (vals.length === 1 && (Math.abs(opening + sum - vals[0].value) < 0.005 || Math.abs(opening - sum - vals[0].value) < 0.005)) { closing = vals[0].value; break; }
    }
  }
  // A title or label that names a loan or line of credit ("Personal Loan Statement", "Home Equity Line of Credit"); not ads.
  if (!hasBalance && opening != null && closing != null) {
    const sum = txns.reduce((a, t) => a + t.amount, 0);
    // A loan checked against its owed balance: software differs on which way payments go, so never plain green.
    if (loanTitle && !depositNamed) liabilityHint = true; // a checking account's overdraft-line box is not a loan statement
    if (Math.abs(opening + sum - closing) >= 0.005 && Math.abs(opening - sum - closing) < 0.005) {
      // A loan or line of credit with Advances / Payments columns: the balance is money owed. Keep the printed columns (advances out,
      // payments in) and say so, instead of flipping to the lender's view.
      if (loanTitle && txns.some(t => t.debit || t.credit)) { balanceSign = -1; liabilityHint = true; }
      // "- $2,400.00", "2,400.00 in debit", "O/D 2,400.00": an overdrawn balance whose minus wasn't joined to it. The rows are right as printed.
      else if (owedInWords(allLines, opening) && owedInWords(allLines, closing)) { opening = -opening; closing = -closing; }
      else {
        const plain = txns.filter(t => t.amountRaw && !t.amountRaw.mark).map(t => t.amountRaw.value), secs = txns.map(t => t.sectionSign || 0);
        sumReversed = (plain.some(v => v < 0) && plain.some(v => v > 0)) || (secs.includes(1) && secs.includes(-1)) || (txns.some(t => t.debit) && txns.some(t => t.credit));
        // A printed plus is money in, whatever the balances say: leave the rows as they are, and the total shows the mismatch.
        if (!txns.some(t => t.amountRaw?.plus)) { flipped = true; for (const t of txns) t.amount = -t.amount; }
      }
    }
  }
  const autoFlipped = flipped, votes = signVotes(txns, opening);
  if (opts.flip) { flipped = !flipped; for (const t of txns) t.amount = -t.amount; }

  let orderAmbiguous = dateOrderGuessed && txns.some(t => t.dateNumeric && t.date.m <= 12 && t.date.d <= 12);
  let outOfPeriod = 0;
  if (period) { const lo = dnum(period.start) - 45, hi = dnum(period.end) + 15; outOfPeriod = txns.filter(t => { const v = dnum(t.date); return v < lo || v > hi; }).length; }
  // When the order was guessed and the statement period is known, use the order that puts the rows inside it.
  if (!opts.dateOrder && !opts._orderTried && txns.some(t => t.dateNumeric) && (outOfPeriod > 0 || badDates > 0)) {
    const other = parseStatement(pages, { ...opts, dateOrder: order === 'MDY' ? 'DMY' : 'MDY', _orderTried: true });
    if (other.kind === 'statement' && (other.outOfPeriod + other.badDates) < (outOfPeriod + badDates) && other.txns.length >= txns.length) return { ...other, dateOrderGuessed: false, dateOrderAuto: true };
  }
  // A guessed order is settled when the statement period rules the other order out.
  if (orderAmbiguous && period && !outOfPeriod && !badDates && !opts._orderTried) {
    const other = parseStatement(pages, { ...opts, dateOrder: order === 'MDY' ? 'DMY' : 'MDY', _orderTried: true });
    if (other.kind === 'statement' && other.outOfPeriod + other.badDates > 0) orderAmbiguous = false;
  }
  const inOut = findInOutTotals(allLines, amt, decimalComma);
  let inOutCheck = null, inOutShort = false; // short: the rows add up to less than a printed total. More is normal, as checks and fees often have totals of their own
  if (inOut.in != null || inOut.out != null) {
    const pos = round2(txns.filter(t => t.amount > 0).reduce((a, t) => a + t.amount, 0)), neg = round2(-txns.filter(t => t.amount < 0).reduce((a, t) => a + t.amount, 0));
    inOutShort = inOut.in != null && inOut.out != null && (pos < inOut.in - 0.005 || neg < inOut.out - 0.005);
    inOutCheck = (inOut.in == null || Math.abs(pos - inOut.in) < 0.005) && (inOut.out == null || Math.abs(neg - inOut.out) < 0.005);
  }
  // Card statements: strong card-account terms, or weaker clues (card network, "interest charged", "purchases")
  // in summary lines. Merchant names in transaction rows never count. Weak clues only make the page ask.
  const CARD_TERMS = /minimum (re)?payment|credit limit|payment due date|available credit|credit card statement|cash advance limit|cardmember agreement|statement balance.*due/i;
  const CARD_HINTS = /credit card|\bvisa\b|mastercard|american express|\bamex\b|discover card|card used|cardholder|cardmember|purchases|interest charged|balance transfers?|corporate card|business card|charge card|fuel card|card program|card account|card statement/i;
  const AD = /\bapply\b|offer|learn more|www\.|introductory|rates? from|ask (us|in branch)|pre-?approved|switch to/i;
  const summaryLines = allLines.filter(l => { const f = l.cells[0]?.text || ''; return !(parseDate(f, order) || splitLeadingDate(f, order)) && !AD.test(l.text); });
  // The page's own title says "Credit Card Statement" and nothing there names a deposit account. "Beginning balance" doesn't outweigh that.
  const titleLines = allLines.slice(0, 8).filter(l => l.text.length < 70 && !l.cells.some(c => amt(c.text)) && !parseDate(l.cells[0]?.text || '', order));
  // Sections called "Purchases" and "Payments and Credits" side by side are how a card bill is laid out, too.
  const heading = re => allLines.some(l => re.test(l.text.trim()));
  const cardTitled = (heading(/^purchases( and (other )?(debits|adjustments|charges))?$/i) && heading(/^payments?( (and|&) (other )?credits)?$/i) && !heading(/^(deposits?|withdrawals?)\b[^\d]*$/i)
    || titleLines.some(l => /\b(credit|store|charge|rewards)\s+card\b|\bcard\s+account\b|\bmaster\s?card\b|\bamerican express\b|\bvisa\b/i.test(l.text) && !/debit|prepaid|payroll|linked|payment|\bto\b|\bfrom\b|builder/i.test(l.text))) && !titleLines.some(l => /checking|chequing|savings|current account|deposit account|money market|prepaid|debit/i.test(l.text));
  // "Visa Signature" alone may be a debit card: likely a card, not certainly.
  const networkOnly = !titleLines.some(l => /\b(credit|store|charge|rewards)\s+card\b|\bcard\s+account\b/i.test(l.text)) && !(heading(/^purchases\b[^\d]*$/i) && heading(/^payments?\b[^\d]*$/i));
  const bankWords = summaryLines.some(l => l.text.length < 70 && !(cardTitled && /\b(beginning|ending)\s+balance\b|\bsort code\b/i.test(l.text)) && !/\bapy\b|%|cash\s*back|rewards?|redcard|savings\s*=|\(savings|savings\s+(earned|this|to date|program)|\b(fuel|fleet|total|loyalty|member|store)\s+savings\b|you\s+saved/i.test(l.text) && !/\b(pay(ment)?s?|autopay|direct debit|collected|withdrawn|taken|deducted|debited)\b/i.test(l.text) && /overdraft|line of credit|checking|chequing|current account|savings|deposit account|building society|everyday account|spending account|transaction account|share draft|share account|regular shares?|share savings|money market|certificate account|personal account|spending account|sort code|\bbsb\b|\bifsc\b|\b(beginning|ending)\s+balance\b/i.test(l.text)); // card statements say previous/new balance
  const splitCols = txns.some(t => t.debit || t.credit);
  // Card terms never come from a bank's linked-card box ("Your linked card ****1234", "Credit builder card").
  const cardLines = summaryLines.filter(l => !/\blinked\b|credit[- ]builder|your\s+\w*\s*card\s*(ending|\*{2,}|x{2,})/i.test(l.text));
  // "CHASE CREDIT CRD AUTOPAY" going out is how a bank account prints a card being paid. On the card's own page the payments are the only minus rows.
  const crdPaid = t => t.amount < 0 && /\bcredit\s?crd\b|\bcrcardpmt\b|\bapplecard\s+gsbank\b/i.test(t.description || '');
  const paysACard = (txns.some(crdPaid) && txns.some(t => t.amount < 0 && !crdPaid(t) && !PAY_RE.test(t.description || '') && !/refund|return|credit|revers|reward|cash\s?back/i.test(t.description || ''))) || txns.some(t => t.amount < 0 && /payment\s+to\s+(credit\s+)?card|card\s+payment\s+to|transfer\s+to\s+card|to\s+(visa|mastercard|card)\s+(ending|\*{2,}|x{2,})/i.test(t.description || ''))
    && !(txns.filter(t => t.amount > 0).length >= 2 && !txns.some(t => t.amount > 0 && IN_ROW.test(t.description || '')) && txns.filter(t => t.amount < 0).every(t => /\b(card|visa|mastercard)\b/i.test(t.description || ''))); // a bank account paying its card
  const bankLike = paysACard || bankWords || (splitCols && txns.some(t => t.balance != null)) || (splitCols && !summaryLines.some(l => CARD_HINTS.test(l.text) || CARD_TERMS.test(l.text)));
  const cardShaped = !txns.some(t => t.balance != null) && !splitCols;
  // On a bank-looking statement, one card phrase (an ad, an overdraft box) is not enough: need two different card terms on short labelled lines.
  const labelledTerms = new Set(cardLines.filter(l => l.text.length < 90 && l.cells.some(c => amt(c.text) != null || parseDate(c.text, order))).map(l => (l.text.match(CARD_TERMS) || [])[0]).filter(Boolean).map(t => t.toLowerCase()));
  // Bank-style section headings ("Deposits", "Withdrawals", "Checks Paid") mean the table is a deposit account,
  // even when the statement also prints a card's summary box.
  const bankSections = !(cardTitled && cardShaped && !networkOnly) && summaryLines.some(l => l.text.length < 40 && /^(deposits?|withdrawals?|checks?|cheques?|share drafts?)(\s+(and|&)\s+(other\s+)?(credits|additions|debits|subtractions|withdrawals|deposits))?(\s+(paid|cleared))?$/i.test(l.text.trim()));
  // Card terms anywhere in the summary (horizontal payment boxes put labels and amounts on different lines).
  const anyTerms = new Set(cardLines.map(l => (l.text.match(CARD_TERMS) || [])[0]).filter(Boolean).map(t => t.toLowerCase()).filter(t => !/credit limit|available credit/.test(t)));
  // Wages paid in by direct deposit: a bank account, whatever box about a card is printed beside it.
  const wagesIn = !allLines.some(l => /credit card|card services|master\s?card|american express/i.test(l.text)) && txns.some(t => t.amount > 0 && /\b(direct|dir)\s?dep(osit)?\b|\bsalary\b|\bpayroll\b.*\bdep(osit)?\b|\bdep(osit)?\b.*\bpayroll\b/i.test((t.description || '') + ' ' + (t.type || '')));
  const cardStrong = !wagesIn && !bankSections && ((cardTitled && cardShaped && !bankWords && !networkOnly) || (!bankLike && cardLines.some(l => CARD_TERMS.test(l.text))) || (bankLike && cardShaped && anyTerms.size >= 2) || (bankLike && cardShaped && labelledTerms.size >= 2 && [...labelledTerms].some(t => !/credit limit|available credit/.test(t)))); // overdraft lines also print a limit and available credit; only bills print a minimum payment or due date
  const payRows = !txns.some(t => t.balance != null) && txns.some(t => PAY_RE.test(t.description) && !NOT_PAY_RE.test(t.description) && /thank\s*you|autopay|payment\s+received/i.test(t.description));
  const cardWeak = !cardStrong && !wagesIn && !bankLike && !bankSections && (cardLines.filter(l => CARD_HINTS.test(l.text) && !/debit\s+card/i.test(l.text)).length >= 1 || payRows); // a bank's Visa debit card is not a credit card
  // Loans and lines of credit print "payment due date" and "minimum payment" too: their own words win over the card guess.
  // Only labelled lines with an amount count ("Principal balance $8,200"), never ads ("Visit chase.com/mortgage").
  const loanWords = summaryLines.some(l => l.text.length < 90 && !/credit[- ]builder/i.test(l.text) && l.cells.some(c => amt(c.text) != null) && /\bloan\b|principal|heloc|home equity|mortgage/i.test(l.text) && !/\bapply\b|offer|learn more|www\.|\.com|visit|introductory|rates?\b|pre-?approved|flex\s*loan|plan\s+principal/i.test(l.text));
  // A confident card match stays a card (with the loan note if loan words also appear); loan words only veto a weak guess.
  // A page titled as a credit card, with a minimum payment, whose balances are all below zero and grow with a payment: the card is in credit, not overdrawn.
  if (!flipped && allLines.slice(0, 6).some(l => /\b(credit card|master\s?card|visa|american express|amex)\b/i.test(l.text) && !/\bdebit\b/i.test(l.text)) && allLines.some(l => /minimum payment/i.test(l.text))
    && txns.length && txns.every(t => t.balance != null && t.balance < 0) && txns.some(t => t.amount < 0 && PAY_RE.test(t.description || '') && !NOT_PAY_RE.test(t.description || ''))) cardCredit = true;
  const looksLikeCard = (cardStrong || cardWeak) && balanceSign === 1 && !(loanWords && !cardStrong);
  // Balances printed as rows in a card's Debit and Credit columns: Debit is money owed, Credit is money the card holder is owed. Put the balances and the
  // rows on the same footing, as money owed.
  if (looksLikeCard && closeCol && openCol && opening != null && closing != null && !flipped) {
    opening = openCol === 'credit' ? -Math.abs(opening) : Math.abs(opening); closing = closeCol === 'credit' ? -Math.abs(closing) : Math.abs(closing);
    for (const t of txns) t.amount = -t.amount;
  }
  if (looksLikeCard && (loanWords || loanTitle)) liabilityHint = true;
  // Balances alone can't tell money in from money owed, so plain green needs evidence of the direction: words in the rows, money in
  // and money out columns, or a deposit account. Signs that were flipped to fit the balances need the rows' words to agree.
  if (autoFlipped && splitCols && !hasBalance && !looksLikeCard) { // printed money in and money out columns win over the balances; on a card, the page asks instead
    for (const t of txns) t.amount = -t.amount;
    flipped = !flipped; balanceSign = -1; liabilityHint = true;
  }
  // A word such as "savings" on the page is no evidence: it can be a lender's name, a fuel card's discount or another account.
  // A checking or current account does count, unless all the money out is payments, which is how a lender's statement looks.
  const outRows = txns.filter(t => t.amount < 0);
  const checking = depositWords(/checking|chequing|current account|everyday account|spending account|transaction account/i) && !(outRows.length && outRows.every(t => namesNobody(t.description || '') || /payments?\b|\bpymt\b|\bpmt\b|\bautopay\b/i.test(t.description || '')));
  const allMarked = txns.every(t => t.amountRaw && t.amountRaw.mark); // every amount printed DR or CR
  const named = splitCols || txns.some(t => t.sectionSign && !/\bno interest\b|\bif paid\b|paid in full|\bpromo/i.test(t.sectionTitle || '')); // "Withdrawals" and "Deposits" columns or sections
  // A page titled as a savings account whose balances agree as printed is the holder's, even if a standing order comes in.
  const saverTitle = !loanTitle && !flipped && balanceSign === 1 && allLines.slice(0, 8).some(l => saverName(l.text.trim())) && !allLines.some(l => /\b(loan|mortgage|heloc|line of credit)\b/i.test(l.text));
  const lenderSigned = !looksLikeCard && !named && !saverTitle && votes.lender > votes.holder;
  // A lender's own rows: a bare "Payment" or "Repayment" is money out and "Interest" is money in. No deposit account prints that, whatever
  // accounts or lender names stand around it.
  const bare = (re, sign) => txns.some(t => Math.sign(t.amount) === sign && re.test((t.description || '').trim()));
  const lenderPays = bare(/^((extra|loan|mortgage|monthly|regular|additional|scheduled|principal)\s+)?(payments?|repayments?|over-?payments?|instal?lments?)$/i, -1)
    || (!splitCols && outRows.length > 0 && outRows.every(t => namesNobody(t.description || '')));
  const lenderRows = !looksLikeCard && lenderPays && bare(/^((loan|mortgage|monthly|daily|debit)\s+)?interest\b(?!\s+(paid|earned|credit(ed)?|received))/i, 1);
  // The shape of a debt, whatever the words: interest or a charge is added as a plus, and all the money out goes to one payee (or nobody named).
  // A deposit account has money going to different places, or says that it is one.
  const lowered = t => UNDO_ROW.test(t.description || '') || /\bdiscount\b|\bgoodwill\b|\ballowance\b|\bwrit(e|ten)[\s-]?off\b/i.test(t.description || ''); // a minus that isn't a payment: the lender let something go
  const payees = new Set(outRows.filter(t => !lowered(t)).map(t => (t.description || '').toLowerCase().replace(PAY_WORDS, ' ').replace(/\S*\d\S*/g, ' ').replace(/\b(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b/g, ' ').replace(/[^a-z]+/g, ' ').trim()));
  const addsCharge = t => t.amount > 0 && /\b(interest|finance charge|charges?|fees?)\b(?!\s+(paid|earned|credit(ed)?|received|refund|revers))/i.test(t.description || '') && !UNDO_ROW.test(t.description || '') && !/^(gross|net|credit)\s+interest|interest\s+(paid|earned|credit)|\bint\.?\s*pd\b/i.test((t.description || '').trim());
  const onlyPayments = outRows.every(t => PAY_NOUN.test(t.description || '') || /\bdeposit (paid|taken)\b|\bdown\s?payment\b/i.test(t.description || '') || lowered(t)) && !txns.some(t => t.amount > 0 && IN_ROW.test(t.description || ''));
  // An interest-free plan adds no charge at all: then every minus must be a payment, worded as one.
  const debtShape = !named && !allMarked && !depositNamed && outRows.length > 0 && (((payees.size <= 1 || onlyPayments) && txns.some(addsCharge)) || (onlyPayments && outRows.some(t => PAY_NOUN.test(t.description || ''))));
  // Under "Payments made", rows that name nobody ("Online payment") are payments to the page's own account, not from it. So is a "credit note".
  const paidIn = !allMarked && outRows.length > 0 && !depositNamed && outRows.every(t => namesNobody(t.description || '') && /^payments? (made|received)\b/i.test(t.sectionTitle || '')) && !txns.some(t => t.amount > 0 && IN_ROW.test(t.description || ''));
  const supplier = outRows.some(t => /\bcredit note\b/i.test(t.description || '')) && txns.some(t => t.amount > 0 && /\binvoice\b/i.test(t.description || ''));
  // Only savings pages print a yield or call themselves an ISA. With no loan named, interest there is the holder's.
  const saves = !loanTitle && !flipped && balanceSign === 1 && allLines.some(l => /annual percentage yield|\bapy\b/i.test(l.text) || saverName(l.text.trim())) && !allLines.some(l => /\b(loan|mortgage|heloc|line of credit)\b/i.test(l.text));
  const noEvidence = !looksLikeCard && !saves && !paysACard && votes.holder <= votes.lender && (autoFlipped || (!named && !allMarked && !checking));
  // Balances printed as money owed (negative, D or DR) that add up with the amounts already show the signs are the holder's.
  const printed = txns.filter(t => t.balance != null).map(t => t.balance);
  const owedNegative = !flipped && balanceSign === 1 && printed.length > 0 && printed.every(v => v < 0);
  // A page that names a loan, where the only money in is interest: that is interest charged, whatever savings products or column names stand around it.
  const inRows = txns.filter(t => t.amount > 0);
  const fromMe = outRows.every(t => /^(transfer|xfer|payment|pmt|pymt) from\b/i.test(t.description || '')); // "Transfer from share" going out: the lender's view
  const interestIn = (loanTitle || fromMe) && !looksLikeCard && outRows.length > 0 && inRows.length > 0 && inRows.every(t => /\binterest\b/i.test(t.description || '') && !/earned|\bpaid\b|\bgross\b|\bnet\b|\bcredit(ed)?\b/i.test(t.description || ''));
  // The test that needs no title: on a debt, the only money "in" is interest, fees, advances and payments that bounced. In a bank account
  // something is earned or paid in. A savings page with only interest in is told apart by its rows out: withdrawals, not payments.
  const says = t => t.description || '', gain = t => /\bint(erest)?\b.*\b(paid|earned|credit(ed)?|received|refund)|\b(gross|net|credit|bonus) interest|refund|rebate|waive|reward|cash\s?back/i.test(says(t));
  // UK banks put FPI (faster payment in) or BGC only beside money arriving, never beside a charge of their own.
  const incoming = t => /^membership (fees?|subs(cription)?)\s+[a-z]+/i.test(says(t).trim()) || /^(fpi|bgc)\b(?!.*\b(loan|advance|draw-?\s?down|return|unpaid)\b)/i.test(says(t).trim());
  const feeOrAdvance = t => !gain(t) && !incoming(t) && /\b(fee|charge|penalty|premium|advance|draw-?\s?down|drawn|disbursement)s?\b/i.test(says(t)) && !/\b(deposit|salary|payroll|from)\b/i.test(says(t));
  const bounced = t => /return|unpaid|revers|bounced|dishono|reject/i.test(says(t)) && outRows.some(o => Math.abs(o.amount + t.amount) < 0.005);
  const cost = t => feeOrAdvance(t) || bounced(t) || (/\binterest\b/i.test(says(t)) && !gain(t));
  const paysIt = t => PAY_NOUN.test(says(t)) || /\bfrom\b|\bcredit\b|thank you|received/i.test(says(t));
  const onlyCosts = !looksLikeCard && !owedNegative && outRows.length > 0 && inRows.length > 0 && inRows.every(cost) && (inRows.some(feeOrAdvance) || (inRows.some(t => !bounced(t)) && outRows.every(paysIt) && !saves));
  // Seen from the account holder's side already: their own income is money in, or the bank's fees are money out. A lender prints both the other way.
  const letGo = /remov|cancel|discount|goodwill|trade-?\s?in\b|allowance|forgiv|writ(e|ten)[- ]?off|courtesy/i; // a lender or shop taking something off the bill: a minus that is no purchase
  const takenBack = /writ(e|ten)[\s-]?off|remov|discount|goodwill|forgiv|refund|waive|revers|rebate|return|credit|cancel|\badj|correct|paid|payment|pymt|thank/i;
  const income = inRows.some(t => /\b(salary|wages|payroll|rent received|sale proceeds|dividend|pension|direct deposit)\b/i.test(says(t)) && !/\b(draw|advance|loan|purchase)/i.test(says(t)));
  // "Direct Debit received" with a minus: the page's owner received it, so the minus rows are not the holder's spending.
  const tookIn = outRows.some(t => /\breceived\b/i.test(says(t)) && !UNDO_ROW.test(says(t)));
  const feeOut = !tookIn && outRows.some(t => /\b(fee|charge)s?\b/i.test(says(t)) && !takenBack.test(says(t))) && !inRows.some(t => /\b(fee|charge)s?\b/i.test(says(t)) && !takenBack.test(says(t)));
  // Proof that this is a deposit account: one row a lender would never print. On a debt, money out is only payments and money taken back,
  // and money in is only what the lender adds. No proof means the page asks, whatever the title says.
  const spent = outRows.filter(t => !letGo.test(says(t)) && !/payment|direct debit|transfer|cheque|check|\bach\b|bacs|standing order|refund|return|waive|revers|credit|adjust|\badj\b|autopay|thank|instal|settlement|deposit paid|giro|mandate|receipt|\b(dd|emi|s\/?o|fp[io]?|bp|eft|pmt|pymt|sepa|neft|imps|rtgs|nach|bpay|zelle|ref)\b/i.test(says(t)));
  // Money in counts only when it is a kind of income we know: a charge can be called anything ("Valuation", "Arrears letter").
  const INCOME = /salary|wages|payroll|\bpay\b|deposit|lodge?ment|dividend|pension|annuity|benefit|soc(ial)? sec|\bfrom\b|received|transfer|credit|refund|interest (paid|earned)|gross interest|\bsales?\b|invoice|takings|\bcash\b|contribution|gift|bonus|reward|paynow|donation|\brent\b|grant|\b(neft|upi|imps|rtgs|bgc|fpi|cr)\b|faster payment|giro|paid in|top.?up|pay-?out|stripe|paypal|sumup|square|cheque|bacs/i;
  const earned = inRows.filter(t => gain(t) || incoming(t) || (INCOME.test(says(t)) && !/\b(paypal|sq|sumup|zettle|izettle|stripe)\s?\*|interest|fee|charge|insurance|\bplan\b|premium|cover|protection|advance|draw-?\s?down|disburse|loan|escrow|tax|return|unpaid|warranty|service/i.test(says(t))));
  const plain = t => says(t).replace(/[\d\W]+/g, ' ').trim().toLowerCase(), charged = new Set(inRows.map(plain));
  // A shop on both sides (bought from, then refunded) beside a payment that names nobody, with no income: the plus rows are purchases, as on a credit account.
  const shopRefunds = !looksLikeCard && !splitCols && !owedNegative && !earned.length && outRows.some(t => namesNobody(says(t))) && outRows.some(t => charged.has(plain(t))) && outRows.every(t => namesNobody(says(t)) || charged.has(plain(t))) && new Set(inRows.map(plain)).size >= 2;
  const noProof = !looksLikeCard && !owedNegative && !saves && outRows.length > 0 && !spent.length && !earned.length;
  // Two different things bought, or cash withdrawn: a lender has no such rows with a minus, whatever its page says about loans elsewhere.
  // Not a refund from a shop that also has a plus on the page, and not cash or a money order handed in to settle an account.
  const bought = spent.filter(t => !charged.has(plain(t)) && !/^cash\b(?!.*(withdraw|wdl|atm|machine|point))|\bmoney order\b|at (the )?counter\b/i.test(says(t)) && !/receipt|credit note|received|from\b|deposit|repaid|cleared|collected/i.test(says(t)));
  // Two are enough when the money in is income we know, or there is none, or no minus row is a payment or a charge taken off. Otherwise three: what a shop or lender adds can have any name.
  const spends = new Set(bought.map(plain)).size >= (!inRows.length || earned.length || !outRows.some(t => letGo.test(says(t)) || /payment|\bpaid\b|\bpmt\b|instal|direct debit|repay/i.test(says(t))) ? 2 : 3) && !(inRows.length && !earned.length && inRows.some(cost)) && !inRows.some(t => /\binterest\b/i.test(says(t)) && !gain(t) && !/bonus/i.test(says(t))) || bought.some(t => /\bwithdrawals?\b|\batm\b/i.test(says(t)));
  // A bills account: a page headed "Joint Current Account" with money-out and money-in columns, no loan in sight, paying three or more different companies.
  const billed = new Set(outRows.map(t => (says(t).match(/^(?:direct debit|dd)\s+([a-z][a-z'&.-]+)/i) || [])[1]?.toLowerCase()).filter(w => w && !/^(payment|ref|thank|from|bank)$/.test(w)));
  const billsAccount = splitCols && !loanWords && billed.size >= 3 && allLines.some(l => /^(\S+ ){0,3}(current|chequing|checking) account( statement)?$/i.test(l.text.trim())) && !allLines.some(l => /\b(loan|mortgage|heloc|line of credit|finance|agreement)\b/i.test(l.text));
  const holderSide = !looksLikeCard && !loanTitle && (spends || income || billsAccount || (feeOut && !loanWords));
  // What the page calls itself outranks single words in its rows: a page titled "Motor Finance", "Working Capital Account" or "Customer Account Statement"
  // is a debt until something printed proves whose side the signs are on (named columns, DR/CR on every row, balances printed as owed).
  const top = allLines.slice(0, 8).filter(l => l.text.length < 70 && !l.cells.some(c => amt(c.text)) && !/\b(period|from|date|description)\b/i.test(l.text)).map(l => l.text);
  const creditTitle = top.some(t => /\binvoice\s+(finance|discounting|factoring)\b/i.test(t)) || top.some(t => /\w*loan\b|\bpay[\s-]?later\b|\bpay in (3|4|three|four)\b|\boverdraft (account |facility )?statement\b|\b(finance|financing|hire purchase|agreement|loan|lending|capital|credit|funding|facility|instal?lment|contract|mortgage|lease|leasing|borrowing|(customer|store|charge|purchase) account|(purchase|payment|finance|instal?lment) plan)\b/i.test(t) && !/credit union|capital (one|bank)|credit[- ]builder|\bbank\b|foncier|agricole/i.test(t))
    && !top.some(t => /\b(checking|chequing|cheque|savings?|saver|current account|deposit|everyday|transaction account|isa|money market)\b/i.test(t));
  // Only credit products print how much more may be borrowed. (A bank account's own limit is an overdraft.)
  const limitLine = !top.some(t => /\b(checking|chequing|cheque|savings?|saver|current account|deposit|everyday|transaction account|isa|money market|bank account)\b/i.test(t)) && !bankWords
    && allLines.some(l => l.text.length < 90 && l.cells.some(c => amt(c.text)) && /\b(spending|credit|borrowing|facility|purchase|funding)\s+limit\b|\bavailable\s+(to\s+(use|spend|draw|borrow)|credit|facility)\b|\bunused\s+(credit|facility|limit)\b|\b(total\s+)?amount\s+(due|owed)\b|\bminimum\s+(re)?payment\b/i.test(l.text) && !/overdraft/i.test(l.text)); // or how much must be paid by a date
  const drawn = allLines.some(l => l.text.length < 90 && l.cells.some(c => amt(c.text)) && /^(opening|closing|starting|ending|previous|new)\s+balance\s+(drawn|owed|owing|outstanding|due)\b/i.test(l.text.trim()));
  const titleDebt = (creditTitle || limitLine || drawn) && !looksLikeCard && !named && !allMarked && !owedNegative && outRows.length > 0;
  // Rows alone can't prove whose side the signs are on: a draw can be called "Payroll" and a repayment "Mastercard ending 8821". With one plain amount
  // column and no running balance, the page itself has to name a deposit account.
  // With a running balance, the name of a bank or of an account at the top is enough, unless the title says that this is money owed.
  const boxed = re => allLines.some(l => l.cells.length === 2 && amt(l.cells[1].text) && re.test(l.cells[0].text.trim()));
  const inOutBox = boxed(/^(total )?deposits( (and|&) [a-z ]+)?$/i) && boxed(/^(total )?withdrawals( (and|&) [a-z ]+)?$/i); // a summary of deposits and withdrawals
  // A title we don't know ("MyMo Account", "Statement of Account"): some rows can only be read from the holder's side. On a lender's page a deposit is never
  // plain, and a fee or a cash withdrawal never carries a minus. One row that says the opposite spoils it.
  const inWords = d => /\b(cash|mobile|cheque|check|lockbox|direct|branch|atm)\s+deposit\b|^deposit\b|\bdirect\s+credit\b|^dc\s.*\b(wages|salary)\b|\bpay\s?check\b|\b(gross|bonus|credit)\s+interest\b|\binterest\s+(earned|on\s+credit)\b|\btransfer\s+from\s+(savings?|cheq|check|current)|\btax\s+ref/i.test(d);
  const outWords = d => /\b(atm|cash)\s+withdrawal\b|\bcash\s+back\s+\w|\btransfer\s+to\s+(savings?|cheq|check|current)/i.test(d);
  const weakOut = d => /^(pos|eftpos)\b|^che(ck|que)\s+#?\d+|\b(service|monthly|account|hold|overdraft)\s+(charge|fee)\b|^interest\s+charge\b/i.test(d) && !/revers|refund|waive|credit|void/i.test(d);
  let own = 0, contrary = 0;
  for (const t of txns) { const d = (t.description || '').trim(), fee = /\bfee\b|\bcharge\b/i.test(d); const w = !fee && inWords(d) ? 2 : outWords(d) ? -2 : weakOut(d) ? -1 : 0; if (w && t.amount) { if (Math.sign(w) === Math.sign(t.amount)) own += Math.abs(w); else contrary++; } }
  const holderRows = own >= 2 && !contrary;
  // Two or more well-known shops as money in, none as money out, and no word of a refund: that is the lender's side.
  const shop = d => (d.match(/\b(tesco|sainsbury|asda|morrisons|aldi|lidl|waitrose|british gas|edf|octopus energy|shell|bp|texaco|chevron|exxon|walmart|target|costco|kroger|safeway|walgreens|cvs|starbucks|mcdonald|netflix|spotify|uber|lyft|woolworths|coles|bunnings|countdown|loblaws|sobeys|tim hortons|canadian tire|home depot|ikea|zara|nike)\b/i) || [])[1];
  const shopsIn = new Set(txns.filter(t => t.amount > 0 && !/refund|return|credit|revers|cash\s?back|payroll|salary|wages/i.test(t.description || '')).map(t => shop(t.description || '')).filter(Boolean));
  // Card takings (Square, Toast, Stripe) going out while wages come in: a shop's account seen from the bank's side.
  const takings = d => (d.match(/\b(square inc|toast inc|doordash inc|stripe|clover|sumup|worldpay|zettle)\b/i) || [])[1];
  const takingsOut = new Set(txns.filter(t => t.amount < 0).map(t => takings(t.description || '')).filter(Boolean)).size > 1 && !txns.some(t => t.amount > 0 && takings(t.description || '')) && txns.some(t => t.amount > 0 && /\b(wages|payroll|salar(y|ies))\b/i.test(t.description || ''));
  const shopsPlain = takingsOut || shopsIn.size > 1 && !txns.some(t => t.amount < 0 && shop(t.description || ''));
  // "Payment from checking 4410" that lowers the balance is a repayment.
  const repaid = txns.some(t => t.amount < 0 && /^(online\s+|auto(matic)?\s+|ach\s+)?payment\s+(received\s+)?from\s+(my\s+|your\s+)?(checking|chequing|savings|current)(\s+account)?(\s+\D{0,10}\d+)?$/i.test((t.description || '').trim()));
  const cardBuys = txns.filter(t => /^(debit\s+)?card\s+purchase\b|^(atm|cash)\s+withdrawal\b/i.test(t.description || '')); // these lower the holder's own balance and raise a debt
  const bankNamed = !creditTitle && (inOutBox || (cardBuys.length > 1 && cardBuys.every(t => t.amount < 0)) || allLines.slice(0, 14).some(l => l.text.length < 90 && !(l.cells.some(c => amt(c.text)) && l.cells.length > 2)
    && /\bbank(ing)?\b|credit union|building society|\bmember\s+statement\b|\bdeposit\b|\b(payroll|debit|prepaid|benefits?)\s+card\b|\b(everyday|personal|business|current|cash|joint|premier|classic)\s+account\b|\baccount\s+(activity|history|transactions)\b|^\s*account\s+(holder|name)\b/i.test(l.text)));
  // Signs of a bill outweigh a vague title ("Business Account Statement"): a payment that clears exactly what was owed, a card named at the top, a date to pay by.
  const headText = allLines.slice(0, 12).filter(l => !l.cells.some(c => amt(c.text))).map(l => l.text.trim()), ownMoney = headText.some(t => /\b(debit|prepaid|payroll|pay ?card|cheque account|gift|travel card|cash card)\b/i.test(t)); // a card loaded with the holder's own money
  const billSigns = !looksLikeCard && !named && !allMarked && !owedNegative && outRows.length > 0 && (
    (opening > 0 && txns.some(t => Math.abs(t.amount + opening) < 0.005 && /\b(payment|autopay|pmt)\b/i.test(t.description || '') && namesNobody(t.description || '')))
    || (!depositNamed && !ownMoney && headText.some(t => /\b(company|corporate|expense|business|virtual)\s+cards?\b|\bcards?\s+ending\b|^(\S+ ){1,3}card$/i.test(t)))
    || (!depositNamed && allLines.some(l => /^payment\s+due\b/i.test(l.text.trim()))));
  const pageProof = looksLikeCard || named || allMarked || owedNegative || depositNamed || (holderRows && !creditTitle) || (hasBalance && !signsByBalance && bankNamed) || outRows.length === 0 || inOutCheck === true
    || allLines.slice(0, 14).some(l => l.text.length < 90 && !(l.cells.length > 2 && parseDate(l.cells[0].text, order)) && !/\b(loan|finance|credit|mortgage|lend(er|ing)|facility|advance|instal?lment)\b/i.test(l.text) && /\b[A-Z]{2}\d{2}(\s?[A-Z\d]{4}){3,7}(\s?[A-Z\d]{1,3})?\b|\biban\b|\bsort code\b|\bbsb\b|\bifsc\b|\bprepaid\b|\bwallet\b|\bpassbook\b|\b(visa|mastercard) debit\b|\bisa\b|\bfixed (rate )?(bond|deposit)\b|^bank statement$|\bbanking$|^spending$|^(\S+ ){0,3}(everyday|personal|private|business|advantage|management|operating|zero balance|spend|call|teen|transactional|digital|current|cash|joint|sole|premier|premium|classic|basic|standard|student|youth|bank(ing)?|member|transaction|spending|money|savings?|deposit|main|salary|payment|giro|cheque|household|community|club|charity|trust|client|euro|dollar|sterling|usd|eur|gbp|aud|cad|nzd|sgd|inr|zar) account( transactions| statement)?$|^(\S+ ){0,4}(checking|chequing)( account)?( statement)?($|\s{2,})/i.test(l.text.trim()))
    || allLines.some(l => l.cells.length > 2 && l.cells.some(c => /^date$/i.test(c.text.trim())) && l.cells.some(c => /^payee$/i.test(c.text.trim()))) // only the one who pays lists payees
    || allLines.some(l => /^total\s+(overdraft|returned\s+item)\s+fees\b/i.test(l.text.trim())); // the fee box US law puts on deposit accounts only
  if (holderSide && !titleDebt && !billSigns && pageProof && !shopsPlain && !repaid) { /* nothing to warn about */ }
  else if (!pageProof || titleDebt || billSigns || (!looksLikeCard && !named && !allMarked && (shopsPlain || repaid)) || noProof || shopRefunds || (onlyCosts && spent.length < 2) || (interestIn && !owedNegative) || (supplier && !owedNegative) || (paidIn && !looksLikeCard && !owedNegative) || lenderSigned || (debtShape && !looksLikeCard && !owedNegative) || (lenderRows && !saves && !owedNegative) || (noEvidence && !owedNegative) || (loanTitle && !depositNamed && !owedNegative)) liabilityHint = true;
  // On a card statement a balance marked CR is money the bank owes the cardholder: the opposite sign of a normal balance.
  if (looksLikeCard) {
    const txt = allLines.map(l => l.text).join('\n');
    if (closing > 0 && allLines.some(l => { const m = l.text.match(/(new|closing|statement)\s+bal(ance)?[^\n]*?(\d[\d.,' ]*)\s*CR\b/i), a = m && amt(m[3].trim()); return a && Math.abs(Math.abs(a.value) - closing) < 0.005; })) closing = -closing;
    if (opening > 0 && /(previous|opening)\s+(statement\s+)?bal(ance)?[^\n]*?\d\s*CR\b/i.test(txt)) opening = -opening;
    if (!hasBalance && opening != null && closing != null) { const sm = txns.reduce((a, t) => a + t.amount, 0); if (Math.abs(opening + sm - closing) >= 0.005 && Math.abs(opening - sm - closing) < 0.005) { flipped = !flipped; for (const t of txns) t.amount = -t.amount; } }
  }
  // "Deposit Corrections -$20.00" in the summary: a section's own printed total says its unmarked amounts are money out. Used only when the totals agree with it.
  if (!hasBalance && opening != null && closing != null) {
    const off = () => Math.abs(opening + balanceSign * txns.reduce((a, t) => a + t.amount, 0) - closing), plainName = x => (x || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
    if (off() >= 0.005) {
      const secs = new Map(); for (const t of txns) { if (!secs.has(t.section)) secs.set(t.section, []); secs.get(t.section).push(t); }
      const minus = [...secs.values()].filter(list => list.every(t => t.amount > 0 && t.amountRaw && !t.amountRaw.mark) && allLines.some(l => l.cells.length > 1 && plainName(l.cells[0].text) === plainName(list[0].sectionTitle) && plainName(l.cells[0].text)
        && l.cells.slice(1).some(c => { const a = amt(c.text); return a && a.value < 0 && Math.abs(a.value + list.reduce((x, t) => x + t.amount, 0)) < 0.005; }))).flat();
      if (minus.length) { for (const t of minus) t.amount = -t.amount; if (off() >= 0.005) for (const t of minus) t.amount = -t.amount; }
    }
  }
  // a16: a later table without balances whose every row repeats an earlier row is a summary, not new transactions
  {
    // The whole description must match (not just its start): a savings row mirroring a checking transfer has a
    // different description and is a different transaction, not a repeat.
    const norm = d => (d || '').toLowerCase().replace(/[^a-z]/g, '');
    const key = t => iso(t.date) + '|' + Math.abs(round2(t.amount)) + '|' + norm(t.description); // summary tables (checks paid) print amounts unsigned
    const first = new Map(); for (const t of txns) if (t.hasBalanceCol && !first.has(key(t))) first.set(key(t), t);
    // Printed the other way round, only money-out rows can be a repeat (checks paid, fees): a transfer out of checking and into savings is two rows.
    const repeats = t => { const o = first.get(key(t)); return !!o && (o.amount === t.amount || (o.amount < 0 && !/transfer|xfer|deposit|\bfrom\b|\bto\b/i.test(t.description || ''))); };
    const secs = new Map(); for (const t of txns) if (!t.hasBalanceCol) { if (!secs.has(t.section)) secs.set(t.section, []); secs.get(t.section).push(t); }
    for (const list of secs.values()) if (first.size && list.length >= 2 && list.every(repeats)) { summarySkipped += list.length; for (const t of list) txns.splice(txns.indexOf(t), 1); }
    // No balance column anywhere: a later table that repeats earlier rows exactly is left out when the total agrees without it.
    if (!hasBalance && opening != null && closing != null && secs.size > 1) {
      const signed = t => key(t) + '|' + Math.sign(t.amount), before = new Set(); let sum = txns.reduce((a, t) => a + t.amount, 0);
      for (const list of secs.values()) {
        const part = list.reduce((a, t) => a + t.amount, 0);
        if (list.length >= 2 && (Math.abs(part) >= 0.005 || /\bfees?\b|\bsummary\b|this period|\binterest\b|\bchecks?\b/i.test(list[0].sectionTitle || '')) && list.every(t => before.has(signed(t))) && Math.abs(opening + balanceSign * (sum - part) - closing) < 0.005) { summarySkipped += list.length; sum -= part; for (const t of list) txns.splice(txns.indexOf(t), 1); }
        else for (const t of list) before.add(signed(t));
      }
    }
  }
  // A later table whose rows match earlier rows by date and amount but not by wording, and add up to nothing, may be the same fees listed
  // again. The totals agree either way.
  let repeatRisk = 0;
  {
    const secs = new Map(); for (const t of txns) { if (!secs.has(t.section)) secs.set(t.section, []); secs.get(t.section).push(t); }
    const pool = new Map(), k = t => iso(t.date) + '|' + round2(t.amount);
    for (const list of secs.values()) {
      const left = new Map(pool);
      if (list.length >= 2 && Math.abs(list.reduce((a, t) => a + t.amount, 0)) < 0.005 && list.every(t => { const n = left.get(k(t)) || 0; left.set(k(t), n - 1); return n > 0; })) repeatRisk += list.length;
      for (const t of list) pool.set(k(t), (pool.get(k(t)) || 0) + 1);
    }
  }
  // The last rows of one page printed again at the top of the next, adding up to nothing.
  const twin = (a, b) => iso(a.date) === iso(b.date) && round2(a.amount) === round2(b.amount) && a.description === b.description;
  for (let i = 1; i < txns.length && !txns.some(t => t.balance != null); i++) if (txns[i].page !== txns[i - 1].page) for (let k = 2; k <= Math.min(6, i, txns.length - i); k++) {
    const before = txns.slice(i - k, i);
    if (before.every((t, n) => twin(t, txns[i + n])) && Math.abs(before.reduce((a, t) => a + t.amount, 0)) < 0.005) { repeatRisk += k; break; }
  }
  // Two or more different labelled opening AND closing balances (not page brought/carried-forward figures): several accounts.
  // Several accounts on one statement: two or more account headings (an account type plus a masked number) with different numbers.
  const acctNums = new Set(allLines.filter(l => !(parseDate(l.cells[0]?.text || '', order)) && !/transfer|\bto\b|\bfrom\b|payment|pmt|xfer/i.test(l.text) && l.text.length < 70 && /checking|chequing|savings|money market|share|current account|everyday|deposit account|\bspend\b|\breserve\b|\bgrowth\b/i.test(l.text))
    .map(l => l.text.replace(/(\d)-(?=\d)/g, '$1')).map(t => (t.match(/(?:\*{2,}|x{2,}|#|ending(?:\s+in)?|\bshares?(?=\s+\d{4})|account\s+(?:no\.?|number|#)?\s*:?\s*[x\-*\d ]*?)\s*(\d{3,})\b/i) || [])[1]).map(n => n && n.slice(-4)).filter(Boolean));
  // Also needs two different labelled opening balances: a transfer row naming another account is not a second account.
  const opens = new Set(openC.filter(v => v != null && !mid.includes(v)).map(v => Math.abs(round2(v))));
  // Without two account numbers: a checking heading and a savings heading, each with its own opening and closing balance.
  const heads = allLines.filter(l => l.text.length < 60 && !parseDate(l.cells[0]?.text || '', order) && !splitLeadingDate(l.cells[0]?.text || '', order) && !/transfer|\bto\b|\bfrom\b|payment|pmt|xfer|interest|overdraft/i.test(l.text));
  const kinds = [/\bchecking\b|\bchequing\b|share\s+draft|current\s+account/i, /\bsavings\b|money\s+market|regular\s+share/i].every(re => heads.some(l => re.test(l.text)));
  const closes = new Set(closeC.filter(v => v != null).map(v => Math.abs(round2(v))));
  let multiAccount = opens.size >= 2 && (acctNums.size >= 2 || (kinds && closes.size >= 2 && ![...opens].slice(1).every((v, i) => v === [...closes][i])));
  // Two currencies in one file ("CURRENCY: US DOLLAR", "USD Account"): balances of one never carry over to the other.
  const CCY = { SGD: /singapore dollar/i, USD: /\bu\.?s\.? dollar|united states dollar/i, EUR: /\beuros?\b/i, GBP: /pounds? sterling|british pound/i, AUD: /australian dollar/i, NZD: /new zealand dollar/i, CAD: /canadian dollar/i, HKD: /hong kong dollar/i, INR: /indian rupee/i, JPY: /japanese yen/i, CNY: /chinese yuan|renminbi/i };
  const ccyOf = t => Object.keys(CCY).filter(k => new RegExp('\\b' + k + '\\b').test(t) || CCY[k].test(t));
  const ccyHeads = heads.filter(l => /^currency\b|\baccount\b|\bbalances?\b|^[A-Z]{3}\s+statement$/i.test(l.text.trim()) && !l.cells.some(c => amt(c.text)) && !/rate|convert|exchange|fee|foreign/i.test(l.text)).map(l => ccyOf(l.text)).filter(c => c.length === 1).map(c => c[0]);
  const currencies = opens.size >= 2 || heads.filter(l => /^currency\s*:/i.test(l.text) && ccyOf(l.text).length === 1).length >= 2 || new Set(heads.map(l => (l.text.trim().match(/^([A-Z]{3})\s+statement$/i) || [])[1]).filter(c => c && CCY[c.toUpperCase()])).size >= 2 ? [...new Set(ccyHeads)] : [];
  // Several cards on one bill, each with its own previous balance: they may add up, with all the rows, to a total printed on the bill.
  let cardsAdded = null;
  if (!multiAccount && currencies.length < 2 && opens.size >= 2 && !txns.some(t => t.balance != null) && checkBalances(txns, opening, closing, newestFirst).totalCheck !== true) {
    const start = round2([...opens].reduce((a, v) => a + v, 0)), sum = round2(txns.reduce((a, t) => a + t.amount, 0));
    for (const sign of [1, -1]) {
      const end = round2(start + sign * sum);
      if (Math.abs(sum) >= 0.005 && end > 0 && allLines.some(l => /\btotal\b.*\b(balance|due|outstanding|owing)\b|\bnew balance\b/i.test(l.text) && l.cells.some(c => { const a = amt(c.text); return a && Math.abs(Math.abs(a.value) - end) < 0.005; }))) { opening = start; closing = end; balanceSign = sign; multiAccount = true; cardsAdded = opens.size; break; }
    }
  }
  // However the accounts are titled: an opening balance printed after some rows, with more rows below it, that is neither the first opening balance nor
  // the running total at that point (a page's subtotal), opens another account.
  if (!multiAccount && !cardsAdded && opening != null) {
    const rowAt = new Map(txns.map(t => [t.page + ':' + t.y, t])); let run = opening, seen = 0; const later = [];
    for (const l of allLines) {
      const t = rowAt.get(l.page + ':' + l.y);
      if (t) { run += balanceSign * t.amount; seen++; continue; }
      if (!seen || seen === txns.length || !/\b(opening|beginning|starting|previous)\s+(\w+\s+)?bal(ance)?\b/i.test(l.text) || /\b(daily|average|minimum|total|forward|year)\b/i.test(l.text)) continue;
      const v = amountAfter(l.text, OPEN_RE, amt, decimalComma);
      if (v != null && [opening, run, closing].every(x => x == null || Math.abs(Math.abs(v) - Math.abs(x)) >= 0.005)) later.push(v);
    }
    // Cardholders' own balances that add up to the bill's are parts of one account.
    if (later.length && Math.abs(Math.abs(later.reduce((a, v) => a + v, 0)) - Math.abs(opening)) >= 0.005) multiAccount = true;
  }
  let balancesSubstituted = false;
  {
    // Every row under "Payments and Other Credits" lowers a card's balance; an unsigned one is turned round when that makes the balances agree.
    if (looksLikeCard && !hasBalance && opening != null && closing != null) {
      const credits = txns.filter(t => t.amount > 0 && t.amountRaw && !t.amountRaw.mark && /payments?\b.*\bcredits?\b|\bcredits?\b.*\bpayments?\b|\breturns?\b.*\bcredits?\b/i.test(t.sectionTitle || '') && !/charge|purchase|debit/i.test(t.sectionTitle));
      const total = txns.reduce((a, t) => a + t.amount, 0), turned = total - 2 * credits.reduce((a, t) => a + t.amount, 0);
      if (credits.length && Math.abs(opening + total - closing) >= 0.005 && Math.abs(opening + turned - closing) < 0.005) for (const t of credits) t.amount = -t.amount;
    }
    const sum = round2(txns.reduce((a, t) => a + t.amount, 0));
    const ok = (o, c) => o != null && c != null && Math.abs(o + sum - c) < 0.005;
    if (!ok(opening, closing)) {
      let found = null;
      for (const o of new Set([opening, ...openC])) for (const c of new Set([closing, ...closeC])) if (!found && ok(o, c) && !(closing < 0 && c === -closing && o >= 0)) found = [o, c]; // a balance printed as a credit isn't swapped for the same figure owed
      if (found) { balancesSubstituted = (opening != null && found[0] !== opening && mid.includes(found[0])) || (closing != null && found[1] !== closing && mid.includes(found[1])) || (found[0] !== opening && totals.includes(found[0])) || (found[1] !== closing && totals.includes(found[1])); [opening, closing] = found; } // swapping to an all-accounts total may hide another account's rows
    }
  }
  // A column that only counts the rows (1, 2, 3 ...) is not a reference.
  const nums = txns.map(t => t.ref || '').map(x => /^\d{1,4}\.?$/.test(x) ? parseInt(x, 10) : null);
  const serial = nums.length > 1 && nums.every(x => x != null) && (nums.every((x, i) => x === i + 1) || nums.every((x, i) => x === nums.length - i) || nums.every((x, i) => i === 0 ? x === 1 : x === nums[i - 1] + 1 || x === nums[i - 1] + 2));
  // A posting date printed close to the merchant ("OCT 21 LOBLAWS") is not part of the name. Only when every dated row starts with one.
  const posted = txns.filter(t => !t.undated).map(t => { const m = (t.description || '').match(/^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}) (?=\S*[a-z])/i), d = m && t.date && parseDate(m[1], order); if (!d) return null; const gap = (Date.UTC(2000, d.m - 1, d.d) - Date.UTC(2000, t.date.m - 1, t.date.d)) / 864e5; return (gap >= 0 && gap <= 10) || gap < -355 ? [t, m[0].length] : null; });
  if (posted.length >= 3 && posted.every(Boolean)) for (const [t, n] of posted) t.description = t.description.slice(n);
  const out = txns.map(t => ({ date: iso(t.date), description: tidy(t.description), ref: serial ? '' : t.ref || '', amount: round2(t.amount), balance: t.balance ?? null, page: t.page }));
  // A merchant paid by "autopay" on an all-positive card reads like a payment. When an equal row cancels it, the total can't tell.
  // A row under "Payments and credits" that has the same sign as the purchases, with an equal purchase the other way: the two are swapped.
  const isCredits = t => /payments?\b.*\bcredits?\b|\bcredits?\b.*\bpayments?\b/i.test(t.sectionTitle || ''), purchases = txns.filter(t => /purchases?|charges/i.test(t.sectionTitle || '') && !isCredits(t));
  const swapped = txns.some(t => isCredits(t) && purchases.some(x => Math.abs(x.amount + t.amount) < 0.005 && purchases.some(y => y !== x && Math.sign(y.amount) === Math.sign(t.amount))));
  const payRisk = swapped || txns.some(t => t.payNegated && !t.inCredits && !/thank|received/i.test(t.description || '') && txns.some(x => x !== t && Math.abs(x.amount + t.amount) < 0.005));
  // Rows from a small box with its own title ("Service charge summary": 15.00, then -15.00 waived) that cancel out: the totals can't tell whether they
  // belong to the account. A box is a title, then rows with no date, or a second table with its own headings.
  // "Other debits and service fees" is a usual section. "Debit card rewards" or "Scheduled payments" may be a side table: one unusual word is enough.
  const SECTION_WORDS = /^(and|or|other|the|your|of|to|from|in|out|by|for|this|period|statement|on|electronic|online|atm|pos|ach|eft|wire|debits?|credits?|cards?|bank|account|accounts|visa|mastercard|service|monthly|maintenance|overdraft|returned|item|items|nsf|fees?|charges?|charged|deposits?|additions?|withdrawals?|subtractions?|purchases?|payments?|checks?|cheques?|paid|transfers?|interest|earned|money|miscellaneous|misc|transactions?|activity|details|continued|cont|page|teller|branch|customer|direct|standing|orders?|adjustments?|refunds?|returns?|bill|international|foreign|cash|advances|balance)$/i;
  const usualTitle = x => /\bcards?\b|\bfees?\b|charges?|credits?|debits?|deposits?|withdrawals?|purchases?|checks?|cheques?|payments?|transfers?|\binterest\b|continued|\bpage\b/i.test(x) && x.split(/[^a-z']+/i).every(w => !w || SECTION_WORDS.test(w));
  const rowOf = new Map(txns.map(t => [t.page + ':' + t.y, t])); let box = null, boxTitle = '', cancelledBox = null, seenRow = false, afterBalance = false;
  // A usual title clears a box, unless the table above it ran a balance and this one doesn't, or amounts like its own were all listed before: banks repeat fees and refunds with other dates and other words.
  const listedBefore = t => txns.some(x => x !== t && !box.rows.includes(x) && Math.abs(Math.abs(x.amount) - Math.abs(t.amount)) < 0.005);
  const closeBox = () => { if (box && box.rows.length >= 2 && box.rows.length < txns.length && Math.abs(box.rows.reduce((a, t) => a + t.amount, 0)) < 0.005 && (!box.usual || box.afterBalance || box.rows.every(listedBefore))) cancelledBox ||= { title: box.title, rows: box.rows.length }; box = null; };
  for (const l of allLines) {
    const t = rowOf.get(l.page + ':' + l.y);
    if (!t) {
      const plain = /[a-z]{3}/i.test(l.text) && l.text.length < 70 && !l.cells.some(c => amt(c.text)) && !parseDate(l.cells[0]?.text || '', order);
      if (plain && !txns.some(x => x.page === l.page && (x.description || '').includes(l.text.trim()))) { if (seenRow) { if (!box || box.rows.length) closeBox(); boxTitle = boxTitle && /\bdescription\b|\bdetails\b|^date\b|\bdate\b.*\bamount\b/i.test(l.text) ? boxTitle : l.text.trim(); } }
      continue;
    }
    seenRow = true;
    if (t.balance != null) { closeBox(); boxTitle = ''; afterBalance = true; continue; }
    // A dated table under a card, a person's card or a usual section title is part of the statement; one under "Holiday pot" may not be.
    const cardholder = /(#|\bcards?\s+(no\.?\s+|number\s+)?|\bending\s+(in\s+)?|x{2,}|\*{2,})\s*-?\d{4}\b/i.test(boxTitle); // "JOHN DOE #9902: Transactions"
    const usual = cardholder || !t.undated && usualTitle(boxTitle);
    if (boxTitle && !box) box = { title: boxTitle, rows: [], usual, afterBalance, section: t.section, undated: t.undated };
    boxTitle = '';
    if (box) { if (box.undated && !t.undated) box = null; else box.rows.push(t); }
  }
  closeBox();
  // A table without a balance column that adds up to nothing, beside one whose running balances don't need it: a savings pot, or card holds.
  if (!cancelledBox && txns.filter(t => t.balance != null).length >= 2) {
    const beside = new Map();
    for (const t of txns) if (!t.hasBalanceCol && t.balance == null) { const k = t.sectionTitle || ''; beside.set(k, [...(beside.get(k) || []), t]); }
    for (const [title, rows] of beside) if (rows.length >= 2 && Math.abs(rows.reduce((a, t) => a + t.amount, 0)) < 0.005) { cancelledBox = { title: title || 'another table', rows: rows.length }; break; }
  }
  // A page number, or a header and footer that other pages carry too, doesn't make a scanned page readable.
  const pageText = pages.map(p => p.items.map(x => x.str.trim()).filter(x => /[^\s.|\/-]/.test(x) && !/^(page )?\d+( ?(of|\/) ?\d+)?$/i.test(x)));
  const emptyPages = pageText.map((own, i) => (own.some(x => /\d[.,]\d{2}\b/.test(x) || !pageText.some((other, k) => k !== i && other.includes(x))) ? 0 : i + 1)).filter(Boolean);
  // The same statement twice in one file.
  const half = out.length / 2, same = (a, b) => a.date === b.date && a.amount === b.amount && a.description === b.description;
  const doubled = out.length >= 4 && out.length % 2 === 0 && out.slice(0, half).every((t, i) => same(t, out[half + i]));
  // The only closing figure is one page's carried-forward balance: it proves nothing about the pages after it.
  const rowAt = new Set(txns.map(t => t.page + ':' + t.y));
  const withClosing = closing == null ? [] : allLines.filter(l => !rowAt.has(l.page + ':' + l.y) && l.cells.some(c => { const a = amt(c.text); return a && Math.abs(Math.abs(a.value) - Math.abs(closing)) < 0.005; }));
  const carriedOnly = withClosing.length > 0 && withClosing.every(l => /carried\s+forward|c\/f/i.test(l.text)) && emptyPages.some(p => p > withClosing[withClosing.length - 1].page);
  // Same at the start: an opening balance that is only a page's brought-forward figure, after a page with no text.
  const withOpening = opening == null ? [] : allLines.filter(l => !rowAt.has(l.page + ':' + l.y) && l.cells.some(c => { const a = amt(c.text); return a && Math.abs(Math.abs(a.value) - Math.abs(opening)) < 0.005; }));
  const broughtOnly = withOpening.length > 0 && withOpening.every(l => /(brought|carried)\s+forward|[bc]\/f/i.test(l.text)) && emptyPages.some(p => p < withOpening[0].page);
  // "Transfer to Checking from Savings": the words point both ways, and an equal transfer hides a mix-up from the totals.
  const bothWays = t => /\btransfer\b/i.test(t.description || '') && /\bto\b/i.test(t.description) && /\bfrom\b/i.test(t.description);
  if (!hasBalance && txns.some(t => bothWays(t) && txns.some(x => x !== t && bothWays(x) && Math.abs(x.amount + t.amount) < 0.005))) signRisk = true;
  // A page that is a picture may hold another month. With several statements in one file, nothing proves that it doesn't.
  const starts = new Set(allLines.filter(l => !rowAt.has(l.page + ':' + l.y) && /^(opening|beginning|previous|starting)\s+balance/i.test(l.text)).map(l => l.cells.map(c => amt(c.text)).filter(Boolean).map(a => a.value)[0]).filter(v => v != null));
  const mergedWithGap = starts.size > 1 && emptyPages.length > 0;
  // Everything cancels out, so the total agrees with either sign. If amounts printed in brackets came out as money in, ask.
  if (!looksLikeCard && !txns.some(t => t.balance != null) && txns.length > 1 && Math.abs(txns.reduce((x, t) => x + t.amount, 0)) < 0.005 && txns.some(t => t.amountRaw && t.amountRaw.paren && t.amount > 0)) signRisk = true;
  // "Total fees for ... refunded  3.00 CR": totals aren't refunded, so this is a refund that was taken for a total, and its fee probably was too.
  const totalRefund = allLines.find(l => /^total\b.*\b(refunded|reversed|waived)\b/i.test(l.text) && l.cells.some(c => Math.abs(amt(c.text)?.value || 0) >= 0.005) && !out.some(t => /^total\b.*\b(refunded|reversed|waived)\b/i.test(t.description)))?.text.slice(0, 80) || null;
  // Transactions listed card by card ("SAM AVERY Card ending in 8820"): the table is one list, so say which cards it holds.
  const at = l => l.page * 1e5 - l.y, ys = txns.map(at), cards = new Set();
  if (looksLikeCard && ys.length) for (const l of allLines) {
    const m = !l.cells.some(c => amt(c.text)) && at(l) < Math.max(...ys) && l.text.match(/(?:\bending\s+(?:in\s+)?|#\s?|[x*]{2,}\s?-?)(\d{4})\b/i);
    if (m && !parseDate(l.cells[0].text, order)) cards.add(m[1]);
  }
  // Checks printed two or three across ("1201 11/03 250.00  1202 11/04 90.00") aren't read.
  // Whatever the reason: a line with a date, words and an amount that isn't in any row may be a transaction, wherever on the page it is.
  const have = new Set(txns.flatMap(t => [t.amount, t.balance].filter(v => v != null).map(v => Math.abs(v).toFixed(2))));
  let upcoming = false;
  const lostDated = allLines.filter(l => {
    const dated = l.cells[0] && (parseDate(l.cells[0].text, order) || splitLeadingDate(l.cells[0].text, order));
    if (!dated) { if (!l.cells.some(c => amt(c.text))) upcoming = /pending|upcoming|scheduled|not yet|future|authori[sz]ed|install?ments?\b.*\b(plan|summary|balance)|plan balance|promotional\s+(balance|purchase)|\bdue to\b/i.test(l.text) || (upcoming && l.cells.length > 1); return false; }
    if (upcoming || pendingLines.has(l) || l.cells.length < 2 || !/[a-z]{3}/i.test(l.text.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/ig, ''))) return false;
    if (/balance|\bb\/f\b|\bc\/f\b|brought|carried|\bdue\b|minimum|limit|total|statement|\biban\b|%|\bperiod\b/i.test(l.text)) return false;
    const vals = l.cells.slice(1).map(c => /[.,]\d{2}\b/.test(c.text) ? amt(c.text) : null).filter(Boolean).map(a => Math.abs(a.value).toFixed(2));
    // The same amount in the table excuses the line only if that row is near in date and shares a word: a returned payment may equal a purchase.
    const day = d => d && d.m ? d.m * 31 + d.d : null, words = x => (x || '').toLowerCase().replace(/\bcheque/g, 'check').match(/[a-z]{3,}/g) || [], here = new Set(words(l.text)), near = v => txns.some(t => (!words(t.description).length || words(t.description).some(w => here.has(w))) && [t.amount, t.balance].some(x => x != null && Math.abs(x).toFixed(2) === v) && (!t.date || day(dated.date || dated) == null || day(t.date) == null || Math.abs(day(t.date) - day(dated.date || dated)) <= 5));
    return vals.length > 0 && !vals.some(v => +v === 0 || (have.has(v) && near(v)));
  }).map(l => l.text);
  // Only the balances say which way the amounts go, and they may be overdrawn without a mark we know ("OD 1,240.00"): the rows' words must not
  // contradict them. Spending can't be money in, and a printed DR can't either.
  const unmarked = txns.length > 0 && txns.every(t => t.amountRaw && !t.amountRaw.mark && t.amountRaw.value >= 0 && !t.sectionSign && t.debit == null && t.credit == null);
  const SPENDS = /\bcard (purchase|payment to)|\bdirect debit\b|\b(ach|pos) debit\b|\bpurchase\b|\bwithdrawal\b|\b(zelle|transfer|payment|refund) to\b|\bloan payment\b|\b(wages|salary|payroll) (batch|run|nov|dec|staff)|\bfuel\b|\bfee\b/i, MONEY_BACK = /refund(?! to)|revers|return|credit|waive|unpaid|adjust|correct|void|\bfrom\b|received|cancel|declin|rebate|cash\s?back|reward|reimburse|member/i;
  const wrongWay = looksLikeCard || liabilityHint ? [] : txns.filter(t => t.amount > 0 && ((unmarked && SPENDS.test(t.description || '') && !MONEY_BACK.test(t.description || '')) || (t.amountRaw?.mark === 'DR' && flipped)));
  // "WAGES BATCH 44 OD": the overdrawn mark printed before the balance ended up in the description.
  const ownColumns = txns.some(t => t.debit != null || t.credit != null);
  const looseMark = !ownColumns && !looksLikeCard && !liabilityHint && txns.filter(t => t.amount > 0 && t.balance != null && /\s(OD|O\/D|DR|DB|-)$/.test(t.description || '')).length;
  // Every amount printed with a minus, and all turned into money in because the balances grow.
  const allMinus = !looksLikeCard && !liabilityHint && txns.length > 0 && txns.every(t => t.amount > 0 && t.amountRaw && !t.amountRaw.mark && t.amountRaw.value < 0);
  // A box under the table ("Your account fees this month": fee 17.95, rebate -17.95) explains fees that never reached the account.
  // Only when every row's printed balance follows from the one before and the last one is the closing balance: posted fees would be in the table.
  const chained = closing != null && !isDescending(txns) && txns.length > 1 && txns.every((t, i) => t.balance != null && (!i || Math.abs(txns[i - 1].balance + t.amount - t.balance) < 0.005)) && Math.abs(txns[txns.length - 1].balance - closing) < 0.005;
  if (chained) {
    const last = txns[txns.length - 1]; let inBox = false; const boxed = new Set();
    for (const l of allLines) {
      if (l.page < last.page || (l.page === last.page && l.y >= last.y)) continue;
      const money = l.cells.some(c => amt(c.text));
      if (!money) inBox = l.text.length < 70 && /\b(account|monthly|service|maintenance|plan)\b.*\bfees?\b/i.test(l.text);
      else if (inBox && !parseDate(l.cells[0].text, order) && !splitLeadingDate(l.cells[0].text, order) && /\b(fee|plan|rebate|waive[dr]?|discount)\b/i.test(l.text)) boxed.add(l.text);
      else inBox = false;
    }
    for (let i = unread.length - 1; i >= 0; i--) if (boxed.has(unread[i].text)) unread.splice(i, 1);
  }
  const checksGrid = allLines.filter(l => l.cells.filter(c => amt(c.text)).length >= 2 && (l.text.match(/(^|\s)(\d{3,6}\*?\s+\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?|\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\s+\d{3,6}\*?)(?=\s+\$?[\d,]*\.\d{2})/g) || []).length >= 2);
  // A page titled as a credit card where every payment is money in, and no payment or refund is money out: the signs are already the holder's.
  const cardTitle = allLines.slice(0, 6).some(l => l.text.length < 70 && /\bcredit card\b|\bmaster\s?card\b|\bvisa\b/i.test(l.text) && !/\bdebit\b|\bloan\b|line of credit/i.test(l.text));
  const isPay = t => PAY_RE.test(t.description || '') && !NOT_PAY_RE.test(t.description || '');
  const cardProven = cardTitle && !looksLikeCard && txns.some(t => isPay(t) && t.amount > 0) && txns.some(t => t.amount < 0) && !txns.some(t => t.amount < 0 && (isPay(t) || /refund|\breturn(ed)?\b|revers|\bcredit\b/i.test(t.description || '')));
  // A "Status" column: payments that failed or were declined are listed but never moved any money.
  const failedRows = allLines.some(l => l.cells.length > 2 && l.cells.some(c => /^status$/i.test(c.text.trim()))) ? txns.filter(t => /\b(failed|declined|rejected|cancelled|canceled)$/i.test((t.description || '').trim())).length : 0;
  return { kind: 'statement', failedRows, cardProven, cardCredit: cardCredit && !looksLikeCard, twoAmounts: tabled.some(x => x.row.twoAmounts), inOutShort: inOutShort && !looksLikeCard && !liabilityHint, wrongWay: wrongWay.length ? wrongWay[0].description : looseMark || allMinus ? 'OD' : '', lostDated, cards: [...cards], checksGrid: checksGrid.map(l => l.text), doubled, totalRefund, sumReversed, reversedMix: reversedMix || (sumReversed && !looksLikeCard), currencies, cardsAdded, openings: [...opens], cancelledBox, mergedWithGap, broughtOnly, debtShape: debtShape || paidIn, emptyPages, carriedOnly, closeConflict, payRisk, signRisk, dropped, mixedThousands, repeatRisk, txns: out, opening, closing, flipped, decimalComma, dateOrder: order, exportOrder: exportOrder(allLines, order, txns.some(t => t.dateNumeric) && !orderAmbiguous), dateOrderGuessed: orderAmbiguous, numericDates: txns.some(t => t.dateNumeric), badDates, outOfPeriod, looksLikeCard, bankLike, cardConfidence: cardStrong ? 'strong' : cardWeak ? 'weak' : null, period, pendingSkipped, summarySkipped, inOut, inOutCheck,
    year: yearInfo, newestFirst, balanceSign, liabilityHint, lenderVotes: votes.lender > votes.holder, balancesSubstituted, loan: (loanTitle || loanWords) && !allLines.some(l => l.text.length < 90 && /\bvisa\b|master\s?card|american express|\bcredit card\b|\bcard (statement|account|number|ending)\b|^\+?\s*purchases\b|\bcash advances?\b/i.test(l.text)), multiAccount, unread, check: checkBalances(out, opening, closing, newestFirst, balanceSign), lines: allLines };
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
// The amount printed after a balance label, looking only up to the next balance label, with date
// tokens removed first ("Opening balance 11/01 1,000.00" reads 1,000.00; "$45.20" is not a date).
function amountAfter(text, re, amt, decimalComma, which = 'first') {
  const g = new RegExp(re.source, 'gi');
  const hits = [...text.matchAll(g)];
  if (!hits.length) return null;
  const m = which === 'last' ? hits[hits.length - 1] : hits[0];
  let after = bareCurrency(text.slice(m.index + m[0].length));
  const stop = after.search(new RegExp(OPEN_RE.source + '|' + CLOSE_RE.source, 'i'));
  if (stop > 0) after = after.slice(0, stop);
  after = after.replace(new RegExp('\\b' + MON_RE + '\\s+\\d{1,2}(st|nd|rd|th)?,?(\\s+\\d{4})?', 'gi'), ' ')
    .replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g, ' ')
    .replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/g, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  const tokRe = decimalComma
    ? /[-+(\u2212\u2013]?[$£€]?[-\u2212\u2013]?(?:\d{1,3}(?:\.\d{3})+|\d+)?,\d{2}\)?-?(?:\s{0,3}(?:CR|DR|OD|O\/D|D|overdrawn)\b)?/i
    : /[-+(\u2212\u2013]?[$£€₹]?[-\u2212\u2013]?(?:\d{1,2}(?:,\d{2})+,\d{3}|\d{1,3}(?:,\d{3})+|\d+)?\.\d{2}\)?-?(?:\s{0,3}(?:CR|DR|OD|O\/D|D|overdrawn)\b)?/i;
  const tok = after.match(tokRe);
  if (!tok) return null;
  const a = amt(tok[0]);
  if (!a) return null;
  return a.mark === 'DR' ? -Math.abs(a.value) : a.value;
}

// Does a balance line print this amount as money owed, in a way parseAmount doesn't join to the number?
function owedInWords(lines, value) {
  if (!(value > 0)) return false;
  const n = value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',?').replace('.', '\\.');
  const re = new RegExp('(?:[-\u2212\u2013]\\s*(?:[A-Z]{3}\\s*)?[$\u00a3\u20ac]?\\s*|\\b(?:O/D|OD|DR|DB)\\s*[$\u00a3\u20ac]?\\s*)' + n + '(?!\\d)|(?<![\\d,])' + n + '\\s*(?:[-\u2212\u2013](?!\\s*\\S)|\\(?(?:O/D|OD|DR|DB|overdrawn|in debit)\\b)', 'i');
  return lines.some(l => /balance|overdrawn/i.test(l.text) && (re.test(l.text) || (/overdrawn/i.test(l.text) && new RegExp('(?<![\\d,])' + n + '(?!\\d)').test(l.text))));
}

function buildColumns(cells) {
  const cols = cells.map(c => ({ role: c.role, text: c.text, before: c.before, x0: c.x0, x1: c.x1, cx: (c.x0 + c.x1) / 2 }));
  cols.sort((a, b) => a.x0 - b.x0);
  return { cols, date: cols.find(c => c.role === 'date'), date2: cols.find(c => c.role === 'date2'), desc: cols.find(c => c.role === 'description'),
    numeric: cols.filter(c => ['debit', 'credit', 'amount', 'balance'].includes(c.role)) };
}

// Assign amount tokens to numeric columns keeping left-to-right order, minimising total distance.
function assignNumbers(tokens, columns, allCols) {
  const k = tokens.length, m = columns.length;
  if (!k || k > m) return null;
  // Spans: each numeric column owns [its left edge, the next column's left edge). A token belongs to the
  // span containing its right edge. This handles left-aligned headers over right-aligned numbers.
  if (allCols) {
    const sorted = [...allCols].sort((a, b) => a.x0 - b.x0);
    const span = c => { const i = sorted.indexOf(c); return [c.x0 - 12, i + 1 < sorted.length ? sorted[i + 1].x0 - 2 : Infinity]; };
    const picks = tokens.map(t => columns.find(c => { const [lo, hi] = span(c); return t.x1 >= lo && t.x1 <= hi; }));
    const ok = picks.every(Boolean) && new Set(picks).size === picks.length && picks.every((c, i) => i === 0 || c.x0 > picks[i - 1].x0);
    const leftAligned = columns.some(c => tokens.some(t => t.x1 > c.x1 + 6));
    if (ok && leftAligned) return picks;
  }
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
  const dateRight = header.date && header.desc && header.date.x0 > header.desc.x0; // e.g. CHECK NO. | DESCRIPTION | DATE PAID | AMOUNT
  const near = (c, col) => col && c.x0 < col.x1 + 30 && c.x1 > col.x0 - 20;
  const numCol = header.cols.find(c => c.role === 'num');
  // Particulars, Code and Reference side by side (New Zealand): the reference is part of what the row says, so it stays in the description too.
  const nzColumns = numCol && /^ref(erence)?$/i.test(normHeader(numCol.text)) && header.cols.some(c => /^(code|particulars)$/i.test(normHeader(c.text)));
  let date = null, dateNumeric = false, drcrMark = null, badDate = false; const desc = []; const numTokens = []; const refs = []; const parts = [];
  const cells = splitTightCells(l.cells, numericLeft, amt);
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const clean = c.text.replace(/[*#]+$/, '');
    const closerToDate2 = header.date2 && header.date && Math.abs((c.x0 + c.x1) / 2 - header.date2.cx) < Math.abs((c.x0 + c.x1) / 2 - header.date.cx);
    const atDescCol = header.desc && header.date && header.date.x1 < header.desc.x0 && Math.abs(c.x0 - header.desc.x0) < 6; // a wrapped description line that is just a date
    if (!date && !closerToDate2 && !atDescCol && (header.date ? near(c, header.date) && (dateRight || c.x0 < descLeft + 2) : i === 0)) {
      const whole = parseDate(clean, order);
      const d = whole ? { date: whole, rest: '' } : splitLeadingDate(c.text, order);
      if (d) { date = d.date; dateNumeric = /^\d{1,2}[/.-]\d{1,2}/.test(c.text); if (d.rest) desc.push(d.rest.replace(/^[*#]\s*/, '')); continue; }
    }
    if (header.date2 && (near(c, header.date2) || closerToDate2) && parseDate(clean, order) && !amt(c.text)) continue;
    const dc = header.cols.find(k => k.role === 'drcr');
    if (dc && !header.typeWords && near(c, dc) && /^(dr|cr|d|c|debit|credit)\.?$/i.test(c.text)) { drcrMark = /^(cr|c|credit)/i.test(c.text) ? 'CR' : 'DR'; continue; }
    if (!date && header.date && near(c, header.date) && /^\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?$/.test(clean) && !parseDate(clean, order)
      && !(amt(c.text) && cells.slice(i + 1).some(k => near(k, header.date) && parseDate(k.text, order)))) { badDate = true; continue; } // "60.00" just before "NOV 16" is an amount
    const a = amt(c.text), descLast = !!header.desc && header.numeric.length > 0 && header.numeric.every(k => k.x1 < header.desc.x0); // "Remarks" printed after the balance
    if (a && c.x1 > numericLeft - 40 && (c.x0 > descLeft - 2 || dateRight || descLast)) { numTokens.push({ ...c, a }); continue; }
    if (numCol && near(c, numCol) && !(header.desc && Math.min(c.x1, header.desc.x1 + 200) - Math.max(c.x0, header.desc.x0) > (c.x1 - c.x0) * 0.6 && Math.abs(c.x0 - header.desc.x0) < Math.abs(c.x0 - numCol.x0))) { refs.push(c.text); parts.push({ x: c.x0, t: c.text }); if (nzColumns) desc.push(c.text); continue; }
    desc.push(c.text); parts.push({ x: c.x0, t: c.text });
  }
  let text = desc.join(' ').replace(/\s+/g, ' ').trim();
  const ref = refs.join(' ').trim();
  const words = text.replace(/\b(cr|dr)\b/gi, '');
  if (ref && (!/[a-z]/i.test(words) || /^(check|cheque|chq)$/i.test(words.trim())) && /^\d+\s*[*#^]?$/.test(ref) && numCol) {
    // "Chq./Ref.No." holds payment references too, and "S No." only counts the rows: neither says that this is a check.
    const h = normHeader(numCol.text || '');
    text = /^(s\.?|sr\.?|sl\.?)\s*no\b/i.test(h) ? '' : (/\bref/i.test(h) && !/[a-z]/i.test(words) ? '' : 'Check ') + ref.replace(/[\s*#^]+$/, '');
  }
  else if (!/[a-z0-9]/i.test(text) && ref) text = ref;
  else if (ref && /[a-z]{2,}/i.test(ref) && numCol && /^(your\s+)?ref(erence)?$/i.test(normHeader(numCol.text || ''))) text = parts.sort((p, q) => p.x - q.x).map(p => p.t).join(' ').replace(/\s+/g, ' ').trim(); // a plain "Reference" column holds words: keep column order
  const wordless = !/[a-z]/i.test(words) && !(!date && !words.trim() && /\binterest\s+charge|\b(late|annual|membership|transaction|cash\s+advance|returned\s+payment)\s+fee\b/i.test(ref)); // a card's undated interest or fee line that starts under the reference column
  let nums = {}, anyNum = numTokens.length > 0, twoAmounts = false;
  if (numTokens.length) {
    const cols = assignNumbers(numTokens, header.numeric, header.cols);
    if (cols) {
      // Two amount columns ("Foreign Amount" and "Amount", in either order): the plain one counts, and the other stays readable in the description.
      const spare = [], last = {};
      cols.forEach((col, n) => {
        const now = { t: numTokens[n], col }, was = last[col.role];
        if (nums[col.role]) {
          const extra = x => SIDE_AMOUNT.test(`${x.col.before || ''} ${x.col.text || ''}`) || /\d\s*[A-Z]{3}$|^[A-Z]{3}\s*\d/.test(x.t.text);
          if (extra(now) && !extra(was)) { spare.push({ x: now.t.x0, t: now.t.text }); return; } // the extra column stands on the right
          if (extra(was)) spare.push({ x: was.t.x0, t: was.t.text });
          else if (col !== was.col && Math.abs(Math.abs(numTokens[n].a.value) - Math.abs(nums[col.role].value)) >= 0.005) twoAmounts = true; // nothing says which one is the amount
        }
        nums[col.role] = numTokens[n].a; last[col.role] = now;
      });
      if (spare.length && text === parts.map(p => p.t).join(' ').replace(/\s+/g, ' ').trim()) text = parts.concat(spare).sort((p, q) => p.x - q.x).map(p => p.t).join(' ').replace(/\s+/g, ' ').trim();
      else for (const p of spare) text = (text + ' ' + p.t).trim();
    }
    else return { kind: 'other', date, text: (text + ' ' + numTokens.map(t => t.text).join(' ')).trim(), anyNum: true };
    if (drcrMark && nums.amount && !nums.amount.mark) nums.amount = { ...nums.amount, mark: drcrMark };
    // Only one of the two directions has a column ("Withdrawal (Dr)/" over "Deposit (Cr)"): a figure marked with the other one shows that it holds both, so the mark decides.
    const lone = nums.debit && !nums.credit ? 'debit' : nums.credit && !nums.debit ? 'credit' : null;
    if (lone && !nums.amount && nums[lone].mark === (lone === 'debit' ? 'CR' : 'DR') && !header.cols.some(k => k.role === (lone === 'debit' ? 'credit' : 'debit'))) { nums.amount = nums[lone]; delete nums[lone]; }
  }
  const move = nums.debit || nums.credit || nums.amount;
  const openRow = new RegExp('^(statement\\s+)?(' + OPEN_RE.source + ')', 'i').test(text) || /^balance\s+(brought|b\/f|forward)/i.test(text) || /^(b\/f|b\/fwd|bal(ance)?\s+b\/f)$/i.test(text.trim());
  const col = nums.credit && !nums.debit ? 'credit' : nums.debit && !nums.credit ? 'debit' : null;
  if (openRow && !move) return { kind: 'skip', date, text, move, balance: nums.balance ? signedBal(nums.balance) : null };
  if (openRow && move && !nums.balance && new RegExp('^(' + OPEN_RE.source + ')\\s*(forward)?$', 'i').test(text)) return { kind: 'skip', date, text, move, balance: signedBal(move), col };
  if (move && (date || text)) {
    return { kind: 'txn', date, dateNumeric, badDate, wordless, text, description: text, ref, move, debit: nums.debit, credit: nums.credit, amountRaw: nums.amount, twoAmounts,
      balance: nums.balance ? signedBal(nums.balance) : null };
  }
  if (!date && !anyNum && text && l.cells[0].x0 >= descLeft - 6 && l.cells[l.cells.length - 1].x1 <= numericLeft + 4) return { kind: 'cont', text };
  return { kind: 'other', date, dateNumeric, text, anyNum, move, badDate };
}

// In tightly set tables, neighbouring amounts can merge into one text run ("900.00 1,415.44").
// Split trailing amount words off any cell that reaches into the amount columns.
function splitTightCells(cells, numericLeft, amt) {
  const out = [];
  for (const c of cells) {
    const words = c.text.split(' ');
    if (words.length < 2 || c.x1 < numericLeft - 10 || amt(c.text)) { out.push(c); continue; }
    let k = words.length;
    while (k > 0 && amt(words[k - 1])) k--;
    // keep "12.00 CR" style marks together
    if (k === words.length || (k > 0 && /^[-+($£€₹=]+$/.test(words.slice(0, k).join('')))) { out.push(c); continue; }
    const per = (c.x1 - c.x0) / Math.max(1, c.text.length);
    let pos = 0;
    if (k > 0) { const head = words.slice(0, k).join(' '); out.push({ ...c, text: head, x1: c.x0 + head.length * per }); pos = head.length + 1; }
    for (const w of words.slice(k)) { out.push({ ...c, text: w, x0: c.x0 + pos * per, x1: c.x0 + (pos + w.length) * per }); pos += w.length + 1; }
  }
  return out;
}

// Which way do the row descriptions say the signs go? "Purchase" or "withdrawal" should be money out (negative) and "payroll" or
// "payment received" money in (positive), on bank accounts, cards and loans alike. holder = rows that agree with that, lender = rows
// signed the other way round. Rows whose words don't settle it ("payment", "interest", a merchant name) don't count.
const OUT_ROW = /\b(miete|loyer|purchases?|pos|debit card|card payment to|withdrawals?|atm|cash machine|direct debit(?! (received|payment|collected|from))|standing order(?! from)|transfer (to|out)|e-?transfer sent|faster payment to|bill pay(ment)? to|(monthly|service|account|maintenance|late|annual|overdraft|transaction|admin(istration)?|arrangement) (payment )?(fee|charge)s?|finance charge|interest charged?|drawdown|draw|advance|rental|hire charge)\b/i;
const IN_ROW = /\b(gehalt|lohn|salaire|n[oó]mina|payroll|salary|wages|deposits?|refund(ed)?|dividends?|transfer (from|in)|(payment|standing order) from|wire in|e-?transfer received|payments? received|receipts?|(faster|bacs) payment (from|received)|interest (paid|earned|credit(ed)?)|cash ?back|direct credit|bank credit)\b|thank\s*you/i;
// Does the row name anyone? "Payment by Direct Debit", "Instalment 14 of 60" and "Standing order ref 0042" don't: that is how a lender lists the
// borrower's payments, so such a row says nothing about which way the signs go.
const PAY_WORDS = /\b(payments?|repayments?|over-?payments?|pymt|pmt|paid|by|direct|debit|dd|card|standing|order|so|monthly|weekly|fortnightly|quarterly|annual|regular|scheduled|contractual|normal|extra|additional|lump|sum|online|web|app|mobile|phone|telephone|internet|branch|auto|automatic|autopay|bank|transfer|faster|bacs|chaps|ach|eft|giro|bpay|emi|instal?lments?|number|no|nr|of|for|the|your|a|an|thank|you|received|collected|collection|due|loan|mortgage|finance|agreement|contract|account|current|cheque|check|cash|principal|capital|made|made|via|from|on|in|at|with|ref|reference|first|final|last|jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?)\b/gi;
const PAY_NOUN = /\b(payments?|repayments?|over-?payments?|pymt|pmt|direct debit|dd|standing order|debit card|instal?lments?|bank transfer|faster payment|autopay|emi)\b/i;
export const namesNobody = d => PAY_NOUN.test(d) && !/[a-z]{2}/i.test(d.replace(PAY_WORDS, ' ').replace(/\b\w*\d\w*\b/g, ' '));
const UNDO_ROW = /revers|refund|return|waive|adjust|\badj\b|correct|cancel|credit back|rebate/i;
function signVotes(txns, opening) {
  let holder = 0, lender = 0;
  for (const t of txns) {
    const d = t.description || '', out = OUT_ROW.test(d) && !UNDO_ROW.test(d), into = IN_ROW.test(d) && !/revers|adjust|correct|cancel|returned/i.test(d);
    if (opening > 0 && round2(t.amount + opening) === 0 && /pay(ment)?\b|pymt|pmt|direct debit|thank|received|collected/i.test(d)) { lender += 2; continue; } // exactly the opening balance paid off: that balance was money owed
    if (!t.amount || out === into) continue;
    if (out && namesNobody(d)) continue; // "Direct Debit" with no name is how a lender lists the borrower's payment
    if ((t.amount < 0) === out) holder++; else lender++;
  }
  // Money out to several differently named places: on a lender's statement the money that lowers the debt is payments, not shops.
  const names = sign => new Set(txns.filter(t => Math.sign(t.amount) === sign).map(t => (t.description || '').toLowerCase().replace(/[\d#*]+/g, '').trim()).filter(d => d && !/pay(ment|ments|pal)?\b|pymt|\bpmt\b|direct debit|standing order|instal?lment|thank|received|credit|refund|return|revers|interest|transfer|deposit|fee\b|charge/i.test(d)));
  const shops = names(-1).size; if (shops >= 3 && shops > names(1).size * 2) holder += 1;
  return { holder, lender };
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

export function checkBalances(txns, opening, closing, newestFirst = false, sign = 1) {
  const hasBalance = txns.some(t => t.balance != null);
  const mismatches = [];
  let checked = 0;
  if (hasBalance) walkBalances(txns, opening, sign, newestFirst, (i, ok) => { checked++; if (!ok) mismatches.push(i); });
  mismatches.sort((a, b) => a - b);
  const sum = round2(txns.reduce((s, t) => s + t.amount, 0));
  const totalCheck = opening != null && closing != null ? Math.abs(opening + sign * sum - closing) < 0.005 : null;
  return { hasBalance, checked, mismatches, sum, totalCheck, opening, closing };
}

// ---------------------------------------------------------------- years
// Full dates (with a year) in the text, never bare 4-digit numbers such as ZIP+4 codes or street numbers.
function fullDatesIn(text, order, once = false) {
  const out = [];
  const push = (y, m, d) => { if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1990 && y <= 2099) out.push({ y, m, d }); };
  for (const x of text.matchAll(new RegExp('\\b' + MON_RE + '\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b', 'gi'))) push(+x[3], MONTHS[x[1].toLowerCase().replace('.', '')], +x[2]);
  for (const x of text.matchAll(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?[ -]' + MON_RE + ',?[ -](\\d{4})\\b', 'gi'))) push(+x[3], MONTHS[x[2].toLowerCase().replace('.', '')], +x[1]);
  for (const x of text.replace(/(\d)-(?=\d{1,2}\/\d{1,2}\/\d{2,4})/g, '$1 - ').matchAll(/(?<![\d.,])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d])/g)) {
    let a = +x[1], b = +x[2]; if (order === 'DMY') [a, b] = [b, a];
    push(x[3].length === 2 ? 2000 + +x[3] : +x[3], a, b);
  }
  for (const x of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) push(+x[1], +x[2], +x[3]);
  for (const x of text.matchAll(new RegExp('\\b' + MON_RE + '\\s+(\\d{1,2})\\/(\\d{2})(?![\\d/])', 'gi'))) push(2000 + +x[3], MONTHS[x[1].toLowerCase().replace('.', '')], +x[2]); // Canadian "NOV 01/26"
  for (const x of text.matchAll(new RegExp('\\b' + MON_RE + '\\s+(\\d{4})\\b', 'gi'))) {
    if (once && /\b\d{1,2}(st|nd|rd|th)?[ -]$/i.test(text.slice(0, x.index))) continue; // the "Apr 2026" inside "01 Apr 2026" is the same date
    const mo = MONTHS[x[1].toLowerCase().replace('.', '')];
    push(+x[2], mo, new Date(Date.UTC(+x[2], mo, 0)).getUTCDate()); // "September 2026" -> last day of month
  }
  return out;
}
const dnum = d => Date.UTC(d.y, d.m - 1, d.d) / 864e5;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SIDE_AMOUNT = /foreign|original|local|\b(vat|gst|hst|tax|rewards?|points|cash\s?back|usd|eur|gbp|cad|aud)\b/i; // a second amount column that isn't what the account paid
const monthNo = m => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m.slice(0, 3).toLowerCase()); // to compare two month names
function findPeriod(lines, order) {
  const EXCL = { test: x => /(maturity|matures|due|expir|since|birth|opened|renew|next statement|minimum payment|year-to-date|ytd|promo|intro|offer|\brate\b)/i.test(x) || /\bAPR\b/.test(x) };
  const RANGE = /(period|cycle|from|through|thru|until|\btill\b|\bto\b|–|—|-|statement)/i;
  const SINGLE = /(statement|closing|ending|as of|period|date|cycle)/i;
  // A row that starts with a booking date and a value date and ends in an amount is a transaction, not the period.
  const isRow = l => l.cells.length > 3 && [0, 1].every(i => /^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}$/.test(l.cells[i].text.trim())) && /\d[.,]\d{2}\s*[-+)]?(\s*(cr|dr))?$/i.test(l.text);
  let cand = lines.slice(0, 80).filter(l => !isRow(l)).map(l => ({ text: l.cells.filter(c => !EXCL.test(c.text)).map(c => c.text).join('  ').replace(new RegExp('\\b' + MON_RE + '\\s+(\\d{1,2})(\\s*[-\u2013]\\s*|\\s+(to|through|thru)\\s+)' + MON_RE + '\\s+(\\d{1,2}),?\\s+(\\d{4})', 'gi'), (m, m1, d1, sep, w, m2, d2, y) => `${m1} ${d1}, ${monthNo(m1) > monthNo(m2) ? y - 1 : y}${sep}${m2} ${d2}, ${y}`).replace(/(\d)-(?=\d{1,2}\/\d{1,2}\/\d{2,4})/g, '$1 - ') })).filter(l => l.text && !EXCL.test(l.text));
  const PRIME = /(statement|period|billing|cycle|closing)/i;
  cand = [...cand.filter(l => PRIME.test(l.text)), ...cand.filter(l => !PRIME.test(l.text))];
  for (const l of cand) {
    if (!RANGE.test(l.text)) continue;
    const spans = [order, order === 'MDY' ? 'DMY' : 'MDY'].map(o => { const ds = fullDatesIn(l.text, o).sort((a, b) => dnum(a) - dnum(b)); return ds.length >= 2 ? { o, ds, days: dnum(ds[ds.length - 1]) - dnum(ds[0]) } : null; }).filter(Boolean);
    const short = spans.filter(x => x.days <= 62).sort((a, b) => (a.o === order ? -1 : 1));
    const pick = short[0] || spans.find(x => x.o === order && x.days <= 400);
    if (pick) return { start: pick.ds[0], end: pick.ds[pick.ds.length - 1], order: pick.o };
  }
  const startOnly = l => /\b(old|opening|previous|beginning|starting)\s+(statement\s+|account\s+)?balance\b/i.test(l.text);
  for (const l of cand) {
    if (!SINGLE.test(l.text) || startOnly(l) && cand.some(x => !startOnly(x) && SINGLE.test(x.text) && fullDatesIn(x.text, order).length)) continue; // the opening balance's date is the start, not the end
    const ds = fullDatesIn(l.text, order);
    if (ds.length) { const end = ds[ds.length - 1]; const st = new Date(Date.UTC(end.y, end.m - 1, end.d - 35)); return { start: { y: st.getUTCFullYear(), m: st.getUTCMonth() + 1, d: st.getUTCDate() }, end }; }
  }
  // A lone written-out date near the top ("November 30, 2026", Wells Fargo style) is the statement end date.
  const LONG = new RegExp('\\b' + MON_RE + '\\s+\\d{1,2},\\s+(19|20)\\d{2}\\b', 'i');
  for (const l of cand.slice(0, 12)) {
    if (!LONG.test(l.text)) continue;
    const ds = fullDatesIn(l.text, order);
    if (ds.length === 1) { const end = ds[0]; const st = new Date(Date.UTC(end.y, end.m - 1, end.d - 35)); return { start: { y: st.getUTCFullYear(), m: st.getUTCMonth() + 1, d: st.getUTCDate() }, end, order, lone: true }; }
  }
  return null;
}

function assignYears(txns, period, lines, forcedYear) {
  for (const t of txns) if (!t.date.y) t.yearInferred = true;
  const info = inferYears(txns, period, lines);
  if (forcedYear && txns.some(t => t.yearInferred)) {
    // The user's year is the year of the latest inferred date; every inferred date moves by the same amount.
    const delta = forcedYear - Math.max(...txns.filter(t => t.yearInferred).map(t => t.date.y));
    for (const t of txns) if (t.yearInferred) t.date = { ...t.date, y: t.date.y + delta };
    return { source: 'user', assumed: true, year: forcedYear };
  }
  return info;
}

function inferYears(txns, period, lines) {
  const missing = txns.some(t => !t.date.y);
  if (!missing) return txns.some(t => t.yearInferred) ? { source: 'period', assumed: true, year: period ? period.end.y : null } : { source: 'dates', assumed: false };
  if (period) {
    const lo = dnum(period.start), hi = dnum(period.end); // inside the period first, then whichever year is nearest to it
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
  // No statement period: the latest row takes the most common full-date year; earlier rows roll back at New Year.
  const counts = {};
  const EXCLY = /(since|opened|member|due|expir|birth|renew|matur)/i;
  for (const l of lines) for (const c of l.cells) if (!EXCLY.test(c.text)) for (const d of fullDatesIn(c.text, 'MDY')) counts[d.y] = (counts[d.y] || 0) + 1;
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  const base = best ? +best[0] : new Date().getFullYear();
  const desc = isDescending(txns);
  const order = [...txns.keys()]; if (!desc) order.reverse(); // walk from the latest row backwards
  let year = base, prevM = null;
  for (const i of order) {
    const t = txns[i];
    if (t.date.y) { year = t.date.y; prevM = t.date.m; continue; }
    if (prevM != null && t.date.m > prevM + 6) year--;
    else if (prevM != null && t.date.m < prevM - 6) year++;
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
// Left over from other columns: a wrapped value date ("02-Nov- "), the dash of an empty cheque column, currency signs from the amount column.
const tidy = d => (d || '').replace(/^\d{1,2}-[a-z]{3}-\s+(?=\S)/i, '').replace(/^[-\u2013]\s+(?=[a-z0-9])/i, '').replace(/(\s+[$£€₹])+$/, '');
const FORMULA = /^\s*[=+\-@\t\r\uff1d\uff0b\uff0d\uff20]/; // leading spaces don't stop a spreadsheet from reading a formula
function cell(v, text) {
  let s = v == null ? '' : String(v);
  if (text && FORMULA.test(s)) s = "'" + s;
  return /[",;\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function fmtDate(isoDate, f) {
  const [y, m, d] = isoDate.split('-');
  return f === 'MDY' ? `${m}/${d}/${y}` : f === 'DMY' ? `${d}/${m}/${y}` : isoDate;
}
// Rows dated from `from` to `to` (ISO dates, either may be empty). Rows without a date are kept: leaving one out unseen would be worse than one too many.
export function inRange(rows, from = '', to = '') {
  return rows.filter(t => !t.date || ((!from || t.date >= from) && (!to || t.date <= to)));
}

export function toCSV(txns, format = 'standard', dateFormat = 'ISO', account = '') {
  const rows = [], named = account.trim(), acc = v => named ? [v] : []; // spreadsheets only: an Account column, so files can share one sheet
  const money = v => v == null ? '' : v.toFixed(2);
  const hasBal = txns.some(t => t.balance != null), hasRef = txns.some(t => t.ref);
  const ref = t => hasRef ? [cell(t.ref || '', true)] : [];
  if (format === 'quickbooks') {
    rows.push(['Date', 'Description', 'Amount']);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat === 'DMY' ? 'DMY' : 'MDY'), cell(t.description, true), money(t.amount)]);
  } else if (format === 'xero') {
    rows.push(['*Date', '*Amount', 'Payee', 'Description', 'Reference']);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat === 'ISO' ? 'DMY' : dateFormat), money(t.amount), '', cell(t.description, true), cell(t.ref || '', true)]);
  } else if (format === 'split') {
    rows.push(['Date', 'Description', 'Debit', 'Credit', ...(hasBal ? ['Balance'] : []), ...(hasRef ? ['Reference'] : []), ...acc('Account')]);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat), cell(t.description, true), t.amount < 0 ? money(-t.amount) : '', t.amount > 0 ? money(t.amount) : '', ...(hasBal ? [money(t.balance)] : []), ...ref(t), ...acc(cell(named, true))]);
  } else {
    rows.push(['Date', 'Description', 'Amount', ...(hasBal ? ['Balance'] : []), ...(hasRef ? ['Reference'] : []), ...acc('Account')]);
    for (const t of txns) rows.push([fmtDate(t.date, dateFormat), cell(t.description, true), money(t.amount), ...(hasBal ? [money(t.balance)] : []), ...ref(t), ...acc(cell(named, true))]);
  }
  return rows.map(r => r.join(',')).join('\r\n') + '\r\n';
}
export function tableToCSV(rows) {
  const numeric = v => /^[-+]?\(?[$£€]?\d[\d,]*(\.\d+)?\)?$/.test(String(v).trim());
  return rows.map(r => r.map(v => cell(v, !numeric(v))).join(',')).join('\r\n') + '\r\n';
}
