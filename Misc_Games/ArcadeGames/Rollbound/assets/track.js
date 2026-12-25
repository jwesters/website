/* Rollbound: deterministic original procedural downhill courses and arcade sphere physics. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(-15+6*t))},sin=Math.sin;
const DIFFICULTIES=['easy','medium','hard','expert'],LENGTHS={short:320,standard:500,long:760},THEMES=['mountains','forest','desert','snow','sky'];
const D={
 easy:{width:11.6,turn:11,maxSpeed:19,slope:.092,steer:10.6},
 medium:{width:9.4,turn:17,maxSpeed:21,slope:.115,steer:10.8},
 hard:{width:7.7,turn:21,maxSpeed:23.5,slope:.14,steer:11.3},
 expert:{width:6.0,turn:25,maxSpeed:26,slope:.17,steer:12.0}
};
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function hash(s){let n=2166136261;for(let c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function randomSeed(){try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch{return (Math.random()*4294967296)>>>0}}
function normalize(o={}){return {seed:(Number(o.seed)>>>0),difficulty:DIFFICULTIES.includes(o.difficulty)?o.difficulty:'medium',length:Object.hasOwn(LENGTHS,o.length)?o.length:'standard',theme:THEMES.includes(o.theme)?o.theme:'mountains'};}
function code(o){o=normalize(o);return 'RB2-'+(DIFFICULTIES.indexOf(o.difficulty)+1)+(Object.keys(LENGTHS).indexOf(o.length)+1)+(THEMES.indexOf(o.theme)+1)+'-'+o.seed.toString(16).toUpperCase().padStart(8,'0')}
function decode(s){const m=/^RB2-([1-4])([1-3])([1-5])-([0-9A-F]{8})$/i.exec(String(s).trim());if(!m)return null;return normalize({difficulty:DIFFICULTIES[+m[1]-1],length:Object.keys(LENGTHS)[+m[2]-1],theme:THEMES[+m[3]-1],seed:parseInt(m[4],16)});}
function daily(day){let n=Number(day)||0;return normalize({seed:hash('rollbound-daily-v2:'+day),difficulty:'medium',length:'standard',theme:THEMES[n%THEMES.length]});}
function campaign(level){let i=clamp(level|0,1,24)-1;return normalize({seed:hash('rollbound-campaign-v2:'+level),difficulty:DIFFICULTIES[Math.floor(i/6)],length:i<4?'short':i<14?'standard':i<20?'standard':'long',theme:THEMES[i%5]});}
function endless(seed,level){let i=level-1;return normalize({seed:hash('rollbound-endless-v2:'+seed+':'+level),difficulty:DIFFICULTIES[Math.min(3,Math.floor(i/3))],length:i<2?'short':i<9?'standard':'long',theme:THEMES[(seed+i)%5]});}
function generate(o){
 const spec=normalize(o),d=D[spec.difficulty],di=DIFFICULTIES.indexOf(spec.difficulty),rand=rng(spec.seed^0x99a1d35c),len=LENGTHS[spec.length],modules=[],obstacles=[],gaps=[],branches=[],pickups=[],platforms=[];
 const rr=(a,b)=>mix(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)];
 const options=[['bend','sweep','tunnel','bridge','ramp','hurdle'],['bend','sweep','tunnel','bridge','ramp','barrier','open','bank','jump','hurdle'],['bend','open','bank','bridge','tunnel','ramp','barrier','split','jump'],['bank','open','split','jump','ramp','barrier','bridge','tunnel','platform']];
 let pos=24,c=0,y=100+len*.15,idx=0,prevSign=1; const startY=y;
 modules.push({start:0,end:24,type:'start',c0:0,c1:0,y0:y,y1:y-2.2,width:d.width});y-=2.2;
 let remaining=len-30-pos,n=Math.max(4,Math.round(remaining/52));
 // Every generated course has a mix of terrain features. All high-level gaps and
 // forks have straight entries, sufficient runway and a continuous path past them.
 let required=di===3?['jump','split','barrier','tunnel','platform']:di===2?['jump','split','barrier','tunnel','ramp']:di===1?['jump','bridge','open','barrier','ramp']:['bend','tunnel','bridge','ramp','hurdle'];
 for(let k=required.length-1;k>0;k--){let j=Math.floor(rand()*(k+1));[required[k],required[j]]=[required[j],required[k]];}
 for(let k=0;k<n;k++){
  let left=n-k,base=(len-30-pos)/left,l=k===n-1?len-30-pos:Math.round(clamp(base+rr(-10,10),Math.max(46,len-30-pos-69*(left-1)),Math.min(69,len-30-pos-46*(left-1)))),a=pos,b=pos+l,type=k<required.length?required[k]:pick(options[di]);
  if(type==='jump'&&l<46)type='ramp';if(type==='split'&&l<42)type='bridge';
  let sign=rand()<.72?-prevSign:prevSign;prevSign=sign;let magnitude=rr(.35,.9)*d.turn*l/52;
  let straight=['jump','split','tunnel','barrier','platform','hurdle'].includes(type);let disp=straight?rr(-2,2):sign*magnitude*(type==='bank'?1.12:1);
  if(Math.abs(c+disp)>80)disp=-Math.sign(c)*Math.abs(disp);
  let slope=rr(.76,1.25)*d.slope*(type==='bank'?1.18:1);let m={id:idx++,start:a,end:b,type,c0:c,c1:c+disp,y0:y,y1:y-slope*l,width:d.width,openSide:rand()<.5?-1:1,phase:rand()*6.28};
  if(type==='jump'){
   let g0=a+Math.round(l*.53),g1=g0+(di===1?3:di===2?6:10)+Math.floor(rand()*(di===1?2:3));
   // First gap is a true manual-jump gap. Later gaps sometimes have launch ramps.
   m.gapRamp=gaps.length>0&&rand()<.55;m.gap0=g0;m.gap1=g1;gaps.push({start:g0,end:g1,ramp:m.gapRamp});
  }
  if(type==='split'){m.split0=a+10;m.split1=b-10;branches.push({start:m.split0,end:m.split1,side:rand()<.5?-1:1});}
  if(type==='barrier'){obstacles.push({s:a+Math.round(l*.68),width:d.width*(di===1?.24:di===2?.27:.30),amplitude:d.width*.28,phase:m.phase,rate:di===1?1.05:di===2?1.23:1.48,height:1.24,kind:'moving'});}
  if(type==='hurdle'||type==='barrier'){obstacles.push({s:a+Math.round(l*.30),width:d.width*(di===0?.52:di===1?.58:.64),amplitude:0,phase:m.phase,rate:0,height:di===0?.44:di===1?.52:.64,kind:'hurdle'});}
  if(type==='platform'){m.platform=platforms.length;m.platform0=a+Math.floor(l*.39);m.platform1=m.platform0+10;platforms.push({start:m.platform0,end:m.platform1,width:d.width*.76,amplitude:d.width*.18,phase:m.phase,rate:1.15});}
  modules.push(m);pos=b;c=m.c1;y=m.y1;
 }
 modules.push({start:pos,end:len+14,type:'finish',c0:c,c1:c,y0:y,y1:y-2,width:d.width});
 let primary=[];let j=0;
 for(let s=0;s<=len+14;s++){
  while(j<modules.length-1&&s>=modules[j].end)j++;
  let m=modules[j],t=clamp((s-m.start)/(m.end-m.start),0,1),arch=Math.pow(sin(Math.PI*t),2),x=mix(m.c0,m.c1,smooth(t)),h=mix(m.y0,m.y1,t),w=d.width*(1-(di>0?.09:0)*arch),split=0,gap=false;
  if(m.type==='ramp'){
   const start=m.start+Math.floor((m.end-m.start)*.25),crest=start+12,exit=crest+12;
   if(s>=start&&s<=crest)h+=2.5*smooth((s-start)/12);
   else if(s>crest&&s<exit)h+=2.5*(1-smooth((s-crest)/12));
  }
  if(m.type==='jump'){
   let rampStart=m.gap0-9;
   if(m.gapRamp&&s>=rampStart&&s<m.gap0)h+=1.7*Math.pow((s-rampStart)/9,2);
   if(s>=m.gap0&&s<m.gap1){gap=true;if(m.gapRamp)h+=1.7*(1-(s-m.gap0)/(m.gap1-m.gap0));}
  }
  if(m.type==='split'){
   let k=smooth((s-m.split0)/10)*smooth((m.split1-s)/10);
   w=d.width*(1+.78*k);split=k*(di===3?1.15:.90);
  }
  let railL=true,railR=true;
  if(di===1&&['open','bank'].includes(m.type)&&t>.25&&t<.76){if(m.openSide<0)railL=false;else railR=false;}
  if(di===2&& !['start','finish','tunnel'].includes(m.type)){railL=railR=false;if(m.type==='bridge'&&t<.2){railL=railR=true;}}
  if(di===3&&!['start','finish'].includes(m.type)){railL=railR=false;}
  if(m.type==='jump'&&s>=m.gap0-2&&s<m.gap1+2)railL=railR=false;
  primary.push({s,x,y:h,w,split,gap,railL,railR,type:m.type,module:j,platform:m.type==='platform'&&s>=m.platform0&&s<m.platform1?m.platform:-1});
 }
 for(let i=0;i<primary.length;i++){
  const p=primary[i],a=primary[Math.max(0,i-1)],b=primary[Math.min(primary.length-1,i+1)],dt=b.s-a.s||1;
  p.dx=(b.x-a.x)/dt;p.dy=(b.y-a.y)/dt;
  // Banking helps to balance centrifugal drift. Gap edge slopes use the local
  // take-off ramp, not the artificial interpolated drop inside the gap.
  p.curv=b.x-2*p.x+a.x;p.bank=clamp(-p.curv*12*(di===0?.7:1),-.25,.25);
  if(p.gap||b.gap||a.gap){p.dy=p.gap?-.15:(b.gap?(p.y-a.y):(b.y-p.y));}
  
 }
 // Stable pickup placement is independent of gameplay and the obstacle animation.
 const pr=rng(spec.seed^0x7e2f15c3);
 for(let m of modules){
  if(m.type==='start'||m.type==='finish'||m.type==='platform')continue;
  const next=modules[modules.indexOf(m)+1];if(m.type!=='jump'&&next&&['split','platform'].includes(next.type))continue;
  let s;
  if(m.type==='jump')s=m.gap0-16;
  else if(m.type==='split')s=Math.floor((m.split0+m.split1)/2);
  else if(m.type==='barrier'||m.type==='hurdle')s=m.end-9;
  else s=Math.round(m.start+(m.end-m.start)*(.34+pr()*.36));
  let p=primary[s],u=0;
  if(m.type==='split')u=(branches.find(a=>a.start===m.split0)?.side||1)*(p.split+p.w/2)/2;
  else if(m.type!=='jump')u=(pr()<.5?-1:1)*p.w*(.10+pr()*.14);
  pickups.push({id:pickups.length,s,u});
 }
 obstacles.sort((a,b)=>a.s-b.s);
 return {spec,code:code(spec),length:len,d,di,samples:primary,modules,obstacles,gaps,branches,pickups,platforms,startY};
}
function sample(track,s){
 const a=track.samples,i=clamp(Math.floor(s),0,a.length-1),p=a[i],q=a[Math.min(a.length-1,i+1)],t=clamp(s-i,0,1);
 return {s,x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),w:mix(p.w,q.w,t),split:mix(p.split,q.split,t),dx:mix(p.dx,q.dx,t),dy:mix(p.dy,q.dy,t),curv:mix(p.curv,q.curv,t),bank:mix(p.bank,q.bank,t),gap:p.gap,railL:p.railL,railR:p.railR,type:p.type,module:p.module,platform:track.platforms[p.platform]||null};
}
const R=.55;
function surface(p,u){return p.y+p.bank*u}
function platformU(o,time){return o.amplitude*sin(time*o.rate+o.phase);}
function supported(p,u,time=0){if(p.platform)return Math.abs(u-platformU(p.platform,time))<=p.platform.width/2+.14;return !p.gap&&Math.abs(u)<=p.w/2+.14&&!(p.split>.18&&Math.abs(u)<p.split-.10);}
function obstacleU(o,time){return o.amplitude*sin(time*o.rate+o.phase);}
function createBody(track){let p=sample(track,2);return {s:2,u:0,y:surface(p,0)+R,speed:0,lat:0,vy:0,ground:true,phase:'run',rotation:0,rollLat:0,time:0,attempt:0,penalty:0,falls:0,gapMisses:0,collisions:0,fallAge:0,airAge:0,cooldown:0,finish:false,maxSpeed:0,boostTime:0,pickups:new Set(),boostCount:0,gapTarget:null};}
function resetBody(track,b){let q=createBody(track);Object.assign(b,q,{time:b.time,penalty:b.penalty,falls:b.falls,gapMisses:b.gapMisses,collisions:b.collisions,maxSpeed:b.maxSpeed,boostCount:b.boostCount});return b;}
function startFall(b,reason){if(b.phase!=='run')return;b.phase='fall';b.ground=false;b.fallAge=0;b.falls++;b.penalty+=5;b.reason=reason;b.vy=Math.min(b.vy,-1.5);b.boostTime=0;b.gapTarget=null;}
function startGapFall(b,g){b.phase='gapfall';b.ground=false;b.fallAge=0;b.gapMisses++;b.reason='Missed the gap';b.gapTarget=g;b.boostTime=0;b.vy=Math.min(b.vy,-2.5);}
function recoverGap(track,b){const g=b.gapTarget;b.s=g.end+1.5;let p=sample(track,b.s);b.u=clamp(b.u,-p.w*.20,p.w*.20);b.y=surface(p,b.u)+R;b.speed=1.4;b.lat=0;b.vy=0;b.ground=true;b.phase='run';b.fallAge=0;b.airAge=0;b.cooldown=.25;b.gapTarget=null;}
function step(track,b,input,dt){
 const event={};if(b.finish)return event;
 if(b.phase==='fall'||b.phase==='gapfall'){
  b.fallAge+=dt;b.time+=dt;b.attempt+=dt;b.s+=b.speed*.36*dt;b.u+=b.lat*dt;b.vy-=12*dt;b.y+=b.vy*dt;b.speed*=Math.exp(-4*dt);
  if(b.phase==='gapfall'){b.s=Math.min(b.s,b.gapTarget.end+.5);if(b.fallAge>=.66){recoverGap(track,b);event.gapReset=true;}}
  else if(b.fallAge>=.95){resetBody(track,b);event.reset=true;}return event;
 }
 let p=sample(track,b.s),prevS=b.s,wasGround=b.ground,prevY=b.y,prevU=b.u,steer=clamp(input.steer||0,-1,1),gas=clamp(input.gas||0,0,1),brake=clamp(input.brake||0,0,1);
 b.time+=dt;b.attempt+=dt;b.cooldown=Math.max(0,b.cooldown-dt);b.boostTime=Math.max(0,b.boostTime-dt);
 const turbo=b.boostTime>0,capSpeed=track.d.maxSpeed*(turbo?1.30:1),limit=Math.max(capSpeed,b.speed-8*dt);
 const accel=1.8-p.dy*9.8+gas*3.8-brake*(8.8+b.speed*.19)-.006*b.speed*b.speed+(turbo?7*Math.max(0,1-brake*2):0);
 if(b.ground){b.speed=clamp(b.speed+accel*dt,0,limit);let lateral=steer*track.d.steer-p.curv*b.speed*b.speed*.43-p.bank*6.6; b.lat=(b.lat+lateral*dt)*Math.exp(-2.45*dt);}
 else{b.speed=clamp(b.speed+(gas*.35-.05+(turbo?2.2:0))*dt,0,limit);b.lat=(b.lat+(steer*2.2-p.curv*b.speed*b.speed*.38)*dt)*Math.exp(-.45*dt);b.vy-=10.5*dt;}
 if(wasGround&&p.platform)b.u+=platformU(p.platform,b.attempt)-platformU(p.platform,b.attempt-dt);
 if(wasGround&&input.jump){b.ground=false;wasGround=false;b.airAge=0;b.vy=clamp(clamp(p.dy*b.speed,-6,4.5)+5.55+.04*b.speed+Math.max(0,p.dy)*b.speed*.35,.5,9.3);event.jump=true;}
 b.lat=clamp(b.lat,-5.6,5.6);b.s+=b.speed*dt;b.u+=b.lat*dt;b.rotation+=b.speed*dt/R;b.rollLat+=b.lat*dt/R;b.maxSpeed=Math.max(b.maxSpeed,b.speed);
 let q=sample(track,b.s),lim=q.w/2-R*.72;
 if(!q.gap&&Math.abs(b.u)>lim&&((b.u<0&&q.railL)||(b.u>0&&q.railR))&&(track.di<=1||b.y<surface(q,b.u)+R+.55)){
  b.u=Math.sign(b.u)*lim;if(Math.sign(b.lat)===Math.sign(b.u))b.lat*=-.48;if(b.cooldown<=0){b.speed*=.89;b.collisions++;event.hit=true;b.cooldown=.30;}
 }
 let roadY=surface(q,b.u)+R,on=supported(q,b.u,b.attempt);
 if(!b.gapTarget&&q.gap&&Math.abs(b.u)<=q.w/2+.14){b.gapTarget=track.gaps.find(g=>b.s>=g.start&&b.s<g.end)||null;}
 if(b.gapTarget&&Math.abs(b.u)>q.w/2+.45)b.gapTarget=null;
 if(wasGround&&!on){
  b.ground=false;b.airAge=0;b.y=prevY;b.vy=clamp(p.dy*b.speed+p.bank*b.lat,-9,6.2);
  if(q.gap&&b.vy>1.1)event.jump=true;
 }else if(wasGround&&on){b.y=roadY;b.vy=0;b.airAge=0;}
 if(!b.ground){
  b.airAge+=dt;b.y+=b.vy*dt;
  // Below the far lip means a missed gap, not a side fall or a free landing.
  if(b.gapTarget&&((b.s>=b.gapTarget.end&&b.y<roadY-.045)||(b.y<roadY-2.7)||b.airAge>3.5)){
   startGapFall(b,b.gapTarget);event.gapFall=true;return event;
  }
  if(b.gapTarget&&b.s>=b.gapTarget.end)b.gapTarget=null;
  if(on&&b.vy<=0&&b.y<=roadY&&prevY>=roadY-.32){b.y=roadY;b.vy=0;b.ground=true;b.airAge=0;b.gapTarget=null;event.land=true;}
  else if(b.y<roadY-3.2||b.airAge>3.5){startFall(b,q.split>.18?'Missed the fork':'Off the edge');event.fall=true;return event;}
 }
 // Jumpable barriers collide only while the underside of the sphere is too low.
 for(let o of track.obstacles){
  if(o.s<prevS-1.1||o.s>b.s+1.1)continue;
  let op=sample(track,o.s),u=obstacleU(o,b.attempt),half=o.kind==='hurdle'?.72:1.1;
  if(Math.abs(o.s-b.s)<half&&Math.abs(b.u-u)<o.width/2+R&&b.y-R<surface(op,b.u)+o.height-.025&&b.cooldown<=0){
   let away=Math.sign(b.u-u)||1;b.speed*=o.kind==='hurdle'?.43:.54;b.lat=clamp(b.lat+away*(o.kind==='hurdle'?.65:2.6),-5.6,5.6);b.cooldown=.55;b.collisions++;event.hit=true;
  }
 }
 for(let o of track.pickups){
  if(b.pickups.has(o.id)||o.s<prevS-1.25||o.s>b.s+1.25)continue;
  let op=sample(track,o.s);
  if(Math.abs(o.s-b.s)<1.25&&Math.abs(b.u-o.u)<1.23&&Math.abs(b.y-(surface(op,o.u)+.93))<1.22){
   b.pickups.add(o.id);b.boostCount++;b.boostTime=2.8;b.speed=Math.min(track.d.maxSpeed*1.30,b.speed+4);b.maxSpeed=Math.max(b.maxSpeed,b.speed);event.boost=true;
  }
 }
 if(b.s>=track.length&&b.ground&&on){b.finish=true;b.s=track.length;b.phase='finish';event.finish=true;}
 return event;
}
function par(track){return Math.round(track.length/(track.d.maxSpeed*.69)+6);}
function medal(track,time){let p=par(track);return time<=p*.86?'Gold':time<=p?'Silver':time<=p*1.4?'Bronze':'Finished';}
const api={DIFFICULTIES,LENGTHS,THEMES,D,rng,hash,randomSeed,normalize,code,decode,daily,campaign,endless,generate,sample,surface,supported,platformU,obstacleU,R,createBody,resetBody,step,par,medal,clamp,mix};
if(typeof module!=='undefined')module.exports=api;root.RollboundTrack=api;
})(typeof window!=='undefined'?window:globalThis);
