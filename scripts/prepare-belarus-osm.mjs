/* Validate the pinned OSM snapshot. Only an explicit maintainer refresh
   (refresh-belarus-osm.py) may replace it. A network failure cannot erase it. */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const {regions,license,fetchedOn}=JSON.parse(await fs.readFile(new URL('../public/globus/protected-belarus-osm.json',import.meta.url)));
const ids=[4096466,4520555,3367925,3875969,3400208,540963,2044468];
assert.equal(license,'ODbL 1.0');
assert.match(fetchedOn,/^\d{4}-\d{2}-\d{2}$/);
assert.deepEqual(Object.values(regions).map(p=>p.osmId).sort((a,b)=>a-b),ids.sort((a,b)=>a-b));
for(const [name,p] of Object.entries(regions)){
 assert.equal(p.source,'https://www.openstreetmap.org/relation/'+p.osmId,name);
 assert(p.version>0&&p.exteriors>=1&&p.rings.length===p.exteriors+p.holes,name);
 for(const ring of p.rings){
  assert(ring.length>=3,name);
  assert(ring.every(([lat,lon])=>lat>=51&&lat<=57&&lon>=22&&lon<=33.5),name);
 }
}
assert.equal(regions['Беловежская пуща'].exteriors,51);
assert.equal(regions['Беловежская пуща'].holes,10);
console.log('Verified 7 pinned OSM national park/reserve/lake polygons (ODbL)');
