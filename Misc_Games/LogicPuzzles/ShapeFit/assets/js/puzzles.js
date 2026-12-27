(function(root){
'use strict';
const levels=['Beginner','Easy','Medium','Hard','Expert','Extreme'];
const ranges=[[3,5],[5,8],[8,12],[12,18],[18,25],[25,35]];
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function rng(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const norm=c=>{let x=Math.min(...c.map(p=>p[0])),y=Math.min(...c.map(p=>p[1]));return c.map(p=>[p[0]-x,p[1]-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])};
const rotate=c=>norm(c.map(([x,y])=>[-y,x]));
const key=c=>JSON.stringify(norm(c));
function orientation(c,r){for(let i=0;i<r%4;i++)c=rotate(c);return c}
function generate(seed,diff=2,options={},variant="rotation"){
 if(variant!=="fixed"&&variant!=="rotation")throw Error("Invalid puzzle mode.");
 const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],int=(a,b)=>a+Math.floor(random()*(b-a+1));
 const campaign=/^campaign-(?:fixed-)?v1-(\d+)$/.exec(String(seed)),range=ranges[diff],progress=campaign?((+campaign[1]-1)%50)/49:null;
 const n=options.count||(progress===null?int(...range):Math.round(range[0]+(range[1]-range[0])*progress)),shape=options.shape&&options.shape!=='Mixed'?options.shape:pick(['Square','Rectangle','Irregular','Irregular']);
 let w=options.width||Math.max(4,Math.round(Math.sqrt(n*(diff>=4?4.7:4.1)))),h=options.height||w;
 if(!options.width&&shape==='Rectangle'){w+=1;h=Math.max(3,h-1)}
 let mask=Array.from({length:w*h},(_,i)=>i);
 if(shape==='Irregular'){
   let cuts=Math.min(Math.floor(w*h*.16),Math.max(0,w*h-n*3));
   const corners=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]];
   for(let j=0;j<cuts;j++){let possible=mask.filter(i=>{let x=i%w,y=Math.floor(i/w);return dirs.filter(([dx,dy])=>x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&mask.includes((y+dy)*w+x+dx)).length<=2});
   if(!possible.length)break;possible.sort((a,b)=>Math.min(...corners.map(([x,y])=>Math.abs(a%w-x)+Math.abs(Math.floor(a/w)-y)))-Math.min(...corners.map(([x,y])=>Math.abs(b%w-x)+Math.abs(Math.floor(b/w)-y))));let cell=pick(possible.slice(0,Math.min(4,possible.length)));mask=mask.filter(i=>i!==cell)}
 }
 if(mask.length<n*2||mask.length>n*7)throw Error('Choose a board with 2–7 cells per piece.');
 const neighbors=i=>{let x=i%w,y=Math.floor(i/w);return dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&a<w&&b>=0&&b<h).map(([a,b])=>b*w+a)};
 let groups;
 for(let attempt=0;attempt<160;attempt++){
  let g=new Map(mask.map(i=>[i,[i]])),owner=new Map(mask.map(i=>[i,i]));
  while(g.size>n){
   let ids=[...g.keys()],min=Math.min(...ids.map(i=>g.get(i).length)), candidates=ids.filter(i=>g.get(i).length<=min+(random()<.22?1:0));
   let best=null;
   for(let k=0;k<candidates.length;k++){let id=candidates[(k+Math.floor(random()*candidates.length))%candidates.length],a=g.get(id),ns=[...new Set(a.flatMap(neighbors).map(i=>owner.get(i)).filter(j=>j!==undefined&&j!==id&&a.length+g.get(j).length<=7))];
    if(ns.length){ns.sort((u,v)=>g.get(u).length-g.get(v).length);best=[id,pick(ns.slice(0,Math.min(3,ns.length)))];break}}
   if(!best)break;
   const [a,b]=best, merged=g.get(a).concat(g.get(b));g.set(a,merged);g.delete(b);for(const i of merged)owner.set(i,a);
  }
  if(g.size===n&&[...g.values()].every(a=>a.length>=2)){groups=[...g.values()];break}
 }
 if(!groups){
  // Deterministic constructive fallback: a serpentine route gives connected pieces
  // for every feasible cell count, including unusually dense custom boards.
  let route=[];for(let y=0;y<h;y++){for(let j=0;j<w;j++){let x=y%2?w-1-j:j;route.push(y*w+x)}}
  if(shape==='Irregular')route=route.slice(0,mask.length);
  mask=route.slice().sort((a,b)=>a-b);groups=[];let at=0;
  for(let j=0;j<n;j++){let left=n-j-1,remaining=route.length-at,lo=Math.max(2,remaining-left*7),hi=Math.min(7,remaining-left*2),size=int(lo,hi);groups.push(route.slice(at,at+size));at+=size}
 }
 const pieces=groups.map((a,id)=>{let cells=a.map(i=>[i%w,Math.floor(i/w)]),x=Math.min(...cells.map(p=>p[0])),y=Math.min(...cells.map(p=>p[1])),sol=norm(cells),randomRotation=int(0,3),r=variant==="fixed"?0:randomRotation,base=orientation(sol,r);return{id,base,solution:{x,y,r:(4-r)%4},size:a.length}});
 for(let i=pieces.length-1;i>0;i--){let j=int(0,i);[pieces[i],pieces[j]]=[pieces[j],pieces[i]]}
 return {seed,diff,w,h,mask,pieces,shape,...(variant==="fixed"?{variant:"fixed"}:{})};
}
function occupied(puzzle,placements,except=-1){let out=new Map();for(const p of puzzle.pieces){let q=placements[p.id];if(!q||p.id===except)continue;for(const [x,y] of orientation(p.base,q.r))out.set((q.y+y)*puzzle.w+q.x+x,p.id)}return out}
function valid(puzzle,placements,id,q){let p=puzzle.pieces.find(p=>p.id===id);if(!p||!q||![q.x,q.y,q.r].every(Number.isInteger)||q.r<0||q.r>3||(puzzle.variant==="fixed"&&q.r!==0))return false;let occ=occupied(puzzle,placements,id),mask=new Set(puzzle.mask);return orientation(p.base,q.r).every(([x,y])=>{x+=q.x;y+=q.y;return x>=0&&x<puzzle.w&&y>=0&&y<puzzle.h&&mask.has(y*puzzle.w+x)&&!occ.has(y*puzzle.w+x)})}
function solved(puzzle,placements){return puzzle.pieces.every(p=>placements[p.id]&&valid(puzzle,placements,p.id,placements[p.id]))&&occupied(puzzle,placements).size===puzzle.mask.length}
const api={levels,ranges,rng,norm,rotate,orientation,key,generate,occupied,valid,solved};if(typeof module!=='undefined')module.exports=api;else root.Puzzles=api;
})(typeof window==='undefined'?globalThis:window);
