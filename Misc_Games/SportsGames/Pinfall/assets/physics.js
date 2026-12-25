/* Pinfall 1.3 equipment and 2-D impulse simulation.
   A regulation-width lane is two simulation units. Distances are horizontal:
   USBC: 41.5-inch lane, 8.5–8.595-inch ball, 12-inch pin centres.
   C5PBA: 42-inch lane, 4.75–5-inch ball, 17–18-inch pin centres.
   Toppling uses a projected capsule rather than instant circular chain reactions.
   It is an arcade approximation, not a full rigid-body/solid-body simulator. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),H=Math.hypot;
const TEN=Object.freeze({ballRadius:8.55/41.5,pinRadius:4.766/41.5,spacing:24/41.5,pinHeight:30/41.5,pinLbs:3.5});
const FIVE=Object.freeze({ballRadius:4.875/42,pinRadius:5/42,spacing:34/42,pinHeight:24.75/42,pinLbs:2.47});
const params=m=>m==='five'?FIVE:TEN;
function rack(mode){let out=[],s=params(mode).spacing,q=s*Math.sqrt(3)/2;if(mode==='five'){for(let i=0;i<5;i++)out.push({id:i,x:(i-2)*s/2,z:34+Math.abs(i-2)*q,val:[2,3,5,3,2][i]});}else{let id=0;for(let row=0;row<4;row++)for(let c=0;c<=row;c++)out.push({id:id++,x:(c-row/2)*s,z:34+row*q,val:1});}return out;}
function createPins(mode,ids=null){return rack(mode).filter(p=>!ids||ids.includes(p.id)).map(p=>({...p,ox:p.x,oz:p.z,vx:0,vz:0,fallen:false,tilt:0,fallDir:0,fallRate:3,dead:false}));}
function topple(p,dx,dz,imp){if(p.fallen)return;p.fallen=true;p.fallDir=Math.atan2(dx,dz);p.tilt=0;p.fallRate=clamp(2.15+imp*.085,2.2,3.9);}
function capsule(p,c){let q=p.fallen?Math.sin(p.tilt*Math.PI*.5)*c.pinHeight*1.05:0,dx=Math.sin(p.fallDir||0)*q,dz=Math.cos(p.fallDir||0)*q;return {x:p.x,z:p.z,dx,dz,r:c.pinRadius*(p.fallen?.88:1)};}
function pointOn(a,x,z){let d=a.dx*a.dx+a.dz*a.dz,t=d>1e-9?clamp(((x-a.x)*a.dx+(z-a.z)*a.dz)/d,0,1):0;return {x:a.x+t*a.dx,z:a.z+t*a.dz,t};}
function closest(a,b){
 let a0=pointOn(a,b.x,b.z),a1=pointOn(a,b.x+b.dx,b.z+b.dz),b0=pointOn(b,a.x,a.z),b1=pointOn(b,a.x+a.dx,a.z+a.dz);
 let best={ax:a0.x,az:a0.z,bx:b.x,bz:b.z,ta:a0.t,tb:0},d=H(best.bx-best.ax,best.bz-best.az);
 const pick=(ax,az,bx,bz,ta,tb)=>{let n=H(bx-ax,bz-az);if(n<d){d=n;best={ax,az,bx,bz,ta,tb};}};
 pick(a1.x,a1.z,b.x+b.dx,b.z+b.dz,a1.t,1);pick(a.x,a.z,b0.x,b0.z,0,b0.t);pick(a.x+a.dx,a.z+a.dz,b1.x,b1.z,1,b1.t);
 // A pair of fallen segments can cross; no extra energy is added at the crossing.
 return {...best,d};
}
function sweep(p,t,c){
 if(!p.fallen||p.tilt>=1)return [0,0];
 const v=Math.cos(p.tilt*Math.PI*.5)*p.fallRate*c.pinHeight*1.05*Math.PI*.5*t;
 return [Math.sin(p.fallDir)*v,Math.cos(p.fallDir)*v];
}
function step(b,pins,mode,weight,bumper,dt){
 let c=params(mode),events={gutter:false,hit:false};
 const mass=clamp(weight/c.pinLbs,1.25,5);
 if(b.z<38.4){if(!b.gutter){let t=clamp((b.z-9)/25,0,1);b.vx+=b.spin*(.07+1.1*t*t)*dt;b.vz*=Math.exp(-.036*dt);}
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.rot+=Math.max(0,b.vz)*dt/b.r;
 if(!b.gutter&&Math.abs(b.x)>1-b.r){if(bumper){b.x=Math.sign(b.x)*(1-b.r);b.vx=-b.vx*.82;b.spin*=.3;}else if(Math.abs(b.x)>1.01){b.gutter=true;b.x=Math.sign(b.x)*1.14;b.vx=0;b.spin=0;events.gutter=true;}}
 if(b.gutter)b.x=Math.sign(b.x)*1.14;
 if(!b.gutter)for(const p of pins){if(p.dead||Math.abs(p.x)>1.45)continue;let cp=capsule(p,c),q=pointOn(cp,b.x,b.z),dx=q.x-b.x,dz=q.z-b.z,d=H(dx,dz),r=b.r+cp.r;if(d>=r)continue;
 let nx=d>1e-7?dx/d:0,nz=d>1e-7?dz/d:1,overlap=r-d;let invPin=p.fallen?1:.77,den=1/mass+invPin,rel=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;
 // Move both bodies out of overlap in proportion to their effective mass.
 p.x+=nx*overlap*invPin/den;p.z+=nz*overlap*invPin/den;b.x-=nx*overlap/mass/den;b.z-=nz*overlap/mass/den;
 if(rel>0){let imp=(mode==='five'?1.40:1.20)*rel/den;p.vx+=imp*nx*invPin;p.vz+=imp*nz*invPin;b.vx-=imp*nx/mass;b.vz-=imp*nz/mass;
 if(imp>2.1)topple(p,nx,nz,imp);events.hit=true;}
 }}
 for(const p of pins){
 if(p.dead)continue;
 p.x+=p.vx*dt;p.z+=p.vz*dt;
 let f=Math.exp(-(p.fallen?(mode==='five'?1.0:1.4):7.8)*dt);p.vx*=f;p.vz*=f;
 if(p.fallen){p.tilt=Math.min(1,p.tilt+dt*p.fallRate);if(p.z>37.55||Math.abs(p.x)>1.60){p.dead=true;p.vx=p.vz=0;}
 // The kickback boards deflect pin travel; friction and restitution are arcade-tuned.
 else if(Math.abs(p.x)>1.19&&p.z>33.7){p.x=Math.sign(p.x)*1.19;if(Math.sign(p.vx)===Math.sign(p.x))p.vx*=-(mode==='five'?.82:.78);}}
 else if(H(p.x-p.ox,p.z-p.oz)>.19&&H(p.vx,p.vz)>1.1)topple(p,p.vx,p.vz,H(p.vx,p.vz));
 }
 for(let i=0;i<pins.length;i++){const a=pins[i];if(a.dead)continue;for(let j=i+1;j<pins.length;j++){const p=pins[j];if(p.dead)continue;
 // Broad phase avoids computing capsules for disjoint pins.
 if(H(a.x-p.x,a.z-p.z)>c.pinHeight*(a.fallen+p.fallen)+2*c.pinRadius+.02)continue;
 let ca=capsule(a,c),cp=capsule(p,c),q=closest(ca,cp),r=ca.r+cp.r;
 if(q.d>=r||q.d<1e-7)continue;
 let nx=(q.bx-q.ax)/q.d,nz=(q.bz-q.az)/q.d,aa=sweep(a,q.ta,c),pp=sweep(p,q.tb,c);
 let rel=(a.vx-p.vx)*nx+(a.vz-p.vz)*nz,rot=(aa[0]-pp[0])*nx+(aa[1]-pp[1])*nz;
 // A tumbling pin's tip has momentum, but this is not a second ball strike.
 let contact=rel+clamp(rot,-3.2,3.2)*1.15,overlap=r-q.d;
 let ma=a.fallen?1:.52,mp=p.fallen?1:.52,den=ma+mp;
 a.x-=nx*overlap*ma/den;a.z-=nz*overlap*ma/den;p.x+=nx*overlap*mp/den;p.z+=nz*overlap*mp/den;
 if(contact>0){let imp=contact*(mode==='five'?1.40:1.12)/den;a.vx-=imp*nx*ma;a.vz-=imp*nz*ma;p.vx+=imp*nx*mp;p.vz+=imp*nz*mp;
 if(imp*mp>(mode==='five'?.60:.65))topple(p,nx,nz,imp*mp);if(imp*ma>(mode==='five'?.60:.65))topple(a,-nx,-nz,imp*ma);}
 }}
 return events;
}
function probe(mode,x,vx,vz,spin=0,weight=mode==='five'?3.5:14,bumper=false){
 let b={x,z:0,vx,vz,r:params(mode).ballRadius,spin,rot:0,gutter:false},pins=createPins(mode),dt=1/180,t=0,settledAt=Infinity;
 for(let i=0;i<180*8;i++){step(b,pins,mode,weight,bumper,dt);t+=dt;if((b.z>36.2||t>5.8)&&settledAt===Infinity)settledAt=t+1.3;if(t>=settledAt||t>=7.5)break;}
 return {ball:b,pins,count:pins.filter(p=>p.fallen).length,points:pins.filter(p=>p.fallen).reduce((n,p)=>n+p.val,0)};
}
const api={params,rack,createPins,step,probe};if(typeof module!=='undefined')module.exports=api;else root.PinfallPhysics=api;
})(typeof window!=='undefined'?window:globalThis);
