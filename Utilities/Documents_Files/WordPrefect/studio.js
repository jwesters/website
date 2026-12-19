'use strict'
function equationHTML(tex){
 if(!tex.trim()||tex.length>2000)throw Error('Enter an equation of 1 to 2,000 characters.')
 let result=window.wpMath.renderToString(tex,{output:'mathml',displayMode:true,trust:false,throwOnError:true,maxSize:15,maxExpand:300,strict:'ignore'})
 return '<span data-tex="'+esc(tex)+'" contenteditable="false" title="Click to edit equation">'+result.replace('display="block"','display="inline"').replace(/<annotation[\s\S]*?<\/annotation>/g,'')+'</span>'
}
function putObject(markup,old){
 let t=document.createElement('template');t.innerHTML=markup
 let node=t.content.firstChild,r=selection().getRangeAt(0)
 if(old&&ed.contains(old))old.replaceWith(node)
 else{r.deleteContents();r.insertNode(node)}
 r=document.createRange();r.setStartAfter(node);r.collapse(true);selectRange(r);changed()
}
function equation(old){
 let latex=old?.dataset.tex||'\\frac{3}{4} \\times \\frac{2}{5} = \\frac{3}{10}'
 modal('Equation',field('LaTeX','tex',latex)+'<div id="formula"></div><div id="samples"></div>',{[old?'Update':'Insert']:v=>putObject(equationHTML(v.tex),old),...(old?{Remove:()=>{old.remove();changed()}}:{})})
 let input=dlg.querySelector('input')
 function render(){try{$('#formula').innerHTML=equationHTML(input.value);$('#buttons button').disabled=false}catch(e){$('#formula').textContent=e.message;$('#buttons button').disabled=true}}
 input.oninput=render;render()
 for(let [key,s] of Object.entries({Fraction:'\\frac{a}{b}',Power:'x^{2}',Root:'\\sqrt{x}',Subscript:'a_{n}',Mixed:'2\\frac{1}{3}',Times:'\\times ',Divide:'\\div ',PlusMinus:'\\pm ',Pi:'\\pi ',Sum:'\\sum_{i=1}^{n} i'})){
 let b=document.createElement('button');b.textContent=key;b.onclick=()=>{input.setRangeText(s,input.selectionStart,input.selectionEnd,'end');input.focus();render()};$('#samples').append(b)
 }
}
actions.Equation=()=>equation()
function pictureHTML(src,alt,width,wrap,ratio){
 let w=limit(width||45,5,100),a=['Left','Right','Centre'].includes(wrap)?wrap:'Inline',r=limit(ratio||1,.01,100)
 return '<img src="'+src+'" alt="'+esc(alt)+'" data-width="'+w+'" data-wrap="'+a+'" data-ratio="'+r+'" style="width:'+w+'%;aspect-ratio:'+r+';object-fit:contain;'+(a==='Left'?'float:left;margin:0 1em .6em 0':a==='Right'?'float:right;margin:0 0 .6em 1em':a==='Centre'?'display:block;margin:.5em auto':'vertical-align:middle')+'">'
}
function editPicture(src,ratio,old){
 modal('Picture','<img class="thumb" src="'+src+'" alt="">'+field('Description','alt',old?.alt||'')+field('Width as a percentage of the column','width',old?.dataset.width||45,'number','min=5 max=100')+pick('Position · Left and Right wrap text','wrap',['Inline','Left','Centre','Right'],old?.dataset.wrap||'Centre'),{[old?'Update':'Insert']:v=>putObject(pictureHTML(src,v.alt,v.width,v.wrap,ratio),old),...(old?{Remove:()=>{old.remove();changed()}}:{})})
}
actions.Picture=()=>fileDropDialog('Insert picture','Choose a PNG, JPEG or WebP image.','picture',readPicture)
async function readPicture(file){
 let current=doc
 try{
 if(!/image\/(png|webp|jpeg)$/.test(file.type))throw Error()
 let pic=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(pic.width,pic.height))
 canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale))
 canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 let src=canvas.toDataURL('image/webp',.86)
 if(current===doc&&!dlg.open)editPicture(src,canvas.width/canvas.height)
 }catch{notice('Choose a PNG, JPEG or WebP image.')}
}
$('#picture').onchange=e=>{let file=e.target.files[0];e.target.value='';if(file)readPicture(file)}
ed.ondragover=e=>e.preventDefault()
ed.ondrop=e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f){if(/^image\//.test(f.type))readPicture(f);else importDocument(f)}}
ed.onpaste=e=>{e.preventDefault();let f=e.clipboardData.files[0];if(f)readPicture(f);else insert(e.clipboardData.getData('text/plain'))}
ed.addEventListener('click',e=>{
 let n=e.target.closest?.('[data-tex],img')
 if(e.target.closest?.('[data-toc]'))return actions['Table of contents']();if(n){remember();if(n.dataset.tex)equation(n);else editPicture(n.src,n.dataset.ratio,n)}
})
const headingSelector='h1,h2,h3,h4,h5,h6'
actions['Paragraph style']=()=>modal('Paragraph style',pick('Current paragraph','style',['Normal','Heading 1','Heading 2','Heading 3','Heading 4','Heading 5','Heading 6','Quote','Code']),{Apply:v=>command('formatBlock',({Normal:'p',Quote:'blockquote',Code:'pre'})[v.style]||'h'+v.style.slice(-1))})
function fillContents(paper,w){
 let heads=paper.querySelectorAll(headingSelector),base=paper.getBoundingClientRect().left
 for(let cell of paper.querySelectorAll('[data-pageindex]')){
 let h=heads[+cell.dataset.pageindex]
 cell.textContent=h?1+Math.max(0,Math.floor((h.getBoundingClientRect().left-base)/(w+24))):'–'
 }
}
function contentsMarkup(){
 let heads=[...ed.querySelectorAll(headingSelector)]
 return '<div data-toc="1" contenteditable="false"><b>Contents</b>'+heads.map((h,i)=>'<div><span>'+esc('\u2003'.repeat(+h.tagName[1]-1)+h.textContent)+'</span><span data-pageindex="'+i+'">–</span></div>').join('')+'</div>'
}
actions['Table of contents']=()=>{
 let existing=ed.querySelector('[data-toc]')
 function make(){if(!ed.querySelector(headingSelector))return notice('Choose Format → Paragraph style and add a heading first.')
 if(existing)existing.remove()
 ed.insertAdjacentHTML('afterbegin',contentsMarkup());changed();$('#desk').scrollTop=0;notice('Print preview shows the page numbers.')}
 modal('Table of contents','Headings appear at the start of the document. Print preview calculates page numbers. Use Format → Paragraph style for headings.',{[existing?'Refresh':'Insert']:make,...(existing?{Remove:()=>{existing.remove();changed()}}:{})})
}
const marks={Bold:'b',Italic:'i',Underline:'u',Strike:'s',Superscript:'sup',Subscript:'sub'}
function editCode(n,label){
 if(n?.dataset.tex)return equation(n)
 if(n?.tagName==='IMG')return editPicture(n.src,n.dataset.ratio,n)
 if(n?.closest('[data-toc]'))return actions['Table of contents']()
 let inline=n&&['I','EM','B','STRONG','U','STRIKE','S','DEL','SUP','SUB','FONT','SPAN'].includes(n.tagName)
 function unwrap(){n.replaceWith(...n.childNodes)}
 function move(){if(!inside()||selection().isCollapsed)return notice('Select the destination text first.')
 let r=selection().getRangeAt(0)
 if(r.intersectsNode(n))return notice('Select a separate destination.')
 let copy=n.cloneNode(false);copy.append(r.extractContents());r.insertNode(copy);unwrap();changed()}
 function apply(v){
 let tag=marks[v.k]
 if(n){let el=document.createElement(tag);el.append(...n.childNodes);n.replaceWith(el);changed()}
 else run(v.k)
 }
 let body=(!n||inline)?pick('Formatting','k',Object.keys(marks),Object.keys(marks).find(x=>marks[x]===n?.tagName.toLowerCase())):''
 modal(label||'Insert formatting code',body+(inline?'<p>To move formatting, first select other text in the document, then click this code.</p>':''),{...(!n||inline?{[n?'Change':'Insert']:apply}:{}),...(inline?{'Move to selection':move}:{}),...(n?{'Select text':()=>{let r=document.createRange();r.selectNodeContents(n);selectRange(r)},Remove:()=>{unwrap();changed()}}:{})})
}
const recordable=Object.keys(cmds).filter(x=>!['Cut','Copy','Select all'].includes(x))
let library=read('macros',[])
function playSteps(steps){
 if(recording||!steps.length)return notice('Stop recording or choose a saved macro.')
 playing=true
 try{for(let [type,s] of steps){if(type==='text')insert(s);else if(recordable.includes(s))run(s)}}finally{playing=false}
}
function macroEdit(i=-1){
 let entry=library[i]||{steps:macro,name:'Macro '+(library.length+1),key:'None'}
 let lines=[]
 for(let [kind,x] of entry.steps){
 let t=x.replaceAll('\n','\\n')
 if(kind==='text'&&lines.at(-1)?.startsWith('Text '))lines[lines.length-1]+=t
 else lines.push((kind==='text'?'Text ':'Format ')+t)
 }
 modal('Edit macro',field('Name','name',entry.name)+pick('Shortcut','key',['None',...Array.from({length:9},(_,i)=>'Alt+'+(i+1))],entry.key)+area('One step per line','steps',lines.join('\n'))+'<p>Example steps</p><pre>Format Bold\nText Hello\\n\nFormat Bold</pre><details><summary>Formatting commands</summary>'+recordable.join(', ')+'</details>',{Save:v=>{
 let steps=[]
 for(let line of v.steps.split('\n')){
 if(!line)continue
 if(line.startsWith('Text '))steps.push(['text',line.slice(5).replaceAll('\\n','\n')])
 else if(line.startsWith('Format ')&&recordable.includes(line.slice(7)))steps.push(['cmd',line.slice(7)])
 else return notice('Unknown command. Use Text or Format.')
 }
 if(!steps.length||!v.name.trim())return notice('Enter a name and at least one step.')
 if(v.key!=='None')for(let x of library)if(x.key===v.key)x.key='None'
 library[i<0?library.length:i]={name:v.name,key:v.key,steps};write('macros',library);macro=steps;write('macro',macro);notice('Macro saved')
 }})
}
actions['Play macro']=()=>playSteps(macro)
actions['Macro library']=()=>{
 if(recording)return notice('Choose Record macro again to stop recording.')
 if(!library.length)return macroEdit()
 let choices=library.map((m,i)=>(i+1)+'  '+m.name+' · '+m.key)
 modal('Macro library',pick('Saved macros','n',choices),{Play:v=>playSteps(library[parseInt(v.n)-1].steps),Edit:v=>macroEdit(parseInt(v.n)-1),'New from last recording':()=>macroEdit(),Delete:v=>modal('Delete macro?',esc(v.n),{Delete:()=>{library.splice(parseInt(v.n)-1,1);write('macros',library)}})})
}
document.addEventListener('keydown',e=>{
 if(e.altKey&&/^[1-9]$/.test(e.key)&&!dlg.open&&!$('#markdown').open&&!document.body.classList.contains('preview')){
 let m=library.find(x=>x.key==='Alt+'+e.key)
 if(m){e.preventDefault();playSteps(m.steps)}
 }
})
