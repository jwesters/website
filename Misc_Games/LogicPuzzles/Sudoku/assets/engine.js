(function(root){
'use strict';
const ALL=511, cells=Array.from({length:81},(_,i)=>i), row=i=>Math.floor(i/9), col=i=>i%9, box=i=>Math.floor(row(i)/3)*3+Math.floor(col(i)/3);
const units=[...Array.from({length:9},(_,r)=>cells.filter(i=>row(i)===r)),...Array.from({length:9},(_,c)=>cells.filter(i=>col(i)===c)),...Array.from({length:9},(_,b)=>cells.filter(i=>box(i)===b))];
const peers=cells.map(i=>cells.filter(j=>i!==j&&(row(i)===row(j)||col(i)===col(j)||box(i)===box(j))));
const bits=Array.from({length:512},(_,n)=>{let c=0;while(n){n&=n-1;c++}return c});
const digit=b=>32-Math.clz32(b);
function rng(s){let a=2166136261;for(const c of s){a^=c.charCodeAt(0);a=Math.imul(a,16777619)}return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function conflicts(a,i,d=a[i]){return !!d&&peers[i].some(j=>a[j]===d)}
function candidates(a,i){let m=ALL;for(const j of peers[i])if(a[j])m&=~(1<<(a[j]-1));return m}
function solve(input,limit=2,random=null){let a=input.slice(),rm=Array(9).fill(0),cm=rm.slice(),bm=rm.slice(),count=0,solution=null;for(const i of cells){if(!a[i])continue;let m=1<<(a[i]-1),r=row(i),c=col(i),b=box(i);if((rm[r]|cm[c]|bm[b])&m)return {count:0,solution:null};rm[r]|=m;cm[c]|=m;bm[b]|=m}
function recur(){let pos=-1,best=10,mask=0;for(const i of cells){if(a[i])continue;let m=ALL&~(rm[row(i)]|cm[col(i)]|bm[box(i)]),n=bits[m];if(!n)return;if(n<best){best=n;pos=i;mask=m;if(n===1)break}}if(pos<0){count++;if(!solution)solution=a.slice();return}let choices=[];while(mask){let m=mask&-mask;choices.push(m);mask^=m}if(random)shuffle(choices,random);let r=row(pos),c=col(pos),b=box(pos);for(const m of choices){a[pos]=digit(m);rm[r]|=m;cm[c]|=m;bm[b]|=m;recur();rm[r]^=m;cm[c]^=m;bm[b]^=m;a[pos]=0;if(count>=limit)return}}
recur();return {count,solution}}
function rating(p){let a=p.slice(),hidden=0;while(a.includes(0)){let m=cells.map(i=>a[i]?0:candidates(a,i)),i=m.findIndex(n=>bits[n]===1);if(i>=0){a[i]=digit(m[i]);continue}let found=false;outer:for(const u of units)for(let d=1;d<=9;d++){let bit=1<<(d-1),spots=u.filter(i=>!a[i]&&(m[i]&bit));if(spots.length===1){a[spots[0]]=d;hidden++;found=true;break outer}}if(!found)return 2}return hidden?1:0}
function generate(seed,level){let rand=rng('sudoku-v1:'+level+':'+seed),target={easy:40,medium:33,hard:27}[level],desired={easy:0,medium:1,hard:2}[level];if(!target)throw Error('Invalid difficulty');let best=null;for(let t=0;t<180;t++){let solution=solve(Array(81).fill(0),1,rand).solution,a=solution.slice(),n=81;for(const i of shuffle(cells.slice(),rand)){let v=a[i];a[i]=0;if(solve(a,2).count!==1)a[i]=v;else n--;if(n<=target)break}let grade=rating(a);if(grade===desired)return {givens:a,solution,grade,clues:n};let score=Math.abs(grade-desired)*100+Math.abs(n-target);if(!best||score<best.score)best={givens:a,solution,grade,clues:n,score}}return best}
const api={generate,solve,rating,candidates,conflicts,peers,cells,row,col,box};if(typeof module!=='undefined')module.exports=api;else root.SudokuEngine=api;
})(typeof self!=='undefined'?self:globalThis);
