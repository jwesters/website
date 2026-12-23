// Advanced construction, articulated props and material physics.
const PROP_TYPES=['platform','step','ramp','marble','track','bridge','seesaw','pendulum','fan','conveyor','moving','spring'];
const MAT={wood:{density:1,friction:1,bounce:.09,kind:0},plastic:{density:.65,friction:.58,bounce:.42,kind:3},metal:{density:2.8,friction:.48,bounce:.25,kind:4},stone:{density:2.2,friction:1.2,bounce:.06,kind:5}};
const ADV_DEFAULTS={material:'wood',mark:'none',pipCount:3,propWidth:2.2,propLength:3.3,propHeight:.65,propElevation:0,strength:1.5,wallRows:5,wallCols:6,mirror:'off',elasticity:.25,breakable:false,tilt:0,tiltDirection:0,collisions:false,theme:'light',environment:'wood',lighting:'day',artWidth:36,artSpacing:.5};
const ENV={wood:{c:[.72,.64,.51],bg:[.90,.88,.82]},slate:{c:[.36,.41,.44],bg:[.74,.79,.81]},studio:{c:[.9,.9,.87],bg:[.92,.94,.94]},felt:{c:[.25,.47,.35],bg:[.74,.83,.77]}};
const LIGHT={day:{dir:[-.7,1.3,.8],tint:[1,1,1],ambient:.63},warm:{dir:[-.9,.75,.5],tint:[1.14,.94,.76],ambient:.57},night:{dir:[.4,1.5,-.3],tint:[.78,.88,1.18],ambient:.38}};
let mechanisms=new Map(), propStaticSets=new Map(), replayFrames=[], replayData=null, replayPlaying=false, replayCursor=0, replayLast=0, replayBytes=0, replayNext=0, replayLimited=false, artPattern=null, prefabPlacement=null, measureLine=null, cinematic=false, blueprint=false, captureMode=false, blockMirror=false, suppressPersistence=false;
const bodyHeight=d=>d.flat?d.t:d.h;
const clampNum=(x,lo,hi,def)=>Number.isFinite(+x)?clamp(+x,lo,hi):def;
function validatedProp(p,id){let legacy=!Number.isFinite(p.width), baseHeight=p.type==='step'?.3:p.type==='ramp'?1.04:.65;return {id,type:p.type,x:p.x,z:p.z,a:(p.a+(legacy&&p.type==='ramp'?PI:0))%TAU,width:clampNum(p.width,.4,8,2.2),length:clampNum(p.length,.4,12,p.type==='ramp'?3.3:2.2),height:clampNum(p.height,.12,6,baseHeight),elevation:clampNum(p.elevation,0,8,0),strength:clampNum(p.strength,.2,5,1.5),y:clampNum(p.y,0,20,0)}}
function freshProp(type,x,z){let p={id:nextId++,type,x,z,a:rad(prefs.angle),width:prefs.propWidth,length:prefs.propLength,height:prefs.propHeight,elevation:prefs.propElevation,strength:prefs.strength};if(type==='marble')p.y=surface(x,z)+prefs.propElevation;return p}
function defaultProp(type){let values={marble:[.6,.6,.6,0],track:[1.1,4,.75,0],ramp:[2.2,3.3,1,0],platform:[2.2,2.2,.65,0],step:[2.2,2.2,.3,0],bridge:[2.1,6,1,0],seesaw:[1.2,4,.7,0],pendulum:[.9,2,3,0],fan:[1.2,.7,1.4,0],conveyor:[1.5,4,.35,0],moving:[2.4,2.4,.45,.3],spring:[1,1.4,.35,0]};let v=values[type]||values.platform;['propWidth','propLength','propHeight','propElevation'].forEach((k,i)=>{prefs[k]=v[i];$(k).value=v[i]});updateValues();dirty=true}
function propInfo(){let h={platform:'A raised solid platform. Place dominoes on its top.',step:'A low block used for height changes.',ramp:'Inclined surface. Length and rise control slope.',marble:'Push to roll. Rolls under gravity on sloped tracks.',track:'Inclined channel with rails. Low end is in the direction arrow.',bridge:'Raised deck with supports and side rails.',seesaw:'Balanced plank on a hinge. Push either end or strike it with a moving object.',pendulum:'Hanging swinging ball. Push it to start its swing.',fan:'Accelerates nearby pieces in the direction it faces during simulation.',conveyor:'Carries objects along the belt during simulation.',moving:'Platform travels back and forth along its facing direction.',spring:'Push the launcher or collide with its pad to launch nearby pieces.'};$('propInfo').textContent=h[$('prop').value]||''}
function materialOf(b){return Object.hasOwn(MAT,b?.d?.material)?MAT[b.d.material]:MAT.wood}
function markNum(d){return {none:0,pips:1,stripe:2,custom:3}[d.mark]||0}
function marblePose(d){let r=d.width/2;return {p:[d.x,(d.y||0)+r,d.z],q:qY(d.a),half:[r,r,r],sphere:true}}
function buildPose(d){return d.flat?{p:[d.x,d.y+d.t/2,d.z],q:qY(d.a),half:[d.w/2,d.t/2,d.h/2]}:{p:[d.x,d.y+d.h/2,d.z],q:qY(d.a),half:[d.w/2,d.h/2,d.t/2]}}
function propParts(d,state=null,t=0){
 const w=d.width??2.2,l=d.length??(d.type==='ramp'?3.3:2.2),h=d.height??(d.type==='ramp'?1.04:d.type==='step'?.3:.65),e=d.elevation||0, yaw=qY(d.a),ax=axes(yaw),p=[d.x,e,d.z],out=[];
 const world=(x,y,z)=>add(p,add(mul(ax[0],x),add([0,y,0],mul(ax[2],z))));
 function box(x,y,z,ww,hh,ll,c=[.48,.44,.35],q=qY(0),role='base',shape='box',origin=null){let pos=world(x,y,z);if(origin)pos=add(origin,add(mul(axes(qmul(yaw,q))[0],x),add(mul(axes(qmul(yaw,q))[1],y),mul(axes(qmul(yaw,q))[2],z))));out.push({p:pos,q:qmul(yaw,q),half:[ww/2,hh/2,ll/2],c,role,shape,owner:d,partIndex:out.length})}
 if(d.type==='marble')return [{...marblePose(d),c:[.28,.65,.84],role:'marble',shape:'sphere',owner:d,partIndex:0}];
 if(d.type==='ramp'||d.type==='track'){
  let slope=Math.atan2(h,l), sl=Math.hypot(l,h),q=qAxis([1,0,0],slope),center=world(0,h/2+.1,0);
  box(0,0,0,w,.2,sl,[.63,.51,.32],q,'deck','box',center);
  if(d.type==='track')for(let sign of [-1,1])box(sign*(w/2-.075),.18,0,.15,.36,sl,[.35,.44,.50],q,'rail','box',center);if(e>.05||d.type==='track'){for(let z of [-l*.42,l*.42]){let rise=h*(.5-z/l), post=e+rise;box(0,post/2-e,z,w*.68,post,.22,[.35,.41,.40])}}
 }else if(d.type==='bridge'){
  box(0,h+.10,0,w,.2,l,[.63,.51,.32],qY(0),'deck');
  for(let z of [-l*.39,l*.39])box(0,(h-e)/2,z,w*.85,h+e,.24,[.35,.41,.40]);
  for(let x of [-w/2+.08,w/2-.08])box(x,h+.27,0,.13,.33,l,[.40,.45,.42]);
 }else if(d.type==='seesaw'){
  let theta=state?.angle||0, q=qAxis([1,0,0],theta), pivot=world(0,h+.12,0);
  box(0,h/2,0,w*.55,h,.4,[.36,.43,.43]);box(0,0,0,w,.20,l,[.77,.60,.35],q,'hinge','box',pivot);
 }else if(d.type==='pendulum'){
  let theta=state?.angle||0,pivot=world(0,h,0),arm=Math.max(.4,h*.73),q=qAxis([1,0,0],theta),r=Math.max(.14,Math.min(w*.35,.6));
  for(let x of [-w/2,w/2])box(x,h/2,0,.14,h,.14,[.37,.45,.42]);
  box(0,h,0,w+.18,.16,.18,[.37,.45,.42]);box(0,-arm/2,0,.08,arm,.08,[.64,.63,.58],q,'hinge','box',pivot);
  box(0,-arm,0,2*r,2*r,2*r,[.50,.58,.64],q,'hinge','sphere',pivot);
 }else if(d.type==='fan'){
  box(0,.15,0,w,.3,l,[.32,.38,.35]);box(0,h*.5,0,.13,h,.13,[.38,.45,.43]);
  let q=qAxis([0,0,1],t*d.strength*7);box(0,h,0,w*.73,w*.13,.10,[.28,.55,.66],q,'visual');box(0,h,0,w*.13,w*.73,.10,[.28,.55,.66],q,'visual');
  box(0,h,0,.26,.26,.25,[.54,.62,.61],qY(0),'base','sphere');
 }else if(d.type==='conveyor'){
  box(0,h/2,0,w,h,l,[.26,.31,.30],qY(0),'belt');
  for(let i=0;i<6;i++){let z=((i/6*l+t*d.strength)%l+l)%l-l/2;box(0,h+.012,z,w*.92,.025,.075,[.70,.74,.69],qY(0),'visual')}
 }else if(d.type==='moving'){
  let z=Math.sin(t*d.strength*.55)*l*.55;box(0,h/2,z,w,h,l,[.42,.60,.54],qY(0),'moving');
 }else if(d.type==='spring'){
  let lift=state&&state.kick>0?.2*Math.sin(Math.min(1,state.kick/.25)*PI):0;box(0,h/2,0,w,h,l,[.36,.42,.38]);box(0,h+.07+lift,0,w*.92,.14,l*.88,[.83,.48,.22],qY(0),'spring');
 }else box(0,h/2,0,w,h,l,[.48,.44,.35]);
 return out
}
function propHitParts(d,t=0){return propParts(d,mechanisms.get(d.id),t).filter(p=>p.role!=='visual')}
function propBounds(d){let parts=propParts(d);if(parts.length===1)return parts[0];let w=d.width||2.2,l=d.length||2.2,h=d.height||.65;return {p:[d.x,(d.elevation||0)+h/2,d.z],q:qY(d.a),half:[w/2,Math.max(h/2,.2),l/2]}}
function staticPart(part){let id=-(part.owner.id*32+part.partIndex+1),b={id,d:part.owner,p:part.p.slice(),q:part.q.slice(),half:part.half.slice(),sphere:part.shape==='sphere',owner:part.owner,role:part.role,partIndex:part.partIndex,isStatic:true,sleep:true,im:0,ii:V(),v:V(),w:V()};refresh(b);return b}
function initialiseMechanisms(){mechanisms=new Map();propStaticSets=new Map();let out=[];for(let d of props){if(d.type==='marble')continue;if(['seesaw','pendulum','spring'].includes(d.type))mechanisms.set(d.id,{angle:0,omega:0,kick:0,cooldown:0});let parts=propParts(d,mechanisms.get(d.id),0).filter(p=>p.role!=='visual').map(staticPart);propStaticSets.set(d.id,parts);out.push(...parts)}return out}
function makeMarble(d){let {p,q,half}=marblePose(d),r=half[0],im=1/(Math.max(.15,4/3*PI*r**3*9.5));let b={id:d.id,d,p,q,half,sphere:true,im,ii:[2.5*im/r**2,2.5*im/r**2,2.5*im/r**2],v:V(),w:V(),sleep:false,quiet:0,toppled:false,isStatic:false};refresh(b);return b}
function mechanismImpulse(b,r,j){if(!b?.isStatic||b.role!=='hinge')return;let s=mechanisms.get(b.owner.id);if(!s)return;let d=b.owner,pivot=[d.x,(d.elevation||0)+d.height+(d.type==='seesaw'?.12:0),d.z],arm=sub(add(b.p,r),pivot),axis=axes(qY(d.a))[0],torque=dot(cross(arm,j),axis);s.omega=clamp(s.omega+torque/(d.type==='pendulum'?2.5:4),-6,6)}
function kickSpring(d){let s=mechanisms.get(d.id);if(!s||s.cooldown>0)return;s.kick=.25;s.cooldown=.55;let ax=axes(qY(d.a)),c=[d.x,(d.elevation||0)+d.height,d.z];let range=d.type==='fan'?d.strength*5+d.width+4:d.width+d.length+d.height+4;for(let b of bodies){if(b.off||Math.abs(b.p[0]-d.x)>range||Math.abs(b.p[2]-d.z)>range)continue;let r=sub(b.p,c);if(Math.abs(dot(r,ax[0]))<d.width/2+b.e[0]+.2&&Math.abs(dot(r,ax[2]))<d.length/2+b.e[2]+.35&&r[1]>-.2&&r[1]<2){wake(b);b.v=add(b.v,add(mul(ax[2],d.strength*2.5),[0,d.strength*2.2,0]))}}sound('place',.65)}
function activateProp(id,dir){let d=props.find(p=>p.id===id);if(!d)return;if(!startSim())return;if(d.type==='marble'){let b=bodies.find(b=>b.id===id);if(!b)return;wake(b);let a=dir??d.a; let travel=[Math.sin(a),0,Math.cos(a)],speed=5.8;b.v=add(b.v,mul(travel,speed));b.w=add(b.w,mul(cross([0,1,0],travel),speed/b.half[0]));lastFallen=b}
 else if(d.type==='spring')kickSpring(d);else if(mechanisms.has(id)){let s=mechanisms.get(id);s.omega+=d.type==='pendulum'?2.6:2.2}
 paused=false;dirty=true;update()}
