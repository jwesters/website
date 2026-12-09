/* Shared game engine running in a dedicated worker. No DOM rendering or network authority. */
self.TANK_WORKER=true;self.window=self;
const dummy={width:0,height:0,getContext:()=>({})};self.document={getElementById:()=>dummy,createElement:()=>({...dummy})};
self.AudioFX=new Proxy({}, {get:(_,k)=>(...args)=>{if(['fire','blast','reward','win'].includes(k))audio.push([k,args])}});
let audio=[];importScripts('weapons.js','game.js?v=317');
updateUI=()=>{};save=()=>{};record=()=>{};banner=()=>{};speedLabel=()=>{};message=t=>{note=t};showShop=()=>{paused=true};showResults=()=>{paused=true};
let note='',session=0,clock=null,lastTime=0,debt=0,emitted=0,sentRevision=-1,workMs=0;
function snapshot(){let state=S;if(sentRevision===terrainRevision){let {terrain,caves,...rest}=S;state=rest}else sentRevision=terrainRevision;postMessage({session,workMs,S:state,phase,paused,shots,particles,rings,texts,beams,historicTrails,settle,aiClock,deployment,zoneAdvance,turnHits:[...turnHits],terrainRevision,shake,slow,battleSpeed,cpuTurbo,note,audio});audio=[];note='';workMs=0;}
function stop(){if(clock!==null)clearInterval(clock);clock=null;}
function tickWorker(){let now=performance.now();debt=Math.min(.5,debt+(now-lastTime)/1000);lastTime=now;let start=now,steps=0;while(debt>=1/60&&steps<24&&performance.now()-start<25&&!paused){advanceSimulation(1/60);debt-=1/60;steps++;if(phase==='aim'&&human(active()))break;}let done=paused||phase==='aim'&&human(active());workMs+=performance.now()-start;if(done||now-emitted>=40){emitted=now;snapshot()}if(done)stop();}
self.onmessage=e=>{let d=e.data;if(d.type==='stop'){stop();return}if(d.type!=='start')return;stop();session=d.session;({S,phase,shots,particles,rings,texts,beams,historicTrails,settle,aiClock,deployment,zoneAdvance,terrainRevision,shake,slow,battleSpeed,cpuTurbo}=d);turnHits=new Set(d.turnHits||[]);paused=false;audio=[];note='';lastTime=performance.now();debt=0;emitted=0;workMs=0;sentRevision=-1;clock=setInterval(tickWorker,16);};
