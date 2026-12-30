// Controls for the silent results in run.mjs: the same page with one thing changed, to show what triggers the fault and how wide it is.
import { doc, kv, tx, n2, runPdf } from './lib.mjs';
const rows = s => s.trim().split('\n').map(x => { const [d, t, v] = x.split('|'); return { d: '2026-' + d, s: t, v: +v }; });
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], dMy = d => `${d.slice(8)} ${M[+d.slice(5, 7) - 1]} 2026`, g = v => (v < 0 ? '-£' : '£') + n2(v);
const page = (title, L, open, extra) => doc(`<h1>${title}</h1><p class="m">Statement period 1 November 2026 to 30 November 2026</p>${kv([['Opening balance', g(open)], ['Closing balance', g(Math.round((open - L.reduce((a, r) => a + r.v, 0)) * 100) / 100)], ...extra])}${tx(['Date', 'Description', '>Amount'], L.map(r => [dMy(r.d), r.s, g(-r.v)]))}`);
const LOAN = { loan: true }, CARD = { card: true }, lim = [['Spending limit', '£600.00']], cl = [['Credit limit', '£2,500.00'], ['Minimum payment', '£25.00']];
const card = (a, b, bill = 'OVO ENERGY ONLINE PAYMENT') => rows(`11-03|${bill}|-96.4\n11-05|${a}|96.4\n11-12|TESCO STORES 2281|-51.15\n11-18|BP ROUNDHAY|-40\n11-20|${b}|91.15`);
const T = [
  ['later-one-card-twice-no-return', 'Clearly Later', rows(`11-03|Boots Online|-42\n11-08|Visa Debit ending 4411|60\n11-14|Halfords Leeds|-85.5\n11-25|Visa Debit ending 4411|75`), 210.4, lim, LOAN],
  ['later-two-methods-no-return', 'Clearly Later', rows(`11-03|Boots Online|-42\n11-08|Visa Debit ending 4411|60\n11-14|Halfords Leeds|-85.5\n11-25|Google Pay ending 0917|75`), 210.4, lim, LOAN],
  ['later-same-page-repayments-worded-repayment', 'Clearly Later', rows(`11-03|Boots Online|-42\n11-08|Repayment|60\n11-14|Halfords Leeds|-85.5\n11-19|Argos|24.99\n11-25|Repayment|75`), 210.4, lim, LOAN],
  ['later-titled-pay-later-account', 'Pay Later Account', rows(`11-03|Boots Online|-42\n11-08|Visa Debit ending 4411|60\n11-14|Halfords Leeds|-85.5\n11-19|Argos|24.99\n11-25|Google Pay ending 0917|75`), 210.4, lim, LOAN],
  ['facility-no-wages-word', 'Flexi Facility', rows(`11-02|Unit 4 roof|-6200\n11-09|Kemp Steel invoice 118|-2210.4\n11-16|Collection from NatWest 0911|1500\n11-23|Collection from NatWest 0911|1500\n11-30|Interest|-188.12`), 14020, [], LOAN],
  ['facility-titled-credit-facility', 'Business Credit Facility', rows(`11-02|Wages November|-6200\n11-16|Collection from NatWest 0911|1500\n11-30|Interest|-188.12`), 14020, [], LOAN],
  ['facility-wages-and-plain-repayment', 'Flexi Facility', rows(`11-02|Wages November|-6200\n11-16|Repayment|1500\n11-23|Repayment|1500\n11-30|Interest|-188.12`), 14020, [], LOAN],
  ['card-faster-payment-equal-ends-not-nil', 'Credit Card Statement', card('FASTER PAYMENT 118220', 'FASTER PAYMENT 118220'), 240, cl, CARD],
  ['card-debit-card-payment', 'Credit Card Statement', card('DEBIT CARD PAYMENT', 'DEBIT CARD PAYMENT'), 0, cl, CARD],
  ['card-direct-debit-then-bank-transfer', 'Credit Card Statement', card('DIRECT DEBIT', 'BANK TRANSFER'), 0, cl, CARD],
  ['card-bill-is-a-phone-autopay', 'Credit Card Statement', card('FASTER PAYMENT 118220', 'FASTER PAYMENT 118220', 'T-MOBILE AUTOPAY'), 0, cl, CARD],
  ['card-payments-say-thank-you', 'Credit Card Statement', card('PAYMENT RECEIVED THANK YOU', 'PAYMENT RECEIVED THANK YOU'), 0, cl, CARD],
  ['card-no-bill-worded-as-payment', 'Credit Card Statement', card('FASTER PAYMENT 118220', 'FASTER PAYMENT 118220', 'OVO ENERGY'), 0, cl, CARD],
  ['card-balance-moved-by-one-pound', 'Credit Card Statement', [...card('FASTER PAYMENT 118220', 'FASTER PAYMENT 118220'), { d: '2026-11-25', s: 'GREGGS', v: -1 }], 0, cl, CARD],
];
for (const [n, t, L, o, x, k] of T) { const r = await runPdf('ctl-' + n, page(t, L, o, x), L, k); console.log(`${r.status} ${n}\n    ${r.text.slice(0, 150)}`); }
process.exit(0);
