'use strict';
const $=s=>document.getElementById(s), canvas=$('scene'), c=canvas.getContext('2d'), stage=$('stage');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), TAU=Math.PI*2, angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const read=()=>{try{return JSON.parse(localStorage.getItem('bottleFlip.v1')||'{}')||{}}catch{return {}}};
const saved=read(), prefs={fill:30,surface:'wood',sound:true,music:false,autoReset:true,...saved.prefs}, records={attempts:0,landed:0,streak:0,challenge:0,precision:0,caps:0,...saved.records};
function save(){try{localStorage.setItem('bottleFlip.v1',JSON.stringify({prefs,records}))}catch{}}
const surfaces={wood:{bounce:.22,friction:.65,top:'#a97c4d',edge:'#775333'},stone:{bounce:.35,friction:.46,top:'#aaa9a0',edge:'#72746f'},concrete:{bounce:.24,friction:.86,top:'#8f918b',edge:'#656861'},rubber:{bounce:.09,friction:1.05,top:'#4c5550',edge:'#303833'}};
const H=.23,R=.034, profile=[[-.115,.029],[-.111,.034],[-.101,.035],[-.085,.034],[-.063,.032],[-.039,.034],[-.016,.035],[.025,.035],[.054,.034],[.071,.031],[.085,.022],[.093,.014],[.099,.014],[.103,.016],[.115,.016]];
let b,mode='free',game,phase='ready',drag=null,resetAt=0,last=performance.now(),acc=0,W=0,Hpx=0,S=500,baseScale=500,cx=0,tableY=0,texture,sceneBg;
const background=document.createElement('canvas'), bg=background.getContext('2d');
function newStats(){return {attempts:0,landed:0,streak:0,best:0,caps:0,target:.16,time:60,started:mode!=='challenge',ended:false}}
function waterMass(){return .032+.5*prefs.fill/100}
function centerOffset(){return -.058*(1-prefs.fill/100)*(.5*prefs.fill/100)/waterMass()}
function resetBottle(){const offset=centerOffset();b={x:-.19,y:H/2+offset,a:0,vx:0,vy:0,w:0,offset,age:0,settle:0,hit:0,slosh:0,flow:0,air:true,fall:false};phase='ready';drag=null;resetAt=0;if(!game.ended)setStatus(game.started?'Ready to flip':'60-second challenge');}
function newGame(){game=newStats();resetBottle();$('timer').hidden=mode!=='challenge';$('runStart').hidden=game.started;update();setStatus(game.started?'Ready to flip':'60-second challenge');}
function setStatus(t,kind=''){ $('status').textContent=t;$('status').className=kind}
function update(){for(let k of ['attempts','landed','streak'])$(k).textContent=game[k];$('percent').textContent=game.attempts?Math.round(100*game.landed/game.attempts)+'%':'—';$('timer').textContent=Math.floor(Math.ceil(game.time)/60)+':'+String(Math.ceil(game.time)%60).padStart(2,'0');$('fillText').textContent=prefs.fill+'%';$('fill').disabled=phase==='flight';$('surface').disabled=phase==='flight';}
function finishRun(title){if(game.ended)return;game.ended=true;phase='result';save();$('endTitle').textContent=title;$('endCopy').textContent=game.landed+' successful '+(game.landed===1?'flip':'flips')+' out of '+game.attempts+' attempts. Best streak: '+game.best+'.';if(!document.querySelector('dialog[open]'))$('end').showModal();setStatus(title);}
const audioFiles={slosh:'slosh.wav',impact:'impact.wav',bounce:'bounce.wav',success:'success.wav'};
const fx=Object.fromEntries(Object.entries(audioFiles).map(([k,v])=>{const a=new Audio('assets/'+v);a.preload='auto';return [k,a]}));
const music=new Audio('assets/ambient.mp3');music.loop=true;music.volume=.27;
function musicSync(){if(prefs.music&&!document.hidden)music.play().catch(()=>{});else music.pause()}
function sound(k,volume=.75){if(!prefs.sound)return;const a=fx[k];if(a){a.volume=clamp(volume,0,1);a.currentTime=0;a.play().catch(()=>{})}}
function startThrow(power,side){if(game.ended||!game.started||phase==='flight')return;if(phase==='result')resetBottle();musicSync();phase='flight';b.age=0;b.y+=.022;b.vy=2.0+power*2.25;b.vx=clamp(.18+side*.9,-.85,.95);b.w=(15.5+power*4.2)*(side<-.25?-1:1);b.a=0;b.air=true;game.attempts++;records.attempts++;save();update();setStatus('In the air');sound('slosh',.65)}
function supportPoints(){let pts=[];for(const [y,r] of profile)for(const x of [-r,r]){const yy=y-b.offset;pts.push({x:x*Math.cos(b.a)+yy*Math.sin(b.a),y:yy*Math.cos(b.a)-x*Math.sin(b.a)})}return pts}
function step(dt){if(phase!=='flight')return;
 b.age+=dt;b.vy-=9.81*dt;b.vx*=Math.exp(-.055*dt);
 const fill=prefs.fill/100,spread=Math.exp(-Math.pow((fill-.32)/.24,2)),damping=.13+(b.age>.18?3.7:.40)*spread;
 b.flow+=(Math.sin(b.a)*.8-b.flow)*dt*6;b.slosh+=(b.flow-b.slosh)*dt*5;
 b.w*=Math.exp(-(b.air?damping:.35)*dt);
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.w*dt;
 const pts=supportPoints(), min=Math.min(...pts.map(p=>p.y)), depth=-(b.y+min);
 let impact=false;
 if(depth>0&&Math.abs(b.x)<W/(2*S)-.015){
   b.y+=depth+.00002;
   const contacts=pts.filter(p=>p.y-min<.0025).sort((p,q)=>p.x-q.x);
   const mass=waterMass(), I=mass*(.0038+.0019*fill), invI=1/I, invM=1/mass, surf=surfaces[prefs.surface];
   let loud=0;
   for(let pass=0;pass<5;pass++)for(const p of contacts){const vn=b.vy-b.w*p.x;if(vn>=0)continue;let restitution=(pass===0&&vn<-.38)?surf.bounce:0;const j=-(1+restitution)*vn/(invM+p.x*p.x*invI);b.vy+=j*invM;b.w-=j*p.x*invI;const vt=b.vx+b.w*p.y;const tang=clamp(-vt/(invM+p.y*p.y*invI),-surf.friction*j,surf.friction*j);b.vx+=tang*invM;b.w+=tang*p.y*invI;if(pass===0)loud=Math.max(loud,-vn);}
   b.air=false;impact=true;
   if(loud>.15&&Math.abs(angle(b.a))<.30){b.w*=1-.65*spread;b.vx*=1-.22*spread;}
   if(loud>.25&&b.age-b.hit>.07){sound(b.hit?'bounce':'impact',clamp(loud/3,.15,.95));b.hit=b.age;setStatus('Landing…')}
   const pose=Math.abs(angle(b.a));
   if(Math.min(pose,Math.abs(pose-Math.PI),Math.abs(pose-Math.PI/2))<.12&&Math.abs(b.vy)<.12&&Math.abs(b.vx)<.09&&Math.abs(b.w)<.8){b.settle+=dt;b.vx*=Math.exp(-14*dt);b.w*=Math.exp(-7*dt)}else b.settle=0;
 }else{b.air=true;if(Math.abs(b.x)>=W/(2*S)-.015)b.fall=true;b.settle=Math.max(0,b.settle-dt*2)}
 if(b.settle>.35||b.age>7||b.y<-.55){const a=Math.abs(angle(b.a)),base=a<.095,cap=Math.abs(a-Math.PI)<.075,stable=!b.fall&&(base||cap)&&Math.abs(b.vx)<.12&&Math.abs(b.w)<.85&&Math.abs(b.vy)<.2&&b.age>.2&&impact;
 if(stable){b.a=base?Math.round(b.a/TAU)*TAU:Math.round((b.a-Math.PI)/TAU)*TAU+Math.PI;b.y=-Math.min(...supportPoints().map(p=>p.y));}
 resolve(stable,cap);}
}
function resolve(stable,cap){if(phase!=='flight')return;phase='result';b.vx=b.vy=b.w=0;const inTarget=Math.abs(b.x-game.target)<.085;const success=stable&&(mode!=='precision'||inTarget);
 if(success){game.landed++;game.streak++;game.best=Math.max(game.best,game.streak);records.landed++;records.streak=Math.max(records.streak,game.streak);if(cap){game.caps++;records.caps++}if(mode==='precision')records.precision=Math.max(records.precision,game.landed);if(mode==='challenge')records.challenge=Math.max(records.challenge,game.landed);setStatus(cap?'Cap landing!':'Stuck the flip!','success');sound('success',.6)}else{game.streak=0;setStatus(stable?'Outside the target':b.fall?'Off the table':'Try again','fail')}
 save();update();if(mode==='streak'&&!success){finishRun('Streak ended');return}if(mode==='precision'&&success)game.nextTarget=clamp(.12+(Math.random()-.5)*.45,-.15,.40);
 resetAt=performance.now()+1150;}
