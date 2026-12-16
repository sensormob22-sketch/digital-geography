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
assert.match(read('public/globus/index.html'), /grade===8\?window\.GLOBE_GRADE8_RESOURCE_AREAS/);
assert.match(read('public/sw.js'), /'globus\/grade8-petroleum-areas\.js'/);
console.log('7 Grade 8 petroleum areas: catalogue matches, interior markers, desktop/mobile focus, layer isolation, and precache registration passed.');
