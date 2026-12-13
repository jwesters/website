'use strict'
const landscapes=['Coastal','Island','River valley','Prairie','Mountains','Forest','Desert','Great Lakes']
const modes=['Easy','Normal','Hard','Creative'],sizes=[40,64,80]
const policies=[
 ['Free public transit',45,'More riders and less traffic. Fare income ends.'],
 ['Recycling program',35,'Adds 180 units of county waste collection and reduces landfill pollution.'],
 ['Tree planting',24,'Plants up to three trees a month on open ground and improves air quality.'],
 ['Industrial incentives',0,'Industry demand rises by 20. Industrial tax receipts fall by 25%.'],
 ['Tourism campaign',75,'Boosts visitor revenue by 40% and shop demand by 14.'],
 ['Clean industry',35,'Halves factory pollution. Industrial demand falls by 12.'],
 ['Affordable housing',65,'Raises housing demand by 16 and houses up to six displaced people a month.'],
 ['Neighbourhood watch',28,'Reduces crime by 10 points in every district.']
]
const tracking=['Population','Revenue','Expenses','Crime','Pollution','Happiness','Unemployment','Land value','Electricity use','Water demand','Traffic','Monthly balance']
const ranks=['Settlement','Village','Town','Small city','City','Large city','Metropolis','Megalopolis']
const rankFor=p=>ranks[[100,500,1000,2500,5000,10000,25000].filter(n=>p>=n).length]
const freeBuild=()=>city.mode===3
const factor=()=>[.75,1,1.25,0][city.mode]
const policy=i=>city.laws.includes(i)
const policyCost=()=>city.laws.reduce((v,i)=>v+policies[i][1],0)
function setSize(n){
 if(N===n)return
 N=n;oneWay[0]=-n;oneWay[2]=n;neighbourhood=neighboursForSize()
}
function rngFrom(text){
 let h=2166136261
 for(let ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619)
 return ()=>{h|=0;h=h+0x6d2b79f5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
const mapCode=m=>[m.type,m.size,m.water,m.trees,m.seed].join('-')
function decodeMap(text){
 let match=/^([0-7])-(40|64|80)-(\d{1,2})-(\d{1,2})-([\w-]{1,28})$/.exec(text.trim())
 if(!match||+match[3]>80||+match[4]>80)return null
 return {type:+match[1],size:+match[2],water:+match[3],trees:+match[4],seed:match[5]}
}
function makeLandscape(m){
 let n=m.size,r=rngFrom(m.seed),a=r()*6,b=r()*6,c=r()*6,levels=[],water=m.water/100
 for(let i=0;i<n*n;i++){
 let x=(i%n+.5)/n,y=(Math.floor(i/n)+.5)/n
 let noise=.054*Math.sin(x*13+a)*Math.cos(y*12+b)+.029*Math.sin(y*30+c+x*5)+.019*(r()-.5)
 let hills=Math.abs(Math.sin((x*5+y*2+a))*Math.sin(y*6+b))+noise
 let river=Math.abs(x-.48-.18*Math.sin(6*y+a)-.04*Math.cos(13*y+b))
 let lake=Math.min(Math.hypot((x-.26)*.7,y-.24),Math.hypot(x-.76,(y-.67)*.6),Math.hypot((x-.24)*1.2,y-.85))
 let altitude=[1-y+.08*Math.sin(x*6+a),.54-Math.hypot(x-.5,y-.5),river+noise*.15,hills+lake,river+.15*hills,Math.min(lake,river+.07),hills+river*.5,lake][m.type]+noise*(m.type===2?.18:1)
 levels.push({i,altitude,hills,tree:r()<m.trees/100})
 }
 levels.sort((x,y)=>x.altitude-y.altitude)
 let land=Array(n*n)
 levels.forEach(({i,hills,tree},j)=>{
 let wet=j<Math.round(n*n*water),ridge=!wet&&m.type===4&&hills>.73
 land[i]={k:wet?11:ridge?-1:tree?0:-1,l:0}
 if(ridge)land[i].ridge=true
 })
 return land
}
function starterSite(land,n){
 let best=Infinity,site
 for(let y=1;y<n-8;y++)for(let x=1;x<n-9;x++){
 let score=(Math.abs(x+4-n/2)+Math.abs(y+3-n/2))*.4
 for(let a=0;a<8;a++)for(let b=0;b<7;b++){let z=land[x+a+(y+b)*n];score+=z.k===11?8:z.ridge?1:0}
 if(score<best){best=score;site=[x,y]}
 }
 let [x,y]=site
 for(let a=0;a<8;a++)for(let b=0;b<7;b++)land[x+a+(y+b)*n]={k:[1,5].includes(b)||[1,6].includes(a)?1:-1,l:0}
 for(let [a,b,k] of [[0,0,5],[2,0,2],[3,0,2],[4,0,2],[6,0,3],[2,2,2],[3,2,6],[5,2,3],[6,6,4],[7,6,4]])land[x+a+(y+b)*n]={k,l:1}
 return [x+4,y+3]
}
function newWorld(m,mode,starter,name,mayor){
 let land=makeLandscape(m),home=starter?starterSite(land,m.size):[m.size/2,m.size/2]
 load({tiles:land,home,name,mayor,mode,world:m,version:4,grace:0,tax:8,money:[50000,20000,10000,0][mode],risk:[1,2,3,0][mode],month:0,peak:0})
 setSpeed(0);tell('Choose a speed to start · '+modes[mode])
}
const options=(list,j)=>list.map((x,i)=>'<option value="'+i+'" '+(i===j?'selected':'')+'>'+x+'</option>').join('')
function setupCity(){
 let config={type:2,size:64,water:12,trees:22,seed:Math.floor(rand()*1e8).toString(36).toUpperCase()}
 show('New city','<div class="fields"><label>City<input id=townName maxlength=22 value="Willow Bay"></label><label>Mayor<input id=leader maxlength=20 value="Mayor"></label></div><div class="atlas"><canvas id=sample width=240 height=240></canvas><section><select aria-label=Terrain id=biome>'+options(landscapes,2)+'</select><select aria-label=Size id=sideN>'+options(sizes.map(n=>n+" × "+n),1)+'</select><label>Water <b id=wetLabel></b><input id=wet type=range max=80 value=12></label><label>Trees <b id=woodLabel></b><input id=wood type=range max=80 value=22></label></section></div><div class=fields><select aria-label=Difficulty id=mode>'+options(modes,1)+'</select><select aria-label=Start id=starter><option>Starter town</option><option>Empty map</option></select></div><p id=terms></p><div class=codeRow><input id=code aria-label="Map code" maxlength=48><button id=apply>Apply</button><button id=roll>Roll</button></div><small id=mapStatus>Paste a map code or roll a new seed</small>')
 function previewMap(){
 let m=config;m.type=+$('biome').value;m.size=sizes[+$('sideN').value];m.water=+$('wet').value;m.trees=+$('wood').value
 $('wetLabel').textContent=m.water+'%';$('woodLabel').textContent=m.trees+'%';$('code').value=mapCode(m)
 let n=m.size,g=$('sample').getContext('2d'),land=makeLandscape(m)
 if(!$('starter').selectedIndex)starterSite(land,n)
 land.forEach((b,i)=>{g.fillStyle=b.k===11?'#45acd1':b.ridge?'#8c8375':b.k===0?'#38935d':b.k===1?ink:b.k>1?'#f9ca54':m.type===6?'#eacc88':'#a8d877';g.fillRect(i%n*240/n,Math.floor(i/n)*240/n,240/n,240/n)})
 $('terms').textContent=['$50,000 · 25% cheaper builds · faster growth · rare disasters','$20,000 · standard costs, growth and disasters','$10,000 · 25% higher costs · slower growth · frequent disasters','Unlimited funds · all unlocks · disasters start off'][+$('mode').value]
 }
 for(let id of ['biome','mode','starter','sideN','wet','wood'])$(id).oninput=()=>{
 if(id==='biome'){let t=+$('biome').value;$('wet').value=[27,48,12,4,10,14,3,35][t];$('wood').value=[25,30,22,7,20,65,2,28][t]}
 previewMap()}
 $('roll').onclick=()=>{config.seed=Math.floor(rand()*1e9).toString(36).toUpperCase();previewMap()}
 $('apply').onclick=()=>{let m=decodeMap($('code').value);if(!m){$('mapStatus').textContent='Invalid code. Try 2-64-12-22-RIVER';return}
 config=m;$('biome').value=m.type;$('sideN').value=sizes.indexOf(m.size);$('wet').value=m.water;$('wood').value=m.trees;previewMap();$('mapStatus').textContent='Map code applied'}
 previewMap()
 btn('Start city',()=>{
 if($('code').value!==mapCode(config)){$('mapStatus').textContent='Apply your map code first.';return}
 let mode=+$('mode').value,start=!$('starter').selectedIndex,name=$('townName').value,leader=$('leader').value
 show('Start city?','<p>Your current autosave will be replaced. Manual save slots stay intact.</p>')
 btn('Cancel',files);btn('Start',()=>{newWorld(config,mode,start,name,leader);modal.close()})})
 btn('Back',files)
}
function initializeRegion(o){
 o.mode=[0,1,2,3].includes(o.mode)?o.mode:1
 o.world=o.world&&decodeMap(mapCode(o.world))||null
 o.home=Array.isArray(o.home)&&o.home.length===2&&o.home.every(x=>Number.isFinite(x)&&x>=0&&x<=N)?o.home:[N/2,N/2]
 o.laws=policies.flatMap((_,i)=>Array.isArray(o.laws)&&o.laws.includes(i)?[i]:[])
 o.name=typeof o.name==='string'&&o.name.trim()?o.name.trim().slice(0,22):'Willow Bay'
 o.mayor=typeof o.mayor==='string'&&o.mayor.trim()?o.mayor.trim().slice(0,20):'Mayor'
 o.face=Number.isInteger(o.face)?cap(o.face,0,5):0
 o.series=Array.isArray(o.series)?o.series.filter(r=>Array.isArray(r)&&r.length===tracking.length&&r.every(Number.isFinite)).slice(-600):[]
 o.grade=['A','B','C','D','F'].includes(o.grade)?o.grade:'—'
 o.alerts=o.alerts!==false
}
function ordinances(){
 show('Ordinances','<p>Monthly spending <b>'+cash(policyCost())+'</b> · Balance '+cash(stats.net)+'</p><div id=laws></div>')
 policies.forEach(([name,cost,desc],i)=>{
 let b=document.createElement('button');b.className='law'+(policy(i)?' active':'')
 b.innerHTML='<b>'+(policy(i)?'✓ ':'')+name+' · '+cash(cost)+'</b><span>'+desc+'</span>'
 b.onclick=()=>{city.laws=policy(i)?city.laws.filter(v=>v!==i):city.laws.concat(i);update();save();let top=modal.scrollTop;ordinances();modal.scrollTop=top}
 $('laws').append(b)
 })
 btn('Back',council)
}
function policyMonth(){
 if(policy(2)){let n=0
 for(let j=0;j<50&&n<3;j++){
 let b=tiles[Math.floor(rand()*tiles.length)]
 if(b.k===-1&&!b.track&&!b.ridge){b.k=0;n++}
 }}
 if(policy(6))city.displaced=Math.max(0,city.displaced-6)
}
function snapshot(a){
 let pollution=0,value=0,power=0,n=0,total=0
 tiles.forEach((b,i)=>{
 if(zoned(b)&&b.l){n++;pollution+=network.pollution[i];value+=network.value[i];if(a.active(i))power+=b.l*(b.k===4?6:b.k===3?4:2)}
 if(b.k===1)total+=network.traffic[i]
 })
 return [a.p,a.income,a.cost,a.life.crimeRate,Math.round(pollution/(n||1)),a.h,a.life.unemployment,Math.round(value/(n||1)),power,a.u.load,Math.round(total/(a.roads||1)),a.net]
}
const advisers=['Finance','Transport','Environment','Public safety','Education','Planning']
function adviceData(){
 let a=stats,l=a.life,find=test=>tiles.findIndex(test)
 let road=find((b,i)=>network.traffic[i]>75),smog=find((b,i)=>zoned(b)&&network.pollution[i]>35),fire=find(b=>b.fire||b.damage),unsafe=find((b,i)=>b.k===2&&l.crime[i]>35),school=find((b,i)=>l.students[i]),blocked=find((b,i)=>zoned(b)&&!a.active(i))
 return [
 [a.net<0?'You are losing '+cash(-a.net)+' a month. Review department costs before taking on debt.':'Your monthly surplus is '+cash(a.net)+'. Ordinances currently cost '+cash(policyCost())+'.',-1,budget,a.net<0],
 [road>=0?'Traffic is slowing vehicles here. Try a bus route or upgrade the busiest street.':network.riders+' people ride transit. Connect two stops to reduce road traffic.',road,transitReport,road>=0],
 [a.u.missed.size?'Collection trucks missed '+a.u.missed.size+' lots. Check the road to your landfill or recycler.':smog>=0?'Air quality is poor here. Plant trees or introduce clean industry rules.':'No major pollution alerts. Parks can protect homes from industrial pollution.',[...a.u.missed][0]??smog,a.u.missed.size?utilityMenu:ordinances,a.u.missed.size||smog>=0],
 [fire>=0?'Emergency crews need help. Use Repair on damaged lots.':unsafe>=0?'This neighbourhood needs better patrols. Check the police map.':'Police cover '+l.patrol+'% of residents. Fire crews can reach '+l.safety+'%.',fire>=0?fire:unsafe,cityLife,fire>=0||unsafe>=0],
 [school>=0?l.needs-l.served+' students still need seats. Add a school near these homes or increase funding.':'Education is at '+l.education+'%. Libraries and universities can raise it further.',school,cityLife,school>=0],
 [blocked>=0?'Check this lot for broken power or transport links.':l.unemployment>15?'Unemployment is '+l.unemployment+'%. Zone shops and industry or add job sites.':'Your strongest demand is for '+names[2+a.demand.indexOf(Math.max(...a.demand))].toLowerCase()+'.',blocked,cityLife,blocked>=0||l.unemployment>15]
 ]
}
function faceIcon(canvas,i){
 let g=canvas.getContext('2d'),shirt=['#2e6979','#345797','#398767','#ac4641','#9c6197','#c68138'][i],skin=['#c67f53','#f2c297','#a96546','#ebad77','#8e563b','#f6d6ae'][i]
 let r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 r(0,0,32,32,'#a0d9df');r(4,26,24,6,shirt);r(8,24,16,4,shirt)
 r(13,21,6,6,skin);r(7,5,18,17,ink);r(9,8,14,14,skin);r(11,21,10,3,skin)
 r(9,3,14,6,i===4?'#eee2d3':ink);r(8,7,6+i,4,i===4?'#eee2d3':ink)
 if(i%2){r(6,5,20,5,shirt);r(4,9,24,2,cream)}
 for(let x of [11,19]){if(i%2===0){r(x-2,12,7,5,ink);r(x-1,13,5,3,cream)}r(x,13,2,3,ink)}
 r(14,20,5,1,ink);r(18,19,1,1,ink);r(15,27,2,5,cream)
}
function advisors(i){
 let data=adviceData()
 if(!Number.isInteger(i))i=Math.max(0,data.findIndex(v=>v[3]))
 let [msg,loc,report]=data[i]
 show('Advisors','<select aria-label="Advisor" id=advice>'+options(advisers.map((x,j)=>x+(data[j][3]?' •':'')),i)+'</select><div class="profile"><canvas width=32 height=32 id=avatar></canvas><p>'+msg+'</p></div>')
 faceIcon($('avatar'),i);$('advice').onchange=e=>advisors(+e.target.value)
 if(loc>=0)btn('Show location',()=>{modal.close();select(23);focusLot(loc)})
 btn('View report',report);btn('Dismiss',()=>modal.close())
 btn(city.alerts?'Tips on':'Tips off',()=>{city.alerts=!city.alerts;save();advisors(i)})
}
function recordMonth(){
 city.series.push(snapshot(stats));if(city.series.length>600)city.series.shift()
 if(city.month%12===0){
 let rows=city.series.slice(-12),rating=Math.round(rows.reduce((sum,r)=>sum+r[5]*.55+(100-r[3])*.15+(100-r[6])*.15+(r[11]>=0?15:0),0)/rows.length)
 city.grade=rating>=85?'A':rating>=75?'B':rating>=65?'C':rating>=50?'D':'F'
 publish('Year in review · Grade '+city.grade,'Council scored your leadership '+rating+'/100 using happiness, public safety, employment and balanced budgets.')
 if(city.alerts)tell('Year-end grade '+city.grade+' · See News')
 }else if(city.alerts&&city.month%4===0){
 let i=adviceData().findIndex(v=>v[3]);if(i>=0)tell(advisers[i]+' has an update · Mayor → Advisors')
 }
}
function profile(){
 show('City profile','<div class=profile><canvas width=32 height=32 id=avatar></canvas><div><small>'+rankFor(city.peak)+' · '+modes[city.mode]+'</small><b>Annual grade '+city.grade+'</b><p>'+N+' × '+N+' · '+(city.world?landscapes[city.world.type]:'Classic terrain')+'</p></div></div><div class=fields><label>City<input id=townName maxlength=22></label><label>Mayor<input id=leader maxlength=20></label></div>')
 let face=city.face;faceIcon($('avatar'),face)
 $('townName').value=city.name;$('leader').value=city.mayor
 btn('Change portrait',()=>faceIcon($('avatar'),face=(face+1)%6))
 btn('Save',()=>{city.face=face;city.name=$('townName').value.trim()||city.name;city.mayor=$('leader').value.trim()||city.mayor;update();save();council()})
 if(city.world){
 panel.insertAdjacentHTML('beforeend','<p>Share terrain with this code</p><input readonly aria-label="Map code" id=shareMap>')
 $('shareMap').value=mapCode(city.world);btn('Copy code',async()=>{let input=$('shareMap');input.select();try{await navigator.clipboard.writeText(input.value);panel.lastElementChild.textContent='Copied'}catch{panel.lastElementChild.textContent='Select and copy'}})
 }
}
function chartView(metric=0,years=1){
 show('City trends','<div class=fields><select id=chartKey aria-label="Metric">'+options(tracking,metric)+'</select><select id=chartYears aria-label="Years">'+options(['1 year','5 years','10 years','50 years'],[1,5,10,50].indexOf(years))+'</select></div><canvas width=700 height=364 id=curve></canvas><div id=reading></div>')
 $('chartKey').onchange=e=>chartView(+e.target.value,years);$('chartYears').onchange=e=>chartView(metric,[1,5,10,50][+e.target.value])
 let data=city.series.slice(-years*12).map(r=>r[metric]),cv=$('curve'),g=cv.getContext('2d')
 let fmt=x=>[1,2,11].includes(metric)?cash(x):x.toLocaleString('en-CA')+([5,6].includes(metric)?'%':'')
 if(!data.length){cv.hidden=true;$('reading').textContent='The first point appears at the end of this month.'}
 else{
 let max=Math.max(1,...data),min=Math.min(0,...data),X=i=>140+i*526/Math.max(1,data.length-1),Y=v=>290-(v-min)/(max-min)*250
 g.fillStyle='#fffdf4';g.fillRect(0,0,700,364)
 g.font='bold 22px Arial';g.textAlign='right'
 for(let j=0;j<=4;j++){
 let y=40+j*62.5;g.fillStyle='#d6e2d8';g.fillRect(140,y,528,2);g.fillStyle=ink;g.fillText(fmt(Math.round(max-j*(max-min)/4)),130,y+7)
 }
 g.beginPath();data.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.strokeStyle='#208477';g.lineWidth=5;g.stroke()
 let last=data.length-1;g.fillStyle='#cc6439';g.beginPath();g.arc(X(last),Y(data[last]),7,0,Math.PI*2);g.fill()
 let label=i=>{let m=city.month-data.length+i;return 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m%12]+' '+(2000+Math.floor(m/12))}
 g.fillStyle=ink;g.textAlign='left';g.fillText(label(0),140,335);if(last){g.textAlign='right';g.fillText(label(last),667,335)}
 function read(i){$('reading').textContent=label(i)+' · '+fmt(data[i])+' · '+data.length+' months recorded'}
 read(last);cv.onpointermove=cv.onpointerdown=e=>{let r=cv.getBoundingClientRect();read(cap(Math.round(((e.clientX-r.left)/r.width*700-140)/526*last),0,last))}
 }
 btn('Monthly table',historyView);btn('Back',council)
}
function office(){
 show('Mayor’s office','<div class=profile><canvas id=avatar width=32 height=32></canvas><div><small>'+rankFor(city.peak)+' · '+modes[city.mode]+'</small><h3 id=cityTitle></h3><span id=mayorTitle></span></div></div>'+progressText()+'<div id=office></div>')
 faceIcon($('avatar'),city.face);$('cityTitle').textContent=city.name;$('mayorTitle').textContent=city.mayor+' · Grade '+city.grade
 let items=[['Advisors',()=>advisors()],['Ordinances',ordinances],['Trends',()=>chartView()],['Profile',profile],['City life',cityLife],['Budget',budget],['Rewards',()=>rewards(1)],['Grants',missions],['News',()=>newspaper()],['Utilities',utilityMenu],['Disasters',disasters],['Alerts',alertsPanel],['Transport',transitReport],['New city',setupCity]]
 for(let [title,fn] of items){let b=document.createElement('button');b.textContent=title;b.onclick=fn;$('office').append(b)}
}
function landArt(b,i){
 if(b.k===-1&&b.ridge){
 for(let y=0;y<14;y++){box(15-y,3+y*2,2*y+2,2,'#74796e');box(15-y,3+y*2,y+1,2,y<5?cream:'#abb19e')}
 }else if(city.world?.type===6&&b.k===-1){
 box(0,0,32,32,['#ebc889','#e7c680','#f1cf92'][i%3]);box(5+i%16,4+i%21,5,2,'#ceaa66')
 if(i%13===1){box(15,7,3,17,'#428765');box(10,14,12,3,'#428765');box(9,10,3,7,'#428765');box(21,11,2,5,'#428765')}
 }
}
const songNames=['Automatic','Orchard Road','Market Avenue','Glass Skyline','Willow Bay','Storm Warning']
const tracks=['auto','orchard','avenue','skyline','bay','storm']
let ambience=.26,choice=0,nowPlaying='',lastNoise=-1
function initSound(){
 for(let n of ['orchard','avenue','skyline','storm','dawn','crickets','rain','breeze','flight','train','thunder']){
 let a=audio[n]=new Audio('audio/'+n+'.mp3');a.loop=!['flight','train','thunder'].includes(n);a.preload='none'
 }
 let prefs=read('pm.sound9')
 if(Array.isArray(prefs)&&prefs.length===4&&prefs.slice(0,3).every(x=>x>=0&&x<=1)&&Number.isInteger(prefs[3])&&tracks[prefs[3]])[music,fx,ambience,choice]=prefs
 document.addEventListener('visibilitychange',()=>mix())
}
function rememberAudio(){try{localStorage.setItem('pm.sound9',JSON.stringify([music,fx,ambience,choice]))}catch{}mix()}
function mix(){
 if(!started||!city||!stats)return
 let night=city.light===2||city.light!==1&&Math.cos(frame*.105/9)<-.25
 let rain=city.weather!==false&&city.month%4===1&&Math.floor(((city.month+1)%12)/3)!==0
 let name=choice?tracks[choice]:stats.fires||eventView&&frame-eventView.start<48?'storm':stats.p<150?'orchard':stats.p<650?'avenue':'skyline'
 nowPlaying=songNames[tracks.indexOf(name)]
 let levels={[name]:music,dawn:!night&&!rain?ambience*.43:0,crickets:night&&!rain?ambience*.25:0,rain:rain?ambience*.44:0,breeze:city.weather===false?0:ambience*.16,town:ambience*Math.min(.55,stats.roads/500+stats.p/4000)}
 for(let [k,a] of Object.entries(audio))if(a.loop){
 let v=document.hidden?0:levels[k]||0
 if(!v){if(a.paused===false)a.pause();continue}
 a.volume=v;if(a.paused!==false)a.play().catch(()=>{})
 }
 if(lastNoise!==frame&&frame&&!document.hidden&&speed&&!modal.open){
 lastNoise=frame
 let n=rain&&frame%180===0?'thunder':stats.count[16]&&frame%310===0?'flight':network.surface.lines.some(l=>!l.bus)&&frame%230===0?'train':''
 if(n&&ambience){audio[n].volume=ambience*.32;audio[n].play().catch(()=>{})}
 }
}
function audioSettings(){
 show('Sound & music','<select aria-label="Soundtrack" id=track>'+options(songNames,choice)+'</select><p id=playing></p>'+['Music','Effects','Ambience'].map((s,i)=>'<label class=entry>'+s+'<input type=range id=vol'+i+' min=0 max=100 value='+Math.round([music,fx,ambience][i]*100)+'></label>').join(''))
 let title=()=>$('playing').textContent='Track · '+(nowPlaying||'Automatic')
 title()
 $('track').onchange=e=>{choice=+e.target.value;rememberAudio();title()}
 $('vol0').oninput=e=>{music=e.target.value/100;rememberAudio()}
 $('vol1').oninput=e=>{fx=e.target.value/100;rememberAudio();sound('click')}
 $('vol2').oninput=e=>{ambience=e.target.value/100;rememberAudio()}
 btn('Back',settings)
}
function roadPaint(i){
 let b=tiles[i],side=adj(i).filter(j=>tiles[j].k===1)
 box(0,0,32,32,'#bfc7bb')
 box(0,0,32,1,'#dfe1ce');box(0,0,1,32,'#dfe1ce')
 box(5,5,22,22,'#788381');box(6,6,20,20,'#4c5c68')
 for(let j of side){
 let dx=j%N-i%N,dy=dx?0:Math.sign(j-i)
 box(6+6*dx,6+6*dy,20,20,'#4c5c68')
 if(side.length>=3){
 for(let s=-7;s<=7;s+=4)box(15+dx*11+dy*s,15+dy*11+dx*s,dx?3:2,dx?2:3,'#f5f1d6')
 }else box(15+dx*10,15+dy*10,dx?4:2,dy?4:2,'#ffda7c')
 if(b.bridge){
 for(let a of [2,28])box(dx?0:a,dx?a:0,dx?32:2,dx?2:32,'#687c84')
 }
 }
 if(side.length===2&&Math.abs(side[0]-side[1])!==2&&Math.abs(side[0]-side[1])!==2*N)box(14,14,3,3,'#ffda7c')
 if(!b.bridge&&i%5===1){box(1,2,4,3,'#538464');box(1,1,3,2,'#79b454')}
}
function shoreline(i){
 for(let j of adj(i))if(tiles[j].k!==11&&!tiles[j].bridge){
 let dx=j%N-i%N,dy=dx?0:Math.sign(j-i)
 for(let d=0;d<4;d++){
 let x=dx===1?30-d*2:dx===-1?d*2:0,y=dy===1?30-d*2:dy===-1?d*2:0
 box(x,y,dx?2:32,dy?2:32,['#d4b275','#ffe5a5','#8bdddf','#6bcddc'][d])
 }
 let f=Math.round(9+2*Math.sin(i+frame*.18)),h=5+Math.floor(4*Math.sin(i+frame*.11))
 box(dx?dx===1?31-f:f:h,dy?dy===1?31-f:f:h,dx?1:14,dy?1:14,'#bbf1ec')
 }
}
function streetDetails(b,i,season){
 if(b.k===6&&!b.gift){
 box(3,3,7,4,'#5d9d42');box(24,9,7,3,'#ebc369')
 for(let n=0;n<5;n++)box(2+(i+3*n)%9,19+(i+n)%4,2,2,n%2?'#ffd74c':'#fffbd1')
 }
 if(b.k===0&&season===2){box(9,6,4,3,'#92dc52');box(17,18,4,3,'#aed456')}
 if(b.k===2&&b.l===1&&!b.vacant){
 box(13,27,6,5,'#dbc7aa')
 box(25,4,4,8,'#6e5845');box(24,3,6,2,'#ae7564')
 if(!season)box(24,2,6,2,cream)
 if(i%2===1){box(2,19,3,6,'#4c9557');box(2,18,2,2,'#ffe291')}
 }
 if(b.k===3&&b.l===1){box(7,10,18,3,'#f4d983');box(10,11,4,1,ink);box(16,11,6,1,ink)}
 if(b.k===11)shoreline(i)
}
function overhead(){
 if(!city.world||city.weather===false)return
 for(let n=0;n<3;n++){
 let x=(frame*1.6+n*17)%(N*32),y=cy*32-75+Math.sin(frame*.024)*26+n*6
 for(let a of [-1,1]){box(x+2*a,y,3,1,ink);box(x+4*a,y+Math.round(Math.cos(frame*.55+n)*2),3,1,ink)}
 }
}
