'use strict'
let N=64
const $=id=>document.getElementById(id),map=$('map'),ctx=map.getContext('2d'),modal=$('modal'),panel=$('panel')
const names=['Grass','Road','Homes','Shops','Industry','Power','Park','Fire hall','Police','School','Clear','Water'],prices=[0,20,80,100,120,900,150,600,650,750,10],unlock=[0,0,0,0,0,0,0,40,100,200],upkeep=[0,1,0,0,0,45,5,25,25,30],colors=['','#677581','#46b36e','#4395dc','#f0b449','#8d77c8','#3c9c61','#e35742','#4768b0','#ea9147']
names.push('Wind','Hospital','Stadium','Seaport','Airport','Museum','Trees','Cable','Tunnel','Station','Dig out','Inspect','Power map','Pollution','Metro map','Cut wire','Traffic')
prices.push(0,1650,950,2000,1600,3500,1200,25,12,35,250,0,0,0,0,0,0,0)
unlock.push(0,0,0,60,250,120,400,150,0,0,0,0,0,0,0,0,0,0,0)
upkeep.push(0,0,12,35,65,45,100,25)
const goals=[40,60,100,120,150,200,250,400,500,1000,2000]
serviceTypes.forEach((name,i)=>{names[41+i]=name;prices[41+i]=[450,650,500,850,5,0,0,0,60,0][i];upkeep[41+i]=[16,25,18,30][i]||0})
let city,tiles,tool=1,speed=1,time=0,hover=-1,drag=-1,frame=0,stats,timer,dirty=true
const rand=Math.random,clamp=x=>Math.max(0,Math.min(100,Math.round(x))),cash=x=>'$'+x.toLocaleString('en-CA'),adj=i=>[i-N,i+N,...(i%N?[i-1]:[]),...(i%N<N-1?[i+1]:[])].filter(j=>j>=0&&j<(N*N))
let g=ctx
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
const ink='#294559',cream='#fff2cd'
function tree(x,y,s){
 box(x-5,y+4,12,4,'#599d65');box(x-1,y+1,3,6,'#865a40')
 x+=s;box(x-5,y-4,11,8,'#247858');box(x-3,y-8,7,13,'#247858');box(x-4,y-5,8,7,'#38a35b');box(x-2,y-7,5,6,'#75c64e');box(x-4,y-3,3,3,'#92d957')
}
function sprite(k,l=1,i=-1,t=0){
 if(k>=51)return districtSprite(k)
 if(isUtility(k))return utilityIcon(k)
 if(k>=34)return newIcon(k)
 if(k>=12)return extraSprite(k,t)
 if(k>=5)l=1
 let c=colors[k],s=Math.round(Math.sin(t+i)*.7)
 if(k===11){box(0,0,32,32,'#4cb5d3');box(4+s*3,10,10,2,'#9fe3e9');box(17-s*2,24,6,2,'#91d8e8');return}
 if(k===0){tree(11,12,s);tree(21,21,s);return}
 if(k===1){
 if(i>=0)return roadPaint(i)
 box(0,0,32,32,'#bdc9bf')
 box(6,6,20,20,'#536372')
 for(let [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
 if(i<0?dy:adj(i).includes(i+dx+dy*N)&&tiles[i+dx+dy*N].k===1){
 box(6+dx*6,6+dy*6,20,20,'#536372');box(14+dx*12,14+dy*12,4,4,'#ffdd82')
 }}return}
 if(k===6){box(1,1,30,30,'#66bd60');box(12,1,7,30,'#f7d898');box(1,13,30,6,'#f7d898');tree(8,11,s);tree(24,23,s);box(3,24,8,3,'#ac6846');return}
 if(k===10){box(3,12,22,12,ink);box(6,6,14,14,ink);box(9,8,8,6,'#b7ecf5');box(4,15,20,6,'#ffb72f');box(2,22,23,6,ink);box(27,12,4,16,'#dd7836');return}
 box(1,2,30,29,'#698e72');box(1,1,29,28,k===2?'#91cf6e':'#c4c3ad')
 if(!l&&k>=2&&k<=4){
 box(2,2,28,28,c);box(6,6,20,20,'#d1ac79');box(8,8,16,16,'#aa815a')
 for(let x of [6,22])for(let y of [6,22])box(x,y,4,4,cream)
 box(8,17,16,3,ink);box(8,14,16,4,'#ffcb4f')
 for(let x of [9,15,21])box(x,14,2,4,ink)
 return}
 if(k===4||k===5){
 box(3,11,26,16,ink);box(5,13,22,12,c);box(5,18,22,7,'#8b8491')
 for(let a of [6,13]){box(a,3,6,12,ink);box(a+1,4,4,10,'#dc6753');box(a+1,7,4,3,cream)}
 for(let a=6;a<25;a+=6)box(a,20,4,4,'#ffd987')
 if(k===5){for(let j=0;j<10;j++)box(23-j/2,5+j,5,1,'#fff479');for(let j=0;j<9;j++)box(24-j/2,14+j,4,1,'#fff479')}
 if(l>1)box(21,2,5,10,ink)
 if(l===3)box(3,26,26,4,c)
 return}
 let h=l>1?4:10
 box(4,h,24,27-h,ink);box(6,h+2,20,23-h,cream)
 for(let y=20;y>h+1;y-=6)for(let x of [7,14,21])box(x,y,4,4,'#43718a')
 box(13,20,6,7,ink)
 if(k===2&&l===1||k===9){
 for(let j=0;j<7;j++){box(1+j*2,13-j*2,30-j*4,3,ink);box(3+j*2,13-j*2,26-j*4,2,k===9?c:['#da6045','#ba6947','#348e88'][Math.abs(i)%3])}
 }else{
 box(3,h,26,7,ink);box(4,h+1,24,4,c)
 if(k===3)for(let x=5;x<28;x+=6)box(x,h+1,3,6,cream)
 if(k===7||k===8){box(10,16,12,10,c);box(13,11,6,3,cream);box(15,9,2,7,cream)}
 if(l===3)box(10,0,10,4,ink)
 }
}

let cx=32,cy=32,scale=32,pan=false,hold=false,origin=null,queued=false
const cap=(v,a,b)=>Math.min(b,Math.max(a,v))
function bound(){
 scale=cap(scale,Math.max(13,Math.ceil(Math.max(map.width,map.height)/N)),Math.max(72,Math.ceil(Math.max(map.width,map.height)/N)))
 let dx=map.width/scale/2,dy=map.height/scale/2
 cx=cap(cx,dx,N-dx);cy=cap(cy,dy,N-dy)
}
function repaint(){
 bound()
 if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}
}
function resize(){
 map.width=Math.max(1,$('board').clientWidth-4);map.height=Math.max(1,$('board').clientHeight-48)
 repaint()
}
function centre(){[cx,cy]=city.home;scale=32;repaint()}
function at(e){
 let r=map.getBoundingClientRect()
 return [(e.clientX-r.left)/r.width*map.width-map.width/2,(e.clientY-r.top)/r.height*map.height-map.height/2]
}
function locate(e){
 let [x,y]=at(e);x=Math.floor(cx+x/scale);y=Math.floor(cy+y/scale)
 return x>=0&&x<N&&y>=0&&y<N?x+y*N:-1
}
function zoom(f,e){
 let [x,y]=e?at(e):[0,0],old=scale
 scale=Math.round(scale*f);bound();cx+=x*(1/old-1/scale);cy+=y*(1/old-1/scale);hover=-1;repaint()
}
function moveMode(v){if(planning)return;pan=v;$('pan').classList.toggle('on',pan);map.style.cursor=pan?'grab':'crosshair'}
$('pan').onclick=()=>moveMode(!pan)
$('in').onclick=()=>zoom(1.25)
$('out').onclick=()=>zoom(.8)
$('home').onclick=centre
$('world').onclick=overview
$('council').onclick=council
map.oncontextmenu=e=>e.preventDefault()
map.onwheel=e=>{e.preventDefault();if(!origin)zoom(e.deltaY<0?1.15:.87,e)}
map.onpointerdown=collectInput
map.onpointermove=dragInput
map.onlostpointercapture=map.onpointerup=map.onpointercancel=releaseInput
map.onpointerleave=()=>hover=-1
window.onkeydown=e=>{
 if(e.key==='Escape'&&preview){origin=null;dropPlan();repaint();return}
 if(!modal.open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoLast();return}
 if(modal.open||e.ctrlKey||e.metaKey||e.altKey||origin)return
 let k=e.key.toLowerCase()
 let d={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[k]
 if(d){e.preventDefault();cx+=d[0];cy+=d[1];hover=-1;repaint()}
 if(k===' '){hold=true;e.preventDefault()}
 if(k==='+'||k==='=')zoom(1.25)
 if(k==='-')zoom(.8)
 if(k==='m')overview()
 if(k==='escape')moveMode(true)
}
window.onkeyup=e=>{if(e.key===' ')hold=false}
window.onblur=()=>{hold=false;origin=null;dropPlan();if(city)save()}
window.onpagehide=()=>{origin=null;if(city)save()}
function overview(){
 show('City map','<canvas id=mini width=320 height=320></canvas><p>Tap to jump. The white frame marks your view. Red dots show fires.</p>')
 let m=$('mini');m.width=m.height=N*5;let c=m.getContext('2d')
 tiles.forEach((b,i)=>{
 c.fillStyle=b.fire?'#ff1f20':b.gift?'#ffd54e':b.k===11?'#4cb5d3':b.k===0?'#469255':b.k<0?'#a5dc7b':colors[b.k]||'#aa739e'
 c.fillRect(i%N*5,Math.floor(i/N)*5,5,5)
 if(b.track||b.rail){c.fillStyle='#223f65';c.fillRect(i%N*5+1,Math.floor(i/N)*5+1,3,3)}
 })
 for(let [w,col] of [[4,ink],[2,'white']]){
 c.lineWidth=w;c.strokeStyle=col;c.strokeRect((cx-map.width/scale/2)*5,(cy-map.height/scale/2)*5,map.width/scale*5,map.height/scale*5)}
 m.onclick=e=>{let r=m.getBoundingClientRect();cx=N*(e.clientX-r.left)/r.width;cy=N*(e.clientY-r.top)/r.height;modal.close();repaint()}
}

let density=2
const densityLabel=['','Low','Medium','High'],limit=b=>[0,1,3,6][b.density||2]
const zoned=b=>b.k>=2&&b.k<=4
const extraCost=b=>(b.highway?3:0)+(b.bus?4:0)+(b.track===2?12:b.track?2:0)
const lotPrice=k=>prices[k]+(k>=2&&k<=4?[-1,-30,0,100][density]:0)
function densityMenu(){
 show('Zone density','<p>Choose a limit for new homes, shops and industry. Paint over an existing zone of the same type to change its limit for $40 per tile. Lowering the limit removes excess floors.</p>')
 for(let d of [1,2,3]){
 btn(densityLabel[d]+' · '+[0,1,3,6][d]+' levels'+(density===d?' ✓':''),()=>{density=d;modal.close();select(2);tell(densityLabel[d]+' density selected for all zones.')})
 }
 panel.insertAdjacentHTML('beforeend','<p>High density needs land value 50 or higher to grow above level 3. Add nearby parks, schools or transport links. Industry also benefits from proximity to freight facilities.</p>')
}
function infrastructure(i,b,k){
 if(k===40)return inspect(i)
 if(k===39)return densityMenu()
 if(k===34&&b.highway)return
 if(k===34&&b.k>1&&b.k!==11)return tell('Upgrade a road or build on open land or water.')
 if(k===35&&(b.k!==1||b.bus))return tell('Place two stops on connected roads.')
 if((k===36||k===37)&&(b.k>1&&b.k!==11||b.track===2||k===36&&b.track))return
 if(k===37&&b.k===11)return tell('Build stations on land.')
 if(k===38&&!b.bus&&!b.track&&!b.highway)return
 if(prices[k]&&city.money<prices[k])return tell('Insufficient funds')
 city.money-=prices[k]
 if(k===34){b.bridge=!!b.bridge||b.k===11;b.k=1;b.highway=true}
 if(k===35)b.bus=true
 if(k===36||k===37){b.track=k===37?2:1;if(b.k===0)b.k=-1}
 if(k===38){if(b.bus)b.bus=false;else if(b.track)b.track=0;else b.highway=false}
 update();save();sound(k===38?'clear':'build')
}
function surfaceRoutes(){
 let lines=[],served=new Set(),stops=new Set(),ports=[],airports=[]
 for(let bus of [false,true]){
 let seen=new Set(),pass=b=>bus?b.k===1:!!b.track
 tiles.forEach((b,i)=>{
 if(!bus&&b.k===15)ports.push(i)
 if(!bus&&b.k===16)airports.push(i)
 if(seen.has(i)||!pass(b))return
 let q=[i],hubs=[];seen.add(i)
 for(let j of q){
 if(bus?tiles[j].bus:tiles[j].track===2)hubs.push(j)
 for(let v of adj(j))if(!seen.has(v)&&pass(tiles[v])){seen.add(v);q.push(v)}
 }
 if(hubs.length<2)return
 for(let h of hubs){
 stops.add(h)
 for(let v of neighbourhood[h])if(!bus||near(h,v)<=2)served.add(v)
 }
 // Find a route from each stop to the nearest connected stop.
 let linked=new Set([hubs[0]])
 for(let start of hubs.slice(1)){
 let todo=[start],prev=new Map([[start,-1]])
 for(let j of todo){
 if(linked.has(j)){
 let path=[];for(let v=j;v!==-1;v=prev.get(v))path.push(v)
 lines.push({bus,path});break
 }
 for(let v of adj(j))if(pass(tiles[v])&&!prev.has(v)){prev.set(v,j);todo.push(v)}
 }
 linked.add(start)
 }
 })
 }
 return {lines,served,stops,ports,airports}
}
function values(net){
 let value=new Uint8Array(N*N)
 tiles.forEach((b,i)=>{
 if(!zoned(b)&&tool!==40)return
 let amenity=0,noise=0
 for(let j of neighbourhood[i]){
 let a=tiles[j],w=4-near(i,j)
 if(a.k===6||a.k===9||a.k===13||a.k===17||b.k===4&&a.k===15)amenity+=w*6
 if(a.k===11||a.k===0)amenity+=w*.6
 if(a.highway)noise+=w*2
 noise+=net.traffic[j]*w*.018
 }
 value[i]=clamp(41+Math.min(36,amenity)+(net.coverage.has(i)?16:0)-noise-(b.k===4?0:net.pollution[i]*.53))
 })
 return value
}
function ageLots(a){
 tiles.forEach((b,i)=>{
 if(!zoned(b)||b.fire)return
 if(b.crane)b.crane--
 let poor=!a.active(i)||a.h<25||network.value[i]<12
 b.stress=poor?(b.stress||0)+1:0
 if(b.stress>=6&&b.l){b.l--;b.crane=0;b.stress=0;if(!b.l)b.vacant=true}
 })
}
function growthAllowed(b,i,a){
 return a.active(i)&&b.l<limit(b)&&!b.stress&&(b.l<3||network.value[i]>=50)
}
function transitReport(){
 let s=network.surface
 show('Transport','<p>'+s.lines.filter(l=>l.bus).length+' bus links · '+s.lines.filter(l=>!l.bus).length+' rail links</p><p>'+s.stops.size+' active surface stops · '+network.activeStops.length+' active metro stations</p><p>'+network.riders+' total riders · '+network.traffic.filter(n=>n>75).length+' congested road tiles</p><p>Place two bus stops on connected roads. Drag tracks between two rail stations. Bus stops serve two blocks, rail and metro serve three. Green markers show working stops.</p><p>Drag Highway over roads to upgrade capacity. Junctions form automatically. Use Remove to take off a stop, track or highway upgrade, in that order.</p>')
 btn('Show traffic',()=>{modal.close();select(28)})
 btn('Land values',()=>{modal.close();select(40);tell(notes[40])})
}
function newIcon(k){
 if(k===34){box(4,0,24,32,ink);for(let j=1;j<32;j+=8){box(10,j,2,5,cream);box(20,j,2,5,cream)}box(15,0,2,32,'#edbf46')}
 if(k===35){box(3,5,26,21,ink);box(5,7,22,15,'#ffc23c');box(7,9,18,7,'#467b9d');for(let x of [6,21])box(x,24,6,5,ink)}
 if(k===36||k===37||k===38){for(let j=2;j<32;j+=6)box(2,j,28,4,'#986747');for(let x of [7,21])box(x,0,4,32,ink);if(k===37){box(4,6,24,20,ink);box(6,8,20,14,'#e75e46');box(8,9,16,7,cream)}if(k===38)cross()}
 if(k===39||k===40)for(let j=0;j<3;j++){box(2+10*j,17-j*7,9,12+j*7,ink);box(3+10*j,19-j*7,6,8+j*7,(k===39?['#a1c75a','#64b5dc','#b48ce1']:['#e1784d','#ffcf50','#32b47a'])[j])}
}
function details(b,i,season){
 if(b.highway){
 let junction=adj(i).filter(j=>tiles[j].k===1)
 for(let j of junction){
 let dx=j%N-i%N,dy=Math.sign(j-i)*(dx?0:1)
 for(let s of [-1,1])box(15+dx*8+s*dy*7-(dx?7:0),15+dy*8+s*dx*7-(dy?7:0),dx?16:2,dy?16:2,'#e3edf3')
 }
 if(junction.length>2)box(12,12,8,8,'#e9a839')
 }
 if(b.track){
 for(let j of adj(i))if(tiles[j].track){
 let dx=j%N-i%N,dy=Math.sign(j-i)*(dx?0:1)
 for(let d=0;d<16;d+=4)box(15+dx*d-(dy?6:0),15+dy*d-(dx?6:0),dy?14:2,dx?14:2,'#865440')
 for(let s of [-1,1])box(15+dx*8+s*dy*4-(dx?7:0),15+dy*8+s*dx*4-(dy?7:0),dx?16:2,dy?16:2,ink)
 }
 box(11,11,10,10,ink)
 }
 if(b.track===2||b.bus){
 let x=b.bus?1:12
 box(x,1,17,13,ink);box(x+2,3,13,9,b.bus?'#ffc53a':'#f17155');box(x+5,4,7,6,network.surface.stops.has(i)?'#43e690':'#ac4d30')
 }
 if(b.k===2&&b.l===1){
 if(network.value[i]>=60){box(2,24,7,5,'#49bfd2');box(2,23,7,1,cream);box(26,18,4,9,'#297245')}
 if(network.value[i]<30){box(5,11,7,3,'#856452');box(21,20,4,4,'#76564a')}
 }
 if(b.k===3&&b.l&&b.l<=3){
 let roof=['#4794ce','#e76851','#904da1','#247e7d'][i%4],h=b.l===1?11:5
 for(let x=4;x<28;x+=6)box(x,h,3,6,roof)
 box(5,26,21,2,ink)
 }
 if(b.k===2&&b.l>1&&b.l<=3){
 for(let y of [15,21]){box(5,y,7,2,'#729c9c');box(20,y,7,2,'#729c9c')}
 if(i%2)box(8,5,16,3,'#dd894b')
 }
 if(zoned(b)&&b.l>=4){
 let w=b.l===6?26:22,x=16-w/2
 box(x,1,w,30,ink);box(x+2,3,w-4,26,network.value[i]>=65?['#337a82','#525594','#9e6360'][b.k-2]:['#528ba2','#5870a0','#ac7455'][b.k-2])
 for(let y=26;y>27-b.l*4;y-=4)for(let u=x+3;u<28-x;u+=5)box(u,y,3,2,(i+u+y)%3?'#b9e5ee':'#365573')
 box(x,2,w,4,colors[b.k]);box(12,0,8,3,ink)
 }
 if(zoned(b)&&b.l&&!season){box(6,b.l>=3?3:8,19,3,'#f5fcff')}
 if(b.stress&&b.l){box(5,19,6,5,'#715544');box(20,21,6,4,'#715544')}
 if(b.vacant){box(3,5,25,22,'#706866');for(let x of [6,18]){box(x,9,7,10,ink);box(x-1,13,9,3,'#ba9269')}}
 if(b.crane){box(5,3,3,26,'#ffc338');box(2,3,27,3,'#ffc338');box(23,5,1,8+sine(i),ink);box(21,12+sine(i),5,3,ink)}
 if(tool===40&&b.k!==11)box(0,0,32,32,network.value[i]>=65?'#12a765b0':network.value[i]>=50?'#9bd64aaa':network.value[i]>=30?'#f9bd32ac':'#e1483abb')
}
function surfaceVehicles(t){
 let s=network.surface
 s.lines.forEach(({bus,path},idx)=>{
 let n=path.length-1,f=n-Math.abs((t*(bus?1:1.7)+idx)%(2*n)-n),u=Math.min(n-1,Math.floor(f)),v=f-u,a=path[u],b=path[u+1]
 let x=16+32*((a%N)*(1-v)+(b%N)*v),y=16+32*(Math.floor(a/N)*(1-v)+Math.floor(b/N)*v)
 let w=Math.abs(a-b)===1?(bus?20:26):10,h=(bus?30:36)-w
 box(x-w/2-2,y-h/2-2,w+4,h+4,ink);box(x-w/2,y-h/2,w,h,bus?'#ffcc37':'#eb6058');box(x-3,y-3,6,6,cream)
 })
 for(let i of s.airports){
 let run=(t*42+i)%440-200,x=i%N*32+run,y=Math.floor(i/N)*32+16-Math.max(0,Math.abs(run)-28)*.38
 box(x-8,y+5,26,5,'#18324944');box(x-12,y-2,25,5,ink);box(x-11,y-1,23,3,'white');box(x-2,y-10,5,21,cream);box(x-11,y-5,3,11,'#fc5c49')}
 for(let i of s.ports){
 let a=adj(i).find(j=>tiles[j].k===11);if(a===undefined)continue
 let b=adj(a).find(j=>tiles[j].k===11)??a,f=.5+.5*Math.cos(t+i)
 let x=16+32*((a%N)*(1-f)+(b%N)*f),y=16+32*(Math.floor(a/N)*(1-f)+Math.floor(b/N)*f)
 box(x-10,y,20,6,ink);box(x-7,y-4,14,6,cream);box(x-4,y-7,6,4,'#ef664a')
 }
}
function atmosphere(season){
 let night=city.light===2 ? .52:city.light===1?0:Math.max(0,-Math.cos(frame*.105/9))*.52
 if(night){
 box(0,0,N*32,N*32,'rgba(13,23,70,'+night+')')
 ctx.globalAlpha=night*1.85
 tiles.forEach((b,i)=>{
 let x=i%N*32,y=Math.floor(i/N)*32
 if(Math.abs(x/32-cx)>map.width/scale/2+1||Math.abs(y/32-cy)>map.height/scale/2+1)return
 if(b.k===1&&network.live.has(i)&&i%3===0){box(x+1,y+1,9,9,'#ffd26a45');box(x+4,y+4,3,3,'#ffed99')}
 if(zoned(b)&&b.l&&stats.active(i)&&!b.fire)for(let d=0;d<Math.min(5,b.l);d++)box(x+7+(i+d)%3*6,y+20-d*3,4,2,'#ffdf78')
 });ctx.globalAlpha=1
 }
 if(city.weather!==false&&city.month%4===1){
 ctx.save();ctx.setTransform(1,0,0,1,0,0)
 for(let j=0;j<Math.min(200,map.width/5);j++)box((j*173+frame*2)%map.width,(j*97+frame*(season?16:3))%map.height,season?1:3,season?9:3,'#ffffff99')
 ctx.restore()
 }
}

function draw(){
 g=ctx;let t=frame/10
 let ox=Math.round(map.width/2-cx*scale),oy=Math.round(map.height/2-cy*scale)
 ctx.setTransform(scale/32,0,0,scale/32,ox,oy)
 let season=Math.floor(((city.month+1)%12)/3)
 let grass=[['#d4e8df','#e2f1ef','#e7f6f2','#d9eeec'],['#99d775','#9fd978','#a5dc7b','#a1d973'],['#87cc6d','#8dcf6e','#91d272','#91ce70'],['#d3bf67','#e0c377','#e3c477','#d3c376']][season]
 tiles.forEach(({k,l,fire},i)=>{
 let X=(i%N)*scale+ox,Y=Math.floor(i/N)*scale+oy
 if(X>=map.width||Y>=map.height||X+scale<=0||Y+scale<=0)return
 ctx.save();ctx.translate(i%N*32,Math.floor(i/N)*32)
 box(0,0,32,32,grass[i*37%7%4])
 box(4+i%19,5+i*7%22,3,2,'#84c669');box(8+i%14,8+i*13%20,2,3,'#bde68a')
 landArt(tiles[i],i);if(isDistrict(k))drawDistrict(tiles[i],i)
 else if(tiles[i].gift)landmark(tiles[i].gift)
 else if(k>=0)sprite(k,l,i,t)
 if(k===0&&season===3){box(7,7,8,7,'#e89737');box(17,16,9,7,'#c96732')}
 if(city.scenario===0&&!city.result&&i%N===14)box(29,0,3,32,'#ffef82');if(k===0&&!season){box(8,5,7,4,cream);box(18,14,7,4,cream)}
 if(k===11){for(let j of adj(i))if(tiles[j].k!==11){let d=j-i;box(d===1?29:0,d===N?29:0,Math.abs(d)===1?3:32,Math.abs(d)===N?3:32,'#ffdf99')}}
 if((k===5||k===4&&l)&&i%2===0)for(let j=0;j<3;j++){let y=(frame+i+j*5)%15;box(7+y/3,3-y,5,5,'#eef4e4b0')}
 if(fire){box(8,12+sine(i),16,15,'#fc4f23');box(12,9-sine(i),8,16,'#ffb11a');box(14,16,5,10,cream)}
 if(!pan&&tool&&k<=0){box(0,0,32,1,'#48864837');box(0,0,1,32,'#48864837')}
 streetDetails(tiles[i],i,season);if(!metro(tool))details(tiles[i],i,season);layer(i,tiles[i]);civilLayer(i,tiles[i]);serviceLayer(tiles[i],i);if(i===hover){ctx.strokeStyle='#fff9cb';ctx.lineWidth=3;ctx.strokeRect(2,2,28,28)}
 ctx.restore()
 })
 previewDraw();if(metro(tool)){trains();return}if([24,25,28,40,45,46,47,48].includes(tool))return;surfaceVehicles(t);vehicles();for(let a of cars){let d=a.to-a.i,x=a.i%N*32+12,y=Math.floor(a.i/N)*32+12
 if(Math.abs(d)===1)x+=d*a.p;else y+=d/N*a.p
 box(x,y,8,8,ink);box(x+1,y+1,6,5,a.c)}
 overhead();atmosphere(season);eventSprite()
}
function sine(i){return Math.round(3*Math.sin(frame+i))}
let cars=[]
function traffic(){
 cars=cars.filter(a=>tiles[a.i].k===1&&tiles[a.to].k===1)
 if(cars.length<Math.min(75,stats.roads/4)&&stats.p){
 let i=network.street[Math.floor(rand()*network.street.length)];if(tiles[i]?.k===1)cars.push({i,to:i,p:32,c:['#ff8362',cream,'#67d5fc'][i%3]})}
 let occupied=new Set(cars.map(a=>a.i))
 cars=cars.filter(a=>{
 if(a.to!==a.i&&a.p>=21&&occupied.has(a.to)&&cars.some(b=>b.i===a.to&&b.to!==a.i&&b.p<19))return true
 a.p+=(tiles[a.i].highway?4:2.5)*Math.max(.25,1-network.traffic[a.i]*.008);if(a.p>=32){let prev=a.i;a.i=a.to;let road=tiles[a.i]
 if(road.control===69&&Math.floor(frame/15)%2===0){a.p=31;return true}
 let next=adj(a.i).filter(j=>tiles[j].k===1&&j!==prev&&(!road.dir||j-a.i===road.dir)&&tiles[j].dir!==a.i-j);a.to=next[Math.floor(rand()*next.length)]??(road.dir?a.i:prev);a.p=0}return a.i!==a.to})
}
const key='pocketmayor1',audio={}
for(let n of ['bay','town','build','clear','cash','error','click','siren']){
 let a=audio[n]=new Audio('audio/'+n+(n==='bay'?'.mp3':'.wav'));a.loop=['bay','town'].includes(n)}
let music=.24,fx=.5,started=false
function sound(n){if(planning)return;let a=audio[n];a.volume=n==='bay'?music:n==='town'?fx*.12:fx*.65;if(!a.loop)a.currentTime=0;if(a.volume)a.play().catch(()=>{});else a.pause()}
function ambient(){mix()}
document.addEventListener('pointerdown',()=>{if(!started){started=true;ambient()}})
function tell(s){if(planning){warning=s;return}clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=s;timer=setTimeout(()=>$('toast').hidden=true,2700)}
let saveTimer
function save(k=key){if(planning)return true
 if(k===key){
 clearTimeout(saveTimer)
 if(origin&&!origin.moving){saveTimer=setTimeout(()=>{if(!origin)save()},180);return true}
 }
 try{localStorage.setItem(k,JSON.stringify(city));return true}catch{tell('Saving unavailable. Export your city instead.');return false}}
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function terrain(){
 let bend=rand()*6,land=Array.from({length:(N*N)},(_,i)=>{
 let x=i%N,y=Math.floor(i/N),water=Math.abs(x-21-4*Math.sin(y*.18+bend))<1.45||(x-45)**2+(y-41)**2<25+rand()*8||(x-10)**2+(y-14)**2<18||(x-49)**2+(y-13)**2<32||y>56+3*Math.sin(x*.18+bend)
 return {k:water?11:rand()<.19?0:-1,l:0}})
 return land
}
function fresh(starter){
 setSize(64)
 let land=terrain()
 if(starter){
 for(let y=8;y<=14;y++)for(let x=9;x<=16;x++){
 let k=y===9||y===13?1:x===10||x===15?1:-1
 land[x+20+(y+20)*N]={k,l:0}}
 for(let [x,y,k] of [[9,8,5],[11,8,2],[12,8,2],[13,8,2],[15,8,3],[11,10,2],[12,10,6],[14,10,3],[15,14,4],[16,14,4]])land[x+20+(y+20)*N]={k,l:1}
 }
 load({tiles:land,version:4,grace:0,tax:8,money:20000,month:0,peak:0})
}
function load(obj){
 if(!obj||!Array.isArray(obj.tiles)||![576,1600,4096,6400].includes(obj.tiles.length)||obj.tiles.some(a=>!a||!Number.isInteger(a.k)||a.k< -1||(a.k>18&&!isPlant(a.k)&&!isDistrict(a.k))||a.k===10||![0,1,2,3,4,5,6].includes(a.l)||a.fire!==undefined&&(!Number.isInteger(a.fire)||a.fire<0||a.fire>4))||!['tax','money','month','peak'].every(n=>Number.isSafeInteger(obj[n]))||obj.tax<0||obj.tax>20||obj.month<0)throw Error()
 setSize(obj.tiles.length===576?64:Math.sqrt(obj.tiles.length));initializeRegion(obj)
 if(obj.tiles.length===576){
 let land=terrain()
 obj.tiles.forEach((b,i)=>land[20+i%24+(20+Math.floor(i/24))*N]=b)
 obj.tiles=land
 }
 if(![0,1,2].includes(obj.scenario))delete obj.scenario
 if(![-1,1].includes(obj.result))obj.result=0
 obj.loan=Number.isInteger(obj.loan)&&obj.loan>0&&obj.loan<=24?obj.loan:0
 obj.won=Array.isArray(obj.won)?[0,1,2,3].filter(i=>obj.won.includes(i)):[]
 obj.history=Array.isArray(obj.history)?obj.history.filter(r=>Array.isArray(r)&&r.length===3&&r.every(Number.isSafeInteger)).slice(-12):[]
 let used=new Set()
 for(let b of obj.tiles){if(b.k!==6||(!Number.isInteger(b.gift)||b.gift<1||b.gift>14)||used.has(b.gift))delete b.gift;else used.add(b.gift)}
 initCivic(obj);resetExpansion(obj);city=obj;tiles=obj.tiles;
 density=2
 for(let b of tiles){
 b.density=[1,2,3].includes(b.density)?b.density:2
 b.l=Math.min(b.l,limit(b))
 if(b.k!==1){delete b.highway;delete b.bus}
 if(![1,2].includes(b.track)||b.k>1&&b.k!==11)delete b.track
 b.stress=Number.isInteger(b.stress)?cap(b.stress,0,6):0
 b.crane=b.crane===1?1:0
 }
 [cx,cy]=city.home;scale=32;bound();for(let b of tiles){b.rail=[1,2].includes(b.rail)?b.rail:0;b.wire=b.wire===true}renderTools(0);cars=[];time=0;hover=-1;setSpeed(1);select(1);moveMode(true);update();save();repaint();mix()
}
function compute(){
 network=networkStats();network.value=values(network)
 let {live,coverage,riders,penalty}=network,count=Array(67).fill(0),cost=0
 tiles.forEach(({k,fire,wire,rail},i)=>{if(tiles[i].root!=null&&tiles[i].root!==i)return;cost+=(tiles[i].pipe?1:0)+extraCost(tiles[i])+(upkeep[k]||0)+(wire?1:0)+(rail===2?6:rail?1:0);if(k>=0&&!fire)count[k]++})
 let active=i=>!tiles[i].damage&&(coverage.has(i)||adj(i).some(j=>tiles[j].k===1))&&(live.has(i)||adj(i).some(j=>live.has(j))),p=0,shops=0,ind=0,off=0,fires=0
 tiles.forEach(({k,l,fire},i)=>{if(fire)fires++;if(k<2||k>4||fire)return;if(!active(i)){off++;return}if(k===2)p+=l*10;if(k===3)shops+=l*6;if(k===4)ind+=l*9})
 let gifts=new Set(tiles.map(b=>b.gift))
 cost+=(city.loan?250:0)-5*[...gifts].filter(id=>id&&id!==3).length
 count[6]-=[...gifts].filter(id=>id&&id!==3).length
 let u=supply(),f=finance(cost);cost=f.total+policyCost()
 let life=lifeModel(network,p,shops,ind,count,u,gifts,active)
 let jobs=life.jobs,h=clamp(78+[7,0,-7,8][city.mode]-u.loss+life.mood+(gifts.has(1)?3:0)+(gifts.has(3)?5:0)-penalty+Math.min(6,count[17]*3)+Math.min(6,riders/10)+(8-city.tax)*4+Math.min(12,count[6]*4)-Math.max(0,ind/15-count[6]*3)-Math.max(0,p*.6-jobs)*.25-fires*12)
 let demand=[clamp(55+jobs*2-p*1.15+(h-75)*2),clamp(40+Math.min(40,count[14]*20+count[16]*20)+p*.9-shops*3),clamp(45+p*1.1-ind*3)]
 for(let i=0;i<3;i++)demand[i]=clamp(demand[i]+(8-city.rates[i])*4+city.cycle*12+(i===1?Math.min(24,life.visitors/30):0))
 if(policy(3))demand[2]=clamp(demand[2]+20)
 if(policy(4))demand[1]=clamp(demand[1]+14)
 if(policy(5))demand[2]=clamp(demand[2]-12)
 if(policy(6))demand[0]=clamp(demand[0]+16)
 let levy=Math.round((p*city.rates[0]+Math.min(jobs,p)*1.6*(shops+ind?(shops*city.rates[1]+ind*city.rates[2]*(policy(3) ? .75 : 1))/(shops+ind):city.rates[1]))*.22)
 let income=levy+u.revenue
 let fees=Math.round((policy(0)?0:riders*.7)+Math.min(ind*2,160*count[15])+Math.min(p*.6,210*count[14])+Math.min(p*.25,85*count[17])+Math.min(p*.8,450*count[16]))
 income+=life.passive+fees+(policy(4)?Math.round(.4*(Math.min(life.visitors,p*1.6)+Math.min(p*.6,210*count[14])+Math.min(p*.25,85*count[17]))):0)+(gifts.has(2)?100:0)+(gifts.has(4)?260:0)
 return {life,u,paid:f.paid,levy,fees,p,jobs,h,demand,count,active,roads:count[1],income,cost,net:income-cost,off,fires}
}
function month(){
 let a=stats;city.month++;if(!freeBuild())city.money+=a.net;policyMonth()
 if(a.net>0&&city.month%6===0)sound('cash')
 tiles.forEach((b,i)=>{
 if(!b.fire)return
 let travel=a.life.fire.distance[i],reached=travel<=18
 b.fire-=reached?(travel<7?3:2):1
 if(b.fire<=0){b.fire=0;if(!reached)b.l=0}
 })
 monthlyLife(a)
 emergencyTick(a);ageLots(a)
 for(let k=2;k<=4;k++){
 let options=tiles.map((b,i)=>({b,i})).filter(({b,i})=>b.k===k&&!b.fire&&growthAllowed(b,i,a)).sort((u,v)=>u.b.l-v.b.l||network.value[v.i]-network.value[u.i])
 for(let {b} of options.slice(0,1+Math.floor(a.p/300)))if(b&&a.demand[k-2]>5&&a.h>=35&&rand()<(city.mode===2 ? .55 : 1)*(.45+a.demand[k-2]/120)&&(!b.l||city.month%[2,3,4,1][city.mode]===0)){b.l++;b.crane=1;b.vacant=false}
 }
 if(city.risk&&a.p>=40&&!a.fires&&!tiles.some(b=>b.fire)&&rand()<[0,.015,.035,.065][city.risk]){let b=tiles.filter(b=>b.k>=2&&b.k<=4&&b.l);if(b.length){let fireLot=b[Math.floor(rand()*b.length)];fireLot.fire=4;publish('Fire breaks out','City crews urge residents to check fire coverage.',tiles.indexOf(fireLot));sound('siren');tell(a.life.fire.distance[tiles.indexOf(fireLot)]<=18?'Fire crews responding!':'Fire outside coverage! Connect a nearby fire hall.')}}
 let peak=city.peak;finishMonth();headlines(peak);recordMonth()
 for(let n of goals)if(peak<n&&city.peak>=n){city.celebrate=frame+35;sound('cash');tell(n+' residents! '+(names[unlock.indexOf(n)]?names[unlock.indexOf(n)]+' unlocked.':'New milestone!'))}
 save()
}
function update(){if(planning)return
 let a=stats=compute();city.peak=Math.max(city.peak,a.p);$('townBanner').textContent=city.name+' · '+rankFor(city.peak)
 $('funds').textContent=freeBuild()?'∞':cash(city.money);$('pop').textContent=a.p;$('happy').textContent=a.h+'%'
 $('date').textContent='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[city.month%12]+' '+(2000+Math.floor(city.month/12))
 let n=goals.find(x=>x>city.peak)
 let tip=scenarios[city.scenario]&&!city.result?scenarios[city.scenario][0]+' · '+(scenarios[city.scenario][2]-city.month)+' months left. See Mayor for goals.':metro(tool)?network.activeStops.length+" of "+network.counts+" stations active · "+network.metroRiders+" metro riders. "+(network.activeStops.length?"Blue areas have service.":"Join two stations with tunnels."):a.fires?'Fire in town! See Mayor → Alerts.':![5,12,62,63,64].some(k=>a.count[k])?'Place a power plant beside a road.':!a.roads?'Build roads beside your power plant.':a.off?a.off+' zones need power or transport.':a.h<40?'Lower taxes or build a park.':'Zone '+names[a.demand.indexOf(Math.max(...a.demand))+2].toLowerCase()+' beside a powered road.'
 $('goal').innerHTML='<small>Town goal</small><h3>'+(n?'Reach '+n+' people':'Metropolis')+'</h3>'+(n?'<progress value="'+city.peak+'" max="'+n+'"></progress>':'')+'<p id=tip>'+tip+'</p>'
 $('demand').innerHTML='<h3>Demand</h3>'+a.demand.map((v,i)=>names[i+2]+'<progress style="accent-color:'+colors[i+2]+'" value="'+v+'" max="100"></progress>').join('')+'<small>Monthly balance</small>'+(a.net>=0?'+':'−')+cash(Math.abs(a.net))
 Array.from($('tools').children).forEach((b,i)=>b.style.opacity=!freeBuild()&&city.peak<unlock[pages[page][i]] ? .52 : 1)
 $('paper').textContent=city.unread?'News •':'News'
 if(a.u.loss&&!metro(tool)&&!scenarios[city.scenario])$('tip').textContent='Service shortages · More → Utilities'
 $('score').textContent=city.points+' pts';$('undo').disabled=!undoStack.length
 labelMayor();dirty=true
}
function select(k){if(planning)return;moveMode(false);tool=k;Array.from($('tools').children).forEach((b,i)=>b.classList.toggle('on',pages[page][i]===k));$('cost').textContent=(k>=30&&k<34?prizes[k-30][0]:k>=2&&k<=4?densityLabel[density]+' '+names[k]:names[k])+(prices[k]?' · '+cash(Math.round(lotPrice(k)*factor())):'');if(tiles)update();dirty=true}
function build(i){
 let b=tiles[i],k=tool
 if(k>=51)return districtBuild(i,k)
 if(k===10&&b?.root!=null){
 let price=city.money<10?0:10
 for(let j of spanOf(b.root)){
 let c=tiles[j];if(c?.root===b.root)tiles[j]={k:-1,l:0,wire:c.wire,rail:c.rail,pipe:c.pipe}
 }
 city.money-=price;return
 }
 if(!b)return
 if(isUtility(k))return utilityBuild(i,b,k)
 if(k>=34)return infrastructure(i,b,k)
 if(zoned(b)&&b.k===k){
 if((b.density||2)===density)return
 if(city.money<40)return tell('Insufficient funds')
 city.money-=40;b.density=density;b.l=Math.min(b.l,limit(b));update();save();return
 }
 if(b.track&&k!==10&&k!==1&&(k<19||k>=30))return tell('Remove the surface track first.')
 if(k>=30)return award(i,k-30)
 if(k>=19)return overlayBuild(i,b,k)
 if(k===15&&!adj(i).some(j=>tiles[j].k===11||tiles[j].bridge))return tell('Build your seaport beside water.')
 if(k===18&&b.k===0)return
 if(!b||b.k===k||k===10&&b.k<0)return
 if(b.k===11&&k!==1||b.k>0&&b.k!==11&&k!==10){tell(b.k===11?'Only roads can cross water.':'Clear this tile first.');return}
 let price=k===10&&city.money<10?0:lotPrice(k)
 if(city.money<price&&price){tell('Insufficient funds');sound('error');return}
 city.money-=price;tiles[i]={pipe:b.pipe,density,track:k===1?b.track:0,wire:b.wire,rail:b.rail,k:k===18?0:k===10?(b.bridge?11:-1):k,l:0,bridge:k===1&&b.k===11}
 sound(k===10?'clear':'build');update();save()
 if(k>=2&&k<=4&&!stats.active(i))tell('This zone needs power and a road or metro stop.')
}

const pages=[[1,2,3,4,5,6,7,8,9,10],[19,27,12,13,14,15,16,17,18,10],[20,21,22,26,24,25,28,23,19,1],[34,35,36,37,38,39,40,50,23,10],[41,42,43,44,45,46,47,48,49,50]]
Object.assign(names,{34:'Highway',35:'Bus stop',36:'Tracks',37:'Rail stop',38:'Remove',39:'Density',40:'Value'})
Object.assign(prices,{34:65,35:100,36:35,37:350,38:0,39:0,40:0})
const notes={
41:'Connect a tower to pipes. Supplies 400 units.',42:'Connect to the water network. Treats 650 units.',43:'Connect by road. Handles 500 units and creates pollution.',44:'Connect by road. Recycles 350 units and earns fees.',45:'Drag pipes from a tower to zones and treatment.',46:'Drag to remove underground pipes.',47:'Red lots need water or treatment. Tap to inspect.',48:'Red lots miss pickup. Green roads have waste service.',49:'Tap or drag over damaged lots to reopen them.',50:'View utility capacity and construction tools.',
34:'Drag over roads to upgrade them. Junctions form automatically.',35:'Add two stops along connected roads.',36:'Drag surface rail across land, roads or water.',37:'Place two rail stops on linked tracks.',38:'Remove a bus stop, track or highway upgrade.',39:'Set density for homes, shops and industry.',40:'Land value · Green 50 or higher, gold 30–49, red below 30. Tap for details.',
1:'Drag to build roads and bridges. Roads carry electricity.',2:'Homes need power and road or metro access.',3:'Shops create jobs and need customers.',4:'Factories create jobs and pollution.',5:'Powers adjacent roads and lines.',6:'Improves happiness and cleans nearby air.',7:'Connect by road. Traffic slows emergency crews.',8:'Reduces crime within patrol coverage.',9:'Educates nearby students. Inspect to check seats.',10:'Removes surface buildings. Cables and tunnels stay.',
12:'Clean power with lower running costs.',13:'Provides health care. Up to two hospitals improve happiness.',14:'Attracts visitors, increases shop demand and earns ticket revenue.',15:'Build beside water. Earn export fees from industrial jobs.',16:'Earn passenger fees and attract shoppers. Causes noise and pollution.',17:'Raises happiness and earns admission fees.',18:'Plant trees to reduce nearby pollution.',
19:'Drag across land, water or buildings to link electric grids.',27:'Remove cables without disturbing buildings.',20:'Drag tunnels below any tile. Join two stations to start service.',21:'Tap a tunnel or empty space to add a station. Service reaches three tiles.',22:'Remove a station or tunnel segment.',26:'Green stations are in service. Blue shading shows their reach.',24:'Gold shows power. Red zones need a connection.',25:'Darker red means more pollution. Plant trees near factories.',28:'Green roads are quiet. Orange and red roads need transit.',23:'Tap any tile to see its status and costs.'}
let page=0,network
const metro=k=>[20,21,22,26].includes(k)
const near=(i,j)=>Math.abs(i%N-j%N)+Math.abs(Math.floor(i/N)-Math.floor(j/N))
function networkStats(){
 let surface=surfaceRoutes(),live=new Set(),activeStops=[],visited=new Set(),pollution=new Uint8Array((N*N)),coverage=new Set(),runs=[],sources=[],counts=0
 tiles.forEach((b,i)=>{
 if([5,12,62,63,64].includes(b.k)){sources.push(i);live.add(i)}
 if(b.rail&&!visited.has(i)){
 let q=[i],stops=[];visited.add(i)
 for(let j of q){if(tiles[j].rail===2)stops.push(j);for(let v of adj(j))if(tiles[v].rail&&!visited.has(v)){visited.add(v);q.push(v)}}
 if(stops.length>=2){activeStops.push(...stops);runs.push(q)}
 }
 if(b.rail===2)counts++
 })
 for(let i of sources)for(let j of adj(i))if(!live.has(j)&&(tiles[j].k===1||tiles[j].wire)){live.add(j);sources.push(j)}
 for(let stop of activeStops)for(let j of neighbourhood[stop])coverage.add(j)
 let metroRiders=0;let metroArea=new Set(coverage);for(let j of surface.served)coverage.add(j)
 let riders=0,congestion=0,smog=0,homes=0,traffic=new Uint8Array((N*N))
 tiles.forEach((b,i)=>{
 if(coverage.has(i)){if(b.k===2&&!b.fire&&adj(i).concat(i).some(j=>live.has(j))){riders+=b.l*(policy(0)?8:6);if(metroArea.has(i))metroRiders+=b.l*(policy(0)?8:6)}}
 if(b.k===1||zoned(b)||tool===25||tool===40){
 let dirt=0,flow=0
 for(let j of neighbourhood[i]){
 let a=tiles[j],d=near(i,j)
 dirt+=(a.k===64?3:a.k===43?(policy(1)?6:12):a.k===5?16:a.k===16?13:a.k===4?(policy(5)?2:4)*a.l:a.k===6?-6:a.k===0?(policy(2)?-3:-2):0)*(4-d)
 if(d<=2&&a.k>=2&&a.k<=4)flow+=a.l*(3-d)
 }
 pollution[i]=clamp(dirt)
 if(b.k===2&&b.l){homes+=b.l;smog+=pollution[i]*b.l}
 if(b.k===1){traffic[i]=clamp(flow*(coverage.has(i)?policy(0)?1:2:5)*100/city.funds[3]*(b.highway ? .43 : 1)*(1+(b.wear||0)/200)*(b.control===68?.60:b.control===69?.75:b.dir?.85:1));congestion+=Math.max(0,traffic[i]-55)}
 }
 })
 return {surface,metroRiders,metroArea,street:tiles.flatMap((b,i)=>b.k===1?[i]:[]),live,coverage,activeStops,counts,riders,runs,traffic,pollution,penalty:Math.round(smog/Math.max(1,homes)/4+Math.min(12,congestion/100))}
}
const neighboursForSize=()=>Array.from({length:N*N},(_,i)=>{
 let out=[]
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
 let j=i+dy*N+dx
 if(j>=0&&j<N*N&&near(i,j)<=3)out.push(j)}
 return out
})
let neighbourhood=neighboursForSize()
function extraSprite(k,t){
 if(k===18){tree(15,16,0);return}
 if(k===12){
 box(4,25,24,4,'#4a9c79');box(14,10,4,17,ink);box(15,11,2,15,cream)
 for(let a=0;a<3;a++)for(let d=1;d<13;d++){let r=a*2.094+t*.8,x=15+Math.sin(r)*d,y=12+Math.cos(r)*d;box(x-1,y-1,5,5,ink);box(x,y,3,3,cream)}
 box(14,11,5,5,'#ff9843');return}
 if(k===19||k===27||k===24){box(14,3,4,27,ink);box(4,8,24,4,ink);box(7,4,3,5,'#e99814');box(22,4,3,5,'#e99814');if(k===27)cross();if(k===24)box(2,18,28,5,'#f5bb21');return}
 if(k===23){box(4,3,19,19,ink);box(7,6,13,13,'#8edcea');for(let i=0;i<10;i++)box(17+i,17+i,5,5,ink);return}
 if(k===25){for(let i=0;i<3;i++)box(2+i*9,20-i*6,8,10+i*6,['#ffd647','#fa8138','#e54b43'][i]);return}
 if(k===28){box(8,1,16,30,ink);for(let i=0;i<3;i++)box(12,4+i*9,8,6,['#ee5544','#ffbd31','#62cc69'][i]);return}
 if(k>=20){box(1,8,30,16,ink);for(let j=3;j<=29;j+=6)box(j,10,3,12,'#c8ad92');for(let y of [11,19])box(1,y,30,2,cream);if(k===21||k===26){box(6,5,20,22,ink);box(9,8,14,16,k===21?'#24a6d5':'#42ce87');box(11,10,10,6,cream)}if(k===22)cross();return}
 box(1,3,30,28,ink);box(3,5,26,23,['#fff7dc','#38a765','#499ac5','#647484','#e5b179'][k-13])
 if(k===13){box(6,13,20,6,'#ea5346');box(13,6,6,20,'#ea5346')}
 if(k===14){for(let x of [5,15,25])box(x,7,2,19,cream);box(4,7,24,2,cream);box(4,24,24,2,cream)}
 if(k===15){box(4,6,6,20,'#b07a4e');box(5,6,20,3,'#f4ba3f');box(22,8,2,9,ink);box(14,17,14,7,cream);box(16,14,6,5,'#fa6546')}
 if(k===16){box(14,5,4,22,cream);box(5,13,22,5,cream);box(10,23,12,3,cream)}
 if(k===17){for(let x of [6,13,20])box(x,12,4,14,cream);box(4,8,24,4,'#9d5947');box(10,5,12,4,'#9d5947')}
}
function cross(){for(let i=0;i<18;i++){box(5+i,5+i,4,4,'#ed4939');box(22-i,5+i,4,4,'#ed4939')}}
function layer(i,b){
 let {live,coverage,activeStops,traffic,pollution}=network
 if(tool===25&&pollution[i])box(0,0,32,32,'rgba(235,35,8,'+(.15+pollution[i]*.007)+')')
 if(tool===28&&b.k===1)box(0,0,32,32,traffic[i]>75?'#e2312ccc':traffic[i]>45?'#ff9e21cc':'#2cc678ab')
 if(tool===24)box(0,0,32,32,live.has(i)||stats.active(i)&&b.k>=2&&b.k<=4?'#ffdb35b0':b.k>=2&&b.k<=4?'#f74646bb':'#16274077')
 let sub=metro(tool)
 if(sub)box(0,0,32,32,network.metroArea.has(i)?'#1669a788':'#13243db8')
 if(sub?b.rail:b.wire){
 let colour=sub?'#76eaff':live.has(i)?'#ffdc43':'#c6bec0'
 for(let j of adj(i))if(sub?tiles[j].rail:tiles[j].wire||[1,5,12].includes(tiles[j].k)){
 let dx=j%N-i%N,dy=Math.sign(j-i)*(dx?0:1)
 for(let w of [8,4])box(16-w/2+Math.min(dx,0)*16,16-w/2+Math.min(dy,0)*16,w+16*Math.abs(dx),w+16*Math.abs(dy),w===8?ink:colour)
 }
 let r=sub&&b.rail===2?11:6
 box(16-r,16-r,r*2,r*2,ink);box(19-r,19-r,r*2-6,r*2-6,sub&&r===11?activeStops.includes(i)?'#4ff48b':'#ffaf37':colour)
 if(r===11)box(12,12,8,8,ink)
 }
}
function renderTools(n){
 page=n;$('catalog').textContent=categories[n]+' ▾';$('tools').innerHTML=''
 Array.from($('tabs').children).forEach((b,i)=>b.classList.toggle('on',i===n))
 for(let k of pages[n]){
 let b=document.createElement('button');b.innerHTML='<canvas width=32 height=32></canvas>'+names[k];b.title=names[k]+' · '+cash(Math.round(lotPrice(k)*factor()))+' · '+notes[k];b.setAttribute('aria-label',names[k]);b.onclick=()=>{
 if(!freeBuild()&&city.peak<unlock[k])return tell(names[k]+' unlocks at '+unlock[k]+' residents.')
 if(k===50)return utilityMenu();if(k===39)return densityMenu();sound('click');select(k);if(k>=12||[7,8,9].includes(k))tell(notes[k])}
 $('tools').append(b);g=b.firstChild.getContext('2d');sprite(k)
 }
 g=ctx;select(pages[n][0]);if(n>=3)moveMode(true)
}
function inspect(i){
 let b=tiles[i],k=b.k,a=stats,powered=network.live.has(i)||adj(i).some(j=>network.live.has(j)),access=network.coverage.has(i)||adj(i).some(j=>tiles[j].k===1)
 let text=k>=2&&k<=4?'<p>'+(b.fire?'On fire':!powered?'Needs power':!access?'Needs a road or metro station':!b.l?a.h<35?'Waiting for happier residents':a.demand[k-2]<=5?'Waiting for demand':'Ready for construction':'Level '+b.l+' of '+limit(b)+' · '+b.l*[10,6,9][k-2]+(k===2?' residents':' jobs'))+'</p>':''
 if(zoned(b))text+='<p>'+densityLabel[b.density||2]+' density · Land value '+network.value[i]+'/100</p><p>'+(b.vacant?'Vacant. Restore service and demand.':b.stress?'Deteriorating. Check utilities, pollution and happiness.':b.l>=3&&limit(b)>3&&network.value[i]<50?'Needs land value 50 to grow taller.':network.value[i]>=65?'Premium district':network.value[i]>=35?'Established district':'Low-value district')+'</p>'
 if(zoned(b)&&b.l)text+='<p>'+[stats.u.dry.has(i)?'No water':'Water ✓',stats.u.dirty.has(i)?'Untreated':'Sewage ✓',stats.u.missed.has(i)?'Missed pickup':'Waste ✓'].join(' · ')+'</p>'
 if(b.damage)text='<p>'+hazards[b.hit]+' · Closed for '+b.damage+' months. Repair for $60.</p>'
 if(b.bus||b.track||b.highway)text+='<p>'+(b.highway?'Highway · ':'')+(b.bus?'Bus stop · ':'')+(b.track===2?'Rail station · ':b.track?'Tracks · ':'')+(network.surface.stops.has(i)?'In service':'')+'</p>'
 let prize=b.gift>4?giftList[b.gift-5]:prizes[b.gift-1],v=stats.life
 if(zoned(b))text+='<p>Crime '+v.crime[i]+'/100 · '+(v.police[i]?'Patrolled':'No patrol')+' · '+(v.medical[i]?'Hospital nearby':'No hospital nearby')+'</p><p>'+(v.fire.distance[i]<=18?'Fire route · '+Math.ceil(v.fire.distance[i])+' travel units':'No fire route')+(v.students[i]?' · '+v.students[i]+' students need seats':'')+'</p>'
 if(k===9)text+='<p>'+v.seatMap[i]+' / '+Math.round(90*city.funds[2]/100)+' seats filled</p>'
 if(k===1)text+='<p>Road condition '+(100-(b.wear||0))+'%</p>'
 show(b.gift?prize[0]:k===0?'Trees':k<0?'Open land':names[k],text+'<p>'+(b.gift?prize[2]:notes[k]||'')+'</p><p>'+(powered?'Power available':'No nearby power')+(b.wire?' · Cable':'')+'</p><p>'+(b.rail===2?'Station · ':b.rail?'Tunnel · ':'')+(network.metroArea.has(i)?'Metro access':network.surface.served.has(i)?'Surface transit':'Outside transit coverage')+'</p><p>Upkeep '+cash(extraCost(b)+(b.pipe?1:0)+(b.gift&&b.gift!==3?0:upkeep[k]||0)+(b.wire?1:0)+(b.rail===2?6:b.rail?1:0))+' / month</p>')
}
function overlayBuild(i,b,k){
 if(k===23){inspect(i);return}
 if([24,25,26,28].includes(k))return
 if(k===19&&b.wire||k===27&&!b.wire||k===22&&!b.rail||k===20&&b.rail||k===21&&b.rail===2)return
 if(city.money<prices[k]&&prices[k])return tell('Insufficient funds')
 city.money-=prices[k]
 if(k===19||k===27)b.wire=k===19
 else b.rail=k===21?2:k===20?1:0
 sound(k===22||k===27?'clear':'build');update();save()
}

Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>{renderTools(i);if(i===2)tell('Drag tunnels, then place two stations on the same line.')})
g=$('logo').getContext('2d');sprite(2,3);g=ctx
function setSpeed(n){speed=n;Array.from($('clock').querySelectorAll('button')).forEach(b=>b.classList.toggle('on',+b.value===n))}
for(let n of [0,1,2,4]){let b=document.createElement('button');b.value=n;b.textContent=n?n+'×':'Ⅱ';b.onclick=()=>setSpeed(n);$('clock').append(b)}
function show(title,html){modal.scrollTop=0;panel.innerHTML='<h2>'+title+'</h2>'+html;if(!modal.open)modal.showModal()}
function btn(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b)}
$('exit').onclick=()=>modal.close()
const scenarios=[
 ['River crossing','Grow to 180 residents with 40 or more on or west of the gold boundary across the river.',60,a=>a.p>=180&&tiles.reduce((n,b,i)=>n+(i%N<=14&&b.k===2&&a.active(i)&&!b.fire?10*b.l:0),0)>=40],
 ['Rush hour','Serve 90 riders and reach 240 residents with at least 75% happiness.',72,a=>network.metroRiders>=90&&a.p>=240&&a.h>=75],
 ['Green capital','Reach 400 residents, 90% happiness and a positive balance using only wind power.',96,a=>a.p>=400&&a.h>=90&&a.net>0&&a.count[12]&&!a.count[5]]
]
function scenarioMenu(){
 show('Scenarios','<p>Start with a small town and $20,000. You can keep building after the deadline.</p>')
 scenarios.forEach(([title,desc,limit],id)=>{
 btn(title+' · '+limit+' months',()=>confirmAction('Replace your autosave and start '+title+'?',()=>{
 fresh(true);city.scenario=id;city.result=0;setSpeed(0);update();save();tell('Paused · Choose a speed to begin.')
 }))
 panel.insertAdjacentHTML('beforeend','<p>'+desc+'</p>')})
 btn('Back',files)
}
function progressText(){
 let s=scenarios[city.scenario];if(!s)return ''
 let n=city.scenario===0?tiles.reduce((sum,b,i)=>sum+(i%N<=14&&b.k===2&&stats.active(i)&&!b.fire?b.l*10:0),0)+' west-side residents':city.scenario===1?network.metroRiders+' riders':stats.count[12]+' turbines · '+stats.count[5]+' conventional plants'
 return '<h3>'+s[0]+'</h3><p>'+s[1]+'</p><b>'+n+' · '+(city.result===1?'Completed':city.result===-1?'Time expired':Math.max(0,s[2]-city.month)+' months left')+'</b>'
}
function checkScenario(){
 let s=scenarios[city.scenario]
 if(!s||city.result)return
 let won=s[3](stats)
 if(!won&&city.month<s[2])return
 city.result=won?1:-1
 if(won){city.money+=7500;sound('cash');$('funds').textContent=freeBuild()?'∞':cash(city.money)}
 show(won?'Goal reached!':'Time expired',progressText()+'<p>'+(won?'Your city earned $7,500. ':'')+'You can continue this city in sandbox mode.</p>')
 btn('Continue',()=>modal.close())
}

