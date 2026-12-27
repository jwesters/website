'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),renderer=new Renderer(canvas),mini=$('minimap'),mc=mini.getContext('2d');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),angleLerp=(a,b,t)=>a+wrap(b-a)*t;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('skate-free:'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('skate-free:'+k,JSON.stringify(v))}catch{}},fmt=n=>Math.round(n).toLocaleString(),clock=n=>Math.floor(Math.max(0,n)/60)+':'+String(Math.floor(Math.max(0,n)%60)).padStart(2,'0');
const hash=s=>{let h=2166136261;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0},rand=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const runId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),today=()=>Math.floor(Date.now()/86400000).toString(),dayLabel=d=>new Date(+d*86400000).toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
const modeNames={score:'Score Attack',free:'Free Skate',challenge:'Challenge',daily:'Daily Challenge'},parks=[
{name:'Harbour Plaza',ground:'#b6c1bd',tile:'#acb9b5',ramp:'#7f9698',accent:'#eabd67',sky:'#a4c9d7',building:'#75919c',grass:'#5e8b7a'},
{name:'Schoolyard',ground:'#b1bcb6',tile:'#a4b0a9',ramp:'#a9825e',accent:'#ecbd64',sky:'#bed6e0',building:'#b58266',grass:'#759d68'},
{name:'Warehouse',ground:'#879297',tile:'#7e898e',ramp:'#a0a9af',accent:'#e2b353',sky:'#83959e',building:'#4f5c66',grass:'#52686a'},
{name:'Concrete Bowl',ground:'#c5c1b5',tile:'#bdb9ae',ramp:'#a7b1b0',accent:'#58aeb4',sky:'#b1cdd3',building:'#8eaaa9',grass:'#8f9d77'},
{name:'Sunset Park',ground:'#cbb5a5',tile:'#c1ab9d',ramp:'#c69b75',accent:'#eeab52',sky:'#eab4a4',building:'#9b7882',grass:'#84a178'}];
const goals=[{label:'Street Session',score:6500,tricks:6,grind:8,manual:4},{label:'Rail Jam',score:4500,tricks:4,grind:14,manual:5},{label:'Air Show',score:8500,tricks:10,grind:5,manual:3}];
let config={graphics:'modern',camera:'chase',music:true,sfx:true,track:0,...read('settings',{})},mode='score',phase='menu',run=null,preview=null,dialogOrigin='menu',touchDevice=matchMedia('(pointer:coarse)').matches,keys=new Set(),pointer={active:false,x:0,y:0,jx:0,jy:0,grab:false,grind:false,manual:false},jumpRequest=false,cam=null,last=0,acc=0,hudTick=0;
const music=new Audio();music.preload='none';music.volume=.32;let track=-1,sounds={};const rolling=new Audio('assets/audio/roll.wav');rolling.loop=true;rolling.preload='none';let rollingPlaying=false;
function playMusic(reset=false){if(!config.music||phase!=='play'){music.pause();return}let n=config.track?config.track-1:track<0?Math.floor(Math.random()*6):track;if(n!==track||reset||!music.getAttribute('src')){track=n;music.src='assets/audio/music-'+(n+1)+'.mp3'}music.play().catch(()=>{})}
music.addEventListener('ended',()=>{if(!config.track)track=(track+1)%6;playMusic(true)});
function fx(k){if(!config.sfx)return;let a=sounds[k]||(sounds[k]=new Audio('assets/audio/'+k+'.wav'));a.volume=k==='grind'?.28:.6;a.currentTime=0;a.play().catch(()=>{})}
function updateRoll(){let active=!!(config.sfx&&phase==='play'&&run&&!run.air&&!run.grind&&!run.stun&&run.speed>1);if(active){rolling.volume=clamp(run.speed/50,.025,.25);rolling.playbackRate=clamp(.6+run.speed/18,.7,1.4);if(!rollingPlaying){rollingPlaying=true;rolling.play().catch(()=>{})}}else if(rollingPlaying){rolling.pause();rollingPlaying=false}}
function resize(){renderer.resize(config.graphics==='pixel');renderDirty=true}addEventListener('resize',resize);resize();
function local(x,z,o){let a=x-o.x,b=z-o.z,c=Math.cos(o.rot),s=Math.sin(o.rot);return [a*c-b*s,a*s+b*c]}
function world(x,y,z,o){return transform([x,y,z],[o.x,0,o.z],o.rot)}
function rampProfile(r,t){t=clamp(t,0,1);if(!r.curve)return r.h*t;let n=9,k=Math.min(n-1,Math.floor(t*n)),a=k/n,b=(k+1)/n;return r.h*lerp(a*a,b*b,(t-a)*n)}
function rampHeight(r,x,z){let [a,b]=local(x,z,r);if(Math.abs(a)>r.w/2||Math.abs(b)>r.l/2)return null;let t=clamp((b+r.l/2)/r.l,0,1);return rampProfile(r,t)}
function makePark(index,seed,procedural=false){
 let theme=parks[index],rng=rand(seed),mesh=new Mesh(),ramps=[],rails=[],blocks=[],posts=[],occupied=[],size=48;
 function footprint(x,z,w,l,rot){return {x,z,w,l,rot,ux:Math.cos(rot),uz:-Math.sin(rot),vx:Math.sin(rot),vz:Math.cos(rot)}}
 function overlaps(a,b,pad=.35){let dx=b.x-a.x,dz=b.z-a.z;for(let [x,z] of [[a.ux,a.uz],[a.vx,a.vz],[b.ux,b.uz],[b.vx,b.vz]]){let ra=(a.w/2)*Math.abs(a.ux*x+a.uz*z)+(a.l/2)*Math.abs(a.vx*x+a.vz*z),rb=(b.w/2)*Math.abs(b.ux*x+b.uz*z)+(b.l/2)*Math.abs(b.vx*x+b.vz*z);if(Math.abs(dx*x+dz*z)>=ra+rb+pad)return false}return true}
 function place(x,z,w,l,rot){let a=footprint(x,z,w,l,rot);for(let ring=0;ring<=5;ring++){let count=ring?12:1;for(let i=0;i<count;i++){let t=i*TAU/count,c={...a,x:x+Math.cos(t)*ring*2.2,z:z+Math.sin(t)*ring*2.2},ex=Math.abs(c.ux)*w/2+Math.abs(c.vx)*l/2,ez=Math.abs(c.uz)*w/2+Math.abs(c.vz)*l/2;if(Math.abs(c.x)+ex>44||Math.abs(c.z)+ez>44||occupied.some(b=>overlaps(c,b)))continue;occupied.push(c);return c}}return null}

 // Ground extends beyond the playable park so the chase camera never sees a floating world.
 mesh.quad([-160,-.045,-160],[-160,-.045,160],[160,-.045,160],[160,-.045,-160],theme.grass,false);
 // tiled concrete with painted boundary and patches of greenery.
 for(let x=-size;x<size;x+=8)for(let z=-size;z<size;z+=8){mesh.quad([x,0,z],[x,0,z+8],[x+8,0,z+8],[x+8,0,z],(Math.floor(x/8)+Math.floor(z/8))%2?theme.ground:theme.tile,false)}
 for(let x=-44;x<=44;x+=8){for(let z=-44;z<=44;z+=8)mesh.quad([x-.025,.009,z-4],[x-.025,.009,z+4],[x+.025,.009,z+4],[x+.025,.009,z-4],'#9aa8a0',false)}
 for(let t of [-size,size]){mesh.box(t,-.05,0,.17,.09,96,theme.accent);mesh.box(0,-.05,t,96,.09,.17,theme.accent);mesh.box(t,.01,0,.7,.7,96,'#647c7d',0,'#a7b4ac');mesh.box(0,.01,t,96,.7,.7,'#647c7d',0,'#a7b4ac')}
 function rail(x,z,l,rot,h=.75,kind='rail'){if(kind==='rail'){let p=place(x,z,.62,l,rot);if(!p)return null;x=p.x;z=p.z}let a=world(0,h,-l/2,{x,z,rot}),b=world(0,h,l/2,{x,z,rot}),r={x,z,l,rot,h,a,b,kind};rails.push(r);if(kind==='rail'){mesh.cyl(a,b,.078,'#e3e5db',8);mesh.box(x,.008,z,.20,.014,l,'#85938d',rot);for(let t of [-.42,.42]){let p=world(0,0,l*t,r);mesh.cyl(p,[p[0],h,p[2]],.065,'#43575d');mesh.box(p[0],.01,p[2],.55,.07,.48,'#657d7d',rot)}}return r}
 function ramp(x,z,w,l,h,rot,curve=false){let p=place(x,z,w,l,rot);if(!p)return null;x=p.x;z=p.z;let r={x,z,w,l,h,rot,curve};ramps.push(r);let steps=curve?9:1;for(let i=0;i<steps;i++){let t=i/steps,u=(i+1)/steps,a=-l/2+t*l,b=-l/2+u*l,ha=h*(curve?t*t:t),hb=h*(curve?u*u:u);let P=(x,y,z)=>world(x,y,z,r);mesh.quad(P(-w/2,ha,a),P(-w/2,hb,b),P(w/2,hb,b),P(w/2,ha,a),theme.ramp);for(let s of [-1,1])mesh.quad(P(s*w/2,0,a),P(s*w/2,0,b),P(s*w/2,hb,b),P(s*w/2,ha,a),'#617b80');}mesh.quad(world(-w/2,0,l/2,r),world(w/2,0,l/2,r),world(w/2,h,l/2,r),world(-w/2,h,l/2,r),'#5d7379');mesh.cyl(world(-w/2,h,l/2,r),world(w/2,h,l/2,r),.075,theme.accent);for(let side of [-1,1]){let a=side*(w/2-.12);for(let k=0;k<steps;k++){let t=k/steps,u=(k+1)/steps,ha=h*(curve?t*t:t)+.018,hb=h*(curve?u*u:u)+.018;mesh.quad(world(a-.045,ha,-l/2+t*l,r),world(a-.045,hb,-l/2+u*l,r),world(a+.045,hb,-l/2+u*l,r),world(a+.045,ha,-l/2+t*l,r),theme.accent,false)}}return r}
 function ledge(x,z,l,rot,h=.65,kind='ledge'){let w=kind==='bench'?1:1.75,p=place(x,z,w,l,rot);if(!p)return null;x=p.x;z=p.z;mesh.box(x,0,z,w,h,l,kind==='bench'?'#866b55':'#778a89',rot,kind==='bench'?'#be986d':'#ccd1c8');blocks.push({x,z,w,l,rot,h});rail(x,z,l,rot,h,kind);mesh.cyl(world(-w/2,h,-l/2,{x,z,rot}),world(-w/2,h,l/2,{x,z,rot}),.045,'#d7e1da')}
 // Clear spawn avenue. An obvious straight rail and launch ramp ahead.
 rail(0,9,8,0,.65);for(let z of [-2,1,3]){mesh.quad([-.36,.018,z-.5],[-.36,.018,z+.1],[.36,.018,z+.1],[.36,.018,z-.5],theme.accent,false);mesh.tri([-.7,.018,z+.05],[0,.018,z+.85],[.7,.018,z+.05],theme.accent,false)}ramp(-7,5,4.8,5,1.35,0);ramp(7,5,4,5,1.5,0);
 ledge(-15,18,8,Math.PI/2,.52,'bench');ledge(index===1?15.5:11,18,9,0,.7);
 // Themed fixed layouts, with optional deterministic procedural rearrangement.
 let cells=[[-27,-23],[0,-28],[26,-24],[-27,0],[25,0],[-27,25],[0,30],[27,26]];
 cells.forEach(([cx,cz],i)=>{if(procedural){cx+=(rng()-.5)*5;cz+=(rng()-.5)*5}cx=clamp(cx,-30,30);cz=clamp(cz,-30,30);let rot=procedural?Math.floor(rng()*4)*Math.PI/2:((i+index)%4)*Math.PI/2;
 let kind=(i+index*2)%4;
 if(kind===0){ramp(cx,cz,6,7,2.15,rot,true);ramp(cx+Math.sin(rot)*-10,cz+Math.cos(rot)*-10,6,7,2.15,rot+Math.PI,true)}
 else if(kind===1){rail(cx,cz,12,rot,.8);rail(cx+Math.cos(rot)*4,cz-Math.sin(rot)*4,8,rot,.58)}
 else if(kind===2){ledge(cx,cz,10,rot,.85);ramp(cx+Math.cos(rot)*-6,cz+Math.sin(rot)*6,4,5,1.3,index===3&&i===4?rot+Math.PI:rot)}
 else{ramp(cx,cz,7,6,1.6,rot);ledge(cx+Math.sin(rot)*7,cz+Math.cos(rot)*7,7,rot,.68,'bench')}
 });
 // Concrete Bowl features a curved U-section with automatic lip launches.
 if(index===3){ramp(-15,-7,8,6,2.4,-Math.PI/2,true);ramp(15,-7,8,6,2.4,Math.PI/2,true)}
 // Distinct scenery outside skateable boundaries; original park geometry.
 for(let i=0;i<12;i++){let side=i%4,n=Math.floor(i/4),x=side<2?(side?57:-57):-32+n*32,z=side>=2?(side===2?57:-57):-32+n*32;
 if(index===4||index===3){mesh.box(x,0,z,14,.24,13,theme.grass);for(let j=0;j<3;j++){let tx=x-4+j*4,tz=z+(rng()-.5)*4;mesh.cyl([tx,0,tz],[tx,5,tz],.22,'#715a49');mesh.sphere([tx,5,tz],2.15,'#6e9672',1,1.15,1)}}
 else{let h=index===2?10:9+rng()*11;mesh.box(x,0,z,19,h,12,theme.building,0,'#677e82');for(let j=0;j<4;j++)for(let k=0;k<3;k++){let wx=x-6+j*4,wy=2+k*3.1;mesh.box(wx,wy,z-6.025,2,1.75,.07,'#394f60');mesh.box(wx,wy+.1,z-6.08,1.7,1.55,.02,'#a7c2c3');mesh.box(wx,wy,z+6.03,2,1.75,.07,'#506b77')}mesh.box(x,0,z-6.09,3.2,2.6,.13,'#415662');mesh.box(x,h-.35,z,19.25,.38,12.25,'#a7bbbc');if(index===2)mesh.box(x,1,z-6.12,5,5,.13,'#a07854')}
 }
 for(let i=0;i<8;i++){let x=-43+i*12,z=43;if(occupied.some(b=>overlaps(footprint(x,z,.55,.55,0),b)))continue;posts.push({x,z,w:.20,l:.20,h:5,rot:0});mesh.cyl([x,0,z],[x,5,z],.075,'#526767');mesh.box(x,4.85,z,.9,.2,.38,'#394f58',0,'#f6df9f')}
 // court markings and park accents
 for(let i=0;i<4;i++){let x=-18+i*12;mesh.box(x,.011,-16,.16,.014,8,'#e7e1c8');mesh.box(x,.011,-12,3,.014,.16,'#e7e1c8')}
 let park={mesh,ramps,rails,blocks,posts,occupied,index,theme,seed,size};park.solids=buildSolids(park);return park;
}
function init(m,index,diff,id,day,ranked,procedural=false){let seed= m==='daily'?hash('SkateFreeDaily:'+day):procedural?hash(id):hash('Park:'+index);if(m==='daily'){index=seed%parks.length;procedural=true;diff='Normal'}let park=makePark(index,seed,procedural),goal=goals[seed%goals.length];return{mode:m,diff,id,day,daily:m==='daily',ranked,park,goal,elapsed:0,limit:m==='free'?Infinity:m==='challenge'?180:120,x:0,z:-11,y:0,vy:0,heading:0,speed:3.5,turnRate:0,lean:0,pitch:0,landPulse:0,air:false,airTime:0,airDuration:0,ground:0,grind:null,manual:false,manualSec:0,grindSec:0,grindTick:0,manualTick:0,score:0,pending:0,mult:0,comboNames:[],repeat:{},window:0,tricks:0,bails:0,bestCombo:0,flip:0,shuv:0,spin:0,grabTime:0,stun:0,notice:'',noticeUntil:0,finished:false,grindCooldown:0,lastRamp:null,lastGrind:null,completed:false}}
function setupScene(r){renderer.fog=rgb(r.park.theme.sky);renderer.setStatic(r.park.mesh);cam=null;renderDirty=true}
function resetInput(){keys.clear();pointer.active=false;pointer.source='keyboard';pointer.mx=pointer.my=0;pointer.jx=pointer.jy=0;pointer.grab=pointer.grind=pointer.manual=false;jumpRequest=false;$('stick').firstElementChild.style.transform='';document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
function start(m=mode,id=runId(),day=today(),ranked=false){let choice=$('park').value,index=choice==='random'?hash(id)%parks.length:Number(choice);run=init(m,index,$('difficulty').value,id,day,ranked,choice==='random');setupScene(run);phase='play';$('overlay').hidden=true;$('hud').hidden=false;mini.hidden=false;$('touch').hidden=!touchDevice;resetInput();$('modeText').textContent=modeNames[m];$('parkText').textContent=run.park.theme.name;updateHUD();playMusic();toast('GO!',1)}
// Rotate and push independently. One deliberate air input requests one complete
// trick, instead of continuously accumulating a partial rotation until landing.
const TRICK_DURATION={flip:.34,shuv:.29,spin:.40,combo:.40};
const GRAB_MOVES={
 nose:{name:'Nosegrab',hand:1,target:[0,.18,.43],pitch:-.12,bank:0},
 tail:{name:'Tailgrab',hand:-1,target:[0,.18,-.43],pitch:.12,bank:0},
 indy:{name:'Indy Grab',hand:1,target:[.15,.20,.05],pitch:0,bank:.20},
 melon:{name:'Melon Grab',hand:-1,target:[-.15,.21,-.06],pitch:0,bank:-.20},
 method:{name:'Method Grab',hand:-1,target:[-.16,.26,-.20],pitch:.16,bank:-.28},
 stalefish:{name:'Stalefish Grab',hand:1,target:[-.14,.23,-.15],pitch:.08,bank:.20}
};
const GRIND_MOVES={left:{name:'Boardslide',yaw:Math.PI/2,pitch:0,score:210},right:{name:'Lipslide',yaw:-Math.PI/2,pitch:0,score:225},up:{name:'Nosegrind',yaw:0,pitch:.24,score:220},down:{name:'5-0 Grind',yaw:0,pitch:-.24,score:220}};
function axis(v){return Math.abs(v)<.16?0:Math.sign(v)*((Math.abs(v)-.16)/.84)}
function controlSource(source){if(pointer.source!==source){pointer.source=source;pointer.active=source==='mouse';if(source!=='mouse'){pointer.mx=pointer.my=0}}}
function controls(){let x=(keys.has('d')||keys.has('ArrowRight')?1:0)-(keys.has('a')||keys.has('ArrowLeft')?1:0),y=(keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0);
 if(x||y)controlSource('keyboard');
 if(pointer.source==='mouse'&&pointer.active){x=axis(pointer.mx||0);y=axis(pointer.my||0)}
 else if(pointer.source==='touch'){x=axis(pointer.jx);y=axis(pointer.jy)}
 return{x,y,grab:keys.has('Shift')||pointer.grab,grind:keys.has('e')||pointer.grind,manual:keys.has('q')||pointer.manual};
}
addEventListener('keydown',e=>{if(e.target?.matches('input,select'))return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape'].includes(k))e.preventDefault();if(k==='Escape'&&!e.repeat){if(phase==='play')pause();else if(phase==='pause')resume();else if(phase==='dialog')closeDialog();else if(phase==='result')mainMenu();return}if(k==='c'&&!e.repeat&&phase==='play'){config.camera=config.camera==='chase'?'overhead':'chase';save('settings',config);cam=null}if(phase==='play'&&['a','d','w','s','ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','e','q','Shift'].includes(k))controlSource('keyboard');keys.add(k);if(k===' '&&!e.repeat&&phase==='play')jumpRequest=true});
addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));addEventListener('blur',()=>{if(phase==='play')pause();resetInput()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointermove',e=>{if(phase==='play'&&e.pointerType==='mouse'){if(Math.abs(e.movementX||0)+Math.abs(e.movementY||0)<1&&pointer.source!=='mouse')return;controlSource('mouse');pointer.active=true;pointer.x=e.clientX;pointer.y=e.clientY;const b=canvas.getBoundingClientRect();pointer.mx=clamp((pointer.x-b.left-b.width*.5)/(b.width*.32),-1,1);pointer.my=clamp((b.top+b.height*.52-pointer.y)/(b.height*.34),-1,1)}});canvas.addEventListener('pointerdown',e=>{if(phase!=='play'||e.pointerType==='touch')return;e.preventDefault();if(e.button===0){jumpRequest=true;if(pointer.source==='mouse'){pointer.x=e.clientX;pointer.y=e.clientY}};if(e.button===2)pointer.grab=pointer.grind=true;if(e.button===1)pointer.manual=true});addEventListener('pointerup',e=>{if(e.button===2)pointer.grab=pointer.grind=false;if(e.button===1)pointer.manual=false});
$('stick').addEventListener('pointerdown',e=>{e.preventDefault();$('stick').setPointerCapture(e.pointerId);steerStick(e)});$('stick').addEventListener('pointermove',e=>{if(e.buttons||$('stick').hasPointerCapture(e.pointerId))steerStick(e)});function steerStick(e){let b=$('stick').getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,r=b.width*.35,s=Math.min(1,r/(Math.hypot(x,y)||1));controlSource('touch');pointer.jx=x*s/r;pointer.jy=-y*s/r;$('stick').firstElementChild.style.transform='translate('+x*s+'px,'+y*s+'px)'}for(let k of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(k,()=>{pointer.jx=pointer.jy=0;$('stick').firstElementChild.style.transform=''});
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();controlSource('touch');jumpRequest=true});for(let k of ['grab','grind','manual']){let b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);controlSource('touch');pointer[k]=true;b.classList.add('held')});for(let event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{pointer[k]=false;b.classList.remove('held')})}
function toast(s,t=1.3){if(run){run.notice=s;run.noticeUntil=run.elapsed+t}$('toast').textContent=s}
function addTrick(r,name,base){let reps=r.repeat[name]||0;r.repeat[name]=reps+1;let value=Math.max(10,Math.round(base*Math.max(.18,Math.pow(.72,reps))));r.pending+=value;r.mult=Math.min(12,r.mult+1);r.comboNames.push(name);if(r.comboNames.length>5)r.comboNames.shift();r.window=1.05;return value}
function bank(r){if(!r.pending)return;let pts=Math.min(300000,Math.round(r.pending*Math.max(1,r.mult)));r.score+=pts;r.bestCombo=Math.max(r.bestCombo,pts);r.pending=0;r.mult=0;r.comboNames=[];r.repeat={};r.window=0;toast('+'+fmt(pts)+' BANKED',1.1);fx('bank')}
function loseCombo(r){r.pending=r.mult=r.window=0;r.comboNames=[];r.repeat={}}
function groundAt(r,x,z){let h=0,ramp=null,block=null;for(let o of r.park.ramps){let y=rampHeight(o,x,z);if(y!==null&&y>=h){h=y;ramp=o;block=null}}for(let o of r.park.blocks){let [a,b]=local(x,z,o);if(Math.abs(a)<=o.w/2&&Math.abs(b)<=o.l/2&&o.h>h){h=o.h;block=o;ramp=null}}return{h,ramp,block}}
// One collision description for the visible park, the rider and the camera.
// Each ramp surface is the same 1/9-step plane used by its mesh.
function buildSolids(park){
 const out=[];
 const add=(o,kind='box',lo=-.02,hi=o.h,z0=-o.l/2,z1=o.l/2,slope=0,intercept=hi)=>{let s={x:o.x,z:o.z,rot:o.rot,w:o.w,l:o.l,lo,hi,z0,z1,slope,intercept,kind,source:o};s.c=Math.cos(s.rot);s.s=Math.sin(s.rot);let mid=(z0+z1)*.5;s.cx=s.x+s.s*mid;s.cz=s.z+s.c*mid;s.ex=Math.abs(s.c)*s.w/2+Math.abs(s.s)*(z1-z0)/2;s.ez=Math.abs(s.s)*s.w/2+Math.abs(s.c)*(z1-z0)/2;out.push(s)};
 for(let r of park.ramps){let n=r.curve?9:1;for(let k=0;k<n;k++){let a=-r.l/2+k*r.l/n,b=a+r.l/n,ha=rampProfile(r,k/n),hb=rampProfile(r,(k+1)/n),slope=(hb-ha)/(b-a);add(r,'ramp',-.02,hb,a,b,slope,ha-slope*a)}}
 for(let b of park.blocks)add(b,'block');
 for(let p of park.posts)add(p,'post');
 for(let r of park.rails)if(r.kind==='rail'){
  add({...r,w:.156},'rail',r.h-.078,r.h+.078);out[out.length-1].rail=r;for(let t of [-.42,.42]){let a=world(0,0,r.l*t,r);add({x:a[0],z:a[2],rot:r.rot,w:.16,l:.16,h:r.h},'railpost',0,r.h);out[out.length-1].rail=r}
 }
 // The camera must never cross the perimeter or enter a light pole.
 for(let d of [-park.size,park.size]){add({x:d,z:0,w:.7,l:96,h:.72,rot:0},'wall');add({x:0,z:d,w:96,l:.7,h:.72,rot:0},'wall')}
 return out;
}
// Clip a segment against an inflated convex volume. Ramps are convex wedge
// slices, not just tall rectangular boxes; an inflated slope plane accounts
// for camera radius at the visible surface.
function solidHit(s,a,b,pad=.2){
 if(Math.max(a[0],b[0])<s.cx-s.ex-pad||Math.min(a[0],b[0])>s.cx+s.ex+pad||Math.max(a[2],b[2])<s.cz-s.ez-pad||Math.min(a[2],b[2])>s.cz+s.ez+pad||Math.min(a[1],b[1])>s.hi+pad*1.6||Math.max(a[1],b[1])<s.lo-pad)return null;
 let X=a[0]-s.x,Z=a[2]-s.z,dx=b[0]-a[0],dz=b[2]-a[2],x=X*s.c-Z*s.s,z=X*s.s+Z*s.c,u=dx*s.c-dz*s.s,v=dx*s.s+dz*s.c,y=a[1],dy=b[1]-y,t0=0,t1=1;
 function plane(o,d,limit){if(Math.abs(d)<1e-9)return o<=limit;let t=(limit-o)/d;if(d>0)t1=Math.min(t1,t);else t0=Math.max(t0,t);return t0<=t1}
 if(!plane(x,u,s.w/2+pad)||!plane(-x,-u,s.w/2+pad)||!plane(z,v,s.z1+pad)||!plane(-z,-v,-s.z0+pad)||!plane(-y,-dy,-s.lo+pad)||!plane(y-s.slope*z,dy-s.slope*v,s.intercept+pad*Math.hypot(1,s.slope)))return null;
 return t1>=0&&t0<=1?{t:Math.max(0,t0),exit:Math.min(1,t1),solid:s}:null;
}
function tracePark(park,a,b,pad=.2,filter=null){let nearest=null;for(let s of park.solids){if(Math.max(a[0],b[0])<s.cx-s.ex-pad||Math.min(a[0],b[0])>s.cx+s.ex+pad||Math.max(a[2],b[2])<s.cz-s.ez-pad||Math.min(a[2],b[2])>s.cz+s.ez+pad||Math.min(a[1],b[1])>s.hi+pad*1.6||Math.max(a[1],b[1])<s.lo-pad)continue;if(filter&&!filter(s))continue;let hit=solidHit(s,a,b,pad);if(hit&&(!nearest||hit.t<nearest.t))nearest=hit}return nearest}
function pointBlocked(park,p,pad=.20){return !!tracePark(park,p,p,pad)}
// Footprint-aware rider collision. A board has length: a centre-only query
// permits its nose, wheels and rider to intersect a rail or a vertical wall.
function riderCollision(r,x0,z0,y0,x1,z1,y1,{ignore=null}={}){
 const f=[Math.sin(r.heading),Math.cos(r.heading)],delta=Math.hypot(x1-x0,z1-z0),pad=.22;
 if(delta<1e-6)return null;
 let best=null;
 const exclude=s=>{
  if(r.grindCooldown>0&&r.lastGrind&&(r.exitSlide||y0>=r.lastGrind.h-.12)&&(s.rail===r.lastGrind||s.kind==='block'&&s.source.x===r.lastGrind.x&&s.source.z===r.lastGrind.z))return false;
  if(ignore&&(s.source===ignore||s.rail===ignore||s.kind==='block'&&s.source.x===ignore.x&&s.source.z===ignore.z))return false;
  if(r.grind||r.catchRail){const q=(r.grind||r.catchRail).rail;if(s.kind==='railpost'||s.kind==='rail'||s.kind==='block'){if(Math.hypot(s.source.x-q.x,s.source.z-q.z)<q.l*.55)return false}}
  return true
 };
 // The ramp wedges are solid scenery, but their upper face is a continuous
 // rideable surface. Classify contact at the BOARD CENTRE before testing
 // individual wheels; comparing an uphill nose to centre height caused
 // false wall hits on every steep section of the transition.
 const rideable=new Set();
 for(let o of r.park.ramps){
  const [u0,v0]=local(x0,z0,o),[u1,v1]=local(x1,z1,o);
  const hw=o.w/2,hl=o.l/2,top=v=>rampProfile(o,(v+hl)/o.l);
  if(Math.abs(u0)<=hw+1e-6&&Math.abs(v0)<=hl+1e-6&&y0>=top(v0)-.10){rideable.add(o);continue}
  // Test the actual rectangle entry, with the board nose's reach. This
  // permits approaching the low end but does not turn a tall back wall
  // or side face into a magically rideable surface.
  const du=u1-u0,dv=v1-v0,reach=1+.62/Math.max(delta,.001);
  let t0=0,t1=reach;
  const clip=(a,d,m)=>{if(Math.abs(d)<1e-9)return Math.abs(a)<=m;let l=(-m-a)/d,h=(m-a)/d;if(l>h)[l,h]=[h,l];t0=Math.max(t0,l);t1=Math.min(t1,h);return t0<=t1};
  if(!clip(u0,du,hw)||!clip(v0,dv,hl)||t1<0||t0>reach)continue;
  const entryV=v0+dv*t0,entryH=top(entryV);
  const yEntry=lerp(y0,y1,clamp(t0,0,1));
  if(entryV<=-hl+.035||yEntry>=entryH-.10)rideable.add(o);
 }
 // Sample the nose and tail independently, with a thin capsule safety margin.
 for(let k of [-.39,0,.39]){
  const a=[x0+f[0]*k,y0+.20,z0+f[1]*k],b=[x1+f[0]*k,y1+.20,z1+f[1]*k];
  const hit=tracePark(r.park,a,b,pad,s=>{
   if(!exclude(s)||s.kind==='wall')return false;
   // Wheels may touch the top of rideable surfaces. Block a high side, not the
   // sloping entry or a legitimate descending landing onto the top.
   if(s.kind==='ramp'&&rideable.has(s.source))return false;
   if(s.kind==='ramp'||s.kind==='block'){
    const h0=groundAt(r,a[0],a[2]).h,h1=groundAt(r,b[0],b[2]).h;
    if(Math.min(y0,y1)>=s.hi-.08)return false;
    if(r.air&&y0>=h1-.05&&r.vy<=0)return false;
    // Already on a ledge/ramp: do not collide with the surface beneath us.
    if(h0<=y0+.12&&h1<=y1+.12)return false;
   }
   return true
  });
  if(hit&&(!best||hit.t<best.t))best=hit
 }
 return best;
}
function collisionRecover(r,x,z,heading){r.x=x;r.z=z;r.heading=wrap(heading+Math.PI*.86);r.prev=null;wipeout(r)}
// Articulated position-based dynamics. Every joint has mass, velocity and a
// spherical contact radius; distance constraints preserve bone lengths.
function makeRagdoll(r){
 const h=r.heading,side=r.bails%2?1:-1,origin=[r.x,Math.max(r.y,groundAt(r,r.x,r.z).h)+.025,r.z];
 const speed=clamp(r.speed*.53,1.4,6.4),direction=yawPoint([0,0,1],h),cross=yawPoint([1,0,0],h);
 const q={nodes:[],links:[],body:{},board:[],age:0,heading:h};
 const add=(xyz,rad,mass,velocity)=>{
  const p=transform(xyz,origin,h),i=q.nodes.length;
  q.nodes.push({p,prev:p.slice(),v:velocity,r:rad,w:1/mass,contact:null});return i
 };
 const velocity=(xyz,board=false)=>{
  const v=board?V.add(V.mul(direction,speed*.83),V.mul(cross,-side*2.1)):V.add(V.mul(direction,speed*.88),V.mul(cross,side*.65));
  // Different initial velocities at different heights create a tumble.
  const spin=board?V.cross([side*2.8,2.2,4.2],xyz):V.cross([4.8,side*.65,side*2.2],[xyz[0],xyz[1]-.83,xyz[2]]);
  return V.add(V.add(v,yawPoint(spin,h)),[0,board?1.45:clamp(r.vy*.42+.8,.13,2.4),0])
 };
 const body=(name,xyz,rad,mass)=>q.body[name]=add(xyz,rad,mass,velocity(xyz));
 body('head',[-.025,1.48,.035],.18,.8);
 body('pelvis',[-.035,.80,0],.20,1.7);body('chest',[-.035,1.08,0],.245,1.7);
 for(let k of [-1,1]){
  body('hip'+k,[-.035,.76,k*.13],.14,1.8);
  body('shoulder'+k,[-.01,1.14,k*.20],.13,1.65);
  body('elbow'+k,[.035,.99,k*.36],.085,.6);
  body('hand'+k,[.11,.97,k*.43],.078,.42);
  body('knee'+k,[.09,.51,k*.26],.105,.85);
  body('foot'+k,[0,.21,k*.27],.115,.65)
 }
 const link=(a,b,minOnly=false,factor=1)=>{
  q.links.push({a,b,len:Math.hypot(...V.sub(q.nodes[a].p,q.nodes[b].p))*factor,minOnly})
 };
 const b=q.body,torso=[b['hip-1'],b.hip1,b['shoulder-1'],b.shoulder1,b.pelvis,b.chest];
 for(let i=0;i<torso.length;i++)for(let j=i+1;j<torso.length;j++)link(torso[i],torso[j]);
 for(let k of [-1,1]){
  link(b.head,b['shoulder'+k]);link(b['shoulder'+k],b['elbow'+k]);link(b['elbow'+k],b['hand'+k]);
  link(b['hip'+k],b['knee'+k]);link(b['knee'+k],b['foot'+k]);
  // Prevent knees/elbows from folding through the torso or doubling back.
  link(b['hip'+k],b['foot'+k],true,.45);link(b['shoulder'+k],b['hand'+k],true,.42)
 }
 // Five points and all pairwise distances form a rigid deck. The fifth point
 // provides a mid-deck contact, while the corners can bounce and roll.
 const coords=[[-.20,.115,-.46],[.20,.115,-.46],[-.20,.115,.46],[.20,.115,.46],[0,.115,0]];
 for(let p of coords)q.board.push(add(p,.13,.8,velocity([p[0],0,p[2]],true)));
 for(let i=0;i<q.board.length;i++)for(let j=i+1;j<q.board.length;j++)link(q.board[i],q.board[j]);
 // Non-adjacent body and deck particles can bump into one another.
 q.contacts=[];const connected=new Set(q.links.map(l=>l.a+':'+l.b).concat(q.links.map(l=>l.b+':'+l.a)));
 for(let i=0;i<q.nodes.length;i++)for(let j=i+1;j<q.nodes.length;j++){
  if(connected.has(i+':'+j))continue;
  let a=q.nodes[i],b=q.nodes[j],radius=(a.r+b.r)*.72;
  if(Math.hypot(...V.sub(a.p,b.p))<radius*.85)continue;
  q.contacts.push([i,j,radius])
 }
 q.near=r.park.solids.filter(s=>Math.abs(s.cx-r.x)<s.ex+9&&Math.abs(s.cz-r.z)<s.ez+9&&s.kind!=='ramp');
 q.ramps=r.park.ramps.filter(s=>Math.hypot(s.x-r.x,s.z-r.z)<Math.hypot(s.w,s.l)/2+9);
 return q
}
function dollContact(n,normal,depth){
 if(depth<=0)return;
 n.p=V.add(n.p,V.mul(normal,depth+.0005));
 if(!n.contact||normal[1]>n.contact[1]||normal[1]<.2&&n.contact[1]<.2)n.contact=normal
}
// Project a sphere out of an extruded polygon. For a ramp use its single
// continuous profile, rather than the internal faces between mesh slices.
function dollVolume(n,o,kind){
 let p=n.p,rad=n.r,c=kind==='ramp'?Math.cos(o.rot):o.c,s=kind==='ramp'?Math.sin(o.rot):o.s;
 let X=p[0]-o.x,Z=p[2]-o.z,x=X*c-Z*s,z=X*s+Z*c,hw=o.w/2,z0=kind==='ramp'?-o.l/2:o.z0,z1=kind==='ramp'?o.l/2:o.z1;
 if(Math.abs(x)>hw+rad||z<z0-rad||z>z1+rad)return;
 let slope=0,top=o.hi,low=o.lo;
 if(kind==='ramp'){
  const u=clamp((z-z0)/o.l,0,1),k=Math.min(8,Math.floor(u*9));
  slope=o.curve?o.h*(2*k+1)/(9*o.l):o.h/o.l;
  top=rampProfile(o,u)+(z<z0?(z-z0)*slope:z>z1?(z-z1)*slope:0);low=-.02
 }
 const norm=Math.hypot(1,slope);
 const planes=[[hw+rad-x,[c,0,-s]],[hw+rad+x,[-c,0,s]],[z1+rad-z,[s,0,c]],[z-z0+rad,[-s,0,-c]],[(top-p[1])/norm+rad,[-s*slope/norm,1/norm,-c*slope/norm]]];
 if(kind!=='ramp'&&low>.08)planes.push([p[1]-low+rad,[0,-1,0]]);
 if(p[1]<low-rad||planes.some(v=>v[0]<=0))return;
 let best=planes.reduce((a,b)=>b[0]<a[0]?b:a);
 dollContact(n,best[1],best[0])
}
function solveDollContact(n,q,park){
 let e=park.size-.36-n.r;
 if(n.p[0]>e)dollContact(n,[-1,0,0],n.p[0]-e);
 if(n.p[0]<-e)dollContact(n,[1,0,0],-e-n.p[0]);
 if(n.p[2]>e)dollContact(n,[0,0,-1],n.p[2]-e);
 if(n.p[2]<-e)dollContact(n,[0,0,1],-e-n.p[2]);
 for(let o of q.ramps)dollVolume(n,o,'ramp');
 for(let o of q.near)if(o.kind!=='wall')dollVolume(n,o,o.kind);
 if(n.p[1]<n.r)dollContact(n,[0,1,0],n.r-n.p[1])
}
function updateRagdoll(r,dt){
 const q=r.crash;if(!q)return;
 const h=dt/2,N=q.nodes;
 for(let sub=0;sub<2;sub++){
  q.age+=h;
  for(let n of N){
   n.prev=n.p.slice();n.contact=null;
   n.v=V.mul(n.v,Math.exp(-h*1.1));n.v[1]-=13.2*h;n.p=V.add(n.p,V.mul(n.v,h));
  }
  for(let it=0;it<7;it++){
   for(let l of q.links){
    const a=N[l.a],b=N[l.b],delta=V.sub(b.p,a.p),length=Math.hypot(...delta);
    if(length<1e-6||l.minOnly&&length>=l.len)continue;
    const d=V.mul(delta,(length-l.len)/(length*(a.w+b.w)));
    a.p=V.add(a.p,V.mul(d,a.w));b.p=V.sub(b.p,V.mul(d,b.w))
   }
   for(let [i,j,radius] of q.contacts){
    const a=N[i],b=N[j],delta=V.sub(b.p,a.p),length=Math.hypot(...delta);
    if(length<1e-5||length>=radius)continue;
    let d=V.mul(delta,(radius-length)/(length*(a.w+b.w))*.7);
    a.p=V.sub(a.p,V.mul(d,a.w));b.p=V.add(b.p,V.mul(d,b.w))
   }
   for(let n of N)solveDollContact(n,q,r.park)
  }
  for(let n of N){
   let v=V.mul(V.sub(n.p,n.prev),1/h);
   if(n.contact){
    let before=V.dot(n.v,n.contact),normal=V.dot(v,n.contact);
    v=V.mul(V.sub(v,V.mul(n.contact,normal)),.75);
    v=V.add(v,V.mul(n.contact,Math.max(0,-before*.18)))
   }
   const speed=Math.hypot(...v);n.v=speed>13?V.mul(v,13/speed):v
  }
 }
}
function wipeout(r){if(r.stun>0)return;
 r.crash=makeRagdoll(r);
 if(r.manual)r.manualLock=true;r.bails++;r.stun=.8;r.stunTotal=.8;r.speed=0;r.vy=0;r.air=false;r.grind=null;r.catchRail=null;r.jumpRail=null;r.grindCooldown=.85;r.manual=false;r.lastRamp=null;r.turnRate=0;r.airTricks=null;r.jumpBuffer=0;r.exitSlide=null;r.pipeAir=null;r.pitch=0;r.lean=0;r.pushing=false;r.y=groundAt(r,r.x,r.z).h;loseCombo(r);toast('WIPEOUT!',1.2);fx('crash')}
