/* Pinfall: dependency-free, original WebGL bowling alley. All models and finishes
   are procedural. No external models, images or proprietary game assets. */
'use strict';
(function(root){
const Z=.54, pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), rgb=s=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255], norm=v=>{let k=Math.hypot(...v)||1;return v.map(x=>x/k)}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function multiply(a,b){let out=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)out[i*4+j]+=a[k*4+j]*b[i*4+k];return out;}
function translate(x,y,z){let a=identity();a[12]=x;a[13]=y;a[14]=z;return a;}
function scale(x,y,z){let a=identity();a[0]=x;a[5]=y;a[10]=z;return a;}
function rotate(axis,angle){let [x,y,z]=norm(axis),c=Math.cos(angle),s=Math.sin(angle),t=1-c;return new Float32Array([c+x*x*t,y*x*t+z*s,z*x*t-y*s,0,x*y*t-z*s,c+y*y*t,z*y*t+x*s,0,x*z*t+y*s,y*z*t-x*s,c+z*z*t,0,0,0,0,1]);}
function cameraMatrix(eye,target,aspect,tan){let f=norm(target.map((v,i)=>v-eye[i])),r=norm(cross([0,1,0],f)),u=cross(f,r);const v=new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-dot(r,eye),-dot(u,eye),-dot(f,eye),1]);let near=.08,far=85,p=new Float32Array([1/(tan*aspect),0,0,0,0,1/tan,0,0,0,0,(far+near)/(far-near),1,0,0,-2*far*near/(far-near),0]);return multiply(p,v)}
const VS=`
attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;attribute vec4 aColor;
uniform mat4 uVP,uModel;varying vec3 vWorld,vNormal,vLocal;varying vec2 vUV;varying vec4 vColor;
void main(){vec4 p=uModel*vec4(aPos,1.);vWorld=p.xyz;mat3 m=mat3(uModel);vec3 invScale=vec3(1./max(dot(m[0],m[0]),.0001),1./max(dot(m[1],m[1]),.0001),1./max(dot(m[2],m[2]),.0001));vNormal=m*(aNormal*invScale);vLocal=aPos;vUV=aUV;vColor=aColor;gl_Position=uVP*p;}
`;
const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vWorld,vNormal,vLocal;varying vec2 vUV;varying vec4 vColor;
uniform vec3 uEye,uTint,uLamp;uniform float uType,uShine,uAlpha;
float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec3 c=vColor.rgb*uTint;float alpha=vColor.a*uAlpha;
 if(uType>3.5&&uType<4.5){float d=length(vUV*2.-1.);alpha*=pow(max(0.,1.-d*d),2.4);if(alpha<.003)discard;gl_FragColor=vec4(c,alpha);return;}
 vec3 n=normalize(vNormal),eye=normalize(uEye-vWorld);
 if(uType>.5&&uType<1.5){
   float board=floor(vUV.x*24.);float off=hash(vec2(board,2.))*4.;float section=floor(vUV.y*22.+off);
   float t=hash(vec2(board,section));float seam=1.-smoothstep(.0,.065,fract(vUV.x*24.));float end=1.-smoothstep(0.,.020,fract(vUV.y*22.+off));
   float nearFade=1.-smoothstep(4.,17.,length(uEye-vWorld));
   float grain=sin(vUV.x*420.+sin(vUV.y*38.+board)*1.4)*.014*nearFade;
   float widegrain=sin(vUV.x*97.+sin(vUV.y*21.+board)*.7)*.013;
   c*=.95+.12*t+grain+widegrain-seam*.080*nearFade-end*.068;
   float panel=pow(max(0.,sin(vWorld.z*1.50)),16.);float strip=exp(-pow(mod(vWorld.x+1.33,2.66)-1.33,2.)*1.5);c+=vec3(.13,.13,.12)*panel*strip;
 }
 if(uType>1.5&&uType<2.5){float y=vLocal.y;float a=step(.474,y)*step(y,.504)+step(.535,y)*step(y,.565);c=mix(c,vec3(.73,.045,.075),min(a,1.));}
 if(uType>4.5&&uType<5.5){float y=vLocal.y;float a=step(.195,y)*step(y,.263);c=mix(c,vec3(.79,.055,.085),a);}
 if(uType>2.5&&uType<3.5){
   vec3 q=normalize(vLocal);float m=sin(q.x*13.+q.y*9.+sin(q.z*11.)*2.2+sin(q.y*15.)*.55);
   float veins=smoothstep(.30,.98,m);c=mix(c,c*.56+vec3(.05,.08,.14),veins*.62);
   float whirl=smoothstep(.80,1.,sin(q.y*13.-q.x*10.+sin(q.z*7.)));c=mix(c,vec3(.83,.94,1.),whirl*.13);
 }
 if(uType>5.5&&uType<6.5){gl_FragColor=vec4(c,alpha);return;}
 vec3 L=normalize(vec3(-.5,1.,-.35)),L2=normalize(vec3(.65,.8,.6));float d=max(dot(n,L),0.),d2=max(dot(n,L2),0.);
 float s=pow(max(dot(n,normalize(L+eye)),0.),mix(14.,70.,uShine))*uShine;
 float s2=pow(max(dot(n,normalize(L2+eye)),0.),mix(11.,56.,uShine))*uShine;
 vec3 light=vec3(.79)+d*.27+d2*.115;
 if(uType>2.5&&uType<3.5){light=vec3(.44)+d*.53+d2*.23;s*=1.2;}
 c*=light*uLamp;c+=vec3(1.,.96,.89)*s*.66+vec3(.72,.87,1.)*s2*.31;
 float fog=smoothstep(28.,54.,length(uEye-vWorld));c=mix(c,vec3(.55,.70,.79),fog*.18);
 gl_FragColor=vec4(clamp(c,0.,1.),alpha);
}`;
function mesh(){return []}
function vert(out,p,n,uv,col){out.push(...p,...n,...uv,...col)}
function quad(out,p,n,col,uv=[[0,0],[1,0],[1,1],[0,1]]){for(let i of [0,1,2,0,2,3])vert(out,p[i],n,uv[i],col);}
function box(out,x,y,z,w,h,d,c){let a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,g=z-d/2,k=z+d/2;
 quad(out,[[a,e,g],[b,e,g],[b,f,g],[a,f,g]],[0,0,-1],c);
 quad(out,[[b,e,k],[a,e,k],[a,f,k],[b,f,k]],[0,0,1],c);
 quad(out,[[a,e,k],[a,e,g],[a,f,g],[a,f,k]],[-1,0,0],c);
 quad(out,[[b,e,g],[b,e,k],[b,f,k],[b,f,g]],[1,0,0],c);
 quad(out,[[a,f,g],[b,f,g],[b,f,k],[a,f,k]],[0,1,0],c);
 quad(out,[[a,e,k],[b,e,k],[b,e,g],[a,e,g]],[0,-1,0],c);
}
function floor(out,x1,x2,z1,z2,y,c){quad(out,[[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],[0,1,0],c);}
function tri(out,a,b,c,col){vert(out,a,[0,1,0],[0,0],col);vert(out,b,[0,1,0],[1,0],col);vert(out,c,[0,1,0],[.5,1],col);}
const C=(h,a=1)=>[...rgb(h),a], white=C('#ffffff');
function lathe(profile,segs=32){let out=[];for(let j=0;j<profile.length-1;j++){for(let i=0;i<segs;i++){
 const point=(k,m)=>{let a=m/segs*pi*2,r=profile[k][1],y=profile[k][0],lo=profile[Math.max(0,k-1)],hi=profile[Math.min(profile.length-1,k+1)],n=norm([Math.cos(a)*(hi[0]-lo[0]),lo[1]-hi[1],Math.sin(a)*(hi[0]-lo[0])]);return [[r*Math.cos(a),y,r*Math.sin(a)],n,[m/segs,k/(profile.length-1)]]};
 for(let [k,m] of [[j,i],[j,i+1],[j+1,i+1],[j,i],[j+1,i+1],[j+1,i]]){let [p,n,uv]=point(k,m);vert(out,p,n,uv,white);}
 }}return out}
// A single continuous shirt mesh with a modest adult female chest contour.
// The back, waist, shoulders, limb rig and bowling grip are unchanged.
function femaleTorso(){
 const profile=[[0,.78],[.11,.83],[.32,.68],[.55,.82],[.81,1],[.94,.91],[1,.48]], rows=36,cols=48,out=[];
 const sample=(y,a)=>{
  y=clamp(y,0,1);let k=0;while(k<profile.length-2&&y>profile[k+1][0])k++;
  const [ay,ar]=profile[k],[by,br]=profile[k+1],t=(y-ay)/(by-ay),r=ar+(br-ar)*t;
  const x=r*Math.cos(a),front=Math.max(0,Math.sin(a));
  // Broad, softly blended left/right chest volume beneath the shirt.
  const chest=.66*Math.exp(-Math.pow((y-.64)/.18,2))*
   (Math.exp(-Math.pow((x-.40)/.43,2))+Math.exp(-Math.pow((x+.40)/.43,2)))*front*front;
  return [x,y,r*Math.sin(a)+chest];
 };
 const point=(j,i)=>{
  const y=j/rows,a=i/cols*pi*2,eps=.001,p=sample(y,a);
  const dy=sample(y+eps,a).map((v,k)=>v-sample(y-eps,a)[k]),da=sample(y,a+eps).map((v,k)=>v-sample(y,a-eps)[k]);
  return [p,norm(cross(dy,da)),[i/cols,y]];
 };
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)for(const [k,m] of [[j,i],[j,i+1],[j+1,i+1],[j,i],[j+1,i+1],[j+1,i]]){const [p,n,uv]=point(k,m);vert(out,p,n,uv,white);}
 return out;
}
function sphere(rows=24,cols=36){let out=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)for(let [a,b] of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){let t=pi*a/rows,p=2*pi*b/cols,v=[Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];vert(out,v,v,[b/cols,a/rows],white);}return out;}
function disk(){let out=[];floor(out,-1,1,-1,1,0,white);return out;}
const THEMES={
 classic:{wall:'#d8eaf0',trim:'#176ba1',accent:'#ec754e',wood:'#edbf81',floor:'#57778b',ceiling:'#e5f0f2',pit:'#213d56',lamp:[1.0,.99,.96]},
 modern:{wall:'#e3eff0',trim:'#2e908e',accent:'#dfaa4c',wood:'#f1d1a0',floor:'#526e7d',ceiling:'#f3f9fa',pit:'#254353',lamp:[.98,1.04,1.04]},
 retro:{wall:'#e9debf',trim:'#438b80',accent:'#df7757',wood:'#e9bb76',floor:'#667c79',ceiling:'#e9eadc',pit:'#314741',lamp:[1.05,.99,.90]}
};
function number(out,num,x,y,z,color,size=.15){
 const segs=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][num];
 const parts={a:[0,1,.68,.12],b:[.35,.5,.12,.86],c:[.35,-.5,.12,.86],d:[0,-1,.68,.12],e:[-.35,-.5,.12,.86],f:[-.35,.5,.12,.86],g:[0,0,.68,.12]};
 for(let ch of segs){let p=parts[ch];box(out,x+p[0]*size,y+p[1]*size,z,p[2]*size,p[3]*size,.009,color);}
}
function buildAlley(theme){const pal=THEMES[theme]||THEMES.classic,o=mesh(),wood=mesh(),emit=mesh(),guide=mesh(),bumper=mesh();
 const wall=C(pal.wall),trim=C(pal.trim),accent=C(pal.accent),floorC=C(pal.floor),ceil=C(pal.ceiling),pit=C(pal.pit),maple=C(pal.wood),rail=C('#b9c9cf'),mark=C('#79583b');
 // Full approach and five continuous maple lanes.
 floor(o,-10,10,-10,22,-.15,floorC);
 quad(wood,[[-6.65,-.006,-9.5],[6.65,-.006,-9.5],[6.65,-.006,0],[-6.65,-.006,0]],[0,1,0],maple,[[0,0],[6.65,0],[6.65,.30],[0,.30]]);
 for(let lane=-2;lane<=2;lane++){
  let x=lane*2.66;floor(wood,x-1,x+1,0,38.5*Z,0,maple);
  // A subtle, narrower deck border; it doesn't change the playable area.
  floor(o,x-1.03,x-1,0,38*Z,.008,trim);floor(o,x+1,x+1.03,0,38*Z,.008,trim);
  for(let sign of [-1,1]){
   let cx=x+sign*1.165;
   // Rounded gutter, six-sided cross section, deliberately recessed.
   let prof=[[-.135,0],[-.10,-.080],[-.055,-.115],[0,-.125],[.055,-.115],[.10,-.080],[.135,0]];
   for(let k=0;k<prof.length-1;k++){let a=prof[k],b=prof[k+1],n=norm([a[1]-b[1],b[0]-a[0],0]);quad(o,[[cx+a[0],a[1],0],[cx+b[0],b[1],0],[cx+b[0],b[1],38.5*Z],[cx+a[0],a[1],38.5*Z]],n,C('#43566b'));}
   box(o,x+sign*1.308,.018,10.4,.045,.073,20.8,rail);
   if(lane===0){box(bumper,sign*1.045,.085,9.0,.095,.17,18,accent);box(bumper,sign*1.045,.18,9,.08,.024,18,C('#ffe098'));}
  }
  // Dark foul line, approach dots and arrows.
  floor(o,x-1,x+1,-.035,.035,.014,C('#574e43'));
  for(let i=-3;i<=3;i++){
   let a=x+i*.23,z=(8.4+Math.abs(i)*.32)*Z;tri(o,[a-.040,.014,z-.065],[a+.040,.014,z-.065],[a,.014,z+.076],mark);
   for(let q of [-.67,-1.72]){let cx=x+i*.23;box(o,cx,.006,q,.023,.013,.023,mark);}
  }
  // Pit, masking unit and broad arch behind the pins.
  box(o,x,.38,20.76,2.56,.77,.35,pit);
  box(o,x,1.13,20.55,2.47,.53,.22,trim);if(lane===0){box(emit,x-1.18,1.12,20.415,.045,.39,.02,accent);box(emit,x+1.18,1.12,20.415,.045,.39,.02,accent);}
  box(o,x,1.43,20.54,2.47,.085,.19,accent);box(o,x,1.47,20.39,2.47,.029,.05,C("#e8f5fb"));
  box(o,x-1.22,.58,20.38,.12,1.16,.42,trim);box(o,x+1.22,.58,20.38,.12,1.16,.42,trim);
  box(o,x,1.74,20.72,2.49,.41,.15,wall);
  // Distinct lane number on the fascia, with a small illuminated strip.
  box(o,x,1.76,20.59,.65,.34,.055,pit);
  number(emit,lane+3,x,1.76,20.54,C('#f7fcff'),.108);
  box(emit,x,1.035,20.39,2.14,.027,.032,C('#f0f9fe'));
  // Hanging score monitor with rows of simple score marks, no duplicate HUD.
  box(o,x,2.51,15.75,1.50,.84,.115,C('#274459'));box(emit,x,2.51,15.675,1.36,.70,.022,C('#e9f6fa'));
  box(emit,x,2.79,15.659,1.36,.14,.014,trim);number(emit,lane+3,x-.55,2.78,15.637,white,.046);
  for(let row=0;row<2;row++){for(let k=0;k<8;k++){box(emit,x-.56+k*.16,2.54-row*.19,15.650,.128,.115,.009,C(row===0?'#cedfe7':'#dce9ee'));}box(emit,x+.57,2.54-row*.19,15.64,.15,.115,.008,accent);}
  box(o,x,3.01,15.75,.065,.58,.065,C('#647e8c'));
  // Lane side separator caps, repeated accent blocks over the pin deck.
  box(o,x,2.04,20.8,2.51,.055,.15,trim);
 }
 // Back wall, side walls, bright architectural trims and high ceiling.
 box(o,0,1.95,21.55,15,4.0,.35,wall);
 for(let i=-3;i<=3;i++){box(o,i*2.66,2.22,21.33,.08,2.7,.09,trim);box(o,i*2.66+1.33,3.0,21.31,1.65,.34,.09,accent);}
 for(let sign of [-1,1]){
  box(o,sign*6.95,1.7,8.2,.3,3.4,29.6,wall);box(o,sign*6.77,1.18,8.2,.06,.16,29.6,trim);box(o,sign*6.76,.47,8.2,.055,.13,29.6,accent);
  for(let z=1;z<21;z+=4){box(o,sign*6.75,2.15,z,.15,2.25,.13,trim);box(o,sign*6.80,2.1,z+1.85,.05,1.12,2.92,C('#8fb7c8'));box(o,sign*6.765,2.1,z+1.85,.025,.96,2.70,C('#c6e5ed'));
   for(let j=0;j<3;j++)box(o,sign*6.745,2.1,z+.95+j*.9,.025,.98,.036,C('#91baca'));
   box(emit,sign*6.73,2.76,z+1.85,.025,.045,2.64,C('#f7fcff'));
  }
 }
 box(o,0,3.42,8.2,14.2,.15,30,ceil);
 for(let z=-1;z<22;z+=3){box(o,0,3.30,z,14,.10,.095,wall);for(let lane=-2;lane<=2;lane++){box(o,lane*2.66,3.265,z,1.72,.07,.29,C('#a5bdc9'));box(emit,lane*2.66,3.221,z,1.60,.018,.22,C('#ffffff'));}}
 floor(guide,-.011,.011,.20,17.9,.022,[.21,.57,.90,.45]);
 return {o,wood,emit,guide,bumper,pal};
}

const PIN_TEN=[[0,.09],[.012,.12],[.035,.139],[.078,.154],[.145,.164],[.205,.157],[.27,.137],[.333,.112],[.39,.083],[.445,.058],[.50,.055],[.54,.058],[.565,.06],[.596,.074],[.63,.095],[.67,.105],[.70,.097],[.732,.070],[.748,0]];
const PIN_FIVE=[[0,.085],[.015,.115],[.052,.132],[.11,.146],[.17,.145],[.22,.141],[.28,.134],[.33,.110],[.386,.075],[.42,.055],[.46,.055],[.50,.075],[.55,.085],[.59,.073],[.62,0]];
const pinShape=m=>{let q=root.PinfallPhysics.params(m),a=m==='five'?PIN_FIVE:PIN_TEN,h=a.at(-1)[0],r=Math.max(...a.map(p=>p[1]));return a.map(([y,x])=>[y*q.pinHeight/h,x*q.pinRadius/r]);};
function neighborPins(fiveMode){
 let m=fiveMode?'five':'ten',base=lathe(pinShape(m),14),out=[];
 for(let lane of [-2,-1,1,2])for(const pin of root.PinfallPhysics.rack(m))for(let j=0;j<base.length;j+=12)out.push(base[j]+lane*2.66+pin.x,base[j+1],base[j+2]+pin.z*Z,...base.slice(j+3,j+12));
 return out;
}
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>x*x*(3-2*x);
const DEFAULT_AVATAR={body:'male',skin:'#ddb18f',hair:'#2c211e',style:'short',shirt:'#197caf'};
function bowlerRig(bx,pose=0,radius=.206,avatar=DEFAULT_AVATAR){
 const t=clamp(pose,0,2),v=Math.min(t,1),back=smooth(Math.min(v*2,1)),forward=smooth(clamp((v-.5)*2,0,1)),finish=clamp(t-1,0,1),isFemale=avatar.body==='female',h=isFemale?.96:1;
 const sc=1.70;const x=bx-.32-.11*finish,z=-1.09+.69*forward,hipY=(.64-.19*forward+.10*finish)*h,shoulderY=hipY+.39*h,lean=.04+.15*forward-.10*finish,sw=isFemale?.137:.158,hw=isFemale?.094:.083;
 const hip=[x,hipY,z],shoulder=[x,shoulderY,z+lean],head=[x,shoulderY+.205*h,z+lean+.025],
 leftHip=[x-hw,hipY-.015,z],rightHip=[x+hw,hipY-.015,z];
 const leftFoot=[x-.102,.053,z+.035+.22*forward],rightFoot=[x+.12+.15*forward,.053,z-.09-.34*forward];
 const leftKnee=[mix(leftHip[0],leftFoot[0],.48),mix(hipY,leftFoot[1],.49),mix(z,leftFoot[2],.50)+.085*forward],
 rightKnee=[mix(rightHip[0],rightFoot[0],.5),mix(hipY,rightFoot[1],.46),mix(z,rightFoot[2],.52)+.035];
 const ls=[x-sw,shoulderY-.023,z+lean],rs=[x+sw,shoulderY-.023,z+lean];
 const leftElbow=[x-sw-.045-.10*forward,shoulderY-.18,z+lean+.05-.10*forward],leftHand=[x-sw-.045-.25*forward,shoulderY-.33+.11*forward,z+lean+.15-.17*forward];
 // Ball is on the same rig as the hand. The palm follows the sphere as the
 // arm arcs backward, then releases at the exact simulation start position.
 const ball=[bx+.065*sc*back*(1-forward),mix(mix(.69*sc,.76*sc,back),radius,forward),mix(mix(-.66*sc,-1.70*sc,back),0,forward)];
 const arcAngle=mix(mix(-1.15,1.06,back),-1.04,forward),ny=radius<.15?-.72: .38,nz=Math.sin(arcAngle)*Math.sqrt(1-ny*ny),nx=-Math.sqrt(Math.max(0,1-ny*ny-nz*nz));
 const normal=norm([nx,ny,nz]),grip=ball.map((p,i)=>p+normal[i]*(radius+.014));
 const T=p=>[bx+(p[0]-bx)*sc,p[1]*sc,p[2]*sc],sr=T(rs),rightHand=t<=1?grip:T([bx-.02,.25+.83*Math.sin(finish*pi*.46),.025+.27*finish]);
 const rightElbow=[mix(sr[0],rightHand[0],.49)+.048*sc,mix(sr[1],rightHand[1],.48)-.017*sc,mix(sr[2],rightHand[2],.50)-.035*sc*(1-forward)];
 return {hip:T(hip),shoulder:T(shoulder),head:T(head),leftHip:T(leftHip),rightHip:T(rightHip),leftKnee:T(leftKnee),rightKnee:T(rightKnee),leftFoot:T(leftFoot),rightFoot:T(rightFoot),ls:T(ls),rs:sr,leftElbow:T(leftElbow),rightElbow,leftHand:T(leftHand),rightHand,ball,held:t<1,avatar,sw,hw,h,normal,sc};
}
function screenPoint(vp,p,w,h){const [x,y,z]=p,a=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],b=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],d=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return {x:(a/d*.5+.5)*w,y:(.5-b/d*.5)*h};}
function segmentMatrix(a,b,rx,rz=rx){let v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v)||.001,n=v.map(n=>n/len),axis=cross([0,1,0],n),angle=Math.acos(clamp(n[1],-1,1));let rot=Math.hypot(...axis)<1e-6?(n[1]<0?rotate([1,0,0],pi):identity()):rotate(axis,angle);return multiply(multiply(translate(...a),rot),scale(rx,len,rz));}
const shirtColors=['#197caf','#d36247','#368d74','#7858a3'];
function create(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(!gl)return null;
 const compile=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
 let prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const A={},U={};for(let name of ['aPos','aNormal','aUV','aColor'])A[name]=gl.getAttribLocation(prog,name);
 for(let name of ['uVP','uModel','uEye','uTint','uLamp','uType','uShine','uAlpha'])U[name]=gl.getUniformLocation(prog,name);
 const upload=data=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/12};};
 const pin=upload(lathe(pinShape('ten'),28)),five=upload(lathe(pinShape('five'),28));
 const ballMesh=upload(sphere()),disc=upload(disk()),neighborTen=upload(neighborPins(false)),neighborFive=upload(neighborPins(true));let hole=upload(sphere(12,18)),alley=null,theme='',lost=false,prevKey='',aimTargets=null;
 const actorSphere=upload(sphere(16,24)), limb=upload(lathe([[0,.73],[.05,.88],[.18,1],[.65,.88],[.94,.69],[1,.55]],16)), torso=upload(lathe([[0,.78],[.11,.83],[.32,.68],[.55,.82],[.81,1],[.94,.91],[1,.48]],24)),torsoFemale=upload(femaleTorso());
 const draw=(g,m=identity(),type=0,tint=[1,1,1],shine=.14,alpha=1)=>{if(!g.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);for(let [k,size,off] of [['aPos',3,0],['aNormal',3,12],['aUV',2,24],['aColor',4,32]]){gl.enableVertexAttribArray(A[k]);gl.vertexAttribPointer(A[k],size,gl.FLOAT,false,48,off);}gl.uniformMatrix4fv(U.uModel,false,m);gl.uniform3fv(U.uTint,tint);gl.uniform1f(U.uType,type);gl.uniform1f(U.uShine,shine);gl.uniform1f(U.uAlpha,alpha);gl.drawArrays(gl.TRIANGLES,0,g.n);};
 const setupTheme=(t)=>{if(alley)for(let k of ['o','wood','emit','guide','bumper'])gl.deleteBuffer(alley[k].b);let b=buildAlley(t);alley={...b,o:upload(b.o),wood:upload(b.wood),emit:upload(b.emit),guide:upload(b.guide),bumper:upload(b.bumper)};theme=t;};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.style.display='none';});canvas.addEventListener('webglcontextrestored',()=>{lost=true;canvas.style.display='none';});
 function render(s){
  if(lost||gl.isContextLost())return false;
  const w=Math.max(1,Math.round(s.width*s.dpr)),h=Math.max(1,Math.round(s.height*s.dpr)),key=[w,h,s.theme,s.color,s.camera.toFixed(3),s.mode,s.bumper,s.guide,s.phase,s.ball?.x.toFixed(4),s.ball?.z.toFixed(4),s.ball?.rot.toFixed(3),s.ball?.spin,s.sweep?.toFixed(2),s.bowler?.x.toFixed(3),s.bowler?.pose.toFixed(3),s.bowler?.index,JSON.stringify(s.bowler?.avatar),s.studio,s.pins.map(p=>[p.x.toFixed(3),p.z.toFixed(3),p.tilt?.toFixed(3),p.fallen]).join(';')].join('|');
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;prevKey='';}
  if(prevKey===key)return true;prevKey=key;
  if(!s.studio&&(theme!==s.theme||!alley))setupTheme(s.theme);
  let aspect=w/h,t=clamp(s.camera/24,0,1),portrait=clamp((1-aspect)*1.8,0,1);
  let base= -7.80+1.45*portrait+3.3*t, tan=Math.max(.385+.055*t,.34/aspect);
  let track=(s.bowler?.x||0)*Math.min(.98,.50+.70*portrait)*(1-t),eye=[track,3.19-.40*portrait-1.03*t,base+s.camera*.62],target=[track*.85,.09+.50*t,Math.min(19.1,4.4+s.camera*.69)];if(s.studio){eye=[1.95,2.05,3.30];target=[-.39,1.19,-1.70];tan=.285;}
  let vp=cameraMatrix(eye,target,aspect,tan),b=s.ball,rig=s.bowler&&s.camera<5.8?bowlerRig(s.bowler.x,s.bowler.pose,b?.r||.206,s.bowler.avatar||DEFAULT_AVATAR):null;
  const point=p=>screenPoint(vp,p,s.width,s.height);
  if(rig){let pb=point(rig.ball),pr=point([rig.ball[0]+(b?.r||.206),rig.ball[1],rig.ball[2]]),hh=point(rig.head),lf=point(rig.leftFoot),rf=point(rig.rightFoot),pp=point([rig.hip[0]+1,rig.hip[1],rig.hip[2]]),hip=point(rig.hip),ls=point(rig.ls),rs=point(rig.rs);
   aimTargets={ball:pb,radius:Math.max(12,Math.abs(pr.x-pb.x)),body:{left:Math.min(ls.x,rs.x,lf.x,rf.x)-24,right:Math.max(ls.x,rs.x,lf.x,rf.x)+24,top:hh.y-36,bottom:Math.max(lf.y,rf.y)+20},moveScale:Math.max(40,Math.abs(pp.x-hip.x)*(.9-.27*portrait))};
  }else aimTargets=null;
  gl.viewport(0,0,w,h);gl.clearColor(...(s.studio?[.84,.91,.95,1]:[.67,.81,.88,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.useProgram(prog);
  gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);gl.uniform3fv(U.uLamp,s.studio?[.88,.92,1]:alley.pal.lamp);
  if(!s.studio){draw(alley.wood,identity(),1,[1,1,1],.62);draw(alley.o);draw(alley.emit,identity(),6);if(s.bumper)draw(alley.bumper);draw(s.mode==='five'?neighborFive:neighborTen,identity(),s.mode==='five'?5:2,[.92,.95,.96],.42);}
  // Contact shadows and reflections: soft projected patches on the polished lane.
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  const patch=(x,z,rx,rz,c,a)=>draw(disc,multiply(translate(x,.019,z),scale(rx,1,rz)),4,c,0,a);
  for(let p of s.pins){if(p.z>39||Math.abs(p.x)>1.7)continue;let tip=p.fallen?clamp(p.tilt,0,1):0,dx=Math.sin(p.fallDir||0)*tip*.27,dz=Math.cos(p.fallDir||0)*tip*.27;patch(p.x+dx,p.z*Z+dz,.23+tip*.15,.25+tip*.14,[.10,.11,.14],.48);patch(p.x,p.z*Z-.21,.16,.36,[1,.98,.88],.11);}
  if(rig){patch(rig.hip[0],rig.hip[2],.36,.42,[.05,.10,.15],.44);}
  if(b&&b.z<38.6&&!rig?.held){let z=b.z*Z,r=b.r;patch(b.x,z,r*1.22,r*.91,[.07,.11,.16],.52);patch(b.x,z-r*.72,r*.76,r*1.34,rgb(s.color),.15);}
  if(s.guide&&!s.studio){draw(alley.guide,translate(s.ball?.x||0,0,0),6,[1,1,1],0,.68);}
  gl.depthMask(true);gl.disable(gl.BLEND);
  const isFive=s.mode==='five', pinColor=[1,.99,.95];
  for(let p of s.pins){if(p.z>39.0||Math.abs(p.x)>1.85)continue;let t=p.fallen?clamp(p.tilt,0,1):0,angle=t*pi*.49,dir=p.fallDir||0;
   // Rotate the pin about its base, leaving it naturally on its side.
   let m=multiply(translate(p.x,t*.116,p.z*Z),rotate([Math.cos(dir),0,-Math.sin(dir)],angle));
   draw(isFive?five:pin,m,isFive?5:2,pinColor,.74);
  }
  if(rig){
   const sc=rig.sc,a=rig.avatar,skin=rgb(a.skin),hair=rgb(a.hair),shirt=rgb(a.shirt),pants=rgb('#293b50'),shoe=rgb('#edf5fa'),sole=rgb('#30495b'),h=rig.h;
   const oval=(p,sz,c,sh=.18)=>draw(actorSphere,multiply(translate(...p),scale(...sz.map(v=>v*sc))),0,c,sh);
   const joint=(a,b,rx,rz,c,g=limb)=>draw(g,segmentMatrix(a,b,rx*sc,rz*sc),0,c,.12);
   oval(rig.hip,[rig.hw+.052,.084,.094],pants);
   joint(rig.leftHip,rig.leftKnee,.064,.069,pants);joint(rig.leftKnee,rig.leftFoot,.050,.055,pants);
   joint(rig.rightHip,rig.rightKnee,.064,.069,pants);joint(rig.rightKnee,rig.rightFoot,.050,.055,pants);
   for(const k of [rig.leftKnee,rig.rightKnee])oval(k,[.053,.058,.058],pants);
   for(const foot of [rig.leftFoot,rig.rightFoot]){oval([foot[0],.035*sc,foot[2]+.045*sc],[.063,.028,.118],sole);oval([foot[0],.071*sc,foot[2]+.045*sc],[.062,.046,.115],shoe,.30);oval([foot[0],.097*sc,foot[2]-.005*sc],[.052,.017,.060],shirt);}
   joint(rig.hip,rig.shoulder,rig.sw+.005,.097,shirt,a.body==='female'?torsoFemale:torso);oval(rig.shoulder,[rig.sw,.049,.087],shirt);
   oval([rig.shoulder[0],rig.shoulder[1]+.047*sc,rig.shoulder[2]],[.069,.029,.066],rgb('#e9f4f7'));
   oval([rig.head[0],rig.head[1]-.111*h*sc,rig.head[2]],[.042,.072,.046],skin);
   const [hx,hy,hz]=rig.head;oval(rig.head,[.100*h,.134*h,.103*h],skin,.19);
   for(let side of [-1,1])oval([hx+side*.096*h*sc,hy-.018*h*sc,hz],[.021,.034,.025],skin);
   if(a.style!=='bald'){
    oval([hx,hy+.046*h*sc,hz-.020*sc],[.105*h,.100*h,.106*h],hair);
    if(a.style==='short'){oval([hx,hy+.086*h*sc,hz+.026*sc],[.090*h,.056*h,.078*h],hair);}
    if(a.style==='medium'||a.style==='long'){let len=a.style==='long'?.16:.105;oval([hx,hy-.051*h*sc,hz-.064*sc],[.098*h,len,.060],hair);for(let side of [-1,1])oval([hx+side*.084*h*sc,hy-.048*h*sc,hz-.022*sc],[.030,len*.8,.070],hair);}
    if(a.style==='ponytail'){oval([hx,hy+.008*sc,hz-.108*sc],[.049,.050,.055],hair);oval([hx,hy-.095*sc,hz-.135*sc],[.040,.122,.047],hair);}
   }
   // Small facial details become visible in the creator and from side angles.
   for(let side of [-1,1]){oval([hx+side*.038*h*sc,hy+.008*h*sc,hz+.094*h*sc],[.011,.014,.006],rgb('#342b28'),.04);}
   oval([hx,hy-.013*h*sc,hz+.104*h*sc],[.017,.023,.014],skin);oval([hx,hy-.048*h*sc,hz+.094*h*sc],[.024,.005,.004],rgb('#714837'),.04);
   for(const [sh,el,ha] of [[rig.ls,rig.leftElbow,rig.leftHand],[rig.rs,rig.rightElbow,rig.rightHand]]){
    const mid=sh.map((n,j)=>mix(n,el[j],.52));oval(sh,[.057,.052,.063],shirt);
    joint(sh,mid,.058,.057,shirt);joint(mid,el,.043,.043,skin);oval(el,[.040,.041,.040],skin);
    joint(el,ha,.038,.035,skin);oval(ha,[.033,.047,.031],skin,.20);
   }
  }
  if(b&&b.z<38.6){let r=b.r,zc=rig?.held?rig.ball[2]:b.z*Z,y=rig?.held?rig.ball[1]:b.gutter?r-.085:r,xx=rig?.held?rig.ball[0]:b.x,rot=multiply(rotate([0,1,0],b.spin*.38),rotate([1,0,0],-b.rot*.56));let m=multiply(multiply(translate(xx,y,zc),rot),scale(r,r,r));draw(ballMesh,m,3,rgb(s.color),1);
   if(!isFive){for(let [x,y,z] of [[-.25,.51,-.82],[.22,.53,-.82],[-.03,.06,-.99]]){let n=norm([x,y,z]),axis=cross([0,0,1],n),angle=Math.acos(clamp(n[2],-1,1)),local=multiply(multiply(translate(n[0]*.982,n[1]*.982,n[2]*.982),rotate(axis,angle)),scale(.14,.14,.034));draw(hole,multiply(m,local),0,[.028,.044,.062],.16);}}
  }
  if(s.sweep>0){const p=mesh();box(p,0,0,0,2.03,.14,.12,C('#d8e6ed'));box(p,0,-.038,-.068,1.96,.03,.015,C('#237ca6'));const g=upload(p);draw(g,translate(0,.25+.90*s.sweep,33.4*Z),0,[1,1,1],.4);gl.deleteBuffer(g.b);}
  return true;
 }
 return {render,getAimTargets:()=>aimTargets,dispose:()=>{lost=true;try{let ext=gl.getExtension('WEBGL_lose_context');if(ext)ext.loseContext();else{for(const g of [pin,five,ballMesh,disc,neighborTen,neighborFive,hole,actorSphere,limb,torso,torsoFemale,...(alley?[alley.o,alley.wood,alley.emit,alley.guide,alley.bumper]:[])])gl.deleteBuffer(g.b);gl.deleteProgram(prog);}}catch{}}};
}
root.Pinfall3D={create,buildAlley,cameraMatrix,multiply,translate,scale,rotate,lathe,sphere,bowlerRig,shaders:{VS,FS}};
})(typeof window!=='undefined'?window:globalThis);
