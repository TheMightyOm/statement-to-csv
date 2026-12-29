// Runs every review round's probes (tests/certN-tech) and its gate (tests/certN-gate.mjs), four rounds at a time.
// A round fails if its gate exits non-zero, its runner takes over 5 minutes, or its gate is missing.
import fs from 'fs'; import { spawn } from 'child_process';
const dir = new URL('.', import.meta.url).pathname, out = dir + '.out/';
fs.mkdirSync(out, { recursive: true });
const run = (file, log) => new Promise(done => {
  const p = spawn('node', [dir + file], { cwd: dir + '..', timeout: 300000 });
  let text = ''; p.stdout.on('data', d => text += d); p.stderr.on('data', d => text += d);
  p.on('close', (code, signal) => { if (log) fs.writeFileSync(out + log, text); done({ code, signal, text }); });
});
const rounds = fs.readdirSync(dir).map(f => +(f.match(/^cert(\d+)-tech$/) || [])[1]).filter(n => n && fs.existsSync(`${dir}cert${n}-tech/run.mjs`) && n >= 6).sort((a, b) => b - a);
let failed = 0; const queue = [...rounds];
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let n; (n = queue.shift());) {
    const r = await run(`cert${n}-tech/run.mjs`, `cert${n}.txt`);
    if (n === 7) await run('cert7-tech/hand.mjs', 'cert7-hand.txt');
    const g = fs.existsSync(`${dir}cert${n}-gate.mjs`) ? await run(`cert${n}-gate.mjs`) : { code: 1, text: `cert${n}: no gate file` };
    const ok = g.code === 0 && !r.signal; if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${g.text.trim().split('\n').pop()}${r.signal ? ' (runner stopped: too slow)' : ''}`);
  }
}));
console.log(`gates: ${rounds.length - failed} of ${rounds.length} rounds passed`);
if (failed) process.exitCode = 1;
