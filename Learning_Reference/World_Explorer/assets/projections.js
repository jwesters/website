'use strict';
const GEO=(()=>{
const PI=Math.PI,R=PI/180,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=v=>((v+180)%360+360)%360-180,rad=v=>v*R;
const names={mercator:['Mercator','Conformal · preserves local angles','Land near the poles looks much larger. Latitude is clipped at ±85.05°.'],equal:['Equal Earth','Equal-area · preserves relative areas','A modern compromise for shapes while maintaining correct relative areas.'],robinson:['Robinson','Compromise','Balances shape, area and distance distortion; none are perfectly preserved.'],peters:['Gall–Peters','Equal-area · preserves relative areas','Countries appear tall or wide because angles and shapes stretch.'],equirect:['Equirectangular','Equidistant along meridians','Longitude and latitude are equally spaced. High-latitude areas become wider.'],mollweide:['Mollweide','Equal-area · preserves relative areas','An oval world map with compressed shape near the outer edges.'],sinusoidal:['Sinusoidal','Equal-area · preserves relative areas','Meridians bend toward the poles; the central meridian and parallels keep their length.'],winkel:['Winkel Tripel','Compromise','Balances area, shape and distance distortion using a combination of projections.'],ortho:['Orthographic','Globe-like perspective','Shows one hemisphere at a time, appearing smaller near the horizon. Drag to rotate.']};
const RX=[1,.9986,.9954,.99,.9822,.973,.96,.9427,.9216,.8962,.8679,.835,.7986,.7597,.7186,.6732,.6213,.5722,.5322],RY=[0,.062,.124,.186,.248,.31,.372,.434,.4958,.5571,.6176,.6769,.7346,.7903,.8435,.8936,.9394,.9761,1];
function forward(type,lon,lat,view={lon:0,lat:0}){const l=rad(lon),p=rad(clamp(lat,-90,90)),s=Math.sin(p),c=Math.cos(p);let x,y;
 switch(type){
 case 'mercator':x=l;y=Math.log(Math.tan(PI/4+rad(clamp(lat,-85.05112878,85.05112878))/2));break;
 case 'equal':{const t=Math.asin(Math.sqrt(3)/2*s),t2=t*t,t6=t2*t2*t2,t8=t6*t2,a1=1.340264,a2=-.081106,a3=.000893,a4=.003796;x=2*Math.sqrt(3)*l*Math.cos(t)/(3*(a1+3*a2*t2+7*a3*t6+9*a4*t8));y=t*(a1+a2*t2+a3*t6+a4*t8);break}
 case 'robinson':{const q=Math.abs(lat)/5,i=Math.min(17,Math.floor(q)),f=clamp(q-i,0,1),xx=RX[i]+(RX[i+1]-RX[i])*f,yy=RY[i]+(RY[i+1]-RY[i])*f;x=.8487*l*xx;y=1.3523*yy*Math.sign(lat);break}
 case 'peters':x=l*Math.SQRT1_2;y=s/Math.SQRT1_2;break;
 case 'equirect':x=l;y=p;break;
 case 'mollweide':{let t=p;if(Math.abs(lat)>=89.9999)t=Math.sign(p)*PI/2;else for(let i=0;i<15;i++){let den=2+2*Math.cos(2*t);if(Math.abs(den)<1e-10)break;let dt=(2*t+Math.sin(2*t)-PI*s)/den;t-=dt;if(Math.abs(dt)<1e-10)break}x=2*Math.SQRT2/PI*l*Math.cos(t);y=Math.SQRT2*Math.sin(t);break}
 case 'sinusoidal':x=l*c;y=p;break;
 case 'winkel':{let a=Math.acos(clamp(c*Math.cos(l/2),-1,1)),q=a<1e-10?1:Math.sin(a)/a;x=(2*c*Math.sin(l/2)/q+l*2/PI)/2;y=(s/q+p)/2;break}
 case 'ortho':{let dl=rad(wrap(lon-view.lon)),p0=rad(view.lat),dot=Math.sin(p0)*s+Math.cos(p0)*c*Math.cos(dl);if(dot< -1e-9)return null;x=c*Math.sin(dl);y=Math.cos(p0)*s-Math.sin(p0)*c*Math.cos(dl);break}
 default:return null
 }return [x,y]}
function inverseOrtho(x,y,view){const z2=1-x*x-y*y;if(z2<0)return null;const z=Math.sqrt(z2),p0=rad(view.lat);return {lat:Math.asin(clamp(y*Math.cos(p0)+z*Math.sin(p0),-1,1))/R,lon:wrap(view.lon+Math.atan2(x,z*Math.cos(p0)-y*Math.sin(p0))/R)}}
function inverseMerc(x,y){return {lon:clamp(x/R,-180,180),lat:clamp((2*Math.atan(Math.exp(y))-PI/2)/R,-85.05112878,85.05112878)}}
const extCache={};function extent(type){if(extCache[type])return extCache[type];if(type==='ortho')return extCache[type]=[1,1];let x=0,y=0;for(let lat=-90;lat<=90;lat+=1)for(const lon of [-180,0,180]){let p=forward(type,lon,lat);x=Math.max(x,Math.abs(p[0]));y=Math.max(y,Math.abs(p[1]))}return extCache[type]=[x,y]}
function projectedAreaFactor(type,lat,lon=0,view){if(type==='ortho')return Math.max(0,Math.sin(rad(lat))*Math.sin(rad(view?.lat||0))+Math.cos(rad(lat))*Math.cos(rad(view?.lat||0))*Math.cos(rad(wrap(lon-(view?.lon||0)))));if(type==='mercator')return 1/(Math.cos(rad(clamp(lat,-85,85)))**2);let h=.0001,dx=forward(type,lon+h,lat),dx2=forward(type,lon-h,lat),dy=forward(type,lon,lat+h),dy2=forward(type,lon,lat-h),k=2*h*R;if(!dx||!dy||!dx2||!dy2)return null;return Math.abs((dx[0]-dx2[0])*(dy[1]-dy2[1])-(dx[1]-dx2[1])*(dy[0]-dy2[0]))/(k*k*Math.cos(rad(lat)))}
const unit=(lon,lat)=>{let l=rad(lon),p=rad(lat),c=Math.cos(p);return [c*Math.cos(l),c*Math.sin(l),Math.sin(p)]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function frame(lon,lat){const l=rad(lon),p=rad(lat);return {center:unit(lon,lat),east:[-Math.sin(l),Math.cos(l),0],north:[-Math.sin(p)*Math.cos(l),-Math.sin(p)*Math.sin(l),Math.cos(p)]}}
function fromVector(v){return [wrap(Math.atan2(v[1],v[0])/R),Math.asin(clamp(v[2]/Math.hypot(...v),-1,1))/R]}
function relocate(lon,lat,origin,target){const v=unit(lon,lat),a=dot(v,origin.center),b=dot(v,origin.east),c=dot(v,origin.north);return fromVector(target.center.map((p,i)=>p*a+target.east[i]*b+target.north[i]*c))}
function laea(lon,lat,f){let v=unit(lon,lat),k=Math.sqrt(2/Math.max(1e-7,1+dot(v,f.center)));return [k*dot(v,f.east),k*dot(v,f.north)]}
function dest(lon,lat,distanceDeg,bearingDeg){let p=lat*R,l=lon*R,d=distanceDeg*R,b=bearingDeg*R,t=Math.asin(clamp(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b),-1,1));return [wrap((l+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(t)))/R),t/R]}
function polygonArea(r){let v=0;for(let i=0,j=r.length-1;i<r.length;j=i++){v+=r[j][0]*r[i][1]-r[i][0]*r[j][1]}return Math.abs(v)/2}
function inRing(r,x,y){let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){let [a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside}return inside}
return {names,forward,extent,inverseMerc,inverseOrtho,projectedAreaFactor,frame,unit,dot,relocate,laea,dest,polygonArea,inRing,wrap,clamp,PI,R}
})();
