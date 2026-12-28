(function(){
"use strict";
const $=id=>document.getElementById(id),M=Mystery,LEVEL={very:"Very easy",easy:"Easy",normal:"Normal",hard:"Hard",difficult:"Difficult"},KEY="littleMysteries.v3.";
const Online=DailyOnline;
const range=n=>Array.from({length:n},(_,i)=>i);
function read(k,f,old=false){try{return JSON.parse(localStorage.getItem((old?"littleMysteries.v2.":KEY)+k))??f}catch{return f}}
function write(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}}
let settings={theme:"light",shade:true,mistakes:false,autoNotes:false,timer:true,music:true,sfx:true,musicVol:.35,sfxVol:.65,...read("settings",read("settings",{},true))};
let stats={solved:0,hints:0,seconds:0,best:null,days:[],assisted:0,...read("stats",read("stats",{},true))};
let rankRun=null,rankStarting=false,uploading=false,modalSerial=0;
let p,placed,notes,crosses,history=[],selected=0,tool="note",seconds=0,hints=0,finished=false,mode="random",assisted=false,isTutorial=false,walk=null,autoTimer=null,hintFocus=[],gesture=null,eraseHold=null,lastMsg="",lastErr=false;
const audio=$("music");audio.volume=settings.musicVol;let interacted=false;
const sounds={click:new Audio("assets/place.wav"),mark:new Audio("assets/mark.wav"),win:new Audio("assets/solved.wav")};
function startAudio(){interacted=true;if(settings.music&&audio.paused)audio.play().catch(()=>{})}
document.addEventListener("pointerdown",startAudio,{once:true});document.addEventListener("keydown",startAudio,{once:true});
function sound(k){if(settings.sfx){let a=sounds[k];a.volume=settings.sfxVol;a.currentTime=0;a.play().catch(()=>{})}}
function dateKey(d=new Date()){return Online.dateKey(d)}
function streak(){let days=new Set(stats.days),d=new Date(),count=0;if(!days.has(dateKey(d)))d.setUTCDate(d.getUTCDate()-1);while(days.has(dateKey(d))){count++;d.setUTCDate(d.getUTCDate()-1)}return count}
function fmt(t){return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")}
function save(){if(p)write("active",{seed:p.seed,level:p.level,location:p.location,generatorVersion:p.generatorVersion,placed,notes,crosses,seconds,hints,finished,mode,assisted,isTutorial,selected,tool,rankRun});write("settings",settings);write("stats",stats)}
function message(t="",err=false){lastMsg=t;lastErr=err;$("message").textContent=t||"Choose a person, then tap squares to make notes.";$("message").classList.toggle("error",err)}
function snapshot(){history.push({placed:[...placed],notes:[...notes],crosses:[...crosses]});if(history.length>100)history.shift()}
function resetState(){placed=Array(p.n).fill(-1);notes=Array(p.n*p.n).fill(0);crosses=Array(p.n*p.n).fill(false);history=[];selected=1;tool="note";seconds=0;hints=0;finished=false;assisted=false;hintFocus=[]}
function newGame(level="easy",m="random",seed=null,location=null,generatorVersion=4,rank=null){stopAuto();walk=null;p=M.generate(seed||(m==="daily"?"daily-"+dateKey():Date.now()+"-"+Math.random().toString(36).slice(2)),level,location,generatorVersion);mode=m;isTutorial=m==="tutorial";resetState();rankRun=rank;if(rank){settings.autoNotes=false;settings.mistakes=false}message(isTutorial?"Choose the person with the simplest clue, then mark a likely square. Hold the square to confirm.":"Select a person. Tap to make a note, hold to place.");render();save()}
function updateSettings(){document.documentElement.dataset.theme=settings.theme;$("clock").hidden=!settings.timer;audio.volume=settings.musicVol;if(!settings.music)audio.pause();else if(interacted)audio.play().catch(()=>{});$("musicToggle").textContent=settings.music?"♫ Music":"♫ Music off";save()}
function selectPerson(i){if(finished||walk)return;selected=i;if(tool!=="place")tool="note";hintFocus=[];message(p.people[i].name+" ("+p.people[i].letter+"): "+p.people[i].clues.map(c=>c.text).join(" "));render();save()}
function toolSelect(t){if(finished||walk)return;tool=t;hintFocus=[];message({note:"Tap to add or remove a letter. Hold to confirm and cross out its row and column. Drag to paint.",place:"Tap an available square to confirm the selected person.",cross:"Tap or drag to mark impossible squares.",erase:"Tap or drag to erase notes or placements. Hold Erase to clear the board."}[t]);render();save()}
// Derive automatic exclusions from confirmed characters, not from manual marks.
// This keeps overlaps, undo, moving characters and saved cases consistent.
function rowColumnExcluded(x,positions=placed){return positions.some(y=>y>=0&&y!==x&&!M.compatible(x,y,p.n))}
function getView(){if(!walk)return{placed,notes,crosses,focus:hintFocus,removed:[]};let domains=walk.idx<0?walk.trace.start:walk.trace.events[walk.idx]?.domains||walk.trace.domains;let final=walk.idx>=walk.trace.events.length,viewPlaced=domains.map(a=>a.length===1?a[0]:-1),viewNotes=Array(p.cells.length).fill(0);domains.forEach((a,i)=>{if(a.length!==1)a.forEach(x=>viewNotes[x]|=1<<i)});let step=walk.trace.events[walk.idx];return{placed:viewPlaced,notes:viewNotes,crosses:Array(p.cells.length).fill(false),focus:final?[p.solution[0],p.solution[p.killer]]:step?.focus||[],removed:step?.removed||[]}}
// A person is ready to submit if confirmed, or if their only visible note
// occupies a square by itself. Never guess between multiple candidate notes.
function submissionPositions(){
 return placed.map((position,i)=>{
  if(position>=0)return position;
  const flag=1<<i, candidates=[];
  for(let x=0;x<notes.length;x++){
   if((notes[x]&flag)&&!crosses[x]&&!placed.includes(x)&&!rowColumnExcluded(x)&&M.occupied.includes(p.cells[x].type))candidates.push(x);
  }
  return candidates.length===1&&notes[candidates[0]]===flag?candidates[0]:-1;
 });
}
function render(){
 const v=getView(),positions=walk?v.placed:submissionPositions(),all=positions.every(x=>x>=0);
 $("caseTitle").textContent=p.theme;$("caseMode").textContent=finished?"Case closed":walk?"Case walkthrough":mode==="daily"?(rankEligible()?"Ranked daily · ":"Daily practice · ")+p.seed.slice(6):isTutorial?"Training case":"Open case";$("difficultyTag").textContent=LEVEL[p.level]+" · "+p.n+"×"+p.n;$("clock").textContent=fmt(seconds);$("clock").hidden=!settings.timer;$("progress").textContent=positions.filter(x=>x>=0).length+" / "+p.n+" located";$("peopleCount").textContent=p.n+" people";
 $("objective").textContent="The victim was alone with the culprit in one room. Place everyone using the clues.";
 let global=$("globalClue");global.hidden=!p.emptyRooms.length;global.textContent=p.emptyRooms.length?"Scene evidence: The "+p.emptyRooms.map(k=>p.rooms[k]).join(" and ")+" "+(p.emptyRooms.length===1?"was":"were")+" empty.":"";
 let list=$("people");list.replaceChildren();[...range(p.n).slice(1),0].forEach(i=>{let q=p.people[i],b=document.createElement("button");b.className="person"+((walk?walk.trace.events[walk.idx]?.i===i:selected===i&&(tool==="note"||tool==="place"))?" active":"")+(v.placed[i]>=0?" done":"");b.setAttribute("aria-pressed",selected===i);b.disabled=finished||!!walk;
 let icon=document.createElement("div");icon.className="person-icon";let portrait=Art.portrait(q);portrait.className="portrait";let letter=document.createElement("span");letter.className="letter-badge";letter.textContent=q.letter;icon.append(portrait,letter);
 let info=document.createElement("div"),name=document.createElement("div"),cl=document.createElement("div");name.className="person-name";name.textContent=q.name;if(q.victim){let badge=document.createElement("span");badge.className="victim";badge.textContent="VICTIM";name.append(badge)}cl.className="clues";q.clues.forEach(c=>{let div=document.createElement("div");div.textContent=c.text[0].toUpperCase()+c.text.slice(1);cl.append(div)});info.append(name,cl);
 let status=document.createElement("span");status.className="person-status";status.textContent="✓";b.append(icon,info,status);b.onclick=()=>selectPerson(i);list.append(b)});
 renderBoard(v);
 let rooms=$("rooms");rooms.replaceChildren();p.rooms.forEach((name,i)=>{let s=document.createElement("span"),sw=document.createElement("i");sw.className="swatch";sw.style.background=Art.terrainColor(p.profiles[i].terrain,i);s.append(sw,document.createTextNode(name));rooms.append(s)});
 document.querySelectorAll("[data-tool]").forEach(b=>{b.classList.toggle("active",b.dataset.tool===tool&&!walk);b.disabled=finished||!!walk;b.setAttribute("aria-pressed",b.dataset.tool===tool&&!walk)});$("undo").disabled=!history.length||finished||!!walk;$("hint").disabled=finished||!!walk;$("solve").disabled=finished||!!walk;$("submit").disabled=!all||finished||!!walk;$("reset").disabled=!!walk||finished;
 $("instruction").textContent=walk?"Follow the deductions":finished?"Case solved":tool==="note"?"Tap to note · hold to place + cross":tool==="place"?"Tap to confirm a person":tool==="cross"?"Tap or drag to cross out":"Tap or drag to erase";
 $("walkPanel").hidden=!walk;if(walk)renderWalkControls();
}
function renderBoard(v=getView()){
 const grid=$("board");grid.className="boardgrid"+(p.n>=7?" large-grid":"");grid.style.setProperty("--n",p.n);grid.replaceChildren();let scene=Art.scene(p);scene.className="scene-art";scene.setAttribute?.("aria-hidden","true");grid.append(scene);
 function axis(t){let a=document.createElement("div");a.className="axis";a.textContent=t;grid.append(a)}
 // Labels sit in their own pointer-transparent overlay, using the best horizontal room run.
 let labels=document.createElement("div");labels.className="room-label-layer";
 for(let k=0;k<p.rooms.length;k++){
  let runs=[];for(let r=0;r<p.n;r++)for(let c=0;c<p.n;){if(p.cells[r*p.n+c].room!==k){c++;continue}let start=c;while(c<p.n&&p.cells[r*p.n+c].room===k)c++;runs.push({r,c:start,w:c-start})}
  runs.sort((a,b)=>(b.w*3-b.r*.55)-(a.w*3-a.r*.55)||a.c-b.c);let a=runs[0],label=document.createElement("span");
  label.className="room-label";label.textContent=p.rooms[k];label.style.left="calc("+a.c/p.n*100+"% + 3px)";label.style.top="calc("+a.r/p.n*100+"% + 3px)";label.style.maxWidth="calc("+a.w/p.n*100+"% - 6px)";labels.append(label)
 }
 axis("");for(let c=0;c<p.n;c++)axis(String.fromCharCode(65+c));for(let r=0;r<p.n;r++){axis(String(r+1));for(let c=0;c<p.n;c++){let x=r*p.n+c,cell=p.cells[x],blocked=!M.occupied.includes(cell.type),occupant=v.placed.indexOf(x),b=document.createElement("button");b.type="button";b.dataset.cell=x;b.className="cell r"+cell.room;
 const autoCross=!walk&&!blocked&&occupant<0&&rowColumnExcluded(x,v.placed);
 if(blocked)b.classList.add("blocked");if(autoCross){b.classList.add("auto-crossed");if(settings.shade)b.classList.add("shaded")}
 if(!walk&&occupant>=0&&settings.mistakes)b.classList.add(x===p.solution[occupant]?"correct":"wrong");if(v.focus.includes(x))b.classList.add(walk?"walk-focus":"hint-focus");if(v.removed.includes(x))b.classList.add("walk-removed");
 if(occupant>=0){let token=document.createElement("span");token.className="confirmed"+(occupant===0?" v":"");token.textContent=p.people[occupant].letter;token.style.setProperty("--pc",p.people[occupant].color);b.append(token)}
 else if(v.crosses[x]||autoCross){let cross=document.createElement("span");cross.className="crossmark"+(autoCross&&!v.crosses[x]?" automatic":"");cross.textContent="×";b.append(cross)}
 else if(v.notes[x]){let note=document.createElement("div");note.className="notes";p.people.forEach((q,i)=>{if(v.notes[x]&(1<<i)){let token=document.createElement("span");token.className="notetoken"+((walk?walk.trace.events[walk.idx]?.i===i:selected===i)?" active":"");token.textContent=q.letter;note.append(token)}});b.append(note)}
 let title=M.coord(x,p.n)+" · "+p.rooms[cell.room]+" · "+M.items[cell.type].label+(occupant>=0?" · "+p.people[occupant].name:autoCross?" · ruled out by confirmed row or column":v.crosses[x]?" · marked impossible":v.notes[x]?" · notes: "+p.people.filter((q,i)=>v.notes[x]&(1<<i)).map(q=>q.letter).join(", "):"");b.title=title;b.setAttribute("aria-label",title+(blocked?" · unavailable":""));b.disabled=finished||!!walk;
 b.onclick=e=>{if(e.detail===0&&!finished&&!walk){apply(x,tool);render();save()}};grid.append(b)}}grid.append(labels)
}
function autoClean(){if(!settings.autoNotes)return;let d=M.noteDomains(p,placed);for(let x=0;x<notes.length;x++)for(let i=0;i<p.n;i++)if(notes[x]&(1<<i)){if(placed[i]>=0||!d[i].includes(x))notes[x]&=~(1<<i)}}
function apply(x,t,paint=null,skipSnap=false){
 if(finished||walk||!Number.isInteger(x)||x<0||x>=p.cells.length)return false;let cell=p.cells[x],occupant=placed.indexOf(x),was=notes[x];hintFocus=[];let commit=()=>{if(!skipSnap)snapshot()};
 if(t==="erase"){if(occupant<0&&rowColumnExcluded(x)&&M.occupied.includes(cell.type)&&!crosses[x]){message("This cross is automatic. Move or erase the confirmed character to remove it.");return false}if(occupant<0&&!notes[x]&&!crosses[x])return false;commit();if(occupant>=0)placed[occupant]=-1;notes[x]=0;crosses[x]=false;sound("mark");message("Square cleared.");return true}
 if(t==="cross"){if(occupant<0&&M.occupied.includes(cell.type)&&rowColumnExcluded(x)&&!crosses[x]){message("This square is already ruled out by a confirmed row or column.");return false}if(occupant>=0||!M.occupied.includes(cell.type)){message("Choose an empty, usable square.",true);return false}let value=paint===null?!crosses[x]:paint;if(value===crosses[x])return false;commit();crosses[x]=value;if(value)notes[x]=0;sound("mark");message(value?"Square marked impossible.":"Impossible mark removed.");return true}
 if(!M.occupied.includes(cell.type)){message("The "+M.items[cell.type].label+" blocks this square.",true);return false}
 if(t==="note"){if(occupant<0&&rowColumnExcluded(x)){message("This row or column is already occupied. Move or erase the confirmed character first.",true);return false}if(occupant>=0){message("Use Erase to remove a confirmed placement.",true);return false}if(placed[selected]>=0){message("This person is already placed. Use Erase or Place to move them.",true);return false}let flag=1<<selected,value=paint===null?!(notes[x]&flag):paint;if(value===!!(notes[x]&flag))return false;if(value&&settings.autoNotes&&!M.noteDomains(p,placed)[selected].includes(x)){message("Automatic note elimination: that square conflicts with the clues or confirmed placements.",true);return false}commit();if(value){notes[x]|=flag;crosses[x]=false}else notes[x]&=~flag;autoClean();sound("mark");message(p.people[selected].letter+(value?" noted at ":" removed from ")+M.coord(x,p.n)+" ("+M.items[cell.type].label+").");if(submissionPositions().every(y=>y>=0))message("Everyone has a square. Submit when you are ready.");return true}
 if(occupant===selected){commit();placed[selected]=-1;sound("mark");message("Placement removed.");return true}
 if(occupant>=0){message(p.people[occupant].name+" is already there.",true);return false}
 if(placed.some((y,i)=>i!==selected&&y>=0&&!M.compatible(x,y,p.n))){message("One person per row and column.",true);return false}
 commit();placed[selected]=x;notes[x]=0;crosses[x]=false;for(let z=0;z<notes.length;z++)notes[z]&=~(1<<selected);autoClean();sound("click");
 if(settings.mistakes&&x!==p.solution[selected])message("That placement does not satisfy every clue.",true);else message("Placed "+p.people[selected].name+" at "+M.coord(x,p.n)+". Row and column crossed out.");
 if(submissionPositions().every(y=>y>=0))message("Everyone has a square. Submit when you are ready.");
 return true
}
const grid=$("board");
function pointerCell(e){let el=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-cell]");return el&&grid.contains(el)?Number(el.dataset.cell):-1}
grid.addEventListener("pointerdown",e=>{if(walk||finished||e.button!==0)return;let x=pointerCell(e);if(x<0)return;e.preventDefault();grid.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x,last:x,px:e.clientX,py:e.clientY,t:tool,paint:tool==="note"?!(notes[x]&(1<<selected)):tool==="cross"?!crosses[x]:null,drag:false,hold:false,changed:false,visited:new Set()};let g=gesture;
 if(tool==="note"||tool==="place")g.timer=setTimeout(()=>{if(gesture!==g||g.drag)return;g.hold=true;apply(x,"place");render();save()},440)
});
function paintAt(g,x){if(x<0||g.visited.has(x))return;g.visited.add(x);let before=history.length;if(!g.changed){if(apply(x,g.t,g.paint)){g.changed=true}}else apply(x,g.t,g.paint,true);if(history.length!==before||g.changed){renderBoard();save()}}
grid.addEventListener("pointermove",e=>{let g=gesture;if(!g||g.id!==e.pointerId||g.hold)return;let x=pointerCell(e);if(!g.drag&&(Math.hypot(e.clientX-g.px,e.clientY-g.py)>8||x>=0&&x!==g.x)){g.drag=true;clearTimeout(g.timer);if(g.t!=="place")paintAt(g,g.x)}if(g.drag&&g.t!=="place"&&x>=0&&x!==g.last){let a=g.last,b=x,ar=M.row(a,p.n),ac=M.col(a,p.n),br=M.row(b,p.n),bc=M.col(b,p.n),steps=Math.max(Math.abs(br-ar),Math.abs(bc-ac));for(let t=1;t<=steps;t++)paintAt(g,Math.round(ar+(br-ar)*t/steps)*p.n+Math.round(ac+(bc-ac)*t/steps));g.last=x}});
function finishGesture(e,cancel=false){let g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;clearTimeout(g.timer);if(!cancel&&!g.hold&&!g.drag)apply(g.x,g.t);if(!cancel&&g.drag&&g.t==="place")apply(pointerCell(e),"place");render();save()}
grid.addEventListener("pointerup",e=>finishGesture(e));grid.addEventListener("pointercancel",e=>finishGesture(e,true));grid.addEventListener("contextmenu",e=>e.preventDefault());
function undo(){if(!history.length||finished||walk)return;let h=history.pop();placed=h.placed;notes=h.notes;crosses=h.crosses;hintFocus=[];message("Last action undone.");render();save()}
function modal(title,html){modalSerial++;$("modalTitle").textContent=title;$("modalContent").innerHTML=html;if(!$("modal").open)$("modal").showModal()}
function close(){if(rankStarting)return;modalSerial++;if($("modal").open)$("modal").close()}$("closeModal").onclick=close;
function confirmChange(fn){if(!finished&&!walk&&((rankRun&&!rankRun.forfeit)||placed.some(x=>x>=0)||notes.some(Boolean)||crosses.some(Boolean))){modal("Leave this case?","<p>Your current case progress will be lost."+(rankEligible()?" Your ranked daily attempt will be forfeited.":"")+"</p><div class='modalButtons'><button id='confirmLeave' class='primary'>Continue</button><button id='cancelLeave'>Cancel</button></div>");$("confirmLeave").onclick=()=>{close();fn()};$("cancelLeave").onclick=close}else if(walk){modal("Leave walkthrough?","<p>Start another case?</p><div class='modalButtons'><button id='confirmLeave' class='primary'>Continue</button><button id='cancelLeave'>Cancel</button></div>");$("confirmLeave").onclick=()=>{close();fn()};$("cancelLeave").onclick=close}else fn()}
function chooseCase(){
 let cats=[...new Set(M.themes.map(t=>t.category))],options="<option value=''>Random location</option>"+cats.map(cat=>"<optgroup label='"+cat.replace(/&/g,"&amp;")+"'>"+M.themes.filter(t=>t.category===cat).map(t=>"<option value='"+t.id+"'>"+t.name+"</option>").join("")+"</optgroup>").join("");
 modal("New case","<label class='location-select'>Location<select id='locationSelect'>"+options+"</select></label>"+Object.entries(LEVEL).map(([k,v])=>"<button class='choice' data-level='"+k+"'><div><strong>"+v+"</strong><small>"+({very:"4×4 · A gentle introduction",easy:"5×5 or 6×6 · Beginner detective cases",normal:"6×6 · More relational deductions",hard:"7×7 · 7 people, fewer obvious squares",difficult:"8×8 · 8 people, interconnected clues"}[k])+"</small></div><span>›</span></button>").join(""));
 $("locationSelect").value=p.location??"";document.querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>{let level=b.dataset.level,loc=$("locationSelect").value||null;close();confirmChange(()=>newGame(level,"random",null,loc))})
}
function rankEligible(){return !!(rankRun&&!rankRun.forfeit&&!assisted&&!hints&&mode==="daily"&&p.generatorVersion===4&&p.seed==="daily-"+dateKey()&&rankRun.day===Online.dayKey())}
function markDailySeen(day){let seen=read("dailySeen",{});seen[day]=true;for(let d of Object.keys(seen))if(+d<+Online.dayKey()-40)delete seen[d];write("dailySeen",seen)}
function dailyTime(ms){return fmt(Math.floor(ms/1000))+"."+String(Math.floor(ms%1000/10)).padStart(2,"0")}
function forfeitRank(){if(rankRun&&!rankRun.forfeit){rankRun.forfeit=true;save();return true}return false}
function daily(){
 const day=Online.dayKey(),date=dateKey(),same=mode==="daily"&&p.seed==="daily-"+date&&p.generatorVersion===4;
 const seen=!!read("dailySeen",{})[day]||stats.days.includes(date)||same;
 let pending=read("dailyPending",null);
 if(pending&&pending.day!==day){write("dailyPending",null);pending=null}
 let best=read("dailyBest",{})[day];
 modal("Daily case","<p>"+date+" · Easy · Same mystery for everyone (UTC).</p><p id='dailyPersonal'></p>"+
  (same&&!finished?"<button id='dailyResume' class='primary'>Resume case</button>":"")+
  (!seen?"<label class='location-select'>Nickname<input id='dailyName' maxlength='16' autocomplete='nickname' placeholder='Your nickname'></label><p>One ranked attempt today. The timer runs continuously. Hints, walkthroughs and resets make the case practice.</p><button id='dailyRank' class='primary'>Start ranked case</button>":"<p>Today's case has already been opened on this device. You can still practice.</p>")+
  "<button id='dailyPractice'>"+(same?"Restart as practice":"Play practice")+"</button><button id='dailyBoard'>Today's leaderboard</button>"+(pending?"<button id='dailyRetry'>Retry score upload</button>":"")+"<p id='dailyStatus' role='status'></p>");
 $("dailyPersonal").textContent=best?"Your ranked time: "+dailyTime(best):"";
 if(same&&!finished)$("dailyResume").onclick=close;
 $("dailyPractice").onclick=()=>{close();confirmChange(()=>{markDailySeen(day);newGame("easy","daily","daily-"+date,null,4);message("Daily practice · no leaderboard submission.")})};
 $("dailyBoard").onclick=()=>showDailyBoard();
 if(pending)$("dailyRetry").onclick=()=>uploadPending(true);
 if(!seen){
  $("dailyName").value=read("dailyNickname","");
  $("dailyRank").onclick=()=>{
   let name=$("dailyName").value.trim(),err=Online.nameError(name);if(err){$("dailyStatus").textContent=err;return}
   close();confirmChange(()=>beginRank(day,date,name))
  }
 }
}
async function beginRank(day,date,name){
 if(rankStarting)return;
 const key="dailyReservation",saved=read(key,null),reservation=saved&&saved.day===day&&saved.name===name?saved:{day,name,runId:Online.runId()};
 write(key,reservation);write("dailyNickname",name);
 modal("Connecting","<p id='rankStatus'>Reserving your daily attempt…</p>");
 rankStarting=true;$("closeModal").disabled=true;
 try{
  const ok=await Online.reserve(day,reservation.runId,name);
  rankStarting=false;$("closeModal").disabled=false;
  if(!ok){markDailySeen(day);daily();$("dailyStatus").textContent="Your ranked attempt for today has already been used.";return}
  // Start only after Firestore has reserved this unique attempt.
  markDailySeen(day);write(key,null);close();
  newGame("easy","daily","daily-"+date,null,4,{day,name,runId:reservation.runId,startMs:Date.now(),forfeit:false});
  message("Ranked daily · fastest unassisted times are recorded.");
 }catch(error){
  rankStarting=false;$("closeModal").disabled=false;daily();$("dailyStatus").textContent="Could not start ranked play. Check your connection or play practice."
 }
}
$("modal").addEventListener("cancel",e=>{if(rankStarting)e.preventDefault()});
async function uploadPending(fromMenu=false){
 if(uploading)return;
 let result=read("dailyPending",null);if(!result)return;
 if(result.day!==Online.dayKey()){write("dailyPending",null);return}
 uploading=true;let serial=modalSerial;
 function status(text){if(modalSerial!==serial||!$("modal").open)return;let el=$(fromMenu?"dailyStatus":"rankResult");if(el)el.textContent=text}
 status("Saving ranked time…");
 try{await Online.submit(result);let current=read("dailyPending",null);if(current&&current.runId===result.runId)write("dailyPending",null);
 status("Ranked time saved!");
 }catch(e){status("Could not upload. Your time is saved here; retry from Daily case before UTC midnight.")}
 finally{uploading=false}
}
async function showDailyBoard(){
 let day=Online.dayKey(),date=dateKey();
 modal("Daily leaderboard","<p>"+date+" (UTC) · Fastest 10 times</p><div id='dailyScores' class='daily-scores' aria-live='polite'>Loading…</div><div class='modalButtons'><button id='dailyBack'>Back</button><button id='dailyRefresh'>Refresh</button></div>");
 $("dailyBack").onclick=daily;$("dailyRefresh").onclick=showDailyBoard;let serial=modalSerial;
 try{let rows=await Online.scores(day);if(serial!==modalSerial||!$("modal").open)return;let el=$("dailyScores");el.replaceChildren();if(!rows.length){el.textContent="No ranked times yet. Be the first!";return}
 rows.forEach((row,i)=>{let item=document.createElement("div");item.className="daily-score";for(let v of [String(i+1),row.name,dailyTime(row.timeMs)]){let span=document.createElement("span");span.textContent=v;item.append(span)}el.append(item)})
 }catch(e){if(serial===modalSerial&&$("modal").open)$("dailyScores").textContent="Leaderboard unavailable. Check your connection and try again."}
}

