// Controls: each silent probe again with one thing changed, to show the cause and how narrow it is.
import fs from 'fs';
import { OUT, runPdf } from './lib.mjs';
const src = n => fs.readFileSync(OUT + n + '.html', 'utf8');
const E = l => l.map(([d, v]) => ({ d: d.length > 5 ? d : '2026-' + d, v }));
const CU = [['11-05', 310], ['11-05', -44.02], ['11-19', 310]], HE = [['11-03', 612.4], ['11-03', -201.18], ['11-30', -15]], UM = [['2025-12-31', -4120.55], ['03-01', 7350], ['06-30', -35]], AL = [['11-10', 2150], ['11-24', 2150], ['11-30', -1804.92]];
const UC = [['11-04', -41.2], ['11-12', 188.35], ['11-18', 264.9]], SG = [['11-05', -61.2], ['11-11', 233.8], ['11-19', 540]], TG = [['11-02', -142], ['11-02', -48.2], ['11-02', 48.2], ['11-19', -41]], OD = [['11-04', 900], ['11-04', -15], ['11-04', 15], ['11-18', -24.99]], PL = [['11-02', -23.1], ['11-05', 1700], ['11-18', -88], ['11-26', -9.4]];
const cu = 'us-cu-member-statement-savings-listed-before-auto-loan', he = 'us-home-equity-loan-bank-named-savings-no-running', um = 'uk-annual-mortgage-statement-building-society-no-running', al = 'au-investment-property-loan-bsb-no-running', uc = 'us-card-ends-in-credit-automatic-payment-hotel-credit', sg = 'sg-credit-card-ends-in-credit-giro-payment', tg = 'edge-uk-date-once-purchase-and-refund-at-total-garage', od = 'edge-uk-date-once-overdraft-fee-and-refund', pl = 'edge-uk-plan-line-page-one-brought-forward-page-two';
const T = [
  ['cu-no-savings-line', cu, h => h.replace(/<tr><td class="">Regular Savings.*?<\/tr>/, ''), CU],
  ['cu-titled-auto-loan', cu, h => h.replaceAll('Vehicle Loan', 'Auto Loan'), CU],
  ['cu-interest-charged', cu, h => h.replace('>INTEREST<', '>INTEREST CHARGED<'), CU],
  ['cu-loan-payment-wording', cu, h => h.replaceAll('>PAYMENT<', '>PAYMENT RECEIVED<'), CU],
  ['he-provident-bank', he, h => h.replace('Provident Savings', 'Provident Bank'), HE],
  ['he-provident-savings-bank', he, h => h.replace('Provident Savings', 'Provident Savings Bank'), HE],
  ['um-title-mortgage-statement', um, h => h.replace('Your annual mortgage summary', 'Annual mortgage statement'), UM],
  ['um-title-mortgage-annual-statement', um, h => h.replace('Your annual mortgage summary', 'Mortgage annual statement'), UM],
  ['um-bank-not-building-society', um, h => h.replace('Pennine Building Society', 'Pennine Bank'), UM],
  ['um-interest-charged', um, h => h.replace('>Interest<', '>Interest charged<'), UM],
  ['al-no-bsb', al, h => h.replace('BSB 062-000 &nbsp; ', ''), AL],
  ['al-title-home-loan', al, h => h.replace('Investment Property Loan', 'Variable Rate Home Loan'), AL],
  ['al-title-home-loan-account', al, h => h.replace('Investment Property Loan', 'Home Loan Account'), AL],
  ['al-interest-charged', al, h => h.replace('>Interest<', '>Interest charged<'), AL],
  ['uc-payment-thank-you', uc, h => h.replace('AUTOMATIC PAYMENT', 'AUTOMATIC PAYMENT - THANK YOU'), UC],
  ['uc-refund-word', uc, h => h.replace('HILTON HOTELS DALLAS', 'HILTON HOTELS DALLAS REFUND'), UC],
  ['sg-payment-first', sg, h => h.replace('GIRO PAYMENT', 'PAYMENT BY GIRO'), SG],
  ['tg-shell', tg, h => h.replaceAll('TOTAL<', 'SHELL<'), TG],
  ['od-arrangement', od, h => h.replaceAll('OVERDRAFT LIMIT REVIEW FEE', 'OVERDRAFT REVIEW FEE'), OD],
  ['pl-no-plan-line', pl, h => h.replace('Plan: Plus', 'Account type: Plus'), PL],
];
const cards = new Set([uc, sg]);
for (const [n, from, f, e] of T) { const h = f(src(from)); if (h === src(from)) throw new Error('unchanged ' + n); const r = await runPdf('ctl-' + n, h, E(e), { card: cards.has(from) }); console.log(`control ${r.status} ${n}\n    ${r.detail.split('\n').slice(0, 2).join('\n').slice(0, 330)}`); }
