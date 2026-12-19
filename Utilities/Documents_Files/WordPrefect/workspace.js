'use strict'
let revisionTimer,sessionHistory=[],archiveOK=false,lastVersion=new Map()
const dbReady=new Promise(resolve=>{
 try{
 let req=indexedDB.open('WordPrefectWeb',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('history',{keyPath:'id',autoIncrement:true})
 req.onsuccess=()=>{archiveOK=true;resolve(req.result)}
 req.onerror=req.onblocked=()=>resolve(null)
 }catch{resolve(null)}
})
async function snapshot(d,force=false){
 if(!d||!d.html)return
 let data={...d},last=lastVersion.get(data.uid)
 if(!force&&last&&Object.keys(data).every(k=>data[k]===last[k]))return
 lastVersion.set(data.uid,data);if(lastVersion.size>40)lastVersion.delete(lastVersion.keys().next().value)
 let entry={data,time:Date.now()},db=await dbReady
 sessionHistory.unshift(entry);sessionHistory.length=Math.min(40,sessionHistory.length)
 if(!db)return
 try{
 let tx=db.transaction('history','readwrite'),store=tx.objectStore('history')
 store.add(entry);let req=store.getAllKeys()
 req.onsuccess=()=>req.result.slice(0,-40).forEach(id=>store.delete(id))
 tx.onabort=()=>archiveOK=false
 }catch{archiveOK=false}
}
function scheduleRevision(){
 clearTimeout(revisionTimer)
 revisionTimer=setTimeout(()=>snapshot(doc),3500)
}
async function getHistory(){
 let db=await dbReady
 if(!db||!archiveOK)return sessionHistory
 return new Promise(resolve=>{
 let req=db.transaction('history').objectStore('history').getAll()
 req.onsuccess=()=>resolve(req.result.reverse());req.onerror=()=>resolve(sessionHistory)
 })
}
function plain(d){
 let temp=document.createElement('div');temp.innerHTML=d.html
 temp.querySelectorAll('[data-tex]').forEach(n=>n.textContent=n.dataset.tex)
 temp.querySelectorAll('br,p,li,div,tr,h1,h2,h3,h4,h5,h6').forEach(n=>n.after('\n'))
 return temp.textContent.trim()
}
actions['Revision history']=async()=>{
 storeDocs()
 let list=await getHistory()
 if(dlg.open)return
 let options=list.map((x,i)=>(i+1)+' · '+new Date(x.time).toLocaleString()+' · '+x.data.name)
 let chosen=v=>list[parseInt(v.rev)-1].data
 modal('Revision history', '<p>'+(archiveOK?'Last 40 snapshots across all documents in this browser.':'Browser storage unavailable. Only this session is shown.')+'</p>'+(list.length?pick('Saved revisions','rev',options)+'<pre id="peek"></pre>':'No revisions yet. Type a few words and save a snapshot.'),{...(list.length?{'Restore copy':v=>add({...chosen(v),name:chosen(v).name+' (restored)',path:null,uid:null}),Compare:v=>comparison(plain(chosen(v)),plain(doc),'Revision → current draft')}:{}),'Snapshot now':async()=>{if(!ed.innerHTML)return notice('Document is empty');storeDocs();await snapshot(doc,true);actions['Revision history']()}},'Close')
 if(list.length){let s=dlg.querySelector('select');s.onchange=()=>$('#peek').textContent=plain(list[s.selectedIndex].data).slice(0,700);s.onchange()}
}
function diffWords(a,b){
 let tokenize=s=>s.match(/[\p{L}\p{N}’']+|\s+|[^\p{L}\p{N}\s’']/gu)||[]
 let x=tokenize(a),y=tokenize(b),result=[],del=0,ins=0
 function emit(t,k=''){if(!t)return;if(k&&t.trim())k==='del'?del++:ins++;result.push(k?'<'+k+'>'+esc(t)+'</'+k+'>':esc(t))}
 let start=0
 while(start<x.length&&x[start]===y[start])emit(x[start++])
 let m=x.length,n=y.length
 while(m>start&&n>start&&x[m-1]===y[n-1]){m--;n--}
 if((m-start+1)*(n-start+1)>2500000){
 emit(x.slice(start,m).join(''),'del');emit(y.slice(start,n).join(''),'ins')
 }else{
 let w=n-start+1,d=new Uint32Array(w*(m-start+1))
 for(let i=m-1;i>=start;i--)for(let j=n-1;j>=start;j--){let k=(i-start)*w+j-start;d[k]=x[i]===y[j]?1+d[k+w+1]:Math.max(d[k+1],d[k+w])}
 let i=start,j=start
 while(i<m||j<n){
 let k=(i-start)*w+j-start
 if(i<m&&j<n&&x[i]===y[j]){emit(x[i++]);j++}
 else if(i<m&&(j===n||d[k+w]>=d[k+1]))emit(x[i++],'del')
 else emit(y[j++],'ins')
 }
 }
 emit(y.slice(n).join(''))
 return {html:result.join(''),del,ins}
}
function comparison(a,b,title){
 let r=diffWords(a,b)
 modal('Compare text','<p>'+esc(title)+'</p><p>'+(a===b?'Text is identical.':'<del>Removed</del> · <ins>Added</ins>')+'</p><div id="diff">'+r.html+'</div>',{},'Close')
}
actions['Compare documents']=()=>{
 storeDocs()
 let other=docs.map((d,i)=>i===idx?'':(i+1)+' · '+d.name).filter(Boolean)
 if(!other.length)return modal('Compare documents','Open another document or compare a saved revision.',{'Revision history':actions['Revision history'],'Import file':actions['Import file']})
 modal('Compare documents',pick('Compare current text against','which',other),{Compare:v=>{let d=docs[parseInt(v.which)-1];comparison(plain(d),plain(doc),d.name+' → '+doc.name)}})
}
function patternFor(q,type){
 if(type==='Regular expression')return q
 return [...q].map(c=>type==='Wildcard'&&c==='*'?'[^\\n]*':type==='Wildcard'&&c==='?'?'[^\\n]':c.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('')
}
function searchWorker(){
 onmessage=({data:[text,pattern,cs]})=>{
 try{
 let re=new RegExp(pattern,cs?'gu':'giu'),found=[]
 for(let m of text.matchAll(re)){
 if(m[0])found.push([m.index,m[0].length])
 if(found.length>10000)throw Error('Too many matches. Narrow your search.')
 }
 postMessage({found})
 }catch(e){postMessage({error:e.message})}
 }
}
let advanced={q:'',kind:'Literal',style:'Any',cs:false},cursor=0
actions['Advanced search']=()=>{
 modal('Advanced search',field('Find','q',advanced.q)+pick('Search mode','kind',['Literal','Wildcard','Regular expression'],advanced.kind)+pick('Formatting','style',['Any','Bold','Italic','Underline','Heading','Code'],advanced.style)+check(' Match case','cs',advanced.cs)+'<p>Wildcards use ? for one character and * for a sequence. Leave Find empty to search by formatting alone.</p>',{Search:v=>{
 if(!v.q&&v.style==='Any')return notice('Enter a pattern or choose formatting')
 if(JSON.stringify(v)!==JSON.stringify(advanced))cursor=0;advanced=v
 let {t,range}=scan(),original=ed.innerHTML,current=doc
 let selectors={Bold:'b,strong,[style*="font-weight: bold"]',Italic:'i,em,[style*="font-style: italic"]',Underline:'u,[style*="underline"]',Heading:headingSelector,Code:'code,pre'}
 function results(found){
 if(current!==doc||ed.innerHTML!==original||dlg.open)return
 let matches=found.filter(([i,l])=>{let r=range(i,l);if(!r)return false
 if(v.style==='Any')return true
 let a=r.startContainer.parentElement.closest(selectors[v.style]);return a&&a.contains(r.endContainer)})
 if(!matches.length)return notice('No matches')
 function next(){
 let index=matches.findIndex(([i])=>i>=cursor);if(index<0)index=0
 let [i,l]=matches[index];cursor=i+l;selectRange(range(i,l))
 modal('Match '+(index+1)+' of '+matches.length,esc(t.slice(Math.max(0,i-35),i))+'<mark>'+esc(t.slice(i,i+l))+'</mark>'+esc(t.slice(i+l,i+l+35)),{Next:next,'New search':actions['Advanced search']},'Select')
 }
 next()
 }
 let url=URL.createObjectURL(new Blob(['('+searchWorker.toString()+')()'],{type:'text/javascript'}))
 try{
 let worker=new Worker(url),id=setTimeout(()=>{worker.terminate();notice('Search timed out. Try a simpler expression.')},1800)
 worker.onmessage=({data})=>{clearTimeout(id);worker.terminate();if(data.error)return notice(data.error);results(data.found)}
 worker.postMessage([t,v.q?patternFor(v.q,v.kind):'\\S+',v.cs])
 }catch{notice('Search workers unavailable. Use Find.')}finally{URL.revokeObjectURL(url)}
 }})
}
function refreshTabs(){
 let tabs=$('#tabs');tabs.hidden=prefs.tabs===false||docs.length===1
 if(tabs.hidden)return
 let list=JSON.stringify([idx,...docs.map(d=>d.name)])
 if(tabs.dataset.list===list)return
 tabs.dataset.list=list;tabs.replaceChildren()
 docs.forEach((d,i)=>{let b=document.createElement('button');b.textContent=d.name;b.className=i===idx?'on':'';b.onclick=()=>switchTo(i);tabs.append(b)})
 let plus=document.createElement('button');plus.textContent='+';plus.title='New document';plus.onclick=actions.New;tabs.append(plus)
 tabs.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
actions['Document tabs']=()=>{prefs.tabs=prefs.tabs===false;view();refreshTabs();notice(prefs.tabs?'Tabs appear with two or more drafts':'Tabs hidden')}
actions['Focus mode']=()=>{$('#unfocus').hidden=!document.body.classList.toggle('focus');focusEd()}
function setScreenFont(){
 let s=document.documentElement.style
 s.setProperty('--screenfont',({'VGA compact':'Prefect16','VGA tall':'Prefect20'})[prefs.screen]||'var(--mono)')
 s.setProperty('--screensize',(prefs.pixels||18)+'px')
}
actions['Screen font']=()=>modal('Text view font',pick('Typeface','screen',['Classic','VGA compact','VGA tall'],prefs.screen)+pick('Size in pixels','pixels',[14,16,18,20,22,24,28,32],prefs.pixels||18),{Apply:v=>{Object.assign(prefs,v);setScreenFont();view()}})
const layers={
 Shift:['QuickWords','Advanced search','Revision history','Outdent','Next document','Italic','Print / PDF','Font','Macro library','Open drive'],
 Ctrl:['Thesaurus','Replace','Compare documents','Paragraph style','Document tabs','Equation','Print preview','Page setup','Play macro','Save as','Statistics','Spelling'],
 Alt:['Help','Typing options','Reveal Codes',null,'Screen font','Picture','GrammarClassic','Table of contents','Record macro','Focus mode']
}
for(let [mod,layer] of Object.entries(layers))layer.forEach((a,i)=>{if(a)short[mod+'+F'+(i+1)]=a})
const abbreviations={'QuickWords':'Words','Advanced search':'Search','Revision history':'History','Next document':'Next','Print / PDF':'Print','Macro library':'Macros','Open drive':'Files','Compare documents':'Compare','Paragraph style':'Style','Document tabs':'Tabs','Print preview':'Preview','Page setup':'Setup','Play macro':'Play','Statistics':'Stats','Spelling':'Spell','Typing options':'Typing','Reveal Codes':'Codes','Screen font':'Screen','GrammarClassic':'Grammar','Table of contents':'Contents','Record macro':'Record','Focus mode':'Focus','Equation':'Math','Thesaurus':'Synonyms'}
let shown=''
function keyStrip(e={}){
 let mod=e.altKey?'Alt':e.ctrlKey||e.metaKey?'Ctrl':e.shiftKey?'Shift':''
 if(shown===mod)return
 shown=mod
 $('#keys').innerHTML=(layers[mod]||keys).map((a,i)=>a?btn('<kbd>F'+(i+1)+'</kbd>'+(mod?abbreviations[a]||a:labels[i]),a):'<span class="reserved">F4</span>').join('')
 $('#keys').dataset.mod=mod
}
window.addEventListener('keydown',keyStrip)
window.addEventListener('keyup',keyStrip)
window.addEventListener('blur',()=>keyStrip())
document.addEventListener('visibilitychange',()=>{if(document.hidden){storeDocs();snapshot(doc)}})
for(let d of docs)d.uid??=Date.now()+'-'+Math.random()
setScreenFont();switchTo(idx);snapshot(doc)
