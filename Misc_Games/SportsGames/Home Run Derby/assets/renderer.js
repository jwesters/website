/* Original stadium, character geometry and camera. No external 3D dependencies. */
(function(root){'use strict';
const P=root.DerbyPhysics,clamp=P.clamp,lerp=P.lerp,pi=Math.PI,rgb=s=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255],shade=(a,k)=>a.map(v=>clamp(v*k,0,1));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let n=Math.hypot(...a)||1;return a.map(x=>x/n)},mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const I=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){let o=new Float32Array(16);for(let i=0;i<16;i+=4){const x=b[i],y=b[i+1],z=b[i+2],w=b[i+3];for(let j=0;j<4;j++)o[i+j]=a[j]*x+a[4+j]*y+a[8+j]*z+a[12+j]*w;}return o;}
function model(p,s=[1,1,1],yaw=0){let c=Math.cos(yaw),d=Math.sin(yaw);return new Float32Array([c*s[0],0,-d*s[0],0,0,s[1],0,0,d*s[2],0,c*s[2],0,...p,1]);}
function segment(a,b,rx,rz=rx){let delta=sub(b,a),n=Math.hypot(...delta)||.0001,y=norm(delta),x=norm(cross(Math.abs(y[1])>.95?[0,0,1]:[0,1,0],y)),z=cross(x,y),mid=mix(a,b,.5);return new Float32Array([...x.map(v=>v*rx),0,...y.map(v=>v*n),0,...z.map(v=>v*rz),0,...mid,1]);}
function cameraMatrix(eye,target,w,h,tan=.53){let f=norm(sub(target,eye)),r=norm(cross([0,1,0],f)),u=cross(f,r),aspect=w/h,v=new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-dot(r,eye),-dot(u,eye),-dot(f,eye),1]),n=.09,far=440,p=new Float32Array([1/(tan*aspect),0,0,0,0,1/tan,0,0,0,0,(far+n)/(far-n),1,0,0,-2*far*n/(far-n),0]);return mul(p,v);}
function cameras(state,w,h){
 const aspect=w/h,portrait=aspect<.95,baseEye=[portrait?.55:1.52,portrait?2.85:2.75,portrait?-6.7:-5.75],baseTarget=[-.05,1.12,10.5],tan=Math.max(.53,.33/aspect);
 if(state.preview)return {eye:[2.9,1.7,-3.1],target:[0,1.02,0],tan:.39};
 if(state.follow!==false&&state.flight&&state.ball){let b=state.ball,angle=P.rad(state.flight.heading||0),dx=Math.sin(angle),dz=Math.cos(angle),eye=[b.x-dx*8+2.2,b.y+4.8,b.z-dz*8-2],target=[b.x+dx*6,Math.max(.5,b.y-2.3),b.z+dz*7],t=clamp((state.flightAge||0)/.72,0,1);t=t*t*(3-2*t);return {eye:mix(baseEye,eye,t),target:mix(baseTarget,target,t),tan:Math.max(.57,.48/aspect)};}
 return {eye:baseEye,target:baseTarget,tan};
}
function project(vp,p,w,h){const [x,y,z]=p,a=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],b=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],d=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return {x:(a/d*.5+.5)*w,y:(.5-b/d*.5)*h,d};}
function point(out,p,n,c){out.push(...p,...n,...c);}
function tri(out,a,b,c,col,n){n=n||norm(cross(sub(b,a),sub(c,a)));point(out,a,n,col);point(out,b,n,col);point(out,c,n,col);}
function quad(out,a,b,c,d,col,n){tri(out,a,b,c,col,n);tri(out,a,c,d,col,n);}
function box(out,x,y,z,w,h,d,col){let a=x-w/2,b=x+w/2,g=y-h/2,k=y+h/2,e=z-d/2,f=z+d/2;
 quad(out,[a,k,e],[b,k,e],[b,k,f],[a,k,f],shade(col,1.04),[0,1,0]);quad(out,[a,g,e],[a,k,e],[a,k,f],[a,g,f],shade(col,.9),[-1,0,0]);quad(out,[b,g,e],[b,g,f],[b,k,f],[b,k,e],col,[1,0,0]);quad(out,[a,g,e],[b,g,e],[b,k,e],[a,k,e],col,[0,0,-1]);quad(out,[a,g,f],[a,k,f],[b,k,f],[b,g,f],col,[0,0,1]);quad(out,[a,g,e],[a,g,f],[b,g,f],[b,g,e],shade(col,.7),[0,-1,0]);}
