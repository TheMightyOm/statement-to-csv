// Round 67, Indian statements: a "Deposit (Cr)" heading under "Withdrawal (Dr)/" must not turn Dr rows into deposits; reference and serial numbers are not
// checks; a card's "Total Outstanding" is its closing balance.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { parseStatement } from '../src/parse.js'; import { finalVerdict } from '../src/verdict.js'; import { extractPages } from '../src/extract-node.mjs';
const read = async f => parseStatement(await extractPages(new Uint8Array(fs.readFileSync(new URL(f, import.meta.url)))));
const verdict = r => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, cardChoice: null, today: '2026-12-30' });
const fails = []; const t = (n, f) => { try { f(); } catch (e) { fails.push(n); console.log('FAIL', n, String(e.message).split('\n')[0]); } };
const k = await read('./cert9-tech/pdf/c27-in-kotak-dr-cr-suffix.pdf');
t('Kotak signs', () => assert.deepEqual(k.txns.map(x => x.amount), [-1299, 78500, -5000, -2210.55]));
t('Kotak verdict', () => assert.equal(verdict(k).kind, 'good'));
t('Kotak words', () => assert.ok(!k.txns.some(x => /\bcheck\b/i.test(x.description)), k.txns.map(x => x.description).join(' | ')));
const dir = './cert65-tech/out/', sbi = await read(dir + fs.readdirSync(new URL(dir, import.meta.url)).find(f => f.endsWith('.pdf') && f.startsWith('in-card-statement-amounts-with-a-single-letter')));
t('SBI closing', () => assert.equal(sbi.closing, 6003.6));
t('SBI verdict', () => { assert.equal(sbi.badDates, 0); assert.equal(verdict(sbi).kind, 'good', verdict(sbi).text); });
const d52 = './cert52-tech/out/', cf = await read(d52 + fs.readdirSync(new URL(d52, import.meta.url)).find(f => f.endsWith('.pdf') && f.startsWith('in-current-account-three-pages')));
t('C/F lines that repeat the balance', () => assert.deepEqual([cf.unread.length, cf.txns.length, verdict(cf).kind], [0, 66, 'good']));
if (fails.length) process.exitCode = 1; else console.log('round-67 customer: Dr/Cr under a split heading, no invented checks, Total Outstanding');
