const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root='public/globus/';
const window={}, ctx=vm.createContext({window});
for(const f of ['pacific-areas.js','objects.js','water-focus.js','belarus-summits-satellites.js','area-renderer.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),ctx);
const areas=window.GLOBE_PACIFIC_AREAS;
assert.equal(Object.keys(areas).length,6);
const chile=areas['Чилийский жёлоб'];
assert.equal(chile.source.featureId,2412);assert.equal(chile.sourceIds[0],26);
assert.equal(chile.source.gazetteerFeatureName,'Peru-Chile Trench');
const canada=areas['Канадская котловина'], northeast=areas['Северо-Восточная котловина'];
assert.equal(canada.source.featureId,471);assert.equal(northeast.sourceIds[0],9822);
assert.equal(northeast.source.sourceDepthM,5300);assert.equal(northeast.source.acufUfi,-154712);
function extent(shape){const points=shape.rings.flat();return [Math.min(...points.map(p=>p[0])),Math.max(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[1]))];}
const [chS,chN,chW,chE]=extent(chile);
assert(chS > -38 && chS < -37 && chN > -16 && chN < -15 && chW > -77 && chE < -70 && chN-chS>20 && chE-chW<6,'Chile trench must follow Chile coast, not the southern tip of South America');
assert.deepEqual(extent(canada),[72.2676,82.5601,-158.226,-128.5924]);
const [neS,neN,neW,neE]=extent(northeast);
assert(neS>9&&neS<11&&neN>49&&neN<51&&neW>-180&&neW<-175&&neE>-135&&neE<-130,'Only documented eastern Pacific deep core, not the combined North Pacific basin');
function contains(s,y,x){let hit=false;for(const ring of s.rings)for(let i=1,j=0;i<ring.length;j=i++){const a=ring[j],b=ring[i];if((a[0]>y)!==(b[0]>y)&&x<(b[1]-a[1])*(y-a[0])/(b[0]-a[0])+a[1])hit=!hit;}return hit;}
for(const [shape,ref] of [[chile,[-26.7125,-71.71114]],[canada,[77.41,-143.05]],[northeast,[35,-150]],[northeast,[20,-140]]])assert(contains(shape,...ref),shape.name+' source point must be inside visible geometry');
assert(!contains(chile,-54.96,-73.87));assert(!contains(chile,-10,-78));assert(!contains(northeast,34,155));
const basinRows=Object.entries(window.GLOBE_CATALOG).flatMap(([grade,groups])=>groups.flatMap(([,rows])=>rows.split(';').map(r=>[Number(grade),...r.split('|')]))).filter(r=>r[4]==='Котловина'||r[4]==='Океаническая котловина');
assert.equal(basinRows.length,2,'Update coverage when an ocean-floor basin is added');
for(const [grade,name,lat,lon] of basinRows){const area=areas[name];assert(area&&area.grade===grade&&area.quality==='documented-basin-area'&&contains(area,+lat,+lon),name+' missing outline or incorrect grade');}
const chRow=window.GLOBE_CATALOG[7].flatMap(([,rows])=>rows.split(';')).find(r=>r.startsWith(chile.name+'|')).split('|');assert(contains(chile,+chRow[1],+chRow[2]),'Trench catalogue marker must move into corrected area');
const registry={get(name){return areas[name];}};
for(const shape of [chile,canada,northeast]){
 const o={rawName:shape.name,rawType:shape===chile?'Желоб':'Котловина',lat:shape.rings[0][0][0],lon:shape.rings[0][0][1]};
 for(const [w,h] of [[390,468],[1000,760]]){
  const fit=window.GLOBE_WATER_FOCUS.focusFor(o,registry,null,null,w,h);assert(fit&&fit.area===shape);
  const s=Math.sin(fit.lat),c=Math.cos(fit.lat),rad=Math.PI/180,r=.445*Math.min(w,h)*fit.zoom;
  for(const [lat,lon] of shape.rings.flat()){
   const ph=lat*rad,dx=lon*rad-fit.lon,xx=r*Math.cos(ph)*Math.sin(dx)+w/2,yy=h/2-r*(c*Math.sin(ph)-s*Math.cos(ph)*Math.cos(dx));
   assert(xx>6&&xx<w-6&&yy>6&&yy<h-6,shape.name+' geometry not fully framed');
  }
 }
}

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
console.log('Verified six seafloor/Pacific overlays, both catalogue basin extents, Chile coastal orientation, desktop/mobile focus, canal fits and Belarusian summit/satellite metadata');
