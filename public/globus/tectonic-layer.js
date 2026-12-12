/* Grade-scoped orthographic overlay. Source geometry: Hasterok et al.
   (2022), CC BY 4.0; see docs/TECTONIC_LAYER.md. */
(function(){
'use strict';
const geo=typeof GlobeGeodesy==='undefined'?null:GlobeGeodesy;
const rad=Math.PI/180;
const names={
 'Евразийская литосферная плита':{kind:'plates',color:'#46abff',view:[77,42,1.55],labels:[[66,49],[103,46],[42,48]]},
 'Тихоокеанская литосферная плита':{kind:'plates',color:'#52ceb1',view:[-161,2,1.55],labels:[[-151,3],[-167,24],[165,-18]]},
 'Тихоокеанский складчатый пояс':{kind:'belts',color:'#ff9d59',view:[-165,13,1.25],labels:[[-75,-17],[-119,43],[142,40],[-146,58],[-69,-60]]},
 'Альпийско-Гималайский складчатый пояс':{kind:'belts',color:'#e4a0ff',view:[58,27,1.75],labels:[[83,29],[27,39],[50,32],[94,24]]},
 'Урало-Монгольский складчатый пояс':{kind:'belts',color:'#ffe16a',view:[82,45,2.1],labels:[[77,46],[60,54],[95,45]]}
};
const texts={
 ru:{title:'Тектоническое строение Земли',plates:'Литосферные плиты',boundaries:'Границы плит',belts:'Складчатые пояса',source:'Геометрия: Hasterok и др. (2022), CC BY 4.0',note:'Пояса показаны по выбранным орогенным провинциям; отдельные дуги и области имеют другой тип в исходной модели. Поверните глобус, чтобы увидеть обратную сторону.',plateFact:'Площадной контур литосферной плиты по научной модели Hasterok и др. (2022), обобщённый для учебного глобуса.',beltFact:'Учебное обобщение из выбранных орогенных провинций научной модели. Цветные участки не являются точной геологической границей пояса.',platform:'Платформа обозначена точкой-ориентиром: её границы нельзя подменять границами литосферной плиты.',error:'Геометрию тектонического слоя не удалось загрузить.'},
 be:{title:'Тэктанічная будова Зямлі',plates:'Літасферныя пліты',boundaries:'Межы пліт',belts:'Складкавыя паясы',source:'Геаметрыя: Hasterok і інш. (2022), CC BY 4.0',note:'Паясы паказаны па выбраных арагенных правінцыях; асобныя дугі і вобласці маюць іншы тып у зыходнай мадэлі. Павярніце глобус, каб убачыць зваротны бок.',plateFact:'Плошчавы контур літасфернай пліты паводле навуковай мадэлі Hasterok і інш. (2022), абагульнены для вучэбнага глобуса.',beltFact:'Вучэбнае абагульненне выбраных арагенных правінцый. Каляровыя ўчасткі не з’яўляюцца дакладнай геалагічнай мяжой пояса.',platform:'Платформа пазначана кропкай-арыенцірам: яе межы нельга падмяняць межамі літасфернай пліты.',error:'Не ўдалося загрузіць геаметрыю тэктанічнага слоя.'},
 en:{title:'Tectonic structure of Earth',plates:'Lithospheric plates',boundaries:'Plate boundaries',belts:'Fold belts',source:'Geometry: Hasterok et al. (2022), CC BY 4.0',note:'Belts show selected orogenic provinces. Some arcs and areas are classified differently in the source model. Rotate the globe to see the other hemisphere.',plateFact:'Scientific lithospheric plate outline from Hasterok et al. (2022), generalized for the classroom globe.',beltFact:'Classroom grouping of selected scientific orogenic provinces. Colored components are not exact geological boundaries of the belt.',platform:'The platform is a reference point. Its boundaries must not be substituted by plate boundaries.',error:'The tectonic geometry could not be loaded.'}
};
const platformOutline={ru:'Опубликованный контур геологической платформы по модели Hasterok и др. (2022).',be:'Апублікаваны контур геалагічнай платформы паводле мадэлі Hasterok і інш. (2022).',en:'Published geological platform outline from Hasterok et al. (2022).'};
const datasetURL='https://zenodo.org/records/6586972';
const paperURL='https://doi.org/10.1016/j.earscirev.2022.104069';
const forbiddenGrades=new Set([6,8]);
const categories={plates:'Литосферная плита',belts:'Складчатый пояс',platformLabels:'Платформа'};
const categoryTitles={
 ru:{plates:'Литосферные плиты',belts:'Складчатые пояса',platformLabels:'Платформы'},
 be:{plates:'Літасферныя пліты',belts:'Складкавыя паясы',platformLabels:'Платформы'},
 en:{plates:'Lithospheric plates',belts:'Fold belts',platformLabels:'Platforms'}
};
const catalogueTypes=new Set([...Object.values(categories),'Микроплита']);
function category(name,type){
 return names[name]?.kind||(type==='Микроплита'?'plates':Object.keys(categories).find(k=>categories[k]===type))||null;
}
const schoolPlates={Eurasian:'Евразийская литосферная плита',Pacific:'Тихоокеанская литосферная плита'};
const contextColors={major:'#a2d8fa',micro:'#e7b6ff',platform:'#ffe4a0'};
const platformType='Платформа';
const selectedColor='#ffad55',selectedAlpha=.30;
const microMinZoom=2.6;
const platformSwitchName={ru:'Геологические платформы',be:'Геалагічныя платформы',en:'Geological platforms'};
const platformCaveat={
 ru:'Закрашенные области показывают опубликованные геологические контуры. Подписи без заливки привязаны к внутренним геологическим участкам, а не к границам платформ.',
 be:'Зафарбаваныя вобласці паказваюць апублікаваныя геалагічныя контуры. Подпісы без заліўкі прывязаны да ўнутраных геалагічных участкаў, а не да межаў платформаў.',
 en:'Shaded areas show published geological outlines. Unshaded labels use interior geological reference points, not platform boundaries.'
};
function available(grade,catalog){
 if(forbiddenGrades.has(grade))return false;
 const rows=catalog?.[grade]?.flatMap(([,s])=>s.split(';'))||[];
 return rows.some(row=>{
  const [name,,,type]=row.split('|');
  return has(name)||catalogueTypes.has(type);
 });
}
const wording=lang=>texts[lang]||texts.ru;
function has(name){return Object.hasOwn(names,name);}
function focus(name){
 const v=names[name]?.view;
 return v?{lon:v[0]*rad,lat:v[1]*rad,zoom:v[2]}:null;
}
function hasKind(payload,type){return payload&&payload.type===type&&Array.isArray(payload.coordinates);}
function sphericalPolygon(polygon){
 return {...polygon,coordinates:polygon.coordinates.map(poly=>poly.map(ring=>ring.slice().reverse()))};
}
function platformReferences(payload){
 const result=new Map();
 for(const [name,record] of Object.entries(payload?.referenceAnchors||{})){
  if(!record.sourceUnit||!Number.isInteger(record.sourceId)||!record.points?.length||
   !record.points.every(q=>q.length===2&&q.every(Number.isFinite)&&Math.abs(q[0])<=180&&Math.abs(q[1])<=90))
   throw Error('Invalid platform reference anchor: '+name);
  result.set(name,record.points);
 }
 return result;
}
function decodePlatforms(payload){
 if(!geo||!Array.isArray(payload?.platforms))throw Error('Missing platform geometry');
 const ids=new Set(),names={ru:new Set(),be:new Set(),en:new Set()};
 return payload.platforms.map(record=>{
  if(!record.id||ids.has(record.id)||!hasKind(record.geometry,'MultiPolygon')||
     !record.geometry.coordinates.length||!record.points?.length)throw Error('Invalid platform geometry');
  ids.add(record.id);
  for(const [language,seen] of Object.entries(names)){
   const name=record.labels?.[language];
   if(!name||seen.has(name))throw Error('Invalid platform name');
   seen.add(name);
  }
  const geometry=sphericalPolygon(record.geometry), area=geo.geoArea(geometry);
  if(!(area>0&&area<2*Math.PI)||!record.points.every(q=>q.length===2&&q.every(Number.isFinite)&&
      Math.abs(q[0])<=180&&Math.abs(q[1])<=90&&geo.geoContains(geometry,q)))
   throw Error('Platform label anchor must be inside its outline');
  return {...record,geometry};
 });
}
function decode(payload){
 if(!payload||payload.levels?.length!==3)throw Error('Three levels of tectonic detail required');
 for(const level of payload.levels){
  if(!hasKind(level.boundaries,'MultiLineString')||!level.boundaries.coordinates.length)throw Error('Tectonic boundaries missing');
  for(const name of Object.keys(names))if(!hasKind(level.objects?.[name],'MultiPolygon')||!level.objects[name].coordinates.length)throw Error('Tectonic object missing: '+name);
 }
 // RFC GeoJSON is stored exterior-CCW; D3's spherical streaming convention
 // uses the opposite winding for polygons smaller than a hemisphere.
 return {...payload,levels:payload.levels.map(l=>({...l,objects:Object.fromEntries(
  Object.entries(l.objects).map(([name,g])=>[name,sphericalPolygon(g)])
 )}))};
}
function decodeLabels(payload){
 const records=payload?.labels;
 if(!Array.isArray(records)||records.length!==70)throw Error('70 tectonic labels required');
 const ids=new Set(),translations={ru:new Set(),be:new Set(),en:new Set()};
 const groups={major:[],micro:[]};
 for(const item of records){
  if(!item.id||ids.has(item.id)||!item.points?.length||!(item.steradians>0))throw Error('Invalid plate label key');
  ids.add(item.id);
  for(const l of Object.keys(translations)){
   const v=item.labels?.[l];if(!v||translations[l].has(v))throw Error('Duplicate or missing plate label');
   translations[l].add(v);
  }
  if(!item.points.every(q=>q.length===2&&Number.isFinite(q[0])&&Number.isFinite(q[1])&&Math.abs(q[0])<=180&&Math.abs(q[1])<=90))throw Error('Invalid coordinates for '+item.id);
  if(item.type==='rigid plate')groups.major.push(item);
  else if(item.type==='microplate')groups.micro.push(item);
  else throw Error('A deformation zone is not a displayed plate');
 }
 if(groups.major.length!==16||groups.micro.length!==54)throw Error('Wrong rigid/microplate counts');
 for(const list of Object.values(groups))list.sort((a,b)=>b.steradians-a.steradians);
 return groups;
}
function decodeSelection(payload,labels){
 const records=[...labels.major,...labels.micro],rows=payload?.plates||{};
 if(Object.keys(rows).length!==records.length)throw Error('Missing selectable tectonic plates');
 return Object.fromEntries(records.map(({id,points})=>{
  if(!hasKind(rows[id],'MultiPolygon'))throw Error('Missing tectonic shape: '+id);
  const geometry=sphericalPolygon(rows[id]),area=geo.geoArea(geometry);
  if(!(area>0&&area<2*Math.PI)||!points.some(p=>geo.geoContains(geometry,p)))
   throw Error('Invalid tectonic shape or anchor: '+id);
  return [id,geometry];
 }));
}
function indexFor(zoom){return zoom<microMinZoom?0:zoom<6?1:2;}
function frontLabel(anchor,p,w,h,zoom,lon,lat){
 const phi=anchor[1]*rad,delta=anchor[0]*rad-lon;
 const visibility=Math.sin(phi)*Math.sin(lat)+Math.cos(phi)*Math.cos(lat)*Math.cos(delta);
 if(visibility<=.08)return null;
 const q=p(anchor),r=Math.min(w,h)*.445*zoom;
 return q&&q[0]>9&&q[0]<w-9&&q[1]>9&&q[1]<h-9&&Math.hypot(q[0]-w/2,q[1]-h/2)<=r?q:null;
}
function projection(w,h,zoom,lon,lat){
 if(!geo)return null;
 return geo.geoOrthographic().translate([w/2,h/2]).scale(Math.min(w,h)*.445*zoom)
  .rotate([-lon/rad,-lat/rad]).clipAngle(90).precision(.5);
}
function outline(geometry){
 const lines=[];
 for(const poly of geometry.coordinates)for(const ring of poly){
  let current=[];
  for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   // A seam cut exists in a planar encoding, not in the real layer.
   const cut=Math.abs(a[0])>179.999&&Math.abs(b[0])>179.999&&Math.abs(a[0]-b[0])<.001;
   const pole=Math.abs(a[1])>89.999&&Math.abs(b[1])>89.999&&Math.abs(a[1]-b[1])<.001;
   if(cut||pole){
    if(current.length>1)lines.push(current);
    current=[];continue;
   }
   if(!current.length)current.push(a);
   current.push(b);
  }
  if(current.length>1)lines.push(current);
 }
 return {type:'MultiLineString',coordinates:lines};
}
function atPoint(x,y,w,h,zoom,p){
 const r=Math.min(w,h)*.445*zoom;
 return p&&Math.hypot(x-w/2,y-h/2)<=r?p.invert([x,y]):null;
}
function viewportLabel(ctx,p,text,color,w,h,boxes,pointBoxes=[],centered=false){
 const width=Math.min(w-14,ctx.measureText(text).width+14),height=21;
 if(width<32)return false;
 const clampX=x=>Math.max(6,Math.min(w-width-6,x));
 const x0=p[0]-width/2;
 const clashes=(b,x,y)=>x<b[0]+b[2]+2&&x+width+2>b[0]&&y<b[1]+b[3]+2&&y+height+2>b[1];
 for(const shift of centered?[0]:[0,-19,19])for(const y of centered?[p[1]-height/2]:[p[1]-height-11,p[1]+11]){
  const x=centered?x0:clampX(x0+shift);
  if(centered&&(x<5||x+width>w-5))continue;
  if(y<5||y+height>h-5||boxes.some(b=>clashes(b,x,y))||pointBoxes.some(b=>clashes(b,x,y)))continue;
  ctx.fillStyle='#132742ed';ctx.strokeStyle=color;ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(x,y,width,height,5);ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillText(text,x+7,y+height/2,width-14);
  boxes.push([x,y,width,height]);return true;
 }
 return false;
}
function controls(root,getState,redraw,nameOf,onCatalogLoad){
 const enabled={plates:true,boundaries:true,belts:true,platformLabels:true};
 const visible=()=>{const s=getState();return s.mode==='physical'&&s.allowed&&(s.grade!==7||Boolean(s.category));};
 const inScope=k=>{
  const s=getState();
  return s.grade!==7||s.category===(k==='boundaries'?'plates':k);
 };
 const active=k=>inScope(k)&&enabled[k];
 const h=document.createElement('strong'),about=document.createElement('p'),credit=document.createElement('a'),paper=document.createElement('a'),note=document.createElement('p');
 about.className='map-legend-note';note.className='map-legend-note';note.setAttribute('role','status');
 credit.href=datasetURL;credit.target='_blank';credit.rel='noopener';paper.href=paperURL;paper.target='_blank';paper.rel='noopener';paper.textContent=' DOI: 10.1016/j.earscirev.2022.104069';about.append(credit,document.createElement('br'),paper);
 const options=document.createElement('div'),key=document.createElement('div');key.className='tectonic-key';
 const inputs={};
 for(const k of Object.keys(enabled)){
  const input=document.createElement('input');input.type='checkbox';input.id='tectonic-'+k;input.checked=true;
  const label=document.createElement('label'),caption=document.createElement('span');label.className='legend-row';
  label.append(input,caption);options.append(label);
  inputs[k]={input,caption,label};
  input.addEventListener('change',()=>{enabled[k]=input.checked;if(error){error=false;load();}sync();redraw();});
 }
 let data=null,contextLabels=null,plateGeometry={},catalogByLanguage=new Map(),platformGeometry=[],referenceAnchors=new Map(),loading=false,error=false,lang='',edgeCache=new WeakMap(),anchorCache=new WeakMap(),labelsCache=[];
 function load(){
  if(data||loading||!geo)return;
  loading=true;error=false;
  const loadJSON=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.json();});
  Promise.all([loadJSON('./tectonic-geometry.json').then(decode),loadJSON('./tectonic-labels.json').then(decodeLabels),
   loadJSON('./tectonic-platforms.json').then(raw=>({outlines:decodePlatforms(raw),references:platformReferences(raw)})),
   loadJSON('./tectonic-selection.json')])
   .then(([geometry,labels,platforms,plates])=>{
    plateGeometry=decodeSelection(plates,labels);data=geometry;contextLabels=labels;platformGeometry=platforms.outlines;
    referenceAnchors=platforms.references;sync();onCatalogLoad?.();redraw();
   }).catch(e=>{
   error=true;console.warn(e);sync(false);redraw();
  }).finally(()=>{loading=false;});
 }
 function sync(allowLoad=true){
  const show=visible();root.hidden=!show;
  if(!show){if(root.childNodes.length)root.replaceChildren();return;}
  if(!h.isConnected)root.append(h,options,key,about,note);
  if(allowLoad&&!error)load();
  const next=getState().lang||'ru',d=wording(next);
  root.dataset.tectonicStatus=data?'ready':error||!geo?'error':'loading';
  about.title=paperURL;
  const hasPlatforms=Boolean(getState().platforms?.length||platformGeometry.length);
  for(const k of Object.keys(inputs))inputs[k].label.hidden=!inScope(k)||(k==='platformLabels'&&!hasPlatforms);
  note.textContent=error||!geo?d.error:d.note+(hasPlatforms?' '+platformCaveat[next]:'');
  if(next!==lang){
   lang=next;h.textContent=d.title;credit.textContent=d.source;
   labelsCache=Object.keys(names).map(n=>[n,nameOf(n,next)]);
   for(const k of Object.keys(inputs))inputs[k].caption.textContent=k==='platformLabels'?platformSwitchName[next]:d[k];
  }
  const keyState=next+'|'+Object.keys(enabled).map(active).join('|');
  if(key.dataset.state!==keyState){
   key.dataset.state=keyState;
   key.replaceChildren(...labelsCache.filter(([n])=>active(names[n].kind)).map(([n,label])=>{
    const row=document.createElement('div'),dot=document.createElement('i'),text=document.createElement('span');
    row.className='legend-row';dot.className='legend-mark tectonic-dot';dot.style.background=names[n].color;
    dot.setAttribute('aria-hidden','true');text.textContent=label;row.append(dot,text);return row;
   }));
  }
 }
 function levelFor(zoom){return data?.levels[indexFor(zoom)];}
 function select(name,willBePhysical,rawType){
  const k=category(name,rawType);
  if(!k||!willBePhysical||!getState().allowed)return;
  enabled[k]=true;inputs[k].input.checked=true;sync();redraw();
 }
 function entries(langNow){
  if(!data)return [];
  if(catalogByLanguage.has(langNow))return catalogByLanguage.get(langNow);
  const rows=[
   ...[...contextLabels.major,...contextLabels.micro].filter(r=>!schoolPlates[r.name]).map(r=>({
    id:'plate:'+r.id,name:r.labels[langNow],rawName:r.labels.ru,
    rawType:r.type==='microplate'?'Микроплита':'Литосферная плита',points:r.points,
    zoom:Math.max(r.type==='microplate'?microMinZoom:1.55,Math.min(16,.95/Math.sqrt(r.steradians))),
    record:r
   })),
   ...platformGeometry.map(r=>({
    id:'platform:'+r.id,name:r.labels[langNow],rawName:r.labels.ru,rawType:platformType,
    points:r.points,zoom:4.5,record:r
   }))
  ];
  catalogByLanguage.set(langNow,rows);return rows;
 }
 function entryFocus(o){
  if(o?.tectonicEntry){
   const {zoom,points}=o.tectonicEntry, shape=entryGeometry(o.tectonicEntry);
   const p=points.find(q=>shape&&geo.geoContains(shape,q))||points[0];
   return {lon:p[0]*rad,lat:p[1]*rad,zoom};
  }
  if(category(o?.rawName,o?.rawType)=== 'platformLabels'&&referenceAnchors.has(o.rawName)){
   const points=referenceAnchors.get(o.rawName);
   const p=points.reduce((best,q)=>Math.hypot(q[0]-o.lon,q[1]-o.lat)<Math.hypot(best[0]-o.lon,best[1]-o.lat)?q:best);
   return {lon:p[0]*rad,lat:p[1]*rad,zoom:2.6};
  }
  return null;
 }
 function entryGeometry(entry){
  return entry?.record.geometry||plateGeometry[entry?.record.id];
 }
 function draw(ctx,w,h,zoom,lon,lat,selected,entry){
  if(!visible()||!data)return {n:0,level:'',selected:'',labels:[]};
  const level=levelFor(zoom),p=projection(w,h,zoom,lon,lat),path=geo.geoPath(p,ctx);
  const state=getState(),allowedFeatures=state.structures;
  const items=Object.entries(level.objects).filter(([n])=>active(names[n].kind)&&(!allowedFeatures||allowedFeatures.has(n)));
  const mappedSchoolNames=new Set(items.map(([n])=>n));
  ctx.save();
  for(const [name,shape] of items){
   const palette=names[name],current=name===selected;
   if(current){
    ctx.beginPath();path(shape);ctx.fillStyle=selectedColor;
    ctx.globalAlpha=selectedAlpha;ctx.fill('evenodd');ctx.globalAlpha=1;
   }
   let edge=level.selectedBoundaries?.[name]||edgeCache.get(shape);if(!edge){edge=outline(shape);edgeCache.set(shape,edge);}
   ctx.beginPath();path(edge);ctx.strokeStyle=current?selectedColor:palette.color;ctx.lineWidth=current?2.7:palette.kind==='plates'?1.25:1.55;
   ctx.globalAlpha=current?1:.76;ctx.stroke();ctx.globalAlpha=1;
  }
  const selection=entryGeometry(entry),entryKind=entry&&category(entry.rawName,entry.rawType);
  if(active('platformLabels'))for(const {geometry} of platformGeometry){
   if(geometry===selection){
    ctx.beginPath();path(geometry);ctx.fillStyle=selectedColor;
    ctx.globalAlpha=selectedAlpha;ctx.fill('evenodd');ctx.globalAlpha=1;
   }
   ctx.globalAlpha=.88;
   let edge=edgeCache.get(geometry);if(!edge){edge=outline(geometry);edgeCache.set(geometry,edge);}
   ctx.beginPath();path(edge);ctx.strokeStyle=geometry===selection?selectedColor:contextColors.platform;ctx.lineWidth=geometry===selection?2.7:1.6;ctx.stroke();ctx.globalAlpha=1;
  }
  if(selection&&entryKind==='plates'&&active(entryKind)){
   ctx.beginPath();path(selection);ctx.fillStyle=selectedColor;ctx.globalAlpha=selectedAlpha;ctx.fill('evenodd');ctx.globalAlpha=1;
   let edge=edgeCache.get(selection);
   if(!edge){edge=outline(selection);edgeCache.set(selection,edge);}
   ctx.beginPath();path(edge);ctx.strokeStyle=selectedColor;ctx.lineWidth=2.7;ctx.stroke();
  }
  if(active('boundaries')){
   ctx.beginPath();path(level.boundaries);
   ctx.strokeStyle='#11233b';ctx.lineWidth=2.4;ctx.stroke();
   ctx.strokeStyle='#f9c2a8';ctx.lineWidth=1.1;ctx.stroke();
  }
  ctx.restore();
  function drawLabels(pointBoxes=[]){
  ctx.save();
  // Reserve the map header, controls and actual catalogue dots before placing
  // captions. The text pass happens after the geographic marker pass.
  const labelBoxes=[[0,0,Math.min(w*.53,220),100],[Math.max(0,w-58),0,58,224]];
  if(selected)labelBoxes.push([4,Math.max(0,h-86),Math.min(w*.77,540),86]);
  const records=[],seenKeys=new Set(),seenText=new Set();
  ctx.font='700 11px system-ui,"Segoe UI",sans-serif';ctx.textBaseline='middle';
  const langNow=getState().lang||'ru';
  function place(id,text,anchors,color,category,rawName=''){
   if(seenKeys.has(id)||seenText.has(text))return false;
   // Prefer not to mask catalogue dots. On a small, densely populated
   // globe, allow a label above dots if all close alternatives are blocked;
   // label-to-label and UI exclusion remain strict in both passes.
   for(const obstacles of [pointBoxes,[]])for(const anchor of anchors){
    const q=frontLabel(anchor,p,w,h,zoom,lon,lat);
    if(q&&viewportLabel(ctx,q,text,color,w,h,labelBoxes,obstacles,category==='platform-outline')){
     seenKeys.add(id);seenText.add(text);records.push({id,text,category,rawName});return true;
    }
   }
   return false;
  }
  function schoolLabel(name){
   const palette=names[name],shape=level.objects[name];
   if(!palette||!mappedSchoolNames.has(name)||!shape)return;
   let anchors=anchorCache.get(shape);
   if(!anchors){
    const candidate=[...palette.labels,...(data.selection?.belts?.[name]?.labelPoints||[])];
    anchors=candidate.filter(q=>geo.geoContains(shape,q));
    anchorCache.set(shape,anchors);
   }
   const paired=contextLabels.major.find(q=>schoolPlates[q.name]===name);
   if(paired)place(paired.id,nameOf(name,langNow),[...paired.points,...anchors],palette.color,'major',name);
   else place(name,nameOf(name,langNow),anchors,palette.color,'belt',name);
  }
  function platformLabel(o){
   const points=referenceAnchors.get(o.rawName)||[[o.lon,o.lat]];
   const distance=q=>Math.hypot(q[0]-o.lon,q[1]-o.lat);
   place('platform:'+o.rawName,o.name,points.slice().sort((a,b)=>distance(a)-distance(b)),contextColors.platform,'platform',o.rawName);
  }
  const platforms=state.platforms||[];
  if(names[selected])schoolLabel(selected);
  if(entry&&active(entryKind)){
   const r=entry.record,isPlatform=entryKind==='platformLabels';
   const kind=isPlatform?'platform-outline':entry.rawType==='Микроплита'?'micro':'major';
   place(entry.id,entry.name,r.points,contextColors[isPlatform?'platform':kind],kind,selected);
  }
  if(active('platformLabels')){
   const active=platforms.find(o=>o.rawName===selected);
   if(active)platformLabel(active);
  }
  if(active('plates'))for(const record of contextLabels.major){
   const mapped=schoolPlates[record.name];
   place(record.id,mapped?nameOf(mapped,langNow):(record.labels[langNow]||record.labels.ru),record.points,
    mapped?names[mapped].color:contextColors.major,'major',mapped);
  }
  for(const [name] of items)if(names[name].kind==='belts'&&name!==selected)schoolLabel(name);
  if(active('platformLabels'))for(const record of platformGeometry)
   place('platform:'+record.id,record.labels[langNow]||record.labels.ru,record.points,contextColors.platform,'platform-outline');
  if(active('plates')&&zoom>=microMinZoom)for(const record of contextLabels.micro)
   place(record.id,record.labels[langNow]||record.labels.ru,record.points,contextColors.micro,'micro');
  if(active('platformLabels'))for(const o of platforms)platformLabel(o);
  ctx.restore();
  return {n:items.length,level:String(indexFor(zoom)),selected:items.some(([n])=>n===selected)||(selection&&active(entryKind))?selected:'',
   fillAlpha:items.some(([n])=>n===selected)||(selection&&active(entryKind)) ? selectedAlpha : 0,
   labels:records.map(x=>x.text),records};
  }
  return {drawLabels};
 }
 function hit(x,y,w,h,zoom,lon,lat){
  if(!visible()||!data)return null;
  const point=atPoint(x,y,w,h,zoom,projection(w,h,zoom,lon,lat));if(!point)return null;
  const {objects}=levelFor(zoom), structures=getState().structures;
  for(const kind of ['belts','plates'])if(active(kind))
   for(const [name,g] of Object.entries(objects))if(names[name].kind===kind&&(!structures||structures.has(name))&&geo.geoContains(g,point))return name;
  return null;
 }
 return {sync,select,draw,hit,entries,entryFocus};
}
window.GLOBE_TECTONIC={controls,available,focus,has,wording,category,categoryTitles,platformOutline,decode,decodeLabels,decodeSelection,decodePlatforms,platformReferences,frontLabel,indexFor,projection,outline,atPoint,paperURL,microMinZoom};
})();
