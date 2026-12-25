'use strict';
window.DerbyOnline=(()=>{
const base='https://www.gstatic.com/firebasejs/10.14.1/',config=window.DerbyFirebaseConfig;
let session,connecting;
const day=()=>String(Math.floor(Date.now()/86400000));
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
function timeout(p,ms=15000){let t;return Promise.race([p,new Promise((_,reject)=>t=setTimeout(()=>reject(Error('Connection timed out.')),ms))]).finally(()=>clearTimeout(t));}
async function connect(){
 if(session)return session;
 if(!connecting)connecting=(async()=>{const [app,auth,fs]=await Promise.all(['app','auth','firestore'].map(n=>import(base+'firebase-'+n+'.js')));const a=app.getApps().length?app.getApp():app.initializeApp(config),au=auth.getAuth(a);await au.authStateReady();if(!au.currentUser)await auth.signInAnonymously(au);return session={fs,db:fs.getFirestore(a),uid:au.currentUser.uid};})().catch(e=>{connecting=null;throw e});
 return timeout(connecting);
}
const path=(d,kind)=>['homeRunDerbyDaily','v1','days',d,kind];
async function reserve(name,runId,d){
 if(!validDerbyName(name))throw Error('Choose an appropriate nickname with 3–16 letters, digits or underscores.');
 const {fs,db,uid}=await connect(),ref=fs.doc(db,...path(d,'attempts'),uid);
 await timeout(fs.runTransaction(db,async tx=>{let a=await tx.get(ref);if(a.exists()){if(a.data().runId===runId&&a.data().name===name)return;throw Error('You have already started today’s ranked challenge.');}tx.set(ref,{name,runId,startedAt:fs.serverTimestamp()});}),20000);return uid;
}
async function submit(q){
 const {fs,db,uid}=await connect();if(uid!==q.uid)throw Error('This result belongs to another Firebase account.');
 const ref=fs.doc(db,...path(q.day,'scores'),uid);
 await timeout(fs.runTransaction(db,async tx=>{const old=await tx.get(ref);if(old.exists()){if(old.data().runId===q.runId&&old.data().rank===q.rank)return;throw Error('Daily score already recorded.');}tx.set(ref,{name:q.name,runId:q.runId,homeRuns:q.homeRuns,longestCm:q.longestCm,pitches:q.pitches,rank:q.rank,achievedAt:fs.serverTimestamp()});}),20000);
}
async function board(d=day()){const {fs,db}=await connect(),snap=await timeout(fs.getDocsFromServer(fs.query(fs.collection(db,...path(d,'scores')),fs.orderBy('rank','desc'),fs.limit(10))));return snap.docs.map(x=>x.data());}
function message(e){return String(e?.code||'').includes('permission-denied')?'Firebase denied access. Publish the included rules and try again.':String(e?.code||'').includes('operation-not-allowed')?'Enable anonymous authentication in Firebase.':e?.message||'Online service unavailable.';}
return {day,id,reserve,submit,board,message};
})();