function fitTarget(){if(!game||!W)return;const edge=Math.max(.16,W/(2*S)-.105);game.target=clamp(game.target,-edge,edge);if(game.nextTarget!==undefined)game.nextTarget=clamp(game.nextTarget,-edge,edge)}
function prepareNext(){if(game.nextTarget!==undefined){game.target=game.nextTarget;delete game.nextTarget}fitTarget();resetBottle();update();}
let seed=13498;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function makeTexture(){const t=document.createElement('canvas');t.width=900;t.height=300;const g=t.getContext('2d'), surf=surfaces[prefs.surface];seed=9324;g.fillStyle=surf.top;g.fillRect(0,0,t.width,t.height);
 if(prefs.surface==='wood'){for(let i=0;i<2200;i++){const y=random()*300,x=random()*900,w=30+random()*360;g.strokeStyle=random()<.5?'rgba(66,35,13,'+(random()*.13)+')':'rgba(255,221,166,'+(random()*.16)+')';g.lineWidth=.4+random()*1.3;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+w*.3,y+random()*4-2,x+w*.7,y+random()*3-1.5,x+w,y);g.stroke()}for(let y of [75,151,228]){g.fillStyle='#533a232b';g.fillRect(0,y,900,1);g.fillStyle='#ffe0a62b';g.fillRect(0,y+1,900,1)}}
 else{for(let i=0;i<30000;i++){g.fillStyle=random()<.5?'#ffffff13':'#17251d17';const size=random()*2+.3;g.fillRect(random()*900,random()*300,size,size)}if(prefs.surface==='stone'){for(let i=0;i<110;i++){g.strokeStyle='#f8f9ed20';g.lineWidth=.5+random()*1.6;g.beginPath();let x=random()*900,y=random()*300;g.moveTo(x,y);g.bezierCurveTo(x+60,y-40,x+140,y+35,x+260,y-10);g.stroke()}}}return t}
