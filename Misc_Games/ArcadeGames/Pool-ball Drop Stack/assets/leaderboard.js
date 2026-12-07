(() => {
  'use strict';
  const cfg=window.POOL_STACK_FIREBASE||{}, enabled=cfg.enabled===true;
  const $=id=>document.getElementById(id), dialog=$('poolLeaderboardDialog'), rows=$('poolLeaderboardRows'), info=$('poolLeaderboardInfo'), form=$('poolScoreForm'), nickname=$('poolNickname'), feedback=$('poolNameFeedback'), submit=$('poolSubmitScore'), gameStatus=$('poolGameOnlineStatus'), claim=$('poolClaimScore'), retry=$('poolRetryBoard'), heading=$('poolLeaderboardHeading'), stats=$('poolSubmissionStats'), confetti=$('poolConfetti');
  const game='pool-ball-drop-stack-v1', version='11.10.0', base=`https://www.gstatic.com/firebasejs/${version}/firebase-`;
  let clientPromise=null, authPromise=null, listener=null, watchGeneration=0, board=[], boardKnown=false, boardError='', generation=0, active=null, result=null, dialogOpenedAt=0, mode='board', busy=false;
  function safeGet(key){try{return localStorage.getItem(key)||'';}catch{return '';}}
  function safeSet(key,val){try{localStorage.setItem(key,val);}catch{}}
  const fmt=n=>Number(n).toLocaleString('en-CA');
  const dateFmt=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'short',day:'numeric',timeZone:'America/Edmonton'});
  function renderBoard(){
    rows.replaceChildren();
    for(let i=0;i<5;i++){
      const tr=document.createElement('tr'), entry=board[i];
      for(const value of [i+1,entry?(window.poolNameError(entry.name)?'Hidden nickname':entry.name):'—',entry?fmt(entry.score):'—',entry?fmt(entry.ballsDropped):'—',entry?dateFmt.format(entry.achievedAt):'—']){const td=document.createElement('td');td.textContent=String(value);tr.append(td);}
      if(entry&&i===0)tr.classList.add('first'); rows.append(tr);
    }
    info.textContent=!enabled?'Online leaderboard has not been configured. You can still play offline.':boardError?boardError:!boardKnown?'Loading global scores…':board.length?'All-time top five · Mountain time':'No scores yet. Be the first!';
    retry.hidden=mode==='submit'||!enabled||(!boardError&&boardKnown);
  }
  function setBoard(snap){board=snap.docs.map(d=>({entryId:d.id,...d.data(),achievedAt:d.data().achievedAt?.toMillis?.()})).filter(e=>typeof e.name==='string'&&Number.isFinite(e.score)&&Number.isFinite(e.ballsDropped)&&Number.isFinite(e.achievedAt)).slice(0,5);boardKnown=true;boardError='';renderBoard();}
  function boardFailure(e){return e?.code==='failed-precondition'?'Leaderboard index is not ready. Ask the game administrator to finish Firebase setup.':boardKnown?'Connection lost — showing last received scores.':'Online leaderboard unavailable. Try again later.';}
  function errorText(err){
    const code=err?.code||'';
    if(code.endsWith('permission-denied'))return 'Score rejected by the database. Wait a few seconds and retry, try a different nickname, or contact the game administrator.';
    if(code.endsWith('unauthenticated'))return 'Online authentication failed. Try again later.';
    return 'Could not connect to the online leaderboard. Please try again.';
  }
  function timeout(p,ms=14000){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Connection timed out')),ms);})]).finally(()=>clearTimeout(timer));}
  async function client(){
    if(!enabled)throw new Error('Not configured');
    if(!clientPromise){clientPromise=(async()=>{
      if(!cfg.firebaseConfig?.projectId||!cfg.firebaseConfig?.apiKey||cfg.firebaseConfig.apiKey.startsWith('PASTE_'))throw new Error('Incomplete configuration');
      const [appSdk,authSdk,firestore]=await Promise.all(['app','auth','firestore'].map(n=>import(base+n+'.js')));
      const app=appSdk.getApps().find(a=>a.name==='pool-stack-leaderboard')||appSdk.initializeApp(cfg.firebaseConfig,'pool-stack-leaderboard');
      if(cfg.recaptchaSiteKey){const check=await import(base+'app-check.js');check.initializeAppCheck(app,{provider:new check.ReCaptchaV3Provider(cfg.recaptchaSiteKey),isTokenAutoRefreshEnabled:true});}
      const auth=authSdk.getAuth(app), db=firestore.getFirestore(app);
      const collection=firestore.collection(db,'arcadeLeaderboards',game,'scores');
      const ref=firestore.query(collection,firestore.orderBy('score','desc'),firestore.orderBy('achievedAt','asc'),firestore.limit(5));
      return {auth,authSdk,firestore,db,ref,collection};
    })().catch(e=>{clientPromise=null;throw e;});}
    return clientPromise;
  }
  async function ensureAuth(c){
    if(!authPromise)authPromise=(async()=>{await c.auth.authStateReady();return c.auth.currentUser|| (await c.authSdk.signInAnonymously(c.auth)).user;})().catch(e=>{authPromise=null;throw e;});
    return authPromise;
  }
  async function refresh(){
    if(!enabled){renderBoard();return false;}
    try{const c=await timeout(client()); const snap=await timeout(c.firestore.getDocsFromServer(c.ref));setBoard(snap);return true;}
    catch(e){boardError=boardFailure(e);console.warn('Pool leaderboard:',e);renderBoard();return false;}
  }
  function stopWatching(){watchGeneration++;if(listener){listener();listener=null;}}
  async function watch(){
    if(!enabled||listener||!dialog.open||mode!=='board')return;
    const token=++watchGeneration;
    try{const c=await timeout(client());if(token!==watchGeneration||listener||!dialog.open||mode!=='board')return;
      listener=c.firestore.onSnapshot(c.ref,{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites)setBoard(snap);},e=>{listener=null;boardError=boardFailure(e);console.warn('Pool leaderboard:',e);renderBoard();});}
    catch(e){if(token===watchGeneration){boardError=boardFailure(e);renderBoard();}}
  }
  function open(newMode='board'){
    mode=newMode; heading.textContent=newMode==='submit'?'New Global High Score!':'Global Leaderboard'; form.hidden=newMode!=='submit'; $('poolBoardTableWrap').hidden=newMode==='submit'; info.hidden=newMode==='submit'; retry.hidden=newMode==='submit'||!enabled||(!boardError&&boardKnown); confetti.hidden=true;
    if(newMode==='submit'&&result){stats.textContent=`Score: ${fmt(result.data.score)}  ·  Balls dropped: ${fmt(result.data.ballsDropped)}`;nickname.value=safeGet('poolStackNickname');if(window.poolNameError(nickname.value))nickname.value='';feedback.textContent='';submit.disabled=false;}
    if(!dialog.open){dialogOpenedAt=performance.now();dialog.showModal();}
    if(newMode==='board'){renderBoard();watch();if(!boardKnown||boardError)refresh();}
    else {stopWatching();nickname.focus();}
  }
  function close(){if(!dialog.open||busy)return;dialog.close();}
  dialog.addEventListener('close',()=>{stopWatching();document.dispatchEvent(new CustomEvent('pool-board-close',{detail:performance.now()-dialogOpenedAt}));});
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  $('poolCloseBoard').addEventListener('click',close);
  for(const id of ['poolLeaderboardBtn','poolStartBoard','poolEndBoard'])$(id).addEventListener('click',()=>open());
  retry.addEventListener('click',()=>{refresh();watch();});
  $('poolRandomName').addEventListener('click',()=>{const a=['Lucky','Cosmic','Happy','Swift','Frosty','Sunny','Quiet','Clever','Mighty','Tiny'],b=['Penguin','Otter','Panda','Fox','Comet','Falcon','Tiger','Koala','Gecko','Lynx'];nickname.value=a[Math.floor(Math.random()*a.length)]+b[Math.floor(Math.random()*b.length)]+Math.floor(10+Math.random()*90);feedback.textContent='';nickname.focus();});
  nickname.addEventListener('beforeinput',e=>{if(typeof e.data==='string'&&/[^A-Za-z0-9_]/.test(e.data)){e.preventDefault();feedback.textContent='Only English letters, numbers and underscores are allowed. No emojis or symbols.';}});
  nickname.addEventListener('paste',e=>{const value=e.clipboardData?.getData('text');if(typeof value==='string'&&/[^A-Za-z0-9_]/.test(value)){e.preventDefault();feedback.textContent='Only English letters, numbers and underscores are allowed. No emojis or symbols.';}});
  nickname.addEventListener('input',()=>{const value=nickname.value;if(/[^A-Za-z0-9_]/.test(value)){nickname.value=value.replace(/[^A-Za-z0-9_]/g,'');feedback.textContent='Emojis and symbols are not allowed.';return;}feedback.textContent=value.length>=3?window.poolNameError(value):'';});
  // One stable, random ID per completed run, reused for every retry.
  function newRunId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
  function qualifies(score){return score>0&&(board.length<5||score>board[4].score);}
  function begin(){
    generation++;result=null;gameStatus.textContent='';claim.hidden=true;
    active=enabled?{token:generation,startedAt:performance.now(),runId:newRunId()}:null;
  }
  function reset(){generation++;active=null;result=null;gameStatus.textContent='';claim.hidden=true;}
  async function checkResult(auto){
    const r=result;if(!r||r.submitted||r.checking)return;
    r.checking=true;claim.disabled=true;gameStatus.textContent='Checking global leaderboard…';
    try{
      const c=await timeout(client());await timeout(ensureAuth(c));
      const online=await refresh();
      if(result!==r||r.token!==generation)return;
      if(!online)throw new Error('Board unavailable');
      if(!qualifies(r.data.score)){r.qualified=false;gameStatus.textContent='This score did not reach the global top five.';claim.hidden=true;return;}
      r.qualified=true;gameStatus.textContent='You qualify for the global top five!';claim.textContent='Submit high score';claim.hidden=false;if(auto)open('submit');
    }catch(e){if(result===r){r.qualified=false;gameStatus.textContent='Leaderboard unavailable. Your local score is saved; you can retry here.';claim.textContent='Retry online score';claim.hidden=false;}console.warn('Pool leaderboard:',e);}
    finally{r.checking=false;if(result===r)claim.disabled=false;}
  }
  function finish(data){
    if(!enabled||!active)return;
    if(data.score<=0){active=null;gameStatus.textContent='';return;}
    const error=window.poolValidateRun(data,performance.now()-active.startedAt);
    if(error){gameStatus.textContent='This run could not be verified for online submission. Your local score is saved.';console.warn('Pool leaderboard:',error);return;}
    result={...active,data,submitted:false,qualified:false};active=null;checkResult(true);
  }
  claim.addEventListener('click',()=>{if(result?.qualified)open('submit');else checkResult(true);});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!result?.qualified||result.submitted)return;
    const r=result,name=nickname.value,error=window.poolNameError(name)||window.poolValidateRun(r.data,performance.now()-r.startedAt);
    if(error){feedback.textContent=error;return;}
    busy=true;submit.disabled=true;$('poolCloseBoard').disabled=true;feedback.textContent='Submitting…';
    try{
      const c=await timeout(client()),user=await timeout(ensureAuth(c));
      const entryId=user.uid+'_'+r.runId;
      const entryRef=c.firestore.doc(c.collection,entryId);
      const guardRef=c.firestore.doc(c.db,'poolStackSubmissionLimits',user.uid);
      // Recheck cutoff, then atomically create an immutable run and update its private cooldown.
      if(!await refresh())throw new Error('Board unavailable');
      if(result!==r)return;
      const accepted=await c.firestore.runTransaction(c.db,async tx=>{
        const previous=await tx.get(entryRef);
        if(previous.exists())return true; // An earlier retry may already have committed.
        if(!qualifies(r.data.score))return false;
        await tx.get(guardRef); // Concurrent submissions retry if the cooldown document changes.
        tx.set(entryRef,{name,score:r.data.score,ballsDropped:r.data.ballsDropped,achievedAt:c.firestore.serverTimestamp()});
        tx.set(guardRef,{entryId,submittedAt:c.firestore.serverTimestamp()});
        return true;
      });
      if(result!==r)return;
      r.submitted=true;claim.hidden=true;
      if(accepted){
        safeSet('poolStackNickname',name);gameStatus.textContent='Online score saved!';open('board');
        const fresh=await refresh();const rank=fresh?board.findIndex(x=>x.entryId===entryId)+1:0;
        if(result===r&&rank){gameStatus.textContent=`Global rank #${rank} — score submitted!`;if(dialog.open&&mode==='board'){confetti.hidden=false;heading.textContent=`Global Rank #${rank}!`;}}
        else if(result===r&&fresh)gameStatus.textContent='Score saved, but the global top five has changed.';
      }else{gameStatus.textContent='The global top five has changed. This score no longer qualifies.';open('board');}
    }catch(e){feedback.textContent=errorText(e);console.warn('Pool leaderboard:',e);}
    finally{busy=false;submit.disabled=false;$('poolCloseBoard').disabled=false;}
  });
  window.poolLeaderboard={begin,finish,reset,isOpen:()=>dialog.open};
  renderBoard();
})();
