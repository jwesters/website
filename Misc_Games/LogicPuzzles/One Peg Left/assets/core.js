/* Pure puzzle engine: no dependencies. */
function createCore(){
const dirs={square:[[1,0],[-1,0],[0,1],[0,-1]],triangle:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]],hex:[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]};
const maskRows=(rows)=>rows.flatMap((r,y)=>[...r].flatMap((v,x)=>v==='1'?[[x,y]]:[]));
const rect=(w,h)=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>[x,y])).flat();
const tri=n=>Array.from({length:n},(_,y)=>Array.from({length:y+1},(_,x)=>[x,y])).flat();
const hex=n=>rect(2*n+1,2*n+1).filter(([x,y])=>Math.abs(x-n+y-n)<=n);
const diamond=n=>rect(2*n+1,2*n+1).filter(([x,y])=>Math.abs(x-n)+Math.abs(y-n)<=n);
const shape=(id,name,kind,cells)=>({id,name,kind,cells});
const shapes=[shape('english','English cross','square',maskRows(['0011100','0011100','1111111','1111111','1111111','0011100','0011100'])),shape('europe','European','square',maskRows(['0011100','0111110','1111111','1111111','1111111','0111110','0011100'])),shape('wiegleb','Wiegleb cross','square',maskRows(['000111000','000111000','000111000','111111111','111111111','111111111','000111000','000111000','000111000'])),shape('diamond','Diamond','square',diamond(3)),shape('diamond9','Grand diamond','square',diamond(4)),shape('tri5','Triangle 5','triangle',tri(5)),shape('tri6','Triangle 6','triangle',tri(6)),shape('tri7','Triangle 7','triangle',tri(7)),shape('hex2','Hexagon 19','hex',hex(2)),shape('hex3','Hexagon 37','hex',hex(3)),shape('hex4','Hexagon 61','hex',hex(4)),shape('sq4','Square 4 × 4','square',rect(4,4)),shape('sq5','Square 5 × 5','square',rect(5,5)),shape('sq6','Square 6 × 6','square',rect(6,6)),shape('rect','Long rectangle','square',rect(8,4)),shape('plus','Mini cross','square',maskRows(['01110','01110','11111','01110','01110'])),shape('hourglass','Hourglass','square',maskRows(['1111111','0111110','0011100','0011100','0011100','0111110','1111111'])),shape('stairs','Staircase','square',maskRows(['1110000','1111000','0111100','0011110','0001111','0000111'])),shape('ring','Courtyard','square',maskRows(['1111111','1111111','1100011','1100011','1100011','1111111','1111111'])),shape('t','T shape','square',maskRows(['1111111','1111111','0011100','0011100','0011100','0011100'])),shape('h','H shape','square',maskRows(['1100011','1100011','1111111','1111111','1111111','1100011','1100011'])),shape('oct','Octagon','square',maskRows(['00111100','01111110','11111111','11111111','11111111','11111111','01111110','00111100'])),shape('kite','Kite','square',maskRows(['0001000','0011100','0111110','1111111','0111110','0011100','0011100','0001000'])),shape('arch','Arch','square',maskRows(['0111110','1111111','1111111','1100011','1100011','1100011']))];
shapes.push(shape('heart','Heart','square',maskRows(["0110110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000"])),
shape('arrow','Arrow','square',maskRows(["0001000", "0011100", "0111110", "1111111", "0011100", "0011100", "0011100"])),
shape('doublearrow','Double arrow','square',maskRows(["0001000", "0011100", "0111110", "0011100", "0011100", "0111110", "0011100", "0001000"])),
shape('lightning','Lightning bolt','square',maskRows(["0001111", "0011110", "0111100", "1111110", "0011111", "0011100", "0111000", "1110000"])),
shape('chevron','Chevron','square',maskRows(["0001000", "0011100", "0111110", "1111111", "1110111", "1100011", "1000001"])),
shape('xshape','X shape','square',maskRows(["1110111", "1110111", "0111110", "0011100", "0111110", "1110111", "1110111"])),
shape('lshape','L shape','square',maskRows(["1110000", "1110000", "1110000", "1110000", "1110000", "1111111", "1111111"])),
shape('ushape','U shape','square',maskRows(["1100011", "1100011", "1100011", "1100011", "1111111", "1111111", "0111110"])),
shape('eshape','E shape','square',maskRows(["1111111", "1111111", "1100000", "1111100", "1111100", "1100000", "1111111", "1111111"])),
shape('zshape','Z shape','square',maskRows(["1111111", "1111111", "0001110", "0011100", "0111000", "1111111", "1111111"])),
shape('spiral','Spiral','square',maskRows(["111111111", "111111111", "000000011", "111110011", "111110011", "110000011", "111111111", "111111111"])),
shape('crescent','Crescent','square',maskRows(["00111110", "01111000", "11110000", "11110000", "11110000", "11110000", "01111000", "00111110"])),
shape('trapezoid','Trapezoid','square',maskRows(["00111100", "00111100", "01111110", "01111110", "11111111", "11111111"])),
shape('parallelogram','Parallelogram','square',maskRows(["00011111", "00011111", "00111110", "00111110", "01111100", "01111100", "11111000", "11111000"])),
shape('bowtie','Bow tie','square',maskRows(["110000011", "111000111", "111111111", "111111111", "111000111", "110000011"])),
shape('notch','Notched slab','square',maskRows(["1111111", "1111111", "1111111", "1100111", "1100111", "1100111", "1111111"])),
shape('dumbbell','Dumbbell','square',maskRows(["111000111", "111000111", "111111111", "111111111", "111000111", "111000111"])),
shape('crown','Crown','square',maskRows(["1001001", "1101011", "1111111", "1111111", "0111110", "0111110"])),
shape('rocket','Rocket','square',maskRows(["0001000", "0011100", "0011100", "0011100", "0111110", "1111111", "1110111", "1000001"])),
shape('tree','Pine tree','square',maskRows(["0001000", "0011100", "0111110", "0011100", "0111110", "1111111", "0011100", "0011100"])),
shape('mushroom','Mushroom','square',maskRows(["0011100", "0111110", "1111111", "1111111", "0011100", "0011100", "0111110"])),
shape('boat','Sailboat','square',maskRows(["0001000", "0001100", "0001110", "0001111", "0001000", "1111111", "0111110", "0011100"])),
shape('key','Key','square',maskRows(["011100000", "111110000", "111111111", "111111111", "011100101", "000000101"])),
shape('butterfly','Butterfly','square',maskRows(["11100111", "11111111", "01111110", "00111100", "01111110", "11111111", "11100111"])),
shape('fish','Fish','square',maskRows(["001110001", "011111011", "111111111", "111111111", "011111011", "001110001"])),
shape('house','House','square',maskRows(["0001000", "0011100", "0111110", "1111111", "0111110", "0110110", "0110110"])),
shape('castle','Castle','square',maskRows(["11011011", "11011011", "11111111", "11111111", "11111111", "11100111", "11100111"])),
shape('bridge','Bridge','square',maskRows(["111111111", "111111111", "111000111", "110000011", "110000011"])),
shape('windmill','Windmill','square',maskRows(["00111000", "00111000", "00111111", "11111111", "11111100", "00011100", "00011100"])),
shape('clover','Four-leaf clover','square',maskRows(["0110110", "1111111", "1111111", "0111110", "1111111", "1111111", "0110110"])),
shape('wrench','Wrench','square',maskRows(["1100011", "1100011", "1111111", "0111110", "0011100", "0011100", "0011100", "0011100"])),
shape('maze','Twin courtyards','square',maskRows(["111111111", "111111111", "110010011", "110010011", "111111111", "111111111"])),
shape('zigzag','Zigzag trail','square',maskRows(["11110000", "11110000", "00111100", "00111100", "00001111", "00001111", "00111100", "00111100"])),
shape('trident','Trident','square',maskRows(["11011011", "11011011", "11011011", "11111111", "01111110", "00011000", "00011000", "00011000"])),
shape('hexrhombus','Hex rhombus','hex',rect(5,5)),
shape('hexflower','Hex flower','hex',rect(7,7).filter(([x,y])=>[[2,2],[4,1],[5,2],[4,4],[2,5],[1,4],[3,3]].some(([a,b])=>Math.max(Math.abs(x-a),Math.abs(y-b),Math.abs(x-a+y-b))<=1))),
shape('trapezhex','Hex trapezoid','hex',rect(7,5).filter(([x,y])=>x>=0&&x<7-y)));
function rng(seed){let a=2166136261;for(const c of String(seed))a=Math.imul(a^c.charCodeAt(0),16777619);return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function board(s){const map=new Map(s.cells.map((c,i)=>[c.join(','),i]));const moves=[];const addMoves=directions=>s.cells.forEach(([x,y],a)=>directions.forEach(([dx,dy])=>{const b=map.get([x+dx,y+dy].join(',')),c=map.get([x+2*dx,y+2*dy].join(','));if(b!==undefined&&c!==undefined)moves.push([a,b,c]);}));addMoves(dirs[s.kind]);/* Append diagonal moves so old paths and saves retain their original indices. */if(s.kind==='square'&&s.rules!=='orthogonal')addMoves([[1,1],[-1,-1],[1,-1],[-1,1]]);const bits=s.cells.map((_,i)=>1n<<BigInt(i));const bm=moves.map(([a,b,c])=>[bits[a]|bits[b],bits[c],bits[a]|bits[b]|bits[c]]);return {...s,moves,bits,bm,all:(1n<<BigInt(s.cells.length))-1n};}
function legal(b,state){const out=[];for(let i=0;i<b.moves.length;i++){let [ab,c]=b.bm[i];if((state&ab)===ab&&!(state&c))out.push(i);}return out;}
function reverse(b,state){const out=[];for(let i=0;i<b.moves.length;i++){let [ab,c]=b.bm[i];if(!(state&ab)&&(state&c))out.push(i);}return out;}
function count(s){let n=0;while(s){s&=s-1n;n++;}return n;}
function verify(b,state,path,goal=null){for(const i of path){if(!Number.isInteger(i)||!b.bm[i])return false;let [ab,c,m]=b.bm[i];if((state&ab)!==ab||(state&c))return false;state^=m;}return count(state)===1&&(goal===null||state===b.bits[goal]);}
function generate(b,target,seed,goal=null,tries=240){const rand=rng(seed);if(target<1||target>=b.cells.length||!Number.isInteger(target))return null;let best=1;for(let t=0;t<tries;t++){const g=goal===null?Math.floor(rand()*b.cells.length):goal;let state=b.bits[g],path=[];while(path.length+1<target){const options=reverse(b,state);if(!options.length)break;let i=options[Math.floor(rand()*options.length)];if(rand()<.48&&options.length>1){let bestScore=-1;for(let k=0;k<Math.min(options.length,4);k++){let j=options[Math.floor(rand()*options.length)],next=state^b.bm[j][2],score=reverse(b,next).length+rand()*3;if(score>bestScore){bestScore=score;i=j;}}}state^=b.bm[i][2];path.push(i);}best=Math.max(best,path.length+1);if(path.length+1===target){path.reverse();if(verify(b,state,path,g))return {state:state.toString(16),path,goal:g,seed:String(seed),pegs:target};}}return null;}
function solve(b,start,goal=null,limit=400000,ms=3000){let nodes=0,stop=false;const seen=new Set(),path=[],until=Date.now()+ms;function dfs(s,n){if(n===1)return goal===null||s===b.bits[goal];if(seen.has(s))return false;if(++nodes>limit||(nodes%1024===0&&Date.now()>until)){stop=true;return false;}for(let i=0;i<b.bm.length;i++){const [ab,c,m]=b.bm[i];if((s&ab)===ab&&!(s&c)){path.push(i);if(dfs(s^m,n-1))return true;path.pop();if(stop)return false;}}seen.add(s);return false;}const ok=dfs(start,count(start));return {path:ok?path.slice():null,status:ok?'solved':stop?'limit':'impossible',nodes};}
function encode(p){return 'OPL1.'+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(p)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function decode(s){return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/^OPL1\./,'').replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));}
return {shapes,board,legal,reverse,count,verify,generate,solve,encode,decode,rng};}
const Core=createCore();
if(typeof module!=='undefined')module.exports=Core;