const prizes=[
 ['Mayor’s villa',80,'Adds 3 happiness.'],
 ['Clock tower',180,'Earns $100 each month.'],
 ['Botanical garden',350,'Adds 5 happiness and counts as a park.'],
 ['Observatory',600,'Earns $260 each month.']
]
function award(i,id){
 if(!freeBuild()&&city.peak<prizes[id][1]||tiles.some(b=>b.gift===id+1))return
 if(tiles[i].k>0)return tell('Choose open land for your reward.')
 Object.assign(tiles[i],{k:6,l:1,gift:id+1})
 sound('cash');select(1);moveMode(true);save();tell(prizes[id][0]+' opened!')
}
function landmark(id){
 if(id>4){districtSprite([58,56,54,51,52,55,57,51,66,64][id-5]);box(1,1,10,4,'#ffcf2f');box(4,0,4,8,'#ffcf2f');return}
 box(1,1,30,30,'#81be72');box(13,17,6,15,cream)
 if(id===1){sprite(2,1);box(23,0,2,12,ink);box(25,1,6,4,'#ffcd48')}
 if(id===2){box(8,7,16,22,ink);box(10,9,12,18,'#da8850');box(10,3,12,5,ink);box(13,0,6,4,ink);box(11,10,10,10,cream);box(15,11,2,6,ink);box(16,15,4,2,ink)}
 if(id===3){tree(8,10,0);tree(24,14,0);for(let x of [4,10,20,26])for(let y of [20,26])box(x,y,3,3,x%4?'#fb729c':'#ffe344')}
 if(id===4){box(4,12,24,16,ink);box(7,7,18,17,'#a8dbf3');box(10,4,12,6,'#d8f4ff');box(4,19,24,4,ink);for(let i=0;i<12;i++)box(15+i,12-i,5,5,ink)}
}
const contracts=[
 ['Garden town','Reach 100 residents with 5 parks and at least 85% happiness.',1500,a=>a.p>=100&&a.count[6]>=5&&a.h>=85],
 ['All aboard','Carry 60 riders with at least 4 active metro stations.',2500,a=>network.metroRiders>=60&&network.activeStops.length>=4],
 ['Clean skyline','Reach 250 residents with wind power, no conventional plants and at most 5 happiness lost to traffic and pollution.',4000,a=>a.p>=250&&a.count[12]&&!a.count[5]&&network.penalty<=5],
 ['Regional hub','Reach 500 residents with a seaport, airport and a positive monthly balance.',6000,a=>a.p>=500&&a.count[15]&&a.count[16]&&a.net>0]
]
function finishMonth(){
 if(city.loan>0)city.loan--
 let before=city.peak;update()
 city.history.push([stats.p,stats.h,stats.net]);city.history=city.history.slice(-12)
 for(let [title,limit] of prizes)if(before<limit&&city.peak>=limit)tell(title+' ready in Mayor!')
 contracts.forEach(([title,desc,bonus,met],i)=>{
 if(!city.won.includes(i)&&met(stats)){city.won.push(i);city.money+=bonus;sound('cash');tell(title+' · '+cash(bonus)+' grant');$('funds').textContent=freeBuild()?'∞':cash(city.money)}
 })
 checkScenario()
}
function labelMayor(){
 $('council').textContent=giftList.some((p,i)=>city.points>=p[1]&&!tiles.some(b=>b.gift===i+5))||prizes.some((p,i)=>city.peak>=p[1]&&!tiles.some(b=>b.gift===i+1))?'Mayor ★':scenarios[city.scenario]&&!city.result?'Mayor '+Math.max(0,scenarios[city.scenario][2]-city.month):'Mayor'
}
function council(){office()}
function alertsPanel(){
 show('City alerts','')
 let issues=[['Damage',b=>b.damage],['Fire',b=>b.fire],['Vacant buildings',b=>b.vacant],['Water shortage',(b,i)=>stats.u.dry.has(i)],['Sewage',(b,i)=>stats.u.dirty.has(i)],['Waste',(b,i)=>stats.u.missed.has(i)],['Unserved zones',(b,i)=>!b.damage&&b.k>=2&&b.k<=4&&!stats.active(i)],['Heavy traffic',(b,i)=>network.traffic[i]>75],['Polluted homes',(b,i)=>b.k===2&&network.pollution[i]>35]]
 panel.insertAdjacentHTML('beforeend','<h3 style="margin-top:16px">City alerts</h3>')
 let any=false
 for(let [label,test] of issues){
 let ids=[];tiles.forEach((b,i)=>{if(test(b,i))ids.push(i)})
 if(ids.length){any=true;btn(label+' ('+ids.length+') · Locate',()=>{let i=ids[0];cx=i%N+.5;cy=Math.floor(i/N)+.5;scale=44;modal.close();select(23);hover=i;repaint()})}}
 if(!any)panel.insertAdjacentHTML('beforeend','<p>No active alerts.</p>')
 btn('How to play',help)
}

