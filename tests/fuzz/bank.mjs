// Random bank statements by the round-48 quality director: no wrong row or sign may be green. usage: bank.mjs [seed] [count] [examples]
import { page, R } from './st.mjs'; import { parseStatement, judge } from './lib.mjs';
let s=+process.argv[2]||1; const N=+process.argv[3]||20000; const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; const pick=a=>a[Math.floor(rnd()*a.length)];
const L=(x,t)=>[x,t]; const m=v=>v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const OUT=['CARD PURCHASE TESCO 3412','TOTAL WINE & MORE 221','TOTAL FITNESS MANCHESTER','NEW BALANCE 0589 BOSTON','DD BRITISH GAS','CHEQUE 100234','CHECK 1021','ATM WITHDRAWAL MAIN ST','ZELLE TO ANN LEE','MONTHLY SERVICE FEE','COMCAST AUTOPAY','VERIZON ONLINE PAYMENT','THANK YOU CAFE','OVERDRAFT FEE','CREDIT CARD PAYMENT TO CARD ENDING 4412','7-ELEVEN 23314','24 HOUR FITNESS','BALANCE BIKES LTD','STANDING ORDER RENT','TRANSFER TO SAVINGS 4412','PENDING BREWERY CO','DEPOSIT RETURN FEE','INTEREST CHARGED','OD INTEREST','PAYMENT PROCESSING CO','CARD ENDING 4412 UBER TRIP','INTL FEE 3.00% VISA','CLOSING TIME BAR','PAGE 45 BOOKS','CONTINUED EDUCATION INC','WITHDRAWALS CAFE','OPENING BELL DELI','AMAZON 10/12','POINTS OF LIGHT','MINIMUM WAGE GRILL'];
const IN=['PAYROLL ACME LTD','DEPOSIT','INTEREST PAID','REFUND TESCO 3412','MOBILE DEPOSIT','TRANSFER FROM SAVINGS 4412','ZELLE FROM ANN LEE','CASHBACK REWARD','OVERDRAFT FEE REFUND','INTEREST PAID THIS PERIOD','DIVIDEND','CREDIT ADJUSTMENT','TOTAL WINE REFUND','REVERSAL MONTHLY SERVICE FEE'];
const TOPS=[[],[],['Statement of account'],['Account number 12345678'],['Business Plus account'],['Transactions (continued)'],['Account activity'],['Your transactions'],['Checking Plus'],['Deposits and withdrawals'],['Transaction history','Pending items appear when posted'],['Plan Plus account'],['Fees and charges'],['Monthly summary']];
const FOOT=[[],[],['Page 1 of 3'],['Member FDIC'],['Continued on next page'],['Thank you for banking with us'],['Questions? Call 1-800-555-0100']];
const H='(header)';
const agg={}; let greens=0, wrong=0, bad=0, none=0, norows=0; const ex={};
for(let it=0;it<N;it++){
 const o={kind:pick(['ab','a','dcb','dc','dcb']),once:rnd()<.4,balDaily:rnd()<.35,closing:pick(['none','none','summary','datedrow','undatedrow']),opening:pick(['summary','row','row']),uk:rnd()<.5,neg:pick(['-','()','trail','-$']),rep:rnd()<.7,pages:pick([1,1,2,3]),pairs:rnd()<.5};
 let bal=Math.round(rnd()*500000)/100+200; const open=bal; const n=4+Math.floor(rnd()*12); const tx=[]; let d=1;
 for(let i=0;i<n;i++){ if(rnd()<.6)d=Math.min(28,d+1+Math.floor(rnd()*3)); let out=rnd()<.7, amt=Math.round((rnd()*200+1)*100)/100, desc; 
  if(o.pairs&&tx.length&&rnd()<.25){const p=pick(tx);amt=Math.abs(p.a);out=p.a>0;}
  desc=pick(out?OUT:IN); const a=out?-amt:amt; bal=Math.round((bal+a)*100)/100; tx.push({d,desc,a,bal}); }
 const dt=d=>o.uk?`${String(d).padStart(2,'0')} Oct`:`10/${String(d).padStart(2,'0')}`; const hasB=o.kind.endsWith('b');
 const sg=v=>v>=0?m(v):o.neg==='()'?`(${m(-v)})`:o.neg==='trail'?m(-v)+'-':o.neg==='-$'?'-$'+m(-v):'-'+m(-v);
 const hdr=o.kind.startsWith('dc')?[L(40,'Date'),L(100,'Description'),R(380,o.uk?'Paid out':'Withdrawals'),R(450,o.uk?'Paid in':'Deposits'),...(hasB?[R(530,'Balance')]:[])]:[L(40,'Date'),L(100,'Description'),R(400,'Amount'),...(hasB?[R(530,'Balance')]:[])];
 const pages=[]; let cur=[[L(40,o.uk?'1 October 2026 to 31 October 2026':'Statement period 10/01/2026 - 10/31/2026')],[L(40,'Checking account')]];
 if(o.opening==='summary')cur.push([L(40,'Opening balance'),R(300,m(open))]); if(o.closing==='summary')cur.push([L(40,'Closing balance'),R(300,sg(bal))]);
 const mt=pick(TOPS),ft=pick(FOOT); cur.push(...pick(TOPS).filter(x=>!/Plan|Pending|Monthly/.test(x)).map(t=>[L(40,t)]),hdr); const xB=530;
 if(o.opening==='row')cur.push([L(40,dt(1)),L(100,'Opening balance'),R(hasB?xB:400,m(open))]);
 const per=Math.ceil(n/o.pages); let ld=null;
 tx.forEach((t,i)=>{ if(i&&i%per===0){cur.push(...ft.map(t=>[L(40,t)]));pages.push(page(cur));cur=[...mt.map(t=>[L(40,t)]),...(o.rep||mt.length?[hdr]:[])];ld=null;}
  const last=!tx[i+1]||tx[i+1].d!==t.d; const row=[]; if(!(o.once&&ld===t.d))row.push(L(40,dt(t.d))); ld=t.d; row.push(L(100,t.desc));
  if(o.kind.startsWith('dc'))row.push(R(t.a<0?380:450,m(Math.abs(t.a)))); else row.push(R(400,sg(t.a)));
  if(hasB&&(!o.balDaily||last))row.push(R(530,sg(t.bal))); cur.push(row); });
 if(o.closing==='datedrow')cur.push([L(40,dt(31)),L(100,'Closing balance'),R(hasB?xB:400,sg(bal))]); if(o.closing==='undatedrow')cur.push([L(100,'Balance carried forward'),R(hasB?xB:400,sg(bal))]);
 cur.push(...ft.map(t=>[L(40,t)])); pages.push(page(cur));
 const r=parseStatement(pages); if(r.kind!=='statement'){norows++;continue}
 const v=judge(r), got=r.txns.map(t=>t.amount), want=tx.map(t=>t.a), ok=JSON.stringify(got)===JSON.stringify(want);
 if(process.env.IT&&it==process.env.IT){const{buildLines}=await import('./lib.mjs');pages.forEach(p=>{console.log('--page');buildLines(p.items).forEach(l=>console.log(l.text))});console.log(tx.map(t=>t.desc+' '+t.a).join('\n'));console.log(JSON.stringify(r.txns.map(t=>[t.date,t.description,t.amount,t.balance])),r.opening,r.closing,v.text,r.unread,r.dropped);process.exit()}
 if(v.kind==='good'){greens++; if(!ok){wrong++; const lost=want.length-got.length; const missing=tx.filter(t=>!r.txns.some(g=>g.description.includes(t.desc)&&g.amount===t.a)).map(t=>t.desc); const key=(lost>0?'LOST ':lost<0?'EXTRA ':'SIGN ')+(lost>2||!missing.length?'page/'+mt[0]:missing[0]); agg[key]=(agg[key]||0)+1; ex[key]??={it,o,want,got,mt};}} else {if(v.kind==='none')none++;else bad++; if(ok){const k='FALSE-ALARM '+v.text.slice(0,70); agg[k]=(agg[k]||0)+1;ex[k]??={it,o}} else {const k='caught';agg[k]=(agg[k]||0)+1}}
}
console.log({N,greens,wrong,bad,none,norows}); for(const[k,c]of Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,40))console.log(c,k); 
if(process.argv[4])for(const k in ex)if(!/^FALSE/.test(k))console.log(k,JSON.stringify(ex[k]));
if (wrong) process.exitCode = 1;
