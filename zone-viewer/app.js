'use strict';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d',{alpha:false});
let datasets=[],dataset='prealpha',datasetToken=0,catalog,zone,category='All',camera={x:0,y:0,scale:1},cw=0,ch=0,dpr=1,selected=null,loadToken=0;
let cache=new Map(),queue=[],pending=new Set(),active=0,frame=0,needed=new Set(),failed=new Set(),drag=null;
const sourceURL=file=>file;
const shownImage=item=>dataset==='ios'?($('referenceArt').checked?(item.referenceImage??-1):item.image):item.image;
function sceneryItems(){return zone.entities.filter(o=>o.kind==='Scenery'&&shownImage(o)>=0).sort((a,b)=>(a.y+(a.footprintHeight||1))-(b.y+(b.footprintHeight||1))||a.x-b.x);}
const datasetLabel=()=>({prealpha:'Prealpha',ios:'iOS',pc:'PC'}[dataset]||dataset);
const objectTitle=o=>o.label||o.poiName||o.instance||o.name.split('.').at(-1);
const colors={Entity:'#e0bc78',Scenery:'#7cb6ac',Effect:'#b292d2'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function screen(x,y){return [(x-camera.x)*camera.scale+cw/2,(y-camera.y)*camera.scale+ch/2];}
function world(x,y){return [(x-cw/2)/camera.scale+camera.x,(y-ch/2)/camera.scale+camera.y];}
function invalidate(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function resize(){const r=canvas.getBoundingClientRect();cw=r.width;ch=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);invalidate();}
function fit(){if(!zone)return;const [x0,y0,x1,y1]=zone.fitBounds||zone.bounds;camera.x=(x0+x1)*32;camera.y=(y0+y1)*32;camera.scale=Math.max(.002,Math.min((cw-65)/Math.max(64,(x1-x0)*64),(ch-85)/Math.max(64,(y1-y0)*64)));invalidate();}
function zoom(factor,x=cw/2,y=ch/2){const before=world(x,y);camera.scale=Math.max(.002,Math.min(6,camera.scale*factor));const after=world(x,y);camera.x+=before[0]-after[0];camera.y+=before[1]-after[1];invalidate();}
function bitmap(id,width){if(id<0)return null;const asset=catalog.assets[id];if(!asset)return null;const bucket=Math.min(2048,Math.max(32,2**Math.ceil(Math.log2(Math.max(1,width*dpr))))),key=dataset+':'+loadToken+':'+id+':'+bucket;needed.add(key);if(cache.has(key))return cache.get(key);if(!pending.has(key)&&!failed.has(key)){pending.add(key);queue.push({id,bucket,key,token:loadToken});}return null;}
async function pump(){while(active<16&&queue.length){const task=queue.shift();if(task.token!==loadToken||!needed.has(task.key)){pending.delete(task.key);continue;}active++;(async()=>{try{const a=catalog.assets[task.id],response=await fetch(sourceURL(a.file,a.dataset||dataset));if(!response.ok)throw Error('Missing image');const blob=await response.blob(),width=Math.min(a.w,task.bucket),height=Math.max(1,Math.round(a.h*width/a.w));const image=await createImageBitmap(blob,{resizeWidth:width,resizeHeight:height,resizeQuality:'high'});if(task.token===loadToken)cache.set(task.key,image);else image.close();}catch{if(task.token===loadToken)failed.add(task.key);}finally{active--;pending.delete(task.key);invalidate();pump();}})();}}
function visible(x,y,w,h){return x+w>=0&&y+h>=0&&x<=cw&&y<=ch;}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#12232c';ctx.fillRect(0,0,cw,ch);if(!zone)return;needed=new Set();const scale=camera.scale;ctx.imageSmoothingEnabled=scale<2;
if($('terrain').checked)for(const t of zone.placements){const [x,y]=screen(t.x*64,t.y*64),w=t.w*scale,h=t.h*scale;if(!visible(x,y,w,h))continue;const image=bitmap(shownImage(t),w);if(image)ctx.drawImage(image,x,y,w+.2,h+.2);else{const hash=[...t.name].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);ctx.fillStyle=dataset!=='prealpha'?`hsl(${170+hash%60},24%,${19+hash%15}%)`:((t.x+t.y)%8)?'#1c343d':'#203a43';ctx.fillRect(x,y,w+.2,h+.2);if(dataset!=='prealpha'){ctx.strokeStyle='#91b7bc45';ctx.lineWidth=.6;ctx.strokeRect(x,y,w,h);if(scale>.5&&w>100&&h>24){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#c2d9d9';ctx.font='11px Segoe UI';ctx.fillText(t.name,x+5,y+15);ctx.restore();}} }}
if($('scenery').checked)for(const o of sceneryItems()){ const a=catalog.assets[shownImage(o)],[x,y]=screen(o.x*64,o.y*64),w=a.w*scale,h=a.h*scale;if(!visible(x,y,w,h))continue;const image=bitmap(shownImage(o),w);if(image)ctx.drawImage(image,x,y,w,h);}
if($('regions').checked){zone.regionData.forEach((r,i)=>{ctx.fillStyle=`hsla(${i*67%360},65%,65%,.22)`;for(const [xx,yy] of r.cells){const [x,y]=screen(xx*64,yy*64),s=64*scale;if(visible(x,y,s,s))ctx.fillRect(x,y,s+.2,s+.2);}});}
if($('grid').checked){const step=scale>.7?1:scale>.15?4:16,[x0,y0]=world(0,0),[x1,y1]=world(cw,ch);ctx.strokeStyle='#b9dfd330';ctx.fillStyle='#d1e2d7aa';ctx.lineWidth=.7;ctx.font='11px Segoe UI';for(let x=Math.ceil(x0/64/step)*step;x<x1/64;x+=step){const [sx]=screen(x*64,0);ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,ch);ctx.stroke();ctx.fillText(x,sx+3,70);}for(let y=Math.ceil(y0/64/step)*step;y<y1/64;y+=step){const [,sy]=screen(0,y*64);ctx.beginPath();ctx.moveTo(0,sy);ctx.lineTo(cw,sy);ctx.stroke();ctx.fillText(y,6,sy-3);}}
if($('markers').checked)for(const o of zone.entities){const [x,y]=screen(o.x*64,o.y*64);if(!visible(x-5,y-5,10,10))continue;const prominent=o.label||selected?.item===o;ctx.fillStyle=colors[o.kind];ctx.strokeStyle='#142128';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,prominent?4:2.5,0,Math.PI*2);ctx.fill();ctx.stroke();if((scale>.18&&o.label)||selected?.item===o){ctx.font='12px Segoe UI';const title=objectTitle(o).slice(0,48),tw=ctx.measureText(title).width;ctx.fillStyle='#0c1b23de';ctx.fillRect(x+8,y-12,tw+10,20);ctx.fillStyle='#eee9d5';ctx.fillText(title,x+13,y+2);}}
if(selected){const t=selected.item,[x,y]=screen(t.x*64,t.y*64);ctx.strokeStyle='#f5d48a';ctx.lineWidth=2;if(selected.type==='Tile')ctx.strokeRect(x,y,t.w*scale,t.h*scale);else{ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.stroke();}}
$('zoomLevel').textContent=Math.round(scale*100)+'%';const complete=[...needed].filter(k=>cache.has(k)||failed.has(k)).length;$('loadState').textContent=complete<needed.size?`Loading artwork ${complete} / ${needed.size}`:failed.size?'Some artwork unavailable':dataset==='ios'&&$('referenceArt').checked?'Reference artwork ready':dataset!=='prealpha'?datasetLabel()+' artwork ready':'Artwork ready';pump();}
function renderZones(){const q=$('search').value.trim().toLowerCase(),list=catalog.zones.filter(z=>(category==='All'||z.category===category)&&z.name.toLowerCase().includes(q));$('zoneCount').textContent=list.length;const groups=['World','Towns','Dungeons & adventures','Development'];$('zoneList').innerHTML=groups.map(g=>{const rows=list.filter(z=>z.category===g);return rows.length?`<div class="group-title">${esc(g)} · ${rows.length}</div>`+rows.map(z=>`<button class="zone-button ${zone?.id===z.id?'active':''}" data-id="${z.id}"><strong>${esc(z.title)}</strong><small>${z.tiles.toLocaleString()} tiles · ${z.objects.toLocaleString()} objects${z.unresolved?' · incomplete':''}</small></button>`).join(''):'';}).join('')||'<p class="empty">No matching zones.</p>';}
function renderObjects(){if(!zone)return;const q=$('objectSearch').value.toLowerCase(),items=zone.entities.map((o,i)=>({...o,index:i})).filter(o=>(o.label+' '+o.name+' '+o.instance+' '+(o.poiName||'')).toLowerCase().includes(q));$('objectCount').textContent=items.length;$('objects').innerHTML=items.slice(0,300).map(o=>`<button class="object-button" data-index="${o.index}">${esc(objectTitle(o))}<small>${o.kind} · ${o.x}, ${o.y}</small></button>`).join('')+(items.length>300?'<p class="empty">Showing 300. Search to narrow the list.</p>':'')||'<p class="empty">No matching objects.</p>';}
async function openZone(id){
const token=++loadToken;
$('error').hidden=true;
$('loadState').textContent='Reading zone…';
$('detail').innerHTML='';
$('sourceDownload').innerHTML='';
selected=null;
try{
const data=await fetchData((dataset==='prealpha'?'data/':'data/'+dataset+'/')+id+'.json.gz');
if(token!==loadToken)return;
zone=data;
for(const image of cache.values())image.close();
cache.clear();failed.clear();queue=[];pending.clear();
$('title').textContent=zone.title;
$('breadcrumb').textContent=datasetLabel().toUpperCase()+' / '+zone.category.toUpperCase();
$('subtitle').textContent=zone.name;
$('mapStats').textContent=`${zone.tiles.toLocaleString()} tiles · ${zone.objects.toLocaleString()} objects · ${zone.regions} regions`;
$('objectSearch').value='';
$('sourceDownload').innerHTML=sourceButton(zone.source,'Download original zone record');
history.replaceState(null,'','#'+dataset+'/'+id);
renderZones();renderObjects();updateProvenance();fit();
}catch(e){if(token!==loadToken)return;$('error').hidden=false;$('error').textContent=e.message;}}
function select(item,type,pan=false){selected={item,type};if(pan){camera.x=item.x*64;camera.y=item.y*64;camera.scale=Math.max(camera.scale,.65);}const a=catalog.assets[shownImage(item)];const candidates=item.targets?.length?catalog.zones.filter(z=>item.targets.includes(z.id)):[];const title=item.label||item.poiName||item.instance||item.name;let html=`<h2>${esc(title)}</h2><p>${type==='Tile'?'Terrain tile':esc(item.kind)} · ${item.x}, ${item.y}</p>`;if(a)html+=`<a href="${sourceURL(a.file,a.dataset||dataset)}" target="_blank"><img src="${sourceURL(a.file,a.dataset||dataset)}" alt="${esc(a.original)}"></a>`;html+=`<dl><dt>Record</dt><dd>${esc(item.name)}</dd>${item.imagePath?`<dt>Texture referenced by this version</dt><dd>${esc(item.imagePath)}</dd>`:''}${a?`<dt>${a.dataset==='pc'?'Original PC texture':a.dataset==='ios'?'Decoded iOS texture':dataset==='ios'?'Reference artwork (prealpha)':'Texture'}</dt><dd>${esc(a.original)}</dd>${a.dataset==='ios'||a.dataset==='pc'?`<dt>Source format</dt><dd>${esc(a.format)} · ${a.blocks?`${a.blocks} verified blocks`:esc(a.archive||'original base.myp resource')}</dd><dt>Artwork provenance</dt><dd>${esc(a.provenance)}</dd>`:''}`:''}${a?.deliveryFormat?`<dt>Display copy</dt><dd>Full-resolution WebP · ${a.deliveryQuality==='lossless'?'lossless':'quality '+a.deliveryQuality}</dd>`:''}${item.heightImage>=0?`<dt>Height mask</dt><dd><a target="_blank" href="${sourceURL(catalog.assets[item.heightImage].file,catalog.assets[item.heightImage].dataset||dataset)}">Open height mask</a></dd>`:''}${item.kind==='Scenery'?`<dt>Appearance / state</dt><dd>${item.appearanceIndex??0} / ${item.state??0}</dd><dt>Scenery artwork</dt><dd>${a?esc(a.provenance||'Original extracted artwork'):esc(item.sceneryStatus||'Unavailable')}</dd>`:''}${item.instance?`<dt>Instance</dt><dd>${esc(item.instance)}</dd>`:''}${item.offset!==undefined?`<dt>Byte offset in zone</dt><dd>${item.offset}</dd>`:''}</dl>${sourceButton(item.source,"Download source record")}`;if(candidates.length)html+='<p>Referenced zones</p>'+candidates.map(z=>`<button data-zone="${z.id}">${esc(z.title)}</button>`).join('');if(item.label){const q=item.label.replace(/^Town of /i,'');const matches=catalog.zones.filter(z=>z.category!=='Development'&&z.id!==zone.id&&z.title.toLowerCase().includes(q.toLowerCase()));if(matches.length)html+='<p>Matching zone names</p>'+matches.slice(0,5).map(z=>`<button data-zone="${z.id}">${esc(z.title)}</button>`).join('');}$('detail').innerHTML=html;invalidate();}
canvas.addEventListener('pointerdown',e=>{canvas.focus();canvas.setPointerCapture(e.pointerId);drag={x:e.offsetX,y:e.offsetY,cx:camera.x,cy:camera.y,moved:false};});
canvas.addEventListener('pointermove',e=>{const [x,y]=world(e.offsetX,e.offsetY);$('coordinates').textContent=`X ${Math.floor(x/64)} · Y ${Math.floor(y/64)}`;if(drag){const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;camera.x=drag.cx-dx/camera.scale;camera.y=drag.cy-dy/camera.scale;invalidate();}});
canvas.addEventListener('pointerup',e=>{if(!drag)return;const wasMoved=drag.moved;drag=null;if(wasMoved||!zone)return;const [x,y]=world(e.offsetX,e.offsetY);if($('markers').checked){const nearest=zone.entities.map(o=>({o,d:Math.hypot(o.x*64-x,o.y*64-y)*camera.scale})).filter(o=>o.d<10).sort((a,b)=>a.d-b.d)[0];if(nearest){select(nearest.o,'Object');return;}}if($('scenery').checked){const sprite=sceneryItems().reverse().find(o=>{const a=catalog.assets[shownImage(o)];return x>=o.x*64&&x<o.x*64+a.w&&y>=o.y*64&&y<o.y*64+a.h;});if(sprite){select(sprite,'Object');return;}}if($('terrain').checked){const tile=[...zone.placements].reverse().find(t=>x>=t.x*64&&x<t.x*64+t.w&&y>=t.y*64&&y<t.y*64+t.h);if(tile)select(tile,'Tile');}});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY);},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.4);else if(e.key==='-')zoom(1/1.4);else if(e.key.toLowerCase()==='f')fit();else if(e.key.startsWith('Arrow')){e.preventDefault();camera.x+=(e.key==='ArrowRight'?100:e.key==='ArrowLeft'?-100:0)/camera.scale;camera.y+=(e.key==='ArrowDown'?100:e.key==='ArrowUp'?-100:0)/camera.scale;invalidate();}});
$('zoomIn').onclick=()=>zoom(1.5);$('zoomOut').onclick=()=>zoom(1/1.5);$('fit').onclick=fit;
for(const id of ['terrain','markers','scenery','regions','grid'])$(id).onchange=invalidate;
$('search').oninput=renderZones;$('objectSearch').oninput=renderObjects;
$('zoneList').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openZone(b.dataset.id);};$('filters').onclick=e=>{const b=e.target.closest('[data-category]');if(!b)return;category=b.dataset.category;for(const el of $('filters').children)el.classList.toggle('active',el===b);renderZones();};
$('objects').onclick=e=>{const b=e.target.closest('[data-index]');if(b)select(zone.entities[Number(b.dataset.index)],'Object',true);};$('detail').onclick=e=>{const b=e.target.closest('[data-zone]');if(b)openZone(b.dataset.zone);};
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('download').onclick=()=>{if(zone)download(new Blob([JSON.stringify({...zone,dataset,sourceFiles:catalog.sourceFiles,artworkMode:dataset==='ios'?($('referenceArt').checked?'prealpha-reference':'decoded-ios'):'original',assets:catalog.assets.filter((a,i)=>zone.placements.some(p=>p.image===i||p.referenceImage===i||p.heightImage===i)||zone.entities.some(p=>p.image===i||p.referenceImage===i)).map(a=>({...a,id:catalog.assets.indexOf(a)}))},null,2)],{type:'application/json'}),dataset+'_'+zone.title.replace(/[^\w-]+/g,'_')+'.json');};
$('snapshot').onclick=()=>canvas.toBlob(blob=>{if(blob)download(blob,(dataset+'_'+(zone?.title||'zone')).replace(/[^\w-]+/g,'_')+'.png');});$('help').onclick=()=>$('guide').showModal();$('closeHelp').onclick=()=>$('guide').close();
new ResizeObserver(resize).observe(canvas);

