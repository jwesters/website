'use strict';
(()=>{
const $=id=>document.getElementById(id), S=PinfallScore, O=PinfallOnline, P=PinfallPhysics, can=$('lane'),ctx=can.getContext('2d'), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t, hypot=Math.hypot,now=()=>performance.now(), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let graphics3d=null;const display3d=$('lane3d');try{if(display3d&&window.Pinfall3D)graphics3d=window.Pinfall3D.create(display3d);}catch(e){console.warn('3D rendering unavailable; using compatibility view.',e);}if(display3d&&!graphics3d)display3d.style.display='none';
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pinfall-v1-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pinfall-v1-'+k,JSON.stringify(v));return true}catch{return false}}};
let settings={sound:true,music:false,sfxVol:70,musicVol:30,guide:false,sensitivity:100,follow:true,theme:'classic',color:'#487bd6',speedUnit:'off',showRpm:false,celebrations:true,...store.get('settings',{})};
if(!['classic','modern','retro'].includes(settings.theme))settings.theme='classic';
let stats=store.get('stats',{}),state=null, pins=[], ball=null,phase='idle', startX=0,gesture=null,noticeUntil=0,noticeText='',paused=true,modalKind='',width=1,height=1,dpr=1, camera=0,camMode='follow',record=[],lastReplay=[],replayTime=0,recordTime=0,rollingTime=0,impactPlayed=false,shotFresh=true,cpuAt=0,advanceAt=0,simAcc=0,lastTime=now(),lastShot=null, pinMapSig='',onlineToken=0,queuedShot=null,approachElapsed=0,approachRecord=[],approachRecordTime=0,visualPose=0,visualBowlerX=0,visualBowlerIndex=0,lastSpeed=null,lastRpm=null,celebrationSeq=0,celebrating=false;
const palettes={classic:{wall:'#b9d9e9',wood:'#efc78b',wood2:'#b7783f',stripe:'#2473a1',light:'#fef9ed',floor:'#456479'},modern:{wall:'#1d313f',wood:'#ddcda7',wood2:'#a99474',stripe:'#3f5767',light:'#b3f1ff',floor:'#152631'},retro:{wall:'#214943',wood:'#e2b674',wood2:'#b77f49',stripe:'#a65944',light:'#ffb36a',floor:'#172b2a'}};
const SKINS=['#f2c9a7','#ddb18f','#c99068','#ac7550','#86553a','#553722'], HAIRS=['#2c211e','#5b3926','#a47146','#d4b26c','#9b422e','#b9b7b3'], SHIRTS=['#197caf','#d36247','#368d74','#7858a3','#e7ae38','#374d69','#d9679b'], STYLES=['short','medium','long','ponytail','bald'];
let profiles=store.get('profiles',{});if(!profiles||typeof profiles!=='object'||Array.isArray(profiles))profiles={};
function avatarDefault(i=0){return {body:i%2?'female':'male',skin:SKINS[(i+1)%SKINS.length],hair:HAIRS[i%HAIRS.length],style:i%2?'ponytail':'short',shirt:SHIRTS[i%SHIRTS.length]};}
function avatarClean(a,i=0){let d=avatarDefault(i);if(!a)return d;return {body:a.body==='female'?'female':a.body==='male'?'male':d.body,skin:SKINS.includes(a.skin)?a.skin:d.skin,hair:HAIRS.includes(a.hair)?a.hair:d.hair,style:STYLES.includes(a.style)?a.style:d.style,shirt:SHIRTS.includes(a.shirt)?a.shirt:d.shirt};}
function avatarFor(name,cpu=false){return avatarClean(cpu?null:Object.hasOwn(profiles,name)?profiles[name]:null,cpu?(Number(name.match(/\d+/)?.[0])||1):0);}
let visualAvatar=avatarDefault();
const modeLabel=m=>m==='five'?'5-pin':'10-pin';
const kindLabel=k=>({classic:'Classic',local:'Local multiplayer',cpu:'Vs CPU',daily:'Daily challenge',practice:'Practice',spare:'Spare challenge',streak:'Strike streak',endless:'Endless',tournament:'Tournament',trick:'Trick shots',custom:'Custom game'}[k]||'Classic');
function player(name,cpu=false){return {name,cpu,avatar:avatarFor(name,cpu),frames:Array.from({length:10},()=>[]),frame:0,standing:null,games:[],speedSum:0,throws:0,strikes:0,spares:0,firsts:0,secondChances:0,streak:0,bestStreak:0,splitChances:0,splitSpares:0};}
function rack(mode){return P.rack(mode);}
function current(){return state?.players[state.turn];}
function freshPins(ids=null){pins=P.createPins(state?.mode||'ten',ids);pinMapSig='';}
function save(){if(!state||state.finished){store.set('save',null);return;} const s=structuredClone(state); if(['approach','rolling','settling','replay','result'].includes(phase))return;store.set('save',s);}
function clearNotice(){noticeText='';$('notice').textContent='';$('notice').className='';$('celebration').hidden=true;$('celebration').innerHTML='';celebrating=false;}
function notice(t,time=1600){
 clearNotice();noticeText=t;noticeUntil=now()+time;$('notice').textContent=t;
 const isStrike=t==='STRIKE!',isSpare=t==='SPARE!';
 if(settings.celebrations&&(isStrike||isSpare)){
  celebrating=true;const variant=celebrationSeq++%4,e=$('celebration'),colors=isStrike?['#ffb945','#ffe87c','#fff','#f47c31','#3ac8ef']:['#26c4d5','#a2f4eb','#fff','#67dc9c','#4b9ffd'];
  e.hidden=false;e.className='fx fx-'+variant+(isStrike?' strike':' spare');
  const bits=[];for(let j=0;j<26;j++){const a=j*2.399963+variant*.74,d=80+(j*37%150),x=Math.cos(a)*d,y=Math.sin(a)*d,spin=(j*53%360)-180;bits.push('<i style="--dx:'+x.toFixed(1)+'px;--dy:'+y.toFixed(1)+'px;--h:'+colors[j%colors.length]+';--angle:'+spin+'deg;--delay:'+(j%5*24)+'ms"></i>');}
  e.innerHTML='<span class="fx-ring"></span><span class="fx-ring ring2"></span>'+bits.join('');
  $('notice').className='celebrated fx-text-'+variant+(isStrike?' strike-text':' spare-text');
 }
}
function updateReadouts(){
 const showSpeed=settings.speedUnit==='kmh'||settings.speedUnit==='mph',showRpm=!!settings.showRpm;
 $('speedReadout').hidden=!showSpeed&&!showRpm;$('speedRow').hidden=!showSpeed;$('rpmRow').hidden=!showRpm;
 $('speedUnit').textContent=settings.speedUnit==='mph'?'mph':'km/h';$('speed').textContent=lastSpeed===null?'—':(lastSpeed*(settings.speedUnit==='mph'?.621371:1)).toFixed(1);$('rpm').textContent=lastRpm===null?'—':String(lastRpm);
}
function enableAim(){$('replayBtn').disabled=!lastReplay.length||phase!=='aim'||!!current()?.cpu;$('practiceBtn').hidden=!state||state.kind!=='practice';}
function setPos(v){startX=clamp(v,-.82,.82);if(ball&&phase==='aim'){ball.x=startX;visualBowlerX=startX;}}
function newBall(){let m=state?.mode||'ten';ball={x:startX,z:0,vx:0,vz:0,r:P.params(m).ballRadius,spin:0,rot:0,gutter:false};camera=0;gesture=null;phase='aim';queuedShot=null;approachRecord=[];approachElapsed=0;visualPose=0;visualBowlerX=startX;visualBowlerIndex=state?.turn||0;visualAvatar=avatarClean(current()?.avatar||avatarFor(current()?.name||'Player',!!current()?.cpu));impactPlayed=false;shotFresh=pins.length===rack(m).length;pinMapSig='';lastSpeed=null;lastRpm=null;updateReadouts();if(current()?.cpu)cpuAt=now()+850;enableAim();}
function updateUI(){
 if(!state)return;const p=current(),mode=state.mode,game=state.kind;
 $('modeBadge').textContent=modeLabel(mode).toUpperCase();$('currentName').textContent=p.name+(p.cpu?' · CPU':'');$('frameText').textContent=['practice','spare','streak','endless','trick'].includes(game)?'Attempt '+(state.attempts+1)+' · Ball '+((p.frames[p.frame]?.length||0)+1):'Frame '+Math.min(p.frame+1,state.framesCount||10)+' · Ball '+((p.frames[p.frame]?.length||0)+1);
 $('gameKind').textContent=kindLabel(game);
 $('scoreRows').innerHTML=state.players.map((u,i)=>{let score=S.tally(u.frames,mode,state.framesCount);return '<div class="score-player '+(i===state.turn?'active':'')+'"><div class="player-line"><b>'+esc(u.name)+'</b><span>'+score.total+'</span></div><div class="frames">'+u.frames.slice(0,state.framesCount||10).map((f,n)=>'<div class="frame '+(n===u.frame&&i===state.turn?'active':'')+'"><label>'+(n+1)+'</label><div class="marks">'+S.marks(f,mode).join(' ')+'</div><div class="cum">'+(score.rows[n].cum??'')+'</div></div>').join('')+'</div></div>'}).join('');
 $('total').textContent=['practice','spare','trick'].includes(game)?state.cleared+'/'+state.attempts:game==='streak'?state.cleared:game==='endless'?state.endlessTotal+S.tally(p.frames,mode,state.framesCount).total:S.tally(p.frames,mode,state.framesCount).total;
 enableAim();drawPinMap();
}
function drawPinMap(){const m=state?.mode||'ten',standing=new Set(pins.filter(p=>!p.fallen).map(p=>p.id)),sig=m+':'+[...standing].join(',');if(sig===pinMapSig)return;pinMapSig=sig;const all=rack(m),groups=m==='five'?[[0,4],[1,3],[2]]:[[6,7,8,9],[3,4,5],[1,2],[0]];$('pinMap').innerHTML=groups.map(g=>'<div class="pinrow">'+g.map(i=>'<span class="pin '+(standing.has(i)?'':'off')+'">'+(m==='five'?all[i].val:'')+'</span>').join('')+'</div>').join('');}
function setupTurn(ids=null){clearNotice();freshPins(ids);newBall();updateUI();save();}
function pattern(){const all=rack(state.mode).map(p=>p.id);const patterns=state.mode==='five'?[[0,4],[1,3],[2],[0,1],[3,4],[0,2,4]]:[[6,9],[1,2],[0,4],[3,6,9],[0,1,3],[2,5,8],[7,8],[0,2,5,9]];return patterns[state.attempts%patterns.length].filter(i=>all.includes(i));}
function begin(opts){
 state={mode:opts.mode,kind:opts.kind,players:opts.players,turn:0,weight:opts.weight,bumper:opts.bumper,framesCount:opts.framesCount||10,difficulty:opts.difficulty||'medium',attempts:0,cleared:0,endlessTotal:0,finished:false,round:1,rounds:opts.kind==='tournament'?3:1,daily:opts.daily||null,profile:opts.profile||opts.players[0].name};
 clearNotice();setPos(0);lastReplay=[];$('replayTag').hidden=true;closeModal(true);paused=false;setupTurn(['spare','trick'].includes(state.kind)?pattern():null);save();playMusic();
}
function resume(){let s=store.get('save',null);if(!s||s.finished)return;state=s;for(const p of state.players)p.avatar=avatarClean(p.avatar||avatarFor(p.name,p.cpu));delete state.oil;lastReplay=[];paused=false;closeModal(true);let p=current();setupTurn(p.standing??(['spare','trick'].includes(state.kind)?pattern():null));}
function snapshot(){return {ball:ball?{...ball}:null,pins:pins.map(x=>({...x})),camera,visualPose,visualBowlerX,visualBowlerIndex,visualAvatar:{...visualAvatar}};}
function applySnapshot(s){ball=s.ball?{...s.ball}:null;pins=s.pins.map(p=>({...p}));camera=s.camera;visualPose=s.visualPose??1;visualBowlerX=s.visualBowlerX??startX;visualBowlerIndex=s.visualBowlerIndex??state?.turn??0;visualAvatar=avatarClean(s.visualAvatar||current()?.avatar,visualBowlerIndex);}
function audioFile(n,loop=false){let a=new Audio('assets/audio/'+n);a.preload='auto';a.loop=loop;return a;}
const clips={roll:audioFile('roll.wav',true),hit:audioFile('pins.wav'),gutter:audioFile('gutter.wav'),reset:audioFile('setter.wav')},music=audioFile('lounge.mp3',true);
function snd(key){if(!settings.sound)return;let a=clips[key];if(!a)return;a.volume=settings.sfxVol/100;try{a.currentTime=0;a.play().catch(()=>{});}catch{}}
function stopRoll(){clips.roll.pause();}
function playMusic(){music.volume=settings.musicVol/100;if(settings.music&&!paused)music.play().catch(()=>{});else music.pause();}
function queueThrow(vx,vz,spin,fromPose=visualPose){
 if(phase!=='aim'||!state||state.finished)return;gesture=null;phase='approach';fromPose=clamp(fromPose,0,.85);queuedShot={vx,vz,spin,fromPose,duration:Math.max(.15,.66*(1-fromPose))};approachElapsed=0;approachRecordTime=0;visualPose=fromPose;visualBowlerX=startX;visualBowlerIndex=state.turn;
 approachRecord=[snapshot()];enableAim();
}
function progressApproach(dt){
 if(phase!=='approach'||!queuedShot)return;
 approachElapsed+=dt;visualPose=lerp(queuedShot.fromPose,1,clamp(approachElapsed/queuedShot.duration,0,1));approachRecordTime+=dt;
 if(approachRecordTime>=1/30&&visualPose<1){approachRecordTime=0;approachRecord.push(snapshot());}
 if(visualPose>=1){const a=queuedShot;queuedShot=null;launch(a.vx,a.vz,a.spin,approachRecord);}
}
function launch(vx,vz,spin,pre=[]){
 if(!['aim','approach'].includes(phase)||!state||state.finished)return;gesture=null;phase='rolling';visualPose=1;visualBowlerX=startX;visualBowlerIndex=state.turn;
 rollingTime=0;recordTime=0;simAcc=0;record=pre.slice();lastShot={vx,vz,spin,startX};ball.vx=vx;ball.vz=vz;ball.spin=spin;record.push(snapshot());impactPlayed=false;const p=current();p.throws++;p.speedSum+=vz*1.9;
 lastSpeed=vz*1.9;lastRpm=Math.round(Math.abs(spin)*260);updateReadouts();snd('roll');enableAim();updateUI();
}
function physics(dt){
 rollingTime+=dt;visualPose=1+clamp(rollingTime/.55,0,1);const events=P.step(ball,pins,state.mode,state.weight,state.bumper,dt);
 if(events.gutter)snd('gutter');
 if(events.hit&&!impactPlayed){impactPlayed=true;stopRoll();snd('hit');}
 if(ball.z>36.2||rollingTime>5.8){if(phase==='rolling'){phase='settling';stopRoll();advanceAt=rollingTime+1.3;}}
 if(rollingTime>advanceAt&&phase==='settling'||rollingTime>7.5)finishShot();
}
function nextTurn(){let p=current();p.standing=null;p.frame++;let limit=state.framesCount;let next=(state.turn+1)%state.players.length;
 if(state.players.every(q=>q.frame>=limit)){if(state.kind==='endless'){state.endlessTotal+=S.tally(p.frames,state.mode,state.framesCount).total;p.frames=Array.from({length:10},()=>[]);p.frame=0;setupTurn();return;}if(state.kind==='tournament'&&state.round<state.rounds){for(const q of state.players){q.games.push(S.tally(q.frames,state.mode,state.framesCount).total);q.frames=Array.from({length:10},()=>[]);q.frame=0;}state.round++;state.turn=0;notice('GAME '+state.round);setupTurn();return;}endGame();return;}
 while(state.players[next].frame>=limit)next=(next+1)%state.players.length;state.turn=next;setupTurn();
}
function finishShot(){
 if(!['rolling','settling'].includes(phase))return;stopRoll();phase='result';lastReplay=record.concat([snapshot()]);const p=current(),mode=state.mode,n=S.cap(mode),kind=state.kind,hit=pins.filter(x=>x.fallen),v=hit.reduce((s,x)=>s+x.val,0),remain=pins.filter(x=>!x.fallen).map(x=>x.id),f=p.frames[p.frame],prev=f.reduce((s,x)=>s+x.v,0),fresh=shotFresh;
 if(fresh){p.firsts++;if(v===n){p.strikes++;p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);}else{p.streak=0;if(remain.length>1&&Math.max(...remain.map(i=>rack(mode)[i].x))-Math.min(...remain.map(i=>rack(mode)[i].x))>.8)p.splitChances++;}}
 if(f.length===1&&f[0].v<n){p.secondChances++;if(!remain.length){p.spares++;if(p.standing?.length>1&&Math.max(...p.standing.map(i=>rack(mode)[i].x))-Math.min(...p.standing.map(i=>rack(mode)[i].x))>.8)p.splitSpares++;}}
 f.push({v,fresh,count:hit.length});p.standing=remain;let mark=ball.gutter&&!v?'GUTTER':fresh&&v===n?'STRIKE!':!remain.length&&!fresh&&(f.length===2&&prev<n||f.length===3&&f[0].v===n&&f[1].v<n)?'SPARE!':!remain.length?'CLEARED':v===0?'MISS':v+(mode==='five'?' POINTS':' PINS');notice(mark,settings.celebrations&&['STRIKE!','SPARE!'].includes(mark)?1550:1120);updateUI();
 if(kind==='practice'){state.attempts++;if(!remain.length)state.cleared++;afterShot=()=>{p.frames[0]=[];p.standing=remain.length?remain:null;setupTurn(p.standing);};}
 else if(kind==='spare'||kind==='trick'){let done=!remain.length||f.length>=(kind==='trick'?1:2);afterShot=()=>{if(done){state.attempts++;if(!remain.length)state.cleared++;p.frames[0]=[];p.standing=null;if(state.attempts>=10)endGame();else setupTurn(pattern());}else setupTurn(remain);};}
 else if(kind==='streak'){afterShot=()=>{state.attempts++;if(v===n){state.cleared++;p.frames[0]=[];setupTurn();}else endGame();};}
 else {let index=(state.framesCount!==10&&p.frame===state.framesCount-1)?9:p.frame;let done=S.done(f,mode,index);afterShot=()=>{if(done)nextTurn();else{let reset=S.rackReset(f,mode,index);setupTurn(reset?null:remain);}};}
 advanceAt=now()+(celebrating?1460:1050);drawPinMap();enableAim();
}
let afterShot=null;
function cpuShot(){let level={easy:.45,medium:.23,hard:.10,expert:.046}[state.difficulty]||.23;let targets=pins.filter(x=>!x.fallen);if(!targets.length)return;let aim=targets.reduce((a,b)=>Math.abs(a.x)<Math.abs(b.x)?a:b).x;if(targets.length===rack(state.mode).length)aim=(state.mode==='five'?.065:.105)*(Math.random()<.5?-1:1);let spread=(Math.random()-.5)*2*level;let pos=clamp(aim+(Math.random()-.5)*.2,-.76,.76);setPos(pos);let vz=15+Math.random()*7;queueThrow((aim+spread-pos)*vz/34,vz,0);}
function peakPoint(points){let maxY=Math.max(...points.map(p=>p.y)),i=0;for(let n=0;n<points.length;n++)if(points[n].y>=maxY-3)i=n;return i;}
function dragPose(g){let i=peakPoint(g.points),a=g.points[0],p=g.points[i],b=g.points.at(-1),back=clamp((p.y-a.y)/Math.max(35,height*.18),0,1);if(back<.045)return 0;let forward=clamp((p.y-b.y)/Math.max(30,height*.22),0,1);return clamp(back*.5+forward*.35,0,.85);}
function gestureShot(g){
 let points=g.points;if(points.length<2){visualPose=0;return;}
 let original=points[0],b=points.at(-1),i=peakPoint(points),peak=points[i],min=Math.max(15,height*.04),back=peak.y-original.y;
 let a=back>min?peak:original,dx=b.x-a.x,dy=a.y-b.y,dt=Math.max(.065,(b.t-a.t)/1000),s=settings.sensitivity/100,vz,spin=0,vx;
 if(dy>=min){
  let p=clamp((dy/height)/dt*s,0,3.2);vz=lerp(10,24,clamp(p/2.2,0,1));
  let halfY=a.y-dy*.5,midX=a.x+dx*.5;
  for(let j=back>min?i+1:1;j<points.length;j++){let before=points[j-1],after=points[j];if(before.y>=halfY&&after.y<=halfY&&before.y!==after.y){midX=lerp(before.x,after.x,(before.y-halfY)/(before.y-after.y));break;}}
  let early=(midX-a.x)/Math.max(8,dy*.5),late=(b.x-midX)/Math.max(8,dy*.5);spin=clamp((late-early)*1.45*s,-1.5,1.5);
  vx=clamp(dx/Math.max(15,dy)*1.65*s,-1.7,1.7)*vz/34;
 }else if(back>=min&&b.y-original.y>=min){
  // Pull back and let go: a simple alternative to a forward flick.
  vz=lerp(10,24,clamp(back/(height*.28)*s,0,1));vx=clamp((original.x-b.x)/Math.max(20,back)*1.65*s,-1.7,1.7)*vz/34;
 }else {visualPose=0;return;}
 queueThrow(vx,vz,spin,visualPose);
}
function aimGeometry(){
 if(graphics3d){const a=graphics3d.getAimTargets();if(a)return a;}
 const rig=window.Pinfall3D.bowlerRig(startX,visualPose,ball?.r||P.params(state?.mode).ballRadius,visualAvatar),pr=v=>project(v[0],v[2]/.54,v[1]),p=pr(rig.ball),b=pr(rig.hip),head=pr(rig.head),feet=pr(rig.leftFoot);
 return {ball:p,radius:Math.max(14,(ball?.r||.2)*p.scale),body:{left:b.x-b.scale*.22*rig.sc,right:b.x+b.scale*.22*rig.sc,top:head.y-30,bottom:feet.y+16},moveScale:b.scale};
}
function pointerPoint(e){let r=can.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:now()};}
function pointerDown(e){if(paused||phase!=='aim'||current()?.cpu||!state||gesture||e.button>0)return;const p=pointerPoint(e),a=aimGeometry();let onBall=hypot(p.x-a.ball.x,p.y-a.ball.y)<=Math.max(21,a.radius*1.18),body=a.body,onBody=p.x>=body.left&&p.x<=body.right&&p.y>=body.top&&p.y<=body.bottom;if(p.y<height*.24&&!onBody&&!onBall)return;can.setPointerCapture?.(e.pointerId);
 gesture={id:e.pointerId,points:[p],type:onBall?'throw':onBody?'drag':'pending',origin:startX,scale:a.moveScale};e.preventDefault();}
