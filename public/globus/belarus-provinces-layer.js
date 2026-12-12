/* Grade 9 overlay; geometry is derived from the supplied atlas map, never from facts. */
(function(){
'use strict';
const rad=Math.PI/180,ids=['842','843','844','845','846'];
const facts=window.GLOBE_BELARUS_PROVINCE_FACTS||{};
const palette={'842':'#83c8ff','843':'#eec676','844':'#daabef','845':'#84d59f','846':'#ff9b94'};
const i18n={
 ru:{group:'Физико-географические провинции Беларуси',type:'Физико-географическая провинция',loading:'Загружаем контуры провинций…',failed:'Контуры провинций недоступны.',source:'Национальный атлас Беларуси, 2024, с. 208'},
 be:{group:'Фізіка-геаграфічныя правінцыі Беларусі',type:'Фізіка-геаграфічная правінцыя',loading:'Загружаем контуры правінцый…',failed:'Контуры правінцый недаступныя.',source:'Нацыянальны атлас Беларусі, 2024, с. 208'},
 en:{group:'Physical-geographical provinces of Belarus',type:'Physical-geographical province',loading:'Loading province outlines…',failed:'Province outlines are unavailable.',source:'National Atlas of Belarus, 2024, p. 208'}
};
const text=lang=>i18n[lang]||i18n.ru;
const get=id=>Object.hasOwn(facts.provinces||{},id)?facts.provinces[id]:null;
const localized=(values,lang)=>values?.[lang]||values?.ru||'';
function group(index,lang){
 return {id:index,name:text(lang).group,objects:ids.map(id=>{
  const r=get(id);return r?{id:'by-province-'+id,provinceId:id,group:index,rawName:r.names.ru,
   rawType:i18n.ru.type,name:localized(r.names,lang),type:text(lang).type,info:'',infoCode:''}:null;
 }).filter(Boolean)};
}
const visible=(grade,mode)=>grade===9&&mode==='physical';

function decode(payload,geo){
 if(payload?.type!=='FeatureCollection'||!Array.isArray(payload.features)||payload.features.length!==ids.length||!geo)
  throw Error('All five physical-geographic provinces are required');
 const shapes=new Map();
 for(const f of payload.features){
  const id=f?.properties?.id,g=f?.geometry;
  if(!ids.includes(id)||shapes.has(id)||!['Polygon','MultiPolygon'].includes(g?.type))
   throw Error('Unsupported or duplicate province');
  const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  if(!polys?.length)throw Error('Missing province vertices');
  const bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const p of polys){
   if(!p?.length)throw Error('Empty province polygon');
   for(const ring of p){
    if(!Array.isArray(ring)||ring.length<4||ring[0]?.[0]!==ring.at(-1)?.[0]||ring[0]?.[1]!==ring.at(-1)?.[1])
     throw Error('Open province ring');
    for(const q of ring){
     if(!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite)||q[0]<22||q[0]>34||q[1]<50||q[1]>58)
      throw Error('Province vertex is outside the expected coordinate range');
     bounds[0]=Math.min(bounds[0],q[0]);bounds[1]=Math.min(bounds[1],q[1]);
     bounds[2]=Math.max(bounds[2],q[0]);bounds[3]=Math.max(bounds[3],q[1]);
    }
   }
  }
  // The geodesy implementation uses clockwise exteriors for small polygons;
  // the source uses standard GeoJSON winding.
  const sphere={type:'MultiPolygon',coordinates:polys.map(p=>p.map(r=>r.slice().reverse()))};
  const area=geo.geoArea(sphere);
  if(!(area>0&&area<.02))throw Error('Invalid spherical winding for province '+id);
  const [west,south,east,north]=bounds,mid=[(east+west)/2,(north+south)/2];
  const anchor=f.properties.labelPoint;
  let interior=null,dist=Infinity;
  if(Array.isArray(anchor)&&anchor.length===2&&anchor.every(Number.isFinite)&&geo.geoContains(sphere,anchor))interior=anchor;
  if(!interior)for(let i=1;i<17;i++)for(let j=1;j<17;j++){
   const point=[west+(east-west)*i/17,south+(north-south)*j/17];
   const d=(Math.cos(mid[1]*rad)*(point[0]-mid[0]))**2+(point[1]-mid[1])**2;
   if(d<dist&&geo.geoContains(sphere,point)){dist=d;interior=point;}
  }
  // Bounds can contain a hole or fall between components. The checked label
  // point is optional; the outline and camera fit never rely on it.
  shapes.set(id,{sphere,bounds,interior});
 }
 return shapes;
}
function controls(root,getState,redraw,onGeometry){
 if(!root)return null;
 const doc=root.ownerDocument,geo=window.GlobeGeodesy;
 const label=doc.createElement('label'),input=doc.createElement('input'),title=doc.createElement('strong');
 input.type='checkbox';input.id='belarusProvincesToggle';label.className='legend-row';label.append(input,title);
 const key=doc.createElement('div'),note=doc.createElement('p');
 key.className='province-key';note.className='map-legend-note';note.setAttribute('role','status');
 let enabled=false,wording,shapes=new Map(),status='idle';
 const active=()=>{const {grade,mode}=getState();return enabled&&visible(grade,mode);};
 function sync(){
  const {grade,mode,lang}=getState(),words=text(lang);
  root.hidden=!visible(grade,mode);
  if(root.hidden)root.replaceChildren();
  else{
   if(!root.childNodes.length)root.append(label,key,note);
   if(wording!==lang){
    wording=lang;title.textContent=words.group;
    key.replaceChildren(...ids.map(id=>{
     const row=doc.createElement('div'),dot=doc.createElement('i'),caption=doc.createElement('span');
     row.className='legend-row';dot.className='legend-mark tectonic-dot';dot.style.background=palette[id];
     dot.setAttribute('aria-hidden','true');caption.textContent=localized(get(id)?.names,lang);row.append(dot,caption);return row;
    }));
   }
   input.checked=enabled;
   key.hidden=!enabled||status!=='ready';
   note.hidden=!enabled||status==='ready';
   note.textContent=status==='error'?words.failed:words.loading;
  }
  root.dataset.active=String(active());
  root.dataset.provinceStatus=status;
  if(grade===9&&status==='idle'){
   status='loading';
   fetch('./belarus-provinces.json').then(r=>{if(!r.ok)throw Error('Province atlas geometry: '+r.status);return r.json();})
    .then(data=>{shapes=decode(data,geo);status='ready';sync();onGeometry?.();redraw();})
    .catch(()=>{status='error';sync();redraw();});
  }
 }
 input.addEventListener('change',()=>{enabled=input.checked;sync();redraw();});
 function select(){enabled=true;sync();redraw();}
 function focus(id,w,h){
  const bounds=shapes.get(id)?.bounds;
  if(!bounds||!w||!h)return null;
  const [west,south,east,north]=bounds,lat=(south+north)*rad/2;
  const spanX=Math.max(.002,(east-west)*rad*Math.cos(lat)),spanY=Math.max(.002,(north-south)*rad);
  return {lon:(west+east)*rad/2,lat,zoom:Math.min(150,Math.max(1,.69*Math.min(w/spanX,h/spanY)/(.445*Math.min(w,h))))};
 }
 function projection(w,h,zoom,lon,lat){
  return geo.geoOrthographic().translate([w/2,h/2]).scale(Math.min(w,h)*.445*zoom)
   .rotate([-lon/rad,-lat/rad]).clipAngle(90).precision(.5);
 }
 function draw(ctx,w,h,zoom,lon,lat,selected){
  if(!active()||!shapes.size)return {count:0,label:null};
  const proj=projection(w,h,zoom,lon,lat),path=geo.geoPath(proj,ctx);
  const ordered=[...shapes.entries()].sort(([a],[b])=>Number(a===selected)-Number(b===selected));
  ctx.save();ctx.lineJoin='round';
  for(const [id,r] of ordered){
   const current=id===selected;
   ctx.beginPath();path(r.sphere);
   ctx.fillStyle=palette[id];ctx.globalAlpha=current ? .34 : .17;ctx.fill('evenodd');
   ctx.globalAlpha=current?1:.72;ctx.strokeStyle='#20354b';ctx.lineWidth=current?4:2.5;ctx.stroke();
   ctx.strokeStyle=palette[id];ctx.lineWidth=current?2.45:1.35;ctx.stroke();
  }
  ctx.restore();
  return {count:shapes.size,selected:shapes.has(selected)?selected:null};
 }
 function labelPoint(id,project,w,h){
  if(!active())return null;
  const p=shapes.get(id)?.interior;
  if(!p)return null;
  const q=project(p[1]*rad,p[0]*rad);
  return q.vis>.01&&q.x>=0&&q.x<=w&&q.y>=0&&q.y<=h?q:null;
 }
 function hit(x,y,w,h,zoom,lon,lat,current){
  if(!active()||!shapes.size||Math.hypot(x-w/2,y-h/2)>=Math.min(w,h)*.445*zoom)return null;
  const coord=projection(w,h,zoom,lon,lat).invert([x,y]);
  if(!coord?.every(Number.isFinite))return null;
  const matches=[...shapes.entries()].filter(([,r])=>geo.geoContains(r.sphere,coord)).map(([id])=>id);
  return matches.includes(current)?current:matches[0]||null;
 }
 return {sync,select,focus,draw,labelPoint,hit};
}
window.GLOBE_BELARUS_PROVINCES={text,get,group,visible,decode,controls,localized};
})();
