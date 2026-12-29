// Controls: each silent probe again with one thing changed, to show the cause and how narrow it is. Needs run.mjs to have been run first.
import fs from 'fs';
import { OUT, runPdf } from './lib.mjs';
const E = l => l.map(([d, v, s = '']) => ({ d: '2026-' + d, v, s }));
const FL = E([['11-04', -61.2], ['11-09', -118.44], ['11-16', 300], ['11-22', -57.03]]), AU = E([['11-03', -82.1], ['11-11', 300], ['11-18', -64.92]]);
const SG = E([['11-06', 150], ['11-20', 150], ['11-30', 75]]), CO = E([['11-02', 312.5], ['11-16', 312.5], ['11-30', -44.1]]), CC = E([['11-03', -52.18], ['11-03', -24.6], ['11-03', 24.6], ['11-20', 900]]);
const fl = 'us-fleet-card-fuel-savings-line-ach-payment', au = 'au-fuel-card-bpay-payment-bsb-in-remittance', su = 'us-credit-union-signature-loan-regular-savings-line-above', co = 'ca-savings-and-credit-union-consolidation-loan-lender-signed', cc = 'edge-merchant-named-continued-care-with-refund-date-once';
const T = [
  ['fleet-no-savings-line', fl, h => h.replace('Fuel savings', 'Discounts'), FL, { card: 1 }],
  ['fleet-payment-received', fl, h => h.replace('ACH PAYMENT', 'ACH PAYMENT RECEIVED'), FL, { card: 1 }],
  ['fleet-titled-fleet-card-statement', fl, h => h.replace('Fleet Services Statement', 'Fleet Card Statement'), FL, { card: 1 }],
  ['fleet-paid-in-full', fl, h => h.replace('-300.00', '-412.60').replace('349.27', '236.67'), E([['11-04', -61.2], ['11-09', -118.44], ['11-16', 412.6], ['11-22', -57.03]]), { card: 1 }],
  ['fleet-prints-minimum-payment', fl, h => h.replace('<td class="">Payment due date', '<td class="">Minimum payment</td><td class="n">$35.00</td></tr><tr><td class="">Payment due date'), FL, { card: 1 }],
  ['au-no-bsb', au, h => h.replace('BSB 032-001 ', ''), AU, { card: 1 }],
  ['au-payment-received', au, h => h.replace('BPAY PAYMENT', 'BPAY PAYMENT RECEIVED'), AU, { card: 1 }],
  ['au-bsb-line-says-pay-by', au, h => h.replace('EFT: BSB', 'Pay by EFT: BSB'), AU, { card: 1 }],
  ['au-credit-limit-and-minimum-payment', au, h => h.replace('<td class="">Due date', '<td class="">Credit limit</td><td class="n">$2,000.00</td></tr><tr><td class="">Minimum payment</td><td class="n">$25.00</td></tr><tr><td class="">Due date'), AU, { card: 1 }],
  ['sig-no-savings-line', su, h => h.replace(/<tr><td class="">Regular Savings.*?<\/tr>/, ''), SG],
  ['sig-personal-loan', su, h => h.replaceAll('Signature Loan', 'Personal Loan'), SG],
  ['sig-savings-below-loan', su, h => h.replace(/(<tr><td class="">Regular Savings.*?<\/tr>)(<tr>.*?<\/tr>)/, '$2$1'), SG],
  ['sig-payment-bare', su, h => h.replaceAll('PAYMENT BY TRANSFER', 'PAYMENT').replace('PAYMENT BY CHECK', 'PAYMENT'), SG],
  ['sig-with-interest-charged-row', su, h => h.replace('PAYMENT BY CHECK', 'PAYMENT BY CHECK LATE FEE WAIVED'), SG],
  ['sig-share-secured-loan', su, h => h.replaceAll('Signature Loan', 'Share Secured Loan'), SG],
  ['con-credit-union-only', co, h => h.replace('Savings &amp; Credit Union', 'Credit Union').replace('Savings & Credit Union', 'Credit Union'), CO],
  ['con-titled-loan-statement', co, h => h.replace('Consolidation Loan', 'Consolidation Loan Statement'), CO],
  ['con-payment-bare', co, h => h.replaceAll('PRE-AUTHORIZED PAYMENT', 'PAYMENT'), CO],
  ['con-interest-charged', co, h => h.replace('>INTEREST<', '>INTEREST CHARGED<'), CO],
  ['cc-continuing-care', cc, h => h.replaceAll('CONTINUED CARE', 'CONTINUING CARE'), CC],
  ['cc-date-on-every-row', cc, h => h.replaceAll('<td class="w"></td><td class="w">CONT', '<td class="w">11/03</td><td class="w">CONT'), CC],
];
for (const [name, from, f, exp, o] of T) {
  const src = fs.readFileSync(OUT + from + '.html', 'utf8'), h = f(src);
  if (h === src) { console.log('NOT CHANGED ' + name); continue; }
  const r = await runPdf('control-' + name, h, exp, o);
  console.log(`${r.status.padEnd(8)} ${name.padEnd(38)} ${r.detail.split('\n')[0].split(' | DESC')[0]}`);
}