function pointerMove(e){if(gesture?.id!==e.pointerId)return;const p=pointerPoint(e),g=gesture,a=g.points[0];g.points.push(p);if(g.points.length>120)g.points.splice(1,1);const dx=p.x-a.x,dy=p.y-a.y;
 if(g.type==='pending'&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.30)g.type='drag';else if(g.type==='pending'&&Math.abs(dy)>10)g.type='throw';
 if(g.type==='drag')setPos(g.origin+dx/Math.max(40,g.scale));else if(g.type==='throw')visualPose=dragPose(g);e.preventDefault();}
function pointerUp(e){if(gesture?.id!==e.pointerId)return;const p=pointerPoint(e),g=gesture,a=g.points[0];g.points.push(p);gesture=null;if(g.type==='drag'||g.type==='pending'&&Math.abs(p.x-a.x)>Math.abs(p.y-a.y)*1.3&&Math.abs(p.x-a.x)>8){setPos(g.origin+(p.x-a.x)/Math.max(40,g.scale));return;}gestureShot(g);}
can.addEventListener('pointerdown',pointerDown);can.addEventListener('pointermove',pointerMove);can.addEventListener('pointerup',pointerUp);can.addEventListener('pointercancel',()=>{gesture=null;if(phase==='aim')visualPose=0;});
function handleKey(e){if(e.key==='Escape'){if(!$('overlay').hidden)closeModal();else openMenu();return;}if(paused||phase!=='aim'||current()?.cpu||e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;let k=e.key.toLowerCase();if(['arrowleft','arrowright','a','d'].includes(k)){e.preventDefault();setPos(startX+(['arrowleft','a'].includes(k)?-.05:.05));}if(e.code==='Space'&&state?.kind!=='daily'&&!e.target?.matches?.('button')){e.preventDefault();queueThrow(-startX*20/34,20,0);}}
window.addEventListener('keydown',handleKey);
function project(x,z,h=0){let depth=Math.max(-4.8,z-camera),factor=1/(1+depth/16),half=Math.min(width*.27,height*.22),horizon=height*.145,near=height*.77;return {x:width*.5+x*half*factor,y:horizon+(near-horizon)*factor-h*half*factor,scale:half*factor};}
function pathPoly(points,fill,stroke,line=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}}
function lineW(x1,z1,x2,z2,color,w=1){let p=project(x1,z1),q=project(x2,z2);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();}
function quad(x1,x2,z1,z2,fill,stroke){pathPoly([project(x1,z1),project(x2,z1),project(x2,z2),project(x1,z2)],fill,stroke);}
function ellipse(x,y,rx,ry,fill){if(rx<=0||ry<=0)return;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function drawPin(p){let q=project(p.x,p.z),s=q.scale,ht=.70*s,wb=.17*s;let fallen=p.fallen,tilt=fallen?p.tilt:0;if(q.y<0||q.y>height+ht||q.x<-ht||q.x>width+ht)return;
 ellipse(q.x,q.y+2,wb*1.1+tilt*ht*.4,wb*.38,'#14100865');
 ctx.save();ctx.translate(q.x,q.y);ctx.rotate(tilt*Math.PI*.47*Math.sin(p.fallDir||1));ctx.scale(s*(state?.mode==='five'?.72:.70),s*(state?.mode==='five'?.786:.964)*(1-tilt*.68*Math.abs(Math.cos(p.fallDir||0))));if(fallen)ctx.translate(0,tilt*.06);
 let g=ctx.createLinearGradient(-.14,0,.14,0);g.addColorStop(0,'#8b8a86');g.addColorStop(.30,'#fff9e7');g.addColorStop(.55,'#fffdf4');g.addColorStop(1,'#aba99f');
 ctx.beginPath();ctx.moveTo(-.11,0);ctx.bezierCurveTo(-.17,-.12,-.18,-.27,-.09,-.39);ctx.bezierCurveTo(-.044,-.48,-.058,-.53,-.07,-.57);ctx.bezierCurveTo(-.13,-.75,.13,-.75,.07,-.57);ctx.bezierCurveTo(.058,-.53,.044,-.48,.09,-.39);ctx.bezierCurveTo(.18,-.27,.17,-.12,.11,0);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.lineWidth=.007;ctx.strokeStyle='#7c756a';ctx.stroke();
 ctx.fillStyle=state?.mode==='five'?'#bd2836':'#d82c3f';ctx.fillRect(-.062,-.536,.124,.032);ctx.fillRect(-.065,-.487,.13,.027);if(state?.mode==='five'){ctx.fillRect(-.139,-.21,.278,.055);ctx.fillStyle='#39383a';ctx.font='bold .105px sans-serif';ctx.textAlign='center';ctx.fillText(p.val,0,-.25);}ctx.restore();}
function drawBall(b){if(!b||b.z>38.5)return;let p=project(b.x,b.z,b.r),ground=project(b.x,b.z),r=b.r*p.scale;if(r<1)return;ellipse(ground.x,ground.y+2,r*1.2,r*.36,'#080a10a0');const g=ctx.createRadialGradient(p.x-r*.37,p.y-r*.43,r*.08,p.x,p.y,r);g.addColorStop(0,'#f5fbff');g.addColorStop(.13,settings.color);g.addColorStop(.68,settings.color);g.addColorStop(1,'#060b14');ellipse(p.x,p.y,r,r,g);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(b.rot*.6+b.spin*.8);ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();ctx.strokeStyle='#ffffff35';ctx.lineWidth=r*.12;ctx.beginPath();ctx.ellipse(0,0,r*.83,r*.37,.55,0,Math.PI*2);ctx.stroke();if(state?.mode!=='five'){for(let [x,y] of [[-.24,-.32],[.15,-.37],[-.03,.12]])ellipse(x*r,y*r,r*.12,r*.15,'#06090ebe');}ctx.restore();}
function drawFallbackBowler(rig){
 if(!rig)return;const P=v=>project(v[0],v[2]/.54,v[1]),skin=visualAvatar.skin,shirt=visualAvatar.shirt,pants='#293d51';
 const line=(a,b,w,c)=>{let p=P(a),q=P(b);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=c;ctx.lineWidth=w*rig.sc*(p.scale+q.scale)/2;ctx.lineCap='round';ctx.stroke();};
 const dot=(a,rx,ry,c)=>{let p=P(a);ellipse(p.x,p.y,p.scale*rx*rig.sc,p.scale*ry*rig.sc,c);};
 for(let [hip,knee,foot] of [[rig.leftHip,rig.leftKnee,rig.leftFoot],[rig.rightHip,rig.rightKnee,rig.rightFoot]]){line(hip,knee,.13,pants);line(knee,foot,.105,pants);dot(foot,.075,.045,'#f1f7fa');}
 line(rig.hip,rig.shoulder,visualAvatar.body==='female'?.22:.25,shirt);dot(rig.shoulder,.155,.06,shirt);
 for(let [a,b,c] of [[rig.ls,rig.leftElbow,rig.leftHand],[rig.rs,rig.rightElbow,rig.rightHand]]){line(a,b,.095,skin);line(b,c,.075,skin);dot(a,.06,.07,shirt);dot(c,.038,.05,skin);}
 line(rig.shoulder,rig.head,.085,skin);dot(rig.head,.104,.135,skin);if(visualAvatar.style!=='bald'){dot([rig.head[0],rig.head[1]+.045,rig.head[2]-.025],.109,.105,visualAvatar.hair);if(['medium','long','ponytail'].includes(visualAvatar.style))dot([rig.head[0],rig.head[1]-.08,rig.head[2]-.045],visualAvatar.style==='ponytail'?.045:.098,visualAvatar.style==='medium'?.09:.15,visualAvatar.hair);}
}
function resize(){const r=can.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);let d=Math.min(devicePixelRatio||1,2);if(w===width&&h===height&&d===dpr)return;width=w;height=h;dpr=d;can.width=Math.round(w*d);can.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);}
new ResizeObserver(resize).observe(can);
function draw(){
 resize();
 if(graphics3d){
  try{
   let sweep=phase==='result'&&advanceAt-now()<360?clamp((advanceAt-now())/360,.001,1):0;
   if(graphics3d.render({width,height,dpr:Math.min(dpr,1.7),theme:settings.theme,color:settings.color,camera,mode:state?.mode||'ten',bumper:!!state?.bumper,guide:phase==='aim'&&settings.guide&&!gesture&&state?.kind!=='daily'&&!current()?.cpu,phase,ball,pins,sweep,bowler:state?{x:visualBowlerX,pose:visualPose,index:visualBowlerIndex,avatar:visualAvatar}:null})){
    ctx.clearRect(0,0,width,height);
    return;
   }
  }catch(e){console.warn('Compatibility renderer activated.',e);}
  graphics3d=null;display3d.style.display='none';
 }
 let pal=palettes[settings.theme]||palettes.classic;let g=ctx.createLinearGradient(0,0,0,height);g.addColorStop(0,pal.wall);g.addColorStop(.45,pal.floor);g.addColorStop(1,pal.floor);ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
 // Ceiling beams and lamps.
 let farY=project(0,39).y;
 ctx.fillStyle=pal.wall;ctx.fillRect(0,0,width,Math.max(0,farY*.43));
 for(let i=0;i<7;i++){let x=(i+.5)*width/7;ctx.fillStyle=pal.light;ctx.shadowColor=pal.light;ctx.shadowBlur=8;ctx.fillRect(x-width*.028,farY*.25,width*.056,Math.max(2,height*.005));ctx.shadowBlur=0;}
 let z0=Math.max(-4.2,camera-4.5);for(let l=-2;l<=2;l++){let cx=l*2.65;quad(cx-1.38,cx+1.38,z0,39,'#17202a');quad(cx-1,cx+1,z0,38,pal.wood);
  for(let j=0;j<20;j++){let xx=cx-1+j*.1;let shade=j%5===0?'#00000013':j%3===0?'#ffffff0c':'#00000000';quad(xx,xx+.1,z0,38,shade);lineW(xx,z0,xx,38,'#3b231826',.6);}
  for(let z=0;z<38;z+=3.2)for(let j=0;j<10;j++){let a=cx-1+j*.2;lineW(a,z+(j%2)*1.5,a+.2,z+(j%2)*1.5,'#4d2c1833',.5);}
  quad(cx-1.32,cx-1,z0,38,'#232831');quad(cx+1,cx+1.32,z0,38,'#232831');
  lineW(cx-1.32,z0,cx-1.32,38,pal.stripe,2);lineW(cx+1.32,z0,cx+1.32,38,pal.stripe,2);
  lineW(cx-.99,z0,cx-.99,38,'#ffffff45',1);lineW(cx+.99,z0,cx+.99,38,'#ffffff45',1);
  if(l===0&&state?.bumper){quad(-1.09,-.99,z0,33.6,'#f7bf44','#ffdd83');quad(.99,1.09,z0,33.6,'#f7bf44','#ffdd83');}
  // lane marks
  for(let i=-3;i<=3;i++){let x=cx+i*.23,z=8.2+Math.abs(i)*.3,q=project(x,z),r=q.scale*.04;pathPoly([{x:q.x,y:q.y-r*1.9},{x:q.x-r,y:q.y+r*.7},{x:q.x+r,y:q.y+r*.7}],'#4e392e90');}
  lineW(cx-1,0,cx+1,0,'#643e399c',2);
  const a=project(cx-1.18,38),b=project(cx+1.18,38),h=a.scale*.98;
  ctx.fillStyle='#090d12';ctx.fillRect(a.x,a.y-h,b.x-a.x,h);ctx.fillStyle=pal.stripe;ctx.fillRect(a.x,a.y-h,b.x-a.x,h*.24);ctx.fillStyle=pal.light;ctx.fillRect(a.x,a.y-h*.79,b.x-a.x,Math.max(1,h*.035));
  ctx.fillStyle='#ffffffaa';ctx.font='bold '+Math.max(8,h*.21)+'px system-ui';ctx.textAlign='center';ctx.fillText(String(3+l).padStart(2,'0'),(a.x+b.x)/2,a.y-h*.82);
 }
 // Subtle lane highlights, player aiming guide.
 const q0=project(-.65,z0),q1=project(.65,z0),q2=project(.65,33),q3=project(-.65,33);
 pathPoly([q0,q1,q2,q3],'#ffffff0a');
 if(phase==='aim'&&settings.guide&&!gesture&&state?.kind!=='daily'&&!current()?.cpu){ctx.setLineDash([5,7]);lineW(startX,0,startX,32,'#ffffff74',1.4);ctx.setLineDash([]);}
 const rig=state&&camera<5.8&&window.Pinfall3D?.bowlerRig?window.Pinfall3D.bowlerRig(visualBowlerX,visualPose,ball?.r,visualAvatar):null;
 const objects=pins.map(p=>({p,z:p.z}));if(ball&&!rig?.held)objects.push({b:ball,z:ball.z});objects.sort((a,b)=>b.z-a.z);for(let o of objects)o.p?drawPin(o.p):drawBall(o.b);
 drawFallbackBowler(rig);if(rig?.held&&ball){const p=project(rig.ball[0],rig.ball[2]/.54,rig.ball[1]),r=ball.r*p.scale,g=ctx.createRadialGradient(p.x-r*.35,p.y-r*.4,Math.max(.1,r*.05),p.x,p.y,r);g.addColorStop(0,'#edfaff');g.addColorStop(.19,settings.color);g.addColorStop(.7,settings.color);g.addColorStop(1,'#101929');ellipse(p.x,p.y,r,r,g);}
 if(phase==='result'&&advanceAt-now()<360){let sweeper=clamp((advanceAt-now())/360,0,1),a=project(-1.04,33.5),b=project(1.04,33.5);let hh=a.scale*.16;ctx.fillStyle='#333b44';ctx.fillRect(a.x,a.y-hh*(1+sweeper),b.x-a.x,hh);ctx.fillStyle=pal.light;ctx.fillRect(a.x,a.y-hh*(1+sweeper),b.x-a.x,Math.max(1,hh*.12));}
}
function tick(t){let dt=clamp((t-lastTime)/1000,0,.045);lastTime=t;if(!paused&&state){
 if(phase==='approach')progressApproach(dt);
 else if(phase==='rolling'||phase==='settling'){simAcc+=dt;while(simAcc>=1/180&&['rolling','settling'].includes(phase)){physics(1/180);simAcc-=1/180;}if(phase==='rolling'||phase==='settling'){camera=camMode==='follow'&&settings.follow?lerp(camera,clamp(ball.z-3,0,24),Math.min(1,dt*4)):0;recordTime+=dt;if(recordTime>=1/30){recordTime=0;record.push(snapshot());}drawPinMap();}}
 else if(phase==='result'&&t>=advanceAt){const f=afterShot;afterShot=null;snd('reset');f?.();}
 else if(phase==='aim'&&current()?.cpu&&t>=cpuAt)cpuShot();
 else if(phase==='replay'){replayTime+=dt*.5;let index=Math.floor(replayTime*30);if(index>=lastReplay.length){applySnapshot(replayRestore);phase='aim';$('replayTag').hidden=true;enableAim();}else applySnapshot(lastReplay[index]);}
 }
 if(noticeText&&t>=noticeUntil){clearNotice();}draw();requestAnimationFrame(tick);}
