/* Sun & Moon Explorer — independent implementation of standard solar and
   low-precision lunar orbital equations, including principal lunar perturbations.
   Coordinates: latitude north, longitude east; angles degrees, time UTC milliseconds.
   References: NOAA solar position equations; P. Schlyter's planetary position
   tutorial; USNO definitions of rise/set and twilight. */
(function(g){
'use strict';
const R=Math.PI/180,DAY=86400000,mod=(a,b=360)=>((a%b)+b)%b,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),atan2=(y,x)=>Math.atan2(y,x)/R,asin=x=>Math.asin(clamp(x,-1,1))/R,acos=x=>Math.acos(clamp(x,-1,1))/R;
const jd=t=>t/DAY+2440587.5;
function sun(t){
 const T=(jd(t)-2451545)/36525,L=mod(280.46646+T*(36000.76983+.0003032*T)),M=mod(357.52911+T*(35999.05029-.0001537*T)),e=.016708634-T*(.000042037+.0000001267*T);
 const C=sin(M)*(1.914602-T*(.004817+.000014*T))+sin(2*M)*(.019993-.000101*T)+sin(3*M)*.000289;
 const om=125.04-1934.136*T,lon=mod(L+C-.00569-.00478*sin(om)),eps=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*cos(om);
 const r=(1.000001018*(1-e*e))/(1+e*cos(M+C));
 return {lon,lat:0,ra:mod(atan2(cos(eps)*sin(lon),cos(lon))),dec:asin(sin(eps)*sin(lon)),distance:r*149597870.7,eps};
}
function moon(t){
 const d=jd(t)-2451543.5,N=mod(125.1228-.0529538083*d),i=5.1454,w=mod(318.0634+.1643573223*d),a=60.2666,e=.0549,M=mod(115.3654+13.0649929509*d);
 let E=M+e/R*sin(M)*(1+e*cos(M));for(let k=0;k<5;k++)E-=(E-e/R*sin(E)-M)/(1-e*cos(E));
 const x=a*(cos(E)-e),y=a*Math.sqrt(1-e*e)*sin(E),v=atan2(y,x);let r=Math.hypot(x,y);
 const xe=r*(cos(N)*cos(v+w)-sin(N)*sin(v+w)*cos(i)),ye=r*(sin(N)*cos(v+w)+cos(N)*sin(v+w)*cos(i)),ze=r*sin(v+w)*sin(i);
 let lon=mod(atan2(ye,xe)),lat=atan2(ze,Math.hypot(xe,ye));
 const Ms=mod(356.047+.9856002585*d),Ls=mod(282.9404+.0000470935*d+Ms),Lm=mod(N+w+M),D=mod(Lm-Ls),F=mod(Lm-N);
 lon+=-1.274*sin(M-2*D)+.658*sin(2*D)-.186*sin(Ms)-.059*sin(2*M-2*D)-.057*sin(M-2*D+Ms)+.053*sin(M+2*D)+.046*sin(2*D-Ms)+.041*sin(M-Ms)-.035*sin(D)-.031*sin(M+Ms)-.015*sin(2*F-2*D)+.011*sin(M-4*D);
 lat+=-.173*sin(F-2*D)-.055*sin(M-F-2*D)-.046*sin(M+F-2*D)+.033*sin(F+2*D)+.017*sin(2*M+F);
 r+=-.58*cos(M-2*D)-.46*cos(2*D);lon=mod(lon);
 const S=sun(t),X=cos(lon)*cos(lat),Y=sin(lon)*cos(lat)*cos(S.eps)-sin(lat)*sin(S.eps),Z=sin(lon)*cos(lat)*sin(S.eps)+sin(lat)*cos(S.eps);
 const delta=mod(lon-S.lon),elong=acos(cos(lat)*cos(delta)),phaseAngle=atan2(S.distance*sin(elong),r*6378.137-S.distance*cos(elong)),illum=(1+cos(phaseAngle))/2;
 const phaseNames=['New Moon','Waxing crescent','First quarter','Waxing gibbous','Full Moon','Waning gibbous','Last quarter','Waning crescent'];
 return {lon,lat,ra:mod(atan2(Y,X)),dec:asin(Z),distance:r*6378.137,earthRadii:r,phase:delta/360,illumination:clamp(illum,0,1),name:phaseNames[Math.round(delta/45)%8],age:delta/360*29.53059,elongation:elong};
}
function horizontal(t,lat,lon,body){
 const T=(jd(t)-2451545)/36525,st=mod(280.46061837+360.98564736629*(jd(t)-2451545)+.000387933*T*T-T*T*T/38710000+lon);
 let H=mod(st-body.ra+180)-180;
 let alt=asin(sin(lat)*sin(body.dec)+cos(lat)*cos(body.dec)*cos(H)),az=mod(atan2(sin(H),cos(H)*sin(lat)-Math.tan(body.dec*R)*cos(lat))+180);
 if(body.earthRadii){
  // Local topocentric vector in equatorial frame, including oblate Earth observer.
  const u=atan2(.99664719*sin(lat),cos(lat)),rhoCos=cos(u),rhoSin=.99664719*sin(u);
  const x=body.earthRadii*cos(body.dec)*cos(body.ra)-rhoCos*cos(st),y=body.earthRadii*cos(body.dec)*sin(body.ra)-rhoCos*sin(st),z=body.earthRadii*sin(body.dec)-rhoSin;
  const ra=mod(atan2(y,x)),dec=atan2(z,Math.hypot(x,y));H=mod(st-ra+180)-180;
  alt=asin(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(H));az=mod(atan2(sin(H),cos(H)*sin(lat)-Math.tan(dec*R)*cos(lat))+180);
 }
 return {alt,az};
}
function position(t,lat,lon){const S=sun(t),M=moon(t);return {sun:{...S,...horizontal(t,lat,lon,S)},moon:{...M,...horizontal(t,lat,lon,M)}}}
function riseThreshold(body){return body.earthRadii?-(.5666+asin(1737.4/body.distance)):-.833}
const fmts=new Map();function format(t,tz,opts){const key=tz+JSON.stringify(opts);if(!fmts.has(key))fmts.set(key,new Intl.DateTimeFormat('en-CA',{timeZone:tz,...opts}));return fmts.get(key).format(new Date(t))}
function parts(t,tz){const key='parts|'+tz;if(!fmts.has(key))fmts.set(key,new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));const p=Object.fromEntries(fmts.get(key).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,year:+p.year,month:+p.month,day:+p.day,hour:+p.hour,minute:+p.minute,second:+p.second}}
function utcFromLocal(date,minutes,tz){
 const [y,m,d]=date.split('-').map(Number),target=Date.UTC(y,m-1,d,0,minutes),guess=target;
 let t=guess;for(let j=0;j<5;j++){const p=parts(t,tz),local=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second),delta=target-local;if(Math.abs(delta)<1000)break;t+=delta}
 return t;
}
function shiftDate(date,n){return new Date(Date.parse(date+'T00:00:00Z')+n*DAY).toISOString().slice(0,10)}
function localDay(date,tz){return [utcFromLocal(date,0,tz),utcFromLocal(shiftDate(date,1),0,tz)]}
function clock(t,tz){return t==null?'—':format(t,tz,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
function duration(seconds){let s=Math.max(0,Math.round(seconds));return Math.floor(s/3600)+' h '+String(Math.floor(s/60)%60).padStart(2,'0')+' min '+String(s%60).padStart(2,'0')+' sec'}
function crossings(start,end,fn,step=600000){
 const out=[];let a=start,fa=fn(a);for(let b=Math.min(a+step,end);a<end;b=Math.min(a+step,end)){const fb=fn(b);if((fa<0)!==(fb<0)){let lo=a,hi=b,flo=fa;for(let k=0;k<28&&hi-lo>100;k++){const m=(lo+hi)/2,fm=fn(m);if((flo<0)===(fm<0)){lo=m;flo=fm}else hi=m}out.push({t:(lo+hi)/2,up:fb>=0})}a=b;fa=fb;if(b===end)break}return out}
function intervals(start,end,fn,step=600000){
 const crosses=crossings(start,end,fn,step),out=[];let on=fn(start)>=0,from=on?start:null;
 for(const e of crosses){if(e.up){from=e.t;on=true}else{if(on)out.push([from,e.t]);on=false;from=null}}
 if(on)out.push([from,end]);return {crosses,out,seconds:out.reduce((a,[x,y])=>a+(y-x)/1000,0)}
}
function intersect(a,b){const out=[];let i=0,j=0;while(i<a.length&&j<b.length){const x=Math.max(a[i][0],b[j][0]),y=Math.min(a[i][1],b[j][1]);if(y>x)out.push([x,y]);if(a[i][1]<b[j][1])i++;else j++}return out}
function invert(a,start,end){let x=start,out=[];for(const [lo,hi] of a){if(lo>x)out.push([x,lo]);x=hi}if(x<end)out.push([x,end]);return out}
function day(date,lat,lon,tz){
 const [start,end]=localDay(date,tz),sAlt=t=>horizontal(t,lat,lon,sun(t)).alt,mAlt=t=>{const m=moon(t);return horizontal(t,lat,lon,m).alt-riseThreshold(m)};
 const light=intervals(start,end,t=>sAlt(t)+.833),moonUp=intervals(start,end,mAlt),civil=intervals(start,end,t=>sAlt(t)+6),naut=intervals(start,end,t=>sAlt(t)+12),astro=intervals(start,end,t=>sAlt(t)+18),above6=intervals(start,end,t=>sAlt(t)-6),aboveMinus4=intervals(start,end,t=>sAlt(t)+4);
 const golden=intersect(aboveMinus4.out,invert(above6.out,start,end)),blue=intersect(civil.out,invert(aboveMinus4.out,start,end)),dark=invert(astro.out,start,end),moonless=intersect(dark,invert(moonUp.out,start,end));
 let max=-90,peak=start;for(let t=start;t<=end;t+=300000){let h=sAlt(t);if(h>max){max=h;peak=t}}
 let l=Math.max(start,peak-300000),h=Math.min(end,peak+300000);for(let i=0;i<22;i++){let a=l+(h-l)/3,b=h-(h-l)/3;if(sAlt(a)<sAlt(b))l=a;else h=b}peak=(l+h)/2;max=sAlt(peak);
 return {start,end,light,moonUp,civil,naut,astro,golden,blue,dark,moonless,peak,max};
}
function phaseEvents(start,end){const events=[];let a=start,old=moon(a).phase*360;for(let b=Math.min(end,a+21600000);a<end;b=Math.min(end,b+21600000)){let now=moon(b).phase*360,delta=mod(now-old);for(let q=0;q<4;q++){const target=q*90,dist=mod(target-old);if(dist>0&&dist<=delta){let lo=a,hi=b;for(let k=0;k<25;k++){let mid=(lo+hi)/2;if(mod(moon(mid).phase*360-old)<dist)lo=mid;else hi=mid}events.push({t:(lo+hi)/2,name:['New Moon','First quarter','Full Moon','Last quarter'][q]})}}a=b;old=now;if(b===end)break}return events.sort((a,b)=>a.t-b.t)}
function shadow(height,alt,az){return alt>0&&height>=0?{length:height/Math.tan(alt*R),az:mod(az+180)}:null}
function bearing(az){return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(mod(az)/22.5)%16]}
g.Astro={R,DAY,mod,clamp,sun,moon,horizontal,position,riseThreshold,parts,format,clock,duration,utcFromLocal,shiftDate,localDay,crossings,intervals,intersect,invert,day,phaseEvents,shadow,bearing};
})(window);