function launch(r,boost=0,c=controls()){if(r.stun>0||r.air)return false;if(r.grind||r.catchRail){r.grind=null;r.catchRail=null;r.grindCooldown=.68}r.jumpRail=c.grind?railCandidate(r,1.3)?.rail:null;
 r.air=true;r.dropOnly=false;r.exitSlide=null;r.pipeAir=null;r.vy=Math.max(2.8,5.05+boost);r.airTime=0;r.flip=r.shuv=r.spin=r.grabTime=0;r.airTricks={flip:null,shuv:null,spin:null,combo:null,grab:null};r.airDone=[];r.grabPose=null;r.activeMove=null;r.airLatchX=Math.abs(c.x)>.25;r.airLatchY=Math.abs(c.y)>.25;r.airMouseX=pointer.x;r.airMouseY=pointer.y;r.manual=false;r.window=1.05;r.pitch=0;fx('jump');return true}
function airRemaining(r,ground){return (r.vy+Math.sqrt(Math.max(0,r.vy*r.vy+2*13.2*Math.max(0,r.y-ground))))/13.2}
function trickTime(r,kind,remaining){return Math.max(.095,Math.min(TRICK_DURATION[kind]*(r.diff==='Easy'?.85:r.diff==='Hard'?1.12:1),remaining*.90))}
function inProgress(a){return a&&a.t<a.duration}
function requestTrick(r,kind,dir,ground){
 const remaining=airRemaining(r,ground),old=r.airTricks[kind];
 if(remaining<.095||kind!=='spin'&&inProgress(r.airTricks.combo))return false;
 if(inProgress(old)){
  // A second tap during the same rotation upgrades it, rather than
  // resetting the animation or awarding the first move twice.
  if((kind==='flip'||kind==='shuv')&&old.dir===dir&&!old.double&&old.t>=.035&&remaining>=.19){
   old.from=r[kind];old.target=old.origin+dir*2;old.double=true;old.t=0;old.duration=Math.min(.38,remaining*.90);
   old.name=kind==='flip'?(dir>0?'Double Kickflip':'Double Heelflip'):'360 Shuvit';old.base=kind==='flip'?390:300;r.activeMove=old.name;return true
  }
  return false
 }
 const name=kind==='flip'?(dir>0?'Kickflip':'Heelflip'):kind==='shuv'?'Pop Shuvit':'Body Spin';
 r.airTricks[kind]={from:r[kind],origin:r[kind],target:r[kind]+dir,dir,t:0,duration:trickTime(r,kind,remaining),name,base:kind==='flip'?240:kind==='shuv'?170:220};r.activeMove=name;return true
}
function requestCombo(r,x,y,ground){
 const remaining=airRemaining(r,ground);
 if(remaining<.13||inProgress(r.airTricks.combo))return false;
 const f=r.airTricks.flip,sh=r.airTricks.shuv;
 if([f,sh].some(a=>inProgress(a)&&(a.double||a.t>.085)))return false;
 if(inProgress(f)&&f.dir!==y||inProgress(sh)&&sh.dir!==x)return false;
 const originFlip=inProgress(f)?f.origin:r.flip,originShuv=inProgress(sh)?sh.origin:r.shuv;
 // A short chord window allows imperfectly simultaneous key presses.
 if(inProgress(f))r.airTricks.flip=null;if(inProgress(sh))r.airTricks.shuv=null;
 const name=y>0?(x>0?'Varial Kickflip':'Hardflip'):(x<0?'Varial Heelflip':'Inward Heelflip');
 r.airTricks.combo={t:0,duration:trickTime(r,'combo',remaining),name,base:x===y?340:370,fromFlip:r.flip,fromShuv:r.shuv,toFlip:originFlip+y,toShuv:originShuv+x};r.activeMove=name;return true
}
function requestGrab(r,x,y,ground){
 const remaining=airRemaining(r,ground);if(remaining<.11||inProgress(r.airTricks.grab)||inProgress(r.airTricks.combo)||inProgress(r.airTricks.flip)||inProgress(r.airTricks.shuv))return false;
 const key=x===0?(y>0?'nose':'tail'):y>0?(x>0?'indy':'melon'):(x>0?'stalefish':'method');
 const move=GRAB_MOVES[key];r.airTricks.grab={key,name:move.name,base:155,t:0,duration:Math.min(.29,remaining*.90)};r.grabPose=key;r.activeMove=move.name;return true
}
function advanceTricks(r,dt,c,ground){
 let ax=c.x,ay=c.y;if(pointer.source==='mouse'&&pointer.active){ax=clamp((pointer.x-r.airMouseX)/30,-1,1);ay=clamp((r.airMouseY-pointer.y)/30,-1,1)}
 if(Math.abs(ax)<.18)r.airLatchX=false;if(Math.abs(ay)<.18)r.airLatchY=false;
 const nx=Math.abs(ax)>.34&&!r.airLatchX,ny=Math.abs(ay)>.34&&!r.airLatchY;
 const x=Math.sign(ax),y=Math.sign(ay),grab=c.grab&&(!c.grind||!railCandidate(r,1.55));
 if(grab&&ny){requestGrab(r,Math.abs(ax)>.34?x:0,y,ground);r.airLatchY=true;if(Math.abs(ax)>.34)r.airLatchX=true}
 else if(!grab&&(nx&&ny||nx&&inProgress(r.airTricks.flip)&&r.airTricks.flip.t<=.085||ny&&inProgress(r.airTricks.shuv)&&r.airTricks.shuv.t<=.085)&&Math.abs(ax)>.34&&Math.abs(ay)>.34&&requestCombo(r,x,y,ground)){r.airLatchX=r.airLatchY=true}
 else{
  if(nx){r.airLatchX=true;requestTrick(r,grab?'spin':'shuv',x,ground)}
  if(ny){r.airLatchY=true;requestTrick(r,'flip',y,ground)}
 }
 if(grab)r.grabTime+=dt;
 for(let kind of ['flip','shuv','spin','combo','grab']){
  let a=r.airTricks[kind];if(!inProgress(a))continue;
  a.t=Math.min(a.duration,a.t+dt);let p=a.t/a.duration,sm=p*p*(3-2*p);
  if(kind==='combo'){r.flip=lerp(a.fromFlip,a.toFlip,sm);r.shuv=lerp(a.fromShuv,a.toShuv,sm)}
  else if(kind==='grab'){r.grabPose=a.key}
  else r[kind]=lerp(a.from,a.target,sm);
  if(p===1){r.airDone.push({kind,dir:a.dir,name:a.name,base:a.base});if(kind==='grab')r.grabPose=null}
 }
}
function land(r,railAssist=false){
 let completed=[...(r.airDone||[])],partial=false;
 for(let kind of ['flip','shuv','spin','combo','grab']){
  let a=r.airTricks?.[kind];if(!inProgress(a))continue;let p=a.t/a.duration,limit=r.diff==='Easy'?.18:r.diff==='Hard'?.48:.28;
  if(p>=limit||railAssist&&p>.4)completed.push({kind,dir:a.dir,name:a.name,base:a.base});
  else if(kind!=='grab'&&r.diff==='Hard'&&p>.26&&!railAssist)partial=true
 }
 if(partial){wipeout(r);return false}
 for(let a of completed){addTrick(r,a.name,a.base);r.tricks++}
 let grab=r.grabTime>.10&&!completed.some(a=>a.kind==='grab');if(grab){addTrick(r,'Grab',100);r.tricks++}
 if(!completed.length&&!grab&&!r.dropOnly){addTrick(r,'Ollie',40);r.tricks++}
 if(r.pipeAir){r.heading=r.pipeAir.endHeading;r.speed=Math.max(3,r.pipeAir.speed*.85);r.pipeAir=null}
 r.exitSlide=null;r.dropOnly=false;r.air=false;r.vy=0;r.flip=r.shuv=r.spin=r.grabTime=0;r.airTricks=null;r.airDone=[];r.grabPose=null;r.activeMove=null;r.landPulse=.19;r.pitch=0;fx('land');return true
}
function railCandidate(r,maxDist=1.25){let best=null;for(let rail of r.park.rails){let dx=rail.b[0]-rail.a[0],dz=rail.b[2]-rail.a[2],raw=((r.x-rail.a[0])*dx+(r.z-rail.a[2])*dz)/(rail.l*rail.l),t=clamp(raw,0,1),px=rail.a[0]+dx*t,pz=rail.a[2]+dz*t,dist=Math.hypot(r.x-px,r.z-pz),alignment=(Math.sin(r.heading)*dx+Math.cos(r.heading)*dz)/rail.l,dir=alignment>=0?1:-1;
 if(dist>maxDist||dist>(best?.dist??Infinity)||Math.abs(alignment)<.28||r.lastGrind===rail&&r.grindCooldown>0)continue;
 if(dir===1&&t>.97||dir===-1&&t<.03)continue;
 best={rail,t,dist,x:px,z:pz,dir};}return best}
