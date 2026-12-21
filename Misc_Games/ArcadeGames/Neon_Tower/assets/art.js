/* Original procedural pixel art; all assets drawn offline on the canvas. */
'use strict';
window.NTArt=(()=>{
 const {T,TAU,clamp,cell,center}=NTWorld;
 const pal={
  living:['#3c354c','#41394f','#786075'],bedroom:['#382f49','#3f3752','#775f8b'],bathroom:['#344856','#3c505e','#658699'],kitchen:['#3d494f','#44545c','#687f87'],hall:['#303d53','#36445a','#617492'],office:['#303e55','#35465b','#566d8a'],meeting:['#414059','#48445e','#746b8a'],club:['#382b50','#43345c','#885a9c'],bar:['#443344','#493a50','#945c78'],lounge:['#49374e','#4e3e55','#966b81'],dining:['#464045','#514750','#8b6c70'],storage:['#353943','#3a4048','#706e72'],workshop:['#3f3e48','#49414b','#8c777d'],breakroom:['#394b49','#405550','#6a8d85'],game:['#2e3b54','#394763','#577caa'],clinic:['#354d53','#405b60','#709998'],waiting:['#3d485d','#455168','#718298'],entry:['#2d444a','#34535a','#73a8a7'],elevator:['#2e4160','#384e72','#85b3d7'],arena:['#373043','#463449','#bd6f8b']};
 const hash=(x,y)=>((Math.imul(x+37,374761393)^Math.imul(y+15,668265263))>>>0);
 const fill=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function line(c,col,x1,y1,x2,y2,width=1){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
 function tile(c,m,x,y,clock){let t=m.tiles[y][x],xx=x*T,yy=y*T,v=hash(x,y),room=m.rooms[m.roomAt[y][x]],p=pal[room?.type||'hall'];
  // Outside the actual footprint is dark, not a mass of wall blocks.
  if(t===5){fill(c,'#090d19',xx,yy,T,T);if(v%11===0)fill(c,'#161e2c',xx+3,yy+v%21,12,1);return}
  if(t===1){let west=m.tiles[y]?.[x-1]===1,east=m.tiles[y]?.[x+1]===1,north=m.tiles[y-1]?.[x]===1,south=m.tiles[y+1]?.[x]===1;
    fill(c,m.descending?'#443341':'#39445b',xx,yy,T,T);
    // Continuous walls, not individual blue square blocks.
    if(!north)fill(c,m.descending?'#79545c':'#64738b',xx,yy,T,3);
    if(!south)fill(c,'#171d2c',xx,yy+T-5,T,5);
    if(!west)fill(c,'#57647a',xx,yy+3,3,T-5);
    if(!east)fill(c,'#262e40',xx+T-3,yy+3,3,T-5);
    if(v%11===0&&(!north||!south)){let lit=Math.sin(clock*3.2+v%31)>.02||v%4!==0;fill(c,lit?(m.descending?'#ff526c':'#b84f85'):'#543f5a',xx+5,yy+5,22,2);if(lit)fill(c,m.descending?'#ffac88':'#e67caf',xx+8,yy+5,16,1)}
    return}
  fill(c,p[v%2],xx,yy,T,T);if(room?.type==='bathroom'||room?.type==='kitchen'||room?.type==='clinic'){line(c,'#17213370',xx,yy,xx+T,yy);line(c,'#17213370',xx,yy,xx,yy+T);line(c,'#40566890',xx+16,yy,xx+16,yy+T);line(c,'#40566890',xx,yy+16,xx+T,yy+16)}else if(['living','bedroom','dining','lounge'].includes(room?.type)){for(let i=0;i<4;i++){let dy=yy+i*8;line(c,'#151b2b66',xx,dy,xx+T,dy);if((i+y)%2===0)line(c,'#13192370',xx+16,dy,xx+16,dy+8)}if(v%4===0)fill(c,'#d6a5a516',xx+4,yy+7,15,1)}else{c.strokeStyle='#12192b55';c.strokeRect(xx+.5,yy+.5,31,31);if(v%5===0)fill(c,p[2]+'55',xx+4,yy+4,12,2)}if(v%3===0)fill(c,'#c6c9e00b',xx+5+(v%17),yy+5+(v%19),2,2);
  if(t===2||t===4)fill(c,'#1d283b55',xx+1,yy+1,30,30);
 }
 function drawDoor(c,d){let x=d.x*T,y=d.y*T; c.save();c.translate(x+16,y+16);if(d.axis==='y')c.rotate(Math.PI/2);fill(c,'#2c2630',-16,-16,32,32);fill(c,'#644d50',-16,-14,32,28);fill(c,'#344056',-15,-13,30,26);fill(c,'#9b7a60',-15,-16,30,3);fill(c,'#9b7a60',-15,13,30,3);if(d.broken){for(let i=0;i<5;i++){fill(c,'#a98a73',-13+i*6,-10+(i*13)%19,3,6)} }else if(d.open){fill(c,'#866d59',-13,-13,4,20);fill(c,'#bd9d80',-12,-13,2,19)}else{fill(c,'#92735f',-5,-13,10,26);fill(c,'#bd9d7c',-4,-13,3,26);fill(c,'#584d50',0,-9,2,17);fill(c,'#f8d783',-2,7,7,2)}c.restore()}
 function drawWindow(c,g,tick){let x=g.x*T+16,y=g.y*T+16;c.save();c.translate(x,y);if(g.axis==='y')c.rotate(Math.PI/2);fill(c,g.external?'#202c42':'#26374e',-16,-16,32,32);fill(c,'#627a91',-14,-16,28,3);fill(c,'#627a91',-14,13,28,3);fill(c,'#33455d',-14,-13,28,26);if(!g.broken){fill(c,'#4fa7c390',-6,-13,12,26);fill(c,'#9cdfee',-5,-13,2,26);fill(c,'#81c9e0',4,-13,1,26);line(c,'#c7f5ffbb',-4,-8,3,-1);line(c,'#c7f5ff90',-4,2,3,9);fill(c,'#7096b5',-8,-1,16,2);if(g.external){for(let i=0;i<3;i++){let r=(tick*38+i*11)%26;line(c,'#c6f2ff90',-3+i*3,-12+r,-4+i*3,-6+r)}}}else{fill(c,'#557c94',-6,-13,3,7);fill(c,'#a7dce5',5,4,2,8);for(let i=0;i<5;i++){let yy=-10+(i*9)%23;fill(c,'#8ebdcc',-11+i*5,yy,2,3)}}c.restore()}
 function rectFrame(c,x,y,w,h,col,top,shade='#0e182b'){fill(c,'#0a0f197a',x+4,y+5,w,h);fill(c,shade,x,y,w,h);fill(c,col,x+1,y+1,w-2,h-3);fill(c,top,x+1,y+1,w-2,3);fill(c,'#0d172b67',x+1,y+h-4,w-2,2)}
 function drawObject(c,o){let x=o.x*T,y=o.y*T,W=o.w*T,H=o.h*T;if(o.broken){for(let i=0;i<8;i++){let z=hash(o.id,i);fill(c,i%2?'#967a72':'#655863',x+3+z%(W-7),y+3+(z>>>6)%(H-7),3+i%4,2+i%3)}return}c.save();c.translate(x+W/2,y+H/2);if(o.rotation!==undefined)c.rotate(o.rotation);else if(o.rot)c.rotate(Math.PI/2);let w=o.rot?H:W,h=o.rot?W:H;let a=-w/2+2,b=-h/2+2;w-=4;h-=4;
 const box=(col,top,shade)=>rectFrame(c,a,b,w,h,col,top,shade);
 switch(o.type){
 case'table':case'roundtable':case'desk':case'workbench':
  if(o.type==='roundtable'){fill(c,'#131324',-12,-11,24,24);c.fillStyle='#a98071';c.beginPath();c.arc(0,0,12,0,TAU);c.fill();fill(c,'#ddad8c',-8,-8,16,3)}else{box('#987266','#c4a086');fill(c,'#d7b99a',a+3,b+5,w-6,2);fill(c,'#70564f',a+5,b+h-6,w-10,2)}
  if(o.type==='desk'||o.type==='workbench'){fill(c,'#151c2d',a+7,b+6,20,13);fill(c,'#527b94',a+9,b+7,16,9);fill(c,'#b2f8ce',a+11,b+8,10,1);fill(c,'#272e3f',a+33,b+8,13,8);for(let j=0;j<3;j++)line(c,'#8d96aa',a+34,b+10+j*2,a+44,b+10+j*2)}else{fill(c,'#ded1ba',a+5,b+7,7,7);fill(c,'#39799a',a+12,b+h-10,4,4);if(w>30){fill(c,'#d1b6a4',a+w-13,b+7,6,8);fill(c,'#835b70',a+w-18,b+14,5,5)}}break;
 case'chair':case'bench':
  box('#836f83','#ad8fa1');fill(c,'#50455c',a+2,b+2,w-4,6);fill(c,'#b897a2',a+5,b+10,w-10,h-15);fill(c,'#342f48',a+3,b+h-5,w-6,3);break;
 case'sofa':
  box('#8c5877','#c0839b');fill(c,'#b3778a',a+7,b+8,w-14,h-12);fill(c,'#5b3c61',a+2,b+3,w-4,6);fill(c,'#683c5e',a+2,b+6,6,h-10);fill(c,'#683c5e',a+w-8,b+6,6,h-10);line(c,'#764a66',0,b+9,0,b+h-4,2);fill(c,'#d5a6b7',a+12,b+10,9,6);break;
 case'bed':case'exam':
  box('#a2a3b5','#d9d8de');fill(c,'#e0d7d8',a+3,b+4,16,h-8);fill(c,'#676b8f',a+21,b+4,w-24,h-8);fill(c,'#a2bfd0',a+23,b+6,w-28,3);fill(c,'#444f76',a+w-8,b+5,4,h-10);break;
 case'toilet':
  fill(c,'#131e2f90',a+4,b+4,w-6,h-4);fill(c,'#b8c7d0',a+4,b+1,w-8,8);fill(c,'#d9e7ec',a+5,b+2,w-10,4);c.fillStyle='#bfcdd1';c.beginPath();c.ellipse(0,5,10,12,0,0,TAU);c.fill();c.fillStyle='#728c9f';c.beginPath();c.ellipse(0,5,6,8,0,0,TAU);c.fill();fill(c,'#b5d8e6',-3,2,6,6);break;
 case'sink':case'tub':
  box('#b5cbd1','#e2e9e7');fill(c,'#7396a8',a+5,b+5,w-10,h-8);fill(c,'#bddde5',a+7,b+7,w-14,h-12);fill(c,'#476678',a+w/2-2,b+2,4,7);fill(c,'#e6f3f3',a+w/2-2,b+1,3,3);break;
 case'counter':case'stove':case'fridge':
  box(o.type==='fridge'?'#a4aebf':'#8797a1','#c0ccd2');if(o.type==='stove'){for(let i=0;i<4;i++){let xx=a+6+(i%2)*13,yy=b+6+(i>>1)*12;fill(c,'#333c4a',xx,yy,8,8);fill(c,'#bd6c70',xx+2,yy+2,4,4)}}else{fill(c,'#697e91',a+5,b+7,w-10,h-10);fill(c,'#bac9d4',a+8,b+9,w-16,h-14);fill(c,'#cfdbe1',a+w-6,b+7,3,7)}break;
 case'pool':
  box('#6b494f','#b17b78');fill(c,'#1b6d62',a+5,b+5,w-10,h-9);fill(c,'#359582',a+7,b+7,w-14,h-13);for(let i=0;i<6;i++){let xx=a+3+(i%3)*(w-6)/2,yy=b+3+(i>>1)*(h-6);fill(c,'#111827',xx-2,yy-2,4,4)}for(let i=0;i<6;i++)fill(c,['#dfd5bc','#ffae61','#ce6677','#8e8aca','#e5c05d','#dceaea'][i],a+w/2+(i%3)*4,b+8+(i>>1)*5,3,3);break;
 case'vending':case'arcade':
  box(o.type==='arcade'?'#795398':'#4f86a0','#d6a4b8');fill(c,'#142339',a+4,b+5,w-8,h-11);fill(c,'#7396b3',a+7,b+7,w-14,h-16);if(o.type==='arcade'){fill(c,'#e87fb4',a+8,b+9,8,3);fill(c,'#72fbd0',a+13,b+14,6,3);fill(c,'#fbca78',a+7,b+h-6,3,3);fill(c,'#ffa4c1',a+14,b+h-6,3,3)}else for(let i=0;i<6;i++)fill(c,['#ffc37b','#a7e6d2','#ed91b4'][i%3],a+7+(i%3)*5,b+7+(i>>1)*7,4,5);break;
 case'plant':
  fill(c,'#3b2c42',-9,-9,20,20);fill(c,'#986b6f',-7,-7,14,14);fill(c,'#38766d',-3,-13,8,24);fill(c,'#4baf92',-12,-3,24,8);fill(c,'#69b99a',-8,-8,16,16);fill(c,'#b4e2a5',-3,-3,6,6);break;
 case'crate':
  box('#897356','#b39b74');line(c,'#ccac82',a+4,b+4,a+w-4,b+h-4,3);line(c,'#564d4e',a+w-4,b+4,a+4,b+h-4,2);break;
 case'speaker':case'monitor':
  box('#454359','#7b7290');fill(c,'#151b2a',a+5,b+6,w-10,12);fill(c,o.type==='monitor'?'#7bb1ce':'#303a52',a+8,b+8,w-16,8);fill(c,'#242a3a',a+w/2-3,b+h-7,6,4);break;
 case'partition':
  box('#585c73','#8b92aa');fill(c,'#3b4157',a+4,b+5,w-8,h-7);fill(c,'#ab89a9',a+6,b+6,2,h-10);break;
 default:
  box('#827a86','#b8a9ad');fill(c,'#575665',a+4,b+6,w-8,h-11);line(c,'#a89da5',0,b+5,0,b+h-4,2);fill(c,'#d6c6b5',a+w/2-4,b+h/2,3,4);break;
 }c.restore()}
 function lift(c,p,isEnd,desc,locked){let x=p.x,y=p.y,accent=isEnd?(locked?'#ff777d':'#77bdff'):'#64e1b9';fill(c,'#111b2d',x-23,y-23,46,46);fill(c,accent,x-22,y-22,44,3);fill(c,accent,x-22,y+19,44,3);fill(c,'#405983',x-19,y-17,38,33);fill(c,'#6687a5',x-17,y-15,16,29);fill(c,'#7595b3',x+1,y-15,16,29);fill(c,'#c0deea',x-1,y-15,2,29);fill(c,accent,x-9,y+23,18,2);c.font='bold 8px monospace';c.textAlign='center';c.fillStyle=accent;c.fillText(isEnd?(locked?'LOCKED':desc?'DOWN / EXIT':'UP LIFT'):'ENTRY',x,y+34);}
 function drawItem(c,i,weapon,spin=-.45){if(!weapon)return;c.save();c.translate(i.x,i.y);c.rotate(spin);let w=weapon.kind==='gun'?(i.type==='pistol'||i.type==='revolver'?18:25):i.type==='knife'?16:24;fill(c,'#080c17a0',-w/2-1,-5,w+4,11);fill(c,weapon.color,-w/2,-3,w,5);fill(c,'#e0e9ef90',-w/2+1,-3,w-2,1);if(weapon.kind==='gun'){fill(c,'#252b40',-w/2+1,2,7,6);fill(c,'#9ca9bf',w/2-3,-2,4,3);if(i.type==='rifle'||i.type==='smg')fill(c,'#626b88',0,1,4,7)}else{fill(c,'#524b63',-w/2,0,7,3);if(i.type==='blade'||i.type==='knife')fill(c,'#f0eefd',0,-2,w/2,1);if(i.type==='crowbar')fill(c,'#a75e72',w/2-3,-6,3,4)}c.restore()}
 const uniform={pistol:'#e39c80',revolver:'#ecba72',shotgun:'#c9859e',smg:'#b59cde',rifle:'#d39265',bat:'#c9a65d',pipe:'#91b5c5',blade:'#df83bc',knife:'#ef86ab',crowbar:'#b7a17b',boss:'#e9677f'};
 function actor(c,p,player,dead,weapon,t){let boss=p.type==='boss',dog=p.type==='dog'||p.bossKind==='hellhound',heavy=p.heavy,color=player?'#64f5c8':p.bossColor||uniform[p.type]||'#bd8e68',scale=boss?1.42:heavy?1.22:1;
  c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(p.dir);c.scale(scale,scale);if(dead)c.globalAlpha=.69;
  if(dog){let stride=dead?0:Math.sin((p.walk||0)*1.5)*3;fill(c,'#0c101caa',-16,-9,30,19);fill(c,dead?'#6b657b':'#886b61',-13,-6,23,12);fill(c,dead?'#787084':'#b68c6e',-10,-5,13,10);fill(c,'#4e4350',-13,-9,6,4);fill(c,'#40374b',-13,5,6,4);fill(c,'#755b56',-12+stride,-8,7,4);fill(c,'#755b56',-12-stride,5,7,4);fill(c,'#75564f',3+stride,-8,7,4);fill(c,'#75564f',3-stride,5,7,4);fill(c,'#ad896e',7,-6,13,12);fill(c,'#514554',12,-7,4,3);fill(c,'#514554',12,4,4,3);fill(c,'#282d41',18,-3,4,6);if(!dead){fill(c,'#ff9e98',13,-4,2,2);fill(c,'#f3daae',13,3,2,2);fill(c,'#ff697e',2,-6,3,12)}line(c,'#9b7767',-13,0,-20,Math.sin(t*10)*4,3);if(boss){fill(c,'#242c43',-11,-7,13,14);fill(c,color,-9,-6,9,3);fill(c,color,-9,3,9,3);fill(c,'#b0c2db',9,-7,6,14);fill(c,color,14,-4,3,8)}c.restore();}
  else{let stride=dead?0:Math.sin((p.walk||0)*1.3)*3,attacking=p.anim>0,arm=p.reload>0?Math.sin(p.reload*14)*5:attacking?Math.sin(p.anim*13)*6:0;
   fill(c,'#080c17a0',-15,-12,28,25);fill(c,'#1d2537',-13+stride,-8,8,6);fill(c,'#1d2537',-13-stride,2,8,6);fill(c,'#536178',-14+stride,-8,3,6);fill(c,'#536178',-14-stride,2,3,6);
   fill(c,dead?'#686b81':'#263349',-10,-10,16,20);fill(c,dead?'#74778c':color,-8,-9,13,18);fill(c,dead?'#656d82':player?'#d4fff3':'#efd6ce',-8,-7,3,14);fill(c,'#253348',-9,-2,3,4);fill(c,'#1d2434',-1,-8,4,16);if(boss||heavy){
     fill(c,'#20293b',-9,-13,13,6);fill(c,'#20293b',-9,7,13,6);fill(c,heavy?'#d1bf9e':color,-8,-12,10,2);fill(c,heavy?'#d1bf9e':color,-8,10,10,2);
     fill(c,'#a5b0bf',-5,-7,3,14);fill(c,'#e6d2b0',-9,-2,3,4);
     if(boss){fill(c,color,-11,-3,5,6);let k=p.bossKind;
       if(k==='enforcer'||k==='bulwark'){fill(c,'#677487',-8,-15,11,5);fill(c,'#677487',-8,10,11,5)}
       if(k==='sentinel'||k==='bulwark'){fill(c,'#3a536a',3,-14,8,28);fill(c,color,9,-12,2,24)}
       if(k==='executioner'){fill(c,'#9d8bbd',-13,-10,5,20);fill(c,color,-13,-6,2,12)}
       if(k==='phantom'){fill(c,'#192b3c',-14,-11,10,22);fill(c,color,-12,-10,2,20)}
       if(k==='overseer'){fill(c,'#293043',-15,-8,7,16);fill(c,color,-14,-6,3,3);fill(c,color,-14,3,3,3)}
       if(k==='warden'){fill(c,'#9a405d',-15,-13,9,26);fill(c,'#f0c8a3',-15,-12,2,24)}
     }
   }
   fill(c,dead?'#8e8794':'#bd988b',1,-6,10,12);fill(c,dead?'#5b5c72':player?'#d5f6ec':'#343047',0,-7,5,14);fill(c,'#172134',8,-4,3,8);fill(c,player?'#6effd3':'#efb4a5',8,-3,1,2);if(boss||heavy){fill(c,'#29354a',0,-7,11,14);fill(c,boss?color:'#e6bc84',8,-5,2,10);fill(c,'#71839a',1,-6,5,2)}
   if(!dead){fill(c,'#c2a295',3,-10,10+arm,5);fill(c,'#c2a295',3,5,10-arm,5);if(weapon?.kind==='gun'){let len=weapon.icon==='▸'?12:21,k=(p.anim>0?Math.min(5,p.anim*16):0);fill(c,'#141a2b',10-k,-4,len,8);fill(c,weapon.color,11-k,-3,len-2,3);fill(c,'#8fa0b5',12-k,-4,5,2)}else if(weapon&&weapon.name!=='FISTS'){fill(c,weapon.color,10+arm/2,5,weapon.reach>45?18:11,4);fill(c,'#252b3c',10+arm/2,6,5,3)}}
   c.restore()
  }
  if(!dead&&player){c.strokeStyle='#6effd3b8';c.lineWidth=1; c.beginPath();c.arc(p.x,p.y,16,0,TAU);c.stroke();}else if(!dead){if(boss){c.strokeStyle=(p.bossColor||'#ff687e')+'bb';c.lineWidth=1.6;c.beginPath();c.arc(p.x,p.y,25,0,TAU);c.stroke();fill(c,'#100e1b',p.x-25,p.y-34,50,6);fill(c,p.bossColor||'#fc7388',p.x-24,p.y-33,48*p.hp/p.maxHp,4);c.font='bold 9px monospace';c.textAlign='center';let name=(p.bossName||'BOSS').replace(/^THE /,'');fill(c,'#0c1325dc',p.x-c.measureText(name).width/2-4,p.y-46,c.measureText(name).width+8,11);c.fillStyle=p.bossColor||'#ffc2cd';c.fillText(name,p.x,p.y-37);if(p.shield){c.strokeStyle='#95dcff';c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,31,0,TAU);c.stroke();c.strokeStyle='#5ed9ff70';c.lineWidth=1;c.beginPath();c.arc(p.x,p.y,36,0,TAU);c.stroke()}}else if(heavy){fill(c,'#141726',p.x-14,p.y-24,28,4);fill(c,'#e5b674',p.x-13,p.y-23,26*p.hpUnits/6,2)}if(p.stun>0){c.fillStyle='#ffe29d';c.font='bold 13px monospace';c.textAlign='center';c.fillText('✦',p.x,p.y-(boss?23:heavy?30:21))}else if(p.state!=='patrol'){c.fillStyle=p.state==='pursue'?'#ff7c8e':'#ffc573';c.font='bold 11px monospace';c.textAlign='center';c.fillText(p.state==='pursue'?'!':'?',p.x,p.y-(boss?23:heavy?30:21))}if(p.attack>0){c.strokeStyle='#ff617e';c.lineWidth=1.4;c.beginPath();c.arc(p.x,p.y,boss?28:heavy?21:17,0,TAU);c.stroke();line(c,'#ff6b8879',p.x,p.y,p.x+Math.cos(p.dir)*48,p.y+Math.sin(p.dir)*48)}}
 }
 function drawDecor(c,d,m){const x=d.x*T,y=d.y*T,room=m.rooms[m.roomAt[d.y][d.x]];if(d.type==='rug'&&room){fill(c,'#131b2c70',x-15,y-9,62,50);fill(c,['#6a476655','#345d6d66','#643e5355','#56607966'][d.variant||0],x-14,y-10,60,50);c.strokeStyle='#c5a4b450';c.strokeRect(x-12,y-8,56,46);c.strokeRect(x-8,y-4,48,38)}else if(d.type==='bossMark'){c.strokeStyle='#fc748077';c.lineWidth=2;c.strokeRect(x+2,y+2,28,28);c.strokeRect(x+6,y+6,20,20)}else if(d.type==='arena'){c.strokeStyle='#b84e7b91';c.lineWidth=2;c.strokeRect(x-43,y-43,118,118);c.strokeStyle='#eebac65c';c.strokeRect(x-39,y-39,110,110)}}
 function drawCamera(c,a,t){if(a.disabled){fill(c,'#3e4354',a.x-5,a.y-5,10,10);fill(c,'#766978',a.x+1,a.y+3,3,3);return}c.save();c.translate(a.x,a.y);c.rotate(a.dir);fill(c,'#14263b',-6,-5,13,10);fill(c,'#9babba',-5,-4,10,7);fill(c,'#4a7790',3,-3,8,6);fill(c,a.alert?'#ff688a':'#96f3cf',7,-2,3,3);c.restore();if(a.alert){c.strokeStyle='#ff657e60';c.beginPath();c.arc(a.x,a.y,10,0,TAU);c.stroke()}}
 function drawScene(c,canvas,s,WPS,clock){
   const W=canvas.width,H=canvas.height,cam=s.cam,z=s.zoom,m=s.map,p=s.player,mode=s.mode;c.setTransform(1,0,0,1,0,0);fill(c,'#080c18',0,0,W,H);
   if(!m){let t=clock*22%48;c.strokeStyle='#273653';for(let i=-H;i<W+H;i+=48){c.beginPath();c.moveTo(i+t,0);c.lineTo(i-H+t,H);c.stroke()}return}
   let sh=s.pref.shake&&mode==='playing'?s.shake:0;c.setTransform(z,0,0,z,Math.round(-cam.x*z+(Math.random()-.5)*sh),Math.round(-cam.y*z+(Math.random()-.5)*sh));c.imageSmoothingEnabled=false;
   let x0=Math.max(0,Math.floor(cam.x/T)-2),y0=Math.max(0,Math.floor(cam.y/T)-2),x1=Math.min(m.w-1,Math.ceil((cam.x+W/z)/T)+2),y1=Math.min(m.h-1,Math.ceil((cam.y+H/z)/T)+2);
   let ons=(a,r=40)=>a.x>cam.x-r&&a.x<cam.x+W/z+r&&a.y>cam.y-r&&a.y<cam.y+H/z+r, visibleTile=o=>o.x>=x0-3&&o.x<=x1+3&&o.y>=y0-3&&o.y<=y1+3;
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)tile(c,m,x,y,clock);
   for(let d of m.decoration)if(visibleTile(d))drawDecor(c,d,m);
   for(let o of m.objects)if(visibleTile(o))drawObject(c,o);
   for(let d of m.doors)if(visibleTile(d))drawDoor(c,d);
   for(let g of m.windows)if(visibleTile(g))drawWindow(c,g,clock);
   lift(c,m.entry,false,m.descending,false);lift(c,m.finish,true,m.descending,s.exitLocked??s.bossAlive);
   for(let a of m.cameras)if(ons(a))drawCamera(c,a,clock);
   for(let d of s.decals)if(ons(d)&&(!d.blood||s.pref.blood))fill(c,d.color,d.x,d.y,d.size,d.size);
   for(let b of s.bodies)if(ons(b))actor(c,b,false,true,WPS[b.type],clock);
   for(let i of s.items)if(ons(i))drawItem(c,i,WPS[i.type]);
   for(let b of s.thrown)if(ons(b))drawItem(c,b,WPS[b.type],b.angle);
   if(s.bossKey&&!s.bossKey.collected&&ons(s.bossKey)){let k=s.bossKey;c.save();c.translate(k.x,k.y);let a=.65+.35*Math.sin(clock*5);c.globalAlpha=a;c.strokeStyle='#ffd568';c.lineWidth=1.5;c.beginPath();c.arc(0,0,19,0,TAU);c.stroke();c.globalAlpha=1;fill(c,'#141522',-12,-8,24,16);fill(c,'#f1ce76',-10,-6,20,12);fill(c,'#fff4b8',-8,-4,8,3);fill(c,'#5c4b50',-8,1,16,3);c.font='bold 9px monospace';c.fillStyle='#ffe4a1';c.textAlign='center';c.fillText('KEYCARD',0,-23);c.restore()}
   for(let e of s.enemy)if(e.alive&&ons(e))actor(c,e,false,false,e.type==='boss'&&e.attackStyle==='melee'?WPS.bat:WPS[e.type],clock);
   actor(c,p,true,!p.alive,WPS[p.wp.type],clock);
   for(let b of s.bullets)if(ons(b)){let a=Math.atan2(b.vy,b.vx);line(c,b.color,b.x,b.y,b.x-Math.cos(a)*13,b.y-Math.sin(a)*13,2)}
   for(let d of s.particles)if(ons(d)&&(!d.blood||s.pref.blood))fill(c,d.color,d.x,d.y,d.size,d.size);
   for(let f of s.flashes)if(ons(f)){if(f.arc!==undefined){c.strokeStyle=f.color;c.globalAlpha=.8;c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,f.reach||32,f.arc-.82,f.arc+.82);c.stroke();c.globalAlpha=1}else{fill(c,f.color,f.x-3,f.y-1,6,2);fill(c,f.color,f.x-1,f.y-3,2,6)}}
   if(p.alive&&mode==='playing'){let a=p.dir,co=Math.cos(a),si=Math.sin(a);c.setLineDash([4,5]);line(c,'#d9fff1a0',p.x+co*29,p.y+si*29,p.x+co*48,p.y+si*48);c.setLineDash([]);if(s.interaction?.type==='item'){let i=s.items[s.interaction.i];if(i){c.strokeStyle='#6effd3';c.lineWidth=1;c.strokeRect(i.x-15,i.y-12,30,24)}}}
   // Subtle neon pools and red emergency lighting. Only visible chambers are sampled.
   for(let r of m.rooms){let p=center(r.cx,r.cy);if(!ons(p,130))continue;let col=m.descending?(Math.sin(clock*2.5)>.25?'#fd466428':'#fd466413'):m.theme==='Nightclub'?'#c56cff17':r.type==='bathroom'?'#65f4e213':'#6799ff0c';let rad=95+(hash(r.cx,r.cy)%40);let g=c.createRadialGradient(p.x,p.y,5,p.x,p.y,rad);g.addColorStop(0,col);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(p.x-rad,p.y-rad,rad*2,rad*2)}
   c.setTransform(1,0,0,1,0,0);let gr=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.20,W/2,H/2,Math.max(W,H)*.68);gr.addColorStop(0,'#0000');gr.addColorStop(1,m.descending?'#3407196e':'#070b196c');c.fillStyle=gr;c.fillRect(0,0,W,H);
   if(s.announceTime>0&&mode==='playing'){c.font='900 '+Math.min(29,W*.045)+'px system-ui';c.textAlign='center';let tw=c.measureText(s.announcement).width;fill(c,'#0c1225e0',W/2-tw/2-20,H*.26-28,tw+40,42);c.fillStyle=m.descending?'#ff8d9e':'#6effd3';c.fillText(s.announcement,W/2,H*.26)}
   if(s.pointer.active&&mode==='playing'){let {x,y}=s.pointer,spread=7+Math.max(0,p.anim||0)*9;line(c,'#e4fff2',x-spread-3,y,x-spread+1,y);line(c,'#e4fff2',x+spread-1,y,x+spread+3,y);line(c,'#e4fff2',x,y-spread-3,x,y-spread+1);line(c,'#e4fff2',x,y+spread-1,x,y+spread+3);fill(c,'#6effd3',x,y,1,1)}
 }
 return{drawScene};
})();
