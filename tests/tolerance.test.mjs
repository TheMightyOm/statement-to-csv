// A closing total that is off by one cent must not verify.
import { checkBalances } from '../src/parse.js';
const tx = [{ amount: -10.00, balance: null }, { amount: 25.51, balance: null }];
let bad = 0;
const exact = checkBalances(tx, 100, 115.51, false);
const off = checkBalances(tx, 100, 115.52, false);
if (exact.totalCheck !== true) { console.log('FAIL: exact total did not verify'); bad++; }
if (off.totalCheck === true) { console.log('FAIL: one cent off still verified'); bad++; }
console.log(`tolerance: ${2 - bad}/2 pass`);
if (bad) process.exitCode = 1;
