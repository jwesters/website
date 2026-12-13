'use strict'
const districts=[
 ['University',1800,85,250,'Adds skilled jobs and raises education.'],
 ['Library',480,18,60,'Improves literacy in nearby neighbourhoods.'],
 ['Zoo',1300,55,150,'Attracts visitors and boosts local happiness.'],
 ['Fun park',1850,75,240,'Draws tourists and increases shop demand.'],
 ['Golf course',1050,40,120,'Raises local property values.'],
 ['Marina',940,32,100,'Waterfront tourism. Build beside water.'],
 ['Convention',2200,80,350,'Convention centre. Attracts business travellers.'],
 ['Mall',1500,62,180,'Provides 45 retail jobs.'],
 ['Prison',1400,68,200,'Lowers city crime but reduces nearby property values.'],
 ['Cemetery',400,12,80,'Adds quiet green space and community care.'],
 ['Casino',1600,70,300,'Generates revenue but increases local crime.'],
 ['Solar farm',1100,9,40,'Clean generation. Connect to roads or cables.'],
 ['Hydro dam',2100,15,180,'Generates clean power on water next to land.'],
 ['Nuclear',3600,95,500,'Generates power and 80 skilled jobs.'],
 ['Farm',250,8,0,'Supplies food and 12 jobs.'],
 ['Arena',1950,64,300,'Sports arena. Earns admission fees and attracts fans.'],
 ['One-way',15,0,0,'Drag along existing roads in the traffic direction. Tap a tile to rotate.'],
 ['Circle',55,0,0,'Convert a road junction into a roundabout to ease congestion.'],
 ['Signals',35,0,0,'Add traffic lights at a junction.'],
 ['Resurface',10,0,0,'Restore a road and remove one-way restrictions and controls.']
]
const giftList=[
 ['Market square',50,'Earn $55 per month from vendors.'],
 ['River fountain',125,'Add 3 points to happiness.'],
 ['Music pavilion',250,'Add $95 per month in ticket sales.'],
 ['Health centre',425,'Improve city health by 8 points.'],
 ['Grand library',650,'Raise education by 8 points.'],
 ['Sky gardens',950,'Add 5 points to happiness.'],
 ['Golden station',1350,'Earn $220 per month in fares.'],
 ['Civic palace',1800,'Add 5 happiness and $350 per month.'],
 ['Science dome',2350,'Improve education and health by 6 each.'],
 ['Beacon tower',3000,'Earn $500 per month from visitors.']
]
const categories=['Town','City','Metro','More','Utilities','Civic','Leisure','Streets','Services']
const isDistrict=k=>k>=51&&k<=66,large=k=>[51,53,54,55,57,58,62,64,66].includes(k)
const spanOf=i=>[i,i+1,i+N,i+N+1]
const oneWay=[-64,1,64,-1]
let planning=false,preview=null,undoStack=[],warning='',startTool=0
function installExpansion(){
 districts.forEach(([name,price,fee,at,tip],i)=>{let k=51+i;names[k]=name;prices[k]=price;upkeep[k]=fee;unlock[k]=at;notes[k]=tip+(large(k)?' Requires 2 × 2 tiles.':'')})
 ;['Crime','Health','Schools','Fire cover','Police map'].forEach((n,i)=>{names[71+i]=n;prices[71+i]=0;notes[71+i]=i===0?'Red indicates high crime. Tap to inspect.':'Green shows service coverage. Tap to inspect.'})
 giftList.forEach(([name,pt,tip],i)=>{names[80+i]=name;prices[80+i]=0;notes[80+i]=tip})
 pages.push([51,52,59,60,62,63,64,65,23,10],[53,54,55,56,57,58,61,66,23,10],[1,34,67,68,69,70,35,28,23,10],[8,7,13,9,71,72,73,74,75,23])
 $('catalog').onclick=categoryMenu;$('undo').onclick=undoLast;$('score').onclick=()=>rewards(1)
}
function categoryMenu(){
 show('Build menu','<div id="chooser"></div>')
 categories.forEach((name,i)=>{
 let b=document.createElement('button');b.textContent=name;b.classList.toggle('on',i===page)
 b.onclick=()=>{modal.close();renderTools(i);moveMode(true)}
 $('chooser').append(b)
 })
 btn('New city',setupCity);btn('Density',densityMenu);btn('Rewards',()=>rewards(1));btn('City life',cityLife)
}
function resetExpansion(o){
 o.celebrate=0
 o.points=Number.isSafeInteger(o.points)?cap(o.points,0,99999999):0
 o.cycle=Number.isInteger(o.cycle)?cap(o.cycle,-1,1):0
 o.displaced=Number.isSafeInteger(o.displaced)?cap(o.displaced,0,99999):0
 o.lastPoints=Number.isInteger(o.lastPoints)?cap(o.lastPoints,0,50):0
 undoStack=[];dropPlan()
 for(let [i,b] of o.tiles.entries()){
 if(!Number.isInteger(b.root)||!large(b.k)||!spanOf(b.root).includes(i)||o.tiles[b.root]?.k!==b.k)delete b.root
 if(!oneWay.includes(b.dir))delete b.dir
 if(![68,69].includes(b.control))delete b.control
 b.wear=Number.isInteger(b.wear)?cap(b.wear,0,100):0
 }
}
function footprint(i,k){
 if(k===10&&tiles[i].root!=null)return spanOf(tiles[i].root)
 if(large(k))return spanOf(i)
 return [i]
}
function districtBuild(i,k){
 let b=tiles[i],cells=footprint(i,k)
 if(k>=71&&k<=75)return inspect(i)
 if(k>=80){
 let n=k-80
 if(!freeBuild()&&city.points<giftList[n][1]||tiles.some(x=>x.gift===n+5))return tell('Reward unavailable.')
 if(b.k>0||b.track)return tell('Choose open land.')
 Object.assign(b,{k:6,l:1,gift:n+5});return
 }
 if(k>=67){
 if(b.k!==1)return tell('Choose a road.')
 if([68,69].includes(k)&&adj(i).filter(j=>tiles[j].k===1).length<3)return tell('Choose a three-way or four-way junction.')
 if(k===67){b.dir=preview?.direction||oneWay[(oneWay.indexOf(b.dir)+1)%4];delete b.control}
 if(k===68||k===69){if(b.control===k)return;b.control=k;delete b.dir}
 if(k===70){if(!b.wear&&!b.dir&&!b.control)return;b.wear=0;delete b.dir;delete b.control}
 }else{
 if(large(k)&&(i%N===N-1||i+N+1>=tiles.length))return tell('This site needs a 2 × 2 area.')
 if(k===63){
 if(b.k!==11||!adj(i).some(j=>tiles[j].k!==11)||b.track)return tell('Choose water beside land.')
 }else if(cells.some(j=>tiles[j].k>0||tiles[j].track))return tell('Choose clear land for the entire site.')
 if(k===56&&!adj(i).some(j=>tiles[j].k===11))return tell('Choose land beside water.')
 for(let j of cells){Object.assign(tiles[j],{k,l:1,bridge:k===63});if(large(k))tiles[j].root=i}
 }
 city.money-=prices[k]
}
function dropPlan(){preview=null;drag=-1;$('estimate').hidden=true}
function planBuild(end){
 if(end<0||drag<0)return
 let k=tool,x=drag%N,y=Math.floor(drag/N),dx=end%N-x,dy=Math.floor(end/N)-y,ids=[]
 if(k>=2&&k<=4||k===10){
 for(let a=Math.min(x,x+dx);a<=Math.max(x,x+dx);a++)for(let b=Math.min(y,y+dy);b<=Math.max(y,y+dy);b++)ids.push(a+b*N)
 }else if([1,19,20,22,27,34,36,38,45,46,49,67,70].includes(k)){
 let d=Math.abs(dx)>=Math.abs(dy)?dx:dy,step=Math.abs(dx)>=Math.abs(dy)?1:N
 for(let a=0;a<=Math.abs(d);a++)ids.push(drag+a*step*Math.sign(d))
 }else ids=[drag]
 let old=tiles,bank=city.money,temp=tiles.slice(),changed=[],skipped=[],seen=new Set()
 preview={direction:ids.length>1?ids[1]-ids[0]:0}
 planning=true;warning='';city.money=1e9;tiles=temp
 try{
 for(let i of ids){
 if(seen.has(i))continue
 let cells=footprint(i,k).filter(j=>old[j])
 for(let j of cells)temp[j]={...old[j]}
 build(i)
 if(cells.some(j=>JSON.stringify(old[j])!==JSON.stringify(temp[j]))){
 for(let j of cells){changed.push([j,old[j],temp[j]]);seen.add(j)}
 }else skipped.push(...cells)
 }
 preview={changed,skipped,price:k===10&&bank<10?0:Math.round((1e9-city.money)*factor()),tool:k}
 }finally{planning=false;tiles=old;city.money=bank}
 let e=$('estimate');e.hidden=false
 e.textContent=changed.length?changed.length+' tiles · '+cash(preview.price)+(skipped.length?' · '+skipped.length+' skipped':'')+(preview.price>bank?' · Low funds':''):warning||'No changes'
}
function commitPlan(){
 let p=preview;dropPlan()
 if(!p||!p.changed?.length){tell(warning||'No changes');return}
 if(p.price>city.money&&p.price)return tell('Insufficient funds.')
 for(let [i,old,b] of p.changed)tiles[i]=b
 city.money-=p.price;undoStack.push(p);if(undoStack.length>12)undoStack.shift()
 sound(p.tool===10?'clear':'build')
 if(p.tool>=80||p.tool>=30&&p.tool<=33){select(1);moveMode(true)}
 update();save();repaint()
}
function undoLast(){
 if(origin||!undoStack.length)return tell('Nothing to undo.')
 let p=undoStack.pop()
 for(let [i,b] of p.changed)tiles[i]=b
 city.money+=p.price;update();save();repaint();tell('Undone · '+cash(p.price)+' refunded')
}
function previewDraw(){
 if(!preview?.changed)return
 for(let [i] of preview.changed)box(i%N*32,Math.floor(i/N)*32,32,32,preview.price>city.money?'#e44345b0':'#1cfa9f95')
 for(let i of preview.skipped)box(i%N*32,Math.floor(i/N)*32,32,32,'#da59518c')
}
function collectInput(e){
 if(origin||!e.isPrimary)return
 map.setPointerCapture(e.pointerId)
 let moving=pan||hold||e.button!==0
 origin={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,moving}
 if(moving){map.style.cursor='grabbing';return}
 drag=hover=locate(e);startTool=tool
 if([23,24,25,26,28,40,47,48,71,72,73,74,75].includes(tool)){if(drag>=0)inspect(drag);return}
 planBuild(drag);repaint()
}
function dragInput(e){
 if(origin&&origin.id!==e.pointerId)return
 if(origin?.moving){cx=origin.cx+(origin.x-e.clientX)/scale;cy=origin.cy+(origin.y-e.clientY)/scale;hover=-1;repaint();return}
 let i=locate(e);if(i===hover)return
 hover=i
 if(preview&&i>=0)planBuild(i)
 repaint()
}
function releaseInput(e){
 if(!origin||origin.id!==e.pointerId)return
 let commit=e.type==='pointerup'&&preview&&locate(e)>=0&&startTool===tool
 origin=null
 if(commit){planBuild(locate(e));commitPlan()}else dropPlan()
 moveMode(pan);repaint()
}
function dispatch(net){
 let distance=new Float32Array(N*N).fill(Infinity),parent=new Int32Array(N*N).fill(-1),q=[]
 tiles.forEach((b,i)=>{if(b.k===7){distance[i]=0;q.push(i)}})
 for(let i of q)for(let j of adj(i)){
 if(tiles[j].k!==1||tiles[i].dir&&tiles[i].dir!==j-i)continue
 let d=distance[i]+(1+net.traffic[j]/60)*(tiles[j].highway?.65:1)*100/city.funds[1]
 if(d<distance[j]&&d<=17){parent[j]=i;distance[j]=d;q.push(j)}
 }
 let routes=[]
 tiles.forEach((b,i)=>{
 if(b.k===1||b.k===7)return
 for(let j of adj(i))if((tiles[j].k===1||tiles[j].k===7)&&distance[j]+1<distance[i]){distance[i]=distance[j]+1;parent[i]=j}
 if(b.fire&&distance[i]<=18){let path=[];for(let j=i;j>=0;j=parent[j])path.push(j);routes.push(path.reverse())}
 })
 return {distance,routes}
}
function lifeModel(net,p,shops,ind,count,u,gifts,active){
 let grid=()=>new Uint8Array(N*N),police=grid(),medical=grid(),school=grid(),amenity=grid(),crime=grid(),students=new Uint16Array(N*N),seatMap=new Uint16Array(N*N)
 let schools=[],visitors=0,otherJobs=0,passive=0
 const fire=dispatch(net)
 function nearby(i,r,action){
 let x=i%N,y=Math.floor(i/N)
 for(let dy=-r;dy<=r;dy++)for(let dx=-r+Math.abs(dy);dx<=r-Math.abs(dy);dx++){
 if(x+dx<0||x+dx>=N||y+dy<0||y+dy>=N)continue
 action(i+dy*N+dx,Math.abs(dy)+Math.abs(dx))
 }}
 tiles.forEach((b,i)=>{
 let k=b.k
 if(k===8)nearby(i,Math.round(7*city.funds[0]/100),j=>police[j]=1)
 if(k===13)nearby(i,8,j=>medical[j]=1)
 if(k===9){
 let cap=Math.round(90*city.funds[2]/100),houses=[]
 nearby(i,7,(j,d)=>{school[j]=1;if(tiles[j].k===2)houses.push([j,d])})
 schools.push({i,cap,houses:houses.sort((a,b)=>a[1]-b[1])})
 }
 if(k===6||k===52||k===60||k===55||k===53||k===54)nearby(i,4,(j,d)=>amenity[j]=Math.min(14,amenity[j]+5-d))
 if(k===59)nearby(i,3,j=>net.value[j]=clamp(net.value[j]-9))
 if(k===61)nearby(i,5,j=>crime[j]+=16)
 if(!isDistrict(k)||b.root!=null&&b.root!==i)return
 otherJobs+=[35,6,15,28,8,10,35,45,16,4,30,3,8,80,12,35][k-51]
 visitors+=[0,0,100,160,70,110,200,45,0,0,285,0,0,0,0,180][k-51]
 })
 let jobs=Math.round((shops+ind+otherJobs)*(1+city.cycle*.12)),workers=Math.round(p*.6),unemployment=workers?clamp(100*(workers-jobs)/workers):0
 let needs=0,served=0,patrol=0,care=0,safety=0,totalCrime=0,green=0,smog=0
 tiles.forEach((b,i)=>{
 if(b.k!==2||!b.l||!active(i)||b.fire)return
 let pop=b.l*10
 students[i]=2*b.l;needs+=students[i]
 patrol+=police[i]*pop;care+=medical[i]*pop;safety+=(fire.distance[i]<=18?pop:0);green+=amenity[i]*pop;smog+=net.pollution[i]*pop
 })
 for(let {i,cap,houses} of schools){
 for(let [j] of houses){let n=Math.min(students[j],cap);students[j]-=n;cap-=n;seatMap[i]+=n;served+=n;if(!cap)break}
 }
 tiles.forEach((b,i)=>{
 if(!zoned(b))return
 crime[i]=clamp(crime[i]+9-(policy(7)?10:0)+unemployment*.47+Math.max(0,45-net.value[i])*.35+(b.vacant?22:0)+b.l*2-18*police[i]-Math.min(12,count[59]*6))
 if(b.k===2&&active(i)&&!b.fire)totalCrime+=crime[i]*b.l*10
 net.value[i]=clamp(net.value[i]+amenity[i]+5*medical[i]+4*school[i]-Math.max(0,crime[i]-50)*.14)
 })
 let pct=v=>p?clamp(v*100/p):0,schoolPct=needs?clamp(100*served/needs):0,crimeRate=p?clamp(totalCrime/p):0
 let education=clamp(45+schoolPct*.32+Math.min(10,count[52]*4)+Math.min(12,count[51]*6)+(gifts.has(9)?8:0)+(gifts.has(13)?6:0))
 let health=clamp(77+pct(care)*.16+Math.min(4,count[65])+Math.min(3,count[60])+(gifts.has(8)?8:0)+(gifts.has(13)?6:0)-smog/Math.max(1,p)*.35-u.loss*.6)
 let income=Math.round(27000+education*450+city.cycle*3000-unemployment*220)
 passive=Math.round(Math.min(visitors,p*1.6))+(gifts.has(5)?55:0)+(gifts.has(7)?95:0)+(gifts.has(11)?220:0)+(gifts.has(12)?350:0)+(gifts.has(14)?500:0)
 let mood=(gifts.has(6)?3:0)+(gifts.has(10)?5:0)+(gifts.has(12)?5:0)+green/Math.max(1,p)*.6+(health-75)*.25+(education-45)*.12-crimeRate*.16-Math.min(12,city.displaced/10)
 return {police,medical,school,students,seatMap,fire,crime,crimeRate,health,education,schoolPct,served,needs,workers,unemployment,jobs,income,passive,mood,patrol:pct(patrol),care:pct(care),safety:pct(safety),visitors}
}
function monthlyLife(a){
 if(city.month%12===0){
 city.cycle=rand()<.24?-1:rand()<.62?0:1
 publish(['Recession slows hiring','Economy stabilizes','Boom brings new jobs'][city.cycle+1],'Businesses adjust hiring for the coming year. Check City life for employment and income.')
 }
 for(let b of tiles)if(b.k===1)b.wear=cap((b.wear||0)+Math.max(0,Math.round(2*(1.3-city.funds[3]/100))),0,100)
 if(city.month%3===0){
 if(a.h<35&&a.p){let b=tiles.find(x=>x.k===2&&x.l);if(b){b.l--;b.vacant=!b.l;city.displaced+=10}}
 if(city.cycle<0&&a.demand[1]===0){let b=tiles.find(x=>x.k===3&&x.l);if(b){b.l--;b.vacant=!b.l;publish('Retailers cut back','Low demand during the downturn has closed a shop floor.')}} 
 }
 let short=a.demand[0]>75&&!tiles.some((b,i)=>b.k===2&&growthAllowed(b,i,a))
 city.displaced=cap(city.displaced+(short&&a.p?3:-2),0,Math.floor(a.p*.3))
 let pts=a.p?2+Math.min(10,Math.floor(a.p/50))+(a.h>=75?4:0)+(a.net>=0?2:0)+(a.life.crimeRate<=15?2:0)+(a.life.schoolPct>=80?2:0):0
 city.lastPoints=pts;city.points+=pts
 for(let [name,n] of giftList)if(city.points>=n&&city.points-pts<n){city.celebrate=frame+35;publish(name+' unlocked','Your city reached '+n+' points. Place the free reward from the points menu.');tell(name+' unlocked!');sound('cash')}
}
function cityLife(){
 let l=stats.life
 let list=[['Economy',['Recession','Stable','Boom'][city.cycle+1]],['Jobs / workers',l.jobs+' / '+l.workers],['Unemployment',l.unemployment+'%'],['Household income',cash(l.income)],['Without housing',city.displaced],['Crime index',l.crimeRate+' / 100'],['Police coverage',l.patrol+'%'],['Fire coverage',l.safety+'%'],['School places used',l.served+' of '+l.needs+' needed'],['Education',l.education+'%'],['Literacy',clamp(68+l.education*.32)+'%'],['Hospital access',l.care+'%'],['Health',l.health+'%'],['Life expectancy',Math.round(57+l.health*.29)+' years']]
 show('City life','<div id=lifeGrid>'+list.map(([label,v])=>'<div><small>'+label+'</small>'+v+'</div>').join('')+'</div>')
 btn('Service maps',()=>{modal.close();renderTools(8);select(71)});btn('Rewards',()=>rewards(1))
}
function rewards(tab=1,part=0){
 let list=tab?giftList:prizes,base=tab?5:1
 show('Rewards','<b>'+city.points+' points · +'+city.lastPoints+' last month</b>')
 btn('Points',()=>rewards(1));btn('Population',()=>rewards(0));btn('Scoring',scoreGuide)
 for(let j=part*4;j<Math.min(list.length,part*4+4);j++){
 let [title,n,desc]=list[j],placed=tiles.findIndex(b=>b.gift===base+j),ok=freeBuild()||(tab?city.points:city.peak)>=n
 btn(title+' · '+(placed>=0?'Locate':ok?'Place':n+(tab?' pts':' people')),()=>{
 if(!ok)return
 modal.close()
 if(placed>=0)focusLot(placed)
 else{select((tab?80:30)+j);tell('Tap open land for '+title)}
 })
 panel.lastElementChild.disabled=!ok
 panel.insertAdjacentHTML('beforeend','<p class="perk">'+desc+'</p>')
 }
 if(part)btn('Previous',()=>rewards(tab,part-1))
 if(list.length>(part+1)*4)btn('Next',()=>rewards(tab,part+1))
}
function scoreGuide(){
 show('Monthly points','<p>Earn 2 points for an occupied city and 1 per 50 residents, up to 10 more.</p><p>Happiness of 75% earns 4. A balanced budget, crime at or below 15 and school coverage of at least 80% each earn 2.</p><p>Rewards are free. Clear a landmark to move it. Your points stay with the city.</p>')
 btn('Rewards',()=>rewards(1))
}
function districtSprite(k){
 let c=['#ba5d43','#579092','#76bd53','#dc5663','#549951','#4582af','#5086b4','#ef9665','#767e89','#5ba87b','#ab5483','#397fc5','#448ca9','#b8baca','#ddb253','#4687af'][k-51]
 if(k>=67){
 if(k===67){box(3,13,22,6,ink);for(let j=0;j<10;j++)box(19+j,6+j,2,20-j*2,ink)}
 if(k===68){box(4,4,24,24,ink);box(10,10,12,12,'#88cb62')}
 if(k===69)newIcon(28)
 if(k===70)utilityIcon(49)
 if(k>=71){if(k===71)newIcon(25);else sprite(({72:13,73:9,74:7,75:8})[k]);box(21,21,10,10,ink);box(23,23,6,6,'#57da99')}
 return
 }
 box(0,0,32,32,'#b6ce97');box(2,4,28,26,ink);box(4,5,24,22,c)
 if(k===62){for(let x of [4,17])for(let y of [5,16]){box(x,y,11,10,'#26578a');box(x+2,y,2,10,'#6bb5ea');box(x,y+4,11,1,cream)}return}
 if(k===65){for(let x=4;x<28;x+=4)box(x,5,2,22,'#93a443');box(6,6,12,10,'#b45435');box(9,10,5,6,cream);return}
 if(k===55){box(7,7,18,18,'#99df6c');box(16,7,1,13,ink);box(17,7,6,4,'#e75632');box(5,18,6,5,'#77b8ea');return}
 if(k===56){box(5,20,21,4,cream);box(14,6,2,14,ink);for(let y=0;y<12;y++)box(16,7+y,y,1,cream);return}
 if(k===53){tree(8,12,0);box(12,16,12,8,'#efba4d');box(20,9,4,12,'#efba4d');box(19,8,8,5,'#efba4d');box(23,9,2,2,ink);return}
 if(k===54){
 box(2,2,28,28,'#9ac963');box(4,26,24,3,ink)
 for(let j=0;j<10;j++){box(15-j*.65,15+j,2,2,ink);box(15+j*.65,15+j,2,2,ink)}
 for(let j=0;j<8;j++){let a=Math.PI*j/4+frame/35
 for(let d=0;d<10;d++)box(15+d*Math.cos(a),13+d*Math.sin(a),2,2,cream)
 box(13+10*Math.cos(a),11+10*Math.sin(a),5,5,ink);box(14+10*Math.cos(a),12+10*Math.sin(a),3,3,j%2?'#f97a50':'#ffdf4a')}
 box(14,12,4,4,'#d5393f');return
 }
 if(k===66){box(4,6,24,19,cream);box(6,8,20,15,'#4eaa65');box(15,8,2,15,cream)
 for(let x of [6,22])box(x,12,4,7,cream)
 for(let x=4;x<29;x+=4){box(x,4,2,2,'#ffbb4c');box(x,25,2,2,'#ffbb4c')}
 return}
 if(k===57){for(let i=0;i<5;i++){box(4,5+i*4,24,3,'#91ddee');box(11,5+i*4,1,3,ink);box(20,5+i*4,1,3,ink)}
 box(9,21,14,7,ink);box(11,23,10,5,cream);return}
 if(k===51){for(let j=0;j<6;j++)box(2+2*j,7-j,28-4*j,2,ink);box(4,9,24,2,cream);box(5,24,22,2,cream)
 for(let x of [6,11,19,24])box(x,11,2,13,cream)
 box(14,15,4,9,ink);box(14,6,4,3,'#ffcf56');return}
 if(k===58){box(4,7,24,12,'#6aa4be');for(let x=4;x<28;x+=4)box(x,9,2,10,cream)
 box(4,5,24,5,'#ea6552');for(let x=4;x<28;x+=6)box(x,5,3,5,cream)
 box(4,20,24,7,'#778492');for(let x=5;x<27;x+=6)box(x,22,4,3,x%4===1?'#ffd569':'#d9574d');return}
 if(k===64){for(let x of [6,18]){for(let j=0;j<17;j++)box(x+Math.sin(j/5)*2,j+7,8-Math.sin(j/5)*3,1,cream);box(x,6,8,3,ink);box(x+1,11,6,2,'#ee6447')}
 for(let j=0;j<3;j++)box(8+j,5-(j+frame/8)%6,4,3,'#fefefeaa');return}
 if(k===60){for(let x of [8,15,22]){box(x,9,2,14,cream);box(x-2,13,6,2,cream)}return}
 if(k===63){for(let x of [6,17]){box(x,7,8,17,cream);box(x,6,8,3,ink);box(x,13,8,3,k===63?'#399cdb':'#f6bf43')}return}
 box(4,3,24,5,ink);box(6,4,20,2,cream)
 for(let x of [6,12,18,24])box(x,11,3,13,k===59?ink:cream)
 box(12,19,8,8,ink)
 if(k===61)for(let j=0;j<6;j++)box(14-j,6+j,4+2*j,2,'#fcca41')
 if(k===52)for(let y of [14,20])box(5,y,22,2,ink)
 
 if(k===58)for(let x=4;x<28;x+=6)box(x,10,3,6,'#d95042')
}
function drawDistrict(b,i){
 ctx.save();ctx.beginPath();ctx.rect(0,0,32,32);ctx.clip()
 if(b.root!=null){ctx.translate(-32*(i%N-b.root%N),-32*Math.floor((i-b.root)/N));ctx.scale(2,2)}
 districtSprite(b.k);ctx.restore()
}
function serviceLayer(b,i){
 if(b.k===1){
 if(b.wear>=55){box(9,7,4,6,ink);box(12,12,4,6,ink)}
 if(b.dir){ctx.save();ctx.translate(16,16);ctx.rotate(oneWay.indexOf(b.dir)*Math.PI/2);box(-1,-6,3,14,cream);for(let j=0;j<6;j++)box(-j,-8+j,2*j+1,1,cream);ctx.restore()}
 if(b.control===68){box(9,9,14,14,cream);box(11,11,10,10,'#77c954')}
 if(b.control===69){box(2,1,7,14,ink);box(4,3+Math.floor(frame/15)%2*6,3,4,Math.floor(frame/15)%2?'#45ef8e':'#fe5a41')}
 }
 let l=stats.life,k=({7:74,8:75,13:72,9:73})[tool]||tool
 if(k===71&&zoned(b))box(0,0,32,32,l.crime[i]>35?'#e94938cd':l.crime[i]>18?'#f5bc39bc':'#26c581aa')
 if(k>=72&&k<=75){
 let yes=k===72?l.medical[i]:k===73?l.school[i]:k===74?l.fire.distance[i]<=18:l.police[i]
 box(0,0,32,32,yes?'#2ae89365':'#16264166')
 if(k===73&&l.students[i])box(22,1,9,9,'#fd6844')
 }
 if(b.k===11&&adj(i).some(j=>tiles[j].k!==11)){box(4+Math.sin(frame/6+i)*2,14,9,2,'#d3f5ed')}
 if(b.k===2&&b.l&&i%3===0){let a=(frame+i)%24;box(3+a,26,3,5,'#35629b');box(3+a,25,3,2,'#facca2')}
}
function vehicles(){
 if(city.weather!==false&&city.month%4===1){
 for(let i=0;i<4;i++){
 let x=(frame*.7+i*567)%2300-180,y=i*490+240
 for(let n=0;n<4;n++)box(x+n*15,y+n*13,155-Math.abs(n-2)*24,13,'#203d5612')
 }}
 
 for(let path of stats.life.fire.routes){
 let j=path[Math.min(path.length-1,Math.floor(frame/6)%path.length)],x=j%N*32,y=Math.floor(j/N)*32
 box(x+6,y+10,20,12,ink);box(x+7,y+11,18,10,'#f33c33');box(x+9,y+13,10,3,cream);box(x+20,y+9,4,4,frame%2?'#7ccaff':cream)
 }
 for(let [i,b] of tiles.entries())if(b.k===9||b.k===43||b.k===44){
 let j=adj(i).find(j=>tiles[j].k===1)
 if(j===undefined)continue
 let prev=i
 for(let t=0;t<Math.floor(frame/9+i)%14;t++){
 let options=adj(j).filter(x=>tiles[x].k===1&&x!==prev);if(!options.length)break
 prev=j;j=options[i%options.length]
 }
 let x=j%N*32,y=Math.floor(j/N)*32
 box(x+6,y+11,20,11,ink);box(x+7,y+12,18,9,b.k===9?'#ffd54c':'#68cc8a');box(x+20,y+13,3,7,cream)
 }
 if(city.celebrate>frame)for(let j=0;j<4;j++)for(let a=0;a<12;a++){
 let r=(frame*3+j*9)%44
 box(cx*32+(j-2)*70+Math.cos(a*.524)*r,cy*32-60+(j%2)*36+Math.sin(a*.524)*r,4,4,['#ffd353','#f96889','#fffadd','#56fcdf'][j])
 }
}
