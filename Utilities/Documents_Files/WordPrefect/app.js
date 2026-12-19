'use strict'
const $=s=>document.querySelector(s),ed=$('#ed'),dlg=$('#popup'),menu=$('#menu'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),btn=(s,a=s)=>'<button data-do="'+esc(a)+'">'+s+'</button>'
const menus={
File:'New|Templates|Open drive|Import file|Save|Save as|Revision history|Export|Print preview|Print / PDF|Close document|Exit',
Edit:'Undo|Redo|Cut|Copy|Paste|Select all|Find|Replace|Advanced search|Compare documents|Insert date|Insert symbol',
View:'Text view|Page view|Markdown|Reveal Codes|Focus mode|Screen font|Document tabs|Modern conveniences|Full screen|Preferences',
Format:'Paragraph style|Font|Bold|Italic|Underline|Strike|Superscript|Subscript|Clear formatting|Left|Centre|Right|Justify|Indent|Outdent|Bullets|Numbering|Page setup',
Layout:'Equation|Picture|Table of contents|Page setup|Header and footer|Insert table|Add row|Delete row|Footnote|Endnote|Insert tab',
Tools:'Typing options|QuickWords|Spelling|GrammarClassic|Writing report|Online grammar|Thesaurus|Online thesaurus|Offline thesaurus pack|Dictionary lookup|Personal dictionary|Statistics|Record macro|Play macro|Macro library|Mail merge',
Window:'Documents|Next document|Close document',Help:'Help|Keyboard|About'}
const keys=['Cancel','Find','Help','Indent','Open drive','Bold','Exit','Underline','Mail merge','Save'],short={'Ctrl+Shift+M':'Markdown','Alt+F3':'Reveal Codes','Shift+F7':'Print / PDF','Shift+F8':'Font','Shift+F10':'Open drive','Ctrl+F2':'Replace','Ctrl+F1':'Thesaurus','Ctrl+F12':'Spelling'}
keys.forEach((x,i)=>short['F'+(i+1)]=x)
const labels=['Cancel','Find','Help','Indent','Files','Bold','Exit','Under','Merge','Save']
$('#keys').innerHTML=keys.map((x,i)=>btn('<kbd>F'+(i+1)+'</kbd>'+labels[i],x)).join('')
$('nav').innerHTML=Object.keys(menus).map(x=>'<button data-menu="'+x+'"><u>'+x[0]+'</u>'+x.slice(1)+'</button>').join('')
$('#bar').innerHTML=['New','Open drive','Save','Undo','Redo','Font','Bold','Italic','Underline','Left','Centre','Right','Bullets','Equation','Picture','Spelling','GrammarClassic','Reveal Codes'].map(x=>btn(({Bold:'<b>B</b>',Italic:'<i>I</i>',Underline:'<u>U</u>','Open drive':'Open'})[x]||x,x)).join('')
$('#rule').textContent=Array.from({length:80},(_,i)=>i===0?'▸':i===79?'◂':i%10===9?String((i+1)/10):i%5===4?'┬':'·').join('')
function read(k,d){try{return JSON.parse(localStorage.getItem('wp6.'+k))??d}catch{return d}}
function write(k,v){try{localStorage.setItem('wp6.'+k,JSON.stringify(v));return true}catch{notice('Storage unavailable. Export a copy.');return false}}
const blank=(name='Document',html='')=>({name,html,margin:1,cols:1,tab:5,spacing:1.4,head:'',foot:'',numbers:false})
let docs=read('docs',[blank()]),idx=Math.min(read('index',0),docs.length-1),doc,drive=read('drive',{}),prefs=read('prefs',{page:false,modern:false,blue:'#0000a8',ink:'#ffffff'}),historyList=[],future=[],bookmark,timer,toastTimer,recording=false,macro=read('macro',[]),playing=false,codeOpen=false
const actions={},selection=()=>getSelection(),inside=()=>selection().rangeCount&&ed.contains(selection().anchorNode)&&ed.contains(selection().focusNode)
function notice(s){
 if(dlg.open){let p=dlg.querySelector('.popup-error');if(p){p.textContent=s;p.hidden=false;return}}
 if($('#markdown')?.open){$('#mdstatus').textContent=s;return}
 clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,2800)}
