(function(){
"use strict";
const data=window.SceneData, CELL=152,sceneCache=new WeakMap(),spriteCache=new Map();
function canvas(w=96,h=w){let c=document.createElement("canvas");c.width=w;c.height=h;return c}
function path(g,pts,fill,stroke,width=1.5){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
function rr(g,x,y,w,h,r,fill,stroke,lw=1.5){if(w<=0||h<=0)return;g.beginPath();g.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function ellipse(g,x,y,a,b,color,stroke,w=1.5){g.beginPath();g.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,Math.PI*2);if(color){g.fillStyle=color;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function line(g,x,y,X,Y,c,w=2){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.stroke()}
function linear(g,x,y,X,Y,stops){let v=g.createLinearGradient(x,y,X,Y);stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));return v}
function radial(g,x,y,a,stops){let v=g.createRadialGradient(x-a*.28,y-a*.3,1,x,y,a);stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));return v}
function seeded(seed){let a=seed>>>0;return()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}}
const roomTints=["#e9be80","#78b2a4","#c997a6","#a9ba71","#91afc3"];
const terrainBase={wood:"#d7bc91",darkwood:"#bfa07c",carpet:"#c6b39d",tile:"#ddd7ca",stone:"#c7ccbd",marble:"#ddd9d0",brick:"#c49f85",grass:"#b6c78b",green:"#a8c886",gravel:"#c5b7a0",asphalt:"#b5bcb8",paving:"#ccc8b4",concrete:"#c6c7bf",sand:"#dfc89b",rubber:"#b5bdc3",court:"#c8b38c",deck:"#c8a681",dirt:"#c0ad89"};
const outdoor=new Set(["grass","green","gravel","asphalt","paving","sand","deck","dirt","brick"]);
function terrainColor(terrain,k){let b=terrainBase[terrain]||terrainBase.wood,t=roomTints[k%5];let a=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16)),d=[1,3,5].map(i=>parseInt(t.slice(i,i+2),16));let factor=["grass","green","sand","dirt"].includes(terrain)?.16:.22;return "#"+a.map((v,i)=>Math.round(v*(1-factor)+d[i]*factor).toString(16).padStart(2,"0")).join("")}
function floorTexture(g,terrain,k,N,seed){
 const rng=seeded(seed+k*91+17),C=CELL,sz=N*C,base=terrainColor(terrain,k);
 g.fillStyle=base;g.fillRect(0,0,sz,sz);
 if(["wood","darkwood","deck"].includes(terrain)){
  let step=terrain==="deck"?29:30;
  for(let y=-step;y<sz;y+=step){let off=Math.floor(rng()*150);for(let x=-off;x<sz;x+=140+Math.floor(rng()*120)){let w=145+Math.floor(rng()*110);g.fillStyle=rng()<.5?"#5b381a09":"#ffffff18";g.fillRect(x,y,w,step);line(g,x,y+1,x+w,y+1,"#fff8de35",1.4);line(g,x,y+step-1,x+w,y+step-1,"#65472d33",1);line(g,x,y,x,y+step,"#65472d33",1);for(let i=0;i<3;i++){let gy=y+5+rng()*(step-10),gx=x+rng()*w*.55;g.beginPath();g.moveTo(gx,gy);g.bezierCurveTo(gx+20,gy-2,gx+45,gy+3,Math.min(x+w,gx+60),gy);g.strokeStyle="#694c3621";g.lineWidth=1;g.stroke()}}}
 }else if(["tile","stone","marble","paving","brick"].includes(terrain)){
  let w=terrain==="brick"?55:terrain==="paving"?76:terrain==="marble"?76:50,h=terrain==="brick"?27:76;
  for(let y=-h;y<sz;y+=h){let off=(terrain==="brick"||terrain==="paving")&&Math.floor(y/h)%2===0?w/2:0;for(let x=-w-off;x<sz;x+=w){g.fillStyle=rng()<.5?"#ffffff17":"#6058430b";g.fillRect(x+1,y+1,w-2,h-2);g.strokeStyle="#58625629";g.lineWidth=1;g.strokeRect(x,y,w,h);line(g,x+2,y+2,x+w-2,y+2,"#ffffff42",1);if(terrain==="marble"){g.beginPath();g.moveTo(x+3,y+h*.7);g.bezierCurveTo(x+w*.4,y+h*.2,x+w*.6,y+h*.9,x+w-3,y+h*.3);g.strokeStyle="#7d81721c";g.stroke()}}}
 }else if(terrain==="grass"||terrain==="green"){
  if(terrain==="green")for(let x=0;x<sz;x+=C*.8){g.fillStyle=Math.floor(x/(C*.8))%2?"#4d742e0a":"#ffffff0d";g.fillRect(x,0,C*.8,sz)}
  for(let i=0;i<N*N*115;i++){let x=rng()*sz,y=rng()*sz;g.fillStyle=rng()<.5?"#315e2620":"#f0f5bd35";g.fillRect(x,y,1+rng()*4,1+rng()*3);if(i%8===0){line(g,x,y,x-2,y-4,"#426f302b",1);line(g,x,y,x+2,y-6,"#426f302b",1)}}
 }else if(terrain==="sand"||terrain==="gravel"||terrain==="dirt"||terrain==="concrete"||terrain==="asphalt"){
  let cols=terrain==="sand"?["#ac825c29","#fff8d955"]:["#555b4d1c","#ffffff35"];for(let i=0;i<N*N*145;i++){let x=rng()*sz,y=rng()*sz;ellipse(g,x,y,.45+rng()*2,.6+rng()*1.4,cols[i%2])}
  if(terrain==="sand")for(let i=0;i<sz;i+=45){g.beginPath();g.moveTo(0,i);g.bezierCurveTo(sz*.33,i-8,sz*.7,i+14,sz,i+1);g.strokeStyle="#9f81541a";g.lineWidth=1.6;g.stroke()}
  if(terrain==="asphalt"){g.strokeStyle="#f5eed4aa";g.lineWidth=3;g.setLineDash([22,18]);g.beginPath();g.moveTo(sz*.5,0);g.lineTo(sz*.5,sz);g.stroke();g.setLineDash([])}
 }else if(terrain==="carpet"||terrain==="rubber"){
  for(let i=0;i<N*N*180;i++){let x=rng()*sz,y=rng()*sz;line(g,x,y,x+1.5,y+2.5,i%2?"#ffffff28":"#49483720",.8)}
 }else if(terrain==="court"){for(let x=0;x<sz;x+=17)line(g,x,0,x,sz,"#694b2d1c",1);g.strokeStyle="#f5ecd29c";g.lineWidth=4;g.strokeRect(C*.7,C*.7,sz-C*1.4,sz-C*1.4);g.beginPath();g.arc(sz/2,sz/2,C*.73,0,Math.PI*2);g.stroke()}
}
function drawObject(g,type,x,y,w,h,variant=0){
 if(type==="floor")return;
 const s=Math.min(w,h)/100,vert=h>w*1.1,W=(vert?h:w)/s,H=(vert?w:h)/s,cx=W/2,cy=H/2;
 g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.translate(x+w/2,y+h/2);if(vert)g.rotate(Math.PI/2);g.scale(s,s);g.translate(-W/2,-H/2);
 const rng=seeded(variant*719+type.split("").reduce((a,b)=>a+b.charCodeAt(0),0));
 const palettes=[["#b8824d","#895b36","#e6bb7c"],["#9c754e","#674a30","#d6b590"],["#ba9263","#7a5738","#e9c899"],["#9a7758","#5e4733","#c6a583"]];
 let [wood,dark,light]=palettes[variant%4],fabric=["#7b9c96","#c17661","#929b59","#b18ca3","#d19d59","#83a2bf"][variant%6],ink="#3d443b";
 const box=(X,Y,A,B,R,F,S=ink,l=1.4)=>rr(g,X,Y,A,B,R,F,S,l);
 const oval=(X,Y,A,B,F,S,l)=>ellipse(g,X,Y,A,B,F,S,l);
 const shadow=(X,Y,A,B,R=4)=>{g.save();g.fillStyle="#1d2b2540";g.shadowColor="#17282046";g.shadowBlur=4;g.shadowOffsetX=2.5;g.shadowOffsetY=4;rr(g,X+2,Y+2,A,B,R,"#182a2729");g.restore()};
 const ovalShadow=(X,Y,A,B)=>{g.save();g.shadowColor="#13221e35";g.shadowBlur=4;g.shadowOffsetX=3;g.shadowOffsetY=4;oval(X+2,Y+3,A,B,"#182a2730");g.restore()};
 const grad=(A,B,C,D,E)=>linear(g,0,A,0,B,[C,D,E]);
 const woody=()=>grad(8,94,light,wood,dark);
 const inner=(X,Y,A,B,R=4)=>box(X,Y,A,B,R,grad(Y,Y+B,"#fff9e651", "#fff6db13","#463a252a"),null);
 const planks=(X,Y,A,B,count=5)=>{for(let i=1;i<count;i++){let yy=Y+B*i/count;line(g,X,yy,X+A,yy,"#4d392a40",1.1);line(g,X,yy+1,X+A,yy+1,"#fff5db29",.9)}};
 const metal=()=>grad(12,88,"#d9e0dc","#8c9993","#5c6a66");
 const leaf=(X,Y,A,B,F)=>oval(X,Y,A,B,F);
 const glass=()=>grad(13,85,"#c9e4de","#73a4a6","#3a717b");
 let X=11,Y=16,A=W-22,B=68;
 switch(type){
 case "rug":case "blanket":case "towel":case "mat":{
  let margin=type==="mat"?14:9;X=margin;Y=type==="towel"?19:13;A=W-2*margin;B=100-2*Y;
  let palette=type==="mat"?["#557d87","#779e9d","#a9c3b7"]:type==="towel"?["#c56b58","#f1d5a5","#d99d61"]:type==="blanket"?["#7b9c70","#e7e2bd","#b5c99e"]:["#93594a","#e9c995","#bd8767"];
  shadow(X,Y,A,B,4);box(X,Y,A,B,4,palette[0],"#6c544044");box(X+4,Y+4,A-8,B-8,3,palette[1],null);box(X+8,Y+8,A-16,B-16,2,palette[2],null);
  if(type==="rug"){for(let i=0;i<Math.floor(A/35);i++){let xx=X+18+i*(A-36)/Math.max(1,Math.floor(A/35)-1);path(g,[[xx,Y+15],[xx+13,cy],[xx,Y+B-15],[xx-13,cy]],palette[0],palette[1],1.2);path(g,[[xx,Y+24],[xx+6,cy],[xx,Y+B-24],[xx-6,cy]],palette[1],null)}}
  else if(type==="blanket"){g.fillStyle="#4e805d48";for(let xx=X+8;xx<X+A-6;xx+=12)g.fillRect(xx,Y+8,5,B-16);g.fillStyle="#f6f1d44a";for(let yy=Y+8;yy<Y+B-6;yy+=12)g.fillRect(X+8,yy,A-16,4)}
  else if(type==="towel"){g.fillStyle="#fff5d799";for(let xx=X+12;xx<X+A-10;xx+=16)g.fillRect(xx,Y+8,5,B-16)}
  else{for(let yy=Y+12;yy<Y+B-8;yy+=5)line(g,X+10,yy,X+A-10,yy,"#ffffff21",.9)}
  if(type!=="mat")for(let j=0;j<B;j+=4){line(g,X-3,Y+j,X+1,Y+j,palette[1],1.1);line(g,X+A-1,Y+j,X+A+3,Y+j,palette[1],1.1)}
  break}
 case "chair":{
  ovalShadow(cx,49,30,32);box(cx-29,17,58,70,10,dark,"#493c2c");box(cx-23,26,46,50,8,grad(24,78,"#f1e5c9",fabric,"#4b5c52"),dark);box(cx-30,16,60,15,5,woody(),dark);box(cx-30,30,8,37,3,light,dark);box(cx+22,30,8,37,3,wood,dark);box(cx-18,33,36,36,6,null,"#fff6d679",1);break}
 case "stool":{
  ovalShadow(cx,cy,28,28);oval(cx,cy+2,29,29,dark,"#4c3c2c");oval(cx,cy-1,26,26,radial(g,cx,cy,28,[light,wood,dark]),dark);oval(cx,cy-1,21,21,null,"#eed0a36e",1.3);for(let a=0;a<Math.PI*2;a+=Math.PI/3)oval(cx+Math.cos(a)*23,cy+Math.sin(a)*23,1.8,1.8,"#6e5239");break}
 case "bench":{
  X=9;Y=29;A=W-18;B=43;shadow(X,Y,A,B);box(X,Y,A,B,5,dark,ink);box(X+3,Y+4,A-6,B-8,3,woody(),dark);planks(X+4,Y+4,A-8,B-8,4);box(X+1,Y+1,A-2,9,3,light,dark);for(let xx of [X+8,X+A-14])box(xx,Y-4,6,B+9,2,metal(),ink);break}
 case "cushion":{
  ovalShadow(cx,cy,31,27);box(cx-31,cy-27,62,54,16,radial(g,cx,cy,34,["#f3dfba",fabric,"#5c6658"]),ink);box(cx-25,cy-21,50,42,14,null,"#fff9d89c",1.2);for(let a=0;a<Math.PI*2;a+=Math.PI/2)line(g,cx+Math.cos(a)*11,cy+Math.sin(a)*11,cx+Math.cos(a)*23,cy+Math.sin(a)*23,"#564e4440",1);oval(cx,cy,3,3,"#e4cc9d");break}
 case "stepping":{
  ovalShadow(cx,cy,34,26);box(cx-29,cy-23,58,46,14,radial(g,cx,cy,36,["#f0eee0","#c0c9b9","#899b8c"]),"#788e7f",1.7);box(cx-24,cy-18,48,36,11,null,"#ecf3df9c",1.6);line(g,cx-15,cy-7,cx+14,cy-10,"#fffdf1a5",2);break}
 case "tee":{
  for(let xx of [cx-24,cx+24]){ovalShadow(xx,cy,9,9);oval(xx,cy,10,10,radial(g,xx,cy,10,["#fff1cd","#d29545","#875a2e"]),"#7c6339");oval(xx,cy,3,3,"#fff9da")}line(g,cx-13,cy,cx+13,cy,"#f6f2d1bb",1.6);break}
 case "table":case "desk":case "computer":case "workbench":case "counter":{
  X=8;Y=16;A=W-16;B=68;shadow(X,Y,A,B,6);
  box(X,Y,A,B,7,dark,"#43392d");box(X+3,Y+3,A-6,B-7,5,type==="counter"?grad(Y,Y+B,"#ebe4c9","#bfbbaa","#848b7e"):woody(),dark);box(X+7,Y+7,A-14,B-14,4,null,"#f5d9ad7d");planks(X+7,Y+9,A-14,B-18,type==="counter"?2:4);
  if(type==="table"){let px=cx+W*.1;oval(px,cy-6,10,10,"#f2e9d4","#958775");oval(px,cy-6,6,6,"#8b6444");oval(px+8,cy-7,3,4,null,"#e9e3d1",2);box(cx-W*.18,cy+8,17,11,1,"#b45c4d",dark)}
  if(type==="desk"){box(cx-19,Y+10,30,34,2,"#f5e5c3","#8a846d");for(let j=0;j<6;j++)line(g,cx-14,Y+16+j*4,cx+6,Y+16+j*4,"#a99d83",.9);box(cx+19,Y+15,15,22,2,"#9c7055",dark);line(g,cx+13,Y+8,cx+24,Y+38,"#577c70",2.8);oval(cx+W*.2,cy+16,7,7,"#eee1c4","#867b63");oval(cx+W*.2,cy+16,4,4,"#805b3f")}
  if(type==="computer"){box(cx+W*.12-12,Y+10,25,15,2,"#e6e4d6","#8f948b");for(let j=0;j<3;j++)line(g,cx+W*.12-9,Y+13+j*3,cx+W*.12+9,Y+13+j*3,"#8c978f",.8);box(cx-24,Y+10,33,21,3,"#34443f","#242e2b");box(cx-21,Y+12,27,15,2,glass(),null);box(cx-15,Y+34,17,7,2,"#54635b",ink);box(cx-20,Y+43,29,10,2,"#d8ddd3","#646e65");for(let j=0;j<7;j++)line(g,cx-17+j*4,Y+45,cx-17+j*4,Y+51,"#8b958b",.6)}
  if(type==="workbench"){for(let j=0;j<3;j++){let xx=X+12+j*15;line(g,xx,Y+14,xx+20,Y+31,"#4b5350",4);line(g,xx+13,Y+25,xx+20,Y+31,"#b75736",6)}box(X+A-35,Y+10,24,30,3,"#687f77",ink);oval(X+A-23,Y+24,8,9,"#cfbaa3",ink)}
  if(type==="counter"){box(X+11,Y+12,A*.32,32,3,"#b9986b","#7e6b4c");for(let i=0;i<3;i++)oval(X+18+i*7,Y+22,4,4,["#c46b4d","#79955e","#d4ad57"][i],null);oval(X+A-22,cy,11,11,"#f7ebcf","#8e9386");oval(X+A-22,cy,8,8,"#c9bda0");line(g,X+A-14,cy+8,X+A-7,cy+16,"#788a7e",2)}
  break}
 case "sofa":{
  X=7;Y=15;A=W-14;B=70;shadow(X,Y,A,B,8);box(X,Y,A,B,9,grad(Y,Y+B,"#e1cfae",fabric,"#485a53"),ink);box(X+6,Y+8,A-12,17,5,fabric,ink);for(let i=0;i<(W>130?3:2);i++){let count=W>130?3:2,ww=(A-23)/count;box(X+10+i*ww,Y+29,ww-3,30,7,grad(Y+29,Y+59,"#f5e0c4",fabric,"#7a7864"),"#55655a");box(X+13+i*ww,Y+33,ww-9,23,5,null,"#fff1cf5b",1)}box(X+3,Y+21,10,45,4,fabric,ink);box(X+A-13,Y+21,10,45,4,fabric,ink);break}
 case "bed":{
  X=9;Y=13;A=W-18;B=74;shadow(X,Y,A,B);box(X,Y,A,B,5,woody(),dark);box(X+5,Y+5,A-10,B-10,5,"#f5e8cf","#756e59");box(X+7,Y+8,Math.min(32,A*.28),B-16,6,grad(Y,Y+B,"#fff9e9","#e9d7bc","#cabda5"),"#b8a68e");box(X+Math.min(38,A*.35),Y+6,A-Math.min(44,A*.42),B-12,4,fabric,ink);for(let yy=Y+11;yy<Y+B-8;yy+=10)line(g,X+A*.46,yy,X+A-9,yy,"#ffffff24",1);box(X+2,Y+1,5,B-2,3,light,dark);break}
 case "shelf":case "cabinet":case "locker":case "weights":case "ballrack":{
  X=8;Y=14;A=W-16;B=72;shadow(X,Y,A,B);box(X,Y,A,B,4,type==="locker"?metal():woody(),ink);box(X+5,Y+5,A-10,B-10,3,"#4a473c",ink);
  if(type==="shelf"){let colors=["#c37056","#8ca498","#d1b369","#a584a7","#c6c4a6"];for(let yy of [Y+8,Y+39]){for(let xx=X+8;xx<X+A-9;xx+=8){let hh=17+rng()*9;box(xx,yy+25-hh,6,hh,1,colors[Math.floor(rng()*colors.length)],"#433c30",.7);line(g,xx+1,yy+23,xx+5,yy+23,"#fff6d6",.8)}line(g,X+5,yy+27,X+A-5,yy+27,light,4)}}
  else if(type==="cabinet"||type==="locker"){let count=Math.max(2,Math.round(A/34));for(let i=0;i<count;i++){let ww=(A-12)/count,xx=X+6+i*ww;box(xx,Y+7,ww-2,B-14,3,type==="locker"?metal():wood,ink);box(xx+3,Y+10,ww-8,B-20,2,null,"#fff5d92f");for(let j=0;j<3&&type==="locker";j++)line(g,xx+5,Y+14+j*3,xx+ww-7,Y+14+j*3,"#4a5c56",1);oval(xx+ww-7,cy,2,3,"#dbc58e")}}
  else {for(let xx=X+13;xx<X+A-9;xx+=17){if(type==="ballrack"){for(let yy of [Y+20,Y+48]){oval(xx,yy,7.5,7.5,radial(g,xx,yy,8,["#ffe2af","#ca8142","#754732"]),ink);line(g,xx-6,yy,xx+6,yy,"#694e33",1)}}else for(let yy of [Y+19,Y+46]){line(g,xx-6,yy,xx+6,yy,"#c1c7b9",3);box(xx-8,yy-6,5,12,2,"#66766f",ink);box(xx+3,yy-6,5,12,2,"#66766f",ink)}}}
  break}
 case "sink":case "stove":case "fridge":case "oven":{
  shadow(X,Y,A,B);box(X,Y,A,B,5,metal(),ink);box(X+4,Y+4,A-8,B-8,3,"#d0d6ca","#7e8880");
  if(type==="sink"){box(X+9,Y+12,A-18,B-24,8,grad(20,80,"#506763","#9caeaa","#394f4c"),ink);box(X+13,Y+16,A-26,B-32,6,null,"#b7d1c2",1.3);oval(cx,cy+9,4,4,"#4c5956",ink);line(g,cx,Y+2,cx,Y+17,"#e8f2e7",4);line(g,cx,Y+17,cx+8,Y+17,"#e8f2e7",4)}
  if(type==="stove"){for(let xx of [X+A*.27,X+A*.73])for(let yy of [Y+19,Y+B-19]){oval(xx,yy,11,11,"#414c47",ink);oval(xx,yy,8,8,null,"#aeb8ad",1.2);oval(xx,yy,4,4,null,"#aeb8ad",1)}}
  if(type==="fridge"){box(X+6,Y+7,A-12,B*.32,3,metal(),ink);box(X+6,Y+B*.39,A-12,B*.51,3,metal(),ink);box(X+A-17,Y+12,5,13,2,"#657f76");box(X+A-17,Y+B*.48,5,25,2,"#657f76")}
  if(type==="oven"){box(X+6,Y+7,A-12,B-14,7,"#ac7960",ink);box(X+14,Y+15,A-28,B-30,5,"#3c3830","#ead4aa");oval(cx,cy,12,12,"#e2b574","#644b32");for(let a=0;a<7;a++){let z=a*Math.PI*2/7;oval(cx+Math.cos(z)*7,cy+Math.sin(z)*7,2.5,2.5,"#aa5a3e")}}
  break}
 case "plant":case "tree":case "hedge":case "flower":{
  if(type==="plant"){ovalShadow(cx,cy,27,27);oval(cx,cy,23,23,radial(g,cx,cy,24,["#d9a573","#a46e4d","#674831"]),dark);oval(cx,cy,18,18,"#4b4932");for(let i=0;i<9;i++){let a=i*Math.PI*2/9;g.save();g.translate(cx,cy);g.rotate(a);oval(0,-14,7,18,radial(g,0,-14,18,["#a7bd6b","#5f8d4c","#315e40"]),"#426d43",.7);line(g,0,-3,0,-26,"#d1d69e7c",1);g.restore()}}
  else if(type==="tree"){ovalShadow(cx,cy,37,35);oval(cx+3,cy+3,33,31,"#416341");for(let i=0;i<12;i++){let a=i*Math.PI*2/12,r=13+rng()*9;let xx=cx+Math.cos(a)*r,yy=cy+Math.sin(a)*r;oval(xx,yy,16+rng()*5,14+rng()*5,radial(g,xx,yy,22,["#b7c879","#739c50","#3e7045"]),"#466b3b",.65)}oval(cx-3,cy-4,16,16,radial(g,cx,cy,19,["#bfcf81","#81a459","#507945"]));for(let j=0;j<19;j++){let a=rng()*Math.PI*2,r=rng()*28;oval(cx+Math.cos(a)*r,cy+Math.sin(a)*r,1.5,1.5,"#d9e4a27b")}}
  else {X=8;Y=17;A=W-16;B=66;shadow(X,Y,A,B,10);box(X,Y,A,B,10,type==="flower"?"#886348":"#47683b","#567048");for(let i=0;i<Math.floor(A/12);i++){let xx=X+8+i*12;for(let yy of [Y+15,Y+33,Y+49]){oval(xx,yy,9+rng()*3,9+rng()*2,radial(g,xx,yy,11,["#a7be75","#65964e","#3a6e40"]));if(type==="flower"){let col=["#efb770","#d97d8c","#f5e9ae","#b6bddf"][Math.floor(rng()*4)];for(let a=0;a<5;a++){let z=a*Math.PI*2/5;oval(xx+Math.cos(z)*4,yy+Math.sin(z)*4,3,3,col)}oval(xx,yy,2,2,"#dd9e50")}}}}
  break}
 case "pond":case "fountain":case "bunker":{
  X=9;Y=15;A=W-18;B=70;ovalShadow(cx,cy,A/2,B/2);oval(cx,cy,A/2,B/2,type==="bunker"?"#a68b5d":"#768d81","#687d70",2);oval(cx,cy,A/2-5,B/2-5,type==="bunker"?radial(g,cx,cy,A/2,["#f7e4af","#d9bd80","#b3945e"]):radial(g,cx,cy,A/2,["#b8e1de","#79b4b8","#437d8a"]));
  if(type==="bunker"){for(let i=0;i<40;i++)oval(cx+(rng()-.5)*A*.68,cy+(rng()-.5)*B*.7,1,1,"#9a7d5155");for(let i=0;i<3;i++)line(g,cx-A*.2,cy-8+i*7,cx+A*.2,cy-11+i*7,"#fff0bb81",1)}
  else{for(let i=0;i<6;i++){let xx=cx+(rng()-.5)*A*.5,yy=cy+(rng()-.5)*B*.55;oval(xx,yy,8+rng()*10,3,null,"#e8ffff75",1)}if(type==="fountain"){oval(cx,cy,15,15,"#cdd4bd","#788b81");oval(cx,cy,10,10,"#8ac2c4","#779b96");for(let i=0;i<8;i++){let a=i*Math.PI/4;line(g,cx,cy,cx+Math.cos(a)*20,cy+Math.sin(a)*20,"#e2ffff9f",1.4)}}else for(let i=0;i<3;i++){let xx=X+12+i*12,yy=cy+B*.3;oval(xx,yy,5,4,"#6c9d63","#526e44");if(i===0)oval(xx,yy,2,2,"#edd5a1")}}
  break}
 case "rock":case "statue":case "sculpture":{
  ovalShadow(cx,cy,30,27);if(type==="rock"){let pts=[[cx-29,cy+6],[cx-19,cy-19],[cx+5,cy-26],[cx+26,cy-9],[cx+30,cy+15],[cx+8,cy+26],[cx-18,cy+22]];path(g,pts,grad(20,80,"#d7d9c8","#929b8f","#5f7068"),"#647169");path(g,[[cx-19,cy-19],[cx+5,cy-26],[cx+11,cy-4],[cx-10,cy+9],[cx-29,cy+6]],"#c6c8b8","#a0a89c");path(g,[[cx+11,cy-4],[cx+26,cy-9],[cx+30,cy+15],[cx+8,cy+26]],"#75857b",null)}
  else{box(cx-25,cy-25,50,50,5,metal(),ink);box(cx-20,cy-20,40,40,4,"#b1b9a4","#67776c");if(type==="statue"){oval(cx,cy+4,15,17,radial(g,cx,cy,18,["#d9c4a0","#989778","#596e60"]),ink);oval(cx-11,cy+4,6,12,"#8f977d",ink);oval(cx+11,cy+4,6,12,"#8f977d",ink);oval(cx,cy-8,9,10,"#b6ae8e",ink);oval(cx,cy-4,5,4,"#d0be99",null)}else{path(g,[[cx-13,cy+14],[cx-5,cy-17],[cx+9,cy-8],[cx+14,cy+12]],"#b97a61","#764d42");path(g,[[cx-13,cy+14],[cx-5,cy-17],[cx,cy+4]],"#e1b18a",null);path(g,[[cx,cy+4],[cx+9,cy-8],[cx+14,cy+12]],"#805c51",null)}}
  break}
 case "lamp":case "bin":case "barrel":case "basket":{
  ovalShadow(cx,cy,26,26);
  if(type==="lamp"){oval(cx,cy,24,24,dark,ink);oval(cx,cy,22,22,radial(g,cx,cy,24,["#fff6cb","#ebc574","#aa8351"]),dark);for(let i=0;i<12;i++){let a=i*Math.PI/6;line(g,cx+Math.cos(a)*6,cy+Math.sin(a)*6,cx+Math.cos(a)*19,cy+Math.sin(a)*19,"#9d794c6a",1)}oval(cx,cy,5,5,"#bb9259")}
  else {oval(cx,cy,25,25,type==="bin"?metal():woody(),ink);oval(cx,cy,20,20,type==="bin"?"#485d55":type==="basket"?"#9a7044":"#b68a54",ink);for(let i=0;i<8;i++){let a=i*Math.PI/4;line(g,cx+Math.cos(a)*19,cy+Math.sin(a)*19,cx+Math.cos(a)*24,cy+Math.sin(a)*24,"#d8c7a4",1.4)}if(type==="basket")for(let j=-10;j<=10;j+=7)line(g,cx-13,cy+j,cx+13,cy+j,"#e6b879",1.8);else if(type==="bin"){line(g,cx-13,cy-4,cx+13,cy-4,"#b7c8bb",3)}else oval(cx,cy,4,4,"#754f32")}
  break}
 case "sign":case "stand":case "easel":case "microscope":case "telescope":case "guitar":{
  ovalShadow(cx,cy,25,24);box(cx-20,cy+12,40,7,3,dark,ink);line(g,cx,cy+16,cx,cy-11,"#52635c",4);
  if(type==="sign"){box(cx-25,cy-22,50,27,4,"#e8d9aa","#5c6d61");line(g,cx-14,cy-9,cx+14,cy-9,"#607565",3);path(g,[[cx+8,cy-15],[cx+16,cy-9],[cx+8,cy-3]],"#607565")}
  if(type==="stand"){box(cx-24,cy-25,48,30,3,"#3e5651",ink);box(cx-20,cy-22,40,24,2,"#f0e8d0","#918b77");line(g,cx,cy-22,cx,cy+2,"#a49c86",1);for(let i=0;i<3;i++)line(g,cx-16,cy-17+i*4,cx+16,cy-17+i*4,"#758276",.8)}
  if(type==="easel"){box(cx-23,cy-25,46,36,3,wood,dark);box(cx-19,cy-21,38,28,2,"#efe2bd",ink);path(g,[[cx-17,cy+3],[cx-7,cy-13],[cx+1,cy+1],[cx+8,cy-7],[cx+17,cy+3]],"#6f9b75");oval(cx+9,cy-15,5,5,"#d69b55")}
  if(type==="microscope"){box(cx-23,cy+3,46,15,4,"#b2c7bd",ink);box(cx-7,cy-23,14,31,4,metal(),ink);box(cx-11,cy-27,22,9,3,"#536d64",ink);oval(cx+10,cy+1,8,5,"#dce0cc",ink)}
  if(type==="telescope"){g.save();g.translate(cx,cy);g.rotate(-.35);box(-12,-33,24,63,7,metal(),ink);oval(0,-28,10,6,"#244e55",ink);box(-9,19,18,8,3,"#49635e");g.restore()}
  if(type==="guitar"){g.save();g.translate(cx,cy);g.rotate(.23);oval(0,13,15,19,radial(g,0,13,19,[light,wood,dark]),ink);oval(0,3,11,12,wood,ink);box(-4,-26,8,32,2,dark,ink);box(-7,-30,14,9,2,wood,dark);oval(0,11,5,5,"#493a2b");for(let i=-2;i<=2;i+=2)line(g,i,-25,i,22,"#e6d8ac",.7);g.restore()}
  break}
 case "piano":{
  X=7;Y=13;A=W-14;B=74;shadow(X,Y,A,B,7);box(X,Y,A,B,7,grad(12,87,"#556058","#303e37","#1d2926"),"#202d29",2);box(X+5,Y+5,A-10,B*.58,5,grad(Y,Y+B,"#68756b","#394c40","#24362f"),"#1a3029");line(g,X+9,Y+10,X+A-10,Y+10,"#bcc8a770",2);box(X+8,Y+B*.48,A-16,13,3,wood,dark);
  box(X+6,Y+B*.66,A-12,B*.27,2,"#f5efdc","#6f7769");
  let count=Math.max(9,Math.floor((A-12)/5)),kw=(A-12)/count;for(let i=0;i<count;i++){line(g,X+6+i*kw,Y+B*.66,X+6+i*kw,Y+B*.92,"#9a9b89",.7);if(i%7!==2&&i%7!==6&&i<count-1)box(X+6+i*kw+kw*.65,Y+B*.66,kw*.7,B*.16,1,"#263832",null)}
  box(cx-13,Y+B*.26,26,17,2,"#eddfbe","#797b68");for(let i=0;i<4;i++)line(g,cx-10,Y+B*.26+3+i*3,cx+10,Y+B*.26+3+i*3,"#8d9482",.7);
  break}
 case "drums":{
  ovalShadow(cx,cy,35,32);for(let [xx,yy,a,b] of [[W*.5,61,19,20],[W*.26,36,12,12],[W*.66,35,13,12],[W*.78,65,12,13]]){oval(xx,yy,a,b,"#764e43",ink);oval(xx,yy,a-3,b-3,radial(g,xx,yy,a,["#faf1d5","#c9c5ad","#b1b5a0"]),"#7b7d6f");for(let i=0;i<6;i++){let ang=i*Math.PI/3;oval(xx+Math.cos(ang)*(a-1),yy+Math.sin(ang)*(b-1),1.3,1.3,"#e3ded0")}}for(let xx of [W*.13,W*.86]){oval(xx,27,12,12,radial(g,xx,27,13,["#f6dba1","#b69959","#8d723a"]),ink);oval(xx,27,2,2,"#e0c47a")}break}
 case "crate":case "conveyor":case "booth":case "display":{
  X=8;Y=15;A=W-16;B=70;shadow(X,Y,A,B);box(X,Y,A,B,5,type==="display"?metal():woody(),ink);
  if(type==="crate"){box(X+6,Y+6,A-12,B-12,2,wood,dark);planks(X+8,Y+8,A-16,B-16,5);line(g,X+9,Y+9,X+A-9,Y+B-9,light,6);line(g,X+9,Y+B-9,X+A-9,Y+9,light,6);box(cx-11,cy-6,22,12,1,"#ebd7b1",dark)}
  if(type==="conveyor"){box(X+5,Y+8,A-10,B-16,3,"#65736b",ink);for(let xx=X+9;xx<X+A-8;xx+=8)line(g,xx,Y+10,xx,Y+B-10,"#b5c1b3",3);box(cx-12,cy-15,24,30,3,wood,ink);line(g,cx,cy-14,cx,cy+14,light,3)}
  if(type==="booth"){box(X+5,Y+7,A-10,B-14,3,light,ink);for(let xx=X+12;xx<X+A-10;xx+=11)for(let yy of [Y+23,Y+43])oval(xx,yy,4.5,4.5,["#b75d4a","#dcb763","#77a063"][Math.floor(rng()*3)],"#715d42",.5);for(let xx=X+4;xx<X+A-4;xx+=14)box(xx,Y+3,Math.min(14,X+A-4-xx),10,0,Math.floor(xx/14)%2?"#ede1bd":"#a85b4d",null)}
  if(type==="display"){box(X+5,Y+5,A-10,B-10,3,glass(),"#384f48");for(let xx=X+15;xx<X+A-12;xx+=22){oval(xx,cy,7,13,"#cdbf93","#6f7e69");oval(xx,cy-5,5,5,"#a89168")}line(g,X+8,Y+B*.25,X+A-8,Y+B*.25,"#f4fffca5",2)}
  break}
 case "car":case "truck":case "cart":case "track":{
  X=8;Y=22;A=W-16;B=56;shadow(X,Y,A,B,9);for(let xx of [X+12,X+A-22])for(let yy of [Y-3,Y+B-6])box(xx,yy,12,10,3,"#303b37","#202c27");let body=["#b46d57","#6c8c99","#abb16d","#c7bba2"][variant%4];box(X,Y,A,B,10,grad(Y,Y+B,"#e1d7ba",body,"#52695e"),ink);box(X+5,Y+4,A-10,B-8,8,null,"#f0e5c65c");
  if(type==="truck"||type==="track"){box(X+7,Y+6,A*.60,B-12,5,type==="truck"?"#d4d2be":wood,ink);if(type==="track")for(let j=0;j<3;j++)oval(X+15+j*12,cy,5,5,"#c58f58",ink);box(X+A*.68,Y+6,A*.25,B-12,6,glass(),ink)}
  else if(type==="cart"){box(X+11,Y+8,A-22,B-16,5,"#e6e3cc",ink);box(X+A*.22,Y+9,A*.30,B-18,4,"#7d947c",ink);box(X+A*.56,Y+12,A*.25,B-24,4,"#d7c6a1",ink);for(let yy of [Y+14,Y+B-19]){line(g,X+8,yy,X+A*.40,yy,"#8d663f",4);line(g,X+8,yy,X+17,yy-4,"#c3c7b8",2)}}
  else {box(X+A*.28,Y+5,A*.43,B-10,7,glass(),ink);box(X+A*.39,Y+7,A*.22,B-14,5,body,ink);line(g,X+A*.35,Y+9,X+A*.35,Y+B-9,"#d8e8d5",1.6);line(g,X+A*.68,Y+9,X+A*.68,Y+B-9,"#d8e8d5",1.6)}
  for(let yy of [Y+12,Y+B-12]){box(X+A-5,yy-3,4,6,1,"#f3e7b7");box(X+1,yy-3,4,6,1,"#ab453b")}
  break}
 case "bike":{
  ovalShadow(cx,cy,W*.38,16);let a=X+A*.18,b=X+A*.82;for(let xx of [a,b]){oval(xx,cy,16,16,null,"#3d4540",4);oval(xx,cy,12,12,null,"#aebcb2",1.5);for(let i=0;i<6;i++){let z=i*Math.PI/3;line(g,xx,cy,xx+Math.cos(z)*12,cy+Math.sin(z)*12,"#9aa99f",.8)}}line(g,a,cy,cx,cy-13,"#b36c52",4);line(g,cx,cy-13,b,cy,"#b36c52",4);line(g,a,cy,cx,cy+10,"#b36c52",4);line(g,cx,cy+10,b,cy,"#b36c52",4);line(g,cx,cy-13,cx,cy+10,"#b36c52",4);box(cx-7,cy-17,14,7,3,"#3e5046",ink);line(g,b-11,cy-17,b-11,cy+17,"#63796c",3);break}
 case "flag":{
  ovalShadow(cx,cy,21,17);oval(cx,cy+8,20,17,"#739e5c","#547650");oval(cx,cy+8,4,4,"#30483b");line(g,cx,cy+7,cx,cy-25,"#3d5346",3);path(g,[[cx,cy-25],[cx+25,cy-20],[cx,cy-11]],"#db7761","#854c45");line(g,cx,cy-25,cx+25,cy-20,"#f4c3a1",1);break}
 case "bag":{
  ovalShadow(cx,cy,20,27);box(cx-16,cy-25,32,51,12,grad(25,75,"#d9bc85","#b17c4f","#65523b"),ink);box(cx-12,cy-18,24,30,6,"#7a9985",ink);for(let i=0;i<4;i++){let xx=cx-10+i*6;line(g,xx,cy-16,xx+4,cy-33,"#abbcaf",2);box(xx+1,cy-36,8,5,2,"#d1d8ca",ink)}break}
 case "umbrella":{
  ovalShadow(cx,cy,39,36);let col=["#b96855","#759f97","#d1ab60","#8f83a3"][variant%4];for(let i=0;i<8;i++){let a=i*Math.PI/4,b=(i+1)*Math.PI/4;path(g,[[cx,cy],[cx+Math.cos(a)*35,cy+Math.sin(a)*35],[cx+Math.cos(b)*35,cy+Math.sin(b)*35]],i%2?col:"#f0dfac","#7c7861",.8)}oval(cx,cy,4,4,"#aa9b6b");break}
 case "lion":case "elephant":case "giraffe":case "zebra":case "penguin":case "tortoise":{
  let bw=type==="elephant"?Math.min(W*.22,30):Math.min(W*.30,31),bh=type==="elephant"?25:18;ovalShadow(cx,cy,bw+10,bh+10);
  if(type==="giraffe"){let bx=cx-W*.13,by=cy,bw=Math.min(22,W*.20),neck=Math.min(W-12,bx+bw+W*.27);for(let xx of [bx-bw*.64,bx+bw*.64])for(let yy of [by-12,by+12]){oval(xx,yy,4.5,9,"#d4a66b",ink);oval(xx,yy+(yy<by?-5:5),5,3.5,"#775939",ink)}oval(bx,by,bw,14,radial(g,bx,by,bw,["#f1ce8a","#d3a36a","#a97a47"]),ink);for(let j=0;j<10;j++){let xx=bx+(rng()-.5)*bw*1.5,yy=by+(rng()-.5)*20;box(xx,yy,5,4,1,"#946439",null)}path(g,[[bx+bw-4,by-7],[neck-7,by-4],[neck-7,by+5],[bx+bw-4,by+8]],"#d9b071",ink);for(let xx=bx+bw;xx<neck-5;xx+=8)box(xx,by-3,4,5,1,"#9a6d3e",null);oval(neck,by,10,7,"#ddb97c",ink);oval(neck-3,by-7,4,3,"#b18c51",ink);oval(neck-3,by+7,4,3,"#b18c51",ink);oval(neck+5,by-3,1.5,1.5,"#4e4638");oval(neck+5,by+3,1.5,1.5,"#4e4638");line(g,bx-bw,by,bx-bw-8,by+5,"#8f6b43",2);break}
  if(type==="penguin"){oval(cx,cy,16,27,"#43544f",ink);oval(cx+3,cy+3,10,19,"#f2e8ca","#8b9988");oval(cx-6,cy-19,12,12,"#364e46",ink);path(g,[[cx-6,cy-28],[cx+9,cy-25],[cx-2,cy-20]],"#d3a356",ink);oval(cx-7,cy-21,1.6,1.6,"#f7efd6");oval(cx-15,cy+5,5,15,"#415c52",ink);break}
  if(type==="tortoise"){for(let [dx,dy] of [[-18,-12],[18,-12],[-18,12],[18,12]])oval(cx+dx,cy+dy,7,6,"#77916b",ink);oval(cx+27,cy,9,7,"#a0ae72",ink);oval(cx,cy,25,20,radial(g,cx,cy,26,["#c4bd7c","#82935c","#536842"]),ink);for(let i=0;i<6;i++){let a=i*Math.PI/3;let xx=cx+Math.cos(a)*13,yy=cy+Math.sin(a)*10;path(g,Array.from({length:6},(_,j)=>[xx+6*Math.cos(j*Math.PI/3),yy+6*Math.sin(j*Math.PI/3)]),null,"#536842",1)}break}
  let body=type==="elephant"?"#8eaaa1":type==="zebra"?"#e9e7cf":type==="giraffe"?"#d9ad6c":"#c49b62";
  for(let xx of [cx-bw*.6,cx+bw*.6])for(let yy of [cy-bh*.75,cy+bh*.75]){oval(xx,yy,6,10,body,ink);oval(xx,yy+(yy<cy?-6:6),6,4,type==="zebra"?"#43534a":"#746f56",ink)}
  oval(cx,cy,bw,bh,radial(g,cx,cy,bw,[body,body,type==="elephant"?"#6c847b":"#8e7852"]),ink);
  if(type==="elephant"){oval(cx+bw-2,cy-15,15,12,"#aebdb0",ink);oval(cx+bw-2,cy+15,15,12,"#aebdb0",ink);oval(cx+bw+4,cy,15,16,body,ink);g.beginPath();g.moveTo(cx+bw+10,cy+1);g.quadraticCurveTo(cx+bw+28,cy+1,cx+bw+20,cy+17);g.strokeStyle="#7d998f";g.lineWidth=8;g.stroke();line(g,cx+bw+10,cy-8,cx+bw+21,cy-13,"#e5ddbd",2.5)}
  else if(type==="giraffe"){for(let j=0;j<12;j++){let xx=cx+(rng()-.5)*bw*1.5,yy=cy+(rng()-.5)*bh*1.4;oval(xx,yy,3.5,3,"#9b7042")}box(cx+bw-5,cy-6,Math.min(27,W-cx-bw-7),12,5,body,ink);oval(Math.min(W-10,cx+bw+16),cy,9,8,body,ink);line(g,cx+bw+3,cy-4,cx+bw+14,cy-4,"#9c7044",2)}
  else if(type==="zebra"){g.save();g.beginPath();g.ellipse(cx,cy,bw,bh,0,0,Math.PI*2);g.clip();for(let xx=cx-bw;xx<cx+bw;xx+=8){g.beginPath();g.moveTo(xx,cy-bh-2);g.quadraticCurveTo(xx+5,cy,xx-3,cy+bh+2);g.strokeStyle="#3e5148";g.lineWidth=3;g.stroke()}g.restore();oval(cx+bw-1,cy-1,10,10,"#e5e4ca",ink);line(g,cx+bw-5,cy-7,cx+bw+3,cy+6,"#3e5148",3)}
  else{oval(cx+bw-3,cy,14,17,radial(g,cx+bw-3,cy,17,["#d0a668","#976b43","#725a3c"]),ink);oval(cx+bw+1,cy,10,9,"#d0a86b",ink);oval(cx+bw+8,cy,3,3,"#554e3d")}
  line(g,cx-bw,cy,cx-bw-7,cy+7,"#786544",2.3);break}
 case "cooler":case "tent":case "campfire":case "boat":case "surfboard":case "lifeguard":{
  if(type==="tent"){shadow(X,Y,A,B,8);path(g,[[X,Y+B],[X+A*.16,Y],[X+A*.84,Y],[X+A,Y+B]],"#b88e58",ink);path(g,[[X,Y+B],[cx,Y+10],[X+A,Y+B]],"#a8aa73","#5d7451");path(g,[[cx,Y+10],[cx+19,Y+B],[cx-19,Y+B]],"#526b50",ink);line(g,X+A*.16,Y,X-3,Y+B+4,"#6a7860",1.5);line(g,X+A*.84,Y,X+A+3,Y+B+4,"#6a7860",1.5)}
  else if(type==="campfire"){ovalShadow(cx,cy,27,27);for(let i=0;i<10;i++){let a=i*Math.PI/5;oval(cx+Math.cos(a)*23,cy+Math.sin(a)*23,6,5,"#a5ac98",ink)}line(g,cx-14,cy-10,cx+14,cy+10,dark,7);line(g,cx-14,cy+10,cx+14,cy-10,dark,7);oval(cx,cy,14,14,radial(g,cx,cy,15,["#fff1ac","#edac57","#b87046"]));oval(cx,cy,6,8,"#f8d78b")}
  else if(type==="boat"){shadow(X,Y,A,B,12);path(g,[[X,Y+12],[X+A*.68,Y],[X+A,cy],[X+A*.68,Y+B],[X,Y+B-12]],"#b68e65",ink,2);path(g,[[X+6,Y+16],[X+A*.65,Y+7],[X+A-10,cy],[X+A*.65,Y+B-7],[X+6,Y+B-16]],"#e3d1a6",dark);for(let xx=X+18;xx<X+A*.65;xx+=22)line(g,xx,Y+12,xx,Y+B-12,dark,4);line(g,cx,cy,cx+18,cy,"#906643",3)}
  else if(type==="surfboard"){ovalShadow(cx,cy,A*.46,15);oval(cx,cy,A*.48,15,radial(g,cx,cy,A*.5,["#f5dfab","#729e9c","#3d797f"]),ink);for(let xx of [cx-A*.22,cx+A*.19])line(g,xx,cy-11,xx,cy+11,"#efdcad",5);line(g,cx-A*.4,cy,cx+A*.4,cy,"#ffffff69",1.3)}
  else if(type==="lifeguard"){shadow(X,Y,A,B);box(cx-24,17,48,55,5,wood,dark);planks(cx-22,19,44,51,5);box(cx-28,15,56,20,4,"#b76350",ink);for(let yy=38;yy<77;yy+=7)line(g,cx-13,yy,cx+13,yy,"#ede0be",2)}
  else {shadow(cx-29,cy-22,58,44);box(cx-29,cy-22,58,44,6,"#729c9a",ink);box(cx-25,cy-18,50,36,4,grad(25,72,"#f9f4de","#d6ded0","#9baea1"),ink);box(cx-10,cy+16,20,6,2,"#425d55",ink)}break}
 case "treadmill":{
  shadow(X,Y,A,B);box(X,Y,A,B,6,metal(),ink);box(X+8,Y+9,A-30,B-18,5,"#455951",ink);for(let xx=X+12;xx<X+A-22;xx+=7)line(g,xx,Y+12,xx,Y+B-12,"#73847a",1);box(X+A-24,Y+5,17,B-10,4,"#5e776a",ink);box(X+A-21,Y+17,10,25,3,glass(),ink);break}
 default: shadow(X,Y,A,B);box(X,Y,A,B,5,metal(),ink);box(X+5,Y+5,A-10,B-10,4,woody(),dark);
 }
 g.restore()
}
function scene(p){
 if(sceneCache.has(p))return sceneCache.get(p);let C=CELL,n=p.n,c=canvas(n*C),g=c.getContext("2d"),sz=n*C;
 for(let k=0;k<p.rooms.length;k++){let profile=p.profiles[k];g.save();g.beginPath();p.cells.forEach((cell,i)=>{if(cell.room===k)g.rect((i%n)*C,Math.floor(i/n)*C,C,C)});g.clip();floorTexture(g,profile.terrain,k,n,(p.themeId+1)*157);g.restore()}
 // Draw grid only on floor; shared furniture silhouettes cover interior grid lines.
 for(let i=1;i<n;i++){line(g,i*C,0,i*C,sz,"#35473c58",2);line(g,0,i*C,sz,i*C,"#35473c58",2)}
 p.objects.forEach(o=>{let x=(o.x%n)*C,y=Math.floor(o.x/n)*C;drawObject(g,o.type,x,y,o.w*C,o.h*C,o.variant);
 // A fine, deliberately dashed guide on large usable surfaces shows playable square boundaries.
 // It is not a sprite join: the illustration underneath remains continuous.
 if(data.items[o.type].usable&&(o.w>1||o.h>1)){g.save();g.strokeStyle="#243b3045";g.lineWidth=1.5;g.setLineDash([5,7]);for(let j=1;j<o.w;j++){g.beginPath();g.moveTo(x+j*C,y+4);g.lineTo(x+j*C,y+o.h*C-4);g.stroke()}for(let j=1;j<o.h;j++){g.beginPath();g.moveTo(x+4,y+j*C);g.lineTo(x+o.w*C-4,y+j*C);g.stroke()}g.restore()}
 });
 function wall(x,y,X,Y,k,j){let outside=j<0,open=!outside&&outdoor.has(p.profiles[k].terrain)&&outdoor.has(p.profiles[j].terrain);let col=open?"#344f3d":"#34453d";line(g,x+2,y+2,X+2,Y+2,"#1a28252f",11);line(g,x,y,X,Y,col,open?5.5:7);line(g,x-1.5,y-1.5,X-1.5,Y-1.5,open?"#889973":"#c0c2a460",1.5);if(open){let len=Math.hypot(X-x,Y-y);for(let k=0;k<len;k+=C/3){let u=k/len;ellipse(g,x+(X-x)*u,y+(Y-y)*u,3.5,3.5,"#6d8464","#334b3d",1)}}}
 for(let i=0;i<p.cells.length;i++){let r=Math.floor(i/n),col=i%n,k=p.cells[i].room,x=col*C,y=r*C;if(col===0)wall(x+3,y,x+3,y+C,k,-1);else if(p.cells[i-1].room!==k)wall(x,y,x,y+C,k,p.cells[i-1].room);if(r===0)wall(x,y+3,x+C,y+3,k,-1);else if(p.cells[i-n].room!==k)wall(x,y,x+C,y,k,p.cells[i-n].room);if(col===n-1)wall(x+C-3,y,x+C-3,y+C,k,-1);if(r===n-1)wall(x,y+C-3,x+C,y+C-3,k,-1)}
 sceneCache.set(p,c);return c
}
function furniture(type,room=0,variant=0){let key=type+":"+room+":"+variant;if(spriteCache.has(key)){let c=canvas(96);c.getContext("2d").drawImage(spriteCache.get(key),0,0);return c}let c=canvas(96),g=c.getContext("2d");g.fillStyle=terrainColor("wood",room);g.fillRect(0,0,96,96);drawObject(g,type,0,0,96,96,variant);spriteCache.set(key,c);let copy=canvas(96);copy.getContext("2d").drawImage(c,0,0);return copy}
function portrait(p){let c=canvas(),g=c.getContext("2d"),v=p.portrait;let skins=["#f1c4a0","#d89d75","#a87550","#e5b28d","#f4d3b5","#8e5e44"],skin=skins[v%6],hair=["#49392d","#744533","#c58e52","#282b2d","#694f3d","#954c35"][v%6];g.fillStyle=p.color;g.fillRect(0,0,96,96);ellipse(g,48,88,38,30,"#fff3cf");ellipse(g,48,89,16,26,p.color);rr(g,40,63,16,14,4,skin);ellipse(g,48,43,30,33,hair);ellipse(g,21,48,5,9,skin);ellipse(g,75,48,5,9,skin);ellipse(g,48,45,25,29,skin);if(v%3===0){ellipse(g,39,24,20,10,hair);ellipse(g,61,23,15,12,hair)}else if(v%3===1){ellipse(g,32,30,12,21,hair);ellipse(g,55,20,23,12,hair)}else{ellipse(g,48,20,27,12,hair);rr(g,22,20,53,9,4,hair)}ellipse(g,39,46,2.5,3.5,"#312a28");ellipse(g,57,46,2.5,3.5,"#312a28");if(v%4===0){g.strokeStyle="#3d4640";g.lineWidth=2;g.strokeRect(30,39,17,13);g.strokeRect(50,39,17,13);line(g,47,43,50,43,"#3d4640")}line(g,45,55,49,56,"#a76e55",1.5);g.beginPath();g.arc(48,58,6,.15,Math.PI-.15);g.strokeStyle="#995b4c";g.lineWidth=1.7;g.stroke();return c}
window.Art={scene,furniture,portrait,terrainColor,drawObject}
})();
