// Unit tests for finalVerdict: the page-level rules users see on top of the balance checks.
import { finalVerdict } from '../src/verdict.js';
const T = (date, amount, description = 'Row') => ({ date, amount, description, balance: null });
const base = { txns: [T('2026-11-02', -10, 'Coffee'), T('2026-11-03', 25, 'Refund')], opening: 100, closing: 115, newestFirst: false, today: '2026-12-31' };
const res = (o = {}) => ({ unread: [], looksLikeCard: false, cardConfidence: null, bankLike: false, ...o });
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } };
const eq = (a, b) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
t('plain verified stays green', () => eq(finalVerdict({ ...base, res: res() }).kind, 'good'));
t('blank added row blocks green', () => eq(finalVerdict({ ...base, txns: [...base.txns, { date: '2026-11-04', amount: 0, description: 'New row', added: true }], res: res() }).kind, 'bad'));
t('date doubt blocks green', () => eq(finalVerdict({ ...base, res: res({ dateOrderGuessed: true }) }).kind, 'bad'));
t('future date blocks green', () => eq(finalVerdict({ ...base, txns: [T('2027-02-01', -10), T('2027-02-02', 25)], res: res() }).kind, 'bad'));
t('card answer reversing signs on a bank-looking statement is amber', () => eq(finalVerdict({ ...base, res: res({ looksLikeCard: true, cardConfidence: 'strong', bankLike: true }), cardChoice: 'negative', cardSign: -1 }).kind, 'bad'));
t('uncertain card answer reversing every sign gets a neutral amber note', () => { const v = finalVerdict({ ...base, res: res({ looksLikeCard: true, cardConfidence: 'weak' }), cardChoice: 'negative', cardSign: -1 }); eq(v.kind, 'bad'); if (!/opposite sign/.test(v.text)) throw new Error(v.text); });
t('card answer reversing signs on a statement whose running balance checks out is amber', () => eq(finalVerdict({ ...base, txns: [{ date: '2026-11-02', amount: -10, description: 'Coffee', balance: 90 }, { date: '2026-11-03', amount: 25, description: 'Refund', balance: 115 }], res: res({ looksLikeCard: true, cardConfidence: 'strong' }), cardChoice: 'negative', cardSign: -1 }).kind, 'bad'));
t('clear card marked not-a-card is amber', () => eq(finalVerdict({ ...base, res: res({ looksLikeCard: true, cardConfidence: 'strong' }), cardChoice: 'bank' }).kind, 'bad'));
t('flipped note added to non-green verdicts', () => { const v = finalVerdict({ ...base, closing: 999, res: res(), flipped: true }); if (!/flipped/i.test(v.text)) throw new Error(v.text); });
console.log(`${pass} finalVerdict tests passed, ${fail} failed`);
if (fail) process.exitCode = 1;
