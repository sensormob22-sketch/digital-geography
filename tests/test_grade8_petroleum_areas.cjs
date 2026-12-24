const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = f => fs.readFileSync(new URL('../' + f, 'file://' + __filename), 'utf8');
const sandbox = vm.createContext({window: {}});
for (const name of ['grade8-petroleum-areas', 'water-focus', 'area-renderer']) vm.runInContext(read('public/globus/' + name + '.js'), sandbox);
const {GLOBE_GRADE8_RESOURCE_AREAS: areas, GLOBE_WATER_FOCUS: focus, GLOBE_AREA_RENDERER: renderer} = sandbox.window;
const catalogue = read('public/globus/objects.js');
const lookup = { get: name => areas[name] };
assert.equal(Object.keys(areas).length, 7);
for (const [name, shape] of Object.entries(areas)) {
  const match = catalogue.match(new RegExp(name + '\\|(-?[\\d.]+)\\|(-?[\\d.]+)\\|Нефтегазоносная провинция'));
  assert.ok(match, name);
  const object = { rawName: name, lat: Number(match[1]), lon: Number(match[2]) };
  const contains = ring => {
    let hit = false;
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const [a,b]=ring[i], [c,d]=ring[j];
      if ((a>object.lat)!==(c>object.lat) && object.lon<(d-b)*(object.lat-a)/(c-a)+b) hit=!hit;
    }
    return hit;
  };
  assert.equal(shape.rings.filter(contains).length % 2, 1, name);
  assert.ok(shape.rings.flat().every(([lat,lon]) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat)<=90 && Math.abs(lon)<=180));
  assert.equal(renderer.activeArea(object, lookup, 'physical'), shape);
  assert.equal(renderer.activeArea(object, lookup, 'political'), null);
  for (const [w,h] of [[1365,735],[390,420]]) {
    const target = focus.focusFor(object, lookup, null, null, w,h);
    assert.ok(target.zoom > 1 && target.zoom < 40, name);
    assert.equal(target.area, shape);
    assert.equal(target.hydro, null);
  }
}
assert.equal(renderer.activeArea(null, lookup, 'physical'), null);
assert.equal(renderer.activeArea({rawName:'Тунгусский угольный бассейн'},lookup,'physical'),null);
// Exercise actual class-scoped resource lookup: only explicit Grade 7 resource
// catalogue entries are allowed alongside the original Grade 8 geometries.
vm.runInContext(catalogue,sandbox);
sandbox.RAW=sandbox.window.GLOBE_CATALOG;
const resourceFn=read('public/globus/index.html').match(/function schoolResourceArea\(name,object\)\{[\s\S]*?\n\}/)[0];
const resourceLookup=vm.runInContext('('+resourceFn+')',sandbox);
for(const [name,shape] of Object.entries(areas)){
 sandbox.grade=8;assert.equal(resourceLookup(name),shape);
 sandbox.grade=7;const expected=sandbox.RAW[7].some(([,rows])=>rows.split(';').some(r=>r.startsWith(name+'|')))?shape:null;
 assert.equal(resourceLookup(name),expected);
 assert.equal(resourceLookup(name,{rawType:'Страна'}),null);
 for(const grade of [6,9,10,11]){sandbox.grade=grade;assert.equal(resourceLookup(name),null);}
}
assert.match(read('public/sw.js'), /'globus\/grade8-petroleum-areas\.js'/);
console.log('7 Grade 8 petroleum areas: catalogue matches, interior markers, desktop/mobile focus, layer isolation, and precache registration passed.');

vm.runInContext(read('public/globus/grade8-coal-areas.js'), sandbox);
const coal = sandbox.window.GLOBE_GRADE8_COAL_AREAS;
const name = 'Канско-Ачинский буроугольный бассейн';
assert.deepEqual(Object.keys(coal), [name]);
const ringContains = ([lat,lon], ring) => {
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((a>lat)!==(c>lat)&&lon<(d-b)*(lat-a)/(c-a)+b)hit=!hit;
 }
 return hit;
};
const shape = coal[name], find = {get: n => coal[n]};
assert.equal(shape.rings.length,2);
assert(shape.rings.every(r => r.length>=20 && r[0][0]===r.at(-1)[0] && r[0][1]===r.at(-1)[1]));
assert(shape.rings.flat().every(([lat,lon])=>lat>54&&lat<61&&lon>85&&lon<100));
const match = catalogue.match(new RegExp(name+'\\|(-?[\\d.]+)\\|(-?[\\d.]+)\\|Угольный бассейн'));
assert.ok(match);
const obj={rawName:name,lat:Number(match[1]),lon:Number(match[2])};
for(const pt of [[obj.lat,obj.lon],[55.92,94.89],[55.56,89.02]])
 assert(shape.rings.some(r=>ringContains(pt,r)), pt.join(', '));
