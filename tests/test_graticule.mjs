import assert from 'node:assert/strict';
import '../public/globus/graticule.js';
const g=globalThis.GLOBE_GRATICULE;
const R=Math.PI/180;
const ids=['north-pole','south-pole','parallel-0','meridian-0','north-tropic','south-tropic','north-polar-circle','south-polar-circle','meridian-180','date-line'];
assert.deepEqual(g.entries.map(e=>e.id),ids);
assert.deepEqual(g.entries.map(e=>g.label(e,'ru')),['Северный полюс','Южный полюс','Экватор','Нулевой меридиан','Северный тропик','Южный тропик','Северный полярный круг','Южный полярный круг','Меридиан 180','Линия перемены дат']);
assert.deepEqual(g.entries.filter(e=>e.kind===0).map(e=>e.lat),[0,23+26/60,-23-26/60,66+34/60,-66-34/60]);
assert.deepEqual(g.entries.filter(e=>e.kind===2).map(e=>[e.lat,e.lon]),[[90,0],[-90,0]]);
const raw=(phi,lam)=>({x:lam/R,y:phi/R,vis:1});
const lineCoordinates=id=>g.segments(g.get(id),raw).flat();
const dateline=lineCoordinates('date-line');
assert(dateline.some(p=>p.x<170&&p.y>60),'Date line bends west in the Bering region');
assert(dateline.some(p=>p.x>209&&p.y<0),'Date line bends east around Kiribati');
assert(lineCoordinates('meridian-180').every(p=>Math.abs(p.x-180)<1e-10),'180th meridian stays straight and separate');
const project=(lon,lat,r,x0=0,y0=0)=>(phi,lam)=>{
 const d=lam-lon,c=Math.cos(phi);
 return {x:x0+r*c*Math.sin(d),y:y0+r*(Math.sin(lat)*c*Math.cos(d)-Math.cos(lat)*Math.sin(phi)),
 vis:Math.sin(lat)*Math.sin(phi)+Math.cos(lat)*c*Math.cos(d)};
};
for(const entry of g.entries){
 for(const lang of ['ru','be','en']){
  assert(g.coordinates(entry,lang).includes('°'));
  assert(g.mapLabel(entry,lang).includes(g.coordinates(entry,lang)));
 }
 if(entry.kind===2)continue;
 if(entry.id!=='date-line')for(const t of [-90,-47,0,47,90]){
  const [phi,lam]=g.sample(entry,t);
  assert.equal(phi,(entry.kind===0?entry.lat:t)*R);
  assert.equal(lam,(entry.kind===1?entry.lon:t)*R);
 }
 for(const lon of [-179,-88,0,95,179]) for(const lat of [-80,-30,0,48,80]){
  const p=project(lon*R,lat*R,100);
  for(const path of g.segments(entry,p)){
   assert(path.length>=2);
   assert(path.every(v=>v.vis>=-0.00002&&Math.hypot(v.x,v.y)<=100.000001));
   assert(path.slice(1).every((v,i)=>Math.hypot(v.x-path[i].x,v.y-path[i].y)<3.6),'no hidden hemisphere bridge at horizon');
  }
 }
 for(const [w,h] of [[370,410],[910,620],[1000,430],[300,300]]){
  const c=g.focus(entry,w,h),r=Math.min(w,h)*.445*c.zoom;
  const p=project(c.lon,c.lat,r,w/2,h/2);
  const pts=g.segments(entry,p).flat();
  assert(pts.length>10,entry.id+' has visible arc');
  assert(pts.every(v=>v.x>=8&&v.x<=w-8&&v.y>=8&&v.y<=h-8),entry.id+' cropped '+w+'×'+h);
  if(entry.kind===1){
   for(const z of [-90,90])assert(Math.min(...pts.map(v=>Math.hypot(v.x-w/2,v.y-p(z*R,0).y)))<.0001,entry.id+' reaches pole '+z);
  }else if(entry.lat){
   assert(Math.hypot(pts[0].x-pts.at(-1).x,pts[0].y-pts.at(-1).y)<.0001,entry.id+' whole circle');
  }
 }
}
assert.equal(g.coordinates(g.get('north-tropic'),'ru'),'23°26′ с. ш.');
assert.equal(g.coordinates(g.get('south-polar-circle'),'be'),'66°34′ пд. ш.');
assert.equal(g.coordinates(g.get('date-line'),'en'),'≈ 180°');
assert.equal(g.coordinates(g.get('meridian-180'),'en'),'180°');
console.log('10 curriculum features, spherical sampling, horizon, antimeridian and fit verified');
for(const [w,h] of [[320,300],[900,650]]) for(const lat of [-90,-83,-45,0,53,83,90]) for(const lon of [-179,0,179]) for(const zoom of [.16,1,5,20,100,650]){
 const geometry=g.adaptiveGeometry(w,h,zoom,lon*R,lat*R,project(lon*R,lat*R,Math.min(w,h)*.445*zoom,w/2,h/2));
 assert(geometry.lines.length>0&&geometry.lines.length<120,JSON.stringify({w,h,lat,lon,zoom,count:geometry.lines.length}));
 assert(geometry.lines.every(line=>line.paths.every(path=>path.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-.001&&p.x<=w+.001&&p.y>=-.001&&p.y<=h+.001))));
 assert.equal(new Set(geometry.lines.map(line=>line.axis+'-'+Math.round(line.angle*3600))).size,geometry.lines.length);
}
assert(g.adaptiveInterval(200)<g.adaptiveInterval(5));
assert.equal(g.gridAngle(-.25,'lat','en'),'0°15′ S');
assert.equal(g.gridAngle(180,'lon','ru'),'180°');
console.log('Adaptive grid: 252 camera cases, stage clipping, no duplicate dateline, fine intervals');
