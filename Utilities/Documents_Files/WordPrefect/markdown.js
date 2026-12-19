'use strict'
function safeMdLink(url){
 if(!url||/[\u0000-\u001f\u007f\\]/.test(url))return false
 const s=url.trim()
 return !!s&&(/^(https?:\/\/|mailto:)/i.test(s)||!(/^[^/?#]*:/.test(s)||s.startsWith('//')))
}
function renderMarkdown(source){
 const renderer=new marked.Renderer()
 renderer.html=({text})=>/^<br\s*\/?>$/i.test(text.trim())?'<br>':esc(text)
 renderer.image=({href,text})=>safeMdLink(href)?'<span data-image="'+esc(href)+'">'+esc(text||'')+'</span>':esc(text)
 renderer.checkbox=({checked})=>checked?'☑ ':'☐ '
 let raw=marked.parse(source,{gfm:true,renderer})
 let tmp=document.createElement('template')
 tmp.innerHTML=clean(raw)
 // Strip indentation between blocks without losing spaces between inline runs.
 const blocks=/^(P|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE|TABLE|TR|TH|TD|TBODY|THEAD|HR)$/
 function tidy(el){
  if(el.tagName==='PRE'||el.tagName==='CODE')return
  for(let n of [...el.childNodes]){
   if(n.nodeType===1)tidy(n)
   else if(n.nodeType===3&&n.data.includes('\n')){
    if(!n.data.trim()&&(blocks.test(n.previousSibling?.tagName)||blocks.test(n.nextSibling?.tagName)))n.remove()
    else n.data=n.data.replace(/\s*\n\s*/g,' ')
   }
  }
 }
 tidy(tmp.content)
 return tmp.innerHTML
}
function markdownSource(){
 return typeof doc.mdSource==='string'?doc.mdSource:toMarkdown(ed)
}
function toMarkdown(root){
 const inlineText=s=>s.replace(/\u00a0/g,' ').replace(/([\\\x60*_[\]~<>])/g,'\\$1').replace(/&(?=#?\w+;)/g,'&amp;')
  .replace(/^([ \t]{0,3})(#{1,6}(?=\s|$)|[-+](?=\s|$)|-{3,}$|={2,}$)/gm,'$1\\$2').replace(/^(\s*\d+)([.)])(?=\s)/gm,'$1\\$2')
 const url=s=>s.replace(/[()<>\s]/g,c=>'%'+c.charCodeAt(0).toString(16).padStart(2,'0'))
 const wrap=(s,m)=>s.trim()?s.match(/^\s*/)[0]+m+s.trim()+m+s.match(/\s*$/)[0]:s
 const fence=(s,n)=>String.fromCharCode(96).repeat(Math.max(n,...(s.match(/\x60+/g)||[]).map(x=>x.length+1)))
 const block=/^(DIV|P|H[1-6]|UL|OL|BLOCKQUOTE|PRE|TABLE|HR|SECTION)$/
 function contents(n){
  let out='',prevBlock=false
  for(let c of n.childNodes){
   let b=block.test(c.tagName),s=emit(c)
   if(!s)continue
   if((b||prevBlock)&&out)out=out.trimEnd()+'\n\n'
   out+=s;prevBlock=b
  }
  return out
 }
 function emit(n){
  if(n.nodeType===3)return inlineText(n.data).replace(/\r?\n/g,'  \n')
  if(n.nodeType!==1)return ''
  let k=n.tagName
  if(n.dataset.tex)return '$'+n.dataset.tex+'$'
  if(k==='IMG')return '!['+inlineText(n.alt||'Picture')+']('+n.getAttribute('src')+')'
  if(k==='BR')return '  \n'
  if(k==='HR')return '---'
  if(k==='PRE'){
   let s=n.textContent.replace(/\n$/,''),f=fence(s,3),lang=n.firstElementChild?.className.match(/^language-([\w.+#-]+)$/)?.[1]||''
   return f+lang+'\n'+s+'\n'+f
  }
  if(k==='CODE'){
   let s=n.textContent,f=fence(s,1),pad=/^\x60|\x60$|^ .* $/.test(s)?' ':''
   return f+pad+s+pad+f
  }
  if(k==='UL'||k==='OL'){
   return [...n.children].filter(c=>c.tagName==='LI').map((li,i)=>{
    let prefix=k==='OL'?((Number.isFinite(n.start)?n.start:1)+i)+'. ':'- '
    let text=contents(li).trim().replace(/^☑\s*/,'[x] ').replace(/^☐\s*/,'[ ] ')
    return prefix+text.replace(/\n/g,'\n'+' '.repeat(prefix.length))
   }).join('\n')
  }
  if(k==='TABLE'){
   let rows=[...n.rows].map(row=>[...row.cells].map(c=>contents(c).trim().replace(/\n+/g,'<br>').replace(/\|/g,'\\|')))
   if(!rows.length)return ''
   let width=Math.max(...rows.map(r=>r.length))
   rows.splice(1,0,Array(width).fill('---'))
   return rows.map(r=>'| '+Array.from({length:width},(_,i)=>r[i]||'').join(' | ')+' |').join('\n')
  }
  let s=contents(n)
  if(/^H[1-6]$/.test(k))return '#'.repeat(+k[1])+' '+s.trim()
  if(k==='BLOCKQUOTE')return s.trim().split('\n').map(x=>'> '+x).join('\n')
  if(k==='A'&&safeMdLink(n.getAttribute('href')))return '['+s+']('+url(n.getAttribute('href'))+')'
  if(k==='SPAN'&&safeMdLink(n.dataset.image))return '!['+s+']('+url(n.dataset.image)+')'
  if(k==='STRONG'||k==='B'||['bold','700'].includes(n.style.fontWeight))s=wrap(s,'**')
  if(k==='I'||k==='EM'||n.style.fontStyle==='italic')s=wrap(s,'*')
  if(['DEL','S','STRIKE'].includes(k)||n.style.textDecoration.includes('line-through'))s=wrap(s,'~~')
  return s
 }
 let s=contents(root).trimEnd()
 return s?s+'\n':''
}
const mdDialog=$('#markdown'),mdText=$('#mdtext'),mdPreview=$('#mdpreview'),mdStatus=$('#mdstatus')
let mdOriginal='',mdTimer,mdRendered='',mdDirty=false,mdRecovered=false,mdDraftTimer,mdDraftFailed=false
const mdDraftKey=()=> 'wp6.md-draft.'+doc.uid
function clearMdDraft(){clearTimeout(mdDraftTimer);try{localStorage.removeItem(mdDraftKey())}catch{}}
function saveMdDraft(){clearTimeout(mdDraftTimer);if(!mdDialog.open)return;if(!mdDirty){clearMdDraft();return}try{localStorage.setItem(mdDraftKey(),JSON.stringify({source:mdText.value,base:mdOriginal}));mdDraftFailed=false}catch{mdDraftFailed=true;mdStatus.textContent='Draft recovery unavailable. Export or Apply before closing.'}}
function mdRefresh(){
 clearTimeout(mdTimer)
 try{
  mdRendered=renderMarkdown(mdText.value)
  mdPreview.innerHTML=mdRendered
  mdStatus.textContent=mdDraftFailed?'Draft recovery unavailable. Export or Apply before closing.':mdRecovered?'Recovered unapplied Markdown draft. Apply or Open copy to keep it.':mdDirty?'Markdown changes pending · Apply to update the document.':'Apply updates the document. Open copy keeps the original.'
  $('#mdapply').disabled=$('#mdnew').disabled=false
  return true
 }catch{
  mdStatus.textContent='Preview unavailable. Export .md to keep your source.'
  $('#mdapply').disabled=$('#mdnew').disabled=true
  return false
 }
}
function mdShow(preview){
 mdDialog.classList.toggle('showpreview',preview)
 $('#mdtoggle').textContent=preview?'Source':'Preview'
 if(!preview)mdText.focus()
}
actions.Markdown=()=>{
 remember()
 mdText.value=markdownSource();mdOriginal=mdText.value;mdDirty=false;mdRecovered=false;mdDraftFailed=false
 try{let d=JSON.parse(localStorage.getItem(mdDraftKey())||'null');if(d&&typeof d.source==='string'&&d.source!==mdOriginal){mdText.value=d.source;mdDirty=mdRecovered=true}}catch{}
 mdDialog.showModal();mdShow(false);mdRefresh()
 mdText.setSelectionRange(0,0);mdText.scrollTop=mdPreview.scrollTop=0
}
mdText.oninput=()=>{mdDirty=mdText.value!==mdOriginal;mdRecovered=false;clearTimeout(mdTimer);clearTimeout(mdDraftTimer);mdTimer=setTimeout(mdRefresh,140);mdDraftTimer=setTimeout(saveMdDraft,300)}
function mdFinish(){clearTimeout(mdTimer);clearMdDraft();mdDialog.close();mdDirty=false;focusEd()}
function mdCancel(){
 if(!mdDirty){mdFinish();return}
 themedDecision('Discard changes?','Your unapplied Markdown edits will be discarded. The formatted document will remain unchanged.',mdFinish)
}
mdDialog.oncancel=e=>{e.preventDefault();mdCancel()}
$('#mdclose').onclick=mdCancel
$('#mdx').onclick=mdCancel
$('#mdtoggle').onclick=()=>{mdRefresh();mdShow(!mdDialog.classList.contains('showpreview'))}
$('#mdapply').onclick=()=>{
 if(!mdDirty){mdFinish();return}
 if(!mdRefresh())return
 mdFinish();ed.innerHTML=mdRendered;end();changed();doc.mdSource=mdText.value;storeDocs()
}
$('#mdnew').onclick=()=>{
 if(!mdRefresh())return
 mdFinish();add({...doc,name:doc.name+' (Markdown)',path:null,html:mdRendered,mdSource:mdText.value})
}
$('#mddownload').onclick=()=>{
 download(mdText.value,(doc.name.replace(/\.(md|markdown|mdown)$/i,'')||'Document')+'.md','text/markdown;charset=utf-8')
 mdStatus.textContent='Export requested. Apply to update the open document.'
}
$('#mdcopy').onclick=()=>{
 mdShow(false);let a=mdText.selectionStart,b=mdText.selectionEnd;mdText.select()
 try{if(document.execCommand('copy')){mdText.setSelectionRange(a,b);mdStatus.textContent='Markdown copied.';return}}catch{}
 mdStatus.textContent='Source selected. Use Ctrl+C or your device’s Copy command.'
}
mdDialog.onkeydown=e=>{
 if(e.key==='F1'){e.preventDefault();mdCancel()}
 if(e.ctrlKey||e.metaKey){
  let key=e.key.toLowerCase()
  if(key==='s'){e.preventDefault();$('#mddownload').click()}
  if(key==='enter'){e.preventDefault();$('#mdapply').click()}
  if(['b','i','k'].includes(key)){e.preventDefault();mdInsert(({b:'**',i:'*',k:'link'})[key])}
 }
}
function mdInsert(type){
 mdShow(false)
 let a=mdText.selectionStart,b=mdText.selectionEnd,s=mdText.value.slice(a,b)
 let before='',after='',body=s||'text'
 if(['#','- ','- [ ] '].includes(type)){
  a=mdText.value.lastIndexOf('\n',a-1)+1
  let prefix=type==='#'?'## ':type
  body=mdText.value.slice(a,b).split('\n').map(x=>prefix+x).join('\n')
 }else if(type==='link'){before='[';after='](https://example.com)'}
 else if(type==='code'){before=s.includes('\n')?'\x60\x60\x60\n':'\x60';after=s.includes('\n')?'\n\x60\x60\x60':'\x60'}
 else if(type==='table'){
  before=a?'\n\n':'';body='| Heading | Heading |\n| --- | --- |\n| Value | Value |';after='\n\n'
 }else before=after=type
 mdText.setSelectionRange(a,b)
 const inserted=before+body+after
 if(!document.execCommand('insertText',false,inserted))mdText.setRangeText(inserted,a,b,'end')
 let start=a+before.length
 if(type==='link')mdText.setSelectionRange(start+body.length+2,start+body.length+21)
 else if(!s&&['*','**','code'].includes(type))mdText.setSelectionRange(start,start+body.length)
 else mdText.setSelectionRange(start+body.length,start+body.length)
 mdText.oninput()
}
for(let button of mdDialog.querySelectorAll('[data-wrap]'))button.onclick=()=>mdInsert(button.dataset.wrap)
for(let el of [ed,mdPreview])el.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()})
window.addEventListener('pagehide',saveMdDraft)
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveMdDraft()})
