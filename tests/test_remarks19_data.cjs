const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root='public/globus/';
const window={}, ctx=vm.createContext({window});
for(const f of ['pacific-areas.js','water-focus.js','belarus-summits-satellites.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),ctx);
const areas=window.GLOBE_PACIFIC_AREAS;
assert.equal(Object.keys(areas).length,4);
assert.equal(areas['Чилийский жёлоб'].source.featureId,592);
for(const [n,a] of Object.entries(areas)){
 assert(a.rings.length&&a.rings.every(r=>r.length>=4&&r.every(([y,x])=>Math.abs(y)<=90&&Math.abs(x)<=180)));
 assert(a.source.licenseUrl.startsWith('https://'));
}
const canals=JSON.parse(fs.readFileSync(root+'belarus-canals-osm.json')).canals;
assert.equal(canals.length,2);
for(const f of canals)for(const [w,h] of [[390,468],[1000,760]]){
 const steps=f.paths.flat();
 const [lon,lat]=steps[Math.floor(steps.length/2)];
 const fit=window.GLOBE_WATER_FOCUS.focusFor({rawName:f.name,rawType:'Канал',lon,lat},null,null,{canals},w,h);
 assert(fit&&fit.hydro.f===f);
 const s=Math.sin(fit.lat),c=Math.cos(fit.lat),rad=Math.PI/180,r=.445*Math.min(w,h)*fit.zoom;
 for(const [x,y] of steps){
  const ph=y*rad,dx=x*rad-fit.lon,xx=r*Math.cos(ph)*Math.sin(dx)+w/2,yy=h/2-r*(c*Math.sin(ph)-s*Math.cos(ph)*Math.cos(dx));
  assert(xx>6&&xx<w-6&&yy>6&&yy<h-6,f.name+' geometry not fully framed');
 }
}
const bel=window.GLOBE_BELARUS_SUMMITS;
assert.equal(bel.satellites.length,6);
assert.equal(new Set(bel.satellites.map(x=>x.en)).size,6);
assert.equal(bel.summit('Белорусская гряда','ru').height,345);
assert.equal(bel.summit('Мозырская гряда','en').height,220.7);
console.log('Verified four Pacific overlays, both exact canal fits and Belarusian summit/satellite metadata');
