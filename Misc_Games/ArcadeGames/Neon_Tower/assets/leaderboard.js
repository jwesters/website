/* Neon Tower online leaderboard, separate from other arcade games.
 * The Firebase SDK is lazy-loaded; the campaign and audio remain offline-capable. */
'use strict';
window.NTOnline=(()=>{
 const config=window.NTFirebaseConfig,base='https://www.gstatic.com/firebasejs/10.14.1/',std='neon-tower-v1',daily='neon-tower-v1-daily',mobileStd='neon-tower-v1-mobile',mobileDaily='neon-tower-v1-mobile-daily',key='neonTower-online-outbox-v23';
 const enabled=!!(config?.apiKey&&config?.projectId);
 let connecting=null,session=null,flushing=null;
 function error(message,code='neon/error'){return Object.assign(new Error(message),{code})}
 function dayIndex(date){let n=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==date)throw error('Invalid daily date.');return String(Math.floor(n/86400000))}
 function randomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
 async function runId(id){if(/^[a-f0-9]{32}$/.test(id))return id;let bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));return Array.from(new Uint8Array(bytes).slice(0,16),b=>b.toString(16).padStart(2,'0')).join('')}
 function readQueue(){try{let q=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(q)?q:[]}catch{return []}}
 let memoryQueue=readQueue();
 function saveQueue(){try{localStorage.setItem(key,JSON.stringify(memoryQueue));return true}catch{return false}}
 function pending(){return memoryQueue.length}
 function getPending(id){return memoryQueue.some(q=>q.localId===id)}
 function withTimeout(p,ms=12000){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(error('Online connection timed out.','neon/timeout')),ms)})]).finally(()=>clearTimeout(timer))}
 async function connect(){
   if(!enabled)throw error('Online leaderboard is not configured.','neon/config');
   if(session)return session;
   if(!connecting)connecting=(async()=>{
     const [app,auth,fs]=await Promise.all(['app','auth','firestore'].map(m=>import(base+'firebase-'+m+'.js')));
     const a=app.getApps().length?app.getApp():app.initializeApp(config), au=auth.getAuth(a);
     await au.authStateReady();if(!au.currentUser)await auth.signInAnonymously(au);
     if(!au.currentUser)throw error('Anonymous sign-in failed.','neon/auth');
     session={fs,db:fs.getFirestore(a),auth:au};return session;
   })().catch(e=>{connecting=null;throw e});
   return withTimeout(connecting);
 }
 function uidOf(s){let uid=s.auth.currentUser?.uid;if(!uid)throw error('Sign-in expired.','neon/auth');return uid}
 function platformOf(p){return p==='mobile'?'mobile':'desktop'}
 function collections(platform){return platformOf(platform)==='mobile'?{std:mobileStd,daily:mobileDaily}:{std,daily}}
 function scorePath(kind,date,uid,id,platform){let c=collections(platform);return kind==='daily'?['arcadeDailyLeaderboards',c.daily,'days',dayIndex(date),'scores',uid]:['arcadeLeaderboards',c.std,'scores',uid+'_'+id]}
 function scoreCollection(kind,date,platform){let c=collections(platform);return kind==='daily'?['arcadeDailyLeaderboards',c.daily,'days',dayIndex(date),'scores']:['arcadeLeaderboards',c.std,'scores']}
 function attemptPath(date,uid,platform){return ['arcadeDailyLeaderboards',collections(platform).daily,'days',dayIndex(date),'attempts',uid]}
 async function reserveDaily(date,name,id,platform='desktop'){
   if(!NTNames.valid(name))throw error('Choose an appropriate nickname: 3–16 letters, numbers or underscores.','neon/name');
   const s=await connect(),{fs,db}=s,uid=uidOf(s),ref=fs.doc(db,...attemptPath(date,uid,platform));
   await withTimeout(fs.runTransaction(db,async tx=>{
     let old=await tx.get(ref);
     if(old.exists()){if(old.data().runId===id&&old.data().name===name)return;throw error('You have already attempted today’s online challenge.','neon/attempted')}
     tx.set(ref,{runId:id,name,startedAt:fs.serverTimestamp()});
   }),18000);
   return {uid,id};
 }
 async function fetchBoard(kind,date,platform='desktop'){
   const s=await connect(),{fs,db}=s;
   const snap=await withTimeout(fs.getDocsFromServer(fs.query(fs.collection(db,...scoreCollection(kind,date,platform)),fs.orderBy('score','desc'),fs.limit(10))));
   return snap.docs.map(x=>x.data());
 }
 function dataFor(r,name,id,fs){return {name,runId:id,score:Math.max(0,Math.round(r.score)),kills:r.kills,attempts:r.attempts,deaths:r.deaths,highest:r.highest,lowest:r.lowest??null,floors:r.floors,floor:r.floor,descending:!!r.descending,seconds:Math.max(0,Math.round(r.seconds)),difficulty:r.difficulty,plus:!!r.plus,result:r.status,seed:r.seed,achievedAt:fs.serverTimestamp()}}
 async function upload(q){
   if(!q||!['ended','dead','victory'].includes(q.result?.status))throw error('Only finished runs may be submitted.','neon/unfinished');
   if(!NTNames.valid(q.name))throw error('Invalid nickname.','neon/name');
   const s=await connect(),{fs,db}=s,uid=uidOf(s),id=await runId(q.localId);
   if(q.uid&&q.uid!==uid)throw error('This result belongs to another anonymous session.','neon/identity');
   if(!q.uid){q.uid=uid;saveQueue()}
   let platform=platformOf(q.result.platform),ref=fs.doc(db,...scorePath(q.kind,q.date,uid,id,platform)),entryId=ref.id,guard=fs.doc(db,'neonTowerSubmissionLimits',uid);
   await withTimeout(fs.runTransaction(db,async tx=>{
     let old=await tx.get(ref);
     if(old.exists()){
       if(old.data().runId===id&&old.data().score===q.result.score)return;
       throw error('This score has already been recorded.','neon/duplicate');
     }
     tx.set(guard,{kind:platform==='mobile'?'mobile-'+q.kind:q.kind,day:q.kind==='daily'?dayIndex(q.date):'',entryId,submittedAt:fs.serverTimestamp()});
     tx.set(ref,dataFor(q.result,q.name,id,fs));
   }),18000);
 }
 function saveResult(r,name,kind='standard',date='',uid=''){
   if(!enabled||!r||!['ended','dead','victory'].includes(r.status)||r.mode!==kind||!NTNames.valid(name)||(kind==='daily'&&!uid))return Promise.reject(error('Result cannot be submitted.','neon/invalid'));
   let id=r.id;
   if(!memoryQueue.some(q=>q.localId===id)){memoryQueue.push({localId:id,result:{...r},name,kind,date,uid});saveQueue()}
   return flush().then(async()=>{if(getPending(id))await flush();return {saved:!getPending(id),pending:getPending(id)}},e=>{if(!getPending(id))return {saved:true,pending:false};throw e});
 }
 function flush(){
   if(flushing)return flushing;
   if(!memoryQueue.length||!enabled)return Promise.resolve();
   flushing=(async()=>{
     let firstError=null;for(let q of memoryQueue.slice()){
       try{await upload(q);memoryQueue=memoryQueue.filter(x=>x.localId!==q.localId);saveQueue()}
       catch(e){firstError??=e}
       // Respect the Firestore per-account 3-second rate limit between commits.
       if(memoryQueue.length&&memoryQueue.some(x=>x.localId!==q.localId))await new Promise(r=>setTimeout(r,3250));
     }
     if(firstError)throw firstError;
   })().finally(()=>{flushing=null});
   return flushing;
 }
 function describe(e){let code=String(e?.code||'');if(code==='neon/attempted'||code==='neon/identity'||code==='neon/duplicate'||code==='neon/name')return e.message;if(code.includes('permission-denied'))return 'Firebase denied access. Check that the updated Firestore rules are published, or try again.';if(code.includes('operation-not-allowed'))return 'Anonymous Firebase sign-in is not enabled.';return 'Online leaderboard unavailable. Your run is still saved locally.'}
 return {enabled,randomId,runId,dayIndex,reserveDaily,fetchBoard,saveResult,flush,pending,getPending,describe};
})();
