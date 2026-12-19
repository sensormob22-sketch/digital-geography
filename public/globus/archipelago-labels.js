/* Focused island annotations for a selected school archipelago. */
(function(){
'use strict';
const rad=Math.PI/180,margin=8,gap=3,lineHeight=13,font='700 11px system-ui,"Segoe UI",sans-serif';
const headings={ru:'Крупные острова архипелага',be:'Буйныя астравы архіпелага',en:'Major islands of the archipelago'};
const islands=o=>o?.rawType==='Архипелаг'&&Object.hasOwn(window.GLOBE_ARCHIPELAGO_ISLANDS||{},o.rawName)
 ?window.GLOBE_ARCHIPELAGO_ISLANDS[o.rawName]
  .slice().sort((a,b)=>(b.areaKm2||0)-(a.areaKm2||0)).slice(0,3):[];
const delta=(origin,lon)=>((lon-origin+540)%360)-180;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function focus(o,area,w,h,maxZoom){
 const rows=islands(o);if(!rows.length||w<=0||h<=0)return null;
 const anchors=rows.map(({lat,lon})=>[lat,o.lon+delta(o.lon,lon)]);
 const vertices=(area?.rings||[]).flatMap(ring=>ring.map(([lat,lon])=>[lat,o.lon+delta(o.lon,lon)]));
 const all=[...anchors,...vertices];
 const lats=all.map(p=>p[0]),lons=all.map(p=>p[1]);
 const lat=clamp((Math.min(...lats)+Math.max(...lats))/2,-83,83)*rad;
 const lon=(Math.min(...lons)+Math.max(...lons))/2*rad;
 const sin=Math.sin(lat),cos=Math.cos(lat),unit=.445*Math.min(w,h);
 function fit(points,wide,tall){
  let x=0,y=0;
  for(const [phiDeg,lambda] of points){
   const phi=phiDeg*rad,d=lambda*rad-lon,c=Math.cos(phi);
   x=Math.max(x,Math.abs(c*Math.sin(d)));
   y=Math.max(y,Math.abs(cos*Math.sin(phi)-sin*c*Math.cos(d)));
  }
  return Math.min(w*wide/(2*unit*Math.max(.00001,x)),h*tall/(2*unit*Math.max(.00001,y)));
 }
 return {lon,lat,zoom:clamp(Math.min(fit(all,.89,.76),fit(anchors,rows.length>8?.41:.66,.58)),.55,maxZoom)};
}

function overlaps(a,b,padding=2){
 return a.x<b.x+b.w+padding&&a.x+a.w+padding>b.x&&a.y<b.y+b.h+padding&&a.y+a.h+padding>b.y;
}
function wrapText(ctx,text,limit){
 const lines=[];let current='';
 for(const word of text.split(/\s+/)){
  const next=current?current+' '+word:word;
  if(current&&ctx.measureText(next).width>limit){lines.push(current);current=word;}
  else current=next;
 }
 if(current)lines.push(current);
 return lines;
}
function localLayout(items,w,h,blocks){
 const boxes=[],anchors=items.map(({p})=>({x:p.x-4,y:p.y-4,w:8,h:8}));
 for(const row of items){
  const {p,w:width,h:height}=row;
  const left=p.x-width-11,right=p.x+11,top=p.y-height-9,bottom=p.y+9,cy=p.y-height/2;
  const side=p.x>w/2?[left,right]:[right,left];
  const options=[[side[0],cy],[side[1],cy],[side[0],top],[side[1],top],[side[0],bottom],[side[1],bottom],[p.x-width/2,top],[p.x-width/2,bottom]];
  const place=options.map(([x,y])=>({...row,x,y})).find(b=>b.x>=margin&&b.y>=margin&&b.x+b.w<=w-margin&&b.y+b.h<=h-margin&&
   ![...boxes,...anchors,...blocks].some(b2=>overlaps(b,b2)));
  if(!place)return null;
  boxes.push(place);
 }
 return boxes;
}
function columnLayout(items,w,h,ui){
 const {headers=[],controls,bottom=[]}=ui;
 const roof=Math.max(margin,...headers.map(b=>b.y+b.h+gap));
 const floor=Math.min(h-margin,...bottom.map(b=>Math.max(0,b.y-gap)));
 const byX=items.slice().sort((a,b)=>a.p.x-b.p.x||a.p.y-b.p.y);
 function place(rows,right){
  const sorted=rows.slice().sort((a,b)=>a.p.y-b.p.y||a.p.x-b.p.x);
  let min=right?margin:roof;
  let remain=sorted.reduce((sum,r)=>sum+r.h+gap,0)-gap;
  if(remain>floor-min)return null;
  let cost=0,placed=[];
  for(const r of sorted){
   const y=clamp(r.p.y-r.h/2,min,floor-remain);
   let edge=w-margin;
   if(right&&controls&&y<controls.y+controls.h+gap&&y+r.h>controls.y-gap)edge=Math.min(edge,controls.x-gap);
   const x=right?edge-r.w:margin;
   const box={...r,x,y};
   if(x<margin||[...headers,...bottom,controls].filter(Boolean).some(b=>overlaps(b,box,1)))return null;
   placed.push(box);min=y+r.h+gap;remain-=r.h+gap;
   cost+=Math.abs(y+r.h/2-r.p.y)+.4*Math.abs(x+r.w/2-r.p.x);
  }
  return {placed,cost};
 }
 let best=null,winning=Infinity;
 for(let k=0;k<=byX.length;k++){
  const left=place(byX.slice(0,k),false),right=place(byX.slice(k),true);
  if(!left||!right||left.placed.some(a=>right.placed.some(b=>overlaps(a,b))))continue;
  const cost=left.cost+right.cost;
  if(cost<winning){best=[...left.placed,...right.placed];winning=cost;}
 }
 return best;
}
function layout(ctx,o,lang,project,w,h,ui={},rows=islands(o)){
 if(!rows.length)return [];
 ctx.save();ctx.font=font;
 const cap=Math.max(46,Math.min(172,w*.34));
 const items=[];
 for(const row of rows){
  const p=project(row.lat*rad,row.lon*rad);
  if(p.vis<=.015||p.x<3||p.x>w-3||p.y<3||p.y>h-3)continue;
  const name=row[lang]||row.ru,lines=wrapText(ctx,name,cap-12);
  const width=Math.min(cap,Math.max(...lines.map(s=>ctx.measureText(s).width))+12);
  items.push({name,lines,p,w:width,h:lineHeight*lines.length+5});
 }
 ctx.restore();
 const blocks=[...(ui.headers||[]),...(ui.bottom||[]),ui.controls].filter(Boolean);
 if(items.length<=8){const nearby=localLayout(items,w,h,blocks);if(nearby)return nearby;}
 // On exceptionally short viewports, drop the last-priority items rather than
 // overlap labels or controls. The normal desktop and mobile fits keep all.
 for(let count=items.length;count>0;count--){
  const columns=columnLayout(items.slice(0,count),w,h,ui);
  if(columns)return columns;
 }
 return [];
}
function draw(ctx,boxes){
 if(!boxes.length)return;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.font=font;ctx.textBaseline='middle';
 for(const b of boxes){
  const x=b.p.x,y=b.p.y,cx=clamp(x,b.x+2,b.x+b.w-2),cy=clamp(y,b.y+2,b.y+b.h-2);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(cx,cy);
  ctx.strokeStyle='#09243c';ctx.lineWidth=2.8;ctx.stroke();
  ctx.strokeStyle='#d5faff';ctx.lineWidth=1;ctx.stroke();
 }
 for(const b of boxes){
  ctx.beginPath();ctx.arc(b.p.x,b.p.y,2.7,0,Math.PI*2);ctx.fillStyle='#edffff';ctx.fill();
  ctx.strokeStyle='#09243c';ctx.lineWidth=1;ctx.stroke();
 }
 for(const b of boxes){
  ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,5);
  ctx.fillStyle='rgba(8,33,59,.97)';ctx.fill();
  ctx.strokeStyle='#b9e8fc';ctx.lineWidth=.85;ctx.stroke();
  ctx.fillStyle='#fff';
  b.lines.forEach((s,i)=>ctx.fillText(s,b.x+6,b.y+2.5+lineHeight*(i+.5),b.w-12));
 }
 ctx.restore();
}
function updateAccessibleList(list,boxes,lang){
 const names=boxes.map(b=>b.name),key=JSON.stringify([lang,names]);
 if(!list||list.dataset.labels===key)return;
 list.dataset.labels=key;list.hidden=!names.length;
 list.setAttribute('aria-label',headings[lang]||headings.ru);
 list.replaceChildren(...names.map(name=>{
  const li=list.ownerDocument.createElement('li');li.textContent=name;return li;
 }));
}
window.GLOBE_ARCHIPELAGO_LABELS={islands,focus,layout,draw,updateAccessibleList};
})();
