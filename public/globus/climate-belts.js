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
const RAD=Math.PI/180;
function unproject(x,y,lon0,sin0,cos0){
 const q=x*x+y*y;if(q>1)return null;
 const z=Math.sqrt(1-q);
 return [Math.asin(Math.max(-1,Math.min(1,z*sin0+y*cos0)))/RAD,
  (lon0+Math.atan2(x,z*cos0-y*sin0))/RAD];
}
let back,bctx,frame,previous='';
function draw(ctx,data,w,h,zoom,lon,lat){
 if(!data||w<=0||h<=0)return;
 if(!back){back=document.createElement('canvas');bctx=back.getContext('2d')}
 const max=240,down=Math.min(1,max/Math.max(w,h)),bw=Math.max(1,Math.round(w*down)),bh=Math.max(1,Math.round(h*down));
 const key=[w,h,zoom,lon,lat].join('|');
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
    const v=rgba[at(data,pos[0],pos[1])];
    a[i]=v>>16;a[i+1]=(v>>8)&255;a[i+2]=v&255;a[i+3]=168;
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
function controls(root,state,redraw){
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
 const visible=()=>{const {grade,mode}=state();return grade===7&&mode==='physical';};
 function sync(){
  const activeHere=visible();
  if(section)section.hidden=!activeHere;
  root.hidden=!activeHere;
  if(activeHere&&!label.isConnected)root.append(label,info,status);
  else if(!activeHere&&root.childNodes.length)root.replaceChildren();
  info.hidden=!box.checked;
  root.dataset.active=visible()&&box.checked&&data?'true':'false';
  const next=state().lang||'ru',messages=labels[next]||labels.ru;
  status.textContent=failed?messages[3]:'';
  if(lang===next)return;
  lang=next;title.textContent=messages[0];note.textContent=messages[1];link.textContent=messages[2];
  key.replaceChildren(...colors.slice(1).map((color,i)=>{
   const row=el('div','legend-row'),swatch=el('i','legend-mark'),name=el('span');
   swatch.style.backgroundColor=color;swatch.setAttribute('aria-hidden','true');
   name.textContent=messages[i+4];row.append(swatch,name);return row;
  }));
 }
 box.addEventListener('change',async()=>{
  sync();redraw();
  if(!box.checked||data||pending)return;
  pending=true;failed=false;sync();
  try{
   const res=await fetch('./climate-belts.json');
   if(!res.ok)throw Error('Climate layer '+res.status);
   data=decode(await res.json());
  }catch(e){failed=true;box.checked=false;console.warn(e);}
  finally{pending=false;sync();redraw();}
 });
 return {sync,draw(ctx,w,h,zoom,lon,lat){
  if(visible()&&box.checked&&data)draw(ctx,data,w,h,zoom,lon,lat);
 }};
}
window.GLOBE_CLIMATE_BELTS={colors,decode,at,unproject,draw,controls};
})();
