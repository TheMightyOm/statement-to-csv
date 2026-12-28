// cert38 probe statements, part 4: bank accounts that print a credit card box (card question on a bank account),
// and a few card variants.
import { Doc, m, mu, r2 } from './lib.mjs';
import { S as S1 } from './statements1.mjs';
const sum = a => r2(a.reduce((s, x) => s + x, 0));
export const S = [];

const bankWithCardBox = (name, { acct, open = 'Opening balance', close = 'Closing balance', rows, box, extra = [] }) => ({ name, build() {
  const o = 1840.25, c = r2(o + sum(rows.map(x => x[2])));
  const d = new Doc();
  d.row([[40, acct], [380, 'Statement period Nov 1, 2026 - Nov 30, 2026']]);
  d.row([[40, open], [300, '$' + mu(o), 'r']]);
  d.row([[40, close], [300, '$' + mu(c), 'r']]);
  for (const e of extra) d.row([[40, e]]);
  d.gap(6);
  for (const [k, v] of box) d.row([[40, k], [300, v, 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [540, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [540, m(a), 'r']]);
  return d.pages;
}, exp: { amounts: rows.map(x => x[2]) } });

// 27. Canadian-style "Premier Account" (no chequing/savings word), Opening/Closing balance, with a Mastercard box; deposits are
// Interac autodeposits and a wire, so no deposit keyword.
S.push(bankWithCardBox('ca_premier_account_with_mastercard_box', { acct: 'Premier Account 0412-5512398',
  box: [['Your Mastercard ****4455', ''], ['Statement balance', '$642.18'], ['Minimum payment due', '$10.00'], ['Payment due date', 'Dec 18, 2026']],
  rows: [['Nov 02', 'INTERAC E-TRANSFER AUTODEPOSIT J SMITH', 250.00], ['Nov 04', 'POS PURCHASE METRO #112', -84.31], ['Nov 09', 'INCOMING WIRE ACME LOGISTICS INC', 3100.00], ['Nov 13', 'PRE-AUTHORIZED DEBIT ROGERS', -95.00], ['Nov 20', 'ATM WITHDRAWAL 1180 YONGE', -100.00], ['Nov 27', 'BILL PAYMENT TORONTO HYDRO', -120.44]] }));

// 28. Same idea, US wording "Previous balance/New balance" on a "Premier Banking" account with a card box and a card payment row.
S.push(bankWithCardBox('us_premier_banking_card_box_pays_card', { acct: 'Premier Banking Account ****1234', open: 'Previous balance', close: 'New balance',
  box: [['Linked credit card ending 4455', ''], ['Minimum payment due', '$35.00'], ['Payment due date', '12/15/2026'], ['Credit limit', '$5,000.00']],
  rows: [['11/02', 'INCOMING WIRE NORTHSTAR LLC', 2500.00], ['11/05', 'PAYMENT TO CREDIT CARD ****4455', -642.18], ['11/12', 'POS PURCHASE SAFEWAY 0411', -73.55], ['11/22', 'CHECK 1088', -300.00]] }));

// 29. Same as 27 but with no payment row and US wording: Previous/New balance, "Premier Banking Account".
S.push(bankWithCardBox('us_premier_banking_card_box_no_card_payment', { acct: 'Premier Banking Account ****1234', open: 'Previous balance', close: 'New balance',
  box: [['Your credit card account', ''], ['Minimum payment due', '$35.00'], ['Payment due date', '12/15/2026'], ['Credit limit', '$5,000.00']],
  rows: [['11/02', 'INCOMING WIRE NORTHSTAR LLC', 2500.00], ['11/09', 'EDI PYMNTS ACME CORP', 820.00], ['11/12', 'POS PURCHASE SAFEWAY 0411', -73.55], ['11/22', 'CHECK 1088', -300.00], ['11/25', 'ONLINE BILL PAY PG&E', -180.20]] }));

// 30. Secured card: security deposit wording in the summary, a deposit-sounding fee row.
S.push({ name: 'us_secured_card_deposit_words', build() {
  const rows = [['11/03', 'PAYMENT RECEIVED - THANK YOU', -200.00], ['11/06', 'SPOTIFY USA', 11.99], ['11/11', 'SHELL OIL 57441', 35.20], ['11/19', 'DOORDASH*TACO BELL', 22.45]];
  const prev = 310.00, nb = r2(prev + sum(rows.map(x => x[2])));
  const d = new Doc();
  d.row([[40, 'Secured Credit Card Statement'], [380, 'Statement Closing Date 11/24/2026']]);
  d.row([[40, 'Security deposit on file'], [300, '$500.00', 'r']]);
  d.row([[40, 'Previous Balance'], [300, '$' + mu(prev), 'r'], [340, 'Payment Due Date'], [560, '12/21/2026', 'r']]);
  d.row([[40, 'New Balance'], [300, '$' + mu(nb), 'r'], [340, 'Minimum Payment Due'], [560, '$25.00', 'r']]);
  d.row([[40, 'Credit Limit'], [300, '$500.00', 'r'], [340, 'Available Credit'], [560, '$' + mu(500 - nb), 'r']]);
  d.gap(8).row([[40, 'Date'], [100, 'Description'], [560, 'Amount', 'r']]);
  for (const [dt, ds, a] of rows) d.row([[40, dt], [100, ds], [560, m(a), 'r']]);
  return d.pages;
}, exp: { card: true, amounts: [200, -11.99, -35.20, -22.45] } });

// 31. Checks paid table repeating checks, with the "*" break-in-sequence marker absent (control for #9).
S.push({ name: 'us_checking_checks_paid_repeat_no_star', build() {
  const pages = S1.find(x => x.name === 'us_checking_checks_paid_repeat').build();
  for (const it of pages[0].items) if (it.str === '1046*') it.str = '1046';
  return pages;
}, exp: { amounts: [900, -125, -60.5, -212.19, -300, 48.10] } });
