(()=>{
'use strict';
const P=window.Puzzles,$=id=>document.getElementById(id),prefix='shapeFit.v1.',get=(k,d=null)=>{try{return JSON.parse(localStorage.getItem(prefix+k))??d}catch{return d}},set=(k,v)=>{try{localStorage.setItem(prefix+k,JSON.stringify(v));return true}catch{return false}},day=()=>new Date().toISOString().slice(0,10),uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=t=>{let s=Math.floor(Math.max(0,t)/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},exact=t=>fmt(t)+'.'+String(Math.floor(t%1000/10)).padStart(2,'0');
let prefs=get('prefs',{light:false,theme:'color',music:true,sfx:true,volume:.35,track:0}),currentVariant=get('variant','rotation')==='fixed'?'fixed':'rotation',S=null,selected=null,drag=null,preview=null,hint=null,paused=false,toastTimer,modalClose=null,viewToken=0,cellSize=32,trayColumns=5,anchor={x:0,y:0};
const palettes={color:['#e99958','#5fb9d3','#b4ca62','#a88ce0','#e17b8a','#61c0a1','#e5c05a','#748be4','#db8dc4','#72a8b0'],wood:['#bd8955','#c8a071','#a96645','#e1b98a','#a18260','#92664d','#d7a56d','#b5a386'],neon:['#ff6eaa','#58dbff','#aaff63','#b78cff','#ffaa44','#51f6ce','#ffed62','#8b99ff'],minimal:['#8db6b1','#8498b5','#b0a3ca','#c3a38f','#9eae7f','#bb8e99']};
function color(id){let pal=palettes[prefs.theme]||palettes.color;return id<pal.length?pal[id]: 'hsl('+Math.round((id*137.508)%360)+' 52% 60%)'}
const audio=new Audio();audio.preload='none';prefs.volume=Number.isFinite(+prefs.volume)?Math.max(0,Math.min(1,+prefs.volume)):.35;prefs.track=Number.isInteger(+prefs.track)?Math.max(0,+prefs.track)%6:0;audio.volume=prefs.volume;let audioReady=false;const trackTitles=['Soft Horizons','Quiet Rhythm','Floating Light','Evening Strings','Slow Motion','Blue Hour'],tracks=trackTitles.map((_,i)=>'assets/audio/music-'+(i+1)+'.mp3');function music(){if(!audioReady||!prefs.music){audio.pause();return}let file=tracks[prefs.track%tracks.length];if(!audio.src.endsWith(file))audio.src=file;audio.volume=prefs.volume;audio.play().catch(()=>{})}audio.addEventListener('ended',()=>{prefs.track=(prefs.track+1)%tracks.length;set('prefs',prefs);music()});document.addEventListener('pointerdown',()=>{if(!audioReady){audioReady=true;music()}},{once:true});function sound(name){if(!prefs.sfx)return;let a=new Audio('assets/audio/'+name+'.wav');a.volume=Math.min(1,prefs.volume*1.6);a.play().catch(()=>{})}
function applyPrefs(){document.body.className=(prefs.light?'light ':'')+prefs.theme;set('prefs',prefs);music();if(S)render()}
function notify(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}
function modal(title,html,close=null){cancelGesture();viewToken++;modalClose=close;$('modalTitle').textContent=title;$('modalBody').innerHTML=html;$('closeModal').hidden=false;if(!$('modal').open)$('modal').showModal()}
function closeModal(){if(!$('modal').open)return;let fn=modalClose;modalClose=null;$('modal').close();viewToken++;if(fn)fn()}
$('closeModal').onclick=closeModal;$('modal').addEventListener('cancel',e=>{e.preventDefault();closeModal()});
// Rotation deliberately keeps the original v1 localStorage keys and seed strings.
const variantName=v=>v==='fixed'?'Fixed':'Rotation';
const variantKey=(v,key)=>v==='fixed'?'fixed.'+key:key;
const activeKey=v=>variantKey(v,'active');
const statsFor=v=>get(variantKey(v,'stats'),{games:0,hints:0,time:0,best:{},campaign:{}});
const writeStats=(v,value)=>set(variantKey(v,'stats'),value);
const campaignSeed=(v,n)=>v==='fixed'?'campaign-fixed-v1-'+n:'campaign-v1-'+n;
const dailySeed=(v,date,d)=>(v==='fixed'?'daily-fixed-v1-':'daily-v1-')+date+'-'+d;
const variantOptions=v=>['fixed','rotation'].map(x=>'<option value="'+x+'"'+(x===v?' selected':'')+'>'+variantName(x)+'</option>').join('');
function dailyKey(date,d,v='rotation'){return variantKey(v,'daily.'+date+'.'+d)}
function refreshMode(){
 for(const v of ['fixed','rotation']){let b=$(v+'Mode'),active=v===currentVariant;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
 let run=get(activeKey(currentVariant));$('resumeBtn').hidden=!run||run.done;$('dailyTitle').textContent="Today's challenges · "+variantName(currentVariant);dailyCards()
}
function selectVariant(v){currentVariant=v==='fixed'?'fixed':'rotation';set('variant',currentVariant);refreshMode()}

function campaignDiff(n){return Math.min(5,Math.floor((n-1)/50))}
function clock(){if(!S)return 0;if(S.done)return S.elapsed;if(S.mode==='daily')return Math.max(0,Date.now()-S.started);return S.elapsed+(paused?0:Math.max(0,Date.now()-S.started))}
function save(){if(!S)return;let snapshot={...S,elapsed:S.mode==='daily'?S.elapsed:clock(),started:S.mode==='daily'?S.started:Date.now()};if(S.mode==='daily'){let k=dailyKey(S.date,S.diff,S.variant),old=get(k);if(old?.done&&(!snapshot.done||old.submitted&&!snapshot.submitted))return;set(k,snapshot)}else set(activeKey(S.variant),snapshot)}
function suspend(){if(!S||S.mode==='daily'||S.done||paused)return;S.elapsed=clock();paused=true;save()}
function resumeClock(){if(!S||S.mode==='daily'||S.done||!paused)return;S.started=Date.now();paused=false;save()}
function home(){cancelGesture();if(S){suspend();save()}S=null;selected=null;hint=null;paused=false;$('game').hidden=true;$('menu').hidden=false;refreshMode()}
function create(mode,diff,seed,options={},level=null,date=null,variant=currentVariant){let p=P.generate(seed,diff,options,variant);return{mode,variant,diff,seed,options,level,date,p,placements:{},rots:{},started:Date.now(),elapsed:0,done:false,hints:0,runId:uid(),ranked:false,submitted:false}}
function loadRun(state){if(!state||!state.p){notify('No saved puzzle found.');return}cancelGesture();S=state;S.variant=S.variant==='fixed'||S.p.variant==='fixed'?'fixed':'rotation';if(S.variant==='fixed')S.p.variant='fixed';currentVariant=S.variant;set('variant',currentVariant);selected=null;drag=null;hint=null;preview=null;anchor={x:0,y:0};paused=false;if(S.mode!=='daily')S.started=Date.now();const clean={};for(const piece of S.p.pieces){let q=S.placements?.[piece.id];if(q&&P.valid(S.p,clean,piece.id,q))clean[piece.id]={...q}}S.placements=clean;S.rots=S.variant==='fixed'?{}:(S.rots||{});$('menu').hidden=true;$('game').hidden=false;save();render();if(S.done)result();else if(P.solved(S.p,S.placements))finish()}
function start(mode,diff,seed,options={},level=null,variant=currentVariant){try{let state=create(mode,diff,seed,options,level,null,variant);closeModal();if(S){suspend();save()}loadRun(state)}catch(e){notify(e.message)}}
function next(){if(!S)return;let old=S;if(old.mode==='campaign'){if(old.level===300){closeModal();home();campaign();return}let n=old.level+1;start('campaign',campaignDiff(n),campaignSeed(old.variant,n),{},n,old.variant)}else if(old.mode==='daily'){closeModal();home();dailyMenu()}else start(old.mode,old.diff,'random-'+uid(),old.options,null,old.variant)}
function choose(mode='random'){
 modal(mode==='random'?'Choose difficulty':'Choose a puzzle','<label>Puzzle mode<select id="chooseVariant">'+variantOptions(currentVariant)+'</select></label><div class="difficulty">'+P.levels.map((n,d)=>'<button data-d="'+d+'"><b>'+n+'</b><small>'+P.ranges[d].join('–')+' pieces</small></button>').join('')+'</div>');
 $('chooseVariant').value=currentVariant;$('modalBody').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{let d=+b.dataset.d;start(mode,d,'random-'+uid(),{},null,$('chooseVariant').value)})
}
function campaign(){
 modal('Campaign','<div class="row"><label>Puzzle mode<select id="camVariant">'+variantOptions(currentVariant)+'</select></label><label>Difficulty<select id="camGroup">'+P.levels.map((n,d)=>'<option value="'+d+'">'+n+'</option>').join('')+'</select></label></div><p id="camCount" class="muted"></p><div class="listgrid" id="camLevels"></div>');
 let select=$('camGroup'),variant=$('camVariant');variant.value=currentVariant;
 function current(stats){let n=1;while(stats.campaign[n]&&n<300)n++;return n}
 function draw(reset=false){let v=variant.value,stats=statsFor(v),n0=current(stats);if(reset)select.value=campaignDiff(n0);let d=+select.value;$('camCount').textContent=Object.keys(stats.campaign).length+' / 300 complete · '+variantName(v);$('camLevels').innerHTML=Array.from({length:50},(_,i)=>{let n=d*50+i+1;return '<button class="level '+(stats.campaign[n]?'done ':'')+(n===n0?'current':'')+'" data-n="'+n+'">'+n+'</button>'}).join('');$('camLevels').querySelectorAll('button').forEach(b=>b.onclick=()=>{let n=+b.dataset.n;start('campaign',campaignDiff(n),campaignSeed(v,n),{},n,v)})}
 select.onchange=()=>draw();variant.onchange=()=>draw(true);draw(true)
}
function custom(){modal('Custom puzzle','<label>Puzzle mode<select id="customVariant">'+variantOptions(currentVariant)+'</select></label><label>Board shape<select id="shape"><option>Mixed</option><option>Square</option><option>Rectangle</option><option>Irregular</option></select></label><div class="row"><label>Width<input id="cw" type="number" min="3" max="16" value="8"></label><label>Height<input id="ch" type="number" min="3" max="16" value="8"></label></div><label>Pieces<input id="cn" type="number" min="3" max="35" value="14"></label><p class="muted">Choose an average of about 3–5 cells per piece.</p><button class="primary" id="customStart">Start puzzle</button>');$('customVariant').value=currentVariant;$('customStart').onclick=()=>{let w=+$('cw').value,h=+$('ch').value,n=+$('cn').value,shape=$('shape').value;if(shape==='Square')h=w;if(![w,h,n].every(Number.isInteger)||w<3||w>16||h<3||h>16||n<3||n>35)return notify('Check the board dimensions and piece count.');let d=P.ranges.findIndex(r=>n<=r[1]);start('custom',Math.max(0,d),'custom-'+uid(),{width:w,height:h,count:n,shape},null,$('customVariant').value)}}
function encode(){return btoa(unescape(encodeURIComponent(JSON.stringify({v:2,seed:S.seed,diff:S.diff,options:S.options,variant:S.variant}))))}
function shared(){modal('Shared puzzle','<label>Seed<input id="seedInput" autocomplete="off" placeholder="Paste a ShapeFit seed"></label><button class="primary" id="seedStart">Play puzzle</button>');$('seedStart').onclick=()=>{try{let o=JSON.parse(decodeURIComponent(escape(atob($('seedInput').value.trim()))));if(![1,2].includes(o.v)||(o.v===2&&!['fixed','rotation'].includes(o.variant))||typeof o.seed!=='string'||o.seed.length>150||!Number.isInteger(o.diff)||o.diff<0||o.diff>5)throw Error();let x=o.options||{};if(Object.keys(x).length&&(!Number.isInteger(x.width)||x.width<3||x.width>16||!Number.isInteger(x.height)||x.height<3||x.height>16||!Number.isInteger(x.count)||x.count<3||x.count>35||!['Mixed','Square','Rectangle','Irregular'].includes(x.shape)))throw Error();start('shared',o.diff,o.seed,x,null,o.v===1?'rotation':o.variant)}catch{notify('That seed is not valid.')}}}
function cardHTML(v){return [2,3,4].map(d=>{let a=get(dailyKey(day(),d,v));return '<button class="dailycard" data-day="'+d+'" data-variant="'+v+'"><strong>'+P.levels[d]+'</strong><small>'+P.ranges[d].join('–')+' pieces</small><span>'+(a?.done?'Completed · '+exact(a.elapsed):a?.pending?'Reconnect':a?'Resume attempt':'Start challenge')+'</span></button>'}).join('')}
function dailyCards(){$('dateLabel').textContent=day()+' UTC';$('dailyCards').innerHTML=cardHTML(currentVariant);$('dailyCards').querySelectorAll('button').forEach(b=>b.onclick=()=>dailyStart(+b.dataset.day,b.dataset.variant))}
function dailyMenu(){modal('Daily challenges','<p class="muted">One attempt per mode and difficulty. The clock keeps running until you finish. New puzzles at 00:00 UTC.</p>'+['fixed','rotation'].map(v=>'<section class="dailygroup"><h3>'+variantName(v)+'</h3><div class="dailylist">'+cardHTML(v)+'</div></section>').join(''));$('modalBody').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>dailyStart(+b.dataset.day,b.dataset.variant))}

async function dailyStart(d,variant=currentVariant){
 let date=day(),k=dailyKey(date,d,variant),state=get(k);
 if(state&&!state.pending){closeModal();if(S){suspend();save()}loadRun(state);return}
 modal(variantName(variant)+' · '+P.levels[d]+' daily','<p class="muted">Your single attempt begins as soon as you start. No hints, resets or pausing. If you leave, your timer continues.</p><button id="beginDaily" class="primary">'+(state?.pending?'Resume connection':'Begin attempt')+'</button>');
 $('beginDaily').onclick=async()=>{
  let b=$('beginDaily');b.disabled=true;b.textContent='Connecting…';let token=viewToken;
  try{
   if(date!==day())throw Error('This daily challenge has ended.');
   state=get(k);
   if(state&&!state.pending){closeModal();if(S){suspend();save()}loadRun(state);return}
   if(!state){state=create('daily',d,dailySeed(variant,date,d),{},null,date,variant);state.pending=true;if(!set(k,state))throw Error('Local storage is unavailable.')}
   // Persist the attempt before reserving it. On a transient connection failure, reuse the same runId.
   let reservation=await ShapeOnline.reserve(date,d,state.runId,variant);state.ranked=reservation.ok;
   if(!state.ranked){if(token===viewToken)b.textContent='Attempt already used on this account';return}
   state.pending=false;state.started=reservation.startedAt;
   if(!set(k,state))throw Error('Local storage is unavailable.');
   if(token!==viewToken)return;
   closeModal();if(S){suspend();save()}loadRun(state);
  }catch(e){if(token===viewToken){b.disabled=false;b.textContent='Try connection again';notify(e.message==='This daily challenge has ended.'?e.message:'Daily leaderboard unavailable. Check internet / Firebase rules.')}}
 };
}
function title(){return S.mode==='daily'?P.levels[S.diff]+' daily':S.mode==='campaign'?'Campaign · Level '+S.level:S.mode==='custom'?'Custom puzzle':S.mode==='shared'?'Shared puzzle':P.levels[S.diff]+' puzzle'}
function sizeBoard(){
 let panel=$('board').parentElement,avail=Math.max(100,panel.clientWidth-4),wide=innerWidth>850;
 let vertical=wide?Math.max(220,Math.min(470,innerHeight-280)):Math.max(160,Math.min(340,innerHeight*.42));
 cellSize=Math.max(8,Math.min(wide?76:60,Math.floor((avail-3*(S.p.w-1))/S.p.w),Math.floor((vertical-3*(S.p.h-1))/S.p.h)));
 document.documentElement.style.setProperty('--cell',cellSize+'px');
 let count=S.p.pieces.length;trayColumns=wide?(count<=5?3:count<=12?4:count<=24?5:6):(count<=5?3:count<=12?4:5);
 if(innerWidth<=360&&count>12)trayColumns=4;
 $('tray').style.setProperty('--tray-cols',trayColumns);
 $('tray').style.setProperty('--tray-height',(wide?(count<=5?106:count<=12?84:count<=24?72:60):(count<=5?82:count<=12?70:53))+'px');
}
function render(){
 if(!S)return;clearPreview();let p=S.p;sizeBoard();
 $('gameTitle').textContent=title();$('gameSub').textContent=variantName(S.variant)+' · '+p.shape+' · '+p.w+' × '+p.h+' · '+p.pieces.length+' pieces';$('clock').textContent=fmt(clock());
 let occ=P.occupied(p,S.placements),mask=new Set(p.mask);
 $('board').style.gridTemplateColumns='repeat('+p.w+',var(--cell))';
 $('board').innerHTML=Array.from({length:p.w*p.h},(_,i)=>{
  let id=occ.get(i),filled=id!==undefined,open=mask.has(i),c=filled?color(id):'';
  // Both explicit background-color and the theme token are set. No preview mutates these.
  return '<div data-cell="'+i+'" role="gridcell" aria-label="'+(!open?'Unavailable':filled?'Piece '+(id+1):'Empty cell')+'" class="cell '+(!open?'out':filled?'tile'+(id===selected?' sel':'')+(drag?.moved&&id===drag.id?' drag-source':''):'')+'" '+(filled?'data-owner="'+id+'" style="--piece:'+c+';background-color:'+c+'"':'')+'></div>';
 }).join('');
 let tray=$('tray'),wide=innerWidth>850,colWidth=(tray.clientWidth-(trayColumns-1)*(innerWidth<=470?4:8))/trayColumns,cardHeight=parseFloat(tray.style.getPropertyValue('--tray-height'))||76;
 tray.innerHTML=p.pieces.filter(a=>!S.placements[a.id]).map(a=>{
  let c=P.orientation(a.base,S.variant==='fixed'?0:S.rots[a.id]||0),w=Math.max(...c.map(v=>v[0]))+1,h=Math.max(...c.map(v=>v[1]))+1,k=new Set(c.map(v=>v[1]*w+v[0]));
  let mini=Math.max(4,Math.min(wide?25:20,Math.floor((colWidth-14-2*(w-1))/w),Math.floor((cardHeight-14-2*(h-1))/h)));
  return '<button class="piece '+(a.id===selected?'selected':'')+'" data-piece="'+a.id+'" aria-label="Piece '+(a.id+1)+'" aria-pressed="'+(a.id===selected)+'"><span class="mini" style="--mini:'+mini+'px;grid-template-columns:repeat('+w+',var(--mini));--piece:'+color(a.id)+'">'+Array.from({length:w*h},(_,j)=>'<i class="mini-cell '+(k.has(j)?'':'empty')+'"></i>').join('')+'</span></button>';
 }).join('');
 let placed=Object.keys(S.placements).length;$('placed').textContent=occ.size+' / '+p.mask.length+' cells';$('remaining').textContent=(p.pieces.length-placed)+' remaining';$('progressFill').style.width=100*occ.size/p.mask.length+'%';
 $('pauseBtn').disabled=S.mode==='daily'||S.done;$('hintBtn').disabled=S.mode==='daily'||S.done;$('resetBtn').disabled=!S.done&&S.mode==='daily';$('resetBtn').textContent=S.done?'Results':'Reset';$('rotateBtn').hidden=S.variant==='fixed';$('rotateBtn').disabled=S.variant==='fixed'||selected===null||S.done;$('controls').classList.toggle('fixed-controls',S.variant==='fixed');$('removeBtn').disabled=selected===null||!S.placements[selected]||S.done;
 $('status').textContent=S.done?'Puzzle complete! Select Results to continue.':selected!==null?(S.variant==='fixed'?'Move or click to fit':'Move or click to fit · R to rotate'):'Drag a piece onto the board, or click to select.';if(hint)paintHint()
}
function paintHint(){if(!hint)return;let p=S.p.pieces.find(a=>a.id===hint.id);for(let [x,y] of P.orientation(p.base,hint.q.r)){let el=$('board').children[(y+hint.q.y)*S.p.w+x+hint.q.x];if(el)el.classList.add('hint')}}
function clearPreview(){
 for(let el of $('board').querySelectorAll('.preview,.bad')){el.classList.remove('preview','bad');el.style.removeProperty('--preview-color')}
 preview=null;
}
function candidate(x,y,offset=anchor){let r=$('board').getBoundingClientRect(),step=cellSize+3;return{x:Math.round((x-r.left-cellSize/2)/step)-offset.x,y:Math.round((y-r.top-cellSize/2)/step)-offset.y,r:S.variant==='fixed'?0:S.rots[selected]||0}}
function showPreview(q){
 if(!S||S.done||selected===null)return;
 if(preview&&preview.x===q.x&&preview.y===q.y&&preview.r===q.r)return;
 clearPreview();
 let p=S.p.pieces.find(a=>a.id===selected),ok=P.valid(S.p,S.placements,selected,q);
 for(let [x,y] of P.orientation(p.base,q.r)){x+=q.x;y+=q.y;if(x<0||y<0||x>=S.p.w||y>=S.p.h)continue;let el=$('board').children[y*S.p.w+x];if(el&&!el.classList.contains('out')){el.classList.add(ok?'preview':'bad');el.style.setProperty('--preview-color',color(selected))}}
 preview=q;
}
function nearestAnchor(c,x,y){let best=c[0],dist=Infinity;for(let [a,b] of c){let d=(a-x)**2+(b-y)**2;if(d<dist){best=[a,b];dist=d}}return{x:best[0],y:best[1]}}
function pickCells(id){let piece=S.p.pieces.find(a=>a.id===id);return P.orientation(piece.base,S.variant==='fixed'?0:S.rots[id]||0)}
function select(id,offset=null){selected=id;hint=null;if(S.placements[id])S.rots[id]=S.placements[id].r;let c=pickCells(id);anchor=offset||nearestAnchor(c,0,0);render()}
function place(q){
 if(!S||S.done||selected===null)return false;
 if(!P.valid(S.p,S.placements,selected,q)){sound('invalid');notify('That piece does not fit there.');render();return false}
 S.placements[selected]={...q};S.rots[selected]=q.r;selected=null;hint=null;clearPreview();sound('place');save();render();if(P.solved(S.p,S.placements))finish();return true;
}
function rotate(){
 if(!S||S.variant==='fixed'||selected===null||S.done)return;let id=selected,c=pickCells(id),h=Math.max(...c.map(v=>v[1]))+1,r=((S.rots[id]||0)+1)%4;
 anchor={x:h-1-anchor.y,y:anchor.x};S.rots[id]=r;
 if(S.placements[id]){
  let q={...S.placements[id],r};
  if(P.valid(S.p,S.placements,id,q))S.placements[id]=q;
  else {delete S.placements[id];notify('Rotated piece returned to the tray.')}
 }
 if(drag)drag.offset={...anchor};
 hint=null;save();render();if(drag?.moved&&drag.last)updateDrag(drag.last);
 if(P.solved(S.p,S.placements))finish()
}
function remove(){if(!S||selected===null||S.done)return;delete S.placements[selected];hint=null;save();render()}
function cancelGesture(){drag=null;preview=null;$('ghost').hidden=true;for(let el of $('board').querySelectorAll('.preview,.bad,.drag-source')){el.classList.remove('preview','bad','drag-source');el.style.removeProperty('--preview-color')}}

function getHint(){if(!S||S.mode==='daily'||S.done)return;cancelGesture();let p=S.p.pieces.find(a=>{let q=S.placements[a.id];return !q||q.x!==a.solution.x||q.y!==a.solution.y||P.key(P.orientation(a.base,q.r))!==P.key(P.orientation(a.base,a.solution.r))});if(!p)return;let q=p.solution;let conflicts=P.occupied(S.p,S.placements,p.id);for(const [x,y] of P.orientation(p.base,q.r)){let other=conflicts.get((q.y+y)*S.p.w+q.x+x);if(other!==undefined)delete S.placements[other]}delete S.placements[p.id];S.placements[p.id]={...q};S.rots[p.id]=q.r;S.hints++;let stats=statsFor(S.variant);stats.hints++;writeStats(S.variant,stats);S.elapsed+=60000;selected=null;hint={id:p.id,q};save();render();notify('Hint placed · +60 seconds');if(P.solved(S.p,S.placements))finish()}
function pointerDown(e){
 if(!S||S.done||paused||$('modal').open||e.button!==0||drag)return;
 let piece=e.target.closest('[data-piece]'),cell=e.target.closest('[data-cell]'),id,offset;
 if(piece){
  id=+piece.dataset.piece;let mini=piece.querySelector('.mini'),rect=mini.getBoundingClientRect(),c=pickCells(id),w=Math.max(...c.map(v=>v[0]))+1,h=Math.max(...c.map(v=>v[1]))+1;
  let x=(e.clientX-rect.left)/(rect.width||1)*w-.5,y=(e.clientY-rect.top)/(rect.height||1)*h-.5;offset=nearestAnchor(c,x,y)
 }else if(cell&&!cell.classList.contains('out')){
  let idx=+cell.dataset.cell,idHere=P.occupied(S.p,S.placements).get(idx);
  if(idHere===undefined){if(selected!==null){e.preventDefault();place(candidate(e.clientX,e.clientY))}return}
  id=idHere;let q=S.placements[id];offset={x:idx%S.p.w-q.x,y:Math.floor(idx/S.p.w)-q.y}
 }else return;
 e.preventDefault();try{$('game').setPointerCapture(e.pointerId)}catch{}
 select(id,offset);sound('pick');drag={id,x:e.clientX,y:e.clientY,offset:{...anchor},moved:false,pointer:e.pointerId,last:e};
}
function ghostDraw(e){
 let c=pickCells(selected),w=Math.max(...c.map(v=>v[0]))+1,h=Math.max(...c.map(v=>v[1]))+1,k=new Set(c.map(v=>v[1]*w+v[0])),g=$('ghost');
 g.style.gridTemplateColumns='repeat('+w+',var(--cell))';g.style.setProperty('--piece',color(selected));
 g.innerHTML=Array.from({length:w*h},(_,i)=>'<i class="ghostcell '+(k.has(i)?'':'empty')+'"></i>').join('');
 g.style.left=e.clientX-drag.offset.x*(cellSize+3)-cellSize/2+'px';g.style.top=e.clientY-drag.offset.y*(cellSize+3)-cellSize/2+'px';g.hidden=false
}
function updateDrag(e){
 if(!drag||selected===null)return;drag.last=e;
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){drag.moved=true;for(let el of $('board').querySelectorAll('[data-owner="'+drag.id+'"]'))el.classList.add('drag-source')}
 if(drag.moved){ghostDraw(e);showPreview(candidate(e.clientX,e.clientY,drag.offset))}
}
document.addEventListener('pointerdown',pointerDown);
document.addEventListener('pointermove',e=>{
 if(!S||S.done||$('modal').open)return;
 if(drag){if(e.pointerId===drag.pointer)updateDrag(e);return}
 if(selected!==null&&e.target.closest('#board'))showPreview(candidate(e.clientX,e.clientY));else clearPreview()
});
document.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.pointer)return;
 let d=drag;drag=null;$('ghost').hidden=true;
 if(d.moved){let r=$('board').getBoundingClientRect(),tray=$('tray').getBoundingClientRect();
  if(e.clientX>=r.left-2&&e.clientX<=r.right+2&&e.clientY>=r.top-2&&e.clientY<=r.bottom+2)place(candidate(e.clientX,e.clientY,d.offset));
  else if(S.placements[d.id]&&e.clientX>=tray.left&&e.clientX<=tray.right&&e.clientY>=tray.top&&e.clientY<=tray.bottom)remove();
  else render();
 }
 clearPreview();for(let el of $('board').querySelectorAll('.drag-source'))el.classList.remove('drag-source')
});
document.addEventListener('pointercancel',()=>{cancelGesture();if(S)render()});
$('game').addEventListener('lostpointercapture',()=>{if(drag){cancelGesture();if(S)render()}});
$('game').addEventListener('contextmenu',e=>{e.preventDefault();rotate()});
$('tray').addEventListener('click',e=>{if(e.detail===0&&S&&!S.done){let b=e.target.closest('[data-piece]');if(b)select(+b.dataset.piece)}});
document.addEventListener('keydown',e=>{
 if($('modal').open||!S||S.done||paused||e.target.closest('input,select,textarea'))return;
 if(e.key.toLowerCase()==='r'&&S.variant!=='fixed'){e.preventDefault();rotate()}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}
 if(e.key==='Escape'){cancelGesture();selected=null;render()}
});