function resize(){const r=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;Hpx=r.height;canvas.width=Math.round(W*d);canvas.height=Math.round(Hpx*d);c.setTransform(d,0,0,d,0,0);baseScale=Math.min(W/1.25,Hpx/1.40);S=Math.min(W/.76,Hpx/.76);cx=W/2;tableY=Hpx*.81;fitTarget();makeScene()}
function makeScene(){background.width=Math.ceil(W);background.height=Math.ceil(Hpx);const g=bg, wall=g.createLinearGradient(0,0,W,Hpx);wall.addColorStop(0,'#e7e8e0');wall.addColorStop(.52,'#c5cbc0');wall.addColorStop(1,'#adb5a8');g.fillStyle=wall;g.fillRect(0,0,W,Hpx);
 const windowlight=g.createRadialGradient(W*.12,Hpx*.12,5,W*.12,Hpx*.12,W*.7);windowlight.addColorStop(0,'#fffdf1d9');windowlight.addColorStop(1,'#fffdf100');g.fillStyle=windowlight;g.fillRect(0,0,W,Hpx);
 // Soft daylight and window mullion shadows.
 g.save();g.globalAlpha=.12;g.fillStyle='#fff';g.transform(1,.12,-.3,1,0,0);g.fillRect(W*.08,-50,W*.13,Hpx*.65);g.fillRect(W*.24,-50,W*.13,Hpx*.65);g.restore();
 const rear=tableY-baseScale*.16,front=tableY+baseScale*.18;const side=surfaces[prefs.surface];g.fillStyle=side.edge;g.fillRect(0,front,W,Hpx-front);const edge=g.createLinearGradient(0,front,0,Hpx);edge.addColorStop(0,'#ffffff15');edge.addColorStop(.11,'#00000035');edge.addColorStop(1,'#00000075');g.fillStyle=edge;g.fillRect(0,front,W,Hpx-front);texture=makeTexture();g.drawImage(texture,0,rear,W,front-rear);
 const shine=g.createLinearGradient(0,rear,0,front);shine.addColorStop(0,'#00000024');shine.addColorStop(.25,'#ffffff1c');shine.addColorStop(1,'#00000011');g.fillStyle=shine;g.fillRect(0,rear,W,front-rear);g.fillStyle='#ffffff35';g.fillRect(0,front,W,2);
}
function pathBottle(g){g.beginPath();g.moveTo(-profile[0][1]*S,-profile[0][0]*S);for(const [y,r] of profile)g.lineTo(-r*S,-y*S);for(let i=profile.length-1;i>=0;i--){const [y,r]=profile[i];g.lineTo(r*S,-y*S)}g.closePath()}
function drawBottle(){const x=cx+b.x*S,y=tableY-b.y*S, height=Math.max(0,b.y-.1);
 c.save();c.globalAlpha=clamp(.37-height*.35,.08,.38);let shadow=c.createRadialGradient(x+S*.015,tableY+S*.009,0,x+S*.015,tableY+S*.009,S*(.09+height*.08));shadow.addColorStop(0,'#211e17b0');shadow.addColorStop(1,'#211e1700');c.translate(x+S*.015,tableY+S*.009);c.scale(1,.30);c.translate(-x-S*.015,-tableY-S*.009);c.fillStyle=shadow;c.fillRect(x-S*.22,tableY-S*.22,S*.44,S*.44);c.restore();
 c.save();c.translate(x,y);c.rotate(b.a);c.translate(0,b.offset*S);pathBottle(c);const plastic=c.createLinearGradient(-R*S,0,R*S,0);plastic.addColorStop(0,'#557b8277');plastic.addColorStop(.12,'#e6fcfbaa');plastic.addColorStop(.25,'#c7e6e83c');plastic.addColorStop(.54,'#d5eaeb15');plastic.addColorStop(.78,'#f1ffff8f');plastic.addColorStop(1,'#456b7277');c.fillStyle=plastic;c.fill();c.save();c.clip();
 // The liquid is drawn in gravity coordinates and moves independently of the shell.
 c.save();c.rotate(-b.a);const f=prefs.fill/100;const extent=(Math.abs(Math.cos(b.a))*.20+Math.abs(Math.sin(b.a))*.07), level=extent*(.5-f)*S;const wave=(phase==='flight'?b.slosh:.04)*S*.016;
 const water=c.createLinearGradient(0,level,0,level+S*.16);water.addColorStop(0,'#bbdce8a8');water.addColorStop(.10,'#6bb1ca85');water.addColorStop(1,'#43899ab6');c.fillStyle=water;c.beginPath();c.moveTo(-S*.4,level);c.quadraticCurveTo(-S*.1,level-wave*3,0,level+wave);c.quadraticCurveTo(S*.1,level+wave*3,S*.4,level);c.lineTo(S*.4,S*.4);c.lineTo(-S*.4,S*.4);c.closePath();c.fill();c.strokeStyle='#edffffb5';c.lineWidth=Math.max(1,S*.0015);c.stroke();c.restore();
 // Molded horizontal ribs, reflections and plastic refractions.
 for(let i=0;i<8;i++){let yy=(-.076+i*.014)*-S;c.strokeStyle='rgba(240,255,255,.43)';c.lineWidth=Math.max(.8,S*.0015);c.beginPath();c.ellipse(0,yy,.033*S,.004*S,0,0,Math.PI);c.stroke();c.strokeStyle='rgba(58,97,108,.21)';c.beginPath();c.ellipse(0,yy+S*.002,.033*S,.004*S,0,0,Math.PI);c.stroke()}
 let gloss=c.createLinearGradient(-R*S,0,R*S,0);gloss.addColorStop(0,'#ffffff00');gloss.addColorStop(.15,'#ffffff65');gloss.addColorStop(.23,'#ffffff00');gloss.addColorStop(.72,'#ffffff00');gloss.addColorStop(.87,'#ffffff8c');gloss.addColorStop(.94,'#ffffff00');c.fillStyle=gloss;c.fillRect(-R*S,-H*S,R*S*2,H*S*2);c.restore();pathBottle(c);c.strokeStyle='#598088a6';c.lineWidth=Math.max(.8,S*.0014);c.stroke();
 // Base petaloid and shoulder.
 c.strokeStyle='#dff5f6b5';c.beginPath();c.ellipse(0,.107*S,.030*S,.006*S,0,0,Math.PI*2);c.stroke();c.strokeStyle='#61818b88';for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(j*.012*S,.11*S);c.lineTo(j*.010*S,.099*S);c.stroke()}
 c.beginPath();c.ellipse(0,-.073*S,.026*S,.006*S,0,0,Math.PI);c.strokeStyle='#ffffff77';c.stroke();
 // Neutral printed sleeve with wrap shading.
 const label=c.createLinearGradient(-R*S,0,R*S,0);label.addColorStop(0,'#e1e8e0d9');label.addColorStop(.24,'#f8faf2f0');label.addColorStop(.65,'#f2f5eae6');label.addColorStop(1,'#b7c8b8e0');c.fillStyle=label;c.fillRect(-.034*S,-.025*S,.068*S,.036*S);c.fillStyle='#5c7b6a';c.fillRect(-.034*S,.004*S,.068*S,.006*S);c.fillStyle='#466353';c.font='bold '+Math.max(5,.011*S)+'px Arial';c.textAlign='center';c.fillText('SPRING',0,-.010*S);c.font=Math.max(4,.0053*S)+'px Arial';c.fillText('W A T E R',0,-.003*S);
 // Rigid ribbed cap.
 const cap=c.createLinearGradient(-.017*S,0,.017*S,0);cap.addColorStop(0,'#254d43');cap.addColorStop(.35,'#629587');cap.addColorStop(.7,'#427b6a');cap.addColorStop(1,'#284e43');c.fillStyle=cap;c.fillRect(-.017*S,-.115*S,.034*S,.017*S);c.beginPath();c.ellipse(0,-.115*S,.017*S,.004*S,0,0,TAU);c.fillStyle='#80b1a0';c.fill();for(let i=-6;i<=6;i++){c.strokeStyle='#1d4b40a3';c.lineWidth=.55;c.beginPath();c.moveTo(i*.0024*S,-.113*S);c.lineTo(i*.0024*S,-.100*S);c.stroke()}c.restore();}
