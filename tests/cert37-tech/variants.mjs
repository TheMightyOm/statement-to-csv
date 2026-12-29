// Variants of the bank-with-linked-card-box probe: which wording keeps the suggested card answer from going green?
import fs from 'fs'; import { execFileSync } from 'child_process';
import { extractPages } from '../../src/extract-node.mjs';
import { parseStatement } from '../../src/parse.js';
import { finalVerdict, chargesArePositive } from '../../src/verdict.js';
const dir = new URL('.', import.meta.url).pathname;
const base = fs.readFileSync(dir + 'html/bank-with-linked-card-box.html', 'utf8');
const V = {
  'as-is': s => s,
  'checking-word': s => s.replace('<div>Account ****1188</div>', '<div>Checking Account ****1188</div>'),
  'beginning-ending': s => s.replace('Previous balance', 'Beginning balance').replace('New balance', 'Ending balance'),
  'payroll-word': s => s.replaceAll('ACME CORP PPD 9988', 'ACME CORP PAYROLL PPD'),
  'no-linked-box': s => s.replace(/<div class="box"><div>Your linked.*?<\/div><\/div>(?=<table|\s)/s, ''),
};
for (const [k, f] of Object.entries(V)) {
  const h = `${dir}html/_v.html`, p = `${dir}pdf/_v.pdf`;
  fs.writeFileSync(h, f(base));
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-pdf-header-footer', '--disable-gpu', `--print-to-pdf=${p}`, `file://${h}`], { stdio: 'ignore', timeout: 30000, killSignal: 'SIGKILL' });
  const res = parseStatement(await extractPages(new Uint8Array(fs.readFileSync(p))));
  const pos = chargesArePositive(res.txns, res.opening, res.closing, res.newestFirst);
  const cardSign = res.looksLikeCard ? ((true) === pos ? -1 : 1) : 1; // "negative" answer
  const v = finalVerdict({ txns: res.txns, opening: res.opening, closing: res.closing, newestFirst: res.newestFirst, res, cardChoice: res.looksLikeCard ? 'negative' : null, cardSign, today: '2026-12-28' });
  console.log(k.padEnd(18), 'card=', res.looksLikeCard ? res.cardConfidence : 'no', 'bankLike=', res.bankLike, 'cardSign(neg)=', cardSign, v.kind, '|', v.text.slice(0, 90));
  fs.unlinkSync(h); fs.unlinkSync(p);
}