function mechanismTick(dt){
 let active=false;for(let d of props){let s=mechanisms.get(d.id);if(s){s.cooldown=Math.max(0,s.cooldown-dt);s.kick=Math.max(0,s.kick-dt);if(d.type==='pendulum'||d.type==='seesaw'){
  let next=s.omega+(-Math.sin(s.angle)*(d.type==='pendulum'?prefs.gravity/Math.max(.5,d.height*.73):2)-s.omega*.45)*dt;s.omega=next;s.angle+=s.omega*dt;let limit=d.type==='pendulum'?1.48:Math.min(.5,Math.atan2(d.height,d.length/2));if(Math.abs(s.angle)>limit){s.angle=Math.sign(s.angle)*limit;s.omega*=-.23}if(Math.abs(s.angle)+Math.abs(s.omega)<.005){s.angle=0;s.omega=0}else active=true}}
  if(d.type==='moving'||((d.type==='seesaw'||d.type==='pendulum')&&(s.angle!==0||s.omega!==0||s.wasMoving))||d.type==='spring'&&(s.kick>0||s.wasMoving)){if(s)s.wasMoving=!!(s.angle||s.omega||s.kick);
   let newParts=propParts(d,s,simTime).filter(p=>p.role!=='visual'),old=propStaticSets.get(d.id)||[];for(let i=0;i<old.length;i++){let b=old[i],p=newParts[i];if(!p)continue;b.v=s&&!s.wasMoving&&d.type!=='moving'?V():mul(sub(p.p,b.p),1/dt);b.p=p.p;b.q=p.q;b.w=b.role==='hinge'?mul(axes(qY(d.a))[0],s.omega):V();refresh(b)}
  }
  if(d.type==='fan'||d.type==='conveyor'||d.type==='moving'||d.type==='spring'||d.type==='seesaw'||d.type==='pendulum'){
   let ax=axes(qY(d.a)),c=[d.x,(d.elevation||0)+d.height,d.z];let range=d.type==='fan'?d.strength*5+d.width+4:d.width+d.length+d.height+4;for(let b of bodies){if(b.off||Math.abs(b.p[0]-d.x)>range||Math.abs(b.p[2]-d.z)>range)continue;let r=sub(b.p,c),x=dot(r,ax[0]),z=dot(r,ax[2]),y=r[1];if(d.type==='fan'&&z>0&&z<d.strength*4+2&&Math.abs(x)<d.width*.8+z*.2&&Math.abs(y)<d.width+1){wake(b);b.v=add(b.v,mul(ax[2],dt*d.strength*1.6*(1-z/(d.strength*4+2))*Math.sqrt(b.im)))}
    if(d.type==='conveyor'&&Math.abs(x)<d.width/2+b.e[0]*.2&&Math.abs(z)<d.length/2+b.e[2]*.2&&Math.abs(y-b.e[1])<.18){wake(b);let speed=dot(b.v,ax[2]);b.v=add(b.v,mul(ax[2],clamp(d.strength*1.4-speed,-8,8)*dt*6))}
    if(d.type==='spring'&&s.cooldown<=0&&Math.abs(x)<d.width/2+.2&&Math.abs(z)<d.length/2+.2&&y>0&&y<1.5&&!b.sleep&&len(b.v)>.35)kickSpring(d)
    if(b.sleep&&(d.type==='moving'||d.type==='seesaw'||d.type==='pendulum')&&((d.type==='moving')||Math.abs(s?.omega||0)>.12)){for(let part of propStaticSets.get(d.id)||[]){if((part.role==='moving'||part.role==='hinge')&&Math.abs(b.p[0]-part.p[0])<b.e[0]+part.e[0]+.12&&Math.abs(b.p[1]-part.p[1])<b.e[1]+part.e[1]+.12&&Math.abs(b.p[2]-part.p[2])<b.e[2]+part.e[2]+.12){wake(b);break}}}
   }
  }
 }
 return active||props.some(d=>['moving','fan','conveyor'].includes(d.type));
}
function sphereContact(a,b){let sa=a.sphere,sb=b.sphere,n,m,p;if(sa&&sb){let delta=sub(b.p,a.p),l=len(delta),r=a.half[0]+b.half[0];if(l>=r)return [];n=l>1e-7?mul(delta,1/l):[1,0,0];m=r-l;p=add(a.p,mul(n,a.half[0]-m/2))}
 else{let ball=sa?a:b,box=sa?b:a,delta=sub(ball.p,box.p),local=box.axes.map(k=>dot(delta,k)),q=local.map((v,i)=>clamp(v,-box.half[i],box.half[i])),near=box.axes.reduce((s,k,i)=>add(s,mul(k,q[i])),box.p.slice()),delta2=sub(ball.p,near),l=len(delta2),r=ball.half[0];if(l>=r)return [];if(l<1e-6){let i=local.map((v,i)=>box.half[i]-Math.abs(v)).reduce((k,v,j,ar)=>v<ar[k]?j:k,0);n=mul(box.axes[i],Math.sign(local[i])||1);m=r+box.half[i]-Math.abs(local[i]);p=add(ball.p,mul(n,-r))}else{n=mul(delta2,1/l);m=r-l;p=add(near,mul(n,-m*.5))}if(sa)n=mul(n,-1)}
 if(a.sleep&&!a.isStatic)wake(a);if(b.sleep&&!b.isStatic)wake(b);return [contact(a,b,n,p,m)]}