let replayRestore=null;$('replayBtn').onclick=()=>{if(phase!=='aim'||!lastReplay.length)return;replayRestore=snapshot();phase='replay';replayTime=0;$('replayTag').hidden=false;enableAim();};$('cameraBtn').onclick=()=>{camMode=camMode==='follow'?'fixed':'follow';$('cameraBtn').title=camMode==='follow'?'Camera: follow':'Camera: fixed';$('cameraBtn').classList.toggle('selected',camMode==='fixed');if(camMode==='fixed')camera=0;};
function statFor(p,mode,bumper){let k=p.name+'|'+mode+'|'+(bumper?'bumper':'standard');return stats[k]??={name:p.name,mode,bumper,games:0,total:0,best:0,series:0,perfect:0,strikes:0,spares:0,firsts:0,secondChances:0,bestStreak:0,speedSum:0,throws:0,splitChances:0,splitSpares:0};}
function endGame(){phase='ended';state.finished=true;store.set('save',null);let results=state.players.map(p=>({p,score:S.tally(p.frames,state.mode,state.framesCount).total,series:p.games.reduce((a,b)=>a+b,0)+S.tally(p.frames,state.mode,state.framesCount).total}));let ranked=results.slice().sort((a,b)=>b.series-a.series);
 if(['classic','cpu','local','daily','tournament','custom'].includes(state.kind)&&state.framesCount===10){for(let r of results){if(r.p.cpu)continue;let a=statFor(r.p,state.mode,state.bumper);a.games+=state.round;a.total+=r.series;a.best=Math.max(a.best,r.score,...r.p.games);a.recent??=[];for(const score of [...r.p.games,r.score]){a.recent.push(score);if(a.recent.length>3)a.recent.shift();if(a.recent.length===3)a.series=Math.max(a.series,a.recent.reduce((x,y)=>x+y,0));}a.perfect+=[r.score,...r.p.games].filter(x=>x===S.cap(state.mode)*30).length;for(let k of ['strikes','spares','firsts','secondChances','speedSum','throws','splitChances','splitSpares'])a[k]+=r.p[k];a.bestStreak=Math.max(a.bestStreak,r.p.bestStreak);}store.set('stats',stats);}
 if(state.daily){let q={...state.daily,mode:state.mode,name:state.players[0].name,score:results[0].score};store.set('pending-'+state.mode,q);}
 resultModal(ranked);updateUI();}
