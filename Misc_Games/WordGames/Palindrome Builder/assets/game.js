'use strict';
const $=id=>document.getElementById(id), KEY='palindromeBuilder.v1.', TODAY=()=>new Date().toISOString().slice(0,10), DUR=180, levels=['easy','medium','hard'];
const get=(k,f)=>{try{const s=localStorage.getItem(KEY+k);return s?JSON.parse(s):f}catch{return f}}, save=(k,v)=>{try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}};
const normalize=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const tileWords=s=>String(s).replace(/[’]/g,"'").match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu)||[];
const pal=s=>{let n=normalize(s);return !!n&&n===n.split('').reverse().join('')};
const sig=s=>tileWords(s).map(w=>w.toLowerCase()).sort().join('|');
const hash=s=>{let h=2166136261;for(let c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function seeded(s){let a=hash(s);return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let options={dark:false,sounds:true,music:false,...get('options',{})}, mode='practice',level=get('level','easy'), run=null, current=null, chosen=null, recordTab='local',lastUpload=get('pendingUpload',null),confirmAction=null,weekQueue=[];
if(!levels.includes(level))level='easy';
let ac=null;
const MUSIC_TRACKS=["01-glass-tide.mp3","02-distant-horizon.mp3","03-blue-hour.mp3"];
let musicPlayer=null,musicQueue=[],lastTrack=null;
function audio(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return null}}if(ac.state==='suspended')ac.resume().catch(()=>{});return ac}
function tone(freq,dur=.09,delay=0,vol=.026,type='sine'){let c=audio();if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.03)}
function sound(type='tap'){if(!options.sounds)return;if(type==='good'){[523,659,784,1047].forEach((f,i)=>tone(f,.2,i*.065,.04))}else if(type==='wrong'){tone(190,.13,0,.035,'triangle');tone(143,.17,.07,.025,'triangle')}else if(type==='hint'){tone(440,.12);tone(660,.14,.08)}else tone(390,.045,0,.02,'triangle')}
function nextTrack(){
 if(!options.music||!musicPlayer)return;
 if(!musicQueue.length){musicQueue=shuffle(MUSIC_TRACKS);if(musicQueue.length>1&&musicQueue[0]===lastTrack)musicQueue.push(musicQueue.shift())}
 lastTrack=musicQueue.shift();musicPlayer.src='assets/music/'+lastTrack;
 musicPlayer.play().catch(()=>{});
}
function music(){
 if(!options.music){if(musicPlayer)musicPlayer.pause();return}
 if(!musicPlayer){
  musicPlayer=new Audio();musicPlayer.volume=.55;musicPlayer.preload='none';
  musicPlayer.addEventListener('ended',nextTrack);
  // On a playback error, wait for an explicit user action instead of retrying in a loop.
  musicPlayer.addEventListener('error',()=>{musicPlayer.pause();musicPlayer.removeAttribute('src');musicPlayer.load()});
 }
 if(!musicPlayer.getAttribute('src'))nextTrack();else if(musicPlayer.paused)musicPlayer.play().catch(()=>{})
}
document.addEventListener('pointerdown',()=>{if(options.music&&(!musicPlayer||musicPlayer.paused))music()});
document.addEventListener('keydown',()=>{if(options.music&&(!musicPlayer||musicPlayer.paused))music()});
function applySettings(){document.body.classList.toggle('dark',options.dark);for(const k of ['dark','sounds','music'])$(k).checked=!!options[k];save('options',options)}
for(const k of ['dark','sounds','music'])$(k).addEventListener('change',()=>{options[k]=$(k).checked;applySettings();if(k==='music')music()});
delete options.fresh;
applySettings();
function setControls(){document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});document.querySelectorAll('[data-level]').forEach(b=>{b.classList.toggle('active',b.dataset.level===level);b.setAttribute('aria-pressed',String(b.dataset.level===level))});$('newRun').textContent=mode==='daily'?'Daily puzzle':'New game';$('timeLabel').textContent=mode==='timed'?'Time left':'Time';$('solvedLabel').textContent=mode==='daily'?'Solved':'Solved';$('finishRun').hidden=mode==='daily'}
function records(){return get('records',[])}
function bestScore(m=mode,l=level){return Math.max(0,...records().filter(x=>x.mode===m&&x.level===l&&(m!=='daily'||x.day===TODAY())).map(x=>x.score))}
function addRecord(){if(!run||run.recorded||!run.score||!run.solved)return;run.recorded=true;let v={id:run.id,mode,level,day:run.day,score:run.score,solved:run.solved,seconds:mode==='timed'?Math.min(DUR,Math.floor((Date.now()-run.started)/1000)):Math.max(0,Math.floor((Date.now()-run.started)/1000)),date:new Date().toISOString()};let r=records().filter(x=>x.id!==v.id);r.push(v);save('records',r.sort((a,b)=>b.score-a.score).slice(0,240));lastUpload=v;save('pendingUpload',v);updateStats();return v}
function dailyKey(day=TODAY(),l=level){return 'daily.'+day+'.'+l}
function persist(){if(mode==='daily'&&run&&current)save(dailyKey(run.day,level),{run,current})}
const dailyOrders=Object.fromEntries(levels.map(l=>[l,DAILY_POOLS[l]]));
function dailyPuzzle(day,l){const order=dailyOrders[l],dayIndex=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);return PUZZLES[l][order[((dayIndex%order.length)+order.length)%order.length]]}
function interleaved(list){
 const groups=new Map();for(const x of shuffle(list)){const k=x.family||x.s;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
 const result=[];let prior=null;while(groups.size){let keys=shuffle([...groups.keys()]);if(keys.length>1&&keys[0]===prior)keys.push(keys.shift());for(const k of keys){const group=groups.get(k);result.push(group.pop());prior=k;if(!group.length)groups.delete(k)}}return result.reverse()
}
function nextPuzzle(){if(mode==='daily')return dailyPuzzle(run.day,level);if(!weekQueue.length)weekQueue=interleaved(PUZZLES[level]);return weekQueue.pop()}
function newPuzzle(){
 current={puzzle:nextPuzzle(),slots:[],bank:[],locked:[],hints:0,wrong:0,started:Date.now(),state:'playing',points:0,alternative:false,attempt:''};run.round++;let w=tileWords(current.puzzle.s);
 current.words=w.map((word,i)=>({id:i,word:/^i(?:'|$)/i.test(word)?'I'+word.slice(1).toLowerCase():word.toLowerCase()}));current.slots=w.map(()=>null);current.bank=shuffle(w.map((_,i)=>i),mode==='daily'?seeded(run.day+':'+level+':tiles'):Math.random);
 // A random tile order should not already be a palindrome, even if it
 // is a different valid solution. Use reproducible reshuffles for daily play.
 const reroll=mode==='daily'?seeded(run.day+':'+level+':reroll'):Math.random;
 for(let tries=0;tries<24&&pal(current.bank.map(id=>current.words[id].word).join(' '));tries++)current.bank=shuffle(current.bank,reroll);
 chosen=null;persist();render();setMessage('Tap or drag the words into order.')
}
function start(m=mode,l=level){
 mode=m;level=l;save('level',level);weekQueue=[];chosen=null;setControls();
 if(mode==='daily'){let saved=get(dailyKey(),null);if(saved&&saved.run&&saved.current){run=saved.run;current=saved.current;
 if(run.ended||current.state!=='playing'||current.puzzle.s===dailyPuzzle(run.day,level).s){render();return}
 run.round=0;newPuzzle();current.started=run.started;persist();return}}
 const now=Date.now();run={id:(crypto.randomUUID?crypto.randomUUID():String(now)+'-'+Math.random().toString(36).slice(2)),started:now,day:TODAY(),round:0,solved:0,score:0,ended:false,recorded:false};newPuzzle()
}
function active(){return current&&current.state==='playing'&&!run.ended}
function canChange(){if(!run||run.ended||mode==='daily')return false;return current&&(current.slots.some(x=>x!==null)||run.solved>0||mode==='timed'||current.wrong||current.hints)}
function confirmChange(m,l){const action=()=>{const record=(mode==='timed'||mode==='practice')?addRecord():null;start(m,l);maybePromptScore(record)};if(canChange()){ask('Start a new game?','Your current run will end and its score will be saved.',action)}else action()}
function ask(title,body,action){$('confirmTitle').textContent=title;$('confirmText').textContent=body;confirmAction=action;$('confirm').showModal()}
$('yesConfirm').onclick=()=>{$('confirm').close();let f=confirmAction;confirmAction=null;f?.()};$('cancelConfirm').onclick=()=>$('confirm').close();
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode)confirmChange(b.dataset.mode,level)});
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{if(level!==b.dataset.level)confirmChange(mode,b.dataset.level)});
$('newRun').onclick=()=>confirmChange(mode,level);
function updateStats(){if(!run)return;let s=Math.max(0,Math.floor((Date.now()-run.started)/1000));if(mode==='daily'&&current.state!=='playing')s=current.elapsed??s;if(run.ended&&run.finalElapsed!=null)s=run.finalElapsed;let t=mode==='timed'?Math.max(0,DUR-s):s;$('timer').textContent=fmt(t);$('timer').classList.toggle('time-low',mode==='timed'&&t<=20);$('score').textContent=run.score.toLocaleString();$('solved').textContent=run.solved;$('best').textContent=bestScore().toLocaleString()}
function setMessage(m,type=''){$('message').textContent=m;$('message').classList.toggle('error',type==='error')}
function renderTiles(){
 const ans=$('answer'),bank=$('bank');ans.replaceChildren();bank.replaceChildren();
 current.slots.forEach((id,i)=>{let b=document.createElement('button');b.className='slot'+(id!==null?' filled':'')+(current.locked.includes(i)?' locked':'')+(chosen===i?' selected':'');b.dataset.slot=i;if(id!==null){b.dataset.tile=id;b.textContent=current.words[id].word;b.setAttribute('aria-label','Position '+(i+1)+': '+b.textContent+(current.locked.includes(i)?', locked':' — tap to remove'))}else{b.textContent=i+1;b.setAttribute('aria-label','Empty position '+(i+1))}b.disabled=current.locked.includes(i);ans.appendChild(b)});
 for(let id of current.bank){const b=document.createElement('button');b.className='tile';b.dataset.tile=id;b.textContent=current.words[id].word;b.setAttribute('aria-label','Place '+b.textContent);bank.appendChild(b)}
 $('fillCount').textContent=current.slots.filter(x=>x!==null).length+'/'+current.words.length;$('check').disabled=current.slots.includes(null);$('hint').disabled=current.locked.length===current.slots.length;$('clear').disabled=!current.slots.some((v,i)=>v!==null&&!current.locked.includes(i));$('shuffle').disabled=current.bank.length<2;
}
function resultView(){
 const ended=run.ended && mode!=='daily';
 $('resultIcon').textContent=ended?'◆':current.state==='solved'?'✓':'↔';
 $('resultTitle').textContent=ended?(mode==='timed'?'Run complete!':'Practice complete!'):current.state==='solved'?'Palindrome complete!':'Puzzle skipped';
 $('solution').textContent=ended?run.score.toLocaleString()+' points':current.alternative?current.attempt:current.puzzle.s;
 const s=normalize(current.alternative?current.attempt:current.puzzle.s);$('mirror').textContent=ended?'':s.toUpperCase()+'  ↔';
 $('resultDetail').textContent=ended?run.solved+' solved · '+(run.round-run.solved)+' not solved':current.state==='solved'?'+'+current.points+' points · '+fmt(current.elapsed)+' · '+current.hints+' hint'+(current.hints===1?'':'s')+(current.alternative?' · Alternative solution accepted':''):'The original solution is shown above.';
 let next=$('next');next.hidden=mode==='daily';next.textContent=ended?'Play again ›':'Next puzzle ›';$('endFromResult').hidden=mode==='daily'||ended;
 if(mode==='daily'){ $('resultDetail').textContent+=' · New puzzle tomorrow.';}updateResultSubmit()
}
function render(){
 setControls();updateStats();$('roundLabel').textContent=mode==='daily'?'DAILY · '+run.day:'PUZZLE '+run.round;$('wordCount').textContent=current.words.length+' words';$('prompt').textContent=active()?'Build the palindrome':run.ended&&mode!=='daily'?'Final score':'Solution';$('playArea').hidden=!active();$('resultArea').hidden=active();if(active())renderTiles();else resultView();
}
function moveTile(id,target){
 if(!active())return;let from=current.slots.indexOf(id);if(from>=0&&current.locked.includes(from))return;
 if(target===null){if(from<0)return;current.slots[from]=null;current.bank.push(id)}else{
  if(target<0||target>=current.slots.length||current.locked.includes(target)||from===target)return;
  let old=current.slots[target];if(from>=0)current.slots[from]=old;else{current.bank=current.bank.filter(x=>x!==id);if(old!==null)current.bank.push(old)}
  current.slots[target]=id;
 }
 chosen=null;persist();renderTiles();sound();setMessage(current.slots.includes(null)?'Keep building your sentence.':'All tiles placed. Check your answer!')
}
let suppressClick=false,drag=null;
function handleClick(e){if(suppressClick){suppressClick=false;return}if(!active())return;let el=e.target.closest('[data-tile],[data-slot]');if(!el||el.disabled)return;let i=el.hasAttribute('data-slot')?+el.dataset.slot:null,id=el.hasAttribute('data-tile')?+el.dataset.tile:null;
 if(i!==null){if(id===null){chosen=chosen===i?null:i;renderTiles();return}if(chosen!==null&&chosen!==i){moveTile(id,chosen);return}moveTile(id,null);return}
 const target=chosen!==null?chosen:current.slots.indexOf(null);if(target>=0)moveTile(id,target)
}
$('answer').onclick=handleClick;$('bank').onclick=handleClick;
function clearDrag(){if(!drag)return;drag.ghost?.remove();drag.el?.classList.remove('dragging');document.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'));drag=null}
function down(e){if(!active()||e.button!==0)return;const el=e.target.closest('[data-tile]');if(!el||el.disabled)return;drag={id:+el.dataset.tile,el,x:e.clientX,y:e.clientY,pid:e.pointerId,moving:false};try{el.setPointerCapture(e.pointerId)}catch{}}
function move(e){if(!drag||e.pointerId!==drag.pid)return;if(!drag.moving&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){drag.moving=true;drag.ghost=drag.el.cloneNode(true);drag.ghost.className='tile ghost';drag.ghost.removeAttribute('id');drag.ghost.tabIndex=-1;document.body.append(drag.ghost);drag.el.classList.add('dragging')}if(!drag.moving)return;e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';document.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'));const under=document.elementFromPoint(e.clientX,e.clientY),slot=under?.closest('.slot'),bank=under?.closest('.bank');if(slot&&!slot.disabled)slot.classList.add('drop');else if(bank)bank.classList.add('drop')}
function up(e){if(!drag||e.pointerId!==drag.pid)return;let d=drag;if(d.moving){e.preventDefault();const el=document.elementFromPoint(e.clientX,e.clientY),slot=el?.closest('.slot'),bank=el?.closest('.bank');clearDrag();suppressClick=true;setTimeout(()=>suppressClick=false,250);if(slot&&!slot.disabled)moveTile(d.id,+slot.dataset.slot);else if(bank)moveTile(d.id,null)}else clearDrag()}
$('answer').addEventListener('pointerdown',down);$('bank').addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',clearDrag);
$('shuffle').onclick=()=>{if(active()){current.bank=shuffle(current.bank);persist();renderTiles();sound()}};
$('clear').onclick=()=>{if(!active())return;current.slots.forEach((id,i)=>{if(id!==null&&!current.locked.includes(i)){current.bank.push(id);current.slots[i]=null}});chosen=null;persist();renderTiles();setMessage('Try a new arrangement.');sound()};
$('hint').onclick=()=>{if(!active())return;let i=current.slots.findIndex((id,i)=>!current.locked.includes(i)&&(id===null||current.words[id].word!==current.words[i].word));if(i<0)i=current.slots.findIndex((id,i)=>!current.locked.includes(i));if(i<0)return;let want=current.words[i].word;let id=current.slots[i];if(id===null||current.words[id].word!==want){id=current.words.find(x=>x.word===want&&!current.locked.some(k=>current.slots[k]===x.id)).id;moveTile(id,i)}current.locked.push(i);current.hints++;chosen=null;persist();renderTiles();sound('hint');setMessage('One correct word locked in. −50 points.')};
function currentString(){return current.slots.map(id=>current.words[id].word).join(' ')}
function complete(solved){
 if(mode==='timed'&&!run.ended&&Date.now()-run.started>=DUR*1000){endRun();return;}if(!active())return;current.elapsed=Math.max(0,Math.floor((Date.now()-current.started)/1000));current.state=solved?'solved':'skipped';if(solved){current.points=Math.max(10,100+25*current.words.length+Math.max(0,100-2*current.elapsed)-50*current.hints-15*current.wrong);run.score+=current.points;run.solved++;sound('good')}else sound('wrong');
 let record=null;if(mode==='daily'){run.ended=true;run.finalElapsed=current.elapsed;record=addRecord()}persist();render();maybePromptScore(record)
}
$('check').onclick=()=>{if(!active()||current.slots.includes(null))return;let s=currentString();if(pal(s)){current.attempt=s[0].toUpperCase()+s.slice(1)+'.';current.alternative=normalize(s)!==normalize(current.puzzle.s)||sig(s)!==sig(current.puzzle.s)||tileWords(s).map(w=>w.toLowerCase()).join('|')!==tileWords(current.puzzle.s).map(w=>w.toLowerCase()).join('|');complete(true)}else{current.wrong++;persist();sound('wrong');setMessage('Not quite a palindrome. Try again! −15 points.','error');$('answer').classList.remove('shake');void $('answer').offsetWidth;$('answer').classList.add('shake')}};
$('skip').onclick=()=>{if(!active())return;if(mode==='daily')ask('Skip today’s puzzle?','This uses your daily attempt. You can play a different difficulty.',()=>complete(false));else complete(false)};
function endRun(){if(!run||run.ended)return;run.ended=true;run.finalElapsed=Math.max(0,Math.floor((Date.now()-run.started)/1000));const record=addRecord();render();maybePromptScore(record)}
$('finishRun').onclick=$('endFromResult').onclick=()=>{if(mode!=='daily'&&!run.ended)ask('End your run?','Your score will be saved.',endRun)};
$('next').onclick=()=>{if(mode==='daily')return;if(run.ended)start();else newPuzzle()};
setInterval(()=>{if(!run)return;if(mode==='timed'&&!run.ended&&Date.now()-run.started>=DUR*1000){endRun();return}updateStats()},200);
for(const [b,d] of [['helpBtn','help'],['settingsBtn','settings'],['recordsBtn','records']])$(b).onclick=()=>{if(d==='records'){ $('recordMode').value=mode;$('recordLevel').value=level;showRecords() }$(d).showModal()};
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&active()&&!document.querySelector('dialog[open]')&&!current.slots.includes(null)&&e.target.tagName!=='BUTTON')$('check').click()});
function displayRecords(rows){let el=$('recordList');el.replaceChildren();if(!rows.length){let p=document.createElement('div');p.className='records-empty';p.textContent='No scores yet.';el.append(p);return} rows.slice(0,10).forEach((r,i)=>{let row=document.createElement('div');row.className='record-row';let rank=document.createElement('strong');rank.textContent=i+1;let label=document.createElement('div');label.textContent=r.nickname||r.solved+' solved';let desc=document.createElement('small');desc.textContent=(r.nickname?r.solved+' solved · ':'')+fmt(r.seconds||0)+' · '+(r.day||'');label.append(desc);let score=document.createElement('strong');score.textContent=Number(r.score||0).toLocaleString();row.append(rank,label,score);el.append(row)})}
let requestId=0,globalApi=null;
async function connect(){if(!window.PALINDROME_FIREBASE?.projectId)throw Error('Online leaderboard not configured. Local scores work offline.');if(!globalApi)globalApi=import('./leaderboard.js').then(m=>m.connect(window.PALINDROME_FIREBASE)).catch(e=>{globalApi=null;throw e});return globalApi}
async function showRecords(){
 let id=++requestId,m=$('recordMode').value,l=$('recordLevel').value;
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===recordTab));
 $('globalSubmit').hidden=true;$('recordMessage').textContent='';
 if(recordTab==='local'){displayRecords(records().filter(r=>r.mode===m&&r.level===l&&(m!=='daily'||r.day===TODAY())).sort((a,b)=>b.score-a.score||a.seconds-b.seconds));return}
 $('recordList').replaceChildren();$('recordMessage').textContent='Loading online scores…';try{const api=await connect(),rows=await api.getScores(m,l,TODAY());if(id!==requestId)return;displayRecords(rows);$('recordMessage').textContent='';$('globalSubmit').hidden=!(lastUpload&&lastUpload.mode===m&&lastUpload.level===l&&(m!=='daily'||lastUpload.day===TODAY()));$('nick').value=get('nick','')}catch(e){if(id===requestId){$('recordMessage').textContent=e.message||'Unable to connect.'}}
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{recordTab=b.dataset.tab;showRecords()});$('recordMode').onchange=showRecords;$('recordLevel').onchange=showRecords;
// A new high score can be submitted immediately; the records dialog remains
// an optional fallback for previously deferred submissions.
let promptRecord=null,submittingId=null;
const promptedRuns=new Set(),nonQualifying=new Set();
const samePending=r=>!!r&&!!lastUpload&&r.id===lastUpload.id;
const validNickname=n=>/^[A-Za-z0-9_]{3,16}$/.test(n)&&!/(fuck|shit|cunt|bitch|nigg|fagg|asshole)/i.test(n);
const nickError='Choose a suitable 3–16 character nickname (letters, numbers, underscore).';
function updateResultSubmit(){
 const eligible=!!run?.ended&&samePending(run)&&!nonQualifying.has(run.id);
 $('resultSubmit').hidden=!eligible;
}
function qualifiesForBoard(record,rows){
 return rows.length<10||record.score>=Math.min(...rows.map(x=>Number(x.score)||0));
}
function showScorePrompt(record,verified=false){
 if(!samePending(record))return;
 if($('scorePrompt').open&&promptRecord?.id===record.id)return;
 promptedRuns.add(record.id);promptRecord=record;
 $('scorePromptTitle').textContent=verified?'High score!':'Submit your score';
 $('promptScore').textContent=record.score.toLocaleString();
 const title=s=>s.charAt(0).toUpperCase()+s.slice(1);
 $('promptRunDetail').textContent=title(record.mode)+' · '+title(record.level)+' · '+record.solved+' solved';
 $('promptIntro').textContent=verified?'You qualify for the global top ten. Enter your nickname to submit.':'Enter your nickname to submit your score to the global leaderboard.';
 $('promptNick').value=get('nick','');
 $('promptMessage').textContent='';$('laterScore').textContent='Not now';
 $('promptSubmit').textContent='Submit score';$('promptSubmit').disabled=submittingId!==null;
 if(!$('scorePrompt').open)$('scorePrompt').showModal();
}
async function maybePromptScore(record){
 if(!record||!samePending(record)||!window.PALINDROME_FIREBASE?.projectId)return;
 try{
  let timer;
  const ranking=connect().then(api=>api.getScores(record.mode,record.level,record.day));
  const rows=await Promise.race([ranking,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Leaderboard check timed out')),6500)})]).finally(()=>clearTimeout(timer));
  if(!samePending(record)||promptedRuns.has(record.id))return;
  if(!qualifiesForBoard(record,rows)){nonQualifying.add(record.id);updateResultSubmit();return}
  showScorePrompt(record,true);
 }catch{
  // If the ranking check fails, keep the score and offer direct submission
  // without claiming it made the global top ten.
  if(samePending(record)&&!promptedRuns.has(record.id))showScorePrompt(record,false);
 }
}
async function uploadPending(record,n){
 if(!samePending(record))throw Error('This score is no longer pending.');
 if(submittingId!==null)throw Error('A score is already being submitted.');
 if(!validNickname(n))throw Error(nickError);
 submittingId=record.id;
 $('submitScore').disabled=true;$('promptSubmit').disabled=true;
 try{
  const api=await connect();await api.submit(record,n);
  save('nick',n);
  if(samePending(record)){lastUpload=null;save('pendingUpload',null)}
  updateResultSubmit();
 }finally{
  submittingId=null;$('submitScore').disabled=false;$('promptSubmit').disabled=false;
 }
}
$('resultSubmit').onclick=()=>showScorePrompt(lastUpload);
$('laterScore').onclick=()=>$('scorePrompt').close();
$('scoreForm').onsubmit=async e=>{
 e.preventDefault();if(submittingId!==null)return;
 const n=$('promptNick').value.trim(),record=promptRecord;
 if(!validNickname(n)){$('promptMessage').textContent=nickError;return}
 $('promptMessage').textContent='Submitting…';
 try{
  await uploadPending(record,n);
  if(promptRecord?.id===record?.id){
   $('promptMessage').textContent='Score submitted!';
   $('promptSubmit').disabled=true;$('promptSubmit').textContent='Submitted';
   $('laterScore').textContent='Done';
  }
  if($('records').open)await showRecords();
 }catch(err){$('promptMessage').textContent='Could not submit: '+(err.message||'Connection error')}
};
$('scorePrompt').addEventListener('close',()=>{$('laterScore').textContent='Not now'});
$('submitScore').onclick=async()=>{
 if(submittingId!==null)return;
 const n=$('nick').value.trim(),record=lastUpload;
 if(!record||!validNickname(n)){$('recordMessage').textContent=nickError;return}
 $('recordMessage').textContent='Submitting…';
 try{await uploadPending(record,n);await showRecords();$('recordMessage').textContent='Score submitted.'}
 catch(e){$('recordMessage').textContent='Could not submit: '+(e.message||'Connection error')}
};
window.addEventListener('pagehide',()=>{persist()});
start();