assert(!shape.rings.some(r=>ringContains([55.35,86.08],r)));
assert.equal(renderer.activeArea(obj,find,'physical'),shape);
assert.equal(renderer.activeArea(obj,find,'political'),null);
for(const [w,h] of [[1365,735],[390,420]]){
 const target=focus.focusFor(obj,find,null,null,w,h);
 assert(target.zoom>1&&target.zoom<40);
 assert.equal(target.area,shape);
}
assert.match(read('public/sw.js'), /'globus\/grade8-coal-areas\.js'/);
console.log('Rosnedra coal outline: topology parts, controls, focus and precache passed.');

vm.runInContext(read('public/globus/grade8-coal-supplement.js'), sandbox);
const extraCoal = sandbox.window.GLOBE_GRADE8_COAL_SUPPLEMENT;
const extent = {
 'Печорский угольный бассейн': [62, 73, 48, 71],
 'Тунгусский угольный бассейн': [51, 79, 74, 123],
 'Аппалачский угольный бассейн': [30, 45, -90, -73],
};
assert.deepEqual(Object.keys(extraCoal), Object.keys(extent));
for (const [k, extra] of Object.entries(extraCoal)) {
 assert.equal(extra.name,k);
 assert.equal(extra.quality,'documented-coal');
 assert.equal(new URL(extra.source).protocol,'https:');
 assert(extra.rings.length>0&&extra.rings.every(r=>r.length>=4&&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]));
 const [s,n,w,e]=extent[k];
 assert(extra.rings.flat().every(([lat,lon])=>lat>s&&lat<n&&lon>w&&lon<e),k);
 const m=catalogue.match(new RegExp(k+'\\|(-?[\\d.]+)\\|(-?[\\d.]+)\\|Угольный бассейн'));
 assert.ok(m,k);
 const obj={rawName:k,lat:Number(m[1]),lon:Number(m[2])};
 assert.equal(extra.rings.filter(r=>ringContains([obj.lat,obj.lon],r)).length%2,1,k+': anchor');
 const look={get:n=>extraCoal[n]};
 assert.equal(renderer.activeArea(obj,look,'physical'),extra);
 assert.equal(renderer.activeArea(obj,look,'political'),null);
 for(const [w,h] of [[1365,735],[390,420]]){
  const t=focus.focusFor(obj,look,null,null,w,h);
  assert(t.zoom>=1&&t.zoom<40,k);
  assert.equal(t.area,extra);
 }
}
assert.match(read('public/sw.js'), /'globus\/grade8-coal-supplement\.js'/);
console.log('Pechora, Tunguska, and Appalachian coal boundaries: extent, anchors, focus and precache passed.');
const contains = (label, pt) => extraCoal[label].rings.filter(r=>ringContains(pt,r)).length%2===1;
const pechora = 'Печорский угольный бассейн';
for (const pt of [[67.50,64.04],[67.58,63.79],[66.04,60.13]])
 assert(contains(pechora,pt),'Pechora known coal towns: '+pt);
for (const pt of [[65.15,57.22],[66.53,66.60]])
 assert(!contains(pechora,pt),'Pechora unrelated towns: '+pt);
const tunguska = 'Тунгусский угольный бассейн';
for (const pt of [[69.35,88.20],[64.27,100.21],[61.67,96.37]])
 assert(contains(tunguska,pt),'Tunguska control: '+pt);
for (const pt of [[56.02,92.89],[52.29,104.30],[62.04,129.73]])
 assert(!contains(tunguska,pt),'Tunguska outside control: '+pt);
const appalachian = 'Аппалачский угольный бассейн';
assert.equal(extraCoal[appalachian].rings.length,201+15,'All Appalachian parts and holes are passed to renderer');
for (const pt of [[40.44,-80],[37.85,-81.99],[37.25,-83.19],[33.83,-87.28]])
 assert(contains(appalachian,pt),'Appalachian north, center, and south controls: '+pt);
for (const pt of [[41.41,-75.665],[35.96,-83.92],[36.16,-86.78]])
 assert(!contains(appalachian,pt),'Appalachian outside/anthracite control: '+pt);
