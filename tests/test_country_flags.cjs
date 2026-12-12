/* Country flag markers must have a proven interior anchor and a local flag. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..','public');
const cx=vm.createContext({window:{}});
for(const f of ['objects.js','grade8-data.js','country-facts.js','program-nomenclature.js','country-flag-anchors.js'])
 vm.runInContext(fs.readFileSync(path.join(root,'globus',f),'utf8'),cx,{filename:f});
const A=cx.window.GLOBE_COUNTRY_FLAG_ANCHORS;
const C=cx.window.GLOBE_COUNTRIES;
// Exercise the actual selection predicate with the runtime catalogue, not just
// the flag registry: spatial-form and statistical rows are also states.
const source=fs.readFileSync(path.join(root,'globus','index.html'),'utf8');
const selector=source.slice(source.indexOf('function countryIsoFor('),source.indexOf('function countryFlagFor('));
const catalog=cx.window.GLOBE_CATALOG,program=cx.window.GLOBE_PROGRAM_NOMENCLATURE;
const exclusions=[],visibleStates=new Set(),counts=[];
for(let grade=6;grade<=11;grade++){
 const run=COUNTRIES=>vm.runInNewContext(selector+';countryIsoFor',{grade,COUNTRIES});
 const actual=run(C),eligible=run({isoFor:()=>true});
 let count=0;
 for(const [,rows] of program[grade]||catalog[grade])for(const row of rows.split(';')){
  const [rawName,,,rawType,,integrationKey]=row.split('|');
  const obj={rawName,rawType,integrationKey},iso=actual(obj),registered=C.isoFor(rawName);
  if(!eligible(obj)){
   if(registered)exclusions.push([grade,rawName,rawType]);
   continue;
  }
  assert(iso&&iso===registered,grade+': '+rawName+' ('+rawType+') missing national flag');
  assert(A[iso],iso+' missing interior anchor');
  for(const lang of ['ru','be','en'])assert.equal(C.get(rawName,lang)?.flagUrl,'../assets/flags/'+iso+'.svg');
  visibleStates.add(iso);count++;
 }
 counts.push(count);
}
assert.deepEqual(counts,[0,0,41,0,143,29]);
assert.equal(visibleStates.size,78);
assert.deepEqual(exclusions,[[6,'Австралия','Материк'],[7,'Новая Зеландия','Архипелаг']]);
assert.equal(C.isoFor('Лесото'),'ls');
assert.equal(A.ls[3],'426');
const g8=Object.values(cx.window.GLOBE_GRADE8_DATA.countries);
for(const {iso} of g8)assert(A[iso],iso+' missing grade 8 anchor');
const topology=JSON.parse(fs.readFileSync(path.join(root,'globus','world-50m.json'),'utf8'));
const [sx,sy]=topology.transform.scale,[ox,oy]=topology.transform.translate;
const arcs=topology.arcs.map(a=>{
 let x=0,y=0;
 return a.map(([dx,dy])=>[(x+=dx)*sx+ox,(y+=dy)*sy+oy]);
});
function ring(ids){return ids.flatMap((id,i)=>{
 const pts=id>=0?arcs[id]:arcs[~id].slice().reverse();
 return i?pts.slice(1):pts;
});}
function inside(pts,x,y){
 let c=false;
 for(let a=0,b=pts.length-1;a<pts.length;b=a++){
  const [ax,ay]=pts[a],[bx,by]=pts[b];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)c=!c;
 }
 return c;
}
const detailedOnly=[];
for(const [iso,[lat,lon,clearance,id,highOnly]] of Object.entries(A)){
 assert(fs.existsSync(path.join(root,'assets','flags',iso+'.svg')),iso+' flag not locally available');
 assert(Math.abs(lat)<=90&&Math.abs(lon)<=180&&clearance>0,iso+' invalid location');
 const features=topology.objects.countries.geometries.filter(g=>String(g.id)===id);
 if(highOnly){
  detailedOnly.push(iso);
  const fine=cx.window.GLOBE_COUNTRY_FINE_OUTLINES[iso];
  assert.equal(fine.id,id);
  assert(inside(fine.rings[0],lon,lat)&&!fine.rings.slice(1).some(r=>inside(r,lon,lat)));
  continue;
 }
 assert(features.some(g=>{
  const polys=g.type==='Polygon'?[g.arcs]:g.arcs;
  return polys.some(p=>inside(ring(p[0]),lon,lat)&&!p.slice(1).some(r=>inside(ring(r),lon,lat)));
 }),iso+' flag outside its rendered geometry');
}
assert.deepEqual(detailedOnly,['va'],'Only the Vatican is affected by 1:50m generalization');
assert(Object.keys(A).length>=99);
assert.equal(C.isoFor('Австралийский Союз'),'au');
assert.equal(C.isoFor('Гренландия'),null);
console.log('Country flags: '+Object.keys(A).length+' local anchors, '+(Object.keys(A).length-detailedOnly.length)+' inside bundled world-50m polygons, Vatican uses Natural Earth 1:10m');
