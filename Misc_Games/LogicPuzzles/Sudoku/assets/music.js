(()=>{'use strict';
const tracks=[{name:'Quiet Garden',file:'quiet-garden.mp3'},{name:'Morning Drift',file:'morning-drift.mp3'},{name:'Still Waters',file:'still-waters.mp3'}];
const key='sudoku-v1:music';let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const prefs={enabled:saved.enabled!==false,choice:tracks.some(t=>t.file===saved.choice)?saved.choice:'all',volume:Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.25};
const audio=new Audio();audio.preload='none';audio.volume=prefs.volume;
let index=prefs.choice==='all'?0:tracks.findIndex(t=>t.file===prefs.choice),activated=false,playing=false,request=0,info=null;
function persist(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
function update(){const button=document.getElementById('musicBtn');if(button){button.setAttribute('aria-label',prefs.enabled?'Music settings (on)':'Music settings (off)');button.style.opacity=prefs.enabled?'1':'.5'}if(info?.isConnected)info.textContent=prefs.enabled?'Track: '+tracks[index].name+(playing?'':' · paused'):'Music off'}
function load(i){index=(i+tracks.length)%tracks.length;audio.src='assets/'+tracks[index].file;audio.loop=prefs.choice!=='all';update()}
function stop(){request++;audio.pause();playing=false;update()}
function start(){if(!activated||!prefs.enabled||document.hidden)return;let token=++request;if(!audio.src)load(index);audio.volume=prefs.volume;audio.play().then(()=>{if(token===request){playing=true;update()}else if(!prefs.enabled||document.hidden)audio.pause()}).catch(()=>{if(token===request){playing=false;update()}})}
audio.addEventListener('ended',()=>{if(prefs.choice==='all'&&prefs.enabled){load(index+1);start()}});
audio.addEventListener('error',()=>{playing=false;update()});
function activate(){if(!activated){activated=true;start()}else if(prefs.enabled&&!playing&&audio.paused)start()}
document.addEventListener('click',activate);document.addEventListener('keydown',activate);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start()});
function element(tag,text,cls){let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function controls(body){
let togg=element('label','Background music','setting'),check=element('input');check.type='checkbox';check.checked=prefs.enabled;check.onchange=()=>{activated=true;prefs.enabled=check.checked;persist();if(prefs.enabled)start();else stop();update()};togg.append(check);
let track=element('label','Track'),sel=element('select',undefined,'music-select');for(let t of [{name:'All tracks (playlist)',file:'all'},...tracks]){let opt=element('option',t.name);opt.value=t.file;sel.append(opt)}sel.value=prefs.choice;sel.setAttribute('aria-label','Select music track');sel.onchange=()=>{prefs.choice=sel.value;persist();stop();load(prefs.choice==='all'?0:tracks.findIndex(t=>t.file===prefs.choice));start()};track.append(sel);
let vol=element('label','Volume'),range=element('input',undefined,'music-range');range.type='range';range.min=0;range.max=100;range.value=Math.round(prefs.volume*100);range.setAttribute('aria-label','Music volume');range.oninput=()=>{prefs.volume=Number(range.value)/100;audio.volume=prefs.volume;persist()};vol.append(range);
info=element('div',undefined,'music-current');let controls=element('div',undefined,'music-buttons'),prev=element('button','Previous'),next=element('button','Next');function skip(dir){prefs.choice='all';sel.value='all';persist();stop();load(index+dir);start()}prev.onclick=()=>skip(-1);next.onclick=()=>skip(1);controls.append(prev,next);body.append(togg,track,vol,info,controls);update()}
load(index);window.SudokuMusic={controls};update();
})();
