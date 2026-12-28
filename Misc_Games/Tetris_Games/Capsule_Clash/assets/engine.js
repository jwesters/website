(function(root){
'use strict';
const W=8,H=16, DIR=[[1,0],[0,1],[-1,0],[0,-1]];
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
function hash(s){let h=2166136261;for(let c of s){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
function empty(){return Array.from({length:H},()=>Array(W).fill(null))}
function copy(b){return b.map(r=>r.map(c=>c?{...c}:null))}
function cells(p){let [dx,dy]=DIR[p.d];return [[p.x,p.y,p.a],[p.x+dx,p.y+dy,p.b]]}
function valid(b,p){return cells(p).every(([x,y])=>x>=0&&x<W&&y>=0&&y<H&&!b[y][x])}
function move(b,p,dx,dy){let q={...p,x:p.x+dx,y:p.y+dy};return valid(b,q)?q:null}
function rotate(b,p,d){let kicks=[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1]];if(p.y===0&&(p.d+d+4)%4===3)kicks.push([0,1],[-1,1],[1,1]);for(let [x,y] of kicks){let q={...p,x:p.x+x,y:p.y+y,d:(p.d+d+4)%4};if(valid(b,q))return q}return null}
function drop(b,p){let q;while((q=move(b,p,0,1)))p=q;return p}
function scan(b){let hits=new Set(),runs=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=b[y][x];if(!c)continue;for(let [dx,dy] of [[1,0],[0,1]]){if(b[y-dy]?.[x-dx]?.c===c.c)continue;let a=[],xx=x,yy=y;while(b[yy]?.[xx]?.c===c.c){a.push(yy*W+xx);xx+=dx;yy+=dy}if(a.length>=4){runs++;a.forEach(i=>hits.add(i))}}}return {hits,runs}}
function gravity(b){let changed=false;for(let y=H-2;y>=0;y--)for(let x=0;x<W;x++){let c=b[y][x];if(!c||c.t)continue;let group=[[x,y,c]];if(c.link){let [dx,dy]=c.link,xx=x+dx,yy=y+dy,other=b[yy]?.[xx];if(other?.link&&other.link[0]===-dx&&other.link[1]===-dy)group.push([xx,yy,other]);else c.link=null}if(group.some(([xx,yy])=>yy+1>=H||(b[yy+1][xx]&&!group.some(([gx,gy])=>gx===xx&&gy===yy+1))))continue;group.forEach(([xx,yy])=>b[yy][xx]=null);group.forEach(([xx,yy,cc])=>b[yy+1][xx]=cc);changed=true}return changed}
function remove(b,hits){let targets=0;for(let i of hits){let x=i%W,y=i/W|0,c=b[y][x];if(!c)continue;if(c.t)targets++;if(c.link){let [dx,dy]=c.link,other=b[y+dy]?.[x+dx];if(other)other.link=null}b[y][x]=null}return targets}
function put(b,p){let [[x,y,a],[xx,yy,bb]]=cells(p);b[y][x]={c:a,t:false,link:[xx-x,yy-y]};b[yy][xx]={c:bb,t:false,link:[x-xx,y-yy]}}
function resolve(b){let score=0,targets=0,chain=0,runs=0,total=0;while(true){let s=scan(b);if(!s.hits.size)break;chain++;runs+=s.runs;total+=s.hits.size;let n=remove(b,s.hits);targets+=n;score+=(n*100+(s.hits.size-n)*20)*chain;while(gravity(b)){} }return {score,targets,chain,runs,total}}
function count(b){return b.flat().filter(c=>c?.t).length}
function fill(b,level,colors,random,amount){let n=amount??Math.min(64,4+level*3),top=Math.max(3,10-Math.floor(level/3));let tries=0;while(n>0&&tries++<5000){let x=Math.floor(random()*W),y=top+Math.floor(random()*(H-top));if(b[y][x])continue;let c=Math.floor(random()*colors);b[y][x]={c,t:true,link:null};if(scan(b).hits.size){b[y][x]=null;continue}n--}return n}
function makePiece(random,colors){return {x:3,y:0,d:0,a:Math.floor(random()*colors),b:Math.floor(random()*colors)}}
function garbage(b,n,colors,random){for(let i=0;i<n;i++){let cols=Array.from({length:W},(_,x)=>x).filter(x=>!b[0][x]);if(!cols.length)return false;let x=cols[Math.floor(random()*cols.length)],y=0;while(y+1<H&&!b[y+1][x])y++;b[y][x]={c:Math.floor(random()*colors),t:false,link:null}}return true}
function evaluate(b,p){let q=copy(b);put(q,p);let r=resolve(q),v=r.targets*150+r.total*10+r.chain*20;let heights=[],holes=0,adj=0;for(let x=0;x<W;x++){let top=H,seen=false;for(let y=0;y<H;y++){let c=q[y][x];if(c){if(!seen)top=y;seen=true;if(!c.t){for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(q[y+dy]?.[x+dx]?.c===c.c)adj+=2;}}else if(seen)holes++}heights.push(H-top)}v+=adj*2-holes*2.5-Math.max(...heights)*5-heights.reduce((a,b)=>a+b*b,0)*.20;for(let [x,y,c] of cells(p)){for(let [dx,dy] of [[0,1],[1,0],[-1,0]]){let count=0,xx=x+dx,yy=y+dy;while(b[yy]?.[xx]?.c===c){count++;xx+=dx;yy+=dy}v+=count*count*9}}return v}
function plan(b,p,difficulty,random,next){let queue=[{p,path:[]}],visited=new Set(),candidates=[];while(queue.length){let a=queue.shift(),k=a.p.x+','+a.p.y+','+a.p.d;if(visited.has(k))continue;visited.add(k);let landed=drop(b,a.p);let key=landed.x+','+landed.y+','+landed.d;if(!candidates.some(c=>c.key===key))candidates.push({key,path:a.path,landed,score:evaluate(b,landed)});for(let [act,q] of [['left',move(b,a.p,-1,0)],['right',move(b,a.p,1,0)],['cw',rotate(b,a.p,1)],['ccw',rotate(b,a.p,-1)]])if(q&&!visited.has(q.x+','+q.y+','+q.d))queue.push({p:q,path:[...a.path,act]})}
let noise={easy:115,medium:24,high:2}[difficulty]??20;candidates.forEach(c=>c.score+=random()*noise);candidates.sort((a,b)=>b.score-a.score);
if(difficulty==='high'&&next){for(let a of candidates.slice(0,7)){let q=copy(b);put(q,a.landed);resolve(q);if(!count(q)){a.score+=1000;continue}let best=-1000;for(let d=0;d<4;d++)for(let x=0;x<W;x++){let n={...next,x,y:d===3?1:0,d};if(valid(q,n))best=Math.max(best,evaluate(q,drop(q,n)))}a.score+=best*.60}candidates.sort((a,b)=>b.score-a.score)}
return [...(candidates[0]?.path??[]),'drop']}
root.CapsuleEngine={W,H,rng,hash,empty,copy,cells,valid,move,rotate,drop,scan,gravity,remove,put,resolve,count,fill,makePiece,garbage,plan};
})(typeof module==='object'?module.exports:window);