function startGrind(r,c){if(r.pipeAir||r.grind||r.air&&r.vy>0||r.speed<2||r.grindCooldown>0||r.catchRail)return false;let range=r.diff==='Easy'?1.55:r.diff==='Hard'?.88:1.2,n=railCandidate(r,range);if(!n||r.y>n.rail.h+.42)return false;
 if(r.air&&!land(r,true))return false;
 r.catchRail={...n,elapsed:0,duration:.14,fromX:r.x,fromZ:r.z,fromY:r.y,fromHeading:r.heading};r.air=false;r.manual=false;r.vy=0;r.lastGrind=n.rail;r.window=1.05;return true;
}
function leaveRail(r,q,hop,c){
 const rail=q.rail,mid=q.t>0&&q.t<1;
 r.grind=r.catchRail=null;r.grindCooldown=hop?.95:.72;
 launch(r,hop?0:-2.15,c);r.dropOnly=!hop;
 if(mid&&rail.kind==='rail'){
  // Ease sideways over the rail while airborne. Pick a clear landing lane.
  const nx=Math.cos(r.heading),nz=-Math.sin(r.heading);
  let preferred=c.x<-.2?-1:1;
  for(let side of [preferred,-preferred]){
   const dx=nx*side*.86,dz=nz*side*.86;
   let a=[r.x+dx,.38,r.z+dz],dist=r.speed*(hop?.92:.62);
   if(!tracePark(r.park,a,[a[0]+Math.sin(r.heading)*dist,.38,a[2]+Math.cos(r.heading)*dist],.23)){
    r.exitSlide={dx,dz,t:0};break
   }
  }
 }
}
function updateGrind(r,dt,c){if(r.catchRail){let q=r.catchRail;q.elapsed+=dt;let t=clamp(q.elapsed/q.duration,0,1),s=t*t*(3-2*t),a=q.rail.rot+(q.dir===1?0:Math.PI);
 r.x=lerp(q.fromX,q.x,s);r.z=lerp(q.fromZ,q.z,s);r.y=lerp(q.fromY,q.rail.h,s)+Math.sin(Math.PI*t)*.15;r.heading=angleLerp(q.fromHeading,a,s);r.turnRate=0;
 if(t>=1){r.grind={rail:q.rail,t:q.t,dir:q.dir,sec:0,tick:0,style:null,styleLatch:Math.abs(c.x)>.4||Math.abs(c.y)>.4,visualYaw:0,visualPitch:0};r.catchRail=null;addTrick(r,q.rail.kind==='rail'?'50-50 Grind':q.rail.kind==='bench'?'Bench Grind':'Ledge Grind',180);fx('grind')}
 if(jumpRequest){leaveRail(r,q,true,c);jumpRequest=false}return;
 }
 let q=r.grind,rail=q.rail;
 if(Math.abs(c.x)<.22&&Math.abs(c.y)<.22)q.styleLatch=false;
 if(rail.kind==='rail'&&!q.style&&!q.styleLatch&&q.sec>.08){
  let key=Math.abs(c.x)>.4?(c.x>0?'right':'left'):Math.abs(c.y)>.4?(c.y>0?'up':'down'):null;
  if(key){q.style=GRIND_MOVES[key];addTrick(r,q.style.name,q.style.score)}
 }
 q.visualYaw=lerp(q.visualYaw||0,q.style?.yaw||0,1-Math.exp(-dt*16));q.visualPitch=lerp(q.visualPitch||0,q.style?.pitch||0,1-Math.exp(-dt*16));
 r.speed=Math.max(3.5,r.speed-dt*.45);q.sec+=dt;q.tick+=dt;r.grindSec+=dt;
 q.t+=q.dir*r.speed*dt/rail.l;r.x=lerp(rail.a[0],rail.b[0],clamp(q.t,0,1));r.z=lerp(rail.a[2],rail.b[2],clamp(q.t,0,1));r.y=rail.h;r.window=1.05;
 if(q.tick>=.4){q.tick-=.4;r.pending+=75*Math.max(.2,Math.pow(.7,Math.max(0,(r.repeat['Grind duration']||0)-1)));r.repeat['Grind duration']=(r.repeat['Grind duration']||0)+1;}
 if(jumpRequest||q.t<=0||q.t>=1||!c.grind){leaveRail(r,q,jumpRequest,c);jumpRequest=false}
 else if(q.sec%1.2<dt)fx('grind')
}
// A curved transition is a quarter-pipe, not a launch ramp into the
// backside of the obstacle. At the coping, return naturally into the pipe.
// Turn gradually in the air and keep the trajectory inside its rideable face.
function rampLaunch(r,o,c){
 let boost=Math.min(3,r.speed*.22),dx=Math.sin(r.heading),dz=Math.cos(r.heading);
 const range=(x,d)=>Math.abs(d)<1e-6?Infinity:(46.5-Math.sign(d)*x)/Math.abs(d);
 let room=Math.min(range(r.x,dx),range(r.z,dz));
 const at=d=>[r.x+dx*d,.45,r.z+dz*d];
 const obstacle=tracePark(r.park,at(7),at(25),.35,s=>s.source!==o);
 if(obstacle)room=Math.min(room,6.55+18*obstacle.t);
 // Leave space to roll out before a perimeter impact.
 const vy=5.05+boost,flight=(vy+Math.sqrt(vy*vy+26.4*o.h))/13.2;
 if(room>0)r.speed=Math.min(r.speed,Math.max(3,room/(flight+.38)));
 r.y=o.h;launch(r,boost,c)
}
function pipeTakeoff(r,o,c,manual=false){
 const [u,v]=local(r.x,r.z,o),hl=o.l/2,hw=o.w/2;
 if(!o.curve||v<(manual?hl*.25:hl-.46)||Math.abs(u)>hw-.52||Math.cos(r.heading-o.rot)<.55||r.speed<2.8)return false;
 const rel=wrap(r.heading-o.rot),h=r.heading,speed=r.speed,vyBoost=clamp(speed*.16,.6,2.2)+(manual?.5:0);
 if(!launch(r,vyBoost,c))return false;
 const startV=Math.min(v,hl-.045),startU=clamp(u,-hw+.42,hw-.42);
 const p=world(startU,0,startV,o);r.x=p[0];r.z=p[2];r.y=rampProfile(o,(startV+hl)/o.l);
 const endHeading=wrap(o.rot+Math.PI-rel);
 r.pipeAir={o,u:startU,v:startV,side:clamp(Math.sin(rel)*speed*.12,-.65,.65),out:Math.min(.28,Math.max(0,hl-.025-startV)),duration:2*r.vy/13.2+.12,heading:h,endHeading,speed};
 return true;
}
function pipeFlight(r){
 const q=r.pipeAir,progress=clamp(r.airTime/q.duration,0,1),turn=clamp((progress-.16)/.60,0,1),smooth=turn*turn*(3-2*turn);
 let u=clamp(q.u+q.side*progress,-q.o.w/2+.42,q.o.w/2-.42),v=q.v+q.out*4*progress*(1-progress)-1.35*progress*progress;
 let p=world(u,0,v,q.o);r.x=p[0];r.z=p[2];r.heading=angleLerp(q.heading,q.endHeading,smooth);
}
function beginManual(r,c){
 r.manualTick=0;r.manualDuration=0;r.manualBalance=(r.bails+Math.floor(r.elapsed*10))%2?.18:-.18;
 r.manualBias=Math.sign(r.manualBalance);r.manualVel=0;r.noseManual=c.y<-.4;addTrick(r,r.noseManual?'Nose Manual':'Manual',r.noseManual?110:90)
}
function balanceManual(r,c,dt){
 let difficulty=r.diff==='Easy'?.75:r.diff==='Hard'?1.25:1;
 let challenge=Math.min(2.25,1+r.manualDuration*.055);
 let drift=(r.manualBalance*.66+r.manualBias*.19+Math.sin(r.manualDuration*2.1+1)*.15)*difficulty*challenge;
 r.manualVel=lerp(r.manualVel,drift+c.y*1.55,1-Math.exp(-dt*9));
 r.manualBalance+=r.manualVel*dt;
 if(Math.abs(r.manualBalance)>=1){r.manualLock=true;wipeout(r);return false}
 return true
}
function update(r,dt){
 if(r.finished)return;
 if(jumpRequest&&r.air)r.jumpBuffer=.22;
 if(!r.air&&!r.stun&&r.jumpBuffer>0){jumpRequest=true;r.jumpBuffer=0}
 r.jumpBuffer=Math.max(0,(r.jumpBuffer||0)-dt);
 r.elapsed+=dt;r.prev={x:r.x,y:r.y,z:r.z,heading:r.heading,pitch:r.pitch||0,lean:r.lean||0};
 let c=controls(),beforeX=r.x,beforeZ=r.z,prevY=r.y;
 r.stun=Math.max(0,r.stun-dt);r.grindCooldown=Math.max(0,r.grindCooldown-dt);r.landPulse=Math.max(0,(r.landPulse||0)-dt);if(!c.manual)r.manualLock=false;
 if(!r.stun&&r.crash)r.crash=null;
 if(r.stun){updateRagdoll(r,dt);r.speed=0;r.lean=lerp(r.lean||0,0,dt*8);jumpRequest=false}
 else if(r.grind||r.catchRail)updateGrind(r,dt,c);
 else{
 let max=r.diff==='Easy'?10.5:r.diff==='Hard'?15:12.8,groundBefore=groundAt(r,r.x,r.z);
 if(!r.air){
  let balancing=c.manual&&r.speed>1.8&&!r.manualLock,push=balancing?0:c.y;r.pushing=push>.16&&r.speed>.5;let targetTurn=c.x*(1.7+.75*(1-r.speed/max))*(r.manual?.72:1);r.turnRate=lerp(r.turnRate||0,targetTurn,1-Math.exp(-dt*12));r.heading=wrap(r.heading+r.turnRate*dt);r.lean=lerp(r.lean||0,-r.turnRate*.18,1-Math.exp(-dt*9));
  if(push>.08)r.speed+=push*7.3*dt;else if(push<-.08)r.speed+=push*13*dt;else r.speed-=dt*.24;
  r.speed=clamp(r.speed,0,max);if(groundBefore.ramp){let o=groundBefore.ramp,[,z]=local(r.x,r.z,o),direction=Math.cos(r.heading-o.rot),slope=o.h/o.l*(o.curve?2*clamp((z+o.l/2)/o.l,0,1):1);r.speed=clamp(r.speed-direction*slope*2.5*dt,0,max);r.pitch=lerp(r.pitch||0,-Math.atan(slope*direction),1-Math.exp(-dt*16))}else r.pitch=lerp(r.pitch||0,0,1-Math.exp(-dt*14));
  if(jumpRequest){let o=groundBefore.ramp,boost=0;if(o&&pipeTakeoff(r,o,c,true)){r.y+=r.vy*dt;r.vy-=13.2*dt;r.airTime+=dt}else{if(o){let [,v]=local(r.x,r.z,o),slope=o.h/o.l*(o.curve?2*clamp((v+o.l/2)/o.l,0,1):1);boost=.65+Math.max(0,slope*Math.cos(r.heading-o.rot)*r.speed)}if(launch(r,boost,c)){r.y+=r.vy*dt;r.vy-=13.2*dt}}}
 }else{
  r.pushing=false;r.airTime+=dt;r.speed=Math.max(0,r.speed-dt*.12);r.turnRate=0;r.lean=lerp(r.lean||0,0,dt*8);
  advanceTricks(r,dt,c,groundBefore.h);r.vy-=13.2*dt;r.y+=r.vy*dt;
 }
 jumpRequest=false;
 if(r.exitSlide){let q=r.exitSlide,t=q.t;q.t=Math.min(1,t+dt/.36);let f=v=>v*v*(3-2*v),d=f(q.t)-f(t);r.x+=q.dx*d;r.z+=q.dz*d}
 if(r.pipeAir)pipeFlight(r);else{
  // Preserve the jump arc while the nose clears the target rail.
  let travel=r.speed*dt;
  if(r.air&&r.jumpRail&&r.vy>0&&r.y<r.jumpRail.h+.125){
   let q=r.jumpRail,[u,v]=local(r.x,r.z,q),gap=Math.hypot(u,Math.max(0,Math.abs(v)-q.l/2));
   travel=Math.min(travel,Math.max(0,gap-.72));
  }
  r.x+=Math.sin(r.heading)*travel;r.z+=Math.cos(r.heading)*travel;
 }
 let ground=groundAt(r,r.x,r.z),ramp=ground.ramp;
 // Try the assisted catch before testing the solid rail: the selected rail is
 // intentionally entered only while Grinding is requested.
 let catching=c.grind&&!r.stun&&startGrind(r,c);
 let hit=!catching?riderCollision(r,beforeX,beforeZ,prevY,r.x,r.z,r.y):null;
 if(hit){collisionRecover(r,beforeX,beforeZ,r.heading)}
 else if(catching){r.lastRamp=null}
 else if(!r.air){
   if(ground.h-prevY>.32&&(!ramp||ramp!==groundBefore.ramp)){r.x=beforeX;r.z=beforeZ;r.heading=wrap(r.heading+Math.PI*.84);wipeout(r)}
   else if(groundBefore.ramp&&!ramp&&prevY>groundBefore.ramp.h*.60&&r.speed>2.8&&Math.cos(r.heading-groundBefore.ramp.rot)>.35&&local(r.x,r.z,groundBefore.ramp)[1]>=groundBefore.ramp.l/2){rampLaunch(r,groundBefore.ramp,c)}
   else if(ramp&&pipeTakeoff(r,ramp,c)){}
   else if(prevY-ground.h>.35){r.y=prevY;launch(r,-3.4,c);r.vy=0;r.dropOnly=true}
   else r.y=ground.h;
 }else if(r.y<ground.h-.28&&ground.h>groundBefore.h+.30&&prevY<ground.h-.22&&(!ramp||ramp!==groundBefore.ramp)){r.x=beforeX;r.z=beforeZ;r.heading=wrap(r.heading+Math.PI*.84);wipeout(r)}
 else if(r.y<=ground.h&&(r.vy<=0||ramp&&ground.h>groundBefore.h&&prevY>=groundBefore.h-.10)){r.y=ground.h;land(r)}
 r.lastRamp=ramp;
 if(c.grind&&!r.stun&&!r.catchRail)startGrind(r,c);
 }
 if(Math.abs(r.x)>r.park.size-.85||Math.abs(r.z)>r.park.size-.85){let hitX=Math.abs(r.x)>r.park.size-.85,hitZ=Math.abs(r.z)>r.park.size-.85;r.x=clamp(r.x,-r.park.size+.86,r.park.size-.86);r.z=clamp(r.z,-r.park.size+.86,r.park.size-.86);let dx=Math.sin(r.heading),dz=Math.cos(r.heading);if(hitX)dx=-dx;if(hitZ)dz=-dz;r.heading=Math.atan2(dx,dz);if(r.speed>2.5)wipeout(r);else r.speed=Math.min(r.speed,1.5)}
 if(!r.air&&!r.grind&&!r.catchRail&&!r.stun){
 let manual=c.manual&&r.speed>1.8&&!r.manualLock;if(manual&&!r.manual)beginManual(r,c)
 r.manual=manual;if(manual){if(balanceManual(r,c,dt)){r.manualSec+=dt;r.manualDuration+=dt;r.manualTick+=dt;r.window=1.05;if(r.manualTick>.5){r.manualTick-=.5;r.pending+=Math.max(10,45*Math.pow(.88,Math.floor(r.manualDuration)));}}}
 else if(r.pending){r.window-=dt;if(r.window<=0)bank(r)}
 }
 if(r.mode==='daily'&&!r.dailyBonus&&r.score>=r.goal.score&&r.tricks>=r.goal.tricks&&r.grindSec>=r.goal.grind&&r.manualSec>=r.goal.manual){r.dailyBonus=true;r.score+=2500;toast('DAILY GOALS +2,500',2)}
 if(r.mode==='challenge'&&r.score>=r.goal.score&&r.tricks>=r.goal.tricks&&r.grindSec>=r.goal.grind&&r.manualSec>=r.goal.manual){r.score+=2500;finish('Challenge complete!',true);return}
 if(r.elapsed>=r.limit){r.elapsed=r.limit;if(!r.air&&!r.stun&&!r.catchRail)bank(r);else loseCombo(r);finish(r.mode==='challenge'?'Time up — goals incomplete':'Time up!',r.mode!=='challenge')}
}
const modelCache={};
function models(pose){if(modelCache[pose])return modelCache[pose];let body=new Mesh(),board=new Mesh(),fallPose=pose==='fall',named=GRAB_MOVES[pose],pushIndex=pose.startsWith('push')?Number(pose.slice(4)):-1,cycle=pushIndex<0?0:pushIndex/12,extension=Math.sin(Math.PI*cycle),crouch=(pose==='grab'||named)?.28:pose==='air'?.16:pose==='land'?.17:pushIndex>=0?.035*extension:0,h=.94-crouch;
 // A small skateboard with shaped deck, separate trucks, wheels, and contrasting underside.
 board.box(0,.095,0,.31,.045,.92,'#dcaa65',0,'#27363d');board.box(0,.077,0,.29,.018,.88,'#e8903c');for(let z of [-.39,.39]){let p1=[-.155,.11,z],p2=[.155,.11,z];board.cyl(p1,p2,.035,'#99aeb2',6);for(let x of [-.165,.165])board.cyl([x-.045,.065,z],[x+.045,.065,z],.065,'#d7bd8a',10)}
 board.box(0,.14,0,.27,.006,.17,'#e9ab56');board.box(0,.085,0,.24,.008,.38,'#246879');
 // Skater is side-on to the deck, with bent knees, hoodie, backpack and helmet.
 const limb=(a,b,r,col)=>{body.cyl(a,b,r,col,7);body.sphere(b,r,col,1,1,1,7,4)};
 for(let s of [-1,1]){let push=pushIndex>=0&&s===-1;let foot=push?[.24*extension,.18-.08*Math.sin(Math.PI*cycle)+.1*Math.max(0,Math.sin(TAU*(cycle-.5))),-.27-.52*extension]:[0,.18,s*.27],knee=fallPose?[.22,.56,s*.36]:push?[.09+.1*extension,.51-.08*extension,-.26-.2*extension]:[.09,.51-crouch*.45,s*.26],hip=[-.035,h-.18,s*.13];body.box(foot[0],foot[1]-.04,foot[2],.24,.105,.19,'#e5ded0');limb(foot,knee,.087,'#2c4458');limb(knee,hip,.098,'#39566c')}
 body.sphere([-.035,h-.11,0],.22,'#364d62',.75,.72,1);
 body.sphere([-.04,h+.10,0],.30,'#d97243',.70,1.14,.84,9,6);
 body.sphere([-.22,h+.14,0],.20,'#253e4f',.65,1.12,1.04);
 // Small contrast stripe on jacket.
 body.box(.16,h+.03,0,.025,.2,.045,'#f7c283');
 for(let s of [-1,1]){let shoulder=[-.01,h+.20,s*.20],elbow=named?(s===named.hand?[named.target[0]*.6,.49,named.target[2]*.75+s*.08]:[.09,h+.14,s*.38]):fallPose?[.18,h+.27,s*.44]:[.035,h+(pose==='grab'?-.21:.05),s*.36],hand=named?(s===named.hand?named.target:[.20,h+.20,s*.52]):fallPose?[.30,h+.52,s*.52]:[pose==='grab'?.05:.11,pose==='grab'?.27:h+.03,s*.43];limb(shoulder,elbow,.074,'#d97243');limb(elbow,hand,.064,'#d97243');body.sphere(hand,.07,'#e4b48a',.85,1,1)}
 body.sphere([-.025,h+.48,.035],.15,'#d8ad88',.9,1,1);
 body.sphere([-.025,h+.54,.035],.17,'#223c50',1,1,.98,10,6);
 body.sphere([.01,h+.49,.16],.09,'#648ea3',1.12,.68,.36);
 body.box(-.025,h+.695,.035,.12,.018,.09,'#f2b765');
 return modelCache[pose]={body,board,centre:h};
}
function visualTurn(v,unit,remaining){let n=v/unit;if(remaining>.14)return n;let t=clamp(1-remaining/.14,0,1);return lerp(n,Math.round(n),t*t*(3-2*t))}
function crashMesh(r){
 const q=r.crash,m=new Mesh(),b=q.body,P=k=>q.nodes[b[k]].p;
 const mid=(a,b)=>V.mul(V.add(a,b),.5),hips=mid(P('hip-1'),P('hip1')),chest=mid(P('shoulder-1'),P('shoulder1'));
 // Orient torso and helmet to the moving shoulder/hip frame, then render
 // each articulated upper/lower limb from its simulated endpoints.
 let up=V.unit(V.sub(chest,hips)),right=V.unit(V.sub(P('shoulder1'),P('shoulder-1'))),front=V.unit(V.cross(up,right));right=V.unit(V.cross(front,up));
 const orient=(v,origin)=>V.add(origin,V.add(V.mul(front,v[0]),V.add(V.mul(up,v[1]),V.mul(right,v[2]))));
 const torso=new Mesh();torso.sphere([0,.07,0],.30,'#d97243',.70,1.14,.84,9,6);torso.sphere([-.18,.10,0],.19,'#253e4f',.65,1.1,1);torso.sphere([0,-.17,0],.22,'#364d62',.75,.72,1);
 m.append(torso,v=>orient(v,mid(hips,chest)));
 m.sphere(P('head'),.17,'#223c50',1,1,1,10,6);
 let face=V.add(P('head'),V.mul(front,.11));m.sphere(face,.098,'#d8ad88',.8,1,.9);m.sphere(V.add(face,V.mul(up,.025)),.072,'#648ea3',.6,.68,1.1);
 const limb=(a,b,radius,col)=>{m.cyl(a,b,radius,col,7);m.sphere(b,radius,col,1,1,1,7,4)};
 for(let k of [-1,1]){
  const sh=P('shoulder'+k),el=P('elbow'+k),ha=P('hand'+k),hi=P('hip'+k),kn=P('knee'+k),fo=P('foot'+k);
  limb(sh,el,.086,'#d97243');limb(el,ha,.067,'#d97243');m.sphere(ha,.074,'#e4b48a');
  limb(hi,kn,.103,'#39566c');limb(kn,fo,.087,'#2c4458');m.sphere(fo,.114,'#e5ded0',1.1,.77,1.12)
 }
 // Reconstruct the skateboard's full 3D orientation from simulated corners.
 const [a,c,d,e,center]=q.board.map(i=>q.nodes[i].p),bx=V.unit(V.sub(mid(c,e),mid(a,d))),bz=V.unit(V.sub(mid(d,e),mid(a,c))),by=V.unit(V.cross(bz,bx)),z=V.unit(V.cross(bx,by));
 m.append(models('ground').board,p=>V.add(center,V.add(V.mul(bx,p[0]),V.add(V.mul(by,p[1]-.115),V.mul(z,p[2])))));
 return m
}
function playerMesh(r){
 if(r.stun&&r.crash)return crashMesh(r);
 let m=new Mesh(),pose=r.air?(r.grabPose||(r.grabTime>.04?'grab':'air')):r.landPulse>0?'land':r.pushing&&!r.grind&&!r.catchRail&&!r.manual&&!r.stun?'push'+Math.floor((r.elapsed*1.7%1)*12):'ground',model=models(pose),bodyYaw=r.heading,roll=0,boardYaw=0,tilt=(r.manual?(r.noseManual?.22:-.22)+clamp(r.manualBalance||0,-1,1)*.11:0)+(r.pitch||0),lean=r.lean||0;
 if(!r.air&&!r.grind&&!r.catchRail&&!r.stun){let g=groundAt(r,r.x,r.z).ramp;if(g){let [,v]=local(r.x,r.z,g),d=.39*Math.cos(r.heading-g.rot),h0=rampProfile(g,(v-d+g.l/2)/g.l),h1=rampProfile(g,(v+d+g.l/2)/g.l);tilt=-Math.atan2(h1-h0,.78)+(r.manual?(r.noseManual?.22:-.22)+clamp(r.manualBalance||0,-1,1)*.11:0)}}
 if(r.grind||r.catchRail){tilt=r.grind?.visualPitch||0;bodyYaw+=r.grind?.visualYaw||0;lean=0}
 if(r.air){bodyYaw+=r.spin*TAU;boardYaw=r.shuv*Math.PI;roll=r.flip*TAU;tilt=clamp(-r.vy*.035,-.25,.25);let g=GRAB_MOVES[r.grabPose];if(g){tilt+=g.pitch;roll+=g.bank}}
 if(r.stun){let t=1-r.stun/(r.stunTotal||.8),fall=Math.sin(Math.PI*clamp(t*1.3,0,1));tilt=.82*fall;roll=.4*fall;lean=0}
 let pos=[r.x,r.y+.025+Math.abs(r.grind?.visualPitch||0)*.34,r.z],lift=0;
 const rotate=(p,roll,pitch,yaw)=>{let [x,y,z]=p;y-=.14;let a=x*Math.cos(roll)-y*Math.sin(roll),b=x*Math.sin(roll)+y*Math.cos(roll),c=b*Math.cos(pitch)-z*Math.sin(pitch),d=b*Math.sin(pitch)+z*Math.cos(pitch);return transform([a,c+.14,d],pos,yaw)};
 const rotBoard=p=>rotate(p,roll+lean,tilt,bodyYaw+boardYaw);
 // Use exactly the same pivot on both grounded meshes, keeping feet and
 // trucks aligned during manualing, turning and climbing slopes.
 const rotBody=p=>r.air?transform(p,pos,bodyYaw):rotate(p,roll+lean,tilt,bodyYaw);
 // Ground contact correction uses wheel, deck and shoe samples. This
 // removes wheel penetration and foot clipping without changing scoring.
 if(!r.grind&&!r.catchRail){
  const samples=[];for(let x of [-.21,.21])for(let z of [-.46,-.39,0,.39,.46])samples.push(rotBoard([x,z===0?.075:0,z]));
  if(!r.air){for(let x of [-.11,.11])for(let z of [-.32,.32])samples.push(rotBody([x,.13,z]));if(pose.startsWith('push'))samples.push(rotBody([.24,.04,-.79]));if(r.stun)for(let y of [.2,.5,.9,1.3,1.65])for(let x of [-.25,.25])samples.push(rotBody([x,y,0]))}
  for(let q of samples){let h=groundAt(r,q[0],q[2]).h;lift=Math.max(lift,h+.013-q[1])}
  // Wheel correction is small on a surface; a large correction means the
  // sample is on a different vertical feature, which is handled by collision.
  lift=clamp(lift,0,.45);pos[1]+=lift;
 }
 // Conforming contact shadow: every vertex reads the same ramp/ledge
 // height as the rider. Do not draw a triangle across a vertical drop.
 let radius=.31+Math.max(0,r.y-groundAt(r,r.x,r.z).h)*.04,centre=[r.x,groundAt(r,r.x,r.z).h+.034,r.z],points=[];
 for(let i=0;i<16;i++){let t=i*TAU/16,x=r.x+Math.cos(t)*radius,z=r.z+Math.sin(t)*.58;points.push([x,groundAt(r,x,z).h+.034,z])}
 for(let i=0;i<16;i++){let a=points[i],b=points[(i+1)%16];if(Math.max(centre[1],a[1],b[1])-Math.min(centre[1],a[1],b[1])<.43)m.tri(centre,a,b,'#657b7c',false)}
 m.append(model.body,rotBody);m.append(model.board,rotBoard);
 if(r.grind){for(let i=0;i<5;i++){let t=r.elapsed*22+i*.87,off=.12+i*.045,p=[r.x-Math.sin(r.heading)*off+Math.sin(t)*.12,r.y+.03+((i+Math.floor(t))%5)*.04,r.z-Math.cos(r.heading)*off];m.box(...p,.035,.035,.09,i%2?'#ffcf6b':'#fff0bb',r.heading)}}
 return m;
}
// Collision-aware spring arm. Camera location is always solved from the
// CURRENT rider torso, never from a stale camera position that can be inside
// a wall. The anchor-to-camera ray is tested against the same visible solids.
function cameraRig(r,dt,aspect,overhead=false,state=null){
 const anchor=[r.x,r.y+1.02,r.z],d=clamp(dt||1/60,.001,.12),portrait=aspect<.9;
 const behind=overhead?5.4:portrait?8.1:6.8,high=overhead?14:portrait?5.1:4.2;
 // Damp yaw and vertical follow independently. Use the actual player as
 // anchor each frame: the spring cannot lag so far that the skater is lost.
 const h=state?angleLerp(state.h,r.heading,1-Math.exp(-d*(overhead?7:10))):r.heading;
 const margin=.30,edge=r.park.size-.35-margin-.15;
 const clampInside=p=>[clamp(p[0],-edge,edge),Math.max(.45,p[1]),clamp(p[2],-edge,edge)];
 let a=anchor.slice();
 // A visual torso can start near a solid during a grind or crash. Lift the
 // ray origin locally so it never starts below the surface of that object.
 for(let i=0;i<40&&pointBlocked(r.park,a,margin+.02);i++)a[1]+=.16;
 function safeArm(p){p=clampInside(p);
  const hit=tracePark(r.park,a,p,margin);
  if(hit){let length=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]),t=Math.max(0,hit.t-.075/Math.max(length,.1));p=a.map((v,i)=>lerp(v,p[i],t))}
  return p;
 }
 function grade(p,desired){let distance=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]),flat=Math.hypot(p[0]-a[0],p[2]-a[2]);return distance- Math.hypot(p[0]-desired[0],p[1]-desired[1],p[2]-desired[2])*.23+Math.min(flat,behind)*.14}
 const shoulder=overhead?0:.55,desired=clampInside([r.x-Math.sin(h)*behind+Math.cos(h)*shoulder,r.y+high,r.z-Math.cos(h)*behind-Math.sin(h)*shoulder]);
 let best=safeArm(desired),bestScore=grade(best,desired);
 // First prefer the normal chase angle. When a ramp or wall obstructs it,
 // test progressively higher camera arms rather than entering geometry.
 if(Math.hypot(best[0]-a[0],best[1]-a[1],best[2]-a[2])<Math.hypot(desired[0]-a[0],desired[1]-a[1],desired[2]-a[2])-.25){
  for(let lift of [1.4,2.8,4.5,6.2]){
   let p=safeArm([desired[0],desired[1]+lift,desired[2]]),score=grade(p,desired)-lift*.67;
   if(score>bestScore){best=p;bestScore=score}
  }
 }
 let dist=Math.hypot(best[0]-a[0],best[1]-a[1],best[2]-a[2]);
 // At a tight wall corner, use a temporary elevated chase view instead of
 // collapsing the camera into the rider's head.
 if(dist<2.1||pointBlocked(r.park,best,margin*.9)){
   let fallback=[clamp(a[0]-Math.sin(h)*.45,-edge,edge),Math.max(a[1]+4.4,r.y+high),clamp(a[2]-Math.cos(h)*.45,-edge,edge)];
   for(let k=0;k<22&&pointBlocked(r.park,fallback,margin);k++)fallback[1]+=.3;
   best=safeArm(fallback);if(Math.hypot(best[0]-a[0],best[1]-a[1],best[2]-a[2])<1.8)best=safeArm([a[0],a[1]+7,a[2]]);
 }
 // Smooth recovery only if the interpolated camera remains visible.
 // Retraction is immediate: smoothing may NEVER send the eye through a solid.
 if(state&&state.pos){let t=1-Math.exp(-d*11),p=state.pos.map((v,i)=>lerp(v,best[i],t));p=clampInside(p);
  if(!pointBlocked(r.park,p,margin)&&!tracePark(r.park,a,p,margin)&&Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])>2.1){
   // The eye cannot cross a wall on a fast turn, even if both endpoints are free.
   if(!tracePark(r.park,state.pos,p,margin))best=p;
  }
 }
 // Target uses camera-relative facing direction, with restrained lead so
 // both board and head remain in frame on tall/narrow devices.
 let lead=overhead?1.1:portrait?.8:1.35+Math.min(.65,r.speed*.045);
 let target=[r.x+Math.sin(h)*lead,r.y+.74,r.z+Math.cos(h)*lead];
 let basis=cameraBasis(best,target);
 // Constrain character framing using the actual perspective transform.
 const f=1/Math.tan(Math.PI/5.7);
 function projection(p){let q=V.sub(p,basis.pos),z=V.dot(q,basis.forward);return [V.dot(q,basis.right)*f/(Math.max(.1,z)*aspect),V.dot(q,basis.up)*f/Math.max(.1,z),z]}
 let feet=projection([r.x,r.y+.03,r.z]),head=projection([r.x,r.y+1.68,r.z]);
 if(Math.max(Math.abs(feet[0]),Math.abs(head[0]))>.68||feet[1]<-.72||head[1]>.74||Math.min(feet[2],head[2])<.75){
   target=[r.x,r.y+.83,r.z];basis=cameraBasis(best,target);
 }
 return {h,pos:best,target,basis,anchor:a}
}
function draw(r,dt,alpha=1){let display=r;if(phase==='play'&&r.prev){display={...r,x:lerp(r.prev.x,r.x,alpha),y:lerp(r.prev.y,r.y,alpha),z:lerp(r.prev.z,r.z,alpha),heading:angleLerp(r.prev.heading,r.heading,alpha),pitch:lerp(r.prev.pitch,r.pitch||0,alpha),lean:lerp(r.prev.lean,r.lean||0,alpha)}}
 // A collision can make an interpolation point lie under the ramp's exact
 // surface. Clamp only the displayed pose here, not the simulation.
 if(!display.grind&&!display.catchRail)display={...display,y:Math.max(display.y,groundAt(display,display.x,display.z).h)};
 if(phase==='menu'){renderer.draw(cameraBasis([r.x-9,7,r.z-11],[r.x,1,r.z+8]),playerMesh(display));return}
 let focus=display;
 if(display.stun&&display.crash){
  const q=display.crash,hips=V.mul(V.add(q.nodes[q.body['hip-1']].p,q.nodes[q.body.hip1].p),.5);
  const w=.40*Math.min(1,display.stun/.18);
  focus={...display,x:lerp(display.x,hips[0],w),z:lerp(display.z,hips[2],w)};
 }
 cam=cameraRig(focus,dt,Math.max(.35,canvas.width/canvas.height),config.camera==='overhead',cam);
 renderer.draw(cam.basis,playerMesh(display));
}
function drawMap(r){let w=mini.width,h=mini.height,s=(w-12)/(2*r.park.size),p=(x,z)=>[w/2+x*s,h/2-z*s];mc.clearRect(0,0,w,h);mc.fillStyle='#263c44';mc.fillRect(0,0,w,h);mc.strokeStyle='#829c9d';mc.strokeRect(6,6,w-12,h-12);for(let rail of r.park.rails){mc.strokeStyle='#efc575';mc.lineWidth=2;mc.beginPath();mc.moveTo(...p(rail.a[0],rail.a[2]));mc.lineTo(...p(rail.b[0],rail.b[2]));mc.stroke()}for(let ramp of r.park.ramps){let [x,z]=p(ramp.x,ramp.z);mc.fillStyle='#79aeb2';mc.save();mc.translate(x,z);mc.rotate(ramp.rot);mc.fillRect(-ramp.w*s/2,-ramp.l*s/2,ramp.w*s,ramp.l*s);mc.restore()}let [x,z]=p(r.x,r.z);mc.fillStyle='#fff';mc.beginPath();mc.moveTo(x+Math.sin(r.heading)*7,z-Math.cos(r.heading)*7);mc.lineTo(x+Math.sin(r.heading+2.45)*4,z-Math.cos(r.heading+2.45)*4);mc.lineTo(x+Math.sin(r.heading-2.45)*4,z-Math.cos(r.heading-2.45)*4);mc.closePath();mc.fill()}
function updateBalanceHUD(r){let bal=$('balance');bal.hidden=!r.manual||r.stun>0;if(!bal.hidden){let b=clamp(r.manualBalance||0,-1,1);$('balanceMarker').style.left=(50+b*47)+'%';bal.classList.toggle('danger',Math.abs(b)>.72)}}
function updateHUD(){let r=run;if(!r)return;updateBalanceHUD(r);$('score').textContent=fmt(r.score);$('timer').textContent=r.mode==='free'?clock(r.elapsed):clock(Math.ceil(r.limit-r.elapsed));$('speed').textContent=Math.round(r.speed*3.6);$('timebar').style.width=(r.mode==='free'?100:clamp(100*(1-r.elapsed/r.limit),0,100))+'%';$('combo').textContent=r.pending?fmt(r.pending)+' × '+r.mult+'\n'+r.comboNames.slice(-3).join(' + '):'';$('toast').textContent=r.elapsed<r.noticeUntil?r.notice:'';let hint=r.catchRail?'LOCKING ON…':r.grind?(r.grind.style?.name||'GRINDING · Direction for variation'):r.manual?(r.noseManual?'NOSE MANUAL':'MANUAL')+' · Keep centered':r.air?(r.activeMove||'AIRBORNE'):railCandidate(r,2)?'GRIND NEARBY · Hold E / Grind':r.speed<1?'Push forward to skate':'';$('hint').textContent=hint;if(r.mode==='challenge'||r.mode==='daily')$('objective').textContent=(r.dailyBonus?'Goals complete!':r.goal.label)+'\nScore '+fmt(r.score)+' / '+fmt(r.goal.score)+'\nTricks '+r.tricks+' / '+r.goal.tricks+' · Grind '+Math.floor(r.grindSec)+' / '+r.goal.grind+'s\nManual '+Math.floor(r.manualSec)+' / '+r.goal.manual+'s';else $('objective').textContent='';drawMap(r)}
var renderDirty=true,lastDraw=0,lastPhase='';
function frame(t){let dt=last?Math.min(.14,Math.max(0,(t-last)/1000)):0;last=t;if(phase==='play'&&run){acc+=dt;let step=0;while(acc>=1/60&&phase==='play'&&step++<9){update(run,1/60);acc-=1/60}if(phase==='play')updateBalanceHUD(run);hudTick+=dt;if(hudTick>.085){updateHUD();hudTick=0}}else acc=0;updateRoll();
 let active=phase==='play',drawDue=renderer.gl||t-lastDraw>=33;
 if((active&&drawDue)||renderDirty||renderer.needsDraw||lastPhase!==phase){draw(run||preview,Math.min(.14,(t-lastDraw)/1000||dt),clamp(acc*60,0,1));lastDraw=t;renderDirty=false;lastPhase=phase}requestAnimationFrame(frame)}
