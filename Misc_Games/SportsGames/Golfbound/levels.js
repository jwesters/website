// Original handcrafted nine-hole course; geometry is in world pixels.
const WIDTH=3200, HEIGHT=1100;
const themes={meadow:{sky:'#83c5d6',far:'#74a8b7',near:'#508b91',grass:'#83c75a',edge:'#4b8e44',soil:'#86654b',stone:'#5e503f',sun:'#fff1b2'},dusk:{sky:'#b597bd',far:'#8c7caa',near:'#695e8b',grass:'#e1a968',edge:'#ab7457',soil:'#76536b',stone:'#4e4164',sun:'#ffdb9a'},ice:{sky:'#a0d5e8',far:'#8ab7d3',near:'#618eb5',grass:'#c9f1ff',edge:'#75bfdc',soil:'#719fb9',stone:'#507996',sun:'#fff7df'},factory:{sky:'#a2b0a8',far:'#83998c',near:'#637e79',grass:'#a2c06f',edge:'#657b51',soil:'#666d62',stone:'#414b4a',sun:'#f4dba1'},cave:{sky:'#22334d',far:'#334860',near:'#3b5363',grass:'#9cba85',edge:'#577b70',soil:'#45566b',stone:'#30364e',sun:'#708ca2'},volcano:{sky:'#bc7776',far:'#985b68',near:'#713e55',grass:'#d6a06b',edge:'#a4654c',soil:'#6d4c49',stone:'#49383e',sun:'#ffd39a'}};
const floor=(points,mat='grass')=>({points,mat});const platform=(x,y,w,h=22,mat='grass',move=null)=>({x,y,w,h,mat,move});const hazard=(type,x,y,w,h,extra={})=>({type,x,y,w,h,...extra});
const LEVELS=[
{name:'Bramble Run',par:5,theme:'meadow',tip:'Bounce over the pond or use the springboard.',tee:[116,700],cup:[3040,700],floors:[floor([[0,700],[320,700],[520,590],[760,590],[940,700],[1120,700]]),floor([[1120,700],[1120,900],[1430,900],[1430,700]],'water'),floor([[1430,700],[1750,700],[1960,530],[2210,530],[2370,690],[2580,690],[2720,700],[3200,700]])],platforms:[platform(1190,635,155,22),platform(1820,455,142,22)],hazards:[hazard('water',1120,740,310,160),hazard('spring',930,678,44,22),hazard('sand',1510,688,160,12),hazard('spike',2430,670,85,20)]},
{name:'Sand & Steel',par:5,theme:'dusk',tip:'The conveyor and swinging saw reward careful timing.',tee:[110,760],cup:[3030,590],floors:[floor([[0,760],[500,760],[700,690],[950,690],[1130,810],[1460,810],[1640,660],[1900,660],[2070,760],[2320,760],[2510,590],[3200,590]])],platforms:[platform(980,555,170,23),platform(1530,510,155,22),platform(2090,580,140,22)],hazards:[hazard('sand',290,748,185,12),hazard('conveyor',745,676,195,14,{dir:1}),hazard('saw',1240,700,36,36,{axis:'y',amp:65,speed:1.7}),hazard('mud',1740,648,130,12),hazard('spring',2280,738,44,22),hazard('spike',2660,570,90,20)]},
{name:'Glacier Glide',par:6,theme:'ice',tip:'Ice holds momentum. A slower shot can be safer.',tee:[105,620],cup:[3040,740],floors:[floor([[0,620],[330,620],[590,780],[820,780],[970,660],[1140,660]],'ice'),floor([[1140,660],[1140,1040],[1450,1040],[1450,810]],'ice'),floor([[1450,810],[1710,810],[1920,560],[2220,560],[2440,740],[3200,740]],'ice')],platforms:[platform(1170,620,190,22,'ice',{axis:'y',amp:85,speed:1.2}),platform(1720,570,175,22,'ice'),platform(2320,510,130,22,'ice')],hazards:[hazard('water',1140,890,310,150),hazard('fan',1560,786,90,24),hazard('spike',2130,540,75,20),hazard('sand',2770,728,125,12)]},
{name:'The Works',par:6,theme:'factory',tip:'Ride the lift, dodge the crusher, or take the low route.',tee:[100,830],cup:[3050,650],floors:[floor([[0,830],[580,830],[790,730],[1030,730],[1230,830],[1650,830],[1880,690],[2150,690],[2350,800],[2650,800],[2810,650],[3200,650]])],platforms:[platform(850,535,175,26,'metal',{axis:'y',amp:110,speed:1}),platform(1370,580,180,24,'metal'),platform(1700,475,190,23,'metal',{axis:'x',amp:110,speed:1.2}),platform(2350,590,145,22,'metal')],hazards:[hazard('conveyor',280,816,260,14,{dir:1}),hazard('crusher',1120,510,100,100,{amp:205,speed:1.5}),hazard('saw',1670,715,38,38,{axis:'x',amp:90,speed:1.6}),hazard('fan',2420,776,110,24),hazard('conveyor',2850,636,115,14,{dir:-1})]},
{name:'Mushroom Hollow',par:6,theme:'cave',tip:'Portals connect distant ledges. The bottom route is safe but longer.',tee:[115,690],cup:[3050,575],floors:[floor([[0,690],[480,690],[770,880],[1150,880],[1420,710],[1690,710],[1910,870],[2310,870],[2550,575],[3200,575]])],platforms:[platform(570,530,190),platform(1050,565,205),platform(1640,455,220),platform(2170,605,225)],hazards:[hazard('portal',665,494,42,36,{pair:1}),hazard('portal',1740,419,42,36,{pair:1}),hazard('spring',1000,858,50,22),hazard('mud',785,868,165,12),hazard('saw',2060,760,35,35,{axis:'y',amp:55,speed:1.3}),hazard('spring',2250,848,48,22)]},
{name:'Molten Mile',par:7,theme:'volcano',tip:'Leap the lava using stepping platforms or the cannon.',tee:[105,800],cup:[3040,610],floors:[floor([[0,800],[360,800],[590,620],[830,620]]),floor([[830,620],[830,1030],[1400,1030],[1400,750]],'lava'),floor([[1400,750],[1650,750],[1840,640],[2080,640]]),floor([[2080,640],[2080,1040],[2530,1040],[2530,790]],'lava'),floor([[2530,790],[2680,790],[2820,610],[3200,610]])],platforms:[platform(890,690,170,22,'metal'),platform(1140,580,190,22,'metal',{axis:'y',amp:65,speed:1.1}),platform(2160,680,140,22,'metal',{axis:'x',amp:40,speed:1.3}),platform(2340,580,145,22,'metal')],hazards:[hazard('lava',830,870,570,160),hazard('lava',2080,900,450,140),hazard('cannon',719,584,56,36,{angle:43}),hazard('spike',1500,730,75,20),hazard('spring',1970,618,45,22),hazard('fan',2590,766,80,24)]},
{name:'Upside Down',par:6,theme:'cave',tip:'Purple fields reverse gravity while the ball is inside.',tee:[100,760],cup:[3040,690],floors:[floor([[0,760],[455,760],[700,870],[1050,870],[1240,690],[1520,690],[1740,820],[2050,820],[2280,670],[2540,670],[2720,690],[3200,690]])],platforms:[platform(570,430,450,28,'metal'),platform(1280,465,200,23),platform(1760,455,360,28,'metal'),platform(2350,510,150,22)],hazards:[hazard('gravity',580,460,430,400),hazard('gravity',1790,485,310,320),hazard('portal',1340,429,42,36,{pair:2}),hazard('portal',2450,474,42,36,{pair:2}),hazard('spike',2130,800,75,20),hazard('spring',1460,668,44,22)]},
{name:'Clockwork Cliffs',par:7,theme:'factory',tip:'Rotating platforms and fans open multiple paths.',tee:[110,850],cup:[3040,560],floors:[floor([[0,850],[640,850],[850,780],[1080,780],[1310,900],[1600,900],[1780,720],[2020,720],[2240,820],[2510,820],[2790,560],[3200,560]])],platforms:[platform(565,640,220,22,'metal',{axis:'x',amp:70,speed:1.2}),platform(1120,590,200,22,'metal'),platform(1780,480,170,22,'metal'),platform(2450,560,180,22,'metal')],hazards:[hazard('rotate',930,605,220,22,{speed:0.8}),hazard('rotate',2080,565,190,22,{speed:-0.9}),hazard('crusher',1320,620,105,95,{amp:145,speed:1.1}),hazard('fan',1490,876,90,24),hazard('cannon',2320,784,56,36,{angle:49}),hazard('saw',2670,680,36,36,{axis:'y',amp:52,speed:1.4})]},
{name:'The Last Resort',par:8,theme:'dusk',tip:'A final mix of tricks, hazards and alternative routes.',tee:[100,810],cup:[3040,600],floors:[floor([[0,810],[400,810],[610,670],[850,670]]),floor([[850,670],[850,1000],[1180,1000],[1180,800]],'water'),floor([[1180,800],[1500,800],[1710,630],[1930,630],[2140,810],[2440,810],[2680,680],[2830,600],[3200,600]])],platforms:[platform(910,650,180,24,'metal',{axis:'y',amp:60,speed:1}),platform(1350,570,170),platform(1900,480,180),platform(2420,570,180)],hazards:[hazard('water',850,870,330,130),hazard('spring',720,648,44,22),hazard('portal',1420,534,42,36,{pair:3}),hazard('portal',2500,534,42,36,{pair:3}),hazard('conveyor',1250,786,180,14,{dir:-1}),hazard('saw',1810,550,36,36,{axis:'x',amp:70,speed:1.5}),hazard('gravity',2000,490,190,290),hazard('crusher',2250,550,90,95,{amp:140,speed:1.3}),hazard('fan',2350,786,80,24),hazard('spike',2850,580,65,20)]}
];

