/* Optional live generator, adapted from the user's Palindrome Lab v5. */
importScripts('proper-nouns.js','expanded-lexicon.js','lexicon.js','engine.js');
self.onmessage=e=>{
 const level=e.data.level,range={easy:[3,4],medium:[5,7],hard:[8,12]}[level];
 if(!range)return;
 const it=search({minWords:range[0],maxWords:range[1],minChars:8,maxChars:90,quality:'strict',properCategories:['given']});
 let found=0,seen=new Set();
 const slice=()=>{let start=performance.now(),v;do{
  v=it.next();if(v.done||found>=100)return;
  if(v.value.type==='result'){
   const r=v.value.result;
   // This mode remains experimental: a strict grammar score and familiar
   // terms are not a guarantee of sensible prose.
   if(r.score>=91&&r.sentence.length<=110&&!/[0-9]/.test(r.sentence)&&!seen.has(r.normalized)&&!/(\b(?:kill|murder|stab|rape|sex|porn|shit|fuck|bitch|slut|nazi|shoot)\b)/i.test(r.sentence)){
    seen.add(r.normalized);found++;self.postMessage({type:'puzzle',s:r.sentence});
   }
  }
 }while(performance.now()-start<13);setTimeout(slice,25)};
 slice()
};