function draw(){c.clearRect(0,0,W,Hpx);c.drawImage(background,0,0,W,Hpx);
 if(mode==='precision'){const x=cx+game.target*S;c.save();c.beginPath();c.ellipse(x,tableY,.085*S,.027*S,0,0,TAU);c.fillStyle='#f3e9bb45';c.fill();c.strokeStyle='#f9f2d8';c.lineWidth=2;c.setLineDash([6,4]);c.stroke();c.beginPath();c.ellipse(x,tableY,.045*S,.014*S,0,0,TAU);c.stroke();c.restore()}
 drawBottle();
 if(drag){let dx=drag.x-drag.sx,dy=drag.y-drag.sy;if(Math.hypot(dx,dy)>5){c.save();c.strokeStyle='#335c49bb';c.lineWidth=3;c.lineCap='round';c.setLineDash([5,7]);c.beginPath();c.moveTo(drag.sx,drag.sy);c.lineTo(drag.x,drag.y);c.stroke();c.restore()}}
}
function tick(now){let dt=Math.min((now-last)/1000,.05);last=now;const pause=!!document.querySelector('dialog[open]')||document.hidden;
 if(!pause){if(mode==='challenge'&&game.started&&!game.ended){game.time=Math.max(0,game.time-dt);$('timer').textContent=Math.floor(Math.ceil(game.time)/60)+':'+String(Math.ceil(game.time)%60).padStart(2,'0');if(!game.time){finishRun('Time is up!')}}
 acc+=dt;while(acc>=1/240){step(1/240);acc-=1/240}if(phase==='result'&&!game.ended&&prefs.autoReset&&resetAt&&now>resetAt)prepareNext();}
 draw();requestAnimationFrame(tick)}
