/* Exact bidirectional letter matching. Sentence patterns are grammar, never stored answers. */
const normalize = alphanumericOnly;
const reverse = s => s.split('').reverse().join('');
const isPalindrome = s => {const n=normalize(s);return n.length>0&&n===reverse(n)};
function makePatterns(){
  const patterns=[], seen=new Set();
  function add(parts,kind,quality=78,ending='.', group='statement',priorityBoost=0){
    const key=parts.join(' ')+'|'+ending;if(seen.has(key)||parts.length<2)return;
    seen.add(key);patterns.push({parts,kind,quality,ending,group,priorityBoost});
  }
  const objects=[['objBare'],['det','count'],['det','adj','count'],['detP','plural'],['adj','bare'],['name']];
  const subs=[{w:['name'],single:true},{w:['subjectS'],single:true},{w:['subject'],single:false},{w:['det','person'],single:true},{w:['det','animal'],single:true},{w:['mass'],single:true},{w:['plural'],single:false},{w:['detP','plural'],single:false},{w:['det','adj','person'],single:true},{w:['det','adj','animal'],single:true},{w:['adj','plural'],single:false}];
  // Commands, then vocatives. Commas are inserted by the formatter.
  for(const o of objects){
    add(['verbT',...o],'Command',88,'.','command');
    add(['verbT',...o,'adv'],'Command',84,'.','command');
    add(['adv','verbT',...o],'Command',81,'.','command');
    add(['verbT',...o,'prep','objBare'],'Command',72,'.','command');
    add(['verbT',...o,'prep','det','place'],'Command',85,'.','command');
    add(['name:', 'verbT',...o],'Direct address',86,'!','command');
    add(['verbT',...o,':name'],'Direct address',87,'!','command');
    add(['name:', 'verbT',...o,'adv'],'Direct address',84,'!','command');
    add(['verbT',...o,'adv',':name'],'Direct address',83,'!','command');
    add(['do','not','verbT',...o],'Command',85,'.','command');
    add(['never','verbT',...o],'Command',86,'.','command');
    add(['verbT',...o,'conj','verbT',...o],'Compound command',74,'.','command');
  }
  for(const tail of [[],['adv'],['prep','det','place'],['prep','objBare']]){
    add(['verbI',...tail],'Command',80,'.','command');
    add(['name:','verbI',...tail],'Direct address',84,'!','command');
    add(['verbI',...tail,':name'],'Direct address',84,'!','command');
  }
  for(const s of subs){
    const subj=s.w,v=s.single?'verbT3':'verbT',vi=s.single?'verbI3':'verbI',be=s.single?'beS':'beP';
    for(const o of objects){
      add([...subj,v,...o],'Statement',91);
      add([...subj,'pastT',...o],'Past tense',90);
      add([...subj,'modal','verbT',...o],'Modal statement',89);
      add([...subj,v,...o,'adv'],'Statement',87);
      add([...subj,'pastT',...o,'adv'],'Past tense',86);
      add([...subj,'modal','neg','verbT',...o],'Negative statement',88);
      add(['modal',...subj,'verbT',...o],'Question',91,'?','question');
      add([s.single?'does':'do',...subj,'verbT',...o],'Question',89,'?','question');
      add(['did',...subj,'verbT',...o],'Question',89,'?','question');
      if(o.length<3){
        add([...subj,v,...o,'prep','det','place'],'Statement',86);
        add([...subj,'pastT',...o,'prep','objBare'],'Past tense',78);
      }
    }
    for(const tail of [[],['adv'],['prep','det','place'],['prep','objBare']]){
      add([...subj,vi,...tail],'Statement',88);
      add([...subj,'pastI',...tail],'Past tense',89);
      add([...subj,'modal','verbI',...tail],'Modal statement',87);
      add(['modal',...subj,'verbI',...tail],'Question',90,'?','question');
      add(['did',...subj,'verbI',...tail],'Question',87,'?','question');
    }
    add([...subj,be,'adj'],'Description',91);
    add([...subj,be,'neg','adj'],'Description',90);
    add([...subj,be,'adv','adj'],'Description',86);
    add([...subj,be,'det','count'],'Description',84);
    add([be,...subj,'adj'],'Question',90,'?','question');
    add([...subj,be,'prep','det','place'],'Description',89);
    add([...subj,be,'prep','objBare'],'Description',78);
    add([...subj,'modal','be','adj'],'Description',90);
    add(['modal',...subj,'be','adj'],'Question',90,'?','question');
  }
  for(const o of objects){
    add(['reaction:', 'verbT',...o],'Exclamation',76,'!','command');
    add(['name:','modal','subject','verbT',...o],'Question',88,'?','question');
    add(['name:','modal','subjectS','verbT',...o],'Question',88,'?','question');
    add(['modal','subject','verbT',...o,':name'],'Question',88,'?','question');
    add(['verbT',...o,':name','conj','verbI'],'Compound command',71,'!','command');
  }
  // A reporting clause followed by a quoted, grammatical command.
  for(const o of objects){
    add(['name','narrative:','"verbT',...o.slice(0,-1),o.at(-1)+'"'],'Reported speech',86);
    add(['"verbT',...o.slice(0,-1),o.at(-1)+'":','name','narrative'],'Reported speech',84);
  }
  // Expand direct-object and subject patterns to support natural coordination or additional clauses.
  for(const s of subs.slice(0,4)){
    const v=s.single?'verbT3':'verbT', vi=s.single?'verbI3':'verbI';
    for(const o of objects.slice(0,3)){
      add([...s.w,v,...o,'conj',v,...o],'Compound statement',77);
      add([...s.w,'pastT',...o,'conj','pastT',...o],'Compound statement',76);
      add([...s.w,vi,'conj',vi],'Compound statement',82);
    }
  }
  // Expanded syntax: interrogatives, polite requests, coordinated clauses and locative phrases.
  for(const o of objects){
    for(const subj of [['subject'],['subjectS'],['name'],['det','person'],['det','animal'],['plural']]){
      const sg=['subjectS','name','person','animal'].includes(subj.at(-1));
      for(const aux of ['did','modal',sg?'does':'do']){
        add(['name:',aux,...subj,'verbT',...o],'Direct question',89,'?','question');
        add([aux,...subj,'verbT',...o,':name'],'Direct question',89,'?','question');
        add([aux,...subj,'verbT',...o,'adv'],'Question',86,'?','question');
        add([aux,...subj,'verbT',...o,'prep','det','place'],'Question',87,'?','question');
      }
      add([...subj,'modal','verbT',...o,'prep','det','place'],'Modal statement',88);
      add([...subj,'pastT',...o,'prep','det','place'],'Past tense',88);
      add([...subj,'pastT',...o,'conj','pastI'],'Compound statement',83);
      add([...subj,sg?'verbT3':'verbT',...o,'conj',sg?'verbI3':'verbI'],'Compound statement',84);
      add([...subj,sg?'verbI3':'verbI','prep','det','place'],'Statement',89);
      add([...subj,'modal','verbI','prep','det','place'],'Statement',89);
      add([...subj,'modal','verbT',...o,'adv'],'Modal statement',86);
    }
    add(['please','verbT',...o],'Polite request',90,'.','command');
    add(['verbT',...o,'please'],'Polite request',88,'.','command');
    add(['name:','please','verbT',...o],'Polite request',88,'.','command');
    add(['verbT',...o,'conj','verbI'],'Compound command',83,'.','command');
    add(['verbI','conj','verbT',...o],'Compound command',83,'.','command');
    add(['verbT',...o,'prep','det','adj','place'],'Command',84,'.','command');
    add(['name:','verbT',...o,'prep','det','place'],'Direct address',86,'!','command');
    add(['verbT',...o,'prep','det','place',':name'],'Direct address',86,'!','command');
    for(const prep of ['in','on','at','with']){
      add(['verbT',...o,prep,'det','count'],'Command',83,'.','command');
    }
  }
  for(const subj of [['subject'],['subjectS'],['name'],['det','person'],['det','animal'],['plural']]){
    const sg=['subjectS','name','person','animal'].includes(subj.at(-1));
    add(['question','modal',...subj,'verbI'],'Question',89,'?','question');
    add(['name:','modal',...subj,'verbI','adv'],'Direct question',89,'?','question');
    add(['modal',...subj,'verbI','adv',':name'],'Direct question',89,'?','question');
    add(['did',...subj,'verbI','prep','det','place'],'Question',88,'?','question');
    add(['name:','did',...subj,'verbI','prep','det','place'],'Direct question',89,'?','question');
    add([...subj,sg?'beS':'beP','adj','conj','adj'],'Description',88);
  }
  for(const tail of [['prep','detP','plural'],['prep','adj','bare'],['prep','possessive','count'],['prep','name']]){
    add(['verbI',...tail],'Command',89,'.','command');
    add(['name:','verbI',...tail],'Direct address',87,'!','command');
    add(['verbI',...tail,':name'],'Direct address',87,'!','command');
    for(const subj of [['subject'],['subjectS'],['name']]){
      const sg=subj[0]!=='subject';
      add([...subj,sg?'verbI3':'verbI',...tail],'Statement',90);
      add([...subj,'pastI',...tail],'Past tense',89);
      add(['modal',...subj,'verbI',...tail],'Question',89,'?','question');
    }
  }
  for(const o of objects){
    add(['beS','it',...o,'conj',...o,'subject','pastT'],'Alternative question',87,'?','question');
    add(['beS','it',...o,'subject','pastT'],'Question',88,'?','question');
    add(['subject','pastT',...o,'conj','subject','pastT',...o],'Compound statement',83);
  }
  // Additional progressive forms from the inflected dictionary.
  for(const s of subs.slice(0,8)){
    const subj=s.w,be=s.single?'beS':'beP';
    for(const o of objects.slice(0,4)){
      add([...subj,be,'verbTing',...o],'Progressive statement',90);
      add([be,...subj,'verbTing',...o],'Progressive question',90,'?','question');
    }
    add([...subj,be,'verbIing'],'Progressive statement',89);
    add([...subj,be,'verbIing','adv'],'Progressive statement',86);
    add([be,...subj,'verbIing'],'Progressive question',89,'?','question');
  }
  // Named places and real-world entities have dedicated slots, rather than
  // being incorrectly treated as plural common nouns or human names.
  for(const subj of [['name'],['subject'],['subjectS'],['det','person'],['det','animal'],['detP','plural']]){
    const sg=['name','subjectS','person','animal'].includes(subj.at(-1));
    const b=sg?'beS':'beP';
    for(const target of ['properObject','vehicleProper']){
      add([...subj,sg?'properVerb3':'properVerb',target],'Named-entity statement',93);
      add([...subj,'properPast',target],'Named-entity past tense',92);
      add([...subj,'modal','properVerb',target],'Named-entity statement',92);
      add(['modal',...subj,'properVerb',target],'Named-entity question',92,'?','question');
      add(['did',...subj,'properVerb',target],'Named-entity question',91,'?','question');
      add([sg?'does':'do',...subj,'properVerb',target],'Named-entity question',91,'?','question');
      add([...subj,sg?'properVerb3':'properVerb','det',target],'Named product statement',89);
      add([...subj,'properPast','det',target],'Named product past tense',89);
      add(['modal',...subj,'properVerb','det',target],'Named product question',89,'?','question');
      add([...subj,'properPast',target,'adv'],'Named-entity statement',87);
    }
    add([...subj,b,'placePrep','placeProper'],'Location statement',91);
    add([...subj,sg?'travelVerb3':'travelVerb','placePrep','placeProper'],'Location statement',92);
    add([...subj,'travelPast','placePrep','placeProper'],'Location past tense',92);
    add([...subj,'modal','travelVerb','placePrep','placeProper'],'Location statement',91);
    add(['modal',...subj,'travelVerb','placePrep','placeProper'],'Location question',91,'?','question');
    add(['did',...subj,'travelVerb','placePrep','placeProper'],'Location question',90,'?','question');
    add([b,...subj,'placePrep','placeProper'],'Location question',91,'?','question');
  }
  for(const target of ['properObject','vehicleProper','brandProper','restaurantProper','geoProper']){
    add(['properVerb',target],'Named-entity command',91,'.','command');
    add(['properVerb','det',target],'Named product command',89,'.','command');
    add(['properVerb',target,':name'],'Named-entity direct address',91,'!','command');
    add(['name:','properVerb',target],'Named-entity direct address',91,'!','command');
    add(['properVerb',target,'adv'],'Named-entity command',88,'.','command');
    add(['please','properVerb',target],'Named-entity command',90,'.','command');
    add(['name:','modal','subject','properVerb',target],'Named-entity question',91,'?','question');
    add(['name:','did','subject','properVerb',target],'Named-entity question',90,'?','question');
  }
  for(const o of [['objBare'],['det','count'],['det','adj','count'],['detP','plural'],['name'],['properObject']]){
    add(['commerce','companyVerb3',...o],'Company statement',93);
    add(['commerce','companyPast',...o],'Company past tense',92);
    add(['commerce','modal','properVerb',...o],'Company statement',91);
    add(['did','commerce','properVerb',...o],'Company question',91,'?','question');
    add(['modal','commerce','properVerb',...o],'Company question',91,'?','question');
  }
  add(['commerce','beS','adj'],'Company description',91);
  add(['commerce','beS','mass'],'Brand or company description',92);
  add(['commerce','beS','det','count'],'Brand or company description',89);
  add(['brandProper','beS','mass'],'Brand description',92);
  add(['brandProper','beS','adj'],'Brand description',91);
  add(['vehicleProper','beS','adj'],'Vehicle description',91);
  add(['commerce','beS','placePrep','placeProper'],'Company location',91);
  add(['geoProper','beS','adj'],'Place description',91);
  add(['geoProper','beS','placePrep','placeProper'],'Place description',90);
  add(['travelVerb','placePrep','placeProper'],'Location command',91,'.','command');
  add(['name:','travelVerb','placePrep','placeProper'],'Location direct address',91,'!','command');
  add(['travelVerb','placePrep','placeProper',':name'],'Location direct address',91,'!','command');
  add(['never','travelVerb','placePrep','placeProper'],'Location command',89,'.','command');
  for(const subj of [['subject'],['subjectS'],['name'],['det','person']]){
    const sg=['subjectS','name','person'].includes(subj.at(-1));
    for(const target of ['properObject','vehicleProper']){
      add([...subj,'properPast',target,'placePrep','det','place'],'Named-entity location',89);
      add([...subj,sg?'properVerb3':'properVerb',target,'placePrep','det','place'],'Named-entity location',89);
      add([...subj,'modal','properVerb',target,'adv'],'Named-entity statement',90);
      add([...subj,'properPast',target,'conj','pastI'],'Compound named-entity statement',89);
      add([...subj,sg?'properVerb3':'properVerb',target,'conj',sg?'verbI3':'verbI'],'Compound named-entity statement',89);
      add(['modal',...subj,'properVerb',target,'adv'],'Named-entity question',89,'?','question');
      add(['did',...subj,'properVerb',target,'adv'],'Named-entity question',89,'?','question');
    }
  }
  for(const target of ['properObject','brandProper','vehicleProper','restaurantProper','geoProper']){
    add(['properVerb',target,'placePrep','det','place'],'Named-entity command',88,'.','command');
    add(['properVerb',target,'conj','verbI'],'Named-entity command',89,'.','command');
    add(['verbI','conj','properVerb',target],'Named-entity command',89,'.','command');
    add(['properVerb',target,'placePrep','placeProper'],'Named-entity command',89,'.','command');
  }
  // Broader dictionary paths place proper nouns in the interior of a
  // sentence. This permits reversed fragments to cross word boundaries
  // (important for restaurant and vehicle names).
  for(const subj of [['subject'],['subjectS'],['name'],['det','person'],['det','animal'],['detP','plural']]){
    const sg=['subjectS','name','person','animal'].includes(subj.at(-1));
    for(const o of [['properObject'],['det','vehicleProper'],['det','brandModifier','count']]){
      add([...subj,sg?'verbT3':'verbT',...o],'Proper-noun statement',89);
      add([...subj,'pastT',...o],'Proper-noun past tense',89);
      add([...subj,'modal','verbT',...o],'Proper-noun statement',88);
      add(['modal',...subj,'verbT',...o],'Proper-noun question',89,'?','question');
      add(['did',...subj,'verbT',...o],'Proper-noun question',89,'?','question');
      add([...subj,sg?'verbT3':'verbT',...o,'adv'],'Proper-noun statement',85);
    }
    add([...subj,'pastI','placePrep','placeProper'],'Location past tense',90);
    add([...subj,sg?'verbI3':'verbI','placePrep','placeProper'],'Location statement',90);
    add([...subj,'modal','verbI','placePrep','placeProper'],'Location statement',88);
  }
  for(const o of [['properObject'],['det','vehicleProper'],['det','brandModifier','count'],['brandModifier','plural']]){
    add(['verbT',...o],'Proper-noun command',88,'.','command');
    add(['verbT',...o,'adv'],'Proper-noun command',85,'.','command');
    add(['name:','verbT',...o],'Proper-noun direct address',87,'!','command');
    add(['verbT',...o,':name'],'Proper-noun direct address',87,'!','command');
    add(['beS','it',...o,'subject','pastT'],'Proper-noun question',89,'?','question');
  }
  for(const h of [['det','brandModifier','count'],['brandModifier','plural']]){
    const sg=h[0]==='det';
    add([...h,sg?'beS':'beP','adj'],'Named-product description',89);
    add([...h,sg?'verbI3':'verbI'],'Named-product statement',88);
    add([...h,'pastI'],'Named-product past tense',88);
    add([...h,'modal','verbI'],'Named-product statement',89);
    add([...h,sg?'verbI3':'verbI','adv'],'Named-product statement',86);
    add([...h,'pastI','adv'],'Named-product past tense',86);
  }
  add(['verbI','placePrep','placeProper'],'Location command',88,'.','command');
  // Productive contractions, noun adjuncts and independently punctuated clauses.
  // These are grammatical slot sequences, never saved palindrome strings.
  const shortObjects=[['objBare'],['article','count'],['det','adj','count'],['detP','plural'],['name']];
  const compounds=[['article','nounMod','compoundHead'],['detP','nounMod','compoundPluralHead']];
  for(const obj of [...shortObjects,...compounds]){
    add(['goLead','verbT',...obj],'Command',92,'.','command');
    for(const neg of ['negCommand','inclusiveCommand'])add([neg,'verbT',...obj],'Command',90,'.','command');
    add(['contractModal','verbT',...obj],'Contracted statement',92);
    add(['contractHave','participleT',...obj],'Contracted statement',91);
    add(['contractBe','verbTing',...obj],'Contracted statement',92);
    for(const subj of [['subject'],['subjectS'],['name'],['det','person'],['det','animal']]){
      const sg=subj.at(-1)!=='subject';
      add([...subj,sg?'negDoS':'negDoP','verbT',...obj],'Contracted statement',91);
      add([...subj,'negModal','verbT',...obj],'Contracted statement',91);
      add([...subj,sg?'negHaveS':'negHaveP','participleT',...obj],'Contracted statement',90);
    }
    if(compounds.includes(obj)){
      add(['verbT',...obj],'Compound noun command',91,'.','command');
      const beContract=obj[0]==='article'?'contractBeS':'contractBeP';
      add([beContract,...obj],'Compound noun description',94);
      add([beContract,'neg',...obj],'Compound noun description',92);
      for(const subj of [['subjectS'],['name'],['det','person']]){
        if(obj[0]==='article')add([...subj,'beS',...obj],'Compound noun description',93);
        add([...subj,'verbT3',...obj],'Compound noun statement',92);
      }
      add(['subject','verbT',...obj],'Compound noun statement',91);
      add(['did','subject','verbT',...obj],'Compound noun question',91,'?','question');
      add(['did','name','verbT',...obj],'Compound noun question',91,'?','question');
    }
  }
  for(const tail of [[],['adv'],['prep','objBare'],['prep','det','place']]){
    add(['goLead','verbI',...tail],'Command',90,'.','command');
    add(['negCommand','verbI',...tail],'Command',90,'.','command');
    add(['inclusiveCommand','verbI',...tail],'Command',90,'.','command');
    add(['contractModal','verbI',...tail],'Contracted statement',91);
    add(['contractHave','participleI',...tail],'Contracted statement',91);
    add(['contractBe','verbIing',...tail],'Contracted statement',92);
    for(const subj of [['subject'],['subjectS'],['name']]){
      const sg=subj[0]!=='subject';
      add([...subj,sg?'negDoS':'negDoP','verbI',...tail],'Contracted statement',91);
      add([...subj,'negModal','verbI',...tail],'Contracted statement',91);
      add([...subj,sg?'negHaveS':'negHaveP','participleI',...tail],'Contracted statement',91);
    }
  }
  for(const pred of [['adj'],['neg','adj'],['article','count'],['prep','det','place'],['adv','adj']]){
    add([pred[0]==='article'?'contractBeS':'contractBe',...pred],'Contracted description',94);
    for(const subj of [['subjectI'],['subjectOtherP'],['subjectS'],['name'],['det','person'],['det','animal'],['plural']]){
      const sg=!['subjectOtherP','plural'].includes(subj[0]);
      if(pred[0]==='article'&&!sg)continue;
      add([...subj,subj[0]==='subjectI'?'negBeI':sg?'negBeS':'negBeP',...pred],'Contracted description',92);
    }
  }
  // Compose short complete clauses. The first phrase ends in a semicolon
  // (or a period for questions), never an ungrammatical comma splice.
  const joinClauses=(a,b,mark=';',boost=0,quality=94)=>{
    const first=[...a];first[first.length-1]+=mark;
    add([...first,...b],'Multiple clauses',quality,'.','multi',boost);
  };
  const imperatives=[['verbT','article','count'],['verbT','objBare'],['goLead','verbT','article','count'],['goLead','verbI'],['negCommand','verbI'],['verbI']];
  const descriptions=[['contractBe','adj'],['contractBeS','article','count'],['contractBeS','article','nounMod','compoundHead'],['subjectS','beS','adj'],['name','beS','adj'],['subject','verbI'],['contractModal','verbI'],['contractBe','verbIing']];
  // Narrow, useful food/compound-noun domains are prioritized, while broad
  // grammar variants below retain use of the full dictionary.
  for(const verb of [['goLead','verbT'],['verbT']]){
    joinClauses([...verb,'article','food'],['contractBeS','article','foodMod','compoundHead'],';',48,99);
    joinClauses([...verb,'article','food'],['contractBeS','article','nounMod','compoundHead'],';',23,97);
    joinClauses([...verb,'article','count'],['contractBeS','article','foodMod','compoundHead'],';',22,97);
  }
  for(const a of imperatives)for(const b of descriptions){
    joinClauses(a,b,';',5,96);
    joinClauses(b,a,'.',3,95);
  }
  for(const a of descriptions)for(const b of descriptions){
    joinClauses(a,b,'.',2,96);
  }
  for(const a of [['does','subjectS','verbI'],['did','name','verbI'],['modal','subject','verbI'],['beS','it','adj']]){
    for(const b of descriptions.slice(0,5))joinClauses(a,b,'?',4,96);
  }
  return patterns;
}
const PATTERNS=makePatterns();
const slotKey=s=>s.replace(/[:";.?!]/g,'');
const cache=new Map();
function hasSlotWord(slot,w,opts={}){
 const proper=properForSlot(slot,opts);
 if(proper)return proper.map.has(w);
 const sets=EXPANDED_SETS;
 return sets[slot]?sets[slot].has(w):slot===w;
}
function keywordKey(input,opts={}){
 const k=entryKey(input);
 if(!k)return '';
 if(EXPANDED_SETS.known.has(k)||properMembership(k,opts).length)return k;
 const aliases=PROPER_ALIASES.get(alphanumericOnly(k))||[];
 return aliases.find(x=>properMembership(x,opts).length)||k;
}
function indexFor(slot,backwards,opts={},custom=''){
  const proper=properForSlot(slot,opts);
  const makeItem=w=>{const letters=normalize(w);return {w,s:backwards?reverse(letters):letters,nw:proper?countEntryWords(w):1}};
  if(custom){
    const all=hasSlotWord(slot,custom,opts)?[makeItem(custom)]:[];
    return {all,match(p){return !p||all[0]&&(p.startsWith(all[0].s)||all[0].s.startsWith(p))?all:[]}};
  }
  const signature=proper?activeProperCategories(opts).join(','):'';
  const key=slot+'|'+backwards+'|'+signature;
  if(cache.has(key))return cache.get(key);
  const terms=proper?proper.terms.filter(w=>slot!=='name'||CORE_SETS.name.has(w)):CORE_LEX[slot] || LEX[slot] || [slot];
  const all=terms.map(makeItem).filter(x=>x.s.length);
  all.sort((a,b)=>a.s<b.s?-1:a.s>b.s?1:0);
  const exact=new Map();
  for(const x of all){const a=exact.get(x.s);if(a)a.push(x);else exact.set(x.s,[x])}
  function lowerBound(p){let l=0,r=all.length;while(l<r){const m=(l+r)>>>1;if(all[m].s<p)l=m+1;else r=m;}return l}
  const hot=new Map(), centerCache=new Map();
  let centralPalindromes=null;
  const idx={all,min:all.reduce((n,x)=>Math.min(n,x.s.length),Infinity),max:all.reduce((n,x)=>Math.max(n,x.s.length),0),wmin:all.reduce((n,x)=>Math.min(n,x.nw),Infinity),wmax:all.reduce((n,x)=>Math.max(n,x.nw),0),match(p){
    if(!p)return all;
    if(hot.has(p))return hot.get(p);
    const lo=lowerBound(p),hi=lowerBound(p+'{'),shorter=[];
    for(let i=1;i<p.length;i++){const m=exact.get(p.slice(0,i));if(m)shorter.push(...m)}
    const x=all.slice(lo,hi);
    if(shorter.length)x.push(...shorter);
    if(hot.size<2500&&x.length<=150)hot.set(p,x);
    return x;
  }};
  idx.centerMatch=p=>{
    if(!p){if(!centralPalindromes)centralPalindromes=all.filter(x=>x.s===reverse(x.s));return centralPalindromes}
    if(centerCache.has(p))return centerCache.get(p);
    const matched=idx.match(p).filter(x=>{
      const remain=p.length>x.s.length?p.slice(x.s.length):x.s.slice(p.length);
      return remain===reverse(remain);
    });
    if(centerCache.size<3500&&matched.length<=40)centerCache.set(p,matched);
    return matched;
  };
  cache.set(key,idx);return idx;
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const vowelSound=w=>/^(honest|honor|hour|heir|[aeiou])/.test(w)&&!/^(one|use|uni|euro|ewe|ufo)/.test(w);
const nameSet=new Set(LEX.name);
function format(parts,ws,ending,opts){
  let result=ws.map((w,i)=>{
    let s=parts[i];
    const proper=properForSlot(slotKey(s),opts);
    if(proper)w=proper.map.get(w)||w;
    else if(w==='i'||w.startsWith("i'"))w='I'+w.slice(1);
    if(i>0&&/[.!?]$/.test(parts[i-1])&&!proper)w=w[0].toUpperCase()+w.slice(1);
    if(s.startsWith(':')&&i>0)w=', '+w;
    if(s.startsWith('"'))w='“'+w;
    if(s.endsWith('":'))w+=',”';
    else if(s.endsWith('"'))w+='.”';
    else if(s.endsWith(':'))w+=',';
    else if(/[;.?!]$/.test(s))w+=s.at(-1);
    return w;
  }).join(' ').replace(/ ,/g,',');
  if(!PROPER_SLOT_CATS[slotKey(parts[0])]){
    if(result.startsWith('“')) result='“'+result[1].toUpperCase()+result.slice(2);
    else result=result[0].toUpperCase()+result.slice(1);
  }
  if(!/[.!?]”?$/.test(result))result+=ending;
  else if(ending==='?'&&!/\?$/.test(result)&&!/[.!?]”$/.test(result))result+='?';
  return result;
}
const semantic = {};
for(const k of ['name','person','personP','animal','animalP','thing','thingP','mass','food','foodP','place'])semantic[k]=new Set(LEX[k]);
const subjectSlots=new Set(['name','person','personP','animal','animalP','mass','plural','subject','subjectS','count','bare','objBare','object','place','thing','thingP','food','foodP','compoundHead','compoundPluralHead','contractBe','contractBeS','contractBeP','contractModal','contractHave','subjectI','subjectOtherP',...Object.keys(PROPER_SLOT_CATS).filter(k=>k!=='brandModifier')]);
function nounType(w,slot){
  if(slot==='commerce')return 'human';
  if(['contractBe','contractBeS','contractBeP','contractModal','contractHave'].includes(slot))return /^(it|that)'/.test(w)?'unknown':'human';
  if(slot==='placeProper'||slot==='geoProper'||slot==='restaurantProper')return 'place';
  if(['properObject','vehicleProper','brandProper','companyProper'].includes(slot))return 'unknown';
  if(slot==='name'||['i','you','we','they','he','she','me','us','them','him','her'].includes(w))return 'human';
  if(slot==='subjectS'||slot==='object')return w==='it'?'unknown':'human';
  if(semantic.person.has(w)||semantic.personP.has(w))return 'human';
  if(semantic.animal.has(w)||semantic.animalP.has(w))return 'animal';
  if(semantic.food.has(w)||semantic.foodP.has(w)||/^(bread|butter|candy|coffee|corn|cream|fish|flour|food|fruit|jam|juice|meat|milk|pasta|pepper|rice|salt|soup|sugar|tea|toast|water|wine|wheat)$/.test(w))return 'food';
  if(semantic.place.has(w))return 'place';
  if(semantic.mass.has(w))return 'mass';
  return 'thing';
}
const irregular={saw:'see',sawed:'saw',ate:'eat',ran:'run',led:'lead',made:'make',met:'meet',won:'win',went:'go',came:'come',wrote:'write',read:'read',fed:'feed',sold:'sell',bought:'buy',told:'tell',said:'say',took:'take',gave:'give',got:'get',caught:'catch',heard:'hear',held:'hold',bit:'bite',bent:'bend',broke:'break',built:'build',blew:'blow',flew:'fly',drew:'draw',drank:'drink',sang:'sing',sank:'sink',slept:'sleep',sat:'sit',stood:'stand',swam:'swim',threw:'throw',grew:'grow',knew:'know',left:'leave',felt:'feel',rode:'ride',rose:'rise',fell:'fall',found:'find',hung:'hang',hid:'hide',woke:'wake',wore:'wear',sought:'seek',sent:'send',lent:'lend',spent:'spend',stole:'steal',stood:'stand',swept:'sweep',wept:'weep',kept:'keep',lost:'lose',spun:'spin',struck:'strike',shook:'shake',tore:'tear',taught:'teach',chose:'choose',bore:'bear',lay:'lie',lit:'light',knelt:'kneel',crept:'creep',fled:'flee',dealt:'deal',dug:'dig',died:'die',shone:'shine',froze:'freeze'};
const baseOf=new Map();
for(const v of [...LEX.verbT,...LEX.verbI]){
  baseOf.set(v,v);baseOf.set(third(v),v);baseOf.set(v.endsWith('e')?v+'d':v.endsWith('y')?v.slice(0,-1)+'ied':v+'ed',v);
  if(/[^aeiou][aeiou][^aeiouwxy]$/.test(v))baseOf.set(v+v.at(-1)+'ed',v);
}
for(const [form,base] of Object.entries(EXPANDED_VERB_BASES))baseOf.set(form,base);
for(const [form,base] of Object.entries(irregular))baseOf.set(form,base);
for(const [base,form] of Object.entries(participleIrregular))baseOf.set(form,base);
const setOf=s=>new Set(s.split(' '));
const humanVerbs=setOf('add admire adopt arm ask bake ban book buy call carve check choose claim clip comb cook copy count date deem deny edit envy file film fix fool fry give greet guide hate help hire invite iron join judge know lace lead lend like list load love mail make mark mask mash match meet mend miss name need net note oil order own pack paint park pay peel pet pick pin place plant pluck polish pour praise press read rent roast rob save scare seek sell send serve sew share shave shield ship show sign sort spare study swap teach test thank trace treat trust tune use vet view vote wax weigh wish work wrap write agree boast brag care chat cheer dream fail knit listen nod obey plot pray relax sail talk toil try wait waltz wonder work');
const inanimateOK=setOf('age arise bend blink block boil burn carry catch choke clear close cool crack cut darken drag drift droop drop dry end escape elapse fade fail fall fill fire fit float flop flow fold freeze glow grow hang heat hide hit hold hurt land leak lie light live lock melt move occur open pass peel pop pose press pull push rain ring rise roll rot run sag shake shine shiver sink slip slow snap snow soak soar spin split spread stain stand start stay stop sting stick stink swell swing tick tilt tip turn twist warm wash warp wear whip whistle wipe');
const livingOK=setOf('admire aid amuse annoy ask bite chase chew eat feed feel fight follow greet hear help hide hit hold hug hunt hurt kiss lead lick like love meet need pet scare see seek smell taste tease touch trust watch');
const animateObject=setOf('adopt amuse annoy ask greet hire invite judge kiss nag praise scare teach tease thank trust accuse advise alert amaze anger blame bribe coax comfort commend compel confuse convince frighten instruct intimidate persuade reassure remind rescue summon terrify');
const edibleObject=setOf('bake boil broil chew cook eat fry grill mash peel roast sip taste');
const movableObject=setOf('carry grab haul mail pack ship toss transport wrap stack');
function semanticPenalty(p,ws){
  let penalty=0, previousVerb=-1,clauseStart=0;
  const slots=p.parts.map(slotKey);
  for(let i=0;i<ws.length;i++){
    if(i&&/[;.?!]$/.test(p.parts[i-1])){clauseStart=i;previousVerb=i-1;}
    const sk=slots[i];if(!/^(verb[TI](3|ing)?|past[TI]|participle[TI]|properVerb3?|properPast|companyVerb3|companyPast)$/.test(sk))continue;
    const verb=baseOf.get(ws[i])||ws[i];
    let sub=-1;
    const implicitCommand=p.group==='command'||['verbT','verbI','goLead','negCommand','inclusiveCommand'].includes(slots[clauseStart]);
    if(!implicitCommand&&p.kind!=='Reported speech'){
      for(let j=i-1;j>previousVerb&&j>=clauseStart;j--)if(subjectSlots.has(slots[j])){sub=j;break}
    }
    if(sub>=0){
      const st=nounType(ws[sub],slots[sub]);
      if(st==='animal'&&(humanVerbs.has(verb)||['oppose','refer','level','nag','repair','repay','reward','erase','decorate','detain','deter','dip','appoint','organize'].includes(verb)))penalty+=16;
      if(['thing','place','food','mass'].includes(st)&&!inanimateOK.has(verb))penalty+=23;
      if(['thing','place','food','mass'].includes(st)&&['end','start','live','run'].includes(verb))penalty+=8;
      if(st==='food'&&verb==='live')penalty+=10;
      if(ws[sub]==='it'&&humanVerbs.has(verb))penalty+=4;
    }
    if(/T/.test(sk)||/^(proper|company)/.test(sk)){
      let o=-1;
      for(let j=i+1;j<ws.length;j++){
        if(/[;.?!]$/.test(p.parts[j-1])||['prep','conj','adv'].includes(slots[j])||/^(verb|past)/.test(slots[j])||p.parts[j].startsWith(':'))break;
        if(subjectSlots.has(slots[j])){o=j;break}
      }
      if(o>=0){
        const ot=nounType(ws[o],slots[o]), animate=['human','animal','unknown'].includes(ot);
        if(animateObject.has(verb)&&!animate)penalty+=19;
        if(edibleObject.has(verb)&&ot!=='food'&&ot!=='unknown')penalty+=animate?24:16;
        if(movableObject.has(verb)&&['human','animal','place'].includes(ot))penalty+=17;
        if(verb==='rent'&&['human','animal','food'].includes(ot))penalty+=18;
        if(verb==='win'&&ot==='place')penalty+=5;
        if(verb==='pin'&&ot==='place')penalty+=18;
        if(['erase','polish','level','refer','dip'].includes(verb)&&ot==='food')penalty+=10;
        if(verb==='ban'&&ot==='food')penalty+=4;
        if(['start','end','stop','net','stack','pack','pop','tune','order','oil','pin','erase','level','refer','polish'].includes(verb)&&['human','animal','unknown'].includes(ot))penalty+=12;
        if(sub>=0&&nounType(ws[sub],slots[sub])==='animal'&&['pop','oil','net','order','start','end','add','mark','ban','stack'].includes(verb))penalty+=12;
        if(['see','watch','hear','meet','greet','pet','visit','find','help','feed','ride','eat','read'].includes(verb)&&sub>=0&&['human','animal'].includes(nounType(ws[sub],slots[sub])))penalty-=3;
        if(['tame','feed','heal'].includes(verb)&&!animate)penalty+=16;
        if(['stab','kill','shoot','rob','hurt','raid'].includes(verb))penalty+=6;
        if(['aim','tap','mask','mash','net','mark','start','taste'].includes(verb)&&['human','animal'].includes(ot)&&!['net','mark','start'].includes(verb))penalty+=8;
      }
    }
    previousVerb=i;
  }
  return penalty;
}
function evaluate(p,ws,opts){
  const nwords=ws.reduce((n,w,i)=>n+(PROPER_SLOT_CATS[slotKey(p.parts[i])]?countEntryWords(w):1),0);
  if(nwords<opts.minWords||nwords>opts.maxWords)return null;
  const letters=normalize(ws.join(''));
  if(letters.length<opts.minChars||letters.length>opts.maxChars||letters!==reverse(letters))return null;
  if(opts.keyword&&!ws.includes(opts.keyword))return null;
  const properCategories=new Set();
  let nameCount=0;
  for(let i=0;i<ws.length;i++){
    const slot=slotKey(p.parts[i]), group=properForSlot(slot,opts);
    if(group){if(slot==='name')nameCount++;for(const c of group.memberships.get(ws[i])||[])properCategories.add(c)}
  }
  if(opts.requireProper&&!properCategories.size)return null;
  // Article phonetics, repetition, and simple determiner agreement.
  for(let i=0;i<ws.length-1;i++){
    if(ws[i]==='a'&&vowelSound(ws[i+1])||ws[i]==='an'&&!vowelSound(ws[i+1])) return null;
    if(ws[i]===ws[i+1]&&!/[;.?!]$/.test(p.parts[i]))return null;
    if(slotKey(p.parts[i])==='adj'&&subjectSlots.has(slotKey(p.parts[i+1]))&&['abed','ablaze','aboard','afloat','afraid','aglow','ahead','ajar','alight','alive','alone','along','aloof','amiss','apart','asleep','astray','athwart','awake','aware','away','awry','bereft','adrift','afoot','afire','aflutter','abroad','ashore'].includes(ws[i]))return null;
  }
  // Repeating articles or pronouns in separate independent clauses is normal.
  const content=ws.filter((w,i)=>!(p.group==='multi'&&/^(article|det|detP|subject|subjectS|subjectI|subjectOtherP|contractBeS|contractBeP|contractBe|contractModal|contractHave|conj|prep)$/.test(slotKey(p.parts[i]))));
  const repeats=content.length-new Set(content).size;
  for(let i=1;i<ws.length;i++){
    if(ws[i-1]==='i'&&ws[i]==="aren't")return null;
    if(ws[i-1]==='i'&&ws[i]==="isn't")return null;
  }
  if(repeats>Math.floor(ws.length/3))return null;
  let score=p.quality - nameCount*2 - repeats*13 - semanticPenalty(p,ws);
  if(slotKey(p.parts[0])==='commerce'&&['sees','saw'].includes(ws[1]))score-=9;
  for(let i=0;i<ws.length-1;i++){
    if(slotKey(p.parts[i])==='brandModifier'){
      const nt=nounType(ws[i+1],slotKey(p.parts[i+1]));
      if(['human','animal'].includes(nt))score-=18;
    }
  }
  for(let i=0;i<ws.length;i++){
    const slot=slotKey(p.parts[i]);
    const w=ws[i];
    if(!PROPER_SLOT_CATS[slot]&&CORE_SETS[slot]&&!CORE_SETS[slot].has(w)){
      // The dictionary supplies real spellings and morphology, not guaranteed syntactic valency.
      if(/^(verb|past)/.test(slot))score-=opts.quality==='strict'?10:6;
      else if(slot==='adv')score-=5;
      else if(slot==='adj')score-=4;
      else score-=opts.quality==='strict'?6:4;
      if(w.length<=3)score-=6;
      if(w.length>13)score-=3;
    }
    // Favor the everyday dictionary when ranking otherwise equal sentences.
    if(!PROPER_SLOT_CATS[slot]&&!CORE_KNOWN.has(w)&&w.length<=4){
      score-=2;
    }
  }
  // A person may be described metaphorically by an animal or familiar role,
  // but arbitrary inanimate heads after a personal copula are less plausible.
  for(let i=0;i<ws.length-1;i++){
    const slot=slotKey(p.parts[i]);
    if(!['nounMod','foodMod'].includes(slot))continue;
    if(!['compoundHead','compoundPluralHead'].includes(slotKey(p.parts[i+1])))continue;
    const head=ws[i+1],copula=ws[i-2]||'';
    if(/^(i'm|you're|he's|she's|we're|they're)$/.test(copula)){
      if(nounType(head,'count')==='thing'||nounType(head,'count')==='place')score-=17;
      else if(nounType(head,'count')==='animal'&&!['hog','hound','dog','wolf','bear','fox','cat','pig','shark','rat','mouse','bird','chicken','cow','goat','ape','monkey','lion','tiger','eagle'].includes(head))score-=9;
    }
  }
  // Penalize unlikely trailing adverbs, abstract or strained phrases.
  if(ws.includes('owe')||ws.includes('owes')||ws.includes('owed')){let vi=ws.findIndex(w=>['owe','owes','owed'].includes(w));if(ws.slice(vi+1).some(w=>['dew','sand','mud','rain','dust'].includes(w)))score-=14;}
  if(p.parts.some((s,i)=>slotKey(s)==='adv'&&['by','in','off','on','not','more','most','less','past','pronto','apart'].includes(ws[i])))score-=16;
  if(ws.includes('i')&&ws.some((w,i)=>w==='are'&&ws[i-1]==='i'||w==='does'&&ws[i+1]==='i'))return null;
  if(p.parts.some((s,i)=>slotKey(s)==='adj'&&['last','stark','arid','tart','evil','mad','fond','pure','sore','vast','mere','apt'].includes(ws[i])))score-=4;
  if(nameCount>=2)score-=5;
  for(let i=0;i<ws.length-1;i++){
    if(slotKey(p.parts[i])==='adj'&&subjectSlots.has(slotKey(p.parts[i+1]))){
      const type=nounType(ws[i+1],slotKey(p.parts[i+1]));
      if(['asleep','awake','angry','annoyed','anxious','ashamed','bored','brave','careful','cheerful','chubby','cruel','eager','fond','glad','glum','guilty','happy','honest','hungry','jealous','lonely','loyal','mad','meek','nervous','obedient','patient','proud','sad','sane','shy','silly','sly','smug','sore','tired','weary','willing','witty'].includes(ws[i])&&!['human','animal','unknown'].includes(type))score-=16;
      if(['lunar','solar','civic','naval','verbal','sonic','toxic'].includes(ws[i])&&['human','animal'].includes(type))score-=11;
    }
  }
  // Avoid grammatical-looking but dangling verbal complements after a conjunction.
  if(p.kind==='Compound statement'&&p.parts.some((slot,i)=>slotKey(slot)==='conj'&&ws[i]==='or'&&['thing','food','place','mass'].includes(nounType(ws[0],slotKey(p.parts[0])))))score-=9;
  if(ws.some((w,i)=>w==='are'&&(ws[i-1]==='i'||ws[i+1]==='i')))return null;
  const weird=ws.filter(w=>['czar','lass','bard','ewe','gnat','tern','moat','vale','ad an','sate','dwell','deem','yaks','oxen'].includes(w)).length;
  score-=weird*3;
  if(ws.length>=5)score+=3;
  if(opts.quality==='strict'&&score<86)return null;
  if(opts.quality==='balanced'&&score<78)return null;
  const sentence=format(p.parts,ws,p.ending,opts);
  if(!isPalindrome(sentence))return null;
  return {sentence,score:Math.max(1,Math.min(99,score)),letters:letters.length,words:nwords,kind:p.kind,normalized:letters,properCategories:[...properCategories],entries:ws.slice()};
}
const defaults={minWords:4,maxWords:12,minChars:10,maxChars:80,names:true,keyword:'',quality:'balanced',group:'all',properCategories:PROPER_CATEGORY_KEYS.slice(),requireProper:false};
function* search(options={}){
  const opts={...defaults,...options};
  opts.properCategories=activeProperCategories(opts);
  opts.keyword=keywordKey(opts.keyword,opts);
  // Rebuild only proper-noun indexes after category changes.
  const signature=opts.properCategories.join(',');
  if(search.lastSignature!==signature){for(const k of cache.keys())if(PROPER_SLOT_CATS[k.split('|')[0]])cache.delete(k);search.lastSignature=signature}
  let nodes=0,found=0,completed=0;
  let pats=PATTERNS.filter(p=>{
    if(p.parts.length>opts.maxWords||(opts.group!=='all'&&p.group!==opts.group))return false;
    let maxWords=p.parts.length,properCount=0;
    for(const slot0 of p.parts){
      const slot=slotKey(slot0);
      if(PROPER_SLOT_CATS[slot]){
        const set=properForSlot(slot,opts);if(!set.terms.length)return false;
        properCount++;maxWords+=Math.max(0,set.maxWords-1);
      }
    }
    return maxWords>=opts.minWords&&(!opts.requireProper||properCount>0);
  });
  // Keyword search pins a matching slot, pruning the entire search rather than filtering blindly.
  const jobs=[];
  for(const p of pats){
    if(!opts.keyword)jobs.push({p,force:-1});
    else for(let j=0;j<p.parts.length;j++)if(hasSlotWord(slotKey(p.parts[j]),opts.keyword,opts))jobs.push({p,force:j});
  }
  const priority=j=>j.p.parts.length*5-j.p.quality+Math.random()*7-(j.p.priorityBoost||0)*(opts.keyword||opts.group==='multi'?1.5:0.5)-(j.p.parts.some(s=>PROPER_SLOT_CATS[slotKey(s)]&&slotKey(s)!=='name')?8:0);
  jobs.forEach(j=>j.order=priority(j));
  jobs.sort((a,b)=>a.order-b.order);
  const seen=new Set();
  for(const {p,force} of jobs){
    const ws=new Array(p.parts.length);
    const left=p.parts.map((s,i)=>indexFor(slotKey(s),false,opts,i===force?opts.keyword:''));
    const right=p.parts.map((s,i)=>indexFor(slotKey(s),true,opts,i===force?opts.keyword:''));
    let local=0;
    const lo=left.map(x=>x.min??x.all.reduce((n,v)=>Math.min(n,v.s.length),Infinity));
    const hi=left.map(x=>x.max??x.all.reduce((n,v)=>Math.max(n,v.s.length),0));
    const wlo=left.map(x=>x.wmin??x.all.reduce((n,v)=>Math.min(n,v.nw),Infinity));
    const whi=left.map(x=>x.wmax??x.all.reduce((n,v)=>Math.max(n,v.nw),0));
    const minSum=[0],maxSum=[0],wMinSum=[0],wMaxSum=[0];
    for(let i=0;i<lo.length;i++){minSum.push(minSum[i]+lo[i]);maxSum.push(maxSum[i]+hi[i]);wMinSum.push(wMinSum[i]+wlo[i]);wMaxSum.push(wMaxSum[i]+whi[i])}
    if(lo.some(x=>!Number.isFinite(x))){completed++;continue;}
    // side: +1 unmatched letters from left; -1 unmatched reversed letters from right.
    function* walk(l,r,pending='',side=0,total=0,wordTotal=0){
      nodes++;local++;
      if((nodes&2047)===0)yield {type:'progress',nodes,found,completed,total:jobs.length};
      if(total>opts.maxChars||wordTotal>opts.maxWords||l<=r&&(total+minSum[r+1]-minSum[l]>opts.maxChars||total+maxSum[r+1]-maxSum[l]<opts.minChars||wordTotal+wMinSum[r+1]-wMinSum[l]>opts.maxWords||wordTotal+wMaxSum[r+1]-wMaxSum[l]<opts.minWords))return;
      if(l>r){
        if(pending!==reverse(pending))return;
        const result=evaluate(p,ws,opts);
        if(result&&!seen.has(result.sentence.toLowerCase())){
          seen.add(result.sentence.toLowerCase());found++;yield {type:'result',result,nodes,found,completed,total:jobs.length};
        }return;
      }
      const takeLeft=side<0||(side===0&&left[l].all.length<=right[r].all.length);
      const i=takeLeft?l:r, dir=takeLeft?1:-1;
      const idx=takeLeft?left[l]:right[r];
      const centered=l===r&&typeof idx.centerMatch==='function';
      const items=centered?idx.centerMatch(pending):idx.match(pending);
      for(const {w,s,nw} of items){
        // The leftover sequence lies between the two matched strings, so the
        // opposite side consumes it in its current outer-to-inner orientation.
        let next='',ns=0;
        if(pending.length>s.length){next=pending.slice(s.length);ns=side}
        else if(s.length>pending.length){next=s.slice(pending.length);ns=dir}
        if(l===r&&!centered&&next!==reverse(next))continue;
        ws[i]=w;yield* walk(l+(takeLeft?1:0),r-(takeLeft?0:1),next,ns,total+s.length,wordTotal+nw);
      }
    }
    yield* walk(0,p.parts.length-1);
    completed++;
    yield {type:'progress',nodes,found,completed,total:jobs.length};
  }
  return {nodes,found,completed,total:jobs.length};
}
if(typeof module!=='undefined')module.exports={search,PATTERNS,LEX,CORE_LEX,isPalindrome,normalize,PROPER_MAPS,PROPER_SET,PROPER_LABELS,totalVocabulary,keywordKey,countEntryWords};