function cone(out,x,y,z,r0,r1,h,col,n=8,phase=0){for(let i=0;i<n;i++){let a=i*2*pi/n+phase,b=(i+1)*2*pi/n+phase,p=[x+Math.cos(a)*r0,y,z+Math.sin(a)*r0],q=[x+Math.cos(b)*r0,y,z+Math.sin(b)*r0],u=[x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1],v=[x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1];quad(out,p,q,u,v,shade(col,.94+.06*(i%3)/2));if(r1>.001)tri(out,[x,y+h,z],v,u,col,[0,1,0]);}}
function sphere(rows=12,cols=18,base=[1,1,1],baseball=false){let out=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)for(let [k,l]of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){let p=pi*k/rows,q=2*pi*l/cols,n=[Math.sin(p)*Math.cos(q),Math.cos(p),Math.sin(p)*Math.sin(q)],seam=baseball&&((i===4&&j>2&&j<rows-2)||(i===13&&j>2&&j<rows-2));point(out,n,n,seam?[.79,.14,.15]:base);}return out;}
function cylinder(r0=1,r1=1,rows=12){let out=[];let col=[1,1,1];for(let i=0;i<rows;i++){let a=i*2*pi/rows,b=(i+1)*2*pi/rows,na=norm([Math.cos(a),r0-r1,Math.sin(a)]),nb=norm([Math.cos(b),r0-r1,Math.sin(b)]),p=[Math.cos(a)*r0,-.5,Math.sin(a)*r0],q=[Math.cos(b)*r0,-.5,Math.sin(b)*r0],u=[Math.cos(b)*r1,.5,Math.sin(b)*r1],v=[Math.cos(a)*r1,.5,Math.sin(a)*r1];for(const [p0,n] of [[p,na],[q,nb],[u,nb],[p,na],[u,nb],[v,na]])point(out,p0,n,col);tri(out,[0,.5,0],u,v,col,[0,1,0]);tri(out,[0,-.5,0],p,q,col,[0,-1,0]);}return out;}
function circle(out,x,y,z,r,col,n=40){for(let i=0;i<n;i++){let a=i*2*pi/n,b=(i+1)*2*pi/n;tri(out,[x,y,z],[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],col,[0,1,0]);}}
function groundPoly(out,points,col,y=.02){for(let i=1;i<points.length-1;i++)tri(out,[points[0][0],y,points[0][1]],[points[i][0],y,points[i][1]],[points[i+1][0],y,points[i+1][1]],col,[0,1,0]);}
function groundLine(out,a,b,w,col,y=.034){let dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1,ux=-dz/n*w/2,uz=dx/n*w/2;groundPoly(out,[[a[0]+ux,a[1]+uz],[a[0]-ux,a[1]-uz],[b[0]-ux,b[1]-uz],[b[0]+ux,b[1]+uz]],col,y);}
function fieldPoint(st,a,extra=0,y=0){const r=P.fenceDistance(st,a)+extra;return [Math.sin(a)*r,y,Math.cos(a)*r];}
function tree(out,x,z,palm,c,r){if(palm){cone(out,x,0,z,.28,.18,5.1,rgb('#92785c'),7);for(let i=0;i<7;i++){let a=i*2*pi/7,tip=[x+Math.cos(a)*3.3,4.1,z+Math.sin(a)*3.3],top=[x,5.4,z],left=[tip[0]+Math.sin(a)*.65,4.9,tip[2]-Math.cos(a)*.65],right=[tip[0]-Math.sin(a)*.65,4.9,tip[2]+Math.cos(a)*.65];tri(out,top,left,tip,c);tri(out,top,tip,right,shade(c,.84));}}else{cone(out,x,0,z,.4,.25,2.4,rgb('#846d52'),6);cone(out,x,1.1,z,r,0,4.3,c,8);cone(out,x,2.6,z,r*.75,0,3.2,shade(c,1.08),8);}}
function stadiumMesh(st){
 let out=[],r=P.rng(P.hash(st.id)),grass=rgb(st.grass),stripe=rgb(st.stripe),dirt=rgb(st.dirt),wall=rgb(st.fence),seat=rgb(st.seats),trim=rgb(st.trim),white=rgb('#fbf8e9'),concrete=rgb('#a3afb0'),crowd=['#eac4a0','#a77862','#598b8d','#d9b974','#e77a72','#e8e9df','#416c94','#578e65'].map(rgb);
 // Turf stays present outside the foul lines as well.
 groundPoly(out,[[-230,-45],[230,-45],[230,220],[-230,220]],shade(grass,.7),-.07);
 groundPoly(out,[[-130,-18],[130,-18],[134,135],[-134,135]],grass,-.025);
 // Mowing bands follow the outfield curve; all use the exact same fence distance as the simulation.
 for(let k=0;k<14;k++)for(let j=0;j<64;j++){const a=-pi/4+pi/2*j/64,b=-pi/4+pi/2*(j+1)/64,r0=k/14,r1=(k+1)/14,pa=fieldPoint(st,a,0,0),pb=fieldPoint(st,b,0,0);quad(out,[pa[0]*r0,0,pa[2]*r0],[pb[0]*r0,0,pb[2]*r0],[pb[0]*r1,0,pb[2]*r1],[pa[0]*r1,0,pa[2]*r1],k%2?grass:stripe,[0,1,0]);}
 // Infield skin and diamond.
 circle(out,0,.015,0,4.7,dirt);groundPoly(out,[[0,-1.5],[23.2,20.1],[0,42.1],[-23.2,20.1]],dirt,.021);
 groundPoly(out,[[0,5.5],[13.5,19.4],[0,33],[-13.5,19.4]],grass,.029);
 circle(out,0,.045,18.44,2.7,dirt);cone(out,0,.046,18.44,2.2,1.5,.19,shade(dirt,1.06),32);
 box(out,0,.255,18.44,.62,.05,.14,white);
 for(const [x,z]of [[19.4,19.4],[0,38.8],[-19.4,19.4]])box(out,x,.10,z,.45,.15,.45,white);
 groundPoly(out,[[-.26,.25],[.26,.25],[.26,-.03],[0,-.25],[-.26,-.03]],white,.045);
 for(const sign of [-1,1]){
  const a=fieldPoint(st,sign*pi/4);groundLine(out,[0,0],[a[0],a[2]],.12,white,.05);
  const x=sign*1.0;for(const side of [-1,1])groundLine(out,[x+side*.47,-.64],[x+side*.47,.69],.052,white,.049);
  groundLine(out,[x-.47,-.64],[x+.47,-.64],.052,white,.049);groundLine(out,[x-.47,.69],[x+.47,.69],.052,white,.049);
 }
 // Warning track, fence, grandstands and contrasting trimmed seat rows.
 for(let i=0;i<72;i++){
  const a=-pi*.31+pi*.62*i/72,b=-pi*.31+pi*.62*(i+1)/72,aa=clamp(a,-pi/4,pi/4),bb=clamp(b,-pi/4,pi/4);
  const r0=fieldPoint(st,a,-4,.012),r1=fieldPoint(st,b,-4,.012),p=fieldPoint(st,a,0,.012),q=fieldPoint(st,b,0,.012);
  quad(out,r0,r1,q,p,dirt,[0,1,0]);
  const p2=[p[0],st.wall,p[2]],q2=[q[0],st.wall,q[2]];quad(out,p,q,q2,p2,wall);quad(out,[p[0],st.wall-.16,p[2]],[q[0],st.wall-.16,q[2]],q2,p2,trim);
  if(i%4===0){box(out,p[0],st.wall*.5,p[2],.15,st.wall+.1,.15,shade(wall,.72));}
  for(let row=0;row<6;row++){
   let y=1.2+row*.82,ex=4+row*2.2,in0=fieldPoint(st,a,ex,y),in1=fieldPoint(st,b,ex,y),out0=fieldPoint(st,a,ex+2.16,y),out1=fieldPoint(st,b,ex+2.16,y);
   quad(out,in0,in1,out1,out0,shade(seat,.94+(row%2)*.12),[0,1,0]);quad(out,in0,in1,[in1[0],y-.76,in1[2]],[in0[0],y-.76,in0[2]],concrete);
   if(row%2===0||i%3===0){const mid=mix(in0,in1,.5);for(let j=0;j<3;j++){const m=mix(in0,in1,(j+.55)/3),col=crowd[Math.floor(r()*crowd.length)];box(out,m[0],y+.28,m[2]+.22,.46,.52,.39,col);box(out,m[0],y+.68,m[2]+.22,.29,.26,.26,crowd[(i+j+row)%3]);}}
  }
  let b0=fieldPoint(st,a,18,6.2),b1=fieldPoint(st,b,18,6.2),t0=fieldPoint(st,a,18,7.4),t1=fieldPoint(st,b,18,7.4);quad(out,b0,b1,t1,t0,shade(seat,.58));
 }
 // Tall fair-pole markers.
 for(const a of [-pi/4,pi/4]){const p=fieldPoint(st,a);box(out,p[0],8,p[2],.22,16,.22,rgb('#f5cf55'));}
 // Center-field scoreboard, modern original shape and inset panels.
 const z=st.center+19;box(out,0,11,z,25,11,2.0,rgb('#284c58'));box(out,0,14.7,z-1.06,23,.72,.14,trim);box(out,0,11,z-1.08,21,6.1,.15,rgb('#152e3c'));
 for(let k=0;k<5;k++){box(out,-8.5+k*4.25,12.8,z-1.18,3.1,.42,.08,rgb('#9ac2ad'));box(out,-8.5+k*4.25,10.9,z-1.18,2.8,1.1,.08,rgb('#dfb76d'));}box(out,0,8.25,z-1.18,16,.18,.08,trim);
 for(const side of [-1,1]){box(out,side*9,4.5,z,.75,9,.75,concrete);}
 // Light towers and silhouettes behind the stands provide landmark cues.
 for(const a of [-.94,-.44,.44,.94]){let q=fieldPoint(st,a,25);box(out,q[0],12,q[2],.7,24,.7,shade(concrete,.82));box(out,q[0],24,q[2],5.8,3,.85,rgb('#59717c'));for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(out,q[0]-2.05+i*1.36,23.35+j*1.22,q[2]-.49,1.14,.92,.17,rgb('#fff2cf'));}
 for(let i=0;i<22;i++){let x=(i-10.5)*16+(r()-.5)*6,z=st.center+44+r()*22;
  if(st.backdrop==='mountain'){let h=18+r()*27;cone(out,x,0,z,14+r()*20,0,h,rgb(st.hill),6,r()*pi);cone(out,x,h*.68,z,(h*.32)*.62,0,h*.32,rgb('#dce9ec'),6);}
  else if(st.backdrop==='city'){let h=9+r()*25,w=8+r()*5,d=8+r()*8;box(out,x,h/2,z,w,h,d,shade(rgb(st.hill),.82+r()*.25));for(let j=0;j<Math.floor(h/3.3);j++)for(let k=-1;k<=1;k++)box(out,x+k*w*.255,j*3.3+2,z-d/2-.055,w*.16,.85,.11,rgb('#c4d6d9'));}
  else if(st.backdrop==='harbour'){box(out,x,3,z,10,6,6,shade(rgb(st.hill),.84+r()*.25));if(i%3===0){box(out,x,10,z,.35,20,.35,rgb('#849da7'));box(out,x+3,18,z,6,.3,.3,rgb('#849da7'));}}
  else{let t=[];tree(t,0,0,true,rgb('#47946d'),3);for(let j=0;j<t.length;j+=9){t[j]=x+t[j]*1.8;t[j+1]*=2.9;t[j+2]=z+t[j+2]*1.8;}out.push(...t);}
 }
 // Low, softly lit cloud banks distinguish the sky without external textures.
 const cloud=sphere(8,12,rgb(st.id==='palm'?'#ffedcf':'#f3f9f6'));for(let k=0;k<6;k++){let xx=(k-2.5)*55+(r()-.5)*16,yy=35+r()*25,zz=145+r()*35;for(let j=0;j<3;j++){const x=xx+(j-1)*7,y=yy+(j===1?2.5:0),sx=10+r()*4,sy=3+r()*1.2,sz=5+r()*2;for(let h=0;h<cloud.length;h+=9){out.push(x+cloud[h]*sx,y+cloud[h+1]*sy,zz+cloud[h+2]*sz,0,1,0,...cloud.slice(h+6,h+9));}}}
 for(let i=0;i<14;i++){let x=(i%2?1:-1)*(98+r()*38),z=28+r()*65;tree(out,x,z,st.backdrop==='palm',shade(rgb('#4d8e68'),.87+r()*.22),2+r()*1.3);}
 return out;
}
const VS=`
attribute vec3 aPos,aNormal,aColor;uniform mat4 uVP,uModel;uniform vec3 uTint;uniform float uFlat;varying vec3 vColor,vWorld;
void main(){vec4 p=uModel*vec4(aPos,1.);mat3 m=mat3(uModel);vec3 si=vec3(1./max(dot(m[0],m[0]),.0001),1./max(dot(m[1],m[1]),.0001),1./max(dot(m[2],m[2]),.0001));vec3 n=normalize(m*(aNormal*si));float light=.76+.31*max(dot(n,normalize(vec3(-.5,.85,-.25))),0.)+.10*max(dot(n,normalize(vec3(.7,.4,.3))),0.);vColor=clamp(aColor*uTint*mix(light,1.,uFlat),0.,1.);vWorld=p.xyz;gl_Position=uVP*p;}`;
const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor,vWorld;uniform vec3 uEye,uFog;uniform float uAlpha;
void main(){float f=smoothstep(110.,280.,length(vWorld-uEye));float ground=(1.-smoothstep(.05,.13,abs(vWorld.y)))*(1.-smoothstep(16.,45.,length(vWorld-uEye)));float tex=sin(vWorld.x*58.3+sin(vWorld.z*39.1))*sin(vWorld.z*65.7+vWorld.x*12.7);vec3 col=vColor*(1.+tex*.027*ground);gl_FragColor=vec4(mix(col,uFog,f),uAlpha);}`;
const SKINS=['#f2c5a5','#e0a77d','#c58a62','#a96d48','#80513e','#593b33'],HAIRS=['#382c28','#6b4530','#c5a36b','#a35b36','#252b33','#dad1bd'],JERSEYS=['#248d85','#df7556','#2e6ea0','#d6a64a','#845eaf','#3f785a'];
const defaultPlayer={gender:'male',skin:0,hair:0,style:'short',jersey:0};
function appearance(c){return {gender:c?.gender==='female'?'female':'male',skin:clamp(c?.skin|0,0,SKINS.length-1),hair:clamp(c?.hair|0,0,HAIRS.length-1),style:['short','long','curly','bald'].includes(c?.style)?c.style:'short',jersey:clamp(c?.jersey|0,0,JERSEYS.length-1)};}
// Rig utilities: fixed-length, two-bone limbs, balanced feet and smoothly keyed motion.
const scale=(v,k)=>v.map(x=>x*k),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},len=v=>Math.hypot(...v),angleMix=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const rightAt=yaw=>[Math.cos(yaw),0,-Math.sin(yaw)],forwardAt=yaw=>[Math.sin(yaw),0,Math.cos(yaw)];
const localAt=(origin,yaw,v)=>add(origin,add(scale(rightAt(yaw),v[0]),add([0,v[1],0],scale(forwardAt(yaw),v[2]))));
function keyed(keys,t){
 let i=0;while(i<keys.length-2&&keys[i+1].t<t)i++;
 let a=keys[i],b=keys[i+1],k=smooth((t-a.t)/(b.t-a.t)),o={};
 for(const name in a){if(name==='t')continue;let v=a[name];o[name]=Array.isArray(v)?mix(v,b[name],k):name.toLowerCase().includes('yaw')?angleMix(v,b[name],k):lerp(v,b[name],k);}
 return o;
}
function limbJoint(a,b,l1,l2,pole){
 let v=sub(b,a),d=len(v),axis=d>1e-6?scale(v,1/d):[0,-1,0],dist=clamp(d,.025,l1+l2-.002),delta=sub(pole,a);
 let q=sub(delta,scale(axis,dot(delta,axis)));if(len(q)<.001)q=cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]);q=norm(q);
 let along=clamp((l1*l1-l2*l2+dist*dist)/(2*dist),-l1,l1),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 return add(a,add(scale(axis,along),scale(q,height)));
}
function basis(origin,up,yaw){
 let y=norm(up),x=rightAt(yaw),z=norm(cross(x,y));x=norm(cross(y,z));
 return {matrix:new Float32Array([...x,0,...y,0,...z,0,...origin,1]),x,y,z,at:p=>add(origin,add(scale(x,p[0]),add(scale(y,p[1]),scale(z,p[2]))))};
}
// Profiled meshes have round shoulders, a tucked waist, a shaped jaw and tapered fabric; normals follow the rings.
function profileMesh(rings,steps=20){
 let out=[],v=rings.map((r,j)=>{
  let a=rings[Math.max(0,j-1)],b=rings[Math.min(j+1,rings.length-1)],dy=b[0]-a[0]||1,drx=(b[1]-a[1])/dy,drz=(b[2]-a[2])/dy,dz=((b[3]||0)-(a[3]||0))/dy;
  return Array.from({length:steps},(_,i)=>{let t=i*2*pi/steps,c=Math.cos(t),s=Math.sin(t),nn=norm([c/Math.max(.002,r[1]),-(c*c*drx/Math.max(.002,r[1])+s*(s*drz+dz)/Math.max(.002,r[2])),s/Math.max(.002,r[2])]);return [[r[1]*c,r[0],r[2]*s+(r[3]||0)],nn];});
 });
 for(let j=0;j<v.length-1;j++)for(let i=0;i<steps;i++){let k=(i+1)%steps;for(const [p,n] of [v[j][i],v[j+1][i],v[j+1][k],v[j][i],v[j+1][k],v[j][k]])point(out,p,n,[1,1,1]);}
 return out;
}
const BATTER_ROOT=[-1.04,0,-.08];
function batterRig(state){
 const p=clamp(state.swing||0,0,1),f=state.flight?.frames?.[0],target=f?[f.x,f.y,f.z]:state.contact?[state.contact.x,state.contact.y,state.contact.z]:[0,1.27,.53],height=clamp(target[1],.84,1.67),bend=clamp((1.28-height)*.22,-.075,.105);
 // Contact is aligned with the actual simulated pitch at the bat's sweet spot.
 let outside=clamp((target[0]+.05)/.46,0,1),cdir=norm([Math.max(.49,target[0]+.74),.085+(height-1.27)*.34,.30]),contact=sub(target,scale(cdir,.655+outside*.039));
 let shift=clamp((target[0]+.13)*.48,-.045,.25),hitHip=[-1.00+shift,.79-bend,.10],hitLean=[.12+outside*.065,.48,.05],finishHip=[-.99,.82,.19];
 const keys=[
  {t:0,hip:[-1.07,.80,-.10],lean:[.065,.49,.015],yaw:1.16,hipYaw:1.25,headYaw:.43,grip:[-.70,1.41,-.31],dir:[-.31,.84,-.44],front:[-.98,.112,.27],back:[-1.17,.112,-.43],frontYaw:1.30,backYaw:1.16,heel:0},
  {t:.12,hip:[-1.11,.775,-.17],lean:[.05,.49,-.025],yaw:1.35,hipYaw:1.32,headYaw:.36,grip:[-.77,1.40,-.39],dir:[-.46,.69,-.56],front:[-.98,.112,.27],back:[-1.17,.112,-.43],frontYaw:1.30,backYaw:1.16,heel:0},
  {t:.25,hip:[-1.04+shift*.40,.77-bend*.45,.015],lean:[.09,.49,.01],yaw:1.02,hipYaw:.87,headYaw:.35,grip:mix([-.70,1.34,-.18],contact,.40),dir:[.63,.32,-.70],front:[-.98,.112,.39],back:[-1.17,.115,-.43],frontYaw:1.10,backYaw:1.06,heel:.025},
  {t:.38,hip:hitHip,lean:hitLean,yaw:.72+outside*.34,hipYaw:.80,headYaw:.30,grip:contact,dir:cdir,front:[-.98,.112,.43],back:[-1.16,.16,-.42],frontYaw:.76,backYaw:.52,heel:.075},
  {t:.70,hip:[-.99,.79-bend*.25,.16],lean:[.065,.49,.07],yaw:.15,hipYaw:.32,headYaw:.17,grip:[-.64,1.33,.52],dir:[.12,.41,.90],front:[-.98,.112,.43],back:[-1.16,.19,-.39],frontYaw:.58,backYaw:.08,heel:.12},
  {t:1,hip:finishHip,lean:[.005,.49,.055],yaw:-.44,hipYaw:.15,headYaw:.13,grip:[-.96,1.46,.32],dir:[-.77,.58,.26],front:[-.98,.112,.43],back:[-1.16,.16,-.38],frontYaw:.54,backYaw:-.12,heel:.075}
 ];
 const k=keyed(keys,p),dir=norm(k.dir);
 // Left hand is closest to the knob, right hand above it. Keep both grips inside the shoulder reach.
 const reach=.604;
 const frame=basis(k.hip,k.lean,k.yaw),offsets=[scale(dir,-.047),scale(dir,.047)],centres=offsets.map((off,i)=>sub(frame.at([(i===0?-1:1)*.230,.426,0]),off));
 for(let j=0;j<4;j++)for(const center of centres){let delta=sub(k.grip,center),d=len(delta);if(d>reach)k.grip=add(center,scale(delta,reach/d));}
 const hands=offsets.map(off=>add(k.grip,off));
 return {...k,kind:'batter',feet:[k.front,k.back],footYaws:[k.frontYaw,k.backYaw],heelLifts:[0,k.heel],hands,gripAxis:dir,headTilt:-.035+p*.02,bat:{base:add(k.grip,scale(dir,-.134)),tip:add(k.grip,scale(dir,.766)),grip:k.grip,dir},headTarget:target};
}
function pitcherRig(state){
 const throwing=state.phase==='pitch'||state.phase==='flight'||state.phase==='result',q=state.windup||0,age=throwing?Math.max(0,state.pitchAge||0):0,lead=[-.19,.32,18.35],back=[.22,.32,18.47];
 // Windup, raised knee, hand separation, stride, and matching release coordinates.
 const wind=[
 {t:0,hip:[.01,1.075,18.43],lean:[0,.49,-.025],yaw:3.0,hipYaw:3.0,headYaw:pi,front:lead,back,frontYaw:3.04,backYaw:2.84,heel:0,throwHand:[.12,1.43,18.10],glove:[-.07,1.42,18.08]},
 {t:.28,hip:[.13,1.10,18.47],lean:[-.028,.49,.025],yaw:2.67,hipYaw:2.68,headYaw:pi,front:[-.10,.71,18.22],back,frontYaw:3.14,backYaw:2.82,heel:0,throwHand:[.13,1.55,18.15],glove:[-.04,1.53,18.12]},
 {t:.52,hip:[.12,1.075,18.39],lean:[-.005,.49,-.01],yaw:2.53,hipYaw:2.62,headYaw:3.1,front:[-.17,.64,18.04],back,frontYaw:3.12,backYaw:2.77,heel:0,throwHand:[.55,1.31,18.59],glove:[-.39,1.54,17.98]},
 {t:.78,hip:[.06,1.035,18.20],lean:[.035,.48,.02],yaw:2.60,hipYaw:2.85,headYaw:pi,front:[-.23,.35,17.69],back,frontYaw:3.14,backYaw:2.65,heel:.03,throwHand:[.55,1.80,18.47],glove:[-.43,1.55,17.74]},
 {t:1,hip:[-.015,1.006,18.045],lean:[.045,.48,-.14],yaw:3.12,hipYaw:3.12,headYaw:pi,front:[-.23,.32,17.61],back:[.22,.365,18.45],frontYaw:3.14,backYaw:2.56,heel:.07,throwHand:[.41,1.85,17.9],glove:[-.26,1.28,17.88]}
 ];
 const follow=[
 {...wind.at(-1),t:0},
 {t:.23,hip:[-.08,.94,17.98],lean:[.015,.46,-.21],yaw:3.64,hipYaw:3.35,headYaw:3.14,front:[-.23,.32,17.61],back:[.25,.55,18.29],frontYaw:3.14,backYaw:2.93,heel:.14,throwHand:[-.09,1.03,17.43],glove:[-.34,1.22,17.94]},
 {t:.46,hip:[-.10,.96,17.94],lean:[-.035,.49,-.10],yaw:3.4,hipYaw:3.30,headYaw:3.14,front:[-.23,.32,17.61],back:[.25,.36,18.11],frontYaw:3.11,backYaw:3.04,heel:.055,throwHand:[-.22,1.06,17.76],glove:[-.38,1.22,17.92]},
 {t:.85,hip:[-.055,1.02,18.02],lean:[0,.49,-.015],yaw:3.13,hipYaw:3.14,headYaw:3.14,front:[-.23,.32,17.61],back:[.23,.30,18.08],frontYaw:3.12,backYaw:3.12,heel:0,throwHand:[.24,1.09,17.88],glove:[-.29,1.23,17.82]}
 ];
 const k=throwing?keyed(follow,Math.min(.85,age)):keyed(wind,q);
 return {...k,kind:'pitcher',feet:[k.back,k.front],footYaws:[k.backYaw,k.frontYaw],heelLifts:[k.heel,0],hands:[k.throwHand,k.glove],headTilt:0,ballHand:k.throwHand};
}
function previewRig(){
 return {kind:'preview',hip:[0,.865,0],lean:[0,.49,0],yaw:2.49,hipYaw:2.49,headYaw:2.49,feet:[localAt([0,0,0],2.49,[-.19,.112,.02]),localAt([0,0,0],2.49,[.19,.112,.02])],footYaws:[2.55,2.43],heelLifts:[0,0],hands:[localAt([0,0,0],2.49,[-.27,.79,.075]),localAt([0,0,0],2.49,[.27,.79,.075])]};
}

function webgl(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});if(!gl)return null;
 const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;},program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,VS));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const A={},U={};for(const n of ['aPos','aNormal','aColor']){A[n]=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(A[n]);}for(const n of ['uVP','uModel','uTint','uFlat','uEye','uFog','uAlpha'])U[n]=gl.getUniformLocation(program,n);
 const upload=a=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return {b,n:a.length/9}};
 let bmesh=[];box(bmesh,0,0,0,1,1,1,[1,1,1]);const ball=upload(sphere(14,24,[.99,.98,.94],true)),orb=upload(sphere()),tube=upload(cylinder()),taper=upload(cylinder(1,.72)),block=upload(bmesh),white=[1,1,1],black=rgb('#203239'),wood=rgb('#e0ae70'),pants=rgb('#f1eee3'),capTrim=rgb('#e5eae2'),shoe=rgb('#30434c');let ground=null,groundId='',bound=null,lost=false,quality=1,avg=16.7,slow=0,fast=0,settle=0,currentVP=null,currentW=1,currentH=1;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});
 function adjust(ms){if(!Number.isFinite(ms)||ms<=0||ms>100)return;avg=avg*.92+ms*.08;settle=Math.max(0,settle-ms);if(settle)return;if(avg>21){slow+=ms;fast=0;}else if(avg<17.8){fast+=ms;slow=0;}else slow=fast=0;if(slow>=700&&quality>.65){quality=Math.max(.65,Math.round(quality*.86*100)/100);slow=fast=0;settle=1000;}else if(fast>=3600&&quality<1){quality=Math.min(1,quality+.08);slow=fast=0;settle=1300;}}
 function bind(m){if(bound===m.b)return;bound=m.b;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [n,o]of [['aPos',0],['aNormal',12],['aColor',24]])gl.vertexAttribPointer(A[n],3,gl.FLOAT,false,36,o);}
 function draw(m,mat=I,tint=white,alpha=1,flat=0){bind(m);gl.uniformMatrix4fv(U.uModel,false,mat);gl.uniform3fv(U.uTint,tint);gl.uniform1f(U.uFlat,flat);gl.uniform1f(U.uAlpha,alpha);gl.drawArrays(gl.TRIANGLES,0,m.n);}
 const ell=(pos,s,c,yaw=0)=>draw(orb,model(pos,s,yaw),c),bar=(a,b,r,c,r2=r)=>draw(tube,segment(a,b,r,r2),c),cub=(p,s,c,yaw=0)=>draw(block,model(p,s,yaw),c);
 function load(st){if(groundId===st.id)return;if(ground)gl.deleteBuffer(ground.b);ground=upload(stadiumMesh(st));groundId=st.id;bound=null;}
 const detailMesh=sphere(8,12),unitRound=sphere(12,20),unitBox=bmesh;
 const upperLimb=upload(profileMesh([[-.54,.65,.65],[-.46,1,1],[-.15,.98,.98],[.18,.82,.82],[.45,.72,.72],[.52,.50,.50]],14));
 const lowerLimb=upload(profileMesh([[-.53,.70,.70],[-.40,.89,.89],[-.15,1,1],[.17,.84,.84],[.44,.57,.57],[.51,.36,.36]],14));
 const shortTube=upload(profileMesh([[-.52,.75,.75],[-.45,1,1],[.35,.91,.91],[.50,.82,.82]],14));
 const fine=upload(detailMesh);
 const batShape=upload(profileMesh([[-.50,.028,.028],[-.492,.034,.034],[-.477,.028,.028],[-.455,.020,.020],[-.27,.019,.019],[-.10,.022,.022],[.12,.035,.035],[.32,.043,.043],[.47,.043,.043],[.495,.036,.036],[.50,.006,.006]],20));
 function appendMesh(out,geo,mat,col){
   const s=[mat[0]**2+mat[1]**2+mat[2]**2,mat[4]**2+mat[5]**2+mat[6]**2,mat[8]**2+mat[9]**2+mat[10]**2];
   for(let j=0;j<geo.length;j+=9){let x=geo[j],y=geo[j+1],z=geo[j+2],nx=geo[j+3]/Math.max(1e-6,s[0]),ny=geo[j+4]/Math.max(1e-6,s[1]),nz=geo[j+5]/Math.max(1e-6,s[2]);let n=norm([mat[0]*nx+mat[4]*ny+mat[8]*nz,mat[1]*nx+mat[5]*ny+mat[9]*nz,mat[2]*nx+mat[6]*ny+mat[10]*nz]);point(out,[mat[0]*x+mat[4]*y+mat[8]*z+mat[12],mat[1]*x+mat[5]*y+mat[9]*z+mat[13],mat[2]*x+mat[6]*y+mat[10]*z+mat[14]],n,[geo[j+6]*col[0],geo[j+7]*col[1],geo[j+8]*col[2]]);}
 }
 const modelCache=new Map();
 function actorMeshes(cfg){
  let female=cfg.gender==='female',key=JSON.stringify(cfg);if(modelCache.has(key)){const m=modelCache.get(key);modelCache.delete(key);modelCache.set(key,m);return m;}
  const skin=rgb(SKINS[cfg.skin]),hair=rgb(HAIRS[cfg.hair]),jersey=rgb(JERSEYS[cfg.jersey]),trim=shade(jersey,.74),head=[],shirt=[],hip=[],frontTrim=rgbaMix(jersey,[1,1,1],.56);
  const piece=(m,g,pos,s,c,yaw=0)=>appendMesh(m,g,model(pos,s,yaw),c),round=(m,pos,s,c,yaw=0)=>piece(m,detailMesh,pos,s,c,yaw),strip=(m,pos,s,c)=>piece(m,unitBox,pos,s,c);
  const headShape=profileMesh([[0,.053,.063,.018],[.018,.090,.080,.018],[.060,.129,.115,.017],[.112,.152,.139,.004],[.172,.161,.151,-.005],[.231,.155,.145,-.009],[.291,.134,.131,-.012],[.339,.092,.093,-.013],[.357,.015,.015,-.012]],24);
  appendMesh(head,headShape,I,skin);
  // A neck, shaped cheekbones, cap brim, pupils, nose, brows and a subtle smile.
  for(const side of [-1,1]){
    round(head,[side*.151,.126,-.001],[.032,.053,.027],skin);round(head,[side*.163,.13,.013],[.013,.031,.011],shade(skin,.78));
    round(head,[side*.059,.188,.133],[.041,.027,.014],rgb('#f9f6ec'));round(head,[side*.057,.187,.145],[.015,.022,.008],black);
    round(head,[side*.059,.224,.13],[.038,.008,.009],shade(hair,.75),side*.13);
  }
  round(head,[0,.145,.153],[.030,.036,.033],skin);round(head,[0,.116,.171],[.024,.014,.015],shade(skin,.94));
  round(head,[0,.072,.119],[.039,.008,.011],shade(skin,.56));round(head,[0,.064,.114],[.032,.008,.010],shade(skin,1.08));
  if(cfg.style!=='bald'){
   round(head,[0,.200,-.065],[.158,.158,.111],hair);
   for(let s of [-1,1])round(head,[s*.139,.195,-.045],[.024,.056,.054],hair);
   if(cfg.style==='long'){round(head,[0,.04,-.143],[.118,.14,.079],hair);round(head,[0,-.09,-.17],[.074,.14,.063],hair);}
   if(cfg.style==='curly')for(let i=0;i<5;i++){let a=-1.25+i*.63;round(head,[Math.sin(a)*.125,.252,-.071-Math.cos(a)*.063],[.050,.064,.044],hair);}
  }
  const crown=profileMesh([[.263,.162,.156,-.004],[.276,.177,.163,-.007],[.317,.176,.16,-.011],[.353,.143,.139,-.015],[.378,.085,.082,-.017],[.385,.006,.006,-.017]],24);
  appendMesh(head,crown,I,jersey);
  round(head,[0,.268,.137],[.166,.019,.134],trim);round(head,[0,.269,.147],[.161,.013,.128],jersey);
  round(head,[0,.382,-.02],[.027,.012,.027],trim);
  strip(head,[0,.324,.153],[.058,.045,.009],frontTrim);strip(head,[0,.324,.160],[.017,.047,.006],jersey);
  // A jersey that's rounded and much broader across the shoulders than at the waist.
  const bw=female?.223:.248,waist=female?.146:.163;
  const torso=profileMesh([[-.047,waist*.88,.105],[-.025,waist,.128],[.025,waist*1.07,.132],[.115,waist,.122],[.23,waist*1.07,.132,.005],[.345,bw*.95,female?.156:.143,female?.019:.009],[.418,bw,.136,.005],[.475,bw*.89,.104],[.516,.123,.084],[.54,.076,.058]],24);
  appendMesh(shirt,torso,I,jersey);
  // Collar and subtle piping, with a fitted neckline and jersey buttons.
  const collar=profileMesh([[.512,.106,.082],[.527,.097,.072],[.548,.079,.061]],18);appendMesh(shirt,collar,I,frontTrim);
  strip(shirt,[0,.258,.142],[.015,.32,.009],shade(jersey,1.13));for(let i=0;i<3;i++)round(shirt,[0,.19+i*.102,.150],[.011,.011,.007],frontTrim);
  strip(shirt,[-.101,.368,.149],[.067,.017,.007],frontTrim);
  // Original number 12 on the back, built from geometric stitched marks.
  const digits={1:[[0,.043,.018,.086]],2:[[0,.080,.051,.016],[.019,.060,.015,.035],[0,.043,.051,.015],[-.019,.024,.015,.032],[0,.008,.051,.015]]};
  for(const [i,d] of [1,2].entries())for(const [xx,yy,w,h] of digits[d])strip(shirt,[(i-.5)*.076+xx,.27+yy,-.139],[w,h,.012],frontTrim);
  const pelvis=profileMesh([[-.145,.083,.078],[-.095,.167,.115],[-.025,female?.202:.185,.135],[.048,female?.205:.191,.131],[.077,.168,.118]],20);
  appendMesh(hip,pelvis,I,pants);
  const belt=profileMesh([[.045,.183,.126],[.05,.189,.132],[.073,.179,.126],[.079,.168,.118]],20);appendMesh(hip,belt,I,shoe);
  strip(hip,[0,.059,.132],[.047,.027,.012],rgb('#bfc7c3'));strip(hip,[0,.059,.141],[.027,.017,.007],black);
  const result={head:upload(head),shirt:upload(shirt),hip:upload(hip),skin,jersey,trim,bw,frontTrim};
  modelCache.set(key,result);
  if(modelCache.size>5){const old=modelCache.keys().next().value,o=modelCache.get(old);for(const k of ['head','shirt','hip'])gl.deleteBuffer(o[k].b);modelCache.delete(old);bound=null;}
  return result;
 }
 function rgbaMix(a,b,k){return mix(a,b,k)}
 const ballShadow=(pos,rx,rz)=>draw(orb,model(pos,[rx,.009,rz]),black,.26,1);
 const limb=(mesh,a,b,r1,r2,c)=>draw(mesh,segment(a,b,r1,r2),c);
 const little=(p,s,c,yaw=0)=>draw(fine,model(p,s,yaw),c);
 function handOnBat(hand,dir,skin,jersey){
  const a=sub(hand,scale(dir,.025)),b=add(hand,scale(dir,.025));
  draw(fine,segment(a,b,.043,.045),rgb('#f4f2e7'));
  const side=norm(cross(dir,[0,1,0])),thumb=add(hand,add(scale(side,.035),[0,.022,0]));little(thumb,[.022,.038,.023],rgb('#ece9df'));
  little(add(hand,scale(dir,-.042)),[.046,.024,.039],shade(jersey,.70));
 }
 function shoeAt(ankle,yaw,heel){
  const f=forwardAt(yaw),toe=add(ankle,scale(f,.075)),up=norm(add([0,1,0],scale(f,heel*3.8))),base=add(toe,[0,-.047-heel*.40,0]),b=basis(base,up,yaw);
  draw(fine,mul(b.matrix,model([0,.012,0],[.087,.052,.155])),shoe);
  draw(fine,mul(b.matrix,model([0,-.019,.003],[.089,.021,.158])),rgb('#e4e4d8'));
  draw(fine,mul(b.matrix,model([0,.045,-.044],[.064,.053,.076])),shade(shoe,1.12));
  draw(block,mul(b.matrix,model([0,.057,.035],[.079,.009,.034])),rgb('#d6e3df'));
 }
 function person(cfg,rig){
  cfg=appearance(cfg);const m=actorMeshes(cfg),female=cfg.gender==='female',skin=m.skin,jersey=m.jersey,body=basis(rig.hip,rig.lean,rig.yaw),lower=basis(rig.hip,[0,1,0],rig.hipYaw),isBatter=rig.kind==='batter';
  draw(m.hip,lower.matrix);draw(m.shirt,body.matrix);
  const neck=body.at([0,.54,-.005]),headBase=body.at([0,.585,.012]);limb(shortTube,neck,headBase,.066,.062,skin);draw(m.head,model(headBase,[1,1,1],rig.headYaw));
  // The stance and stride are solved from planted ankle targets, not hinged stick legs.
  for(let i=0;i<2;i++){
   const side=i===0?-1:1,hip=lower.at([side*(female?.123:.114),-.052,0]),ankle=rig.feet[i],pole=add(hip,add(scale(forwardAt(rig.hipYaw),.62),[0,-.38,0])),knee=limbJoint(hip,ankle,.385,.390,pole),r=female?.094:.102;
   limb(upperLimb,hip,knee,r,r*.95,pants);little(knee,[.073,.077,.077],pants);limb(lowerLimb,knee,ankle,.078,.082,pants);shoeAt(ankle,rig.footYaws[i],rig.heelLifts[i]);
  }
  // Arm bend is solved toward an outward elbow pole, so hands stay attached to the bat/glove.
  for(let i=0;i<2;i++){
   const side=i===0?-1:1,sh=body.at([side*(m.bw-.018),.426,0]),hand=rig.hands[i],pole=body.at([side*.57,.04,rig.kind==='pitcher'&&i===0?-.20:.17]),elbow=limbJoint(sh,hand,.306,.300,pole);
   const cuff=mix(sh,elbow,.47),upperStart=mix(sh,elbow,.055);
   little(sh,[.094,.091,.091],jersey);limb(shortTube,upperStart,cuff,.089,.085,jersey);
   limb(shortTube,mix(sh,elbow,.38),mix(sh,elbow,.50),.091,.087,m.frontTrim);
   limb(upperLimb,cuff,elbow,.061,.058,skin);little(elbow,[.052,.055,.053],skin);limb(lowerLimb,elbow,hand,.056,.056,skin);
   if(isBatter)handOnBat(hand,rig.gripAxis,skin,jersey);else little(hand,[.046,.062,.045],skin);
  }
  if(rig.kind==='pitcher'){
   let g=rig.glove,c=rgb('#9f734a'),forward=forwardAt(rig.headYaw),p=add(g,scale(forward,.034));
   little(p,[.124,.126,.071],c,rig.headYaw);little(add(p,scale(forward,.045)),[.088,.081,.032],shade(c,.62),rig.headYaw);
   little(add(p,[.08,.045,0]),[.048,.092,.065],shade(c,1.1),rig.headYaw);
  }
 }
 function batter(state){
  const r=batterRig(state);person(state.player||defaultPlayer,r);
  const b=r.bat;draw(batShape,segment(b.base,b.tip,1,1),wood);
  limb(shortTube,add(b.base,scale(b.dir,.035)),add(b.base,scale(b.dir,.19)),.021,.021,rgb('#3c5153'));
  little(b.base,[.026,.026,.026],shade(wood,.83));
  return r;
 }
 function pitcher(state){const r=pitcherRig(state);person({gender:'male',skin:2,hair:1,style:'short',jersey:2},r);return r;}
 function render(state,frameMs){
  if(lost||gl.isContextLost())return false;const st=P.stadium(state.stadium);if(!state.preview)load(st);let w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return true;adjust(frameMs);let dpr=Math.min(1.65,root.devicePixelRatio||1)*quality,ww=Math.max(1,Math.round(w*dpr)),hh=Math.max(1,Math.round(h*dpr));if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}
  const view=cameras(state,w,h),vp=cameraMatrix(view.eye,view.target,w,h,view.tan);currentVP=vp;currentW=w;currentH=h;
  const sky=rgb(state.preview?'#dceee7':st.sky);gl.viewport(0,0,ww,hh);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(program);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,view.eye);gl.uniform3fv(U.uFog,sky);
  if(state.preview){ell([0,-.03,0],[.85,.022,.72],rgb('#89ac9d'));person(state.player,previewRig());return true;}
  draw(ground);let pitcherPose=null;
  if(!state.flight||state.follow===false||state.ball.z<26){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);ballShadow([-1.03,.057,.01],.34,.44);ballShadow([.01,.279,18.35],.28,.31);gl.depthMask(true);gl.disable(gl.BLEND);
   batter(state);pitcherPose=pitcher(state);
  }
  if(state.ball){let b=state.ball;if(state.phase==='windup'&&pitcherPose){let c=pitcherPose.ballHand;b={x:c[0],y:c[1]+.033,z:c[2]-.036};}let radius=state.flight ? .12 : state.phase==='windup' ? .071 : .115,shy=Math.max(.06,b.y*.005);if(b.z<100&&Math.abs(b.x)<100){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);draw(orb,model([b.x,.059,b.z],[.14+shy,.009,.14+shy]),black,.27,1);gl.depthMask(true);gl.disable(gl.BLEND);}
   if(state.flight&&state.flightAge>.13){for(let k=4;k>=1;k--){let t=state.flightAge-k*.043;if(t<0)continue;let p=P.positionAt(state.flight,t);ell([p.x,p.y,p.z],[.045,.045,.045],rgb('#f7d981'));}}
   draw(ball,model([b.x,b.y,b.z],[radius,radius,radius],(state.pitchAge||state.flightAge||0)*14),white,1,.27);
  }
  return true;
 }
 return {render,load,project:p=>currentVP?project(currentVP,p,currentW,currentH):null};
}
function fallback(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)return null;let vp,w,h;
 function render(state){
  w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return true;let dpr=Math.min(1.6,root.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);let st=P.stadium(state.stadium),c=cameras(state,w,h);vp=cameraMatrix(c.eye,c.target,w,h,c.tan);ctx.fillStyle=st.sky;ctx.fillRect(0,0,w,h);
  const pt=p=>project(vp,p,w,h),poly=(pts,col)=>{let a=pts.map(pt);if(a.some(p=>p.d<=.09))return;ctx.fillStyle=col;ctx.beginPath();a.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();};
  for(let i=14;i>=1;i--)for(let j=0;j<28;j++){let a=-pi/4+pi/2*j/28,b=-pi/4+pi/2*(j+1)/28,p=fieldPoint(st,a),q=fieldPoint(st,b);poly([[p[0]*(i-1)/14,0,p[2]*(i-1)/14],[q[0]*(i-1)/14,0,q[2]*(i-1)/14],[q[0]*i/14,0,q[2]*i/14],[p[0]*i/14,0,p[2]*i/14]],i%2?st.grass:st.stripe);}
  poly([[0,.02,-1],[23,.02,20],[0,.02,42],[-23,.02,20]],st.dirt);poly([[0,.03,5],[14,.03,19],[0,.03,33],[-14,.03,19]],st.grass);
  for(let j=0;j<40;j++){let a=-pi/4+pi/2*j/40,b=-pi/4+pi/2*(j+1)/40,p=fieldPoint(st,a),q=fieldPoint(st,b);poly([p,q,[q[0],st.wall,q[2]],[p[0],st.wall,p[2]]],st.fence);}
  const screenScale=p=>{let a=pt(p),b=pt(add(p,[.1,0,0]));return Math.max(1,Math.abs(b.x-a.x)*10)};
  const stroke=(a,b,width,col)=>{let p=pt(a),q=pt(b);if(p.d<=.09||q.d<=.09)return;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,screenScale(mix(a,b,.5))*width);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();};
  const oval=(p,rx,ry,col)=>{let q=pt(p);if(q.d<=.09)return;let s=screenScale(p);ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(q.x,q.y,Math.max(1,rx*s),Math.max(1,ry*s),0,0,pi*2);ctx.fill();};
  function actor(cfg,r){
    cfg=appearance(cfg);let skin=SKINS[cfg.skin],jersey=JERSEYS[cfg.jersey],body=basis(r.hip,r.lean,r.yaw),lower=basis(r.hip,[0,1,0],r.hipYaw);
    for(let i=0;i<2;i++){let side=i===0?-1:1,hip=lower.at([side*.114,-.052,0]),ankle=r.feet[i],knee=limbJoint(hip,ankle,.385,.390,add(hip,add(scale(forwardAt(r.hipYaw),.62),[0,-.38,0])));stroke(hip,knee,.20,'#f1eee3');stroke(knee,ankle,.14,'#f1eee3');let f=forwardAt(r.footYaws[i]);stroke(add(ankle,[0,-.05,0]),add(add(ankle,[0,-.05,0]),scale(f,.17)),.135,'#30434c');}
    stroke(lower.at([-.11,0,0]),lower.at([.11,0,0]),.22,'#f1eee3');
    stroke(body.at([0,.06,0]),body.at([0,.41,0]),.34,jersey);stroke(body.at([-.16,.39,0]),body.at([.16,.39,0]),.18,jersey);
    if(r.bat){stroke(r.bat.base,add(r.bat.base,scale(r.bat.dir,.3)),.048,'#ad794a');stroke(add(r.bat.base,scale(r.bat.dir,.30)),r.bat.tip,.083,'#e0ae70');}
    for(let i=0;i<2;i++){let side=i===0?-1:1,sh=body.at([side*.23,.426,0]),hand=r.hands[i],elbow=limbJoint(sh,hand,.306,.30,body.at([side*.57,.04,.17]));stroke(sh,elbow,.105,skin);stroke(sh,mix(sh,elbow,.45),.171,jersey);stroke(elbow,hand,.10,skin);oval(hand,.048,.055,r.bat?'#f4f2e7':skin);}
    if(r.kind==='pitcher')oval(r.glove,.11,.13,'#9f734a');
    stroke(body.at([0,.49,0]),body.at([0,.63,0]),.12,skin);let head=body.at([0,.753,.01]);oval(head,.16,.176,skin);
    if(cfg.style!=='bald')oval(add(head,scale(forwardAt(r.headYaw),-.084)),.148,.126,HAIRS[cfg.hair]);
    oval(add(head,[0,.129,0]),.176,.084,jersey);stroke(add(head,[0,.117,0]),add(add(head,[0,.117,0]),scale(forwardAt(r.headYaw),.22)),.035,jersey);
  }
  let pr=null;
  if(!state.preview){if(!state.flight||state.follow===false||state.ball.z<26){pr=pitcherRig(state);actor({gender:'male',skin:2,hair:1,style:'short',jersey:2},pr);actor(state.player,batterRig(state));}}
  else{ctx.fillStyle='#dceee7';ctx.fillRect(0,0,w,h);actor(state.player,previewRig());}
  if(state.ball){let world=state.ball;if(state.phase==='windup'&&pr){const c=pr.ballHand;world={x:c[0],y:c[1]+.033,z:c[2]-.036};}let b=pt([world.x,world.y,world.z]),r=Math.max(2,Math.abs(pt([world.x+.10,world.y,world.z]).x-b.x));if(b.d>.1){ctx.fillStyle='#fff8df';ctx.beginPath();ctx.arc(b.x,b.y,Math.min(r,28),0,pi*2);ctx.fill();}}
  return true;
 }
 return {render,load(){},project:p=>vp?project(vp,p,w,h):null};
}
root.DerbyRenderer={webgl,fallback,appearance,defaultPlayer,SKINS,HAIRS,JERSEYS,cameras,cameraMatrix,project,stadiumMesh,batterRig,pitcherRig,previewRig,limbJoint,shaders:{VS,FS}};
})(window);
