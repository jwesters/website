/* Dual independent pointer-captured joysticks. No mouse-event emulation. */
'use strict';
window.NTTouch=(()=>{
 const DEAD=.16,AIM=.22,FIRE=.50;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function vector(dx,dy,r){let distance=Math.hypot(dx,dy),length=Math.min(1,distance/Math.max(1,r)),nx=distance?dx/distance:0,ny=distance?dy/distance:0;return {x:nx*length,y:ny*length,magnitude:length}}
 function analog(v){if(v.magnitude<=DEAD)return {x:0,y:0};let m=(v.magnitude-DEAD)/(1-DEAD);return {x:v.x/v.magnitude*m,y:v.y/v.magnitude*m}}
 function create(actions={}){
   const $=id=>document.getElementById(id),root=$('touchControls'),body=document.body,empty=()=>({id:null,x:0,y:0,magnitude:0});
   let active=false,playing=false,sprint=false,sticks={move:empty(),aim:empty()},mapOpen=false;
   const els={move:$('moveStick'),aim:$('aimStick')};
   function draw(k){let el=els[k],v=sticks[k],handle=el?.querySelector('.stickHandle');if(!handle)return;let radius=el.getBoundingClientRect().width*.31;handle.style.transform='translate('+v.x*radius+'px,'+v.y*radius+'px)';el.classList.toggle('engaged',v.id!==null);el.classList.toggle('firing',k==='aim'&&v.magnitude>=FIRE)}
   function clear(k){let old=sticks[k].id;sticks[k]=empty();if(old!==null)try{els[k]?.releasePointerCapture(old)}catch{}draw(k)}
   function reset(){clear('move');clear('aim');sprint=false;updateSprint()}
   function updateSprint(){$('touchSprint')?.setAttribute('aria-pressed',String(sprint))}
   function update(k,e){let r=els[k].getBoundingClientRect(),v=vector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.36);Object.assign(sticks[k],v);draw(k)}
   for(let k of ['move','aim']){
     let el=els[k];if(!el)continue;
     el.addEventListener('pointerdown',e=>{if(!active||!playing||sticks[k].id!==null||e.pointerType==='mouse'||e.button!==0)return;e.preventDefault();sticks[k].id=e.pointerId;try{el.setPointerCapture(e.pointerId)}catch{}update(k,e)});
     el.addEventListener('pointermove',e=>{if(sticks[k].id!==e.pointerId)return;e.preventDefault();update(k,e)});
     for(let name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,e=>{if(sticks[k].id===e.pointerId){e.preventDefault();clear(k)}});
   }
   function action(id,fn){let el=$(id);if(!el)return;
     el.addEventListener('pointerdown',e=>{if(!active||!playing||el.disabled||e.pointerType==='mouse'||e.button!==0)return;e.preventDefault();fn()});
     el.addEventListener('click',e=>{if(e.detail===0&&active&&playing&&!el.disabled)fn()});
   }
   action('touchSprint',()=>{sprint=!sprint;updateSprint()});action('touchReload',()=>actions.reload?.());action('touchThrow',()=>actions.throw?.());action('touchInteract',()=>actions.interact?.());
   function setMap(on){mapOpen=!!on;body?.classList.toggle('map-open',mapOpen&&active&&playing);$('mapBtn')?.setAttribute('aria-pressed',String(mapOpen&&active&&playing))}
   $('mapBtn')?.addEventListener('click',()=>{if(active&&playing)setMap(!mapOpen)});
   function apply(pref){if(!root||!body)return;body.style.setProperty('--stick-size',clamp(Number(pref.stickSize)||100,72,132)+'px');body.style.setProperty('--touch-edge',clamp(Number(pref.stickEdge)||14,6,48)+'px');body.style.setProperty('--touch-lift',clamp(Number(pref.stickLift)||12,6,42)+'px');body.style.setProperty('--stick-opacity',String(clamp(Number(pref.stickOpacity)||.72,.30,1)))}
   function setMode(on,isPlaying,pref){
     active=!!on;playing=!!isPlaying;body?.classList.toggle('touch-mode',active);body?.classList.toggle('touch-playing',active&&playing);
     if(root)root.hidden=!(active&&playing);if(!playing||!active){reset();setMap(false)}apply(pref);
   }
   function setActions({reload,throwable,interact}){let r=$('touchReload'),t=$('touchThrow'),i=$('touchInteract');if(r)r.disabled=!reload;if(t)t.disabled=!throwable;if(i){i.disabled=!interact;i.classList.toggle('available',!!interact)}}
   function sample(){let m=analog(sticks.move),a=sticks.aim;return {x:m.x,y:m.y,sprint,aiming:a.magnitude>=AIM,fire:a.magnitude>=FIRE,angle:Math.atan2(a.y,a.x)}}
   for(let event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{for(let k of ['move','aim'])if(sticks[k].id===e.pointerId)clear(k)});window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
   return {reset,setMode,apply,setActions,sample,setMap};
 }
 return {create,vector,analog,AIM,FIRE};
})();
