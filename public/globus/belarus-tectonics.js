/* Grade 9 reference layer. See docs/GRADE9_TECTONICS.md for geological scope. */
(function(){
'use strict';
const source='https://www.arcgis.com/home/item.html?id=91a4c886df2b4f5b9b692a1c03e3da44';
// Use the same class colors for area fill, outline, reference marker and legend.
const palette=Object.freeze({positive:'#df393b',negative:'#2672cf',transition:'#78818d'});
const colorNames={
 ru:{positive:'красный',negative:'синий',transition:'серый'},
 be:{positive:'чырвоны',negative:'сіні',transition:'шэры'},
 en:{positive:'red',negative:'blue',transition:'grey'}
};
const language={
 ru:{title:'Тектоническое строение Беларуси',positive:'Положительные структуры',negative:'Отрицательные структуры',transition:'Переходные структуры',level:'Геологический уровень',basement:'Кристаллический фундамент',point:'Точка привязки',note:'Границы структур недоступны.',source:'Источник: электронный атлас'},
 be:{title:'Тэктанічная будова Беларусі',positive:'Дадатныя структуры',negative:'Адмоўныя структуры',transition:'Пераходныя структуры',level:'Геалагічны ўзровень',basement:'Крышталічны фундамент',point:'Кропка прывязкі',note:'Межы структур недаступныя.',source:'Крыніца: электронны атлас'},
 en:{title:'Tectonic structure of Belarus',positive:'Uplifted structures',negative:'Depressed structures',transition:'Transitional structures',level:'Geological level',basement:'Crystalline basement',point:'Reference point',note:'Structure boundaries are unavailable.',source:'Source: electronic atlas'}
};
const text=lang=>language[lang]||language.ru;
const entries=[
 ['Украинский щит','Украінскі шчыт','Ukrainian Shield','positive',51.55,28.70,
  'На юге Беларуси находится северная окраина щита: здесь докембрийский фундамент подходит к поверхности.',
  'На поўдні Беларусі знаходзіцца паўночная ўскраіна шчыта: тут дакембрыйскі фундамент падыходзіць да паверхні.',
  'Southern Belarus includes the northern edge of this shield, where the Precambrian basement rises towards the surface.'],
 ['Белорусская антеклиза','Беларуская антэкліза','Belarusian Anteclise','positive',53.42,26.35,
  'Обширное поднятие кристаллического фундамента в западной и центральной части страны.',
  'Шырокае падняцце крышталічнага фундамента ў заходняй і цэнтральнай частках краіны.',
  'A broad rise of the crystalline basement in western and central Belarus.'],
 ['Воронежская антеклиза','Варонежская антэкліза','Voronezh Anteclise','positive',53.20,31.79,
  'Восточная Беларусь захватывает западную окраину этого крупного поднятия фундамента.',
  'Усходняя Беларусь ахоплівае заходнюю ўскраіну гэтага буйнога падняцця фундамента.',
  'Eastern Belarus includes the western margin of this large basement uplift.'],
 ['Оршанская впадина','Аршанская ўпадзіна','Orsha Depression','negative',54.70,29.95,
  'На северо-востоке страны кристаллический фундамент погружён под осадочный чехол.',
  'На паўночным усходзе краіны крышталічны фундамент апушчаны пад асадкавы чахол.',
  'In northeastern Belarus the crystalline basement lies deeper beneath the sedimentary cover.'],
 ['Подлясско-Брестская впадина','Падляска-Брэсцкая ўпадзіна','Podlasie–Brest Depression','negative',52.30,24.00,
  'На крайнем юго-западе Беларуси кристаллический фундамент погружён под осадочный чехол. Впадина продолжается на территорию Польши. На глобусе показан её фрагмент на юго-западе Беларуси.',
  'На крайнім паўднёвым захадзе Беларусі крышталічны фундамент апушчаны пад асадкавы чахол. Упадзіна працягваецца на тэрыторыю Польшчы. На глобусе паказаны яе фрагмент на паўднёвым захадзе Беларусі.',
  'In the far southwest of Belarus the crystalline basement lies beneath a sedimentary cover. The depression extends into Poland. The globe shows the portion in southwestern Belarus.'],
 ['Припятский прогиб','Прыпяцкі прагін','Pripyat Trough','negative',52.32,29.90,
  'Разломами ограничена глубокая структура юга Беларуси. Она развивалась в девоне; прогиб не совпадает с долиной реки Припять.',
  'Разломамі абмежавана глыбокая структура поўдня Беларусі. Яна развівалася ў дэвоне; прагін не супадае з далінай ракі Прыпяць.',
  'Faults bound this deep structure in southern Belarus. It developed in the Devonian and is not the valley of the Pripyat River.'],
 ['Жлобинская седловина','Жлобінская седлавіна','Zhlobin Saddle','transition',53.10,30.04,
  'Переходная структура между Оршанской впадиной и Припятским прогибом.',
  'Пераходная структура паміж Аршанскай упадзінай і Прыпяцкім прагінам.',
  'A transitional structure between the Orsha Depression and the Pripyat Trough.'],
 ['Полесская седловина','Палеская седлавіна','Polesie Saddle','transition',52.35,25.91,
  'На юго-западе Беларуси седловина разделяет Подлясско-Брестскую впадину и Припятский прогиб и соединяет Белорусскую антеклизу с Украинским щитом.',
  'На паўднёвым захадзе Беларусі седлавіна падзяляе Падляска-Брэсцкую ўпадзіну і Прыпяцкі прагін і злучае Беларускую антэклізу з Украінскім шчытом.',
  'It separates the Podlasie–Brest Depression from the Pripyat Trough and links the Belarusian Anteclise to the Ukrainian Shield.'],
 ['Микашевичско-Житковичский выступ','Мікашэвіцка-Жыткавіцкі выступ','Mikashevichi–Zhitkovichi Basement Uplift','positive',52.28,27.68,
  'Локальное поднятие у восточного края Полесской седловины: кристаллический фундамент залегает близко к поверхности.',
  'Лакальнае падняцце ля ўсходняга краю Палескай седлавіны: крышталічны фундамент залягае блізка да паверхні.',
  'A local uplift at the eastern edge of the Polesie Saddle, where the crystalline basement lies close to the surface.']
];
const records=new Map(entries.map(([ru,be,en,kind,lat,lon,dr,db,de])=>[ru,{
 kind,lat,lon,names:{ru,be,en},description:{ru:dr,be:db,en:de}
}]));
const localized=(m,lang)=>m[lang]||m.ru;
const get=name=>records.get(name);
const visible=(grade,mode)=>grade===9&&mode==='physical';
function marker(record,project,w,h){
 const p=project(record.lat*Math.PI/180,record.lon*Math.PI/180);
 return p.vis>.05&&p.x>=9&&p.x<=w-9&&p.y>=9&&p.y<=h-9?p:null;
}
function note(lang,outlined){return outlined?'':text(lang).note;}
function decode(payload,geo){
 if(payload?.type!=='FeatureCollection'||!Array.isArray(payload.features))throw Error('Missing regional tectonic feature collection');
 const map=new Map();
 for(const f of payload.features){
  const m=f?.properties,r=get(m?.name),g=f?.geometry;
  if(!r||map.has(m.name)||m.classification!==r.kind||m.level!=='crystalline basement'||
    !m.source||!m.year||!m.scale||!m.license||!m.dateRetrieved||!['Polygon','MultiPolygon'].includes(g?.type))
   throw Error('Unsupported or undocumented Belarus tectonic outline');
  const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  for(const p of polys){
   if(!p.length)throw Error('Empty tectonic polygon');
   for(const ring of p){
    if(ring.length<4||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1]||
     ring.some(q=>q.length!==2||!q.every(Number.isFinite)||Math.abs(q[0])>180||Math.abs(q[1])>90))
     throw Error('Invalid regional tectonic ring');
   }
  }
  const sphere={type:'MultiPolygon',coordinates:polys.map(p=>p.map(ring=>ring.slice().reverse()))};
  const area=geo.geoArea(sphere);
  if(!(area>0&&area<.04)||!geo.geoContains(sphere,[r.lon,r.lat]))throw Error('Invalid winding or reference point outside regional tectonic outline');
  const bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const [x,y] of sphere.coordinates.flat(2)){
   bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
   bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
  }
  map.set(m.name,{geometry:sphere,metadata:m,bounds});
 }
 return map;
}
function controls(root,getState,redraw,onGeometry){
 let enabled=false,wording,shapes=new Map(),requested=false;
 const geo=window.GlobeGeodesy;
 const label=document.createElement('label'),input=document.createElement('input'),title=document.createElement('strong');
 input.type='checkbox';input.id='belarusTectonicToggle';label.className='legend-row';label.append(input,title);
 const key=document.createElement('div'),note=document.createElement('p'),link=document.createElement('a');
 note.className='map-legend-note';link.href=source;link.target='_blank';link.rel='noopener';
 const active=()=>{const {grade,mode}=getState();return enabled&&visible(grade,mode);};
 function sync(){
  const {grade,mode,lang}=getState();
  root.hidden=!visible(grade,mode);
  if(root.hidden){root.replaceChildren();return;}
  if(!root.childNodes.length)root.append(label,key,note,link);
  if(wording!==lang){
   wording=lang;const d=text(lang),colors=colorNames[lang]||colorNames.ru;title.textContent=d.title;note.textContent=d.note;link.textContent=d.source;
   key.replaceChildren(...Object.entries(palette).map(([kind,color])=>{
    const row=document.createElement('div'),dot=document.createElement('i'),caption=document.createElement('span');
    row.className='legend-row';row.dataset.tectonicKind=kind;dot.className='legend-mark tectonic-dot';dot.style.background=color;
    dot.setAttribute('aria-hidden','true');caption.textContent=d[kind]+' ('+colors[kind]+')';row.append(dot,caption);return row;
   }));
  }
  input.checked=enabled;key.hidden=note.hidden=link.hidden=!enabled;
  note.hidden=!enabled||shapes.size===records.size;
  if(geo&&!requested){
   requested=true;
   fetch('./belarus-tectonic-geometry.json').then(r=>{if(!r.ok)throw Error('Regional tectonic layer: '+r.status);return r.json();})
    .then(p=>{shapes=decode(p,geo);sync();onGeometry?.();redraw();}).catch(error=>console.info(error));
  }
  root.dataset.active=String(enabled);
 }
 input.addEventListener('change',()=>{enabled=input.checked;sync();redraw();});
 function select(){enabled=true;sync();redraw();}
 function focus(name,w,h){
  const bounds=shapes.get(name)?.bounds;
  if(!bounds||!w||!h)return null;
  const [west,south,east,north]=bounds;
  const mid=(south+north)*Math.PI/360,scale=Math.min(w,h)*.445;
  const spanX=Math.max(.006,(east-west)*Math.PI/180*Math.cos(mid));
  const spanY=Math.max(.006,(north-south)*Math.PI/180);
  return {lon:(west+east)*Math.PI/360,lat:mid,zoom:Math.min(75,Math.max(14,.64*Math.min(w/spanX,h/spanY)/scale))};
 }
 function projection(w,h,zoom,lon,lat){
  return geo?.geoOrthographic().translate([w/2,h/2]).scale(Math.min(w,h)*.445*zoom)
   .rotate([-lon*180/Math.PI,-lat*180/Math.PI]).clipAngle(90).precision(.5);
 }
 function areas(ctx,w,h,zoom,lon,lat,selected){
  if(!active()||!shapes.size||!geo)return 0;
  const path=geo.geoPath(projection(w,h,zoom,lon,lat),ctx);
  const items=[...shapes.entries()].sort(([a],[b])=>Number(a===selected)-Number(b===selected));
  ctx.save();
  for(const [name,r] of items){
   const current=name===selected,color=palette[get(name).kind];
   ctx.beginPath();path(r.geometry);ctx.fillStyle=color;ctx.globalAlpha=current ? .48 : .30;ctx.fill('evenodd');
   ctx.globalAlpha=current?1:.86;ctx.strokeStyle=color;ctx.lineWidth=current?3:1.55;ctx.stroke();
  }
  ctx.restore();return items.length;
 }
 function draw(ctx,project,w,h,selected,nearby=[],labelBoxes=[]){
  const {grade,mode,lang,depositFocus}=getState(),names=[];
  if(!visible(grade,mode)||(!depositFocus&&!active()))return [];
  const host=depositFocus&&get(depositFocus.tectonic);
  const data=depositFocus?(host?[[depositFocus.tectonic,host]]:[]):
   [...records.entries()].sort(([a],[b])=>Number(b===selected)-Number(a===selected));
  const rects=[[0,0,Math.min(w*.49,205),91],[w-51,0,51,200],...nearby];
  ctx.save();ctx.font='700 11px system-ui, sans-serif';ctx.textBaseline='middle';
  for(const [name,rec] of data){
   // During deposit focus, name the mapped host by the deposit, not by a far-away
   // reference point. Do not draw a second pin at the deposit coordinate.
   const p=marker(depositFocus||rec,project,w,h);if(!p)continue;
   const color=palette[rec.kind];
   if(!depositFocus){
    ctx.beginPath();ctx.arc(p.x,p.y,name===selected?7:4.7,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#162440';ctx.lineWidth=1.8;ctx.stroke();
    if(name===selected){ctx.beginPath();ctx.arc(p.x,p.y,11,0,Math.PI*2);ctx.strokeStyle='#fff6d8';ctx.stroke();}
   }
   const caption=localized(rec.names,lang),width=Math.min(w-20,ctx.measureText(caption).width+14);
   const offsets=depositFocus?[[0,24],[0,-44],[0,47],[0,-67],[-54,24],[54,24]]:[[0,-30],[0,11],[-28,-30],[28,11],[-45,11],[45,-31]];
   for(const [dx,dy] of offsets){
    const x=Math.min(w-width-6,Math.max(6,p.x-width/2+dx)),y=p.y+dy;
    if(y<4||y+20>h-4||rects.some(([a,b,c,d])=>x<a+c+2&&x+width>a-2&&y<b+d+2&&y+20>b-2))continue;
    ctx.beginPath();ctx.roundRect(x,y,width,20,4);ctx.fillStyle='#132742ed';ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(caption,x+7,y+10,width-14);
    rects.push([x,y,width,20]);labelBoxes.push([x,y,width,20]);names.push(name);break;
   }
  }
  ctx.restore();return names;
 }
 function hit(x,y,w,h,project,camera){
  if(!active())return null;
  let result=null,dist=16;
  if(!getState().depositFocus)for(const [name,r] of records){const p=marker(r,project,w,h);if(!p)continue;
   const d=Math.hypot(p.x-x,p.y-y);if(d<dist){dist=d;result=name;}}
  if(result||!camera||!shapes.size||!geo)return result;
  const {zoom,lon,lat}=camera,r=Math.min(w,h)*.445*zoom;
  if(Math.hypot(x-w/2,y-h/2)>r)return null;
  const point=projection(w,h,zoom,lon,lat).invert([x,y]);
  const hits=[...shapes.entries()].filter(([,d])=>geo.geoContains(d.geometry,point));
  hits.sort((a,b)=>geo.geoArea(a[1].geometry)-geo.geoArea(b[1].geometry));
  return hits[0]?.[0]||null;
 }
 return {sync,active,select,draw,hit,areas,focus,hasOutline:name=>shapes.has(name)};
}
window.GLOBE_BELARUS_TECTONICS={get,entries,text,localized,source,palette,visible,marker,decode,note,controls};
})();
