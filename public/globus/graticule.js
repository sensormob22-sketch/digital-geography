/* Grade 6: spherical degree grid, independent of the place catalogue. */
((root, factory) => {
 const grid=factory();
 if(typeof module==='object'&&module.exports)module.exports=grid;
 else root.GLOBE_GRATICULE=grid;
})(typeof globalThis==='undefined'?window:globalThis,()=>{
 const RAD=Math.PI/180;
 const words={
  ru:{title:'Точки и линии градусной сети',toggle:'Показывать градусную сеть',search:'Поиск линии или точки',empty:'Ничего не найдено',groups:['Параллели','Меридианы','Точки'],types:['Параллель','Меридиан','Точка градусной сети'],directions:['с. ш.','ю. ш.','в. д.','з. д.'],latitude:'Широта',longitude:'Долгота',coordinate:'Координаты',regular:'Сетка через 15°',emphasis:['Экватор','Нулевой меридиан','180-й меридиан','Тропики','Полярные круги','Опорные точки'],select:'Выбранная линия или точка',equatorCross:meridian=>'Экватор × '+meridian},
  be:{title:'Пункты і лініі градуснай сеткі',toggle:'Паказваць градусную сетку',search:'Пошук лініі або пункта',empty:'Нічога не знойдзена',groups:['Паралелі','Мерыдыяны','Пункты'],types:['Паралель','Мерыдыян','Пункт градуснай сеткі'],directions:['пн. ш.','пд. ш.','у. д.','з. д.'],latitude:'Шырата',longitude:'Даўгата',coordinate:'Каардынаты',regular:'Сетка праз 15°',emphasis:['Экватар','Нулявы мерыдыян','180-ы мерыдыян','Тропікі','Палярныя кругі','Апорныя пункты'],select:'Выбраная лінія або пункт',equatorCross:meridian=>'Экватар × '+meridian},
  en:{title:'Graticule points and lines',toggle:'Show graticule',search:'Find a line or point',empty:'No results',groups:['Parallels','Meridians','Points'],types:['Parallel','Meridian','Graticule point'],directions:['N','S','E','W'],latitude:'Latitude',longitude:'Longitude',coordinate:'Coordinates',regular:'15° grid',emphasis:['Equator','Prime meridian','180th meridian','Tropics','Polar circles','Reference points'],select:'Selected line or point',equatorCross:meridian=>'Equator × '+meridian}
 };
 const names={
  'parallel-0':['Экватор','Экватар','Equator'],
  'north-tropic':['Северный тропик (Тропик Рака)','Паўночны тропік (Тропік Рака)','Northern tropic (Tropic of Cancer)'],
  'south-tropic':['Южный тропик (Тропик Козерога)','Паўднёвы тропік (Тропік Казярога)','Southern tropic (Tropic of Capricorn)'],
  'north-polar-circle':['Северный полярный круг','Паўночны палярны круг','Arctic Circle'],
  'south-polar-circle':['Южный полярный круг','Паўднёвы палярны круг','Antarctic Circle'],
  'meridian-0':['Нулевой (Гринвичский) меридиан','Нулявы (Грынвіцкі) мерыдыян','Prime (Greenwich) meridian'],
  'meridian-180':['180-й меридиан','180-ы мерыдыян','180th meridian'],
  'north-pole':['Северный полюс','Паўночны полюс','North Pole'],
  'south-pole':['Южный полюс','Паўднёвы полюс','South Pole']
 };
 const colors={regular:'#dbedff',equator:'#ffb583',prime:'#8fdbff',opposite:'#efd0ff',tropic:'#fff2a1',polar:'#b8f5d2',point:'#eaf7ff',active:'#ffd234'};
 const entries=[];
 function add(id,kind,lat,lon,tone='regular'){
  entries.push(Object.freeze({id,kind,lat,lon,tone}));
 }
 for(let lat=-75;lat<=75;lat+=15)add(lat?'parallel-'+Math.abs(lat)+(lat>0?'n':'s'):'parallel-0',0,lat,0,lat?'regular':'equator');
 for(const [id,lat,tone] of [
  ['north-tropic',23+26/60,'tropic'],['south-tropic',-(23+26/60),'tropic'],
  ['north-polar-circle',66+34/60,'polar'],['south-polar-circle',-(66+34/60),'polar']
 ])add(id,0,lat,0,tone);
 for(let lon=-165;lon<=180;lon+=15)add((lon===0||lon===180)?'meridian-'+lon:'meridian-'+Math.abs(lon)+(lon>0?'e':'w'),1,0,lon,lon===0?'prime':lon===180?'opposite':'regular');
 add('north-pole',2,90,0,'point');add('south-pole',2,-90,0,'point');
 for(const lon of [0,90,180,-90])add('equator-'+(lon===90?'90e':lon===-90?'90w':lon),2,0,lon,'point');
 const byId=new Map(entries.map(o=>[o.id,o]));
 const sortedGroups=[
  entries.filter(e=>e.kind===0).sort((a,b)=>Math.abs(a.lat)-Math.abs(b.lat)||b.lat-a.lat),
  entries.filter(e=>e.kind===1).sort((a,b)=>Math.abs(a.lon)-Math.abs(b.lon)||b.lon-a.lon),
  entries.filter(e=>e.kind===2)
 ];
 Object.freeze(entries);
 const locale=lang=>words[lang]||words.ru;
 const nameIndex=lang=>lang==='be'?1:lang==='en'?2:0;
 function angle(n,axis,lang){
  const rounded=Math.round(Math.abs(n)*60),degrees=Math.floor(rounded/60),minutes=rounded%60;
  const dir=n===0||degrees===180?'':' '+locale(lang).directions[axis==='lat'?(n>0?0:1):(n>0?2:3)];
  return degrees+'°'+(minutes?minutes+'′':'')+dir;
 }
 function coordinates(entry,lang){
  const lat=angle(entry.lat,'lat',lang),lon=angle(entry.lon,'lon',lang);
  if(entry.kind===0||Math.abs(entry.lat)===90)return lat;
  if(entry.kind===1)return lon;
  return lat+' · '+lon;
 }
 function label(entry,lang){
  return names[entry.id]?.[nameIndex(lang)]||(
   entry.kind===2?locale(lang).equatorCross(entry.lon===0?names['meridian-0'][nameIndex(lang)]:angle(entry.lon,'lon',lang)):
   locale(lang).types[entry.kind]+' '+coordinates(entry,lang)
  );
 }
 function mapLabel(entry,lang){
  if(entry.kind!==2&&!names[entry.id])return label(entry,lang);
  const title=label(entry,lang).replace(/ \([^()]*\)/u,'');
  return title+' · '+coordinates(entry,lang);
 }
 function normalize(value){
  return value.toLocaleLowerCase().replace(/ё/g,'е').replace(/[,]/g,'.').replace(/[’'′]/g,'').replace(/[.\s°–-]+/g,'');
 }
 function searchMatches(entry,query,lang){
  const hay=[label(entry,lang),coordinates(entry,lang),entry.id,angle(entry.lat,'lat','en'),angle(entry.lon,'lon','en')];
  if(entry.kind===1)hay.splice(3,1);
  if(entry.kind===0||Math.abs(entry.lat)===90)hay.pop();
  if(entry.kind===0)hay.push(String(entry.lat),Math.abs(entry.lat).toFixed(2));
  if(entry.kind===1)hay.push(String(entry.lon));
  const all=hay.map(normalize).join('|');
  return query.trim().split(/\s+/).every(token=>all.includes(normalize(token)));
 }
 function type(entry,lang){return locale(lang).types[entry.kind]}
 function meta(entry,lang){
  const d=locale(lang);
  if(entry.kind===0||Math.abs(entry.lat)===90)return [[d.latitude,angle(entry.lat,'lat',lang)]];
  if(entry.kind===1)return [[d.longitude,angle(entry.lon,'lon',lang)]];
  return [[d.latitude,angle(entry.lat,'lat',lang)],[d.longitude,angle(entry.lon,'lon',lang)]];
 }
 // A parallel is a full small circle; a meridian is one hemisphere's
 // pole-to-pole half of the corresponding great circle.
 function sample(entry,degrees){
  return entry.kind===0?[entry.lat*RAD,degrees*RAD]:[degrees*RAD,entry.lon*RAD];
 }
 function segments(entry,project){
  const start=entry.kind===0?-180:-90,end=-start;
  const values=[];let segment=null;
  const at=t=>project(...sample(entry,t));
  let p=at(start);
  for(let t=start+2;t<=end;t+=2){
   const q=at(t);
   const pVisible=p.vis>=-1e-10,qVisible=q.vis>=-1e-10;
   if(pVisible||qVisible){
    let crossing=null;
    if(pVisible!==qVisible){
     let a=t-2,b=t;
     for(let i=0;i<12;i++){
      const m=(a+b)/2;
      if((at(m).vis>=-1e-10)===pVisible)a=m;
      else b=m;
     }
     crossing=at((a+b)/2);
    }
    if(!segment){segment=[pVisible?p:crossing];values.push(segment);}
    segment.push(qVisible?q:crossing);
    if(!qVisible)segment=null;
   }
   p=q;
  }
  return values;
 }
 // Points get a close-up; parallels away from the equator are best viewed
 // from their pole so that the complete circle remains in the near hemisphere.
 // Fit the unit-radius projected bounds inside the actual stage, reserving
 // space for the upper-right controls and the lower-left selected-object HUD.
 function focus(entry,w,h,hudInset=0){
  const point=entry.kind===2;
  const lat=(point?entry.lat:entry.kind===0&&entry.lat?Math.sign(entry.lat)*90:0)*RAD;
  const lon=(entry.kind===1?entry.lon+28:entry.lon)*RAD;
  const base=Math.min(w,h)*.445;
  if(point)return {lat,lon,zoom:Math.min(3.35,Math.max(1.65,base/58))};
  const projection=(phi,lambda)=>{
   const d=lambda-lon,c=Math.cos(phi);
   return {
    x:c*Math.sin(d),y:-(Math.cos(lat)*Math.sin(phi)-Math.sin(lat)*c*Math.cos(d)),
    vis:Math.sin(lat)*Math.sin(phi)+Math.cos(lat)*c*Math.cos(d)
   };
  };
  const path=segments(entry,projection).flat();
  const spanX=Math.max(...path.map(p=>Math.abs(p.x)),.001);
  const spanY=Math.max(...path.map(p=>Math.abs(p.y)),.001);
  const insetX=Math.min(36,w*.09);
  const insetY=entry.kind===1||entry.lat?Math.min(h*.43,Math.max(hudInset+12,Math.min(112,h*.266))):26;
  const maxRadius=Math.min((w/2-insetX)/spanX,(h/2-insetY)/spanY);
  return {lat,lon,zoom:Math.max(.16,Math.min(5,maxRadius/Math.max(1,base)))};
 }
 function controls(panel,getState,redraw,choose,clear){
  const title=panel.querySelector('summary');
  const box=panel.querySelector('#graticuleToggle');
  const toggleLabel=panel.querySelector('#graticuleToggleLabel');
  const input=panel.querySelector('#graticuleSearch');
  const legend=panel.querySelector('#graticuleLegend');
  const lists=panel.querySelector('#graticuleGroups');
  let active=false,language='',available=false;
  const pointAt=(entry,project)=>project(entry.lat*RAD,entry.lon*RAD);
  function paintList(){
   const {lang,selected}=getState(),words=locale(lang);
   let count=0;
   for(const [idx,items] of sortedGroups.entries()){
    const section=lists.children[idx];let groupCount=0;
    for(const button of section.querySelectorAll('button')){
     const id=button.dataset.graticuleId;
     const show=searchMatches(byId.get(id),input.value,lang);
     button.parentElement.hidden=!show;
     if(show)groupCount++;
     button.setAttribute('aria-pressed',String(selected===id));
    }
    section.hidden=!groupCount;
    if(input.value.trim()&&groupCount)section.open=true;
    count+=groupCount;
   }
   lists.lastElementChild.hidden=count!==0;
   lists.lastElementChild.textContent=words.empty;
  }
  function populate(lang){
   const d=locale(lang);
   title.textContent=d.title;toggleLabel.textContent=d.toggle;
   input.placeholder=d.search;input.setAttribute('aria-label',d.search);
   legend.replaceChildren();
   [d.regular,...d.emphasis,d.select].forEach((value,i)=>{
    const row=document.createElement('span'),chip=document.createElement('i');
    chip.style.setProperty('--grid-color',Object.values(colors)[i]);
    if(i===6)chip.classList.add('point');
    if(i===7)chip.classList.add('selected-swatch');
    row.append(chip,document.createTextNode(value));legend.append(row);
   });
   const open=Array.from(lists.querySelectorAll('details'),e=>e.open);
   lists.replaceChildren();
   sortedGroups.forEach((items,i)=>{
    const section=document.createElement('details'),summary=document.createElement('summary'),ul=document.createElement('ul');
    section.className='graticule-group';section.open=open[i]??i===0;summary.textContent=d.groups[i];
    for(const e of items){
     const li=document.createElement('li'),button=document.createElement('button');
     button.type='button';button.dataset.graticuleId=e.id;
     button.textContent=e.kind===2||names[e.id]?label(e,lang)+' · '+coordinates(e,lang):label(e,lang);
     li.append(button);ul.append(li);
    }
    section.append(summary,ul);lists.append(section);
   });
   const empty=document.createElement('p');empty.className='empty';lists.append(empty);
  }
  function sync(){
   const {grade,mode,lang}=getState();
   const allowed=grade===6&&mode==='physical';
   if(!allowed&&available){active=false;box.checked=false;input.value='';panel.open=false;}
   panel.hidden=!allowed;available=allowed;
   if(!allowed)return;
   if(language!==lang){language=lang;populate(lang);}
   box.checked=active;paintList();
  }
  box.addEventListener('change',()=>{
   if(!available)return;
   active=box.checked;
   if(!active)clear();
   redraw();
  });
  input.addEventListener('input',paintList);
  lists.addEventListener('click',event=>{
   const id=event.target.closest('button[data-graticule-id]')?.dataset.graticuleId;
   if(id&&available){active=true;box.checked=true;choose(id);}
  });
  function paintLine(ctx,paths){
   ctx.beginPath();
   for(const path of paths){
    ctx.moveTo(path[0].x,path[0].y);
    for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);
   }
   ctx.stroke();
  }
  function draw(ctx,project,w,h){
   if(!available||!active)return null;
   const {selected}=getState();const entry=byId.get(selected);
   let labelPoint=null,frame=[];
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
   for(const line of entries){
    if(line.kind===2)continue;
    const paths=segments(line,project);
    if(!paths.length)continue;
    frame.push({entry:line,paths});
    ctx.setLineDash(line.tone==='opposite'?[6,3]:line.tone==='polar'?[2,3]:[]);
    ctx.strokeStyle='#071f33';ctx.lineWidth=line.tone==='regular'?1.75:2.8;
    ctx.globalAlpha=line.tone==='regular'?.23:.58;paintLine(ctx,paths);
    ctx.strokeStyle=colors[line.tone];ctx.lineWidth=line.tone==='regular'?.74:1.55;
    ctx.globalAlpha=line.tone==='regular'?.53:.84;paintLine(ctx,paths);
   }
   ctx.setLineDash([]);ctx.globalAlpha=.55;ctx.fillStyle=colors.regular;ctx.beginPath();
   for(const line of entries){
    if(line.kind!==1)continue;
    for(let lat=-75;lat<=75;lat+=15){
     const p=project(lat*RAD,line.lon*RAD);
     if(p.vis>=0&&p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h){
      ctx.moveTo(p.x+1.15,p.y);ctx.arc(p.x,p.y,1.15,0,2*Math.PI);
     }
    }
   }
   ctx.fill();
   if(entry&&entry.kind!==2){
    const paths=frame.find(v=>v.entry.id===entry.id)?.paths||[];
    ctx.globalAlpha=.96;ctx.strokeStyle='#15243e';ctx.lineWidth=7;paintLine(ctx,paths);
    ctx.strokeStyle=colors.active;ctx.lineWidth=4;paintLine(ctx,paths);
    const sorted=paths.flat().filter(p=>p.vis>=-.00001&&p.x>=28&&p.x<=w-36&&p.y>=36&&p.y<=h-45);
    sorted.sort((a,b)=>Math.hypot(a.x-w*.46,a.y-h*.37)-Math.hypot(b.x-w*.46,b.y-h*.37));
    labelPoint=sorted[0]||null;
   }
   for(const point of entries){
    if(point.kind!==2)continue;
    const p=pointAt(point,project);
    if(p.vis<-.00001||p.x<0||p.x>w||p.y<0||p.y>h)continue;
    const on=point.id===selected,r=on?7.5:4.2;
    ctx.globalAlpha=on?1:.94;ctx.beginPath();
    ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r);ctx.lineTo(p.x-r,p.y);ctx.closePath();
    ctx.fillStyle=on?colors.active:colors.point;ctx.fill();
    ctx.strokeStyle='#15243e';ctx.lineWidth=on?2.45:1.5;ctx.stroke();
    if(on)labelPoint=p;
   }
   ctx.restore();
   return {labelPoint,frame};
  }
  function hit(x,y,project,touch=false){
   if(!available||!active)return null;
   const tolerance=touch?12:7;
   let pointHit=null,closest=tolerance+2;
   for(const entry of entries){
    if(entry.kind!==2)continue;
    const p=pointAt(entry,project);
    if(p.vis<-.00001)continue;
    const d=Math.hypot(p.x-x,p.y-y);
    if(d<closest){closest=d;pointHit={id:entry.id,d};}
   }
   const {selected}=getState();
   // Prefer a visible point glyph at a crossing, not its entire touch halo.
   // Outside the glyph, an explicitly drawn nearer line takes precedence.
   if(pointHit&&pointHit.d<=(pointHit.id===selected?9:5.25))return pointHit;
   let hit=null;closest=tolerance;
   for(const entry of entries){
    if(entry.kind===2)continue;
    for(const path of segments(entry,project)){
     for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
      if(d<closest-1e-6||(hit&&Math.abs(d-closest)<1e-6&&entry.id===selected)){
       closest=d;hit={id:entry.id,d};
      }
     }
    }
   }
   return !hit||(pointHit&&pointHit.d<hit.d)?pointHit:hit;
  }
  return {sync,draw,hit};
 }
 return {entries,get:id=>byId.get(id),label,mapLabel,coordinates,type,meta,language:locale,searchMatches,sample,segments,focus,controls};
});
