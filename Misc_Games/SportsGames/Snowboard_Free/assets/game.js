'use strict';
const $=id=>document.getElementById(id), cv=$('slope'), ctx=cv.getContext('2d'), overlay=$('overlay'), menu=$('menu'), dialog=$('dialog'), hud=$('hud');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, dist=(a,b)=>Math.abs(a-b), fmt=n=>Math.round(n).toLocaleString(), clock=n=>Math.floor(Math.max(0,n)/60)+':'+String(Math.floor(Math.max(0,n)%60)).padStart(2,'0');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('snowboard-free:'+k))??d}catch{return d}}, save=(k,v)=>{try{localStorage.setItem('snowboard-free:'+k,JSON.stringify(v))}catch{}};
let settings={style:'cartoon',music:true,sfx:true,track:0,...read('settings',{})}, selected='survival', phase='menu', run=null, W=900,H=650,zoom=1,dpr=1, last=0, prevDialog='menu', messageUntil=0, touchDevice=matchMedia('(pointer:coarse)').matches, settingsOrigin='menu';
const modes={survival:'Survival Run',slalom:'Slalom',freestyle:'Freestyle',obstacle:'Obstacle Course',daily:'Daily Mountain'};
const mountainNames=['Alpine forest','Open slopes','Frozen lake','Rocky mountain'], weatherNames=['Clear','Snowfall','Blizzard','Fog'];
const difficultyFactors={Easy:.78,Normal:1,Hard:1.27};
const today=()=>Math.floor(Date.now()/86400000).toString(), dateLabel=d=>new Date(Number(d)*86400000).toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
const hash=s=>{let h=2166136261;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rand=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const runId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const audioRoot='assets/audio/', music=new Audio();music.volume=.32;music.preload='none';let musicIndex=-1;
function playMusic(force=false){if(!settings.music||phase!=='play'){music.pause();return}let i=settings.track?settings.track-1:(musicIndex<0?Math.floor(Math.random()*6):musicIndex);if(force||i!==musicIndex||!music.getAttribute('src')){musicIndex=i;music.src=audioRoot+'music-'+(i+1)+'.mp3';}music.play().catch(()=>{})}
music.addEventListener('ended',()=>{if(!settings.track)musicIndex=(musicIndex+1)%6;playMusic(true)});
let sounds={};function sfx(name){if(!settings.sfx)return;let a=sounds[name]||(sounds[name]=new Audio(audioRoot+name+'.wav'));a.volume=.55;a.currentTime=0;a.play().catch(()=>{})}
function resize(){let b=cv.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);zoom=clamp(W/700,.54,1.35);ctx.setTransform(dpr,0,0,dpr,0,0)}
window.addEventListener('resize',resize);resize();
const keys=new Set();let pointer={active:false,x:0,y:0,startX:0,startY:0,dx:0,dy:0,grab:false,brake:false,touch:false};let jumpRequest=false;let airMouseX=0,airMouseY=0;
function resetInput(){keys.clear();pointer.active=false;pointer.grab=false;pointer.brake=false;pointer.dx=pointer.dy=0;jumpRequest=false;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
const controls=()=>{let x=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),y=(keys.has('ArrowUp')||keys.has('w')?1:0)-(keys.has('ArrowDown')||keys.has('s')?1:0);if(pointer.active&&run){if(pointer.touch){x=x||clamp(pointer.dx/60,-1,1);y=y||clamp(pointer.dy/65,-1,1)}else{x=x||clamp((pointer.x-W/2)/(W*.33),-1,1);y=y||clamp((pointer.y-H*.34)/(H*.38),-1,1)}}return{x,y,grab:keys.has('Shift')||pointer.grab,brake:pointer.brake}}
window.addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape'].includes(k))e.preventDefault();if(k==='Escape'&&!e.repeat){if(phase==='play')pause();else if(phase==='pause')resume();else if(phase==='dialog')closeDialog();else if(phase==='result')mainMenu();return}keys.add(k);if(k===' '&&!e.repeat&&phase==='play')jumpRequest=true});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>{if(phase==='play')pause();resetInput()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});
cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerdown',e=>{if(phase!=='play')return;e.preventDefault();pointer.active=true;pointer.touch=e.pointerType==='touch';pointer.startX=pointer.x=e.clientX;pointer.startY=pointer.y=e.clientY;pointer.dx=pointer.dy=0;if(e.button===2)pointer.grab=true;else if(!pointer.touch)jumpRequest=true;else{try{cv.setPointerCapture(e.pointerId)}catch{}}});
cv.addEventListener('pointermove',e=>{if(phase!=='play')return;if(e.pointerType==='touch'&&!pointer.active)return;pointer.active=true;pointer.touch=e.pointerType==='touch';pointer.x=e.clientX;pointer.y=e.clientY;pointer.dx=e.clientX-pointer.startX;pointer.dy=e.clientY-pointer.startY});
function pointerUp(e){if(e.button===2)pointer.grab=false;if(e.pointerType==='touch'){pointer.active=false;pointer.dx=pointer.dy=0}}window.addEventListener('pointerup',pointerUp);window.addEventListener('pointercancel',pointerUp);
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpRequest=true});for(let [id,k] of [['grab','grab'],['brake','brake']]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();pointer[k]=true;$(id).classList.add('held');$(id).setPointerCapture(e.pointerId)});for(let evt of ['pointerup','pointercancel','lostpointercapture'])$(id).addEventListener(evt,()=>{pointer[k]=false;$(id).classList.remove('held')})}
function toast(s,t=1.6){$('toast').textContent=s;messageUntil=(run?.elapsed||0)+t}
function mountainAt(r,y){let n=Math.floor(y/12000);return (r.baseMountain+n)%4}
function weatherAt(r,t){return r.weather[Math.floor(t/42)%r.weather.length]}
function pathCenter(i,seed){return Math.sin(i*.19+(seed%419)*.01)*130+Math.sin(i*.063)*80}
function generate(r,i){let rng=rand(hash(r.seed+':'+i)), y=i*360+220, center=pathCenter(i,r.seed), biome=mountainAt(r,y), f=r.factor, level=clamp(y/70000,0,1), wide=biome===1||biome===2, count=Math.floor((2+level*2+(r.mode==='obstacle'?2:0))*f), out=[];
let kinds=biome===0?['tree','tree','tree','rock','mogul','snowman','rider']:biome===1?['mogul','rider','rock','fence','snowman','tree']:biome===2?['ice','ice','rock','rider','snowman','fence']:['rock','rock','cliff','tree','mogul','fence'];
for(let j=0;j<count+3;j++){let x=(rng()-.5)*1050, yy=y+rng()*300;if(i<2&&Math.abs(x)<130)continue;if(Math.abs(x-center)<75&&r.mode!=='freestyle')continue;let kind=kinds[Math.floor(rng()*kinds.length)];out.push({kind,x,y:yy,r:kind==='tree'?19:kind==='cliff'?45:kind==='fence'?33:kind==='ice'?35:kind==='rock'?20:kind==='snowman'?16:kind==='rider'?13:18,variant:rng()})}
if(i%((r.mode==='freestyle')?1:3)===0&&i>0)out.push({kind:'ramp',x:center+(rng()-.5)*180,y:y+65,r:30});
if(i%((r.mode==='slalom')?2:5)===0&&i>1)out.push({kind:'gate',x:center,y:y+110,r:r.mode==='slalom'?63:59,number:Math.floor(i/2)});
return out}
function init(mode,diff,mountain,daily,ranked,id,day){let seed=daily?hash('SnowboardFree-v1-'+day):hash(id),rng=rand(seed),weather=[0,1,2,3].map(()=>Math.floor(rng()*4));weather.unshift(daily?0:Math.floor(rng()*4));let actual=daily?'survival':mode;return{mode:actual,diff,day,daily,ranked,id,seed,factor:difficultyFactors[diff],baseMountain:mountain==='Random'?Math.floor(rng()*4):mountainNames.indexOf(mountain),weather,elapsed:0,x:0,y:0,vx:0,speed:180,score:0,crashes:0,gates:0,missed:0,tricks:0,near:0,z:0,air:0,airTotal:0,spin:0,flip:0,grabTime:0,boost:0,stun:0,immune:0,monster:null,nextMonster:60,escapes:0,chunk:-1,objects:[],trail:[],trailTimer:0,particles:[],length:actual==='slalom'?23000:actual==='obstacle'?24500:Infinity,limit:actual==='survival'?300:actual==='freestyle'?180:240,finished:false,notice:'',deltaTime:0}}
function startRun(mode=selected,daily=false,ranked=false,id=runId(),day=today()){run=init(mode,daily?'Normal':$('difficulty').value,daily?'Random':$('mountain').value,daily,ranked,id,day);phase='play';overlay.hidden=true;hud.hidden=false;$('touch').hidden=!touchDevice;$('modeLabel').textContent=daily?'Daily Mountain':modes[run.mode];$('toast').textContent='';$('alert').textContent='';resetInput();playMusic();updateHUD();toast('GO!',1)}
function leap(r,ramp=false){if(r.air>0||r.stun>0)return;airMouseX=pointer.x;airMouseY=pointer.y;r.airTotal=ramp?1.42:.86;r.air=r.airTotal;r.spin=0;r.flip=0;r.grabTime=0;sfx('jump')}
function land(r){let spin=Math.floor((Math.abs(r.spin)+.13)/.78),flip=Math.floor((Math.abs(r.flip)+.12)/.79),grab=r.grabTime>.16,partial=(Math.abs(r.spin)>.45&&spin===0)||(Math.abs(r.flip)>.45&&flip===0);if(partial){crash(r,true);toast('Missed landing');return}let pts=25+spin*150+flip*250+(grab?50:0),combo=Number(spin>0)+Number(flip>0)+Number(grab);if(combo>=2)pts*=2;if(combo){r.tricks++;r.boost=Math.min(2.8,1.2+combo*.5);if(r.mode==='survival'||r.mode==='freestyle')r.score+=pts;toast([spin?'Spin':'',flip?'Flip':'',grab?'Grab':''].filter(Boolean).join(' + ')+(r.mode==='survival'||r.mode==='freestyle'?'  +'+pts:' · Boost!'));}else if(r.mode==='survival'||r.mode==='freestyle'){r.score+=25;toast('Jump +25',.7)}sfx('land')}
function crash(r,big){if(r.immune>0)return;r.crashes++;r.speed*=big?.28:.62;r.stun=big?1.4:.45;r.immune=big?2.4:1.15;r.air=0;r.z=0;r.vx*=.3;r.boost=0;if(r.mode==='obstacle')r.deltaTime+=big?5:2;if(r.mode==='slalom')r.deltaTime+=big?3:1;sfx('crash');toast(big?'Wipeout!':'Collision!',1.2)}
function update(r,dt){r.elapsed+=dt;r.stun=Math.max(0,r.stun-dt);r.immune=Math.max(0,r.immune-dt);r.boost=Math.max(0,r.boost-dt);const c=controls(),weather=weatherAt(r,r.elapsed),biome=mountainAt(r,r.y),ice=r.ice>0;r.ice=Math.max(0,(r.ice||0)-dt);
let target=242*r.factor+(r.mode==='survival'?Math.min(95,r.elapsed*.30):0)+c.y*65+(r.boost?100:0);if(c.brake)target=95;if(r.stun>0)target=62;target*=weather===2?.88:1;
r.speed=lerp(r.speed,Math.max(50,target),dt*(r.stun?5:1.8));let steer=ice||biome===2?.95:weather===2?1.55:weather===1?2.25:2.9;
if(r.air>0){r.air-=dt;r.z=Math.max(0,Math.sin(Math.PI*(r.air/r.airTotal))*((r.airTotal>1)?78:40));let ax=c.x,ay=c.y;if(pointer.active&&!pointer.touch){if(!keys.has('a')&&!keys.has('d')&&!keys.has('ArrowLeft')&&!keys.has('ArrowRight'))ax=clamp((pointer.x-airMouseX)/55,-1,1);if(!keys.has('w')&&!keys.has('s')&&!keys.has('ArrowUp')&&!keys.has('ArrowDown'))ay=clamp((pointer.y-airMouseY)/55,-1,1)}if(Math.abs(ax)>.24)r.spin+=ax*dt*1.5;if(Math.abs(ay)>.4)r.flip+=ay*dt*1.4;if(c.grab)r.grabTime+=dt;if(r.air<=0){r.air=0;r.z=0;land(r)}}else if(jumpRequest)leap(r);jumpRequest=false;
r.vx=lerp(r.vx,(r.stun?0:c.x)*Math.min(240,140+r.speed*.28),dt*steer);r.x=clamp(r.x+r.vx*dt,-480,480);let old=r.y;r.y+=r.speed*dt;if(r.mode==='survival')r.score+=(r.y-old)*.032;
while(r.chunk<Math.floor((r.y+H/zoom+250)/360)){r.chunk++;r.objects.push(...generate(r,r.chunk))}
for(let o of r.objects){if(o.done)continue;let dy=o.y-r.y,dx=dist(o.x,r.x);if(o.kind==='rider'&&Math.abs(dy)<600)o.x+=Math.sin(r.elapsed*1.9+o.variant*7)*28*dt;
if(o.kind==='gate'&&old<o.y&&r.y>=o.y){o.done=true;if(dx<o.r){r.gates++;if(r.mode==='survival'||r.mode==='slalom')r.score+=r.mode==='slalom'?500:150;sfx('gate');toast('Gate '+(r.mode==='slalom'?'+500':r.mode==='survival'?'+150':'✓'),.85)}else if(r.mode==='slalom'){r.missed++;r.deltaTime+=4;toast('Missed gate +4s',1)}continue}
if(dy<-30){o.done=true;if(!['ice','ramp','gate','mogul'].includes(o.kind)&&dx<o.r+34&&dx>o.r+10&&r.mode==='survival'){r.near++;r.score+=40;toast('Near miss +40',.8)}continue}
if(Math.abs(dy)<23&&dx<o.r+9){if(o.kind==='ramp'){if(!r.air&&!r.stun){leap(r,true);o.done=true}continue}if(o.kind==='ice'){r.ice=1.4;continue}if(o.kind==='gate')continue;if(r.z>(o.kind==='tree'?72:27))continue;if(o.kind==='mogul'){r.speed*=.8;o.done=true;continue}o.done=true;crash(r,['tree','rock','cliff','fence'].includes(o.kind))}}
r.objects=r.objects.filter(o=>o.y>r.y-H/zoom-120);
r.trailTimer+=dt;if(r.trailTimer>.045){r.trailTimer=0;if(!r.air){r.trail.push({x:r.x,y:r.y});if(r.trail.length>140)r.trail.shift();if(Math.abs(r.vx)>40||r.boost){for(let k=0;k<3;k++)r.particles.push({x:r.x+(Math.random()-.5)*15,y:r.y,life:.36+Math.random()*.25,vx:-r.vx*.25+(Math.random()-.5)*45,vy:-35-Math.random()*60})}}}
for(let p of r.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}r.particles=r.particles.filter(p=>p.life>0);if(r.mode==='survival'){if(!r.monster&&r.elapsed>=r.nextMonster){r.monster={x:r.x+40,y:r.y-255,age:0};sfx('monster');toast('FROST BEAST!',2)}if(r.monster){let m=r.monster;m.age+=dt;let pursuit=(205+(r.elapsed-60)*.22)*r.factor;m.y+=pursuit*dt;m.x=lerp(m.x,r.x,dt*.85);let gap=r.y-m.y;if(gap>530){r.monster=null;r.escapes++;r.nextMonster=r.elapsed+Math.max(12,35-r.elapsed*.06);toast('Escaped! +500');r.score+=500}else if(gap<20&&dist(m.x,r.x)<40){finish('Caught by the Frost Beast');return}else if(gap<-50)m.y=r.y-45}}
if(r.elapsed>=r.limit){if(r.mode==='survival'){r.score+=2500;finish('Five minutes survived!',true)}else if(r.mode==='freestyle')finish('Time up!',true);else finish('Time limit reached');return}
if(r.y>=r.length){if(r.mode==='obstacle')r.score=Math.max(1,Math.round(30000-(r.elapsed+r.deltaTime)*100));else r.score+=Math.max(0,Math.round(10000-(r.elapsed+r.deltaTime)*65));finish('Finish line!',true)}
}
const C={snow:'#e8f5fa',shade:'#c9e3ee',pine:'#225e61',pine2:'#347f73',rock:'#7796a5'};
let g=ctx;function ellipse(x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fill()}function poly(points,color,stroke){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}}function line(x,y,x2,y2,col,w=1){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function sprite(o,pixel){let s=o.r/20;g.save();if(pixel){g.translate(Math.round(o.sx/3)*3,Math.round(o.sy/3)*3)}else g.translate(o.sx,o.sy);switch(o.kind){
case'tree':if(pixel){rect(-15,0,34,8,'#b5d4df');rect(-3,-5,7,16,'#755848');for(let j=0;j<3;j++){let w=20+j*12;rect(-w/2,-44+j*13,w,13,j%2?'#297567':'#21565a');rect(-w/2,-44+j*13,w,4,'#e6f7f9')}}else{ellipse(9,6,25,8,'#a0c8d67d');rect(-4,-8,8,19,'#765d4f');for(let j=2;j>=0;j--){let w=11+j*7,y=-48+j*14;poly([[0,y],[-w,y+30],[w,y+30]],j===1?'#357d72':C.pine);poly([[0,y],[-w*.47,y+14],[2,y+10],[w*.65,y+16]],'#eaf9fc')}}break;
case'rock':if(pixel){rect(-16,0,34,8,'#adcbd8');rect(-15,-12,29,20,'#7893a2');rect(-9,-17,20,8,'#b5cfda');rect(-15,-3,6,11,'#587985')}else{ellipse(7,7,23,8,'#a6cbd8');poly([[-19,4],[-14,-13],[-3,-18],[13,-10],[20,6],[3,13]],'#778e9e','#6e8998');poly([[-14,-13],[-3,-18],[13,-10],[5,-4],[-7,-6]],'#e9f7fc');poly([[5,-4],[13,-10],[20,6],[3,13]],'#547585')}break;
case'fence':for(let j=-1;j<=1;j++){rect(j*22-3,-16,6,25,'#624c42');rect(j*22-5,-18,10,4,'#f7fbfc')}rect(-25,-11,50,6,'#db9c54');rect(-25,0,50,5,'#b57947');break;
case'snowman':ellipse(5,8,17,6,'#b6d9e6');ellipse(0,1,12,12,'#fdfefe');ellipse(0,-13,8,8,'#fff');line(-10,-1,-18,-10,'#977650',2);line(10,-1,19,-11,'#977650',2);rect(-8,-23,16,5,'#2b4560');rect(-5,-29,10,7,'#2b4560');ellipse(-3,-15,1.5,1.5,'#25475b');ellipse(3,-15,1.5,1.5,'#25475b');poly([[0,-12],[9,-10],[0,-9]],'#f09c42');break;
case'rider':rider(0,0,Math.sin(o.variant*30)*.4,0,pixel,'#eaa143',false,0,0,0);break;
case'mogul':ellipse(0,3,25,8,'#b4d5e3');ellipse(-2,-2,23,9,'#f7fdff');break;
case'ice':ellipse(0,0,44,23,'#9cdbefba');ellipse(-7,-6,28,10,'#c7f1f9');line(-17,8,7,-9,'#f0fcff',2);break;
case'cliff':poly([[-46,-10],[-26,-26],[10,-25],[42,-9],[35,20],[-30,26]],'#728e9e');poly([[-46,-10],[-26,-26],[10,-25],[42,-9],[18,-1],[-8,-7],[-26,2]],'#e1f2f9');line(-21,1,-23,21,'#3c6277',3);line(14,0,12,17,'#3c6277',3);break;
case'ramp':poly([[-34,13],[-28,-24],[28,-24],[34,13]],'#95c5d8','#6b9fb3');poly([[-28,-24],[28,-24],[34,0],[-34,0]],'#f4feff');poly([[-10,-16],[0,-6],[10,-16],[5,-16],[0,-11],[-5,-16]],'#229db3');line(-34,13,34,13,'#377c97',4);break;
case'gate':{let color=o.number%2?'#e65869':'#237fc9';line(-o.r,0,o.r,0,color+'88',3);for(let sign of [-1,1]){let x=sign*o.r;line(x,6,x,-28,'#36566c',3);poly([[x,-28],[x-sign*22,-28],[x-sign*22,-12],[x,-12]],color);ellipse(x,6,5,3,'#a6c4d1')}break}
}g.restore()}
// A tiny orthographic 3D model. Yaw spins about the vertical axis; pitch
// flips around the rider's horizontal axis, through their centre of mass.
const riderMeshes=new Map();
function riderMesh(color,pose,pixel){
  const key=[color,pose,pixel].join(':');if(riderMeshes.has(key))return riderMeshes.get(key);
  const faces=[],sides=pixel?6:8,bands=pixel?3:4;
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,n)=>a.map(v=>v*n),add=(a,b)=>a.map((v,i)=>v+b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>scale(a,1/(Math.hypot(...a)||1));
  function face(v,col,centre){
    let n=cross(sub(v[1],v[0]),sub(v[2],v[0]));if(Math.hypot(...n)<.001)return;
    const c=v.reduce((a,b)=>add(a,b),[0,0,0]).map(n=>n/v.length);
    if(dot(n,sub(c,centre))<0)n=scale(n,-1);
    faces.push({v,n:unit(n),col});
  }
  function ell(cx,cy,cz,rx,ry,rz,col,basis=[[1,0,0],[0,1,0],[0,0,1]]){
    const centre=[cx,cy,cz],rows=[];
    for(let j=0;j<=bands;j++){
      let lat=Math.PI*j/bands,ring=[];
      for(let i=0;i<sides;i++){let th=2*Math.PI*i/sides;
        let u=[rx*Math.sin(lat)*Math.cos(th),ry*Math.sin(lat)*Math.sin(th),rz*Math.cos(lat)];
        ring.push(add(centre,add(add(scale(basis[0],u[0]),scale(basis[1],u[1])),scale(basis[2],u[2]))));
      }rows.push(ring);
    }
    for(let j=0;j<bands;j++)for(let i=0;i<sides;i++){
      let k=(i+1)%sides;
      const v=j===0?[rows[j][i],rows[j+1][i],rows[j+1][k]]:j===bands-1?[rows[j][i],rows[j+1][i],rows[j][k]]:[rows[j][i],rows[j+1][i],rows[j+1][k],rows[j][k]];
      face(v,col,centre);
    }
  }
  function limb(a,b,r,col){
    let axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])>.92?[0,1,0]:[0,0,1])),v=cross(axis,u),c=scale(add(a,b),.5);
    ell(...c,r,r,Math.hypot(...sub(b,a))*.5+r*.68,col,[u,v,axis]);
  }
  // Rounded, upturned board with separate top, dark edge, and bright base.
  let outline=[[-24,0],[-21,-4.8],[-15,-6],[15,-6],[21,-4.8],[24,0],[21,4.8],[15,6],[-15,6],[-21,4.8]];
  let top=outline.map(([x,y])=>[x,y,1+Math.max(0,Math.abs(x)-18)*.34]),bottom=top.map(([x,y,z])=>[x,y,z-2.4]);
  const bc=[0,0,.1];
  for(let i=0;i<outline.length;i++){let j=(i+1)%outline.length;face([top[i],top[j],[0,0,1]],i<5?'#4dc5ea':'#247fa9',bc);face([bottom[i],bottom[j],[0,0,-1.4]],i<5?'#ed9b36':'#ffbd55',bc);face([top[i],top[j],bottom[j],bottom[i]],'#153b56',bc)}
  // Broad high-contrast panels make the board's orientation easy to read.
  for(let z of [1.05,-1.45]){let c=z>0?'#d3f7ff':'#123d64';face([[-3,-5,z],[3,-5,z],[7,5,z],[1,5,z]],c,[0,0,0]);}
  const h=pose==='grab'?5:pose==='air'?3:0, hip=[0,-1,18-h], chest=[1,0,27-h], head=[2,0,36-h];
  // Feet and bindings remain attached to the board throughout the rotation.
  for(let sign of [-1,1]){
    const foot=[sign*8,1,4],knee=[sign*9,4,11-h*.35],hips=[sign*5,-1,18-h];
    ell(sign*8,1,3.1,4.8,4.5,2.7,'#142d44');limb(foot,knee,3.5,'#233f5c');limb(knee,hips,4,'#304e69');
  }
  ell(...hip,6.7,4.9,5.7,'#263f58');
  ell(...chest,9,6,10.5,color);
  // Jacket zipper and small pack are on different sides, so a spin reveals the back.
  limb([1,5.9,19-h],[1,5.9,32-h],.8,'#ffc272');
  ell(1,-5,27-h,6.1,3.2,7.7,'#2c5971');
  for(let sign of [-1,1]){
    let shoulder=[sign*7,0,30-h],elbow=[sign*(pose==='grab'?11:14),pose==='grab'?2:1,pose==='grab'?17:24-h],hand=[sign*(pose==='grab'?13:17),pose==='grab'?5:3,pose==='grab'?4:22-h];
    limb(shoulder,elbow,3.8,color);limb(elbow,hand,3.2,color);ell(...hand,3.2,3.2,3.4,'#284759');
  }
  ell(...head,8.1,7.2,8.5,'#163b55');
  // Helmet rim, goggles and face on front; no goggles on the back view.
  ell(2,5.7,35-h,6.6,2.8,3.1,'#dbf6ff');
  ell(2,6.5,34.9-h,5.5,2.2,2.1,'#6dc7e4');
  ell(2,5.4,31.8-h,4.3,2,1.5,'#dfac81');
  ell(2,-.5,43-h,3.5,3.8,1.3,'#3f7893');
  riderMeshes.set(key,faces);return faces;
}
function rider(x,y,angle,z,pixel,color='#eb6a48',grab=false,spin=0,flip=0,stun=0){
  g.save();g.translate(x,y);
  ellipse(4,5,19*(1-z/170),7*(1-z/170),'#5a9ab05c');
  const pose=grab?'grab':z>0?'air':'ground',pivot=pose==='grab'?17:pose==='air'?19:21;
  // Spin is a yaw, not a 2D image twist. Flip is a genuine tumble.
  const yaw=angle-.32+spin*Math.PI*2,pitch=flip*Math.PI*2+(stun?Math.PI*.43:0);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const tilt=stun?0:angle*.17,st=Math.sin(tilt),ct=Math.cos(tilt);
  function rotate(v){
    let [a,b,c]=v;let b1=b*cp-c*sp,c1=b*sp+c*cp;
    let a1=a*ct+c1*st,c2=-a*st+c1*ct;
    return [a1*cy-b1*sy,a1*sy+b1*cy,c2];
  }
  const depth=v=>v[1]*.81+v[2]*.586;
  const shade=(col,light)=>{const n=parseInt(col.slice(1),16);return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(clamp(v*light,0,255))).join(',')+')'};
  const projected=[];
  for(const face of riderMesh(color,pose,pixel)){
    const n=rotate(face.n);if(depth(n)<-.001)continue;
    const v=face.v.map(([a,b,c])=>rotate([a,b,c-pivot]));
    const d=v.reduce((sum,p)=>sum+depth(p),0)/v.length;
    let light=clamp(.78+(-n[0]*.28+n[1]*.15+n[2]*.34),.62,1.22);
    if(pixel)light=Math.round(light*4)/4;
    const points=v.map(p=>{let X=p[0],Y=p[1]*.586-(p[2]+pivot)*.81-z+4;return pixel?[Math.round(X/1.5)*1.5,Math.round(Y/1.5)*1.5]:[X,Y]});
    projected.push({points,d,col:shade(face.col,light)});
  }
  projected.sort((a,b)=>a.d-b.d);
  for(const f of projected){poly(f.points,f.col);g.strokeStyle=f.col;g.lineWidth=.45;g.stroke();}
  g.restore();
}
// Visual rotation follows the existing trick units. On a successful rotation,
// blend to the nearest completed turn over the last fraction of the jump.
function visualTurn(raw,unit,assist,remaining){
  const abs=Math.abs(raw),turns=Math.floor((abs+assist)/unit),sign=Math.sign(raw),fraction=raw/unit;
  if(remaining>.16||!turns)return fraction;
  const t=clamp(1-remaining/.16,0,1),smooth=t*t*(3-2*t);
  return lerp(fraction,sign*turns,smooth);
}
function monster(x,y,pixel,t){g.save();g.translate(x,y);ellipse(4,12,24,9,'#629bb36b');let bounce=Math.sin(t*10)*4;g.translate(0,bounce);if(pixel){rect(-24,-24,48,38,'#224b70');rect(-16,-37,32,21,'#365f91');rect(-23,-37,9,11,'#d8e7f5');rect(14,-37,9,11,'#d8e7f5');rect(-10,-28,6,5,'#ffce6c');rect(4,-28,6,5,'#ffce6c');rect(-27,0,12,16,'#365f91');rect(14,0,12,16,'#365f91')}else{ellipse(-12,6,9,14,'#264c77');ellipse(12,6,9,14,'#264c77');ellipse(0,-10,24,27,'#3f6899');ellipse(-22,-3,10,18,'#315782');ellipse(22,-3,10,18,'#315782');ellipse(0,-32,17,16,'#284c79');poly([[-15,-41],[-22,-54],[-6,-44]],'#b8d9e9');poly([[15,-41],[22,-54],[6,-44]],'#b8d9e9');ellipse(-7,-33,4,3,'#ffcb69');ellipse(7,-33,4,3,'#ffcb69');ellipse(0,-24,8,4,'#183550');poly([[-7,-25],[-3,-21],[-2,-25],[3,-25],[5,-21],[7,-25]],'#e8f6ff');ellipse(0,-4,13,16,'#759ac0')}g.restore()}
let bgDemo=init('survival','Normal','Alpine forest',false,false,'menu',today());bgDemo.y=500;bgDemo.chunk=4;for(let i=0;i<5;i++)bgDemo.objects.push(...generate(bgDemo,i));
function render(r){let pixel=settings.style==='pixel', px=W/2,py=H*.34, z=zoom, biome=mountainAt(r,r.y), weather=weatherAt(r,r.elapsed);g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=!pixel;let gradient=g.createLinearGradient(0,0,0,H);gradient.addColorStop(0,['#cce4ed','#d5edf5','#b4dbe9','#cbdee7'][biome]);gradient.addColorStop(1,['#f1faff','#f7fcff','#d5eff8','#e3f2f7'][biome]);g.fillStyle=gradient;g.fillRect(0,0,W,H);
g.save();g.translate(px,py);g.scale(z,z);let left=-W/(2*z),right=-left,top=-py/z,bottom=(H-py)/z;const off=r.y;let segment=Math.floor((off+top)/145);for(let i=segment;i<segment+Math.ceil(H/z/145)+2;i++){let rnd=rand(hash(r.seed+':snow'+i)),sy=i*145-off;for(let k=0;k<15;k++){let x=(rnd()-.5)*1200-r.x,y=sy+rnd()*145;if(x<left-25||x>right+25)continue;let len=10+rnd()*35;if(pixel)rect(x,y,len,2,'#afcfdc65');else line(x,y,x+len,y+3,'#afcfdc65',1.1)}}
for(let edge of [-1,1]){let x=edge*525-r.x;if(x>left-40&&x<right+40){rect(x-15,top,30,bottom-top,'#9cc7d970');line(x,top,x,bottom,'#7eafc6',2)}}
if(r.mode==='slalom'){g.strokeStyle='#79bad233';g.lineWidth=100;g.beginPath();for(let i=Math.floor((r.y+top)/360);i*360<r.y+bottom+360;i++){let x=pathCenter(i,r.seed)-r.x,y=i*360-r.y;if(i===Math.floor((r.y+top)/360))g.moveTo(x,y);else g.lineTo(x,y)}g.stroke()}
for(let i=1;i<r.trail.length;i++){let a=r.trail[i-1],b=r.trail[i];if(b.y-r.y<top-10)continue;line(a.x-r.x,a.y-r.y,b.x-r.x,b.y-r.y,'#77adc14c',3)}
for(let p of r.particles){g.globalAlpha=clamp(p.life*2,0,.8);if(pixel)rect(p.x-r.x,p.y-r.y,3,3,'#ffffff');else ellipse(p.x-r.x,p.y-r.y,3,2,'#ffffff');g.globalAlpha=1}let draw=r.objects.filter(o=>o.y-r.y>top-80&&o.y-r.y<bottom+75&&Math.abs(o.x-r.x)<right+80).map(o=>({o,y:o.y-r.y}));draw.push({player:true,y:0});if(r.monster){draw.push({beast:true,y:r.monster.y-r.y})}draw.sort((a,b)=>a.y-b.y);for(let a of draw){if(a.player){if(!(r.immune&&Math.floor(r.immune*10)%2===0&&r.stun===0))rider(0,0,clamp(r.vx/250,-1,1)*.65,r.z,pixel,'#eb6a48',r.grabTime>0&&r.air>0,r.air?visualTurn(r.spin,.78,.13,r.air):0,r.air?visualTurn(r.flip,.79,.12,r.air):0,r.stun);continue}if(a.beast){let my=Math.max(top+35,a.y);monster(r.monster.x-r.x,my,pixel,r.elapsed);continue}let o=a.o;if(o.done&&o.kind==='gate')g.globalAlpha=.35;sprite({...o,sx:o.x-r.x,sy:a.y},pixel);g.globalAlpha=1}
if(Number.isFinite(r.length)){let sy=r.length-r.y;if(sy>top-40&&sy<bottom+40){for(let i=-30;i<30;i++)rect(i*24-r.x,sy,24,13,i%2?'#143e56':'#fff');g.font='bold 16px system-ui';g.fillStyle='#123d58';g.textAlign='center';g.fillText('FINISH',0,sy-12)}}g.restore();
if(r.mode==='slalom'&&phase==='play'){let next=r.objects.filter(o=>o.kind==='gate'&&!o.done&&o.y>=r.y).sort((a,b)=>a.y-b.y)[0];if(next){let xx=W/2+(next.x-r.x)*zoom;if(xx<25||xx>W-25){g.fillStyle='#176b8a';g.font='bold 20px system-ui';g.textAlign='center';g.fillText(xx<25?'◀ GATE':'GATE ▶',xx<25?44:W-44,H*.68)}}}
if(weather===1||weather===2){let amount=weather===2?105:35;for(let i=0;i<amount;i++){let x=((i*97.421+r.elapsed*(weather===2?90:22))%W+W)%W,y=((i*63.87+r.elapsed*(weather===2?135:55))%H+H)%H;line(x,y,x+2,y+3,'#ffffffb0',weather===2?2:1)}if(weather===2){g.fillStyle='#e0f3fa32';g.fillRect(0,0,W,H)}}if(weather===3){let fog=g.createLinearGradient(0,H*.3,0,H);fog.addColorStop(0,'#e6f6fc00');fog.addColorStop(1,'#e6f6fcb5');g.fillStyle=fog;g.fillRect(0,0,W,H)}}
function updateHUD(){let r=run;if(!r)return;$('score').textContent=fmt(r.score);$('distance').textContent=fmt(r.y/8)+' m';$('speed').textContent=Math.round(r.speed*.45);$('terrain').textContent=mountainNames[mountainAt(r,r.y)]+' · '+weatherNames[weatherAt(r,r.elapsed)];$('clock').textContent=Number.isFinite(r.length)?clock(r.elapsed):clock(Math.ceil(r.limit-r.elapsed));$('progress').style.width=clamp((Number.isFinite(r.length)?r.y/r.length:r.elapsed/r.limit)*100,0,100)+'%';$('progress').classList.toggle('danger',!!r.monster);$('alert').textContent=r.monster?'FROST BEAST · '+Math.max(0,Math.round((r.y-r.monster.y)/8))+' m behind':'';if(r.elapsed>messageUntil)$('toast').textContent=''}
let acc=0,hudTimer=0;function frame(t){let dt=Math.min(.1,Math.max(0,(t-last)/1000));last=t;if(phase==='play'&&run){acc+=dt;while(acc>=1/60&&phase==='play'){update(run,1/60);acc-=1/60}hudTimer+=dt;if(hudTimer>.1){updateHUD();hudTimer=0}}else acc=0;render(run||bgDemo);requestAnimationFrame(frame)}
function panel(html,origin='menu'){prevDialog=origin;phase='dialog';overlay.hidden=false;menu.hidden=true;dialog.hidden=false;dialog.innerHTML=html;dialog.scrollTop=0}
function mainMenu(){phase='menu';run=null;overlay.hidden=false;menu.hidden=false;dialog.hidden=true;hud.hidden=true;$('touch').hidden=true;$('alert').textContent='';$('toast').textContent='';music.pause();resetInput();$('dayLabel').textContent=dateLabel(today())+' · '+(read('daily:'+today(),null)?'Practice':'1 attempt');$('daily').disabled=false}
function closeDialog(){if(prevDialog==='pause'){pause();return}if(prevDialog==='result'&&run){resultPanel(run);return}mainMenu()}
function pause(){if(!run)return;phase='pause';overlay.hidden=false;menu.hidden=true;dialog.hidden=false;$('touch').hidden=true;music.pause();resetInput();dialog.innerHTML='<h2>Paused</h2><button id="resume" class="primary">Resume</button><div class="row"><button id="psettings">Settings</button><button id="phelp">How to play</button></div><button id="restart">Restart run</button><button id="quit">End run</button><button id="pback">Main menu</button>';dialog.querySelector('#resume').onclick=resume;dialog.querySelector('#psettings').onclick=()=>showSettings('pause');dialog.querySelector('#phelp').onclick=()=>showHelp('pause');dialog.querySelector('#restart').onclick=()=>confirmAction('Restart this run?',run.daily?'The ranked attempt is already used. Restart in practice.':'The current run will be discarded.',()=>{let r=run;startRun(r.mode,r.daily,false,runId(),r.day)},'pause');dialog.querySelector('#quit').onclick=()=>confirmAction('End this run?','Your result will be recorded if eligible.',()=>finish('Run ended'), 'pause');dialog.querySelector('#pback').onclick=()=>confirmAction('Return to menu?','This run will be discarded.',mainMenu,'pause')}
function resume(){phase='play';overlay.hidden=true;$('touch').hidden=!touchDevice;resetInput();playMusic()}
function confirmAction(title,body,yes,origin){panel('<h2>'+title+'</h2><p>'+body+'</p><div class="row"><button id="no">Cancel</button><button id="yes" class="primary">Confirm</button></div>',origin);$('no').onclick=closeDialog;$('yes').onclick=yes}
function showSettings(origin='menu'){panel('<h2>Settings</h2><label class="label">Graphics<select id="style"><option value="cartoon">Modern cartoon</option><option value="pixel">Retro pixel art</option></select></label><label class="label">Music<select id="music"><option value="true">On</option><option value="false">Off</option></select></label><label class="label">Music track<select id="track"><option value="0">Shuffle all</option>'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'">Track '+(i+1)+'</option>').join('')+'</select></label><label class="label">Sound effects<select id="sfx"><option value="true">On</option><option value="false">Off</option></select></label><div class="row"><button id="full">Full screen</button><button id="done" class="primary">Done</button></div>',origin);for(let k of ['style','music','track','sfx']){$(k).value=String(settings[k]);$(k).onchange=()=>{settings[k]=k==='track'?Number($(k).value):k==='style'?$(k).value:$(k).value==='true';save('settings',settings);if(k==='track'){musicIndex=-1;music.removeAttribute('src')}if(!settings.music)music.pause()}}$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='Unavailable'}};$('done').onclick=closeDialog}
function showHelp(origin='menu'){panel('<h2>How to play</h2><p>Ride downhill automatically. Avoid obstacles, pass between gate flags and hit ramps for big air. Crashes slow you down; there are no lives.</p><table><tr><td><b>Steer</b></td><td>A / D, arrows, mouse left/right, swipe</td></tr><tr><td><b>Speed / brake</b></td><td>W / S, ↑ / ↓, mouse down/up, swipe down/up or Brake</td></tr><tr><td><b>Jump</b></td><td>Space, left click, Jump button</td></tr><tr><td><b>Spin / flip</b></td><td>Steer left/right or up/down in the air</td></tr><tr><td><b>Grab</b></td><td>Shift, right click, Grab button</td></tr><tr><td><b>Pause</b></td><td>Esc or pause icon</td></tr></table><p><b>Tricks:</b> Jump 25, spin 150, flip 250, grab 50. Combine two types for 2× points. Complete your rotations before landing. Tricks boost speed.</p><p><b>Survival:</b> 5 minutes, distance + tricks + gates + near misses. Escape the Frost Beast by building a lead. Finish all five minutes for +2,500.</p><p><b>Slalom:</b> Pass gates, avoid time penalties. <b>Freestyle:</b> 3 minutes of tricks. <b>Obstacle:</b> Finish as fast as possible; crashes add time.</p><button id="done" class="primary">Done</button>',origin);$('done').onclick=closeDialog}
function boardKey(r){return r.daily?'daily:'+r.day:r.mode+':'+r.diff.toLowerCase()}
function finish(reason,completed=false){if(!run||run.finished)return;let r=run;r.finished=true;r.reason=reason;r.completed=completed;r.final=Math.max(0,Math.floor(r.score));r.eligible=(!r.daily||r.ranked)&&(r.mode!=='obstacle'&&r.mode!=='slalom'||completed);phase='result';resetInput();music.pause();$('touch').hidden=true;sfx('finish');if(r.eligible){let key='scores:'+boardKey(r),list=read(key,[]);list.push({score:r.final,date:new Date().toISOString(),id:r.id});list.sort((a,b)=>b.score-a.score);save(key,list.slice(0,10));r.localRank=list.findIndex(x=>x.id===r.id)+1;if(r.daily)save('daily:'+r.day,{id:r.id,finished:true,score:r.final})}resultPanel(r)}
function resultPanel(r){phase='result';overlay.hidden=false;menu.hidden=true;dialog.hidden=false;const rows=[['Distance',fmt(r.y/8)+' m'],['Time',clock(r.elapsed)],['Tricks',r.tricks],['Gates',r.gates],['Crashes',r.crashes]];if(r.mode==='survival'){rows.push(['Near misses',r.near],['Monster escapes',r.escapes])}if(['slalom','obstacle'].includes(r.mode))rows.push(['Adjusted time',clock(r.elapsed+r.deltaTime)]);
dialog.innerHTML='<h2>'+r.reason+'</h2><div class="big">'+fmt(r.final)+' <span class="label">points</span></div>'+rows.map(([a,b])=>'<div class="stat"><span>'+a+'</span><b>'+b+'</b></div>').join('')+(r.localRank&&r.localRank<=10?'<p>Local high score #'+r.localRank+'</p>':'')+(r.eligible&&r.final>0?'<div class="row"><input id="nickname" placeholder="Nickname" maxlength="16" autocomplete="off"><button id="submitScore">Submit score</button></div><p id="submitStatus" class="hint"></p>':r.daily&&!r.ranked?'<p class="hint">Daily practice · Not ranked</p>':'')+'<div class="row"><button id="again" class="primary">Play again</button><button id="endMenu">Main menu</button></div>';if($('nickname')){$('nickname').value=read('name','');$('submitScore').disabled=!!r.submitted;$('submitScore').onclick=async()=>{let name=$('nickname').value.trim(),error=SnowOnline.nameError(name);if(error){$('submitStatus').textContent=error;return}let b=$('submitScore');b.disabled=true;$('submitStatus').textContent='Submitting…';try{await SnowOnline.submit(r,name);save('name',name);r.submitted=true;$('submitStatus').textContent='Score submitted.'}catch(e){$('submitStatus').textContent='Could not submit. '+(e.message||'Check connection.');b.disabled=false}}}
$('again').onclick=()=>startRun(r.mode,r.daily,false,runId(),r.day);$('endMenu').onclick=mainMenu}
function showBoards(){panel('<h2>High scores</h2><div class="row"><select id="boardMode">'+Object.keys(modes).map(k=>'<option value="'+k+'">'+modes[k]+'</option>').join('')+'</select><select id="boardDiff"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select></div><div class="row"><button id="local">Local</button><button id="global">Global</button></div><div id="boardRows"></div><p id="boardMsg" class="hint"></p><button id="done" class="primary">Done</button>');$('boardMode').value=selected;let global=false,serial=0;async function load(){let n=++serial,mode=$('boardMode').value,diff=$('boardDiff').value,day=today(),k=mode==='daily'?'daily:'+day:mode+':'+diff;$('boardDiff').disabled=mode==='daily';$('local').style.background=global?'':'#2f7c8b';$('global').style.background=global?'#2f7c8b':'';$('boardRows').replaceChildren();$('boardMsg').textContent=global?'Loading…':'';try{let list=global?await SnowOnline.scores(mode,diff,day):read('scores:'+k,[]);if(n!==serial||!$('boardRows'))return;if(!list.length){$('boardMsg').textContent='No scores yet.';return}$('boardMsg').textContent='';list.slice(0,10).forEach((item,i)=>{let row=document.createElement('div');row.className='boardrow';let rank=document.createElement('b'),name=document.createElement('span'),score=document.createElement('strong');rank.textContent=i+1;name.textContent=global?item.name+(item.date?' · '+item.date:''):(item.date?new Date(item.date).toLocaleDateString():'Local');score.textContent=fmt(item.score);row.append(rank,name,score);$('boardRows').append(row)})}catch(e){if(n===serial&&$('boardMsg'))$('boardMsg').textContent='Global scores unavailable. Check connection and Firebase rules.'}}
$('local').onclick=()=>{global=false;load()};$('global').onclick=()=>{global=true;load()};$('boardMode').onchange=load;$('boardDiff').onchange=load;$('done').onclick=closeDialog;load()}
async function dailyStart(){let day=today(),prior=read('daily:'+day,null);if(prior){startRun('survival',true,false,runId(),day);toast('Daily practice');return}let id=runId();panel('<h2>Daily Mountain</h2><p>One ranked attempt per UTC day. The mountain, weather and difficulty are the same for all players.</p><p id="dailyStatus" class="hint">Connecting to the leaderboard…</p><button id="dailyCancel">Cancel</button>');let cancelled=false;$('dailyCancel').onclick=()=>{cancelled=true;mainMenu()};try{let ok=await SnowOnline.reserve(day,id);if(ok)save('daily:'+day,{id,finished:false});else save('daily:'+day,{used:true});if(cancelled||!$('dailyStatus'))return;startRun('survival',true,ok,id,day);if(!ok)toast('Daily practice')}catch(e){if(cancelled||!$('dailyStatus'))return;$('dailyStatus').textContent='Online attempt unavailable. You can play an unranked practice run without using your attempt.';let b=document.createElement('button');b.className='primary';b.textContent='Practice run';b.onclick=()=>startRun('survival',true,false,id,day);dialog.insertBefore(b,$('dailyCancel'))}}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{selected=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('selected',x===b))});$('start').onclick=()=>startRun();$('daily').onclick=dailyStart;$('pause').onclick=pause;$('boards').onclick=showBoards;$('settings').onclick=()=>showSettings();$('help').onclick=()=>showHelp();mainMenu();requestAnimationFrame(frame);
