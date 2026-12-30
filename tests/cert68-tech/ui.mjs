// Copied from tests/cert67-tech/ui.mjs (same browser driver), pointed at the cert68 probes.
// The served page (docs/) in headless Chrome: silent probes as a user sees them, hostile text and file names, bad files, a password, and every request made.
import fs from 'fs'; import path from 'path'; import http from 'http'; import crypto from 'crypto'; import { spawn } from 'child_process';
import { doc, kv, tx, pdf, OUT } from './lib.mjs';
const DOCS = new URL('../../docs/', import.meta.url).pathname, TMP = path.join(OUT, 'ui'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css' };
const server = http.createServer((q, s) => { const f = path.join(DOCS, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(DOCS) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${server.address().port}/`;

// a one-page PDF encrypted with RC4-40 (user password "secret"), written by hand
function lockedPdf(user) {
  const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex'), pad = s => Buffer.concat([Buffer.from(s), PAD]).subarray(0, 32), md5 = b => crypto.createHash('md5').update(b).digest();
  const rc4 = (k, d) => { const s = [...Array(256).keys()]; let j = 0; for (let i = 0; i < 256; i++) { j = (j + s[i] + k[i % k.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; } let i = 0; j = 0; return Buffer.from(d.map(b => { i = (i + 1) & 255; j = (j + s[i]) & 255; [s[i], s[j]] = [s[j], s[i]]; return b ^ s[(s[i] + s[j]) & 255]; })); };
  const O = rc4(md5(pad('owner')).subarray(0, 5), pad(user)), P = -4, p = Buffer.alloc(4); p.writeInt32LE(P); const id = md5(Buffer.from('id')), key = md5(Buffer.concat([pad(user), O, p, id])).subarray(0, 5), U = rc4(key, PAD);
  const T = [[60, 740, 'Checking'], [60, 720, 'Beginning balance'], [420, 720, '100.00'], [60, 700, 'Ending balance'], [420, 700, '70.00'], [60, 670, 'Date'], [160, 670, 'Description'], [420, 670, 'Amount'], [60, 650, '11/03/2026'], [160, 650, 'COFFEE'], [420, 650, '-30.00']];
  const body = Buffer.from('BT /F1 10 Tf ' + T.map(([x, y, s]) => `1 0 0 1 ${x} ${y} Tm (${s}) Tj`).join(' ') + ' ET'), n = Buffer.from([4, 0, 0, 0, 0]), st = rc4(md5(Buffer.concat([key, n])).subarray(0, 10), body);
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', Buffer.concat([Buffer.from(`<</Length ${st.length}>>stream\n`), st, Buffer.from('\nendstream')]), '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>', `<</Filter/Standard/V 1/R 2/O<${O.toString('hex')}>/U<${U.toString('hex')}>/P ${P}>>`];
  let b = Buffer.from('%PDF-1.4\n'); const at = []; objs.forEach((o, i) => { at.push(b.length); b = Buffer.concat([b, Buffer.from(`${i + 1} 0 obj`), Buffer.from(o), Buffer.from('\nendobj\n')]); });
  const x = b.length; return Buffer.concat([b, Buffer.from(`xref\n0 7\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 7/Root 1 0 R/Encrypt 6 0 R/ID[<${id.toString('hex')}><${id.toString('hex')}>]>>\nstartxref\n${x}\n%%EOF`)]);
}
const X = '&lt;img src=x onerror=window.__xss=1&gt;';
const hostile = await pdf('ui-hostile', doc(`<h1>Checking ${X}</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>${kv([['Beginning balance', '100.00'], ['Ending balance', '94.00']])}${tx(['Date', 'Description', '>Amount'], [['11/03/2026', X, '-1.00'], ['11/04/2026', '=HYPERLINK("http://evil.test","pay")', '-2.00'], ['11/05/2026', '@SUM(1+1)*cmd|calc', '-3.00']])}`));
const put = (name, data) => { const f = path.join(TMP, name); fs.writeFileSync(f, data); return f; };
const hostile2 = await pdf('ui-hostile2', doc(`<h1>Checking</h1><p class="m">Statement period 11/01/2026 - 11/30/2026</p>${kv([['Beginning balance', '100.00'], ['Ending balance', '94.00']])}${tx(['Date', 'Description', '>Amount'], [['11/03/2026', '+1+1 "quoted", comma', '-1.00'], ['11/04/2026', '\uff1dcmd|calc!A1', '-2.00'], ['11/05/2026', '&quot;=1+1', '-1.00'], ['11/06/2026', '-2+3 STORE &lt;/td&gt;&lt;svg onload=window.__xss=1&gt;', '-2.00']])}`));
const F = {
  hostile2: put('=cmd.pdf', fs.readFileSync(hostile2)),
  hostile: put('<img src=x onerror=window.__xss=1>.pdf', fs.readFileSync(hostile)), locked: put('locked.pdf', lockedPdf('secret')), garbage: put('garbage.pdf', 'not a pdf at all'), text: put('notes.csv', 'a,b'), empty: put('empty.pdf', ''),
  scan: put('scan.pdf', fs.readFileSync(new URL('../fixtures/L6-scanned-image-only.pdf', import.meta.url))), cut: put('cut.pdf', fs.readFileSync(hostile).subarray(0, 3000)),
};
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', prof = path.join(TMP, 'prof');
const ch = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok, no) => { let b = ''; ch.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 60000); });
const ws = new WebSocket(wsUrl); await new Promise(r => (ws.onopen = r)); let id = 0; const wait = new Map(), requests = [], errors = [];
ws.onmessage = e => { const x = JSON.parse(e.data); if (x.id) { wait.get(x.id)(x.result || x); wait.delete(x.id); } else if (x.method === 'Network.requestWillBeSent') requests.push(x.params.request.url); else if (x.method === 'Runtime.exceptionThrown') errors.push(x.params.exceptionDetails.text); else if (x.method === 'Log.entryAdded') errors.push(x.params.entry.text); };
const cdp = (method, params = {}, sessionId) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await cdp('Target.attachToTarget', { targetId, flatten: true });
for (const d of ['Network', 'Runtime', 'Page', 'DOM', 'Log']) await cdp(d + '.enable', {}, S);
await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: TMP });
const ev = async s => (await cdp('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }, S)).result?.value, sleep = ms => new Promise(r => setTimeout(r, ms));
async function give(file) { const { root } = await cdp('DOM.getDocument', {}, S), { nodeId } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' }, S); await ev(`document.getElementById('status').textContent=''`); await cdp('DOM.setFileInputFiles', { nodeId, files: [file] }, S); for (let i = 0; i < 60; i++) { await sleep(100); if (await ev(`(()=>{const s=document.getElementById('status').textContent;return !!s&&!/^Reading/.test(s)||!document.getElementById('pw').hidden})()`)) return; } }
const see = () => ev(`JSON.stringify({status:status_(),verdict:document.getElementById('result').hidden?'':document.getElementById('verdict').className+': '+document.getElementById('verdict').textContent,cardQuestion:!document.getElementById('card-choice').hidden&&!document.getElementById('result').hidden,amounts:[...document.querySelectorAll('#table tbody .amt')].map(x=>x.textContent).join(' ')});function status_(){return document.getElementById('status').textContent}`);
await cdp('Page.navigate', { url: URL0 }, S); await sleep(1500);
const loadRequests = requests.length;
for (const n of ['us-corporate-card-account-with-beginning-and-ending-balance-and-a-cancelled-trip-credited-under-the-merchant-names', 'us-company-card-account-first-month-from-zero-no-payment-yet-and-two-merchant-credits', 'uk-platinum-charge-card-account-with-the-sort-code-to-pay-into-and-three-cancelled-bookings', 'ctl-us-corporate-card-same-rows-previous-and-new-balance', 'sg-app-bank-main-account-every-figure-followed-by-SGD']) { await give(OUT + n + '.pdf'); console.log(n + '\n   ' + await see() + ' unread shown: ' + await ev(`!document.getElementById('unread').hidden`)); }
for (const k of ['garbage', 'text', 'empty', 'scan', 'cut']) { await give(F[k]); console.log(k + '\n   ' + await see()); }
await give(F.locked); const pw = async p => { await ev(`document.getElementById('pw-input').value='${p}';document.querySelector('#pw button').click()`); await sleep(700); return `box ${await ev(`document.getElementById('pw').hidden?'closed':'open'`)}, "${await ev(`document.getElementById('pw-err').textContent`)}" ${await see()}`; };
console.log('password, wrong\n   ' + await pw('nope')); console.log('password, right\n   ' + await pw('secret'));
await give(F.hostile); console.log('hostile text and file name\n   ' + await see()); await sleep(300); console.log('   script ran: ' + await ev(`!!window.__xss`) + ', img elements in page: ' + await ev(`document.querySelectorAll('img').length`));
await ev(`document.getElementById('download').click()`); await sleep(1500);
const got = fs.readdirSync(TMP).filter(f => f.endsWith('.csv') && f !== 'notes.csv'); console.log('   downloaded: ' + JSON.stringify(got)); for (const f of got) console.log('   ' + JSON.stringify(fs.readFileSync(path.join(TMP, f), 'utf8')));
await give(F.hostile2); console.log('hostile 2\n   ' + await see() + ' script ran: ' + await ev(`!!window.__xss`));
for (const f of ['standard', 'split', 'quickbooks', 'xero', 'hledger']) { await ev(`(()=>{const s=document.getElementById('format');s.value='${f}';s.dispatchEvent(new Event('change'));const c=document.getElementById('currency');if(c)c.value='USD';document.getElementById('download').click()})()`); await sleep(900); }
for (const f of fs.readdirSync(TMP).filter(f => /^[=_]cmd.*(csv|journal)$/.test(f))) console.log('   ' + f + ' ' + JSON.stringify(fs.readFileSync(path.join(TMP, f), 'utf8')).slice(0, 420));
console.log('CSP: fetch to another site ' + await ev(`fetch('https://example.com/').then(()=>'ALLOWED',()=>'blocked')`) + ', inline script ' + await ev(`(()=>{const s=document.createElement('script');s.textContent='window.__inline=1';document.body.append(s);return window.__inline?'RAN':'blocked'})()`) + ', form post ' + await ev(`(()=>{const f=document.createElement('form');f.action='https://example.com/';f.method='post';document.body.append(f);f.submit();return 'tried'})()`)); await sleep(500);
console.log('address after form attempt: ' + ((await ev('location.href')) === URL0 ? 'unchanged' : 'CHANGED'));
console.log(`requests: ${loadRequests} while loading (all local: ${requests.slice(0, loadRequests).every(u => u.startsWith(URL0) || /^(data|about|blob):/.test(u))}), after loading: ${JSON.stringify([...new Set(requests.slice(loadRequests))].map(u => u.slice(0, 60)))}`); console.log('page errors: ' + JSON.stringify([...new Set(errors)].map(e => e.slice(0, 110))));
await cdp('Browser.close').catch(() => {}); ws.close(); ch.kill(); server.close(); await sleep(500); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); process.exit(0);
