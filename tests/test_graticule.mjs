import assert from 'node:assert/strict';
import '../public/globus/graticule.js';
const g=globalThis.GLOBE_GRATICULE;
const R=Math.PI/180;
const parallels=[-75,-60,-45,-30,-15,0,15,30,45,60,75,-23-26/60,23+26/60,-66-34/60,66+34/60].sort((a,b)=>a-b);
const meridians=Array.from({length:24},(_,i)=>-165+15*i);
assert.equal(new Set(g.entries.map(e=>e.id)).size,45);
assert.deepEqual(g.entries.filter(e=>e.kind===0).map(e=>e.lat).sort((a,b)=>a-b),parallels);
assert.deepEqual(g.entries.filter(e=>e.kind===1).map(e=>e.lon).sort((a,b)=>a-b),meridians);
assert.deepEqual(g.entries.filter(e=>e.kind===2).map(e=>[e.lat,e.lon]).sort(),[[90,0],[-90,0],[0,0],[0,90],[0,-90],[0,180]].sort());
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
 for(const t of [-90,-47,0,47,90]){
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
assert.equal(g.coordinates(g.get('equator-90w'),'en'),'0° · 90° W');
assert.equal(g.coordinates(g.get('meridian-180'),'en'),'180°');
console.log('45 objects, spherical sampling, horizon, antimeridian and fit verified');
