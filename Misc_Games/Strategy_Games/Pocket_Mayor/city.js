// City services and public information
const lessons=[
['New cities','Open My cities → New city to choose terrain, size and difficulty. Use Roll for a new seed.','Mayor → Profile shows the map code. Paste it into New city and select Apply. Choose the same starter option to match the starting layout.'],
['City hall','Advisors can locate trouble spots. Mayor → Ordinances changes rules and monthly expenses immediately.','Trends records up to 50 years of new data. Your annual grade uses happiness, safety, employment and budget balance.'],
['First town','Place a power plant next to a road. Drag the road to extend it.','Zone homes, shops and industry beside that road. Construction barriers disappear as demand grows.'],
['Construction','Open the yellow category button. Drag a straight road or a rectangle of zones. Green tiles will be built, red tiles are skipped. Release to pay.','Press Esc to cancel a drag. Undo or Ctrl+Z reverses the last project. Clearing one corner removes an entire large building.'],
['City life','Use Services for coverage and crime maps. Police and hospitals cover nearby homes. Schools have limited places. Fire trucks need a road route.','Mayor → City life shows jobs, education and health. Open Points for free landmarks and the scoring guide.'],
['Move & build','Choose Pan and drag, or right-drag while building. Arrow keys and WASD also move the map.','Use the wheel or + and − to zoom. Map jumps anywhere. Select a tool to resume building.'],
['Growth','Choose More → Density before zoning. Repaint the same zone to change its limit for $40.','Above level 3, lots need land value 50. Add parks and transit. Use Inspect to find what is missing.'],
['Electricity','Roads and cables pass power between tiles. Place a plant or wind turbine beside the network.','Drag cables across gaps. Check Metro → Power map. Gold means powered.'],
['Water','Open More → Utilities. Place a tower, then drag pipes from it under roads or buildings.','A pipe serves its own tile and its four neighbours. Connect a treatment plant to the same network for larger towns.'],
['Waste','Place a landfill or recycler beside a road. Trucks serve zones along connected roads.','Landfills are cheaper but pollute nearby homes. Recyclers bring in fees. Check Waste for missed pickups.'],
['Transit','Place two bus stops on connected roads. For trains, join two rail stops with tracks.','Use Metro for underground tunnels and stations. Green stops are active. Buses reach two blocks, trains and metro reach three.'],
['Money','Budget shows monthly cash flow. Set separate tax rates for homes, shops and industry.','Lower spending saves money and reduces service quality. A $5,000 loan costs $250 monthly for 24 months.'],
['Emergencies','Mayor → Disasters controls frequency. Manual events ask first.','Use Mayor → News to locate damage. Repair costs $60 per lot. Lots also recover over time. Build fire halls to protect buildings.'],
['Mayor & saves','Mayor includes rewards, grants, alerts and the newspaper. A star means a landmark is ready.','My cities has save slots, export and timed scenarios. The current city autosaves locally. Menus pause time.']]
function help(){
 show('How to play','<div id="topics"></div>')
 lessons.forEach(([title],i)=>{let b=document.createElement('button');b.textContent=title;b.onclick=()=>lesson(i);$('topics').append(b)})
}
function lesson(i){
 let [title,a,b]=lessons[i]
 show(title,'<small>Guide '+(i+1)+' / '+lessons.length+'</small><p>'+a+'</p><p>'+b+'</p>')
 btn('All topics',help);if(i)btn('Previous',()=>lesson(i-1));if(i+1<lessons.length)btn('Next',()=>lesson(i+1))
}
const services=['Police','Fire','Education','Transit','Water','Sanitation']
const hazards=['Flood','Tornado','Earthquake','Wildfire','Meteor','Marsh giant']
const serviceTypes=['Tower','Treatment','Landfill','Recycler','Pipes','Cut pipe','Water','Waste','Repair','Utilities']
const isPlant=k=>k>=41&&k<=44
const isUtility=k=>k>=41&&k<=50
function initCivic(o){
 eventView=null
 let valid=(x,max,def=0)=>Number.isInteger(x)&&x>=0&&x<=max?x:def
 o.rates=[0,1,2].map(i=>valid(o.rates?.[i],20,o.tax))
 o.funds=services.map((_,i)=>[50,75,100,125,150].includes(o.funds?.[i])?o.funds[i]:100)
 o.risk=valid(o.risk,3,1)
 o.backlog=valid(o.backlog,99999)
 o.cooldown=valid(o.cooldown,36,12)
 o.news=Array.isArray(o.news)?o.news.filter(e=>e&&typeof e.title==='string'&&typeof e.story==='string'&&Number.isSafeInteger(e.date)&&Number.isInteger(e.loc)&&e.loc>=-1&&e.loc<N*N).slice(0,24):[]
 if(!o.news.length)o.news.push({title:'A new chapter for city hall',story:'County crews cover the first 150 service units. Open More → Utilities to plan water and waste services as your town grows.',date:o.month,loc:-1})
 o.unread=!!o.unread
 if(o.version!==4)o.grace=o.month+12
 o.version=4;o.grace=valid(o.grace,o.month+12)
 for(let b of o.tiles){
 if(!b.pipe)delete b.pipe
 if(!valid(b.damage,6))delete b.damage
 b.hit=valid(b.hit,5)
 }
}
function supply(){
 let wet=new Set(),treated=new Set(),pickup=new Set(),dry=new Set(),missed=new Set(),dirty=new Set(),load=0,county=150
 let water=county,sewer=county,waste=county+(policy(1)?180:0),recycle=0
 let w=city.funds[4]/100,s=city.funds[5]/100
 let roads=[],pipes=[],drains=[]
 tiles.forEach((b,i)=>{
 if(b.k===41){pipes.push(i);water+=400*w}
 if(b.k===42){drains.push(i);sewer+=650*w}
 if((b.k===43||b.k===44)&&adj(i).some(j=>tiles[j].k===1)){
 roads.push(i);waste+=(b.k===43?500:350)*s
 if(b.k===44)recycle+=350*s
 }
 })
 function flood(q,set,test){
 for(let j of q)set.add(j)
 for(let j of q)for(let v of adj(j))if(!set.has(v)&&test(tiles[v])){set.add(v);q.push(v)}
 }
 flood(pipes,wet,b=>b.pipe||b.k===42)
 flood(drains,treated,b=>b.pipe||b.k===41)
 flood(roads,pickup,b=>b.k===1)
 let lots=[]
 tiles.forEach((b,i)=>{
 if(!zoned(b)||!b.l)return
 let n=b.l*(b.k===2?10:b.k===3?5:9)
 load+=n;lots.push([i,n])
 })
 function allocate(network,capacity,missing){
 let free=county,local=capacity-county
 let off=[]
 for(let [i,n] of lots){
 let ok=network.has(i)||adj(i).some(j=>network.has(j))
 if(ok&&local>=n)local-=n
 else off.push([i,n])
 }
 for(let [i,n] of off)if(free>=n)free-=n;else missing.add(i)
 }
 allocate(wet,water,dry);allocate(treated,sewer,dirty);allocate(pickup,waste,missed)
 let grace=city.month<city.grace
 let loss=grace?0:Math.min(12,dry.size*2)+Math.min(8,dirty.size)+Math.min(10,missed.size+city.backlog/10)
 return {wet,treated,pickup,dry,dirty,missed,load,water,sewer,waste,grace,loss:Math.round(loss),revenue:Math.round(Math.min(load,recycle)*.15)}
}
function utilityMenu(){
 let u=stats.u
 show('Utilities','<small>Demand / capacity</small><p>Water　'+u.load+' / '+u.water+'<br>Sewage　'+u.load+' / '+u.sewer+'<br>Waste　'+u.load+' / '+u.waste+'</p><p>'+u.dry.size+' dry lots · '+u.dirty.size+' untreated · '+u.missed.size+' missed pickups</p><p>County capacity covers 150 units per service. '+(u.grace?'Grace period ends in '+(city.grace-city.month)+' months.':'Check connections as well as capacity.')+'</p>')
 btn('Build utilities',()=>{modal.close();renderTools(4);select(45)})
 btn('Water guide',()=>lesson(4));btn('Waste guide',()=>lesson(5))
}
function utilityBuild(i,b,k){
 if(k===50)return utilityMenu()
 if(k===47||k===48)return inspect(i)
 if(k===49&&!b.damage&&!b.fire)return
 if(k===45&&b.pipe||k===46&&!b.pipe)return
 if(isPlant(k)&&(b.k>0||b.track))return tell('Choose open land.')
 if(prices[k]&&city.money<prices[k])return tell('Insufficient funds')
 if(isPlant(k)){b.k=k;b.l=1}
 if(k===45||k===46)b.pipe=k===45
 if(k===49){b.fire=0;b.damage=0;b.stress=0}
 city.money-=prices[k];sound('build');update();save()
 if((k===43||k===44)&&!adj(i).some(j=>tiles[j].k===1))tell('Connect a road to start collection.')
}
function utilityIcon(k){
 if(k===41){box(6,9,4,21,ink);box(22,9,4,21,ink);box(3,4,26,14,ink);box(5,6,22,10,'#54c6ee');box(9,1,14,4,ink);box(6,20,20,3,ink);return}
 if(k===42){box(2,3,28,26,ink);for(let x of [4,17]){box(x,5,11,22,'#78d5dc');box(x+2,9,7,3,cream);box(x+3,19,6,2,cream)}return}
 if(k===43||k===44||k===48){let col=k===43?'#9b684b':k===44?'#379866':'#e4a534';box(5,6,22,23,ink);box(7,9,18,17,col);box(2,4,28,5,ink);box(11,1,10,4,ink);for(let x of [10,15,20])box(x,12,2,11,cream);return}
 if(k===49){for(let i=0;i<17;i++)box(5+i,23-i,5,5,ink);box(10,4,18,8,'#df7a39');return}
 if(k===50){utilityIcon(41);box(17,16,14,14,ink);box(20,19,8,8,'#fbc14a');return}
 box(1,9,30,14,ink);box(1,12,30,8,k===47?'#30bcdc':'#7aa4bf');for(let x of [4,23])box(x,7,5,18,ink);if(k===46)cross()
}
function civilLayer(i,b){
 let u=stats.u
 if([45,46,47,48].includes(tool)){
 let garbage=tool===48,net=garbage?u.pickup:u.wet
 let missing=garbage?u.missed.has(i):u.dry.has(i)||u.dirty.has(i)
 box(0,0,32,32,missing?'#ed4329be':net.has(i)?'#34cfa688':zoned(b)&&b.l?'#50cf8555':'#11274685')
 if(!garbage&&(b.pipe||b.k===41||b.k===42)){
 let c=u.wet.has(i)?u.treated.has(i)?'#62efa1':'#51d9ff':u.treated.has(i)?'#e1b264':'#bebfc1'
 for(let j of adj(i))if(tiles[j].pipe||[41,42].includes(tiles[j].k)){
 let x=j%N-i%N,y=x?0:Math.sign(j-i)
 for(let w of [10,6])box(16-w/2+Math.min(0,x)*16,16-w/2+Math.min(0,y)*16,w+16*Math.abs(x),w+16*Math.abs(y),w===10?ink:c)
 }
 box(11,11,10,10,c)
 }
 }
 if(b.damage){
 if(b.hit===0){box(0,7+sine(i),32,25,'#288fe9ab');box(3,10+sine(i),19,2,cream)}
 else{box(1,1,30,30,'#67362d94');for(let j=0;j<5;j++)box(12+(j%2)*5,3+j*5,7,6,ink)}
 box(23,1,8,13,'#fc613b');box(26,2,2,6,cream);box(26,10,2,2,cream)
 }
}
function publish(title,story,loc=-1){
 if(loc<0&&city.news.slice(0,4).some(e=>e.title===title&&city.month-e.date<4))return
 city.news.unshift({title,story,loc,date:city.month});city.news.length=Math.min(24,city.news.length);city.unread=true
 $('paper').textContent='News •'
}
function newspaper(n=0){
 let e=city.news[n]
 show('The Pocket Post','<section id=edition><small id=stamp></small><h2 id=headline></h2><p id=copy></p></section>')
 $('stamp').textContent='Month '+(e.date%12+1)+' / '+(2000+Math.floor(e.date/12))+'     •     '+(n+1)+' of '+city.news.length
 $('headline').textContent=e.title;$('copy').textContent=e.story
 if(n>0)btn('Newer',()=>newspaper(n-1))
 if(n+1<city.news.length)btn('Older',()=>newspaper(n+1))
 if(e.loc>=0)btn('Locate',()=>{modal.close();focusLot(e.loc)})
 city.unread=false;$('paper').textContent='News';save()
}
function focusLot(i){cx=i%N+.5;cy=Math.floor(i/N)+.5;hover=i;scale=40;moveMode(true);repaint()}
function headlines(old){
 let u=stats.u
 let topics=[]
 if(u.dry.size)topics.push(['Taps run dry','“We need water on our block.” Connect pipes from a tower. '+u.dry.size+' developed lots are short of water.',[...u.dry][0]])
 if(u.dirty.size)topics.push(['Residents report sewer odours','Connect a treatment plant to the pipe network. '+u.dirty.size+' lots lack treatment.',[...u.dirty][0]])
 if(u.missed.size)topics.push(['Bins overflow on collection day','“Our rubbish is piling up.” Check road connections to a landfill or recycler. '+u.missed.size+' lots missed pickup.',[...u.missed][0]])
 if(stats.off)topics.push(['Businesses ask for better connections','Check power and transport access at '+stats.off+' unserved lots.',tiles.findIndex((b,i)=>zoned(b)&&!stats.active(i))])
 if(stats.net<0)topics.push(['Council faces a deficit','Expenses exceed revenue by '+cash(-stats.net)+' per month. Review taxes and department budgets.'])
 if(stats.h<50)topics.push(['Residents demand change','Happiness is down to '+stats.h+'%. Residents want cleaner streets and affordable taxes.'])
 let jam=network.traffic.findIndex(v=>v>75)
 if(jam>=0)topics.push(['Commuters stuck in traffic','“The drive home takes forever.” Try bus links or a highway upgrade.',jam])
 if(city.month%3===0&&topics.length)publish(...topics[Math.floor(city.month/3)%topics.length])
 else if(city.month%6===0)publish('City in numbers · '+stats.p+' residents',stats.jobs+' jobs, '+network.riders+' transit riders and '+stats.h+'% happiness. The monthly balance is '+cash(stats.net)+'.')
 for(let n of goals)if(old<n&&city.peak>=n)publish('Town reaches '+n+' residents','The town is growing. Check the Mayor’s office for rewards and grants.')
}
function disasters(){
 show('Disasters','<small>Automatic events</small><p>Choose a frequency or trigger an event. Repairs reopen lots. Lost floors must regrow.</p>')
 ;['Off','Rare','Normal','Often'].forEach((label,i)=>btn((city.risk===i?'✓ ':'')+label,()=>{city.risk=i;save();disasters()}))
 panel.insertAdjacentHTML('beforeend','<h3 style="margin-top:18px">Trigger an event</h3>')
 hazards.forEach((h,i)=>btn(h,()=>{show(h,'<p>This will damage a part of your city and update your autosave.</p>');btn('Cancel',disasters);btn('Start event',()=>{modal.close();strike(i,true);update();save();repaint()})}))
 btn('Repair tool',()=>{modal.close();renderTools(4);select(49)})
}
function strike(kind,manual=false){
 let ids=tiles.flatMap((b,i)=>zoned(b)&&b.l&&!b.damage&&!b.fire?[i]:[])
 if(!ids.length){if(manual)tell('Build occupied zones first.');return}
 let anchor=ids[Math.floor(rand()*ids.length)]
 if(kind===0){
 let water=tiles.flatMap((b,i)=>b.k===11?[i]:[])
 if(water.length)anchor=ids.reduce((best,i)=>{let d=Math.min(...water.map(j=>near(j,i)));return d<best.d?{i,d}:best},{d:Infinity}).i
 }
 if(kind===3)anchor=ids.find(i=>adj(i).some(j=>tiles[j].k===0))??anchor
 let affected=ids.filter(i=>{
 let x=i%N-anchor%N,y=Math.floor(i/N)-Math.floor(anchor/N)
 return [near(i,anchor)<=3,Math.abs(x-y)<=1&&Math.abs(y)<6,near(i,anchor)<=4,near(i,anchor)<=2,x*x+y*y<=5,Math.abs(x)<6&&Math.abs(y)<=1][kind]
 }).sort((a,b)=>near(a,anchor)-near(b,anchor)).slice(0,[6,7,10,5,6,8][kind])
 for(let i of affected){
 let b=tiles[i];b.hit=kind;b.damage=[3,3,4,3,5,4][kind]
 if(kind===3)b.fire=4
 if(kind===4&&b.l>1)b.l--
 }
 if(kind===3)for(let j of neighbourhood[anchor])if(tiles[j].k===0)tiles[j].k=-1
 eventView={start:frame,i:anchor,kind};city.cooldown=12
 let label=hazards[kind]+' hits town'
 publish(label,affected.length+' lots are temporarily closed. '+(kind===4?'Some buildings lost a floor. ':kind===3?'Trees were lost near the blaze. ':'')+'Use Repair in Utilities or wait for recovery.',anchor)
 tell(label+' · '+affected.length+' lots affected');sound('siren')
 if(manual)focusLot(anchor)
}
function emergencyTick(a){
 for(let b of tiles)if(b.damage)b.damage--
 if(city.cooldown>0)city.cooldown--
 if(!a.u.grace)city.backlog=cap(city.backlog+(a.u.missed.size?Math.min(10,a.u.missed.size):-10),0,100)
 if(city.risk&&a.p>=40&&!city.cooldown&&rand()<[0,.007,.024,.075][city.risk])strike(Math.floor(rand()*hazards.length))
}
const department=k=>({8:0,7:1,9:2,1:3,41:4,42:4,43:5,44:5})[k]
function finance(cost){
 let base=Array(6).fill(0)
 for(let b of tiles){
 let d=department(b.k)
 if(d!==undefined)base[d]+=upkeep[b.k]||0
 base[3]+=extraCost(b)+(b.rail===2?6:b.rail?1:0)
 if(b.pipe)base[4]++
 }
 let paid=base.map((n,i)=>Math.round(n*city.funds[i]/100))
 return {paid,total:cost+paid.reduce((sum,v,i)=>sum+v-base[i],0)}
}
function budget(){
 show('Monthly budget','<div id=report></div>')
 const row=(label,x)=>'<div class="entry"><span>'+label+'</span><b>'+cash(x)+'</b></div>'
 let a=stats
 $('report').innerHTML=row('Tax revenue',a.levy)+row('Fares, fees & rewards',a.income-a.levy)+row('Expenses',a.cost)+row('Included ordinances',policyCost())+row('Balance',a.net)+'<p>Last 12 months · '+cash(city.history.reduce((v,h)=>v+h[2],0))+'</p>'
 btn('Ordinances',ordinances);btn('Tax rates',()=>adjust(false));btn('Departments',()=>adjust(true))
 if(city.loan)panel.insertAdjacentHTML('beforeend','<p>Loan payments left · '+city.loan+' × $250</p>')
 else if(!freeBuild())btn('Borrow $5,000',()=>{
 show('City loan','<p>Receive $5,000 now and pay $250 per month for 24 months. Total repayment is $6,000.</p>')
 btn('Cancel',budget);btn('Accept loan',()=>{city.loan=24;city.money+=5000;update();save();budget()})})
}
function adjust(funding){
 let labels=funding?services:['Homes','Shops','Industry'],arr=funding?city.funds:city.rates
 show(funding?'Departments':'Tax rates','<div id=sliders></div><p id=estimate></p>')
 function refresh(){
 labels.forEach((label,i)=>$('level'+i).textContent=arr[i]+'%'+(funding?' · '+cash(stats.paid[i]):''))
 $('estimate').textContent='Monthly balance '+cash(stats.net)+' · Happiness '+stats.h+'%'
 }
 labels.forEach((label,i)=>{
 $('sliders').insertAdjacentHTML('beforeend','<label class=entry>'+label+'<input type=range aria-label="'+label+'" min='+(funding?50:0)+' max='+(funding?150:20)+' step='+(funding?25:1)+' value='+arr[i]+' id=slide'+i+'><b id=level'+i+'></b></label>')
 $('slide'+i).oninput=e=>{arr[i]=+e.target.value;city.tax=city.rates[0];update();refresh();save()}
 })
 refresh();btn('Back',budget);btn('Guide',()=>lesson(7))
}
let eventView=null
function eventSprite(){
 if(!eventView)return
 let {start,i,kind}=eventView,t=frame-start
 if(t>47||!tiles[i].damage){eventView=null;return}
 ctx.save();ctx.translate(i%N*32+16,Math.floor(i/N)*32+16)
 if(kind===1){
 for(let j=0;j<13;j++){
 let r=3+j,x=5*Math.sin(t*.6+j*.55)
 box(x-r,5-j*3,r*2,3,j%2?'#65758a':'#a9bac7')
 }
 }else if(kind===5){
 ctx.translate(13*Math.sin(t*.13),-Math.abs(3*Math.sin(t*.5)))
 for(let side of [-1,1]){box(side*12-4,-27,8,21,ink);box(side*7-4,1+side*sine(i),8,12,ink)}
 box(-12,-24,24,29,ink);box(-10,-21,20,24,'#438379');box(-6,-14,12,15,'#95c98b')
 box(-15,-37,30,19,ink);box(-13,-35,26,14,'#5ca77a')
 for(let x of [-9,5]){box(x,-31,5,5,cream);box(x+2,-30,2,3,ink)}
 box(-6,-24,12,2,ink)
 }else if(kind===4&&t<12){
 for(let j=0;j<8;j++)box((12-t)*5+j*3,-(12-t)*6-j*3,12-j,12-j,j<3?'#eb6937':'#ffcd46')
 }else{
 let r=7+t%16
 ctx.strokeStyle=kind===0?'#a9edff':kind===2?'#745c52':'#fbc56b';ctx.lineWidth=2
 ctx.strokeRect(-r,-r,r*2,r*2)
 }
 ctx.restore()
}
