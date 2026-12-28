(function(root){
'use strict';
const W=1250,H=420,R=14,DT=1/240,FRICTION=220,START={x:124,y:315};
const bounds={left:26,right:1224,top:26,bottom:394};
const angleLimit=10,positionMin=251,positionMax=356;
const divider={a:{x:26,y:210},b:{x:978,y:210},radius:7};
const rails=[{a:{x:1002,y:394},b:{x:1186,y:210},radius:5},{a:{x:1186,y:210},b:{x:1002,y:26},radius:5}];
const zones=[{from:94,to:172,value:100},{from:172,to:250,value:50},{from:250,to:328,value:20},{from:328,to:426,value:10}];
const PIT=94,HOG_LINE=560;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function puck(team,x=START.x,y=START.y){return {team,x,y,vx:0,vy:0,banks:0,out:false,reason:''};}
function launch(team,angle,power,position=START.y){
 let p=puck(team,START.x,clamp(position,positionMin,positionMax)),a=clamp(angle,-angleLimit,angleLimit)*Math.PI/180,v=clamp(power,0,100),s=v<45?220+v*15.2:v<85?904+(v-45)*2.45:1002+(v-85)*9;
 p.vx=Math.cos(a)*s;p.vy=Math.sin(a)*s;return p;
}
function cliffhanger(p){return !p.out&&p.y<divider.a.y&&p.x>PIT&&p.x-R<PIT;}
function score(p){if(p.out||p.y>=divider.a.y||p.x<=PIT)return 0;if(cliffhanger(p))return 200;return zones.find(z=>p.x>=z.from&&p.x<z.to)?.value||0;}
function total(ps,team){return ps.reduce((s,p)=>s+(p.team===team?score(p):0),0);}
function moving(ps){return ps.some(p=>!p.out&&Math.hypot(p.vx,p.vy)>.01);}
function remove(p,reason,emit){p.out=true;p.reason=reason;p.vx=p.vy=0;emit?.(reason==='pit'?'pit':'foul',150,p);}
function surface(p,s,restitution,emit,bank=false,quiet=false){
 const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,t=clamp(((p.x-s.a.x)*dx+(p.y-s.a.y)*dy)/(dx*dx+dy*dy),0,1);
 const qx=s.a.x+t*dx,qy=s.a.y+t*dy;let nx=p.x-qx,ny=p.y-qy,d=Math.hypot(nx,ny),rad=R+s.radius;
 if(d>=rad)return;
 if(d<1e-7){let k=Math.hypot(dx,dy);nx=-dy/k;ny=dx/k;if(p.vx*nx+p.vy*ny>0){nx=-nx;ny=-ny;}}
 else{nx/=d;ny/=d;}
 p.x=qx+nx*(rad+.001);p.y=qy+ny*(rad+.001);
 const v=p.vx*nx+p.vy*ny;
 if(v<0){p.vx-=(1+restitution)*v*nx;p.vy-=(1+restitution)*v*ny;if(bank&&-v>12)p.banks++;if(!quiet&&-v>25)emit(bank?'bank':'wall',-v,p);}
}
function constrain(p,emit,quiet=false){
 for(const rail of rails)surface(p,rail,.93,emit,true,quiet);
 surface(p,divider,.66,emit,false,quiet);
 if(p.x<=PIT&&p.y<divider.a.y){remove(p,'pit',emit);return;}
 for(const [k,v,lo,hi] of [['x','vx',bounds.left+R,bounds.right-R],['y','vy',bounds.top+R,bounds.bottom-R]]){
  if(p[k]<lo){p[k]=lo;if(p[v]<0){p[v]*=-.68;if(!quiet&&Math.abs(p[v])>25)emit('wall',Math.abs(p[v]),p);}}
  if(p[k]>hi){p[k]=hi;if(p[v]>0){p[v]*=-.68;if(!quiet&&Math.abs(p[v])>25)emit('wall',Math.abs(p[v]),p);}}
 }
}
function step(ps,dt=DT,emit=()=>{}){
 for(const p of ps){
  if(p.out)continue;
  let s=Math.hypot(p.vx,p.vy);
  if(s>0){let next=Math.max(0,s-FRICTION*dt),ratio=next/s;p.x+=p.vx*(1+ratio)*.5*dt;p.y+=p.vy*(1+ratio)*.5*dt;p.vx*=ratio;p.vy*=ratio;}
  constrain(p,emit);
 }
 // Repeat contact resolution to avoid pucks tunnelling through a tight cluster or divider.
 for(let pass=0;pass<3;pass++){
  let hit=false;
  for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
   let a=ps[i],b=ps[j];if(a.out||b.out)continue;
   let dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=(2*R)**2)continue;
   hit=true;let d=Math.sqrt(d2),nx=d>1e-7?dx/d:1,ny=d>1e-7?dy/d:0,over=(2*R-d+.02)/2;
   a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;
   let rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
   if(rel<0){let impulse=-rel*.94;a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;if(impulse>20&&pass===0)emit('hit',impulse,a);}
   constrain(a,emit,pass>0);constrain(b,emit,pass>0);
  }
  if(!hit)break;
 }
}
function settle(ps,emit=()=>{}){
 // A stone must finish completely across the return-lane hog line.
 // Remove short shots only once all stones have stopped, so collisions still work.
 for(const p of ps){
  if(p.out)continue;
  if(p.y<divider.a.y&&p.x<=PIT){remove(p,'pit',emit);continue;}
  if(p.y>=divider.a.y||p.x+R>HOG_LINE+1e-6)remove(p,'hog',emit);
 }
}
function predict(ps,team,angle,power,trace=false,position=START.y){
 let copy=ps.map(p=>({...p})),p=launch(team,angle,power,position);copy.push(p);let points=[];
 for(let i=0;i<3600&&moving(copy);i++){step(copy);if(trace&&i%12===0)points.push([p.x,p.y]);}
 settle(copy);return {ps:copy,p,points};
}
function cpuPick(ps,team,level){
 let tries={easy:30,normal:85,hard:210}[level]||85,best=null;
 let baseline=total(ps,team)-total(ps,1-team);
 for(let i=0;i<tries;i++){
  // Wide shot search, including side-wall banks and different starting tracks.
  let a=i===0?0:(Math.random()-.5)*20,p=i===0?75:35+Math.random()*65,pos=i===0?START.y:positionMin+Math.random()*(positionMax-positionMin);
  let r=predict(ps,team,a,p,false,pos);
  let value=total(r.ps,team)-total(r.ps,1-team)-baseline+(r.p.out?-10:0)+(r.p.banks>=2?3:0)+Math.random()*({easy:85,normal:23,hard:3}[level]||23);
  if(!best||value>best.value)best={angle:a,power:p,position:pos,value};
 }
 if(level!=='hard'){
  let spread=level==='easy'?7:3.5;
  best.power=clamp(best.power+(Math.random()*2-1)*spread,0,100);
  best.angle=clamp(best.angle+(Math.random()*2-1)*(level==='easy'?1.6:.65),-angleLimit,angleLimit);
  best.position=clamp(best.position+(Math.random()*2-1)*(level==='easy'?10:5),positionMin,positionMax);
 }
 return best;
}
const api={W,H,R,START,DT,bounds,divider,rails,zones,PIT,HOG_LINE,cliffhanger,angleLimit,positionMin,positionMax,puck,launch,score,total,moving,step,settle,predict,cpuPick,clamp};
if(typeof module!=='undefined')module.exports=api;else root.Physics=api;
})(typeof window!=='undefined'?window:globalThis);
