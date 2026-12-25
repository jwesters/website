(function(root){
'use strict';
const cap=m=>m==='five'?15:10, maxBalls=m=>m==='five'?3:2;
function done(shots,mode,index){
 const n=cap(mode), a=shots.map(x=>x.v);
 if(index===9){if(mode==='five')return a.length>=3;if(a.length<2)return false;return a.length>=3 || (a[0]!==n&&a[0]+a[1]<n);}
 return a.length>=maxBalls(mode)||a.reduce((s,v)=>s+v,0)>=n;
}
function rackReset(shots,mode,index){if(!shots.length)return true;if(index!==9)return false; const n=cap(mode),a=shots.map(x=>x.v);
 return a.length===1?a[0]===n:a.length===2&&(a[0]===n?a[1]===n:a[0]+a[1]===n);
}
function tally(frames,mode,limit=10){
 const n=cap(mode);let cumulative=0,blocked=false,rows=[];
 frames.slice(0,limit).forEach((f,i)=>{
  const a=f.map(x=>x.v),sum=a.reduce((s,v)=>s+v,0),next=frames.slice(i+1).flat().map(x=>x.v);
  let value=null;
  if(done(f,mode,i===limit-1?9:i)){
   if(i===limit-1)value=sum;
   else if(a[0]===n){if(next.length>=2)value=n+next[0]+next[1];}
   else if(a.length>=2&&a[0]+a[1]===n){if(next.length)value=n+next[0];}
   else value=sum;
  }
  if(value===null)blocked=true; if(!blocked)cumulative+=value;
  rows.push({value,cum:blocked?null:cumulative});
 });
 return {rows,total:cumulative};
}
function marks(f,mode){const n=cap(mode);let rack=0;return f.map((s,i)=>{if(s.fresh)rack=0;let symbol=s.v===n&&s.fresh?'X':!s.fresh&&rack+s.v===n&&s.v>0&&(i!==2||f[0].v===n)?'/':s.v===0?'–':String(s.v);rack+=s.v;return symbol;});}
const api={cap,maxBalls,done,rackReset,tally,marks};if(typeof module!=='undefined')module.exports=api;else root.PinfallScore=api;
})(typeof window!=='undefined'?window:globalThis);
