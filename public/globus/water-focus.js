/* Geography focus: match the local, public-domain Natural Earth waterways
   with school nomenclature and compute a true geographic camera fit.
   Never fabricate a river course: if no reliable named feature exists,
   only the original point marker is shown. All coordinates are lon,lat. */
(function(){
'use strict';
const aliases={
 'Река Ганг':'Ganges','Нил':'Nile','Амазонка':'Amazonas','Миссисипи':'Mississippi','Волга':'Volga',
 'Енисей':'Yenisey','Река Замбези':'Zambezi','Река Муррей':'Murray',
 'Река Парана':'Parana','Река Маккензи':'Mackenzie','Янцзы':'Yangtze',
 'Хуанхэ':'Huang He','Обь':'Ob','Днепр':'Dnipro|Dnieper|Dnepr','Днестр':'Dniester',
 'Березина':'Byarezina|Berezina|Biarezina','Западная Двина':'Daugava','Припять':'Pripyat|Prypyat|Prypiat',
 'Неман':'Neman|Nemunas|Niemen|Nyoman','Вилия':'Neris|Vilia|Viliya','Западный Буг':'Bug|Western Bug|Zakhidnyi Buh','Сож':'Sozh',
 'Птичь':'Ptich','Свислочь':'Svisloch','Байкал':'Baikal',
 'Виктория':'Victoria','Верхнее':'Superior','Мичиган':'Michigan',
 'Гурон':'Huron','Эри':'Erie','Онтарио':'Ontario','Великие озёра':'Great Lakes',
 'Ладожское озеро':'Ladoga','Женевское озеро':'Geneva',
 'Озеро Титикака':'Titicaca','Озеро Эйр-Норт':'Eyre',
 'Нарочь':'Naroch','Освейское':'Osveya','Червоное':'Chervonoye|Chyrvonaye|Cervonoje|Chervonoe',
 'Браславские озёра':'Braslav','Вилейское водохранилище':'Vileyka|Vileyskoe|Vileyskoye',
 'Река Нигер':'Niger','Озеро Танганьика':'Lake Tanganyika','Озеро Чад':'Lake Chad',
 'Река Дарлинг':'Darling','Река Ориноко':'Orinoco','Река Юкон':'Yukon',
 'Большое Медвежье озеро':'Great Bear Lake','Большое Солёное озеро':'Great Salt Lake',
 'Дунай':'Danube','Лена':'Lena','Амур':'Amur',
 'Каспийское море':'Caspian Sea',
 'Каспийское море-озеро':'Caspian Sea'
};
function fold(s){
 return String(s||'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'')
  .replace(/ё/g,'е').replace(/['’\-–()]/g,' ').replace(/\b(the|river|lake|lakes|reservoir|rio|reka)\b/g,'')
  .replace(/[^a-zа-я0-9]+/g,' ').trim();
}
function shortLon(a,b){return ((b-a+540)%360)-180}
function offsetDistance(pt,ref){
 const dx=shortLon(ref.lon,pt[0])*Math.cos(ref.lat*Math.PI/180);
 return Math.hypot(dx,pt[1]-ref.lat);
}
function featureDistance(f,ref){
 let min=1e9;
 for(const path of f.paths||[]){
  for(let i=0;i<path.length;i+=Math.max(1,Math.floor(path.length/45))){
   min=Math.min(min,offsetDistance(path[i],ref));
  }
 }
 return min;
}
function lakeContains(feature,lon,lat){
 for(const ring of feature.paths||[]){
  if(ring.length<4)continue;
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[i],b=ring[j];
   if((a[1]>lat)!==(b[1]>lat) &&
      lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  if(inside)return true;
 }
 return false;
}
function documentedRiver(o){
 if(!o||! /^(Река|Приток)/.test(o.rawType||''))return null;
 const routes=[...(window.GLOBE_GLOBAL_RIVER_ROUTES?.rivers||[]),...(window.GLOBE_INTERMITTENT_WATER?.rivers||[])];
 return routes.find(f=>(f.rawName===o.rawName||f.aliases?.includes(o.rawName))&&f.paths?.[0]?.length>1)||null;
}
function documentedLake(o){
 if(!o||! /Озеро|Группа озёр|Море-озеро|Водохранилище/.test(o.rawType||''))return null;
 return window.GLOBE_INTERMITTENT_WATER?.lakes?.find(f=>f.rawName===o.rawName)||null;
}
function lakeGroup(o){
 return o?.rawType==="Группа озёр"?window.GLOBE_BELARUS_LAKE_GROUPS?.groups?.[o.rawName]||null:null;
}
function matching(o,global,regional){
 if(!o)return null;
 if(o.rawType==='Канал'){
  const f=regional?.canals?.find(feature=>feature.name===o.rawName);
  return f?{f,kind:'canals',source:'OpenStreetMap',distance:0}:null;
 }
 const kind=/Озеро|Группа озёр|Море-озеро|Водохранилище/.test(o.rawType||'')?'lakes':
  /Река|Приток/.test(o.rawType||'')?'rivers':null;
 if(!kind)return null;
 // A named lake group consists of separate actual water surfaces, not a
 // single gazetteer anchor or a park boundary. Never fall back to one lake.
 if(kind==='lakes'&&o.rawType==='Группа озёр'&&['Браславские озёра','Ушачские озёра'].includes(o.rawName)){
  const f=lakeGroup(o);
  return f?{f,kind,source:'OpenStreetMap',distance:0,lakeGroup:true}:null;
 }
 // Prefer a complete curated main channel to fragments matched by Natural
 // Earth name. Its optional regional camera endpoint does not clip the paint.
 if(kind==='rivers'){
  const f=regional?.sourcedRivers?.find(feature=>feature.rawName===o.rawName&&feature.paths?.[0]?.length>1);
  if(f)return {f,kind,source:'OpenStreetMap',distance:0};
  const documented=documentedRiver(o);
  if(documented)return {f:documented,kind,source:documented.sourceName||documented.sourceLabel||'documented',distance:0,documented:true};
 }
 // These offline 1:10m shorelines are structurally matched by exact school key.
 // They supersede the 1:50m sources and old schematic teaching ovals.
 if(kind==='lakes'){
  const detailed=documentedLake(o);
  if(detailed)return {f:detailed,kind,source:detailed.sourceLabel,distance:0};
 }
 const ref={lat:o.lat,lon:o.lon};
 const names=[o.rawName,...String(aliases[o.rawName]||'').split('|')].map(fold).filter(Boolean);
 const pools=[{source:'regional',data:regional},{source:'global',data:global}].filter(x=>x.data);
 let candidates=[];
 for(const pool of pools)for(const feature of pool.data[kind]||[]){
  if(!feature.paths?.length)continue;
  const fName=fold(feature.name),d=featureDistance(feature,ref);
  const byName=fName.length>1&&names.some(n=>fName===n||n.length>5&&(fName.startsWith(n+' ')||n.startsWith(fName+' ')));
  if(byName)candidates.push({f:feature,source:pool.source,d});
 }
 // An unnamed lake is accepted only when its ACTUAL polygon contains the
 // reference point. Selecting the nearest unnamed lake by distance alone
 // previously highlighted the wrong outline for Lake Chervonoye.
 if(kind==='lakes'&&!candidates.length&&regional){
  const exact=(regional.lakes||[]).filter(f=>f.paths?.length&&lakeContains(f,ref.lon,ref.lat));
  if(exact.length===1){
   return {kind,source:'regional',distance:0,f:{...exact[0],name:o.rawName}};
  }
 }
 if(!candidates.length)return null;
 const region=candidates.filter(c=>c.source==='regional');
 // Major rivers frequently cross borders: retain matching segments from
 // BOTH Natural Earth datasets, including those outside the regional tile.
 const list=(kind==='rivers'?candidates:(region.length?region:candidates.filter(c=>c.source==='global'))).sort((a,b)=>a.d-b.d);
 const nearest=list[0];
 if(nearest.d>12&&nearest.source!=='regional')return null;
 if(kind==='lakes')return {f:nearest.f,kind,source:nearest.source,distance:nearest.d};
 // A named river frequently consists of MANY vector segments. Previously
 // selecting only the nearest segment highlighted a tiny fragment (e.g. Nile).
 // Merge all source-identified stretches, never join them with fake lines.
 const chosen=list.filter(c=>c.d<36);
 return {kind,source:nearest.source,distance:nearest.d,
  f:{name:nearest.f.name||o.rawName,rank:Math.min(...chosen.map(c=>c.f.rank??5)),
   paths:chosen.flatMap(c=>c.f.paths)}};
}
function boundsFromPaths(paths,ref){
 const pts=[];
 for(const arr of paths||[])for(const p of arr){
  if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))continue;
  pts.push([ref.lon+shortLon(ref.lon,p[0]),p[1]]);
 }
 if(!pts.length)return null;
 let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
 for(const [lon,lat] of pts){
  if(lon<west)west=lon;if(lon>east)east=lon;
  if(lat<south)south=lat;if(lat>north)north=lat;
 }
 return {pts,west,east,south,north,lon:(west+east)/2,lat:(south+north)/2};
}
function focusFor(o,areas,global,regional,width,height,maxZoom=650){
 const ref={lat:o.lat,lon:o.lon};
 const hydro=matching(o,global,regional);
 const area=areas?.get?.(o.rawName,o)||null;
 // The source hydrology geometry has priority over the old schematic ellipse.
 let paths=null;
 if(hydro){
  const cut=hydro.f.focusToIndex, length=hydro.f.paths[0]?.length||0;
  paths=Number.isInteger(cut)&&cut>0&&cut<length-1
   ?[hydro.f.paths[0].slice(0,cut+1)]:hydro.f.paths;
 }
 else if(area)paths=area.rings.map(r=>r.map(([lat,lon])=>[lon,lat]));
 if(!paths)return null;
 const box=boundsFromPaths(paths,ref);
 if(!box)return null;
 const clat=box.lat*Math.PI/180,clon=box.lon,si=Math.sin(clat),co=Math.cos(clat);
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 const count=box.pts.length,step=hydro?.documented?1:Math.max(1,Math.floor(count/1500));
 for(let j=0;j<count;j+=step){
  const [lon,lat]=box.pts[j],phi=lat*Math.PI/180,d=shortLon(clon,lon)*Math.PI/180;
  const x=Math.cos(phi)*Math.sin(d),y=co*Math.sin(phi)-si*Math.cos(phi)*Math.cos(d);
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 const spanX=Math.max(.0001,right-left),spanY=Math.max(.0001,bottom-top);
 const unit=.445*Math.min(width||680,height||640),mw=Math.max(1,width||680),mh=Math.max(1,height||640);
 // 75% coverage of the map area (on the longest axis), not 75% of the Earth.
 const z=.75*Math.min(mw/(unit*spanX),mh/(unit*spanY));
 return {lon:clon*Math.PI/180,lat:Math.max(-1.45,Math.min(1.45,clat)),
  zoom:Math.max(1.05,Math.min(maxZoom,z)),hydro,area,spanX,spanY,bounds:box};
}
function draw(ctx,match,project,seconds,reducedMotion=false){
 if(!match?.f?.paths?.length)return;
 const isLake=match.kind==='lakes',phase=reducedMotion?0:Math.sin(seconds*4.2);
 const outer=match.lakeGroup?3.6+phase*.6:isLake?7.2+phase*1.25:8.5+phase*1.8;
 // Intermittent waters have true gaps in all three outline strokes. Butt
 // caps keep the dash spaces open even at the widest animated stroke.
 const intermittent=match.f.intermittent===true;
 ctx.save();ctx.lineCap=intermittent?'butt':'round';ctx.lineJoin='round';ctx.setLineDash(intermittent?[14,11]:[]);
 const parts=match.lakeGroup?match.f.lakes.flatMap(l=>l.polygons):(match.f.polygons||match.f.paths.map(r=>[r]));
 for(const rings of parts){
  ctx.beginPath();let visible=false;
  for(const line of rings){
  if(!line?.length)continue;
  let pen=false;
  for(const [lon,lat] of line){
   const p=project(lat*Math.PI/180,lon*Math.PI/180);
   if(p.vis<=.002){pen=false;continue;}
   if(!pen)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
   pen=true;visible=true;
  }
  if(isLake&&line.length>2){ // close only fully front-visible rings
   const first=project(line[0][1]*Math.PI/180,line[0][0]*Math.PI/180);
   if(pen&&first.vis>.002)ctx.closePath();
  }
  }
  if(!visible)continue;
  // A normally dry lake's boundary is shown without a permanent-water fill.
  if(isLake&&!intermittent){ctx.globalAlpha=.10+.035*(phase+1);ctx.fillStyle='#10ecff';ctx.fill('evenodd');}
  ctx.globalAlpha=.65;ctx.lineWidth=outer;ctx.strokeStyle='#071d43';ctx.stroke();
  ctx.globalAlpha=.94;ctx.lineWidth=match.lakeGroup?2.1+phase*.35:isLake?4+phase*.9:4.7+phase*1.2;
  ctx.strokeStyle=phase>=0?'#4ffff4':'#ffec69';ctx.stroke();
  ctx.globalAlpha=.95;ctx.lineWidth=1.3;ctx.strokeStyle='#fff';ctx.stroke();
 }
 ctx.restore();
}
window.GLOBE_WATER_FOCUS={aliases,fold,matching,lakeGroup,documentedRiver,documentedLake,focusFor,draw,boundsFromPaths};
})();