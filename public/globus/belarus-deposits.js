/* Grade 9 mineral markers and interactive legend. See docs/GRADE9_DEPOSITS.md. */
(function(){
'use strict';
const kinds=['oil','potash','rock-salt','dolomite'];
const files=Object.fromEntries(kinds.map(kind=>[kind,'./mineral-symbols/'+kind+'.svg']));
const locale={
 ru:{title:'Месторождения полезных ископаемых',filter:'Вид полезного ископаемого',all:'Все месторождения',oil:'Нефть',potash:'Калийные соли','rock-salt':'Каменная соль',dolomite:'Доломит',region:'Регион',reference:'Точка месторождения',source:'Источник местоположения'},
 be:{title:'Радовішчы карысных выкапняў',filter:'Від карыснага выкапню',all:'Усе радовішчы',oil:'Нафта',potash:'Калійныя солі','rock-salt':'Каменная соль',dolomite:'Даламіт',region:'Рэгіён',reference:'Кропка радовішча',source:'Крыніца месцазнаходжання'},
 en:{title:'Mineral deposits',filter:'Mineral type',all:'All deposits',oil:'Oil',potash:'Potash','rock-salt':'Rock salt',dolomite:'Dolomite',region:'Region',reference:'Deposit reference point',source:'Location source'}
};
const text=lang=>locale[lang]||locale.ru;
const entries=window.GLOBE_BELARUS_DEPOSIT_DATA||{};
const get=name=>Object.hasOwn(entries,name)?entries[name]:null;
// Host structures follow the reviewed Grade 9 assignment in docs/GRADE9_DEPOSITS.md.
const hosts=Object.freeze({
 'Речицкое':'Припятский прогиб','Осташковичское':'Припятский прогиб',
 'Старобинское':'Припятский прогиб','Петриковское':'Припятский прогиб',
 'Мозырское':'Припятский прогиб','Руба':'Оршанская впадина'
});
function focus(name){
 const row=get(name);
 return row?{name,kind:row.kind,host:Object.hasOwn(hosts,name)?hosts[name]:null,lat:row.lat,lon:row.lon}:null;
}
const inView=(grade,mode)=>grade===9&&mode==='physical';
const filtered=kind=>Object.entries(entries).filter(([,r])=>kind==='all'||r.kind===kind);
function mapPoint(o,project,w,h){
 const p=project(o.lat*Math.PI/180,o.lon*Math.PI/180);
 return p.vis>.06&&p.x>=12&&p.x<=w-12&&p.y>=12&&p.y<=h-12?p:null;
}
const areaText={
 ru:{toggle:'Контуры из реестра',note:'Петриковское: контур из реестра. Руба: отдельные блоки запасов, не внешняя граница месторождения.'},
 be:{toggle:'Контуры з рэестра',note:'Петрыкаўскае: контур з рэестра. Руба: асобныя блокі запасаў, а не вонкавая мяжа радовішча.'},
 en:{toggle:'Register outlines',note:'Petrykaw: register outline. Ruba: individual reserve blocks, not the outer deposit boundary.'}
};
function decodeAreas(payload,geo){
 if(typeof payload?.source!=='string'||!payload.dateRetrieved)throw Error('Missing register source');
 const rows=new Map();
 for(const [name,r] of Object.entries(payload.records||{})){
  if(get(name)?.recordId!==r.id||!['catalogueContour','reserveBlocks'].includes(r.kind)||!r.parts.length)
   throw Error('Incorrect mineral register record');
  const shapes=r.parts.map(g=>{
   if(!['Polygon','MultiPolygon'].includes(g.type))throw Error('Invalid mineral contour');
   const p={type:'MultiPolygon',coordinates:(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(poly=>poly.map(ring=>ring.slice().reverse()))};
   const area=geo.geoArea(p);if(!(area>0&&area<.01))throw Error('Invalid mineral ring winding');
   return p;
  });
  rows.set(name,shapes);
 }
 return rows;
}
function controls(root,getState,redraw,localName){
 let enabled=false,kind=kinds[0],langKey='',areaEnabled=false,requested=false,areaData=new Map();
 const geo=window.GlobeGeodesy;
 const svg={};
 const el=(name,cls)=>{const a=document.createElement(name);if(cls)a.className=cls;return a;};
 const toggle=el('input');toggle.type='checkbox';toggle.id='belarusDepositsToggle';
 const title=el('strong'),check=el('label','legend-row');check.append(toggle,title);
 const options=el('div','deposit-options'),filterLabel=el('label','deposit-filter'),filterName=el('span'),filter=el('select');
 filter.id='belarusDepositsFilter';filterLabel.append(filterName,filter);
 const key=el('div','deposit-key');
 const areaCheck=el('input');areaCheck.type='checkbox';areaCheck.id='belarusDepositAreasToggle';
 const areaLabel=el('label','legend-row'),areaTitle=el('span');
 areaLabel.append(areaCheck,areaTitle);options.append(filterLabel,key,areaLabel);
 const selection=()=>focus(getState().depositName);
 const active=()=>{const {grade,mode}=getState();return inView(grade,mode)&&(enabled||Boolean(selection()));};
 const shownKind=()=>selection()?.kind||kind;
 function sync(){
  const {grade,mode,lang}=getState();const d=text(lang);
  root.hidden=!inView(grade,mode);
  if(root.hidden){root.replaceChildren();return;}
  if(!root.childNodes.length)root.append(check,options);
  if(langKey!==lang){
   langKey=lang;title.textContent=d.title;filterName.textContent=d.filter;
   const a=areaText[lang]||areaText.ru;areaTitle.textContent=a.toggle;
   filter.replaceChildren(...kinds.map(k=>{const option=el('option');option.value=k;option.textContent=d[k];return option;}));
   key.replaceChildren(...kinds.map(k=>{
    const row=el('div','legend-row'),image=el('img'),label=el('span');row.dataset.mineralKey=k;
    image.src=files[k];image.alt='';image.width=image.height=23;label.textContent=d[k];
    row.append(image,label);return row;
   }));
  }
   const current=selection(),show=active();
  toggle.checked=show;toggle.disabled=Boolean(current);
  filter.value=shownKind();filter.disabled=Boolean(current);options.hidden=!show;
  areaCheck.checked=areaEnabled;
  if(show&&geo&&!requested){
   requested=true;
   fetch('./belarus-deposit-areas.json').then(r=>{if(!r.ok)throw Error('Mineral register '+r.status);return r.json();})
    .then(x=>{areaData=decodeAreas(x,geo);redraw();}).catch(error=>console.info(error));
  }
  root.dataset.active=String(show);root.dataset.filter=shownKind();
  if(show)for(const k of kinds)if(!svg[k]){
   const img=new Image();img.onload=redraw;img.src=files[k];svg[k]=img;
  }
 }
 toggle.addEventListener('change',()=>{enabled=toggle.checked;sync();redraw();});
 filter.addEventListener('change',()=>{kind=filter.value;sync();redraw();});
 areaCheck.addEventListener('change',()=>{areaEnabled=areaCheck.checked;sync();redraw();});
 function areas(ctx,w,h,zoom,lon,lat){
  if(!active()||!areaEnabled||!areaData.size||!geo)return 0;
  const p=geo.geoOrthographic().translate([w/2,h/2]).scale(Math.min(w,h)*.445*zoom)
   .rotate([-lon*180/Math.PI,-lat*180/Math.PI]).clipAngle(90).precision(.5);
  const path=geo.geoPath(p,ctx);
  let count=0;ctx.save();
  ctx.strokeStyle='#ffeca9';ctx.fillStyle='#ffdd73';ctx.lineWidth=1.35;
  for(const [name] of filtered(shownKind()))for(const geom of areaData.get(name)||[]){
   ctx.beginPath();path(geom);ctx.globalAlpha=.13;ctx.fill('evenodd');ctx.globalAlpha=.83;ctx.stroke();count++;
  }
  ctx.restore();return count;
 }
 function markerBoxes(project,w,h){
  if(!active())return [];
  return filtered(shownKind()).map(([,o])=>mapPoint(o,project,w,h)).filter(Boolean).map(p=>[p.x-13,p.y-13,26,26]);
 }
 function draw(ctx,project,w,h,selected,otherLabels=[]){
  if(!active())return [];
  const lang=getState().lang, placed=[];
  const candidates=filtered(shownKind()).sort(([a],[b])=>Number(b===selected)-Number(a===selected))
   .map(([name,o])=>[name,o,mapPoint(o,project,w,h)]).filter(([,o,p])=>p&&svg[o.kind]?.naturalWidth);
  const markerBoxes=candidates.map(([,o,p])=>[p.x-10,p.y-10,20,20]);
  const boxes=[[0,0,Math.min(w*.49,205),91],[w-51,0,51,200],...otherLabels];
  ctx.save();ctx.font='700 11px system-ui, sans-serif';ctx.textBaseline='middle';
  for(const [name,o,p] of [...candidates].reverse()){
   const size=name===selected?31:24;
   if(name===selected){ctx.beginPath();ctx.arc(p.x,p.y,17,0,Math.PI*2);ctx.strokeStyle='#ffdc8a';ctx.lineWidth=2;ctx.stroke();}
   ctx.drawImage(svg[o.kind],p.x-size/2,p.y-size/2,size,size);
  }
  for(const [name,o,p] of candidates){
   const label=localName(name,lang),width=Math.min(w-16,ctx.measureText(label).width+14);
   let shown=false;
   for(const [dx,dy] of [[0,-37],[0,17],[12,-37],[-20,17],[38,-37],[-38,-37],[0,-58],[0,38]]){
    const x=Math.min(w-width-6,Math.max(6,p.x-width/2+dx)),y=p.y+dy;
    if(y<4||y+20>h-4||[...boxes,...markerBoxes].some(([a,b,c,d])=>x<a+c+2&&x+width>a-2&&y<b+d+2&&y+20>b-2))continue;
    ctx.beginPath();ctx.roundRect(x,y,width,20,4);ctx.fillStyle='#132742ed';ctx.fill();
    ctx.strokeStyle='#e7eaf0';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(label,x+7,y+10,width-14);
    boxes.push([x,y,width,20]);shown=true;break;
   }
   placed.push([name,o.kind,shown]);
  }
  ctx.restore();return placed;
 }
 function hit(x,y,w,h,project){
  if(!active())return null;
  let found=null,distance=14;
  for(const [name,o] of filtered(shownKind())){
   const p=mapPoint(o,project,w,h);if(!p)continue;
   const d=Math.hypot(p.x-x,p.y-y);if(d<distance){found=name;distance=d;}
  }
  return found;
 }
 return {sync,active,draw,hit,areas,markerBoxes};
}
window.GLOBE_BELARUS_DEPOSITS={entries,get,kinds,files,text,filtered,focus,controls,inView,mapPoint,decodeAreas};
})();
