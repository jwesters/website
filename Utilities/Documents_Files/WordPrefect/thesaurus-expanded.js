/* Full-size MyThes offline pack support and optional online search. */
const PACK_URL='https://raw.githubusercontent.com/LibreOffice/dictionaries/master/en/th_en_US_v2.dat'
const PACK_PAGE='https://github.com/LibreOffice/dictionaries/blob/master/en/th_en_US_v2.dat'
const MAX_PACK=40*1024*1024
let offlinePack=null,packStatus='loading',packTask=false
// A dedicated IndexedDB database avoids changing the document-history schema.
const packDB=new Promise(resolve=>{
 try{
  const r=indexedDB.open('WordPrefectLexicalPack',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('packs')
  r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null)
 }catch{resolve(null)}
})
async function packStore(value,method='put'){
 const db=await packDB
 if(!db)throw Error('Browser storage unavailable')
 return new Promise((resolve,reject)=>{
  try{
   const tx=db.transaction('packs',method==='get'?'readonly':'readwrite'),s=tx.objectStore('packs')
   const r=method==='get'?s.get('english'):method==='delete'?s.delete('english'):s.put(value,'english')
   tx.oncomplete=()=>resolve(r.result)
   tx.onerror=tx.onabort=()=>reject(Error('Browser storage failed'))
  }catch(e){reject(e)}
 })
}
function parseMyThes(input){
 if(typeof input!=='string'||input.length>MAX_PACK)throw Error('Invalid or oversized thesaurus file.')
 let raw=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'),i=raw.indexOf('\n')
 if(i<0||!/^\s*(?:UTF-?8|ISO[-_]?8859[-_]?\d+|CP1252|WINDOWS-1252)\s*$/i.test(raw.slice(0,i)))throw Error('Not a MyThes .dat file (missing encoding header).')
 raw='UTF-8'+raw.slice(i);i=5
 const index=new Map();let senses=0
 i++
 // Only index headwords and offsets. Sense lines are parsed when needed,
 // so the 18 MB source does not expand into millions of JS objects.
 while(i<raw.length){
  let end=raw.indexOf('\n',i);if(end<0)end=raw.length
  const header=raw.slice(i,end).trim();i=end+1
  if(!header)continue
  const m=header.match(/^([^|]+)\|(\d+)$/)
  if(!m)throw Error('Invalid entry header: '+header.slice(0,66))
  const n=Number(m[2]),start=i,word=normWord(m[1])
  if(!word||n>500)throw Error('Invalid entry count in thesaurus.')
  if(!n)continue
  for(let j=0;j<n;j++){
   if(i>=raw.length)throw Error('Incomplete thesaurus file.')
   let e=raw.indexOf('\n',i);if(e<0)e=raw.length
   if(!raw.slice(i,e).trim())throw Error('Empty sense in thesaurus.')
   i=e+1
  }
  let entries=index.get(word);if(!entries)index.set(word,entries=[])
  entries.push([start,Math.min(i,raw.length)])
  senses+=n
 }
 if(!index.size)throw Error('This file contains no usable entries.')
 return {raw,index,senses}
}
function decodeMyThes(buffer){
 if(buffer.byteLength>MAX_PACK)throw Error('Thesaurus file exceeds 40 MB.')
 const b=new Uint8Array(buffer),newline=b.indexOf(10)
 if(newline<0||newline>100)throw Error('Invalid MyThes file.')
 let enc=new TextDecoder().decode(b.slice(0,newline)).replace(/^\uFEFF/,'').trim().toLowerCase()
 if(enc==='utf8')enc='utf-8'
 if(enc==='iso8859-1'||enc==='iso8859-15')enc=enc.replace('iso','iso-')
 if(enc==='cp1252')enc='windows-1252'
 try{return new TextDecoder(enc,{fatal:true}).decode(b)}catch(e){throw Error('Unsupported encoding or damaged thesaurus file.')}
}
function unpackSenses(word,pack=offlinePack){
 if(!pack)return []
 let groups=[]
 for(const [a,b] of pack.index.get(word)||[])for(let row of pack.raw.slice(a,b).trim().split('\n')){
  let [label,...items]=row.split('|'),pos='related words',meaning=label.trim()
  const pm=meaning.match(/^\(([^)]+)\)\s*(.*)$/)
  if(pm){pos=({adj:'adjective',adv:'adverb',v:'verb',n:'noun'})[pm[1]]||pm[1];meaning=pm[2].trim()||'Similar wording'}
  const terms=[],opposites=[],related=[]
  for(let item of items){
   let s=item.trim();if(!s)continue
   const qualifier=s.match(/\s+\(([^()]+)\)\s*$/)
   if(qualifier){
    let type=qualifier[1].toLowerCase(),plain=s.slice(0,qualifier.index).trim()
    if(/antonym/.test(type)){if(plain)opposites.push(plain);continue}
    if(/(?:generic|specific|related|similar term|hypernym|hyponym|also see)/.test(type)){if(plain)related.push(plain);continue}
   }
   if(normWord(s)!==word)terms.push(s)
  }
  // Some MyThes labels themselves contain the primary synonym.
  if(!terms.length&&!related.length&&!opposites.length)continue
  groups.push({pos,meaning,terms:[...new Set(terms)],opposites:[...new Set(opposites)],related:[...new Set(related)],source:'Extended offline'})
 }
 return groups
}
const bundledLookup=thesaurusLookup
thesaurusLookup=function(value){
 const original=bundledLookup(value),forms=wordForms(value),base=forms.find(w=>offlinePack?.index.has(w))
 let extra=base?unpackSenses(base):[]
 // Exact headwords take priority; curated sense groups supplement full results.
 return {base:original.groups.length?original.base:base||original.base,groups:[...original.groups,...extra],extended:extra.length}
}
const packReady=(async()=>{
 try{const data=await packStore(null,'get')
  if(data?.raw){offlinePack=parseMyThes(data.raw);offlinePack.source=data.source||'Imported MyThes';packStatus='saved'}
  else packStatus='not installed'
 }catch{packStatus='unavailable'}
})()
const bundledCount=()=>senseIndex.size
function packLabel(){
 return offlinePack?offlinePack.index.size.toLocaleString()+' extended headwords · '+(packStatus==='saved'?'saved on this browser':'session only'):packStatus==='loading'?'Loading offline pack…':bundledCount().toLocaleString()+' built-in terms · extended pack not installed'
}
function packDialog(back=()=>thesaurusDialog()){
 modal('Offline thesaurus pack','<p><strong>'+esc(packLabel())+'</strong></p>'+(offlinePack&&packStatus!=='saved'?'<p>Browser storage was unavailable. Export the pack to keep a local copy.</p>':'')+'<p>Install the full WordNet-derived English MyThes database from the LibreOffice dictionaries repository (about 18 MB). Once installed, searches need no internet. The file is stored in this browser, not in your document.</p><p>Source: <a target="_blank" rel="noopener noreferrer" href="'+PACK_PAGE+'">LibreOffice English thesaurus</a> · <a href="https://wordnet.princeton.edu/license-and-commercial-use" target="_blank" rel="noopener noreferrer">Princeton WordNet licence</a></p><p>Alternatively, download <a href="'+PACK_URL+'" target="_blank" rel="noopener noreferrer">th_en_US_v2.dat</a> manually and import it. No .idx file is needed.</p>',{[offlinePack?'Reinstall pack':'Download & install']:()=>installRemote(back),'Import .dat':()=>importPack(back),...(offlinePack?{'Export pack':()=>{download(offlinePack.raw,'th_en_US_v2.dat','text/plain;charset=utf-8');packDialog(back)},Remove:()=>modal('Remove extended thesaurus?','<p>The bundled thesaurus and personal spelling dictionary will remain.</p>',{Remove:async()=>{try{await packStore(null,'delete');offlinePack=null;packStatus='not installed';packDialog(back)}catch{notice('Could not remove the saved pack.')}}},'Cancel')}:{}),Back:back},'Close')
}
function loadingDialog(title,description,controller){
 modal(title,'<p>'+esc(description)+'</p><div class="proof-loading" role="status">Please wait…</div>',{'Cancel operation':()=>controller.abort()},'Close')
 let titleNode=dlg.querySelector('.popup-title')
 return ()=>dlg.open&&dlg.querySelector('.popup-title')===titleNode
}
async function usePack(raw,source,controller){
 let next=parseMyThes(raw);if(controller.signal.aborted)throw Error('Cancelled')
 next.source=source
 if(source==='LibreOffice'&&next.index.size<20000)throw Error('Downloaded file is incomplete.')
 let state='saved'
 try{await packStore({raw:next.raw,source})}catch{state='session'}
 offlinePack=next;packStatus=state
 return next
}
async function installRemote(back){
 await packReady
 if(packTask)return notice('A thesaurus installation is already running.')
 packTask=true
 const c=new AbortController(),active=loadingDialog('Installing offline thesaurus','Downloading the extended database from LibreOffice. This may take a minute.',c)
 let timer=setTimeout(()=>c.abort(),120000)
 try{
  let res=await fetch(PACK_URL,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('Download failed ('+res.status+').')
  if(Number(res.headers.get('content-length'))>MAX_PACK)throw Error('Download exceeds 40 MB.')
  let raw=decodeMyThes(await res.arrayBuffer())
  await usePack(raw,'LibreOffice',c)
  if(active())packDialog(back);else notice('Extended thesaurus installed · '+packLabel())
 }catch(e){
  if(active())modal('Offline pack not installed','<p>'+esc(c.signal.aborted?'Download cancelled or timed out.':e.message)+'</p><p>Download the <a href="'+PACK_URL+'" target="_blank" rel="noopener noreferrer">MyThes data file</a> manually, then use Import .dat.</p>',{'Import .dat':()=>importPack(back),Back:()=>packDialog(back)},'Close')
 }finally{clearTimeout(timer);packTask=false}
}
function importPack(back){
 modal('Import offline thesaurus','<p>Choose the original MyThes <strong>.dat</strong> file (up to 40 MB). An existing pack will be replaced after validation.</p><input id="thes-file" type="file" accept=".dat,.txt,text/plain">',{Import:()=>{},Back:()=>packDialog(back)},'Cancel')
 const input=dlg.querySelector('#thes-file'),button=dlg.querySelector('#buttons button')
 if(!input||!button)return
 button.onclick=async()=>{
  if(!input.files?.length)return notice('Choose a .dat file first.')
  if(packTask)return notice('A thesaurus installation is already running.')
  let f=input.files[0];if(f.size>MAX_PACK)return notice('File exceeds 40 MB.')
  packTask=true
  const c=new AbortController(),active=loadingDialog('Importing offline thesaurus','Validating and indexing '+f.name,c)
  try{await usePack(decodeMyThes(await f.arrayBuffer()),'Imported MyThes',c);if(active())packDialog(back)}
  catch(e){if(active())modal('Import failed','<p>'+esc(e.message)+'</p>',{'Try again':()=>importPack(back),Back:()=>packDialog(back)},'Close')}
  finally{packTask=false}
 }
}
actions['Offline thesaurus pack']=()=>packDialog()
function normalizedOnlineList(values,q){
 return [...new Set((Array.isArray(values)?values:[]).filter(w=>typeof w==='string').map(w=>w.trim()).filter(w=>w&&w.length<=100&&normWord(w)!==q))].slice(0,50)
}
async function onlineData(q,provider,signal,request=fetch){
 const get=async url=>{let r=await request(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status===404?'No entry found.':'Service returned '+r.status+'.');return r.json()}
 if(provider==='Datamuse'){
  let lists=await Promise.all(['rel_syn','rel_ant','ml'].map(relation=>get('https://api.datamuse.com/words?'+new URLSearchParams({[relation]:q,max:'45'}))))
  let [terms,opposites,related]=lists.map(x=>normalizedOnlineList(Array.isArray(x)?x.map(v=>v.word):[],q))
  related=related.filter(w=>!terms.includes(w)&&!opposites.includes(w))
  return [{pos:'Synonyms',meaning:'WordNet relations · Datamuse',terms,opposites,related,source:'Datamuse'}].filter(g=>g.terms.length||g.opposites.length||g.related.length)
 }
 let data=await get('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(q)),result=[]
 for(let entry of Array.isArray(data)?data:[])for(let m of entry.meanings||[]){
  if(!m||typeof m!=='object')continue
  const terms=normalizedOnlineList([...(m.synonyms||[]),...(m.definitions||[]).flatMap(d=>d.synonyms||[])],q)
  const opposites=normalizedOnlineList([...(m.antonyms||[]),...(m.definitions||[]).flatMap(d=>d.antonyms||[])],q)
  if(terms.length||opposites.length)result.push({pos:m.partOfSpeech||'Related words',meaning:m.definitions?.[0]?.definition||'Free Dictionary API',terms,opposites,related:[],source:'Free Dictionary API'})
 }
 return result
}
function onlineDialog(q='',target=null,original='',provider='Datamuse'){
 modal('Online thesaurus',field('Word or short phrase','word',q,'text','maxlength="100"')+pick('Service','provider',['Datamuse','Free Dictionary API'],provider)+'<p class="proof-note">Only the entered word or phrase will be sent to the chosen service, not your document. Datamuse plans to require API keys from February 2027; Free Dictionary API is an alternative.</p>',{'Search online':v=>onlineSearch(v.word,v.provider,target,original),Offline:()=>thesaurusResults(q,target,original)},'Cancel')
}
async function onlineSearch(value,provider,target,original){
 let q=normWord(value)
 if(!q||q.length>100||!/[\p{L}]/u.test(q)||/\n/.test(q)){onlineDialog(q,target,original,provider);return notice('Enter a word or short phrase.')}
 let activeDoc=doc,c=new AbortController(),active=loadingDialog('Online thesaurus','Looking up “'+q+'” using '+provider+'.',c)
 let timeout=setTimeout(()=>c.abort(),20000)
 try{
  let groups=await onlineData(q,provider,c.signal)
  if(!active()||doc!==activeDoc)return
  showThesaurusGroups(q,q,groups,target,original,{source:provider,online:true,provider})
 }catch(e){if(active())modal('Online thesaurus unavailable','<p>'+esc(c.signal.aborted?'Lookup cancelled or timed out.':e.message)+'</p><p>Try the other service or use the offline thesaurus.</p>',{'Try other service':()=>onlineDialog(q,target,original,provider==='Datamuse'?'Free Dictionary API':'Datamuse'),Offline:()=>thesaurusResults(q,target,original),Back:()=>onlineDialog(q,target,original,provider)},'Close')}
 finally{clearTimeout(timeout)}
}
actions['Online thesaurus']=()=>{let {word,target}=selectedWord();onlineDialog(word,target,word)}
// Keep all search, installation, and results dialogs in WordPrefect's UI.
thesaurusDialog=function(seed='',target=null,original=''){
 modal('Pocket thesaurus',field('Look up a word or phrase','word',seed,'text','maxlength="100"')+'<p class="proof-note">'+esc(packLabel())+'</p>',{Search:v=>thesaurusResults(v.word,target,original),Online:v=>onlineDialog(v.word,target,original),'Offline pack':v=>packDialog(()=>thesaurusDialog(v.word,target,original))},'Close')
 // Update the count if IndexedDB finishes loading while the dialog is open.
 let marker=dlg.querySelector('.proof-note');packReady.then(()=>{if(marker?.isConnected)marker.textContent=packLabel()})
}
thesaurusResults=function(query,target,original){
 let q=normWord(query)
 if(!q)return thesaurusDialog('',target,original)
 if(q.length>100){thesaurusDialog(q.slice(0,100),target,original);return notice('Use a word or short phrase.')}
 if(packStatus==='loading'){packReady.then(()=>{if(!dlg.open)thesaurusResults(q,target,original)});return}
 let {base,groups}=thesaurusLookup(q)
 showThesaurusGroups(q,base,groups,target,original,{source:offlinePack?'Built-in + extended offline':'Built-in offline'})
}
function showThesaurusGroups(q,base,groups,target,original,options={}){
 const back=()=>options.online?onlineDialog(q,target,original,options.provider):thesaurusDialog(q,target,original)
 const other=()=>options.online?thesaurusResults(q,target,original):onlineDialog(q,target,original)
 if(!groups.length){
  let alternatives=options.online?[]:suggestions(q).filter(w=>thesaurusLookup(w).groups.length)
  modal('Thesaurus · '+q,'<p>No '+(options.online?'online':'offline')+' entry found.</p>'+(alternatives.length?pick('Try a spelling','retry',alternatives):'')+(!options.online&&!offlinePack?'<p>Install the extended offline pack for much broader coverage.</p>':''),{...(alternatives.length?{'Try spelling':v=>thesaurusResults(v.retry,target,original)}:{}),[options.online?'Offline':'Online']:other,...(!options.online?{'Offline pack':()=>packDialog(back)}:{}),Back:back},'Close')
  return
 }
 const excludes=w=>[q,base].includes(normWord(w))
 let all=[...new Set(groups.flatMap(g=>[...g.terms,...(g.related||[]),...g.opposites]).filter(w=>!excludes(w)))],first=all[0]||q
 const wordButton=(w,cls='')=>'<button type="button" data-alt="'+esc(w)+'" class="sense-word '+cls+'">'+esc(w)+'</button>'
 const section=(list,cls='')=>list.filter(w=>!excludes(w)).map(w=>wordButton(w,cls)).join('')
 const cards=groups.slice(0,80).map(g=>'<section class="sense-card"><strong>'+esc(g.pos)+'</strong> — '+esc(g.meaning)+(g.source?'<small class="sense-source">'+esc(g.source)+'</small>':'')+'<div class="sense-words">'+section(g.terms)+'</div>'+(g.opposites.length?'<div class="sense-inverse">Opposites: '+section(g.opposites,'opposite')+'</div>':'')+((g.related||[]).length?'<div class="sense-inverse">Related terms: '+section(g.related,'related')+'</div>':'')+'</section>').join('')
 let body='<p class="proof-note">'+esc(options.source||'Offline')+' · '+groups.length+' meaning group'+(groups.length!==1?'s':'')+(base!==q?' · base form: '+esc(base):'')+'</p>'+field('Chosen word or phrase','choice',first)+'<div class="sense-list">'+cards+'</div>'
 const canReplace=target&&ed.contains(target.commonAncestorContainer)&&normWord(original)===q&&normWord(target.toString())===normWord(original)
 modal('Thesaurus · '+q,body,{[canReplace?'Replace word':'Insert']:v=>{
  if(!v.choice.trim())return
  if(canReplace&&ed.contains(target.commonAncestorContainer)&&normWord(target.toString())===normWord(original))setTarget(target)
  else if(canReplace)return notice('The selected word changed. Look it up again.')
  else if(target&&ed.contains(target.commonAncestorContainer)){let r=target.cloneRange();r.collapse(false);setTarget(r)}
  insert(matchingCase(canReplace?original:'',v.choice.trim()))
 },'Look up chosen':v=>options.online?onlineDialog(v.choice,target,original,options.provider):thesaurusResults(v.choice,target,original),[options.online?'Offline':'Online']:other,Back:back},'Close')
 dlg.querySelectorAll('[data-alt]').forEach(b=>b.onclick=()=>{dlg.querySelector('[name=choice]').value=b.dataset.alt;dlg.querySelectorAll('[data-alt]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.alt===b.dataset.alt)))})
}
