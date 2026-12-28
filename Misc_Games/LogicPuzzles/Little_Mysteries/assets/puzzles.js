(function(root){
"use strict";
const Data=root.SceneData||(typeof require!=="undefined"?require("./scene-data.js"):null),themes=Data.themes,items=Data.items;
// Retain the original shuffle length to preserve existing seeded layouts.
const legacyNames=["Avery","Blake","Casey","Drew","Ellis","Finley","Harper","Jamie","Jordan","Kai","Morgan","Quinn","Reese","Riley","Robin","Sage","Taylor","Alex","Sam","Charlie","Emery","Parker","Skyler","Rowan","Cameron","Jules","Noah","Mia","Leo","Zoe","Nora","Owen","Ivy","Luca","Ada","Theo","Nina","Miles","Tessa","Eli","Jasper","Lena"];
const namesByLetter={
 A:"Andrew Alison Avery Amelia Adam Ava Aaron Alice Adrian Abigail Alex Anika Audrey Arjun Anna Asher Aisha Anthony April Aiden Alicia Arthur Amara Andy".split(" "),
 B:"Brett Brooke Blake Bella Ben Bethany Brandon Brianna Bradley Bridget Bonnie Bailey Bennett Beatrice Benjamin Bianca Brody Brynn Brendan Blair Barbara Beau Bilal Beth".split(" "),
 C:"Charlie Chloe Carter Clara Caleb Camille Cameron Casey Connor Cora Colin Celeste Cole Cynthia Calvin Cecilia Christian Carmen Cody Cassandra Carson Claire Chris Callie".split(" "),
 D:"Daniel Diana Drew Daisy David Danielle Dylan Delilah Dominic Daphne Dean Deborah Derek Demi Devin Daria Damian Darcy Darius Denise Dale Devon Desmond Dora".split(" "),
 E:"Ethan Emma Ellis Ella Elijah Emily Evan Evelyn Eric Elise Eli Elena Elliot Eva Edward Erin Ezra Esme Esteban Esther Edmond Eliza Eden Emmett".split(" "),
 F:"Finn Fiona Felix Freya Francis Faith Franklin Farah Frederick Flora Finley Faye Fabian Frances Felipe Fatima Forrest Felicity Fletcher Fern Franco Florence Fraser Frida".split(" "),
 G:"Gabriel Grace Gavin Gemma George Gloria Gideon Gabriella Grant Georgia Graham Giselle Griffin Gwen Garrett Genevieve Gus Gwendolyn Greg Greta Gordon Gayle Gael Goldie".split(" "),
 V:"Victor Violet Vincent Valerie Vanessa Vera Vivian Vikram Victoria Vaughn Valentina Vance Viola Veronica Valentin Vida Vivienne Vince Veda Vikas Venus Vernon Valerio Vanya".split(" ")
};
const colors=["#a65a53","#527789","#8d7037","#846c9d","#5f8963","#aa6946","#377d78","#a34f79"];
const occupied=Object.keys(items).filter(k=>items[k].usable),blocked=Object.keys(items).filter(k=>!items[k].usable);
const row=(i,n)=>Math.floor(i/n),col=(i,n)=>i%n, compatible=(a,b,n)=>row(a,n)!==row(b,n)&&col(a,n)!==col(b,n);
const coord=(i,n)=>String.fromCharCode(65+col(i,n))+(row(i,n)+1);
function hash(s){let h=2166136261;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function random(seed){let a=hash(seed);return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pick=(a,r)=>a[Math.floor(r()*a.length)],range=n=>Array.from({length:n},(_,i)=>i);
function neighbors(x,n){return [[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>[row(x,n)+a,col(x,n)+b]).filter(([a,b])=>a>=0&&b>=0&&a<n&&b<n).map(([a,b])=>a*n+b)}
function mapRooms(n,r,layout){
 const connected=(a,k,min=3)=>{let all=range(a.length).filter(i=>a[i]===k);if(all.length<min)return false;let found=new Set([all[0]]),todo=[all[0]];while(todo.length){for(let y of neighbors(todo.pop(),n))if(a[y]===k&&!found.has(y)){found.add(y);todo.push(y)}}return all.length===found.size};
 if(n>=5&&layout==="street"){
  let horizontal=r()<.5,middle=pick([2,n-3],r),split=pick([2,n-2],r),five=n>=6&&r()<.65;
  let a=range(n*n).map(i=>{let u=horizontal?row(i,n):col(i,n),v=horizontal?col(i,n):row(i,n);return u===middle?0:u<middle?(v<split?1:2):five?(v<split?3:4):3});
  if(range(Math.max(...a)+1).every(k=>connected(a,k)))return a
 }
 if(n>=5&&(layout==="organic"||r()<.27)){
  let k=n>=7?5:n===6&&r()<.55?5:4,origins=[0,n-1,n*(n-1),n*n-1];if(k===5)origins.push(Math.floor(n/2)*n+Math.floor(n/2));
  origins=shuffle(origins,r);let a=range(n*n).map(()=>-1),size=range(k).map(()=>1);origins.forEach((x,i)=>a[x]=i);
  for(let q=origins.length;q<n*n;q++){
   let options=range(k).map(i=>({i,candidates:range(n*n).filter(x=>a[x]===-1&&neighbors(x,n).some(y=>a[y]===i))})).filter(o=>o.candidates.length);
   let min=Math.min(...options.map(o=>size[o.i])),o=pick(options.filter(o=>size[o.i]<=min+1),r);if(!o)break;
   let compact=o.candidates.map(x=>({x,score:neighbors(x,n).filter(y=>a[y]===o.i).length+r()})).sort((a,b)=>b.score-a.score);
   a[compact[0].x]=o.i;size[o.i]++;
  }
  if(!a.includes(-1)&&range(k).every(i=>connected(a,i)))return a
 }
 let sr=n===4?2:pick([2,n-2,Math.floor(n/2)],r),sc=n===4?2:pick([2,n-2,Math.floor(n/2)],r);
 let z=range(n*n).map(i=>(row(i,n)>=sr?2:0)+(col(i,n)>=sc?1:0));
 if(n>=5){for(let q=0;q<n*4;q++){let x=pick(range(n*n),r),a=z[x],choices=neighbors(x,n).map(y=>z[y]).filter(k=>k!==a);if(!choices.length)continue;let b=pick(choices,r);z[x]=b;if(!connected(z,a)||!connected(z,b))z[x]=a;if(q>3&&r()<.18)break}}
 if(n>=6&&r()<.7){let horizontal=r()<.5,line=pick(n>=7?[Math.floor(n/2)-1,Math.floor(n/2)]:[2,3],r),start=pick([0,1,2],r),end=Math.min(n-1,start+3),old=z.slice();for(let j=start;j<=end;j++)z[horizontal?line*n+j:j*n+line]=4;if(!range(4).every(k=>connected(z,k)))z=old}
 return z
}
function furnish(cells,n,solution,profiles,r){
 const isSolution=new Set(solution),objects=[],used=new Set(),counts=new Map(),allCounts=new Map();
 function balanced(types,room){if(!types.length)return "floor";let scores=types.map(t=>({t,v:(counts.get(room+":"+t)||0)*2+(allCounts.get(t)||0)*.55+r()*1.7}));scores.sort((a,b)=>a.v-b.v);return scores[0].t}
 cells.forEach((c,i)=>{let profile=profiles[c.room],v=r();c.type=isSolution.has(i)?v<.42?"floor":pick(profile.usable,r):v<.24?"floor":v<.47?pick(profile.usable,r):pick(profile.blocked,r)});
 function idsFor(x,w,h){if(col(x,n)+w>n||row(x,n)+h>n)return null;return range(h).flatMap(y=>range(w).map(z=>x+y*n+z))}
 function add(x,w,h,type){
  let ids=idsFor(x,w,h),id=objects.length,room=cells[x].room;
  objects.push({id,x,w,h,type,room,variant:Math.floor(r()*16)});
  counts.set(room+":"+type,(counts.get(room+":"+type)||0)+1);allCounts.set(type,(allCounts.get(type)||0)+1);
  ids.forEach(i=>{cells[i].type=type;cells[i].object=id;used.add(i)})
 }
 // Reserve iconic props specific to the setting: animals, pianos, golf flags, vehicles, etc.
 const signature={music:["piano","stand","guitar"],stage:["drums","piano"],zoo:["elephant","zebra","giraffe"],safari:["giraffe","lion","zebra","elephant"],penguins:["penguin","pond"],reptile:["tortoise","pond"],golf:["flag","bag","bunker"],fairway:["bunker","cart","flag"],clubhouse:["bag","locker"],street:["car","truck","bike"],plaza:["fountain","statue","booth"],shop:["display","counter","shelf"],library:["shelf"],gallery:["display","statue"],kitchen:["stove","sink"],food:["table","counter"],bedroom:["bed"],warehouse:["crate","conveyor"],gym:["treadmill","weights"],court:["ballrack","track"],beach:["umbrella","surfboard"],dock:["boat"],campsite:["tent","campfire"],observatory:["telescope"],lab:["microscope"],garden:["tree","flower","pond"],art:["easel","sculpture"],station:["sign","counter"]};
 for(let k=0;k<profiles.length;k++){
  let pr=profiles[k],list=signature[pr.key];if(!list)continue;
  let available=range(cells.length).filter(i=>cells[i].room===k&&!isSolution.has(i)&&!used.has(i));if(!available.length)continue;
  let roomName=pr.name.toLowerCase(),primary=roomName.includes("piano")?"piano":roomName.includes("drum")?"drums":roomName.includes("putting")?"flag":roomName.includes("penguin")?"penguin":roomName.includes("tortoise")?"tortoise":null;
  let possible=primary&&pr.blocked.includes(primary)?[primary]:list.filter(t=>pr.blocked.includes(t));
  if(!possible.length)continue;
  let t=balanced(possible,k);
  let shapes=items[t].square&&n>=5?[[2,2],[2,1],[1,2],[1,1]]:items[t].span?shuffle([[2,1],[1,2]],r).concat([[1,1]]):[[1,1]];
  let done=false;
  for(let [w,h] of shapes){let opts=shuffle(available,r).filter(x=>{let ids=idsFor(x,w,h);return ids&&ids.every(i=>cells[i].room===k&&!used.has(i)&&!isSolution.has(i))});
   if(opts.length){opts.sort((a,b)=>Number(occupied.includes(cells[a].type))-Number(occupied.includes(cells[b].type)));add(opts[0],w,h,t);done=true;break}
  }
 }
 // Draw each large item as a single rectangular object. Bare ground remains open.
 for(let x of shuffle(range(n*n),r)){
  if(used.has(x)||cells[x].type==="floor")continue;let profile=profiles[cells[x].room],usable=occupied.includes(cells[x].type);
  let allowed=(usable?profile.usable:profile.blocked).filter(t=>items[t].span||items[t].square);
  if(!allowed.length||r()>(usable?.33:.58))continue;
  let t=balanced(allowed,cells[x].room),shapes=items[t].square&&n>=5?[[2,2],[2,1],[1,2]]:shuffle([[2,1],[1,2]],r);
  for(let [w,h] of shapes){let ids=idsFor(x,w,h);if(!ids||ids.some(i=>used.has(i)||cells[i].room!==cells[x].room||occupied.includes(cells[i].type)!==usable||(!usable&&isSolution.has(i))))continue;add(x,w,h,t);break}
 }
 // Populate remaining nonempty tiles with diverse objects rather than repeated identical items.
 for(let x of shuffle(range(n*n),r))if(!used.has(x)&&cells[x].type!=="floor"){let profile=profiles[cells[x].room],usable=occupied.includes(cells[x].type);add(x,1,1,balanced(usable?profile.usable:profile.blocked,cells[x].room))}
 return objects
}
function isCorner(p,x){let n=p.n,r=row(x,n),c=col(x,n),same=(a,b)=>a>=0&&b>=0&&a<n&&b<n&&p.cells[a*n+b].room===p.cells[x].room;return (!same(r-1,c)||!same(r+1,c))&&(!same(r,c-1)||!same(r,c+1))}
function relation(p,kind,x,y){let n=p.n,a=row(x,n),b=col(x,n),c=row(y,n),d=col(y,n),room=p.cells[x].room===p.cells[y].room;switch(kind){case "north":return a<c;case "south":return a>c;case "west":return b<d;case "east":return b>d;case "diagonal":return Math.abs(a-c)===Math.abs(b-d)&&a!==c;case "together":return room;case "apart":return !room;default:return true}}
function constraints(p){
 let pairs=Array.from({length:p.n},()=>Array.from({length:p.n},()=>[]));
 function add(i,j,kind,text){if(i===j)return;pairs[i][j].push({kind,flip:false,text});pairs[j][i].push({kind,flip:true,text})}
 p.people.forEach((q,i)=>q.clues.forEach(c=>{if(c.kind==="rel")add(i,c.other,c.rel,q.name+" "+c.text);else if(c.kind==="alone")for(let j=0;j<p.n;j++){if(j!==i)add(i,j,"apart",q.name+" was alone.");}else if(c.kind==="aloneWith"){add(i,c.other,"together",q.name+" "+c.text);for(let j=0;j<p.n;j++)if(j!==i&&j!==c.other)add(i,j,"apart",q.name+" "+c.text)}}));
 let test=(i,x,j,y)=>compatible(x,y,p.n)&&pairs[i][j].every(a=>a.flip?relation(p,a.kind,y,x):relation(p,a.kind,x,y));
 return {pairs,test}
}
function initialDomains(p){let usable=range(p.n*p.n).filter(x=>occupied.includes(p.cells[x].type));return p.people.map(q=>usable.filter(x=>!(p.emptyRooms||[]).includes(p.cells[x].room)&&q.clues.every(c=>c.kind!=="unary"||c.domain.includes(x))))}
function noteDomains(p,placed=[]){
 const d=initialDomains(p),{test}=constraints(p),n=p.n;
 return d.map((a,i)=>a.filter(x=>{
  if(placed[i]>=0)return x===placed[i];
  if(!placed.every((y,j)=>j===i||y<0||test(i,x,j,y)))return false;
  const k=p.cells[x].room;
  if(i===0)return placed.slice(1).filter(y=>y>=0&&p.cells[y].room===k).length<=1;
  if(placed[0]>=0&&k===p.cells[placed[0]].room&&placed.slice(1).some((y,j)=>j+1!==i&&y>=0&&p.cells[y].room===k))return false;
  return true
 }))
}
function deduce(p,placed=[],trace=true){
 let n=p.n,usable=range(n*n).filter(x=>occupied.includes(p.cells[x].type)),d=p.people.map(()=>usable.slice()),events=[],{pairs,test}=constraints(p);
 let changed=false,invalid=false;
 function change(i,next,kind,text,focus=[]){let old=d[i];if(old.length===next.length)return false;let removed=old.filter(x=>!next.includes(x));d[i]=next;changed=true;if(!next.length)invalid=true;if(trace)events.push({i,kind,text:text+(next.length===1?" Only "+coord(next[0],n)+" remains.":""),removed,focus:[...new Set([...focus,...next])],domains:d.map(x=>x.slice())});return true}
 const name=i=>p.people[i].name, coords=a=>a.map(x=>coord(x,n)).join(", ");
 let start=d.map(a=>a.slice());
 // Apply each actual clue independently to show where initial candidates come from.
 for(let i=0;i<n;i++){if(placed[i]>=0)change(i,d[i].filter(x=>x===placed[i]),"placement",name(i)+" is already placed at "+coord(placed[i],n)+".",[placed[i]]);
  if(p.emptyRooms.length)change(i,d[i].filter(x=>!p.emptyRooms.includes(p.cells[x].room)),"empty area","The "+p.emptyRooms.map(k=>p.rooms[k]).join(" and ")+" must be empty, so "+name(i)+" cannot be there.");
  for(let c of p.people[i].clues)if(c.kind==="unary")change(i,d[i].filter(x=>c.domain.includes(x)),"clue",name(i)+" "+c.text+" Keep only squares matching that clue.");}
 for(let pass=0;pass<100&&!invalid;pass++){
  changed=false;
  // Pairwise support: removes both direct conflicts and intersection squares.
  for(let i=0;i<n&&!invalid;i++)for(let j=0;j<n&&!invalid;j++){if(i===j)continue;let next=d[i].filter(x=>d[j].some(y=>test(i,x,j,y)));if(next.length<d[i].length){let other=d[j],kind=other.length===1?"row / column":"intersection",reason=pairs[i][j].length?pairs[i][j].map(z=>z.text).filter((v,k,a)=>a.indexOf(v)===k).join(" ")+" They also cannot share a row or column.":"They cannot share a row or column.";
    if(pairs[i][j].length)kind="relationship";let gone=d[i].filter(x=>!next.includes(x));change(i,next,kind,name(j)+" can only be at "+coords(other)+". "+reason+" "+name(i)+" cannot be at "+coords(gone)+": none of "+name(j)+"’s remaining squares would be compatible.",other)}}
  if(invalid)break;
  // Exactly one suspect shares the victim's room.
  let possibleRooms=[...new Set(d[0].map(x=>p.cells[x].room))];let viable=possibleRooms.filter(k=>{let forced=range(n).slice(1).filter(i=>d[i].every(x=>p.cells[x].room===k)).length,possible=range(n).slice(1).filter(i=>d[i].some(x=>p.cells[x].room===k)).length;return forced<=1&&possible>=1});
  change(0,d[0].filter(x=>viable.includes(p.cells[x].room)),"victim","The victim must share a room with exactly one suspect. Rooms with no possible companion, or with two unavoidable companions, are ruled out.");
  if(invalid)break;let vr=[...new Set(d[0].map(x=>p.cells[x].room))];
  if(vr.length===1){let k=vr[0],forced=range(n).slice(1).filter(i=>d[i].every(x=>p.cells[x].room===k)),possible=range(n).slice(1).filter(i=>d[i].some(x=>p.cells[x].room===k));if(forced.length===1){for(let i=1;i<n;i++)if(i!==forced[0])change(i,d[i].filter(x=>p.cells[x].room!==k),"victim",name(forced[0])+" is already certain to be in the victim’s room. Nobody else may be in the "+p.rooms[k]+".",d[0])}else if(possible.length===1){let i=possible[0];change(i,d[i].filter(x=>p.cells[x].room===k),"victim",name(i)+" is the only possible person who could share the victim’s room, so must be in the "+p.rooms[k]+".",d[0])}}
  if(invalid)break;
  // Hall sets: k people confined to k rows/columns reserve those axes.
  for(let axis of ["row","column"]){let fn=axis==="row"?row:col;for(let mask=1;mask<(1<<n)-1&&!invalid;mask++){let inside=range(n).filter(i=>mask&(1<<i));if(inside.length<2)continue;let axes=new Set(inside.flatMap(i=>d[i].map(x=>fn(x,n))));if(axes.size<inside.length){invalid=true;break}if(axes.size!==inside.length)continue;for(let i of range(n).filter(i=>!(mask&(1<<i)))){let next=d[i].filter(x=>!axes.has(fn(x,n)));if(next.length<d[i].length)change(i,next,"reserved "+axis,inside.map(name).join(", ")+" must occupy "+axis+"s "+[...axes].sort((a,b)=>a-b).map(a=>axis==="row"?a+1:String.fromCharCode(65+a)).join(", ")+" in some order. "+name(i)+" cannot use those "+axis+"s.",inside.flatMap(j=>d[j]))}}}
  if(invalid)break;
  // Every row and column has a person; if only one person can use an axis, force them there.
  for(let axis of ["row","column"]){let fn=axis==="row"?row:col;for(let k=0;k<n;k++){let ps=range(n).filter(i=>d[i].some(x=>fn(x,n)===k));if(!ps.length){invalid=true;break}if(ps.length===1){let i=ps[0];change(i,d[i].filter(x=>fn(x,n)===k),"only person",name(i)+" is the only person who can occupy "+axis+" "+(axis==="row"?k+1:String.fromCharCode(65+k))+". Every "+axis+" must contain one person.")}}}
  if(!changed)break;
 }
 let solved=!invalid&&d.every(a=>a.length===1)&&validSolution(p,d.map(a=>a[0]));
 return {domains:d,events,start,solved,invalid,solution:solved?d.map(a=>a[0]):null}
}
function validSolution(p,a){
 if(a.length!==p.n||a.some(x=>!Number.isInteger(x)||x<0||x>=p.cells.length))return false;
 let d=initialDomains(p),{test}=constraints(p);if(a.some((x,i)=>!d[i].includes(x)))return false;
 for(let i=0;i<p.n;i++)for(let j=i+1;j<p.n;j++)if(!test(i,a[i],j,a[j]))return false;
 return a.slice(1).filter(x=>p.cells[x].room===p.cells[a[0]].room).length===1
}
function countSolutions(p,placed=[],limit=2){let n=p.n,d=initialDomains(p),a=Array(n).fill(-1),{test}=constraints(p),count=0,first=null;function dfs(){if(count>=limit)return;let best=-1,opts;for(let i=0;i<n;i++)if(a[i]<0){let choices=(placed[i]>=0?d[i].filter(x=>x===placed[i]):d[i]).filter(x=>a.every((y,j)=>y<0||test(i,x,j,y)));if(!choices.length)return;if(best<0||choices.length<opts.length){best=i;opts=choices}}if(best<0){if(validSolution(p,a)){count++;if(!first)first=a.slice()}return}for(let x of opts){a[best]=x;if(a[0]<0||a.slice(1).filter(y=>y>=0&&p.cells[y].room===p.cells[a[0]].room).length<=1)dfs();a[best]=-1;if(count>=limit)return}}dfs();return{count,first}}
function generate(seed,level="easy",location=null,generatorVersion=4){
 const advanced=level==="hard"||level==="difficult",difficult=level==="difficult";
 const catalog=generatorVersion===3&&!advanced?themes.slice(0,54):themes;
 const r=random(seed+"|"+level+"|v3|"+(location??"random")),n=level==="very"?4:level==="normal"?6:level==="hard"?7:difficult?8:r()<.55?5:6;
 for(let attempt=0;attempt<(advanced?350:200);attempt++){
  let theme=location===null||location===""?pick(catalog,r):catalog.find(t=>String(t.id)===String(location))||pick(catalog,r),rooms=mapRooms(n,r,theme.layout),cells=rooms.map(room=>({room,type:"floor"})),perm=shuffle(range(n),r).map((c,i)=>i*n+c),groups=range(Math.max(...rooms)+1).map(k=>perm.filter(i=>rooms[i]===k)),pairs=groups.filter(a=>a.length===2);if(!pairs.length)continue;
  let pair=pick(pairs,r),victim=pick(pair,r),killer=pair.find(i=>i!==victim),solution=[victim,...shuffle(perm.filter(i=>i!==victim),r)];
  let profiles=theme.rooms.slice(0,groups.length),objects=furnish(cells,n,solution,profiles,r);
  let people=shuffle(legacyNames,r).slice(0,n).map((legacy,i)=>{
   const letter=i===0?"V":String.fromCharCode(64+i),pool=namesByLetter[letter],name=pool[hash(seed+"|"+level+"|"+theme.id+"|"+attempt+"|"+letter+"|"+legacy)%pool.length];
   return {name,letter,victim:i===0,color:colors[i],portrait:Math.floor(r()*12),clues:[]};
  });
  let emptyRooms=groups.map((a,i)=>a.length===0?i:-1).filter(x=>x>=0);if(r()<.45)emptyRooms=[];else emptyRooms=emptyRooms.slice(0,1);
  let p={seed,level,n,generatorVersion,theme:theme.name,themeId:theme.id,location,category:theme.category,rooms:profiles.map(a=>a.name),profiles,cells,objects,people,solution,killer:solution.indexOf(killer),emptyRooms};
  let usable=range(n*n).filter(x=>occupied.includes(cells[x].type)&&!emptyRooms.includes(cells[x].room));
  const typeWord=t=>items[t].phrase, article=t=>/^[aeiou]/i.test(items[t].label)?"an ":"a ";
  let banks=solution.map((x,i)=>{
   let c=cells[x],room=p.rooms[c.room],rr=row(x,n),cc=col(x,n),ops=[];
   function add(text,pred){let domain=usable.filter(pred);if(domain.includes(x)&&domain.length<usable.length&&!ops.some(o=>o.text===text))ops.push({kind:"unary",text,domain})}
   add("was in the "+room.toLowerCase()+".",y=>cells[y].room===c.room);
   add(typeWord(c.type)+".",y=>cells[y].type===c.type);
   add(typeWord(c.type)+" in the "+room.toLowerCase()+".",y=>cells[y].type===c.type&&cells[y].room===c.room);
   if(isCorner(p,x)){add("was in a corner of a room.",y=>isCorner(p,y));add("was in a corner of the "+room.toLowerCase()+".",y=>cells[y].room===c.room&&isCorner(p,y))}
   for(let t of new Set(cells.map(c=>c.type).filter(t=>blocked.includes(t)))){let near=y=>neighbors(y,n).some(z=>cells[z].type===t&&cells[z].room===cells[y].room);if(near(x)){add("was beside "+article(t)+items[t].label+".",near);add("was beside "+article(t)+items[t].label+" in the "+room.toLowerCase()+".",y=>near(y)&&cells[y].room===c.room)}}
   add("was in row "+(rr+1)+".",y=>row(y,n)===rr);add("was in column "+String.fromCharCode(65+cc)+".",y=>col(y,n)===cc);
   add("was in row "+(rr+1)+" of the "+room.toLowerCase()+".",y=>row(y,n)===rr&&cells[y].room===c.room);
   add("was in column "+String.fromCharCode(65+cc)+" of the "+room.toLowerCase()+".",y=>col(y,n)===cc&&cells[y].room===c.room);
   add(typeWord(c.type)+" in row "+(rr+1)+".",y=>cells[y].type===c.type&&row(y,n)===rr);
   add("was at "+coord(x,n)+".",y=>y===x);
   let rels=[];for(let j=0;j<n;j++)if(i!==j){for(let kind of ["north","south","east","west","diagonal","together","apart"]){if(!relation(p,kind,x,solution[j]))continue;let who=people[j].name+" ("+people[j].letter+")",text=kind==="diagonal"?"was on the same diagonal as "+who+".":kind==="together"?"was in the same room as "+who+".":kind==="apart"?"was in a different room from "+who+".":"was "+kind+" of "+who+".";rels.push({kind:"rel",rel:kind,other:j,text})}}
   if(groups[c.room].length===1)rels.push({kind:"alone",text:"was alone in a room."});
   if(groups[c.room].length===2&&i!==0){let j=solution.findIndex(y=>y!==x&&cells[y].room===c.room);if(j!==0)rels.push({kind:"aloneWith",other:j,text:"was alone with "+people[j].name+" ("+people[j].letter+")."})}
   return {ops,rels}
  });
  // Initial clues: use broad spatial clues and a few relationships instead of direct placements.
  let relational=level==="very"?1:level==="easy"?Math.ceil(n/2):n-1;
  let relIndices=new Set(shuffle(range(n),r).slice(0,relational));
  for(let i=0;i<n;i++){let {ops,rels}=banks[i],max=level==="very"?3:level==="easy"?7:advanced?Math.ceil(usable.length*.75):11;
   let choices=ops.filter(o=>!o.text.includes("was at")&&o.domain.length>= (advanced?3:level==="very"?1:2)&&o.domain.length<=max);
   if(!choices.length)choices=ops.filter(o=>!o.text.includes("was at"));
   if(relIndices.has(i)&&rels.length&&r()<(advanced?.9:.75))people[i].clues.push(pick(rels,r));
   else people[i].clues.push(pick(choices,r));
  }
  let result=deduce(p,[],false);
  for(let q=0;q<(advanced?32:18)&&!result.solved&&!result.invalid;q++){
   let ids=shuffle(range(n).filter(i=>result.domains[i].length>1),r);if(!ids.length)break;
   let i=ids.sort((a,b)=>people[a].clues.length-people[b].clues.length)[0],cur=result.domains[i];
   let choices=banks[i].ops.filter(o=>!o.text.includes("was at")&&!people[i].clues.some(a=>a.text===o.text)&&cur.filter(x=>o.domain.includes(x)).length<cur.length);
   let broad=choices.filter(o=>cur.filter(x=>o.domain.includes(x)).length>=2);
   let unusedRel=banks[i].rels.filter(o=>!people[i].clues.some(a=>a.text===o.text));
   if(q<(advanced?12:3)&&unusedRel.length&&level!=="very"&&r()<(advanced?.50:.45))people[i].clues.push(pick(unusedRel,r));
   else if(choices.length)people[i].clues.push(pick(broad.length&&q<(advanced?20:8)&&level!=="very"?broad:choices,r));
   else if(advanced&&unusedRel.length)people[i].clues.push(pick(unusedRel,r));
   else if(advanced)break;
   else people[i].clues.push(banks[i].ops.at(-1));
   result=deduce(p,[],false);
  }
  if(result.solved&&result.solution.every((x,i)=>x===solution[i])&&validSolution(p,solution)&&countSolutions(p).count===1){
   // Remove redundant additional clues, but retain at least one per person.
   for(let i of shuffle(range(n),r)){for(let j=people[i].clues.length-1;j>=1;j--){let removed=people[i].clues.splice(j,1)[0];if(!deduce(p,[],false).solved)people[i].clues.splice(j,0,removed)}}
   let trace=deduce(p);let direct=initialDomains(p).filter(a=>a.length===1).length;
   const logical=trace.events.filter(e=>e.kind!=="clue"&&e.kind!=="empty area");
   if(advanced){
    let relational=people.flatMap(q=>q.clues).filter(c=>c.kind!=="unary").length;
    let complex=logical.filter(e=>["intersection","relationship","reserved row","reserved column","only person","victim"].includes(e.kind)).length;
    if(direct>(difficult?0:1)||logical.length<(difficult?22:14)||relational<(difficult?5:4)||complex<(difficult?10:6)||people.some(q=>q.clues.length>4||q.clues.some(c=>c.text.startsWith("was at "))))continue;
   }else if(level!=="very"&&(direct>2||logical.length<3||people.some(q=>q.clues.length>3)))continue;
   if(level==="very"&&trace.events.length>30)continue;
   return p
  }
 }
 throw Error("Unable to generate verified case: "+seed)
}
root.Mystery={generate,deduce,countSolutions,validSolution,initialDomains,noteDomains,compatible,items,themes,occupied,blocked,row,col,coord,neighbors,isCorner,random,hash};if(typeof module!=="undefined")module.exports=root.Mystery
})(typeof window!=="undefined"?window:globalThis);
