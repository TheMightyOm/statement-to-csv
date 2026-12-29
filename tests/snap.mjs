// Quick check while editing (about 8 s; compare-main.sh stays the release check). Snapshot every test PDF: verdict kind (card: each answer) + rows, to compare two builds fast. usage: node tests/snap.mjs before.json, edit, node tests/snap.mjs after.json, node tests/snapdiff.mjs before.json after.json
import fs from 'fs'; import path from 'path'; const R=new URL('../', import.meta.url).pathname; const {extractPages}=await import(R+'src/extract-node.mjs'); const {parseStatement}=await import(R+'src/parse.js'); const {finalVerdict,chargesArePositive}=await import(R+'src/verdict.js');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()&&!e.name.startsWith('.')?walk(path.join(d,e.name)):e.name.endsWith('.pdf')?[path.join(d,e.name)]:[]); const out={};
for(const f of walk(R+'tests')){ try{ const r=parseStatement(await extractPages(new Uint8Array(fs.readFileSync(f)))); if(r.kind!=='statement'){out[f.slice(R.length)]=r.kind;continue}
 const b={txns:r.txns,opening:r.opening,closing:r.closing,newestFirst:r.newestFirst,res:r,checkSign:r.balanceSign,today:'2026-12-29'}; let ks;
 if(r.looksLikeCard) ks=['negative','positive'].map(c=>finalVerdict({...b,cardChoice:c,cardSign:(c==='negative')===chargesArePositive(r.txns,r.opening,r.closing,r.newestFirst)?-1:1}).kind).join('/'); else ks=finalVerdict(b).kind;
 out[f.slice(R.length)]=ks+' '+r.txns.map(t=>t.amount).join(','); }catch(e){out[f.slice(R.length)]='err '+e.message} }
fs.writeFileSync(process.argv[2],JSON.stringify(out)); console.log(Object.keys(out).length,'pdfs');