function floorContacts(b){if(b.sphere){let p=sub(b.p,[0,b.half[0],0]);return p[1]<.006?[contact(null,b,[0,1,0],p,-p[1])]:[]}return vertices(b).filter(p=>p[1]<.006).map(p=>contact(null,b,[0,1,0],p,-p[1]))}
function tableQuaternion(){let a=rad(prefs.tilt),d=rad(prefs.tiltDirection);return qAxis([Math.cos(d),0,-Math.sin(d)],a)}
function tableVector(v,inverse=false){let a=axes(tableQuaternion());return inverse?a.map(x=>dot(v,x)):a.reduce((s,x,i)=>add(s,mul(x,v[i])),V())}
function gravityVector(){let a=rad(prefs.tilt),d=rad(prefs.tiltDirection);return [Math.sin(a)*Math.sin(d)*prefs.gravity,-Math.cos(a)*prefs.gravity,Math.sin(a)*Math.cos(d)*prefs.gravity]}
function breakBody(b,impact){if(!prefs.breakable||b.isStatic||b.sphere||b.fragment||b.d.flat||impact<5.2||b.d.material==='metal'||b.d.material==='plastic'||b.off)return [];let parts=[];for(let sign of [-1,1]){let h=b.half[1]/2, q=b.q.slice(),p=add(b.p,mul(b.axes[1],sign*h));let d={...b.d,h:b.d.h/2};let f={...b,id:-(1000000+b.id*2+(sign>0?1:0)),d,p,q,half:[b.half[0],h,b.half[2]],im:b.im*2,ii:mul(b.ii,2),v:add(b.v,mul(b.axes[1],sign*.45)),w:mul(b.w,.8),sleep:false,fragment:true,toppled:true,off:false,quiet:0,gridEpoch:-1,gridKeys:null,gridBox:null};refresh(f);parts.push(f)}b.off=true;b.sleep=true;b.toppled=true;lastFallen=parts[0];return parts}
function supportTop(x,z){let top=0;for(let p of props){if(p.type==='marble'||p.type==='pendulum'||p.type==='fan')continue;for(let b of propParts(p,mechanisms.get(p.id),mode==='sim'?simTime:0)){if(b.role==='visual'||b.role==='rail'||b.shape==='sphere')continue;let a=axes(b.q),n=a[1],rel=[x-b.p[0],0,z-b.p[2]];if(n[1]<.25)continue;let y=b.p[1]+(b.half[1]-n[0]*rel[0]-n[2]*rel[2])/n[1],v=[rel[0],y-b.p[1],rel[2]];if(Math.abs(dot(v,a[0]))<b.half[0]&&Math.abs(dot(v,a[2]))<b.half[2])top=Math.max(top,y)}}return top}
function stackTop(x,z){let top=surface(x,z);for(let d of layout){let p=buildPose(d),a=axes(p.q),r=[x-d.x,0,z-d.z];if(Math.abs(dot(r,a[0]))<p.half[0]&&Math.abs(dot(r,a[2]))<p.half[2])top=Math.max(top,d.y+bodyHeight(d))}return top}
function mirrorPoints(x,z,a){const results=[[x,z,a]],m=blockMirror?'off':prefs.mirror;if(m==='x'||m==='both')results.push([-x,z,-a]);if(m==='z'||m==='both')results.push([x,-z,PI-a]);if(m==='both')results.push([-x,-z,a+PI]);return results.filter((v,i,ar)=>ar.findIndex(q=>Math.hypot(v[0]-q[0],v[1]-q[1])<.001)===i)}
function addFlat(x,z,y,a=rad(prefs.angle)){if(layout.length>=LIMIT||!bound(x)||!bound(z)||y+prefs.thick>20)return false;let d=makeDom(x,z,a);d.y=y;d.lift=0;d.flat=true;if(layout.some(o=>overlaps(d,o)))return false;layout.push(d);return true}
function wallAt(x,z){let count=0,a=rad(prefs.angle),side=[Math.cos(a),-Math.sin(a)],forward=[Math.sin(a),Math.cos(a)],rows=prefs.wallRows,cols=prefs.wallCols,base=surface(x,z),step=prefs.height+.025;
 // Stagger the long horizontal bricks and alternate orientation relative to the upright default.
 for(let row=0;row<rows;row++)for(let col=0;col<cols-(row%2);col++){let along=(col-(cols-1)/2+(row%2)*.5)*step;let xx=x+along*side[0],zz=z+along*side[1];if(addFlat(xx,zz,base+row*prefs.thick,a+PI/2))count++}return count}
