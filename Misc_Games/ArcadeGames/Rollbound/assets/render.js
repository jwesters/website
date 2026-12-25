/* Rollbound: original low-poly WebGL scenery. No network dependencies or model files. */
(function(root){'use strict';
const T=root.RollboundTrack,pi=Math.PI,clamp=T.clamp,mix=T.mix;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const rgb=s=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255],shade=(a,t)=>a.map(v=>clamp(v*t,0,1)),I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){let o=new Float32Array(16);for(let i=0;i<16;i+=4){let x=b[i],y=b[i+1],z=b[i+2],w=b[i+3];for(let j=0;j<4;j++)o[i+j]=a[j]*x+a[4+j]*y+a[8+j]*z+a[12+j]*w;}return o;}
function translate(x,y,z){let a=I();a[12]=x;a[13]=y;a[14]=z;return a;}
function scale(x,y,z){let a=I();a[0]=x;a[5]=y;a[10]=z;return a;}
function rotate(axis,ang){let [x,y,z]=norm(axis),c=Math.cos(ang),s=Math.sin(ang),t=1-c;return new Float32Array([c+x*x*t,y*x*t+z*s,z*x*t-y*s,0,x*y*t-z*s,c+y*y*t,z*y*t+x*s,0,x*z*t+y*s,y*z*t-x*s,c+z*z*t,0,0,0,0,1]);}
function vpMatrix(eye,target,aspect,tan){let f=norm(sub(target,eye)),r=norm(cross([0,1,0],f)),u=cross(f,r),v=new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-dot(r,eye),-dot(u,eye),-dot(f,eye),1]),n=.12,far=330,p=new Float32Array([1/(tan*aspect),0,0,0,0,1/tan,0,0,0,0,(far+n)/(far-n),1,0,0,-2*far*n/(far-n),0]);return mul(p,v);}
function camera(track,b,w,h){let back=T.sample(track,b.s-9.8),ahead=T.sample(track,b.s+15),aspect=w/h,portrait=clamp((1-aspect)*1.4,0,1);
 let eye=[back.x+b.u*.70,back.y+5.7+.6*portrait,Math.max(-7.8,b.s-9.8)],target=[ahead.x+b.u*.18,ahead.y+1.24,b.s+15];
 if(b.phase==='fall'||b.phase==='gapfall'){eye[1]=Math.max(eye[1]-3,b.y+4.2);target[1]=Math.min(target[1],b.y+1);}
 let tan=Math.max(.52,.46/aspect);return {eye,target,vp:vpMatrix(eye,target,aspect,tan)};
}
function project(vp,p,w,h){const [x,y,z]=p,a=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],b=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],d=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return {x:(a/d*.5+.5)*w,y:(.5-b/d*.5)*h,d};}
const PALETTES={
 mountains:{sky:'#b5dce8',fog:'#b5dce8',land:'#91ab9d',hill:'#859e9c',rock:'#718b96',peak:'#e6f2ef',tree:'#397a70',road:'#526875',edge:'#fbe5b5',rail:'#3c9f9d',trim:'#e5aa51',water:'#6bacc6'},
 forest:{sky:'#badfd3',fog:'#badfd3',land:'#83a97c',hill:'#668f72',rock:'#677f73',peak:'#c5dbaf',tree:'#2d745c',road:'#586b61',edge:'#f2e3ad',rail:'#59b79d',trim:'#f7af52',water:'#6ab7a4'},
 desert:{sky:'#f7dcaf',fog:'#f7dcaf',land:'#d8a76b',hill:'#ce9160',rock:'#a96843',peak:'#edc18d',tree:'#67957b',road:'#8d7161',edge:'#fff0c9',rail:'#bf714b',trim:'#e7ae53',water:'#87b0bb'},
 snow:{sky:'#b8ddec',fog:'#c4e1ee',land:'#e0f1f4',hill:'#bccfdc',rock:'#8ea8bf',peak:'#f4fbff',tree:'#628e9a',road:'#527891',edge:'#f2faff',rail:'#71b7ce',trim:'#efad52',water:'#8cb5cf'},
 sky:{sky:'#b6d7f4',fog:'#b6d7f4',land:'#7eaeaa',hill:'#89b9bd',rock:'#66829e',peak:'#e4f6ee',tree:'#478b82',road:'#667d9d',edge:'#f7edcb',rail:'#5ca4c5',trim:'#e9a95e',water:'#b6d7f4'}
};
const color=(pal,k)=>rgb(pal[k]);
function vtx(out,p,n,c){out.push(...p,...n,...c);}
function tri(out,a,b,c,col,normal){let n=normal||norm(cross(sub(b,a),sub(c,a)));vtx(out,a,n,col);vtx(out,b,n,col);vtx(out,c,n,col);}
function quad(out,a,b,c,d,col,n){tri(out,a,b,c,col,n);tri(out,a,c,d,col,n);}
function box(out,x,y,z,w,h,d,c){let a=x-w/2,b=x+w/2,g=y-h/2,k=y+h/2,e=z-d/2,f=z+d/2;
 quad(out,[a,k,e],[b,k,e],[b,k,f],[a,k,f],shade(c,1.05),[0,1,0]);quad(out,[a,g,e],[a,k,e],[a,k,f],[a,g,f],shade(c,.9),[-1,0,0]);quad(out,[b,g,e],[b,g,f],[b,k,f],[b,k,e],shade(c,.96),[1,0,0]);quad(out,[a,g,e],[b,g,e],[b,k,e],[a,k,e],c,[0,0,-1]);quad(out,[a,g,f],[a,k,f],[b,k,f],[b,g,f],c,[0,0,1]);quad(out,[a,g,e],[a,g,f],[b,g,f],[b,g,e],shade(c,.7),[0,-1,0]);}
