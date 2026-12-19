/* Each selection has its own coastline-masked raster plus an independent directed vector. */
(function(){
'use strict';
const data=window.GLOBE_OCEAN_CURRENT_DATA;
if(!data)return;
const RAD=Math.PI/180;
const palette={warm:{rgb:[241,60,54],line:'#ff5e55'},cold:{rgb:[88,211,255],line:'#80dcff'}};
const words={
 ru:['Акватория','Преобладающее направление','Характер течения','Тёплое течение','Холодное течение'],
 be:['Акваторыя','Пераважны напрамак','Характар цячэння','Цёплае цячэнне','Халоднае цячэнне'],
 en:['Location','Predominant direction','Current type','Warm current','Cold current']
};
const locale=lang=>({ru:0,be:1,en:2})[lang]??0;
const get=o=>o?.rawType==='Течение'&&Object.hasOwn(data.records,o.rawName)?data.records[o.rawName]:null;
const focus=r=>({lat:r.view[0]*RAD,lon:r.view[1]*RAD,zoom:r.view[2]});
function fact(r,lang){
 const l=locale(lang),v=words[lang]||words.ru;
 const rows=[[v[2],v[r.kind==='warm'?3:4]],[v[0],r.where[l]],[v[1],r.flow[l]]];
 if(r.detail?.[l])rows.push(r.detail[l].split('|'));
 return {rows,source:r.source||'https://www.noaa.gov/jetstream/ocean/circulations/jetstream-max-major-ocean-currents'};
}
function legend(root,lang){
 if(!root)return;
 const v=words[lang]||words.ru;
 Object.keys(palette).forEach((kind,i)=>{
  const row=root.ownerDocument.createElement('div'),chip=root.ownerDocument.createElement('i'),label=root.ownerDocument.createElement('span');
  row.className='legend-row';chip.className='legend-mark';chip.style.backgroundColor=palette[kind].line;
  chip.setAttribute('aria-hidden','true');label.textContent=v[3+i]+' →';
  row.append(chip,label);root.append(row);
 });
}
const wrap=n=>((n%360+540)%360)-180;
const viewClamp=x=>Math.max(-1,Math.min(1,x));

function rasterGrid(record){
 const plane=new Uint8Array(data.w*data.h);
 for(const [y,...spans] of record.raster)
  for(let i=0;i<spans.length;i+=3){const p=y*data.w+spans[i];plane.fill(spans[i+2],p,p+spans[i+1]);}
 return plane;
}
function renderRaster(record,grid,image,w,h,lon,lat,zoom){
 const {width:sw,height:sh,data:rgba}=image;
 const [r,g,b]=palette[record.kind].rgb;
 const radius=.445*Math.min(w,h)*zoom, sin=Math.sin(lat),cos=Math.cos(lat),k=1/RAD;
 const stepX=w/sw/radius,stepY=h/sh/radius;
 let painted=0;
 for(let j=0,i=0;j<sh;j++){
  const y=h/2/radius-(j+.5)*stepY;
  for(let v=0;v<sw;v++,i+=4){
   const x=(v+.5)*stepX-w/2/radius,d=1-x*x-y*y;
   let a=0;
   if(d>0){
    const z=Math.sqrt(d), uy=Math.min(data.h-1,Math.floor((90-Math.asin(viewClamp(z*sin+y*cos))*k)*data.h/180));
    const ux=Math.floor((180+wrap((lon+Math.atan2(x,z*cos-y*sin))*k))*data.w/360);
    a=grid[uy*data.w+ux];
   }
   rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=a;
   if(a)painted++;
  }
 }
 return painted;
}
function vector(ctx,record,project,w,h){
 const segments=[];
 const safe=p=>p.vis>.025&&p.x>=14&&p.x<=w-14&&p.y>=14&&p.y<=h-14;
 for(const ring of record.paths){
  let run=[];
  for(const [lon,lat] of ring){
   const p=project(lat*RAD,lon*RAD);
   if(p.vis>.009){run.push(p);continue;}
   if(run.length>1)segments.push(run);run=[];
  }
  if(run.length>1)segments.push(run);
 }
 if(!segments.length)return null;
 ctx.save();ctx.beginPath();
 let head=null,score=-Infinity;
 for(const s of segments){
  ctx.moveTo(s[0].x,s[0].y);
  let length=0;
  for(let i=1;i<s.length;i++){
   const p=s[i];ctx.lineTo(p.x,p.y);
   length+=Math.hypot(p.x-s[i-1].x,p.y-s[i-1].y);
   if(!safe(p)||length<12)continue;
   let j=i-1;
   while(j>0&&Math.hypot(p.x-s[j].x,p.y-s[j].y)<9)j--;
   // A circle has no final downstream endpoint. Use its near-side,
   // central reach rather than putting an arrow on the anti-meridian seam.
   const rank=record.id==='west-wind-drift'?-Math.hypot(p.x-w/2,p.y-h/2):length;
   if(rank>=score){
    const dx=p.x-s[j].x,dy=p.y-s[j].y,mag=Math.hypot(dx,dy);
    if(mag>=7){score=rank;head={x:p.x,y:p.y,dx:dx/mag,dy:dy/mag};}
   }
  }
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.lineWidth=7;ctx.strokeStyle='#05223c';ctx.stroke();
 ctx.lineWidth=4;ctx.strokeStyle=palette[record.kind].line;ctx.stroke();
 ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.62)';ctx.stroke();
 if(head){
  const {x,y,dx,dy}=head;
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.lineTo(x-16*dx-7*dy,y-16*dy+7*dx);
  ctx.lineTo(x-11*dx,y-11*dy);
  ctx.lineTo(x-16*dx+7*dy,y-16*dy-7*dx);
  ctx.closePath();ctx.strokeStyle='#05223c';ctx.lineWidth=2.8;ctx.stroke();
  ctx.fillStyle=palette[record.kind].line;ctx.fill();
 }
 ctx.restore();return head;
}
function renderer(doc){
 const surface=doc.createElement('canvas'),rc=surface.getContext('2d');
 let selected=null,grid=null,image=null,key='',pixels=0;
 return function draw(out,record,project,w,h,lon,lat,zoom){
  if(!record||!rc||!w||!h)return null;
  if(selected!==record){selected=record;grid=rasterGrid(record);key='';}
  const scale=Math.min(1,490/Math.max(w,h)),sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
  if(!image||surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh;image=rc.createImageData(sw,sh);key='';}
  const stamp=[w,h,lon,lat,zoom].join('/');
  if(stamp!==key){pixels=renderRaster(record,grid,image,w,h,lon,lat,zoom);rc.putImageData(image,0,0);key=stamp;}
  if(pixels)out.drawImage(surface,0,0,w,h);
  return {pixels,head:vector(out,record,project,w,h)};
 };
}
window.GLOBE_OCEAN_CURRENTS={get,focus,fact,legend,renderer,rasterGrid,renderRaster,palette};
})();
