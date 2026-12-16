const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const root=join(__dirname,'../public/globus');
const context={window:{}};
for(const name of ['climate-belts.js','climate-belt-facts.js']){
 vm.runInNewContext(fs.readFileSync(join(root,name),'utf8'),context);
}
const api=context.window.GLOBE_CLIMATE_BELTS,facts=context.window.GLOBE_CLIMATE_FACTS;
const grid=api.decode(JSON.parse(fs.readFileSync(join(root,'climate-belts.json'),'utf8')));
assert.equal(grid.grid.length,64800);
assert.equal(api.beltIds.length,13);
const ids=new Set();
for(let y=0;y<180;y++)for(let x=0;x<360;x++)ids.add(api.beltAt(grid,89.5-y,x-179.5));
assert.deepEqual([...ids].sort(),[...api.beltIds].sort());
for(const id of api.beltIds){
 const point=api.anchorFor(grid,id);
 assert(point,'Missing camera anchor: '+id);
 assert.equal(api.beltAt(grid,point.lat,point.lon),id);
 const bounds=api.latitudeRange(grid,id);
 assert(bounds&&bounds[0]<=point.lat&&bounds[1]>=point.lat,'Bounds miss anchor: '+id);
 for(let y=0;y<180;y++)if(grid.grid.subarray(y*360,y*360+360).includes(Number(id[0]))){
  if(id==='1'||(id.endsWith('n')===(89.5-y>=0)))assert(bounds[0]<=89-y&&90-y<=bounds[1]);
 }
 assert.equal(api.beltAt(grid,point.lat,point.lon+360),id);
 const phi=point.lat*Math.PI/180,lon=point.lon*Math.PI/180;
 const ray=api.unproject(0,0,lon,Math.sin(phi),Math.cos(phi));
 assert.equal(api.beltAt(grid,...ray),id);
 for(const language of ['ru','be','en']){
  const card=facts.get(id,language);
  assert(api.beltName(id,language));
  assert.match(api.latitudeRow(grid,id,language)[1],/^≈ .*°.* – .*°/);
  assert.equal(card.rows.length,id==='1'?4:5);
  assert(card.rows.every(([key,value])=>key&&value));
  assert.match(card.source,/^https:\/\/(files\.knihi\.com|www\.(bom\.gov\.au|bas\.ac\.uk|antarctica\.gov\.au))\//);
  assert.match(card.rows[2][1],/[0-9].*(мм|mm)/i);
  if(id.endsWith('s'))assert.notEqual(card.rows[4][1],facts.get(id[0]+'n',language).rows[4][1]);
 }
}
assert.equal(api.unproject(1,1,0,0,1),null);
console.log('Verified all 13 climate identities, anchors, centre hit geometry and RU/BE/EN cards');