function pointer(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
canvas.addEventListener('pointerdown',e=>{if(phase==='flight'||game.ended||!game.started||e.button>0)return;e.preventDefault();if(phase==='result')prepareNext();musicSync();const p=pointer(e);drag={sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;Object.assign(drag,pointer(e))});
canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let p=pointer(e),dx=p.x-drag.sx,dy=drag.sy-p.y,duration=Math.max(.075,(performance.now()-drag.t)/1000);drag=null;if(dy<12)return;const power=clamp(.12+dy/baseScale*.75+Math.min(dy/baseScale/duration,3)*.075,.12,1);startThrow(power,clamp(dx/baseScale*3,-1,1))});
let keyStart=null;
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','BUTTON'].includes(document.activeElement.tagName)){e.preventDefault();if(!e.repeat&&phase!=='flight'&&!game.ended&&game.started){if(phase==='result')prepareNext();keyStart=performance.now();setStatus('Release to flip')}}});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&keyStart!==null){e.preventDefault();const held=(performance.now()-keyStart)/1000;keyStart=null;startThrow(clamp(.12+held*.75,.12,1),0)}});
window.addEventListener('blur',()=>{keyStart=null;drag=null});
document.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{mode=btn.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===btn));newGame();btn.blur()}));
$('runStart').onclick=()=>{game.started=true;$('runStart').hidden=true;setStatus('Ready to flip');musicSync();$('runStart').blur()};
$('fill').value=prefs.fill;$('surface').value=prefs.surface;$('fill').oninput=()=>{prefs.fill=+$('fill').value;save();if(phase!=='flight')resetBottle();update()};$('surface').onchange=()=>{prefs.surface=$('surface').value;save();makeScene();if(phase!=='flight')resetBottle()};
$('reset').onclick=()=>{newGame();$('reset').blur()};
for(const k of ['sound','music','autoReset']){$(k).checked=prefs[k];$(k).onchange=()=>{prefs[k]=$(k).checked;save();musicSync()}}
for(const k of ['settings','help','records'])$(k+'Btn').onclick=()=>{if(k==='records')$('recordTable').innerHTML=[['Total attempts',records.attempts],['Successful flips',records.landed],['Success rate',records.attempts?Math.round(100*records.landed/records.attempts)+'%':'—'],['Longest streak',records.streak],['60-second record',records.challenge],['Precision record',records.precision],['Cap landings',records.caps]].map(([a,v])=>'<tr><td>'+a+'</td><td>'+v+'</td></tr>').join('');$(k).showModal()};
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());$('again').onclick=()=>{$('end').close();newGame()};
document.addEventListener('visibilitychange',musicSync);new ResizeObserver(resize).observe(stage);newGame();resize();requestAnimationFrame(tick);
