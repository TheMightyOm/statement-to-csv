// Round 69 technical: "Account Statement" at the top proves nothing, and signs of a bill outweigh a vague title.
import assert from 'node:assert/strict'; import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js';
const page = (heads, open, close, rows, col = 'Description') => [{ width: 612, height: 792, items: [...heads.map((h, i) => [50, 760 - i * 14, h]), [50, 708, 'Previous balance'], [300, 708, open], [50, 692, 'New balance'], [300, 692, close], [50, 664, 'Date'], [130, 664, col], [420, 664, 'Amount'],
  ...rows.flatMap(([d, w, a], i) => [...(d ? [[50, 648 - i * 16, d]] : []), [130, 648 - i * 16, w], [420, 648 - i * 16, a]])].map(([x, y, str]) => ({ str, x, y, w: str.length * 5, h: 10 })) }];
const run = p => { const r = parseStatement(p); return { r, kind: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' }).kind }; };
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const pay = ['11/13/2026', 'AUTOMATIC PAYMENT', '-$3,120.40'], buys = [['11/14/2026', 'FIGMA MONTHLY', '$90.00'], ['11/16/2026', 'SOUTHWEST AIR 5262', '-$214.60'], ['11/19/2026', 'WEWORK 1180', '$1,450.00'], ['11/21/2026', 'COURTYARD AUSTIN', '-$188.20'], ['11/23/2026', 'ENTERPRISE RENT', '-$96.35']];
for (const heads of [['Account Statement'], ['Business Account Statement'], ['Account Statement', 'Company card ending 2208'], ['Business Account Statement', 'Cards ending 2208, 4410'], ['Ridge Card', 'Account statement']]) {
  t(heads.join(' / ') + ', balance paid off', () => assert.notEqual(run(page(heads, '$3,120.40', '$1,040.85', [pay, ...buys])).kind, 'good'));
  if (heads.join() !== 'Business Account Statement') t(heads.join(' / ') + ', no payment', () => assert.notEqual(run(page(heads, '$3,120.40', '$4,161.25', buys)).kind, 'good'));
}
t('a payment due date', () => assert.notEqual(run(page(['Business Account Statement', 'Payment due 12/15/2026'], '$3,120.40', '$4,161.25', buys)).kind, 'good'));
const own = [['11/13/2026', 'HARBOR DENTAL', '-20.00'], ['11/18/2026', 'EFT IN BEACON', '300.00'], ['11/22/2026', 'CITY RENT', '-60.00']];
t('an IBAN', () => assert.equal(run(page(['Account statement', 'FI21 1234 5600 0007 85'], '100.00', '320.00', own)).kind, 'good'));
t('a payee column', () => assert.equal(run(page(['Account statement'], '100.00', '320.00', own, 'Payee')).kind, 'good'));
t('checking with a card line', () => assert.equal(run(page(['Everyday Checking', 'Debit card ending 2208'], '100.00', '320.00', own)).kind, 'good'));
const local = run(page(['Current Account'], '420.00', '389.10', [['02/11/2026', 'Dole Local', '-12.40'], ['', 'Local Value Pharmacy', '-18.50'], ['', 'Local Value Pharmacy', '18.50'], ['09/11/2026', 'Original Amount Grill', '-18.50']]));
t('a shop named Local Value', () => assert.equal(local.r.txns.length, 4, local.r.txns.map(x => x.description).join('; ')));
import fs from 'node:fs'; import { extractPages } from '../src/extract-node.mjs';
const pdf = async start => { const d = new URL('./cert69-tech/out/', import.meta.url); const r = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(fs.readdirSync(d).find(x => x.startsWith(start) && x.endsWith('.pdf')), d))))); return { r, v: finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' }) }; };
const sweep = await pdf('edge-us-bank-sweep-credit'); t('takings going out while wages come in', () => assert.notEqual(sweep.v.kind, 'good'));
const last = await pdf('sg-cashback-card-last-months'), sort = await pdf('ctl-uk-current-account-sort-code-beside-the-period-09'), ca = await pdf('ca-business-banking-amounts');
t("last month's balance", () => { assert.equal(last.r.opening, 702.45); assert.equal(last.r.txns.length, 6); assert.doesNotMatch(last.v.text, /not read/); });
t('a sort code is not a date', () => assert.equal(sort.v.kind, 'good', sort.v.text));
t('amounts debited from your account', () => { assert.equal(ca.v.kind, 'good', ca.v.text); assert.deepEqual(ca.r.txns.map(x => x.amount), [880.4, -612, -450, 450, -15, 1204.9]); });
if (fails.length) process.exitCode = 1; else console.log('round-69 technical: signs of a bill outweigh a vague title');
