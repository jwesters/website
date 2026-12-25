(function(){'use strict';
const T=window.RollboundTrack,O=window.RollboundOnline,$=id=>document.getElementById(id),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),cap=s=>s[0].toUpperCase()+s.slice(1),fmt=ms=>{ms=Math.max(0,Math.round(ms));return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const prefs=new Set(['settings','nickname']),oldGet=(k,d)=>{try{return JSON.parse(localStorage.getItem('rollbound-v1-'+k))??d;}catch{return d;}};
const storage={get(k,d){try{return JSON.parse(localStorage.getItem((prefs.has(k)?'rollbound-v1-':'rollbound-v2-')+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem((prefs.has(k)?'rollbound-v1-':'rollbound-v2-')+k,JSON.stringify(v));return true;}catch{return false;}}};
const MUSIC_TRACKS=[
 {id:'drive',title:'Drive',file:'drive.mp3'},
 {id:'skyline',title:'Skyline Sprint',file:'skyline-sprint.mp3'},
 {id:'canopy',title:'Canopy Circuit',file:'canopy-circuit.mp3'},
 {id:'desert',title:'Desert Drift',file:'desert-drift.mp3'},
 {id:'frostline',title:'Frostline',file:'frostline.mp3'},
 {id:'cloud',title:'Cloud Chaser',file:'cloud-chaser.mp3'}
];
const settings={ballColor:'#ee764b',pattern:'stripe',sound:true,music:true,sfx:70,musicVolume:30,musicTrack:'shuffle',speedUnit:'kmh',...storage.get('settings',{})};
if(settings.musicTrack!=='shuffle'&&!MUSIC_TRACKS.some(t=>t.id===settings.musicTrack))settings.musicTrack='shuffle';
if(!/^#[0-9a-f]{6}$/i.test(settings.ballColor))settings.ballColor='#ee764b';if(!['solid','stripe','swirl','checker'].includes(settings.pattern))settings.pattern='stripe';
let progress=storage.get('campaign',{unlocked:oldGet('campaign',{})?.unlocked||1,levels:{}});if(!progress||!progress.levels)progress={unlocked:1,levels:{}};progress.unlocked=T.clamp(+progress.unlocked||1,1,24);
let records=storage.get('records',{});if(!records||typeof records!=='object'||Array.isArray(records))records={};
let bestEndless=storage.get('endless',{stages:0,time:0});
const modeNames={campaign:'Campaign',trial:'Time Trial',endless:'Endless',daily:'Daily Challenge',practice:'Daily Practice',custom:'Custom Track'};
const themeName=s=>s==='sky'?'Floating islands':s==='snow'?'Snowy peaks':cap(s);
let renderer=null;try{renderer=window.RollboundRenderer.webgl($('view'));}catch(e){console.warn('WebGL unavailable; activating compatibility view.',e);}
if(!renderer){$('view').hidden=true;$('fallback').hidden=false;renderer=window.RollboundRenderer.fallback($('fallback'));}
let track=T.generate(T.campaign(1)),body=T.createBody(track),game=null,paused=true,overlayKind='home',countdown=0,wallStart=null,finishMs=0,acc=0,last=performance.now(),lastHud=0,dirty=true,rendered=false,fxUntil=0,menuSerial=0,drag=null,swipeTail=null,touch=false,hiddenPause=false;
let keySet=new Set(),jumpQueued=false;
const sounds={roll:audio('roll.wav',true),hit:audio('hit.wav'),fall:audio('fall.wav'),jump:audio('tunnel.wav'),finish:audio('finish.wav'),boost:audio('finish.wav')};
function audio(name,loop=false){let a=new Audio('assets/audio/'+name);a.preload=loop?'auto':'metadata';a.loop=loop;return a;}
function play(a){try{let p=a.play();p?.catch(()=>{});}catch{}}
// Only one music element is created, and only the selected file is requested.
function createSoundtrack(){
 let media=null,selected=null,current=null,bag=[],active=false,pending=false,lastTry=-Infinity,attempt=0;
 const failed=new Set();
 const validate=id=>id==='shuffle'||MUSIC_TRACKS.some(t=>t.id===id)?id:'shuffle';
 function choose(){
  if(selected!=='shuffle')return MUSIC_TRACKS.find(t=>t.id===selected&&!failed.has(t.id))||null;
  if(!bag.length){bag=MUSIC_TRACKS.filter(t=>!failed.has(t.id)).slice();for(let i=bag.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag.length>1&&bag[0].id===current?.id)[bag[0],bag[1]]=[bag[1],bag[0]];}
  return bag.shift()||null;
 }
 function attemptPlay(force=false){
  if(!active||!media||!current||failed.has(current.id)||pending||(!media.paused&&!media.ended))return;
  const now=performance.now();if(!force&&now-lastTry<1500)return;lastTry=now;
  const stamp=++attempt;try{const p=media.play();if(p&&typeof p.then==='function'){pending=true;p.then(()=>{if(stamp===attempt){pending=false;if(!active)media.pause();}},()=>{if(stamp===attempt)pending=false;});}}catch{pending=false;}
 }
 function advance(){
  if(!media)return;const next=choose();current=next;pending=false;++attempt;lastTry=-Infinity;
  if(!next){media.pause();return;}
  media.pause();media.loop=selected!=='shuffle';media.src='assets/audio/'+next.file;
  if(active)attemptPlay(true);
 }
 function ensure(){
  if(media)return;media=new Audio();media.preload='none';
  media.onended=()=>{if(selected==='shuffle'){advance();}else if(active){try{media.currentTime=0;}catch{}attemptPlay(true);}};
  media.onerror=()=>{if(!current)return;failed.add(current.id);pending=false;++attempt;if(selected==='shuffle'&&active)advance();};
 }
 function sync(enabled,volume,mode){
  const before=active;active=!!enabled;mode=validate(mode);
  if(mode!==selected){selected=mode;bag=[];failed.clear();current=null;++attempt;pending=false;if(media)media.pause();}
  if(!active){if(media&&!media.paused)media.pause();return;}
  ensure();media.volume=T.clamp(Number(volume)||0,0,1);
  if(!current){advance();return;}
  if(failed.has(current.id)&&selected==='shuffle'){advance();return;}
  attemptPlay(!before);
 }
 return {sync};
}
const soundtrack=createSoundtrack();
function sfx(name){if(!settings.sound||!sounds[name])return;let a=sounds[name];a.volume=T.clamp(settings.sfx/100,0,1);try{a.currentTime=0;}catch{}play(a);}
function audioSync(){let active=!!game&&!paused&&game.active&&!document.hidden;soundtrack.sync(settings.music&&active,settings.musicVolume/100,settings.musicTrack);
 if(settings.sound&&active&&countdown<=0&&body.ground&&body.speed>1&&body.phase==='run'){sounds.roll.volume=T.clamp(settings.sfx/100*(.13+.48*body.speed/track.d.maxSpeed),0,1);sounds.roll.playbackRate=T.clamp(.66+body.speed/track.d.maxSpeed*.78,.65,1.5);if(sounds.roll.paused)play(sounds.roll);}else sounds.roll.pause();}
function releaseInput(){keySet.clear();jumpQueued=false;const old=drag;drag=null;swipeTail=null;const stage=$('stage');if(old&&stage.hasPointerCapture?.(old.id))stage.releasePointerCapture(old.id);$('jumpBtn').classList.remove('active');}
function draw(frameMs){if(!renderer)return;try{if(!renderer.render(track,body,settings,frameMs)){if(!$('view').hidden){$('view').hidden=true;$('fallback').hidden=false;renderer=window.RollboundRenderer.fallback($('fallback'));renderer?.render(track,body,settings);}}}catch(e){console.warn('Renderer failed, using compatibility view.',e);if(!$('view').hidden){$('view').hidden=true;$('fallback').hidden=false;renderer=window.RollboundRenderer.fallback($('fallback'));renderer?.render(track,body,settings);}}dirty=false;rendered=true;}
function modal(html,kind='menu',klass=''){paused=true;overlayKind=kind;menuSerial++;releaseInput();$('overlay').hidden=false;$('modal').className='modal '+klass;$('modal').innerHTML=html;$('message').hidden=true;$('hazard').hidden=true;$('touchButtons').hidden=true;$('touchHint').hidden=true;audioSync();dirty=true;return menuSerial;}
function closeModal(){if(!game?.active)return;paused=false;overlayKind='';$('overlay').hidden=true;releaseInput();last=performance.now();acc=0;updateHUD(true);audioSync();dirty=true;}
function button(id,fn){let a=$(id);if(a)a.onclick=fn;}
function bindMap(obj){for(let [id,fn] of Object.entries(obj))button(id,fn);}
function action(back='Back',go='Start race',id='go'){return '<div class="actions"><button id="back">'+back+'</button><button class="primary" id="'+id+'">'+go+'</button></div>';}
function message(s,small=false,seconds=1.2){let a=$('message');a.textContent=s;a.className=small?'small':'';a.hidden=!s;fxUntil=performance.now()+seconds*1000;}
function modeInfo(){if(!game)return '';if(game.mode==='campaign')return 'Level '+game.level+' / 24';if(game.mode==='endless')return 'Stage '+game.level;if(game.mode==='daily'||game.mode==='practice')return new Date(Number(game.day||O.day())*86400000).toISOString().slice(0,10);return T.code(track.spec);}
const coarsePointer=matchMedia('(pointer:coarse)'),hudNodes={};
for(const id of ['hud','trackProgress','modeLabel','trackLabel','difficultyLabel','timer','penalty','progressBar','progressText','speed','speedValue','speedUnits','boostMeter','hazard','touchButtons','touchHint'])hudNodes[id]=$(id);
function putText(id,value){const node=hudNodes[id],v=String(value);if(node.textContent!==v)node.textContent=v;}
function hide(id,value){const node=hudNodes[id];if(node.hidden!==value)node.hidden=value;}
let lastHUDGame=null,lastHUDTrack=null,oldPct=-1,oldBoost=-1;
function updateHUD(force=false){let show=!!game;hide('hud',!show);hide('trackProgress',!show);if(!show)return;
 if(force||lastHUDGame!==game||lastHUDTrack!==track){lastHUDGame=game;lastHUDTrack=track;putText('modeLabel',modeNames[game.mode].toUpperCase());putText('trackLabel',game.mode==='trial'||game.mode==='custom'?'Downhill race':modeInfo());putText('difficultyLabel',cap(track.spec.difficulty)+' · '+themeName(track.spec.theme));}
 let ms=game.active?clockMs():finishMs;putText('timer',fmt(ms));hide('penalty',!body.falls);if(body.falls)putText('penalty','+'+body.penalty+'s · '+body.falls+(body.falls===1?' fall':' falls'));
 const pct=Math.round(100*T.clamp(body.s/track.length,0,1));if(pct!==oldPct){oldPct=pct;hudNodes.progressBar.style.width=pct+'%';putText('progressText',pct+'%');}
 putText('speedValue',Math.round(body.speed*(settings.speedUnit==='mph'?2.23694:3.6)));putText('speedUnits',settings.speedUnit==='mph'?'mph':'km/h');
 const boost=body.boostTime>0?Math.round(100*T.clamp(body.boostTime/2.8,0,1))/100:0;
 if(boost!==oldBoost){if(boost>0){hudNodes.speed.classList.add('boosting');hudNodes.boostMeter.style.transform='scaleX('+boost+')';}else hudNodes.speed.classList.remove('boosting');hide('boostMeter',boost<=0);oldBoost=boost;}
 let hazard='';if(!paused&&countdown<=0&&body.phase==='run'){
  let j=track.gaps.find(x=>x.start-body.s<28&&x.end>=body.s);let f=track.branches.find(x=>x.start-body.s<37&&x.end+2>=body.s);let o=track.obstacles.find(x=>x.s-body.s<24&&x.s-body.s>=-1);let p=track.platforms.find(x=>x.start-body.s<24&&x.end>=body.s);
  if(j){let d=j.start-body.s;hazard=d<0?'CLEAR THE GAP':d<Math.max(3,body.speed*.36)?'JUMP NOW':'GAP AHEAD · '+Math.ceil(d)+' m';}else if(f)hazard='↔ SPLIT PATH · CHOOSE A SIDE';else if(o){let d=o.s-body.s;hazard=d<Math.max(2,body.speed*.27)?'JUMP OR DODGE':o.kind==='hurdle'?'LOW BARRIER AHEAD':'MOVING BARRIER AHEAD';}else if(p)hazard='↔ SLIDING PLATFORM · STAY CENTRED';else if(T.sample(track,body.s+12).type==='open')hazard='OPEN EDGE';
 }
 putText('hazard',hazard);hide('hazard',!hazard);
 const mobile=touch||coarsePointer.matches;hide('touchButtons',paused||!mobile);hide('touchHint',paused||!mobile||body.attempt>6||body.falls>0);
}
function clockMs(){let t=body.time;if(game?.ranked&&wallStart!==null)t=Math.max(t,(performance.now()-wallStart)/1000);return Math.round((t+body.penalty)*1000);}
function settingsSave(){storage.set('settings',settings);dirty=true;audioSync();}
function startRace(spec,opt={}){track=T.generate(spec);body=T.createBody(track);try{renderer?.load?.(track);}catch(e){console.warn('Track preparation will retry on the next render.',e);}game={mode:opt.mode||'trial',level:opt.level||1,active:true,ranked:!!opt.ranked,day:opt.day||null,runId:opt.runId||null,uid:opt.uid||null,name:opt.name||null,endlessSeed:opt.endlessSeed||0,total:opt.total||0,totalFalls:opt.totalFalls||0,totalStages:opt.totalStages||0};countdown=3;wallStart=null;finishMs=0;acc=0;fxUntil=0;closeModal();message('3',false,1.1);updateHUD(true);dirty=true;}
function userStart(spec,opt){if(game?.active){if(game.ranked){modal('<h2>Abandon ranked race?</h2><p>Today’s ranked attempt cannot be restarted. You may still play it unranked.</p>'+action('Keep racing','Abandon race'),'confirm');bindMap({back:closeModal,go:()=>startRace(spec,opt)});return;}if(game.mode==='endless'){modal('<h2>End this endless run?</h2><p>Your completed stages remain in your local records.</p>'+action('Keep racing','Start new race'),'confirm');bindMap({back:closeModal,go:()=>startRace(spec,opt)});return;}}startRace(spec,opt);}
function saveRecord(ms){let k=track.code,r=records[k],now=Date.now();if(!r||ms<r.time){records[k]={time:ms,falls:body.falls,mode:game.mode,difficulty:track.spec.difficulty,length:track.spec.length,theme:track.spec.theme,date:now};}else r.date=now;let entries=Object.entries(records).sort((a,b)=>b[1].date-a[1].date).slice(0,240);records=Object.fromEntries(entries);storage.set('records',records);}
function finishRace(){if(!game?.active)return;finishMs=clockMs();game.active=false;paused=true;releaseInput();audioSync();sfx('finish');saveRecord(finishMs);let med=T.medal(track,finishMs/1000),previous=null;
 if(game.mode==='campaign'){let l=game.level;previous=progress.levels[l];if(!previous||finishMs<previous.time)progress.levels[l]={time:finishMs,medal:med,falls:body.falls};progress.unlocked=Math.max(progress.unlocked,Math.min(24,l+1));storage.set('campaign',progress);}
 if(game.mode==='endless'){game.total+=finishMs;game.totalFalls+=body.falls;game.totalStages++;if(game.totalStages>bestEndless.stages||(game.totalStages===bestEndless.stages&&(!bestEndless.time||game.total<bestEndless.time))){bestEndless={stages:game.totalStages,time:game.total,falls:game.totalFalls};storage.set('endless',bestEndless);}}
 if(game.mode==='daily'&&game.ranked){let pending=storage.get('pending',{});pending[game.day]={day:game.day,uid:game.uid,name:game.name,runId:game.runId,timeMs:finishMs,falls:body.falls};storage.set('pending',pending);}
 updateHUD(true);resultMenu(med);
}
function codeBox(code=track.code){return '<div class="code"><input id="shareCode" readonly aria-label="Track seed" value="'+esc(code)+'"><button id="copyCode">Copy</button></div>'}
function bindCopy(){button('copyCode',async()=>{let el=$('shareCode'),btn=$('copyCode');try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(el.value);else{el.select();if(!document.execCommand('copy'))throw Error();}btn.textContent='Copied';}catch{el.focus();el.select();btn.textContent='Select & copy';}});}
function resultMenu(med=T.medal(track,finishMs/1000)){
 let mode=game.mode,daily=mode==='daily'&&game.ranked,pending=storage.get('pending',{})[game.day],next=mode==='campaign'&&game.level<24?'Next level':mode==='endless'?'Next stage':'Retry track';
 let html='<h2>'+(mode==='campaign'&&game.level===24?'Campaign complete!':'Finish!')+'</h2><div class="result"><div class="medal">'+med+'</div><div class="time">'+fmt(finishMs)+'</div><div class="sub" style="color:#577571">'+(daily?'Ranked daily time':cap(track.spec.difficulty)+' · '+themeName(track.spec.theme))+'</div></div><div class="result-grid"><div><small>Side falls</small><strong>'+body.falls+'</strong></div><div><small>Missed gaps</small><strong>'+body.gapMisses+'</strong></div><div><small>Speed boosts</small><strong>'+body.boostCount+'</strong></div><div><small>Penalty</small><strong>+'+body.penalty+'s</strong></div><div><small>Top speed</small><strong>'+Math.round(body.maxSpeed*(settings.speedUnit==='mph'?2.23694:3.6))+' '+(settings.speedUnit==='mph'?'mph':'km/h')+'</strong></div><div><small>'+(mode==='endless'?'Total time':'Personal best')+'</small><strong>'+fmt(mode==='endless'?game.total:records[track.code]?.time||finishMs)+'</strong></div></div>';
 if(daily){html+='<p id="submitStatus" class="status">'+(pending?'Your time is saved on this device.':'Time submitted.')+'</p>'+(pending?'<button class="wide primary" id="submit">Submit daily time</button>':'')+'<button id="dailyBoard" class="wide">View daily leaderboard</button>';}
 html+=codeBox()+'<div class="actions"><button id="mainMenu">Main menu</button>'+(!daily?'<button class="primary" id="next">'+(mode==='campaign'&&game.level===24?'Race again':next)+'</button>':'<button id="dailyPractice" class="primary">Play unranked</button>')+'</div>';
 modal(html,'results');
 bindCopy();bindMap({mainMenu:home,next:()=>{if(mode==='campaign'&&game.level<24)startRace(T.campaign(game.level+1),{mode:'campaign',level:game.level+1});else if(mode==='endless'){let g={...game};startRace(T.endless(g.endlessSeed,g.level+1),{mode:'endless',level:g.level+1,endlessSeed:g.endlessSeed,total:g.total,totalFalls:g.totalFalls,totalStages:g.totalStages});}else startRace(track.spec,{mode,level:game.level,day:game.day});},dailyBoard:()=>leaderboard(game.day,resultMenu),dailyPractice:()=>startRace(track.spec,{mode:'practice',day:game.day})});
 button('submit',()=>submitPending(game.day,$('submitStatus'),$('submit')));
}
function mainMenuButton(label,id,primary=false){return '<button id="'+id+'" '+(primary?'class="primary"':'')+'><span>'+label+'</span><span class="chevron">›</span></button>';}
function home(){let active=game?.active;
 modal('<div class="brand"><div class="brandmark" aria-hidden="true"></div><div><h1>Rollbound</h1><small>Downhill racing</small></div></div><div class="menu-list">'+(active?mainMenuButton('Resume race','resume',true):'')+mainMenuButton('Campaign','campaign',!active)+mainMenuButton('Time Trial','trial')+mainMenuButton('Daily Challenge','daily')+mainMenuButton('Endless','endless')+mainMenuButton('Custom Track','custom')+'</div><div class="menu-tools"><button id="ball">Ball</button><button id="records">Records</button><button id="settings">Settings</button><button id="help">Help</button></div>','home','home');
 bindMap({resume:closeModal,campaign:campaignMenu,trial:()=>setup('trial'),daily:dailyMenu,endless:endlessMenu,custom:()=>setup('custom'),ball:ballMenu,records:recordsMenu,settings:settingsMenu,help:helpMenu});
}
function campaignMenu(){let html='<h2>Campaign</h2><p>'+Object.keys(progress.levels).length+' / 24 levels completed</p>';
 for(let i=0;i<4;i++){html+='<div class="difficulty-row">'+cap(T.DIFFICULTIES[i])+'</div><div class="levels">';for(let j=1;j<=6;j++){let n=i*6+j,m=progress.levels[n]?.medal;html+='<button data-level="'+n+'" '+(n>progress.unlocked?'disabled':'')+(n===progress.unlocked?' class="current"':'')+'>'+n+'<small>'+(m?(m==='Finished'?'✓':m==='Gold'?'◆':m==='Silver'?'◇':'●'):'&nbsp;')+'</small></button>';}html+='</div>';}
 html+=action('Back','Level '+progress.unlocked);modal(html,'campaign');bindMap({back:home,go:()=>userStart(T.campaign(progress.unlocked),{mode:'campaign',level:progress.unlocked})});document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{let n=+b.dataset.level;userStart(T.campaign(n),{mode:'campaign',level:n});});
}
const options=(arr,val,labels=arr)=>arr.map((v,i)=>'<option value="'+esc(v)+'" '+(v===val?'selected':'')+'>'+esc(labels[i])+'</option>').join('');
function setup(mode='trial',prefill=null){let custom=mode==='custom',spec=prefill||T.normalize({seed:T.randomSeed(),difficulty:'medium',length:'standard',theme:'mountains'});
 modal('<h2>'+(custom?'Custom Track':'Time Trial')+'</h2><div class="form-grid"><label class="field">Difficulty<select id="difficulty">'+options(T.DIFFICULTIES,spec.difficulty,T.DIFFICULTIES.map(cap))+'</select></label><label class="field">Length<select id="length">'+options(Object.keys(T.LENGTHS),spec.length,['Short · 320 m','Standard · 500 m','Long · 760 m'])+'</select></label><label class="field full">Environment<select id="environment">'+options(T.THEMES,spec.theme,T.THEMES.map(themeName))+'</select></label>'+(custom?'<label class="field full">Track seed<input id="seedInput" placeholder="Paste a track code or enter any seed" maxlength="80" value="'+esc(T.code(spec))+'"></label>':'')+'</div><div class="detail"><span class="tag" id="difficultyInfo"></span><span class="tag" id="recordInfo"></span></div><button id="randomSeed" class="wide">Generate another track</button>'+codeBox(T.code(spec))+'<p id="setupStatus" class="status" hidden></p>'+action(),'setup');
 let seed=spec.seed,info=$('difficultyInfo'),record=$('recordInfo');
 function read(){return T.normalize({seed,difficulty:$('difficulty').value,length:$('length').value,theme:$('environment').value});}
 function update(fromInput=false){if(custom&&fromInput){let raw=$('seedInput').value.trim(),parsed=T.decode(raw);if(parsed){seed=parsed.seed;$('difficulty').value=parsed.difficulty;$('length').value=parsed.length;$('environment').value=parsed.theme;}else if(raw){if(/^RB[12]-/i.test(raw)){$('setupStatus').hidden=false;$('setupStatus').textContent='Use a complete RB2 code. RB1 codes belong to the original version of Rollbound.';$('go').disabled=true;return;}seed=/^\d+$/.test(raw)?Number(raw)>>>0:T.hash(raw);}}$('setupStatus').hidden=true;$('go').disabled=false;let o=read(),code=T.code(o);$('shareCode').value=code;info.textContent={easy:'Wide · low barriers',medium:'Small gaps · open edges',hard:'Wider gaps · forks',expert:'Largest gaps · narrow track'}[o.difficulty];record.textContent=records[code]?'Best '+fmt(records[code].time):'No record';}
 for(let id of ['difficulty','length','environment'])$(id).onchange=()=>{if(custom)$('seedInput').value=T.code(read());update();};
 if(custom)$('seedInput').oninput=()=>update(true);
 bindMap({back:home,go:()=>userStart(read(),{mode}),randomSeed:()=>{seed=T.randomSeed();if(custom)$('seedInput').value=T.code(read());update();}});bindCopy();update();
}
function endlessMenu(){modal('<h2>Endless</h2><p>Start on a forgiving course. Every three stages the difficulty increases. Side falls restart the current stage and add five seconds. Missed gaps only cost momentum.</p><div class="result-grid"><div><small>Best stages</small><strong>'+bestEndless.stages+'</strong></div><div><small>Best run</small><strong>'+(bestEndless.stages?fmt(bestEndless.time):'—')+'</strong></div></div>'+action('Back','Start endless'),'endless');bindMap({back:home,go:()=>{let seed=T.randomSeed();userStart(T.endless(seed,1),{mode:'endless',level:1,endlessSeed:seed});}});}
function dailyMenu(){let d=O.day(),spec=T.daily(d),pending=storage.get('pending',{}),dates=Object.keys(pending).sort().reverse();modal('<h2>Daily Challenge</h2><p>'+new Date(Number(d)*86400000).toISOString().slice(0,10)+' UTC · One ranked race per account. Everyone gets the same track.</p><div class="detail"><span class="tag">'+cap(spec.difficulty)+'</span><span class="tag">'+themeName(spec.theme)+'</span><span class="tag">500 m</span></div><label class="field" style="margin-top:13px">Leaderboard nickname<input id="nickname" maxlength="16" placeholder="3–16 letters, numbers or underscores" value="'+esc(storage.get('nickname',''))+'"></label><p class="status" id="dailyStatus" aria-live="polite"></p><button id="ranked" class="wide primary">Start ranked race</button><button id="practice" class="wide">Practice unranked</button><button id="dailyBoard" class="wide">Today’s leaderboard</button>'+(dates.length?'<button id="pending" class="wide">Submit saved daily time</button>':'')+'<button id="back" class="wide">Back</button>','daily');
 bindMap({back:home,practice:()=>userStart(spec,{mode:'practice',day:d}),dailyBoard:()=>leaderboard(d,dailyMenu),pending:()=>pendingMenu()});
 button('ranked',()=>{let name=$('nickname').value.trim();if(!validRollboundName(name)){let s=$('dailyStatus');s.textContent='Choose an appropriate nickname with 3–16 letters, digits or underscores.';s.classList.add('error');return;}
  if(pending[d]){$('dailyStatus').textContent='Today’s result is waiting to be uploaded. Submit it first.';return;}
  if(game?.active){
   modal('<h2>Start ranked race?</h2><p>Your current race will be abandoned. Ranked attempts cannot be restarted.</p>'+action('Back','Start ranked'),'confirm');bindMap({back:dailyMenu,go:()=>reserveDaily(d,spec,name)});
  }else reserveDaily(d,spec,name);
 });
}
async function reserveDaily(d,spec,name){
 modal('<h2>Connecting…</h2><p id="connectStatus" class="status">Reserving today’s ranked attempt.</p>','connecting');let serial=menuSerial;
 // Save the id before reservation; an interrupted response may be resumed using it.
 let res=storage.get('reservation',null),runId=res&&res.day===d&&res.name===name?res.runId:O.id();storage.set('reservation',{day:d,name,runId});
 try{let uid=await O.reserve(name,runId,d);if(menuSerial!==serial)return;storage.set('nickname',name);storage.set('reservation',null);storage.set('rankedStarted-'+d,true);startRace(spec,{mode:'daily',ranked:true,day:d,uid,runId,name});}
 catch(e){if(menuSerial!==serial)return;modal('<h2>Daily challenge</h2><p class="status error">'+esc(O.message(e))+'</p><div class="actions"><button id="back">Back</button><button id="practice" class="primary">Play unranked</button></div>','dailyerror');bindMap({back:dailyMenu,practice:()=>userStart(spec,{mode:'practice',day:d})});}
}
async function submitPending(d,status,btn){let pending=storage.get('pending',{}),q=pending[d];if(!q){status.textContent='No saved result for this day.';return;}if(btn)btn.disabled=true;status.classList.remove('error');status.textContent='Submitting your time…';
 try{await O.submit(q);delete pending[d];storage.set('pending',pending);status.textContent='Time submitted!';if(btn)btn.textContent='Submitted';}
 catch(e){status.textContent=O.message(e)+' Your result is still saved.';status.classList.add('error');if(btn)btn.disabled=false;}
}
function pendingMenu(){let pending=storage.get('pending',{}),days=Object.keys(pending).sort().reverse();modal('<h2>Saved daily times</h2>'+(days.length?days.map((d,i)=>'<button class="wide" data-day="'+esc(d)+'">'+esc(new Date(+d*86400000).toISOString().slice(0,10))+' · '+fmt(pending[d].timeMs)+'</button>').join(''):'<p>No pending scores.</p>')+'<p id="pendingStatus" class="status"></p><button id="back" class="wide">Back</button>','pending');document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>submitPending(b.dataset.day,$('pendingStatus'),b));button('back',dailyMenu);}
function leaderboard(d=O.day(),back=home){let serial=modal('<h2>Daily Leaderboard</h2><p>'+new Date(Number(d)*86400000).toISOString().slice(0,10)+' UTC · Fastest 10 times</p><div id="board">Loading…</div><div class="actions"><button id="back">Back</button><button id="refresh" class="primary">Refresh</button></div>','leaderboard');bindMap({back:()=>back(),refresh:()=>leaderboard(d,back)});O.board(d).then(rows=>{if(serial!==menuSerial)return;$('board').innerHTML=rows.length?'<table><thead><tr><th>Rank</th><th>Player</th><th>Time</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(r.name)+'</td><td>'+fmt(r.timeMs)+'</td></tr>').join('')+'</tbody></table>':'<p>No times submitted yet.</p>';}).catch(e=>{if(serial===menuSerial)$('board').textContent=O.message(e);});}
function ballMenu(){modal('<h2>Customize Ball</h2><div class="ball-editor"><div id="ballPreview" class="ball-preview '+settings.pattern+'"></div><div class="form-grid"><label class="field">Colour<input type="color" id="ballColor" value="'+settings.ballColor+'"></label><label class="field">Pattern<select id="pattern">'+options(['solid','stripe','swirl','checker'],settings.pattern,['Solid','Stripes','Swirl','Checker'])+'</select></label></div></div><p>Appearance only. All balls handle the same way.</p><button id="back" class="wide primary">Done</button>','ball');
 const apply=()=>{settings.ballColor=$('ballColor').value;settings.pattern=$('pattern').value;$('ballPreview').style.setProperty('--ball',settings.ballColor);$('ballPreview').className='ball-preview '+settings.pattern;settingsSave();};$('ballColor').oninput=apply;$('pattern').onchange=apply;apply();button('back',home);}
function settingsMenu(){modal('<h2>Settings</h2><div class="form-grid"><label class="field full">Speed units<select id="unit">'+options(['kmh','mph'],settings.speedUnit,['km/h','mph'])+'</select></label><label class="field">Sound volume<input id="sfx" type="range" min="0" max="100" value="'+settings.sfx+'"></label><label class="field">Music volume<input id="musicVolume" type="range" min="0" max="100" value="'+settings.musicVolume+'"></label><label class="field full">Music selection<select id="musicTrack">'+options(['shuffle',...MUSIC_TRACKS.map(t=>t.id)],settings.musicTrack,['Shuffle all six',...MUSIC_TRACKS.map(t=>t.title)])+'</select></label></div><label class="check"><input id="sound" type="checkbox" '+(settings.sound?'checked':'')+'> Sound effects</label><label class="check"><input id="music" type="checkbox" '+(settings.music?'checked':'')+'> Background music</label><button id="back" class="wide primary">Done</button>','settings');let apply=()=>{Object.assign(settings,{speedUnit:$('unit').value,sfx:+$('sfx').value,musicVolume:+$('musicVolume').value,musicTrack:$('musicTrack').value,sound:$('sound').checked,music:$('music').checked});settingsSave();updateHUD(true);};for(let id of ['unit','sfx','musicVolume','musicTrack','sound','music']){$(id).oninput=apply;$(id).onchange=apply;}button('back',()=>game?.active?pauseMenu():home());}
function recordsMenu(){let rec=Object.entries(records).sort((a,b)=>b[1].date-a[1].date).slice(0,20);modal('<h2>Your Records</h2><div class="result-grid"><div><small>Campaign cleared</small><strong>'+Object.keys(progress.levels).length+' / 24</strong></div><div><small>Endless stages</small><strong>'+bestEndless.stages+'</strong></div></div><h3>Best track times</h3>'+(rec.length?'<table><thead><tr><th>Track</th><th>Best</th></tr></thead><tbody>'+rec.map(([code,r])=>'<tr><td><b>'+esc(cap(r.difficulty))+' · '+esc(themeName(r.theme))+'</b><br><span style="font-size:10px;color:#63817a">'+esc(code)+'</span></td><td>'+fmt(r.time)+'</td></tr>').join('')+'</tbody></table>':'<p>Complete a race to save a personal best.</p>')+'<button id="back" class="wide primary">Back</button>','records');button('back',home);}
function helpMenu(){modal('<h2>How to Play</h2><p><b>Desktop:</b> <span class="kbd">A</span> <span class="kbd">D</span> or left/right steer. <span class="kbd">W</span> or up accelerates. <span class="kbd">S</span> or down brakes. <span class="kbd">Space</span> jumps. <span class="kbd">Esc</span> pauses.</p><p><b>Touch:</b> Swipe up to accelerate, down to brake, and left or right to steer. Swipe diagonally to combine speed and steering. Hold your finger after a swipe to maintain the input; lift it to coast. Quick flicks give a brief, fading input. Tap Jump with another finger to leap while steering.</p><p>Gravity accelerates your ball downhill. Brake before tight turns. On later levels, open edges and split paths can send you off the track. Jump across marked gaps and over low barriers. Faster speeds and ramps increase jump distance. Missing a gap puts you just past it at low speed, with no extra penalty. Falling off the side restarts the current level and adds <b>five seconds</b>. Collect the turquoise arrow tokens for a temporary speed boost.</p><p><b>Track sharing:</b> Copy any track code from setup or results, then paste it into Custom Track to replay the identical course.</p><p>Ranked daily races use one UTC course and allow one attempt per Firebase account. The timer continues during pauses.</p><button id="back" class="wide primary">Back</button>','help');button('back',()=>game?.active?pauseMenu():home());}
function pauseMenu(){if(!game?.active){home();return;}let ranked=game.ranked;modal('<h2>Paused</h2><p>'+esc(modeNames[game.mode])+' · '+esc(modeInfo())+(ranked?' · Ranked timer continues':'')+'</p><div class="menu-list">'+mainMenuButton('Resume race','resume',true)+(!ranked?mainMenuButton('Restart track','restart'):'')+mainMenuButton('Settings','settings')+mainMenuButton('How to play','help')+mainMenuButton('Main menu','mainMenu')+'</div>','pause');bindMap({resume:closeModal,restart:()=>{let g={...game};startRace(track.spec,{...g,day:g.day});},settings:settingsMenu,help:helpMenu,mainMenu:home});}
// A floating touch control: the initial touch is its neutral point. Both axes
// remain independent, so a diagonal swipe steers and accelerates/brakes together.
function swipeAxes(d){
 const dx=d.x-d.x0,dy=d.y-d.y0,range=d.range;
 const axis=v=>Math.sign(v)*T.clamp((Math.abs(v)-6)/Math.max(1,range-6),0,1);
 return {steer:axis(dx),gas:Math.max(0,axis(-dy)),brake:Math.max(0,axis(dy))};
}
function touchAxes(){
 if(drag){
  if(drag.touch)return swipeAxes(drag);
  // Maintain the original mouse drag behavior on desktop.
  const dx=drag.x-drag.x0,dy=drag.y-drag.y0;
  return {steer:dx/62,gas:T.clamp((-dy-10)/78,0,1),brake:T.clamp((dy-12)/75,0,1)};
 }
 if(swipeTail){
  const amount=T.clamp((swipeTail.end-performance.now())/swipeTail.duration,0,1);
  if(amount>0)return {steer:swipeTail.steer*amount,gas:swipeTail.gas*amount,brake:swipeTail.brake*amount};
  swipeTail=null;
 }
 return {steer:0,gas:0,brake:0};
}
function input(){
 let left=keySet.has('arrowleft')||keySet.has('a'),right=keySet.has('arrowright')||keySet.has('d'),up=keySet.has('arrowup')||keySet.has('w'),down=keySet.has('arrowdown')||keySet.has('s');
 let a=touchAxes(),jump=jumpQueued;jumpQueued=false;
 return {jump,steer:T.clamp((right?1:0)-(left?1:0)+a.steer,-1,1),gas:up?1:a.gas,brake:down?1:a.brake};
}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(k==='escape'){e.preventDefault();if(overlayKind==='connecting')return;if(paused&&game?.active)closeModal();else if(game?.active)pauseMenu();else if(overlayKind!=='home')home();return;}if(paused||!game?.active||e.target?.matches('input,select,textarea'))return;if(['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s',' '].includes(k)){e.preventDefault();if(k===' '&&!e.repeat&&!keySet.has(k)&&countdown<=0)jumpQueued=true;keySet.add(k);}if(k==='p')pauseMenu();});
window.addEventListener('keyup',e=>keySet.delete(e.key.toLowerCase()));
const driveSurface=$('stage');
driveSurface.addEventListener('pointerdown',e=>{
 if(paused||!game?.active||e.target.closest('button')||e.button>0||drag)return;
 const isTouch=e.pointerType==='touch'||e.pointerType==='pen';
 touch=touch||isTouch;swipeTail=null;
 drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,touch:isTouch,start:performance.now(),range:T.clamp(Math.min(driveSurface.clientWidth,driveSurface.clientHeight)*.17,48,82)};
 driveSurface.setPointerCapture?.(e.pointerId);e.preventDefault();
 if(isTouch)updateHUD();
});
driveSurface.addEventListener('pointermove',e=>{
 if(drag?.id===e.pointerId){drag.x=e.clientX;drag.y=e.clientY;e.preventDefault();}
});
driveSurface.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){d.x=e.clientX;d.y=e.clientY;}
 const now=performance.now();
 // Give a fast flick a short response even if it starts and ends between frames.
 // Sustained drags stop immediately on release for precise cornering.
 if(d.touch&&now-d.start<220&&!paused&&countdown<=0){
  const a=swipeAxes(d);
  if(Math.max(Math.abs(a.steer),a.gas,a.brake)>.15){
   const duration=180;swipeTail={...a,duration,end:now+duration};
  }
 }
});
for(let name of ['pointercancel','lostpointercapture'])driveSurface.addEventListener(name,e=>{
 if(drag?.id===e.pointerId){drag=null;swipeTail=null;}
});
const jumpButton=$('jumpBtn');
jumpButton.addEventListener('pointerdown',e=>{if(!paused&&game?.active&&countdown<=0)jumpQueued=true;jumpButton.setPointerCapture?.(e.pointerId);jumpButton.classList.add('active');e.preventDefault();e.stopPropagation();});
for(let k of ['pointerup','pointercancel','lostpointercapture'])jumpButton.addEventListener(k,()=>jumpButton.classList.remove('active'));
button('pauseBtn',pauseMenu);window.addEventListener('blur',()=>{releaseInput();if(game?.active&&!paused)pauseMenu();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&game?.active&&!paused)pauseMenu();});
window.addEventListener('resize',()=>{dirty=true;updateHUD(true);});
function tick(t){
 let rawMs=t-last,dt=T.clamp(rawMs/1000,0,.10);last=t;
 if(game?.active&&!paused){
  if(countdown>0){let before=Math.ceil(countdown);countdown=Math.max(0,countdown-dt);if(Math.ceil(countdown)!==before&&countdown>0)message(String(Math.ceil(countdown)),false,1.1);if(countdown<=0){if(wallStart===null)wallStart=performance.now();message('GO!',false,.68);acc=0;}}
  else{
   acc+=dt;let controls=acc>=1/120?input():null;while(acc>=1/120&&game.active){let ev=T.step(track,body,controls,1/120);controls.jump=false;acc-=1/120;
    if(ev.hit)sfx('hit');if(ev.jump)sfx('jump');if(ev.boost){sfx('boost');message('SPEED BOOST',true,1.0);}if(ev.gapFall){sfx('fall');message('MISSED GAP',true,.65);}if(ev.gapReset)message('BACK ON TRACK',true,.72);if(ev.fall){sfx('fall');message('FALL · +5s',true,1.15);}if(ev.reset){swipeTail=null;countdown=.95;message('RETRY',true,.92);acc=0;break;}
    if(ev.finish){finishRace();break;}
   }
  }
  if(t-lastHud>70){lastHud=t;updateHUD();audioSync();}
  if(!$('message').hidden&&t>=fxUntil&&countdown<=0)$('message').hidden=true;
  dirty=true;
 }
 if(paused&&game?.active&&game.ranked&&wallStart!==null&&t-lastHud>150){lastHud=t;$('timer').textContent=fmt(clockMs());}if(dirty||!rendered)draw(game?.active&&!paused&&countdown<=0?rawMs:undefined);requestAnimationFrame(tick);
}
if(new URLSearchParams(location.search).has('track')){let p=T.decode(new URLSearchParams(location.search).get('track'));if(p)setup('custom',p);else home();}else home();
requestAnimationFrame(tick);
})();