function missions(){
 show('City grants','<p>Grants are awarded once, at the end of a month.</p>'+contracts.map(([title,desc,bonus],i)=>'<b>'+title+' · '+(city.won.includes(i)?'Paid ✓':cash(bonus))+'</b><p>'+desc+'</p>').join(''))
 btn('Back',council)
}
function historyView(){
 show('City history',city.history.length?'<table><tr><th>Month</th><th>People</th><th>Mood</th><th>Net</th></tr>'+city.history.map(([p,h,n],i)=>'<tr><td>'+(city.month-city.history.length+i+1)+'</td><td>'+p+'</td><td>'+h+'%</td><td>'+cash(n)+'</td></tr>').join('')+'</table>':'<p>Check back after the first month.</p>')
 btn('Back',council)
}

function settings(){
 show('Settings','<p id="settingsMode"></p>')
 $('settingsMode').textContent=city.name+' · '+modes[city.mode]
 btn('Sound & music',audioSettings);btn('City profile',profile)
 btn('Light · '+['Auto','Day','Night'][city.light||0],()=>{city.light=((city.light||0)+1)%3;save();draw();settings()})
 btn('Weather · '+(city.weather===false?'Off':'On'),()=>{city.weather=city.weather===false;save();draw();settings()})
 btn('Disasters',disasters);btn('Transport',transitReport)
 btn('New city',setupCity)
 btn('How to play',help)
}
function confirmAction(msg,fn){show('Continue?', '<p>'+msg+'</p>');btn('Cancel',files);btn('Continue',()=>{fn();modal.close()})}
function files(){
 show('My cities','<p>Save a snapshot before starting a new city. Your current city autosaves separately.</p>')
 btn('New city',setupCity);btn('Scenarios',scenarioMenu);panel.append(document.createElement('hr'))
 for(let i=1;i<=3;i++){
 let k=key+'slot'+i,o=read(k)
 btn('Save '+i,()=>{if(o)confirmAction('Replace slot '+i+'?',()=>save(k));else if(save(k))files()})
 if(o)btn('Load '+i+' · '+o.peak+' peak · '+(2000+Math.floor(o.month/12)),()=>confirmAction('Replace the current city with slot '+i+'?',()=>load(o)))
 panel.append(document.createElement('br'))
 }
 btn('Export',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(city)],{type:'application/json'}));a.download='PocketMayor.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
 btn('Import',()=>{let f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{let o=JSON.parse(await f.files[0].text());confirmAction('Replace your current city?',()=>{try{load(o)}catch{tell('Invalid city file')}})}catch{modal.close();tell('Invalid city file')}};f.click()})

}
for(let [title,path,fn] of [
 ['Town report','M4 20V11h3v9zM11 20V4h3v16zM18 20V8h3v12z',()=>show('Town report',$('goal').innerHTML+$('demand').innerHTML)],
 ['Budget','M3 9L12 3L21 9ZM6 12V18M12 12V18M18 12V18M3 21H21',budget],
 ['My cities','M3 3H17L21 7V21H3ZM8 3V9H16V3M7 21V14H17V21',files],
 ['How to play','M8 8C8 2 17 3 16 9C16 12 12 11 12 15M12 19V19.3',help],
 ['Settings','M3 6H8M12 6H21M8 4H12V8H8ZM3 17H14M18 17H21M14 15H18V19H14Z',settings]]){
 let b=document.createElement('button');if(title==='Town report')b.id='info';b.title=title;b.setAttribute('aria-label',title);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';b.onclick=fn;$('menu').append(b)
}
$('logo').onclick=files;$('paper').onclick=()=>newspaper()
$('topicsButton').onclick=help
initSound();installExpansion()
try{load(read(key))}catch{fresh(true)}
resize();window.onresize=resize;draw();tell('My cities → New city · Mayor → Advisors')
setInterval(()=>{if(modal.open||document.hidden||preview)return
 if(speed){time+=speed;if(time>=50){time-=50;month()}frame++;traffic()}
 draw();if(speed&&frame%10===0)mix()
},100)

function trains(){
 for(let line of network.runs){
 let a=line.find(i=>tiles[i].rail===2),q=[a],parent=new Map([[a,-1]]),dest
 for(let i of q){
 if(i!==a&&tiles[i].rail===2){dest=i;break}
 for(let j of adj(i))if(tiles[j].rail&&!parent.has(j)){parent.set(j,i);q.push(j)}
 }
 if(dest===undefined)continue
 let path=[]
 for(let i=dest;i!==-1;i=parent.get(i))path.push(i)
 let n=path.length-1,f=n-Math.abs(frame/13%(2*n)-n),idx=Math.min(n-1,Math.floor(f)),v=f-idx
 let x=path[idx],y=path[idx+1],px=16+32*((x%N)*(1-v)+(y%N)*v),py=16+32*(Math.floor(x/N)*(1-v)+Math.floor(y/N)*v)
 let w=Math.abs(x-y)===1?18:10,h=28-w
 box(px-w/2-2,py-h/2-2,w+4,h+4,ink);box(px-w/2,py-h/2,w,h,'#fff4cc');box(px-3,py-3,6,6,'#ff6356')
 }
}
