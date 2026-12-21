'use strict';
const $=id=>document.getElementById(id);
const STORAGE='palindrome-lab-v1';
function load(key,fallback){try{const raw=localStorage.getItem(STORAGE+'-'+key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}}
function save(key,value){try{localStorage.setItem(STORAGE+'-'+key,JSON.stringify(value))}catch{/* The app continues if storage is unavailable. */}}
const saved=load('favorites',[]);
let favorites=new Map((Array.isArray(saved)?saved:[]).filter(x=>x&&typeof x.sentence==='string'&&isPalindrome(x.sentence)).map(x=>{const normalized=normalize(x.sentence);return [x.sentence.toLowerCase(),{...x,normalized,letters:normalized.length}]}));
save('favorites',[...favorites.values()]);
let results=[],resultKeys=new Set(),currentTab='results',runId=0,searching=false,paused=false,stopped=false,page=0,stats={nodes:0,found:0,completed:0,total:0},selected=null,toastTimer,sortMode=load('sort','score'),settings=load('settings',defaults);
const keyOf=r=>r.sentence.toLowerCase();
const fmt=n=>Number(n).toLocaleString();
const PAGE_SIZE=50;
const controls=['keyword','minWords','maxWords','minChars','maxChars','group','quality','requireProper'];
function selectedProperCategories(){return PROPER_CATEGORY_KEYS.filter(c=>$('cat-'+c).checked)}
function applySettings(s){
 for(const k of controls){const el=$(k),v=s[k]??defaults[k];if(el.type==='checkbox')el.checked=Boolean(v);else el.value=v}
 const list=s.names===false?[]:(Array.isArray(s.properCategories)?s.properCategories:PROPER_CATEGORY_KEYS);
 for(const c of PROPER_CATEGORY_KEYS)$('cat-'+c).checked=list.includes(c);
}
function readSettings(){
 const s={};for(const k of controls){const el=$(k);s[k]=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value}
 s.properCategories=selectedProperCategories();s.names=s.properCategories.length>0;
 s.keyword=keywordKey(s.keyword,s);return s;
}
applySettings({...defaults,...settings});
$('sort').value=['score','long','short','new','alpha'].includes(sortMode)?sortMode:'score';
function showVocabularyStats(){
 const cats=selectedProperCategories();
 const opts={properCategories:cats,names:cats.length>0};
 if(cats.length===0)$('requireProper').checked=false;
 $('requireProper').disabled=cats.length===0;
 $('proper-summary').textContent=cats.length+' of '+PROPER_CATEGORY_KEYS.length+' selected';
}
for(const c of PROPER_CATEGORY_KEYS){
 $('count-'+c).textContent=fmt(PROPER_MAPS[c].size);
 $('cat-'+c).addEventListener('change',()=>{showVocabularyStats();error('')});
}
$('proper-all').addEventListener('click',()=>{for(const c of PROPER_CATEGORY_KEYS)$('cat-'+c).checked=true;showVocabularyStats();error('')});
$('proper-none').addEventListener('click',()=>{for(const c of PROPER_CATEGORY_KEYS)$('cat-'+c).checked=false;showVocabularyStats();error('')});
showVocabularyStats();
let activeTheme=load('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function setTheme(t){activeTheme=t==='dark'?'dark':'light';document.documentElement.dataset.theme=activeTheme;$('theme').textContent=activeTheme==='dark'?'☀':'☾';$('theme').title=activeTheme==='dark'?'Switch to light mode':'Switch to dark mode';save('theme',activeTheme)}
setTheme(activeTheme);
$('theme').addEventListener('click',()=>setTheme(activeTheme==='dark'?'light':'dark'));
const settingsPanel=document.querySelector('.settings');
function setExpanded(open){settingsPanel.classList.toggle('expanded',open);$('settings-toggle').setAttribute('aria-expanded',String(open));$('settings-toggle').textContent=open?'Hide ▴':'Show ▾'}
$('settings-toggle').addEventListener('click',()=>setExpanded(!settingsPanel.classList.contains('expanded')));
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function validate(s){
 if(!Number.isInteger(s.minWords)||!Number.isInteger(s.maxWords)||s.minWords<2||s.maxWords>14||s.maxWords<s.minWords)return 'Word minimum must be 2–14 and no greater than the maximum.';
 if(!Number.isInteger(s.minChars)||!Number.isInteger(s.maxChars)||s.minChars<3||s.maxChars>120||s.maxChars<s.minChars)return 'Character minimum must be 3–120 and no greater than the maximum.';
 if(s.keyword&&!normalize(s.keyword))return 'Enter a word or proper name containing letters or digits.';
 if(s.requireProper&&!s.properCategories.length)return 'Enable at least one proper-noun category.';
 if(s.keyword){
  const active=properMembership(s.keyword,s).length>0;
  // Do not mistake an old name-only entry for a common word.
  const common=generalVocabulary(LEX).has(s.keyword)||['please','does','did','do','not','never','be','is','was','are','were'].includes(s.keyword);
  if(!active&&!common){
    const anyKey=keywordKey(s.keyword,{properCategories:PROPER_CATEGORY_KEYS,names:true});
    const allCats=properMembership(anyKey,{properCategories:PROPER_CATEGORY_KEYS,names:true});
    if(allCats.length)return 'Enable '+allCats.map(c=>PROPER_LABELS[c]).join(' or ')+' to search for that name.';
    return 'That entry is not in the current dictionary. Try another word or name.';
  }
 }
 return '';
}
function error(message){$('keyword-message').hidden=!message;$('keyword-message').textContent=message}
$('keyword').addEventListener('input',()=>error(''));
$('reset').addEventListener('click',()=>{applySettings(defaults);showVocabularyStats();error('');save('settings',defaults);toast('Settings reset')});
const el=(tag,className,txt)=>{const n=document.createElement(tag);if(className)n.className=className;if(txt!==undefined)n.textContent=txt;return n};
function sortList(list){
 const rows=[...list];
 if(sortMode==='score')rows.sort((a,b)=>b.score-a.score||b.letters-a.letters||a.sentence.localeCompare(b.sentence));
 else if(sortMode==='long')rows.sort((a,b)=>b.letters-a.letters||b.score-a.score);
 else if(sortMode==='short')rows.sort((a,b)=>a.letters-b.letters||b.score-a.score);
 else if(sortMode==='alpha')rows.sort((a,b)=>a.sentence.localeCompare(b.sentence));
 return rows;
}
function copyText(txt){
 if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(txt).then(()=>toast('Copied to clipboard')).catch(()=>copyFallback(txt));
 return copyFallback(txt);
}
function copyFallback(txt){const t=el('textarea');t.value=txt;t.style.position='fixed';t.style.left='-9999px';const parent=document.querySelector('dialog[open]')||document.body;parent.appendChild(t);t.select();try{const ok=document.execCommand('copy');toast(ok?'Copied to clipboard':'Could not copy — select the sentence manually')}catch{toast('Could not copy — select the sentence manually')}t.remove()}
function toggleFavorite(r){
 const key=keyOf(r);
 if(favorites.has(key)){favorites.delete(key);toast('Removed favourite')}else{favorites.set(key,r);toast('Saved favourite')}
 save('favorites',[...favorites.values()]);render();if(selected)updateDetailFavorite();
}
function createCard(r){
 const card=el('article','result-card');card.dataset.key=keyOf(r);const left=el('div'),sentence=el('button','sentence',r.sentence);sentence.type='button';sentence.title='Verify this palindrome';sentence.addEventListener('click',()=>showDetail(r));left.appendChild(sentence);
 const meta=el('div','meta');const q=el('span','quality','Quality '+r.score+'/100');q.title='Estimated readability score, not a probability';meta.append(q,el('span','',r.words+' words'),el('span','sep',r.letters+' characters'),el('span','sep',r.kind));if(r.properCategories?.length)meta.append(el('span','sep entity-tag',r.properCategories.map(c=>PROPER_LABELS[c]||c).join(', ')));left.append(meta);
 const actions=el('div','card-actions');
 const fav=el('button',favorites.has(keyOf(r))?'saved':'',favorites.has(keyOf(r))?'★':'☆');fav.type='button';fav.title=favorites.has(keyOf(r))?'Remove favourite':'Save favourite';fav.setAttribute('aria-label',fav.title+': '+r.sentence);fav.setAttribute('aria-pressed',String(favorites.has(keyOf(r))));fav.addEventListener('click',()=>toggleFavorite(r));
 const copy=el('button','','⧉');copy.type='button';copy.title='Copy sentence';copy.setAttribute('aria-label','Copy '+r.sentence);copy.addEventListener('click',()=>copyText(r.sentence));
 actions.append(fav,copy);card.append(left,actions);return card;
}
// The list is scrollable even when a wheel event originates on a card button.
const resultList=$('results');
let holdUntil=0,refreshTimer=null,visibleSignature='';
function deferLiveRefresh(){
 clearTimeout(refreshTimer);
 refreshTimer=setTimeout(()=>{refreshTimer=null;render(true)},Math.max(1,holdUntil-performance.now()+10));
}
function holdScrolling(){
 holdUntil=performance.now()+500;
 if(refreshTimer!==null)deferLiveRefresh();
}
resultList.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 const max=resultList.scrollHeight-resultList.clientHeight;
 if(max<=0)return;
 holdScrolling();
 const scale=e.deltaMode===1?18:e.deltaMode===2?resultList.clientHeight:1;
 const next=Math.max(0,Math.min(max,resultList.scrollTop+e.deltaY*scale));
 if(e.cancelable){e.preventDefault();resultList.scrollTop=next}
},{capture:true,passive:false});
for(const event of ['pointerdown','touchmove','scroll'])resultList.addEventListener(event,holdScrolling,{passive:true});
function render(live=false){
 $('result-count').textContent=fmt(results.length);$('favorite-count').textContent=fmt(favorites.size);
 const list=sortList(currentTab==='favorites'?[...favorites.values()]:results);
 $('export').disabled=list.length===0;
 const pageCount=Math.max(1,Math.ceil(list.length/PAGE_SIZE));page=Math.max(0,Math.min(page,pageCount-1));
 $('pager').hidden=pageCount<=1;
 $('prev-page').disabled=page===0;$('next-page').disabled=page+1>=pageCount;
 $('page-info').textContent='Page '+fmt(page+1)+' of '+fmt(pageCount);
 const container=resultList;
 const displayed=list.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
 const signature=JSON.stringify([currentTab,page,!list.length?(searching?"searching":paused?"paused":stopped?"stopped":"idle"):"",displayed.map(r=>[keyOf(r),r.score,favorites.has(keyOf(r))])]);
 if(live&&signature===visibleSignature)return;
 if(live&&performance.now()<holdUntil){deferLiveRefresh();return}
 clearTimeout(refreshTimer);refreshTimer=null;
 let anchor=null,anchorOffset=0;
 const scroll=container.scrollTop;
 if(live&&scroll>0){
  const top=container.getBoundingClientRect().top;
  for(const child of container.children){
   const bounds=child.getBoundingClientRect();
   if(child.dataset.key&&bounds.bottom>top){anchor=child.dataset.key;anchorOffset=bounds.top-top;break}
  }
 }
 container.replaceChildren();
 visibleSignature=signature;
 if(!list.length){
  const box=el('div','empty');box.append(el('div','empty-icon',currentTab==='favorites'?'☆':'↔'),el('h3','',currentTab==='favorites'?'No favourites saved':searching?'Searching…':paused?'Search paused':stopped?'Search stopped':'No matching sentences'),el('div','',currentTab==='favorites'?'Tap the star beside any result to save it.':searching?'Testing grammatical patterns for exact character symmetry.':paused?'Resume to continue finding palindromes.':stopped?'Generate palindromes to start a new search.':'Try a wider length range, more categories, or the Playful quality filter. Some exact names may have no match.'));container.append(box);
 }else{
  const fragment=document.createDocumentFragment();
  for(const r of displayed)fragment.append(createCard(r));
  container.append(fragment);
 }
 container.scrollTop=scroll;
 if(anchor){
  const match=Array.from(container.children).find(node=>node.dataset.key===anchor);
  if(match)container.scrollTop+=match.getBoundingClientRect().top-container.getBoundingClientRect().top-anchorOffset;
 }
}
function switchTab(tab){currentTab=tab;page=0;for(const x of ['results','favorites']){const b=$(x+'-tab');b.classList.toggle('active',x===tab);b.setAttribute('aria-selected',String(x===tab))} $('results').setAttribute('aria-labelledby',tab+'-tab');$('results').scrollTop=0;render()}
$('results-tab').addEventListener('click',()=>switchTab('results'));
$('favorites-tab').addEventListener('click',()=>switchTab('favorites'));
$('sort').addEventListener('change',()=>{sortMode=$('sort').value;page=0;save('sort',sortMode);$('results').scrollTop=0;render()});
$('prev-page').addEventListener('click',()=>{page--; $('results').scrollTop=0;render()});
$('next-page').addEventListener('click',()=>{page++; $('results').scrollTop=0;render()});
function updateProgress(s,done=false,isPaused=false){
 stats={...s};$('found').textContent=fmt(results.length);$('steps').textContent=fmt(s.nodes);$('checked').textContent=fmt(s.completed);
 const percent=s.total?Math.min(100,100*s.completed/s.total):done?100:0;
 $('progress').style.width=percent+'%';document.querySelector('.progress-track').setAttribute('aria-valuenow',String(Math.round(percent)));
 $('summary').textContent=stopped?'Search stopped — showing '+fmt(results.length)+' discoveries.':isPaused?'Search paused — showing '+fmt(results.length)+' discoveries.':done?fmt(results.length)+' unique sentences · search complete': s.total?'Searching '+fmt(s.completed)+' / '+fmt(s.total)+' grammar patterns…':'Preparing vocabulary…';
}
function finish(s){searching=false;paused=false;stopped=false;$('pause').hidden=true;$('generate').disabled=false;$('stop').disabled=true;updateProgress(s,true,false);render(true)}
let currentIterator=null,continueSlice=null,sliceTimer=null;
function launch(){
 const opts=readSettings(),message=validate(opts);error(message);
 if(message){setExpanded(true);return}
 if(searching)return;
 clearTimeout(sliceTimer);
 if(currentIterator)currentIterator.return();
 save('settings',opts);runId++;const id=runId;searching=true;paused=false;stopped=false;currentIterator=search(opts);results=[];resultKeys.clear();stats={nodes:0,found:0,completed:0,total:0};$('generate').disabled=true;$('stop').disabled=false;$('pause').hidden=false;$('pause').textContent='Pause';
 switchTab('results');updateProgress(stats);setExpanded(false);
 // Cooperative time slices keep inputs responsive on offline file:// pages.
 // Pagination caps DOM size even when an expanded search discovers tens of thousands of results.
 let lastRender=performance.now();
 let dirty=true;
 const slice=()=>{
  if(id!==runId||!searching)return;
  const start=performance.now();let r;
  do{
   r=currentIterator.next();
   if(r.done){finish(r.value||stats);currentIterator=null;continueSlice=null;return}
   const e=r.value;stats={nodes:e.nodes,found:e.found,completed:e.completed,total:e.total};
   if(e.type==='result'&&!resultKeys.has(keyOf(e.result))){
    resultKeys.add(keyOf(e.result));results.push(e.result);dirty=true;
   }
  }while(performance.now()-start<10);
  if(performance.now()-lastRender>250){updateProgress(stats);if(dirty){render(true);dirty=false}lastRender=performance.now()}
  sliceTimer=setTimeout(slice,0);
 };
 continueSlice=slice;
 sliceTimer=setTimeout(slice,0);
}
$('settings').addEventListener('submit',e=>{e.preventDefault();launch()});
$('stop').addEventListener('click',()=>{
 if(!searching&&!paused)return;
 // Invalidate queued work and close the iterator; this is terminal, not a pause.
 runId++;
 searching=false;paused=false;stopped=true;
 clearTimeout(sliceTimer);sliceTimer=null;
 if(currentIterator)currentIterator.return();
 currentIterator=null;continueSlice=null;
 $('stop').disabled=true;$('generate').disabled=false;$('pause').hidden=true;
 updateProgress(stats);render();
});
$('pause').addEventListener('click',()=>{
 if(searching){
  searching=false;paused=true;clearTimeout(sliceTimer);$('generate').disabled=false;$('pause').textContent='Resume';
  updateProgress(stats,false,true);render();
 }else if(paused&&currentIterator&&continueSlice){
  searching=true;paused=false;$('generate').disabled=true;$('pause').textContent='Pause';
  updateProgress(stats);sliceTimer=setTimeout(continueSlice,0);
 }
});
function updateDetailFavorite(){if(selected)$('detail-favorite').textContent=favorites.has(keyOf(selected))?'★ Saved — remove':'☆ Save favourite'}
function showDetail(r){
 selected=r;$('detail-sentence').textContent=r.sentence;const mirror=$('mirror');mirror.replaceChildren();const s=normalize(r.sentence);
 [...s].forEach((c,i)=>{const opp=s.length-1-i;const t=el('span','tile '+(i===opp?'middle':i<opp?'first':'second'),c);t.title='Position '+(i+1)+' matches position '+(opp+1);mirror.append(t)});
 updateDetailFavorite();$('detail').showModal();
}
$('detail-favorite').addEventListener('click',()=>selected&&toggleFavorite(selected));$('detail-copy').addEventListener('click',()=>selected&&copyText(selected.sentence));
$('help').addEventListener('click',()=>$('help-dialog').showModal());
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
$('export').addEventListener('click',()=>{
 const list=sortList(currentTab==='favorites'?[...favorites.values()]:results);
 if(!list.length)return;
 const contents=list.map(r=>r.sentence).join('\r\n')+'\r\n';
 const url=URL.createObjectURL(new Blob([contents],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=currentTab==='favorites'?'palindrome-favourites.txt':'palindrome-results.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast('Export prepared');
});
render();setTimeout(launch,80);
