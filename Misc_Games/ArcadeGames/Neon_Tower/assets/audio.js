/* Neon Tower: original offline MP3 soundtrack and PCM WAV effects. */
'use strict';
window.NTaudio=(()=>{
 const folder='assets/audio/',tracks={menu:'neon_after_hours',ascent0:'midnight_concrete',ascent1:'concrete_pulse',ascent2:'glass_corridors',ascent3:'neon_pressure',ascent4:'vertical_static',descent:'lockdown',boss25:'the_enforcer',boss50:'the_sentinel',boss75:'the_hellhound',boss100:'the_executioner',boss125:'the_bulwark',boss150:'the_phantom',boss175:'the_overseer',boss200:'the_warden'};
 const names=['gun','enemyGun','revolver','shotgun','rifle','smg','boss','hit','stunned','door','glass','reload','empty','pickup','step','swing','throw','bark','alarm','death','floor'];
 const gain={step:.46,enemyGun:.67,gun:.85,revolver:.85,shotgun:.94,rifle:.88,smg:.77,boss:.88,hit:.80,stunned:.70,door:.68,glass:.86,reload:.66,empty:.58,pickup:.64,swing:.68,throw:.52,bark:.68,alarm:.64,death:.76,floor:.72};
 let prefs={music:true,sfx:true,volume:.65},scene='silent',gameTrack='ascent0',ready=false,music={},pools={};
 const pending=new Set();
 function media(file,loop=false){let a=new Audio(folder+file);a.preload=loop?'auto':'metadata';a.loop=loop;return a}
 function wanted(){return scene==='menu'?'menu':scene==='game'?gameTrack:null}
 function requestPlay(a,force=false){if(!a.paused||(!force&&pending.has(a)))return;try{let p=a.play();if(p&&p.then){pending.add(a);Promise.resolve(p).catch(()=>{}).finally(()=>pending.delete(a))}}catch{}}
 function setup(){if(!ready&&typeof Audio!=='undefined'){ready=true}apply(prefs)}
 function sync(force=false){if(!ready)return;let key=wanted();if(key&&prefs.music&&!music[key])music[key]=media(tracks[key]+'.mp3',true);for(let [k,a] of Object.entries(music)){a.volume=Math.max(0,Math.min(1,prefs.volume*.43));if(k!==key||!prefs.music){if(!a.paused||pending.has(a))a.pause();pending.delete(a)}}if(key&&prefs.music)requestPlay(music[key],force)}
 function apply(s){prefs={...prefs,...s};sync();if(ready)for(let [name,arr] of Object.entries(pools))for(let a of arr)a.volume=prefs.sfx?Math.max(0,Math.min(1,prefs.volume*(gain[name]??.75))):0}
 function play(name){if(!prefs.sfx||!names.includes(name)||typeof Audio==='undefined')return;if(!ready)setup();let arr=pools[name]??(pools[name]=[]),a=arr.find(x=>x.paused||x.ended);if(!a&&arr.length<(name==='step'?3:6)){a=media(name+'.wav');arr.push(a)}if(!a){a=arr.reduce((p,c)=>p.currentTime>c.currentTime?p:c,arr[0]);a.pause()}try{a.currentTime=0;a.volume=Math.max(0,Math.min(1,prefs.volume*(gain[name]??.75)));a.playbackRate=name==='step'?.92+Math.random()*.17:name==='glass'||name==='hit'?.95+Math.random()*.10:1;let p=a.play();if(p&&p.catch)p.catch(()=>{})}catch{}}
 function theme(v){let f=Number(String(v).split(':')[1])||1,n=v==='DESCENT'?'descent':v==='Penthouse'?'boss200':tracks['boss'+f]?'boss'+f:'ascent'+(Math.floor((f-1)/5)%5);if(n!==gameTrack){gameTrack=n;sync(scene==='game')}}
 // Request immediate playback. If the browser blocks audible autoplay, retry
 // during a real input gesture without requiring an extra button or popup.
 function unlock(){if(!ready)setup();sync(true)}
 if(typeof window.addEventListener==='function'){window.addEventListener('pointerdown',unlock,{capture:true,passive:true});window.addEventListener('keydown',unlock,{capture:true});window.addEventListener('click',unlock,{capture:true,passive:true})}
 return{setup,apply,play,theme,run(v){let next=v==='menu'?'menu':v===true||v==='game'?'game':'silent',changed=next!==scene;scene=next;if(!ready)setup();else sync(changed)}};
})();
