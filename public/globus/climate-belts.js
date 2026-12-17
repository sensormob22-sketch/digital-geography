/* Approximate classical Alisov climate belt overlay. Not a current conditions map.
 * Source: T. Samsonov, arcgis-course, exercise 3, Climates layer (CC0-1.0).
 * https://tsamsonov.github.io/arcgis-course/map-design-climates.html
 */
(function(){
'use strict';
const colors=['','#cf425c','#ec8754','#e9ba49','#9dca5c','#47aa83','#59b8d5','#9d9be4'];
const rgba=colors.map(c=>c?Number.parseInt(c.slice(1),16):0);
function decode(source){
 const {width,height,rows}=source;
 if(width!==360||height!==180||rows?.length!==height)throw Error('Climate grid dimensions');
 const grid=new Uint8Array(width*height);
 rows.forEach((row,y)=>{
  let n=0;if(!Array.isArray(row)||row.length%2)throw Error('Climate row structure');
  for(let i=0;i<row.length;i+=2){
   const code=row[i],count=row[i+1];
   if(!Number.isInteger(code)||code<1||code>7||!Number.isInteger(count)||count<1||n+count>width)throw Error('Climate row run');
   grid.fill(code,y*width+n,y*width+n+count);n+=count;
  }
  if(n!==width)throw Error('Climate row width');
 });
 return {width,height,grid};
}
function at(data,lat,lon){
 const x=Math.floor((((lon+180)%360+360)%360)*data.width/360);
 const y=Math.max(0,Math.min(data.height-1,Math.floor((90-lat)*data.height/180)));
 return data.grid[y*data.width+x];
}
// Keep the source's seven color codes, but distinguish the 13 school belts.
const hemisphereNames={
 ru:{north:'северный',south:'южный',arctic:'Арктический',antarctic:'Антарктический',subarctic:'Субарктический',subantarctic:'Субантарктический'},
 be:{north:'паўночны',south:'паўднёвы',arctic:'Арктычны',antarctic:'Антарктычны',subarctic:'Субарктычны',subantarctic:'Субантарктычны'},
 en:{north:'Northern',south:'Southern',arctic:'Arctic',antarctic:'Antarctic',subarctic:'Subarctic',subantarctic:'Subantarctic'}
};
const beltIds=['1',...[2,3,4,5,6,7].flatMap(c=>[c+'n',c+'s'])];
function beltAt(data,lat,lon){
 if(!data||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return '';
 const code=at(data,lat,lon);
 return code===1?'1':code+(lat>=0?'n':'s');
}
const extentByGrid=new WeakMap();
function latitudeRange(data,id){
 if(!data||!beltIds.includes(id))return null;
 let all=extentByGrid.get(data);
 if(!all){
  all=new Map();const step=180/data.height;
  for(let y=0;y<data.height;y++){
   const north=90-y*step,south=north-step;
   const uses=new Set(data.grid.subarray(y*data.width,(y+1)*data.width));
   for(const code of uses){
    const key=code===1?'1':code+(north-step/2>=0?'n':'s');
    const known=all.get(key);
    all.set(key,known?[Math.min(known[0],south),Math.max(known[1],north)]:[south,north]);
   }
  }
  for(const [key,values] of all)all.set(key,Object.freeze(values));
  extentByGrid.set(data,all);
 }
 return all.get(id)||null;
}
function latitudeRow(data,id,lang='ru'){
 const extent=latitudeRange(data,id);
 if(!extent)return null;
 const [label,n,s]=({ru:['Широты на схеме',' с. ш.',' ю. ш.'],be:['Шыроты на схеме',' пн. ш.',' пд. ш.'],en:['Latitudes shown',' N',' S']})[lang]||
  ['Latitudes shown',' N',' S'];
 const format=lat=>Math.abs(lat)+'°'+(lat===0?'':lat>0?n:s);
 return [label,'≈ '+extent.map(format).join(' – ')];
}
function beltName(id,lang='ru'){
 if(!beltIds.includes(id))return '';
 const l=labels[lang]||labels.ru,t=hemisphereNames[lang]||hemisphereNames.ru;
 const c=Number(id[0]),north=id[1]==='n';
 if(c===1)return l[4];
 if(c===6)return north?t.subarctic:t.subantarctic;
 if(c===7)return north?t.arctic:t.antarctic;
 return lang==='en'?(north?t.north:t.south)+' '+l[c+3].toLowerCase():
  l[c+3]+' ('+(north?t.north:t.south)+')';
}
// Find an interior grid cell near the natural latitude of each belt. This is
// an orientation point for the camera, not a meteorological observation.
const anchorTargets=[null,[0,20],[13,15],[24,18],[35,14],[51,18],[65,35],[83,10]];
const centresByGrid=new WeakMap();
function anchorFor(data,id){
 if(!data||!beltIds.includes(id))return null;
 let centres=centresByGrid.get(data);
 if(!centres){centres=new Map();centresByGrid.set(data,centres);}
 if(centres.has(id))return centres.get(id);
 const c=Number(id[0]),south=id[1]==='s',[lat0,lon0]=anchorTargets[c];
 let best=null,score=Infinity;
 for(let y=0;y<data.height;y++){
  const lat=89.5-y;
  for(let x=0;x<data.width;x++){
   const lon=x-179.5;
   if(beltAt(data,lat,lon)!==id)continue;
   const candidateScore=Math.abs(lat-(south?-lat0:lat0))*2+Math.abs(lon-lon0)*.25;
   if(candidateScore>=score)continue;
   const room=[[-2,0],[2,0],[0,-3],[0,3]].every(([dLat,dLon])=>
    beltAt(data,Math.max(-90,Math.min(90,lat+dLat)),lon+dLon)===id);
   if(!room)continue;
   best={lat,lon};score=candidateScore;
  }
 }
 if(!best){
  for(let y=0;y<data.height&&!best;y++)for(let x=0;x<data.width;x++)
   if(beltAt(data,89.5-y,x-179.5)===id){best={lat:89.5-y,lon:x-179.5};break;}
 }
 centres.set(id,best);return best;
}
const RAD=Math.PI/180;
function unproject(x,y,lon0,sin0,cos0){
 const q=x*x+y*y;if(q>1)return null;
 const z=Math.sqrt(1-q);
 return [Math.asin(Math.max(-1,Math.min(1,z*sin0+y*cos0)))/RAD,
  (lon0+Math.atan2(x,z*cos0-y*sin0))/RAD];
}
let back,bctx,frame,previous='';
function draw(ctx,data,w,h,zoom,lon,lat,selected){
 if(!data||w<=0||h<=0)return;
 if(!back){back=document.createElement('canvas');bctx=back.getContext('2d')}
 const max=240,down=Math.min(1,max/Math.max(w,h)),bw=Math.max(1,Math.round(w*down)),bh=Math.max(1,Math.round(h*down));
 const key=[w,h,zoom,lon,lat,selected].join('|');
 if(key!==previous){
  if(back.width!==bw||back.height!==bh){back.width=bw;back.height=bh;frame=null;}
  if(!frame)frame=bctx.createImageData(bw,bh);
  const a=frame.data,rr=Math.min(w,h)*.445*zoom;
  const sin0=Math.sin(lat),cos0=Math.cos(lat);
  for(let y=0;y<bh;y++){
   const ny=(.5-(y+.5)/bh)*h/rr;
   for(let x=0;x<bw;x++){
    const nx=((x+.5)/bw-.5)*w/rr;
    const pos=unproject(nx,ny,lon,sin0,cos0),i=(y*bw+x)*4;
    if(!pos){a[i+3]=0;continue;}
    const code=at(data,pos[0],pos[1]),v=rgba[code];
    const active=(code===1?'1':code+(pos[0]>=0?'n':'s'))===selected;
    a[i]=v>>16;a[i+1]=(v>>8)&255;a[i+2]=v&255;a[i+3]=selected?(active?145:26):115;
   }
  }
  bctx.putImageData(frame,0,0);previous=key;
 }
 ctx.drawImage(back,0,0,w,h);
}
const source='https://tsamsonov.github.io/arcgis-course/map-design-climates.html';
const labels={
 ru:['Показывать на глобусе','Границы обобщены для учебной карты (шаг сетки 1°).','Источник: Т. Самсонов, упражнение 3 (CC0)','Не удалось загрузить климатический слой.','Экваториальный','Субэкваториальный','Тропический','Субтропический','Умеренный','Субарктический / субантарктический','Арктический / антарктический'],
 be:['Паказваць на глобусе','Межы абагульнены для вучэбнай карты (крок сеткі 1°).','Крыніца: Т. Самсонаў, практыкаванне 3 (CC0)','Не ўдалося загрузіць кліматычны слой.','Экватарыяльны','Субэкватарыяльны','Трапічны','Субтрапічны','Умераны','Субарктычны / субантарктычны','Арктычны / антарктычны'],
 en:['Show on globe','Boundaries are generalized for the classroom (1° grid).','Source: T. Samsonov, exercise 3 (CC0)','Could not load the climate layer.','Equatorial','Subequatorial','Tropical','Subtropical','Temperate','Subarctic / subantarctic','Arctic / Antarctic']
};
function controls(root,state,redraw,onSelect,onClear){
 const section=root.closest('#climateBeltsPanel');
 const el=(name,cls)=>Object.assign(document.createElement(name),cls?{className:cls}:{});
 const box=el('input');box.type='checkbox';box.id='climateBeltsToggle';
 const title=el('span'),label=el('label','legend-row');label.append(box,title);
 const key=el('div','legend-key'),note=el('p','map-legend-note'),link=el('a'),credit=el('small');
 link.href=source;link.target='_blank';link.rel='noopener';credit.append(link);
 const status=el('p','map-legend-note');status.setAttribute('role','status');
 const info=el('div');info.id='climateBeltsKey';info.append(key,note,credit);
 box.setAttribute('aria-controls',info.id);

 let data=null,pending=false,failed=false,lang='';
 const buttons=new Map();
 const visible=()=>{const {grade,mode}=state();return grade===7&&mode==='physical';};
 function sync(){
  const activeHere=visible();
  if(section)section.hidden=!activeHere;
  root.hidden=!activeHere;
  if(activeHere&&!label.isConnected)root.append(info,label,status);
  else if(!activeHere&&root.childNodes.length)root.replaceChildren();
  if(!activeHere)box.checked=false;
  info.hidden=false;
  const selection=state().selected;
  for(const [id,b] of buttons){b.classList.toggle('active',id===selection);b.setAttribute('aria-pressed',String(id===selection));}
  root.dataset.active=visible()&&box.checked&&data?'true':'false';
  const next=state().lang||'ru',messages=labels[next]||labels.ru;
  status.textContent=failed?messages[3]:'';
  if(lang===next)return;
  lang=next;
  section.querySelector('summary').textContent=({ru:'Климатические пояса мира',be:'Кліматычныя паясы свету',en:'World climate belts'})[next];
  title.textContent=messages[0];note.textContent=messages[1];link.textContent=messages[2];
  key.replaceChildren();
  buttons.clear();
  for(let code=1;code<=7;code++){
   const row=el('div','legend-row climate-belt-pair');
   key.append(row);
   for(const id of beltIds.filter(v=>Number(v[0])===code)){
   const b=el('button','place climate-belt-option'),swatch=el('i','legend-mark');
   b.type='button';b.dataset.climateBelt=id;b.classList.toggle('active',id===selection);
   b.setAttribute('aria-pressed',String(id===selection));
   swatch.style.backgroundColor=colors[Number(id[0])];swatch.setAttribute('aria-hidden','true');
   b.append(swatch,beltName(id,next));
   b.addEventListener('click',async()=>{if(!box.checked)box.checked=true;await ensureLoaded();if(active())onSelect(id);});
   row.append(b);buttons.set(id,b);
   }
  }
 }
 let task;
 function ensureLoaded(){
  if(data)return Promise.resolve();
  if(task)return task;
  pending=true;failed=false;sync();
  task=(async()=>{
   try{
    const res=await fetch('./climate-belts.json');
    if(!res.ok)throw Error('Climate layer '+res.status);
    data=decode(await res.json());
   }catch(e){failed=true;box.checked=false;console.warn(e);}
   finally{task=null;pending=false;sync();redraw();}
  })();
  return task;
 }
 box.addEventListener('change',()=>{
  if(!box.checked)onClear();
  sync();redraw();
  if(box.checked)ensureLoaded();
 });
 const active=()=>Boolean(visible()&&box.checked&&data);
 return {sync,latitudeRow(id,language){return latitudeRow(data,id,language);},anchor(id){return active()?anchorFor(data,id):null;},
 hit(x,y,w,h,zoom,lon,lat){
  if(!active()||w<=0||h<=0)return '';
  const r=Math.min(w,h)*.445*zoom;
  const point=unproject((x-w/2)/r,(h/2-y)/r,lon,Math.sin(lat),Math.cos(lat));
  return point?beltAt(data,...point):'';
 },draw(ctx,w,h,zoom,lon,lat){
  if(active())draw(ctx,data,w,h,zoom,lon,lat,state().selected);
 }};
}
window.GLOBE_CLIMATE_BELTS={colors,decode,at,beltAt,beltIds,beltName,latitudeRange,latitudeRow,anchorFor,unproject,draw,controls};
})();
