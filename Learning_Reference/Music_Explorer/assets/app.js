'use strict';
const raw=window.MUSIC_CATALOG;
if(!raw){document.getElementById('count').textContent='Catalogue missing. Extract the complete ZIP and keep the assets folder next to the HTML.';throw new Error('Catalogue missing')}
const DB={coverage:raw.coverage,tracks:raw.trackRows.map((r,i)=>({...Object.fromEntries(raw.fields.map((f,j)=>[f,r[j]])),catalogIndex:i})),chartEntries:raw.chartRows.map(r=>({year:r[0],rank:r[1],chartTitle:r[2],trackIds:r[3].map(i=>raw.trackRows[i][0]),chartSource:raw.chartSources[r[0]]}))};
delete window.MUSIC_CATALOG;
const $=id=>document.getElementById(id);
const idMap=new Map(DB.tracks.map(t=>[t.id,{...t,chart:[]}]));
for(const c of DB.chartEntries)for(const id of c.trackIds){const t=idMap.get(id);if(t)t.chart.push({year:c.year,rank:c.rank,url:c.chartSource,title:c.chartTitle})}
const tracks=[...idMap.values()];
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const unique=a=>[...new Set(a.filter(v=>v!==null&&v!==undefined&&v!==''))];
const canonKey=k=>{if(!k)return null;let [n,m]=k.trim().split(/\s+/);n=n.replaceAll('#','♯').replaceAll('b','♭');n=({'A♯/B♭':'B♭','A♯':'B♭','C♯/D♭':'C♯','D♭':'C♯','D♯/E♭':'E♭','D♯':'E♭','F♯/G♭':'F♯','G♭':'F♯','G♯/A♭':'A♭','G♯':'A♭'})[n]||n;return n+' '+m};
const keys=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'].flatMap(k=>[k+' major',k+' minor']);
const arr=x=>Array.isArray(x)?x:[];
function values(t,mode){
 const b=unique([t.primaryBpm,...(mode==='all'?arr(t.reportedBpm):[])]);
 const k=unique([t.primaryKey,...(mode!=='primary'?arr(t.documentedKeySequence):[]),...(mode==='all'?arr(t.reportedKeys):[])].map(canonKey));
 const m=unique([t.primaryMeter,...(mode!=='primary'?arr(t.documentedMeterSequence):[]),...(mode==='all'?[...arr(t.reportedMeter),...arr(t.reportedBeatsPerBar).map(n=>n+'/4')]:[])]);
 return {b,k,m}
}
for(const t of tracks){t.searchText=norm(t.song+' '+t.artist);t.matchValues={primary:values(t,'primary'),documented:values(t,'documented'),all:values(t,'all')};}
function option(select,val,label){const o=document.createElement('option');o.value=val;o.textContent=label;select.append(o)}
option($('key'),'','Any key');option($('key'),'major','Any major key');option($('key'),'minor','Any minor key');for(const k of keys)option($('key'),k,k);option($('key'),'unknown','Unknown key');
option($('meter'),'','Any time signature');const meters=unique(['2/4','3/4','4/4','5/4','6/8','7/8','9/8','12/8',...tracks.flatMap(t=>values(t,'all').m)]).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));for(const m of meters)option($('meter'),m,m);option($('meter'),'unknown','Unknown time signature');
for(let y=1958;y<=2026;y++){option($('ymin'),y,y);option($('ymax'),y,y)}$('ymin').value=1958;$('ymax').value=2026;
const controls=['q','bmin','bmax','key','meter','ymin','ymax','rank','mode','half','hasBpm','complete','exclude','sort'];let page=1,filtered=[],state;
const pageSize=40;
const conflict=t=>[t.bpmStatus,t.keyStatus,t.meterStatus].some(s=>String(s).startsWith('conflicting'));
const numeric=id=>$(id).value.trim()===''?null:Number($(id).value);
function readState(){return {query:norm($('q').value),lo:numeric('bmin'),hi:numeric('bmax'),key:$('key').value,meter:$('meter').value,ymin:+$('ymin').value,ymax:+$('ymax').value,rank:+$('rank').value,mode:$('mode').value,half:$('half').checked,hasBpm:$('hasBpm').checked,complete:$('complete').checked,exclude:$('exclude').checked,sort:$('sort').value}}
function compute(s){
 const invalid=(s.lo!==null&&(!Number.isFinite(s.lo)||s.lo<1))||(s.hi!==null&&(!Number.isFinite(s.hi)||s.hi<1))||(s.lo!==null&&s.hi!==null&&s.lo>s.hi)||s.ymin>s.ymax;
 if(invalid)return [];
 return tracks.flatMap(t=>{
  if(s.query&&!s.query.split(' ').every(word=>t.searchText.includes(word)))return [];
  if(s.hasBpm&&t.primaryBpm==null)return [];
  if(s.complete&&[t.primaryBpm,t.primaryKey,t.primaryMeter].some(x=>x==null))return [];
  if(s.exclude&&conflict(t))return [];
  const charts=t.chart.filter(c=>c.year>=s.ymin&&c.year<=s.ymax&&c.rank<=s.rank);
  if(!charts.length)return [];
  const v=t.matchValues[s.mode];
  const bpms=unique(v.b.flatMap(n=>s.half?[n,n/2,n*2]:[n]));
  const mb=s.lo!==null||s.hi!==null?bpms.filter(n=>(s.lo===null||n>=s.lo)&&(s.hi===null||n<=s.hi)):[];
  if((s.lo!==null||s.hi!==null)&&!mb.length)return [];
  const mk=s.key==='unknown'?[]:s.key==='major'||s.key==='minor'?v.k.filter(k=>k.endsWith(' '+s.key)):v.k.filter(k=>k===s.key);
  if(s.key&&(s.key==='unknown'?v.k.length>0:!mk.length))return [];
  const mm=v.m.filter(m=>m===s.meter);
  if(s.meter&&(s.meter==='unknown'?v.m.length>0:!mm.length))return [];
  return [{t,charts,mb,mk,mm,bpmSort:mb.length?Math.min(...mb):t.primaryBpm}];
 }).sort((a,b)=>{
  const sa=a.t,sb=b.t,first=a.charts[0],second=b.charts[0];
  const cmp=()=>sa.song.localeCompare(sb.song)||sa.artist.localeCompare(sb.artist);
  switch(s.sort){case 'new':return b.charts.at(-1).year-a.charts.at(-1).year||a.charts.at(-1).rank-b.charts.at(-1).rank||cmp();case 'rank':return Math.min(...a.charts.map(c=>c.rank))-Math.min(...b.charts.map(c=>c.rank))||first.year-second.year||cmp();case 'song':return cmp();case 'artist':return sa.artist.localeCompare(sb.artist)||cmp();case 'bpm':return (a.bpmSort??Infinity)-(b.bpmSort??Infinity)||cmp();case 'bpmDesc':return (b.bpmSort??-Infinity)-(a.bpmSort??-Infinity)||cmp();default:return first.year-second.year||first.rank-second.rank||cmp()}
 })
}
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const display=x=>x===null||x===undefined?'—':h(x);
const sub=(s,warning=false)=>s?'<div class="subvalue'+(warning?' warn':'')+'">'+h(s)+'</div>':'';
function cell(t,val,status,other,label){return '<td data-label="'+label+'"><div class="numeric">'+display(val)+'</div>'+sub(other)+sub(String(status).startsWith('conflicting')?'Conflicting':String(status).startsWith('estimated')?'Estimated':'',String(status).startsWith('conflicting'))+'</td>'}
function showPage(){
 const total=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.max(1,Math.min(page,total));
 const start=(page-1)*pageSize,part=filtered.slice(start,start+pageSize);
 $('rows').innerHTML=part.length?part.map(({t,charts,mb,mk,mm})=>{
  const kb=unique([...arr(t.documentedKeySequence).map(canonKey)]).filter(k=>k!==canonKey(t.primaryKey));const mt=unique(arr(t.documentedMeterSequence)).filter(m=>m!==t.primaryMeter);
  const bExtra=mb.filter(b=>b!==t.primaryBpm),kExtra=unique([...kb,...mk.filter(k=>k!==canonKey(t.primaryKey))]),mExtra=unique([...mt,...mm.filter(m=>m!==t.primaryMeter)]);
  const chart=charts.map(c=>c.year+' · #'+c.rank).join(', ');
  return '<tr><td><button class="track-btn" data-id="'+h(t.id)+'">'+h(t.song)+'</button><div class="artist">'+h(t.artist)+'</div></td><td class="chart-text">'+h(chart)+'</td>'+cell(t,t.primaryBpm,t.bpmStatus,bExtra.length?'Match: '+bExtra.join(', '):'','BPM')+cell(t,t.primaryKey,t.keyStatus,kExtra.length?(mk.length?'Also: ':'Changes: ')+kExtra.join(', '):'','Key')+cell(t,t.primaryMeter,t.meterStatus,mExtra.length?(mm.length?'Also: ':'Changes: ')+mExtra.join(', '):'','Time sig.')+'</tr>'
 }).join(''):'<tr><td colspan="5" class="empty"><strong>No matching songs</strong>'+((state.lo!==null&&state.hi!==null&&state.lo>state.hi)||(state.ymin>state.ymax)||state.lo!==null&&state.lo<1||state.hi!==null&&state.hi<1?'Check that the ranges are valid.':'Try a wider BPM range or fewer filters.')+'</td></tr>';
 $('range').textContent=filtered.length?String(start+1)+'–'+(start+part.length)+' of '+filtered.length:'0 results';
 $('page').value=page;$('page').max=total;$('pageTotal').textContent='/ '+total;$('prev').disabled=page===1;$('next').disabled=page===total;
 $('tableWrap').scrollTop=0;
}
function update(reset=true){
 state=readState();filtered=compute(state);if(reset)page=1;
 $('count').textContent=filtered.length.toLocaleString()+' '+(filtered.length===1?'song':'songs')+' · '+filtered.reduce((n,x)=>n+x.charts.length,0)+' song appearances';
 $('export').disabled=!filtered.length;
 const a=[];if(state.query)a.push('Search: '+$('q').value);if(state.lo!==null||state.hi!==null)a.push((state.lo??'Any')+'–'+(state.hi??'Any')+' BPM');if(state.key)a.push(state.key==='unknown'?'Unknown key':state.key);if(state.meter)a.push(state.meter==='unknown'?'Unknown metre':state.meter);if(state.ymin!==1958||state.ymax!==2026)a.push(state.ymin+'–'+state.ymax);if(state.rank!==100)a.push('Top '+state.rank);if(state.mode==='all')a.push('Database alternatives');if(state.mode==='primary')a.push('Primary only');if(state.exclude)a.push('No conflicts');if(state.complete)a.push('Complete data');if(state.hasBpm)a.push('Known BPM');if(state.half)a.push('Half/double BPM');
 $('active').innerHTML=a.map(x=>'<span class="chip match">'+h(x)+'</span>').join('');
 $('modeHint').textContent=state.mode==='all'?'Alternatives may describe different versions; criteria can match different sources.':state.mode==='primary'?'Matches the displayed predominant values.':'Includes documented key and metre changes.';
 showPage();
}
for(const id of controls)$(id).addEventListener(id==='q'||id==='bmin'||id==='bmax'?'input':'change',()=>update());
$('reset').onclick=()=>{for(const id of ['q','bmin','bmax','key','meter'])$(id).value='';$('ymin').value=1958;$('ymax').value=2026;$('rank').value=100;$('mode').value='documented';$('sort').value='year';for(const id of ['half','hasBpm','complete','exclude'])$(id).checked=false;update()};
document.querySelectorAll('[data-bpm]').forEach(b=>b.onclick=()=>{const [lo,hi]=b.dataset.bpm.split(',');$('bmin').value=lo==='0'?'':lo;$('bmax').value=hi;update()});
document.querySelectorAll('[data-decade]').forEach(b=>b.onclick=()=>{const y=+b.dataset.decade;$('ymin').value=Math.max(1958,y);$('ymax').value=Math.min(2026,y+9);update()});
$('prev').onclick=()=>{page--;showPage()};$('next').onclick=()=>{page++;showPage()};$('page').onchange=()=>{page=Number($('page').value)||1;showPage()};
$('openFilters').onclick=()=>{$('filterPanel').classList.add('open');$('q').focus()};$('closeFilters').onclick=()=>$('filterPanel').classList.remove('open');
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('filterPanel').classList.remove('open')});
let theme='dark';try{theme=localStorage.getItem('musicExplorerTheme')||'dark'}catch{}
function applyTheme(){document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'☀':'☾';$('theme').title=theme==='dark'?'Light mode':'Dark mode'}applyTheme();
$('theme').onclick=()=>{theme=theme==='dark'?'light':'dark';applyTheme();try{localStorage.setItem('musicExplorerTheme',theme)}catch{}};
$('help').onclick=()=>$('about').showModal();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
for(const d of [$('about'),$('detail')])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
const link=(url,text)=>/^https:\/\//i.test(url||'')?'<a href="'+h(url)+'" target="_blank" rel="noopener noreferrer">'+h(text)+'</a>':h(text);
let sourcesPromise;
function loadSources(){if(window.MUSIC_SOURCES)return Promise.resolve(window.MUSIC_SOURCES);if(!sourcesPromise){sourcesPromise=new Promise(resolve=>{const s=document.createElement('script');s.src='assets/sources.js';s.onload=()=>resolve(window.MUSIC_SOURCES||{});s.onerror=()=>resolve(null);document.head.append(s)});}return sourcesPromise;}
async function openDetails(t){const sources=await loadSources();t.sourceCandidates=sources?.[t.catalogIndex]||[];t.sourceLoadFailed=sources===null;details(t)}
function details(t){
 const detail=(name,val,status)=>'<div class="detail-box"><span>'+h(name)+'</span><strong>'+display(val)+'</strong><span>'+h(status)+'</span></div>';
 const vals=t.matchValues.all;
 const info=(name,v)=>v?.length?'<p><strong>'+h(name)+':</strong> '+h(v.join(' → '))+'</p>':'';
 $('detailBody').innerHTML='<h2>'+h(t.song)+'</h2><p>'+h(t.artist)+'</p><div class="detail-grid">'+detail('Primary BPM',t.primaryBpm,t.bpmStatus)+detail('Primary key',t.primaryKey,t.keyStatus)+detail('Primary time signature',t.primaryMeter,t.meterStatus)+'</div><h3>Documented changes</h3>'+info('Key sequence',t.documentedKeySequence)+info('Metre sequence',t.documentedMeterSequence)+(t.documentedTempoChanges?'<p>'+h(t.documentedTempoChanges)+'</p>':'')+(!t.documentedKeySequence&&!t.documentedMeterSequence&&!t.documentedTempoChanges?'<p>No changes established in the dataset. This does not mean there are none.</p>':'')+(t.analysisNotes?'<p>'+h(t.analysisNotes)+'</p>':'')+'<h3>Reported alternatives</h3><p><strong>BPM:</strong> '+h(vals.b.join(', ')||'Unknown')+'<br><strong>Key:</strong> '+h(vals.k.join(', ')||'Unknown')+'<br><strong>Time signature:</strong> '+h(vals.m.join(', ')||'Unknown')+'</p><p>Beats-per-bar estimates assume a quarter-note denominator. Different readings may represent different versions, not changes.</p><h3>Year-end chart appearances</h3><ul class="source-list">'+t.chart.map(c=>'<li>'+link(c.url,c.year+' · #'+c.rank)+' '+(c.title!==t.song?' — '+h(c.title):'')+'</li>').join('')+'</ul><h3>Metadata sources</h3><ul class="source-list">'+arr(t.sourceCandidates).map(c=>'<li>'+link(c.url,c.source||'Source')+'<p>'+h([c.song,c.artist].filter(Boolean).join(' — '))+'</p><p>'+h([c.bpm!=null?c.bpm+' BPM':'',c.key,c.meter,c.beatsPerBar!=null?c.beatsPerBar+' beats/bar':'',c.match].filter(Boolean).join(' · '))+'</p></li>').join('')+(t.sourceCandidates?.length?'':t.sourceLoadFailed?'<li>Source details file could not load. '+arr(t.sourceUrls).map((u,i)=>link(u,'Source '+(i+1))).join(' · ')+'</li>':'<li>No matching source available.</li>')+arr(t.analysisSources).map((u,i)=>'<li>'+link(u,'Music analysis source '+(i+1))+'</li>').join('')+'</ul>';
 $('detail').showModal();
}
$('rows').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openDetails(idMap.get(b.dataset.id))});
function csvCell(v){let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('export').onclick=()=>{const lines=[['Song','Artist','Chart year and rank','Primary BPM','Primary key','Primary time signature','Matched BPM','Matched key','Matched time signature','BPM status','Key status','Meter status','Documented key changes','Documented metre changes','Notes','Chart sources','Metadata sources','Analysis sources']];for(const {t,charts,mb,mk,mm} of filtered)lines.push([t.song,t.artist,charts.map(c=>c.year+' #'+c.rank).join('; '),t.primaryBpm,t.primaryKey,t.primaryMeter,mb.join('; '),mk.join('; '),mm.join('; '),t.bpmStatus,t.keyStatus,t.meterStatus,arr(t.documentedKeySequence).join(' → '),arr(t.documentedMeterSequence).join(' → '),t.analysisNotes,unique(charts.map(c=>c.url)).join('; '),arr(t.sourceUrls).join('; '),arr(t.analysisSources).join('; ')]);const blob=new Blob(['\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='music_explorer_results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('scopeText').textContent=DB.coverage.chart_entries.toLocaleString()+' year-end chart entries, representing '+DB.coverage.distinct_title_artist_pairs.toLocaleString()+' distinct song/artist combinations.';
$('aboutCoverage').textContent=DB.coverage.with_bpm+' songs with BPM, '+DB.coverage.with_key+' with key, '+DB.coverage.with_time_signature+' with time signature; '+DB.coverage.with_all_three+' have all three.';
update();
