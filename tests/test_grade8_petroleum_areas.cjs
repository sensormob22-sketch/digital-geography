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
assert.match(read('public/globus/index.html'), /grade===8\?\(window\.GLOBE_GRADE8_RESOURCE_AREAS/);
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
