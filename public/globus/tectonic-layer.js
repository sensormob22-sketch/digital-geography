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
const datasetURL='https://zenodo.org/records/6586972';
const paperURL='https://doi.org/10.1016/j.earscirev.2022.104069';
const approvedGrades=new Set([7]);
function available(grade,catalog){
 if(!approvedGrades.has(grade))return false;
 const rows=catalog?.[grade]?.flatMap(([,s])=>s.split(';'))||[];
 return rows.some(row=>Object.hasOwn(names,row.split('|')[0]));
}
const wording=lang=>texts[lang]||texts.ru;
function has(name){return Object.hasOwn(names,name);}
function focus(name){
 const v=names[name]?.view;
 return v?{lon:v[0]*rad,lat:v[1]*rad,zoom:v[2]}:null;
}
function hasKind(payload,type){return payload&&payload.type===type&&Array.isArray(payload.coordinates);}
function decode(payload){
 if(!payload||payload.levels?.length!==3)throw Error('Three levels of tectonic detail required');
 for(const level of payload.levels){
  if(!hasKind(level.boundaries,'MultiLineString')||!level.boundaries.coordinates.length)throw Error('Tectonic boundaries missing');
  for(const name of Object.keys(names))if(!hasKind(level.objects?.[name],'MultiPolygon')||!level.objects[name].coordinates.length)throw Error('Tectonic object missing: '+name);
 }
 // RFC GeoJSON is stored exterior-CCW; D3's spherical streaming convention
 // uses the opposite winding for polygons smaller than a hemisphere.
 return {...payload,levels:payload.levels.map(l=>({...l,objects:Object.fromEntries(
  Object.entries(l.objects).map(([name,g])=>[name,{...g,coordinates:g.coordinates.map(
   polygon=>polygon.map(ring=>ring.slice().reverse()))}])
 )}))};
}
function indexFor(zoom){return zoom<2.6?0:zoom<6?1:2;}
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
function viewportLabel(ctx,p,text,color,w,h,boxes){
 const width=Math.min(w-14,ctx.measureText(text).width+14),height=21;
 if(width<32)return false;
 const x=Math.max(6,Math.min(w-width-6,p[0]-width/2)),y=Math.max(6,Math.min(h-height-6,p[1]-height-8));
 if(boxes.some(b=>x<b[0]+b[2]&&x+width>b[0]&&y<b[1]+b[3]&&y+height>b[1]))return false;
 ctx.fillStyle='#132742ed';ctx.strokeStyle=color;ctx.lineWidth=1;
 ctx.beginPath();ctx.roundRect(x,y,width,height,5);ctx.fill();ctx.stroke();
 ctx.fillStyle='#fff';ctx.fillText(text,x+7,y+height/2,width-14);
 boxes.push([x,y,width,height]);return true;
}
function controls(root,getState,redraw,nameOf){
 const enabled={plates:true,boundaries:true,belts:true};
 const visible=()=>{const s=getState();return approvedGrades.has(s.grade)&&s.mode==='physical'&&s.allowed;};
 const h=document.createElement('strong'),about=document.createElement('p'),credit=document.createElement('a'),paper=document.createElement('a'),note=document.createElement('p');
 about.className='map-legend-note';note.className='map-legend-note';note.setAttribute('role','status');
 credit.href=datasetURL;credit.target='_blank';credit.rel='noopener';paper.href=paperURL;paper.target='_blank';paper.rel='noopener';paper.textContent=' DOI: 10.1016/j.earscirev.2022.104069';about.append(credit,document.createElement('br'),paper);
 const options=document.createElement('div'),key=document.createElement('div');key.className='tectonic-key';
 const inputs={};
 for(const k of Object.keys(enabled)){
  const input=document.createElement('input');input.type='checkbox';input.id='tectonic-'+k;input.checked=true;
  const label=document.createElement('label'),caption=document.createElement('span');label.className='legend-row';
  label.append(input,caption);options.append(label);
  inputs[k]={input,caption};
  input.addEventListener('change',()=>{enabled[k]=input.checked;if(error){error=false;load();}sync();redraw();});
 }
 let data=null,loading=false,error=false,lang='',edgeCache=new WeakMap(),anchorCache=new WeakMap(),labelsCache=[];
 function load(){
  if(data||loading||!geo)return;
  loading=true;error=false;
  fetch('./tectonic-geometry.json').then(r=>{
   if(!r.ok)throw Error('Tectonic dataset '+r.status);return r.json();
  }).then(decode).then(p=>{data=p;sync();redraw();}).catch(e=>{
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
  about.title=paperURL;note.textContent=error||!geo?d.error:d.note;
  if(next!==lang){
   lang=next;h.textContent=d.title;credit.textContent=d.source;
   labelsCache=Object.keys(names).map(n=>[n,nameOf(n,next)]);
   for(const k of Object.keys(inputs))inputs[k].caption.textContent=d[k];
  }
  const keyState=next+'|'+Object.values(enabled).join('|');
  if(key.dataset.state!==keyState){
   key.dataset.state=keyState;
   key.replaceChildren(...labelsCache.filter(([n])=>enabled[names[n].kind]).map(([n,label])=>{
    const row=document.createElement('div'),dot=document.createElement('i'),text=document.createElement('span');
    row.className='legend-row';dot.className='legend-mark tectonic-dot';dot.style.background=names[n].color;
    dot.setAttribute('aria-hidden','true');text.textContent=label;row.append(dot,text);return row;
   }));
  }
 }
 function levelFor(zoom){return data?.levels[indexFor(zoom)];}
 function select(name,willBePhysical){
  const item=names[name];if(!item||!willBePhysical||!approvedGrades.has(getState().grade))return;
  enabled[item.kind]=true;inputs[item.kind].input.checked=true;sync();redraw();
 }
 function draw(ctx,w,h,zoom,lon,lat,selected){
  if(!visible()||!data)return {n:0,level:'',selected:'',labels:[]};
  const level=levelFor(zoom),p=projection(w,h,zoom,lon,lat),path=geo.geoPath(p,ctx);
  const items=Object.entries(level.objects).filter(([n])=>enabled[names[n].kind]);
  ctx.save();
  for(const [name,shape] of items){
   const palette=names[name],current=name===selected;
   ctx.beginPath();path(shape);ctx.fillStyle=palette.color;
   ctx.globalAlpha=current ? .34 : palette.kind==='plates' ? .14 : .24;ctx.fill('evenodd');ctx.globalAlpha=1;
   let edge=level.selectedBoundaries?.[name]||edgeCache.get(shape);if(!edge){edge=outline(shape);edgeCache.set(shape,edge);}
   ctx.beginPath();path(edge);ctx.strokeStyle=palette.color;ctx.lineWidth=current?2.7:palette.kind==='plates'?1.25:1.55;
   ctx.globalAlpha=current?1:.76;ctx.stroke();ctx.globalAlpha=1;
  }
  if(enabled.boundaries){
   ctx.beginPath();path(level.boundaries);
   ctx.strokeStyle='#11233b';ctx.lineWidth=2.4;ctx.stroke();
   ctx.strokeStyle='#f9c2a8';ctx.lineWidth=1.1;ctx.stroke();
  }
  const labelBoxes=[],placed=[],ri=Math.min(w,h)*.445*zoom;
  ctx.font='700 11px system-ui,"Segoe UI",sans-serif';ctx.textBaseline='middle';
  const center=p.invert([w/2,h/2]);
  const order=[...items].sort(([a],[b])=>Number(b===selected)-Number(a===selected));
  for(const [name,shape] of order){
   const palette=names[name],localized=nameOf(name,getState().lang);
   let anchors=anchorCache.get(shape);
   if(!anchors){
    anchors=[...palette.labels,...(data.selection?.belts?.[name]?.labelPoints||[])].filter(q=>geo.geoContains(shape,q));
    anchorCache.set(shape,anchors);
   }
   for(const anchor of anchors){
    const phi=anchor[1]*rad,delta=(anchor[0]-center[0])*rad;
    const visibility=Math.sin(phi)*Math.sin(lat)+Math.cos(phi)*Math.cos(lat)*Math.cos(delta);
    if(visibility<=.08)continue;
    const q=p(anchor);
    if(!q||q[0]<10||q[0]>w-10||q[1]<10||q[1]>h-10||Math.hypot(q[0]-w/2,q[1]-h/2)>ri)continue;
    if(viewportLabel(ctx,q,localized,palette.color,w,h,labelBoxes)){placed.push(localized);break;}
   }
  }
  ctx.restore();
  return {n:items.length,level:String(indexFor(zoom)),selected:items.some(([n])=>n===selected)?selected:'',labels:placed};
 }
 function hit(x,y,w,h,zoom,lon,lat){
  if(!visible()||!data)return null;
  const point=atPoint(x,y,w,h,zoom,projection(w,h,zoom,lon,lat));if(!point)return null;
  const {objects}=levelFor(zoom);
  for(const kind of ['belts','plates'])if(enabled[kind])
   for(const [name,g] of Object.entries(objects))if(names[name].kind===kind&&geo.geoContains(g,point))return name;
  return null;
 }
 return {sync,select,draw,hit};
}
window.GLOBE_TECTONIC={controls,available,focus,has,wording,decode,indexFor,projection,outline,atPoint,paperURL};
})();
