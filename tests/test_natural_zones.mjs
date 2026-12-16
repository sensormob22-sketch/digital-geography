import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import '../public/globus/natural-zones.js';
const {zoneCodes,decodeZoneGrid,zoneAt,camera,pick,renderZoneColors,outlineAndAnchors}=globalThis.GLOBE_NATURAL_ZONES;

const data=JSON.parse(readFileSync(new URL('../public/globus/natural-zones.json',import.meta.url)));
const {grid,anchors,cards}=decodeZoneGrid(data);
assert.equal(createHash('sha256').update(grid).digest('hex'),data.gridSha256);
assert.equal(cards.get(10).curriculumId,cards.get(11).curriculumId);
for(const [width,height] of [[1260,710],[390,590]]){
 for(const id of zoneCodes){
  const pos=anchors.get(id), radians=Math.PI/180;
  const cam=camera(width,height,1.35,pos.lon*radians,pos.lat*radians);
  assert.equal(pick(grid,cam,width/2,height/2),id);
  assert.equal(zoneAt(grid,pos.lat,pos.lon+720),id);
  assert.equal(zoneAt(grid,pos.lat,pos.lon-1080),id);
  assert.equal(pick(grid,cam,-1000,-1000),0);
  const pixels=new Uint8ClampedArray(13*13*4);
  renderZoneColors(grid,pixels,13,13,width,height,cam,id);
  assert.equal(pixels[(13*6+6)*4+3],185);
  renderZoneColors(grid,pixels,13,13,width,height,cam,(id%11)+1);
  assert.equal(pixels[(13*6+6)*4+3],0);
 }
}
assert.equal(zoneAt(grid,0,180),zoneAt(grid,0,-180));
assert.equal(zoneAt(grid,0,-145),0);
const pix=new Uint8ClampedArray(1*1*4);
renderZoneColors(grid,pix,1,1,100,100,camera(100,100,1,-145*Math.PI/180,0),0);
assert.equal(pix[3],0);
const maskWidth=60,maskHeight=40;
const splitMask=new Uint8ClampedArray(maskWidth*maskHeight*4);
const alpha=(x,y)=>(y*maskWidth+x)*4+3;
for(let y=10;y<25;y++)for(const [a,b] of [[6,20],[35,52]])
 for(let x=a;x<b;x++)splitMask[alpha(x,y)]=185;
splitMask[alpha(29,31)]=185;
const areas=outlineAndAnchors(splitMask,maskWidth,maskHeight);
assert.deepEqual(areas.map(({area})=>area),[255,210]);
assert(areas.every(({x,y})=>splitMask[alpha(x,y)]===185));
assert.equal(splitMask[alpha(6,14)],255,'actual outer boundary');
assert.equal(splitMask[alpha(10,14)],185,'no interior seam');
assert.equal(splitMask[alpha(28,14)],0,'no outline across separate areas');
for(const change of [
 x=>{x.rows[0][1]=0;},x=>{x.rows[0].push(1,2);},
 x=>{x.rows[0][0]=12;},x=>{x.rows[0].pop();},
 x=>{x.anchors['1']=[0,-145];},x=>{delete x.cards['11'].text.be;},
]){
 const malformed=structuredClone(data);
 change(malformed);
 assert.throws(()=>decodeZoneGrid(malformed));
}
console.log('Exact 1,036,800-cell digest; 11 × 2 viewport simulations and six malformed payload checks passed.');