function panel(s,origin='menu'){dialogOrigin=origin;phase='dialog';$('overlay').hidden=false;$('menu').hidden=true;$('dialog').hidden=false;$('dialog').innerHTML=s;$('dialog').scrollTop=0}
function chooseMode(m){mode=m;document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));$('park').disabled=m==='daily';$('difficulty').disabled=m==='daily';$('start').innerHTML=m==='daily'?'PLAY DAILY <span>▸</span>':'START SKATING <span>▸</span>'}
function mainMenu(){$('balance').hidden=true;phase='menu';run=null;$('overlay').hidden=false;$('menu').hidden=false;$('dialog').hidden=true;$('hud').hidden=true;mini.hidden=true;$('touch').hidden=true;for(let id of ['objective','combo','toast','hint'])$(id).textContent='';music.pause();resetInput();$('dailyLabel').textContent=dayLabel(today())+' · '+(read('daily:'+today(),null)?'Practice':'1 ranked attempt');chooseMode(mode);setupScene(preview)}
function closeDialog(){if(dialogOrigin==='pause')pause();else if(dialogOrigin==='result'&&run)result(run);else mainMenu()}
function confirm(title,description,action,origin='pause'){panel('<h2>'+title+'</h2><p>'+description+'</p><div class="row"><button id="no">Cancel</button><button class="primary" id="yes">Confirm</button></div>',origin);$('no').onclick=closeDialog;$('yes').onclick=action}
function pause(){if(!run||run.finished)return;$('balance').hidden=true;phase='pause';$('overlay').hidden=false;$('menu').hidden=true;$('dialog').hidden=false;$('touch').hidden=true;music.pause();resetInput();$('dialog').innerHTML='<h2>Paused</h2><button class="primary" id="resume">Resume</button><div class="row"><button id="psettings">Settings</button><button id="phelp">How to play</button></div><button id="restart">Restart</button><button id="end">End run</button><button id="quit">Main menu</button>';$('resume').onclick=resume;$('psettings').onclick=()=>settings('pause');$('phelp').onclick=()=>help('pause');$('restart').onclick=()=>confirm('Restart? ',run.daily?'The ranked daily attempt has been used. Restart as practice.':'Your current score will be discarded.',()=>start(run.mode,runId(),run.day,false));$('end').onclick=()=>confirm('End run?','Only banked points will count.',()=>finish('Run ended',false));$('quit').onclick=()=>confirm('Return to main menu?','Your current run will be discarded.',mainMenu)}
function resume(){phase='play';$('overlay').hidden=true;$('touch').hidden=!touchDevice;resetInput();playMusic()}
function settings(origin='menu'){panel('<h2>Settings</h2><label class="control">Graphics<select id="graphics"><option value="modern">Modern 3D</option><option value="pixel">Retro pixel 3D</option></select></label><label class="control">Camera<select id="camera"><option value="chase">Behind player</option><option value="overhead">High overhead</option></select></label><label class="control">Music<select id="music"><option value="true">On</option><option value="false">Off</option></select></label><label class="control">Track<select id="track"><option value="0">Shuffle</option>'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'">Track '+(i+1)+'</option>').join('')+'</select></label><label class="control">Sound effects<select id="sfx"><option value="true">On</option><option value="false">Off</option></select></label><div class="row"><button id="full">Full screen</button><button id="done" class="primary">Done</button></div>',origin);
 for(let k of ['graphics','camera','music','track','sfx']){$(k).value=String(config[k]);$(k).onchange=()=>{config[k]=k==='track'?Number($(k).value):k==='music'||k==='sfx'?$(k).value==='true':$(k).value;save('settings',config);if(k==='graphics')resize();if(k==='camera'){cam=null;renderDirty=true};if(k==='track'){track=-1;music.removeAttribute('src')}if(!config.music)music.pause()}}$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='Unavailable'}};$('done').onclick=closeDialog}