// Ten distinct, deterministic 18-hole tours. The original prototype holes are preserved.
const ORIGINAL_HOLES=LEVELS.slice();
const COURSE_SPECS=[
['Bramble Country','meadow','parkland',['spring','bumper','water','sand','plant','geyser']],
['Frostline Peaks','ice','alpine',['ice','bumper','fan','gear','pendulum','water']],
['Ember Valley','volcano','volcanic',['lava','geyser','cannon','gear','laser','spring']],
['Clockwork City','factory','industrial',['conveyor','crusher','gear','pendulum','fragile','laser']],
['Crystal Caverns','cave','underground',['portal','magnet','gravity','bumper','fragile','plant']],
['Sunset Mesa','dusk','desert',['sand','mud','cannon','pendulum','laser','geyser']],
['Wildwood Reserve','meadow','woodland',['plant','water','spring','fragile','bumper','magnet']],
['Polar Circuit','ice','glacial',['ice','gear','magnet','water','fan','laser']],
['Skyforge Station','factory','mechanical',['magnet','pendulum','laser','rotate','crusher','fragile']],
['Inferno Summit','volcano','extreme',['lava','cannon','gear','geyser','plant','laser','pendulum']]
];
function seedHash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function seeded(seed){let a=seedHash(seed);return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const copyLevel=l=>JSON.parse(JSON.stringify(l));
const nclamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const HOLE_NAMES=['First Light','Rolling Green','Crosswind','Hidden Hollow','Long Way Home','High Bridge','Switchback','Lucky Bounce','The Divide','Ridge Race','The Shortcut','Split Decision','Deep Drop','Over the Top','Tricky Turn','High Stakes','Final Approach','The Last Flag'];
function makeHole(seed,spec,hole,difficulty=0){let r=seeded(seed),theme=spec[1],pool=spec[3],ice=theme==='ice',mat=ice?'ice':'grass',base=650+Math.round((r()-.5)*90),points=[[0,base],[270,base]],flats=[],x=270,y=base;
 // Four independent hills/valleys with generous landing areas and a flat finishing green.
 for(let i=0;i<5;i++){let target=nclamp(y+Math.round((r()-.5)*(215+difficulty*16)),490,830);let slope=165+Math.round(r()*55);x+=slope;points.push([x,target]);let w=240+Math.round(r()*35);flats.push({x,y:target,w});x+=w;points.push([x,target]);y=target}
 let end= y+Math.round((r()-.5)*95);end=nclamp(end,540,800);if(x>2820){let ratio=(2820-270)/(x-270);points=points.map(([xx,yy],i)=>[i<2?xx:Math.round(270+(xx-270)*ratio),yy]);flats=flats.map(f=>({...f,x:Math.round(270+(f.x-270)*ratio),w:Math.round(f.w*ratio)}));x=points.at(-1)[0]}points.push([2860,end],[3200,end]);
 let floors=[],hazards=[],platforms=[],pitSlots=new Set();
 // A narrow chasm with stepping stones on selected holes; never put a pit on the tee or cup.
 if((hole+difficulty)%3!==0){let pi=1+Math.floor(r()*3),f=flats[pi];pitSlots.add(pi);let left=f.x+15,right=f.x+f.w-10,bottom=f.y+165;let type=theme==='volcano'?'lava':'water';let k=points.findIndex(p=>p[0]===f.x&&p[1]===f.y);if(k<0)k=points.findIndex(p=>Math.abs(p[0]-f.x)<3&&p[1]===f.y);if(k>=0&&k+1<points.length){floors.push(floor([...points.slice(0,k+1),[left,f.y]],mat));floors.push(floor([[left,f.y],[left,bottom],[right,bottom],[right,f.y]],type));floors.push(floor([[right,f.y],...points.slice(k+1)],mat));hazards.push(hazard(type,left,f.y+74,right-left,bottom-f.y-74));platforms.push(platform(left+36,f.y-34,Math.max(65,(right-left)*.38),19,'metal'));platforms.push(platform(right-80,f.y-78,68,19,'metal'))}}
 if(!floors.length)floors=[floor(points,mat)];
 const kinds=[pool[(hole+Math.floor(r()*pool.length))%pool.length],pool[(hole+3+difficulty)%pool.length],pool[Math.floor(r()*pool.length)],['bumper','spring','sand','fragile','magnet','geyser'][Math.floor(r()*6)]];
 for(let i=0;i<4;i++){if(pitSlots.has(i))continue;let f=flats[i],xx=f.x+Math.round(f.w*.5),yy=f.y,type=kinds[i];if(type==='water'||type==='lava'||type==='ice')type=theme==='ice'?'spring':'sand';addCourseHazard({hazards,platforms},type,xx,yy,r,i)}
 // Generous elevated routes with moving platforms.
 for(let i=0;i<2;i++){let f=flats[(i*2+1)%5],px=f.x+20,py=f.y-125-Math.round(r()*70);platforms.push(platform(px,py,115+Math.round(r()*60),21,i===0&&theme==='factory'?'metal':mat,i===1&&hole%2===0?{axis:'y',amp:45,speed:.8+r()*.7}:null))}
 return {name:HOLE_NAMES[hole%18],par:5+Math.floor((difficulty+hole%5)/4),theme,tip:'',tee:[106,base],cup:[3070,end],floors,platforms,hazards,wind:Math.round((r()-.5)*(10+difficulty*2)),seed:String(seed)};
}
function addCourseHazard(l,type,x,y,r=Math.random,i=0){const hs=l.hazards,ps=l.platforms;switch(type){
 case 'pendulum':hs.push(hazard(type,x-18,y-82,36,36,{pivotX:x,pivotY:y-168,arm:105,amp:.8,speed:1.15+r()*.6}));break;
 case 'gear':hs.push(hazard(type,x-23,y-90,46,46,{axis:'y',amp:36,speed:.8+r()}));break;
 case 'laser':hs.push(hazard(type,x-55,y-98,110,8,{phase:r()*4,speed:1}));break;
 case 'plant':hs.push(hazard(type,x-24,y-40,48,40,{phase:r()*4}));break;
 case 'bumper':hs.push(hazard(type,x-20,y-76,40,40,{strength:440}));break;
 case 'magnet':hs.push(hazard(type,x-33,y-145,66,45,{strength:300}));break;
 case 'geyser':hs.push(hazard(type,x-25,y-14,50,14,{phase:r()*4}));break;
 case 'fragile':ps.push({...platform(x-65,y-95,130,19,'grass'),fragile:true});break;
 case 'portal':hs.push(hazard('portal',x-22,y-43,44,36,{pair:100+i}),hazard('portal',nclamp(x+240,340,2750),y-145,44,36,{pair:100+i}));ps.push(platform(nclamp(x+200,300,2710),y-108,125,18,'metal'));break;
 case 'rotate':hs.push(hazard(type,x,y-110,150,22,{speed:.7+r()*.6}));break;
 case 'crusher':hs.push(hazard(type,x-38,y-195,76,66,{amp:72,speed:1.2}));break;
 case 'gravity':hs.push(hazard(type,x-85,y-190,170,155));break;
 case 'conveyor':hs.push(hazard(type,x-60,y-14,120,14,{dir:r()<.5?-1:1}));break;
 case 'fan':hs.push(hazard(type,x-38,y-23,76,23));break;
 case 'cannon':hs.push(hazard(type,x-28,y-36,56,36,{angle:42}));break;
 case 'mud':case 'sand':hs.push(hazard(type,x-53,y-11,106,11));break;
 case 'spike':hs.push(hazard(type,x-26,y-20,52,20));break;
 case 'saw':hs.push(hazard(type,x-18,y-70,36,36,{axis:'y',amp:32,speed:1.3}));break;
 default:hs.push(hazard('spring',x-22,y-22,44,22));
}}
const COURSES=COURSE_SPECS.map((spec,i)=>({id:'tour'+(i+1),name:spec[0],theme:spec[1],style:spec[2],holes:Array.from({length:18},(_,j)=>i===0&&j<9?{...copyLevel(ORIGINAL_HOLES[j]),wind:0,seed:'classic-'+j}:makeHole('golfbound-v2:'+i+':'+j,spec,j,i))}));
function randomCourse(seed){let r=seeded(seed),spec=COURSE_SPECS[Math.floor(r()*COURSE_SPECS.length)];return{id:'random-'+seedHash(seed),name:'Random Tour '+String(seed).slice(0,20),theme:spec[1],seed:String(seed),holes:Array.from({length:18},(_,h)=>makeHole(seed+':'+h,spec,h,Math.floor(r()*8)))}}
