const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={}, ctx=vm.createContext({window});
for(const f of ['objects.js','translations.js','program-nomenclature.js','peak-elevations.js','grade6-lake-records.js','area-renderer.js','grade6-ocean-areas.js','grade11-geoeco-areas.js','grade11-geoeco-quarry.js','grade11-geoeco.js'])vm.runInContext(fs.readFileSync('public/globus/'+f,'utf8'),ctx);
const p=window.GLOBE_PEAK_ELEVATIONS,l=window.GLOBE_GRADE6_LAKE_RECORDS;
const found=[];
for(let grade=6;grade<=11;grade++)for(const [group,rows] of (window.GLOBE_PROGRAM_NOMENCLATURE[grade]||window.GLOBE_CATALOG[grade])){
 for(const row of rows.split(';')){
  const [rawName,,,rawType]=row.split('|');
  if(rawType==='Горная вершина'){
   found.push(rawName);
   for(const lang of ['ru','be','en'])assert(p.value({rawName,rawType},lang),rawName);
  }
  if(grade===6&&group.startsWith('Гидросфера — озёра|'))for(const lang of ['ru','be','en']){
   const rec=l.get(rawName,lang);
   assert(rec?.rows.length===2&&rec.rows.every(x=>x[0]&&x[1])&&rec.source.startsWith('https://'),rawName);
  }
 }
}
assert.equal(found.length,12);
assert.equal(new Set(found).size,7);
assert(p.value({rawType:'Горы',rawName:'Монблан'},'ru')==='');
assert(l.get('Мертвое море').rows[1][1].includes('−439,7'));
const d=window.GLOBE_AREA_RENDERER,lines=[];
const fake={ beginPath(){},moveTo(x,y){lines.push(['M',x,y]);},lineTo(x,y){lines.push(['L',x,y]);},closePath(){lines.push(['Z']);}};
const shape={antimeridianCut:true,rings:[[[60,180],[70,180],[70,175],[60,175]]]};
const draw=d.buildPath(fake,shape,(lat,lon)=>({x:lon*180/Math.PI,y:lat*180/Math.PI,vis:1}),1);
assert(draw.valid&&!draw.complete);
assert(!lines.some((x,i)=>i>0&&x[0]==='L'&&lines[i-1][1]===180&&x[1]===180));
console.log('Verified 12 summit listings, five localized lake records and suppression of the artificial antimeridian seam');

const ocean=window.GLOBE_GRADE6_OCEAN_AREAS;
assert.equal(Object.keys(ocean).length,4);
for(const [n,area] of Object.entries(ocean)){
 assert(area.antimeridianCut);
 assert(area.rings.length>20);
 for(const ring of area.rings)assert(ring.length>=3&&ring.every(([lat,lon])=>Math.abs(lat)<=90&&Math.abs(lon)<=180));
 if(n!=='Северный Ледовитый океан')assert(area.rings.some(r=>r.some(([lat])=>lat<-67)));
}
const pac=ocean['Тихий океан'].rings.flat();
assert(pac.some(([lat,lon])=>lat>10&&lon===180)&&pac.some(([lat,lon])=>lat>10&&lon===-180));
const eco=window.GLOBE_GRADE11_GEOECO,ecoAreas=window.GLOBE_GRADE11_GEOECO_AREAS;
const tr=window.GLOBE_TRANSLATIONS;
assert.equal(tr.name('Бассейн реки Конго','en'),'Congo River Basin');
assert.notEqual(tr.name('Бассейн реки Конго','en'),tr.name('Впадина Конго','en'));
let ecologicalEntries=0;
for(const [group,rows] of window.GLOBE_PROGRAM_NOMENCLATURE[11]){
 const rawGroup=group.split('|')[0];
 if(!/^Геоэкологические изменения (литосферы|гидросферы|биосферы)$/.test(rawGroup))continue;
 const rawBelarusian=group.split('|')[1];
 assert(/^(Geoecological changes in the )/.test(tr.group(rawGroup,rawBelarusian,'en')));
 assert.match(tr.group(rawGroup,rawBelarusian,'be'),/^Геаэкалагічныя змены /);
 for(const row of rows.split(';')){
  const [rawName,,,rawType]=row.split('|');
  if(!rawName)continue;
  assert(eco.marker({rawGroup,rawName,rawType}),rawName);
  assert(!/[А-Яа-яЁё]/.test(tr.name(rawName,'en')),rawName);
  assert.notEqual(tr.name(rawName,'be'),rawName);
  assert.equal(tr.type(rawType,'en'),'Geoecological feature');
  assert.equal(tr.type(rawType,'be'),'Геаэкалагічны аб’ект');
  ecologicalEntries++;
 }
}
assert.equal(ecologicalEntries,19);
assert(ecoAreas['Бассейн реки Конго'].rings.flat().length>=1000);
assert.equal(ecoAreas['Исландская вулканическая зона'].paths.length,92);
assert(!ecoAreas['Большое тихоокеанское мусорное пятно']);
assert(window.GLOBE_GRADE11_GEOECO_QUARRY.rings[0].length>=20);
lines.length=0;
assert(d.buildPath(fake,{open:true,rings:[[[8,4],[8,5],[9,5]]]},(y,x)=>({x,y,vis:1}),1).valid);
assert(!lines.some(x=>x[0]==='Z'));assert.equal(lines.filter(x=>x[0]==='L').length,2);
console.log('Verified four ocean definitions, 19 geoecological glyphs and open volcanic lines');