function cone(out,x,y,z,r0,r1,h,c,n=8,phase=0){for(let i=0;i<n;i++){let a=i*2*pi/n+phase,b=(i+1)*2*pi/n+phase,p=[x+Math.cos(a)*r0,y,z+Math.sin(a)*r0],q=[x+Math.cos(b)*r0,y,z+Math.sin(b)*r0],u=[x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1],v=[x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1];quad(out,p,q,u,v,shade(c,.90+.15*(i%3)/2));if(r1>.001)tri(out,[x,y+h,z],v,u,shade(c,1.05),[0,1,0]);}}
function sphere(rows=20,cols=32){let a=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)for(let [k,l]of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){let p=pi*k/rows,q=2*pi*l/cols,n=[Math.sin(p)*Math.cos(q),Math.cos(p),Math.sin(p)*Math.sin(q)];vtx(a,n,n,[1,1,1]);}return a;}
function boostToken(){
 const mesh=[],outer=.69,inner=.51,n=12,teal=rgb('#0c757c'),mint=rgb('#41e8bd'),gold=rgb('#ffffac');
 for(let i=0;i<n;i++){
  let a=i*2*pi/n,b=(i+1)*2*pi/n,point=(r,t,z)=>[r*Math.cos(t),r*Math.sin(t),z];
  for(let sign of [-1,1]){
   let z=.13*sign,normal=[0,0,sign];
   quad(mesh,point(outer,a,z),point(outer,b,z),point(inner,b,z),point(inner,a,z),gold,normal);
   tri(mesh,[0,0,z],point(inner,a,z),point(inner,b,z),teal,normal);
  }
  quad(mesh,point(outer,a,-.13),point(outer,b,-.13),point(outer,b,.13),point(outer,a,.13),mint);
 }
 for(let sign of [-1,1])for(let y of [-.26,.06]){let z=.143*sign;
  let p=x=>[x[0],x[1]+y,z];quad(mesh,p([-.29,-.09]),p([0,.16]),p([0,.32]),p([-.29,.07]),gold,[0,0,sign]);quad(mesh,p([0,.16]),p([.29,-.09]),p([.29,.07]),p([0,.32]),gold,[0,0,sign]);
 }return mesh;
}
function disk(){let a=[];for(let i=0;i<32;i++)tri(a,[0,0,0],[Math.cos(i*pi/16),0,Math.sin(i*pi/16)],[Math.cos((i+1)*pi/16),0,Math.sin((i+1)*pi/16)],[0,0,0],[0,1,0]);return a;}
function roadPoint(p,u,offset=0){return [p.x+u,T.surface(p,u)+offset,p.s];}
function strip(out,p,q,l0,r0,l1,r1,c,y=0,n=[0,1,0]){quad(out,roadPoint(p,l0,y),roadPoint(p,r0,y),roadPoint(q,r1,y),roadPoint(q,l1,y),c,n);}
function groundY(track,s,offset){let p=T.sample(track,s),far=clamp((Math.abs(offset)-9)/40,0,1),a=track.spec.seed*.00001;let hill=(Math.sin(s*.041+offset*.07+a)*5+Math.cos(offset*.11-s*.028)*3);return p.y-12-2*Math.sin(s*.037)+far*hill+far*far*(track.spec.theme==='mountains'?19:track.spec.theme==='snow'?14:6);}
function tree(out,x,y,z,h,pal,seed){let green=color(pal,'tree');cone(out,x,y,z,h*.073,h*.052,h*.8,rgb('#6e6658'),6);for(let j=0;j<3;j++)cone(out,x,y+h*(.18+j*.21),z,h*(.29-j*.055),0,h*.58,shade(green,.89+j*.1),7,seed);if(pal===PALETTES.snow)cone(out,x,y+h*.72,z,h*.15,0,h*.28,color(pal,'peak'),7,seed);}
function buildWorld(track){
 let pal=PALETTES[track.spec.theme],chunks=[],rand=T.rng(track.spec.seed^0xf7ab924d),N=track.samples.length-1,road=color(pal,'road'),rail=color(pal,'rail'),edge=color(pal,'edge'),trim=color(pal,'trim'),rock=color(pal,'rock');
 for(let start=0;start<N;start+=48){
  let end=Math.min(N,start+48),mesh=[],scenery=[];
  for(let s=start;s<end;s++){
   let p=track.samples[s],q=track.samples[s+1],a=p.w/2,b=q.w/2,ro=p.type==='bridge'?rgb('#947a64'):shade(road,1+(s%4===0?.017:0));
   if(!p.gap&&p.platform<0){
    let ps=p.split,qs=q.split;
    if(ps>.01||qs>.01){strip(mesh,p,q,-a,-ps,-b,-qs,ro);strip(mesh,p,q,ps,a,qs,b,ro);strip(mesh,p,q,-ps-.10,-ps,-qs-.10,-qs,trim,.015);strip(mesh,p,q,ps,ps+.10,qs,qs+.10,trim,.015);}
    else{strip(mesh,p,q,-a,a,-b,b,ro);if(s%10<4&&p.type!=='start'&&p.type!=='finish')strip(mesh,p,q,-.095,.095,-.095,.095,shade(edge,.86),.016);}
    // Road thickness + painted shoulders.
    for(let sign of [-1,1]){
     const ua=a*sign,ub=b*sign,near=roadPoint(p,ua),far=roadPoint(q,ub);
     quad(mesh,near,far,[far[0],far[1]-.48,far[2]],[near[0],near[1]-.48,near[2]],shade(road,.65),[sign,0,0]);
     strip(mesh,p,q,ua-sign*.19,ua,ub-sign*.19,ub,(s%6<3?edge:trim),.018);
     let have=sign<0?p.railL:p.railR;
     if(have){
      let off=sign*.01;let v=roadPoint(p,ua+off,.54),w=roadPoint(q,ub+off,.54);
      quad(mesh,[v[0],v[1]-.12,v[2]],[w[0],w[1]-.12,w[2]],[w[0],w[1]+.13,w[2]],[v[0],v[1]+.13,v[2]],rail,[sign,0,0]);
      quad(mesh,[v[0]-.09,v[1]+.13,v[2]],[v[0]+.09,v[1]+.13,v[2]],[w[0]+.09,w[1]+.13,w[2]],[w[0]-.09,w[1]+.13,w[2]],shade(rail,1.25),[0,1,0]);
      if(s%3===0)box(mesh,v[0],v[1]-.26,v[2],.17,.62,.18,shade(rail,.83));
     }
    }
    if(p.type==='bridge'&&s%9===0)for(let k of [-.32,.32]){let x=p.x+p.w*k,h=track.spec.theme==='sky'?9:Math.max(3,p.y-groundY(track,s,p.w*k));box(scenery,x,p.y-h*.5-.45,s,.55,h,.70,shade(rock,.8));}
    if(p.type==='tunnel'){
     // Cutaway arches: road remains visible as the camera enters the tunnel.
     if(s%5===0){
      for(let j=0;j<12;j++){let an=j*pi/12,bn=(j+1)*pi/12,r=a+.85,inner=r-.35,z=s+.5;let c1=[p.x+Math.cos(an)*r,p.y+.22+Math.sin(an)*r*1.47,z],c2=[p.x+Math.cos(bn)*r,p.y+.22+Math.sin(bn)*r*1.47,z],d1=[p.x+Math.cos(an)*inner,p.y+.22+Math.sin(an)*inner*1.47,z],d2=[p.x+Math.cos(bn)*inner,p.y+.22+Math.sin(bn)*inner*1.47,z];quad(mesh,c1,c2,d2,d1,shade(rock,1.05),[0,0,-1]);let c3=c1.map((x,i)=>i===2?x+.55:x),c4=c2.map((x,i)=>i===2?x+.55:x);quad(mesh,c1,c2,c4,c3,shade(rock,.92));}
      for(let sign of [-1,1])box(mesh,p.x+sign*(a+.63),p.y+1,s+.5,.55,2.2,.45,rock);
      box(mesh,p.x,p.y+(a+.4)*1.44,s+.65,1.1,.13,.25,edge);
     }
    }
    // Visible paint before risky launches and forks.
    for(let gap of track.gaps){if(s>=gap.start-7&&s<gap.start&&s%2===0){strip(mesh,p,q,-a+.3,a-.3,-b+.3,b-.3,trim,.02);strip(mesh,p,q,-.27,.27,-.27,.27,edge,.035);}}
    for(let gap of track.gaps)if(s===gap.end){strip(mesh,p,q,-a,a,-b,b,rgb('#f6ce6e'),.025);}
    if(p.type==='ramp'&&q.y>p.y&&s%3===0){strip(mesh,p,q,-a*.75,a*.75,-b*.75,b*.75,rgb('#e8b45f'),.019);}
    if(p.type==='finish'&&s>=track.length-2&&s<track.length){for(let k=0;k<10;k++){let l=mix(-a,a,k/10),r=mix(-a,a,(k+1)/10),ll=mix(-b,b,k/10),rr=mix(-b,b,(k+1)/10);strip(mesh,p,q,l,r,ll,rr,rgb((k+s)%2?'#eef6f5':'#263f4f'),.025);}}
   }
   if(s%10===0&&track.spec.theme!=='sky'&&s>0){
    let z0=s-10,z1=s,off=[-100,-65,-40,-24,-14,-7,0,7,14,24,40,65,100],p0=T.sample(track,z0),p1=T.sample(track,z1);
    for(let j=0;j<off.length-1;j++){let a=off[j],b=off[j+1],v=[p0.x+a,groundY(track,z0,a),z0],w=[p0.x+b,groundY(track,z0,b),z0],u=[p1.x+b,groundY(track,z1,b),z1],r=[p1.x+a,groundY(track,z1,a),z1],c=shade(color(pal,'land'),.88+rand()*.18);quad(scenery,v,w,u,r,c,[0,1,0]);}
   }
   if(s%7===0){
    let h=2.9+rand()*5.1;for(let sign of [-1,1]){
     let off=sign*(p.w/2+8+rand()*20),x=p.x+off,gy=groundY(track,s,off),typ=track.spec.theme,phase=rand()*pi;
     if(typ==='sky'){
      if(s%14===0){let y=p.y-7-rand()*9,r=4+rand()*5;cone(scenery,x,y-5,s,r*.12,r,5,rock,7,phase);cone(scenery,x,y,s,r,r*.94,1,color(pal,'land'),8,phase);if(rand()<.65)tree(scenery,x,y+1,s,h*.65,pal,phase);}
     }else if(typ==='desert'){
      if(rand()<.50){let r=2.0+rand()*3.8;cone(scenery,x,gy,s,r,r*.72,h*.85,shade(rock,.95+rand()*.12),7,phase);}
      else{cone(scenery,x,gy,s,.23,.19,h*.47,color(pal,'tree'),7,phase);box(scenery,x+sign*.42,gy+h*.26,s,.65,.22,.24,color(pal,'tree'));}
     }else{
      if(typ==='forest'||rand()<.68)tree(scenery,x,gy,s,h,pal,phase);
      else cone(scenery,x,gy,s,h*.48,h*.08,h*.66,rock,6,phase);
     }
     if(s%21===0&&typ!=='sky'){let o=sign*(40+rand()*40),z=s+rand()*9,y=groundY(track,z,o),r=13+rand()*19,h=12+rand()*28;cone(scenery,p.x+o,y,z,r,typ==='desert'?r*.64:0,h,color(pal,'hill'),6,phase);if(typ==='snow'||typ==='mountains')cone(scenery,p.x+o,y+h*.67,z,r*.34,0,h*.34,color(pal,'peak'),6,phase);}
    }
   }
  }
  // The start/finish arches belong to their single containing chunk.
  for(let at of [4,track.length])if(at>=start&&at<end){let p=T.sample(track,at),w=p.w/2+.35,c=at===4?rail:rgb('#36ad9b');for(let sign of [-1,1]){box(mesh,p.x+sign*w,p.y+1.94,at,.5,4.3,.52,c);box(mesh,p.x+sign*w,p.y+.34,at,.75,.68,.78,trim);}box(mesh,p.x,p.y+4.05,at,w*2+.47,.66,.5,c);for(let k=0;k<12;k++)box(mesh,p.x-w+(k+.5)*w*2/12,p.y+4.02,at-.27,w*2/12,.25,.035,rgb(k%2?'#eef6f5':'#253d4f'));}
  chunks.push({start,end,mesh,scenery});
 }
 const platforms=track.platforms.map(o=>{
  let mesh=[],a=o.width/2;
  for(let i=o.start;i<o.end;i++){let p=track.samples[i],q=track.samples[i+1];strip(mesh,p,q,-a,a,-a,a,rgb('#7b9b99'));
   for(let sign of [-1,1]){let u=sign*a,near=roadPoint(p,u),far=roadPoint(q,u);quad(mesh,near,far,[far[0],far[1]-.58,far[2]],[near[0],near[1]-.58,near[2]],rgb('#39635e'),[sign,0,0]);strip(mesh,p,q,u-sign*.24,u,u-sign*.24,u,i%2?trim:edge,.018);}
   if(i%2===0)strip(mesh,p,q,-a+.25,a-.25,-a+.25,a-.25,shade(rgb('#7b9b99'),1.12),.006);
  }return {o,mesh};
 });
 return {pal,chunks,platforms};
}
// The old lighting formula is constant for every flat-shaded scenery triangle.
const sun=norm([-.45,.92,-.36]),fillLight=norm([.7,.5,.4]),identity=I(),white=[1,1,1];
function packScene(chunks){
 let count=0;for(const c of chunks)count+=c.scenery.length+c.mesh.length;
 const data=new Float32Array(count),ranges=[];let at=0;
 for(const c of chunks)for(const source of [c.scenery,c.mesh]){
  if(!source.length)continue;
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],first=at/9;
  for(let i=0;i<source.length;i+=9){
   let x=source[i],y=source[i+1],z=source[i+2],nx=source[i+3],ny=source[i+4],nz=source[i+5];
   for(let k=0;k<3;k++){const v=source[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}
   const nlen=Math.hypot(nx,ny,nz)||1;nx/=nlen;ny/=nlen;nz/=nlen;
   const light=.77+.31*Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2])+.10*Math.max(0,nx*fillLight[0]+ny*fillLight[1]+nz*fillLight[2]);
   data[at]=x;data[at+1]=y;data[at+2]=z;data[at+3]=nx;data[at+4]=ny;data[at+5]=nz;data[at+6]=source[i+6]*light;data[at+7]=source[i+7]*light;data[at+8]=source[i+8]*light;at+=9;
  }
  ranges.push({first,n:source.length/9,start:c.start,end:c.end,center:lo.map((v,i)=>(v+hi[i])*.5),extent:lo.map((v,i)=>(hi[i]-v)*.5)});
 }
 return {data,ranges};
}
// Plane/box intersection is conservative: scenery on the edge of the view stays rendered.
function frustum(m,out){
 let k=0;for(let axis=0;axis<3;axis++)for(let sign of [1,-1]){let j=k*4;out[j]=m[3]+sign*m[axis];out[j+1]=m[7]+sign*m[axis+4];out[j+2]=m[11]+sign*m[axis+8];out[j+3]=m[15]+sign*m[axis+12];k++;}return out;
}
function visible(planes,x,y,z,ex,ey,ez){
 for(let j=0;j<24;j+=4){const a=planes[j],b=planes[j+1],c=planes[j+2];if(a*x+b*y+c*z+planes[j+3]+Math.abs(a)*ex+Math.abs(b)*ey+Math.abs(c)*ez<-.025)return false;}return true;
}
// Native resolution until slow frames persist; resolution alone is reduced, not geometry or gameplay.
function adaptiveResolution(){
 let ratio=1,avg=16.7,slow=0,fast=0,settle=0;
 return {scale(ms){
  if(!Number.isFinite(ms)||ms<=0||ms>100){slow=fast=0;return ratio;}
  avg=avg*.92+ms*.08;settle=Math.max(0,settle-ms);
  if(settle>0)return ratio;
  if(avg>20.5){slow+=ms;fast=0;}else if(avg<17.8){fast+=ms;slow=0;}else{slow=fast=0;}
  if(slow>=650&&ratio>.65){ratio=Math.max(.65,Math.round(ratio*.86*100)/100);slow=fast=0;settle=850;}
  if(fast>=3600&&ratio<1){ratio=Math.min(1,Math.round((ratio+.08)*100)/100);slow=fast=0;settle=1300;}
  return ratio;
 }};
}
const VS=`
attribute vec3 aPos,aNormal,aColor;uniform mat4 uVP,uModel;uniform mediump float uType;varying vec3 vWorld,vNorm,vLocal,vColor;void main(){if(uType<-.5){vWorld=aPos;vNorm=vec3(0.,1.,0.);vLocal=vec3(0.);vColor=aColor;gl_Position=uVP*vec4(aPos,1.);return;}vec4 p=uModel*vec4(aPos,1.);mat3 m=mat3(uModel);vec3 si=vec3(1./max(dot(m[0],m[0]),.0001),1./max(dot(m[1],m[1]),.0001),1./max(dot(m[2],m[2]),.0001));vWorld=p.xyz;vNorm=normalize(m*(aNormal*si));vLocal=aPos;vColor=aColor;gl_Position=uVP*p;}
`;
const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vWorld,vNorm,vLocal,vColor;uniform vec3 uEye,uFog,uColor;uniform mediump float uType;uniform float uPattern,uAlpha;
void main(){float d=length(vWorld-uEye);float fog=smoothstep(78.,220.,d);if(uType<-.5){gl_FragColor=vec4(mix(clamp(vColor,0.,1.),uFog,fog),1.);return;}vec3 n=normalize(vNorm);vec3 base=vColor*uColor;
 if(uType>1.5){gl_FragColor=vec4(.06,.10,.13,uAlpha);return;}
 if(uType>.5){vec3 q=normalize(vLocal);float stripe=0.;if(uPattern>.5&&uPattern<1.5)stripe=smoothstep(.11,.14,abs(q.y));if(uPattern>1.5&&uPattern<2.5)stripe=smoothstep(.1,.45,sin(q.x*12.+q.z*9.+sin(q.y*9.)*2.));if(uPattern>2.5)stripe=step(.5,fract((atan(q.z,q.x)+3.14159)*1.27))*step(.45,fract((q.y+1.)*4.));base=mix(base,base*.28+vec3(.78,.92,.91)*.72,stripe*.72);}
 vec3 L=normalize(vec3(-.45,.92,-.36)),L2=normalize(vec3(.7,.5,.4)),eye=normalize(uEye-vWorld);float diffuse=max(dot(n,L),0.),fill=max(dot(n,L2),0.);
 vec3 c=base*(.77+diffuse*.31+fill*.10);if(uType>.5){float sp=pow(max(dot(n,normalize(L+eye)),0.),42.);c+=sp*vec3(.90,.98,1.)*.75;}
 gl_FragColor=vec4(mix(clamp(c,0.,1.),uFog,fog),uAlpha);}
