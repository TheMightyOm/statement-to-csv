// Random card statements and sectioned accounts by the round-48 quality director. usage: card.mjs [seed] [count] [examples]
import { page, R } from './st.mjs'; import { parseStatement, judge } from './lib.mjs';
let s=+process.argv[2]||1; const N=+process.argv[3]||20000; const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; const pick=a=>a[Math.floor(rnd()*a.length)];
const L=(x,t)=>[x,t]; const m=v=>v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,','); const amt=()=>Math.round((rnd()*200+1)*100)/100;
const DEPH=['Deposits','Deposits and other additions','Payments in','Money in','Credits'], WDH=['Withdrawals','Withdrawals and other subtractions','Card transactions','Debit card purchases','Electronic payments','Money out','Fees'];
const IN=['PAYROLL ACME','ZELLE FROM ANN','MOBILE DEPOSIT','INTEREST PAID','ACME LTD 2231'], OUT=['ZARA 221','KROGER 40','CON EDISON','VERIZON AUTOPAY','SHELL OIL','ONLINE TRANSFER TO SAVINGS','PAYMENT TO CARD 4412'];
const CH=['KROGER 221','DELTA AIR','XFINITY AUTOPAY','SHELL OIL','SPOTIFY','PAYMENTUS CITY WATER','THANK YOU CAFE','UBER TRIP','ONLINE PAYMENT GEICO','HOTEL CREDIT UNION PLZ'], PY=['PAYMENT - THANK YOU','AUTOPAY PAYMENT','ONLINE PAYMENT','MOBILE PAYMENT - THANK YOU'];
const agg={},ex={}; let g=0,w=0;
for(let it=0;it<N;it++){ const type=pick(['sec','card','card']); const tx=[]; const pages=[[]]; const c=pages[0]; const H=[L(40,'Date'),L(100,'Description'),R(500,'Amount')]; let o={type}; let choice=null;
 const dt=()=>'10/'+String(1+Math.floor(rnd()*28)).padStart(2,'0');
 if(type==='sec'){ o.signed=rnd()<.6; const D=[],W=[]; for(let i=0;i<1+rnd()*3;i++)D.push([dt(),pick(IN),amt()]); const secs=[[pick(DEPH),D]]; const k=1+Math.floor(rnd()*2); for(let j=0;j<k;j++){const X=[];for(let i=0;i<1+rnd()*4;i++){X.push([dt(),pick(OUT),-amt()]); if(rnd()<.2)X.push([dt(),X[X.length-1][1]+(rnd()<.5?' REFUND':''),-X[X.length-1][2]]);} secs.push([pick(WDH),X]);}
  o.secs=secs.map(x=>x[0]); const op=1000,cl=op+secs.flatMap(x=>x[1]).reduce((a,x)=>a+x[2],0); c.push([L(40,'Checking Statement 10/01/2026 - 10/31/2026')],[L(40,'Beginning balance'),R(500,m(op))],[L(40,'Ending balance'),R(500,cl<0?'-'+m(-cl):m(cl))]);
  secs.forEach(([h,X],j)=>{c.push([L(40,h)],H); for(const [d,t,a] of X){ const wd=j>0; const pr=o.signed?a:(wd?-a:a); c.push([L(40,d),L(100,t),R(500,pr<0?'-'+m(-pr):m(pr))]); tx.push(a);} }); }
 else { o.style=pick(['signed','cr','allpos']); o.sec=rnd()<.4; const op=pick([0,amt()+100,400]); const T=[]; if(op&&rnd()<.85)T.push([dt(),pick(PY),-op,'p']); const n=1+Math.floor(rnd()*6); for(let i=0;i<n;i++){const a=amt(),t=pick(CH);T.push([dt(),t,a,'c']); if(rnd()<.25)T.push([dt(),rnd()<.5?t:t+' REFUND',-a,'p']);} let cl=op+T.reduce((a,x)=>a+x[2],0); cl=Math.round(cl*100)/100; o.op=op;o.cl=cl;
  c.push([L(40,'Credit Card Statement'),R(500,'Closing date 10/31/2026')],[L(40,'Previous Balance'),R(500,op.toFixed(2))],[L(40,'New Balance'),R(500,cl<0?(o.style==='cr'?m(-cl)+' CR':'-'+m(-cl)):m(cl))],[L(40,'Minimum Payment Due'),R(500,'25.00')],[L(40,'Payment Due Date'),R(500,'11/25/2026')]);
  const pr=a=>o.style==='signed'?(a<0?'-'+m(-a):m(a)):o.style==='cr'?(a<0?m(-a)+' CR':m(a)):m(Math.abs(a)); const groups=o.sec?[['Payments and credits',T.filter(x=>x[3]==='p')],['Purchases',T.filter(x=>x[3]==='c')]]:[[null,T]];
  for(const[h,X]of groups){if(!X.length)continue; if(h)c.push([L(40,h)]);c.push(H);for(const[d,t,a]of X){c.push([L(40,d),L(100,t),R(500,pr(a))]);tx.push(-a);}} choice='negative'; }
 const r=parseStatement([page(c)]); if(r.kind!=='statement')continue; let cs=1; let extra={}; if(type==='card'&&r.looksLikeCard){ const {chargesArePositive}=await import('../../src/verdict.js'); cs=chargesArePositive(r.txns,r.opening,r.closing,r.newestFirst)?-1:1; extra={cardChoice:'negative',cardSign:cs}; } else if(type==='card'){ (agg['card not seen as card']??=0); agg['card not seen as card']++; continue; }
 const v=judge(r,extra), got=r.txns.map(t=>Math.round(t.amount*cs*100)/100), want=tx.map(a=>Math.round(a*100)/100), ok=JSON.stringify(got)===JSON.stringify(want); const lab=type+' '+(o.signed??o.style)+(o.sec?' sections':'');
 if(v.kind==='good'){g++; if(!ok){w++;const k='GREEN-WRONG '+lab;agg[k]=(agg[k]||0)+1;(ex[k]??=[]).push({o,want,got,desc:r.txns.map(t=>t.description)});}else agg['green ok '+lab]=(agg['green ok '+lab]||0)+1;} else {const k=(ok?'false alarm ':'caught ')+lab+(ok?': '+v.text.slice(0,60):'');agg[k]=(agg[k]||0)+1;}
}
console.log({N,g,w});for(const[k,n]of Object.entries(agg).sort())console.log(n,k);for(const k in ex)for(const e of ex[k].slice(0,+process.argv[4]||2))console.log(k,JSON.stringify(e));

if (w) process.exitCode = 1;