function hint(){
 if(finished||walk)return;let forfeited=forfeitRank();hints++;let d=M.deduce(p,placed);if(d.invalid||!M.countSolutions(p,placed,1).count){let candidate=placed.findIndex((x,i)=>x>=0&&M.countSolutions(p,placed.map((y,j)=>i===j?-1:y),1).count>0);
 if(candidate>=0){selected=candidate;hintFocus=[placed[candidate]];message("Recheck "+p.people[candidate].name+"’s placement. With it removed, the clues can be satisfied.",true)}else message("Some confirmed placements contradict the clues. Erase or undo them before continuing.",true);
 }else{
 let events=d.events.filter(e=>placed[e.i]<0&&e.kind!=="placement"),singles=events.filter(e=>e.domains[e.i].length===1);let event=singles.find(e=>e.i===selected)||singles[0]||events.find(e=>e.i===selected)||events[0];
 if(event){selected=event.i;tool="note";hintFocus=event.focus;message(event.text)}else message("Check each person's clues, then submit if everyone has one square.");
 }if(forfeited)message("Ranked attempt ended. "+lastMsg,lastErr);render();save()
}
function startWalk(){if(finished||walk)return;modal("Solve it for me","<p>Follow the actual deductions from the beginning. Your notes and placements will be kept separately. Following a deduction marks the case as assisted. Starting a walkthrough ends ranked eligibility.</p><p>Yellow outlines show remaining or supporting squares; red outlines show squares eliminated at that step.</p><div class='modalButtons'><button id='walkStart' class='primary'>Start walkthrough</button><button id='walkCancel'>Cancel</button></div>");$("walkStart").onclick=()=>{close();forfeitRank();walk={trace:M.deduce(p),idx:-1};hintFocus=[];message("Walkthrough mode · your own board is preserved.");render()};$("walkCancel").onclick=close}
function stopAuto(){if(autoTimer){clearInterval(autoTimer);autoTimer=null}}
function step(n){if(!walk)return;walk.idx=Math.max(-1,Math.min(walk.trace.events.length,walk.idx+n));if(walk.idx>=0){assisted=true;save()}if(walk.idx>=walk.trace.events.length)stopAuto();render()}
function renderWalkControls(){let total=walk.trace.events.length,idx=walk.idx,final=idx>=total,ev=walk.trace.events[idx];$("walkTitle").textContent=final?"Case solved":idx<0?"Start with every usable square":ev.kind[0].toUpperCase()+ev.kind.slice(1);$("walkCounter").textContent=idx<0?"Start":final?"Complete":(idx+1)+" / "+total;$("walkText").textContent=final?p.people[p.killer].name+" ("+p.people[p.killer].letter+") was the only suspect in the "+p.rooms[p.cells[p.solution[0]].room].toLowerCase()+" with "+p.people[0].name+".":idx<0?"Every person starts with every occupiable square as a possibility. Apply the clues and row/column rules to narrow them down.":ev.text;$("prevStep").disabled=idx<0;$("nextStep").disabled=final;$("autoStep").disabled=final;$("autoStep").textContent=autoTimer?"Ⅱ Pause":"▶ Auto";$("finishStep").textContent=final?"Use solution":"Finish"}
$("prevStep").onclick=()=>{stopAuto();step(-1)};$("nextStep").onclick=()=>{stopAuto();step(1)};$("autoStep").onclick=()=>{if(autoTimer){stopAuto();renderWalkControls()}else{autoTimer=setInterval(()=>step(1),2800);step(1)}};$("finishStep").onclick=()=>{if(!walk)return;if(walk.idx<walk.trace.events.length){stopAuto();walk.idx=walk.trace.events.length;assisted=true;save();render()}else{stopAuto();walk=null;placed=p.solution.slice();notes.fill(0);crosses.fill(false);assisted=true;win()}};$("exitWalk").onclick=()=>{stopAuto();walk=null;message("Returned to your own board. Your placements and notes are unchanged.");render();save()};
function submit(){if(finished||walk)return;const candidate=submissionPositions();if(candidate.some(x=>x<0))return;if(!M.validSolution(p,candidate)){modal("Check your placements","<p>The board does not satisfy every clue. Keep investigating, or use Hint for a logical next step.</p><button id='returnBoard' class='primary'>Return to board</button>");$("returnBoard").onclick=close;return}
 modal("Who was with the victim?","<p>Choose the only suspect who shared "+p.people[0].name+"’s room.</p>");p.people.slice(1).forEach((q,j)=>{let b=document.createElement("button");b.className="pickperson";b.append(Art.portrait(q),document.createTextNode(q.letter+" · "+q.name));b.onclick=()=>{if(j+1===p.killer){placed=candidate.slice();notes.fill(0);placed.forEach(x=>crosses[x]=false);win()}else{$("modalTitle").textContent="Look again";let prev=$("modalContent").querySelector(".accuseError");if(!prev){prev=document.createElement("p");prev.className="accuseError";prev.style.color="var(--danger)";$("modalContent").prepend(prev)}prev.textContent="That person was in a different room. Try again."}};$("modalContent").append(b)})
}
function win(){
 let ranked=rankEligible(),timeMs=ranked?Math.max(1000,Date.now()-rankRun.startMs):0;
 if(ranked){seconds=Math.floor(timeMs/1000);let best=read("dailyBest",{});best[rankRun.day]=Math.min(best[rankRun.day]||Infinity,timeMs);for(let d of Object.keys(best))if(+d<+rankRun.day-366)delete best[d];write("dailyBest",best);write("dailyPending",{day:rankRun.day,name:rankRun.name,runId:rankRun.runId,timeMs})}
 finished=true;sound("win");if(!isTutorial){if(assisted)stats.assisted++;else if(mode!=="daily"||!stats.days.includes(p.seed.slice(6))){stats.solved++;stats.hints+=hints;stats.seconds+=seconds;if(stats.best===null||seconds<stats.best)stats.best=seconds;if(mode==="daily")stats.days.push(p.seed.slice(6))}}message("Case closed! "+p.people[p.killer].name+" was the culprit.");render();save();modal(assisted?"Walkthrough complete":isTutorial?"Training complete":"Case closed","<div class='resultText'><h3>"+p.people[p.killer].name+"</h3><p>Was alone with "+p.people[0].name+" in the "+p.rooms[p.cells[p.solution[0]].room].toLowerCase()+".</p></div>"+(assisted?"<p>This assisted solve does not count toward your independent case record or daily streak.</p>":"<div class='statgrid'><div class='stat'><b>"+(ranked?dailyTime(timeMs):fmt(seconds))+"</b>Time</div><div class='stat'><b>"+hints+"</b>Hints</div></div>")+(ranked?"<p id='rankResult' role='status'>Saving ranked time…</p><button id='rankBoard'>Daily leaderboard</button>":"")+"<div class='modalButtons'><button class='primary' id='nextCase'>Next case</button><button id='reviewCase'>Review board</button></div>");$("nextCase").onclick=()=>{close();newGame(isTutorial?"easy":p.level,"random",null,p.location)};$("reviewCase").onclick=close;if(ranked){$("rankBoard").onclick=showDailyBoard;uploadPending()}}
