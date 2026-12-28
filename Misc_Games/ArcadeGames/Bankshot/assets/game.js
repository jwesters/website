'use strict';
const P=Physics,$=id=>document.getElementById(id),canvas=$('board');
let ctx=canvas.getContext('2d');
const names=['Amber','Mint'],colors=['#ffc366','#73e3ce'];
const prefs={sound:true,guide:true,theme:'dark',track:'after-hours',musicVol:35,sfxVol:80};
const trackNames=['after-hours','neon-drift','pocket-groove'];
try{Object.assign(prefs,JSON.parse(localStorage.getItem('bankshot-prefs')||'{}'));}catch{}
prefs.theme=prefs.theme==='light'?'light':'dark';
prefs.track=trackNames.includes(prefs.track)||prefs.track==='off'?prefs.track:'after-hours';
prefs.musicVol=P.clamp(Number(prefs.musicVol)||0,0,100);prefs.sfxVol=P.clamp(Number(prefs.sfxVol)||0,0,100);
$('sound').checked=prefs.sound;$('guide').checked=prefs.guide;$('theme').value=prefs.theme;$('track').value=prefs.track;
$('musicVol').value=prefs.musicVol;$('sfxVol').value=prefs.sfxVol;
$('musicVolValue').textContent=prefs.musicVol+'%';$('sfxVolValue').textContent=prefs.sfxVol+'%';
document.documentElement.dataset.theme=prefs.theme;
let state={mode:'cpu',difficulty:'normal',target:500,round:1,turn:0,starter:0,shots:[0,0],totals:[0,0],pucks:[],phase:'ready',cpuAt:0};
let angle=0,position=P.START.y,power=0,meterTravel=0,drag=null,aimSelected=false,last=performance.now(),acc=0,guideCache=null,guideKey='',cpuPlan=null,cpuElapsed=0;
const sounds={},lastSound={};
for(const name of ['bank','hit','wall','pit','shoot']){
 sounds[name]={i:0,pool:Array.from({length:3},()=>{let a=new Audio('assets/'+name+'.wav');a.preload='auto';a.preservesPitch=false;return a;})};
}
const music=new Audio();music.preload='none';music.loop=true;let loadedTrack='',audioUnlocked=false;
function syncMusic(){
 music.volume=prefs.musicVol/100;
 if(prefs.track==='off'){music.pause();return;}
 if(loadedTrack!==prefs.track){music.pause();loadedTrack=prefs.track;music.src='assets/music/'+loadedTrack+'.mp3';}
 if(audioUnlocked&&music.paused){try{music.play().catch(()=>{});}catch{}}
}
function unlockAudio(){audioUnlocked=true;syncMusic();}
document.addEventListener('pointerdown',unlockAudio,{passive:true});
document.addEventListener('keydown',unlockAudio);
function play(name,force=100){
 if(!prefs.sound||!prefs.sfxVol||!sounds[name])return;
 let now=performance.now();if(name!=='shoot'&&name!=='pit'&&now-(lastSound[name]??-100)<28)return;
 lastSound[name]=now;
 try{let entry=sounds[name],a=entry.pool[entry.i++%entry.pool.length];a.currentTime=0;a.volume=prefs.sfxVol/100*Math.min(.95,Math.max(.17,Math.sqrt(force/750)));a.playbackRate=.94+Math.random()*.12;a.play().catch(()=>{});}catch{}
}
function savePrefs(){
 prefs.sound=$('sound').checked;prefs.guide=$('guide').checked;
 prefs.theme=$('theme').value==='light'?'light':'dark';prefs.track=$('track').value;
 prefs.musicVol=P.clamp(+$('musicVol').value,0,100);prefs.sfxVol=P.clamp(+$('sfxVol').value,0,100);
 $('musicVolValue').textContent=prefs.musicVol+'%';$('sfxVolValue').textContent=prefs.sfxVol+'%';
 let changed=document.documentElement.dataset.theme!==prefs.theme;
 document.documentElement.dataset.theme=prefs.theme;if(changed)orient();
 syncMusic();try{localStorage.setItem('bankshot-prefs',JSON.stringify(prefs));}catch{}
}
for(const id of ['sound','guide','theme','track'])$(id).onchange=savePrefs;
$('musicVol').oninput=$('sfxVol').oninput=savePrefs;
const modalOpen=()=>!!document.querySelector('dialog[open]');
const isCPU=()=>state.mode==='cpu'&&state.turn===1;
const canAim=()=>state.phase==='ready'&&!isCPU()&&!modalOpen();
const canMeter=()=>['ready','meter'].includes(state.phase)&&!isCPU()&&!modalOpen();
function name(t){return t===1&&state.mode==='cpu'?'CPU':names[t];}
function setAim(a=angle,pos=position){
 angle=P.clamp(Math.round(a*4)/4,-P.angleLimit,P.angleLimit);
 position=P.clamp(Math.round(pos),P.positionMin,P.positionMax);
 guideKey='';
}
function shownPower(p,visible=true){
 power=P.clamp(p,0,100);
 $('meterFill').style.width=power+'%';$('meterNeedle').style.left=power+'%';
 $('powerValue').textContent=visible?Math.round(power)+'%':'—';
}
function resetMeter(){meterTravel=0;shownPower(0,false);}
let liveScores=[-1,-1];
function updateScores(force=false){
 for(let t=0;t<2;t++){
  let points=P.total(state.pucks,t);
  if(force||points!==liveScores[t]){
   liveScores[t]=points;
   $('score'+t).innerHTML=state.totals[t]+((state.phase==='round'||state.phase==='over')?'':' <span class="live">+'+points+'</span>');
  }
 }
}
function updateUI(){
 for(let t=0;t<2;t++){
  $('name'+t).textContent=name(t);
  $('team'+t).classList.toggle('active',state.phase!=='round'&&state.phase!=='over'&&state.turn===t);
  $('pucks'+t).innerHTML=Array.from({length:4},(_,i)=>'<i class="'+(i<state.shots[t]?'used':'')+'"></i>').join('');
 }
 updateScores(true);
 $('round').textContent='ROUND '+state.round;$('target').textContent='First to '+state.target;
 $('status').textContent=state.phase==='moving'?'Pucks rolling…':state.phase==='round'?'Round complete':state.phase==='over'?'Match complete':isCPU()?'CPU aiming…':state.phase==='meter'?'Choose power':name(state.turn)+"’s turn";
 $('shoot').disabled=$('meterHit').disabled=!['ready','meter'].includes(state.phase)||isCPU();
 $('shoot').textContent=state.phase==='meter'?'Shoot!':'Start meter';
 $('shoot').classList.toggle('armed',state.phase==='meter');
 $('meterHit').setAttribute('aria-label',state.phase==='meter'?'Stop power meter and shoot':'Start power meter');
 $('meterHit').classList.toggle('running',state.phase==='meter'||state.phase==='cpuAim');
}
function reset(){
 state={mode:$('mode').value,difficulty:$('difficulty').value,target:+$('goal').value,round:1,turn:0,starter:0,shots:[0,0],totals:[0,0],pucks:[],phase:'ready',cpuAt:0};
 drag=null;aimSelected=false;canvas.style.cursor='default';acc=0;cpuPlan=null;setAim(0,P.START.y);resetMeter();updateUI();
}
function shoot(a,p,pos,internal=false){
 if(internal){if(state.phase!=='cpuAim')return;}
 else if(state.phase!=='meter'||!canMeter())return;
 state.pucks.push(P.launch(state.turn,a,p,pos));state.shots[state.turn]++;state.phase='moving';acc=0;drag=null;aimSelected=false;guideKey='';
 shownPower(p);play('shoot',380);updateUI();
}
function meterAction(){
 if(!canMeter())return;
 if(state.phase==='ready'){state.phase='meter';drag=null;aimSelected=false;canvas.style.cursor='default';meterTravel=0;shownPower(0);updateUI();}
 else shoot(angle,power,position);
}
function cancelMeter(){if(state.phase==='meter'){state.phase='ready';resetMeter();updateUI();}else if(aimSelected){aimSelected=false;drag=null;canvas.style.cursor='default';updateUI();}}
$('shoot').onclick=$('meterHit').onclick=meterAction;
function nextTurn(){
 state.phase='ready';aimSelected=false;drag=null;canvas.style.cursor='default';state.cpuAt=performance.now()+600;cpuPlan=null;setAim(0,P.START.y);resetMeter();updateUI();
}
function finishShot(){
 P.settle(state.pucks);
 if(state.shots[0]===4&&state.shots[1]===4){
  let scores=[P.total(state.pucks,0),P.total(state.pucks,1)];
  state.totals=state.totals.map((v,i)=>v+scores[i]);
  let win=Math.max(...state.totals)>=state.target&&state.totals[0]!==state.totals[1];state.phase=win?'over':'round';
  $('resultTitle').textContent=win?name(state.totals[0]>state.totals[1]?0:1)+' wins!':'Round '+state.round+' complete';
  $('resultScores').innerHTML=[0,1].map(i=>'<div style="color:var(--'+(i===0?'amber':'mint')+')"><strong>'+name(i)+'</strong><b>'+state.totals[i]+'</b><small>Round: +'+scores[i]+'</small></div>').join('');
  $('resultText').textContent=win?'Final score':state.totals[0]===state.totals[1]&&state.totals[0]>=state.target?'Tied at the target — play another round.':'The starting player alternates each round.';
  $('next').textContent=win?'Play again':'Next round';$('results').showModal();updateUI();return;
 }
 state.turn=1-state.turn;if(state.shots[state.turn]>=4)state.turn=1-state.turn;nextTurn();
}
$('next').onclick=()=>{let over=state.phase==='over';$('results').close();if(over){reset();return;}state.round++;state.starter=1-state.starter;state.turn=state.starter;state.shots=[0,0];state.pucks=[];nextTurn();};
$('results').addEventListener('cancel',e=>e.preventDefault());
$('endNew').onclick=()=>{$('results').close();$('setup').showModal();};
$('newGame').onclick=()=>$('setup').showModal();$('settings').onclick=()=>$('options').showModal();$('help').onclick=()=>$('instructions').showModal();
$('mode').onchange=()=>$('difficulty').disabled=$('mode').value==='local';
$('setup').addEventListener('close',()=>{
 if($('setup').returnValue==='start')reset();
 else if(state.phase==='round'||state.phase==='over')$('results').showModal();
 $('setup').returnValue='';
});
$('options').addEventListener('close',savePrefs);
document.addEventListener('keydown',e=>{
 if(modalOpen())return;
 if(e.code==='Escape'){
  if(state.phase==='meter'||aimSelected){e.preventDefault();cancelMeter();}
  return;
 }
 if(e.code==='Space'&&canMeter()){e.preventDefault();if(!e.repeat)meterAction();return;}
 if(!canAim()||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 const up=['ArrowUp','KeyW','ArrowLeft'].includes(e.code),down=['ArrowDown','KeyS','ArrowRight'].includes(e.code);
 if(up||down){
  e.preventDefault();
  const direction=up?-1:1;
  if(e.shiftKey)setAim(angle,position+direction*4);
  else setAim(angle+direction*.5,position);
 }
});
const portraitQuery=matchMedia('(max-width: 650px) and (orientation: portrait)');
let portrait=portraitQuery.matches,bg=null;
function xy(e){
 let r=canvas.getBoundingClientRect(),u=(e.clientX-r.left)*canvas.width/r.width,v=(e.clientY-r.top)*canvas.height/r.height;
 return portrait?{x:P.W-v,y:u}:{x:u,y:v};
}
function aimAt(v){
 const dx=v.x-P.START.x,dy=v.y-position;
 if(dx>8)setAim(Math.atan2(dy,dx)*180/Math.PI,position);
}
function selectAim(selected){aimSelected=selected;canvas.style.cursor=selected?'crosshair':'default';}
function nearStone(v){
 const r=canvas.getBoundingClientRect(),hit=Math.min(55,Math.max(P.R+12,20*canvas.width/Math.max(1,r.width)));
 return Math.hypot(v.x-P.START.x,v.y-position)<=hit;
}
function inLaunch(v){return v.y>=P.divider.a.y+P.divider.radius&&v.y<=P.bounds.bottom&&v.x>=P.bounds.left&&v.x<=P.bounds.right;}
canvas.addEventListener('pointerdown',e=>{
 if(!canAim()||e.button>0)return;
 const v=xy(e);
 if(!inLaunch(v))return;
 // A click anywhere ahead of the launch stone sets its direction immediately.
 // Clicking the stone itself also supports pick-up-and-point and click-and-drag.
 if(aimSelected&&v.x>P.START.x+8){aimAt(v);drag=null;selectAim(false);return;}
 if(nearStone(v)&&v.x<=P.START.x+P.R+6){
  selectAim(true);drag={id:e.pointerId,type:'aim',x:v.x,y:v.y,moved:false};canvas.setPointerCapture(e.pointerId);return;
 }
 if(v.x>P.START.x+8){
  aimAt(v);selectAim(false);drag={id:e.pointerId,type:'direct',x:v.x,y:v.y,moved:false};canvas.setPointerCapture(e.pointerId);return;
 }
 // Click behind the stone (or Shift + W/S) to move its starting track.
 if(v.x>=55&&v.x<=P.START.x+8){
  selectAim(false);setAim(angle,v.y);drag={id:e.pointerId,type:'position',x:v.x,y:v.y,moved:false};canvas.setPointerCapture(e.pointerId);
 }
});
canvas.addEventListener('pointermove',e=>{
 if(!canAim())return;
 const v=xy(e);
 if(drag&&e.pointerId===drag.id){
  if(drag.type==='position'){setAim(angle,v.y);return;}
  if(drag.type==='direct'){aimAt(v);canvas.style.cursor='crosshair';return;}
  if(Math.hypot(v.x-drag.x,v.y-drag.y)>12)drag.moved=true;
 }
 if(aimSelected){aimAt(v);canvas.style.cursor='crosshair';}
 else canvas.style.cursor=nearStone(v)?'pointer':inLaunch(v)&&v.x>P.START.x+8?'crosshair':'default';
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const was=drag;drag=null;
 if(was.type==='direct'||(was.type==='aim'&&was.moved)){aimAt(xy(e));selectAim(false);}
});
canvas.addEventListener('pointercancel',()=>{drag=null;selectAim(false);});
function rr(x,y,w,h,r,fill,stroke,width=1){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(x,y,X,Y,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function text(t,x,y,size,color,align='center',weight=700){
 ctx.save();ctx.translate(x,y);if(portrait)ctx.rotate(Math.PI/2);ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,0,0);ctx.restore();
}
function table(){
 const {W,H,bounds,rails,divider,zones,PIT,HOG_LINE}=P;
 const light=prefs.theme==='light';
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,light?'#a8c5bb':'#263c3f');g.addColorStop(.15,light?'#ebf2e9':'#547678');g.addColorStop(.47,light?'#9fb8aa':'#293b3d');g.addColorStop(1,light?'#6f9989':'#172b2e');
 rr(0,0,W,H,26,g,'#78999a',2);
 rr(12,12,W-24,H-24,19,light?'#738b7c':'#0e2225',light?'#98a89b':'#112122',2);
 let surface=ctx.createLinearGradient(0,26,0,H-26);surface.addColorStop(0,light?'#d0e9d8':'#305852');surface.addColorStop(.49,light?'#e5efdc':'#203f3f');surface.addColorStop(1,light?'#c2e0d5':'#244c4c');
 rr(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,10,surface);
 ctx.save();ctx.beginPath();ctx.roundRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,10);ctx.clip();
 // A subtle brushed finish and grouped score bands are original Bankshot graphics.
 for(let x=30;x<W;x+=38)line(x,26,x,H-26,'#b4e9d70b');
 for(let y=34;y<H;y+=12)line(26,y,W-26,y,'#e2ffee05');
 const fills=light?['#e4ce9c','#c6dcbc','#a8d5c6','#c1dfdc']:['#7a8b62','#507b65','#3e7069','#325e62'];
 for(let i=0;i<zones.length;i++){let z=zones[i];ctx.fillStyle=fills[i];ctx.fillRect(z.from,26,z.to-z.from,177);
  line(z.to,26,z.to,203,'#dff2d7ab',2);text(String(z.value),(z.from+z.to)/2,portrait?112:55,portrait?34:29,light?'#253d34':'#edf5d9','center',850);
 }
 // Recessed collection tray, rather than a flat zero-point band.
 rr(28,28,PIT-28,174,6,'#142629','#101c1d',2);
 let pitG=ctx.createLinearGradient(0,30,0,202);pitG.addColorStop(0,'#0c1b1d');pitG.addColorStop(.17,'#2c4040');pitG.addColorStop(1,'#142125');
 rr(32,32,PIT-36,166,4,pitG);
 // A thin gold strip is the supported overhang (200-point) zone.
 ctx.fillStyle=light?'#dfb66766':'#ffc3664a';ctx.fillRect(PIT,26,P.R,177);
 line(PIT,26,PIT,203,'#e9b18b',4);text('PIT',58,portrait?114:43,portrait?25:16,'#e9b18b');
 // Launch box, with tick marks for the starting position.
 rr(65,242,120,137,12,light?'#ffffff68':'#1e383b4d',light?'#7ca99b':'#7cafab',2);
 for(let y=P.positionMin;y<=P.positionMax;y+=15)line(77,y,86,y,light?'#588d83':'#91b5b4',2);
 // Return-lane hog line: a short shot is removed at the end of its turn.
 ctx.setLineDash([10,6]);line(HOG_LINE,26,HOG_LINE,203,light?'#a35e23':'#edc57f',4);ctx.setLineDash([]);
 // Faint directional tracks and separated runway.
 for(const [x,y,d] of [[560,311,1],[720,311,1],[875,311,1],[880,112,-1],[720,112,-1]]){
  line(x-13*d,y-11,x,y,light?'#71998b55':'#afdad233',3);line(x-13*d,y+11,x,y,light?'#71998b55':'#afdad233',3);
 }
 ctx.restore();
 ctx.lineCap='round';
 line(divider.a.x,divider.a.y+3,divider.b.x,divider.b.y+3,'#091d20',24);
 line(divider.a.x,divider.a.y,divider.b.x,divider.b.y,'#6a8580',14);
 line(divider.a.x+4,divider.a.y-3,divider.b.x,divider.b.y-3,'#b4bf9e',3);
 for(let {a,b} of rails){
  line(a.x,a.y,b.x,b.y,'#112424',20);line(a.x,a.y,b.x,b.y,'#5e817f',13);line(a.x,a.y,b.x,b.y,'#dbedb4',5);
  // End cap hardware for the spring cushions.
  for(let v of [a,b]){ctx.beginPath();ctx.arc(v.x,v.y,10,0,Math.PI*2);ctx.fillStyle='#233c3d';ctx.fill();ctx.strokeStyle='#b9d9bc';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(v.x,v.y,3,0,Math.PI*2);ctx.fillStyle='#dce4c9';ctx.fill();}
 }
 ctx.lineCap='butt';
}
function orient(){
 portrait=portraitQuery.matches;canvas.width=portrait?P.H:P.W;canvas.height=portrait?P.W:P.H;
 bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;
 let mainCtx=ctx;ctx=bg.getContext('2d');
 if(portrait)ctx.setTransform(0,-1,1,0,0,P.W);
 table();ctx=mainCtx;draw();
}
portraitQuery.addEventListener?.('change',orient);
function drawPuck(p,ghost=false,scale=1,x=p.x,y=p.y){
 const r=P.R*scale;ctx.save();ctx.globalAlpha=ghost?.84:1;
 ctx.beginPath();ctx.ellipse(x+2,y+4,r+2,r+1,0,0,Math.PI*2);ctx.fillStyle='#0b171a99';ctx.fill();
 let g=ctx.createRadialGradient(x-r*.4,y-r*.45,1,x,y,r);g.addColorStop(0,p.team===0?'#ffe8ad':'#c4fff0');g.addColorStop(.6,colors[p.team]);g.addColorStop(1,p.team===0?'#996525':'#287b77');
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=p.team===0?'#ffe2a1':'#b8fff1';ctx.lineWidth=1;ctx.stroke();
 // Steel ball-bearing appearance in the middle, retained in an original mint/amber housing.
 let m=ctx.createRadialGradient(x-r*.24,y-r*.29,.3,x,y,r*.59);m.addColorStop(0,'#ffffff');m.addColorStop(.25,'#e0eaed');m.addColorStop(.65,'#87979f');m.addColorStop(.9,'#26373a');m.addColorStop(1,'#c2d0d0');
 ctx.beginPath();ctx.arc(x,y,r*.6,0,Math.PI*2);ctx.fillStyle=m;ctx.fill();ctx.strokeStyle='#22333388';ctx.lineWidth=.8;ctx.stroke();
 ctx.restore();
}
function draw(){
 if(!bg)return;
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);
 if(portrait)ctx.setTransform(0,-1,1,0,0,P.W);
 if(['ready','meter','cpuAim'].includes(state.phase)){
  let a=angle*Math.PI/180,p={team:state.turn,x:P.START.x,y:position};
  if(prefs.guide&&!isCPU()){
   let key=angle+':'+position;
   if(key!==guideKey){guideKey=key;guideCache=P.predict([],state.turn,angle,77,true,position).points;}
   ctx.beginPath();ctx.moveTo(p.x,p.y);
   // The guide shows a limited route, not an exact scoring prediction.
   for(let i=0;i<Math.min(guideCache.length,20);i++)ctx.lineTo(...guideCache[i]);
   ctx.setLineDash([6,9]);ctx.strokeStyle=prefs.theme==='light'?'#35675ba0':'#d8f8cba0';ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);
  }
  let len=aimSelected?105:80,ex=p.x+Math.cos(a)*len,ey=p.y+Math.sin(a)*len;const ink=prefs.theme==='light'?(state.turn===0?'#925411':'#16786b'):colors[state.turn];
  line(p.x,p.y,ex,ey,ink,4);line(ex,ey,ex-13*Math.cos(a-.6),ey-13*Math.sin(a-.6),ink,4);line(ex,ey,ex-13*Math.cos(a+.6),ey-13*Math.sin(a+.6),ink,4);
  if(aimSelected){ctx.beginPath();ctx.arc(p.x,p.y,P.R+7,0,Math.PI*2);ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();}
  drawPuck(p,true);
 }
 let pi=0;
 for(let p of state.pucks){
  if(!p.out){drawPuck(p);if(P.cliffhanger(p)&&Math.hypot(p.vx,p.vy)<.01){ctx.beginPath();ctx.arc(p.x,p.y,P.R+3,0,Math.PI*2);ctx.strokeStyle='#ffc366';ctx.lineWidth=2;ctx.stroke();}}
  else if(p.reason==='pit'){
   // Collect discarded pucks visibly in two columns, four rows.
   drawPuck(p,false,.8,44+(pi%2)*24,72+Math.floor(pi/2)*29);pi++;
  }
 }
}
function frame(now){
 let dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
 if(!modalOpen()){
  if(state.phase==='moving'){
   acc+=dt;while(acc>=P.DT){P.step(state.pucks,P.DT,(n,f)=>play(n,f));acc-=P.DT;}
   if(!P.moving(state.pucks)){acc=0;finishShot();}else updateScores();
  }else if(state.phase==='meter'){
   meterTravel=(meterTravel+dt*76)%200;shownPower(meterTravel<=100?meterTravel:200-meterTravel);
  }else if(state.phase==='ready'&&isCPU()&&now>=state.cpuAt){
   cpuPlan=P.cpuPick(state.pucks,state.turn,state.difficulty);cpuElapsed=0;
   setAim(cpuPlan.angle,cpuPlan.position);state.phase='cpuAim';shownPower(0);updateUI();
  }else if(state.phase==='cpuAim'){
   cpuElapsed+=dt;shownPower(Math.min(cpuPlan.power,cpuElapsed*105));
   if(cpuElapsed>=cpuPlan.power/105+.15)shoot(cpuPlan.angle,cpuPlan.power,cpuPlan.position,true);
  }
 }
 draw();requestAnimationFrame(frame);
}
setAim(0,P.START.y);resetMeter();updateUI();orient();$('setup').showModal();requestAnimationFrame(frame);
