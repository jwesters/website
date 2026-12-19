const enc=new TextEncoder(),dec=new TextDecoder()
function download(data,name,type='application/octet-stream'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function zip(files){
 let chunks=[],dir=[],off=0
 for(let [path,text] of Object.entries(files)){
 let name=enc.encode(path),data=text instanceof Uint8Array?text:enc.encode(text),crc=-1
 for(let b of data){crc^=b;for(let j=0;j<8;j++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
 let local=new Uint8Array(30),h=new DataView(local.buffer)
 h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,33,true);h.setUint32(14,~crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true)
 let central=new Uint8Array(46),c=new DataView(central.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);central.set(local.slice(4),6);c.setUint32(42,off,true)
 chunks.push(local,name,data);dir.push(central,name);off+=30+name.length+data.length
 }
 let end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);for(let p of [8,10])end.setUint16(p,dir.length/2,true);end.setUint32(12,dir.reduce((s,x)=>s+x.length,0),true);end.setUint32(16,off,true)
 return new Blob([...chunks,...dir,end])
}
async function unzip(buf,path){
 let d=new DataView(buf),a=new Uint8Array(buf),u=i=>d.getUint16(i,true),l=i=>d.getUint32(i,true),i=a.length-22
 while(i>=0&&l(i)!==0x06054b50)i--
 if(i<0)throw Error();let p=l(i+16)
 for(let j=0;j<u(i+10);j++){
 let n=u(p+28)
 if(dec.decode(a.slice(p+46,p+46+n))===path){
 let o=l(p+42),b=o+30+u(o+26)+u(o+28),data=a.slice(b,b+l(p+20))
 if(l(p+24)>16000000)throw Error()
 if(!u(p+10))return dec.decode(data)
 let stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')),out='',size=0,decoder=new TextDecoder(),reader=stream.getReader()
 for(;;){let {value,done}=await reader.read();if(done)break;if((size+=value.length)>16000000)throw Error();out+=decoder.decode(value,{stream:true})}return out+decoder.decode()
 }
 p+=46+n+u(p+30)+u(p+32)
 }throw Error()
}
function clean(s){
 let temp=document.createElement('template');temp.innerHTML=s
 function safe(n){
 if(n.nodeType===3)return esc(n.data)
 if(n.nodeType!==1||/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH|TEMPLATE)$/.test(n.tagName))return ''
 if(n.dataset.tex){try{return equationHTML(n.dataset.tex)}catch{return esc(n.dataset.tex)}}
 if(n.tagName==='IMG'&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(n.getAttribute('src')||''))return pictureHTML(n.getAttribute('src'),n.alt,n.dataset.width,n.dataset.wrap,n.dataset.ratio)
 let tag=n.tagName.toLowerCase(),inner=[...n.childNodes].map(safe).join('')
 if(!'div p span b i u strong em sub sup strike s br hr h1 h2 h3 h4 h5 h6 code del a font ul ol li blockquote table thead tbody tr th td pre'.split(' ').includes(tag))return inner
 let a=''
 if(n.dataset.toc==='1')a+=' data-toc="1" contenteditable="false"'
 if(n.dataset.pageindex&&/^\d+$/.test(n.dataset.pageindex))a+=' data-pageindex="'+n.dataset.pageindex+'"'
 for(let prop of ['note','kind'])if(['Footnote','Endnote'].includes(n.dataset[prop]))a+=' data-'+prop+'="'+n.dataset[prop]+'"'
 if(tag==='a'&&safeMdLink(n.getAttribute('href')))a+=' href="'+esc(n.getAttribute('href'))+'"'
 if(tag==='ol'&&n.hasAttribute('start'))a+=' start="'+parseInt(n.start)+'"'
 if(tag==='code'&&/^language-[a-z0-9_+#.-]+$/i.test(n.className))a+=' class="'+n.className+'"'
 if(tag==='span'&&safeMdLink(n.dataset.image))a+=' data-image="'+esc(n.dataset.image)+'"'
 if(tag==='strong')tag='b'
 if(['br','hr'].includes(tag))return '<'+tag+'>'
 if(tag==='font')a=' face="'+esc(n.face)+'" size="'+limit(n.size||3,1,7)+'"'
 let align=n.style.textAlign||n.getAttribute('align')
 if(['center','left','right','justify'].includes(align))a+=' style="text-align:'+align+'"'
 for(let k of ['b','i','u'])if(k==='b'?['bold','700'].includes(n.style.fontWeight):k==='i'?n.style.fontStyle==='italic':n.style.textDecoration.includes('underline'))inner='<'+k+'>'+inner+'</'+k+'>'
 return '<'+tag+a+'>'+inner+'</'+tag+'>'
 }
 return [...temp.content.childNodes].map(safe).join('')
}
function runs(){
 let lines=[],row=[]
 function flush(force=false){if(row.length||force){lines.push(row);row=[]}}
 function walk(n,state){
 if(n.nodeType===3){n.data.split('\n').forEach((t,i)=>{if(i)flush(true);row.push({...state,t})});return}
 if(n.dataset.tex){row.push({...state,math:n.querySelector("math"),t:n.dataset.tex});return}
 if(n.tagName==='IMG'){row.push({...state,pic:n,t:'['+(n.alt||'Picture')+']'});return}
 let k=n.tagName,block=/^(P|DIV|H\d|LI|TR|BLOCKQUOTE)$/.test(k)
 if(block)flush()
 let x={...state,align:n.style.textAlign||state.align}
 if(/^(B|STRONG|H\d)$/.test(k))x.b=true
 if(k==='I'||k==='EM')x.i=true
 if(k==='U')x.u=true
 if(k==='FONT'){x.face=n.face;x.pt=[0,8,10,12,14,18,24,36][n.size]}
 if(k==='BR'){flush(true);return}
 if(k==='LI')row.push({...x,t:n.parentNode.tagName==='OL'?([...n.parentNode.children].indexOf(n)+1)+'. ':'• '})
 if(k==='TD'&&n.previousElementSibling)row.push({...x,t:'\t'})
 n.childNodes.forEach(c=>walk(c,x));if(block)flush()
 }
 walk(ed,{});flush();return lines
}
function wordMath(node){
 if(!node)return ''
 const kids=[...node.children],part=i=>wordMath(kids[i]),tag=node.localName
 if(tag==='mfrac')return '<m:f><m:num>'+part(0)+'</m:num><m:den>'+part(1)+'</m:den></m:f>'
 if(tag==='msqrt'||tag==='mroot')return '<m:rad><m:radPr><m:degHide m:val="'+(tag==='msqrt'?1:0)+'"/></m:radPr><m:deg>'+part(1)+'</m:deg><m:e>'+(tag==='msqrt'?kids.map(wordMath).join(''):part(0))+'</m:e></m:rad>'
 if(['msup','msub','msubsup'].includes(tag)){
 let type=({msup:'sSup',msub:'sSub',msubsup:'sSubSup'})[tag]
 return '<m:'+type+'><m:e>'+part(0)+'</m:e>'+(tag!=='msup'?'<m:sub>'+part(1)+'</m:sub>':'')+(tag!=='msub'?'<m:sup>'+part(tag==='msup'?1:2)+'</m:sup>':'')+'</m:'+type+'>'
 }
 if(tag==='annotation')return ''
 if(kids.length)return kids.map(wordMath).join('')
 return '<m:r><m:t>'+esc(tag==='mspace'?' ':node.textContent)+'</m:t></m:r>'
}
function drawing(pic,id){
 let edge=(8.5-doc.margin*2)*914400/doc.cols
 let cx=Math.round(edge*limit(pic.dataset.width,5,100)/100),cy=Math.round(cx/limit(pic.dataset.ratio,.01,100))
 let cap=Math.floor((10.8-doc.margin*2)*914400)
 if(cy>cap){cx=Math.round(cx*cap/cy);cy=cap}
 const size=' cx="'+cx+'" cy="'+cy+'"',name=' id="'+id+'" name="Picture '+id+'" descr="'+esc(pic.alt)+'"'
 return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent'+size+'/><wp:docPr'+name+'/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr'+name+'/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext'+size+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
}
function docx(){
 let media={},rels='',count=0
 function pictureRun(pic){
 let id=++count,path='media/picture'+id+'.png',src=pic.src
 if(!src.startsWith('data:image/png;')){
 let c=document.createElement('canvas');c.width=pic.naturalWidth;c.height=pic.naturalHeight
 if(!c.width||!c.height)throw Error('Picture is loading. Export again in a moment.')
 c.getContext('2d').drawImage(pic,0,0);src=c.toDataURL('image/png')
 }
 media['word/'+path]=Uint8Array.from(atob(src.split(',')[1]),x=>x.charCodeAt(0))
 rels+='<Relationship Id="rId'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="'+path+'"/>'
 return drawing(pic,id)
 }

 const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',m=doc.margin*1440
 let xml=runs().map(r=>'<w:p><w:pPr><w:jc w:val="'+(r[0]?.align==='justify'?'both':r[0]?.align||'left')+'"/></w:pPr>'+r.map(x=>x.pic?pictureRun(x.pic):x.math?'<m:oMath>'+wordMath(x.math)+'</m:oMath>':'<w:r><w:rPr>'+(x.face?'<w:rFonts w:ascii="'+esc(x.face)+'" w:hAnsi="'+esc(x.face)+'"/>':'')+['b','i','u'].map(k=>x[k]?'<w:'+k+(k==='u'?' w:val="single"':'')+'/>':'').join('')+'<w:sz w:val="'+((x.pt||12)*2)+'"/></w:rPr><w:t xml:space="preserve">'+esc(x.t).replaceAll('\t','</w:t><w:tab/><w:t xml:space="preserve">')+'</w:t></w:r>').join('')+'</w:p>').join('')
 return zip({...media,'word/_rels/document.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels+'</Relationships>','[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>','_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':'<w:document xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:w="'+ns+'"><w:body>'+xml+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="'+m+'" w:bottom="'+m+'" w:left="'+m+'" w:right="'+m+'"/><w:cols w:num="'+doc.cols+'"/></w:sectPr></w:body></w:document>'})
}
async function fromWord(buf){
 let xml=new DOMParser().parseFromString(await unzip(buf,'word/document.xml'),'application/xml')
 if(xml.querySelector('parsererror'))throw Error()
 const child=(n,k)=>[...(n?.children||[])].find(x=>x.localName===k),val=n=>n?.getAttribute('w:val')
 function walk(n){let k=n.localName;if(k==='t')return esc(n.textContent);if(k==='tab')return '\t';if(k==='br')return '<br>'
 let s=[...n.children].map(walk).join('')
 if(k==='r'){let pr=child(n,'rPr');for(let a of ['b','i','u'])if(child(pr,a)&&!['0','false','none'].includes(val(child(pr,a))))s='<'+a+'>'+s+'</'+a+'>'
 let pt=+val(child(pr,'sz'))/2,face=child(pr,'rFonts')?.getAttribute('w:ascii')
 if(face||pt)s='<font face="'+esc(face||'Times New Roman')+'" size="'+(1+[8,10,12,14,18,24,Infinity].findIndex(v=>v>=(pt||12)))+'">'+s+'</font>'}
 if(k==='p'){let a=val(child(child(n,'pPr'),'jc'));return '<p style="text-align:'+(['right','center'].includes(a)?a:a==='both'?'justify':'left')+'">'+(s||'<br>')+'</p>'}
 let tag=({tbl:'table',tr:'tr',tc:'td'})[k];return tag?'<'+tag+'>'+s+'</'+tag+'>':s}
 return walk(xml.documentElement)
}
function rtf(){
 return '{\\rtf1\\ansi\\uc1 '+runs().map(row=>row.map(x=>'{'+(x.b?'\\b ':'')+(x.i?'\\i ':'')+(x.u?'\\ul ':'')+x.t.replace(/[\\{}]|[^\x20-\x7e]/g,c=>c==='\t'?'\\tab ':c.charCodeAt(0)<128?'\\'+c:'\\u'+(c.charCodeAt(0)<<16>>16)+'?')+'}').join('')).join('\\par\n')+'}'
}
function fromRtf(s){
 if(!s.startsWith('{\\rtf'))throw Error()
 let stack=[],state={uc:1},out='',skip=0,decoder=new TextDecoder('windows-1252'),buf=''
 function flush(){if(!buf)return;let t=esc(buf);for(let a of ['b','i','u'])if(state[a])t='<'+a+'>'+t+'</'+a+'>';out+=t;buf=''}
 for(let m of s.matchAll(/\\([a-zA-Z]+)(-?\d+)? ?|\\'([0-9a-fA-F]{2})|\\(.)|[{}]|[^\r\n]/g)){
 let [z,k,v,h,c]=m
 if(z==='{'){flush();stack.push(state);state={...state};continue}
 if(z==='}'){flush();state=stack.pop()||{};continue}
 if(c==='*'||['fonttbl','colortbl','stylesheet','info','pict','object','header','footer','listtable','fldinst','generator'].includes(k))state.hide=true
 if(state.hide)continue
 if(k){
 if(k==='uc')state.uc=+v
 if(k==='u'){buf+=String.fromCharCode(+v);skip=state.uc}
 if(k==='tab')buf+='\t'
 if(k==='par'||k==='line'){flush();out+='<br>'}
 if(['b','i','ul','ulnone','plain'].includes(k)){flush();if(k==='plain')state.b=state.i=state.u=false;else state[k.startsWith('ul')?'u':k]=v!=='0'&&k!=='ulnone'}
 if(['emdash','endash','lquote','rquote','ldblquote','rdblquote','bullet'].includes(k))buf+=({emdash:'—',endash:'–',lquote:'‘',rquote:'’',ldblquote:'“',rdblquote:'”',bullet:'•'})[k]
 }else if(skip>0)skip--;else buf+=h?decoder.decode(Uint8Array.of(parseInt(h,16))):c==='~'?' ':c||z
 }
 flush();return out
}
function wpd(t){
 let header=new Uint8Array(512);header.set([255,87,80,67,0,2,0,0,1,10,2,1,0,0,16,0,2,0,1,0,0,2,0,0])
 let ascii=t.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/\t/g,'     ').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 return new Blob([header,Uint8Array.from(ascii,c=>c===' '?128:c==='\n'?135:c==='-'?132:/^[!-~]$/.test(c)?c.charCodeAt(0):63)])
}
function readWpd(buf){
 let a=new Uint8Array(buf),d=new DataView(buf),out=''
 if(d.getUint32(0)!==0xff575043||a[10]!==2||d.getUint16(12))throw Error()
 for(let i=d.getUint32(4,true);i<a.length;){
 let b=a[i++];if(b>=33&&b<127)out+=String.fromCharCode(b)
 else if([128,129,133,134].includes(b))out+=' '
 else if(b===135)out+='\n'
 else if(b===132)out+='-'
 else if(b>=208&&b<240){let k=a[i],len=d.getUint16(i+1,true);if(len<4||a[i+len-2]!==b)throw Error()
 if(b===208)out+=[4,5,6,7,8,9,23,24,25].includes(k)?'\n':' '
 if(b===224)out+='\t';i+=len-1}
 else if(b>=240&&b<255)i+=[4,5,3,3,3,3,4,4,4,5,5,6,6,8,8][b-240]-1
 else if(b&&b<33)out+='?'
 }
 if(!out.trim())throw Error();return esc(out)
}
actions.Export=()=>modal('Export a copy',field('File name','name',doc.name)+pick('File format','ext',['wpx','md','docx','rtf','txt','html','pdf','wpd']).replace('>md</option>',' value="md">Markdown (.md)</option>')+'<p>WPX keeps the complete draft. MD exports Markdown without page layout. DOCX and RTF keep basic formatting. PDF uses the print dialog. Experimental WPD saves plain English text only and replaces unsupported characters.</p>',{Export:v=>{
 storeDocs();let e=v.ext;if(e==='pdf')return actions['Print / PDF']()
 try{let data=({md:markdownSource,wpx:()=>JSON.stringify({...doc,path:null}),txt:()=>ed.innerText,html:()=>'<!doctype html><meta charset="utf-8"><article style="white-space:pre-wrap">'+clean(doc.html)+'</article>',rtf,docx,wpd:()=>wpd(ed.innerText)})[e]()
 download(data,(v.name||'Document').replace(/\.(md|markdown|mdown|wpx|docx|txt|rtf|html|wpd)$/i,'')+'.'+e)}catch(error){notice(error.message||'Could not export')}
}})
$('#upload').accept='.wpx,.docx,.rtf,.txt,.html,.htm,.wpd,.md,.markdown,.mdown'
$('#upload').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(f)importDocument(f)
}
async function importDocument(f){
 try{
 if(f.size>16000000)throw Error()
 let ext=f.name.split('.').pop().toLowerCase(),d=blank(f.name.replace(/\.[^.]+$/,'')),buf=await f.arrayBuffer(),s=()=>dec.decode(buf)
 if(ext==='wpx'){let o=JSON.parse(s());d.html=clean(o.html)
 if(typeof o.mdSource==='string'){
  let sourceHtml=renderMarkdown(o.mdSource)
  if(clean(sourceHtml)===d.html)d.mdSource=o.mdSource
 }
 d.head=String(o.head||'');d.foot=String(o.foot||'');d.numbers=!!o.numbers
 d.margin=limit(o.margin,.5,2);d.tab=limit(o.tab,1,24);d.cols=limit(o.cols,1,3);d.spacing=limit(o.spacing,1,2)}
 else if(['md','markdown','mdown'].includes(ext)){d.mdSource=s();d.html=renderMarkdown(d.mdSource)}
 else if(ext==='docx')d.html=await fromWord(buf)
 else if(ext==='wpd')d.html=readWpd(buf)
 else if(ext==='rtf')d.html=fromRtf(s())
 else if(['html','htm'].includes(ext))d.html=clean(s())
 else if(ext==='txt')d.html=esc(s().replace(/\r\n?/g,'\n'))
 else throw Error()
 add(d);if(ext==='wpd')notice('Recovered text only. Check for missing characters and breaks.')
 }catch{notice('Could not read this file. Check format and size (16 MB maximum).')}
}
function paginate(){
 let root=$('#print');root.replaceChildren()
 let nav=document.createElement('nav');nav.innerHTML=btn('Back to editor','Cancel')+btn('Print / Save PDF','Send print');root.append(nav)
 let m=doc.margin*96,w=816-2*m,h=1056-2*m
 let sheet=document.createElement('section');sheet.className='sheet';sheet.style.padding=m+'px'
 sheet.innerHTML='<small>'+esc(doc.head)+'</small><div><div class="paper"></div></div><small></small>'
 let paper=sheet.querySelector('.paper');Object.assign(paper.style,{width:w+'px',height:h+'px',columnCount:doc.cols,lineHeight:doc.spacing,tabSize:doc.tab});paper.innerHTML=ed.innerHTML
 if(paper.querySelector('[data-toc]'))paper.querySelector('[data-toc]').outerHTML=contentsMarkup()
 paper.querySelectorAll('img').forEach(pic=>pic.style.maxHeight=(h-15)+'px')
 root.append(sheet);root.style.display='block'
 let footnotes=[...paper.querySelectorAll('[data-kind=Footnote]')]
 let noteMap={}
 if(footnotes.length){
 let original=paper.innerHTML
 footnotes.forEach(p=>p.remove())
 let notes=document.createElement('div');notes.className='notes';notes.style.left=notes.style.right=notes.style.bottom=m+'px';sheet.append(notes)
 let reserve=0,ok=false
 for(let j=0;j<6;j++){
 noteMap={}
 let base=paper.getBoundingClientRect().left
 for(let p of footnotes){
 let ref=[...paper.querySelectorAll('sup[data-note=Footnote]')].find(el=>p.textContent.startsWith(el.textContent+'. '))
 let page=ref?Math.max(0,Math.floor((ref.getBoundingClientRect().left-base)/(w+24))):0
 ;(noteMap[page]??=[]).push(p.textContent)
 }
 let needed=0
 for(let group of Object.values(noteMap)){notes.textContent=group.join('\n');needed=Math.max(needed,notes.offsetHeight+14)}
 if(needed<=reserve){ok=true;break}
 if(needed>h*.4)break
 reserve=needed;paper.style.height=(h-reserve)+'px'
 }
 if(!ok){notes.remove();noteMap={};paper.style.height=h+'px';paper.innerHTML=original}
 }
 fillContents(paper,w);let count=Math.max(1,Math.ceil((paper.scrollWidth+1)/(w+24)))
 for(let i=0;i<count;i++){
 let page=i?sheet.cloneNode(true):sheet;page.querySelector('.paper').style.transform='translateX(-'+i*(w+24)+'px)'
 let notes=page.querySelector('.notes')
 if(notes){notes.hidden=!noteMap[i];notes.textContent=(noteMap[i]||[]).join('\n')}
 page.querySelector('small:nth-of-type(2)').textContent=doc.foot+(doc.numbers?'   '+(i+1)+' / '+count:'')
 if(i)root.append(page)
 }
 root.style.display='';nav.append(' '+count+' page'+(count===1?'':'s'))
 for(let page of root.querySelectorAll('.sheet'))page.style.zoom=Math.min(1,(innerWidth-20)/816)
}
actions['Print preview']=()=>{document.body.classList.add('preview');paginate();window.scrollTo(0,0)}
actions['Print / PDF']=()=>actions['Print preview']()
actions['Send print']=()=>window.print()
window.onbeforeprint=()=>{if(!document.body.classList.contains('preview'))paginate()}
