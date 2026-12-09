/* Lossless UTF-8 JSON transport, DEFLATE + base64 for Firebase string values. */
(function(scope){
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const bytes=s=>encoder.encode(s).length;
 function base64(data){let s='';for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(s)}
 // Compare the actual JSON string representation, including escaping overhead.
 const wireBytes=s=>bytes(JSON.stringify(s));
 async function encode(raw){if(typeof CompressionStream==='undefined'||raw.length<100)return raw;try{let data=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());let packed='D1:'+base64(data);return wireBytes(packed)<wireBytes(raw)?packed:raw}catch{return raw}}
 async function decode(raw){if(typeof raw!=='string')throw Error('Invalid packet');let format=raw.startsWith('D1:')?'deflate':raw.startsWith('G1:')?'gzip':null;if(!format)return raw;if(typeof DecompressionStream==='undefined')throw Error('This browser needs decompression support');let data=Uint8Array.from(atob(raw.slice(3)),c=>c.charCodeAt(0));return decoder.decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream(format))).arrayBuffer())}
 // A patch is relative to a durable keyframe, never to the preceding packet.
 // 0 = replacement; 1 = object edits; 2 = array edits; 3 = reuse a contiguous array run.
 // Sliding projectile trails often retain a run of identical coordinate pairs.
 function isPoints(a){return Array.isArray(a)&&a.length>=3&&a.length<=64&&a.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));}
 function pointRun(a,b){if(!isPoints(a)||!isPoints(b))return null;let best=0,ai=0,bi=0;const eq=(x,y)=>x[0]===y[0]&&x[1]===y[1];for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){if(!eq(a[i],b[j]))continue;let n=1;while(i+n<a.length&&j+n<b.length&&eq(a[i+n],b[j+n]))n++;if(n>best){best=n;ai=i;bi=j;}}return best>=3?[3,ai,best,b.slice(0,bi),b.slice(bi+best)]:null;}

 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),copy=o=>JSON.parse(JSON.stringify(o));
 function diff(a,b){
   if(a===b)return null;
   if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return [0,b];
   const arr=Array.isArray(b),changes=Object.create(null),deleted=[];
   for(const k of Object.keys(b)){const d=own(a,k)?diff(a[k],b[k]):[0,b[k]];if(d!==null)changes[k]=d;}
   if(!arr)for(const k of Object.keys(a))if(!own(b,k))deleted.push(k);
   if(!Object.keys(changes).length&&!deleted.length&&(!arr||a.length===b.length))return null;
   let patch=arr?[2,b.length,changes]:[1,changes,deleted];if(arr){let run=pointRun(a,b);if(run&&JSON.stringify(run).length<JSON.stringify(patch).length)patch=run;}
   // Avoid verbose edit trees when replacing a small, mostly changed object is cheaper.
   return JSON.stringify(patch).length>=JSON.stringify(b).length+4?[0,b]:patch;
 }
 function apply(a,p){if(p===null)return a;if(!Array.isArray(p))throw Error('Invalid delta');if(p[0]===0)return copy(p[1]);if(p[0]===1){if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Invalid object delta');for(const k of p[2])delete a[k];for(const [k,v] of Object.entries(p[1])){if(k==='__proto__')throw Error('Invalid key');Object.defineProperty(a,k,{value:apply(a[k],v),enumerable:true,configurable:true,writable:true})}return a;}if(p[0]===3){if(!Array.isArray(a)||!Number.isInteger(p[1])||!Number.isInteger(p[2])||p[1]<0||p[2]<0||p[1]+p[2]>a.length||!Array.isArray(p[3])||!Array.isArray(p[4]))throw Error('Invalid array run');return [...copy(p[3]),...a.slice(p[1],p[1]+p[2]),...copy(p[4])];}if(p[0]===2){if(!Array.isArray(a)||!Number.isInteger(p[1])||p[1]<0||p[1]>100000)throw Error('Invalid array delta');a.length=p[1];for(const [k,v] of Object.entries(p[2])){if(!/^\d+$/.test(k)||+k>=a.length)throw Error('Invalid array index');a[k]=apply(a[k],v)}return a;}throw Error('Unknown delta operation')}
 function revision(kind,f){return kind==='state'?f.seq:f.rev}
 function resolve(kind,base,latest){if(!latest)return null;if(latest.d===undefined||latest.b===undefined)return copy(latest);if(!base||revision(kind,base)!==latest.b)return null;const out=apply(copy(base),latest.d);if(revision(kind,out)!==latest.n)throw Error('Delta revision mismatch');return out;}
 async function deltaEncode(jobs){let out={};for(const [kind,job] of Object.entries(jobs)){const f=JSON.parse(job.raw),n=revision(kind,f),marker=JSON.stringify({b:n,n,d:null});if(job.keyframe){out[kind+'Base']=await encode(job.raw);out[kind]=marker;continue;}const base=JSON.parse(job.base),d=diff(base,f),patch=JSON.stringify({b:revision(kind,base),n,d});const packed=await encode(patch);const full=await encode(job.raw);const deltaSize=wireBytes(packed),fullSize=wireBytes(full);
 // If a delta becomes expensive, rebase opportunistically so subsequent packets stay small.
 // A complete keyframe and its marker are written atomically by the caller.
 if(job.canRebase&&deltaSize>=fullSize*.85){out[kind+'Base']=full;out[kind]=marker;}else out[kind]=deltaSize<fullSize?packed:full;}return out;}
 async function run(type,values){if(type==='delta')return deltaEncode(values);let entries=await Promise.all(Object.entries(values).map(async ([k,v])=>[k,await (type==='encode'?encode(v):decode(v))]));return Object.fromEntries(entries)}
 scope.TankCodec={run,bytes,diff,resolve,revision};if(typeof document==='undefined')scope.onmessage=async e=>{let {id,type,values}=e.data;try{scope.postMessage({id,values:await run(type,values)})}catch(err){scope.postMessage({id,error:String(err.message||err)})}};
})(globalThis);
