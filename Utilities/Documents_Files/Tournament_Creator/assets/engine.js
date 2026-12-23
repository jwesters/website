"use strict";
const Engine=(()=>{
const names={single:"Single elimination",double:"Double elimination",round:"Round-robin",pools:"Pools / divisions"};
const defaults={title:"",type:"single",seeding:"manual",third:false,reset:true,repeats:1,pools:2,qualifiers:2,playoff:"single",win:3,draw:1,loss:0,ties:true,tiebreak:["points","diff","for","wins","seed"],logo:""};
const criteria={points:"Points",wins:"Wins",diff:"Point differential",for:"Points scored",against:"Fewest points against",seed:"Original seed"};
const P=id=>({kind:"p",id}), W=id=>({kind:"w",id}), L=id=>({kind:"l",id}), Q=(group,rank)=>({kind:"q",group,rank}), B=()=>({kind:"bye"});
const pid=i=>"p"+(i+1);
function blankSlots(n){if(!Number.isInteger(n)||n<2||n>64)throw Error("Choose a number of participants from 2–64.");return Array.from({length:n},()=>({name:"",writeIn:true}))}
function playerLabel(p){if(!p)return "Unknown";return p.writeIn?"Slot "+String(p.id).replace(/^p/,"")+" · __________________":p.name}
function participantData(p){return typeof p==="string"?{name:p.trim(),writeIn:false}:{name:typeof p?.name==="string"?p.name.trim():null,writeIn:p?.writeIn===true}}
function seedPositions(size){let a=[1,2];while(a.length<size){const sum=a.length*2+1;a=a.flatMap(x=>[x,sum-x]);}return a}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function titleRound(n,i){let remaining=n/2**i;return remaining===2?"Final":remaining===4?"Semifinals":remaining===8?"Quarterfinals":"Round "+(i+1)}
function build(t){
 const matches=[],sections=[],groups=[];
 function add(a,b,section,round,roundName,extra={}){const m={id:"M"+(matches.length+1),a,b,section,round,roundName,...extra};matches.push(m);return m}
 function rr(list,g,repeats){let ring=[...list];if(ring.length%2)ring.push(null);let len=ring.length;for(let cycle=0;cycle<repeats;cycle++){let a=[...ring];for(let r=0;r<len-1;r++){for(let i=0;i<len/2;i++){let x=a[i],y=a[len-i-1];if(x&&y){if((r+i+cycle)%2)[x,y]=[y,x];add(P(x),P(y),g.id,cycle*(len-1)+r,"Round "+(cycle*(len-1)+r+1),{group:g.id,league:true})}}a=[a[0],a[len-1],...a.slice(1,-1)]}}}
 function elimination(refs,type,prefix){
  const n=2**Math.ceil(Math.log2(Math.max(2,refs.length))),depth=Math.log2(n);
  const upper={id:prefix+"upper",label:type==="double"?"Winners bracket":"Playoff bracket",kind:"bracket",rounds:[]};sections.push(upper);
  let next=seedPositions(n).map(s=>refs[s-1]||B()),up=[];
  for(let r=0;r<depth;r++){let round=[];for(let i=0;i<next.length;i+=2)round.push(add(next[i],next[i+1],upper.id,r,titleRound(n,r)));up.push(round);upper.rounds.push({name:titleRound(n,r),ids:round.map(x=>x.id)});next=round.map(m=>W(m.id))}
  const final=up.at(-1)[0];
  if(type==="single"){
   if(t.config.third&&depth>1){const sec={id:prefix+"third",label:"Third-place match",kind:"bracket",rounds:[]};let sem=up.at(-2),m=add(L(sem[0].id),L(sem[1].id),sec.id,0,"Third place");sec.rounds.push({name:"Third place",ids:[m.id]});sections.push(sec)}
   return {final:final.id};
  }
  let lower={id:prefix+"lower",label:"Losers bracket",kind:"bracket",rounds:[]};if(depth>1)sections.push(lower);
  let lr=0,low=[];
  function lowerRound(pairs){let name="Round "+(lr+1);let ms=pairs.map(([a,b])=>add(a,b,lower.id,lr,name));lower.rounds.push({name,ids:ms.map(m=>m.id)});lr++;return ms}
  if(depth>1){
   let drops=up[0].map(m=>L(m.id));let pairs=[];for(let i=0;i<drops.length;i+=2)pairs.push([drops[i],drops[i+1]]);low=lowerRound(pairs);
   for(let r=1;r<depth;r++){
    // Swap adjacent incoming losers to avoid immediate rematches.
    let losers=up[r].map(m=>L(m.id));if(losers.length>1)losers=losers.map((_,i,a)=>a[i^1]);
    low=lowerRound(low.map((m,i)=>[W(m.id),losers[i]]));
    if(r<depth-1){let pp=[];for(let i=0;i<low.length;i+=2)pp.push([W(low[i].id),W(low[i+1].id)]);low=lowerRound(pp)}
   }
  }
  const grand={id:prefix+"grand",label:"Grand final",kind:"bracket",rounds:[]};sections.push(grand);
  const gf=add(W(final.id),depth===1?L(final.id):W(low[0].id),grand.id,0,"Grand final");grand.rounds.push({name:"Grand final",ids:[gf.id]});
  let reset=null;if(t.config.reset){reset=add(W(gf.id),L(gf.id),grand.id,1,"Bracket reset",{conditional:gf.id});grand.rounds.push({name:"Reset (if needed)",ids:[reset.id]})}
  return {final:gf.id,reset:reset?.id};
 }
 let championship=null;
 if(t.config.type==="round"){let g={id:"g1",label:"League",players:t.players.map(p=>p.id)};groups.push(g);rr(g.players,g,t.config.repeats)}
 else if(t.config.type==="pools"){
  let num=t.config.pools;for(let i=0;i<num;i++)groups.push({id:"g"+(i+1),label:"Pool "+String.fromCharCode(65+i),players:[]});
  t.players.forEach((p,i)=>{let row=Math.floor(i/num),col=i%num;groups[row%2?num-1-col:col].players.push(p.id)});
  for(let g of groups)rr(g.players,g,t.config.repeats);
  if(t.config.playoff!=="none"){let refs=[];for(let r=1;r<=t.config.qualifiers;r++)for(let g of groups)refs.push(Q(g.id,r));
   // Preserve qualifier tiers, but swap within a tier to minimize same-pool first-round rematches.
   let order=seedPositions(2**Math.ceil(Math.log2(Math.max(2,refs.length))));
   const conflicts=()=>{let count=0;for(let i=0;i<order.length;i+=2){let a=refs[order[i]-1],b=refs[order[i+1]-1];if(a&&b&&a.group===b.group)count++}return count};
   let bad=conflicts();for(let pass=0;pass<refs.length&&bad;pass++){let improved=false;for(let i=0;i<refs.length&&bad;i++)for(let j=i+1;j<refs.length&&refs[j].rank===refs[i].rank;j++){[refs[i],refs[j]]=[refs[j],refs[i]];let now=conflicts();if(now<bad){bad=now;improved=true}else [refs[i],refs[j]]=[refs[j],refs[i]]}if(!improved)break}
   championship=elimination(refs,t.config.playoff,"p-")}
 }else championship=elimination(t.players.map(p=>P(p.id)),t.config.type,"");
 return {matches,sections,groups,championship};
}
function standings(t,graph,results,g){
 let st=g.players.map((id,i)=>({id,p:t.players.find(p=>p.id===id),played:0,wins:0,draws:0,losses:0,for:0,against:0,diff:0,points:0,seed:t.players.findIndex(p=>p.id===id)+1}));
 const map=Object.fromEntries(st.map(s=>[s.id,s]));
 for(let m of graph.matches.filter(m=>m.group===g.id)){let r=results[m.id];if(!r||r.status!=="done")continue;let a=map[r.a.id],b=map[r.b.id];if(!a||!b)continue;for(let [x,y,s,o] of [[a,b,r.s1,r.s2],[b,a,r.s2,r.s1]]){x.played++;x.for+=s;x.against+=o;x.diff=x.for-x.against;if(s>o){x.wins++;x.points+=t.config.win}else if(s<o){x.losses++;x.points+=t.config.loss}else{x.draws++;x.points+=t.config.draw}}}
 const keys=[...new Set([...t.config.tiebreak,"seed"])];st.sort((a,b)=>{for(let key of keys){let diff=(key==="against"||key==="seed")?a[key]-b[key]:b[key]-a[key];if(diff)return diff}return 0});return st;
}
function evaluate(t,prune=false){
 const graph=build(t),results={},groupTables={},playerMap=Object.fromEntries(t.players.map(p=>[p.id,p]));
 const known=id=>({state:"known",id,label:playerLabel(playerMap[id]),writeIn:playerMap[id]?.writeIn===true}),absent=label=>({state:"bye",id:null,label:label||"BYE"}),pending=label=>({state:"pending",id:null,label});
 function resolve(ref){if(ref.kind==="p")return playerMap[ref.id]?known(ref.id):absent();if(ref.kind==="bye")return absent();
 if(ref.kind==="q"){let g=graph.groups.find(g=>g.id===ref.group);if(!groupTables[g.id]){let completed=graph.matches.filter(m=>m.group===g.id).every(m=>results[m.id]?.status==="done");groupTables[g.id]={completed,rows:standings(t,graph,results,g)}}let gr=groupTables[g.id];return gr.completed&&gr.rows[ref.rank-1]?known(gr.rows[ref.rank-1].id):pending(g.label+" #"+ref.rank)}
 let r=results[ref.id];if(!r||!["done","bye","inactive"].includes(r.status))return pending((ref.kind==="w"?"Winner ":"Loser ")+ref.id);
 let id=ref.kind==="w"?r.winner:r.loser;return id?known(id):absent();
 }
 for(let m of graph.matches){let a=resolve(m.a),b=resolve(m.b),r={a,b,status:"waiting",winner:null,loser:null,s1:null,s2:null};
 if(m.conditional){let prev=results[m.conditional];if(prev?.status==="done"&&prev.winner!==prev.b.id||prev?.status==="bye"){r.status="inactive";r.a=absent("Not required");r.b=absent("Not required");results[m.id]=r;if(prune)delete t.scores[m.id];continue}if(prev?.status!=="done"){r.status="conditional";results[m.id]=r;if(prune)delete t.scores[m.id];continue}}
 if(a.state!=="pending"&&b.state!=="pending"){
  if(a.state==="bye"||b.state==="bye"){r.status="bye";r.winner=a.id||b.id;}
  else{r.status="ready";let s=t.scores[m.id];if(s&&s.a===a.id&&s.b===b.id&&Number.isInteger(s.s1)&&Number.isInteger(s.s2)&&s.s1>=0&&s.s2>=0&&s.s1<=9999&&s.s2<=9999&&(s.s1!==s.s2||(m.league&&t.config.ties))){r.status="done";r.s1=s.s1;r.s2=s.s2;if(s.s1!==s.s2){r.winner=s.s1>s.s2?a.id:b.id;r.loser=s.s1>s.s2?b.id:a.id}}}
 }if(prune&&r.status!=="done")delete t.scores[m.id];results[m.id]=r;
 }
 for(let g of graph.groups){if(!groupTables[g.id])groupTables[g.id]={completed:graph.matches.filter(m=>m.group===g.id).every(m=>results[m.id]?.status==="done"),rows:standings(t,graph,results,g)}}
 let champion=null;if(graph.championship){let {final,reset}=graph.championship,fr=results[final],rr=reset?results[reset]:null;if(rr?.status==="done"||rr?.status==="bye")champion=rr.winner;else if(!reset||rr?.status==="inactive")champion=fr.winner}
 else if(graph.groups.length===1&&groupTables[graph.groups[0].id].completed)champion=groupTables[graph.groups[0].id].rows[0]?.id;
 return {...graph,results,groupTables,champion,playerMap}
}
function create(config,participants){return{id:globalThis.crypto?.randomUUID?.()||Date.now()+Math.random()+"",config:{...defaults,...config},players:participants.map((entry,i)=>{let p=participantData(entry);return {id:pid(i),name:p.writeIn?"":p.name,...(p.writeIn?{writeIn:true}:{})}}),scores:{},schedule:{},updated:Date.now()}}
function validateConfig(config,players){if(typeof config.title!=="string"||!config.title.trim()||config.title.length>100)throw Error("Enter a tournament name (up to 100 characters).");if(!Object.keys(names).includes(config.type))throw Error("Choose a tournament format.");if(players.length<2||players.length>64)throw Error("Enter 2–64 participants.");let normalized=players.map(participantData);if(normalized.some(p=>p.writeIn?p.name!=="":typeof p.name!=="string"||!p.name||p.name.length>90))throw Error("Each name must contain 1–90 characters, or be a blank write-in slot.");let assigned=normalized.filter(p=>!p.writeIn).map(p=>p.name.toLowerCase());if(new Set(assigned).size!==assigned.length)throw Error("Participant names must be unique.");if(!Number.isInteger(config.repeats)||config.repeats<1||config.repeats>3)throw Error("Select 1–3 meetings per opponent.");if(config.type==="pools"){if(!Number.isInteger(config.pools)||config.pools<2||config.pools>16||config.pools>Math.floor(players.length/2))throw Error("Choose 2–16 pools with at least two participants each.");if(!["none","single","double"].includes(config.playoff))throw Error("Choose a playoff format.");if(config.playoff!=="none"&&(!Number.isInteger(config.qualifiers)||config.qualifiers<1||config.qualifiers>Math.floor(players.length/config.pools)))throw Error("Qualifiers per pool cannot exceed the smallest pool.")}for(let k of ["win","draw","loss"])if(!Number.isInteger(config[k])||config[k]<0||config[k]>99)throw Error("Standings points must be whole numbers from 0–99.");if(!Array.isArray(config.tiebreak)||!config.tiebreak.length||config.tiebreak.some(k=>!Object.hasOwn(criteria,k)))throw Error("Invalid standings tiebreak rules.");}
function importTournament(obj){let src=obj?.tournament||obj;if(!src||!src.config||!Array.isArray(src.players))throw Error("This is not a Tournament Creator save.");let c={...defaults};for(let k of Object.keys(defaults))if(Object.hasOwn(src.config,k))c[k]=src.config[k];c.title=typeof c.title==="string"?c.title.trim():"";if(typeof c.logo!=="string"||!/^data:image\/(png|jpeg|webp);base64,/.test(c.logo)||c.logo.length>700000)c.logo="";for(let k of ["third","reset","ties"])c[k]=!!c[k];let p=src.players.map(p=>({name:typeof p?.name==="string"?p.name.trim():null,writeIn:p?.writeIn===true}));validateConfig(c,p);let t=create(c,p);let graph=build(t);for(let m of graph.matches){let s=src.scores?.[m.id];if(s&&typeof s.a==="string"&&typeof s.b==="string")t.scores[m.id]={a:s.a,b:s.b,s1:s.s1,s2:s.s2};let sch=src.schedule?.[m.id];if(sch&&typeof sch==="object"){t.schedule[m.id]={date:typeof sch.date==="string"?sch.date.slice(0,20):"",time:typeof sch.time==="string"?sch.time.slice(0,20):"",court:typeof sch.court==="string"?sch.court.slice(0,100):""}}}evaluate(t,true);return t}
return {names,defaults,criteria,create,build,evaluate,validateConfig,importTournament,shuffle,seedPositions,blankSlots,playerLabel};
})();
if(typeof module!=="undefined")module.exports=Engine;
