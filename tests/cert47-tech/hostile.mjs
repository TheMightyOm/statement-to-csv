// Hostile text for the browser check (out/hostile47.pdf), and spreadsheet-formula inputs through both CSV writers.
import { doc, kv, tx, pdf } from './lib.mjs';
import { toCSV, tableToCSV } from '../../src/parse.js';
const X = '&lt;img src=x onerror=window.__xss47=1&gt;', S = '&lt;script&gt;window.__xss47=1&lt;/script&gt;';
await pdf('hostile47', doc(`<h1>Checking ${X}</h1><p class="m">11/01/2026 - 11/30/2026</p>${kv([['Beginning balance', '100.00'], ['Ending balance', '105.00']])}${tx(['Date', 'Description', '>Amount', '>Balance'], [['11/03/2026', X, '-10.00', '90.00'], ['11/04/2026', '=HYPERLINK("http://evil.test","x")', '-5.00', '85.00'], ['11/05/2026', S + ' @SUM(1+1)', '20.00', '105.00']])}`));
const bad = ['=1+1', '+1+cmd', '-2+3', '@SUM(A1)', '  =1+1', '\t=1', '\r=1', '\uFF1D1+1', '\u00A0=1+1', '\u200B=1+1', 'a"b,c', 'x\n=1+1', "'=1+1"];
for (const f of ['standard', 'split', 'quickbooks', 'xero']) console.log(f + ': ' + toCSV(bad.map(d => ({ date: '2026-11-01', description: d, amount: -1, balance: null, ref: d })), f).split('\r\n').slice(1, -1).map(l => JSON.stringify(l)).join('  '));
console.log('table: ' + JSON.stringify(tableToCSV([bad, ['-5.00', '+1', '-1-1', '(3.00)']])));