function fillArea(a,b){if(!a||!b)return 0;let x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]),step=Math.max(.3,prefs.spacing,prefs.width+.03),n=0;for(let x=x0;x<=x1+.001&&layout.length<LIMIT;x+=step)for(let z=z0;z<=z1+.001&&layout.length<LIMIT;z+=step)if(addDom(x,z,rad(prefs.angle)))n++;return n}
function placeArt(x,z){if(!artPattern)return 0;let {pixels,cols,rows,spacing}=artPattern,n=0,a=rad(prefs.angle),cs=Math.cos(a),ss=Math.sin(a);blockMirror=true;try{for(let [i,j,c] of pixels){if(layout.length>=LIMIT)break;let xx=(i-(cols-1)/2)*spacing,zz=(j-(rows-1)/2)*spacing,px=x+xx*cs+zz*ss,pz=z-xx*ss+zz*cs;if(!bound(px)||!bound(pz))continue;let d=makeDom(px,pz,a);d.x=px;d.z=pz;d.y=clamp(surface(px,pz)+prefs.domLift,0,20);d.w=clamp(spacing*.83,.3,1.2);d.t=clamp(spacing*.70,.12,.55);d.h=.9;d.c=c;d.material='plastic';d.mark='none';if(!layout.some(o=>overlaps(d,o))){layout.push(d);n++}}}finally{blockMirror=false}return n}
function selectionPrefab(){let ds=layout.filter(d=>selected.has(d.id)),ps=props.filter(d=>selected.has(d.id)),all=[...ds,...ps];if(!all.length)return null;let x=all.reduce((s,d)=>s+d.x,0)/all.length,z=all.reduce((s,d)=>s+d.z,0)/all.length;return {dominoes:ds.map(d=>({...d,x:d.x-x,z:d.z-z})),props:ps.map(d=>({...d,x:d.x-x,z:d.z-z}))}}
function placePrefab(x,z){if(!prefabPlacement)return 0;let n=0,a=rad(prefs.angle),cs=Math.cos(a),ss=Math.sin(a);let tr=d=>({...d,id:nextId++,x:x+d.x*cs+d.z*ss,z:z-d.x*ss+d.z*cs,a:d.a+a});for(let d of prefabPlacement.props){let p=tr(d);if(props.length<PROP_LIMIT&&bound(p.x)&&bound(p.z)){props.push(p);n++}}for(let d of prefabPlacement.dominoes){let p=tr(d);if(!p.flat&&Number.isFinite(p.lift))p.y=clamp(surface(p.x,p.z)+p.lift,0,20);if(layout.length<LIMIT&&bound(p.x)&&bound(p.z)&&!layout.some(o=>overlaps(p,o))){layout.push(p);n++}}return n}
function applySelectedProp(){if(!canBuild())return;let chosen=props.filter(p=>selected.has(p.id));if(!chosen.length){notify('Select objects to resize first.');return}checkpoint();for(let d of chosen){d.width=prefs.propWidth;d.length=prefs.propLength;d.height=prefs.propHeight;d.elevation=prefs.propElevation;d.strength=prefs.strength;d.a=rad(prefs.angle);if(d.type==='marble')d.y=surface(d.x,d.z)+d.elevation}reflowDominoes();changed()}
function reflowDominoes(){for(let d of layout)if(!d.flat)d.y=clamp(surface(d.x,d.z)+(d.lift||0),0,20);for(let p of props)if(p.type==='marble')p.y=surface(p.x,p.z)+(p.elevation||0)}
function makeAdvancedExample(type){layout=[];props=[];nextId=1;selected.clear();let old={...prefs};prefs.mirror='off';prefs.snap=false;prefs.domLift=0;prefs.spacing=.84;prefs.height=1.5;prefs.thick=.24;prefs.width=.72;prefs.scheme='rainbow';prefs.material='wood';prefs.mark='none';
 if(type==='machine'){
  const prop=(type,x,z,width,length,height,elevation=0,a=0)=>{let d=validatedProp({type,x,z,width,length,height,elevation,a,strength:1.6},nextId++);props.push(d);return d};
  prop('track',0,-5,1.15,6,1.8,0);let b=prop('marble',0,-7.5,.64,.64,.64);b.y=surface(b.x,b.z)+.05;
  addPath([[0,-1.25],[0,6]]);prop('seesaw',4,1,1.15,3.5,.65);prop('pendulum',-4,3,.95,1.6,2.8);prop('spring',4,-3,1.1,1.2,.3);prop('conveyor',-4,-3,1.4,3.5,.3);prop('bridge',5,6,1.7,4.2,1.2);
 }else if(type==='wall'){prefs.wallRows=7;prefs.wallCols=8;addPath([[0,-8],[0,-.8]]);wallAt(0,0)}
 else{for(let i=0;i<14;i++){let x=(Math.random()-.5)*prefs.tableSize*.65,z=(Math.random()-.5)*prefs.tableSize*.65;placePattern(x,z,['wave','spiral','circle','line','branch'][i%5],4+Math.random()*7,Math.random()*TAU)}}
 prefs={...old};resetSim(false);fit();changed()}
