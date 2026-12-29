import fs from 'fs';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement, toCSV, buildLines } from '../../src/parse.js';
import { finalVerdict } from '../../src/verdict.js';
export { extractPages, parseStatement, toCSV, buildLines, finalVerdict };
export const judge = (r, extra={}) => finalVerdict({ txns: r.txns, opening: r.opening, closing: r.closing, newestFirst: r.newestFirst, res: r, checkSign: r.balanceSign, today:'2026-12-29', ...extra });
export const load = async f => extractPages(new Uint8Array(fs.readFileSync(f)));
