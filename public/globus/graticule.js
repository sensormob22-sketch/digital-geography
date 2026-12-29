/* Grade 6: spherical degree grid, independent of the place catalogue. */
((root, factory) => {
 const grid=factory();
 if(typeof module==='object'&&module.exports)module.exports=grid;
 else root.GLOBE_GRATICULE=grid;
})(typeof globalThis==='undefined'?window:globalThis,()=>{
 const RAD=Math.PI/180;
 const words={
  ru:{title:'Точки и линии градусной сети',types:['Параллель','Меридиан','Точка градусной сети'],directions:['с. ш.','ю. ш.','в. д.','з. д.'],latitude:'Широта',longitude:'Долгота'},
  be:{title:'Пункты і лініі градуснай сеткі',types:['Паралель','Мерыдыян','Пункт градуснай сеткі'],directions:['пн. ш.','пд. ш.','у. д.','з. д.'],latitude:'Шырата',longitude:'Даўгата'},
  en:{title:'Graticule points and lines',types:['Parallel','Meridian','Graticule point'],directions:['N','S','E','W'],latitude:'Latitude',longitude:'Longitude'}
 };
 const names={
  'parallel-0':['Экватор','Экватар','Equator'],
  'north-tropic':['Северный тропик','Паўночны тропік','Northern tropic (Tropic of Cancer)'],
  'south-tropic':['Южный тропик','Паўднёвы тропік','Southern tropic (Tropic of Capricorn)'],
  'north-polar-circle':['Северный полярный круг','Паўночны палярны круг','Arctic Circle'],
  'south-polar-circle':['Южный полярный круг','Паўднёвы палярны круг','Antarctic Circle'],
  'meridian-0':['Нулевой меридиан','Нулявы мерыдыян','Prime (Greenwich) meridian'],
  'meridian-180':['Меридиан 180','180-ы мерыдыян','180th meridian'],
  'north-pole':['Северный полюс','Паўночны полюс','North Pole'],
  'date-line':['Линия перемены дат','Лінія перамены дат','International Date Line'],
  'south-pole':['Южный полюс','Паўднёвы полюс','South Pole']
 };
 const entries=Object.freeze([
  ['north-pole',2,90,0],['south-pole',2,-90,0],['parallel-0',0,0,0],
  ['meridian-0',1,0,0],['north-tropic',0,23+26/60,0],['south-tropic',0,-23-26/60,0],
  ['north-polar-circle',0,66+34/60,0],['south-polar-circle',0,-66-34/60,0],
  ['meridian-180',1,0,180],['date-line',1,0,180]
 ].map(([id,kind,lat,lon])=>Object.freeze({id,kind,lat,lon})));
 const byId=new Map(entries.map(o=>[o.id,o]));
 // Schematic Date Line. Tropical vertices follow US State Department
 // Bulletin 31; northern and southern detours are cartographic generalizations.
 // Keep longitudes unwrapped around 180° for uninterrupted interpolation.
 const west=(d,m=0,s=0)=>360-d-m/60-s/3600;
 const deg=(d,m,s)=>d+m/60+s/3600;
 const dateLine=[
  [90,180],[74,180],[68,169],[63,169],[54,170],[52,172],[50,180],[-deg(2,30,34),180],
  [-deg(2,30,34),west(158,29,12)],[-deg(0,13,41),west(158,29,12)],
  [deg(1,29,53),west(160,38,23)],[deg(4,56,14),west(160,38,23)],[deg(4,56,14),west(155,31,43)],
  [-deg(9,54,33),west(150,0,1)],[-deg(11,38,43),west(150,0,1)],[-deg(11,38,43),west(154,33,58)],
  [-deg(5,50,32),west(156,4,50)],[-deg(5,50,32),west(169,23,46)],
  [-deg(9,25,42),west(170,59,34)],[-deg(11,3,26),west(171,17,38)],
  [-deg(13,58,5),west(171,0,12)],[-deg(14,25,52),west(171,14,12)],
  [-15,187.5],[-25,187.5],[-32,186],[-45,186],[-51,180],[-90,180]
 ];
 const locale=lang=>words[lang]||words.ru;
 const nameIndex=lang=>lang==='be'?1:lang==='en'?2:0;
 function angle(n,axis,lang){
  const rounded=Math.round(Math.abs(n)*60),degrees=Math.floor(rounded/60),minutes=rounded%60;
  const dir=n===0||degrees===180?'':' '+locale(lang).directions[axis==='lat'?(n>0?0:1):(n>0?2:3)];
  return degrees+'°'+(minutes?minutes+'′':'')+dir;
 }
 function coordinates(entry,lang){
  if(entry.id==='date-line')return '≈ 180°';
  const lat=angle(entry.lat,'lat',lang),lon=angle(entry.lon,'lon',lang);
  if(entry.kind===0||Math.abs(entry.lat)===90)return lat;
  if(entry.kind===1)return lon;
  return lat+' · '+lon;
 }
 function label(entry,lang){return names[entry.id][nameIndex(lang)];}
 function mapLabel(entry,lang){return label(entry,lang)+' · '+coordinates(entry,lang);}
 function type(entry,lang){
  return entry.id==='date-line'?['Условная линия','Умоўная лінія','Conventional line'][nameIndex(lang)]:locale(lang).types[entry.kind];
 }
 function meta(entry,lang){
  const d=locale(lang);
  return [[entry.kind===1?d.longitude:d.latitude,coordinates(entry,lang)]];
 }
 // A parallel is a full small circle; a meridian is one hemisphere's
 // pole-to-pole half of the corresponding great circle.
 function sample(entry,degrees){
  return entry.kind===0?[entry.lat*RAD,degrees*RAD]:[degrees*RAD,entry.lon*RAD];
 }
 function segments(entry,project){
  const values=[];let segment=null;
  const start=entry.kind===0?-180:-90,end=-start;
  const vertices=entry.id==='date-line'?dateLine.map(p=>p.map(x=>x*RAD)):
   Array.from({length:(end-start)/2+1},(_,i)=>sample(entry,start+i*2));
  function step(at){
   const p=at(0),q=at(1);
   const pVisible=p.vis>=-1e-10,qVisible=q.vis>=-1e-10;
   if(pVisible||qVisible){
    let crossing=null;
    if(pVisible!==qVisible){
     let a=0,b=1;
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
  }
  for(let i=1;i<vertices.length;i++){
   const [phi,lambda]=vertices[i-1],[nextPhi,nextLambda]=vertices[i];
   const dPhi=nextPhi-phi,dLambda=nextLambda-lambda;
   const n=Math.max(1,Math.ceil(Math.hypot(dPhi,dLambda)/(2.01*RAD)));
   for(let j=0;j<n;j++)step(t=>project(phi+dPhi*(j+t)/n,lambda+dLambda*(j+t)/n));
  }
  return values;
 }
 // Points get a close-up; parallels away from the equator are best viewed
 // from their pole so that the complete circle remains in the near hemisphere.
 // Fit the unit-radius projected bounds inside the actual stage, reserving
 // space for the upper-right controls and the selected-object card.
 function focus(entry,w,h,hudInset=0){
  const point=entry.kind===2;
  const lat=(point?entry.lat:entry.kind===0&&entry.lat?Math.sign(entry.lat)*90:0)*RAD;
  const lon=(entry.id==='date-line'?192:entry.kind===1?entry.lon+28:entry.lon)*RAD;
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
 // Base graticule is independent of the ten selectable curriculum features.
 // Intervals are standard angular increments, selected in CSS pixels rather
 // than device pixels. Limit the sampled geographic cap to the view, even
 // when the camera is zoomed to an individual city.
 const intervals=[1/60,1/30,1/12,1/6,.25,.5,1,2,5,10,15,20,30,45,60,90];
 function adaptiveInterval(pixelPerDegree,target=65){
  return intervals.find(n=>n*pixelPerDegree>=target)||90;
 }
 const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
 function gridAngle(n,axis,lang){
  const sec=Math.round(Math.abs(n)*3600),deg=Math.floor(sec/3600),min=Math.floor(sec%3600/60),s=sec%60;
  const dir=sec===0||deg===180?'':' '+locale(lang).directions[axis==='lat'?(n>0?0:1):(n>0?2:3)];
  return deg+'°'+(min||s?min+'′':'')+(s?s+'″':'')+dir;
 }
 // Geographic bounds of the visible screen's enclosing spherical cap.
 function adaptiveGeometry(w,h,zoom,lon,lat,project){
  const radius=Math.min(w,h)*.445*zoom;
  if(!Number.isFinite(radius)||radius<=0)return {lines:[],latStep:90,lonStep:90};
  const cap=Math.asin(Math.min(1,Math.hypot(w/2,h/2)/radius))+1e-8;
  const phiMin=Math.max(-90,(lat-cap)/RAD),phiMax=Math.min(90,(lat+cap)/RAD);
  const allLongitudes=cap>=Math.PI/2-Math.abs(lat);
  const lambdaHalf=allLongitudes?180:Math.asin(clip(Math.sin(cap)/Math.cos(lat),0,1))/RAD;
  const lambda0=lon/RAD,lambdaMin=lambda0-lambdaHalf,lambdaMax=lambda0+lambdaHalf;
  const pixels=radius*RAD;
  const latStep=adaptiveInterval(pixels),lonStep=adaptiveInterval(pixels*Math.max(.000001,Math.cos(lat),Math.sin(cap*.65)));
  const lines=[];
  function makeLine(axis,angle,from,to){
   const fixed=angle*RAD;
   const samplePixels=radius*(axis==='lat'?Math.max(.0001,Math.cos(fixed)):1);
   const maxStep=Math.min(2,Math.max(.002,5/Math.max(1,samplePixels)/RAD));
   const count=Math.max(1,Math.ceil((to-from)/maxStep)),paths=[];
   const at=t=>axis==='lat'?project(fixed,t*RAD):project(t*RAD,fixed);
   let segment=null;
   // Clip the line against the stage, after separately clipping the horizon.
   function clipScreen(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;
    for(const [p,q] of [[-dx,a.x],[dx,w-a.x],[-dy,a.y],[dy,h-a.y]]){
     if(!p){if(q<0)return null;continue;}
     const t=q/p;
     if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
     if(lo>hi)return null;
    }
    return [{x:a.x+dx*lo,y:a.y+dy*lo},{x:a.x+dx*hi,y:a.y+dy*hi}];
   }
   let prev=at(from);
   for(let i=1;i<=count;i++){
    const a=from+(to-from)*(i-1)/count,b=from+(to-from)*i/count;
    const next=at(b),pv=prev.vis>=0,nv=next.vis>=0;
    let left=prev,right=next;
    if(pv!==nv){
     let lo=a,hi=b;
     for(let j=0;j<14;j++){const m=(lo+hi)/2;if((at(m).vis>=0)===pv)lo=m;else hi=m;}
     const cross=at((lo+hi)/2);
     if(pv)right=cross;else left=cross;
    }
    const pair=(pv||nv)&&clipScreen(left,right);
    if(pair){
     if(!segment||Math.hypot(segment.at(-1).x-pair[0].x,segment.at(-1).y-pair[0].y)>.03){
      segment=[pair[0]];paths.push(segment);
     }
     segment.push(pair[1]);
    }else segment=null;
    prev=next;
   }
   const visibleLength=paths.reduce((sum,path)=>sum+path.slice(1).reduce((d,v,i)=>d+Math.hypot(v.x-path[i].x,v.y-path[i].y),0),0);
   if(visibleLength>=10)lines.push({axis,angle:axis==='lat'?angle:((angle+180)%360+360)%360-180,paths,visibleLength});
  }
  for(let i=Math.ceil(phiMin/latStep);i<=Math.floor(phiMax/latStep);i++){
   const angle=i*latStep;if(Math.abs(angle)<90-1e-8)makeLine('lat',angle,lambdaMin,lambdaMax);
  }
  const seen=new Set();
  for(let i=Math.ceil(lambdaMin/lonStep);i<=Math.floor(lambdaMax/lonStep);i++){
   const a=i*lonStep,k=Math.round((((a+180)%360+360)%360-180)*3600);
   if(seen.has(k))continue;seen.add(k);makeLine('lon',a,phiMin,phiMax);
  }
  return {lines,latStep,lonStep};
 }
 function drawAdaptiveGrid(lineCtx,textCtx,project,w,h,zoom,lon,lat,lang,obstacles=[],selected){
  const frame=adaptiveGeometry(w,h,zoom,lon,lat,project);
  lineCtx.save();textCtx.save();
  lineCtx.lineCap='round';lineCtx.lineJoin='round';
  lineCtx.strokeStyle='rgba(8,25,42,.49)';lineCtx.lineWidth=1.5;
  function paint(){
   lineCtx.beginPath();
   for(const line of frame.lines){
    // Leave the selected line to its existing high-contrast curriculum overlay.
    if(selected&&((selected.kind===0&&line.axis==='lat'&&Math.abs(selected.lat-line.angle)<1e-7)||(selected.kind===1&&selected.id!=='date-line'&&line.axis==='lon'&&Math.abs(Math.sin((selected.lon-line.angle)*RAD/2))<1e-7)))continue;
    for(const path of line.paths){lineCtx.moveTo(path[0].x,path[0].y);for(const p of path.slice(1))lineCtx.lineTo(p.x,p.y);}
   }
   lineCtx.stroke();
  }
  paint();lineCtx.strokeStyle='rgba(232,246,255,.49)';lineCtx.lineWidth=.65;paint();
  textCtx.font='600 10px system-ui,sans-serif';textCtx.textBaseline='middle';textCtx.textAlign='left';textCtx.lineWidth=2.8;textCtx.strokeStyle='rgba(5,20,33,.93)';textCtx.fillStyle='#e7f5ff';
  const occupied=obstacles.slice(),labels=[];
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  // Prefer window-edge crossings. At overview scale the globe is wholly
  // inside the window, so use the corresponding ends of its visible arcs.
  for(const line of frame.lines.slice().sort((a,b)=>b.visibleLength-a.visibleLength)){
   if(selected&&((selected.kind===0&&line.axis==='lat'&&Math.abs(selected.lat-line.angle)<1e-7)||(selected.kind===1&&selected.id!=='date-line'&&line.axis==='lon'&&Math.abs(Math.sin((selected.lon-line.angle)*RAD/2))<1e-7)))continue;
   const text=gridAngle(line.angle,line.axis,lang),tw=textCtx.measureText(text).width;
   const pts=line.paths.flat(), candidates=pts.filter((_,i)=>i%Math.max(1,Math.floor(pts.length/40))===0);
   for(const p of line.paths){candidates.push(p[0],p.at(-1));}
   const rank=p=>line.axis==='lat'?Math.min(p.x,w-p.x):Math.min(p.y,h-p.y);
   candidates.sort((a,b)=>rank(a)-rank(b));
   const nearest=rank(candidates[0]);
   for(const p of candidates){
    if(rank(p)-nearest>Math.max(22,Math.min(w,h)*.065))break;
    const left=clip(p.x+(p.x<w/2?5:-tw-5),4,Math.max(4,w-tw-4));
    const top=clip(p.y+(line.axis==='lon'?(p.y<h/2?7:-7):0),8,h-8);
    const box={x:left-5,y:top-9,w:tw+10,h:18};
    if(occupied.some(b=>overlaps(box,b)))continue;
    textCtx.strokeText(text,left,top);textCtx.fillText(text,left,top);occupied.push(box);
    labels.push({axis:line.axis,angle:line.angle,text,x:left,y:top});break;
   }
  }
  lineCtx.restore();textCtx.restore();
  return {latStep:frame.latStep,lonStep:frame.lonStep,lines:frame.lines.length,labels};
 }
 function controls(panel,getState,choose){
  const title=panel.querySelector('summary'),list=panel.querySelector('#graticuleGroups');
  let language='',available=false;
  const pointAt=(entry,project)=>project(entry.lat*RAD,entry.lon*RAD);
  function sync(){
   const {grade,mode,lang,selected}=getState();
   const allowed=grade===6&&mode==='physical';
   if(!allowed&&available)panel.open=false;
   panel.hidden=!allowed;available=allowed;
   if(!allowed)return;
   if(language!==lang){
    language=lang;title.textContent=locale(lang).title;
    list.replaceChildren(...entries.map(entry=>{
     const li=document.createElement('li'),button=document.createElement('button');
     button.type='button';button.dataset.graticuleId=entry.id;button.className='place';
     const dot=document.createElement('span'),text=document.createElement('span'),name=document.createElement('strong'),kind=document.createElement('small');
     dot.className='dot';name.textContent=label(entry,lang);kind.textContent=type(entry,lang);
     text.append(name,kind);button.append(dot,text);
     li.append(button);return li;
    }));
   }
   for(const button of list.querySelectorAll('button')){
    const active=selected===button.dataset.graticuleId;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
   }
  }
  list.addEventListener('click',event=>{
   const id=event.target.closest('button[data-graticule-id]')?.dataset.graticuleId;
   if(id&&available)choose(id);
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
   const entry=available&&byId.get(getState().selected);
   if(!entry)return null;
   let labelPoint=null;
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
   if(entry.kind!==2){
    const paths=segments(entry,project);
    ctx.globalAlpha=.96;ctx.strokeStyle='#15243e';ctx.lineWidth=7;paintLine(ctx,paths);
    ctx.strokeStyle='#ffd234';ctx.lineWidth=4;paintLine(ctx,paths);
    const sorted=paths.flat().filter(p=>p.vis>=-.00001&&p.x>=28&&p.x<=w-36&&p.y>=36&&p.y<=h-45);
    sorted.sort((a,b)=>Math.hypot(a.x-w*.46,a.y-h*.37)-Math.hypot(b.x-w*.46,b.y-h*.37));
    labelPoint=sorted[0]||null;
   }else{
    const p=pointAt(entry,project),r=7.5;
    if(p.vis>=-.00001&&p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h){
     ctx.beginPath();
     ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r);ctx.lineTo(p.x-r,p.y);ctx.closePath();
     ctx.fillStyle='#ffd234';ctx.fill();
     ctx.strokeStyle='#15243e';ctx.lineWidth=2.45;ctx.stroke();
     labelPoint=p;
    }
   }
   ctx.restore();
   return {labelPoint};
  }
  function hit(x,y,project,touch=false){
   const entry=available&&byId.get(getState().selected);
   if(!entry)return null;
   let closest=touch?12:7,hit=null;
   if(entry.kind===2){
    const p=pointAt(entry,project),d=Math.hypot(p.x-x,p.y-y);
    return p.vis>=-.00001&&d<closest+2?{id:entry.id,d}:null;
   }
   for(const path of segments(entry,project)){
    for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
     const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
     const d=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
     if(d<closest){closest=d;hit={id:entry.id,d};}
    }
   }
   return hit;
  }
  return {sync,draw,hit};
 }
 return {entries,get:id=>byId.get(id),label,mapLabel,coordinates,type,meta,language:locale,sample,segments,focus,controls,adaptiveInterval,adaptiveGeometry,drawAdaptiveGrid,gridAngle};
});