function startTutorial(){confirmChange(()=>{newGame("very","tutorial","training-v3");modal("Your first case","<p>Choose a person and read their clue. Tap a square to add their small letter, or hold a square to confirm it and automatically cross out its row and column.</p><p>Only one person fits in each row and column. When everyone has one square (a single small letter or a confirmed large letter), Submit and identify the culprit.</p><p>You can use Hint at any point, or follow Solve it for me.</p><button class='primary' id='beginTraining'>Investigate</button>");$("beginTraining").onclick=close})}
function showStats(){modal("Your statistics","<div class='statgrid'><div class='stat'><b>"+stats.solved+"</b>Cases solved</div><div class='stat'><b>"+(stats.best===null?"—":fmt(stats.best))+"</b>Best time</div><div class='stat'><b>"+stats.hints+"</b>Hints on solved cases</div><div class='stat'><b>"+streak()+"</b>Daily streak</div><div class='stat'><b>"+stats.days.length+"</b>Daily cases solved</div><div class='stat'><b>"+stats.assisted+"</b>Walkthrough solves</div></div><p>Statistics are saved on this device.</p>")}
function showSettings(){let labels={shade:"Shade automatic crosses",mistakes:"Highlight incorrect placements",autoNotes:"Automatically remove impossible notes",timer:"Show timer",music:"Background music",sfx:"Sound effects"};modal("Settings","<div class='setting'><label for='theme'>Theme</label><select id='theme'><option value='light'>Light</option><option value='dark'>Dark</option></select></div>"+Object.entries(labels).map(([k,v])=>"<label class='setting'>"+v+"<input data-setting='"+k+"' type='checkbox' "+(settings[k]?"checked":"")+"></label>").join("")+"<label class='setting'>Music volume<input data-setting='musicVol' type='range' min='0' max='1' step='.05' value='"+settings.musicVol+"'></label><label class='setting'>Effects volume<input data-setting='sfxVol' type='range' min='0' max='1' step='.05' value='"+settings.sfxVol+"'></label><button id='settingsDone' class='primary'>Done</button>");$("theme").value=settings.theme;$("theme").onchange=e=>{settings.theme=e.target.value;updateSettings();render()};document.querySelectorAll("[data-setting]").forEach(b=>b.oninput=()=>{settings[b.dataset.setting]=b.type==="checkbox"?b.checked:+b.value;if(["autoNotes","mistakes"].includes(b.dataset.setting)&&b.checked)forfeitRank();if(b.dataset.setting==="autoNotes"&&settings.autoNotes)autoClean();updateSettings();render()});$("settingsDone").onclick=close}
function mini(a,other=[]){return "<div class='mini' aria-hidden='true'>"+a.map((v,i)=>{let cls=v==="×"?"no":v==="○"?"yes":v==="■"?"obj":v&&v!=="·"?"piece":"";return "<div class='"+cls+(other.includes(i)?" other":"")+"'>"+(v==="·"?"":v)+"</div>"}).join("")+"</div>"}
function card(title,description,a,other=[]){return "<div class='helpCard'><strong>"+title+"</strong>"+mini(a,other)+"<span>"+description+"</span></div>"}
function helpBody(tab){
 if(tab==="rules")return "<h3>Find the culprit</h3><p>Place each person in the scene using their clues. Exactly one suspect shares the victim's room.</p><div class='helpgrid'>"+card("One per row and column","A confirmed person rules out every other square in its row and column.",["·","×","·","×","A","×","·","×","·"])+card("Usable squares","Bare ground and seating or marked surfaces can be occupied. Solid objects and scenery cannot. Check the map key.",["■","·","·","·","A","■","·","■","·"])+"</div><h3>Scene objects</h3><div id='artLegend' class='art-legend'></div><h3>Controls</h3><p><b>Tap:</b> add or remove the selected person's small note.<br><b>Hold:</b> confirm a person with a large letter and automatically cross out every other usable square in their row and column. These crosses update when a placement is moved, erased or undone.<br><b>Drag:</b> paint notes, crosses or erasures across squares.<br><b>Place:</b> tap to confirm without holding.<br><b>Erase:</b> remove one mark or placement; hold the tool to clear the board.<br><b>Undo:</b> reverse the previous action.</p><p>Submit when every person is confirmed or has exactly one visible small letter in a square of their own. Multiple candidate squares or several letters in a square must be resolved first. Then choose the culprit. Use the Settings menu to change automatic assistance.</p><button id='helpTutorial' class='primary'>Interactive tutorial</button>";
 if(tab==="keywords")return "<div class='helpgrid'>"+
 card("Beside","An immediately neighboring square, horizontally or vertically, in the same room.",["·","○","·","○","A","·","·","○","·"],[2,5,8])+
 card("Alone","No other person can occupy that room.",["×","×","·","A","×","·","×","×","·"],[2,5,8])+
 card("Alone with","Exactly the two named people are in the room.",["×","A","·","×","B","·","×","×","·"],[2,5,8])+
 card("Empty area","No one may be in the named room.",["×","×","·","×","×","·","×","×","·"],[2,5,8])+
 card("Corner","A square touching two perpendicular room walls.",["○","·","○","·","·","·","○","·","○"])+
 card("Diagonal","The same distance across as up or down; not necessarily the same room.",["○","·","○","·","A","·","○","·","○"])+
 card("Row","A horizontal line of squares.",["·","·","·","○","○","○","·","·","·"])+
 card("Column","A vertical line of squares.",["·","○","·","·","○","·","·","○","·"])+
 card("West of A","Any square in a column left of A.",["○","○","·","○","○","A","○","○","·"])+
 card("East of A","Any square in a column right of A.",["·","○","○","A","○","○","·","○","○"])+
 card("North of A","Any square in a row above A.",["○","○","○","○","○","○","·","A","·"])+
 card("South of A","Any square in a row below A.",["·","A","·","○","○","○","○","○","○"])+
 card("Same room","Both people must be within the same room boundaries.",["A","·","·","·","B","·","·","·","·"],[2,5,8])+
 card("Different room","The two people cannot share a room.",["A","·","·","·","·","B","·","·","·"],[2,5,8])+"</div>";
 if(tab==="strategies")return "<h3>Start with direct clues</h3><div class='help-example'>"+mini(["■","·","·","○","·","·","■","·","·"])+"<p>Only one usable square remains in column A. Somebody must occupy it. Compare the clues to identify who.</p></div><h3>Reserve rows and columns</h3><div class='help-example'>"+mini(["A","A","×","B","B","×","×","×","C"])+"<p>A and B can only use the first two columns. Those columns are reserved, so C must use the third column.</p></div><h3>Eliminate intersections</h3><div class='help-example'>"+mini(["A","·","×","·","·","·","×","·","A"])+"<p>If A can occupy either marked corner, the opposite corners conflict with A in both possibilities. No other character can use those squares.</p></div><h3>Use relationships</h3><p>If a clue says A is north of B, remove any A square without a possible B square below it. Apply the same idea in reverse to B.</p><h3>Check the victim's room</h3><p>If only one suspect can share the victim's room, that suspect must be there. If a suspect is already certain to share it, exclude all others.</p><p>The walkthrough uses these deductions, not guesses.</p>";
 return "<h3>Can I guess?</h3><p>Every case has one solution and can be solved by the built-in deduction rules. You never need to guess.</p><h3>Why can't I place someone?</h3><p>Check whether another person occupies their row or column, or whether furniture blocks the square.</p><h3>What are the colored room areas?</h3><p>Each room is enclosed by heavy walls and labeled. Outdoor locations use the same room rules.</p><h3>What does Solve it for me do?</h3><p>It shows each logical deduction from a fresh board. Previous, Next, Auto and Finish let you follow at your own pace. Exit restores your own progress, or Use solution completes the case as assisted.</p><h3>Are puzzles and statistics online?</h3><p>Puzzles, settings, progress and statistics work locally. Ranked daily times use Firebase; daily practice is offline. Daily cases are generated from the date.</p>"
}
function fillMapKey(legend){
 let types=[...new Set(p.cells.map(c=>c.type))].sort((a,b)=>Number(M.occupied.includes(b))-Number(M.occupied.includes(a))||M.items[a].label.localeCompare(M.items[b].label));
 for(let t of types){let div=document.createElement("div"),c=Art.furniture(t),label=document.createElement("span");label.textContent=M.items[t].label+(M.occupied.includes(t)?" ✓":" ×");div.append(c,label);legend.append(div)}
}
function showMapKey(){modal("Scene objects","<p>✓ = usable square &nbsp; × = blocked square</p><div id='artLegend' class='art-legend'></div>");fillMapKey($("artLegend"))}
function showHelp(tab="rules"){modal("Field manual","<div class='help-tabs'>"+[["rules","Rules"],["keywords","Keywords"],["strategies","Strategies"],["faq","FAQ"]].map(([k,v])=>"<button data-help='"+k+"' class='"+(k===tab?"active":"")+"'>"+v+"</button>").join("")+"</div><div class='help-body'>"+helpBody(tab)+"</div>");document.querySelectorAll("[data-help]").forEach(b=>b.onclick=()=>showHelp(b.dataset.help));if(tab==="rules"){$("helpTutorial").onclick=()=>{close();startTutorial()};fillMapKey($("artLegend"))}}
function clearBoard(){if(finished||walk)return;modal("Clear the board?","<p>Remove all confirmed placements, notes and crosses? The timer and hints will be retained.</p><div class='modalButtons'><button id='clearYes' class='primary'>Clear</button><button id='clearNo'>Cancel</button></div>");$("clearYes").onclick=()=>{close();snapshot();placed.fill(-1);notes.fill(0);crosses.fill(false);hintFocus=[];message("Board cleared. Undo to restore it.");render();save()};$("clearNo").onclick=close}
$("newCase").onclick=chooseCase;$("daily").onclick=daily;$("stats").onclick=showStats;$("settings").onclick=showSettings;$("help").onclick=()=>showHelp();$("mapKey").onclick=showMapKey;$("hint").onclick=hint;$("solve").onclick=startWalk;$("submit").onclick=submit;$("undo").onclick=undo;$("musicToggle").onclick=()=>{settings.music=!settings.music;updateSettings()};$("reset").onclick=()=>{if(finished||walk)return;modal("Reset case?","<p>Start the same puzzle again with an empty board and reset timer?"+(rankEligible()?" This forfeits the ranked attempt.":"")+"</p><div class='modalButtons'><button class='primary' id='resetYes'>Reset</button><button id='resetNo'>Cancel</button></div>");$("resetYes").onclick=()=>{close();newGame(p.level,mode,p.seed,p.location,p.generatorVersion)};$("resetNo").onclick=close};
document.querySelectorAll("[data-tool]").forEach(b=>{let held=false;b.onclick=()=>{if(held){held=false;return}toolSelect(b.dataset.tool)};if(b.dataset.tool==="erase"){b.onpointerdown=()=>{held=false;eraseHold=setTimeout(()=>{held=true;clearBoard()},600)};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>clearTimeout(eraseHold);b.oncontextmenu=e=>e.preventDefault()}});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&!$("modal").open){e.preventDefault();undo()}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$("modal").open&&!walk&&!finished){let i=p.people.findIndex(q=>q.letter===e.key.toUpperCase());if(i>=0&&e.key.length===1)selectPerson(i)}});
let old=read("active",null);try{if(old&&old.seed){p=M.generate(old.seed,old.level,old.location??null,old.generatorVersion??3);if(old.placed.length!==p.n||old.notes.length!==p.cells.length||old.crosses.length!==p.cells.length)throw Error("invalid saved board");placed=old.placed;notes=old.notes;crosses=old.crosses;history=[];seconds=old.seconds||0;hints=old.hints||0;finished=!!old.finished;assisted=!!old.assisted;mode=old.mode||"random";isTutorial=!!old.isTutorial;selected=old.selected||0;tool=old.tool||"note";rankRun=old.rankRun||null;if(rankRun&&!finished&&!rankRun.forfeit)seconds=Math.floor(Math.max(0,Date.now()-rankRun.startMs)/1000);message(finished?"Case closed.":"Continue your case.");render()}else newGame()}catch{newGame()}
updateSettings();if(!read("welcomed",false)){write("welcomed",true);modal("Welcome, detective","<p>A new case awaits. Use small letter notes to narrow down each person's location, then submit once each person has a unique square and identify the culprit.</p><p>Play an Easy case or learn the controls with a short tutorial.</p><div class='modalButtons'><button id='welcomeTutorial'>Tutorial</button><button id='welcomeSkip' class='primary'>Play now</button></div>");$("welcomeTutorial").onclick=()=>{close();startTutorial()};$("welcomeSkip").onclick=close}
setInterval(()=>{if(!finished&&rankRun&&!rankRun.forfeit&&rankRun.day!==Online.dayKey()){forfeitRank();message("A new daily case has started. This case is now practice.");render()}if(!finished&&rankRun&&!rankRun.forfeit){seconds=Math.floor(Math.max(0,Date.now()-rankRun.startMs)/1000);$("clock").textContent=fmt(seconds);if(seconds%5===0)save()}else if(!finished&&!walk&&!document.hidden&&!$("modal").open){seconds++;$("clock").textContent=fmt(seconds);if(seconds%5===0)save()}},1000);window.addEventListener("beforeunload",save);
})();