function help(origin='menu'){panel('<h2>How to play</h2><p>Explore the park in any direction. Push forward to speed up, then coast. Brake when approaching obstacles.</p><table><tr><td><b>Steer</b></td><td>A / D or ← / →, mouse left/right, joystick</td></tr><tr><td><b>Push / brake</b></td><td>W / S or ↑ / ↓, mouse up/down, joystick</td></tr><tr><td><b>Ollie</b></td><td>Space, left click, Jump</td></tr><tr><td><b>Shuvit</b></td><td>A / D in air, horizontal mouse/joystick</td></tr><tr><td><b>Kickflip / heelflip</b></td><td>W / S in air, vertical mouse/joystick</td></tr><tr><td><b>Grab / body spin</b></td><td>Shift, right mouse or Grab. Left/right for a body spin; up/down for nose/tail grabs.</td></tr><tr><td><b>Diagonal flips</b></td><td>Up-right: Varial Kickflip<br>Up-left: Hardflip<br>Down-left: Varial Heelflip<br>Down-right: Inward Heelflip</td></tr><tr><td><b>Double tricks</b></td><td>Tap the same direction twice quickly in the air for a double flip or 360 shuvit.</td></tr><tr><td><b>Diagonal grabs</b></td><td>Hold Grab and flick diagonally: up-right Indy, up-left Melon, down-right Stalefish, down-left Method.</td></tr><tr><td><b>Grind</b></td><td>Hold E, right mouse or Grind near rail or ledge. On a rail, tap left/right for a slide; up/down for a nosegrind or 5-0.</td></tr><tr><td><b>Manual</b></td><td>Hold Q, middle mouse or Manual. Use W/S, ↑/↓ or vertical joystick/mouse to keep the balance marker centered. Release to exit safely. Hold down as you start for a Nose Manual.</td></tr><tr><td><b>Camera / pause</b></td><td>C / Esc</td></tr></table><p>Ride up ramps for bigger air. Curved half-pipes automatically turn you back into the pipe at the lip; jump near the top for more air. Tap a direction after launching to perform a complete trick. Release and tap again for another trick. Grinding automatically aligns with a rail. Jump off or release to exit.</p><p>Chain airborne tricks, grinds and manuals for a multiplier. Land and coast briefly to bank points. Repeated tricks earn less within a combo. Wipeouts lose unbanked points.</p><button class="primary" id="done">Done</button>',origin);$('done').onclick=closeDialog}
function key(r){return r.daily?'daily:'+r.day:r.mode+':'+r.diff.toLowerCase()}
function finish(reason,completed){if(!run||run.finished)return;$('balance').hidden=true;let r=run;r.finished=true;r.completed=completed;r.reason=reason;r.final=Math.max(0,Math.floor(r.score));r.eligible=r.mode!=='free'&&(!r.daily||r.ranked)&&r.final>0;music.pause();resetInput();$('touch').hidden=true;if(r.eligible){let k='scores:'+key(r),a=read(k,[]);a.push({score:r.final,date:new Date().toISOString(),id:r.id});a.sort((a,b)=>b.score-a.score);r.localRank=a.findIndex(x=>x.id===r.id)+1;save(k,a.slice(0,10));if(r.daily)save('daily:'+r.day,{id:r.id,finished:true,score:r.final})}result(r)}
function result(r){phase='result';$('overlay').hidden=false;$('menu').hidden=true;$('dialog').hidden=false;let items=[['Tricks landed',r.tricks],['Grinding',r.grindSec.toFixed(1)+' s'],['Manuals',r.manualSec.toFixed(1)+' s'],['Best combo',fmt(r.bestCombo)],['Wipeouts',r.bails],['Time',clock(r.elapsed)]];
 $('dialog').innerHTML='<h2>'+r.reason+'</h2><div class="big">'+fmt(r.final)+' pts</div>'+items.map(([a,b])=>'<div class="statline"><span>'+a+'</span><b>'+b+'</b></div>').join('')+(r.localRank&&r.localRank<=10?'<p>Local high score #'+r.localRank+'</p>':'')+(r.eligible?'<div class="row"><input id="nickname" placeholder="Nickname" maxlength="16" autocomplete="off"><button id="submit">Submit score</button></div><p id="submitStatus" class="hint"></p>':r.daily&&!r.ranked?'<p class="hint">Daily practice · Not ranked</p>':r.mode==='free'?'<p class="hint">Free Skate is unranked.</p>':'')+'<div class="row"><button id="again" class="primary">Play again</button><button id="back">Main menu</button></div>';
 if($('nickname')){$('nickname').value=read('name','');$('submit').disabled=!!r.submitted;$('submit').onclick=async()=>{let name=$('nickname').value.trim(),error=SkateOnline.nameError(name);if(error){$('submitStatus').textContent=error;return}let b=$('submit');b.disabled=true;$('submitStatus').textContent='Submitting…';try{await SkateOnline.submit(r,name);save('name',name);r.submitted=true;if(phase==='result'&&run===r&&$('submitStatus'))$('submitStatus').textContent='Score submitted.'}catch(e){if(phase==='result'&&run===r&&$('submitStatus'))$('submitStatus').textContent='Could not submit. '+e.message;b.disabled=false}}}
 $('again').onclick=()=>start(r.mode,runId(),r.day,false);$('back').onclick=mainMenu;
}
function boards(){panel('<h2>High scores</h2><div class="row"><select id="boardMode"><option value="score">Score Attack</option><option value="challenge">Challenge</option><option value="daily">Daily Challenge</option></select><select id="boardDiff"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select></div><div class="row"><button id="localScores">Local</button><button id="globalScores">Global</button></div><div id="boardRows"></div><p id="boardMsg" class="hint"></p><button class="primary" id="done">Done</button>');$('boardMode').value=mode==='free'?'score':mode;let global=false,seq=0;async function load(){let id=++seq,m=$('boardMode').value,d=$('boardDiff').value,day=today(),k=m==='daily'?'daily:'+day:m+':'+d;$('boardDiff').disabled=m==='daily';$('localScores').style.background=global?'':'#6a5a3a';$('globalScores').style.background=global?'#6a5a3a':'';$('boardRows').replaceChildren();$('boardMsg').textContent=global?'Loading…':'';try{let list=global?await SkateOnline.scores(m,d,day):read('scores:'+k,[]);if(id!==seq||!$('boardRows'))return;if(!list.length){$('boardMsg').textContent='No scores yet.';return}$('boardMsg').textContent='';for(let i=0;i<Math.min(10,list.length);i++){let row=document.createElement('div');row.className='boardrow';let rank=document.createElement('b'),name=document.createElement('span'),score=document.createElement('strong');rank.textContent=i+1;name.textContent=global?list[i].name+(list[i].date?' · '+list[i].date:''):new Date(list[i].date).toLocaleDateString();score.textContent=fmt(list[i].score);row.append(rank,name,score);$('boardRows').append(row)}}catch{if(id===seq&&$('boardMsg'))$('boardMsg').textContent='Global scores unavailable. Check the Firebase rules and connection.'}}
 $('localScores').onclick=()=>{global=false;load()};$('globalScores').onclick=()=>{global=true;load()};$('boardMode').onchange=load;$('boardDiff').onchange=load;$('done').onclick=closeDialog;load()}