function updateProvenance(){
$('sceneryStatus').textContent=zone?(dataset!=='prealpha'?`${zone.scenerySprites||0} / ${zone.sceneryObjects||0}`:'Sprites'):'Sprites';
const ios=dataset==='ios',pc=dataset==='pc',reference=ios&&$('referenceArt').checked;
$('referenceControl').hidden=!ios;$('datasetNotice').hidden=dataset==='prealpha';
$('datasetNotice').textContent=pc?'Original PC artwork • PC game.myp with local delta.myp overrides; PNGs from the PC archives.':reference?'iOS zone data • Prealpha reference artwork. Images are matched by resource path; they are not verified iOS textures.':'Original iOS artwork • Terrain from ios.myp; scenery PNGs from the recovered iOS base.myp.';
}
$('referenceArt').onchange=()=>{updateProvenance();if(selected)select(selected.item,selected.type);invalidate();};
async function switchDataset(next,requestedId){
const token=++datasetToken,previous=zone;
loadToken++;zone=null;selected=null;queue=[];pending.clear();
for(const image of cache.values())image.close();
cache.clear();failed.clear();
$('detail').innerHTML='';$('sourceDownload').innerHTML='';
dataset=next;$('version').value=next;$('version').disabled=true;$('error').hidden=true;$('title').textContent='Loading '+datasetLabel()+'…';$('referenceArt').checked=false;
updateProvenance();invalidate();
try{
const config=datasets.find(d=>d.id===next);
if(!config?.available)throw Error('This version has not been indexed. Run its build script.');
const data=await fetchData(config.catalog);
if(token!==datasetToken)return;
catalog=data;category='All';$('search').value='';
for(const b of $('filters').children)b.classList.toggle('active',b.dataset.category==='All');
const match=catalog.zones.find(z=>z.id===(requestedId||previous?.id))||catalog.zones.find(z=>z.name===previous?.name)||catalog.zones.find(z=>z.category==='World')||catalog.zones[0];
renderZones();
if(!match)throw Error('No zones in this version');
await openZone(match.id);
}catch(e){if(token===datasetToken){$('error').hidden=false;$('error').textContent=e.message;}}
finally{if(token===datasetToken)$('version').disabled=false;}}
$('version').onchange=()=>switchDataset($('version').value);
(async()=>{try{const response=await fetch('datasets.json');if(!response.ok)throw Error('Restart the local viewer server to load version support.');datasets=await response.json();resize();const parts=location.hash.slice(1).split('/'),version=parts.length>1&&datasets.some(d=>d.id===parts[0])?parts[0]:'prealpha',id=parts.at(-1);await switchDataset(version,id);}catch(e){$('error').hidden=false;$('error').textContent=e.message;$('title').textContent='Could not open the atlas';}})();

