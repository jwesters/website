const VERSION='10.12.4';
const base='https://www.gstatic.com/firebasejs/'+VERSION+'/';
export async function connect(config){
 const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
 const project=app.getApps().find(a=>a.name==='palindrome-builder')||app.initializeApp(config,'palindrome-builder');
 const service=auth.getAuth(project);
 await service.authStateReady();
 const user=service.currentUser|| (await auth.signInAnonymously(service)).user;
 const store=db.getFirestore(project);
 const board=(mode,level,day)=> mode+'_'+level+(mode==='daily'?'_'+day:'');
 return {
 async getScores(mode,level,day){
  const ref=db.collection(store,'palindromeBuilderScores',board(mode,level,day),'entries');
  const q=db.query(ref,db.orderBy('score','desc'),db.limit(10));
  const snap=await db.getDocs(q);
  return snap.docs.map(x=>x.data()).sort((a,b)=>b.score-a.score||a.seconds-b.seconds);
 },
 async submit(r,nickname){
  const id=r.mode==='daily'?user.uid:user.uid+'_'+r.id;
  const ref=db.doc(store,'palindromeBuilderScores',board(r.mode,r.level,r.day),'entries',id);
  await db.setDoc(ref,{nickname,uid:user.uid,mode:r.mode,level:r.level,day:r.day,score:r.score,solved:r.solved,seconds:r.seconds,createdAt:db.serverTimestamp()});
 }
 };
}