function modal(html,kind,closable=true){cleanupCreator();paused=true;clearNotice();modalKind=kind;$('overlay').hidden=false;$('modalBody').innerHTML=html;$('closeModal').hidden=!closable;gesture=null;if(phase==='aim')visualPose=0;enableAim();stopRoll();playMusic();}
function closeModal(force=false){if(!force&&$('closeModal').hidden)return;if(!force&&(!state||state.finished)){openMenu();return;} cleanupCreator();$('overlay').hidden=true;modalKind='';paused=false;if(phase==='result')advanceAt=now()+400;if(phase==='aim'&&current()?.cpu)cpuAt=now()+500;if(phase==='rolling')snd('roll');enableAim();playMusic();}
$('closeModal').onclick=()=>closeModal();
let creatorGraphics=null;
function cleanupCreator(){if(creatorGraphics){creatorGraphics.dispose?.();creatorGraphics=null;}}
function playerCreator(selected=store.get('name','Player')){
 let a=avatarClean(Object.hasOwn(profiles,selected)?profiles[selected]:null),names=Object.keys(profiles).sort((a,b)=>a.localeCompare(b));
 const select=(id,label,vals,labels,val)=>'<label class="field">'+label+'<select id="'+id+'">'+vals.map((v,i)=>'<option value="'+v+'" '+(v===val?'selected':'')+'>'+labels[i]+'</option>').join('')+'</select></label>';
 modal('<h2>Create Player</h2><div class="avatar-editor"><div class="avatar-stage"><canvas id="avatarPreview" width="170" height="240" aria-label="Player preview"></canvas></div><div class="avatar-fields">'+(names.length?'<label class="field">Saved players<select id="profilePick"><option value="">New player</option>'+names.map(n=>'<option value="'+esc(n)+'" '+(n===selected?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'')+'<label class="field">Name<input id="avatarName" value="'+esc(selected)+'" maxlength="16"></label>'+select('avatarBody','Body',['male','female'],['Male','Female'],a.body)+select('avatarSkin','Skin colour',SKINS,['Light','Fair','Tan','Warm brown','Deep brown','Dark'],a.skin)+select('avatarStyle','Hairstyle',STYLES,['Short','Medium','Long','Ponytail','Bald'],a.style)+select('avatarHair','Hair colour',HAIRS,['Black','Dark brown','Light brown','Blond','Red','Grey'],a.hair)+select('avatarShirt','Shirt colour',SHIRTS,['Blue','Coral','Green','Purple','Gold','Navy','Pink'],a.shirt)+'</div></div><p id="avatarMessage" role="status" hidden></p><div class="form-actions"><button id="avatarBack">Back</button><button class="primary" id="avatarSave">Save player</button></div>','creator');
 const read=()=>avatarClean({body:$('avatarBody').value,skin:$('avatarSkin').value,style:$('avatarStyle').value,hair:$('avatarHair').value,shirt:$('avatarShirt').value});
 let c=$('avatarPreview');
 try{if(c?.getContext)creatorGraphics=window.Pinfall3D.create(c);}catch(e){console.warn('Player preview uses compatibility view.',e);}
 const refresh=()=>{let a=read(),mode=state?.mode||'ten',r=P.params(mode).ballRadius;
  if(creatorGraphics){creatorGraphics.render({width:170,height:240,dpr:1.5,theme:'classic',color:settings.color,camera:0,mode,bumper:false,guide:false,phase:'aim',ball:{x:0,z:0,r,rot:0,spin:0},pins:[],sweep:0,bowler:{x:0,pose:0,index:0,avatar:a},studio:true});}
  else if(c?.getContext){let q=c.getContext('2d');if(!q)return;q.clearRect(0,0,c.width,c.height);q.fillStyle='#dcecf4';q.fillRect(0,0,170,240);const e=(x,y,rx,ry,col)=>{q.beginPath();q.ellipse(x,y,rx,ry,0,0,Math.PI*2);q.fillStyle=col;q.fill();};const l=(x,y,x2,y2,w,col)=>{q.beginPath();q.moveTo(x,y);q.lineTo(x2,y2);q.lineWidth=w;q.lineCap='round';q.strokeStyle=col;q.stroke();};let sw=a.body==='female'?20:24;if(['long','medium','ponytail'].includes(a.style))e(85,72,a.style==='ponytail'?12:22,a.style==='medium'?25:38,a.hair);e(85,53,21,27,a.skin);if(a.style!=='bald')e(85,40,21,15,a.hair);l(85,72,85,86,15,a.skin);l(85,90,85,139,sw*1.8,a.shirt);if(a.body==='female'){for(let x of [76,94]){let g=q.createRadialGradient(x-2,98,1,x,103,11);g.addColorStop(0,'rgba(255,255,255,.24)');g.addColorStop(.55,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(0,0,0,0)');e(x,103,11,10,g);}q.beginPath();q.moveTo(68,108);q.quadraticCurveTo(76,115,85,109);q.quadraticCurveTo(94,115,102,108);q.strokeStyle='rgba(0,0,0,.13)';q.lineWidth=1.4;q.stroke();}l(85-sw,94,85-sw-5,130,12,a.skin);l(85+sw,94,85+sw+5,130,12,a.skin);l(74,143,72,200,15,'#293b50');l(96,143,98,200,15,'#293b50');e(72,204,12,6,'#edf5fa');e(98,204,12,6,'#edf5fa');e(116,133,17,17,settings.color);e(78,54,2,2,'#342b28');e(92,54,2,2,'#342b28');}
 };
 for(let id of ['avatarBody','avatarSkin','avatarStyle','avatarHair','avatarShirt'])$(id).onchange=refresh;
 if($('profilePick'))$('profilePick').onchange=()=>playerCreator($('profilePick').value||'');
 $('avatarBack').onclick=openMenu;
 $('avatarSave').onclick=()=>{let name=$('avatarName').value.trim().slice(0,16),msg=$('avatarMessage');if(!name){msg.hidden=false;msg.textContent='Enter a player name.';return;}let updated={...profiles,[name]:read()};if(!store.set('profiles',updated)){msg.hidden=false;msg.textContent='Could not save this player on this device.';return;}profiles=updated;store.set('name',name);if(state){for(const p of state.players)if(!p.cpu&&p.name===name)p.avatar=avatarFor(name);if(phase==='aim'){visualAvatar=avatarClean(current()?.avatar);save();}}openMenu();};
 refresh();
}

function bindModeButtons(){document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>b.dataset.kind==='daily'?dailySetup():gameSetup(b.dataset.kind));}
function openMenu(){
 let resumable=!!store.get('save',null),active=state&&!state.finished;
 modal('<h1 class="menu-logo">Pinfall</h1><div class="main-menu-buttons">'+(active?'<button class="primary" id="continue">Continue game</button>':resumable?'<button class="primary" id="resume">Resume game</button>':'')+'<button id="playMenu" '+(!active&&!resumable?'class="primary"':'')+'>Play</button><button data-kind="daily">Daily Challenge</button><button data-kind="practice">Practice</button><button id="otherMenu">Other Game Modes</button><button id="createPlayer">Create Player</button></div><div class="menu-tools"><button id="statsOpen" title="Statistics" aria-label="Statistics">🏆</button><button id="menuSettings" title="Settings" aria-label="Settings">⚙</button><button id="menuHelp" title="How to play" aria-label="How to play">?</button></div>','menu',!!active);
 bindModeButtons();$('playMenu').onclick=()=>modeMenu('play');$('otherMenu').onclick=()=>modeMenu('other');$('createPlayer').onclick=()=>playerCreator();$('statsOpen').onclick=()=>statsModal();$('menuSettings').onclick=()=>settingsModal(true);$('menuHelp').onclick=()=>helpModal(true);if($('resume'))$('resume').onclick=resume;if($('continue'))$('continue').onclick=()=>closeModal(true);
}
function modeMenu(group){
 const modes=group==='play'?[['classic','Solo'],['local','Local multiplayer'],['cpu','Against CPU']]:[['tournament','Tournament'],['spare','Spare challenge'],['streak','Strike streak'],['endless','Endless'],['trick','Trick shots'],['custom','Custom game']];
 modal('<h2>'+(group==='play'?'Play':'Other Game Modes')+'</h2><div class="main-menu-buttons">'+modes.map(([k,v])=>'<button data-kind="'+k+'">'+v+'</button>').join('')+'</div><button id="modeBack" class="wide">Back</button>','mode-menu');bindModeButtons();$('modeBack').onclick=openMenu;
}
function confirmNew(fn){if(state&&!state.finished){modal('<h2>Start a new game?</h2><p>Your current game will be replaced. A ranked daily attempt cannot be restarted.</p><div class="form-actions"><button id="cancelNew">Cancel</button><button id="acceptNew" class="primary">Start new game</button></div>','confirm');$('cancelNew').onclick=openMenu;$('acceptNew').onclick=fn;}else fn();}
function gameSetup(kind){
 let name=store.get('name','Player');modal('<h2>'+kindLabel(kind)+'</h2><div class="form-grid"><label class="field">Pin format<select id="format"><option value="ten">10-pin</option><option value="five">5-pin</option></select></label><label class="field">Player name<input id="playerName" list="profileNames" maxlength="16" value="'+esc(name)+'"></label><label class="field">Ball weight<select id="weight"></select></label>'+(['local','cpu','tournament','custom'].includes(kind)?'<label class="field">'+(kind==='local'?'Players':'Opponents')+'<select id="count">'+(kind==='local'?'<option value="2">2</option><option value="3">3</option><option value="4">4</option>':(kind==='custom'?'<option value="0">0</option>':'')+'<option value="1">1</option><option value="2">2</option><option value="3">3</option>')+'</select></label>':'')+(['cpu','tournament','custom'].includes(kind)?'<label class="field">CPU difficulty<select id="difficulty"><option>easy</option><option selected>medium</option><option>hard</option><option>expert</option></select></label>':'')+(kind==='custom'?'<label class="field">Frames<select id="frameCount"><option>3</option><option>5</option><option selected>10</option></select></label>':'')+'</div><div id="extraNames" class="form-grid"></div><datalist id="profileNames">'+Object.keys(profiles).map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist><label class="check"><input type="checkbox" id="bumper"> Bumper mode (no gutters)</label><div class="form-actions"><button id="back">Back</button><button id="start" class="primary">Bowl</button></div>','setup');
 function weights(){let m=$('format').value;let a=m==='five'?[3,3.125,3.25,3.375,3.5]:[6,7,8,9,10,11,12,13,14,15,16];$('weight').innerHTML=a.map(w=>'<option '+(w===(m==='five'?3.5:14)?'selected':'')+'>'+w+'</option>').join('');}
 function names(){if(kind!=='local')return;$('extraNames').innerHTML=Array.from({length:+$('count').value-1},(_,i)=>'<label class="field">Player '+(i+2)+'<input id="p'+(i+2)+'" value="Player '+(i+2)+'" list="profileNames" maxlength="16"></label>').join('');}
 $('format').onchange=weights;weights();if($('count'))$('count').onchange=names;names();$('back').onclick=()=>kind==='practice'?openMenu():modeMenu(['classic','local','cpu'].includes(kind)?'play':'other');$('start').onclick=()=>{let n=$('playerName').value.trim()||'Player',players=[player(n)],count=Number($('count')?.value||0);if(kind==='local')for(let i=2;i<=count;i++)players.push(player($('p'+i).value.trim()||'Player '+i));else if(['cpu','tournament','custom'].includes(kind))for(let i=1;i<=count;i++)players.push(player('CPU '+i,true));let opts={kind,mode:$('format').value,players,weight:+$('weight').value,bumper:$('bumper').checked,difficulty:$('difficulty')?.value,framesCount:+($('frameCount')?.value||10)};store.set('name',n);confirmNew(()=>begin(opts));};
}
function dailySetup(){
 modal('<h2>Daily challenge</h2><p>One ranked attempt per format every UTC day. Fixed ball weight; no bumpers or aim guide.</p><div class="form-grid"><label class="field">Format<select id="dailyFormat"><option value="ten">10-pin</option><option value="five">5-pin</option></select></label><label class="field">Nickname<input id="dailyName" maxlength="16" value="'+esc(store.get('dailyName',store.get('name','')))+'" placeholder="3–16 characters"></label></div><p id="dailyMessage"></p><div class="form-actions"><button id="dailyBack">Back</button><button class="primary" id="dailyStart">Start ranked game</button></div>','daily');
 $('dailyBack').onclick=openMenu;$('dailyStart').onclick=()=>{let mode=$('dailyFormat').value,name=$('dailyName').value.trim();if(!validPinfallName(name)){$('dailyMessage').textContent='Use an appropriate nickname: 3–16 letters, digits or underscores.';return;}if(store.get('pending-'+mode,null)){$('dailyMessage').textContent='A score is waiting to upload. Open Daily scores and retry it first.';return;}let launchDaily=async()=>{modal('<h2>Connecting…</h2><p id="connectMsg">Reserving today’s ranked attempt.</p>','connecting',false);let day=O.day(),old=store.get('reservation-'+mode,null),runId=old?.day===day&&old.name===name?old.runId:O.id();store.set('reservation-'+mode,{day,name,runId});try{let uid=await O.reserve(mode,name,runId,day);store.set('reservation-'+mode,null);store.set('dailyName',name);let bowler=player(name);if(!Object.hasOwn(profiles,name)&&Object.hasOwn(profiles,store.get('name','Player')))bowler.avatar=avatarFor(store.get('name','Player'));begin({mode,kind:'daily',players:[bowler],weight:mode==='five'?3.5:14,bumper:false,daily:{day,runId,uid},framesCount:10});}catch(e){modal('<h2>Daily unavailable</h2><p>'+esc(O.message(e))+'</p><button class="wide" id="dailyRetry">Back</button>','dailyerror');$('dailyRetry').onclick=dailySetup;}};
 confirmNew(launchDaily);};
}
async function uploadPending(mode,el){let q=store.get('pending-'+mode,null);if(!q){if(el)el.textContent='No score waiting.';return;}if(el)el.textContent='Uploading score…';try{await O.submit(q);store.set('pending-'+mode,null);if(el)el.textContent='Score submitted!';return true;}catch(e){if(el)el.textContent=O.message(e)+' Your finished score remains saved on this device.';return false;}}
function resultModal(rows){let challenge=['practice','spare','trick','streak'].includes(state.kind),tournament=state.kind==='tournament',daily=!!state.daily;let leader=rows[0],headline=challenge?state.cleared:state.kind==='endless'?state.endlessTotal:leader.series;
 modal('<h2>'+(state.kind==='streak'?'Strike streak ended':challenge?'Challenge complete':tournament?'Tournament complete':'Game complete')+'</h2><div class="result-score">'+headline+'</div><p>'+(challenge?(state.kind==='streak'?'Consecutive strikes':'Layouts cleared out of '+state.attempts):esc(leader.p.name)+(rows.length>1?' wins!':' · '+modeLabel(state.mode)+' score'))+'</p>'+(!challenge&&rows.length>1?'<table class="board-table">'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(r.p.name)+'</td><td>'+r.series+'</td></tr>').join('')+'</table>':'')+(daily?'<p id="uploadStatus">Ready to upload.</p><button id="uploadScore" class="wide primary">Submit daily score</button><button id="dailyResults" class="wide">View daily leaderboard</button>':'')+(state.kind==='streak'?'<button id="retryStreak" class="wide primary">Retry</button>':'')+'<div class="form-actions"><button id="resultMenu">Main menu</button><button id="resultStats">Statistics</button></div>','result',false);
 $('resultMenu').onclick=openMenu;$('resultStats').onclick=()=>statsModal();if(state.kind==='streak')$('retryStreak').onclick=()=>{const old=state;begin({kind:'streak',mode:old.mode,weight:old.weight,bumper:old.bumper,difficulty:old.difficulty,framesCount:old.framesCount,players:[player(old.players[0].name)]});};if(daily){$('uploadScore').onclick=async()=>{let b=$('uploadScore');b.disabled=true;if(!await uploadPending(state.mode,$('uploadStatus')))b.disabled=false;else b.textContent='Submitted';};$('dailyResults').onclick=()=>boardModal(state.mode);}
}
function boardModal(mode='ten'){
 modal('<h2>Daily leaderboard</h2><div class="seg"><button id="boardTen" class="'+(mode==='ten'?'selected':'')+'">10-pin</button><button id="boardFive" class="'+(mode==='five'?'selected':'')+'">5-pin</button></div><p>'+new Date().toISOString().slice(0,10)+' · UTC · Top 10</p><div id="boardContent">Loading…</div><p id="boardStatus"></p>'+(store.get('pending-'+mode,null)?'<button id="retryScore" class="wide primary">Upload saved daily score</button>':'')+'<button id="boardBack" class="wide">Back to menu</button>','board');
 let token=++onlineToken;$('boardTen').onclick=()=>boardModal('ten');$('boardFive').onclick=()=>boardModal('five');$('boardBack').onclick=openMenu;if($('retryScore'))$('retryScore').onclick=async()=>{let b=$('retryScore');b.disabled=true;if(await uploadPending(mode,$('boardStatus')))boardModal(mode);else b.disabled=false;};
 O.board(mode).then(rows=>{if(token!==onlineToken||modalKind!=='board')return;$('boardContent').innerHTML=rows.length?'<table class="board-table"><thead><tr><th>Rank</th><th>Player</th><th>Score</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(r.name)+'</td><td>'+r.score+'</td></tr>').join('')+'</tbody></table>':'<p>No scores yet. Be the first!</p>';}).catch(e=>{if(token===onlineToken&&modalKind==='board')$('boardContent').textContent=O.message(e);});
}
function statsModal(key=null){let entries=Object.entries(stats);if(!key&&entries.length)key=entries[0][0];let a=stats[key];let rate=(x,y)=>y?Math.round(x/y*100)+'%':'—';modal('<h2>Career statistics</h2>'+(entries.length?'<label class="field">Player / format<select id="statSelect">'+entries.map(([k,v])=>'<option value="'+esc(k)+'" '+(k===key?'selected':'')+'>'+esc(v.name)+' · '+modeLabel(v.mode)+(v.bumper?' · Bumpers':'')+'</option>').join('')+'</select></label><div class="statgrid">'+[['Games',a.games],['High game',a.best],['Average',a.games?(a.total/a.games).toFixed(1):'—'],['High 3-game series',a.series||'—'],['Perfect games',a.perfect],['Strike rate',rate(a.strikes,a.firsts)],['Spare rate',rate(a.spares,a.secondChances)],['Strike streak',a.bestStreak],['Average speed',a.throws?(a.speedSum/a.throws).toFixed(1)+' km/h':'—'],['Split conversion',rate(a.splitSpares,a.splitChances)]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>':'<p>Finish a standard game to begin tracking your stats.</p>')+'<button id="statsBack" class="wide">Back to menu</button>','stats');if($('statSelect'))$('statSelect').onchange=e=>statsModal(e.target.value);$('statsBack').onclick=openMenu;}
function settingsModal(returnMenu=false){modal('<h2>Settings</h2><div class="form-grid"><label class="field">Bowling alley<select id="theme">'+Object.keys(palettes).map(x=>'<option value="'+x+'" '+(settings.theme===x?'selected':'')+'>'+x[0].toUpperCase()+x.slice(1)+'</option>').join('')+'</select></label><label class="field">Ball colour<input id="ballColor" type="color" value="'+settings.color+'"></label><label class="field">Flick sensitivity <span id="senseVal">'+settings.sensitivity+'%</span><input id="sense" type="range" min="55" max="170" value="'+settings.sensitivity+'"></label><label class="field">Effects volume<input id="sfxVol" type="range" min="0" max="100" value="'+settings.sfxVol+'"></label><label class="field">Music volume<input id="musicVol" type="range" min="0" max="100" value="'+settings.musicVol+'"></label><label class="field">Ball speed<select id="speedSetting"><option value="off" '+(settings.speedUnit==='off'?'selected':'')+'>Off</option><option value="kmh" '+(settings.speedUnit==='kmh'?'selected':'')+'>km/h</option><option value="mph" '+(settings.speedUnit==='mph'?'selected':'')+'>mph</option></select></label></div><label class="check"><input id="rpmOn" type="checkbox" '+(settings.showRpm?'checked':'')+'> Show spin (RPM)</label><label class="check"><input id="celebrateOn" type="checkbox" '+(settings.celebrations?'checked':'')+'> Strike and spare effects</label><label class="check"><input id="sfxOn"  type="checkbox" '+(settings.sound?'checked':'')+'> Sound effects</label><label class="check"><input id="musicOn" type="checkbox" '+(settings.music?'checked':'')+'> Background music</label><label class="check"><input id="guideOn" type="checkbox" '+(settings.guide?'checked':'')+'> Aim guide (unranked)</label><label class="check"><input id="followOn" type="checkbox" '+(settings.follow?'checked':'')+'> Camera follows ball</label><button id="settingsDone" class="wide primary">Done</button>','settings');
 function apply(){Object.assign(settings,{theme:$('theme').value,color:$('ballColor').value,sensitivity:+$('sense').value,sfxVol:+$('sfxVol').value,musicVol:+$('musicVol').value,sound:$('sfxOn').checked,music:$('musicOn').checked,guide:$('guideOn').checked,follow:$('followOn').checked,speedUnit:$('speedSetting').value,showRpm:$('rpmOn').checked,celebrations:$('celebrateOn').checked});updateReadouts();if(!settings.celebrations){$('celebration').hidden=true;$('notice').className='';}$('senseVal').textContent=settings.sensitivity+'%';store.set('settings',settings);music.volume=settings.musicVol/100;}
 for(let e of $('modalBody').querySelectorAll('input,select')){e.oninput=apply;e.onchange=apply;}$('settingsDone').onclick=()=>{apply();if(returnMenu===true||!state||state.finished)openMenu();else closeModal(true);};}
function helpModal(returnMenu=false){modal('<h2>How to play</h2><p><b>Position:</b> Use A/D or the left/right arrow keys, or drag the bowler sideways with a mouse or finger.</p><p><b>Throw:</b> Click or touch the ball and pull back to swing the arm. Flick forward and release for speed, aim and spin, or simply pull back and let go for a straight delivery. A quick upward flick also works. Curve the forward flick to add hook. Aim just off the headpin rather than straight at its centre.</p><p><b>10-pin:</b> Each pin is one point. Two deliveries per ordinary frame; strike or spare adds the next two or one ball as a bonus. Tenth-frame bonus balls allow a maximum of 300.</p><p><b>5-pin:</b> Pins are worth 2, 3, 5, 3, 2. Up to three deliveries per frame; strikes and spares earn the same bonus structure. A perfect game is 450.</p><p><b>Bumpers:</b> Balls bounce off rails instead of falling into the gutter. Bumper scores have separate local stats. Daily games use fixed conditions.</p><p><b>Replay:</b> After a throw, use Replay to watch it in slow motion. Camera toggles fixed and follow views.</p><button class="wide" id="helpBack">Back</button>','help');$('helpBack').onclick=()=>{if(returnMenu===true||!state||state.finished)openMenu();else closeModal(true);};}
function practicePins(){if(!state||state.kind!=='practice'||phase!=='aim')return;let chosen=new Set(pins.map(p=>p.id)),m=state.mode,groups=m==='five'?[[0,4],[1,3],[2]]:[[6,7,8,9],[3,4,5],[1,2],[0]];modal('<h2>Choose standing pins</h2><div class="pinpick">'+groups.map(g=>'<div>'+g.map(i=>'<button class="on" data-pin="'+i+'">'+(m==='five'?rack(m)[i].val:i+1)+'</button>').join('')+'</div>').join('')+'</div><div class="form-actions"><button id="allPins">All</button><button id="nonePins">None</button><button id="applyPins" class="primary">Set pins</button></div>','pins');function sync(){document.querySelectorAll('[data-pin]').forEach(b=>b.classList.toggle('on',chosen.has(+b.dataset.pin)));$('applyPins').disabled=!chosen.size;}document.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{let i=+b.dataset.pin;chosen.has(i)?chosen.delete(i):chosen.add(i);sync();});$('allPins').onclick=()=>{chosen=new Set(rack(m).map(p=>p.id));sync();};$('nonePins').onclick=()=>{chosen.clear();sync();};$('applyPins').onclick=()=>{current().frames[0]=[];current().standing=[...chosen];closeModal(true);setupTurn([...chosen]);};sync();}
$('homeBtn').onclick=openMenu;$('scoresBtn').onclick=()=>boardModal(state?.mode||'ten');$('settingsBtn').onclick=settingsModal;$('helpBtn').onclick=helpModal;$('practiceBtn').onclick=practicePins;$('fullBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>notice('Fullscreen unavailable'));};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopRoll();music.pause();}else if(!paused){playMusic();if(phase==='rolling')snd('roll');}});
freshPins();ball={x:0,z:0,r:.20,rot:0,spin:0};drawPinMap();updateReadouts();openMenu();requestAnimationFrame(tick);
})();