function artPixels(c,cols,rows,spacing){let ctx=c.getContext('2d',{willReadFrequently:true}),data=ctx.getImageData(0,0,cols,rows).data,pixels=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let k=(j*cols+i)*4;if(data[k+3]<110)continue;let color='#'+[data[k],data[k+1],data[k+2]].map(v=>v.toString(16).padStart(2,'0')).join('');pixels.push([i,j,color])}return {pixels,cols,rows,spacing}}
function generateTextArt(str,cols,spacing){let c=document.createElement('canvas'),rows=Math.max(8,Math.ceil(cols/Math.max(2,str.length*.65)));c.width=cols;c.height=rows;let ctx=c.getContext('2d');ctx.clearRect(0,0,cols,rows);ctx.font='900 '+(rows*.88)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=colors[prefs.color][1];ctx.fillText(str,cols/2,rows/2,cols-1);return artPixels(c,cols,rows,spacing)}
async function generateImageArt(file,cols,spacing){if(!file||file.size>20e6)throw Error('Choose an image under 20 MB.');let img=await createImageBitmap(file),rows=Math.max(1,Math.min(90,Math.round(cols*img.height/img.width)));let c=document.createElement('canvas');c.width=cols;c.height=rows;c.getContext('2d').drawImage(img,0,0,cols,rows);img.close();return artPixels(c,cols,rows,spacing)}

