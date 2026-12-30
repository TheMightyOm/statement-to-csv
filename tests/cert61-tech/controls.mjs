// Variants of the silent probes, to see how narrow each cause is. Not counted in run.mjs. Rows: holder's side.
import { doc, kv, tx, n2, runPdf } from './lib.mjs';
const r2 = v => Math.round(v * 100) / 100, sum = L => r2(L.reduce((a, r) => a + r.v, 0));
const rows = s => s.split(';').map(x => { const [d, t, v] = x.split('|'); return { d: '2026-' + d, s: t, v: +v }; });
const $ = c => v => (v < 0 ? '-' : '') + c + n2(v);
const F = (title, sub, open, L, extra = [], c = '£', labels = ['Balance at start', 'Balance at end'], running = false) => {
  let b = open; const f = $(c);
  return doc(`<h1>${title}</h1>${sub.map(x => `<p class="m">${x}</p>`).join('')}<p class="m">Statement period 1 November 2026 to 30 November 2026</p>${kv([[labels[0], f(open)], [labels[1], f(r2(open - sum(L)))], ...extra])}${tx(['Date', 'Description', '>Amount', ...(running ? ['>Balance'] : [])], L.map(r => [r.d, r.s, f(-r.v), ...(running ? [f(b = r2(b - r.v))] : [])]))}`);
};
const flex = '11-02|Uniqlo London|-59.9;11-05|PayPal *Discogs|-24;11-09|Monthly repayment|110;11-14|Decathlon Surrey Quays|-85.5;11-18|Uniqlo London|29.95;11-27|Trainpal|-31.2';
const CA = 'Current account 40417721 &nbsp; Sort code 04-00-04', lim = [['Flex limit', '£1,500.00']];
const auto = '11-04|PAYMENT RECD ACH|389.12;11-06|LATE FEE ADJ|25;11-30|INTEREST|-71.44', V = ['Account 0093-1182 &nbsp; 2024 Honda CR-V'], P = ['Previous balance', 'New balance'], due = [['Scheduled amount 12/04/2026', '$389.12']];
const list = {
  'flex-as-probed': F('Flex Statement', [CA], 264.1, rows(flex), lim),
  'flex-no-current-account-line': F('Flex Statement', [], 264.1, rows(flex), lim),
  'flex-no-paypal-purchase': F('Flex Statement', [CA], 264.1, rows(flex.replace('PayPal *Discogs', 'Discogs')), lim),
  'flex-shop-credit-says-refund': F('Flex Statement', [CA], 264.1, rows(flex.replace('Uniqlo London|29.95', 'Uniqlo London refund|29.95')), lim),
  'flex-no-shop-credit': F('Flex Statement', [CA], 264.1, rows(flex.replace('11-18|Uniqlo London|29.95;', '')), lim),
  'flex-titled-credit-card': F('Flex Credit Card Statement', [CA], 264.1, rows(flex), lim),
  'flex-minimum-payment-line': F('Flex Statement', [CA], 264.1, rows(flex), [...lim, ['Minimum payment', '£30.00']]),
  'flex-credit-limit-line': F('Flex Statement', [CA], 264.1, rows(flex), [['Credit limit', '£1,500.00']]),
  'flex-running-balance': F('Flex Statement', [CA], 264.1, rows(flex), lim, '£', undefined, true),
  'flex-card-title-and-minimum-payment': F('Credit Card Statement', [CA], 264.1, rows(flex), [['Minimum payment', '£30.00']]),
  'flex-card-title-limit-only': F('Credit Card Statement', [CA], 264.1, rows(flex), [['Credit limit', '£1,500.00']]),
  'flex-minimum-payment-and-limit': F('Platinum Card', [CA], 264.1, rows(flex), [['Credit limit', '£1,500.00'], ['Minimum payment', '£30.00']]),
  'flex-card-title-payment-thank-you': F('Credit Card Statement', [CA], 264.1, rows(flex.replace('Monthly repayment', 'Payment received - thank you')), [['Credit limit', '£1,500.00']]),
  'flex-card-title-current-account-ad': F('Credit Card Statement', ['Our Reward Current Account has no monthly fee'], 264.1, rows(flex), [['Credit limit', '£1,500.00']]),
  'flex-card-title-sort-code-only': F('Credit Card Statement', ['Sort code 04-00-04 &nbsp; Account number 40417721'], 264.1, rows(flex), [['Credit limit', '£1,500.00']]),
  'flex-card-title-no-bank-line': F('Credit Card Statement', [], 264.1, rows(flex), [['Credit limit', '£1,500.00']]),
  'auto-as-probed': F('Monthly Billing Statement', V, 14210.9, rows(auto), due, '$', P),
  'auto-late-fee-adjustment': F('Monthly Billing Statement', V, 14210.9, rows(auto.replace('ADJ', 'ADJUSTMENT')), due, '$', P),
  'auto-late-charge-adj': F('Monthly Billing Statement', V, 14210.9, rows(auto.replace('LATE FEE ADJ', 'LATE CHARGE ADJ')), due, '$', P),
  'auto-late-fee-credit-off': F('Monthly Billing Statement', V, 14210.9, rows(auto.replace('LATE FEE ADJ', 'LATE FEE REDUCTION')), due, '$', P),
  'auto-finance-charge-wording': F('Monthly Billing Statement', V, 14210.9, rows(auto.replace('|INTEREST|', '|FINANCE CHARGE|')), due, '$', P),
  'auto-titled-loan-statement': F('Auto Loan Statement', V, 14210.9, rows(auto), due, '$', P),
  'auto-principal-balance-line': F('Monthly Billing Statement', V, 14210.9, rows(auto), [...due, ['Principal balance', '$13,796.78']], '$', P),
  'auto-payment-due-date-line': F('Monthly Billing Statement', V, 14210.9, rows(auto), [['Payment due date', '12/04/2026'], ['Amount due', '$389.12']], '$', P),
  'auto-running-balance': F('Monthly Billing Statement', V, 14210.9, rows(auto), due, '$', P, true),
};
const only = process.argv[2];
for (const [k, html] of Object.entries(list)) { if (only && !k.includes(only)) continue; const L = rows((k.startsWith('flex') ? flex : auto).split(';').filter(x => !(k === 'flex-no-shop-credit' && x.includes('29.95'))).join(';'));
  const r = await runPdf('ctl-' + k, html, L, { loan: true, card: true, just: /may be a loan/ }); console.log(r.status.padEnd(8), k, `| card question ${r.res.looksLikeCard ? 'shown' : 'not shown'} |`, r.text.slice(0, 80)); }
process.exit(0);
