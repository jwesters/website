'use strict';
(()=>{
 const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),mini=$('minimap'),mc=mini.getContext('2d');
 const {T,TAU,clamp,cell,center,dist,angle,ad,rng,int,pick,seedFor,mix,hex,hashString}=NTWorld;
 const WP={
  fists:{name:'FISTS',icon:'✦',kind:'melee',reach:36,rate:.28,mag:0,reserve:0,color:'#cfe4e8'},
  bat:{name:'BAT',icon:'▰',kind:'melee',reach:54,rate:.41,mag:0,reserve:0,color:'#dcb08c'},
  blade:{name:'BLADE',icon:'◆',kind:'melee',reach:45,rate:.26,mag:0,reserve:0,color:'#cfddf5'},
  knife:{name:'KNIFE',icon:'◆',kind:'melee',reach:39,rate:.21,mag:0,reserve:0,color:'#d3a9db'},
  pipe:{name:'PIPE',icon:'▰',kind:'melee',reach:50,rate:.34,mag:0,reserve:0,color:'#a9c8cf'},
  crowbar:{name:'CROWBAR',icon:'⌁',kind:'melee',reach:50,rate:.32,mag:0,reserve:0,color:'#eda2b4'},
  pistol:{name:'PISTOL',icon:'▸',kind:'gun',rate:.30,mag:8,reserve:8,reload:.90,speed:840,spread:.045,range:610,color:'#99def5',kick:3},
  revolver:{name:'REVOLVER',icon:'▸',kind:'gun',rate:.46,mag:6,reserve:6,reload:1.15,speed:860,spread:.035,range:660,color:'#f1be89',kick:4},
  shotgun:{name:'SHOTGUN',icon:'▰',kind:'gun',rate:.72,mag:5,reserve:5,reload:1.25,speed:790,spread:.25,pellets:7,range:446,color:'#ffa773',kick:6},
  smg:{name:'SMG',icon:'▥',kind:'gun',rate:.12,mag:17,reserve:17,reload:1.1,speed:825,spread:.16,range:520,color:'#e8b4dc',kick:2},
  rifle:{name:'RIFLE',icon:'▥',kind:'gun',rate:.22,mag:12,reserve:12,reload:1.25,speed:900,spread:.065,range:720,color:'#a3d6bf',kick:4},
  dog:{name:'GUARD DOG',icon:'◇',kind:'melee',reach:33,rate:.47,mag:0,reserve:0,color:'#b9a48a'},
  boss:{name:'WARDEN',icon:'▥',kind:'gun',rate:.76,mag:999,reserve:999,speed:690,spread:.24,pellets:3,range:610,color:'#f1a0a4',kick:4}
 };
 // Distinct arcade AI for the existing weapon classes, plus milestone bosses.
 const AI={
  pistol:{speed:1,range:180,wind:.37,cool:.73,spread:.15},
  revolver:{speed:.94,range:215,wind:.50,cool:.96,spread:.065},
  shotgun:{speed:1.08,range:118,wind:.44,cool:1.02,spread:.20},
  smg:{speed:1.12,range:160,wind:.25,cool:.24,spread:.25},
  rifle:{speed:.94,range:245,wind:.35,cool:.55,spread:.09,retreat:100},
  bat:{speed:1.14,range:40,wind:.34,cool:.68},
  blade:{speed:1.18,range:36,wind:.28,cool:.61},
  knife:{speed:1.23,range:33,wind:.25,cool:.53,swerve:true},
  pipe:{speed:.88,range:46,wind:.48,cool:.76},
  crowbar:{speed:1.02,range:43,wind:.40,cool:.68},
  dog:{speed:1.0,range:35,wind:.25,cool:.52},
  enforcer:{speed:1.52,range:47,wind:.40,cool:.77},
  sentinel:{speed:.90,range:235,wind:.53,cool:.86,pellets:2},
  hellhound:{speed:1.52,range:39,wind:.23,cool:.48},
  executioner:{speed:1.29,range:185,wind:.36,cool:.61,pellets:3},
  bulwark:{speed:.78,range:240,wind:.65,cool:1.02,pellets:3},
  phantom:{speed:1.45,range:190,wind:.28,cool:.40,pellets:2,swerve:true},
  overseer:{speed:1.03,range:245,wind:.47,cool:.78,pellets:3,retreat:110},
  warden:{speed:1.13,range:255,wind:.50,cool:.78,pellets:3}
 };
 const isDog=e=>e.type==='dog'||e.bossKind==='hellhound';
 const hitRadius=e=>e.type==='boss'?19:e.heavy?16:e.type==='dog'?12:13;
 const bodyRadius=e=>e.type==='boss'?12:e.heavy?11:e.type==='dog'?9:10;
 const fresh=(type,ammo,reserve)=>({type,ammo:ammo??WP[type].mag,reserve:reserve??WP[type].reserve});
 const online=window.NTOnline,cloudEnabled=!!online?.enabled,validNick=s=>window.NTNames?NTNames.valid(s):/^[A-Za-z0-9_]{3,16}$/.test(s);
 const KEYS={nickname:'neonTower-nickname-v23',pref:'neonTower-settings-v2',rec:'neonTower-records-v2',save:'neonTower-checkpoint-v2',daily:'neonTower-daily-v21'};
 function read(k,f){try{let v=JSON.parse(localStorage.getItem(k)||'null');return v??f}catch{return f}}
 let storageOK=true;function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{storageOK=false;return false}}
 function remove(k){try{localStorage.removeItem(k)}catch{storageOK=false}}
 let pref={blood:true,music:true,sfx:true,volume:.65,shake:true,zoom:1,controls:'auto',stickSize:100,stickEdge:14,stickLift:12,stickOpacity:.72,aimAssist:true,...read(KEYS.pref,read('neonTower-settings-v1',{}))};
 let records={score:0,floor:1,unlocked:false,bestRun:null,history:[],lastSeed:null,...read(KEYS.rec,{})},checkpoint=read(KEYS.save,null),daily=read(KEYS.daily,{});
 if(!Array.isArray(records.history))records.history=[];
 let lastNickname=read(KEYS.nickname,''),dailyInput='',dailyBusy=false,dailyFallback=false,dailyCloudUid='',dailyRanked=false,dailyClaims=new Map(),scoreTab='standard',boardPlatform='desktop',dailyPlatform='desktop',boardDate='',boardCache=new Map(),submission=null;
 function rememberName(name){lastNickname=name;write(KEYS.nickname,name)}

 const emptyStats=()=>({kills:0,deaths:0,attempts:1,shots:0,hits:0,bestCombo:0,elapsed:0,highestFloor:1,lowestDescent:null,completedFloors:0});
 const dateUTC=()=>new Date().toISOString().slice(0,10), dailySeed=date=>hashString('NEON-TOWER-21-DAILY:'+date);
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const nice=s=>String(s).charAt(0).toUpperCase()+String(s).slice(1);
 const num=n=>Math.round(n).toLocaleString();
 const fmtTime=t=>{let s=Math.floor(t),m=Math.floor(s/60),h=Math.floor(m/60);return(h?String(h)+':':'')+String(m%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
 const shareCode=(seed,df='normal',plus=false)=>'NT21-'+hex(seed)+'-'+({easy:'E',normal:'N',hard:'H'}[df]||'N')+(plus?'P':'');
 function parseSeed(value){let v=value.trim().toUpperCase();if(!v)return null;let m=v.match(/^NT2(?:1)?-([0-9A-F]{8})-([ENH])(P?)$/);if(m)return{seed:parseInt(m[1],16)>>>0,difficulty:{E:'easy',N:'normal',H:'hard'}[m[2]],plus:!!m[3]};if(/^[0-9A-F]{1,8}$/.test(v))return{seed:parseInt(v,16)>>>0};return false}
 function newSeed(){try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch{return (Date.now()^Math.random()*0xffffffff)>>>0}}
 let setupState={seed:'',seedOpen:false,difficulty:'normal',plus:false},confirmState=null,ambientRoom=-1,mode='menu',returnMode='menu',runType='standard',runSeed=0,runId='',difficulty='normal',plus=false,dailyDate='',nickname='',nickKey='',floor=1,descending=false,stats=emptyStats(),draft,map,player,enemy=[],items=[],bullets=[],thrown=[],particles=[],bodies=[],decals=[],flashes=[],noiseQueue=[],doorsBy,glassBy,objectBy,routeScratch,levelRand,
 score=0,entryScore=0,entryWeapon=fresh('pistol'),floorTime=0,floorKills=0,retries=0,combo=0,comboTime=0,announcement='',announceTime=0,shake=0,footTime=0,clock=0,last=0,uiTimer=0,cam={x:0,y:0},zoom=1.2,pointer={x:0,y:0,active:false},held=false,keys=new Set(),bossAlive=false,bossEntity=null,bossRequired=false,bossKey=null,alarm=false,alarmTimer=0,reinforced=false,resultData=null,minimapBase=null,miniDirty=true,shotID=0,totalFrameTime=0,runEnded=false,seedCopiedTimer=0;
 const isMobile=p=>p==='mobile',normalizePlatform=p=>isMobile(p)?'mobile':'desktop';
 function preferredPlatform(){if(pref.controls==='touch')return 'mobile';if(pref.controls==='keyboard')return 'desktop';return window.matchMedia?.('(pointer: coarse)').matches||((window.navigator?.maxTouchPoints||0)>0&&window.matchMedia?.('(hover: none)').matches)?'mobile':'desktop'}
 function portrait(){return !!(window.matchMedia?.('(orientation: portrait)').matches)}
 let runPlatform='desktop',touchThrowPending=false;
 const touch=window.NTTouch?.create({reload:()=>{if(runPlatform==='mobile')startReload()},throw:()=>{if(runPlatform==='mobile'&&mode==='playing')touchThrowPending=true},interact:()=>{if(runPlatform==='mobile')interact()}});
 function layoutPlatform(){return map?runPlatform:preferredPlatform()}
 function syncTouchMode(){touch?.reset();touchThrowPending=false;pointer.active=false;touch?.setMode(isMobile(layoutPlatform()),mode==='playing',pref);resize(true)}
 function exitLocked(){return bossRequired&&(bossAlive||!bossKey?.collected)}
 function currentSeed(){return seedFor(runSeed,floor)}
 function buildDraft(){draft=NTWorld.generateFloor(currentSeed(),floor,descending,difficulty,plus)}
 function validCheckpoint(c){return c&&c.version===2&&Number.isInteger(c.seed)&&Number.isInteger(c.floor)&&c.floor>=1&&c.floor<=200&&WP[c.weapon?.type]&&['easy','normal','hard'].includes(c.difficulty)&&c.stats&&c.runId}
 function storeCheckpoint(overrideStats=null){
   if(runType!=='standard'||runEnded||!draft)return;let c={version:2,platform:runPlatform,seed:runSeed,runId,floor,descending,difficulty,plus,score:entryScore,weapon:{...entryWeapon},stats:{...(overrideStats||stats)},retries,stamp:Date.now()};checkpoint=c;write(KEYS.save,c)
 }
 function clearCheckpoint(){checkpoint=null;remove(KEYS.save)}
 function runSummary(status='active'){return {seed:shareCode(runSeed,difficulty,plus),id:runId,date:new Date().toISOString(),mode:runType,platform:runPlatform,difficulty,plus,score,kills:stats.kills,attempts:stats.attempts,deaths:stats.deaths,shots:stats.shots,hits:stats.hits,bestCombo:stats.bestCombo,seconds:stats.elapsed+floorTime,highest:stats.highestFloor,lowest:stats.lowestDescent,floors:stats.completedFloors,completed:status==='victory',status,floor,descending,nickname:nickname||''}}
 function saveBest(status='active'){
   let s=runSummary(status),best=records.bestRun;if(score>records.score||(score===records.score&&(best?.id===s.id||status==='victory'))){records.score=score;records.bestRun=s;}
   records.floor=Math.max(records.floor,stats.highestFloor);records.lastSeed=shareCode(runSeed,difficulty,plus);write(KEYS.rec,records)
 }
 function dailyRows(date=dateUTC(),platform=boardContextPlatform()){return Object.values(daily[date]||{}).filter(v=>v&&typeof v==='object'&&v.status!=='active'&&normalizePlatform(v.platform)===platform).sort((a,b)=>(b.score||0)-(a.score||0)||(b.floors||0)-(a.floors||0)||(a.seconds||0)-(b.seconds||0)).slice(0,10)}
 function syncDaily(status='active'){if(runType!=='daily'||!dailyDate||!nickKey)return;daily[dailyDate]??={};daily[dailyDate][nickKey]={...runSummary(status),name:nickname};let dates=Object.keys(daily).sort();for(let d of dates.slice(0,Math.max(0,dates.length-90)))delete daily[d];write(KEYS.daily,daily)}
 function finalize(status){
   if(runEnded)return;runEnded=true;saveBest(status);
   let r=runSummary(status);if(status==='victory')records.unlocked=true;
   records.history=[r,...records.history.filter(a=>a.id!==r.id)].sort((a,b)=>b.score-a.score||b.floors-a.floors||a.seconds-b.seconds).slice(0,10);write(KEYS.rec,records);
   if(runType==='daily')syncDaily(status);else clearCheckpoint();
 }
 function startRun(config={}){
   NTaudio.setup();runPlatform=normalizePlatform(config.platform??preferredPlatform());runType=config.type||'standard';runSeed=(config.seed??newSeed())>>>0;difficulty=config.difficulty||'normal';plus=!!config.plus;dailyDate=config.date||'';nickname=config.nickname||'';nickKey=config.nickKey||'';dailyRanked=!!config.ranked;dailyCloudUid=config.uid||'';submission=null;
   floor=1;descending=false;stats=emptyStats();runId=config.id||hex(runSeed)+'-'+Date.now().toString(36)+'-'+hex(newSeed()).slice(0,4);score=0;entryScore=0;entryWeapon=fresh('pistol');retries=0;runEnded=false;buildDraft();
   records.lastSeed=shareCode(runSeed,difficulty,plus);write(KEYS.rec,records);
   if(runType==='daily'){daily[dailyDate]??={};syncDaily('active')}resetFloor(false);if(runType==='standard')storeCheckpoint();
 }
 function resumeRun(){if(!validCheckpoint(checkpoint))return;let c=checkpoint;let savedPlatform=normalizePlatform(c.platform);if(savedPlatform!==preferredPlatform()){askConfirm('Different controls','This checkpoint uses '+(savedPlatform==='mobile'?'touch':'keyboard and mouse')+' controls. Continue with those controls? You will need '+(savedPlatform==='mobile'?'a touchscreen.':'a keyboard and mouse.'),'Continue',()=>{resumeRunWithPlatform(savedPlatform)});return}resumeRunWithPlatform(savedPlatform)}
 function resumeRunWithPlatform(savedPlatform){if(!validCheckpoint(checkpoint))return;let c=checkpoint;runPlatform=normalizePlatform(savedPlatform);runType='standard';dailyDate='';nickname='';nickKey='';dailyRanked=false;dailyCloudUid='';submission=null;runSeed=c.seed>>>0;runId=c.runId;floor=c.floor;descending=!!c.descending;difficulty=c.difficulty;plus=!!c.plus;stats={...emptyStats(),...c.stats};entryScore=c.score;entryWeapon={...c.weapon};retries=c.retries||0;runEnded=false;buildDraft();resetFloor(false);NTaudio.setup();storeCheckpoint()}
 function makeEnemy(e){
   let boss=e.type==='boss',profile=boss?NTWorld.BOSSES[floor]:null,heavy=e.heavy??NTWorld.isHeavy(e.type,e.seed,floor),maxHp=profile?.hp||(heavy?2:1);
   return {...e,heavy,maxHp,hp:maxHp,hpUnits:heavy?6:0,bossKind:profile?.kind,bossName:profile?.name,bossColor:profile?.color,attackStyle:profile?.style,shield:false,combatClock:0,reinforceAt:7,reinforceWaves:0,alive:true,fistHits:0,state:'patrol',target:null,route:[],repath:0,delay:e.patrolDelay||0,attack:0,cool:0,seen:0,checkBody:0,rng:rng(e.seed),stun:0,walk:0,anim:0,lastShot:0,tickAcc:0,tickPhase:(e.id%7)*.014,remaining:boss?999:WP[e.type].mag+Math.floor(WP[e.type].reserve*.5),lastBody:-1,bark:0,searchTime:0};
 }
 function resetFloor(retry=true){
   if(!draft||runEnded)return;if(retry){if(runType==='daily')return;stats.attempts++;stats.elapsed+=floorTime;retries++}
   levelRand=rng(mix(draft.seed,descending?0xfde:0x3a9f));
   map={...draft,decoration:draft.bossFloor&&draft.bossRoomId!==draft.arenaId?[...draft.decoration,{x:draft.rooms[draft.bossRoomId].cx,y:draft.rooms[draft.bossRoomId].cy,type:'bossMark'}]:draft.decoration,tiles:draft.tiles.map(a=>a.slice()),doors:draft.doors.map(d=>({...d})),windows:draft.windows.map(g=>({...g})),objects:draft.objects.map(o=>({...o})),cameras:draft.cameras.map(a=>({...a,alert:false,cool:0,baseDir:a.dir}))};
   doorsBy=new Map(map.doors.map(d=>[d.y*map.w+d.x,d]));glassBy=new Map(map.windows.map(g=>[g.y*map.w+g.x,g]));objectBy=new Map();for(let o of map.objects)for(let c of o.cells)objectBy.set(c.y*map.w+c.x,o);
   routeScratch={stamp:new Int32Array(map.w*map.h),cost:new Float32Array(map.w*map.h),parent:new Int32Array(map.w*map.h),search:0};
   enemy=draft.enemies.map(makeEnemy);bossEntity=enemy.find(e=>e.type==='boss')||null;bossAlive=!!bossEntity;bossRequired=bossAlive;bossKey=null;
   items=draft.pickups.map(i=>({...i,...fresh(i.type)}));player={...map.entry,dir:0,alive:true,wp:{...entryWeapon},cool:0,reload:0,walk:0,anim:0};
   bullets=[];thrown=[];particles=[];bodies=[];decals=[];flashes=[];noiseQueue=[];score=entryScore;floorKills=0;combo=0;comboTime=0;floorTime=0;shake=0;footTime=0;alarm=false;alarmTimer=0;reinforced=false;shotID=0;miniDirty=true;
   announcement=retry?'FLOOR RESTARTED':bossAlive?bossEntity.bossName:`${descending?'DESCENT':'FLOOR'} ${String(floor).padStart(2,'0')}`;announceTime=1.7;held=false;keys.clear();stats.highestFloor=Math.max(stats.highestFloor,floor);if(descending)stats.lowestDescent=stats.lowestDescent===null?floor:Math.min(stats.lowestDescent,floor);ambientRoom=-1;NTaudio.theme(descending?'DESCENT':'FLOOR:'+floor);
   centerCamera();setMode('playing');updateUI(true);if(runType==='standard')storeCheckpoint();else syncDaily('active');
 }
 function setMode(v){if(v==='playing'&&isMobile(runPlatform)&&portrait())v='paused';mode=v;held=false;keys.clear();syncTouchMode();NTaudio.run(v==='playing'?'game':!map?'menu':false);$('overlay').classList.toggle('hidden',v==='playing');$('pauseBtn').disabled=['menu','setup','daily','scores','ended','cleared','confirm'].includes(v);$('retryBtn').disabled=runType==='daily'||!draft||!['playing','dead','paused'].includes(v);$('pauseBtn').innerHTML=v==='paused'?'▶ <span>Resume</span>':'Ⅱ <span>Pause</span>';if(v!=='playing')renderOverlay();if(v==='scores'&&scoreTab!=='local')loadBoard(scoreTab,scoreTab==='daily'?boardDate:'');else if(v==='daily')loadBoard('daily',dateUTC());else if(v==='ended'&&runType==='daily')loadBoard('daily',dailyDate)}
 function summaryGrid(s){return `<div class="summary"><div><b>${num(s.score)}</b>Score</div><div><b>${num(s.kills)}</b>Enemies eliminated</div><div><b>${num(s.attempts)}</b>Attempts</div><div><b>${num(s.deaths)}</b>Deaths</div><div><b>${fmtTime(s.seconds)}</b>Time</div><div><b>${s.bestCombo}×</b>Best combo</div><div><b>${s.highest}</b>Highest floor</div><div><b>${s.lowest??'—'}</b>Lowest descent</div><div><b>${s.shots?Math.round(s.hits/s.shots*100):'—'}${s.shots?'%':''}</b>Shot accuracy</div></div>`}
 function dailyTable(date=dateUTC(),platform=boardContextPlatform()){
  let rows=dailyRows(date,platform);if(!rows.length)return '<p class="fine">No local results for this date.</p>';
  return `<table class="records"><thead><tr><th>Player</th><th>Score</th><th>Kills</th><th>Floor</th><th>Attempts</th></tr></thead><tbody>${rows.map(r=>`<tr title="${esc(r.status==='active'?'Attempt started':nice(r.status))}"><td>${esc(r.name||r.nickname||'Player')}</td><td>${num(r.score||0)}</td><td>${r.kills||0}</td><td>${r.completed?'✓':(r.descending?'↓':'↑')+(r.floor||1)}</td><td>${r.attempts||1}</td></tr>`).join('')}</tbody></table>`
 }
 function historyTable(){if(!records.history.length)return '<p class="fine">Finish or end a run to record your result.</p>';return `<table class="records"><thead><tr><th>Score</th><th>Kills</th><th>Attempts</th><th>Floor</th><th>Controls</th><th>Result</th></tr></thead><tbody>${records.history.map(r=>`<tr><td>${num(r.score)}</td><td>${r.kills}</td><td>${r.attempts}</td><td>${r.highest}</td><td>${normalizePlatform(r.platform)==='mobile'?'Touch':'Desktop'}</td><td>${r.completed?'Escaped':r.mode==='daily'?'Daily':'Ended'}</td></tr>`).join('')}</tbody></table>`}
 function boardContextPlatform(){return mode==='daily'?dailyPlatform:mode==='ended'?runPlatform:boardPlatform}
 function boardKey(kind,date,platform=boardContextPlatform()){return platform+':'+(kind==='daily'?'daily:'+date:'standard')}
 function rowDate(r){try{let d=r.achievedAt?.toDate?.()??(r.date?new Date(r.date):null);return d?d.toISOString().slice(0,10):'—'}catch{return '—'}}
 function cloudTable(kind,date,platform=boardContextPlatform()){
   let b=boardCache.get(boardKey(kind,date,platform));if(!cloudEnabled)return '<p class="fine">Online leaderboard is unavailable.</p>';
   if(!b||b.loading)return '<p class="fine leaderboardLoading">Loading leaderboard…</p>';
   if(b.error)return '<p class="fine leaderboardError">'+esc(b.error)+'</p>'+(kind==='daily'?'<strong class="localLabel">LOCAL RESULTS</strong>'+dailyTable(date,platform):'');
   let rows=b.rows||[];if(!rows.length)return '<p class="fine">No scores yet.</p>';
   return `<table class="records globalRecords"><thead><tr><th>#</th><th>Player</th><th>Score</th><th>Kills</th><th>Tries</th><th>Floor</th>${kind==='standard'?'<th>Difficulty</th><th>Date</th>':''}</tr></thead><tbody>${rows.map((r,i)=>`<tr title="${esc(r.result==='victory'?'Escaped':nice(r.result))}"><td>${i+1}</td><td>${esc(r.name)}</td><td>${num(r.score||0)}</td><td>${r.kills||0}</td><td>${r.attempts||1}</td><td>${r.result==='victory'?'✓':(r.descending?'↓':'↑')+(r.floor||1)}</td>${kind==='standard'?'<td>'+esc(nice(r.difficulty)+(r.plus?' +':''))+'</td><td>'+esc(rowDate(r))+'</td>':''}</tr>`).join('')}</tbody></table>`;
 }
 function activeBoard(){if(mode==='scores'&&scoreTab!=='local')return {kind:scoreTab,date:scoreTab==='daily'?boardDate:'',platform:boardPlatform};if(mode==='daily')return {kind:'daily',date:dateUTC(),platform:dailyPlatform};if(mode==='ended'&&runType==='daily')return {kind:'daily',date:dailyDate,platform:runPlatform};return null}
 function repaintBoard(kind,date,platform=boardContextPlatform()){let a=activeBoard(),el=$('onlineBoard');if(a&&el&&boardKey(a.kind,a.date,a.platform)===boardKey(kind,date,platform))el.innerHTML=cloudTable(kind,date,platform)}
 async function loadBoard(kind,date,force=false,platform=boardContextPlatform()){
   if(!cloudEnabled||kind==='local')return;let key=boardKey(kind,date,platform),old=boardCache.get(key);
   if(old?.loading)return;if(!force&&old?.rows&&Date.now()-old.time<20000){repaintBoard(kind,date,platform);return}
   let b={loading:true};boardCache.set(key,b);repaintBoard(kind,date,platform);
   try{b={rows:await online.fetchBoard(kind,date,platform),time:Date.now()}}catch(e){b={error:online.describe(e)}}
   boardCache.set(key,b);repaintBoard(kind,date,platform);
 }
 function onlinePanel(kind,date){return `<div class="leaderboardHeading"><strong>${(boardContextPlatform()==='mobile'?'MOBILE':'DESKTOP')+' · '+(kind==='daily'?'DAILY':'WORLDWIDE')+' TOP 10'}</strong><button class="miniButton" data-action="refreshBoard">↻ Refresh</button></div><div id="onlineBoard">${cloudTable(kind,date)}</div>`}
 function syncPanel(){return cloudEnabled&&online.pending()?'<button class="sub" data-action="syncScores">↻ Sync pending scores ('+online.pending()+')</button><p id="syncInfo" class="fine"></p>':''}
 function resultSubmitPanel(result){
   if(!cloudEnabled)return '';
   if(runType==='daily'&&!dailyRanked)return '<p class="fine">Local-only daily result.</p>';
   let state=submission?.id===result.id?submission:null;
   if(state?.status==='saved')return `<p class="scoreSuccess">✓ Score submitted to the ${normalizePlatform(result.platform)==='mobile'?'mobile':'desktop'} leaderboard.</p>`;
   if(state?.status==='saving')return '<p class="fine leaderboardLoading">Submitting score…</p>';
   if(state?.status==='pending')return `<p class="fine leaderboardError">${esc(state.message||'Score saved locally; online submission pending.')}</p><button class="sub" data-action="retryScore">Retry online submission</button>`;
   if(runType==='daily')return '<p class="fine">Your result will be submitted automatically.</p>';
   return `<div class="submitScore"><div class="field"><label for="scoreNickname">Submit to ${normalizePlatform(result.platform)==='mobile'?'mobile':'desktop'} leaderboard</label><input id="scoreNickname" maxlength="16" autocomplete="off" placeholder="Nickname (3–16 characters)" value="${esc(lastNickname)}"></div><div id="scoreError" class="error"></div><button class="primary" data-action="submitScore">SUBMIT SCORE</button></div>`;
 }
 async function submitFinal(result,name){
   if(!cloudEnabled||!result||!runEnded||result.id!==runId||!validNick(name)||!['ended','dead','victory'].includes(result.status))return;
   if(submission?.id===result.id&&submission.status==='saving')return;
   const id=result.id,kind=result.mode,date=kind==='daily'?dailyDate:'',uid=kind==='daily'?dailyCloudUid:'';
   if(kind==='daily'&&!dailyRanked)return;
   rememberName(name);submission={id,status:'saving'};
   if(mode==='ended')renderOverlay();
   let status='saved',message='';
   try{let response=await online.saveResult({...result},name,kind,date,uid);if(!response.saved){status='pending';message='Score saved locally; online submission pending.'}}catch(e){status='pending';message=online.describe(e)}
   if(runId===id){submission={id,status,message};if(mode==='ended')renderOverlay()}
   if(status==='saved'){let platform=normalizePlatform(result.platform);boardCache.delete(boardKey(kind,date,platform));let a=activeBoard();if(a&&boardKey(a.kind,a.date,a.platform)===boardKey(kind,date,platform))loadBoard(kind,date,true,platform)}
 }
 async function syncScores(){let el=$('syncInfo');if(el)el.textContent='Syncing saved results…';try{await online.flush();if(el)el.textContent='Scores synced.';boardCache.clear();if(mode==='scores'){renderOverlay();if(scoreTab!=='local')loadBoard(scoreTab,scoreTab==='daily'?boardDate:'',true)}}catch(e){if(el)el.textContent=online.describe(e)}}
 function renderOverlay(){
   const dlg=$('dialog');dlg.classList.toggle('wide',['daily','scores','ended','help'].includes(mode));let html='';
   if(mode==='menu'){html=`<h1>NEON <span>TOWER</span></h1><p>Reach the Warden on floor 200. Fight your way back down.</p>
   <button class="primary menuChoice newRun" data-action="setup"><span class="menuIcon">▶</span>NEW RUN</button>${validCheckpoint(checkpoint)?`<button class="sub menuChoice continueRun" data-action="continue"><span class="menuIcon">↻</span>Continue · ${checkpoint.descending?'↓':'↑'} Floor ${checkpoint.floor}${checkpoint.platform==='mobile'?' · Touch':''}</button>`:''}<button class="sub menuChoice dailyRun" data-action="daily"><span class="menuIcon">◈</span>Daily Challenge</button><button class="sub menuChoice scoresRun" data-action="scores"><span class="menuIcon">★</span>High Scores</button><div class="buttonRow"><button class="menuChoice helpRun" data-action="help"><span class="menuIcon">?</span>Help</button><button class="menuChoice settingsRun" data-action="settings"><span class="menuIcon">⚙</span>Settings</button></div>`;}
   else if(mode==='setup'){html=`<h2>NEW RUN</h2><div class="field"><label for="difficultySelect">Difficulty</label><select id="difficultySelect"><option value="easy" ${setupState.difficulty==='easy'?'selected':''}>Easy</option><option value="normal" ${setupState.difficulty==='normal'?'selected':''}>Normal</option><option value="hard" ${setupState.difficulty==='hard'?'selected':''}>Hard</option></select></div>${records.unlocked?`<label>New Game+ <input type="checkbox" id="plusInput" ${setupState.plus?'checked':''}></label>`:''}<button class="primary" data-action="start">START RUN</button><button id="enterSeedBtn" class="sub menuChoice seedRun" data-action="toggleSeed"><span class="menuIcon">⌗</span>${setupState.seedOpen?'Hide Seed':setupState.seed?'Edit Seed':'Enter Seed'}</button>
   <div id="seedPanel" ${setupState.seedOpen?'':'hidden'}><div class="field"><label for="seedInput">Building seed</label><input id="seedInput" placeholder="NT21-XXXXXXXX-N or hex seed" autocomplete="off" maxlength="20" value="${esc(setupState.seed)}"></div>${records.lastSeed?`<button class="sub" data-action="lastSeed">Use previous seed</button>`:''}<button class="sub clearSeed" data-action="clearSeed">Use random building</button></div>${!setupState.seedOpen&&setupState.seed?`<p class="fine">Seed: ${esc(setupState.seed)}</p>`:''}
   <div class="error" id="setupError"></div><button class="sub" data-action="menu">Back</button>`}
   else if(mode==='confirm'){html=`<div class="confirmIcon">!</div><h2>${esc(confirmState?.title||'Confirm')}</h2><p>${esc(confirmState?.message||'')}</p><div class="buttonRow"><button class="sub" data-action="confirmNo">Cancel</button><button class="dangerBtn" data-action="confirmYes">${esc(confirmState?.label||'Confirm')}</button></div>`}
   else if(mode==='daily'){let d=dateUTC();html=`<h2>DAILY CHALLENGE</h2><p class="dailyDate">${d} · UTC</p><span class="seedText">${shareCode(dailySeed(d))}</span><p class="fine">One ranked attempt per control mode per UTC day. One life; no restarts. ${dailyPlatform==='mobile'?'Mobile':'Desktop'} challenge.</p><div class="field"><label for="nickInput">Nickname</label><input id="nickInput" maxlength="16" placeholder="3–16 letters, numbers, underscores" autocomplete="off" value="${esc(dailyInput||lastNickname)}" ${dailyBusy?'disabled':''}></div><div class="error" id="dailyError"></div><button class="primary" id="startDailyBtn" data-action="startDaily" ${dailyBusy?'disabled':''}>${dailyBusy?'CONNECTING…':'START DAILY RUN'}</button><button class="sub" id="localDailyBtn" data-action="startLocalDaily" ${dailyFallback?'':'hidden'}>Play locally instead</button>${cloudEnabled?onlinePanel('daily',d):dailyTable(d)}<button class="sub" id="dailyBackBtn" data-action="menu" ${dailyBusy?'disabled':''}>Back</button>`}
   else if(mode==='scores'){let date=boardDate||dateUTC();html=`<h2>HIGH SCORES</h2><div class="scoreTabs"><button data-action="standardScores" class="${scoreTab==='standard'?'active':''}">Standard</button><button data-action="dailyScores" class="${scoreTab==='daily'?'active':''}">Daily</button><button data-action="localScores" class="${scoreTab==='local'?'active':''}">Local</button></div>${scoreTab==='local'?'':`<div class="platformTabs"><button data-action="desktopBoard" class="${boardPlatform==='desktop'?'active':''}">Desktop</button><button data-action="mobileBoard" class="${boardPlatform==='mobile'?'active':''}">Mobile</button></div>`}${scoreTab==='local'?`<div class="summary"><div><b>${num(records.score)}</b>Best score</div><div><b>${records.floor}</b>Highest floor</div><div><b>${records.bestRun?.kills??'—'}</b>Best run kills</div></div>${historyTable()}`:scoreTab==='daily'?`<div class="field scoreDate"><label for="boardDate">Daily challenge date (UTC)</label><input type="date" id="boardDate" value="${date}" max="${dateUTC()}"></div>${onlinePanel('daily',date)}`:onlinePanel('standard','')}${syncPanel()}<button class="sub" data-action="menu">Back</button>`}
   else if(mode==='dead'){html=`<h2 class="red">DOWN</h2><p>Floor ${floor} · ${floorKills} eliminated · ${fmtTime(floorTime)}</p><button class="primary" data-action="retry">RETRY FLOOR${runPlatform==='mobile'?'':' [R]'}</button><button class="sub" data-action="saveExit">Save &amp; return to menu</button><button class="sub" data-action="end">End run</button><p class="fine">Same layout, encounters and starting gear.</p>`}
   else if(mode==='paused'){html=`<h2>PAUSED</h2><button class="primary" data-action="resume">Resume${runPlatform==='mobile'?'':' [Esc]'}</button>${runType==='standard'?'<button class="sub" data-action="retry">Restart floor</button><button class="sub" data-action="saveExit">Save &amp; return to menu</button>':''}<div class="buttonRow"><button data-action="help">Help</button><button data-action="settings">Settings</button></div><button class="sub" data-action="end">End run</button>`}
   else if(mode==='cleared'){let turn=floor===200&&!descending;html=`<h2 class="${turn?'orange':'mint'}">${turn?'WARDEN DEFEATED':descending?'DESCENT FLOOR CLEAR':'FLOOR CLEAR'}</h2>${turn?'<p>Emergency lockdown. Firearms are disabled for you. Use melee weapons, fists or thrown weapons to reach the ground exit. Thrown firearms stun instead of defeating enemies.</p>':''}<div class="summary"><div><b>${fmtTime(floorTime)}</b>Floor time</div><div><b>${floorKills}/${enemy.length}</b>Eliminated</div><div><b>+${num(resultData?.bonus||0)}</b>Exit bonus</div><div><b>${num(score)}</b>Total score</div><div><b>${stats.kills}</b>Run kills</div><div><b>${stats.attempts}</b>Attempts</div></div><button class="primary" data-action="next">${turn?'BEGIN DESCENT':descending?'DESCEND TO FLOOR '+(floor-1):'ASCEND TO FLOOR '+(floor+1)}</button>${runType==='standard'?'<button class="sub" data-action="saveNext">Save &amp; return to menu</button>':''}<button class="sub" data-action="end">End run</button>`}
   else if(mode==='ended'){let result=resultData||runSummary('ended');html=`<h2 class="${result.completed?'mint':'red'}">${result.completed?'ESCAPED THE TOWER':result.status==='dead'?'DAILY RUN OVER':'RUN COMPLETE'}</h2>${summaryGrid(result)}${result.completed?'<p>New Game+ unlocked.</p>':''}${resultSubmitPanel(result)}${runType==='daily'?(cloudEnabled?onlinePanel('daily',dailyDate):dailyTable(dailyDate)):''}<button class="sub" data-action="menu">MAIN MENU</button>`}
   else if(mode==='settings'){html=`<h2>SETTINGS</h2><label>Pixel blood <input id="optBlood" type="checkbox" ${pref.blood?'checked':''}></label><label>Synthwave music <input id="optMusic" type="checkbox" ${pref.music?'checked':''}></label><label>Sound effects <input id="optSfx" type="checkbox" ${pref.sfx?'checked':''}></label><label>Screen shake <input id="optShake" type="checkbox" ${pref.shake?'checked':''}></label><label>Volume <input id="optVolume" type="range" min="0" max="1" step=".05" value="${pref.volume}"></label><label>Zoom <input id="optZoom" type="range" min=".75" max="1.60" step=".05" value="${pref.zoom}"></label><div class="touchPrefs"><h3>Controls</h3><label class="settingsRow">Input mode <select id="optControls" ${map?'disabled':''}><option value="auto" ${pref.controls==='auto'?'selected':''}>Automatic</option><option value="keyboard" ${pref.controls==='keyboard'?'selected':''}>Keyboard / mouse</option><option value="touch" ${pref.controls==='touch'?'selected':''}>Touch</option></select></label>${map?'<p class="fine">Input mode is locked for the current run.</p>':''}<label>Touch aim assistance <input id="optAimAssist" type="checkbox" ${pref.aimAssist?'checked':''}></label><label>Joystick size <input id="optStickSize" type="range" min="72" max="132" step="4" value="${pref.stickSize}"></label><label>Side spacing <input id="optStickEdge" type="range" min="6" max="48" step="3" value="${pref.stickEdge}"></label><label>Vertical position <input id="optStickLift" type="range" min="6" max="42" step="3" value="${pref.stickLift}"></label><label>Joystick visibility <input id="optStickOpacity" type="range" min=".30" max="1" step=".05" value="${pref.stickOpacity}"></label></div><button class="primary" data-action="back">Back</button>`}
   else if(mode==='help'){html=`<h2>CONTROLS</h2>${layoutPlatform()==='mobile'?'<p><b>Left stick:</b> move · <b>Right stick:</b> aim and push further to attack. Use the buttons to throw, reload, interact, sprint and pause. The map button toggles the minimap.</p>':'<div class="helpgrid"><div><kbd>W A S D</kbd>Move</div><div><kbd>Mouse</kbd>Aim</div><div><kbd>Shift</kbd>Sprint (noisier)</div><div><kbd>L click</kbd>Attack</div><div><kbd>R click</kbd>Throw weapon</div><div><kbd>E</kbd>Interact / swap</div><div><kbd>Q</kbd>Reload</div><div><kbd>R</kbd>Retry (standard)</div><div><kbd>Wheel</kbd>Camera zoom</div><div><kbd>Esc</kbd>Pause</div></div>'}<p>One hit downs you. Fists require two hits to defeat ordinary opponents. Thrown firearms stun for one second; follow up with a weapon or your fists. Glass is transparent but blocks movement until broken. Heavy guards appear from floor 10: two weapon hits or three punches. Every 25th ascent floor has a boss; defeat it and collect its keycard to unlock the lift. Cameras detect you and summon help. Shoot them or throw a weapon at them.</p><p>After the Warden, descend to floor 1. Guns can be carried and thrown, but cannot be fired by the player. The Daily Challenge permits one online run per anonymous account and control mode per UTC day. Standard worldwide scores are submitted only after ending a run or escaping.</p><button class="primary" data-action="back">Back</button>`}
   else if(mode==='seed'){html=`<h2>SHARE BUILDING</h2><span class="seedText" id="shareValue">${shareCode(runSeed,difficulty,plus)}</span><p>Copy this seed or enter it on the New Run screen. Identical seed and difficulty reproduce the same building and starting encounters.</p><div class="buttonRow"><button data-action="copy">Copy seed</button><button data-action="back">Back</button></div><p id="copyInfo" class="fine"></p>`}
   dlg.innerHTML=html;
   if(mode==='daily')$('nickInput').addEventListener('input',e=>{dailyInput=e.target.value});
   if(mode==='scores'&&scoreTab==='daily')$('boardDate').addEventListener('change',e=>{let d=e.target.value;if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=dateUTC()){boardDate=d;renderOverlay();loadBoard('daily',d,true)}});
   if(mode==='settings'){let opts={optBlood:'blood',optMusic:'music',optSfx:'sfx',optShake:'shake',optVolume:'volume',optZoom:'zoom'};for(let [id,key] of Object.entries(opts))$(id).addEventListener('input',e=>{pref[key]=['volume','zoom'].includes(key)?+e.target.value:e.target.checked;if(key==='blood'&&!pref.blood){decals=decals.filter(d=>!d.blood);particles=particles.filter(p=>!p.blood)}if(key==='zoom')resize(true);NTaudio.apply(pref);write(KEYS.pref,pref)});
      $('optControls')?.addEventListener('change',e=>{if(map)return;pref.controls=e.target.value;write(KEYS.pref,pref);syncTouchMode();renderOverlay()});
      $('optAimAssist')?.addEventListener('input',e=>{pref.aimAssist=e.target.checked;write(KEYS.pref,pref)});
      for(let [id,key] of Object.entries({optStickSize:'stickSize',optStickEdge:'stickEdge',optStickLift:'stickLift',optStickOpacity:'stickOpacity'}))$(id)?.addEventListener('input',e=>{pref[key]=+e.target.value;touch?.apply(pref);write(KEYS.pref,pref)});
   }
   if(mode==='setup'){
    $('seedInput').addEventListener('input',()=>{setupState.seed=$('seedInput').value;let p=parseSeed(setupState.seed);if(p&&p.difficulty){setupState.difficulty=p.difficulty;$('difficultySelect').value=p.difficulty;setupState.plus=p.plus;let q=$('plusInput');if(q)q.checked=p.plus}});
    $('difficultySelect').addEventListener('change',e=>{setupState.difficulty=e.target.value});if(records.unlocked)$('plusInput').addEventListener('change',e=>{setupState.plus=e.target.checked});
   }
 }
 function showSub(m){if(mode===m||mode==='confirm'||dailyBusy)return;if(!['settings','help','seed'].includes(mode))returnMode=mode==='playing'?'paused':mode;setMode(m)}
 function askConfirm(title,message,label,action){confirmState={title,message,label,action,back:mode};setMode('confirm')}
 function resolveConfirm(yes){let s=confirmState;if(!s)return;confirmState=null;if(yes)s.action();else setMode(s.back)}
 function clearWorld(){draft=null;map=null;player=null;enemy=[];items=[];score=0;floor=1;floorTime=0;descending=false;stats=emptyStats();runType='standard';dailyRanked=false;dailyCloudUid='';submission=null;difficulty='normal';plus=false;runEnded=false;bossAlive=false;bossEntity=null;bossRequired=false;bossKey=null;minimapBase=null;miniDirty=true;setMode('menu');updateUI(true)}
 function quitSave(){if(runType!=='standard')return;if(mode==='cleared'){nextFloor(true);return}let snapshot={...stats,elapsed:stats.elapsed+floorTime,attempts:stats.attempts+1};storeCheckpoint(snapshot);clearWorld()}
 function endRun(status='ended'){
   if(runEnded)return;finalize(status);resultData=runSummary(status);setMode('ended');updateUI(true);
   if(cloudEnabled){if(runType==='daily'&&dailyRanked)submitFinal(resultData,nickname);else if(runType==='standard'&&validNick(lastNickname))submitFinal(resultData,lastNickname)}
 }
 async function startDaily(localOnly=false){
   if(dailyBusy)return;
   let d=dateUTC(),name=$('nickInput').value.trim(),platform=dailyPlatform,nk=(platform==='mobile'?'mobile:':'')+name.toLowerCase();
   if(!validNick(name)){$('dailyError').textContent='Use an appropriate nickname: 3–16 letters, numbers or underscores.';return}
   if(Object.prototype.hasOwnProperty.call(daily[d]||{},nk)){$('dailyError').textContent='This nickname has already attempted today’s challenge.';return}
   let localAllowed=localOnly&&dailyFallback;dailyInput=name;dailyFallback=false;
   if(localAllowed||!cloudEnabled){rememberName(name);startRun({type:'daily',platform,seed:dailySeed(d),difficulty:'normal',date:d,nickname:name,nickKey:nk});return}
   let claimKey=platform+':'+d+':'+name,id=dailyClaims.get(claimKey)||online.randomId();dailyClaims.set(claimKey,id);dailyBusy=true;renderOverlay();
   try{
     let claim=await online.reserveDaily(d,name,id,platform);dailyClaims.delete(claimKey);dailyBusy=false;rememberName(name);
     startRun({type:'daily',platform,seed:dailySeed(d),difficulty:'normal',date:d,nickname:name,nickKey:nk,ranked:true,uid:claim.uid,id:claim.id});
   }catch(e){dailyBusy=false;dailyFallback=e?.code!=='neon/attempted';renderOverlay();$('dailyError').textContent=online.describe(e)}
 }
 async function copySeed(){let s=shareCode(runSeed,difficulty,plus);try{await navigator.clipboard.writeText(s);if($('copyInfo'))$('copyInfo').textContent='Seed copied.';if($('seed'))$('seed').textContent='COPIED';seedCopiedTimer=1.5}catch{let v=$('shareValue');if(v){try{let r=document.createRange();r.selectNodeContents(v);let sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);}catch{}$('copyInfo').textContent='Select and copy the seed above.'}else showSub('seed')}}
 $('dialog').addEventListener('click',e=>{let a=e.target.closest('[data-action]')?.dataset.action;if(!a||dailyBusy)return;NTaudio.setup();
  if(a==='confirmYes'){resolveConfirm(true);return}if(a==='confirmNo'){resolveConfirm(false);return}
  if(a==='setup'){setupState={seed:'',seedOpen:false,difficulty:'normal',plus:false};setMode('setup')}else if(a==='daily'){dailyInput=lastNickname;dailyFallback=false;dailyPlatform=preferredPlatform();setMode('daily')}else if(a==='scores'){scoreTab='standard';boardPlatform=preferredPlatform();boardDate=dateUTC();setMode('scores')}else if(a==='continue')resumeRun();
  else if(a==='toggleSeed'){setupState.seed=$('seedInput').value;setupState.seedOpen=!setupState.seedOpen;renderOverlay();if(setupState.seedOpen)$('seedInput').focus?.()}
  else if(a==='clearSeed'){setupState.seed='';setupState.seedOpen=false;renderOverlay()}
  else if(a==='start'){let raw=$('seedInput').value,p=parseSeed(raw);setupState.seed=raw;if(p===false){if(!setupState.seedOpen){setupState.seedOpen=true;renderOverlay()}$('setupError').textContent='Enter an 8-digit hexadecimal seed or a full NT21 share code.';return}let config={seed:p?.seed,difficulty:p?.difficulty||$('difficultySelect').value,plus:p?.plus??!!$('plusInput')?.checked};if(validCheckpoint(checkpoint)){askConfirm('Replace saved run?','Starting a new run will replace your current campaign checkpoint. Your high scores will be kept.','New run',()=>startRun(config));return}startRun(config)}
  else if(a==='lastSeed'){let v=$('seedInput');v.value=records.lastSeed;v.dispatchEvent(new Event('input'))}
  else if(a==='startDaily')startDaily();else if(a==='startLocalDaily')startDaily(true);
  else if(a==='standardScores'||a==='dailyScores'||a==='localScores'){scoreTab=a==='standardScores'?'standard':a==='dailyScores'?'daily':'local';boardDate||=dateUTC();renderOverlay();if(scoreTab!=='local')loadBoard(scoreTab,scoreTab==='daily'?boardDate:'')}
  else if(a==='desktopBoard'||a==='mobileBoard'){boardPlatform=a==='mobileBoard'?'mobile':'desktop';renderOverlay();if(scoreTab!=='local')loadBoard(scoreTab,scoreTab==='daily'?boardDate:'',false,boardPlatform)}
  else if(a==='refreshBoard'){let b=activeBoard();if(b)loadBoard(b.kind,b.date,true,b.platform)}
  else if(a==='syncScores')syncScores();
  else if(a==='submitScore'){let name=$('scoreNickname').value.trim();if(!validNick(name)){$('scoreError').textContent='Use an appropriate nickname: 3–16 letters, numbers or underscores.';return}submitFinal(resultData,name)}
  else if(a==='retryScore'){let name=runType==='daily'?nickname:lastNickname;submitFinal(resultData,name)}
  else if(a==='menu'){if(mode==='ended')clearWorld();else setMode('menu')}else if(a==='resume')setMode('playing');else if(a==='retry')resetFloor();else if(a==='next')nextFloor();else if(a==='saveNext'||a==='saveExit')quitSave();else if(a==='end')askConfirm('End this run?','Your final score and run statistics will be saved. You cannot resume this run.','End run',()=>endRun('ended'));else if(a==='settings')showSub('settings');else if(a==='help')showSub('help');else if(a==='back')setMode(returnMode);else if(a==='copy')copySeed();

 });
 $('settingsBtn').addEventListener('click',()=>{NTaudio.setup();showSub('settings')});$('helpBtn').addEventListener('click',()=>showSub('help'));$('copySeed').addEventListener('click',()=>{if(draft)showSub('seed')});$('retryBtn').addEventListener('click',()=>{if(['playing','dead','paused'].includes(mode)&&runType==='standard')resetFloor()});$('pauseBtn').addEventListener('click',togglePause);
 $('fullBtn').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.shell').requestFullscreen()}catch{}});
 function togglePause(){if(dailyBusy)return;if(mode==='confirm'){resolveConfirm(false);return}if(mode==='playing')setMode('paused');else if(mode==='paused')setMode('playing');else if(['help','settings','seed'].includes(mode))setMode(returnMode);else if(['daily','scores','setup'].includes(mode))setMode('menu')}
 function finishFloor(){
  if(mode!=='playing'||exitLocked())return;let bonus=250+floor*100+Math.max(0,Math.round(150-floorTime*3))+(floorKills===enemy.length?250:0);if(descending)bonus*=2;score+=bonus;stats.completedFloors++;saveBest('active');syncDaily('active');NTaudio.play('floor');
  if(descending&&floor===1){endRun('victory');return}
  resultData={bonus};setMode('cleared');updateUI(true);if(runType==='standard')saveNextCheckpoint();
 }
 function getNext(){if(!descending&&floor===200)return{floor:199,descending:true};return{floor:floor+(descending?-1:1),descending}}
 function saveNextCheckpoint(){let n=getNext(),snapshot={...stats,elapsed:stats.elapsed+floorTime};let c={version:2,platform:runPlatform,seed:runSeed,runId,floor:n.floor,descending:n.descending,difficulty,plus,score,weapon:{...player.wp},stats:snapshot,retries:0,stamp:Date.now()};checkpoint=c;write(KEYS.save,c)}
 function nextFloor(quit=false){if(mode!=='cleared')return;const n=getNext();stats.elapsed+=floorTime;floor=n.floor;descending=n.descending;entryWeapon={...player.wp};entryScore=score;retries=0;buildDraft();if(quit){storeCheckpoint();clearWorld();return}resetFloor(false)}
 function die(){if(mode!=='playing'||!player.alive)return;player.alive=false;stats.deaths++;spawnBlood(player.x,player.y,18,true);NTaudio.play('death');if(runType==='daily'){endRun('dead');return}saveBest('dead');storeCheckpoint({...stats,attempts:stats.attempts+1,elapsed:stats.elapsed+floorTime});setMode('dead');updateUI(true)}
 function tile(x,y){return map?.tiles[y]?.[x]??1}
 function doorAt(x,y){return x>=0&&x<map.w&&y>=0&&y<map.h?doorsBy.get(y*map.w+x):null}
 function glassAt(x,y){return x>=0&&x<map.w&&y>=0&&y<map.h?glassBy.get(y*map.w+x):null}
 function objAt(x,y){return x>=0&&x<map.w&&y>=0&&y<map.h?objectBy.get(y*map.w+x):null}
 function blocked(x,y,route=false){let t=tile(x,y);if(t===1||t===3||t===5)return true;if(t===2)return !route&&!doorAt(x,y)?.open;if(t===4){let g=glassAt(x,y);return !g||g.external||!g.broken}return false}
 function visBlocked(x,y){let t=tile(x,y);if(t===1||t===5)return true;if(t===2)return !doorAt(x,y)?.open;if(t===3){let o=objAt(x,y);return o&&!['chair','table','roundtable','desk','pool','toilet','sink','bed','sofa','rug','exam','bench'].includes(o.type)}return false}
 function circleBlocked(x,y,rad){for(let yy=Math.floor((y-rad)/T);yy<=Math.floor((y+rad)/T);yy++)for(let xx=Math.floor((x-rad)/T);xx<=Math.floor((x+rad)/T);xx++){if(!blocked(xx,yy))continue;let cx=clamp(x,xx*T,(xx+1)*T),cy=clamp(y,yy*T,(yy+1)*T);if((x-cx)**2+(y-cy)**2<rad**2)return true}return false}
 function move(p,dx,dy,rad=10){let ox=p.x,oy=p.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));for(let k=0;k<n;k++){if(!circleBlocked(p.x+dx/n,p.y,rad))p.x+=dx/n;if(!circleBlocked(p.x,p.y+dy/n,rad))p.y+=dy/n}return Math.hypot(p.x-ox,p.y-oy)}
 function ray(a,b,visual=false){let n=Math.max(1,Math.ceil(dist(a,b)/5));for(let i=1;i<n;i++){let t=i/n,x=Math.floor((a.x+(b.x-a.x)*t)/T),y=Math.floor((a.y+(b.y-a.y)*t)/T);if(visual?visBlocked(x,y):blocked(x,y))return false}return true}
 // Reusable A* buffers avoid repeated whole-floor allocations on large layouts.
 function path(a,b){let A=cell(a),B=cell(b),w=map.w,h=map.h,from=A.y*w+A.x,to=B.y*w+B.x;if(from===to||blocked(B.x,B.y,true))return [];let ss=routeScratch,mark=++ss.search,stamp=ss.stamp,cost=ss.cost,prev=ss.parent;
   let heap=[];function push(n,g,f){let i=heap.length,node={n,g,f};heap.push(node);while(i>0){let p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;heap[i]=node}}
   function pop(){let root=heap[0],end=heap.pop();if(heap.length){let i=0;heap[0]=end;while(true){let l=i*2+1,r=l+1;if(l>=heap.length)break;let j=r<heap.length&&heap[r].f<heap[l].f?r:l;if(heap[j].f>=end.f)break;heap[i]=heap[j];i=j;heap[i]=end}}return root}
   let heuristic=n=>Math.abs(n%w-B.x)+Math.abs((n/w|0)-B.y);
   stamp[from]=mark;cost[from]=0;prev[from]=-1;push(from,0,heuristic(from));let found=false,visits=0;
   while(heap.length&&visits++<7000){let {n,g}=pop();if(g!==cost[n])continue;if(n===to){found=true;break}let x=n%w,y=n/w|0;for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let tx=x+dx,ty=y+dy,nb=ty*w+tx;if(tx<0||tx>=w||ty<0||ty>=h||blocked(tx,ty,true))continue;let ng=g+1;if(stamp[nb]===mark&&cost[nb]<=ng)continue;stamp[nb]=mark;cost[nb]=ng;prev[nb]=n;push(nb,ng,ng+heuristic(nb)*1.04)}}
   if(!found)return [];let out=[];for(let n=to;n!==from;n=prev[n])out.push(center(n%w,n/w|0));return out.reverse();
 }
 function noiseAt(p,radius,source='player'){noiseQueue.push({x:p.x,y:p.y,radius,source})}
 function effect(x,y,col,count=6,speed=90,blood=false){for(let i=0;i<count;i++){let a=Math.random()*TAU,v=20+Math.random()*speed;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.18+Math.random()*.34,color:col,size:1.4+Math.random()*3,blood})}if(particles.length>1800)particles.splice(0,particles.length-1800)}
 function decal(x,y,size,color,blood=false){decals.push({x,y,size,color,blood});if(decals.length>1800)decals.shift()}
 function spawnBlood(x,y,count,human=true){if(!pref.blood||!human)return;effect(x,y,'#c74570',count,90,true);for(let i=0;i<7;i++){let a=Math.random()*TAU,r=Math.random()*14;decal(x+Math.cos(a)*r,y+Math.sin(a)*r,2+Math.random()*5,i%2?'#7e3855':'#a13b58',true)}}
 function openDoor(d,broken=false,source='player'){
  if(!d||d.broken)return;let p=center(d.x,d.y);if(broken){d.open=true;d.broken=true;effect(p.x,p.y,'#bd8f6f',12);noiseAt(p,140,source)}else{d.open=!d.open;noiseAt(p,80,source);if(d.open&&source==='player'){for(let e of enemy)if(e.alive&&dist(e,p)<31){e.stun=Math.max(e.stun,.8);e.attack=0;NTaudio.play('stunned')}}}miniDirty=true;NTaudio.play('door')
 }
 function breakGlass(g,source='player'){if(!g||g.broken)return false;g.broken=true;let p=center(g.x,g.y);effect(p.x,p.y,'#9fe9f4',20,125);for(let i=0;i<7;i++)decal(p.x+(Math.random()-.5)*24,p.y+(Math.random()-.5)*24,2,'#91c9dd');NTaudio.play('glass');noiseAt(p,170,source);miniDirty=true;return true}
 function damageObject(o,source){if(!o||o.broken||!o.breakable)return false;o.hp--;let x=(o.x+o.w/2)*T,y=(o.y+o.h/2)*T;effect(x,y,'#ad8d92',7,85);if(o.hp<=0){o.broken=true;for(let c of o.cells){map.tiles[c.y][c.x]=0;objectBy.delete(c.y*map.w+c.x)}noiseAt({x,y},120,source);effect(x,y,'#cfb69e',14);miniDirty=true;NTaudio.play('door')}return true}
 function getInteraction(){if(!player||!player.alive||!map)return null;if(bossKey&&!bossKey.collected&&dist(player,bossKey)<45&&ray(player,bossKey))return{type:'keycard',label:'E  •  TAKE KEYCARD'};if(dist(player,map.finish)<47){return {type:'exit',label:exitLocked()?(bossAlive?'DEFEAT '+bossEntity.bossName:'COLLECT KEYCARD'):floor===1&&descending?'E  •  ESCAPE':'E  •  '+(descending?'DESCEND':'ASCEND')}}let best=null,d0=43;
   for(let i=0;i<items.length;i++){let item=items[i],d=dist(player,item);if(d<d0&&ray(player,item)){d0=d;let w=WP[item.type];best={type:'item',i,label:`E  •  PICK UP ${w.name}${w.kind==='gun'&&!descending?' ('+item.ammo+'+'+item.reserve+')':''}`}}}
   let c=cell(player);for(let y=c.y-2;y<=c.y+2;y++)for(let x=c.x-2;x<=c.x+2;x++){let d=doorAt(x,y);if(!d||d.broken)continue;let p=center(d.x,d.y),dd=dist(player,p);if(dd<d0){d0=dd;best={type:'door',door:d,label:`E  •  ${d.open?'CLOSE':'OPEN'} DOOR`}}}return best
 }
 function interact(){if(mode!=='playing')return;let it=getInteraction();if(!it)return;
   if(it.type==='keycard'){bossKey.collected=true;miniDirty=true;announcement='KEYCARD ACQUIRED • LIFT UNLOCKED';announceTime=2;NTaudio.play('pickup');updateUI(true);return}
   if(it.type==='exit'){if(!exitLocked())finishFloor();else{announcement=bossAlive?'DEFEAT '+bossEntity.bossName+' FIRST':'COLLECT THE KEYCARD FIRST';announceTime=1.5}return}
   if(it.type==='door'){let d=it.door,p=center(d.x,d.y);if(d.open&&[player,...enemy.filter(e=>e.alive)].some(e=>dist(e,p)<25))return;openDoor(d,false,'player');return}
   let i=items.splice(it.i,1)[0];if(player.wp.type!=='fists')items.push({x:player.x,y:player.y,...player.wp});player.wp=fresh(i.type,i.ammo,i.reserve);player.cool=.11;player.reload=0;NTaudio.play('pickup');
 }
 function eliminate(e,dir){if(!e.alive)return;e.alive=false;e.attack=0;floorKills++;stats.kills++;combo=comboTime>0?combo+1:1;comboTime=2.65;stats.bestCombo=Math.max(combo,stats.bestCombo);
   let pts=(e.type==='boss'?1000+floor*15:e.type==='dog'?150:e.heavy?200:100)+Math.min(combo-1,9)*50;if(descending)pts*=2;score+=pts;
   bodies.push({x:e.x,y:e.y,dir:dir??e.dir,type:e.type,id:e.id,heavy:e.heavy,bossKind:e.bossKind,bossColor:e.bossColor});spawnBlood(e.x,e.y,10,!isDog(e));
   if(e.type!=='dog'&&e.type!=='boss'){let w=WP[e.type],remain=Math.max(0,e.remaining||0);items.push({x:e.x,y:e.y,...fresh(e.type,w.kind==='gun'?Math.min(w.mag,remain):0,w.kind==='gun'?Math.max(0,remain-w.mag):0)})}
   if(e.type==='boss'){bossAlive=false;e.shield=false;let c=cell(e),p=blocked(c.x,c.y)?{x:e.x,y:e.y}:center(c.x,c.y);bossKey={...p,collected:false};miniDirty=true;announcement=e.bossName.replace(/^THE /,'')+' DEFEATED • TAKE KEYCARD';announceTime=2.8;NTaudio.play('floor')}
   noiseAt(e,100,'player');NTaudio.play('hit');flashes.push({x:e.x,y:e.y,t:.16,color:'#f5d49d'});shake=Math.max(shake,2.8);saveBest();syncDaily()
 }
 function stunWithFirearm(e,dir){if(!e.alive)return false;e.stun=1;e.shield=false;e.throwStun=true;e.attack=0;e.anim=.13;e.state='pursue';e.target={x:player.x,y:player.y};e.seen=4;effect(e.x,e.y,'#f0d2a2',7);flashes.push({x:e.x,y:e.y,t:.20,color:'#ffe7b1'});NTaudio.play('stunned');return true}
 function damageEnemy(e,kind,dir,shot=null){
   if(!e.alive)return false;
   let boss=e.type==='boss',tough=boss||e.heavy;
   if(tough&&shot&&e.lastShot===shot.id)return false;
   if(shot&&tough)e.lastShot=shot.id;
   if(boss&&e.shield&&e.stun<=0){effect(e.x,e.y,'#8edcff',8);NTaudio.play('glass');return false}
   if(shot&&!shot.hit){shot.hit=true;stats.hits++}
   if(boss){
     e.hp--;e.stun=.24;e.shield=false;e.attack=0;e.anim=.13;e.state='pursue';e.target={x:player.x,y:player.y};e.seen=4;
     if(e.hp<=0)eliminate(e,dir);else{effect(e.x,e.y,e.bossColor,5);NTaudio.play('boss');shake=Math.max(shake,3)}return true
   }
   if(e.heavy){
     e.hpUnits=Math.max(0,e.hpUnits-(kind==='fists'?2:3));e.hp=Math.ceil(e.hpUnits/3);if(e.hpUnits<=0){eliminate(e,dir);return true}
     e.stun=kind==='fists'?.63:.42;e.attack=0;e.state='pursue';e.target={x:player.x,y:player.y};e.seen=4;e.anim=.13;effect(e.x,e.y,'#ffd0a0',7);NTaudio.play('stunned');return true
   }
   if(kind==='fists'&&e.fistHits<1&&!(e.throwStun&&e.stun>0)){e.fistHits++;e.stun=.82;e.attack=0;e.state='pursue';e.target={x:player.x,y:player.y};e.seen=4;e.anim=.1;effect(e.x,e.y,'#f0d2a2',5);NTaudio.play('stunned');flashes.push({x:e.x,y:e.y,t:.17,color:'#ffe7b1'});return true}
   eliminate(e,dir);return true;
 }
 function startReload(){let w=WP[player?.wp.type];if(mode!=='playing'||descending||!w||w.kind!=='gun'||player.reload>0||player.wp.ammo>=w.mag||player.wp.reserve<=0)return false;player.reload=w.reload;player.anim=.2;NTaudio.play('reload');return true}
 function finishReload(){let w=WP[player.wp.type],n=Math.min(w.mag-player.wp.ammo,player.wp.reserve);player.wp.ammo+=n;player.wp.reserve-=n;NTaudio.play('pickup')}
 function shoot(owner,dir,type,byPlayer){let w=WP[type],pellets=type==='boss'?(AI[owner.bossKind]?.pellets||3)+(owner.bossKind==='warden'?(owner.hp<=3?2:owner.hp<=6?1:0):0):w.pellets||1,shot=byPlayer?{id:++shotID,hit:false}:null,modifier=byPlayer?1:.63;if(byPlayer)stats.shots++;
   for(let i=0;i<pellets;i++){let spread=pellets>1?((i/(pellets-1))-.5)*w.spread*2+(levelRand()-.5)*.045:(levelRand()-.5)*(byPlayer?w.spread*(1+(owner.anim||0)*3):(AI[type]?.spread||.15));let a=dir+spread;bullets.push({x:owner.x+Math.cos(dir)*13,y:owner.y+Math.sin(dir)*13,vx:Math.cos(a)*w.speed*modifier,vy:Math.sin(a)*w.speed*modifier,life:w.range/(w.speed*modifier),byPlayer,shot,color:byPlayer?'#f4e9a8':'#ff8b88'})}
   owner.anim=.16;flashes.push({x:owner.x+Math.cos(dir)*23,y:owner.y+Math.sin(dir)*23,t:.085,color:'#ffdd9c'});NTaudio.play(type==='boss'?'boss':type==='shotgun'?'shotgun':type==='smg'?'smg':type==='rifle'?'rifle':type==='revolver'?'revolver':byPlayer?'gun':'enemyGun');noiseAt(owner,type==='shotgun'?290:230,byPlayer?'player':'enemy');if(byPlayer){shake=Math.max(shake,w.kick||3);let a=dir+Math.PI*.5;decal(owner.x+Math.cos(a)*17,owner.y+Math.sin(a)*17,2.4,'#d4b277');effect(owner.x+Math.cos(a)*13,owner.y+Math.sin(a)*13,'#d4b277',2,40)}
 }
 function attackPlayer(){
  if(mode!=='playing'||!player.alive||player.cool>0||player.reload>0)return;let w=WP[player.wp.type],a=player.dir;
  if(w.kind==='gun'){if(descending){player.cool=.28;NTaudio.play('empty');announcement=runPlatform==='mobile'?'FIREARMS DISABLED • TAP THROW':'FIREARMS DISABLED • RIGHT CLICK TO THROW';announceTime=.9;return}
   if(player.wp.ammo<=0){if(!startReload()){player.cool=.25;NTaudio.play('empty')}return}player.wp.ammo--;player.cool=w.rate;shoot(player,a,player.wp.type,true);return}
  player.cool=w.rate;player.anim=.18;NTaudio.play('swing');let reach=w.reach,arc=1.04;flashes.push({x:player.x+Math.cos(a)*24,y:player.y+Math.sin(a)*24,t:.12,color:w.color,arc:a,reach:reach*.80});
  const targets=enemy.filter(e=>e.alive&&dist(player,e)<=reach+8&&Math.abs(ad(angle(player,e),a))<arc&&ray(player,e)).sort((e,f)=>dist(player,e)-dist(player,f));
  for(let e of (player.wp.type==='fists'?targets.slice(0,1):targets))damageEnemy(e,player.wp.type,a);
  let c=cell(player);for(let y=c.y-2;y<=c.y+2;y++)for(let x=c.x-2;x<=c.x+2;x++){let p=center(x,y),dd=dist(player,p);if(dd>reach+15||Math.abs(ad(angle(player,p),a))>arc)continue;
    // Check line only to the near face of the object, not through it.
    let alpha=angle(player,p),q={x:p.x-Math.cos(alpha)*19,y:p.y-Math.sin(alpha)*19};if(!ray(player,q))continue;let d=doorAt(x,y),g=glassAt(x,y),o=objAt(x,y);if(d&&!d.open)openDoor(d,true,'player');else if(g&&!g.broken)breakGlass(g,'player');else if(o&&!o.broken&&player.wp.type!=='fists'&&!o._meleeHit){damageObject(o,'player');o._meleeHit=true}
  }
  for(let o of map.objects)if(o._meleeHit)o._meleeHit=false;
  noiseAt(player,player.wp.type==='fists'?64:91,'player')
 }
 function throwWeapon(){if(mode!=='playing'||player.wp.type==='fists'||player.cool>.14)return;let a=player.dir;thrown.push({x:player.x+Math.cos(a)*13,y:player.y+Math.sin(a)*13,vx:Math.cos(a)*445,vy:Math.sin(a)*445,t:.74,angle:0,...player.wp});player.wp=fresh('fists');player.reload=0;player.cool=.29;player.anim=.14;NTaudio.play('throw');noiseAt(player,77,'player')}
 function obstacleHit(x,y,source){let p=cell({x,y});let d=doorAt(p.x,p.y),g=glassAt(p.x,p.y),o=objAt(p.x,p.y);if(d&&!d.open)openDoor(d,true,source);else if(g&&!g.broken)breakGlass(g,source);else if(o&&!o.broken)damageObject(o,source);effect(x,y,g?'#a6ddea':'#c7abaa',5,55);decal(x,y,2,'#222736');flashes.push({x,y,t:.09,color:'#d1cade'})}
 function disableCamera(a){if(a.disabled)return;a.disabled=true;a.alert=false;a.seen=0;effect(a.x,a.y,'#ffdf94',12);flashes.push({x:a.x,y:a.y,t:.2,color:'#ffdf94'});noiseAt(a,85,'player');NTaudio.play('glass')}
 function updateProjectiles(dt){
   for(let i=bullets.length-1;i>=0;i--){let b=bullets[i],steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/5)),remove=false;b.life-=dt;for(let k=0;k<steps&&!remove;k++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;let p=cell(b);if(blocked(p.x,p.y)){obstacleHit(b.x,b.y,b.byPlayer?'player':'enemy');remove=true;break}
      if(b.byPlayer){for(let e of enemy){if(e.alive&&dist(b,e)<hitRadius(e)){damageEnemy(e,'gun',Math.atan2(b.vy,b.vx),b.shot);remove=true;break}}if(!remove)for(let a of map.cameras){if(!a.disabled&&dist(a,b)<8){disableCamera(a);remove=true;break}}}
      else if(player.alive&&dist(b,player)<10){die();remove=true;break}
   }if(remove||b.life<=0)bullets.splice(i,1);if(mode!=='playing')return}
   for(let i=thrown.length-1;i>=0;i--){let b=thrown[i],steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/6)),remove=false;b.t-=dt;b.angle+=dt*18;for(let k=0;k<steps&&!remove;k++){let x=b.x+b.vx*dt/steps,y=b.y+b.vy*dt/steps,p=cell({x,y});if(blocked(p.x,p.y)){obstacleHit(x,y,'player');remove=true;break}b.x=x;b.y=y;for(let e of enemy)if(e.alive&&dist(b,e)<(hitRadius(e)+3)){if(WP[b.type].kind==='gun')stunWithFirearm(e,Math.atan2(b.vy,b.vx));else damageEnemy(e,'throw',Math.atan2(b.vy,b.vx));remove=true;break}if(!remove)for(let a of map.cameras)if(!a.disabled&&dist(a,b)<11){disableCamera(a);remove=true;break}}
      if(remove||b.t<=0){items.push({x:b.x,y:b.y,type:b.type,ammo:b.ammo,reserve:b.reserve});noiseAt(b,100,'player');thrown.splice(i,1)}
   }
 }
 const diffSpeed=()=>difficulty==='easy'?.89:difficulty==='hard'?1.12:1;
 function roamTarget(e){
   let room=map.rooms[e.room];if(!room){let p=cell(e),id=map.roomAt[p.y]?.[p.x];room=map.rooms[id]||map.rooms[map.startId];e.room=room.id}
   if(!e.stationary&&e.type!=='dog'&&room.links.length&&levelRand()<.19){let id=pick(e.rng,room.links);room=map.rooms[id];e.room=id}
   let a=map.walk[room.id];if(!a?.length)return {x:e.x,y:e.y};let p=pick(e.rng,a);return center(p.x,p.y)
 }
 function pursue(e,target,dt,speed){
   if(!target)return true;let d=dist(e,target);if(d<5)return true;
   let point=null, direct=ray(e,target);
   if(direct){point=target;e.route=[];e.goalCell=null}else{
     let B=cell(target),old=e.goalCell;e.repath-=dt;
     if(!old||e.repath<=0||((old.x!==B.x||old.y!==B.y)&&e.repath<.3)){e.route=path(e,target);e.goalCell=B;e.repath=.52+e.rng()*.24}
     while(e.route.length&&dist(e,e.route[0])<5)e.route.shift();point=e.route[0];if(!point)return false
   }
   let c=cell(point),door=doorAt(c.x,c.y);if(door&&!door.open&&dist(e,point)<46)openDoor(door,e.type==='crowbar'||e.bossKind==='enforcer','enemy');
   let a=angle(e,point),ds=dist(e,point);e.dir=a;let delta=Math.min(speed*dt,ds),actual=move(e,Math.cos(a)*delta,Math.sin(a)*delta,bodyRadius(e));e.walk+=actual*.14;
   if(actual<.1&&e.repath>.16)e.repath=.16;return dist(e,target)<7;
 }
 function alarmOn(p){if(!alarm){alarm=true;alarmTimer=floor>=8?3.2:0;announcement='SECURITY ALERT';announceTime=1.5;NTaudio.play('alarm')}noiseAt(p,340,'alarm')}
 function updateCameras(dt){
   for(let a of map.cameras){if(a.disabled)continue;let ds=dist(a,player);if(ds>350)continue;a.dir=a.baseDir+Math.sin(floorTime*.95+a.phase)*.8;a.cool=Math.max(0,a.cool-dt);let see=ds<190&&Math.abs(ad(angle(a,player),a.dir))<.60&&ray(a,player,true);
    if(see){a.seen=(a.seen||0)+dt;if(a.seen>.55&&a.cool<=0){a.alert=true;a.cool=4;alarmOn(player)}}else{a.seen=0;a.alert=false}}
   if(alarm&&alarmTimer>0){alarmTimer-=dt;if(alarmTimer<=0&&!reinforced){reinforced=true;let cap=NTWorld.limits(floor)[1],live=enemy.filter(e=>e.alive).length,n=Math.min(2+Math.floor(floor/35),Math.max(0,cap-live),7),roomOptions=map.rooms.filter(r=>r.id!==map.startId&&r.id!==map.exitId&&dist(center(r.cx,r.cy),player)>220&&dist(center(r.cx,r.cy),player)<530);
      for(let k=0;k<n&&roomOptions.length;k++){let r=pick(levelRand,roomOptions),choices=map.walk[r.id].filter(p=>{let v=center(p.x,p.y);return !blocked(p.x,p.y)&&enemy.every(e=>!e.alive||dist(e,v)>24)});if(!choices.length)continue;let p=pick(levelRand,choices),type=levelRand()<.25?'dog':pick(levelRand,['pistol','bat','smg','pipe']);let e=makeEnemy({...center(p.x,p.y),id:enemy.length,room:r.id,type,dir:angle(center(p.x,p.y),player),patrolDelay:0,seed:int(levelRand,0,0x7fffffff),stationary:false});e.state='investigate';e.target={x:player.x,y:player.y};e.delay=2.2;enemy.push(e)}
      if(n){announcement='REINFORCEMENTS';announceTime=1.6;NTaudio.play('alarm')}
   }}
 }
 function bossReinforcements(e){
   const cap=NTWorld.limits(floor)[1],live=enemy.filter(a=>a.alive).length;
   let n=Math.min(3,Math.max(0,cap-live)),choices=[];
   if(n<=0)return;
   for(let r of map.rooms)if(r.id!==map.startId&&r.id!==map.exitId&&dist(center(r.cx,r.cy),player)<580)for(let p of map.walk[r.id]){
      let c=center(p.x,p.y),d=dist(c,player);
      if(d>210&&d<520&&!blocked(p.x,p.y)&&!ray(player,c,true)&&enemy.every(a=>!a.alive||dist(a,c)>28))choices.push({c,room:r.id});
   }
   let spawned=0;for(let k=0;k<n&&choices.length;k++){let q=choices.splice(int(levelRand,0,choices.length-1),1)[0];if(enemy.some(a=>a.alive&&dist(a,q.c)<28))continue;let a=makeEnemy({...q.c,id:enemy.length,room:q.room,type:pick(levelRand,['pistol','bat','smg']),dir:angle(q.c,player),seed:int(levelRand,0,0x7fffffff),stationary:false});a.state='investigate';a.target={x:player.x,y:player.y};a.cool=.8;enemy.push(a);spawned++}
   if(spawned){announcement='OVERSEER • REINFORCEMENTS';announceTime=1.8;NTaudio.play('alarm')}
 }
 function updateEnemies(dt){
   const eventNoise=noiseQueue.slice();noiseQueue=[];
   let buckets=new Map(),keyOf=(x,y)=>Math.floor(x/48)+':'+Math.floor(y/48);
   for(let e of enemy)if(e.alive){let k=keyOf(e.x,e.y);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(e)}
   for(let e of enemy){if(!e.alive)continue;e.cool=Math.max(0,e.cool-dt);e.anim=Math.max(0,e.anim-dt);e.bark=Math.max(0,e.bark-dt);e.stun=Math.max(0,e.stun-dt);if(e.stun<=0)e.throwStun=false;if(e.stun>0){e.shield=false;e.attack=0;continue}
      let ds=dist(e,player),dog=isDog(e),boss=e.type==='boss',ai=AI[e.bossKind||e.type]||AI.pistol,gun=WP[e.type].kind==='gun'&&e.remaining>0&&(!boss||e.attackStyle==='gun'),
      detect=(dog?242:boss?305:185)+Math.min(100,floor*.62)+(descending?18:0)+(plus?18:0),toward=angle(e,player);
      // Hearing is processed even when the distant AI's movement tick is skipped.
      for(let n of eventNoise){let hear=n.radius*(dog?1.82:boss?1.22:1);if(n.source==='enemy'&&e.state==='pursue')continue;if(dist(e,n)<hear&&(e.state!=='pursue'||e.seen<1.5)){e.state='investigate';e.target={x:n.x,y:n.y};e.repath=0;e.delay=1.5;e.searchTime=0;if(dog&&e.bark<=0&&ds<500){NTaudio.play('bark');e.bark=2.0}break}}
      e.tickAcc+=dt;let interval=ds>800?.21+e.tickPhase:ds>450?.085+e.tickPhase:0;if(e.tickAcc<interval&&!boss&&!dog&&e.state!=='pursue')continue;let tick=Math.min(.30,e.tickAcc);e.tickAcc=0;let sees=ds<detect&&ray(e,player,true)&&(dog||boss||ds<65||e.state==='pursue'||Math.abs(ad(toward,e.dir))<1.58);
      if(sees){if(dog&&e.state!=='pursue'&&e.bark<=0&&ds<520){NTaudio.play('bark');e.bark=1.9}e.state='pursue';e.target={x:player.x,y:player.y};e.seen=dog?5.2:3.8;e.delay=1.5;e.searchTime=0}else if(e.state==='pursue'){e.seen-=tick;if(e.seen<=0){e.state='investigate';e.attack=0;e.delay=1.5}}
      e.checkBody-=tick;if(e.checkBody<=0&&e.state==='patrol'&&ds<650){e.checkBody=.55;for(let i=bodies.length-1;i>=Math.max(0,bodies.length-30);i--){let b=bodies[i];if(i!==e.lastBody&&dist(e,b)<140&&ray(e,b,true)){e.lastBody=i;e.state='investigate';e.target={x:b.x,y:b.y};e.delay=1.5;e.repath=0;break}}}
      if(boss){
        if(e.state==='pursue'&&sees){e.combatClock+=tick;let c=e.combatClock;
          if(e.bossKind==='executioner'){let style=Math.floor(c/4)%2?'melee':'gun';if(e.attackStyle!==style){e.attackStyle=style;e.attack=0;e.cool=Math.max(e.cool,.32)}gun=style==='gun'}
          if(e.bossKind==='sentinel'||e.bossKind==='bulwark'){let cycle=e.bossKind==='sentinel'?4.8:5.5,protectedTime=e.bossKind==='sentinel'?1.35:2.1;e.shield=c>.85&&c%cycle>cycle-protectedTime;if(e.shield){e.attack=0;e.cool=Math.max(e.cool,.30)}}
          if(e.bossKind==='overseer'&&c>=e.reinforceAt&&e.reinforceWaves<3){e.reinforceAt+=9;e.reinforceWaves++;bossReinforcements(e)}
        }else e.shield=false;
      }
      let phase=e.bossKind==='warden'?(e.hp<=3?3:e.hp<=6?2:1):1;
      let speed=(dog?(boss?142:152+Math.min(30,floor*.18)):boss?111:93+Math.min(42,floor*.32))*ai.speed*diffSpeed()*(descending?1.09:1)*(plus?1.12:1)*(e.heavy?.91:1)*(phase===3?1.16:1);
      if(e.bossKind==='enforcer'&&e.combatClock%3.2<1.1)speed*=1.22;
      if(e.bossKind==='phantom'&&e.combatClock%2.5<.9)speed*=1.21;
      if(e.state==='pursue'&&sees){
       let range=boss?(gun?ai.range:e.bossKind==='executioner'?44:ai.range):gun?Math.min(270,ai.range+floor*.18):WP[e.type].kind==='gun'?34:ai.range;
       if(gun&&ai.retreat&&ds<ai.retreat&&ray(e,player)){let moved=move(e,-Math.cos(toward)*speed*tick*.72,-Math.sin(toward)*speed*tick*.72,bodyRadius(e));e.walk+=moved*.14;if(moved>.3&&e.attack<=0&&e.cool>0){e.dir=toward;continue}}
       if(e.shield){e.dir=toward;continue}
       if(ai.swerve&&ds>range&&ray(e,player)){let side=(Math.floor((floorTime+e.seed%5)*2)%2?1:-1)*.65,a=toward+side,moved=move(e,Math.cos(a)*speed*tick,Math.sin(a)*speed*tick,bodyRadius(e));e.walk+=moved*.14;e.dir=toward;if(moved>.25)continue}
       // Glass does not block detection. Gun users can break it; melee users route around it.
       let physical=gun||ray(e,player);
       if(ds<range&&physical){e.dir=toward;if(e.cool<=0){
         if(e.attack<=0)e.attack=(gun||WP[e.type].kind!=='gun'||boss?ai.wind:.39)*clamp(1-floor*.0016,.60,1)*(difficulty==='easy'?1.15:difficulty==='hard'?.86:1)*(phase===3?.81:1);
         else{e.attack-=tick;if(e.attack<=0){e.attack=0;e.cool=ai.cool*(difficulty==='easy'?1.15:difficulty==='hard'?.86:1)*(phase===3?.65:phase===2?.80:1);e.anim=.16;
            if(gun){shoot(e,toward,e.type,false);e.remaining=Math.max(0,e.remaining-1)}
            else{NTaudio.play('swing');if(dist(e,player)<range+4&&ray(e,player)){die();return}}
         }}
        }continue
       }
       e.attack=0;pursue(e,player,tick,speed*(dog?1.20:1.16))
      }else if(e.state==='pursue'){e.attack=0;if(e.target&&pursue(e,e.target,tick,speed*1.02)){e.state='investigate';e.delay=1.3}}
      else if(e.state==='investigate'){e.attack=0;if(e.target){let arrived=pursue(e,e.target,tick,speed*(dog?1.1:.78));e.searchTime+=tick;if(arrived||e.searchTime>8){e.delay-=tick;e.dir+=tick*1.65;if(e.delay<=0){e.state='patrol';e.target=null;e.delay=.4;let c=cell(e),id=map.roomAt[c.y]?.[c.x];if(id>=0)e.room=id}}}else e.state='patrol'}
      else{e.attack=0;
       if(e.stationary){e.delay-=tick;if(e.delay<=0){e.dir+=(e.rng()-.5)*1.8;e.delay=1.0+e.rng()*1.2}}
       else if(!e.target||dist(e,e.target)<8){e.delay-=tick;if(e.delay<=0){e.target=roamTarget(e);e.delay=.35+e.rng()*.8;e.repath=0}}
       else pursue(e,e.target,tick,speed*(dog?.66:.46));
      }
      // Spatially local separation; no all-pairs pathfinding on large floors.
      let bx=Math.floor(e.x/48),by=Math.floor(e.y/48);for(let y=by-1;y<=by+1;y++)for(let x=bx-1;x<=bx+1;x++){let a=buckets.get(x+':'+y)||[];for(let o of a){if(o===e||!o.alive)continue;let d=dist(e,o);if(d>0&&d<18){let a=angle(o,e);move(e,Math.cos(a)*(18-d)*tick*2.5,Math.sin(a)*(18-d)*tick*2.5,bodyRadius(e))}}}
   }
 }
 function centerCamera(){if(!map||!player)return;let vw=canvas.width/zoom,vh=canvas.height/zoom,mw=map.w*T,mh=map.h*T;cam.x=vw>=mw?(mw-vw)/2:clamp(player.x-vw*.50,0,mw-vw);cam.y=vh>=mh?(mh-vh)/2:clamp(player.y-vh*.50,0,mh-vh)}
 function resize(force=false){let r=canvas.getBoundingClientRect(),w=Math.max(280,Math.floor(r.width)),h=Math.max(190,Math.floor(r.height));if(force||canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=false;zoom=clamp(Math.min(w/710,h/460),layoutPlatform()==='mobile'?.58:.83,layoutPlatform()==='mobile'?1.20:1.32)*clamp(pref.zoom,.75,1.60);centerCamera()}}
 function aim(){if(!player)return;let wx=cam.x+pointer.x/zoom,wy=cam.y+pointer.y/zoom;player.dir=Math.atan2(wy-player.y,wx-player.x)}
 // A small visible-target correction only for the touch leaderboard.
 function mobileAim(a){if(!pref.aimAssist||!player||!map)return a;let w=WP[player.wp.type],gun=w.kind==='gun'&&!descending,limit=gun?Math.min(w.range,300):w.kind==='melee'?w.reach+8:0;if(!limit)return a;let best=null,bestDelta=.19;
   for(let e of enemy){if(!e.alive||dist(player,e)>limit||e.x<cam.x||e.y<cam.y||e.x>cam.x+canvas.width/zoom||e.y>cam.y+canvas.height/zoom)continue;let d=Math.abs(ad(angle(player,e),a));if(d<bestDelta&&ray(player,e)){best=e;bestDelta=d}}
   return best?a+ad(angle(player,best),a)*.68:a;
 }
 function update(dt){if(mode!=='playing'||!player)return;floorTime+=dt;clock+=dt;player.cool=Math.max(0,player.cool-dt);player.anim=Math.max(0,player.anim-dt);if(player.reload>0){player.reload-=dt;if(player.reload<=0){player.reload=0;finishReload()}}
   comboTime-=dt;if(comboTime<=0)combo=0;announceTime-=dt;shake=Math.max(0,shake-dt*25);seedCopiedTimer=Math.max(0,seedCopiedTimer-dt);
   let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),y=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),sprint=keys.has('shift'),mobile=runPlatform==='mobile',input=mobile?touch?.sample():null;
   if(mobile){x=input?.x||0;y=input?.y||0;sprint=!!input?.sprint}if(x||y){let n=Math.hypot(x,y),speed=sprint?250:188,k=mobile?Math.min(n,1):1,moved=move(player,x/n*speed*dt*k,y/n*speed*dt*k,10);player.walk+=moved*.14;footTime-=dt;if(moved>.4&&footTime<=0){footTime=sprint?.20:.29;NTaudio.play('step');noiseAt(player,sprint?103:39,'player')}}centerCamera();if(mobile){pointer.active=!!input?.aiming;if(input?.aiming){player.dir=mobileAim(input.angle);let reach=78;pointer.x=(player.x+Math.cos(player.dir)*reach-cam.x)*zoom;pointer.y=(player.y+Math.sin(player.dir)*reach-cam.y)*zoom}
      if(touchThrowPending){if(player.wp.type==='fists')touchThrowPending=false;else if(player.cool<=.14){throwWeapon();touchThrowPending=false}}else if(input?.fire)attackPlayer()
   }else{if(pointer.active)aim();if(held)attackPlayer()}
   updateCameras(dt);updateEnemies(dt);if(mode!=='playing')return;updateProjectiles(dt);if(mode!=='playing')return;
   for(let p of particles){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.95;p.vy*=.95}particles=particles.filter(p=>p.t>0);for(let f of flashes)f.t-=dt;flashes=flashes.filter(f=>f.t>0);
   uiTimer-=dt;if(uiTimer<=0){uiTimer=.11;updateUI()}
 }
 function drawMini(){
   let W=mini.width,H=mini.height;mc.clearRect(0,0,W,H);mc.fillStyle='#0a101d';mc.fillRect(0,0,W,H);if(!map)return;let s=Math.min((W-12)/map.w,(H-12)/map.h),ox=(W-map.w*s)/2,oy=(H-map.h*s)/2;
   if(miniDirty||!minimapBase){minimapBase=document.createElement('canvas');minimapBase.width=W;minimapBase.height=H;let c=minimapBase.getContext('2d');c.fillStyle='#0b1120';c.fillRect(0,0,W,H);for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){let t=tile(x,y);c.fillStyle=t===5?'#0b1120':t===1?'#253149':t===3?'#776678':t===2?(doorAt(x,y)?.open?'#576b7a':'#b5906f'):t===4?(glassAt(x,y)?.broken?'#485c70':'#5fbed3'):'#45546d';c.fillRect(Math.floor(ox+x*s),Math.floor(oy+y*s),Math.ceil(s+.01),Math.ceil(s+.01))}let p=cell(map.finish);c.fillStyle=exitLocked()?'#ff7890':'#69aaff';c.fillRect(ox+p.x*s-1,oy+p.y*s-1,Math.max(4,s+2),Math.max(4,s+2));miniDirty=false}
   mc.drawImage(minimapBase,0,0);if(bossAlive&&bossEntity){mc.fillStyle='#ff677c';mc.beginPath();mc.arc(ox+bossEntity.x/T*s,oy+bossEntity.y/T*s,Math.max(3,s*.65),0,TAU);mc.fill()}if(bossKey&&!bossKey.collected){mc.fillStyle='#ffd568';let x=ox+bossKey.x/T*s,y=oy+bossKey.y/T*s;mc.fillRect(x-3,y-3,6,6)}let p=player;mc.fillStyle='#6effd3';mc.beginPath();mc.arc(ox+p.x/T*s,oy+p.y/T*s,Math.max(2.5,s*.45),0,TAU);mc.fill();
   let vw=canvas.width/zoom/T*s,vh=canvas.height/zoom/T*s;mc.strokeStyle='#a2b1c647';mc.lineWidth=.8;mc.strokeRect(clamp(ox+cam.x/T*s,ox,ox+map.w*s),clamp(oy+cam.y/T*s,oy,oy+map.h*s),Math.min(vw,map.w*s),Math.min(vh,map.h*s));
 }
 function updateUI(force=false){
    $('floor').textContent=(descending?'↓ ':'↑ ')+String(floor).padStart(2,'0');$('score').textContent=String(score).padStart(6,'0');$('time').textContent=fmtTime(floorTime);$('best').textContent=String(records.score).padStart(6,'0');$('bestFloor').textContent=records.floor;$('attempts').textContent=stats.attempts;$('totalKills').textContent=stats.kills;$('runTime').textContent=fmtTime(stats.elapsed+floorTime);$('difficultyLabel').textContent=nice(difficulty)+(plus?' +':'');$('enemyCount').textContent=map?enemy.filter(e=>e.alive).length:'–';$('themeName').textContent=map?map.theme:'—';$('mapDim').textContent=map?`${map.rooms.length} rooms`:'';$('copySeed').disabled=!draft;$('seed').textContent=map?(seedCopiedTimer>0?'COPIED':shareCode(runSeed,difficulty,plus)):'—';$('combo').textContent=combo>1&&comboTime>0?`${combo}× COMBO · ${Math.max(0,comboTime).toFixed(1)}s`:'';
    $('substatus').textContent=runType==='daily'?'DAILY CHALLENGE · '+nickname:descending?'DESCENT · 2× POINTS':'STANDARD RUN';
    $('bossHud').hidden=!bossAlive;$('bossLegend').hidden=!bossAlive;$('keyLegend').hidden=!bossKey||bossKey.collected;if(bossAlive){$('bossName').textContent=bossEntity.bossName;$('bossName').style.color=bossEntity.bossColor;$('bossStatus').textContent=bossEntity.shield?'SHIELDED':bossEntity.stun>0?'STUNNED':bossEntity.bossKind==='warden'?'PHASE '+(bossEntity.hp<=3?3:bossEntity.hp<=6?2:1):bossEntity.attackStyle==='melee'?'MELEE':'RANGED';$('bossHealth').innerHTML=Array.from({length:bossEntity.maxHp},(_,i)=>`<i class="${i>=bossEntity.hp?'empty':''}"></i>`).join('')}
    if(!map||!player){$('prompt').textContent='';$('objective').textContent='REACH THE ELEVATOR';$('elevInfo').textContent='↑ ELEVATOR';$('weaponName').textContent='PISTOL';$('ammo').textContent='8 + 8';$('status').textContent='NEON TOWER 2.4';drawMini();return}
    let w=WP[player.wp.type],i=getInteraction();$('weaponName').textContent=w.name;$('weaponIcon').textContent=w.icon;$('ammo').textContent=w.kind==='gun'?(descending?'THROW • STUN ONLY':player.reload>0?'RELOADING…':`${player.wp.ammo} / ${w.mag}  +${player.wp.reserve}`):player.wp.type==='fists'?'2 HITS · HEAVY 3':'MELEE';$('prompt').textContent=mode==='playing'?(runPlatform==='mobile'?(i?.label||'').replace(/^E  •  /,''):(i?.label||'')):'';touch?.setActions({reload:w.kind==='gun'&&!descending&&player.wp.ammo<w.mag&&player.wp.reserve>0&&player.reload<=0,throwable:player.wp.type!=='fists',interact:!!i});
    let a=angle(player,map.finish),dirs=['→','↘','↓','↙','←','↖','↑','↗'],idx=(Math.round(a/(Math.PI/4))+8)%8;$('elevInfo').textContent=dirs[idx]+' '+(descending&&floor===1?'EXIT':'LIFT')+'  '+Math.round(dist(player,map.finish)/T)+' tiles';
    $('objective').textContent=bossAlive?'DEFEAT '+bossEntity.bossName:exitLocked()?'COLLECT BOSS KEYCARD':descending?(floor===1?'EXIT THE BUILDING':'REACH THE DOWN LIFT · MELEE / THROW ONLY'):'REACH THE ELEVATOR';
    $('status').textContent=!storageOK?'LOCAL STORAGE UNAVAILABLE':mode==='playing'?(alarm?'SECURITY ALERT':'FLOOR ACTIVE'):mode==='dead'?'RETRY READY':mode==='cleared'?'ELEVATOR REACHED':'NEON TOWER 2.4';drawMini()
 }
 function render(t=clock){NTArt.drawScene(ctx,canvas,{map,player,enemy,items,bullets,thrown,particles,bodies,decals,flashes,pref,cam,zoom,mode,shake,bossAlive,bossKey,exitLocked:exitLocked(),announceTime,announcement,pointer,interaction:mode==='playing'?getInteraction():null},WP,t)}
 function frame(t){let dt=Math.min(.034,(t-(last||t))/1000);last=t;update(Math.max(0,dt));render(mode==='playing'?clock:t/1000);requestAnimationFrame(frame)}
 function updatePointer(e){if(runPlatform==='mobile')return;let r=canvas.getBoundingClientRect();pointer.x=(e.clientX-r.left)*canvas.width/r.width;pointer.y=(e.clientY-r.top)*canvas.height/r.height;pointer.active=true;if(mode==='playing')aim()}
 canvas.addEventListener('mousemove',updatePointer);canvas.addEventListener('mousedown',e=>{if(mode!=='playing'||runPlatform==='mobile')return;e.preventDefault();NTaudio.setup();updatePointer(e);if(e.button===0){held=true;attackPlayer()}else if(e.button===2)throwWeapon()});canvas.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('mouseup',e=>{if(e.button===0)held=false});canvas.addEventListener('mouseleave',()=>{pointer.active=false;held=false});canvas.addEventListener('wheel',e=>{if(mode!=='playing'||runPlatform==='mobile')return;e.preventDefault();pref.zoom=clamp(pref.zoom+(e.deltaY<0?.08:-.08),.75,1.6);resize(true);write(KEYS.pref,pref)},{passive:false});
 window.addEventListener('keydown',e=>{if(e.target?.matches?.('input,select,textarea'))return;let k=e.key.toLowerCase();if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright','e','q','r','escape',' '].includes(k))e.preventDefault();if(e.repeat)return;if(k==='escape'){togglePause();return}if(runPlatform==='mobile')return;if(k==='r'&&runType==='standard'&&['playing','dead','paused'].includes(mode)){resetFloor();return}if(k==='e'){interact();return}if(k==='q'){startReload();return}if(mode==='playing')keys.add(k)});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();held=false;if(mode==='playing')setMode('paused')});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')setMode('paused')});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>resize()).observe(canvas);function viewportChanged(){if(runPlatform==='mobile'&&mode==='playing'&&portrait())setMode('paused');else{touch?.reset();touchThrowPending=false;resize(true)}}window.addEventListener('resize',viewportChanged);window.addEventListener('orientationchange',viewportChanged);document.addEventListener('fullscreenchange',viewportChanged);
 // Read-only diagnostic data for procedural geometry and gameplay smoke tests.
 window.NeonTower={generateFloor:NTWorld.generateFloor,seedFor,shareCode,parseSeed,getState:()=>({mode,runType,platform:runPlatform,floor,descending,score,stats:{...stats},seed:map?.seed,runSeed,player:player?{x:player.x,y:player.y,weapon:player.wp.type,ammo:player.wp.ammo,reserve:player.wp.reserve}:null,enemy:enemy.map(e=>({x:e.x,y:e.y,type:e.type,alive:e.alive,state:e.state,hp:e.hp,maxHp:e.maxHp,heavy:e.heavy,bossKind:e.bossKind,bossName:e.bossName,shield:e.shield,stun:e.stun})),doors:map?.doors.map(d=>({...d})),windows:map?.windows.map(g=>({...g})),exit:map?.finish,entry:map?.entry,settings:{...pref},map:map?{w:map.w,h:map.h,tiles:map.tiles.map(a=>a.slice())}:null,bossAlive,bossKey:bossKey?{...bossKey}:null,exitLocked:exitLocked()})};
 if(cloudEnabled){window.addEventListener('online',()=>online.flush().catch(()=>{}));if(online.pending())online.flush().catch(()=>{})}
 NTaudio.apply(pref);resize(true);setMode('menu');updateUI(true);requestAnimationFrame(frame);
})();
