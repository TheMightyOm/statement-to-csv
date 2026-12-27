// Unit tests for the verdict (src/verdict.js): the page's promise that "Verified" is exact.
import assert from 'assert/strict';
import { verdict, chargesArePositive, uncoveredRows } from '../src/verdict.js';
let n = 0, failed = 0;
function t(name, f) { try { f(); n++; } catch (e) { failed++; console.log('FAIL', name, '\n   ', String(e.message).split('\n').slice(0, 3).join(' | ')); } }
const T = (date, amount, balance = null, description = 'x') => ({ date, amount, balance, description });
const base = { newestFirst: false, res: { unread: [] }, typed: false };

t('running balance with opening: Verified', () => assert.equal(verdict({ ...base, txns: [T('2026-11-02', -10, 90), T('2026-11-03', -5, 85)], opening: 100, closing: 85 }).kind, 'good'));
t('typed balances say "you entered"', () => assert.match(verdict({ ...base, typed: true, txns: [T('2026-11-02', -10)], opening: 100, closing: 90 }).text, /you entered/));
t('mismatch: Check needed', () => assert.equal(verdict({ ...base, txns: [T('2026-11-02', -10, 91)], opening: 100, closing: null }).kind, 'bad'));
t('no opening: rows up to the first balance are uncovered (Partly verified)', () => {
  const v = verdict({ ...base, txns: [T('2026-11-02', -10, 90), T('2026-11-03', -5, 85)], opening: null, closing: 85 });
  assert.match(v.text, /^Partly verified: 1 row/);
});
t('no closing: rows after the last printed balance are uncovered', () => {
  const v = verdict({ ...base, txns: [T('2026-11-02', -10, 90), T('2026-11-03', -5, null)], opening: 100, closing: null });
  assert.match(v.text, /^Partly verified: 1 row/);
});
t('unread line with an amount and no closing balance: Check needed', () => {
  const v = verdict({ ...base, res: { unread: [{ page: 1, text: '11/04 Rent 500.00' }] }, txns: [T('2026-11-02', -10, 90)], opening: 100, closing: null });
  assert.equal(v.kind, 'bad'); assert.match(v.text, /not read/);
});
t('unread line but the closing balance reconciles: still Verified', () => {
  const v = verdict({ ...base, res: { unread: [{ page: 1, text: 'Page 2 note 1.00' }] }, txns: [T('2026-11-02', -10)], opening: 100, closing: 90 });
  assert.equal(v.kind, 'good');
});
t('in/out totals recomputed from current rows', () => {
  const res = { unread: [], inOut: { in: 50, out: 20 } };
  assert.equal(verdict({ ...base, res, txns: [T('2026-11-02', 50), T('2026-11-03', -20)], opening: null, closing: null }).kind, 'good');
  assert.equal(verdict({ ...base, res, txns: [T('2026-11-02', 50)], opening: null, closing: null }).kind, 'bad');
});
t('nothing to check: Not verified', () => assert.equal(verdict({ ...base, txns: [T('2026-11-02', 50)], opening: null, closing: null }).kind, 'none'));
t('card with positive balances: charges positive', () => assert.equal(chargesArePositive([T('2026-11-02', 100, null, 'SHOP'), T('2026-11-03', -40, null, 'PAYMENT')], 0, 60, false), true));
t('card printed with negative balances: charges negative', () => assert.equal(chargesArePositive([T('2026-11-02', -100, null, 'SHOP'), T('2026-11-03', 40, null, 'PAYMENT')], 0, -60, false), false));
t('card refunds outnumber charges', () => assert.equal(chargesArePositive([T('2026-11-02', 129.95, null, 'REI'), T('2026-11-03', -89.95, null, 'RETURN REI'), T('2026-11-04', -60.85, null, 'RETURN ZARA'), T('2026-11-05', -400, null, 'PAYMENT')], null, null, false), true));
t('uncovered newest-first', () => assert.equal(uncoveredRows([T('2026-11-03', -5, 85), T('2026-11-02', -10, 90)], null, 85, true, { hasBalance: true, totalCheck: null }), 1));
console.log(`${n} verdict tests passed, ${failed} failed`);
if (failed) process.exitCode = 1;
