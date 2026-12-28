// cert25 third batch: card detection edge cases (savings wording on card statements, horizontal summary boxes).
import { page } from './lib.mjs';
const m = v => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const P = [];
const cardRows = [['11/24', 'INTERNET PAYMENT - THANK YOU', -400.00], ['11/26', 'TARGET 00012345 AUSTIN TX', 86.42], ['12/01', 'TARGET.COM 800-591-3869 MN', 42.10], ['12/05', 'TARGET 00012345 AUSTIN TX RETURN', -15.99], ['12/12', 'TARGET 00012345 AUSTIN TX', 133.07]];
const prev = 612.30, nb = Math.round((prev + cardRows.reduce((a, r) => a + r[2], 0)) * 100) / 100;
const body = [[[40, 'Trans Date'], [110, 'Description'], [540, 'Amount', 'r']], ...cardRows.map(r => [[40, r[0]], [110, r[1]], [540, (r[2] < 0 ? '-' : '') + '$' + m(r[2]), 'r']])];
const exp = cardRows.map(r => ['2025-' + r[0].replace('/', '-'), -r[2]]);
// AG. Store card, labelled summary lines, "RedCard savings" wording.
P.push({ name: 'AG-store-card-redcard-savings-labelled', pages: [page([[[40, 'Target Credit Card Statement'], [380, 'Statement closing date 12/20/2025']], [[40, 'Previous Balance'], [300, '$' + m(prev), 'r']], [[40, 'New Balance'], [300, '$' + m(nb), 'r']], [[40, 'Minimum Payment Due'], [300, '$35.00', 'r']], [[40, 'Payment Due Date'], [300, '01/15/2026', 'r']], [[40, 'Your RedCard savings this year'], [300, '$48.77', 'r']], { gap: 6 }, ...body])], exp, choice: 'negative', expect: 'green' });
// AH. Same card, horizontal summary box (labels above amounts) and the savings line.
P.push({ name: 'AH-store-card-horizontal-box-savings-line', pages: [page([[[40, 'Target Credit Card Statement'], [380, 'Statement closing date 12/20/2025']],
  [[40, 'Previous Balance'], [160, 'New Balance'], [270, 'Minimum Payment Due'], [420, 'Payment Due Date']], [[40, '$' + m(prev)], [160, '$' + m(nb)], [270, '$35.00'], [420, '01/15/2026']],
  [[40, 'Your RedCard savings this year'], [300, '$48.77', 'r']], { gap: 6 }, ...body])], exp, choice: 'negative', expect: 'green' });
// AI. Same, horizontal box, no savings line (control).
P.push({ name: 'AI-store-card-horizontal-box-control', pages: [page([[[40, 'Target Credit Card Statement'], [380, 'Statement closing date 12/20/2025']],
  [[40, 'Previous Balance'], [160, 'New Balance'], [270, 'Minimum Payment Due'], [420, 'Payment Due Date']], [[40, '$' + m(prev)], [160, '$' + m(nb)], [270, '$35.00'], [420, '01/15/2026']], { gap: 6 }, ...body])], exp, choice: 'negative', expect: 'green' });
// AJ. Discover-style card with a cross-sell line for an online savings account, horizontal summary.
P.push({ name: 'AJ-discover-horizontal-box-savings-ad', pages: [page([[[40, 'Discover it Card'], [380, 'Open Date: 11/21/25  Close Date: 12/20/25']],
  [[40, 'Previous Balance'], [160, 'New Balance'], [270, 'Minimum Payment Due'], [420, 'Payment Due Date']], [[40, '$' + m(prev)], [160, '$' + m(nb)], [270, '$35.00'], [420, '01/15/2026']],
  [[40, 'Earn 3.60% APY on a Discover Online Savings Account. No minimum deposit, no fees.']], { gap: 6 }, ...body])], exp, choice: 'negative', expect: 'green' });
// AK. Card where the summary is horizontal and the statement mentions paying "from your checking account" (payment words, should be ignored) plus a cash-back "savings" line.
P.push({ name: 'AK-card-horizontal-cashback-savings-and-checking-autopay-note', pages: [page([[[40, 'Visa Signature Card'], [380, 'Billing cycle 11/21/25 - 12/20/25']],
  [[40, 'Previous Balance'], [160, 'New Balance'], [270, 'Minimum Payment Due'], [420, 'Payment Due Date']], [[40, '$' + m(prev)], [160, '$' + m(nb)], [270, '$35.00'], [420, '01/15/2026']],
  [[40, 'Cash back savings earned this period'], [300, '$4.12', 'r']], [[40, 'AutoPay will pay your minimum payment from your checking account on the due date.']], { gap: 6 }, ...body])], exp, choice: 'negative', expect: 'green' });
export default P;
