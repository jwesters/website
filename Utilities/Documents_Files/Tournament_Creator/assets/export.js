"use strict";
const Exports=(()=>{
const enc=new TextEncoder(), bytes=s=>enc.encode(s), concat=arr=>{let out=new Uint8Array(arr.reduce((n,a)=>n+a.length,0)),i=0;for(let a of arr){out.set(a,i);i+=a.length}return out};
const xml=s=>String(s??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
function filename(t){return t.config.title.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g,"_").slice(0,100)||"Tournament"}
function download(blob,name){let u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const paperSizes={letter:[612,792],a4:[595.28,841.89],legal:[612,1008],tabloid:[792,1224]};
const densityProfiles={
 standard:{margin:32,head:42,foot:16,title:16,info:8.5,logo:24,panelTitle:11,panelInfo:8,sectionH:26,roundFont:10,roundH:17,gap:19,after:8,unit:8.5,cardMin:145,team:8.5,match:7,tableFont:8.5,tableHead:21,tableMin:28,safety:6},
 compact:{margin:22,head:30,foot:12,title:13,info:7.5,logo:17,panelTitle:10,panelInfo:7,sectionH:21,roundFont:9,roundH:13,gap:13,after:5,unit:6.5,cardMin:116,team:7.5,match:5.5,tableFont:7.5,tableHead:17,tableMin:21,safety:6},
 extra:{margin:18,head:24,foot:9,title:11.5,info:7,logo:14,panelTitle:9,panelInfo:6.5,sectionH:18,roundFont:8,roundH:11,gap:10,after:4,unit:6,cardMin:100,team:6.5,match:5,tableFont:6.5,tableHead:15,tableMin:17,safety:4}
};
function dimensions(o){let [w,h]=paperSizes[o.paper]||paperSizes.letter;return o.orientation==="landscape"?[h,w]:[w,h]}
const src=r=>r.kind==="w"?"W "+r.id:r.kind==="l"?"L "+r.id:r.kind==="q"?"Pool "+String.fromCharCode(64+Number(r.group.slice(1)))+" #"+r.rank:"";
function estimateLines(s,width,font){
 const limit=Math.max(3,Math.floor((width-9)/(font*.56)));let count=0;
 for(let line of String(s??"").split("\n")){let n=0;for(let word of line.split(/\s+/)){if(!word)continue;if(n&&n+1+word.length>limit){count++;n=0}while(word.length>limit){count++;word=word.slice(limit)}n+=word.length+(n?1:0)}if(n||!line)count++}return Math.max(1,count);
}
function model(t,o,layout="pdf"){
 const density=Object.hasOwn(densityProfiles,o.density)?o.density:"compact",f=densityProfiles[density],blankResults=o.blank||o.writeIn,writeMode=o.writeIn||t.players.some(p=>p.writeIn),copy=blankResults?{...t,scores:{}}:t,g=Engine.evaluate(copy),[w,h]=dimensions(o),margin=f.margin,usable=w-2*margin,title=t.config.title;
 const headH=f.head+(estimateLines(title,usable-f.logo-10,f.title)>1?f.title*1.35:0),bodyH=h-2*margin-headH-f.foot,pages=[],matchMap=new Map(g.matches.map(m=>[m.id,m]));
 let current=null;
 function fresh(){current={panels:[],used:0};pages.push(current);return current}
 function add(panel){if(!current||current.panels.length&&(density==="standard"||current.used+panel.height>bodyH+.01))fresh();current.panels.push(panel);current.used+=panel.height;}
 const writingLine=label=>({writeLine:true,label}),slot=p=>"Slot "+String(p.id).replace(/^p/,""),participant=p=>o.writeIn||p.writeIn?writingLine(slot(p)):p.name;
 function nameFor(ref,p){if(p.state==="bye")return p.label;if(p.state==="known"&&(o.writeIn||p.writeIn))return writingLine(slot(p));if(p.state==="pending"&&(writeMode||blankResults||layout==="docx"))return writingLine(src(ref)||p.label);return p.label}
 const phase=m=>m.group?g.groups.find(x=>x.id===m.group)?.label:g.sections.find(x=>x.id===m.section)?.label;
 const tableOver=f.sectionH+f.tableHead+f.after+f.safety;
 function rowPage(section,headers,widths,rows,subtitle=""){
  if(!rows.length)rows=[headers.map((_,i)=>i===0?"No matches":"")];
  let heights=rows.map(r=>Math.max(f.tableMin,...r.map((v,i)=>v?.writeLine?f.team*1.55+4:estimateLines(v,widths[i]*usable,f.tableFont)*(f.tableFont*1.25)+5)));
  let offset=0;
  while(offset<rows.length){
   let left=density==="standard"||!current?bodyH:bodyH-current.used;
   if(left<tableOver+heights[offset]&&current?.panels.length){fresh();left=bodyH}
   let count=0,height=tableOver;
   while(offset+count<rows.length&&height+heights[offset+count]<=left+.01){height+=heights[offset+count];count++}
   if(!count){count=1;height+=heights[offset]}
   let end=offset+count,sub=subtitle+(rows.length>count?`${subtitle?" · ":""}${offset+1}–${end} of ${rows.length}`:"");
   add({kind:"table",section,subtitle:sub,headers,widths,rows:rows.slice(offset,end),rowHeights:heights.slice(offset,end),height});
   offset=end;
  }
 }
 const longestName=o.writeIn?0:Math.max(0,...t.players.map(p=>p.name.length)),scheduleLengths=Object.values(t.schedule).map(s=>[s.date,s.time,s.court].filter(Boolean).join(" · ").length),longSchedule=scheduleLengths.some(n=>n>35),needsRoom=longestName>=22||scheduleLengths.some(n=>n>=18);
 if(o.bracket)for(let sec of g.sections){
  // Narrower cards and shorter rows allow more rounds and branches on each sheet.
  let cardMin=longestName>44?Math.max(f.cardMin,145):f.cardMin,maxCols=Math.max(1,Math.min(10,Math.floor((usable+f.gap)/(cardMin+f.gap))));
  let unit=longestName>44?Math.max(f.unit,8.5):density==="extra"&&needsRoom?7.25:f.unit,over=f.sectionH+f.roundH+f.after+f.safety;
  let slotCost=unit*6+(longSchedule?2.5:0);let maxSlots=Math.max(1,Math.floor((bodyH-over)/slotCost));
  if(longestName>44||longSchedule)maxSlots=Math.max(1,Math.floor(maxSlots*.75));
  // Even bands preserve pairings; any cross-sheet path carries its match and page reference.
  if(maxSlots>=4)maxSlots-=maxSlots%2;
  let sectionName=sec.label;
  for(let ci=0;ci<sec.rounds.length;ci+=maxCols){
   let chunk=sec.rounds.slice(ci,ci+maxCols),heightSlots=Math.max(...chunk.map(r=>r.ids.length)),bands=Math.ceil(heightSlots/maxSlots);
   for(let band=0;band<bands;band++){
    let cards=[],start=band*maxSlots,end=Math.min(heightSlots,start+maxSlots);
    chunk.forEach((r,col)=>r.ids.forEach((id,j)=>{
     let pos=(j+.5)*heightSlots/r.ids.length,slotIndex=Math.min(heightSlots-1,Math.floor(pos));if(slotIndex<start||slotIndex>=end)return;
     let m=matchMap.get(id),r0=g.results[id],s=t.schedule[id]||{};
     let side=(ref,p,score)=>{let name=nameFor(ref,p),line=typeof name==="object";return {name:line?name.label:name,writeLine:line,source:!line&&p.state==="known"?src(ref):"",score:score===null?"":String(score),winner:r0.winner&&p.id===r0.winner&&!blankResults}};
     cards.push({id,col,slot:slotIndex-start,gridOffset:Math.max(0,Math.min((end-start-1)*6,Math.round((pos-.5-start)*6))),match:m,status:r0.status,a:side(m.a,r0.a,r0.s1),b:side(m.b,r0.b,r0.s2),time:[s.date,s.time,s.court].filter(Boolean).join(" · ")});
    }));
    if(!cards.length)continue;
    // Trim trailing unused rows, not the geometry between match positions.
    let slots=Math.ceil(Math.max(...cards.map(c=>c.gridOffset+6))/6);
    let sub=ci===0&&chunk.length===sec.rounds.length?"All rounds":`Round columns ${ci+1}–${ci+chunk.length} of ${sec.rounds.length}`;
    if(bands>1)sub+=` · Bracket segment ${band+1}/${bands}`;
    add({kind:"bracket",section:sectionName,subtitle:sub,rounds:chunk.map(r=>r.name),slots,cards,unit,height:over+slots*slotCost});
   }
  }
 }
 if(o.standings)for(let group of g.groups){let table=g.groupTables[group.id];rowPage(group.label+" standings",["#","Participant","P","W","T","L","PF","PA","+/-","Pts"],[.045,.335,.075,.075,.075,.075,.08,.08,.08,.08],table.rows.map((s,i)=>[i+1,participant(s.p),...(o.writeIn?Array(8).fill(""):[s.played,s.wins,s.draws,s.losses,s.for,s.against,s.diff,s.points])]),`Win ${t.config.win} · Tie ${t.config.draw} · Loss ${t.config.loss} · ${table.completed?"Complete":"In progress"}`)}
 if(o.schedule){let ms=g.matches.filter(m=>!["bye","inactive"].includes(g.results[m.id].status));rowPage("Match schedule",["Match / round","Participant 1","Score","Participant 2","Date / time","Court / location"],[.19,.20,.08,.20,.16,.17],ms.map(m=>{let r=g.results[m.id],s=t.schedule[m.id]||{};return [m.id+" · "+phase(m)+" / "+m.roundName,nameFor(m.a,r.a),r.status==="done"?r.s1+" – "+r.s2:r.status==="conditional"?"If needed":o.writeIn?"":"—",nameFor(m.b,r.b),[s.date,s.time].filter(Boolean).join(" "),s.court||""]}))}
 if(o.teams)rowPage("Participant list",["Seed","Participant","Pool / division"],[.12,.6,.28],t.players.map((p,i)=>[i+1,participant(p),g.groups.length>1?g.groups.find(x=>x.players.includes(p.id))?.label:"—"]));
 if(!pages.length)throw Error("No pages to export.");
 // Link separated panels, even if the destination is on the same physical sheet.
 let locations=new Map(),outMap=new Map();
 pages.forEach((page,i)=>page.panels.forEach((p,j)=>{p.page=i;p.panel=j;if(p.kind==="bracket")p.cards.forEach(c=>locations.set(c.id,{page:i,panel:j}))}));
 pages.forEach(page=>page.panels.forEach(p=>{if(p.kind!=="bracket")return;for(let c of p.cards)for(let ref of [c.match.a,c.match.b])if(["w","l"].includes(ref.kind)&&locations.has(ref.id)){let a=outMap.get(ref.id)||[];a.push({id:c.id,kind:ref.kind,page:p.page,panel:p.panel});outMap.set(ref.id,a)}}));
 return {w,h,margin,usable,bodyH,headH,pages,title,logo:t.config.logo,format:Engine.names[t.config.type],profile:f,density,locations,outMap};
}
function loadLogo(src){return new Promise(resolve=>{if(!src)return resolve(null);let img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src})}
function setFont(ctx,size=10,bold=false){ctx.font=`${bold?"600":"400"} ${size}px Arial, sans-serif`;ctx.textBaseline="middle"}
function fitted(ctx,text,x,y,w,size=10,bold=false,color="#243142",min=6){let s=String(text??"");ctx.fillStyle=color;setFont(ctx,size,bold);while(ctx.measureText(s).width>w&&size>min){size-=.5;setFont(ctx,size,bold)}if(ctx.measureText(s).width>w){while(s.length>1&&ctx.measureText(s+"…").width>w)s=s.slice(0,-1);s+="…"}ctx.fillText(s,x,y)}
function wrap(ctx,text,w,size=9,bold=false,max=2){setFont(ctx,size,bold);let lines=[],s=String(text??"");while(s.length&&lines.length<max){let i=s.length;while(i>1&&ctx.measureText(s.slice(0,i)).width>w)i--;if(i<s.length){let space=s.lastIndexOf(" ",i);if(space>i*.5)i=space}let line=s.slice(0,i).trim();s=s.slice(i).trim();if(lines.length===max-1&&s){while(line.length>1&&ctx.measureText(line+"…").width>w)line=line.slice(0,-1);line+="…"}lines.push(line)}return lines}
function drawWriteLine(ctx,label,x,y,width,font=7,rowHeight=18){
 let name=String(label||"");setFont(ctx,font);ctx.fillStyle="#526977";
 let labelWidth=Math.min(ctx.measureText(name).width,width*.50);
 if(name){fitted(ctx,name,x,y-1,labelWidth,font,false,"#526977",Math.max(4.5,font-1.5));labelWidth+=4}
 ctx.strokeStyle="#536975";ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x+labelWidth,y+Math.min(4,rowHeight*.23));ctx.lineTo(x+width,y+Math.min(4,rowHeight*.23));ctx.stroke();
}
function externalTo(p,loc){return loc&&(loc.page!==p.page||loc.panel!==p.panel)}
function cardHeading(doc,p,c){
 let external=(doc.outMap.get(c.id)||[]).filter(x=>externalTo(p,x));
 let onward=external.map(x=>(x.kind==="w"?"W":"L")+"→"+x.id+" p"+(x.page+1)).join(" · ");
 return c.id+(onward?" · "+onward:"")+(c.time?" · "+c.time:"");
}
function cardSide(doc,p,c,i){
 let side=i?c.b:c.a,ref=i?c.match.b:c.match.a,from=doc.locations.get(ref.id),externalRef=externalTo(p,from)&&["w","l"].includes(ref.kind),prefix=externalRef?src(ref)+" p"+(from.page+1):"";
 let name=side.writeLine?(prefix||side.name):((prefix||side.source)?(prefix||side.source)+" · ":"")+side.name;
 if(!side.writeLine&&prefix&&side.name.startsWith((ref.kind==="w"?"Winner ":"Loser ")+ref.id))name=prefix;
 return {...side,label:name};
}
function renderCanvas(doc,page,index,logo,scale=2){
 let cv=document.createElement("canvas");cv.width=Math.round(doc.w*scale);cv.height=Math.round(doc.h*scale);let ctx=cv.getContext("2d");ctx.scale(cv.width/doc.w,cv.height/doc.h);
 let {w,h,margin:m,usable:u,profile:f}=doc;ctx.fillStyle="white";ctx.fillRect(0,0,w,h);let tx=m;
 if(index===0&&logo){let k=Math.min(f.logo/logo.width,f.logo/logo.height);ctx.drawImage(logo,m,m,logo.width*k,logo.height*k);tx+=f.logo+6}
 fitted(ctx,doc.title,tx,m+f.title*.7,w-m-tx,f.title,true,"#182d39",Math.max(8,f.title-4));
 let detail=doc.format+" · Page "+(index+1)+" of "+doc.pages.length+" · W = winner · L = loser";
 fitted(ctx,detail,tx,m+f.title+f.info*.8,w-m-tx,f.info,false,"#536975",5);
 ctx.strokeStyle="#aac4be";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(m,m+doc.headH-4);ctx.lineTo(w-m,m+doc.headH-4);ctx.stroke();
 let top=m+doc.headH;
 for(let p of page.panels){
  fitted(ctx,p.section,m,top+f.panelTitle*.55,u,f.panelTitle,true,"#176b5b");
  fitted(ctx,p.subtitle,m,top+f.panelTitle+f.panelInfo*.58,u,f.panelInfo,false,"#526977",5);
  let y=top+f.sectionH;
  if(p.kind==="table"){
   let widths=p.widths.map(x=>x*u),x=m;
   ctx.fillStyle="#e8f1ef";ctx.fillRect(m,y,u,f.tableHead);
   for(let i=0;i<p.headers.length;i++){fitted(ctx,p.headers[i],x+3,y+f.tableHead/2,widths[i]-6,Math.max(6,f.tableFont-.3),true,"#243142",5);x+=widths[i]}y+=f.tableHead;
   for(let j=0;j<p.rows.length;j++){
    let r=p.rows[j],rh=p.rowHeights[j];if(j%2===1){ctx.fillStyle="#f7f9fa";ctx.fillRect(m,y,u,rh)}x=m;
    for(let i=0;i<r.length;i++){let cw=widths[i];if(r[i]?.writeLine)drawWriteLine(ctx,r[i].label,x+4,y+rh/2,cw-8,Math.max(5.5,f.tableFont-.8),rh);
     else{let lh=f.tableFont*1.18,max=Math.max(1,Math.floor((rh-3)/lh)),lines=wrap(ctx,r[i],cw-7,f.tableFont,false,max);ctx.fillStyle="#243142";setFont(ctx,f.tableFont);lines.forEach((line,k)=>ctx.fillText(line,x+3.5,y+rh/2+(k-(lines.length-1)/2)*lh))}
     x+=cw;
    }
    ctx.strokeStyle="#dce5e8";ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(m,y+rh);ctx.lineTo(w-m,y+rh);ctx.stroke();y+=rh;
   }
  }else{
   let gap=f.gap,colW=(u-gap*(p.rounds.length-1))/p.rounds.length,unit=p.unit,cardH=5*unit;
   p.rounds.forEach((r,i)=>fitted(ctx,r,m+i*(colW+gap),y+f.roundH/2,colW,f.roundFont,true,"#536975",5.5));y+=f.roundH;
   let points=Object.fromEntries(p.cards.map(c=>[c.id,{x:m+c.col*(colW+gap),y:y+c.gridOffset*unit}]));
   for(let c of p.cards){let end=points[c.id];for(let [i,ref] of [c.match.a,c.match.b].entries()){let from=points[ref.id];if(from&&["w","l"].includes(ref.kind)&&from.x<end.x){let x=from.x+colW,mid=(x+end.x)/2,y1=from.y+3*unit,y2=end.y+(3+2*i)*unit;ctx.strokeStyle="#425d67";ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(mid,y1);ctx.lineTo(mid,y2);ctx.lineTo(end.x,y2);ctx.stroke()}}}
   for(let c of p.cards){let {x,y:cy}=points[c.id];ctx.fillStyle="#fff";ctx.fillRect(x,cy,colW,cardH);ctx.fillStyle="#e8f1ef";ctx.fillRect(x,cy,colW,unit);
    fitted(ctx,cardHeading(doc,p,c),x+3,cy+unit/2,colW-6,Math.min(f.match,unit*.91),true,"#355951",4.5);
    for(let i=0;i<2;i++){let side=cardSide(doc,p,c,i),yy=cy+unit+2*i*unit;if(side.winner){ctx.fillStyle="#e9f4ed";ctx.fillRect(x,yy,colW,2*unit)}
     let sw=side.score?Math.max(15,f.team*3):0,textWidth=colW-8-sw;
     if(side.writeLine)drawWriteLine(ctx,side.label,x+4,yy+unit,textWidth,Math.max(5,f.team-.8),2*unit);
     else{let lines=wrap(ctx,side.label,textWidth,f.team,side.winner,Math.max(1,Math.floor(2*unit/(f.team*1.1))));setFont(ctx,f.team,side.winner);ctx.fillStyle="#243142";lines.forEach((line,k)=>ctx.fillText(line,x+4,yy+unit+(k-(lines.length-1)/2)*f.team*1.08))}
     if(side.score)fitted(ctx,side.score,x+colW-sw,yy+unit,sw-3,f.team,true,"#213f33",5)
    }
    ctx.strokeStyle="#a8b9bf";ctx.lineWidth=.6;ctx.strokeRect(x,cy,colW,cardH);
   }
  }
  top+=p.height;
 }
 let by=h-m;ctx.strokeStyle="#d4e2e0";ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(m,by-f.foot);ctx.lineTo(w-m,by-f.foot);ctx.stroke();fitted(ctx,"Tournament Creator",m,by-f.foot/2,u/2,Math.min(7,f.info),false,"#6b7d85",5);
 let pg=`${index+1} / ${doc.pages.length}`;setFont(ctx,Math.min(7,f.info));ctx.fillStyle="#6b7d85";ctx.fillText(pg,w-m-ctx.measureText(pg).width,by-f.foot/2);return cv;
}
function dataBytes(data){let b=atob(data.split(",")[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
async function pdf(doc,logo){
 let chunks=[bytes("%PDF-1.4\n")],offsets=[0],size=chunks[0].length;
 const put=(id,contents)=>{offsets[id]=size;let head=bytes(id+" 0 obj\n"),tail=bytes("\nendobj\n"),arr=Array.isArray(contents)?contents:[bytes(contents)];for(let a of [head,...arr,tail]){chunks.push(a);size+=a.length}};
 const kids=doc.pages.map((_,i)=>(3+i*3)+" 0 R").join(" ");
 put(1,"<< /Type /Catalog /Pages 2 0 R >>");put(2,`<< /Type /Pages /Count ${doc.pages.length} /Kids [${kids}] >>`);
 for(let i=0;i<doc.pages.length;i++){
  let p=doc.pages[i],id=3+i*3,cv=renderCanvas(doc,p,i,logo,2),img=dataBytes(cv.toDataURL("image/jpeg",.88)),command=bytes(`q ${doc.w} 0 0 ${doc.h} 0 0 cm /I Do Q\n`);
  put(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${doc.w} ${doc.h}] /Resources << /XObject << /I ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
  put(id+1,[bytes(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`),img,bytes("\nendstream")]);
  put(id+2,[bytes(`<< /Length ${command.length} >>\nstream\n`),command,bytes("endstream")]);cv.width=cv.height=1;if(i%8===0)await new Promise(r=>setTimeout(r,0));
 }
 let xref=size,n=offsets.length;chunks.push(bytes(`xref\n0 ${n}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));return new Blob(chunks,{type:"application/pdf"});
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc(a){let c=0xffffffff;for(let b of a)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zip(files){let out=[],central=[],offset=0,centralSize=0;for(let [name,data] of Object.entries(files)){let n=bytes(name),a=typeof data==="string"?bytes(data):data,ck=crc(a),l=new Uint8Array(30+n.length),lv=new DataView(l.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint32(14,ck,true);lv.setUint32(18,a.length,true);lv.setUint32(22,a.length,true);lv.setUint16(26,n.length,true);l.set(n,30);out.push(l,a);
 let c=new Uint8Array(46+n.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,ck,true);v.setUint32(20,a.length,true);v.setUint32(24,a.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);c.set(n,46);central.push(c);centralSize+=c.length;offset+=l.length+a.length}
 let e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);return new Blob([...out,...central,e],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})}
const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function para(text,{size=18,bold=false,color="243142",after=20,before=0,align="left"}={}){return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="240" w:lineRule="auto"/><w:jc w:val="${align}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${bold?"<w:b/>":""}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`}
function linePara(label,width,score="",lineHeight=350,font=8.5){
 let text=String(label||"")+(score?" ["+score+"]":"")+(label?" ":"");
 return `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:leader="underscore" w:pos="${Math.max(300,width-180)}"/></w:tabs><w:spacing w:after="0" w:line="${lineHeight}" w:lineRule="atLeast"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="536975"/><w:sz w:val="${Math.max(10,Math.round((font-.8)*2))}"/></w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="${Math.round(font*2)}"/></w:rPr><w:tab/></w:r></w:p>`;
}
const tableProps=width=>`<w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="C9D6D9"/><w:left w:val="single" w:sz="4" w:color="C9D6D9"/><w:bottom w:val="single" w:sz="4" w:color="C9D6D9"/><w:right w:val="single" w:sz="4" w:color="C9D6D9"/><w:insideH w:val="single" w:sz="4" w:color="C9D6D9"/><w:insideV w:val="single" w:sz="4" w:color="C9D6D9"/></w:tblBorders><w:tblCellMar><w:top w:w="35" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="35" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>`;
function cell(content,width,shade=""){return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/>${shade?`<w:shd w:fill="${shade}"/>`:""}</w:tcPr>${content}</w:tc>`}
function row(cells,height=0,header=false,exact=false){return `<w:tr><w:trPr><w:cantSplit/>${height?`<w:trHeight w:val="${height}" w:hRule="${exact?"exact":"atLeast"}"/>`:""}${header?"<w:tblHeader/>":""}</w:trPr>${cells.join("")}</w:tr>`}
function tbl(widths,rows){return `<w:tbl>${tableProps(widths.reduce((a,b)=>a+b,0))}<w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.join("")}</w:tbl>`}
function logoPara(logo,i,max=30){if(!logo)return"";let f=Math.min(max/logo.width,max/logo.height),cx=Math.round(logo.width*f*12700),cy=Math.round(logo.height*f*12700);return `<w:p><w:pPr><w:spacing w:after="20"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i+1}" name="Tournament logo"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`}
// A borderless table acts only as an editable layout grid. The visible borders
// are limited to match cards and the routed paths in the two narrow gutter columns.
const blankParagraph='<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="4"/></w:rPr><w:t></w:t></w:r></w:p>';
const cardEdge={val:"single",sz:4,color:"A8B9BE"},connectorEdge={val:"single",sz:10,color:"425D67"};
function borderXML(edges={}){return '<w:tcBorders>'+["top","left","bottom","right"].map(k=>{let b=edges[k];return b?`<w:${k} w:val="${b.val}" w:sz="${b.sz}" w:color="${b.color}"/>`:`<w:${k} w:val="nil"/>`}).join("")+'</w:tcBorders>'}
function bracketCell(content,width,options={}){let {edges,shade,span,merge,margin=0}=options;return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${span?`<w:gridSpan w:val="${span}"/>`:""}${merge?(merge==="restart"?'<w:vMerge w:val="restart"/>':"<w:vMerge/>"):""}${borderXML(edges)}${shade?`<w:shd w:fill="${shade}"/>`:""}<w:tcMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:left w:w="${margin}" w:type="dxa"/><w:right w:w="${margin}" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr>${content||blankParagraph}</w:tc>`}
function bracketTable(widths,rows){let W=widths.reduce((a,b)=>a+b,0);return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${["top","left","bottom","right","insideH","insideV"].map(k=>`<w:${k} w:val="nil"/>`).join("")}</w:tblBorders><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.join("")}</w:tbl>`}
function compactPara(text,size=17,bold=false,color="243142"){return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.round(size*12)}" w:lineRule="atLeast"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${bold?"<w:b/>":""}<w:sz w:val="${size}"/><w:color w:val="${color}"/></w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`}
function bracketText(text,width,bold=false,font=8.5){let size=Math.round(font*2);let chars=String(text).length;let estimate=chars*size*.54/2;let points=(width-140)/20;while(estimate>points*1.85&&size>11){size--;estimate=chars*size*.54/2}return compactPara(text,size,bold)}
function bracketWord(doc,p,W){
 const f=doc.profile,n=p.rounds.length,gutter=Math.round(f.gap*10),cardWidth=Math.floor((W-2*gutter*(n-1))/n);
 let widths=[];for(let c=0;c<n;c++){if(c)widths.push(gutter,gutter);widths.push(cardWidth)}
 const gridRows=p.slots*6,grid=Array.from({length:gridRows},()=>widths.map(()=>({edges:{}})));
 const cardMap=new Map(p.cards.map(c=>[c.id,c]));
 const offset=c=>c.gridOffset??6*c.slot;
 const outY=c=>offset(c)+3, inY=(c,side)=>offset(c)+3+2*side;
 function mark(r,col,edge,style){if(r>=0&&r<gridRows&&col>=0&&col<widths.length)grid[r][col].edges[edge]=style}
 // Use separate continuation paths to the correct receiving participant row.
 for(let c of p.cards)for(let [side,ref] of [c.match.a,c.match.b].entries()){
  let from=cardMap.get(ref.id);if(!from||!["w","l"].includes(ref.kind)||from.col+1!==c.col)continue;
  let left=from.col*3+1,right=left+1,y1=outY(from),y2=inY(c,side);
  mark(y1-1,left,"bottom",connectorEdge);mark(y2-1,right,"bottom",connectorEdge);
  for(let r=Math.min(y1,y2);r<Math.max(y1,y2);r++){mark(r,left,"right",connectorEdge);mark(r,right,"left",connectorEdge)}
 }
 // Put each match in five subrows, with a clear gap to the neighboring match.
 // The surrounding unused cells are completely borderless.
 for(let c of p.cards){
  let x=c.col*3,y=offset(c);
  let heading=cardHeading(doc,p,c),headerSize=Math.round(f.match*2);while(headerSize>10&&heading.length*headerSize*.28>(cardWidth-100)/20)headerSize--;
  Object.assign(grid[y][x],{content:compactPara(heading,headerSize,true,"355951"),shade:"E8F1EF",margin:50,isHeader:true});
  for(let i=0;i<2;i++){
   let side=cardSide(doc,p,c,i),label=side.label+(side.writeLine?"":side.score?"  ["+side.score+"]":"");
   let content=side.writeLine?linePara(label,cardWidth,side.score,Math.max(180,Math.round(p.unit*40-14)),f.team):bracketText(label,cardWidth,!!side.winner,f.team);
   let r=y+2*i+1,shade=side.winner?"EAF4EE":"";Object.assign(grid[r][x],{content,shade,margin:50,merge:"restart"});Object.assign(grid[r+1][x],{shade,margin:50,merge:"continue"});
  }
  for(let r=y;r<y+5;r++){mark(r,x,"left",cardEdge);mark(r,x,"right",cardEdge)}
  mark(y,x,"top",cardEdge);mark(y+4,x,"bottom",cardEdge);
 }
 let header=[];for(let c=0;c<n;c++){if(c)header.push(bracketCell(blankParagraph,gutter),bracketCell(blankParagraph,gutter));header.push(bracketCell(compactPara(p.rounds[c],Math.round(f.roundFont*2),true,"176B5B"),cardWidth,{margin:70}))}
 let rows=[row(header,Math.round(f.roundH*20))];
 for(let r=0;r<gridRows;r++){let cells=grid[r].map((item,c)=>bracketCell(item.content,widths[c],item));rows.push(row(cells,Math.round(p.unit*20),false,doc.density==="extra"&&p.cards.every(c=>c.time.length<18&&(c.a.writeLine||c.a.name.length<22)&&(c.b.writeLine||c.b.name.length<22))))}
 return bracketTable(widths,rows);
}
function spacer(points){if(points<=0)return"";return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.max(1,Math.round(points*20))}" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="4"/></w:rPr><w:t></w:t></w:r></w:p>`}
function wordHeader(doc,logo,i){
 let f=doc.profile,title=compactPara(doc.title,Math.round(f.title*2),true,"182D39");
 if(i===0&&logo){let imageRun=logoPara(logo,i,f.logo).match(/<w:r>.*<\/w:r>/)?.[0]||"";title=title.replace("</w:pPr>","</w:pPr>"+imageRun+'<w:r><w:t xml:space="preserve">  </w:t></w:r>')}
 let details=doc.format+" · Page "+(i+1)+" of "+doc.pages.length+" · W = winner · L = loser";
 return title+compactPara(details,Math.round(f.info*2),false,"536975")+spacer(3);
}
function docx(doc,logo,o){
 let W=Math.floor(doc.usable*20),parts=[],f=doc.profile;
 for(let [i,page] of doc.pages.entries()){
  if(i)parts.push('<w:p><w:pPr><w:spacing w:after="0" w:before="0" w:line="1" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>');
  parts.push(wordHeader(doc,logo,i));
  for(let [idx,p] of page.panels.entries()){
   if(idx)parts.push(spacer(f.after));
   parts.push(compactPara(p.section,Math.round(f.panelTitle*2),true,"176B5B"));
   if(p.subtitle)parts.push(compactPara(p.subtitle,Math.round(f.panelInfo*2),false,"536975"));
   if(p.kind==="table"){
    let widths=p.widths.map(x=>Math.floor(x*W));
    let rows=[row(p.headers.map((s,j)=>cell(compactPara(s,Math.round(f.tableFont*2),true),widths[j],"E8F1EF")),Math.max(120,Math.round((f.tableHead-4)*20)),true)];
    for(let [ri,r] of p.rows.entries())rows.push(row(r.map((s,j)=>cell(s?.writeLine?linePara(s.label,widths[j],"",Math.round((f.team*1.5)*20),f.team):compactPara(s,Math.round(f.tableFont*2)),widths[j],ri%2?"F7F9FA":"")),Math.max(120,Math.round((p.rowHeights[ri]-4)*20))));
    parts.push(tbl(widths,rows))
   }else parts.push(bracketWord(doc,p,W));
  }
 }
 let orientation=o.orientation==="landscape"?' w:orient="landscape"':"";
 let docxml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${parts.join("")}<w:sectPr><w:pgSz w:w="${Math.round(doc.w*20)}" w:h="${Math.round(doc.h*20)}"${orientation}/><w:pgMar w:top="${doc.margin*20}" w:right="${doc.margin*20}" w:bottom="${doc.margin*20}" w:left="${doc.margin*20}" w:header="200" w:footer="200" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 let files={"[Content_Types].xml":'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',"_rels/.rels":'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',"word/document.xml":docxml};
 if(logo){let cv=document.createElement("canvas");cv.width=logo.width;cv.height=logo.height;cv.getContext("2d").drawImage(logo,0,0);files["word/media/logo.png"]=dataBytes(cv.toDataURL("image/png"));files["word/_rels/document.xml.rels"]='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/></Relationships>'}
 return zip(files);
}
async function printDoc(doc,logo,o){let root=document.getElementById("printRoot");root.replaceChildren();let style=document.getElementById("printPageSize");if(!style){style=document.createElement("style");style.id="printPageSize";document.head.append(style)}style.textContent=`@page { size: ${doc.w}pt ${doc.h}pt; margin: 0; } @media print { .printpage { width:${doc.w}pt; height:${doc.h}pt; } .printpage img { width:${doc.w}pt; height:${doc.h}pt; max-height:none; } }`;
 for(let i=0;i<doc.pages.length;i++){let cv=renderCanvas(doc,doc.pages[i],i,logo,2),page=document.createElement("div"),img=new Image();page.className="printpage";img.alt="Tournament page "+(i+1);img.src=cv.toDataURL("image/jpeg",.9);page.append(img);root.append(page);cv.width=cv.height=1;if(i%8===0)await new Promise(r=>setTimeout(r,0))}
 await Promise.all(Array.from(root.querySelectorAll("img")).map(i=>i.decode().catch(()=>{})));window.print(); // opens the actual OS/browser printer chooser
}
async function run(t,o,kind){let doc=model(t,o,kind),logo=await loadLogo(doc.logo);if(kind==="docx")download(docx(doc,logo,o),filename(t)+".docx");else if(kind==="pdf")download(await pdf(doc,logo),filename(t)+".pdf");else await printDoc(doc,logo,o)}
return {run,filename,download,model,pdf,docx,renderCanvas};
})();
