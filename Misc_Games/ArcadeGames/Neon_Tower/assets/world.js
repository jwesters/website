/* Neon Tower 2.2: deterministic building geometry and encounters. */
'use strict';
window.NTWorld=(()=>{
 const T=32, TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), cell=p=>({x:Math.floor(p.x/T),y:Math.floor(p.y/T)}), center=(x,y)=>({x:(x+.5)*T,y:(y+.5)*T}), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), ad=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 function rng(seed){let a=seed>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
 const int=(r,a,b)=>Math.floor(r()*(b-a+1))+a,pick=(r,a)=>a[Math.floor(r()*a.length)],shuffle=(r,a)=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const mix=(a,b)=>{let x=(a^Math.imul(b,0x9e3779b1))>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return (x^(x>>>16))>>>0};
 const seedFor=(run,n)=>mix(run,n);
 const hashString=s=>{let h=2166136261;for(let c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
 const hex=n=>(n>>>0).toString(16).toUpperCase().padStart(8,'0');
 const tiers=[[5,12,15],[10,20,25],[20,30,40],[35,42,55],[50,56,70],[75,72,90],[100,90,110],[150,110,135],[200,150,175]];
 const limits=n=>tiers.find(t=>n<=t[0]).slice(1);
 const themeNames=['Residences','Offices','Nightclub','Restaurant','Storage','Hotel','Recreation','Executive','Service','Clinic'];
 const roomSets={
 'Residences':['living','bedroom','bathroom','kitchen','hall'],
 'Offices':['office','meeting','bathroom','office','hall'],
 'Nightclub':['club','bar','lounge','bathroom','hall'],
 'Restaurant':['dining','kitchen','bar','bathroom','storage'],
 'Storage':['storage','workshop','office','breakroom','hall'],
 'Hotel':['bedroom','bathroom','lounge','storage','hall'],
 'Recreation':['game','lounge','bathroom','bar','hall'],
 'Executive':['office','meeting','lounge','bathroom','game'],
 'Service':['workshop','storage','breakroom','bathroom','hall'],
 'Clinic':['clinic','office','bathroom','waiting','storage'],
 'Penthouse':['lounge','meeting','game','bathroom','hall']};
 // [name, width, height, canBreak, hit points]
 const catalog={
 table:[2,1,true,2],roundtable:[1,1,true,2],chair:[1,1,true,1],desk:[2,1,true,2],toilet:[1,1,false,4],sink:[1,1,false,4],tub:[2,1,false,4],bed:[2,1,true,2],sofa:[2,1,true,2],locker:[1,1,false,4],vending:[1,1,false,4],pool:[2,1,true,3],counter:[2,1,false,4],stove:[1,1,false,4],fridge:[1,1,false,4],crate:[1,1,true,1],cabinet:[1,1,true,2],plant:[1,1,true,1],partition:[1,1,true,2],monitor:[1,1,true,1],speaker:[1,1,true,2],arcade:[1,1,true,2],workbench:[2,1,true,3],exam:[2,1,true,2],rug:[1,1,false,0]};
 const furniture={living:['sofa','roundtable','plant','chair','cabinet'],bedroom:['bed','locker','plant','chair'],bathroom:['toilet','sink','tub','partition'],kitchen:['counter','stove','fridge','table','chair'],hall:['plant','vending','bench','locker'],office:['desk','chair','cabinet','partition','monitor'],meeting:['table','chair','plant','desk'],club:['speaker','sofa','roundtable','arcade'],bar:['counter','chair','fridge','roundtable'],lounge:['sofa','table','plant','chair'],dining:['table','chair','roundtable','counter'],storage:['crate','locker','cabinet','crate'],workshop:['workbench','crate','locker','chair'],breakroom:['vending','table','chair','fridge'],game:['pool','arcade','sofa','chair'],clinic:['exam','sink','cabinet','partition'],waiting:['chair','sofa','plant','vending']};
 catalog.bench=[2,1,true,2];
 const gunTypes=['pistol','revolver','shotgun','smg','rifle'];
 const meleeTypes=['bat','blade','pipe','crowbar','knife'];
 // The boss profile is shared by generation, combat, HUD and music routing.
 const BOSSES=Object.freeze({
  25:{name:'THE ENFORCER',kind:'enforcer',hp:3,color:'#ff9c58',style:'melee'},
  50:{name:'THE SENTINEL',kind:'sentinel',hp:4,color:'#69cfff',style:'gun'},
  75:{name:'THE HELLHOUND',kind:'hellhound',hp:5,color:'#fd5c8e',style:'melee'},
  100:{name:'THE EXECUTIONER',kind:'executioner',hp:6,color:'#c7a1ff',style:'gun'},
  125:{name:'THE BULWARK',kind:'bulwark',hp:7,color:'#e4c875',style:'gun'},
  150:{name:'THE PHANTOM',kind:'phantom',hp:8,color:'#81e8d9',style:'gun'},
  175:{name:'THE OVERSEER',kind:'overseer',hp:9,color:'#ff8cc4',style:'gun'},
  200:{name:'THE WARDEN',kind:'warden',hp:10,color:'#ff687e',style:'gun'}
 });
 const heavyChance=n=>n<10?0:n<25?.05:Math.min(.40,.10+Math.max(0,Math.floor(n/25)-1)*.05);
 const isHeavy=(type,seed,n)=>type!=='dog'&&type!=='boss'&&rng(mix(seed,0x48ea))()<heavyChance(n);
 function dimensions(r,level){if(level===200)return [5,4];let [cap]=limits(level), target=Math.min(cap,Math.max(7,Math.round(cap*(.70+r()*.30))));if(level<=5)target=Math.min(target,8+Math.floor(level/2));let c=Math.max(3,Math.floor(Math.sqrt(target*(1.05+r()*.25)))), rr=Math.max(2,Math.floor(target/c));while((c+1)*rr<=cap&&c*rr<target-2)c++;while(c*rr>cap)rr--;return [c,rr]}
 function build(seed,level){
  const r=rng(mix(seed,0x21bd)),[c0,r0]=dimensions(r,level),target=c0*r0,bossFloor=level===200,theme=bossFloor?'Penthouse':themeNames[(Math.floor((level-1)/3)+int(r,0,themeNames.length-1))%themeNames.length],milestone=level%5===0;
  // Grow contiguous polyomino chambers over one shared footprint. There are no
  // rectangular room allocations or filled corner cut-outs.
  const U=4,N=Math.max(32,Math.ceil(target*4.4)),gx=Math.max(6,Math.ceil(Math.sqrt(N)*(1.04+r()*.24))),gy=Math.max(5,Math.ceil(N/gx)),dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>y*gx+x;
  let owner=Array.from({length:gy},()=>Array(gx).fill(-1)),active=()=>{let a=[];for(let y=0;y<gy;y++)for(let x=0;x<gx;x++)if(owner[y][x]!==-2)a.push({x,y});return a};
  // Clip footprint corners and recess entire sides; exterior void stays void.
  for(let corner=0;corner<4;corner++){let deep=int(r,1,Math.max(1,Math.min(4,Math.floor(Math.min(gx,gy)/3)))),wide=int(r,1,Math.max(1,Math.min(4,Math.floor(Math.min(gx,gy)/3))));for(let yy=0;yy<deep;yy++)for(let xx=0;xx<wide;xx++)if((xx+yy<Math.max(deep,wide))||r()<.20){let x=corner%2?gx-1-xx:xx,y=corner>=2?gy-1-yy:yy;owner[y][x]=-2}}
  for(let j=0;j<2+(gx>12?2:0);j++){let side=int(r,0,3),len=int(r,1,Math.max(1,Math.min(4,(side<2?gy:gx)-4))),depth=int(r,1,Math.max(1,Math.min(2,Math.floor(Math.min(gx,gy)/4)))),off=int(r,2,Math.max(2,(side<2?gy:gx)-len-2));for(let a=0;a<len;a++)for(let b=0;b<depth;b++){let x=side===0?b:side===1?gx-1-b:off+a,y=side===2?b:side===3?gy-1-b:off+a;owner[y][x]=-2}}
  // Retain only the connected main footprint (rare touching exterior notches).
  let list=active(),main=list.reduce((p,q)=>Math.hypot(q.x-gx/2,q.y-gy/2)<Math.hypot(p.x-gx/2,p.y-gy/2)?q:p,list[0]),flood=[main],seen=new Set([key(main.x,main.y)]);for(let i=0;i<flood.length;i++){let p=flood[i];for(let [dx,dy] of dirs){let x=p.x+dx,y=p.y+dy;if(owner[y]?.[x]===-1&&!seen.has(key(x,y))){seen.add(key(x,y));flood.push({x,y})}}}for(let p of list)if(!seen.has(key(p.x,p.y)))owner[p.y][p.x]=-2;list=active();
  let groups=[],seeds=[],roomN=Math.min(target,Math.floor(list.length/2));
  function claim(id,p){owner[p.y][p.x]=id;groups[id].push(p)}
  function newGroup(p){let id=groups.length;groups.push([]);seeds.push(p);claim(id,p);return id}
  let arenaId=-1;if(bossFloor){let p=main;arenaId=newGroup(p);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(owner[p.y+dy]?.[p.x+dx]===-1)claim(arenaId,{x:p.x+dx,y:p.y+dy})}
  if(!groups.length)newGroup(pick(r,list));
  // Space the seeds apart, then let each region grow outward with a stochastic
  // frontier. Room boundaries come from adjacent regions, not a fixed grid.
  let minD=new Map(list.map(p=>[key(p.x,p.y),Infinity]));
  function distanceUpdate(p){for(let q of list){let k=key(q.x,q.y),d=Math.abs(q.x-p.x)+Math.abs(q.y-p.y);if(d<minD.get(k))minD.set(k,d)}}
  for(let p of seeds)distanceUpdate(p);
  while(groups.length<roomN){let best=null,score=-Infinity;for(let p of list){if(owner[p.y][p.x]!==-1)continue;let s=minD.get(key(p.x,p.y))+r()*.95;if(s>score){score=s;best=p}}if(!best)break;newGroup(best);distanceUpdate(best)}
  let remaining=list.filter(p=>owner[p.y][p.x]===-1).length,ids=groups.map((_,i)=>i);
  while(remaining){let added=0;for(let id of shuffle(r,ids.slice())){let frontier=new Map();for(let p of groups[id])for(let [dx,dy] of dirs){let x=p.x+dx,y=p.y+dy;if(owner[y]?.[x]===-1){let k=key(x,y),q=frontier.get(k);frontier.set(k,{x,y,t:(q?.t||0)+1})}}if(!frontier.size)continue;let candidates=Array.from(frontier.values()),best=null,bestVal=-Infinity;for(let p of candidates){let s=r()*1.6+(p.t===1?.65:0)+(groups[id].length<3?.45:0);if(s>bestVal){bestVal=s;best=p}}claim(id,{x:best.x,y:best.y});remaining--;added++}if(!added)break}
  let w=gx*U+1,h=gy*U+1,tiles=Array.from({length:h},()=>Array(w).fill(5)),roomAt=Array.from({length:h},()=>Array(w).fill(-1)),rooms=[],doors=[],windows=[],objects=[],decoration=[],cameras=[];
  const setFloor=(x,y,id)=>{tiles[y][x]=0;roomAt[y][x]=id},setWall=(x,y)=>{if(tiles[y][x]===5)tiles[y][x]=1};
  for(let id=0;id<groups.length;id++)for(let p of groups[id]){let x=p.x*U,y=p.y*U;for(let dy=0;dy<=U;dy++)for(let dx=0;dx<=U;dx++){if(dx===0||dy===0||dx===U||dy===U)setWall(x+dx,y+dy);else setFloor(x+dx,y+dy,id)}}
  for(let id=0;id<groups.length;id++)for(let p of groups[id]){let x=p.x*U,y=p.y*U;if(owner[p.y]?.[p.x+1]===id)for(let k=1;k<U;k++)setFloor(x+U,y+k,id);if(owner[p.y+1]?.[p.x]===id)for(let k=1;k<U;k++)setFloor(x+k,y+U,id);if(owner[p.y]?.[p.x+1]===id&&owner[p.y+1]?.[p.x]===id&&owner[p.y+1]?.[p.x+1]===id)setFloor(x+U,y+U,id)}
  // Three-of-four identical chamber corners become floor as well. This avoids
  // little isolated square columns at the inside crook of an L-shaped room.
  for(let y=1;y<gy;y++)for(let x=1;x<gx;x++){let a=[owner[y-1][x-1],owner[y-1][x],owner[y][x-1],owner[y][x]],id=a.find(v=>v>=0&&a.filter(q=>q===v).length>=3);if(id!==undefined&&a.every(q=>q===id||q===-2))setFloor(x*U,y*U,id)}
  for(let id=0;id<groups.length;id++){let g=groups[id],minX=Math.min(...g.map(p=>p.x)),maxX=Math.max(...g.map(p=>p.x)),minY=Math.min(...g.map(p=>p.y)),maxY=Math.max(...g.map(p=>p.y)),sx=maxX-minX+1,sy=maxY-minY+1,s=seeds[id],rectangle=sx*sy===g.length,shape=rectangle?(sx===1||sy===1?'corridor':'rectangle'):g.length===3?'L':g.length===4?'offset':'organic',type=(g.length<=2&&r()<.65||Math.max(sx,sy)>=4&&Math.min(sx,sy)===1)?'hall':pick(r,roomSets[theme]);
    rooms.push({id,rx:s.x,ry:s.y,x:minX*U+1,y:minY*U+1,w:sx*U-1,h:sy*U-1,cx:s.x*U+2,cy:s.y*U+2,type,shape,links:[],cells:[],macro:g.slice()})}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let id=roomAt[y][x];if(id>=0)rooms[id].cells.push({x,y})}
  // Partition walls remain one tile thick. Connect shared seams via doors or
  // wide open arches, and use windows along other sections of the same seam.
  let edgeMap=new Map(),outer=rooms.map(()=>[]);
  const edge=(a,b,p)=>{let k=Math.min(a,b)+':'+Math.max(a,b);if(!edgeMap.has(k))edgeMap.set(k,{a:Math.min(a,b),b:Math.max(a,b),candidates:[]});edgeMap.get(k).candidates.push(p)};
  for(let y=0;y<gy;y++)for(let x=0;x<gx;x++){let id=owner[y][x];if(id<0)continue;for(let [dx,dy] of dirs){let other=owner[y+dy]?.[x+dx]??-2,axis=dx?'x':'y';if(other===id)continue;if(other>=0&&!(dx===1||dy===1))continue;for(let i=1;i<U;i++){let px=dx?(x+(dx>0?1:0))*U:x*U+i,py=dy?(y+(dy>0?1:0))*U:y*U+i;if(tiles[py][px]!==1)continue;let p={x:px,y:py,axis};if(other>=0)edge(id,other,p);else outer[id].push(p)}}}
  let edges=shuffle(r,Array.from(edgeMap.values())),parents=rooms.map((_,i)=>i),protectedCells=new Set(),opened=[];
  function find(i){while(parents[i]!==i)i=parents[i];return i}
  function protect(x,y){protectedCells.add(y*w+x)}
  function protectSeam(p){if(p.axis==='x'){protect(p.x-1,p.y);protect(p.x+1,p.y)}else{protect(p.x,p.y-1);protect(p.x,p.y+1)}}
  function open(p,isDoor){tiles[p.y][p.x]=isDoor?2:0;opened.push(p);protectSeam(p);if(isDoor)doors.push({...p,open:false,broken:false})}
  function connect(e){let c=e.candidates.filter(p=>tiles[p.y][p.x]===1);if(!c.length)return;let p=pick(r,c),isDoor=r()<.54;open(p,isDoor);if(!isDoor&&r()<.7){let nearby=c.filter(q=>q.axis===p.axis&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)===1);if(nearby.length)open(pick(r,nearby),false)}
    rooms[e.a].links.push(e.b);rooms[e.b].links.push(e.a);
    let alt=c.filter(q=>tiles[q.y][q.x]===1&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)>3);if(alt.length&&r()<.24)open(pick(r,alt),r()<.58);
  }
  let extra=[];for(let e of edges){let a=find(e.a),b=find(e.b);if(a!==b){parents[a]=b;connect(e)}else extra.push(e)}for(let e of extra)if(r()<.43)connect(e);
  for(let e of edges){let c=e.candidates.filter(p=>tiles[p.y][p.x]===1&&!opened.some(q=>Math.abs(q.x-p.x)+Math.abs(q.y-p.y)<2));if(c.length&&r()<.60){let p=pick(r,c);tiles[p.y][p.x]=4;windows.push({...p,external:false,broken:false});protectSeam(p)}}
  for(let room of rooms){let c=outer[room.id].filter(p=>tiles[p.y][p.x]===1);if(c.length&&r()<.82){let p=pick(r,c);tiles[p.y][p.x]=4;windows.push({...p,external:true,broken:false});protectSeam(p);if(c.length>9&&r()<.38){let near=c.filter(q=>tiles[q.y][q.x]===1&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)>3);if(near.length){let q=pick(r,near);tiles[q.y][q.x]=4;windows.push({...q,external:true,broken:false});protectSeam(q)}}}}
  let candidates=rooms.filter(a=>a.id!==arenaId&&outer[a.id].length&&a.cells.length>=18);if(!candidates.length)candidates=rooms.filter(a=>a.id!==arenaId);let start=pick(r,candidates),d=Array(rooms.length).fill(-1),q=[start.id];d[start.id]=0;for(let i=0;i<q.length;i++)for(let b of rooms[q[i]].links)if(d[b]<0){d[b]=d[q[i]]+1;q.push(b)}let exitCandidates=rooms.filter(a=>a.id!==arenaId&&a.id!==start.id);let far=Math.max(...exitCandidates.map(a=>d[a.id]));let exit=pick(r,exitCandidates.filter(a=>d[a.id]===far));
  let entry=center(start.cx,start.cy),finish=center(exit.cx,exit.cy),arena=arenaId>=0?rooms[arenaId]:null;start.type='entry';exit.type='elevator';if(arena)arena.type='arena';
  for(let room of rooms){protect(room.cx,room.cy);if(room===start||room===exit||room===arena)for(let yy=-1;yy<2;yy++)for(let xx=-1;xx<2;xx++)protect(room.cx+xx,room.cy+yy)}
  // Real room furnishing: wall fixtures are flush to a wall, not randomly
  // scattered. Each placement is rejected if it blocks any reachable area.
  const wallOnly=new Set(['toilet','sink','tub','bed','sofa','locker','vending','counter','stove','fridge','cabinet','plant','speaker','arcade','workbench','monitor','bench']);
  const solid=(x,y)=>tiles[y]?.[x]===1;
  function connected(room){let first=room.cells.find(p=>tiles[p.y][p.x]===0);if(!first)return false;let allowed=room.cells.filter(p=>tiles[p.y][p.x]===0).length,seen=new Set([first.y*w+first.x]),q=[first];for(let i=0;i<q.length;i++)for(let [dx,dy] of dirs){let x=q[i].x+dx,y=q[i].y+dy,k=y*w+x;if(roomAt[y]?.[x]===room.id&&tiles[y][x]===0&&!seen.has(k)){seen.add(k);q.push({x,y})}}return q.length===allowed}
  function locate(room,type){let f=catalog[type];if(!f)return false;let proposals=[],mustWall=wallOnly.has(type),chairs=type==='chair',tableObjs=objects.filter(o=>o.room===room.id&&['table','roundtable','desk','pool','workbench','counter'].includes(o.type));if(chairs&&!tableObjs.length)return false;
   for(let p of room.cells)for(let rot=0;rot<4;rot++){if(!mustWall&&rot>1&&f[0]===f[1])continue;let ww=rot%2?f[1]:f[0],hh=rot%2?f[0]:f[1];
    let area=[];for(let yy=p.y;yy<p.y+hh;yy++)for(let xx=p.x;xx<p.x+ww;xx++)area.push({x:xx,y:yy});if(area.some(c=>roomAt[c.y]?.[c.x]!==room.id||tiles[c.y][c.x]!==0||protectedCells.has(c.y*w+c.x)))continue;
    // Most objects have their back at local north; beds have the head at west.
    let back=(rot+(type==='bed'?3:0))%4,side=back===0?Array.from({length:ww},(_,i)=>({x:p.x+i,y:p.y-1})):back===1?Array.from({length:hh},(_,i)=>({x:p.x+ww,y:p.y+i})):back===2?Array.from({length:ww},(_,i)=>({x:p.x+i,y:p.y+hh})):Array.from({length:hh},(_,i)=>({x:p.x-1,y:p.y+i}));
    let flush=side.every(c=>solid(c.x,c.y));if(mustWall&&!flush)continue;
    let adjacent=tableObjs.some(o=>area.some(c=>o.cells.some(q=>Math.abs(q.x-c.x)+Math.abs(q.y-c.y)===1)));if(chairs&&!adjacent)continue;
    let score=r()*1.5+(flush?.6:0)+(chairs&&adjacent?2:0);if(['table','roundtable','pool'].includes(type))score+=!flush?.35:0;
    proposals.push({p,rot,ww,hh,area,score,back})
   }
   proposals.sort((a,b)=>b.score-a.score);
   for(let c of proposals.slice(0,80)){for(let p of c.area)tiles[p.y][p.x]=3;if(!connected(room)){for(let p of c.area)tiles[p.y][p.x]=0;continue}objects.push({id:objects.length,room:room.id,x:c.p.x,y:c.p.y,w:c.ww,h:c.hh,type,rot:!!(c.rot%2),rotation:c.rot*Math.PI/2,back:c.back,breakable:f[2],hp:f[3],broken:false,cells:c.area});return true}return false
  }
  for(let room of rooms){
    if(room===start||room===exit||room===arena){decoration.push({x:room.cx,y:room.cy,type:room===arena?'arena':'threshold'});continue}
    let size=room.cells.length,kinds=furniture[room.type]||furniture.hall,recipe=room.type==='bathroom'?['toilet','sink',...(size>38?['tub']:[])]:room.type==='bedroom'?['bed','locker','plant']:room.type==='kitchen'?['counter','stove','fridge','table','chair']:room.type==='office'?['desk','chair','cabinet',...(size>44?['partition']:[])]:room.type==='meeting'?['table','chair','chair','plant']:room.type==='living'?['sofa','roundtable','chair','plant']:room.type==='game'?['pool','arcade','sofa']:room.type==='dining'?['table','chair','chair','counter']:room.type==='clinic'?['exam','sink','cabinet']:room.type==='hall'?(r()<.55?[]:[pick(r,['plant','vending','locker'])]):[kinds[0],...shuffle(r,kinds.slice(1)).slice(0,3)];
    let max=Math.max(1,Math.min(6,Math.floor(size/7)));for(let type of recipe.slice(0,max))locate(room,type);
    if(size>28&&r()<.36&&!['bathroom','kitchen','hall','storage'].includes(room.type))decoration.push({x:room.cx,y:room.cy,type:'rug',variant:int(r,0,3)});
    if(level>=4&&r()<Math.min(.35,.1+level*.0012)&&size>14){let spots=room.cells.filter(p=>tiles[p.y][p.x]===0&&dirs.some(([dx,dy])=>tiles[p.y+dy]?.[p.x+dx]===1));if(spots.length){let p=pick(r,spots);cameras.push({id:cameras.length,...center(p.x,p.y),dir:angle(center(p.x,p.y),center(room.cx,room.cy)),room:room.id,phase:r()*TAU})}}
  }
  let walk=rooms.map(room=>room.cells.filter(p=>tiles[p.y][p.x]===0));
  return {seed,level,w,h,tiles,roomAt,rooms,doors,windows,objects,decoration,cameras,entry,finish,startId:start.id,exitId:exit.id,arenaId,walk,theme,milestone};
 }
 function encounters(base,descending=false,difficulty='normal',plus=false){
   const r=rng(mix(base.seed,descending?0xde5c:0xa5ce)),level=base.level,bossProfile=descending?null:BOSSES[level]||null,bossFloor=!!bossProfile,[,cap]=limits(level),diff=difficulty==='easy'?.78:difficulty==='hard'?1.18:1;
   // The building mask is identical on the descent; only the encounters change.
   let entry=descending?base.finish:base.entry,finish=descending?base.entry:base.finish,startId=descending?base.exitId:base.startId,exitId=descending?base.startId:base.exitId;
   let bossRoomId=-1;
   if(bossFloor){
      if(base.arenaId>=0)bossRoomId=base.arenaId;
      else{
        let all=base.rooms.filter(room=>room.id!==startId&&room.id!==exitId);
        // Choose a spacious combat chamber, not a toilet, kitchenette or narrow hallway.
        let preferred=all.filter(room=>!['bathroom','kitchen','clinic','bedroom','hall'].includes(room.type)&&base.walk[room.id].length>=25);
        bossRoomId=(preferred.length?preferred:all).sort((a,b)=>base.walk[b.id].length-base.walk[a.id].length||dist(center(b.cx,b.cy),entry)-dist(center(a.cx,a.cy),entry)||a.id-b.id)[0].id;
      }
   }
   let eligible=base.rooms.filter(room=>room.id!==startId&&room.id!==base.arenaId&&room.id!==bossRoomId),organised=shuffle(r,eligible.slice());
   let occupied=organised.slice(0,Math.max(1,Math.floor(organised.length*(bossFloor?.52:.67+(descending?.1:0)+r()*.12))));
   let available=occupied.map(room=>shuffle(r,base.walk[room.id].filter(p=>!(room.id===exitId&&Math.abs(p.x-room.cx)+Math.abs(p.y-room.cy)<=1)&&dist(center(p.x,p.y),entry)>70).slice()));
   let total=bossFloor?Math.min(cap-1,12+Math.floor(level/25)):Math.min(cap,Math.max(4,Math.round((Math.min(cap,4+level*1.2)+base.rooms.length*.30)*(base.milestone?1.10:1)*diff*(descending?1.16:1)*(plus?1.14:1))));
   let enemies=[],pickups=[],spawned=new Set();
   function add(p,room,type,extra={}){let pos=center(p.x,p.y);let e={...pos,id:enemies.length,room:room.id,type,dir:r()*TAU,patrolDelay:r()*1.7,seed:int(r,0,0x7fffffff),stationary:type!=='dog'&&r()<.18,...extra};e.heavy=isHeavy(type,e.seed,level);enemies.push(e);spawned.add(p.y*base.w+p.x)}
   for(let i=0,tries=0;enemies.length<total&&tries<available.length*(total+2)&&available.some(a=>a.length);tries++,i++){let index=i%available.length,c=available[index];if(!c.length)continue;let p=c.pop(),room=occupied[index],dogChance=level>=3?Math.min(.23,.065+level*.0014+(descending?.07:0)):0,gunChance=Math.min(.70,.28+level*.003),v=r(),type;
      if(v<dogChance)type='dog';else if(v<dogChance+gunChance)type=level<3?'pistol':pick(r,level<8?gunTypes.slice(0,3):gunTypes);else type=pick(r,meleeTypes);
      add(p,room,type);
   }
   if(bossFloor){let room=base.rooms[bossRoomId];add({x:room.cx,y:room.cy},room,'boss',{stationary:false,bossKind:bossProfile.kind,bossName:bossProfile.name,maxHp:bossProfile.hp,bossColor:bossProfile.color,attackStyle:bossProfile.style})}
   let entryRoom=base.rooms[startId],spare=base.walk[startId].find(p=>dist(center(p.x,p.y),entry)>20&&dist(center(p.x,p.y),entry)<75);if(spare)pickups.push({...center(spare.x,spare.y),type:'bat'});
   for(let room of shuffle(r,eligible.slice()).slice(0,Math.min(32,4+Math.floor(base.rooms.length*.22)))){let options=base.walk[room.id].filter(p=>!spawned.has(p.y*base.w+p.x)&&!(room.id===exitId&&p.x===room.cx&&p.y===room.cy));if(options.length){let p=pick(r,options);pickups.push({...center(p.x,p.y),type:pick(r,descending?[...meleeTypes,...meleeTypes,...gunTypes]:[...meleeTypes,...gunTypes])})}}
   return{entry,finish,startId,exitId,enemies,pickups,bossFloor,bossRoomId,bossProfile};
 }
 function generateFloor(seed,level,descending=false,difficulty='normal',plus=false){let base=build(seed,level);return {...base,...encounters(base,descending,difficulty,plus),descending}}
 return{T,TAU,clamp,cell,center,dist,angle,ad,rng,int,pick,shuffle,mix,seedFor,hashString,hex,limits,generateFloor,build,encounters,gunTypes,meleeTypes,BOSSES,heavyChance,isHeavy};
})();