function remember(){if(inside())bookmark=selection().getRangeAt(0).cloneRange()}
function focusEd(){if(inside()&&document.activeElement===ed&&bookmark&&bookmark.compareBoundaryPoints(Range.START_TO_START,selection().getRangeAt(0))===0&&bookmark.compareBoundaryPoints(Range.END_TO_END,selection().getRangeAt(0))===0)return;ed.focus();if(bookmark&&ed.contains(bookmark.commonAncestorContainer)){selection().removeAllRanges();selection().addRange(bookmark)}}
function end(){let r=document.createRange();r.selectNodeContents(ed);r.collapse(false);bookmark=r;selection().removeAllRanges();focusEd()}
function modal(title,body,buttons={},close='Cancel'){
 remember()
 function dismiss(){popupCloseLists(dlg);dlg.close();focusEd()}
 dlg.replaceChildren(popupTitle(dlg,title,dismiss))
 const content=document.createElement('div');content.className='popup-body';content.innerHTML=body
 const error=document.createElement('div');error.className='popup-error';error.hidden=true;error.setAttribute('role','alert')
 content.append(error);dlg.append(content)
 const footer=document.createElement('div');footer.id='buttons';footer.className='popup-actions';dlg.append(footer)
 Object.entries(buttons).forEach(([label,fn],i)=>{
  const danger=/^(Delete|Remove|Close draft)$/.test(label)||(title==='Replace file?'&&label==='Replace')
  const b=popupButton(label,danger?'popup-danger':i===0?'popup-primary':'')
  b.onclick=()=>{
   if(!validPopupFields(dlg))return
   let v=Object.fromEntries([...dlg.querySelectorAll('[name]')].map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]))
   dlg.close();focusEd();fn(v)
  };footer.append(b)
 })
 const back=popupButton(close,'popup-cancel');back.onclick=dismiss;footer.append(back)
 dlg.append(popupCaption('Esc / F1  '+close));enhancePopup(dlg)
 if(!dlg.open)dlg.showModal()
 // Keep destructive choices from becoming the default keyboard focus.
 if(!content.querySelector('input,textarea,select')&&footer.firstChild?.classList.contains('popup-danger'))back.focus()
 else popupFocusFirst(dlg)
 dlg.oncancel=e=>{e.preventDefault();if(!popupCloseLists(dlg))dismiss()}
 dlg.onkeydown=e=>{
  if(e.key==='F1'){e.preventDefault();e.stopPropagation();if(!popupCloseLists(dlg))dismiss()}
  else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){
   e.preventDefault();footer.querySelector('button:not(.popup-cancel)')?.click()
  }
 }
}
const field=(l,n,v='',type='text',extra='')=>'<label>'+esc(l)+'<input name="'+n+'" type="'+(type==='color'?'text':type)+'" '+(type==='color'?'data-color maxlength="7" autocomplete="off"':'')+' value="'+esc(v)+'" '+extra+'></label>',check=(l,n,v)=>field(l,n,'','checkbox',v?'checked':''),pick=(l,n,arr,v)=>'<label>'+esc(l)+'<select name="'+n+'">'+arr.map(x=>'<option '+(x==v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>',area=(l,n,v='')=>'<label>'+esc(l)+'<textarea rows="5" name="'+n+'">'+esc(v)+'</textarea></label>'
function view(){
 document.body.classList.toggle('page',prefs.page);$('#bar').hidden=!prefs.modern
 for(let b of $('#views').children)b.classList.toggle('on',b.textContent===(prefs.page?'Page':'Text'))
 let s=document.documentElement.style;s.setProperty('--blue',prefs.blue);s.setProperty('--ink',prefs.ink);s.setProperty('--margin',doc.margin+'in')
 ed.style.columnCount=prefs.page?doc.cols:1;ed.style.tabSize=doc.tab;ed.style.lineHeight=doc.spacing;ed.spellcheck=false;write('prefs',prefs);updateStatus()
}
function updateStatus(){
 $('#filename').textContent=(idx+1)+'  '+doc.name+(recording?' • REC':'')
 $('#stats').textContent=prefs.modern?words(ed.innerText).length+' words':''
 if(inside()){let r=selection().getRangeAt(0).cloneRange();r.collapse(true);let z=r.getBoundingClientRect(),y=z.height?Math.max(0,z.top-ed.getBoundingClientRect().top-parseFloat(getComputedStyle(ed).paddingTop)):0
 r.setStart(ed,0);$('#pos').textContent='Ln '+(1+Math.round(y/parseFloat(getComputedStyle(ed).lineHeight)))+'  Pos '+(1+r.toString().length)}
}
function storeDocs(){clearTimeout(timer);doc.uid??=Date.now()+'-'+Math.random();doc.html=ed.innerHTML;$('#saved').textContent=write('docs',docs)?'Auto':'Export!';write('index',idx);refreshTabs();scheduleRevision()}
function changed(){
 if(historyList[historyList.length-1]!==ed.innerHTML)delete doc.mdSource
 if(historyList[historyList.length-1]!==ed.innerHTML){historyList.push(ed.innerHTML);if(historyList.length>Math.min(80,Math.max(3,16000000/(ed.innerHTML.length||1))))historyList.shift();future=[]}
 $('#saved').textContent='…';clearTimeout(timer);timer=setTimeout(storeDocs,450);updateStatus();codes()
}
function switchTo(i){if(doc){storeDocs();snapshot(doc)}idx=i;doc=docs[i];ed.innerHTML=doc.html;if(ed.querySelector('[data-toc]'))ed.querySelector('[data-toc]').outerHTML=contentsMarkup();historyList=[doc.html];future=[];bookmark=null;view();codes();end();$('#desk').scrollTop=0;storeDocs()}
function add(d){d.uid=Date.now()+'-'+Math.random();docs.push(d);switchTo(docs.length-1)}
function command(c,v){focusEd();document.execCommand(c,false,v);remember();changed()}
const insert=s=>command('insertText',s),html=s=>command('insertHTML',s),words=t=>t.match(/[a-zÀ-ž]+(?:['’][a-z]+)*/gi)||[]
ed.oninput=e=>{remember();if(recording&&!playing&&e.isTrusted){if(['insertText','insertFromPaste'].includes(e.inputType)&&e.data)macro.push(['text',e.data]);if(e.inputType==='insertParagraph')macro.push(['text','\n'])}changed()}
ed.onpaste=e=>{e.preventDefault();insert(e.clipboardData.getData('text/plain'))}
ed.ondrop=e=>e.preventDefault()
document.onselectionchange=()=>{if(inside()){remember();updateStatus()}}
window.addEventListener('pagehide',storeDocs)
function closeMenu(){menu.hidden=true;delete menu.dataset.context;document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))}
function showMenu(b,key=false){
 closeMenu();b.classList.add('active');let name=b.dataset.menu
 menu.innerHTML=menus[name].split('|').map(x=>btn((x==='Modern conveniences'&&prefs.modern||x==='Reveal Codes'&&codeOpen?'✓ ':'')+x+'<span>'+(Object.keys(short).find(k=>short[k]===x)||'')+'</span>',x)).join('')
 menu.hidden=false;menu.style.left=Math.max(3,Math.min(b.getBoundingClientRect().left,innerWidth-menu.offsetWidth-4))+'px';menu.style.top=b.getBoundingClientRect().bottom+3+'px';if(key)menu.firstChild.focus()
}
function editorMenu(e){
 if(dlg.open||$('#markdown')?.open||$('#decision')?.open)return
 e.preventDefault();remember();closeMenu();menu.dataset.context='true'
 menu.innerHTML=['Undo','Redo','Cut','Copy','Paste','Select all','Bold','Italic','Underline','Find','Spelling','GrammarClassic'].map(x=>btn(x+'<span>'+(Object.keys(short).find(k=>short[k]===x)||'')+'</span>',x)).join('')
 menu.hidden=false
 menu.style.left=Math.max(3,Math.min(e.clientX||ed.getBoundingClientRect().left+12,innerWidth-menu.offsetWidth-8))+'px'
 menu.style.top=Math.max(3,Math.min(e.clientY||ed.getBoundingClientRect().top+10,innerHeight-menu.offsetHeight-8))+'px'
 menu.firstChild?.focus()
}
ed.addEventListener('contextmenu',editorMenu)
document.addEventListener('mousedown',e=>{if(e.target.closest('main button,#menu button,aside'))e.preventDefault();if(!e.target.closest('header,#menu'))closeMenu()})
document.addEventListener('click',e=>{let b=e.target.closest('button');if(b?.dataset.menu){if(b.classList.contains('active'))closeMenu();else showMenu(b);return}closeMenu();if(b?.dataset.do)run(b.dataset.do)})
const cmds={Bold:'bold',Italic:'italic',Underline:'underline',Strike:'strikeThrough',Superscript:'superscript',Subscript:'subscript','Clear formatting':'removeFormat',Left:'justifyLeft',Right:'justifyRight',Centre:'justifyCenter',Justify:'justifyFull',Indent:'indent',Outdent:'outdent',Bullets:'insertUnorderedList',Numbering:'insertOrderedList','Select all':'selectAll',Cut:'cut',Copy:'copy'}
function run(a){if(inside()&&document.activeElement===ed)remember();closeMenu();if(!document.body.classList.contains("preview"))focusEd();if(cmds[a]){if(recording&&!playing&&recordable.includes(a))macro.push(['cmd',a]);command(cmds[a])}else actions[a]?.()}
document.addEventListener('keydown',e=>{
 let k=e.key,l=k.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 if($('#decision')?.open||$('#markdown')?.open)return
 if(!dlg.open&&ctrl&&e.shiftKey&&l==='m'&&!document.body.classList.contains('preview')){e.preventDefault();run('Markdown');return}
 if(dlg.open)return
 if(document.body.classList.contains('preview')){if(k==='Escape')actions.Cancel();return}
 if(!menu.hidden&&k.startsWith('Arrow')){e.preventDefault();let i=k==='ArrowUp'||k==='ArrowLeft'?-1:1
 if((k==='ArrowLeft'||k==='ArrowRight')&&!menu.dataset.context){let bs=[...$('nav').children];showMenu(bs[(bs.indexOf($('.active'))+i+bs.length)%bs.length],true)}
 else{let bs=[...menu.children];bs[(bs.indexOf(document.activeElement)+i+bs.length)%bs.length].focus()}return}
 if(e.altKey&&!ctrl&&k.length===1&&!/^\d$/.test(k)){let b=[...$('nav').children].find(b=>b.textContent[0].toLowerCase()===l);if(b){e.preventDefault();showMenu(b,true);return}}
 let a=short[(e.altKey?'Alt+':ctrl?'Ctrl+':e.shiftKey?'Shift+':'')+k]
 if(k==='Escape')a=document.body.classList.contains('focus')&&menu.hidden?'Focus mode':'Cancel'
 if(ctrl){a=({z:e.shiftKey?'Redo':'Undo',y:'Redo',s:'Save',p:'Print / PDF',f:'Find',b:'Bold',i:'Italic',u:'Underline',...(prefs.modern?{n:'New',o:'Import file',h:'Replace'}:{})})[l]||a}
 if(k==='Tab'&&inside()){let cell=selection().anchorNode.parentElement?.closest('td');if(cell){let cells=[...cell.closest('table').querySelectorAll('td')],n=cells[cells.indexOf(cell)+(e.shiftKey?-1:1)];if(n){e.preventDefault();selection().collapse(n,0);return}}a='Insert tab'}
 if(a){e.preventDefault();run(a)}
})
function codes(){
 let pane=$('aside');pane.hidden=!codeOpen;if(!codeOpen)return;pane.replaceChildren()
 function walk(n){if(n.nodeType===3){pane.append(n.data);return}
 if(n.nodeType!==1)return;let tag=n.tagName,label=({B:'Bold',I:'Ital',U:'Und',DIV:'HRt',P:'HRt',BR:'HRt',LI:'Item',OL:'Num',UL:'Bullet',BLOCKQUOTE:'Indent'})[tag]||tag
 if(tag==='FONT')label+=' '+(n.face||n.size);if(n.style.cssText)label+=' '+n.style.cssText
 function chip(s){let b=document.createElement('button');b.textContent=s;b.title='Edit or move code';b.onclick=()=>{if(['TABLE','TR','TD','TBODY','TH'].includes(tag))return notice('Use Layout to edit rows');editCode(n,label)};pane.append(b)}
 if(n.dataset.tex||tag==='IMG'||n.dataset.toc){label=n.dataset.toc?'Contents':n.dataset.tex?'Equation':'Picture';chip(label);return}chip(label);n.childNodes.forEach(walk);if(!['BR','DIV','P'].includes(tag))chip('/'+label)}
 let plus=document.createElement('button');plus.textContent='+ Code';plus.onclick=()=>editCode();pane.append(plus);ed.childNodes.forEach(walk)
}
function saveAs(name=doc.name,folder='DOCS'){
 modal('Save to drive C',field('Folder','folder',folder)+field('File name','name',name),{Save:v=>{
 let key=(v.folder.trim()||'DOCS')+'/'+(v.name.trim()||'Document')
 function save(){doc.name=key.split('/').pop();doc.path=key;storeDocs();drive[key]={...doc};if(write('drive',drive))notice('Saved to C:/'+key);updateStatus()}
 if(Object.hasOwn(drive,key)&&doc.path!==key)modal('Replace file?',esc(key),{Replace:save});else save()
 }})
}
function driveList(){
 let list=Object.keys(drive).sort()
 if(!list.length)return modal('C:/DOCS','No saved files yet. F10 saves a document here.',{'Save as':()=>saveAs(),'Import file':()=>actions['Import file']()})
 modal('Drive C',pick('Files','path',list),{Open:v=>{let i=docs.findIndex(d=>d.path===v.path);i<0?add({...drive[v.path]}):switchTo(i)},'Open saved copy':v=>add({...drive[v.path],path:null,uid:null}),Delete:v=>modal('Delete file?',esc(v.path),{Delete:()=>{delete drive[v.path];docs.forEach(d=>{if(d.path===v.path)delete d.path});write('drive',drive);storeDocs()}})})
}
function closeDoc(){storeDocs();snapshot(doc,true);docs.splice(idx,1);doc=null;if(!docs.length)docs.push(blank());switchTo(Math.min(idx,docs.length-1))}
const limit=(v,min,max)=>Math.min(max,Math.max(min,+v||min))
function tableCell(){return selection().anchorNode?.parentElement?.closest('td')}
function note(type){modal(type,area('Note','note'),{Insert:v=>{
 let n=ed.querySelectorAll('sup[data-note]').length+1;html('<sup data-note="'+type+'">'+n+'</sup>');let p=document.createElement('p');p.dataset.kind=type;p.textContent=n+'. '+v.note
 let current=selection().anchorNode;while(current&&current!==ed&&current.parentNode!==ed)current=current.parentNode
 ed.append(p);changed()
}})}
Object.assign(actions,{
Cancel:()=>{document.body.classList.remove('preview');$('#print').replaceChildren();focusEd()},
New:()=>add(blank('Document '+(docs.length+1))),
Documents:()=>modal('Switch document',pick('Open documents','i',docs.map((d,i)=>(i+1)+'  '+d.name)),{Switch:v=>switchTo(parseInt(v.i)-1),New:actions.New}),
'Next document':()=>switchTo((idx+1)%docs.length),
'Close document':()=>modal('Close document','Export or save a copy before closing. Closing removes this working draft.',{'Save as':()=>saveAs(),'Close draft':closeDoc}),
Exit:()=>{storeDocs();modal('Exit WordPrefect','Your open drafts stay in this browser if storage is available. You can now close the tab.',{Export:()=>actions.Export()},'Resume')},
'Open drive':driveList,Save:()=>{if(!doc.path)return saveAs();storeDocs();drive[doc.path]={...doc};if(write('drive',drive))notice('Saved to C:/'+doc.path)},'Save as':()=>saveAs(doc.name,doc.path?.split('/')[0]),
'Import file':()=>fileDropDialog('Import document','WPX, DOCX, RTF, TXT, HTML, WPD or Markdown. Maximum 16 MB.','upload',importDocument),
Undo:()=>{if(historyList.length>1){future.push(historyList.pop());ed.innerHTML=historyList[historyList.length-1];end();changed()}},
Redo:()=>{if(future.length){let h=future.pop();historyList.push(h);ed.innerHTML=h;end();changed()}},
Paste:()=>modal('Paste text','<p>Paste text below using Ctrl+V, or your device’s Paste command.</p>'+area('Clipboard text','clip'),{Insert:v=>insert(v.clip)}),
'Insert date':()=>insert(new Date().toLocaleDateString('en-CA',{dateStyle:'long'})),
'Insert tab':()=>insert('\t'),
'Insert symbol':()=>modal('Symbols',pick('Choose a character','s',[...'©®™°±×÷≤≥≠½¼¾•…—–“”‘’£€¥→←✓π']),{Insert:v=>insert(v.s)}),
'Text view':()=>{prefs.page=false;view()},'Page view':()=>{prefs.page=true;view()},
'Modern conveniences':()=>{prefs.modern=!prefs.modern;view()},
'Full screen':async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{notice('Use your browser’s full screen control')}},
'Reveal Codes':()=>{codeOpen=!codeOpen;codes()},
Preferences:()=>modal('Preferences',check(' Modern conveniences','modern',prefs.modern)+field('Text view background','blue',prefs.blue,'color')+field('Text colour','ink',prefs.ink,'color'),{Apply:v=>{Object.assign(prefs,v);view()},'Classic colours':()=>{prefs.blue='#0000a8';prefs.ink='#ffffff';view()}}),
Font:()=>modal('Font',pick('Typeface','face',['Times New Roman','Arial','Courier New','Georgia','Verdana','Garamond'])+pick('Size in points','size',[8,10,12,14,18,24,36],12)+'<p>Page view displays font changes.</p>',{Apply:v=>{command('fontName',v.face);command('fontSize',1+[8,10,12,14,18,24,36].indexOf(+v.size))}}),
'Page setup':()=>modal('Letter paper',field('Margins in inches (0.5–2)','margin',doc.margin,'number','step=".25"')+pick('Columns','cols',[1,2,3],doc.cols)+field('Tab width in characters','tab',doc.tab,'number')+pick('Line spacing','spacing',[1,1.2,1.4,1.5,2],doc.spacing),{Apply:v=>{Object.assign(doc,{margin:limit(v.margin,.5,2),cols:+v.cols,tab:limit(v.tab,1,24),spacing:+v.spacing});storeDocs();view()}}),
'Header and footer':()=>modal('Print layout',field('Header','head',doc.head)+field('Footer','foot',doc.foot)+check(' Page numbers','numbers',doc.numbers),{Apply:v=>{Object.assign(doc,v);storeDocs()}}),
'Insert table':()=>modal('Insert table',field('Rows','r',3,'number')+field('Columns','c',3,'number'),{Insert:v=>html('<table><tbody>'+('<tr>'+'<td><br></td>'.repeat(limit(v.c,1,12))+'</tr>').repeat(limit(v.r,1,100))+'</tbody></table><p><br></p>')}),
'Add row':()=>{let r=tableCell()?.parentNode;if(!r)return notice('Place the cursor in a table');let n=r.cloneNode(true);for(let c of n.cells)c.innerHTML='<br>';r.after(n);changed()},
'Delete row':()=>{let r=tableCell()?.parentNode;if(!r)return notice('Place the cursor in a table');let t=r.closest('table');t.rows.length===1?t.remove():r.remove();changed()},
Footnote:()=>note('Footnote'),Endnote:()=>note('Endnote'),
Templates:()=>modal('Create document',pick('Template','t',['Letter','Memo','Meeting agenda','Lesson plan','Report']),{Create:({t})=>add(blank(t,({Letter:'<p>{{Name}}</p><br>Dear {{Name}},<br><br><br>Sincerely,<br>',Memo:'<b>MEMORANDUM</b><br><br>To: <br>From: <br>Date: <br>Subject: <br><br>', 'Meeting agenda':'<h2>Meeting agenda</h2>Date: <br><ol><li>Welcome</li><li>Discussion</li><li>Next steps</li></ol>','Lesson plan':'<h2>Lesson plan</h2>Subject: <br>Grade: <br><br><b>Learning goal</b><br><br><b>Materials</b><br><br><b>Activity</b><br><br><b>Assessment</b>',Report:'<h1>Report</h1><br><h2>Introduction</h2><br><h2>Findings</h2><br><h2>Conclusion</h2>'})[t]))}),
'Record macro':()=>{if(recording){write('macro',macro);notice('Macro stored')}else{macro=[];notice('Recording typing and formatting. Choose Record macro again to stop.')}recording=!recording;updateStatus()},
'Play macro':()=>{if(recording||!macro.length)return notice('Record and stop a macro first');playing=true;for(let [t,x] of macro)t==='cmd'?run(x):insert(x);playing=false},
'Mail merge':()=>modal('Mail merge','Use {{Name}} in the document. Enter comma-separated fields with a heading row. Use simple values without commas.'+area('Records','rows','Name,City\nAlex,Redcliff\nSam,Medicine Hat'),{Merge:v=>{
 let [head,...rows]=v.rows.trim().split(/\r?\n/),names=head.split(',').map(x=>x.trim())
 if(!rows.length||!ed.textContent.includes('{{'))return notice('Add merge fields and at least one record')
 let output=rows.map(line=>{let vs=line.split(','),copy=ed.cloneNode(true),w=document.createTreeWalker(copy,4);while(w.nextNode())w.currentNode.data=w.currentNode.data.replace(/{{([^{}]+)}}/g,(m,k)=>vs[names.indexOf(k.trim())]??m);return copy.innerHTML}).join('<hr>');add({...doc,path:null,uid:null,mdSource:undefined,name:'Merged',html:output})
}}),
Help:()=>modal('WordPrefect 6.x','<p>Try Layout for equations, pictures and contents. Tools → Typing options controls spelling and shortcuts. Hold Shift, Ctrl or Alt to see more function keys. File → Revision history reopens older drafts.</p><p>F10 saves to your browser drive. Use File → Export for a portable copy.</p><p>Select MD for Markdown source and live preview. Apply updates the document, or use Open copy to keep the original. Export .md saves the source directly.</p><p>Switch to Page to see fonts and columns. Use Print preview for page breaks. In Reveal Codes, click a code to remove its formatting.</p><p>Tools offers spelling and grammar review. View → Modern conveniences adds a toolbar and a live word count.</p>',{Keyboard:()=>actions.Keyboard()},'Close'),
Keyboard:()=>modal('Keyboard',Object.entries(short).map(([k,v])=>k+' — '+v).join('<br>')+'<p>Alt + menu initial, arrows, Enter and Esc navigate menus. Ctrl + S, F, P, B, I, U, Z and Y work in both views. Modern mode adds Ctrl + N, O and H. Your browser may reserve some keys.</p>',{},'Close'),
About:()=>modal('WordPrefect 6.x','Independent browser word processor. GrammarClassic is a rule-based writing assistant. English dictionary derived from SCOWL. See Dictionary-Licence.txt.',{},'Close')
})
