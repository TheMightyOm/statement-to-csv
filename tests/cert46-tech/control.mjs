// Controls for the root causes: the silent loan probes again with only the deposit-account wording removed, the
// date-once refund with "CARD ENDING" reworded, and CSV/XSS inputs. Also writes out/hostile.pdf for the browser check.
import fs from 'fs';
import { OUT, runPdf, doc, tx, kv, pdf } from './lib.mjs';
import { toCSV, tableToCSV } from '../../src/parse.js';
const E = l => l.map(([d, v]) => ({ d: '2026-' + d, v }));
const src = n => fs.readFileSync(OUT + n + '.html', 'utf8');
const T = [
  ['us-savings-secured-loan-lender-signed', h => h.replace('Savings Secured Loan', 'Personal Loan'), [['11-10', 162.5], ['11-10', -21.17], ['11-25', 50]]],
  ['us-credit-union-loan-with-share-balance-line', h => h.replace(/<tr><td class="">Regular Shares.*?<\/tr>/, ''), [['11-05', 310], ['11-05', -44.02], ['11-19', 310]]],
  ['uk-offset-mortgage-lender-signed', h => h.replace(/<tr><td class="">Offset savings.*?<\/tr>/, ''), [['11-01', 850], ['11-15', 200], ['11-30', -512.33]]],
  ['nz-home-loan-repayment-account-named', h => h.replace('Everyday Account ', ''), [['11-06', 890], ['11-20', 890], ['11-30', -1204.55]]],
  ['us-auto-loan-savings-rate-discount-no-running', h => h.replace(/<tr><td class="">Relationship.*?<\/tr>/, ''), [['11-05', 275], ['11-05', -31.4], ['11-19', 275]]],
  ['uk-business-loan-new-lender-signed', h => h.replace(/<tr><td class="">Business Current.*?<\/tr>/, ''), [['11-03', -8000], ['11-17', 640], ['11-30', -52]]],
  ['uk-date-once-same-day-refund-card-ending', h => h.replaceAll('CARD ENDING 4821', 'CARD 4821'), [['11-02', -142], ['11-02', -59.99], ['11-02', 59.99], ['11-05', 1900], ['11-19', -41]]],
];
for (const [n, f, e] of T) { const h = f(src(n)); if (h === src(n)) throw new Error('unchanged ' + n); const r = await runPdf('ctl-' + n, h, E(e)); console.log(`control ${r.status} ${n}\n    ${r.detail.split('\n').slice(0, 2).join('\n')}`); }
const bad = ['=HYPERLINK("http://x","y")', '+1+cmd', '-2+3', '@SUM(A1)', '  =1+1', '\t=1', '\uFF1D1+1', 'a"b,c', '|cmd'];
const X = '&lt;img src=x onerror=window.__xss=1&gt;';
const R = [['11/03/2026', X, '-10.00', '90.00'], ['11/04/2026', '=HYPERLINK("http://evil.test","x")', '-5.00', '85.00'], ['11/05/2026', '@SUM(1+1)*cmd', '20.00', '105.00']];
await pdf('hostile', doc(`<h1>Checking Statement ${X}</h1><p class="m">11/01/2026 - 11/30/2026</p>${kv([['Beginning balance', '100.00'], ['Ending balance', '105.00']])}${tx(['Date', 'Description', '>Amount', '>Balance'], R)}`));
for (const f of ['standard', 'split', 'quickbooks', 'xero']) console.log(f + ': ' + toCSV(bad.map(d => ({ date: '2026-11-01', description: d, amount: -1, balance: null, ref: d })), f).split('\r\n').slice(1, -1).map(l => JSON.stringify(l)).join('  '));
console.log('table: ' + JSON.stringify(tableToCSV([bad])));
