(()=>{'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2, PACE=1.95;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('dirtRush.'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('dirtRush.'+k,JSON.stringify(v))}catch{}};
const hash=s=>{let h=2166136261;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function rng(seed){let t=hash(seed);return()=>{t=(t+0x6D2B79F5)|0;let x=Math.imul(t^t>>>15,1|t);x^=x+Math.imul(x^x>>>7,61|x);return((x^x>>>14)>>>0)/4294967296}}
const B=[
 {name:'Desert',sky:'#e8b273',sky2:'#ffe0a2',far:'#b26f50',near:'#914b32',ground:'#d58b48',edge:'#a45e31',road:'#c77c43',line:'#e5a560',plant:'#596847',hazard:'sand',effect:.87},
 {name:'Pine forest',sky:'#86b8c6',sky2:'#d2e1c9',far:'#719085',near:'#395e53',ground:'#637f50',edge:'#543e32',road:'#ac754a',line:'#c18b5b',plant:'#254b3f',hazard:'mud',effect:.62},
 {name:'Alpine snow',sky:'#95b8da',sky2:'#e7f5ff',far:'#9aafc5',near:'#658596',ground:'#c9dde2',edge:'#7294a8',road:'#a5bdc6',line:'#d6edf0',plant:'#385e64',hazard:'ice',effect:.8},
 {name:'Jungle',sky:'#85c5bc',sky2:'#d2e9ad',far:'#609879',near:'#2f6f53',ground:'#58834a',edge:'#4f5536',road:'#98704b',line:'#b49865',plant:'#235e3c',hazard:'mud',effect:.59},
 {name:'Volcanic',sky:'#77636b',sky2:'#dd9775',far:'#895257',near:'#503941',ground:'#54434b',edge:'#342a34',road:'#76605c',line:'#a38876',plant:'#362c39',hazard:'ash',effect:.79},
 {name:'Night stadium',sky:'#182b50',sky2:'#48699a',far:'#273a55',near:'#394b68',ground:'#5d6d70',edge:'#633c2c',road:'#a17149',line:'#d9aa78',plant:'#63767e',hazard:'sand',effect:.77},
 {name:'Autumn hills',sky:'#93b8c0',sky2:'#ffe0a2',far:'#b1a56b',near:'#8c6d40',ground:'#a78c54',edge:'#704d34',road:'#a97649',line:'#d6aa71',plant:'#bc6135',hazard:'mud',effect:.69},
 {name:'Red rock canyon',sky:'#8cbecb',sky2:'#f2dcab',far:'#cc8b6c',near:'#9a4e3a',ground:'#c27d52',edge:'#833d30',road:'#b86c44',line:'#df9b68',plant:'#6c7952',hazard:'sand',effect:.78},
 {name:'Swamp',sky:'#9daaa0',sky2:'#d0d8b2',far:'#728b79',near:'#405f50',ground:'#657851',edge:'#403f32',road:'#817253',line:'#a99a73',plant:'#315747',hazard:'mud',effect:.51},
 {name:'Coastal bluffs',sky:'#7bb8cb',sky2:'#d9f1e0',far:'#6b9ea6',near:'#43858b',ground:'#91a86b',edge:'#655742',road:'#b19161',line:'#d2b887',plant:'#3f7865',hazard:'sand',effect:.8}
];
const names=[['Sandstone Sprint','Pine Needle Run','Frost Hollow','Canopy Run','Cinder Flats','Floodlight Oval','Maple Ridge','Copper Mesa','Bayou Bend','Coastal Kick'],['Dune Breaker','Timberline Trial','Glacier Crossing','Vine Valley','Ashfall Ridge','Afterburn Arena','Golden Switchback','Redstone Run','Marsh Madness','Pacific Drop'],['Scorpion Summit','Black Pine Pass','Avalanche Ridge','Emerald Gauntlet','Caldera Clash','Midnight Thunder','Rustwood Run','Devil’s Canyon','Quagmire Circuit','Storm Coast']];
const diffNames=['Easy','Medium','Hard'],colors=['#ffbb39','#f65b51','#42bded','#7eda77','#b594ff','#f3f2e8','#ef7eca','#343c49'];
const settings=Object.assign({bike:colors[0],rider:colors[2],music:0,musicVol:.35,sfxVol:.55,light:false,name:'Racer'},load('settings',{}));
let records=load('records',{}),mode='fixed',diff=0,index=0,randomSeed='',track,game=null,modalType='',scoreRequest=0;
const storeSettings=()=>save('settings',settings);
function makeTrack(seed,d,biome,opts={}){
 const rand=rng('course-v1|'+seed+'|'+d),pick=a=>a[Math.floor(rand()*a.length)],l=opts.laps|| (d===0?1:2),len=Math.round((d===0?2800:d===1?1850:2200)+rand()*250);
 const ramps=[],items=[];let head=65,id=0; const safe=(x)=>!ramps.some(t=>x>t.start-8&&x<t.end+8);
 while(head<len-100){
  head+=30+rand()*(d===0?42:d===1?28:15);
  let style=pick(d===0?['table','hill','jump']:d===1?['table','jump','double','whoops','hill']:['double','jump','whoops','wall','table','hill']);
  let count=style==='whoops'?3:style==='double'?2:1;
  for(let n=0;n<count;n++){
   let h=style==='whoops'?1.6+rand()*.9:style==='wall'?6+rand()*2:style==='hill'?3.5+rand()*2:4.8+rand()*3+d*.4;
   let up=style==='whoops'?6:style==='wall'?12:14+rand()*7,flat=style==='table'?9+rand()*5:0,down=style==='whoops'?7:16+rand()*12;
   if(head+up+flat+down>=len-60)break;
   ramps.push({start:head,crest:head+up,drop:head+up+flat,end:head+up+flat+down,h,style,launch:style!=='hill'&&style!=='whoops'});
   head+=up+flat+down+(count>1?3:0);
  }
 }
 // One or two obstructions per safe flat section, always leave at least two lanes open.
 for(let x=85;x<len-55;x+=18+rand()*18){
  if(!safe(x))continue;
  const lane=Math.floor(rand()*4),v=rand();
  const kind=v<.30?'boost':v<.49?'cool':v<.72?B[biome].hazard:pick(['rock','log','pothole']);
  const width=kind==='cool'||kind==='boost'?9:kind==='rock'||kind==='log'?4:10;
  items.push({id:id++,x,lane,kind,width});
  if(d>0&&rand()<.24&&kind!=='boost'&&kind!=='cool')items.push({id:id++,x:x+1,lane:(lane+1+Math.floor(rand()*2))%4,kind:pick(['rock','pothole',B[biome].hazard]),width:5});
 }
 // Guaranteed boost and cooling strips at the start, in separate lanes.
 items.push({id:id++,x:38,lane:1,kind:'boost',width:10},{id:id++,x:38,lane:2,kind:'cool',width:10});
 items.sort((a,b)=>a.x-b.x);
 return {seed,d,biome,laps:l,length:len,total:len*l,ramps,items,name:opts.name||B[biome].name+' Circuit',key:opts.key||seed,day:opts.day||null};
}
function height(t,x){x=((x%t.length)+t.length)%t.length;for(const r of t.ramps){if(x<r.start)break;if(x<=r.end){if(x<r.crest)return r.h*(x-r.start)/(r.crest-r.start);if(x<=r.drop)return r.h;return r.h*(r.end-x)/(r.end-r.drop)}}return 0}
function slope(t,x){return Math.atan2(height(t,x+.32)-height(t,x-.32),.64)}
function crossedRamp(t,a,b){let lap=Math.floor(a/t.length);for(const r of t.ramps){if(!r.launch)continue;let pos=lap*t.length+r.drop;if(pos<a)pos+=t.length;if(a<pos&&b>=pos)return r}return null}
function makeFixed(d,i){return makeTrack('fixed-'+d+'-'+i,d,i,{name:names[d][i],key:'fixed-'+d+'-'+i})}
function makeRandom(){const b=hash(randomSeed+'biome')%B.length;return makeTrack('random-'+randomSeed,diff,b,{name:B[b].name+' Run',key:'random-'+diff+'-'+randomSeed})}
function makeDaily(){const day=DailyOnline.dayKey();return makeTrack('daily-'+day,1,hash(day+'biome')%B.length,{name:'Daily Circuit',key:'daily-'+day,day,laps:2})}
function chooseTrack(){track=mode==='fixed'?makeFixed(diff,index):mode==='random'?makeRandom():makeDaily();renderMenu()}
function fmt(ms){if(!Number.isFinite(ms))return '—';ms=Math.max(0,Math.round(ms));return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
function genSeed(){return Math.random().toString(36).slice(2,10).toUpperCase()}
function renderMenu(){
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
 document.querySelectorAll('[data-diff]').forEach(b=>b.classList.toggle('active',+b.dataset.diff===diff));
 $('difficulty').hidden=mode==='daily';$('tracks').hidden=mode!=='fixed';$('randomPanel').hidden=mode!=='random';$('dailyPanel').hidden=mode!=='daily';
 $('trackName').textContent=track.name;$('trackBiome').textContent=B[track.biome].name+(mode==='daily'?' · Daily race':' · '+diffNames[diff]);$('trackInfo').textContent=(track.total/1000).toFixed(2)+' km · '+track.laps+' lap'+(track.laps===1?'':'s')+' · 6 riders';
 $('record').textContent=records[track.key]?'Personal best '+fmt(records[track.key]):'Personal best —';
 $('tracks').replaceChildren(...names[diff].map((n,i)=>{let b=document.createElement('button');b.className=i===index?'active':'';let num=document.createElement('span');num.className='num';num.textContent=String(i+1).padStart(2,'0');let dot=document.createElement('span');dot.className='dot';dot.style.background=B[i].near;b.append(num,document.createTextNode(n),dot);b.onclick=()=>{index=i;chooseTrack()};return b}));
 $('seed').value=randomSeed;$('seedNote').textContent='Share this seed and difficulty to race the same course.';
 $('dailyDate').textContent=DailyOnline.dateKey()+' (UTC)';drawPreview();drawBikePreview();
}
function showScores(){let day=track?.day;if(!day)return;let token=++scoreRequest;$('onlineStatus').textContent='Connecting to leaderboard…';renderScores([]);DailyOnline.scores(day).then(rows=>{if(token!==scoreRequest||track.day!==day)return;renderScores(rows);$('onlineStatus').textContent='Top 5 fastest times · resets at midnight UTC.'}).catch(()=>{if(token!==scoreRequest||track.day!==day)return;renderScores([]);$('onlineStatus').textContent='Online leaderboard unavailable. Local best still saved.'})}
function renderScores(rows){$('leaderboard').replaceChildren(...Array.from({length:5},(_,i)=>{let r=document.createElement('div');r.className='scoreRow';let a=document.createElement('span'),b=document.createElement('strong'),c=document.createElement('b');a.textContent=String(i+1).padStart(2,'0');b.textContent=rows[i]?.name||'—';c.textContent=rows[i]?fmt(rows[i].timeMs):'—';r.append(a,b,c);return r}))}
$('modes').onclick=e=>{let b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;if(mode==='random'&&!randomSeed)randomSeed=genSeed();chooseTrack();if(mode==='daily')showScores()};
$('difficulty').onclick=e=>{let b=e.target.closest('[data-diff]');if(b){diff=+b.dataset.diff;index=0;chooseTrack()}};
$('randomize').onclick=()=>{randomSeed=genSeed();chooseTrack()};$('loadSeed').onclick=()=>{randomSeed=$('seed').value.trim()||genSeed();chooseTrack()};$('seed').onkeydown=e=>{if(e.key==='Enter')$('loadSeed').click()};$('refreshScores').onclick=()=>{if(mode==='daily'&&track.day!==DailyOnline.dayKey())chooseTrack();showScores()};
$('nickname').value=settings.name;$('nickname').onchange=()=>{settings.name=$('nickname').value.trim();storeSettings()};
function swatches(){for(let [id,key] of [['bikeColors','bike'],['riderColors','rider']]){$(id).replaceChildren(...colors.map((color,i)=>{let b=document.createElement('button');b.style.background=color;b.className=settings[key]===color?'active':'';b.title=['Gold','Red','Blue','Green','Violet','White','Pink','Charcoal'][i];b.setAttribute('aria-label',b.title);b.onclick=()=>{settings[key]=color;storeSettings();swatches();drawBikePreview();drawPreview()};return b}))}}
function applyTheme(){document.body.classList.toggle('light',!!settings.light)}applyTheme();swatches();
// Audio: individual short effects and six local music loops.
const music=new Audio();music.loop=true;music.preload='none';const fx={};
const turboAudio=new Audio('assets/turbo.wav');turboAudio.loop=true;turboAudio.preload='auto';
let turboPlaying=false,turboPrimed=false,turboPending=false;
function turboLoop(active){
 active=!!(active&&settings.sfxVol>0);
 turboAudio.volume=clamp(settings.sfxVol*.50,0,1);
 if(active===turboPlaying)return;
 turboPlaying=active;
 if(active){turboAudio.muted=false;turboAudio.play().catch(()=>{})}
 else {turboAudio.pause();try{turboAudio.currentTime=0}catch{}}
}
function primeTurbo(){
 if(turboPrimed||turboPending)return;turboPending=true;
 turboAudio.muted=true;
 turboAudio.play().then(()=>{turboPrimed=true;if(!turboPlaying){turboAudio.pause();turboAudio.currentTime=0}turboAudio.muted=false}).catch(()=>{turboAudio.muted=false}).finally(()=>{turboPending=false});
}let audioStarted=false,engineCtx,engineOsc,engineGain;
function sound(name){if(!settings.sfxVol)return;try{let a=fx[name]||(fx[name]=new Audio('assets/'+name+'.wav'));a.currentTime=0;a.volume=settings.sfxVol*.65;a.play().catch(()=>{})}catch{}}
function applyAudio(){music.volume=clamp(+settings.musicVol,0,1);if(settings.music<0){music.pause();return}let src='assets/music'+(settings.music+1)+'.mp3';if(!music.src.endsWith(src))music.src=src;if(audioStarted&&game&&!game.paused&&!game.finished&&settings.musicVol>0)music.play().catch(()=>{});else music.pause()}
function startEngine(){try{engineCtx=engineCtx||new (window.AudioContext||window.webkitAudioContext)();engineCtx.resume();if(!engineOsc){engineOsc=engineCtx.createOscillator();engineGain=engineCtx.createGain();engineOsc.type='sawtooth';let filter=engineCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=240;engineOsc.connect(filter).connect(engineGain).connect(engineCtx.destination);engineGain.gain.value=0;engineOsc.start()}}catch{}}
function engine(v,active){if(engineGain&&engineCtx){engineGain.gain.setTargetAtTime(active?settings.sfxVol*.025:0,engineCtx.currentTime,.06);engineOsc.frequency.setTargetAtTime(42+v*2.7,engineCtx.currentTime,.05)}}
const keys={};
const keyMap={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyX:'gas',KeyZ:'turbo',Space:'brake'};
function input(k,on){keys[k]=on}
addEventListener('keydown',e=>{if(e.code==='Escape'){if(modalType){closeModal();return}if(game&&!game.finished)pause();return}if(!game||game.paused||game.finished||!keyMap[e.code])return;e.preventDefault();input(keyMap[e.code],true)});
addEventListener('keyup',e=>{if(keyMap[e.code]){input(keyMap[e.code],false);if(game)e.preventDefault()}});
function clearKeys(){turboLoop(false);for(let k in keys)keys[k]=false;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key,ids=new Set();function release(e){ids.delete(e.pointerId);if(!ids.size){input(k,false);b.classList.remove('held')}}b.addEventListener('pointerdown',e=>{e.preventDefault();ids.add(e.pointerId);b.setPointerCapture(e.pointerId);input(k,true);b.classList.add('held')});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,release);b.oncontextmenu=e=>e.preventDefault()});
addEventListener('blur',()=>{clearKeys();if(game&&!game.paused&&!game.finished)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&!game.paused&&!game.finished)pause();else if(!document.hidden&&!game&&mode==='daily'&&track.day!==DailyOnline.dayKey()){chooseTrack();showScores()}});
function rider(i,t){let rand=rng(t.seed+'rider'+i);let lane=i%4;return {i,name:i===0?settings.name:['Axel','Mara','Jet','Riley','Finn'][i-1],x:i<3?0:-8,prevX:0,lane,targetLane:lane,slide:0,turboActive:false,v:0,y:0,vy:0,a:0,air:false,airTime:0,rot:0,flipDir:0,frontFlips:0,backFlips:0,turnPartial:0,turnDir:0,heat:0,overheat:false,boost:0,boostPower:0,boostTotal:0,boostLabel:"",boostKind:"",crash:0,protect:1,finish:null,collide:0,hit:new Set(),rand,nextThink:.12+rand()*.4,pace:1+(rand()-.5)*.09,cpuLean:0,bike:i===0?settings.bike:colors[(i+1)%colors.length],suit:i===0?settings.rider:colors[(i+3)%colors.length]}}
function startRace(){if(mode==='daily'){const err=DailyOnline.nameError($('nickname').value.trim());if(err){openModal('name','Choose a nickname','<p>'+err+'</p><div class="actions"><button id="okName" class="primary">OK</button></div>');$('okName').onclick=closeModal;return}settings.name=$('nickname').value.trim();storeSettings();if(track.day!==DailyOnline.dayKey())chooseTrack()}
 if(mode==='random'&&$('seed').value.trim()!==randomSeed){randomSeed=$('seed').value.trim()||genSeed();track=makeRandom()}
 closeModal();clearKeys();game={t:track,mode,riders:Array.from({length:6},(_,i)=>rider(i,track)),time:0,count:3.2,paused:false,finished:false,camera:-18,particles:[],toast:0,frame:0};game.p=game.riders[0];
 $('menu').hidden=true;$('race').hidden=false;document.body.classList.add('racing');audioStarted=true;startEngine();primeTurbo();applyAudio();resize();sound('start');drawRace(); }
const controlsHtml='<div class="controlTable"><div class="controlRow"><b>Steer up / down</b><span class="desktopKeys"><kbd>W</kbd> <kbd>S</kbd> or <kbd>↑</kbd> <kbd>↓</kbd></span><span class="touchKeys">▲ / ▼</span></div><div class="controlRow"><b>Backflip / lean back</b><span class="desktopKeys"><kbd>A</kbd> or <kbd>←</kbd></span><span class="touchKeys">↶</span></div><div class="controlRow"><b>Frontflip / lean forward</b><span class="desktopKeys"><kbd>D</kbd> or <kbd>→</kbd></span><span class="touchKeys">↷</span></div><div class="controlRow"><b>Accelerate</b><span class="desktopKeys"><kbd>X</kbd></span><span class="touchKeys">Gas</span></div><div class="controlRow"><b>Turbo</b><span class="desktopKeys"><kbd>Z</kbd></span><span class="touchKeys">Turbo</span></div><div class="controlRow"><b>Brake</b><span class="desktopKeys"><kbd>Space</kbd></span><span class="touchKeys">Brake</span></div><div class="controlRow"><b>Pause</b><span class="desktopKeys"><kbd>Esc</kbd></span><span class="touchKeys">Pause button</span></div></div><p class="controlTip">Hold to steer smoothly across the track. Tap for small adjustments. Land multiple flips for faster, longer boosts. Avoid obstacles and release turbo before overheating.</p>';
$('start').onclick=()=>{openModal('ready','Race controls',controlsHtml+'<div class="actions"><button id="beginRace" class="primary">Start race</button><button id="cancelRace">Cancel</button></div>');$('beginRace').onclick=startRace;$('cancelRace').onclick=closeModal};
function crash(r,reason){if(r.crash||r.protect>0)return;r.crash=1.25;r.turboActive=false;r.slide=0;r.protect=0;r.air=false;r.v=0;r.vy=0;r.a=0;r.boost=0;r.boostPower=0;r.boostTotal=0;r.boostKind="";r.y=height(game.t,r.x);r.rot=0;if(r.i===0){toast(reason||'Wipeout!');sound('crash')}spawnDust(r,12,true)}
function grantBoost(r,power,seconds,label,cap,kind="track"){
 const active=r.boost>0&&r.boostPower>0;
 if(kind==="track"&&active&&r.boostKind==="stunt"){
  // A pad underneath a landing cannot replace the front/backflip reward.
  r.boost=Math.max(r.boost,seconds);r.boostTotal=Math.max(r.boostTotal,r.boost);
  return false;
 }
 if(kind==="track"&&active&&r.boostPower>power)return false;
 // Every landed stunt gets its reward, even if a more powerful stunt is still active.
 // Retain the strongest speed, and add a bounded extension for a chained stunt.
 const oldTime=active?r.boost:0;
 r.boostPower=Math.max(active?r.boostPower:0,power);
 r.boost=kind==="stunt"&&active?Math.min(6.8,Math.max(seconds,oldTime+seconds*.5)):Math.max(oldTime,seconds);
 r.boostTotal=r.boost;r.boostLabel=label;r.boostKind=kind;
 r.v=Math.max(r.v,(r.overheat?15:cap)+r.boostPower+(r.turboActive?9:0));
 return true;
}
function spin(r,dir,dt,rate){
 const delta=dir*TAU*rate*dt;r.a+=delta;r.rot+=delta;r.flipDir=dir;
 if(r.turnDir!==dir){r.turnDir=dir;r.turnPartial=0}
 r.turnPartial+=Math.abs(delta);
 while(r.turnPartial>=TAU-1e-8){r.turnPartial=Math.max(0,r.turnPartial-TAU);if(dir>0)r.frontFlips++;else r.backFlips++}
}
function completedLandingTurns(r,target){
 let front=r.frontFlips,back=r.backFlips;
 // The bike angle stays unwrapped throughout the jump. Count an assisted
 // completion only if the player commanded >=84% of that turn and the
 // resulting winding number confirms a real full rotation relative to the landing.
 const winding=Math.round((r.a-target)/TAU),remaining=winding-(front-back);
 const assisted=r.turnPartial>=TAU*.84&&remaining*r.turnDir>=1;
 const nearFull=r.turnPartial>=TAU-.40;
 if(r.turnDir>0&&(assisted||nearFull))front++;
 if(r.turnDir<0&&(assisted||nearFull))back++;
 return {front,back,flips:Math.min(6,front+back)};
}
function stuntBoost(flips){return {power:48+24*(flips-1),duration:1.8+1.0*(flips-1)}}
function toast(s){$('toast').textContent=s;$('toast').style.opacity=1;if(game)game.toast=1.65}
function spawnDust(r,n,heavy=false){if(!game)return;for(let i=0;i<n;i++){if(game.particles.length>180)break;game.particles.push({x:r.x-1,y:r.y+.1,lane:r.lane,dx:-2-Math.random()*5,dy:1+Math.random()*3,life:.25+Math.random()*.4,max:.65,c:heavy?'#efb76c':B[game.t.biome].line})}}
function upcoming(t,x,dist){let xx=((x%t.length)+t.length)%t.length;return t.items.find(o=>o.x>=xx&&o.x<xx+dist)}
function cpuInput(r,dt){
 const t=game.t,d=t.d;r.nextThink-=dt;if(r.nextThink<=0){r.nextThink=.3+r.rand()*.26;let o=upcoming(t,r.x,24+r.v*.34);if(o){
  if((o.kind==='boost'||o.kind==='cool')&&(r.rand()<.55+d*.15))r.targetLane=o.lane;
  else if(Math.abs(r.targetLane-o.lane)<.5){let opts=[0,1,2,3].filter(l=>l!==o.lane&&!t.items.some(z=>Math.abs(z.x-o.x)<7&&z.lane===l&&z.kind!=='boost'&&z.kind!=='cool'));if(opts.length&&r.rand()<.8+d*.075)r.targetLane=opts[Math.floor(r.rand()*opts.length)]}
 } else if(r.rand()<.12)r.targetLane=Math.floor(r.rand()*4);
 }
 let turbo=!r.overheat&&r.heat<(.64+d*.09)*100&&r.v>17&&(Math.sin(game.time*PACE*(.85+r.i*.06)+r.i)>-.1+d*-.12);
 return {gas:true,turbo,brake:false,lean:r.air?r.cpuLean:0,cap:(d===0?26.8:d===1?30.8:33.6)*r.pace};
}
function stepRider(r,dt){
 const t=game.t;r.turboActive=false;if(r.finish!==null)return;
 r.protect=Math.max(0,r.protect-dt);r.boost=Math.max(0,r.boost-dt/PACE);if(r.boost<=0){r.boostPower=0;r.boostTotal=0;r.boostKind=""}r.collide=Math.max(0,r.collide-dt);
 if(r.crash>0){r.crash-=dt;r.heat=Math.max(0,r.heat-dt*18);if(r.crash<=0){r.crash=0;r.protect=1.1;r.v=5;r.a=slope(t,r.x);r.y=height(t,r.x)}return}
 let c;
 if(r.i===0){
  c={gas:!!(keys.gas||keys.turbo),turbo:!!keys.turbo,brake:!!keys.brake,lean:(keys.right?1:0)-(keys.left?1:0),cap:31.8};
 }else c=cpuInput(r,dt);
 const laneSpeed=(t.biome===2?3.4:5.3)*(r.air?.64:1);
 if(r.i===0){
  const steer=(keys.down?1:0)-(keys.up?1:0);
  const steerSpeed=(t.biome===2?2.0:2.75)*(r.air?.64:1)*(1.30/PACE);
  r.lane=clamp(r.lane+(steer*steerSpeed+r.slide)*dt,0,3);
  r.slide*=Math.exp(-5*dt);if(Math.abs(r.slide)<.005)r.slide=0;
  r.targetLane=r.lane;
 }else r.lane+=clamp(r.targetLane-r.lane,-laneSpeed*dt,laneSpeed*dt);
 const turbo=c.turbo&&!r.overheat&&!c.brake;
 if(turbo){r.heat=Math.min(100,r.heat+dt*19.5);if(r.heat>=100){r.overheat=true;if(r.i===0){toast('Engine overheated!');sound('overheat')}}}
 else r.heat=Math.max(0,r.heat-dt*(r.overheat?24:13));
 if(r.overheat&&r.heat<=25){r.overheat=false;if(r.i===0)toast('Engine cooled')}
 r.turboActive=turbo&&!r.overheat;
 const max=(r.overheat?15:c.cap)+(r.turboActive?9:0)+(r.boost>0?r.boostPower:0),oldX=r.x;
 if(c.brake)r.v=Math.max(0,r.v-(r.v>c.cap?85:24)*dt);
 else if(c.gas||r.boost>0)r.v+=clamp((max-r.v)*(r.v>max+5?5:1.9),-100,r.boost>0?95:r.turboActive?14:10)*dt;
 else r.v=Math.max(0,r.v-(r.v>c.cap+5?65:r.air?2:6)*dt);
 if(!r.air&&c.gas){r.v=Math.max(0,r.v-Math.sin(slope(t,r.x))*4.0*dt)}
 r.prevX=r.x;r.x+=r.v*dt;
 // Keep the launch point and vertical state independent of scroll/lane.
 const ramp=!r.air&&crossedRamp(t,oldX,r.x);
 if(ramp&&r.v>13.2){
  r.air=true;r.airTime=0;r.y=ramp.h;r.vy=clamp(r.v*.37+1.8,7,15.5);r.a=-Math.atan(ramp.h/(ramp.crest-ramp.start));r.rot=0;r.flipDir=0;r.frontFlips=0;r.backFlips=0;r.turnPartial=0;r.turnDir=0;
  if(r.i!==0)r.cpuLean=r.rand()<.34+t.d*.14?(r.rand()<.5?-1:1):0;
  if(r.i===0)sound('jump');
 }
 if(r.air){
  r.airTime+=dt;r.vy-=15.5*dt;r.y+=r.vy*dt;
  let target=-slope(t,r.x);
  if(r.i===0){
   if(c.lean){spin(r,c.lean,dt,1.55)}
   else {let dest=target+Math.round((r.a-target)/TAU)*TAU;r.a+=clamp(dest-r.a,-dt*7.5,dt*7.5)}
  }else{
   if(r.cpuLean&&r.frontFlips+r.backFlips<1){spin(r,r.cpuLean,dt,1.25)}
   else{let dest=target+Math.round((r.a-target)/TAU)*TAU;r.a+=clamp(dest-r.a,-dt*8,dt*8)}
  }
  let floor=height(t,r.x);
  if(r.vy<0&&r.y<=floor&&r.airTime>.08){
   let error=Math.abs(Math.atan2(Math.sin(r.a-target),Math.cos(r.a-target)));
   // A near-complete turn is accepted only if the landing itself is aligned.
   let {front,back,flips}=completedLandingTurns(r,target);
   r.air=false;r.y=floor;r.vy=0;
   if(error>(r.i===0?(.72-.045*t.d):1.02)&&r.protect<=0){crash(r,'Bad landing!')}
   else {r.a=target;if(flips){
    const b=stuntBoost(flips),prefix=['','Single','Double','Triple','Quadruple','Quintuple','Sextuple'][flips],kind=front&&back?'flip combo':front?'frontflip':'backflip',label=prefix+' '+kind;
    grantBoost(r,b.power,b.duration,label,c.cap,"stunt");
    if(r.i===0){toast(label+' landed!');sound('boost')}
   }else if(r.i===0)sound('land');spawnDust(r,4)}
   r.rot=0;
  }
 }else {r.y=height(t,r.x);let lean=r.i===0?c.lean*.10:0;r.a=mix(r.a,-slope(t,r.x)+lean,clamp(dt*12,0,1))}
 if(!r.air&&!r.crash){
  let oldLap=Math.floor(oldX/t.length),newLap=Math.floor(r.x/t.length);for(let lap=oldLap;lap<=newLap;lap++)for(const o of t.items){
   let sx=lap*t.length+o.x,ex=sx+o.width;if(sx>r.x)break;if(ex<oldX||Math.abs(r.lane-o.lane)>.43)continue;
   let k=lap+':'+o.id;if(r.hit.has(k))continue;r.hit.add(k);
   if(o.kind==='boost'){const applied=grantBoost(r,48,1.5,'Track boost',c.cap);if(r.i===0&&applied){toast('Track boost!');sound('boost')}}
   else if(o.kind==='cool'){r.heat=Math.max(0,r.heat-65);if(r.heat<=25)r.overheat=false;if(r.i===0){toast('Engine cooled');sound('cool')}}
   else if(['mud','sand','ice','ash','pothole'].includes(o.kind)){r.v*=o.kind==='pothole'?.48:B[t.biome].effect;if(o.kind==='ice'){const drift=r.rand()<.5?-1:1;if(r.i===0)r.slide=drift*2.15;else r.targetLane=clamp(r.targetLane+drift,0,3)}if(r.i===0){toast(o.kind==='pothole'?'Pothole!':o.kind[0].toUpperCase()+o.kind.slice(1)+' — slow down');sound('bump')}}
   else if(r.v>15){crash(r,o.kind==='rock'?'Hit a rock!':'Hit a log!')}else r.v*=.48;
  }
 }
 if(r.x>=t.total){r.turboActive=false;r.boost=0;r.boostPower=0;r.finish=(game.time-(dt/PACE)*(r.x-t.total)/Math.max(.001,r.x-oldX))*1000;r.x=t.total;r.v=0;r.air=false;r.y=0;r.a=0}
 if(!r.air&&r.v>10&&game.frame%7===0&&Math.abs(r.x-game.p.x)<90)spawnDust(r,1);
}
function step(dt){let g=game;if(!g||g.paused||g.finished)return;if(g.count>0){let prev=Math.ceil(g.count);g.count-=dt/PACE;if(Math.ceil(g.count)!==prev&&g.count>0)sound('tick');if(g.count<=0){sound('go');g.count=0}return}
 g.time+=dt/PACE;g.frame++;for(let r of g.riders)stepRider(r,dt);
 for(let i=0;i<g.riders.length;i++)for(let j=i+1;j<g.riders.length;j++){let a=g.riders[i],b=g.riders[j];if(a.finish!==null||b.finish!==null||a.crash||b.crash||a.protect||b.protect||a.collide||b.collide)continue;
 if(Math.abs(a.x-b.x)<2.5&&Math.abs(a.lane-b.lane)<.47&&Math.abs(a.y-b.y)<1.3){let faster=a.v>b.v?a:b,slower=faster===a?b:a,delta=faster.v-slower.v;if(delta>8){crash(faster,'Rider collision!');slower.v*=.85}else{faster.v*=.79;slower.v*=.94;faster.collide=slower.collide=.7;if(faster.i===0||slower.i===0)sound('bump')}}}
 for(let p of g.particles){p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy-=dt*5;p.life-=dt}g.particles=g.particles.filter(p=>p.life>0);
 if(g.toast>0){g.toast-=dt/PACE;if(g.toast<=0)$('toast').style.opacity=0}
 if(g.time>=1800&&g.p.finish===null){g.finished=true;openModal('result','Race timed out','<p>Race again to record a result.</p><div class="actions"><button id="timeRetry" class="primary">Race again</button><button id="timeMenu">Menu</button></div>');$('timeRetry').onclick=startRace;$('timeMenu').onclick=returnMenu;music.pause();engine(0,false)}else if(g.p.finish!==null)finishRace();g.camera=mix(g.camera,g.p.x-18,clamp(dt*(g.p.boost>0?17:12),0,1));
}
// Original compact pixel-art renderer. All backgrounds and sprites are drawn locally.
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke()}}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function line(c,a,b,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function background(c,w,h,b,cam,biome){
 let g=c.createLinearGradient(0,0,0,h*.65);g.addColorStop(0,b.sky);g.addColorStop(1,b.sky2);c.fillStyle=g;c.fillRect(0,0,w,h);
 let sunX=w*.82,sunY=h*.12;circle(c,sunX,sunY,h*.095,biome===5?'#dfe9ff':'#ffe6a4');
 if(biome===5){for(let j=0;j<37;j++){let p=hash('star'+j);rect(c,p%w,(p>>>12)%(h*.29),1.5,1.5,'#c9d7e5')}}
 else for(let j=0;j<7;j++){let x=((j*205+80-cam*.13)%(w+380)+w+380)%(w+380)-190,y=h*(.08+(j%3)*.08);rect(c,x,y,90,9,'#ffffff45');rect(c,x+16,y-6,51,9,'#ffffff45')}
 for(let layer=0;layer<2;layer++){
  let base=h*(layer?.53:.43),amp=h*(layer?.19:.26),step=layer?95:145,off=cam*(layer?.95:.42),start=Math.floor(off/step)-1;let pts=[[-step,base+h]];
  for(let j=start;j<start+Math.ceil(w/step)+4;j++){let xx=j*step-off;let hh=hash('mount'+biome+'-'+layer+'-'+j)/4294967296;pts.push([xx,base-amp*(.15+hh*.86)]);if(biome===7)pts.push([xx+step*.47,base-amp*(.15+hh*.86)])}pts.push([w+step,base+h]);poly(c,pts,layer?b.near:b.far);
 }
 if(biome===5){
  for(let j=0;j<Math.ceil(w/120)+3;j++){let x=j*120-(cam*1.4)%120;rect(c,x,h*.31,110,h*.14,'#344357');for(let i=0;i<7;i++)rect(c,x+6+i*14,h*.35,7,4,['#ebc069','#96a4c2','#ba6e65'][i%3]);rect(c,x+12,h*.15,4,h*.2,'#58687f');rect(c,x+2,h*.15,24,7,'#e3f1fc')}
 }else{
  const spacing=biome===3||biome===1?38:73,off=cam*1.65,start=Math.floor(off/spacing)-1;
  for(let j=start;j<start+Math.ceil(w/spacing)+3;j++){let x=j*spacing-off,seed=hash('plant'+biome+j),size=22+(seed%35),y=h*.53;
   if([0,7].includes(biome)){rect(c,x,y-size,6,size,b.plant);rect(c,x-7,y-size*.65,7,5,b.plant);rect(c,x-8,y-size*.85,4,size*.23,b.plant);rect(c,x+6,y-size*.48,8,4,b.plant);rect(c,x+11,y-size*.7,4,size*.27,b.plant)}
   else if(biome===4){poly(c,[[x-13,y],[x-4,y-size*.4],[x+10,y-size*.31],[x+17,y]],b.plant)}
   else if([1,2].includes(biome)){rect(c,x-2,y-size*.6,5,size*.6,'#5b4c43');for(let i=0;i<3;i++)poly(c,[[x,y-size+i*size*.22],[x-size*.33-i*2,y-size*.5+i*size*.2],[x+size*.33+i*2,y-size*.5+i*size*.2]],b.plant);if(biome===2)poly(c,[[x,y-size],[x-size*.17,y-size*.74],[x+size*.17,y-size*.74]],'#e5f8ff')}
   else {rect(c,x-2,y-size*.75,5,size*.75,'#554b37');circle(c,x,y-size*.73,size*.26,b.plant);circle(c,x-8,y-size*.56,size*.22,b.plant);circle(c,x+9,y-size*.57,size*.22,b.plant)}
  }
 }
 rect(c,0,h*.53,w,h*.47,b.ground);
}
function bike(c,x,y,a,scale,bikeColor,suit,wheelSpin=0,crashed=false,boost=false){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(a);
 if(boost){poly(c,[[-20,-5],[-39,-1],[-21,3]],'#ffe36d');poly(c,[[-20,-3],[-32,0],[-20,2]],'#ff7738')}
 for(let wx of [-13,13]){circle(c,wx,0,8,'#1b2025');circle(c,wx,0,5.8,'#515b5e');circle(c,wx,0,4.5,'#b0b5ae');for(let j=0;j<3;j++){let a1=wheelSpin+j*Math.PI/3;line(c,[wx-Math.cos(a1)*4.5,-Math.sin(a1)*4.5],[wx+Math.cos(a1)*4.5,Math.sin(a1)*4.5],'#50585b',.8)}circle(c,wx,0,1.6,'#202b30')}
 line(c,[-13,0],[-2,-8],'#303739',3);line(c,[13,0],[6,-14],'#bcc9c8',3);line(c,[-2,-8],[7,-7],'#b8bdb7',2.5);line(c,[7,-7],[13,0],'#313a3e',2);
 poly(c,[[-15,-9],[-5,-13],[8,-11],[5,-6],[-5,-5]],bikeColor,'#253138');rect(c,-7,-5,9,4,'#899697');rect(c,-12,-13,12,3,'#1b232b');poly(c,[[6,-15],[18,-12],[19,-10],[8,-11]],bikeColor,'#242e36');poly(c,[[-17,-13],[-8,-12],[-7,-9],[-18,-10]],bikeColor);
 line(c,[6,-14],[9,-17],'#26333a',2);line(c,[9,-17],[13,-17],'#273036',2);
 if(!crashed){line(c,[-3,-14],[3,-8],'#26343c',5);line(c,[3,-8],[-3,-3],'#26343c',4);line(c,[-3,-3],[2,-3],'#17212a',3);
 poly(c,[[-8,-15],[-4,-25],[4,-23],[4,-14],[-2,-11]],suit,'#25313b');line(c,[1,-22],[6,-18],suit,4);line(c,[6,-18],[11,-17],'#29343c',3);circle(c,2,-29,6.4,'#243039');circle(c,2,-30,5.3,suit);rect(c,3,-31,5,3,'#152b3a');rect(c,1,-34,4,1,'#eaf4e5');rect(c,-6,-16,4,2,'#f5f3dc')}
 c.restore();
}
function itemDraw(c,o,x,y,s,laneH,b){
 let w=o.width*s,hh=laneH*.63;
 if(o.kind==='boost'||o.kind==='cool'){
  let color=o.kind==='boost'?'#40b4b0':'#7ccbe9';rect(c,x,y-hh/2,w,hh,'#30454a');rect(c,x+2,y-hh/2+2,w-4,hh-4,color);
  let arrow=Math.max(7,Math.min(18,laneH*.20));for(let k=x+4;k<x+w-arrow;k+=arrow+3){poly(c,[[k,y-hh*.27],[k+arrow*.55,y],[k,y+hh*.27],[k+arrow*.45,y+hh*.27],[k+arrow,y],[k+arrow*.45,y-hh*.27]],o.kind==='boost'?'#eaffcd':'#e9faff')}
 }else if(o.kind==='rock'){let rh=Math.min(laneH*.33,w*.7);poly(c,[[x,y+rh*.22],[x+w*.14,y-rh*.35],[x+w*.43,y-rh*.75],[x+w*.86,y-rh*.4],[x+w,y+rh*.22]],'#645a58','#333b3b');poly(c,[[x+w*.14,y-rh*.35],[x+w*.43,y-rh*.75],[x+w*.86,y-rh*.4],[x+w*.57,y-rh*.18]],'#a69b89')}
 else if(o.kind==='log'){let r=Math.min(laneH*.14,w*.3);rect(c,x,y-r,w,2*r,'#63412b');circle(c,x+w,y,r,'#bf8b59');circle(c,x+w,y,r*.5,'#7f5335');rect(c,x+2,y-r*.65,w-3,2,'#946443')}
 else {let fill={mud:'#644935',ice:'#c5eaf4',sand:'#e8b565',ash:'#52464b',pothole:'#332a26'}[o.kind];poly(c,[[x,y-hh*.32],[x+w*.14,y-hh*.5],[x+w*.87,y-hh*.42],[x+w,y+hh*.25],[x+w*.77,y+hh*.45],[x+w*.17,y+hh*.38]],fill);for(let k=0;k<5;k++)rect(c,x+w*(k+1)/7,y+(k%2?3:-3),4,2,o.kind==='ice'?'#fff':'#0003')}
}
function scene(c,w,h,t,cam,riders,particles=[],preview=false){
 const b=B[t.biome];
 const edgeTop=h*(preview?.42:.32), laneH=h*(preview?.12:.15),base=edgeTop+laneH*.45,edgeBottom=edgeTop+laneH*4,roadWidth=edgeBottom-edgeTop;
 // Keep all four lanes in view; short landscape screens still retain room for jumps.
 const s=preview?Math.max(3.2,Math.min(w/115,h/70)):Math.max(2.6,Math.min(w/100,h/55)),z=s*.78;
 rect(c,0,0,w,h,b.ground);
 background(c,w,Math.min(h,Math.max(1,(edgeTop-5)/.53)),b,cam,t.biome);
 const X=x=>(x-cam)*s,Y=(x,lane)=>base+lane*laneH-height(t,x)*z;
 let start=cam-4,end=cam+w/s+4,dx=1.75,profile=[];
 for(let x=start;x<=end+dx;x+=dx)profile.push([X(x),height(t,x)*z]);
 function roadBand(top,bot,fill){let p=profile.map(([x,y])=>[x,top-y]);for(let i=profile.length-1;i>=0;i--){const [x,y]=profile[i];p.push([x,bot-y])}poly(c,p,fill)}
 roadBand(edgeBottom,edgeBottom+13,b.edge);roadBand(edgeTop-5,edgeTop,b.edge);roadBand(edgeTop,edgeBottom,b.road);
 c.lineWidth=1.5;for(let l=0;l<=4;l++){let y=edgeTop+l*roadWidth/4;c.beginPath();for(let [x,dy] of profile)c.lineTo(x,y-dy);c.strokeStyle=l===0||l===4?b.edge:b.line;c.stroke()}
 // Ruts and shadows follow the track profile.
 for(let xx=Math.floor(start/8)*8;xx<end;xx+=8){let seed=hash(t.seed+'rut'+xx);for(let l=0;l<4;l++){let y=Y(xx,l);rect(c,X(xx)+(seed%7),y+laneH*.18,7+seed%12,1.5,'#302b2838');rect(c,X(xx)+9,y-laneH*.22,4,1.5,'#f8e3aa42');rect(c,X(xx)+17,y+laneH*.32,3,2,'#302b2826')}}
 const lo=Math.floor(start/t.length),hi=Math.floor(end/t.length);
 for(let lp=lo;lp<=hi;lp++){
  for(let o of t.items){let x=lp*t.length+o.x;if(x<start-15||x>end)continue;itemDraw(c,o,X(x),Y(x,o.lane),s,laneH,b)}
  for(let ramp of t.ramps){let x=lp*t.length+ramp.start;if(x<start-10||x>end)continue;let xx=X(x);rect(c,xx-3,Y(x,-.57)-16,2,16,'#5b493d');poly(c,[[xx-1,Y(x,-.57)-16],[xx+12,Y(x,-.57)-11],[xx-1,Y(x,-.57)-7]],'#f7c95b')}
  let fx=lp*t.length;if(fx>=start-4&&fx<end){let x=X(fx),top=edgeTop-height(t,fx)*z;for(let i=0;i<8;i++)for(let j=0;j<2;j++)rect(c,x+j*5,top+i*roadWidth/8,5,roadWidth/8,(i+j)%2?'#263137':'#f4e9d1')}
 }
 for(let p of particles){let x=X(p.x),y=base+p.lane*laneH-p.y*z;c.globalAlpha=clamp(p.life/p.max,0,.7);rect(c,x,y,2+p.life*6,2+p.life*3,p.c)}c.globalAlpha=1;
 let visible=riders.filter(r=>r.x>=start-10&&r.x<=end+10).sort((a,b)=>a.lane-b.lane);
 for(let r of visible){let x=X(r.x),ground=Y(r.x,r.lane),y=base+r.lane*laneH-r.y*z,sc=clamp(laneH/42,.56,Math.min(preview?1.45:2.4,w/215))*(1+r.lane*.025);c.fillStyle='#18201f3b';c.beginPath();c.ellipse(x,ground+3,sc*19,sc*4,0,0,TAU);c.fill();
  let crashRot=r.crash?Math.sin(r.crash*8)*1.8:0;bike(c,x,y-7.6*sc,r.a+crashRot,sc,r.bike,r.suit,r.x*1.8,!!r.crash,r.boost>0||r.turboActive);
  if(r.crash){circle(c,x+17*sc,y-4*sc,5*sc,r.suit);line(c,[x+12*sc,y],[x+24*sc,y+4*sc],r.suit,5*sc);line(c,[x+22*sc,y+4*sc],[x+28*sc,y+2*sc],'#2a3034',3*sc)}
  if(r.i===0&&!preview){poly(c,[[x-5,y-47*sc],[x+5,y-47*sc],[x,y-41*sc]],'#ffda58','#283238')}
 }
}
function drawPreview(){let can=$('preview'),c=can.getContext('2d');let t=track,cam=24;let rr=[{i:0,x:cam+74,lane:1,y:height(t,cam+74),a:-slope(t,cam+74),bike:settings.bike,suit:settings.rider,heat:0,boost:0,crash:0},{i:1,x:cam+89,lane:2,y:height(t,cam+89),a:-slope(t,cam+89),bike:colors[1],suit:colors[3],heat:0,boost:0,crash:0}];scene(c,can.width,can.height,t,cam,rr,[],true)}
function drawBikePreview(){let c=$('bikePreview').getContext('2d');c.clearRect(0,0,220,110);c.fillStyle='#0002';c.beginPath();c.ellipse(110,86,49,7,0,0,TAU);c.fill();bike(c,110,72,0,2.15,settings.bike,settings.rider)}
function resize(){if(!game)return;let can=$('game'),r=can.getBoundingClientRect();let ratio=Math.min(devicePixelRatio||1,1.5);can.width=Math.max(1,Math.round(r.width*ratio));can.height=Math.max(1,Math.round(r.height*ratio));let m=$('map'),mr=m.getBoundingClientRect();m.width=Math.max(1,mr.width*ratio);m.height=Math.max(1,mr.height*ratio)}
addEventListener('resize',resize);new ResizeObserver(()=>{if(game)resize()}).observe($('game'));
function order(){return [...game.riders].sort((a,b)=>a.finish!==null&&b.finish!==null?a.finish-b.finish:a.finish!==null?-1:b.finish!==null?1:b.x-a.x)}
function drawRace(){let g=game;if(!g)return;const badge=$('boostStatus'),active=g.p.boost>0&&!g.finished;badge.hidden=!active;$('toast').classList.toggle('whileBoosting',active);if(active){$('boostLabel').textContent=g.p.boostLabel;$('boostTime').textContent=g.p.boost.toFixed(1)+'s';$('boostFill').style.width=(100*g.p.boost/Math.max(.001,g.p.boostTotal))+'%'}let can=$('game'),c=can.getContext('2d');let ratio=Math.min(devicePixelRatio||1,1.5),w=can.width/ratio,h=can.height/ratio;c.setTransform(ratio,0,0,ratio,0,0);scene(c,w,h,g.t,g.camera,g.riders,g.particles);
 let map=$('map'),mc=map.getContext('2d'),mw=map.width,mh=map.height;mc.clearRect(0,0,mw,mh);rect(mc,0,mh*.4,mw,mh*.22,'#1a2b32b0');rect(mc,0,mh*.4,mw*clamp(g.p.x/g.t.total,0,1),mh*.22,'#ffcb58');for(let r of [...g.riders].reverse())circle(mc,clamp(r.x/g.t.total*mw,4,mw-4),mh*.5,r.i===0?mh*.28:mh*.19,r.i===0?'#fff9bd':r.bike);
 $('pos').textContent=(order().indexOf(g.p)+1)+'/6';$('time').textContent=fmt(g.p.finish??g.time*1000);$('lap').textContent=Math.min(g.t.laps,Math.max(1,Math.floor(g.p.x/g.t.length)+1))+'/'+g.t.laps;$('speed').innerHTML=Math.round(g.p.v*PACE*3.6)+' <span>km/h</span>';$('heat').style.width=g.p.heat+'%';$('heat').style.background=g.p.overheat?'#f34a45':g.p.heat>75?'#ff9b32':g.p.heat>45?'#f2cf47':'#66d591';$('heatText').textContent=g.p.overheat?'HOT':Math.round(g.p.heat)+'%';$('countdown').textContent=g.count>0?Math.ceil(g.count):g.time<.7?'GO!':'';engine(g.p.v,!g.paused&&!g.finished&&g.count<=0&&g.p.crash<=0&&(keys.gas||keys.turbo||g.p.v>1));turboLoop(!g.paused&&!g.finished&&g.count<=0&&keys.turbo&&!keys.brake&&g.p.turboActive&&!g.p.overheat&&g.p.crash<=0);
}
function openModal(type,title,html){modalType=type;$('modalTitle').textContent=title;$('modalBody').innerHTML=html;$('modal').hidden=false;clearKeys()}
function closeModal(){let old=modalType;modalType='';$('modal').hidden=true;if(old==='pause'||old==='settings'||old==='help'){if(game&&!game.finished){game.paused=false;applyAudio()}}else if(old==='result'&&game?.finished)returnMenu()}
$('closeModal').onclick=closeModal;
function pause(){if(!game||game.finished)return;game.paused=true;applyAudio();engine(0,false);openModal('pause','Race paused','<div class="actions"><button id="resume" class="primary">Resume</button><button id="restart">Restart</button><button id="quit">Menu</button></div>');$('resume').onclick=closeModal;$('restart').onclick=startRace;$('quit').onclick=returnMenu}
$('pause').onclick=pause;
function returnMenu(){modalType='';$('modal').hidden=true;game=null;clearKeys();music.pause();engine(0,false);$('race').hidden=true;$('menu').hidden=false;document.body.classList.remove('racing');chooseTrack();if(mode==='daily')showScores()}
function finishRace(){let g=game;g.finished=true;const timeMs=Math.round(g.p.finish);let best=!records[g.t.key]||timeMs<records[g.t.key];if(best){records[g.t.key]=timeMs;save('records',records)}let pos=order().indexOf(g.p)+1;
 sound('finish');music.pause();engine(0,false);clearKeys();let ordinal=['','1st','2nd','3rd','4th','5th','6th'][pos];openModal('result',ordinal+' place','<div class="bigResult">'+fmt(timeMs)+'</div><p>'+(best?'New personal best!':'Personal best: '+fmt(records[g.t.key]))+'</p><div class="resultList" id="resultRows"></div><p class="muted" id="submitStatus"></p><div class="actions"><button id="again" class="primary">Race again</button><button id="menuBack">Track menu</button></div>');
 for(let [i,r] of order().entries()){let row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('strong');a.textContent=(i+1)+'. '+(r.i===0?'You':r.name);b.textContent=r.finish!==null?fmt(r.finish):'On track';row.append(a,b);$('resultRows').append(row)}
 $('again').onclick=startRace;$('menuBack').onclick=returnMenu;
 if(g.mode==='daily'){let day=g.t.day,name=g.p.name,el=$('submitStatus');el.textContent='Saving daily time…';DailyOnline.submit({day,name,timeMs}).then(updated=>{el.textContent=updated?'Daily personal best saved online.':'Your faster daily time is already saved.'}).catch(()=>{el.textContent='Online save unavailable. Your time was saved locally.'})}
}
$('helpBtn').onclick=()=>{if(game){game.paused=true;applyAudio();engine(0,false)}openModal('help','How to race','<p>Hold <b>X</b> to accelerate or <b>Z</b> for turbo. Turbo raises engine heat; overheating reduces speed until the engine cools. Hold <b>W/S</b> or up/down arrows to steer smoothly across the track. Tap for finer adjustments, and use Space to brake.</p><p>In the air, hold <b>D/Right</b> for a frontflip or <b>A/Left</b> for a backflip. Release near the correct angle to level the bike before landing. A successful full flip gives a huge speed boost. Double, triple and bigger flips give more speed and last longer. Bad landings and fast collisions cause wipeouts.</p><div class="miniLegend"><span><i class="legendColor" style="background:#40b4b0"></i>Boost strip</span><span><i class="legendColor" style="background:#7ccbe9"></i>Cooling strip</span><span><i class="legendColor" style="background:#644935"></i>Slow terrain</span><span>Rocks / logs: avoid</span></div><p>On touchscreens, hold Gas or Turbo and use the steering and flip buttons together. The daily course changes at midnight UTC, with unlimited attempts.</p>')};
$('settingsBtn').onclick=()=>{if(game){game.paused=true;applyAudio();engine(0,false)}openModal('settings','Settings','<label for="musicSelect">Music track</label><select id="musicSelect"><option value="-1">Off</option>'+['Redline','Dust Drive','Circuit Pulse','Desert Dash','Overdrive','Full Send'].map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select><label for="musicVol">Music volume</label><input id="musicVol" type="range" min="0" max="1" step=".01"><label for="sfxVol">Effects volume</label><input id="sfxVol" type="range" min="0" max="1" step=".01"><label for="theme">Menu theme</label><select id="theme"><option value="dark">Dark</option><option value="light">Light</option></select>');
 $('musicSelect').value=settings.music;$('musicVol').value=settings.musicVol;$('sfxVol').value=settings.sfxVol;$('theme').value=settings.light?'light':'dark';$('musicSelect').onchange=()=>{settings.music=+$('musicSelect').value;storeSettings();applyAudio()};for(let id of ['musicVol','sfxVol'])$(id).oninput=()=>{settings[id]=+$(id).value;storeSettings();applyAudio()};$('theme').onchange=()=>{settings.light=$('theme').value==='light';applyTheme();storeSettings()}};
let last=performance.now(),acc=0;function loop(now){let dt=Math.min(.1,(now-last)/1000);last=now;if(game){if(!game.paused&&!game.finished){acc+=dt*PACE;while(acc>=1/60){step(1/60);acc-=1/60;if(game.finished)break}}else acc=0;drawRace()}else acc=0;requestAnimationFrame(loop)}
randomSeed=genSeed();chooseTrack();requestAnimationFrame(loop);
})();
