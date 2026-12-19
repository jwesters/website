/* Offline proofing and lexical tools, web 2.2. */
const normWord=s=>String(s).normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑]/g,'-').trim()
const extraWords=new Set(("alberta albertan albertans alberta's medicine hat redcliff saskatchewan manitoba nunavut inuktitut métis metis cree niitsitapi blackfoot treaty treaties reconciliation truth land acknowledgement acknowledgements acknowledgment acknowledgments podcast podcasts podcasting livestream livestreams livestreaming screenshot screenshots touchscreen touchscreens webpage webpages website websites webapp webapps cybersecurity ransomware malware chatbot chatbots bluetooth wifi wi-fi emoji emojis metadata markdown latex github javascript typescript html css json pdf docx wpx usb api apis app apps offline online login logins logout autosave autosaves autocomplete autocorrect spellcheck spellchecker spellchecking thesaurus thesauri proofreading proofreader proofreaders homeschooling homeschool homeschooler homeschoolers homeroom homerooms schoolwork courseware coursework worksheet worksheets whiteboard whiteboards smartboard smartboards chromebook chromebooks ipad ipads iphone iphones gamification gameplay multiplayer minisite mini-lesson mini-lessons pretest pretests posttest posttests rubric rubrics manipulatives numeracy phonemic phonics phoneme phonemes grapheme graphemes dyscalculia neurodivergent neurodiversity neurotypical mindfulness debrief debriefing reword reworded rewording recheck rechecked rechecking retest retests reteach reteaching retaught resubmit resubmitted resubmission reassess reassessed reassessment reassessments regrade regrading regraded cross-curricular extracurricular co-curricular enrol enrols enrolled enrolling enrolment enrolments enrollment enrollments counsellor counselling counsellors colour-coded colour-coding color-coded color-coding").split(/\s+/))
const proofPrefs={grammar:true,punctuation:true,style:true,strictRegion:false,ignoreCaps:false,ignoreAcronyms:true,...read('proofPrefs',{})}
mode=read('grammarStyle','General')
personal=[...new Set((Array.isArray(personal)?personal:[]).map(normWord).filter(Boolean))]
const tokenPattern=()=>/[\p{L}\p{M}]+(?:['’\u2010\u2011-][\p{L}\p{M}]+)*['’]?/gu
const isPersonal=w=>personal.includes(normWord(w))
const plainKnown=w=>lexicon.has(w)||extraWords.has(w)||variants.has(w)||isPersonal(w)
knownWord=function(value){
 let w=normWord(value);if(!w)return false
 if(isPersonal(w))return true
 if(plainKnown(w))return !(proofPrefs.strictRegion&&regionalFix(w))
 if(w.endsWith("'s")&&plainKnown(w.slice(0,-2)))return true
 if(w.endsWith("'")&&plainKnown(w.slice(0,-1)))return true
 if(w.includes('-'))return w.split('-').every(x=>x&&knownWord(x))
 return false
}
const commonCorrections={...fixes,accomodate:'accommodate',acommodate:'accommodate',accommodationn:'accommodation',reccomend:'recommend',recomend:'recommend',reccommend:'recommend',recomendation:'recommendation',neccessary:'necessary',necesary:'necessary',embarass:'embarrass',embarras:'embarrass',enviroment:'environment',goverment:'government',governement:'government',grammer:'grammar',gramar:'grammar',dictionery:'dictionary',thesuarus:'thesaurus',thesarus:'thesaurus',definitly:'definitely',definatly:'definitely',seperately:'separately',priviledge:'privilege',pronounciation:'pronunciation',suprise:'surprise',surprize:'surprise',congradulations:'congratulations',congradulate:'congratulate',restaraunt:'restaurant',resturant:'restaurant',existance:'existence',relevent:'relevant',permenant:'permanent',perserverance:'perseverance',occurance:'occurrence',occurrance:'occurrence',acident:'accident',accidently:'accidentally',mispell:'misspell',misspel:'misspell',mispelled:'misspelled',mispelling:'misspelling',welcom:'welcome',welcomme:'welcome',wlecome:'welcome',sensntive:'sensitive',sensative:'sensitive',langauge:'language',speling:'spelling',sentance:'sentence',sentances:'sentences',untill:'until',realy:'really',lisen:'listen',posible:'possible',succesful:'successful',successfull:'successful',wensday:'Wednesday',febuary:'February',libary:'library',libray:'library'}
const lengthBuckets=new Map()
for(let w of new Set([...lexicon,...extraWords,...variants.keys()])){
 if(!/^[a-z][a-z'-]+$/.test(w)||noSpellSuggestion.has(w))continue
 if(!lengthBuckets.has(w.length))lengthBuckets.set(w.length,[])
 lengthBuckets.get(w.length).push(w)
}
function editDistance(a,b,limit=2){
 if(Math.abs(a.length-b.length)>limit)return limit+1
 let prev=new Int16Array(b.length+1),cur=new Int16Array(b.length+1),pp=new Int16Array(b.length+1)
 for(let j=0;j<=b.length;j++)prev[j]=j
 for(let i=1;i<=a.length;i++){
  let lo=Math.max(1,i-limit),hi=Math.min(b.length,i+limit),best=limit+1
  cur[0]=i;if(lo>1)cur[lo-1]=limit+1;if(hi<b.length)cur[hi+1]=limit+1
  for(let j=lo;j<=hi;j++){
   let v=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1))
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,pp[j-2]+1)
   cur[j]=v;best=Math.min(best,v)
  }
  if(best>limit&&i>limit)return limit+1
  let tmp=pp;pp=prev;prev=cur;cur=tmp
 }
 return prev[b.length]
}
const senseIndex=new Map()
for(let group of thesaurusData)for(let w of group.terms){
 if(!w)continue
 if(!senseIndex.has(w))senseIndex.set(w,[])
 senseIndex.get(w).push(group)
}
function wordForms(value){
 let w=normWord(value).replace(/^[^\p{L}]+|[^\p{L}]+$/gu,''),out=new Set([w])
 const irregular={better:'good',best:'good',worse:'bad',worst:'bad',ran:'run',went:'go',gone:'go',made:'make',said:'say',took:'take',taken:'take',gave:'give',given:'give',written:'write',wrote:'write',thought:'think',brought:'bring',bought:'buy',children:'child',men:'man',women:'woman',mice:'mouse',feet:'foot',teeth:'tooth',felt:'feel',found:'find',saw:'see',seen:'see',got:'get',gotten:'get',held:'hold',kept:'keep',told:'tell',left:'leave',lost:'lose',won:'win',learnt:'learn',learned:'learn',known:'know',knew:'know'}
 if(irregular[w])out.add(irregular[w])
 for(let suffix of ['ies','ied','ing','ed','es','s','er','est','ly']){
  if(w.length<=suffix.length+1||!w.endsWith(suffix))continue
  let stem=w.slice(0,-suffix.length)
  if(suffix==='ies'||suffix==='ied')out.add(stem+'y')
  out.add(stem);out.add(stem+'e')
  if(/(.)\1$/.test(stem))out.add(stem.slice(0,-1))
 }
 if(w.endsWith('ness')){out.add(w.slice(0,-4));out.add(w.slice(0,-5)+'y')}
 if(w.endsWith('ily'))out.add(w.slice(0,-3)+'y')
 return [...out]
}
function thesaurusLookup(w){
 let forms=wordForms(w),base=forms.find(x=>senseIndex.has(x))
 let groups=[...new Set(forms.filter(x=>senseIndex.has(x)).flatMap(x=>senseIndex.get(x)))]
 // Legacy groups fill missing vocabulary only; no fabricated sense labels.
 if(!groups.length){base=forms.find(x=>synonyms.some(g=>g.includes(x)));if(base)groups=synonyms.filter(g=>g.includes(base)).map(terms=>({pos:'related words',meaning:'Similar wording',terms,opposites:[]}))}
 return {base:base||forms[0],groups}
}
suggestions=function(value){
 let w=normWord(value),result=[],seen=new Set()
 const add=x=>{if(!x||seen.has(normWord(x))||noSpellSuggestion.has(normWord(x)))return;seen.add(normWord(x));result.push(x)}
 add(regionalFix(w));add(fixes[w]);add(commonCorrections[w])
 if(w.includes('-')){let pieces=w.split('-');if(pieces.some(x=>!knownWord(x)))add(pieces.map(x=>knownWord(x)?x:suggestions(x)[0]||x).join('-'))}
 if(w.length>32)return result.slice(0,8)
 // First try inexpensive single edits; a vetted common correction needs no exhaustive scan.
 let direct=new Set(),tryWord=c=>{if(c!==w&&knownWord(c)&&!noSpellSuggestion.has(c))direct.add(c)}
 for(let i=0;i<=w.length;i++){
  let a=w.slice(0,i),b=w.slice(i)
  if(b)tryWord(a+b.slice(1))
  if(b.length>1)tryWord(a+b[1]+b[0]+b.slice(2))
  for(let c of 'abcdefghijklmnopqrstuvwxyz'){tryWord(a+c+b);if(b)tryWord(a+c+b.slice(1))}
 }
 if(result.length||direct.size>=5){
  for(let c of [...direct].sort((a,b)=>(senseIndex.has(b)-senseIndex.has(a))+(spellingRoots.has(b)-spellingRoots.has(a))||a.localeCompare(b)))add(c)
  return result.slice(0,8)
 }
 let matches=[]
 const limit=w.length<4?1:2
 for(let n=Math.max(2,w.length-limit);n<=w.length+limit;n++)for(let c of lengthBuckets.get(n)||[]){
  if(c===w||seen.has(c))continue
  let d=editDistance(w,c,limit);if(d>limit||!knownWord(c))continue
  let rank=d*10+(spellingRoots.has(c)?0:2)+(senseIndex.has(c)?-2:0)+(c[0]===w[0]?0:1.5)+(c.includes("'")?1:0)+Math.abs(c.length-w.length)*.3
  matches.push([rank,c])
 }
 for(let p of personal){if(p!==w&&editDistance(w,p)<=limit)matches.push([8,p])}
 matches.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1]))
 for(let [,c] of matches.slice(0,12))add(c)
 return result.slice(0,8)
}
function maskedText(t){
 // Keep UTF-16 offsets intact. Do not proof links, email, filenames, codes or numbers.
 return t.replace(/(?:https?:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\b[\w-]+\.(?:com|org|net|ca|edu|gov|pdf|docx?|wpx|html?|js|zip|png|jpg|txt)\b|\b\d[\w.,:/-]*\b|`[^`\n]+`/gi,m=> '\uE000'.repeat(m.length))
}
const articleVowel=w=>{
 if(/^(?:[A-Z]\.){1,}/.test(w))return /^[AEFHILMNORSX]/.test(w)
 if(w.length>=2&&/^[A-Z]+$/.test(w)&&!['NASA','NATO','UNESCO','UNICEF','LASER','RADAR','SCUBA','FIFA'].includes(w))return /^[AEFHILMNORSX]/.test(w)
 let x=w.toLowerCase()
 if(/^(honest|honou?r|hour|heir)/.test(x))return true
 if(/^(uni(?:t|v|f|q|l|c)|use|user|usual|util|urol|euro|ewe|one(?!i)|once|ubiq|uk|utah)/.test(x))return false
 if(/^(herb)/.test(x))return null // pronunciation varies
 return /^[aeiou]/.test(x)
}
local=function(t,spell){
 let clean=maskedText(t),hits=[]
 function add(i,w,msg,x,category,options=[]){
  if(x===w||!w.length||hits.some(h=>h.i===i&&h.w===w&&(h.msg===msg||h.x===x)))return
  hits.push({i,w,msg,x:x??w,category,options})
 }
 if(spell){
  for(let m of clean.matchAll(tokenPattern())){
   let actual=t.slice(m.index,m.index+m[0].length),w=normWord(actual)
   if(knownWord(w)||proofPrefs.ignoreAcronyms&&/^[A-Z]{2,6}$/.test(actual)||proofPrefs.ignoreCaps&&/^[A-Z][a-z]/.test(actual))continue
   let rf=proofPrefs.strictRegion&&regionalFix(w)
   add(m.index,actual,rf?'Regional spelling preference':'Word not found in the dictionary',rf?preserveCase(actual,rf):null,'Spelling')
  }
  return hits
 }
 function rule(re,msg,fix,category='Grammar'){
  if(!proofPrefs[category.toLowerCase()])return
  for(let m of clean.matchAll(re)){
   if(m[0].includes('\uE000'))continue
   let actual=t.slice(m.index,m.index+m[0].length)
   let x=typeof fix==='function'?fix(m):fix
   if(x===false)continue
   add(m.index,actual,msg,x==null?null:preserveCase(actual,x),category)
  }
 }
 rule(/\b([a-z]+)[ \t]+\1\b/gi,'Repeated word. Remove an accidental duplicate.',m=>['had','that','very','so','bye','no','yes'].includes(m[1].toLowerCase())?false:m[1])
 rule(/\b(he|she|it|this) (are|have|do|go)\b/gi,'Singular subject: match the verb.',m=>m[1]+' '+({are:'is',have:'has',do:'does',go:'goes'})[m[2].toLowerCase()])
 rule(/\b(they|we|you|these|those) (is|was|has|does|goes)\b/gi,'Plural subject or “you”: match the verb.',m=>m[1]+' '+({is:'are',was:'were',has:'have',does:'do',goes:'go'})[m[2].toLowerCase()])
 rule(/\bI (is|are)\b/gi,'Use “am” with I.','I am')
 rule(/\bi\b/g,'Capitalize the pronoun I.','I')
 rule(/\b(could|should|would|must|might) of\b/gi,'Use “have” after a modal verb.',m=>m[1]+' have')
 rule(/\b(your|their|its) (welcome(?=[.!?;,]|$)|not(?= (?:going|coming|doing|ready|allowed|able|here|there)\b))\b/gi,'A contraction may be intended. Check the meaning.',m=>m[2].toLowerCase()==='welcome'&&m[1].toLowerCase()!=='your'?false:({your:"you're",their:"they're",its:"it's"})[m[1].toLowerCase()]+' '+m[2])
 rule(/\b(a|an)\s+([a-zA-Z]+)\b/gi,'Choose “a” or “an” based on the following sound.',m=>{
  let vowel=articleVowel(m[2]);if(vowel===null)return false
  let article=vowel?'an':'a';return m[1].toLowerCase()===article?false:article+m[0].slice(m[1].length)
 })
 rule(/\bthere (is|are) (a|an)\b/gi,'Use “there is” for a singular noun.',m=>m[1].toLowerCase()==='is'?false:'there is '+m[2])
 rule(/\b(each|every) (\w+) (are|have)\b/gi,'“Each” and “every” take a singular verb.',m=>m[2].toLowerCase()==='of'?false:m[1]+' '+m[2]+' '+(m[3].toLowerCase()==='are'?'is':'has'))
 rule(/\b(he|she|it|they|we|you|I) (can|could|may|might|must|should|will|would) (goes|does|has|is|are|was|were)\b/gi,'Use the base verb after a modal.',m=>m[1]+' '+m[2]+' '+({goes:'go',does:'do',has:'have',is:'be',are:'be',was:'be',were:'be'})[m[3].toLowerCase()])
 rule(/\b(he|she|it) (have|has) (a|an)\b/gi,'Use “has” with third person singular.',m=>m[2].toLowerCase()==='has'?false:m[1]+' has '+m[3])
 // Select only the dependable legacy grammar rules, not broad context guesses.
 moreGrammar((re,msg,fix)=>{
  if(/shorter phrase|formal writing/.test(msg))rule(re,msg,fix,'Style')
  else if(!/excessively|contraction is intended|repeated phrase|subject is singular even/.test(msg))rule(re,msg,fix)
 })
 rule(/(?<=[!?]\s|\.\s{1,3})[a-z]/g,'Capitalize the beginning of a sentence.',m=>{
  let before=t.slice(0,m.index);if(/(?:\b(?:mr|mrs|ms|dr|prof|st|vs|etc|e\.g|i\.e|no|fig|inc)|\b[A-Z])\.\s+$/i.test(before))return false
  return m[0].toUpperCase()
 },'Punctuation')
 rule(/ +(?=[,;!?])/g,'Remove space before punctuation.','','Punctuation')
 rule(/[,;!?](?=[a-z])/gi,'Add space after punctuation.',m=>m[0]+' ','Punctuation')
 rule(/(?<=\S) {2,}(?=\S)/g,'Extra spaces between words.',' ','Punctuation')
 rule(/\b(is|was|were|are|been|be) (?:\w+ed|written|made|given|taken|seen|built|done) by\b/gi,'Possible passive voice. Consider naming the actor first.',null,'Style')
 if(mode!=='Casual')for(let [p,x] of Object.entries({'in order to':'to','due to the fact that':'because','at this point in time':'now','a large number of':'many','in the event that':'if','each and every':'each','end result':'result','very unique':'unique','at the end of the day':'ultimately'}))rule(new RegExp('\\b'+p+'\\b','gi'),'Consider more concise wording.',x,'Style')
 if(mode==='Academic'||mode==='Business')rule(/\b(kinda|sorta|gonna|wanna)\b/gi,'Use formal wording.',m=>({kinda:'kind of',sorta:'sort of',gonna:'going to',wanna:'want to'})[m[0].toLowerCase()],'Style')
 let threshold=mode==='Elementary'?18:mode==='Junior high'?24:mode==='Business'?25:mode==='High school'?30:40
 rule(/[^.!?\n]+[.!?]?/g,'Long sentence. Consider breaking it up if it is difficult to read.',m=>words(m[0]).length>threshold?null:false,'Style')
 return hits.sort((a,b)=>a.i-b.i||b.w.length-a.w.length)
}
function selectedBounds(snapshot){
 if(!inside()||selection().isCollapsed)return null
 let r=selection().getRangeAt(0),parts=snapshot.parts
 let start=parts.find(([,n])=>n===r.startContainer),end=parts.find(([,n])=>n===r.endContainer)
 if(start&&end)return [start[0]+r.startOffset,end[0]+r.endOffset]
 // Selection may start or end at an element boundary.
 let selected=r.toString(),i=snapshot.t.indexOf(selected)
 return selected&&i>=0&&snapshot.t.indexOf(selected,i+1)<0?[i,i+selected.length]:null
}
function selectedWord(){
 if(!inside())return {word:'',target:null}
 let r=selection().getRangeAt(0).cloneRange()
 if(!r.collapsed)return {word:r.toString().trim(),target:r}
 let n=r.startContainer
 if(n.nodeType!==3)return {word:'',target:null}
 for(let m of n.data.matchAll(tokenPattern()))if(r.startOffset>=m.index&&r.startOffset<=m.index+m[0].length){
  r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length)
  return {word:m[0],target:r}
 }
 return {word:'',target:null}
}
function setTarget(target){if(target&&ed.contains(target.commonAncestorContainer))selectRange(target)}
function matchingCase(original,word){
 if(!original||!word)return word
 return preserveCase(original,word)
}
function thesaurusDialog(seed='',target=null,original=''){
 modal('Pocket thesaurus',field('Look up a word or phrase','word',seed)+'<p class="proof-note">Find alternatives by meaning. Searches ignore capitalization and recognize common word endings.</p>',{Search:v=>thesaurusResults(v.word,target,original)})
}
function thesaurusResults(query,target,original){
 let q=normWord(query),{base,groups}=thesaurusLookup(q)
 if(!q)return thesaurusDialog('',target,original)
 const back=()=>thesaurusDialog(q,target,original)
 if(!groups.length){
  let alternatives=suggestions(q).filter(x=>thesaurusLookup(x).groups.length)
  modal('Pocket thesaurus · '+q,'<p>No offline thesaurus entry found for this word.</p>'+(alternatives.length?pick('Try a related spelling','retry',alternatives):'')+field('Search another word','word',q),{Search:v=>thesaurusResults(v.word,target,original),...(alternatives.length?{'Try spelling':v=>thesaurusResults(v.retry,target,original)}:{}),Back:back},'Close')
  return
 }
 let all=[...new Set(groups.flatMap(g=>g.terms).filter(x=>x!==base&&x!==q))]
 let button=(w,opposite=false)=>'<button type="button" data-alt="'+esc(w)+'" class="sense-word'+(opposite?' opposite':'')+'">'+esc(w)+'</button>'
 let body=(base!==q?'<p class="proof-note">Base word: '+esc(base)+' · adjust the ending to suit your sentence.</p>':'')+field('Chosen word or phrase','choice',all[0]||q)+ '<div class="sense-list">'+groups.map(g=>'<section class="sense-card"><strong>'+esc(g.pos)+'</strong> — '+esc(g.meaning)+'<div class="sense-words">'+g.terms.filter(x=>x!==base&&x!==q).map(x=>button(x)).join('')+'</div>'+(g.opposites.length?'<div class="sense-inverse">Opposites: '+g.opposites.map(x=>button(x,true)).join('')+'</div>':'')+'</section>').join('')+'</div>'
 const canReplace=target&&ed.contains(target.commonAncestorContainer)&&normWord(original)===q
 modal('Pocket thesaurus · '+q,body,{[canReplace?'Replace word':'Insert']:v=>{
  if(!v.choice.trim())return
  if(canReplace)setTarget(target)
  else if(target&&ed.contains(target.commonAncestorContainer)){let r=target.cloneRange();r.collapse(false);setTarget(r)}
  insert(matchingCase(canReplace?original:'',v.choice.trim()))
 },'Look up chosen':v=>thesaurusResults(v.choice,target,original),Back:back},'Close')
 dlg.querySelectorAll('[data-alt]').forEach(b=>b.onclick=()=>{dlg.querySelector('[name=choice]').value=b.dataset.alt;dlg.querySelectorAll('[data-alt]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.alt===b.dataset.alt)))})
}
actions.Thesaurus=()=>{let {word,target}=selectedWord();thesaurusDialog(word,target,word)}
actions['Dictionary lookup']=()=>{
 let {word}=selectedWord()
 function lookup(q){
  let w=normWord(q),{base,groups}=thesaurusLookup(w),found=knownWord(w)
  let forms=wordForms(w).filter(x=>x!==w&&knownWord(x)).slice(0,5)
  let alternatives=found?[]:suggestions(w)
  modal('Dictionary lookup',field('Word','word',q)+'<p><strong>'+esc(w||'Enter a word')+'</strong> — '+(found?'recognized spelling':'not found in offline dictionary')+(isPersonal(w)?' (personal dictionary)':'')+'</p>'+(regionalFix(w)?'<p>'+esc(typing.language)+' preference: '+esc(regionalFix(w))+'</p>':'')+(forms.length?'<p>Possible base forms: '+esc(forms.join(', '))+'</p>':'')+groups.map(g=>'<p><b>'+esc(g.pos)+'</b> — '+esc(g.meaning)+'</p>').join('')+(alternatives.length?'<p>Suggested spellings: '+esc(alternatives.join(', '))+'</p>':''),{Search:v=>lookup(v.word),Thesaurus:v=>thesaurusResults(v.word,null,''),...(w&&!found?{'Add word':()=>{if(!personal.includes(w))personal.push(w);write('dictionary',personal);lookup(w)}}:{})},'Close')
 }
 lookup(word)
}
actions['Personal dictionary']=()=>{
 let body='<p>'+personal.length+' personal entries. One word or compound per line. Paste lists to import; export a copy for backups.</p>'+area('Words','entries',personal.join('\n'))
 function save(v){personal=[...new Set(v.entries.split(/\r?\n/).map(normWord).filter(x=>/^[\p{L}\p{M}]+(?:['-][\p{L}\p{M}]+)*$/u.test(x)))].sort();write('dictionary',personal)}
 modal('Personal dictionary',body,{Save:v=>{save(v);notice('Personal dictionary saved')},Export:v=>{save(v);download(personal.join('\n'),'WordPrefect-dictionary.txt','text/plain');actions['Personal dictionary']()}},'Cancel')
}
actions['Typing options']=()=>modal('Typing options',pick('English spelling preference','language',['Canadian','American','British'],typing.language)+check(' Enforce regional spelling','strictRegion',proofPrefs.strictRegion)+check(' Ignore uppercase acronyms','ignoreAcronyms',proofPrefs.ignoreAcronyms)+check(' Ignore capitalized names (also skips initial-capital typos)','ignoreCaps',proofPrefs.ignoreCaps)+check(' QuickCorrect unknown words on word boundaries','correct',typing.correct)+check(' Expand QuickWords','expand',typing.expand)+check(' Markdown shortcuts as you type','md',typing.md),{Apply:v=>{for(let k of ['language','correct','expand','md'])typing[k]=v[k];for(let k of ['strictRegion','ignoreAcronyms','ignoreCaps'])proofPrefs[k]=v[k];write('typing',typing);write('proofPrefs',proofPrefs)},QuickCorrect:()=>dictionary(false),QuickWords:()=>dictionary(true),'Personal dictionary':actions['Personal dictionary']})
function proofKey(m){return [m.category||'',m.msg,normWord(m.w)].join('|')}
let reviewReturn=null
startReview=function(type,items,back=null){reviewType=type;ignore.clear();queue=items;reviewReturn=back;review()}
review=function(){
 while(queue.length){
  let m=queue[0],{t,range}=scan(),r=range(m.i,m.w.length),key=proofKey(m)
  if(!r||t.slice(m.i,m.i+m.w.length)!==m.w||ignore.has(key)){queue.shift();continue}
  selectRange(r)
  let spelling=reviewType==='Spelling',s=(spelling?suggestions(m.w):m.options||[]).map(x=>matchingCase(m.w,x)),initial=s[0]??m.x??m.w
  if(!spelling&&m.x!==undefined&&m.x!==m.w&&!s.includes(m.x))s.unshift(m.x)
  function next(){queue.shift();review()}
  function apply(v,all){
   if(v.fix===m.w)return next()
   let hits=queue.filter(h=>h===m||all&&h.w===m.w&&h.msg===m.msg),positions=[...new Set(hits.map(h=>h.i))].filter(i=>t.slice(i,i+m.w.length)===m.w).sort((a,b)=>a-b)
   positions=positions.filter((p,i)=>!i||p>=positions[i-1]+m.w.length)
   replaceRanges(positions.map(i=>range(i,m.w.length)),v.fix)
   queue=queue.filter(h=>!positions.some(i=>h.i<i+m.w.length&&h.i+h.w.length>i))
   for(let h of queue)h.i+=positions.filter(i=>i<h.i).length*(v.fix.length-m.w.length)
   review()
  }
  let buttons={Replace:v=>apply(v,false),'Replace all':v=>apply(v,true),Ignore:next,'Ignore all':()=>{ignore.add(key);next()},...(spelling?{'Add word':()=>{let w=normWord(m.w);if(!personal.includes(w))personal.push(w);write('dictionary',personal);ignore.add(key);next()}}:{}),...(reviewReturn?{Back:reviewReturn}:{})}
  modal(reviewType+' · '+queue.length+' remaining','<p class="proof-note">'+esc(m.category||reviewType)+'</p><p>'+esc(m.msg)+'</p><div class="proof-context">…'+esc(t.slice(Math.max(0,m.i-55),m.i))+'<mark>'+esc(m.w)+'</mark>'+esc(t.slice(m.i+m.w.length,m.i+m.w.length+55))+'…</div>'+field('Replace with','fix',initial)+(!s.length&&initial===m.w?'<p class="proof-note">No automatic replacement. Edit the wording yourself or ignore.</p>':'')+'<div class="sense-words">'+s.map(x=>'<button type="button" data-fix="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>',buttons,'Stop')
  dlg.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>dlg.querySelector('[name=fix]').value=b.dataset.fix)
  return
 }
 modal(reviewType+' complete','<p>No more flagged items in this review.</p>',reviewReturn?{Back:reviewReturn}:{},'Close')
}
function reviewScope(spell,back){
 let snapshot=scan(),bounds=selectedBounds(snapshot),title=spell?'Spelling':'GrammarClassic',items=local(snapshot.t,spell)
 if(bounds){
  modal(title,pick('Check','scope',['Selection only','Entire document'],'Selection only'),{Check:v=>startReview(title,v.scope==='Selection only'?items.filter(m=>m.i>=bounds[0]&&m.i+m.w.length<=bounds[1]):items,back)})
 }else startReview(title,items,back)
}
actions.Spelling=()=>reviewScope(true)
actions.GrammarClassic=()=>{
 let snapshot=scan(),bounds=selectedBounds(snapshot)
 modal('GrammarClassic',pick('Writing style','mode',['General','Elementary','Junior high','High school','Business','Academic','Casual'],mode)+check(' Grammar and usage','grammar',proofPrefs.grammar)+check(' Punctuation and capitalization','punctuation',proofPrefs.punctuation)+check(' Clarity and style','style',proofPrefs.style)+(bounds?pick('Check','scope',['Selection only','Entire document'],'Selection only'):'')+'<p class="proof-note">Offline suggestions are advisory. Writing style affects sentence-length and formality guidance.</p>',{Check:v=>{
  mode=v.mode;write('grammarStyle',mode)
  for(let k of ['grammar','punctuation','style'])proofPrefs[k]=v[k];write('proofPrefs',proofPrefs)
  let items=local(snapshot.t,false)
  if(bounds&&v.scope==='Selection only')items=items.filter(m=>m.i>=bounds[0]&&m.i+m.w.length<=bounds[1])
  startReview('GrammarClassic',items,actions.GrammarClassic)
 },'Writing report':()=>actions['Writing report']()})
}
function proofMetrics(t){
 let ws=words(t),n=ws.length,ss=t.match(/[^.!?\n]+[.!?]*/g)?.filter(s=>words(s).length)||[],sentences=ss.length,syllables=ws.reduce((a,w)=>a+Math.max(1,(w.toLowerCase().replace(/(?:[^l]e|ed)$/,'').match(/[aeiouy]+/g)||[]).length),0)
 return {n,ss,sentences,grade:n?Math.max(0,.39*n/(sentences||1)+11.8*syllables/n-15.59):null,ease:n?206.835-1.015*n/(sentences||1)-84.6*syllables/n:null}
}
actions.Statistics=(back=null)=>{
 let t=scan().t.trim(),m=proofMetrics(t)
 modal('Readability & statistics','<dl class="proof-stats"><dt>Words</dt><dd>'+m.n+'</dd><dt>Characters</dt><dd>'+t.length+'</dd><dt>Sentences</dt><dd>'+m.sentences+'</dd><dt>Paragraphs</dt><dd>'+t.split(/\n+/).filter(Boolean).length+'</dd><dt>Flesch reading ease (estimate)</dt><dd>'+(m.ease===null?'—':m.ease.toFixed(1))+'</dd><dt>Grade level (estimate)</dt><dd>'+(m.grade===null?'—':m.grade.toFixed(1))+'</dd></dl><p class="proof-note">Readability is an estimate using sentence length and approximate syllable counts, not a measure of writing quality.</p>',typeof back==='function'?{Back:back}:{},'Close')
}
actions['Writing report']=()=>{
 let t=scan().t,m=proofMetrics(t),freq=new Map(),issues=local(t,false),spelling=local(t,true)
 for(let w of words(t).map(normWord))if(w.length>=5)freq.set(w,1+(freq.get(w)||0))
 let repeated=[...freq].sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>1).slice(0,8),longest=[...m.ss].sort((a,b)=>words(b).length-words(a).length)[0]||''
 let counts=['Grammar','Punctuation','Style'].map(c=>'<dt>'+c+'</dt><dd>'+issues.filter(x=>x.category===c).length+'</dd>').join('')
 modal('Writing report · '+mode,'<dl class="proof-stats"><dt>Words</dt><dd>'+m.n+'</dd><dt>Sentences</dt><dd>'+m.sentences+'</dd><dt>Words per sentence</dt><dd>'+(m.n/(m.sentences||1)).toFixed(1)+'</dd><dt>Possible spelling issues</dt><dd>'+spelling.length+'</dd>'+counts+'</dl><p>Repeated words (5+ letters): '+esc(repeated.map(([w,n])=>w+' × '+n).join(', ')||'None')+'</p><p>Longest sentence · '+words(longest).length+' words</p><blockquote>'+esc(longest.slice(0,500))+'</blockquote>',{Review:()=>startReview('GrammarClassic',issues,actions['Writing report']),Spelling:()=>startReview('Spelling',spelling,actions['Writing report']),Readability:()=>actions.Statistics(actions['Writing report']),Settings:actions.GrammarClassic},'Close')
}
