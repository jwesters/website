'use strict';
// Small self-contained 3D renderer. Uses GPU depth testing where supported,
// with a perspective Canvas fallback for browsers without WebGL.
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,s)=>a.map(x=>x*s),dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit:a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)}};
const colorCache={};function rgb(c){if(!colorCache[c]){let a=parseInt(c.slice(1),16);colorCache[c]=[(a>>16)/255,((a>>8)&255)/255,(a&255)/255]}return colorCache[c]}
function yawPoint(p,h){let s=Math.sin(h),c=Math.cos(h);return [p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]}
function transform(p,origin,h=0){return V.add(yawPoint(p,h),origin)}
class Mesh{
 constructor(){this.data=[]}
 tri(a,b,c,col,shade=true){let cr=V.cross(V.sub(b,a),V.sub(c,a));if(Math.hypot(...cr)<1e-8)return;let n=V.unit(cr),light=shade?Math.max(.64,Math.min(1.18,.86+n[1]*.25+n[0]*-.12+n[2]*.10)):1;let color=rgb(col).map(v=>Math.min(1,v*light));for(let p of [a,b,c])this.data.push(...p,...color)}
 quad(a,b,c,d,col,shade=true){this.tri(a,b,c,col,shade);this.tri(a,c,d,col,shade)}
 box(x,y,z,w,h,d,col,rot=0,top=col){let p=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]].map(p=>transform(p,[x,y,z],rot));for(let [a,b,c,e] of [[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3],[0,1,2,3]])this.quad(p[a],p[b],p[c],p[e],col);this.quad(p[4],p[7],p[6],p[5],top)}
 cyl(a,b,r,col,n=8){let axis=V.unit(V.sub(b,a)),u=V.unit(V.cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=V.cross(axis,u),A=[],B=[];for(let i=0;i<n;i++){let t=i*2*Math.PI/n,d=V.add(V.mul(u,r*Math.cos(t)),V.mul(v,r*Math.sin(t)));A.push(V.add(a,d));B.push(V.add(b,d))}for(let i=0;i<n;i++){let j=(i+1)%n;this.quad(A[i],A[j],B[j],B[i],col);this.tri(a,A[j],A[i],col);this.tri(b,B[i],B[j],col)}}
 sphere(c,r,col,rx=1,ry=1,rz=1,n=8,m=5){let rows=[];for(let j=0;j<=m;j++){let l=j*Math.PI/m,row=[];for(let i=0;i<n;i++){let t=i*Math.PI*2/n;row.push([c[0]+r*rx*Math.sin(l)*Math.cos(t),c[1]+r*ry*Math.cos(l),c[2]+r*rz*Math.sin(l)*Math.sin(t)])}rows.push(row)}for(let j=0;j<m;j++)for(let i=0;i<n;i++)this.quad(rows[j][i],rows[j+1][i],rows[j+1][(i+1)%n],rows[j][(i+1)%n],col)}
 disc(x,y,z,r1,r2,col,n=18){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;this.tri([x,y,z],[x+Math.cos(b)*r1,y,z+Math.sin(b)*r2],[x+Math.cos(a)*r1,y,z+Math.sin(a)*r2],col,false)}}
 append(mesh,fn){let d=mesh.data;for(let i=0;i<d.length;i+=6){let p=fn([d[i],d[i+1],d[i+2]]);this.data.push(...p,d[i+3],d[i+4],d[i+5])}}
}
function cameraBasis(pos,target){let forward=V.unit(V.sub(target,pos)),right=V.unit(V.cross([0,1,0],forward));if(Math.hypot(...right)<.01)right=[1,0,0];return {pos,forward,right,up:V.cross(forward,right)}}
class Renderer{
 constructor(canvas){this.canvas=canvas;this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true});this.staticData=[];this.pixel=false;this.fog=[.69,.79,.82];if(!this.gl){this.ctx=canvas.getContext('2d');return}this.initGL();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true});canvas.addEventListener('webglcontextrestored',()=>{this.initGL();this.setStatic({data:this.staticData});this.lost=false;this.needsDraw=true});}
 initGL(){let gl=this.gl;
 const vs='attribute vec3 aPos;attribute vec3 aCol;uniform vec3 eye,fw,rt,up;uniform float aspect,f;varying mediump vec3 col;varying mediump float dep;void main(){vec3 r=aPos-eye;float z=dot(r,fw);dep=z;col=aCol;gl_Position=vec4(dot(r,rt)*f/aspect,dot(r,up)*f,1.0035061*z-0.5610,z);}';
 const fs='precision mediump float;varying mediump vec3 col;varying mediump float dep;uniform vec3 fog;void main(){float a=smoothstep(52.0,145.0,dep);gl_FragColor=vec4(mix(col,fog,a),1.0);}';
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}let pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vs));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);this.pr=pr;this.a=gl.getAttribLocation(pr,'aPos');this.c=gl.getAttribLocation(pr,'aCol');this.u={};for(let k of ['eye','fw','rt','up','aspect','f','fog'])this.u[k]=gl.getUniformLocation(pr,k);this.sbuf=gl.createBuffer();this.dbuf=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enableVertexAttribArray(this.a);gl.enableVertexAttribArray(this.c);
 }
 resize(pixel){let b=this.canvas.getBoundingClientRect(),ratio=pixel?.43:!this.gl?Math.min(.62,640/Math.max(b.width,b.height)):Math.min(1.25,devicePixelRatio||1),w=Math.max(200,Math.round(b.width*ratio)),h=Math.max(150,Math.round(b.height*ratio));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}this.canvas.classList.toggle('pixel',pixel);this.pixel=pixel}
 setStatic(mesh){this.staticData=mesh.data;if(this.gl){let gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.sbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW)}}
 draw(cam,dynamic){if(this.lost)return;this.needsDraw=false;const {canvas,gl}=this;let aspect=canvas.width/canvas.height,f=1/Math.tan(Math.PI/5.7);if(gl){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...this.fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.pr);for(let [k,v] of [['eye',cam.pos],['fw',cam.forward],['rt',cam.right],['up',cam.up],['fog',this.fog]])gl.uniform3fv(this.u[k],v);gl.uniform1f(this.u.aspect,aspect);gl.uniform1f(this.u.f,f);
 const draw=(buf,count)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(this.a,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.c,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,count)};draw(this.sbuf,this.staticData.length/6);gl.bindBuffer(gl.ARRAY_BUFFER,this.dbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dynamic.data),gl.DYNAMIC_DRAW);draw(this.dbuf,dynamic.data.length/6);return}
 // Software 3D rasterizer with a genuine per-pixel depth buffer. Painter's
 // sorting cannot resolve intersections between ramps, wheels and the rider.
 let ctx=this.ctx,w=canvas.width,h=canvas.height,N=w*h;
 if(!this.software||this.software.w!==w||this.software.h!==h){let img=ctx.createImageData(w,h);this.software={w,h,img,color:new Uint32Array(img.data.buffer),depth:new Float32Array(N)}}
 const sw=this.software,colors=sw.color,depth=sw.depth,pack=(r,g,b)=>(255<<24)|(b<<16)|(g<<8)|r;
 colors.fill(pack(...this.fog.map(v=>Math.round(v*255))));depth.fill(0);
 const fx=f*h/2,ox=w*.5,oy=h*.5,near=.28,far=160;
 function raster(a,b,c,col){
  let ax=ox+a[0]*fx/a[2],ay=oy-a[1]*fx/a[2],bx=ox+b[0]*fx/b[2],by=oy-b[1]*fx/b[2],cx=ox+c[0]*fx/c[2],cy=oy-c[1]*fx/c[2];
  let minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),maxX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),minY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));if(minX>maxX||minY>maxY)return;
  let area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.00001)return;let inv=1/area,qa=1/a[2],qb=1/b[2],qc=1/c[2];
  let uX=(by-cy)*inv,uY=(cx-bx)*inv,vX=(cy-ay)*inv,vY=(ax-cx)*inv;
  let u0=((bx-(minX+.5))*(cy-(minY+.5))-(by-(minY+.5))*(cx-(minX+.5)))*inv;
  let v0=((cx-(minX+.5))*(ay-(minY+.5))-(cy-(minY+.5))*(ax-(minX+.5)))*inv;
  for(let y=minY;y<=maxY;y++){let u=u0+(y-minY)*uY,v=v0+(y-minY)*vY,idx=y*w+minX;for(let x=minX;x<=maxX;x++,idx++,u+=uX,v+=vX){let q=1-u-v;if(u>=-1e-5&&v>=-1e-5&&q>=-1e-5){let z=u*qa+v*qb+q*qc;if(z>=depth[idx]){depth[idx]=z;colors[idx]=col}}}}
 }
 function clipPlane(p,limit,lower){let out=[];for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length],ai=lower?a[2]>=limit:a[2]<=limit,bi=lower?b[2]>=limit:b[2]<=limit;if(ai)out.push(a);if(ai!==bi){let t=(limit-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,limit])}}return out}
 const emit=data=>{let rt=cam.right,up=cam.up,fw=cam.forward,eye=cam.pos;for(let i=0;i<data.length;i+=18){let p=[];for(let j=0;j<3;j++){let k=i+j*6,x=data[k]-eye[0],y=data[k+1]-eye[1],z=data[k+2]-eye[2];p.push([x*rt[0]+y*rt[1]+z*rt[2],x*up[0]+y*up[1]+z*up[2],x*fw[0]+y*fw[1]+z*fw[2]])}
  if(p.every(v=>v[2]<near)||p.every(v=>v[2]>far))continue;
  if(p.some(v=>v[2]<near))p=clipPlane(p,near,true);if(p.some(v=>v[2]>far))p=clipPlane(p,far,false);if(p.length<3)continue;
  let d=p.reduce((sum,v)=>sum+v[2],0)/p.length,t=Math.max(0,Math.min(1,(d-52)/93));t=t*t*(3-2*t);let c=pack(...[0,1,2].map(j=>Math.round((data[i+3+j]*(1-t)+this.fog[j]*t)*255)));
  for(let j=1;j<p.length-1;j++)raster(p[0],p[j],p[j+1],c)
 }};
 emit(this.staticData);emit(dynamic.data);ctx.putImageData(sw.img,0,0);

 }
}
