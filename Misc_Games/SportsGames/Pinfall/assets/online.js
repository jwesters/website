'use strict';
window.PinfallOnline=(()=>{
const base='https://www.gstatic.com/firebasejs/10.14.1/',config=window.PinfallFirebaseConfig;
let session,connecting;
const day=()=>String(Math.floor(Date.now()/86400000));
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
function timeout(p,ms=15000){let t;return Promise.race([p,new Promise((_,r)=>t=setTimeout(()=>r(new Error('Connection timed out.')),ms))]).finally(()=>clearTimeout(t));}
async function connect(){
 if(session)return session;
 if(!connecting)connecting=(async()=>{
  const [app,auth,fs]=await Promise.all(['app','auth','firestore'].map(n=>import(base+'firebase-'+n+'.js')));
  const a=app.getApps().length?app.getApp():app.initializeApp(config),au=auth.getAuth(a);await au.authStateReady();if(!au.currentUser)await auth.signInAnonymously(au);
  return session={fs,db:fs.getFirestore(a),uid:au.currentUser.uid};
 })().catch(e=>{connecting=null;throw e});
 return timeout(connecting);
}
const path=(mode,d,kind)=>['pinfallDaily',mode,'days',d,kind];
async function reserve(mode,name,runId,d){
 if(!validPinfallName(name))throw Error('Use an appropriate nickname with 3–16 letters, digits or underscores.');
 const {fs,db,uid}=await connect(),ref=fs.doc(db,...path(mode,d,'attempts'),uid);
 await timeout(fs.runTransaction(db,async tx=>{let a=await tx.get(ref);if(a.exists()){if(a.data().runId===runId&&a.data().name===name)return;throw Error('You have already played this format today.');}tx.set(ref,{name,runId,startedAt:fs.serverTimestamp()});}),20000);
 return uid;
}
async function submit(q){
 const {fs,db,uid}=await connect();if(uid!==q.uid)throw Error('This result belongs to another Firebase session.');
 const ref=fs.doc(db,...path(q.mode,q.day,'scores'),uid);
 await timeout(fs.runTransaction(db,async tx=>{const old=await tx.get(ref);if(old.exists()){if(old.data().runId===q.runId&&old.data().score===q.score)return;throw Error('Score already recorded.');}tx.set(ref,{name:q.name,runId:q.runId,score:q.score,achievedAt:fs.serverTimestamp()});}),20000);
}
async function board(mode,d=day()){const {fs,db}=await connect();const snap=await timeout(fs.getDocsFromServer(fs.query(fs.collection(db,...path(mode,d,'scores')),fs.orderBy('score','desc'),fs.limit(10))));return snap.docs.map(x=>x.data());}
function message(e){return String(e?.code||'').includes('permission-denied')?'Firebase denied access. Publish the updated rules and try again.':String(e?.code||'').includes('operation-not-allowed')?'Enable Firebase anonymous authentication.':e?.message||'Online service unavailable.'}
return {day,id,reserve,submit,board,message};
})();