function finish(){if(S.done)return;S.elapsed=Math.max(1,clock());S.done=true;cancelGesture();let stats=statsFor(S.variant);stats.games++;stats.time+=S.elapsed;let k=S.diff;if(S.mode!=='daily'&&(!stats.best[k]||S.elapsed<stats.best[k]))stats.best[k]=S.elapsed;if(S.mode==='campaign')stats.campaign[S.level]=Math.min(stats.campaign[S.level]||Infinity,S.elapsed);writeStats(S.variant,stats);save();sound('win');$('board').classList.add('celebrate');setTimeout(()=>$('board').classList.remove('celebrate'),600);render();result()}
function result(){let r=S;if(!r)return;let daily=r.mode==='daily',eligible=daily&&r.ranked&&!r.submitted&&r.date===day();modal('Puzzle complete!','<div class="result"><div class="big">'+exact(r.elapsed)+'</div><p>'+variantName(r.variant)+' · '+r.p.pieces.length+' pieces fitted · '+r.hints+' hints</p>'+(eligible?'<label>Leaderboard nickname<input id="nick" maxlength="16" value="'+esc(get('nickname',''))+'" placeholder="3–16 letters, numbers or _"></label><button class="primary" id="submitScore">Submit time</button><p class="muted" id="submitStatus"></p>':daily?'<p class="muted">'+(r.submitted?'Time submitted.':'This challenge is closed or unranked.')+'</p>':'')+'<div class="row"><button id="resultHome">Menu</button><button id="resultNext" class="primary">'+(daily?'Daily challenges':r.mode==='campaign'&&r.level===300?'Campaign':'Next puzzle')+'</button></div></div>');$('resultHome').onclick=()=>{closeModal();home()};$('resultNext').onclick=next;if(eligible)$('submitScore').onclick=async()=>{let n=$('nick').value.trim(),e=ShapeOnline.nameError(n),msg=$('submitStatus'),b=$('submitScore');if(e){msg.textContent=e;return}b.disabled=true;msg.textContent='Submitting…';try{await ShapeOnline.submit(r.date,r.diff,r.runId,n,r.elapsed,r.variant);r.submitted=true;set('nickname',n);set(dailyKey(r.date,r.diff,r.variant),r);msg.textContent='Time submitted!';b.textContent='Submitted'}catch(e){msg.textContent='Could not submit. Check Firebase rules or connection.';b.disabled=false}}}
function leaderboard(){modal('Daily leaderboard','<label>Puzzle mode<select id="lbVariant">'+variantOptions(S?.variant||currentVariant)+'</select></label><div class="row"><label>Difficulty<select id="lbDiff"><option value="2">Medium</option><option value="3">Hard</option><option value="4">Expert</option></select></label><label>UTC date<input id="lbDate" type="date" value="'+day()+'" max="'+day()+'"></label></div><button id="lbRefresh">Refresh</button><p id="lbInfo" class="muted"></p><table><thead><tr><th>Rank</th><th>Player</th><th>Time</th></tr></thead><tbody id="lbRows"></tbody></table>');$('lbVariant').value=S?.variant||currentVariant;if(S?.mode==='daily')$('lbDiff').value=S.diff;let seq=0;async function refresh(){let k=++seq,token=viewToken,info=$('lbInfo'),rows=$('lbRows');info.textContent='Loading…';rows.innerHTML='';try{let data=await ShapeOnline.scores($('lbDate').value,+$('lbDiff').value,$('lbVariant').value);if(token!==viewToken||k!==seq)return;info.textContent=data.length?'Fastest 10 times':'No scores yet.';rows.innerHTML=data.map((d,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(d.name)+'</td><td>'+exact(d.timeMs)+'</td></tr>').join('')}catch{if(token===viewToken&&k===seq)info.textContent='Leaderboard unavailable. Check your connection and Firebase rules.'}}$('lbVariant').onchange=refresh;$('lbDiff').onchange=refresh;$('lbDate').onchange=refresh;$('lbRefresh').onclick=refresh;refresh()}
function settings(){modal('Settings','<label>Appearance<select id="light"><option value="false">Dark</option><option value="true">Light</option></select></label><label>Block theme<select id="theme"><option value="color">Colourful</option><option value="wood">Wood</option><option value="neon">Neon</option><option value="minimal">Minimal</option></select></label><label>Music<select id="music"><option value="true">On</option><option value="false">Off</option></select></label><label>Track<select id="track">'+trackTitles.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></label><label>Sound effects<select id="sfx"><option value="true">On</option><option value="false">Off</option></select></label><label>Volume<input id="volume" type="range" min="0" max="1" step=".05"></label>');for(let k of ['light','theme','music','track','sfx','volume']){$(k).value=String(prefs[k]);$(k).onchange=()=>{prefs[k]=['light','music','sfx'].includes(k)?$(k).value==='true':['track','volume'].includes(k)?+$(k).value:$(k).value;applyPrefs()}}}
function statsModal(){
 modal('Statistics','<label>Puzzle mode<select id="statsVariant">'+variantOptions(S?.variant||currentVariant)+'</select></label><div id="statsBody"></div>');
 $('statsVariant').value=S?.variant||currentVariant;
 function draw(){let stats=statsFor($('statsVariant').value);$('statsBody').innerHTML='<table><tbody><tr><td>Puzzles completed</td><td>'+stats.games+'</td></tr><tr><td>Campaign completed</td><td>'+Object.keys(stats.campaign).length+' / 300</td></tr><tr><td>Hints used</td><td>'+stats.hints+'</td></tr><tr><td>Total completion time</td><td>'+fmt(stats.time)+'</td></tr>'+P.levels.map((n,d)=>'<tr><td>'+n+' best</td><td>'+(stats.best[d]?exact(stats.best[d]):'—')+'</td></tr>').join('')+'</tbody></table>'}
 $('statsVariant').onchange=draw;draw()
}
function help(){modal('How to play','<p>Fill every available cell with all of the supplied pieces. Every puzzle has a solution, but any valid arrangement counts.</p><ul><li>Drag pieces from the tray to the board, or select a piece and click an empty cell.</li><li>Fixed mode: pieces already have the correct orientation. Rotation is disabled.</li><li>Rotation mode: right-click, press R or use Rotate to turn pieces.</li><li>Move a placed piece by dragging it. Return it to the tray by dragging it back onto the tray or pressing Remove. Invalid drops leave placed pieces where they were.</li><li>Hints place a correct piece and add 60 seconds, clearing any conflicting pieces.</li><li>Daily challenges are timed continuously and cannot be reset, paused or hinted.</li></ul>')}
function reset(){if(!S||S.mode==='daily'||S.done)return;modal('Reset arrangement?','<p class="muted">Return every piece to the tray. Your timer and hint penalties remain.</p><button class="primary" id="confirmReset">Reset pieces</button>');$('confirmReset').onclick=()=>{S.placements={};S.rots={};selected=null;hint=null;save();closeModal();render()}}
$('home').onclick=e=>{e.preventDefault();home()};$('backBtn').onclick=home;$('playBtn').onclick=()=>choose();$('randomBtn').onclick=()=>choose();$('campaignBtn').onclick=campaign;$('customBtn').onclick=custom;$('seedBtn').onclick=shared;$('dailyBtn').onclick=dailyMenu;$('scoresBtn').onclick=leaderboard;$('statsBtn').onclick=statsModal;$('settingsBtn').onclick=settings;$('helpBtn').onclick=help;$('fixedMode').onclick=()=>selectVariant('fixed');$('rotationMode').onclick=()=>selectVariant('rotation');$('resumeBtn').onclick=()=>loadRun(get(activeKey(currentVariant)));$('rotateBtn').onclick=rotate;$('removeBtn').onclick=remove;$('hintBtn').onclick=getHint;$('resetBtn').onclick=()=>S?.done?result():reset();$('pauseBtn').onclick=()=>{if(!S||S.mode==='daily')return;suspend();modal('Paused','<button id="resumeGame" class="primary">Resume</button>',resumeClock);$('resumeGame').onclick=closeModal};$('shareBtn').onclick=()=>{let seed=encode();modal('Share this puzzle','<label>Seed<input id="shareSeed" readonly value="'+seed+'"></label><button id="copySeed" class="primary">Copy seed</button><p class="muted">Shared puzzles are practice, not ranked daily attempts.</p>');$('copySeed').onclick=async()=>{try{await navigator.clipboard.writeText(seed);notify('Seed copied')}catch{$('shareSeed').select();document.execCommand('copy')}}};
setInterval(()=>{if(S){$('clock').textContent=fmt(clock());if(!S.done&&!paused)save()}},1000);window.addEventListener('pagehide',save);window.addEventListener('resize',()=>{if(S){cancelGesture();render()}});document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
let art=P.generate('hero',2,{width:7,height:6,count:10,shape:'Irregular'}),occ=P.occupied(art,Object.fromEntries(art.pieces.map(p=>[p.id,p.solution])));$('heroart').innerHTML=Array.from({length:42},(_,i)=>occ.has(i)?'<i style="--piece:'+color(occ.get(i))+'"></i>':'<i class="empty"></i>').join('');applyPrefs();home();
})();