// Static hosting support: gzip JSON and exact source-record downloads.
async function fetchData(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Could not load '+url+' ('+response.status+')');
  let bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes[0]===31&&bytes[1]===139){
    if(typeof DecompressionStream==='undefined')throw Error('Use a current browser with gzip decompression support.');
    bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function sourceButton(file,label){return `<button type="button" class="source-download" data-source-file="${esc(file)}">${label}</button>`;}
const sourceBundles=new Map();
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-source-file]');if(!button)return;
  const name=button.dataset.sourceFile,entry=catalog?.sourceFiles?.[name],label=button.textContent;
  if(!entry){$('error').hidden=false;$('error').textContent='Source record is not included.';return;}
  button.disabled=true;button.textContent='Preparing source…';
  try{
    let bundle=sourceBundles.get(entry.bundle);
    if(!bundle){bundle=await fetchData(entry.bundle);sourceBundles.set(entry.bundle,bundle);if(sourceBundles.size>8)sourceBundles.delete(sourceBundles.keys().next().value);}
    const encoded=bundle[entry.sha256];if(!encoded)throw Error('Source record missing from bundle');
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==entry.sha256)throw Error('Source record integrity check failed');
    download(new Blob([bytes],{type:'application/octet-stream'}),name.split('/').at(-1));
  }catch(error){$('error').hidden=false;$('error').textContent=error.message;}
  finally{button.disabled=false;button.textContent=label;}
});
