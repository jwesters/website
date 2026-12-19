'use strict'
const typing={language:'Canadian',correct:true,expand:true,md:false,...read('typing',{})}
const variants=new Map()
function regional(us,ca,gb=ca){
 for(let x of new Set([us,ca,gb]))variants.set(x,{Canadian:ca,American:us,British:gb})
}
for(let stem of 'col fav flav hon behav neighb lab hum rig splend rum od ard vap endeav clam demean parl sav harb val vig arm'.split(' ')){
 for(let ext of ['','s','ed','ing','ful','less','able','ite','ites','ably','hood','hoods','fuls'])if(lexicon.has(stem+'or'+ext))regional(stem+'or'+ext,stem+'our'+ext)
}
for(let x of 'center:centre theater:theatre fiber:fibre liter:litre kilometer:kilometre centimeter:centimetre millimeter:millimetre defense:defence offense:offence checkbook:chequebook gray:grey mold:mould catalog:catalogue dialog:dialogue jewelry:jewellery pajamas:pyjamas ax:axe cozy:cosy maneuver:manoeuvre aluminum:aluminum:aluminium math:math:maths traveler:traveller traveling:travelling traveled:travelled canceled:cancelled canceling:cancelling labeled:labelled labeling:labelling modeled:modelled modeling:modelling fueled:fuelled counseling:counselling counselor:counsellor behavior:behaviour favorite:favourite neighbor:neighbour colorful:colourful honorable:honourable'.split(' ')){
 let [us,ca,gb=ca]=x.split(':');if(!ca)continue
 regional(us,ca,gb);if(lexicon.has(us+'s'))regional(us+'s',ca+'s',gb+'s')
}
for(let w of lexicon){
 if(w.length>5&&/(?:iz(?:e|es|ing|ed|ation|ations)|alyz(?:e|ing|ed|es))$/.test(w)&&!/(prize|size|seize|capsize|breeze|maize|frizz|whiz|quiz)/.test(w))regional(w,w,w.replace(/z([^z]*)$/,'s$1'))
}
for(let s of ['metre','metres','cheque','cheques','licence','licences','practise','practises','practised','practising','programme','programmes','centre','centres','centred','centring','colouring','colourful','coloured','colours','colour','neighbourhood','neighbourhoods','organisation','organisations','behavioural','favourite','favourites','travelling','learnt','spelt','dreamt','kilometres','theatres'])if(!variants.has(s))variants.set(s,{Canadian:s,British:s,American:null})
function regionalFix(w){let v=variants.get(w);return v&&v[typing.language]&&v[typing.language]!==w?v[typing.language]:''}
function knownWord(w){return variants.has(w)?variants.get(w)[typing.language]===w:lexicon.has(w)}
let fixes=read('fixes',{teh:'the',adn:'and',taht:'that',thier:'their',recieve:'receive',becuase:'because',seperate:'separate',definately:'definitely',wierd:'weird',occured:'occurred',acheive:'achieve',alot:'a lot',dont:"don't",didnt:"didn't",isnt:"isn't",wont:"won't",cant:"can't",doesnt:"doesn't",wouldnt:"wouldn't",ive:"I've",im:"I'm",youre:"you're",freind:'friend',tommorow:'tomorrow',tounge:'tongue',adress:'address',untill:'until',agian:'again',writting:'writing',wich:'which',hvae:'have',htis:'this',tge:'the',tihs:'this',woudl:'would',accross:'across',liek:'like',peice:'piece'})
let expansions=read('quickwords',{';eg':'for example,',';ty':'Thank you for your time.',';sig':'Kind regards,',';hw':'Please complete the following questions for homework.'})
actions['Typing options']=()=>modal('Typing options',pick('English spelling','language',['Canadian','American','British'],typing.language)+check(' QuickCorrect on word boundaries','correct',typing.correct)+check(' Expand QuickWords','expand',typing.expand)+check(' Markdown shortcuts as you type','md',typing.md)+'<p>Type #, ##, >, - or 1. and a space at the start of a line. End **bold** or *italic* with a space.</p>',{Apply:v=>{Object.assign(typing,v);write('typing',typing)},QuickCorrect:()=>dictionary(false),QuickWords:()=>dictionary(true)})
function dictionary(quick){
 let source=quick?expansions:fixes
 modal(quick?'QuickWords':'QuickCorrect','One shortcut = replacement per line. Use \\n for a paragraph. Finish typing a shortcut with a space or punctuation.'+area('Entries','pairs',Object.entries(source).map(([a,b])=>a+' = '+b.replaceAll('\n','\\n')).join('\n')),{Save:v=>{
 let entries=Object.create(null)
 for(let l of v.pairs.split('\n')){if(!l.trim())continue;let i=l.indexOf('='),key=l.slice(0,i).trim().toLowerCase();if(i<=0||!key||/\s/.test(key)||!l.slice(i+1).trim())return notice('Use shortcut = replacement on each line');entries[key]=l.slice(i+1).trim().replaceAll('\\n','\n')}
 if(quick)expansions=entries;else fixes=entries;write(quick?'quickwords':'fixes',entries)
 }})
 dlg.querySelector('textarea').rows=12
}
actions.QuickWords=()=>dictionary(true)
function preserveCase(original,s){
 if(!s)return s
 if(original.length>1&&original===original.toUpperCase())return s.toUpperCase()
 return /^[A-Z]/.test(original)?s[0].toUpperCase()+s.slice(1):s
}
let autoBusy=false
ed.addEventListener('beforeinput',e=>{
 if(autoBusy||playing||recording||!e.cancelable||e.isComposing||!inside()||!selection().isCollapsed)return
 let enter=e.inputType==='insertParagraph'
 if(!enter&&(e.inputType!=='insertText'||!/^[\s,.?!:;]$/.test(e.data)))return
 let n=selection().anchorNode,pos=selection().anchorOffset
 if(n.nodeType!==3||n.parentElement.closest('pre,code,[data-tex]'))return
 let left=n.data.slice(0,pos),token=left.match(/\S+$/)?.[0]||'',key=token.toLowerCase(),change='',style=''
 if(!token)return
 if(typing.expand&&Object.hasOwn(expansions,key))change=expansions[key]
 else if(typing.correct&&Object.hasOwn(fixes,key)&&!knownWord(key))change=preserveCase(token,fixes[key])
 else if(typing.md&&e.data===' '){
 let block=n.parentElement.closest('p,div,li,h1,h2,h3,article,blockquote')
 if(block&&block.textContent===left&&/^(#{1,6}|-|1\.|>)$/.test(left)){style=left;token=left}
 else{let m=left.match(/(?:^|\s)(\*{1,2})([^*]+?)\1$/);if(m){style=m[1];change=m[2];token=m[0].trimStart()}}
 }
 if(!style&&!change)return
 e.preventDefault();autoBusy=true
 try{
 let r=document.createRange();r.setStart(n,pos-token.length);r.setEnd(n,pos);selectRange(r)
 if(style.startsWith('*')){let k=style==='*'?'i':'b';html('<'+k+'>'+esc(change)+'</'+k+'>&nbsp;')}
 else if(style){command('delete');if(style==='-'||style==='1.')run(style==='-'?'Bullets':'Numbering');else command('formatBlock',style==='>'?'blockquote':'h'+style.length)}
 else{insert(change+(enter?'':e.data));if(enter)command('insertParagraph')}
 }finally{autoBusy=false}
})
function moreGrammar(rule){
 rule(/\bI (wasn't|was not) (saw|went|ate)\b/gi,'Use “did not” with the base verb when describing a past action.',m=>"I didn't "+({went:'go',saw:'see',ate:'eat'})[m[2].toLowerCase()])
 rule(/\b(you|they|we) (?:isn't|isn’t)\b/gi,'Use “aren’t” for plural subjects and “you”.',m=>m[1]+" aren't")
 rule(/\b(he|she|it) don['’]t\b/gi,'Third-person singular takes “doesn’t”.',m=>m[1]+" doesn't")
 rule(/\b(we|they|you|I) doesn['’]t\b/gi,'Use “don’t” with this subject.',m=>m[1]+" don't")
 rule(/\b(I) (has|goes|does)\b/gi,'Match the verb to the subject.',m=>m[1]+' '+({has:'have',goes:'go',does:'do'})[m[2].toLowerCase()])
 rule(/\b(I) was went\b/gi,'Use the simple past for a completed action.','I went')
 rule(/\b(has|have|had) (went|saw|ate|wrote|took|did|gave|broke|ran|spoke)\b/gi,'Use a past participle after have, has or had.',m=>m[1]+' '+({went:'gone',saw:'seen',ate:'eaten',wrote:'written',took:'taken',did:'done',gave:'given',broke:'broken',ran:'run',spoke:'spoken'})[m[2].toLowerCase()])
 rule(/\b(did|didn['’]t) (went|saw|ate|wrote|took|did|gave|ran)\b/gi,'Did already carries the past tense. Use the base verb.',m=>m[1]+' '+({went:'go',saw:'see',ate:'eat',wrote:'write',took:'take',did:'do',gave:'give',ran:'run'})[m[2].toLowerCase()])
 rule(/\b(better|worse|more|less|fewer|rather|larger|smaller|greater) then\b/gi,'Use “than” for comparisons. “Then” describes time.',m=>m[1]+' than')
 rule(/\bto (much|many|little|late|early|expensive)\b/gi,'“Too” means excessively.',m=>preserveCase(m[0],'too '+m[1]))
 rule(/\b(more|most) (better|best|easier|faster|worse|worst)\b/gi,'Avoid a double comparison.',m=>m[2])
 rule(/\bbetween you and I\b/gi,'A preposition takes an object pronoun.',m=>m[0].slice(0,-1)+'me')
 rule(/\b(its|your|their) (a|an) (?=\w)/gi,'Check whether a contraction is intended.',m=>preserveCase(m[1],({its:"it's",your:"you're",their:"they're"})[m[1].toLowerCase()])+' '+m[2]+' ')
 rule(/\b(there|their) (is|are) (?:there|their) (?:is|are)\b/gi,'Check the repeated phrase.')
 rule(/\b(a|an) (information|advice|equipment|homework)\b/gi,'This noun usually describes an uncountable quantity.',m=>'some '+m[2])
 rule(/\b(each|one) of (the \w+s) (are|have)\b/gi,'The subject is singular even when the group is plural.',m=>m[1]+' of '+m[2]+' '+(m[3].toLowerCase()==='are'?'is':'has'))
 rule(/[?!]{2,}/g,'In formal writing, use one terminal punctuation mark.',m=>m[0][0])
 if(mode!=='Casual')for(let [x,y] of Object.entries({'prior to':'before','in spite of the fact that':'although','in the near future':'soon','in my personal opinion':'in my opinion','final outcome':'outcome','free gift':'gift','past history':'history','return back':'return','basic essentials':'essentials','for the purpose of':'for','make a decision':'decide','has the ability to':'can','as a matter of fact':'actually','on a daily basis':'daily','at the present time':'now','in close proximity to':'near'}))rule(new RegExp('\\b'+x+'\\b','gi'),'A shorter phrase may express the same idea.',m=>preserveCase(m[0],y))
}
actions['Writing report']=()=>{
 let t=scan().t.trim(),sentences=t.match(/[^.!?\n]+[.!?]*/g)?.filter(s=>s.trim())||[],ws=words(t),freq=new Map()
 for(let w of ws.map(x=>x.toLowerCase()))if(w.length>=5)freq.set(w,1+(freq.get(w)||0))
 let longest=sentences.sort((a,b)=>words(b).length-words(a).length)[0]||'',issues=local(t,false)
 modal('Writing report · '+mode,'<p>'+ws.length+' words · '+sentences.length+' sentences · '+(ws.length/(sentences.length||1)).toFixed(1)+' words per sentence</p><p>Repeated words (5+ letters)</p>'+esc([...freq].sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>1).slice(0,8).map(([w,n])=>w+' × '+n).join(', ')||'None')+'<p>Longest sentence · '+words(longest).length+' words</p><blockquote>'+esc(longest)+'</blockquote><p>'+issues.length+' possible grammar or style issues</p>',{Review:()=>startReview('GrammarClassic',issues),Readability:actions.Statistics},'Close')
}