`;
function webgl(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});if(!gl)return null;
 const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 let program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,VS));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const A={},U={};for(let n of ['aPos','aNormal','aColor']){A[n]=gl.getAttribLocation(program,n);if(A[n]>=0)gl.enableVertexAttribArray(A[n]);}for(let n of ['uVP','uModel','uEye','uFog','uColor','uType','uPattern','uAlpha'])U[n]=gl.getUniformLocation(program,n);
 const upload=a=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a instanceof Float32Array?a:new Float32Array(a),gl.STATIC_DRAW);return {b,n:a.length/9};};
 let ball=upload(sphere()),shadow=upload(disk()),ob=[];box(ob,0,.62,0,1,1.24,.62,rgb('#e18d42'));for(let k=0;k<4;k++)box(ob,-.37+k*.25,.65,-.33,.12,.77,.035,rgb('#f6edce'));let barrier=upload(ob),token=upload(boostToken()),world=null,lost=false,bound=null,lastType=null,lastTint=null,lastPattern=null,lastAlpha=null,lastModel=null;
 const planes=new Float64Array(24),adaptive=adaptiveResolution(),patterns=['solid','stripe','swirl','checker'];let paintName='',paintColor=white,viewportW=0,viewportH=0;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});canvas.addEventListener('webglcontextrestored',()=>{lost=true;});
 const bind=m=>{if(bound===m.b)return;bound=m.b;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);if(A.aPos>=0)gl.vertexAttribPointer(A.aPos,3,gl.FLOAT,false,36,0);if(A.aNormal>=0)gl.vertexAttribPointer(A.aNormal,3,gl.FLOAT,false,36,12);if(A.aColor>=0)gl.vertexAttribPointer(A.aColor,3,gl.FLOAT,false,36,24);};
 const material=(model,kind,tint,pattern,alpha)=>{
  if(lastModel!==model){gl.uniformMatrix4fv(U.uModel,false,model);lastModel=model;}
  if(lastTint!==tint){gl.uniform3fv(U.uColor,tint);lastTint=tint;}
  if(lastType!==kind){gl.uniform1f(U.uType,kind);lastType=kind;}
  if(lastPattern!==pattern){gl.uniform1f(U.uPattern,pattern);lastPattern=pattern;}
  if(lastAlpha!==alpha){gl.uniform1f(U.uAlpha,alpha);lastAlpha=alpha;}
 };
 const draw=(m,model=identity,kind=0,tint=white,pattern=0,alpha=1)=>{if(!m.n)return;bind(m);material(model,kind,tint,pattern,alpha);gl.drawArrays(gl.TRIANGLES,0,m.n);};
 function load(track){
  if(world?.code===track.code||lost)return;
  if(world){gl.deleteBuffer(world.scene.b);for(let p of world.platforms)gl.deleteBuffer(p.mesh.b);}
  let w=buildWorld(track),packed=packScene(w.chunks);
  world={pal:w.pal,sky:rgb(w.pal.sky),fog:rgb(w.pal.fog),code:track.code,scene:upload(packed.data),ranges:packed.ranges,platforms:w.platforms.map(p=>({o:p.o,mesh:upload(p.mesh)})),obstacles:track.obstacles.map(o=>({o,p:T.sample(track,o.s)})),pickups:track.pickups.map(o=>({o,p:T.sample(track,o.s)}))};
  bound=null;
 }
 function render(track,b,settings,frameMs){
  if(lost||gl.isContextLost())return false;if(!world||world.code!==track.code)load(track);
  let w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return true;
  let dpr=Math.min(1.6,window.devicePixelRatio||1)*adaptive.scale(frameMs),ww=Math.max(1,Math.round(w*dpr)),hh=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;viewportW=viewportH=0;}
  let {eye,vp}=camera(track,b,w,h);frustum(vp,planes);
  if(viewportW!==ww||viewportH!==hh){gl.viewport(0,0,ww,hh);viewportW=ww;viewportH=hh;}
  gl.clearColor(...world.sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(program);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);gl.uniform3fv(U.uFog,world.fog);
  bind(world.scene);material(identity,-1,white,0,1);
  // Consecutive visible ranges merge into one draw, with the original mesh ordering.
  let first=-1,n=0;
  for(const c of world.ranges){
   const show=c.end>=b.s-45&&c.start<=b.s+230&&visible(planes,c.center[0],c.center[1],c.center[2],c.extent[0],c.extent[1],c.extent[2]);
   if(show){if(first>=0&&c.first===first+n)n+=c.n;else{if(n)gl.drawArrays(gl.TRIANGLES,first,n);first=c.first;n=c.n;}}
   else if(n){gl.drawArrays(gl.TRIANGLES,first,n);first=-1;n=0;}
  }
  if(n)gl.drawArrays(gl.TRIANGLES,first,n);
  for(let p of world.platforms)if(p.o.end>=b.s-20&&p.o.start<b.s+190)draw(p.mesh,translate(T.platformU(p.o,b.attempt),0,0));
  for(let item of world.obstacles){const {o,p}=item;if(Math.abs(o.s-b.s)>=180)continue;const u=T.obstacleU(o,b.attempt),x=p.x+u,y=T.surface(p,u);if(visible(planes,x,y+o.height*.5,o.s,o.width*.5+.04,o.height*.5+.03,.4))draw(barrier,mul(translate(x,y,o.s),scale(o.width,o.height/1.24,o.kind==='hurdle'?.65:1)));}
  for(let item of world.pickups){const {o,p}=item;if(b.pickups.has(o.id)||o.s<b.s-15||o.s>b.s+155)continue;const x=p.x+o.u,y=T.surface(p,o.u)+.98+.11*Math.sin(b.attempt*3+o.id);if(visible(planes,x,y,o.s,.9,.75,.8))draw(token,mul(translate(x,y,o.s),rotate([0,1,0],Math.sin(b.attempt*2+o.id)*.68)));}
  let p=T.sample(track,b.s),x=p.x+b.u,r=T.R,base=T.surface(p,b.u);
  if(!p.gap&&b.y-base<6&&b.y>=base&&T.supported(p,b.u,b.attempt)){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);draw(shadow,mul(translate(x,base+.026,b.s),scale(r*1.10,1,r*.83)),2,white,0,.28);gl.depthMask(true);gl.disable(gl.BLEND);}
  if(paintName!==settings.ballColor){paintName=settings.ballColor;paintColor=rgb(paintName||'#ef6948');}
  let model=mul(mul(mul(translate(x,b.y,b.s),rotate([0,0,1],-b.rollLat)),rotate([1,0,0],b.rotation)),scale(r,r,r));draw(ball,model,1,paintColor,patterns.indexOf(settings.pattern||'stripe'),1);
  return true;
 }
 return {render,load};
}
function fallback(canvas){
 const adaptive=adaptiveResolution();const ctx=canvas.getContext('2d');if(!ctx)return null;const poly=(points,c)=>{if(points.some(p=>p.d<=.12))return;ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();};
 function render(t,b,settings,frameMs){let w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return true;let dpr=Math.min(1.6,window.devicePixelRatio||1)*adaptive.scale(frameMs);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);let pal=PALETTES[t.spec.theme],grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,pal.sky);grad.addColorStop(1,pal.land);ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);let vp=camera(t,b,w,h).vp,pt=p=>project(vp,p,w,h);
  for(let i=Math.min(t.samples.length-2,Math.floor(b.s+150));i>=Math.max(0,Math.floor(b.s-9));i--){let p=t.samples[i],q=t.samples[i+1];if(p.gap)continue;let o=t.platforms[p.platform];if(o){let dx=T.platformU(o,b.attempt);p={...p,x:p.x+dx,w:o.width,railL:false,railR:false};q={...q,x:q.x+dx,w:o.width};}let a=p.w/2,z=q.w/2,intervals=p.split>.01?[[-a,-p.split,-z,-q.split],[p.split,a,q.split,z]]:[[-a,a,-z,z]];
   for(let [l,r,ll,rr] of intervals)poly([pt(roadPoint(p,l)),pt(roadPoint(p,r)),pt(roadPoint(q,rr)),pt(roadPoint(q,ll))],o?'#7b9b99':pal.road);
   if(t.gaps.some(g=>i>=g.start-7&&i<g.start&&i%2===0||i===g.end))poly([pt(roadPoint(p,-a+.15,.025)),pt(roadPoint(p,a-.15,.025)),pt(roadPoint(q,z-.15,.025)),pt(roadPoint(q,-z+.15,.025))],'#efbd59');
   for(let sign of [-1,1]){let u=a*sign,v=z*sign;poly([pt(roadPoint(p,u-sign*.17,.02)),pt(roadPoint(p,u,.02)),pt(roadPoint(q,v,.02)),pt(roadPoint(q,v-sign*.17,.02))],i%6<3?pal.edge:pal.trim);if(sign<0?p.railL:p.railR)poly([pt(roadPoint(p,u,.35)),pt(roadPoint(p,u,.62)),pt(roadPoint(q,v,.62)),pt(roadPoint(q,v,.35))],pal.rail);}
  }
  for(let o of t.obstacles)if(o.s>b.s-3&&o.s<b.s+130){let p=T.sample(t,o.s),u=T.obstacleU(o,b.attempt);poly([pt(roadPoint(p,u-o.width/2)),pt(roadPoint(p,u+o.width/2)),pt(roadPoint(p,u+o.width/2,o.height)),pt(roadPoint(p,u-o.width/2,o.height))],'#edab47');}
  for(let i=t.pickups.length-1;i>=0;i--){let o=t.pickups[i];if(!b.pickups.has(o.id)&&o.s>b.s-5&&o.s<b.s+130){let p=T.sample(t,o.s),y=T.surface(p,o.u)+1,at=pt([p.x+o.u,y,o.s]),r=Math.abs(pt([p.x+o.u+.65,y,o.s]).x-at.x);if(at.d>.1&&r>0&&r<200){ctx.fillStyle='#157b7e';ctx.strokeStyle='#feef93';ctx.lineWidth=Math.max(1,r*.17);ctx.beginPath();ctx.arc(at.x,at.y,r,0,pi*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff9b0';ctx.lineWidth=Math.max(1,r*.23);for(let dy of [-.28,.24]){ctx.beginPath();ctx.moveTo(at.x-r*.48,at.y+r*dy+r*.18);ctx.lineTo(at.x,at.y+r*dy-r*.22);ctx.lineTo(at.x+r*.48,at.y+r*dy+r*.18);ctx.stroke();}}}}
  let p=T.sample(t,b.s),at=pt([p.x+b.u,b.y,b.s]),r=Math.abs(pt([p.x+b.u+T.R,b.y,b.s]).x-at.x);if(at.d>.1&&r>0&&r<200){let g=ctx.createRadialGradient(at.x-r*.35,at.y-r*.42,r*.08,at.x,at.y,r);g.addColorStop(0,'#fff8ea');g.addColorStop(.24,settings.ballColor);g.addColorStop(1,'#23394c');ctx.fillStyle=g;ctx.beginPath();ctx.arc(at.x,at.y,r,0,pi*2);ctx.fill();}return true;
 }
 return {render,load(){}};
}
root.RollboundRenderer={webgl,fallback,camera,project,buildWorld,PALETTES};
})(window);
