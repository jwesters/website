(function(){
  'use strict';
  const config=window.DOUBLE_CROSS_FIREBASE||{};
  const game='double-cross-v1', base='https://www.gstatic.com/firebasejs/11.10.0/';
  let pending;
  async function connect(){
    if(!config.enabled)throw Error('Online leaderboard is unavailable.');
    if(!pending)pending=(async()=>{
      const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
      const instance=app.getApps().find(a=>a.name==='double-cross')||app.initializeApp(config.firebaseConfig,'double-cross');
      const a=auth.getAuth(instance);
      await a.authStateReady();
      if(!a.currentUser)await auth.signInAnonymously(a);
      return {db,d:db.getFirestore(instance),a};
    })().catch(e=>{pending=undefined;throw e});
    const api=await pending;
    if(!api.a.currentUser){pending=undefined;return connect()}
    return {...api,uid:api.a.currentUser.uid};
  }
  function dayKey(day){
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Invalid puzzle date.');
    const time=Date.parse(day+'T00:00:00Z');
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==day)throw Error('Invalid puzzle date.');
    return String(Math.floor(time/86400000));
  }
  function path(day){return ['arcadeLeaderboards',game,'days',dayKey(day),'scores']}
  function validName(name){return typeof name==='string'&&/^[A-Za-z0-9_]{3,16}$/.test(name)}
  async function scores(day){
    const {db,d,uid}=await connect();
    const q=db.query(db.collection(d,...path(day)),db.orderBy('seconds','asc'),db.limit(10));
    const s=await db.getDocsFromServer(q);
    return s.docs.map(x=>({name:x.data().name,seconds:x.data().seconds,mine:x.id===uid}));
  }
  async function submit(day,seconds,name){
    if(day!==new Date().toISOString().slice(0,10))throw Error('This daily leaderboard is closed.');
    if(!Number.isInteger(seconds)||seconds<1||seconds>90000)throw Error('Invalid completion time.');
    if(!validName(name))throw Error('Use 3–16 letters, numbers or underscores.');
    const {db,d,uid}=await connect(),ref=db.doc(d,...path(day),uid);
    return db.runTransaction(d,async tx=>{
      const old=await tx.get(ref);
      if(old.exists())return {already:true,name:old.data().name,seconds:old.data().seconds};
      tx.set(ref,{name,seconds,achievedAt:db.serverTimestamp()});
      return {already:false,name,seconds};
    });
  }
  window.DCOnline={enabled:!!config.enabled,scores,submit,validName};
})();
