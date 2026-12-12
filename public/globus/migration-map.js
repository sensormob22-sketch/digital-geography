/* Schematic great-circle lines for curriculum migration corridors.
   These are visual links between country reference centres, not literal routes. */
(function(){
'use strict';
const routes={
'Мексика — США':{from:[19.43,-99.13],to:[38.90,-77.04],focus:{lat:29,lon:-99,zoom:1.75}},
'Афганистан — Иран':{from:[34.53,69.17],to:[35.69,51.39],focus:{lat:35,lon:60,zoom:2.55}},
'Сирия — Турция':{from:[33.51,36.29],to:[39.93,32.86],focus:{lat:36.5,lon:34.5,zoom:3.0}},
'Россия — Украина':{from:[55.75,37.62],to:[50.45,30.52],focus:{lat:53,lon:35,zoom:3.0}},
'Индия — ОАЭ':{from:[28.61,77.21],to:[24.45,54.37],focus:{lat:26,lon:63,zoom:2.4}}
};
const RAD=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function vector(point){
 const lat=point[0]*RAD,lon=point[1]*RAD,c=Math.cos(lat);
 return [c*Math.cos(lon),Math.sin(lat),c*Math.sin(lon)];
}
function interpolate(a,b,t){
 const dot=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1),omega=Math.acos(dot),sin=Math.sin(omega);
 if(Math.abs(sin)<1e-8)return a.map((v,i)=>v+(b[i]-v)*t);
 const x=Math.sin((1-t)*omega)/sin,y=Math.sin(t*omega)/sin;
 return [a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y];
}
function draw(ctx,project,rawName){
 const route=routes[rawName];if(!route)return null;
 const a=vector(route.from),b=vector(route.to),samples=72;
 ctx.save();ctx.lineWidth=3.1;ctx.strokeStyle='#ff8b45';ctx.lineCap='round';ctx.lineJoin='round';
 let started=false,segments=0,last=null,previous=null;
 ctx.beginPath();
 for(let i=0;i<=samples;i++){
  const v=interpolate(a,b,i/samples),lat=Math.asin(clamp(v[1],-1,1)),lon=Math.atan2(v[2],v[0]);
  const p=project(lat,lon);
  if(p.vis<=0.015){if(started){segments++;started=false;}continue;}
  if(!started){ctx.moveTo(p.x,p.y);started=true;}else ctx.lineTo(p.x,p.y);
  previous=last;last=p;
 }
 if(started)segments++;
 ctx.stroke();
 const start=project(route.from[0]*RAD,route.from[1]*RAD),end=project(route.to[0]*RAD,route.to[1]*RAD);
 for(const p of [start,end]){
  if(p.vis<=0.015)continue;
  ctx.beginPath();ctx.arc(p.x,p.y,5.5,0,Math.PI*2);ctx.fillStyle='#ff8b45';ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
 }
 if(end.vis>0.015&&previous){
  const angle=Math.atan2(end.y-previous.y,end.x-previous.x);
  ctx.save();ctx.translate(end.x,end.y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-11,-5);ctx.lineTo(-11,5);ctx.closePath();
  ctx.fillStyle='#ff8b45';ctx.fill();ctx.restore();
 }
 ctx.restore();
 return {name:rawName,segments:segments};
}
function focus(rawName){return routes[rawName]?.focus||null;}
window.GLOBE_MIGRATION_MAP={draw,focus};
})();