/* Home Run Derby — original deterministic arcade batting and flight simulation. */
(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,rad=d=>d*Math.PI/180,deg=d=>d*180/Math.PI;
function hash(s){let n=2166136261;for(const c of String(s)){n=Math.imul(n^c.charCodeAt(0),16777619)}return n>>>0}
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6d2b79f5)>>>0;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const STADIUMS=[
 {id:'sunset',name:'Sunset Park',line:91,center:110,wall:2.7,sky:'#bcdde7',grass:'#5f9f65',stripe:'#70ab6e',dirt:'#c79262',fence:'#24665b',seats:'#3e7380',trim:'#f3d298',hill:'#71919a',backdrop:'city'},
 {id:'harbour',name:'Harbour Field',line:94,center:115,wall:3.1,sky:'#b7dce5',grass:'#4d9870',stripe:'#60a779',dirt:'#d5aa79',fence:'#25698b',seats:'#2d637b',trim:'#f0e6dc',hill:'#6499ad',backdrop:'harbour'},
 {id:'summit',name:'Summit Stadium',line:96,center:117,wall:3.0,sky:'#c5dfeb',grass:'#79a361',stripe:'#86ae6c',dirt:'#c9976b',fence:'#405f71',seats:'#587a8a',trim:'#e7c16d',hill:'#8da4ae',backdrop:'mountain'},
 {id:'palm',name:'Palm Coast',line:88,center:108,wall:3.7,sky:'#f3d6b9',grass:'#5da577',stripe:'#71b47e',dirt:'#d3a072',fence:'#327d77',seats:'#57748a',trim:'#ffd2a1',hill:'#c8a68e',backdrop:'palm'}
];
const DIFFICULTIES={easy:{name:'Easy',window:.245,flight:1.13,bonus:3.5,spread:.47,curve:.63,wind:.35},medium:{name:'Medium',window:.195,flight:.99,bonus:1.5,spread:.6,curve:.85,wind:.55},hard:{name:'Hard',window:.157,flight:.86,bonus:0,spread:.73,curve:1.03,wind:.8},expert:{name:'Expert',window:.124,flight:.73,bonus:-1.5,spread:.86,curve:1.25,wind:1}};
const PITCHES=[{id:'fastball',name:'Fastball',time:1,breakX:.05,drop:.13,speed:0},{id:'curveball',name:'Curveball',time:1.17,breakX:.7,drop:.62,speed:-13},{id:'changeup',name:'Changeup',time:1.32,breakX:.13,drop:.34,speed:-16},{id:'slider',name:'Slider',time:1.07,breakX:.78,drop:.22,speed:-7}];
const stadium=id=>STADIUMS.find(s=>s.id===id)||STADIUMS[0],difficulty=id=>DIFFICULTIES[id]||DIFFICULTIES.medium;
function fenceDistance(st,angle){const k=clamp(Math.abs(angle)/(Math.PI/4),0,1);return st.center-(st.center-st.line)*Math.pow(k,1.5)}
function daily(day){let seed=hash('home-run-derby-v1:'+day);return {seed,stadium:STADIUMS[seed%STADIUMS.length].id,difficulty:'medium',outs:10,mode:'daily',day:String(day)}}
function pitch(seed,index,level='medium'){
 const d=difficulty(level),r=rng(hash(seed+':pitch:'+index)),pick=r();
 const type=PITCHES[pick<.43?0:pick<.64?1:pick<.81?2:3],dir=r()<.5?-1:1;
 const x=(r()-.5)*d.spread,y=.84+r()*.83;
 const duration=d.flight*type.time*(.95+r()*.10);
 return {index,type:type.id,name:type.name,duration,x,y,breakX:dir*type.breakX*d.curve,drop:type.drop*d.curve,windX:(r()-.5)*3.2*d.wind,windZ:(r()-.45)*2.8*d.wind,releaseX:.41,releaseY:1.85,speed:Math.round(clamp(17.45/duration*4.6+16,72,103))};
}
function pitchBall(p,t){
 const q=clamp(t/p.duration,0,1.29),z=17.9*(1-q)+.53*q;
 const bend=Math.sin(Math.PI*clamp(q,0,1))*(.18+.82*q);
 return {x:lerp(p.releaseX,p.x,q)+p.breakX*bend,y:lerp(p.releaseY,p.y,q)+p.drop*Math.sin(Math.PI*clamp(q,0,1))*.75,z};
}
// A swipe is normalized against the smaller viewport dimension, so phone and mouse power scale alike.
function gesture(dx,dy,duration,viewport,aimDistance=0){
 const span=Math.max(250,Math.min(650,viewport)),distance=Math.hypot(dx,dy),speed=distance/span/Math.max(.032,duration);
 const tilt=Math.atan2(-dy,Math.max(1,Math.abs(dx))),horizontal=Math.abs(dx)/Math.max(1,distance);
 const power=clamp(.19+.92*(1-Math.exp(-speed/1.38))+.32*distance/span,.08,1);
 const aim=clamp(1-aimDistance/(span*.43),0,1);
 return {distance,speed,power,aim,tilt,horizontal,dir:dx<0?-1:1};
}
function flight(st,start,velocity,windX,windZ){
 const dt=1/120,frames=[{...start,t:0}],fair=Math.abs(Math.atan2(velocity.x,velocity.z))<=Math.PI/4;
 let x=start.x,y=start.y,z=start.z,vx=velocity.x,vy=velocity.y,vz=velocity.z,t=0,homeRun=false,crossed=false,landing=0;
 for(let i=1;i<=1200;i++){
  const last={x,y,z},speed=Math.hypot(vx,vy,vz),drag=.0035*speed;
  vx+=(windX*.36-vx*drag)*dt;vy+=(-9.35-vy*drag)*dt;vz+=(windZ*.30-vz*drag)*dt;
  x+=vx*dt;y+=vy*dt;z+=vz*dt;t=i*dt;
  const r=Math.hypot(x,z),a=Math.atan2(x,z),f=fenceDistance(st,a);
  if(!crossed&&r>=f&&z>0){
   crossed=true;const before=Math.hypot(last.x,last.z),w=clamp((f-before)/(r-before||1),0,1),height=lerp(last.y,y,w);
   if(fair&&Math.abs(a)<=Math.PI/4+.0005&&height>=st.wall+.10)homeRun=true;
   else if(fair&&Math.abs(a)<=Math.PI/4&&height>0){ // A ball below the wall cannot pass through it.
     x=last.x;z=last.z;vx*=-.24;vz*=-.24;vy=Math.min(vy,-1);
   }
  }
  if(i%3===0)frames.push({x,y:Math.max(.075,y),z,t});
  if(y<=.075&&t>.10){let fraction=clamp((last.y-.075)/(last.y-y||1),0,1);x=lerp(last.x,x,fraction);z=lerp(last.z,z,fraction);t-=dt*(1-fraction);landing=Math.hypot(x,z);frames.push({x,y:.075,z,t});break}
 }
 if(!landing)landing=Math.hypot(x,z);
 return {frames,duration:t,homeRun,fair,distance:landing,kind:homeRun?'homeRun':!fair?'foul':'out',exitSpeed:Math.hypot(velocity.x,velocity.y,velocity.z),angle:deg(Math.atan2(velocity.y,Math.hypot(velocity.x,velocity.z)))};
}
function hit(p,elapsed,g,level,st){
 const d=difficulty(level),err=(elapsed-p.duration)/d.window,abs=Math.abs(err),timing=clamp(1-Math.pow(abs,1.35),0,1);
 if(abs>1.13||g.distance<13||g.horizontal<.25||g.power<.22)return {kind:'miss',label:abs>1.13?(err<0?'Too early':'Too late'):'Missed swing',timing,power:g.power,aim:g.aim};
 const contact=clamp((.58+.42*timing)*(.83+.17*g.aim)*(.84+.16*g.horizontal),.15,1);
 const exit=18.3+28*g.power*contact+d.bonus;
 const elevation=clamp(29+deg(g.tilt)*.38+(1-timing)*(err<0?9:-11),9,51);
 const heading=clamp(err*39+p.x*15+(g.dir<0?2:-2)+(1-g.aim)*err*9,-67,67);
 const a=rad(elevation),h=rad(heading),start={x:p.x,y:p.y,z:.53};
 const result=flight(st,start,{x:Math.sin(h)*Math.cos(a)*exit,y:Math.sin(a)*exit,z:Math.cos(h)*Math.cos(a)*exit},p.windX,p.windZ);
 result.timing=timing;result.power=g.power;result.aim=g.aim;result.heading=heading;result.label=timing>.82&&g.power>.72?'Perfect contact':timing>.55?'Good contact':err<0?'Early contact':'Late contact';return result;
}
function positionAt(result,t){let f=result.frames;if(t<=0)return f[0];if(t>=result.duration)return f.at(-1);let k=clamp(Math.floor(t*40),0,f.length-2);while(k>0&&f[k].t>t)k--;while(k<f.length-2&&f[k+1].t<t)k++;let a=f[k],b=f[k+1],q=clamp((t-a.t)/(b.t-a.t||1),0,1);return {x:lerp(a.x,b.x,q),y:lerp(a.y,b.y,q),z:lerp(a.z,b.z,q),t}}
function newStats(){return {homeRuns:0,outs:0,pitches:0,contacts:0,fouls:0,misses:0,longest:0,totalDistance:0,streak:0,bestStreak:0}}
function record(stats,result){stats.pitches++;if(result.kind==='homeRun'){stats.homeRuns++;stats.longest=Math.max(stats.longest,result.distance);stats.totalDistance+=result.distance;stats.streak++;stats.bestStreak=Math.max(stats.bestStreak,stats.streak);}else{stats.outs++;stats.streak=0;}if(result.kind==='miss')stats.misses++;else{stats.contacts++;if(result.kind==='foul')stats.fouls++;}return stats;}
const api={clamp,lerp,rad,deg,hash,rng,STADIUMS,DIFFICULTIES,PITCHES,stadium,difficulty,fenceDistance,daily,pitch,pitchBall,gesture,flight,hit,positionAt,newStats,record};
if(typeof module!=='undefined')module.exports=api;root.DerbyPhysics=api;
})(typeof window!=='undefined'?window:globalThis);
