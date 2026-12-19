function scan(){
 let t='',parts=[]
 function walk(n){if(n.nodeType===3){parts.push([t.length,n]);t+=n.data;return}
 if(n.nodeType!==1)return; if(n.dataset.tex||n.matches?.('pre,code,[data-tex]')){if(t&&!t.endsWith('\n'))t+='\n';return;}let block=/^(DIV|P|LI|H[1-6]|BR|TD|BLOCKQUOTE|HR)$/.test(n.tagName)
 if(block&&t&&!t.endsWith('\n'))t+='\n';n.childNodes.forEach(walk);if(block&&!t.endsWith('\n'))t+='\n'}
 ed.childNodes.forEach(walk)
 return {t,parts,range(i,len){let r=document.createRange(),a=parts.find(([p,n])=>p<=i&&p+n.length>i),b=parts.find(([p,n])=>p<i+len&&p+n.length>=i+len);if(!a||!b)return
 r.setStart(a[1],i-a[0]);r.setEnd(b[1],i+len-b[0]);return r}}
}
function selectRange(r){if(!r)return;bookmark=r;focusEd();let y=r.getBoundingClientRect(),d=$('#desk').getBoundingClientRect();if(y.top<d.top||y.bottom>d.bottom)$('#desk').scrollTop+=y.top-d.top-d.height/2}
function replaceRanges(ranges,s){for(let r of ranges.reverse()){if(!r)continue;r.deleteContents();let n=document.createTextNode(s);r.insertNode(n);r.setStartAfter(n);r.collapse(true);bookmark=r}focusEd();changed()}
let last='',offset=0
function search(rep){
 modal(rep?'Find and replace':'Find',field('Find','q',selection().toString()||last)+(rep?field('Replace with','s'):'')+check(' Match case','cs',false),Object.fromEntries((rep?['Find next','Replace','Replace all']:['Find next']).map(a=>[a,v=>{
 if(!v.q)return;let {t,range}=scan(),str=v.cs?t:t.toLowerCase(),q=v.cs?v.q:v.q.toLowerCase(),i=0,list=[]
 while((i=str.indexOf(q,i))>=0){list.push(i);i+=q.length}
 if(!list.length)return notice('No matches')
 if(last!==v.q)offset=0;last=v.q;i=list.find(n=>n>=offset)??list[0];offset=i+q.length
 if(a==='Find next')selectRange(range(i,q.length));else{let hits=a==='Replace all'?list:[i];replaceRanges(hits.map(n=>range(n,q.length)),v.s);offset=i+v.s.length;notice(hits.length+' replaced')}
 }])))
}
actions.Find=()=>search(false);actions.Replace=()=>search(true)
let personal=read('dictionary',[]),mode='General',ignore=new Set(),queue=[],reviewType=''
function suggestions(w){
 let out=new Set(regionalFix(w)?[regionalFix(w)]:[]),test=x=>{if(knownWord(x))out.add(x)}
 for(let i=0;i<=w.length;i++){let a=w.slice(0,i),b=w.slice(i);test(a+b.slice(1));if(b.length>1)test(a+b[1]+b[0]+b.slice(2));for(let c of 'abcdefghijklmnopqrstuvwxyz'){test(a+c+b);test(a+c+b.slice(1))}}
 return [...out].slice(0,6)
}
function local(t,spell){
 let hits=[]
 function rule(re,msg,fix){for(let m of t.matchAll(re)){let x=typeof fix==='function'?fix(m):fix;if(x===m[0])continue;hits.push({i:m.index,w:m[0],msg,x:x??m[0]})}}
 if(spell){rule(/[a-zÀ-ž]+(?:['’][a-z]+)*/gi,'Check spelling',m=>{let w=m[0].toLowerCase().replaceAll('’',"'");return knownWord(w)||personal.includes(w)?m[0]:null});return hits}
 rule(/\b([a-z]+)[ \t]+\1\b/gi,'Repeated word',m=>m[1])
 rule(/\b(he|she|it|this|that) (are|were|have|do|go)\b/gi,'Use a singular verb',m=>m[1]+' '+({are:'is',were:'was',have:'has',do:'does',go:'goes'})[m[2].toLowerCase()]||m[0])
 rule(/\b(they|we|you|these|those) (is|was|has|does|goes)\b/gi,'Check plural agreement',m=>m[1]+' '+({is:'are',was:'were',has:'have',does:'do',goes:'go'})[m[2].toLowerCase()])
 rule(/\bI (is|are)\b/g,'Use “am” with I','I am')
 rule(/\bi\b/g,'Capitalize the pronoun I','I')
 rule(/(?:(?<=^)|(?<=[.!?] ))[a-z]/gm,'Capitalize the first word',m=>m[0].toUpperCase())
 rule(/ +(?=[,.;!?])/g,'Remove the space before punctuation','')
 rule(/[,!?;](?=[a-z])/gi,'Add a space after punctuation',m=>m[0]+' ')
 rule(/ {2,}/g,'Extra space',' ')
 rule(/\b(could|should|would|must) of\b/gi,'Use the auxiliary verb “have”',m=>m[1]+' have')
 rule(/\b(your|their|there|its) (going|doing|coming|working|trying)\b/gi,'Possible missing contraction',m=>({your:"you're",their:"they're",there:"they're",its:"it's"})[m[1].toLowerCase()]+' '+m[2])
 rule(/\b(a)(?= (?:[aeio]|u[nb]d|hour|honest)(?!uro|ne\b))/gi,'Check the vowel sound',m=>m[0]+'n')
 rule(/\ban(?= [bcdfgjklmnpqrstvwxz])/gi,'Check the consonant sound',m=>m[0][0])
 rule(/\b(is|was|were|are|been|be) (?:\w+ed|written|made|given|taken|seen|built|done) by\b/gi,'Possible passive voice. Try naming the actor first.')
 if(mode!=='Casual'){
 for(let [p,x] of Object.entries({'in order to':'to','due to the fact that':'because','at this point in time':'now','a large number of':'many','in the event that':'if','each and every':'each','end result':'result','very unique':'unique','at the end of the day':'ultimately','think outside the box':'think creatively','last but not least':'finally'}))rule(new RegExp('\\b'+p+'\\b','gi'),'Consider simpler wording',x)
 }
 if(mode==='Academic')rule(/\b(kinda|sorta|gonna|lots of|stuff|things)\b/gi,'Choose a more precise academic term.')
 rule(/\b(?:Because|Although|Unless|While) [^,.!?\n]+[.!?]/g,'Possible fragment. Check for an independent clause.')
 rule(/[^.!?\n]+[.!?]?/g,'Long sentence. Check for a run-on or split the thought.',m=>words(m[0]).length>(mode==='Business'?20:35)?null:m[0])
 rule(/, (?:I|we|they|he|she) (?:am|is|are|was|were|will|can)\b/gi,'Possible comma splice. Consider a conjunction.')
 moreGrammar(rule);return hits.sort((a,b)=>a.i-b.i)
}
function startReview(type,items){reviewType=type;ignore.clear();queue=items;review()}
function review(){
 while(queue.length){let m=queue[0],{t,range}=scan(),r=range(m.i,m.w.length),key=m.w.toLowerCase()
 if(!r||t.slice(m.i,m.i+m.w.length)!==m.w||ignore.has(key)){queue.shift();continue}
 selectRange(r);let spell=reviewType==='Spelling',s=spell?suggestions(key):m.options||[]
 function next(){queue.shift();review()}
 function apply(v,all){let hits=queue.filter(h=>h===m||all&&h.w===m.w&&h.msg===m.msg),positions=[...new Set(hits.map(h=>h.i))].filter(i=>t.slice(i,i+m.w.length)===m.w)
 replaceRanges(positions.map(i=>range(i,m.w.length)),v.fix)
 queue=queue.filter(h=>!positions.some(i=>h.i<i+m.w.length&&h.i+h.w.length>i))
 for(let h of queue)h.i+=positions.filter(i=>i<h.i).length*(v.fix.length-m.w.length);review()}
 modal(reviewType+' · '+queue.length+' remaining','<p>'+esc(m.msg)+'</p>…'+esc(t.slice(Math.max(0,m.i-42),m.i))+'<mark>'+esc(m.w)+'</mark>'+esc(t.slice(m.i+m.w.length,m.i+m.w.length+42))+'…'+field('Replace with','fix',s[0]??m.x??m.w)+s.map(x=>'<button data-fix="'+esc(x)+'">'+esc(x)+'</button>').join(''),{Replace:v=>apply(v,false),'Replace all':v=>apply(v,true),Ignore:next,'Ignore all':()=>{ignore.add(key);next()},...(spell?{'Add word':()=>{personal.push(key);write('dictionary',personal);ignore.add(key);next()}}:{})},'Stop')
 dlg.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>dlg.querySelector('input').value=b.dataset.fix);return
 }
 notice(reviewType+' complete. No more suggestions.')
}
actions.Spelling=()=>startReview('Spelling',local(scan().t,true))
actions.GrammarClassic=()=>modal('GrammarClassic',pick('Writing style','mode',['General','Business','Academic','Casual'],mode)+'<p>Offline English rules flag possible errors. Review each suggestion in context.</p>',{Check:v=>{mode=v.mode;startReview('GrammarClassic',local(scan().t,false))},Statistics:()=>actions.Statistics()})
actions['Online grammar']=()=>modal('Enhanced grammar','<p>Send the entire current document as plain text to the service below for this check? Avoid sending confidential material. The service may retain text. Network access and server permission are required.</p>'+field('LanguageTool-compatible HTTPS endpoint','url','https://api.languagetool.org/v2/check'),{'Send and check':async v=>{
 let {t}=scan(),d=doc
 try{if(new URL(v.url).protocol!=='https:')throw Error();notice('Checking online…');let res=await fetch(v.url,{method:'POST',body:new URLSearchParams({text:t,language:({Canadian:'en-CA',British:'en-GB',American:'en-US'})[typing.language]}),credentials:'omit',signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error()
 let data=await res.json();if(d!==doc||scan().t!==t||dlg.open)return notice('Document changed. Check again.')
 startReview('Online grammar',data.matches.map(m=>({i:m.offset,w:t.substr(m.offset,m.length),msg:m.message,options:m.replacements.slice(0,5).map(r=>r.value)})))
 }catch{notice('Service unavailable. Use GrammarClassic offline.')}
}})
actions.Statistics=()=>{
 let t=scan().t.trim(),ws=words(t),n=ws.length,s=t.split(/[.!?]+/).filter(x=>x.trim()).length||1,y=ws.reduce((a,w)=>a+Math.max(1,(w.toLowerCase().replace(/e$/,'').match(/[aeiouy]+/g)||[]).length),0)
 modal('Document statistics','Words '+n+'<br>Characters '+t.length+'<br>Sentences '+(n?s:0)+'<br>Paragraphs '+t.split(/\n+/).filter(Boolean).length+(n?'<p>Estimated Flesch reading ease '+(206.835-1.015*n/s-84.6*y/n).toFixed(1)+'<br>Estimated grade level '+Math.max(0,.39*n/s+11.8*y/n-15.59).toFixed(1)+'</p>':''),{},'Close')
}
const synonyms='good fine excellent superb great|bad poor awful terrible|big large enormous huge vast|small little tiny miniature|quick rapid fast swift|slow gradual unhurried|happy glad joyful cheerful delighted|sad unhappy miserable gloomy|angry furious mad irritated|smart clever intelligent bright|beautiful lovely gorgeous stunning|important vital essential crucial|interesting engaging fascinating compelling|nice pleasant kind friendly|hard difficult challenging tough|easy simple straightforward|new recent fresh novel|old aged ancient|strong powerful sturdy|help assist support aid|say state express declare|said stated explained remarked replied|walk stroll wander stride|run race sprint dash|look see observe watch|make create build produce|use employ utilize|show reveal demonstrate illustrate|start begin launch|finish complete end conclude|think believe consider|want desire wish|need require|ask inquire question|answer respond reply|change modify alter revise|idea concept thought|story tale narrative|student pupil learner|teacher instructor educator|problem issue challenge|result outcome consequence|clear obvious evident|many numerous several|very extremely highly|really truly genuinely|also additionally moreover|but however yet|write compose draft|read examine review|learn study discover|work labour effort|fun enjoyable entertaining|quiet silent peaceful|loud noisy deafening|scared afraid frightened|strange unusual odd|brave courageous bold|cold chilly freezing|hot warm heated|bright vivid brilliant|dark dim shadowy|house home residence|choose select pick|find locate discover|talk speak converse|understand grasp comprehend|explain clarify describe|improve enhance refine|allow permit enable|give provide offer|get obtain receive|enough sufficient adequate|correct accurate right|wrong incorrect mistaken'.split('|').map(g=>g.split(' '))
actions.Thesaurus=()=>{let selected=selection().toString();modal('Pocket thesaurus',field('Word','word',selected),{Search:v=>{
 let w=v.word.trim().toLowerCase(),s=[...new Set(synonyms.filter(g=>g.includes(w)).flat())].filter(x=>x!==w)
 if(!s.length)return notice('No entry in the pocket thesaurus')
 modal('Alternatives for '+w,pick('Synonym','x',s),{[selected?'Replace selection':'Insert']:v=>insert(v.x)})
}})}