async function dailyStart(){let day=today(),prior=read('daily:'+day,null),id=runId();if(prior){start('daily',id,day,false);toast('Daily practice');return}panel('<h2>Daily Challenge</h2><p>Two minutes on the same park and objectives for everyone. Complete the goals for a 2,500-point bonus. One ranked run per UTC day.</p><p id="dailyStatus" class="hint">Connecting…</p><button id="cancel">Cancel</button>');let cancelled=false,requestPanel=$('dailyStatus');$('cancel').onclick=()=>{cancelled=true;mainMenu()};try{let ok=await SkateOnline.reserve(day,id);save('daily:'+day,{id,used:true});if(cancelled||$('dailyStatus')!==requestPanel)return;start('daily',id,day,ok);if(!ok)toast('Daily practice')}catch{if(cancelled||$('dailyStatus')!==requestPanel)return;$('dailyStatus').textContent='Global connection unavailable. Practice does not use your ranked attempt.';let b=document.createElement('button');b.className='primary';b.textContent='Practice run';b.onclick=()=>start('daily',id,day,false);$('dialog').insertBefore(b,$('cancel'))}}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>chooseMode(b.dataset.mode));$('start').onclick=()=>mode==='daily'?dailyStart():start();$('pause').onclick=pause;$('settings').onclick=()=>settings();$('help').onclick=()=>help();$('scores').onclick=boards;$('park').onchange=()=>{if(phase==='menu'){preview=init('free',$('park').value==='random'?0:Number($('park').value),'Normal','preview',today(),false);setupScene(preview)}};
preview=init('free',0,'Normal','preview',today(),false);mainMenu();requestAnimationFrame(frame);
