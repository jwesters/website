'use strict';
const SKIN_TONES=[['Fair','#f0ccaf'],['Light','#e5b895'],['Light medium','#d6a17d'],['Medium','#bf8963'],['Tan','#a97450'],['Deep tan','#8a5a40'],['Deep','#684530'],['Very deep','#4b3227']];
const DEFAULT_SKIN='#e5b895';
function hexColor(value,fallback){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():fallback}
function naturalSkin(value){
 const hex=hexColor(value,DEFAULT_SKIN),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),a=rgb(hex);
 if(a[0]-a[1]>72||a[1]<a[2]-8||a[0]<a[1]-8)return DEFAULT_SKIN;
 let best=DEFAULT_SKIN,distance=Infinity;
 for(const [,tone] of SKIN_TONES){let b=rgb(tone),d=Math.hypot(...b.map((v,i)=>v-a[i]));if(d<distance){distance=d;best=tone}}
 // Migrate arbitrary legacy RGB colours, but never display a saturated red, green or blue skin tone.
 return distance<=75?best:DEFAULT_SKIN
}
function cleanProfile(raw={}){return{shirt:hexColor(raw?.shirt,'#318f83'),ball:hexColor(raw?.ball,'#ffffff'),skin:naturalSkin(raw?.skin)}}
let course=COURSES[0],gameMode='round',players=[],activePlayer=0,profile=cleanProfile(),dailyAttempt=null,dailyOfficial=false,selectedCourse=0,pendingResult=null,celebrationUntil=0,courseRecords={},customHoles=[],studioReturn=false;
const playerColors=['#fffef3','#fbd36d','#74dcff','#fca2d8'];
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function initializeModes(){profile=cleanProfile(storage.get('profile',{}));storage.set('profile',profile);courseRecords=storage.get('courseRecordsV2',{});customHoles=storage.get('customHolesV2',[]);try{let uri=new URL(location.href),seed=uri.searchParams.get('seed');if(seed){course=randomCourse(seed.slice(0,64));gameMode='round'}}catch{}}
function bestFor(i){return courseRecords[course.id]?.holes?.[i]??null}
function recordHole(i,n){if(gameMode!=='round')return;const row=courseRecords[course.id]??={holes:{},round:null};if(row.holes[i]==null||n<row.holes[i])row.holes[i]=n;if(scores.every(Number.isFinite)){let total=scores.reduce((a,b)=>a+b,0);if(row.round==null||total<row.round)row.round=total}storage.set('courseRecordsV2',courseRecords)}
function resetPlayers(count){players=Array.from({length:count},(_,i)=>({name:'Player '+(i+1),color:playerColors[i],scores:Array(course.holes.length).fill(null),ball:null,strokes:0,previous:null,done:false,broken:[]}));activePlayer=0}
function startMode(c,kind='round',hole=0,count=1){cancelMeter();course=c;gameMode=kind;dailyOfficial=false;dailyAttempt=null;dailySubmissionMessage='';resetPlayers(kind==='multi'?count:1);scores=Array(c.holes.length).fill(null);pendingResult=null;celebrationUntil=0;load(Math.max(0,Math.min(c.holes.length-1,hole)))}
function resetMultiplayerHole(){if(gameMode!=='multi')return;activePlayer=0;for(const p of players){p.ball={x:L.tee[0],y:L.tee[1]-R,vx:0,vy:0,moving:false};p.strokes=0;p.previous=null;p.done=false;p.broken=[]}}
function storePlayer(){if(gameMode!=='multi')return;let p=players[activePlayer];p.ball={...ball};p.strokes=strokes;p.previous=previous?{...previous}:null;p.broken=[...brokenPlatforms]}
function nextPlayer(){if(gameMode!=='multi')return false;storePlayer();let j=activePlayer;for(let k=0;k<players.length;k++){j=(j+1)%players.length;if(!players[j].done){activePlayer=j;let p=players[j];ball={...p.ball,vx:0,vy:0,moving:false};strokes=p.strokes;previous=p.previous?{...p.previous}:null;brokenPlatforms=new Set(p.broken);finished=false;settle=0;shotTime=0;shotStart=null;trail=[];spin=0;angle=38;power=65;facing=1;follow=true;centerBall(true);sync();toast(p.name+' · '+p.strokes+' strokes');return true}}return false}
function holeFinished(name){if(gameMode==='multi'){let p=players[activePlayer];p.done=true;p.scores[idx]=strokes;storePlayer();if(players.some(q=>!q.done)){if(strokes===1){pendingTurn=true;celebrationUntil=t+ACE_DURATION;toast(name)}else nextPlayer();return}name='Hole '+(idx+1)+' complete'}else {scores[idx]=strokes;recordHole(idx,strokes);if(gameMode==='daily'){saveDailyLocal(strokes);if(dailyOfficial)submitDaily(strokes).catch(()=>{})}}pendingResult=name;celebrationUntil=t+(aceStart!==null?ACE_DURATION:1.05);toast(name)}
function advanceHole(){if(gameMode==='practice'||gameMode==='daily'||gameMode==='editor'){openModal(gameMode==='editor'?'editor':gameMode==='daily'||course.id.startsWith('daily-')?'daily':'courses');return}if(idx>=course.holes.length-1){openModal('courses');return}load(idx+1)}
function restartCurrent(){if(gameMode==='daily'&&dailyOfficial){toast('Official daily attempt cannot be restarted');return}if(gameMode==='multi')for(const p of players)p.scores[idx]=null;else scores[idx]=null;load(idx)}
function newRound(){startMode(course,gameMode==='multi'?'multi':'round',0,players.length)}
function scoreMarkup(type,title){let isMulti=gameMode==='multi',isSingle=gameMode==='practice'||gameMode==='editor'||gameMode==='daily';const total=scores.reduce((a,b)=>a+(b??0),0),par=course.holes.reduce((a,l)=>a+l.par,0),last=idx===course.holes.length-1;
 let html='<h2>'+escapeHTML(type==='result'?title:'Scorecard')+'</h2><div class="courseSub">'+escapeHTML(course.name)+'</div>';
 if(isMulti){let completed=players.every(p=>p.scores.every(Number.isFinite));let totals=players.map(p=>p.scores.reduce((a,b)=>a+(b??0),0));let winners=completed?players.filter((p,j)=>totals[j]===Math.min(...totals)).map(p=>p.name).join(' & '):'';html+='<div class="scoreScroll"><table class="roundTable"><thead><tr><th>Hole</th><th>Par</th>'+players.map(p=>'<th>'+escapeHTML(p.name)+'</th>').join('')+'</tr></thead><tbody>'+course.holes.map((l,j)=>'<tr><td>'+(j+1)+'</td><td>'+l.par+'</td>'+players.map(p=>'<td>'+(p.scores[j]??'—')+'</td>').join('')+'</tr>').join('')+'<tr class="totalRow"><td>Total</td><td>'+par+'</td>'+totals.map(n=>'<td>'+n+'</td>').join('')+'</tr></tbody></table></div>';if(winners)html+='<p class="winner">'+escapeHTML(winners)+' wins!</p>'}
 else if(isSingle){html+='<div class="singleScore"><span>HOLE '+(idx+1)+'</span><b>'+strokes+'</b><span>Par '+L.par+'</span></div>';if(gameMode==='daily')html+='<div id="dailyResultStatus" class="courseSub">'+(dailyOfficial?(dailySubmissionMessage||'Submitting official score…'):'Local / practice result')+'</div><div id="dailyResultList"></div>'}
 else html+='<div class="scoregrid tourScore">'+course.holes.map((l,j)=>'<div class="scorecell '+(j===idx?'current':'')+'"><b>'+(j+1)+'</b> <small>Par '+l.par+'</small><br>Score '+(scores[j]??(j===idx?strokes:'—'))+'<br><small>Best '+(bestFor(j)??'—')+'</small></div>').join('')+'</div><p class="courseSub">Total '+total+' · Course par '+par+' · Best round '+(courseRecords[course.id]?.round??'—')+'</p>';
 if(type==='result'){let label=isSingle?(gameMode==='editor'?'Back to editor':gameMode==='daily'?'Daily challenge':'Choose hole'):last?'Courses':'Next hole';html+='<div class="buttons centered"><button class="primary" data-act="next">'+label+'</button>'+(gameMode==='daily'&&dailyOfficial?'':'<button data-act="restart">Replay hole</button>')+'</div>'}else html+='<div class="buttons centered"><button data-act="close" class="primary">Back</button></div>';
 return html
}
function courseMenu(){let selected=COURSES[selectedCourse]||COURSES[0];return '<h2>Golfbound</h2><div class="coursePicker"><label>Course<select id="courseSelect">'+COURSES.map((co,i)=>'<option value="'+i+'" '+(i===selectedCourse?'selected':'')+'>'+escapeHTML(co.name)+'</option>').join('')+'</select></label><label>Practice hole<select id="holeSelect">'+selected.holes.map((h,i)=>'<option value="'+i+'">Hole '+(i+1)+' · '+escapeHTML(h.name)+' · Par '+h.par+'</option>').join('')+'</select></label><div class="menuActions"><button class="primary" data-act="playCourse">Play 18 holes</button><button data-act="practice">Practice hole</button></div><label>Local players<select id="playerCount"><option>2</option><option>3</option><option>4</option></select></label><button data-act="multiplayer">Local multiplayer</button></div><div class="menuGrid"><button data-act="daily">Daily challenge</button><button data-act="random">Random course</button><button data-act="editor">Course editor</button><button data-act="profile">Customize golfer</button></div><div class="buttons centered"><button data-act="close">Back to game</button></div>'}
function profileMenu(){return '<h2>Customize golfer</h2><div class="settingsrow">Polo colour<input type="color" id="shirtColor" value="'+profile.shirt+'"></div><div class="settingsrow">Ball colour<input type="color" id="ballColor" value="'+profile.ball+'"></div><div class="settingsrow">Skin tone<select id="skinColor" aria-label="Skin tone">'+SKIN_TONES.map(([name,hex])=>'<option value="'+hex+'" '+(profile.skin===hex?'selected':'')+'>'+name+'</option>').join('')+'</select></div><div class="buttons centered"><button data-act="saveProfile" class="primary">Save</button><button data-act="courses">Back</button></div>'}
function randomMenu(){return '<h2>Random course</h2><label class="stacked">Course seed<input id="randomSeed" maxlength="64" value="'+Math.floor(Math.random()*1e8).toString(36).toUpperCase()+'"></label><p class="courseSub">Use the same seed to replay or share a course.</p><div class="buttons centered"><button data-act="startRandom" class="primary">Play 18 holes</button><button data-act="shareSeed">Copy link</button><button data-act="courses">Back</button></div>'}
function utcDay(){return ''+Math.floor(Date.now()/86400000)}
let dailySelectedDay=null;
function dayDate(day){return new Date(Number(day)*86400000).toISOString().slice(0,10)}
function validDailySelection(day){return /^\d{5}$/.test(String(day))&&Number(day)<=Number(utcDay())&&Number(day)>=10000}
function dailyLevel(day=utcDay()){if(!validDailySelection(day))day=utcDay();let r=seeded('golfbound-daily-v2-'+day),c=COURSES[Math.floor(r()*COURSES.length)],i=Math.floor(r()*18);return {id:'daily-'+day,name:'Daily Challenge · '+dayDate(day),theme:c.theme,holes:[copyLevel(c.holes[i])],source:c.name+' · Hole '+(i+1)}}
function dailyMenu(){let today=utcDay(),day=validDailySelection(dailySelectedDay)?dailySelectedDay:today,c=dailyLevel(day),local=storage.get('daily-'+day,null),isToday=day===today,attempted=storage.get('dailyStarted-'+day,false);return '<h2>Daily challenge</h2><div class="dailyDate"><button data-act="prevDay" aria-label="Previous day">‹</button><input id="dailyDate" type="date" aria-label="Leaderboard date" max="'+dayDate(today)+'" min="'+dayDate(10000)+'" value="'+dayDate(day)+'"><button data-act="nextDay" aria-label="Next day" '+(isToday?'disabled':'')+'>›</button><button data-act="todayDay" '+(isToday?'disabled':'')+'>Today</button></div><p class="courseSub">'+escapeHTML(c.source)+' · Par '+c.holes[0].par+'</p>'+(isToday?'<label class="stacked">Leaderboard name<input id="dailyName" maxlength="16" pattern="[A-Za-z0-9_]{3,16}" value="'+escapeHTML(storage.get('dailyName','Golfer'))+'"></label>':'')+'<h3 class="dailyHeading">Top 5'+(isToday?' today':'')+'</h3><div id="dailyBoard" class="dailyList">Loading leaderboard…</div><p id="dailyStatus" class="courseSub">'+(local!=null?'Your local score: '+local:isToday?(attempted?'Official attempt already started.':'One official attempt per UTC day.'):'Past challenge · practice only.')+'</p><div class="buttons centered">'+(isToday?'<button data-act="startDaily" class="primary" '+(attempted?'disabled':'')+'>Official attempt</button>':'')+'<button data-act="practiceDaily" '+(!isToday?'class="primary"':'')+'>Practice</button><button data-act="courses">Back</button></div>'}
function selectDaily(day){if(validDailySelection(day)){dailySelectedDay=String(day);openModal('daily')}}
function saveDailyLocal(n){let k='daily-'+(dailyAttempt?.day||utcDay());let old=storage.get(k,null);if(dailyOfficial&&old==null)storage.set(k,n)}
function menuAction(a){switch(a){
case 'courses':openModal('courses');return true;
case 'playCourse':startMode(COURSES[+$('courseSelect').value],'round');return true;
case 'practice':startMode(COURSES[+$('courseSelect').value],'practice',+$('holeSelect').value);return true;
case 'multiplayer':startMode(COURSES[+$('courseSelect').value],'multi',0,+$('playerCount').value);return true;
case 'profile':openModal('profile');return true;
case 'saveProfile':profile=cleanProfile({shirt:$('shirtColor').value,ball:$('ballColor').value,skin:$('skinColor').value});storage.set('profile',profile);openModal('courses');return true;
case 'random':openModal('random');return true;
case 'startRandom':startMode(randomCourse($('randomSeed').value.trim()||'GOLFBOUND'),'round');return true;
case 'shareSeed':{let seed=$('randomSeed').value.trim()||'GOLFBOUND';let u;try{u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('seed',seed);copyText(u.href)}catch{copyText(seed)}return true}
case 'daily':dailySelectedDay=utcDay();openModal('daily');return true;
case 'prevDay':selectDaily(String(Number(dailySelectedDay||utcDay())-1));return true;
case 'nextDay':selectDaily(String(Number(dailySelectedDay||utcDay())+1));return true;
case 'todayDay':selectDaily(utcDay());return true;
case 'startDaily':beginDaily();return true;
case 'practiceDaily':startMode(dailyLevel(dailySelectedDay||utcDay()),'practice',0);return true;
case 'editor':openModal('editor');return true;
case 'studioTest':testEditor();return true;
case 'studioSave':saveEditor();return true;
case 'studioShare':shareEditor();return true;
case 'studioImport':importEditor();return true;
case 'studioNew':newEditor();return true;
case 'studioLoad':loadEditorSaved();return true;
case 'studioDelete':deleteEditorSaved();return true;
default:return false}}
function copyText(s){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(s).then(()=>toast('Copied'),()=>showShareText(s))}else showShareText(s)}
function showShareText(s){let box=$('shareText');if(!box){let p=$('panel');p.insertAdjacentHTML('beforeend','<textarea id="shareText" class="shareText" readonly></textarea>');box=$('shareText')}box.value=s;box.focus();box.select()}
function bindModeMenu(type){if(type==='courses')$('courseSelect').onchange=()=>{selectedCourse=+$('courseSelect').value;$('holeSelect').innerHTML=COURSES[selectedCourse].holes.map((h,i)=>'<option value="'+i+'">Hole '+(i+1)+' · '+escapeHTML(h.name)+' · Par '+h.par+'</option>').join('')};if(type==='daily'){let date=$('dailyDate');date.onchange=()=>{let d=Math.floor(Date.parse(date.value+'T00:00:00Z')/86400000);if(validDailySelection(String(d)))selectDaily(String(d));else date.value=dayDate(dailySelectedDay||utcDay())};loadDailyBoard('dailyBoard',dailySelectedDay||utcDay())}if(type==='editor')bindEditor();if(type==='result'&&gameMode==='daily')loadDailyBoard('dailyResultList',course.id.slice(6))}