// Each machine is assembled from ordinary, editable sandbox objects. Random
// arrangements combine modules and vary each run's orientation and spacing.
const STARTER_TYPES=['marble_race','pendulum_gate','wind_tunnel','conveyor_run','seesaw_bridge','spring_board','moving_gate','air_drop','elevated_run','domino_fort','mixed_machine'];
const STARTER_NAMES={marble_race:'Marble race',pendulum_gate:'Pendulum gate',wind_tunnel:'Wind tunnel',conveyor_run:'Conveyor run',seesaw_bridge:'Seesaw crossing',spring_board:'Spring launch',moving_gate:'Moving platform',air_drop:'Sky drop',elevated_run:'Elevated bridge',domino_fort:'Domino fort',mixed_machine:'Mixed machine'};
function starterModule(type,cx=0,cz=0,yaw=0,variation=true){
 let cs=Math.cos(yaw),ss=Math.sin(yaw),transform=(x,z)=>[cx+x*cs+z*ss,cz-x*ss+z*cs];
 let r=(a,b)=>variation?a+(b-a)*Math.random():(a+b)/2;
 let prop=(type,x,z,width,length,height,elevation=0,angle=0,strength=1.5)=>{
  let [xx,zz]=transform(x,z);if(!bound(xx)||!bound(zz)||props.length>=PROP_LIMIT)return null;
  let d=validatedProp({type,x:xx,z:zz,width,length,height,elevation,a:yaw+angle,strength},nextId++);
  props.push(d);if(type==='marble')d.y=surface(xx,zz)+elevation;return d
 };
 let dom=(x,z,angle=0,lift=0)=>{
  let [xx,zz]=transform(x,z),save=prefs.domLift;prefs.domLift=lift;
  let ok=addDom(xx,zz,yaw+angle);prefs.domLift=save;return ok
 };
 let path=(pts,lift=0,spacing=r(.8,.91))=>{let save=prefs.domLift;prefs.domLift=lift;let n=addPath(pts.map(p=>transform(...p)),spacing);prefs.domLift=save;return n};
 let marble=(x,z,size=.64,angle=0,elevation=.04)=>prop('marble',x,z,size,size,size,elevation,angle);
 let branch=(z=2)=>{path([[0,z],[0,z+1.6],[-1.5,z+3.2],[-2.8,z+3.6]]);path([[0,z+1.5],[1.5,z+3.2],[2.8,z+3.6]])};
 switch(type){
 case 'marble_race':
  prop('track',0,-5,1.25,6,r(1.6,2.4));marble(0,-7.35,r(.58,.72));path([[0,-1.45],[0,2.8],[2.2,4.5],[3.4,6.5]]);
  prop('ramp',-3.3,2,1.6,3.5,.65,0,PI);prop('step',-3.3,4.5,1.6,1.3,.32);path([[-3.3,0],[-3.3,5.3]]);break;
 case 'pendulum_gate':
  prop('pendulum',0,-1.5,1.65,2.1,r(2.65,3.1),0,0,1.8);
  path([[0,-7],[0,-4.6],[0,-2.35]]);path([[0,-.45],[0,2],[1.4,4.5],[3.1,6.3]]);
  prop('spring',-3.4,.5,1.3,1.3,.32,0,0,2.1);dom(-3.4,.5);path([[-3.4,2],[-3.4,6]]);break;
 case 'wind_tunnel':
  prop('fan',0,-6.4,1.6,.65,1.35,0,0,r(1.6,2.4));path([[0,-4.7],[0,1.4]]);
  branch(2);prop('fan',-3.4,-1.5,1.2,.7,1.2,0,.35,1.5);path([[-3.4,.25],[-3,2.4]]);break;
 case 'conveyor_run':
  prop('conveyor',0,-3.8,1.6,5,.32,0,0,r(1.4,2.3));
  marble(0,-5.8,.65);path([[0,-4.65],[0,-1.7],[0,2.6],[2.1,5.3]]);
  prop('platform',-3.2,1.5,1.7,2.7,.55);prop('ramp',-3.2,4.35,1.7,3,.55);path([[-3.2,.4],[-3.2,6.3]]);break;
 case 'seesaw_bridge':
  prop('track',0,-5.2,1.2,5.5,1.25);marble(0,-7.35,.66);
  prop('seesaw',0,-.3,1.45,3.5,.55,0,0,1.65);dom(0,1);
  path([[0,1.7],[0,5.8],[2.8,6.7]]);
  prop('step',-3.3,1,1.4,1.5,.35);prop('bridge',-3.3,4.5,1.6,5,.75);path([[-3.3,.6],[-3.3,6.4]]);break;
 case 'spring_board':
  prop('track',0,-5.1,1.25,5.5,1.35);marble(0,-7.25,.65);
  prop('spring',0,-1.5,1.4,1.5,.24,0,0,r(2,2.8));dom(0,-1.35);
  path([[0,.25],[0,3.4],[2.6,5.9]]);prop('platform',-3.2,2,1.6,3.3,.7);path([[-3.2,.6],[-3.2,5.8]]);break;
 case 'moving_gate':
  prop('moving',0,-1.7,1.7,2.6,.35,.25,0,r(1.1,1.8));dom(0,-2.2);dom(0,-1.25);path([[0,-7],[0,-4.4]]);path([[0,.55],[0,4.5],[2.7,6.3]]);
  prop('fan',-3.3,-5.5,1.3,.7,1.4,0,0,1.8);path([[-3.3,-3.7],[-3.3,4.6]]);break;
 case 'air_drop':
  prop('platform',0,-4.2,2.2,2.2,.6);dom(.10,-4.1,0,r(2.8,4.3));dom(0,-3.9);
  path([[0,-2.8],[0,2],[2.7,4.9]]);
  for(let k=0;k<3;k++){let x=-3.3+k*2.7;dom(x,4.6,PI/2,r(2,4));dom(x+.35,4.6,PI/2)}
  prop('seesaw',-3.4,-.4,1.3,3,.6);dom(-3.4,-.9,0,r(1.8,3));prop('spring',3.4,2.6,1.3,1.2,.3,0,0,2.1);dom(3.4,2.6);break;
 case 'elevated_run':
  prop('bridge',0,-3,1.5,5.5,.8);marble(0,-5.3,.65);
  prop('ramp',0,1.2,1.45,3.25,.8);path([[0,-4.45],[0,-.6],[0,3.2],[2.6,6.1]]);
  prop('step',-3.2,-.6,1.4,2.2,.28);prop('platform',-3.2,2.2,1.4,3.4,.56);path([[-3.2,-1.2],[-3.2,5.5]]);break;
 case 'domino_fort':{
  prop('track',0,-5.2,1.15,5,1.3);marble(0,-7.1,.65);
  path([[0,-2.2],[0,.65]]);let [wx,wz]=transform(0,2);let angle=prefs.angle,rr=prefs.wallRows,cc=prefs.wallCols;
  prefs.angle=yaw*180/PI;prefs.wallRows=4+Math.floor(r(0,3));prefs.wallCols=5;wallAt(wx,wz);prefs.angle=angle;prefs.wallRows=rr;prefs.wallCols=cc;
  path([[-3.3,3.1],[-3.3,6]]);path([[3.3,3.1],[3.3,6]]);break;
 }
 }
}
function makeStarterLayout(type='mixed_machine'){
 let old={...prefs};resetSim(false);layout=[];props=[];selected.clear();nextId=1;
 prefs.mirror='off';prefs.snap=false;prefs.domLift=0;prefs.spacing=.86;prefs.height=1.5;prefs.thick=.24;prefs.width=.72;prefs.material='wood';prefs.mark='none';
 prefs.scheme=['rainbow','alternate','solid'][Math.floor(Math.random()*3)];prefs.color=Math.floor(Math.random()*colors.length);
 if(type==='mixed_machine'||type==='random'){
  let types=STARTER_TYPES.filter(t=>t!=='mixed_machine');
  // Shuffle without replacing modules: a fresh deal of contraptions each time.
  for(let i=types.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[types[i],types[j]]=[types[j],types[i]]}
  let count=prefs.tableSize===24?1:prefs.tableSize>=80?4:3,offset=count===1?0:count===4?11:9;
  let coords=count===1?[[0,0]]:count===4?[[-offset,-offset],[offset,-offset],[-offset,offset],[offset,offset]]:[[-offset,0],[0,0],[offset,0]];
  // On the medium board use parallel lanes, staggered instead of overlapping.
  coords.forEach(([x,z],i)=>starterModule(types[i],x,z,count===3?(i%2?PI:0):Math.random()<.5?0:PI,true));
 }else starterModule(type,0,0,Math.floor(Math.random()*4)*PI/2,true);
 prefs={...old};resetSim(false);fit();changed();return layout.length
}
