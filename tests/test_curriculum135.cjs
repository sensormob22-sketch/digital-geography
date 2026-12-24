/* Explicit 2025 map list and reused economic criteria must stay accessible
   independently of the pre-existing unique regional Grade 8 catalogue. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const context=vm.createContext({window:{}});
for(const f of ['objects.js','translations.js','program-nomenclature.js','grade8-map.js'])vm.runInContext(fs.readFileSync('public/globus/'+f,'utf8'),context);
const {GLOBE_CATALOG:raw,GLOBE_PROGRAM_NOMENCLATURE:p,GLOBE_TRANSLATIONS:t,GLOBE_GRADE8_MAP:g8}=context.window;
assert.deepEqual(p[8].slice(0,raw[8].length),raw[8]);
const themed=p[8].slice(raw[8].length);
assert.equal(themed.length,38);
assert.equal(themed.flatMap(g=>g[1].split(';')).length,118);
const names=new Set();
for(const [label,rows] of themed){
 const [ru,be]=label.split('|');assert(!names.has(ru));names.add(ru);
 const items=rows.split(';');assert.equal(items.length,ru.startsWith('Объекты Всемирного наследия')?7:3);assert.equal(new Set(items.map(x=>x.split('|')[0])).size,items.length);
 for(const row of items){
  const [name,lat,lon,type,code]=row.split('|');
  assert(Number.isFinite(+lat)&&Number.isFinite(+lon)&&Math.abs(+lat)<=90&&Math.abs(+lon)<=180);
  for(const lang of ['ru','be','en']){
   assert(t.group(ru,be,lang)&&t.name(name,lang)&&t.type(type,lang));
   const card=p.card(name,code,lang);assert(card.info,name+' '+lang+' '+code);
   if(code==='SRC:UNESCO:HERITAGE'||code==='SRC:INDUSTRIAL:CITY')assert(card.description&&card.url.startsWith('https://'));
   else if(code!=='SRC:CURRICULUM')assert(card.formatted&&card.value>0&&card.url.startsWith('https://'),name+' '+code);
   if(type==='Государство'&&code!=='SRC:CURRICULUM')assert(p.mapMetric({rawName:name,rawType:type,infoCode:code},lang),name+' '+lang);
   assert(g8.groupFilter({rawType:type},type==='Государство'?'country':code==='SRC:UNESCO:HERITAGE'?'heritage':type==='Район плотности населения'?'density':'industry'));
   if(lang==='en')assert(!/\p{Script=Cyrillic}/u.test(t.group(ru,be,lang)+t.name(name,lang)+t.type(type,lang)),name+' English translation');
  }
 }
}
for(const [code,countries] of [
 ['SRC:USGS:IRON:2025',['Австралия','Бразилия','Индия']],
 ['SRC:USGS:CUORE:2025',['Чили','Демократическая Республика Конго','Перу']],
 ['SRC:USGS:BAUXITE:2025',['Гвинея','Австралия','Китай']]
]){
 const row=themed.find(([,s])=>s.includes(code));assert.deepEqual(Array.from(row[1].split(';'),r=>r.split('|')[0]),countries);
}
assert.equal(p.card('Иран','SRC:EI:2024','en').value,262.9);
assert.equal(p.card('Индия','SRC:WORLDSTEEL:PIGIRON:2024','en').value,90);
assert.equal(p.card('Гвинея','SRC:USGS:BAUXITE:2025','en').value,150);
console.log('Grade 8: 38 new thematic groups, 118 selectable entries, every item verified for RU/BE/EN and metric isolation');

// Real main-road geometry is an open political-map line, never a closed area.
for(const f of ['belarus-transport-areas.js','area-renderer.js','water-focus.js'])vm.runInContext(fs.readFileSync('public/globus/'+f,'utf8'),context);
const routeAreas=context.window.GLOBE_BELARUS_TRANSPORT_AREAS,routeFacts=context.window.GLOBE_BELARUS_CURRICULUM_FACTS,renderer=context.window.GLOBE_AREA_RENDERER,focus=context.window.GLOBE_WATER_FOCUS;
const rows9=raw[9].flatMap(([,rows])=>rows.split(';'));
assert.equal(Object.keys(routeAreas).length,2);assert.equal(Object.keys(routeFacts).length,4);
for(const [name,v] of Object.entries(routeFacts)){
 const row=rows9.find(r=>r.startsWith(name+'|')).split('|');assert(v.description.length===3&&v.source.startsWith('https://'));
 for(const lang of ['ru','be','en']){assert(t.name(name,lang)&&t.type(row[3],lang));if(lang==='en')assert(!/\p{Script=Cyrillic}/u.test(t.name(name,lang)+t.type(row[3],lang)));}
 const area=routeAreas[name];if(!area)continue;
 assert(area.open&&area.mapMode==='political'&&area.kind==='transport'&&area.license==='ODbL 1.0');
 const coords=area.rings.flat();assert(coords.length>150&&area.sourcePointCount>2000&&area.wayCount>500);
 assert(coords.some(p=>p[0]===+row[1]&&p[1]===+row[2])||area.anchor[0]===+row[1]&&area.anchor[1]===+row[2]);
 const ys=coords.map(p=>p[0]),xs=coords.map(p=>p[1]);
 if(name.includes('М1'))assert(Math.min(...xs)<23.6&&Math.max(...xs)>30.95&&Math.max(...ys)>54.65);
 else assert(Math.min(...ys)<52.1&&Math.max(...ys)>55.8);
 const lookup={get:n=>routeAreas[n]},obj={rawName:name,lat:+row[1],lon:+row[2],rawType:row[3]};
 assert(renderer.activeArea(obj,lookup,'political')===area&&renderer.activeArea(obj,lookup,'physical')===null&&renderer.activeArea(null,lookup,'political')===null);
 for(const [w,h] of [[1000,700],[390,590]]){
  const fit=focus.focusFor(obj,lookup,null,null,w,h);assert(fit&&fit.zoom>1&&fit.area===area);
 }
}
assert(fs.readFileSync('public/sw.js','utf8').includes("'globus/belarus-transport-areas.js'"));
console.log('Grade 9: M1/E30 and M8/E95 open main-road segments, local map mode, focus, two historical references and offline cache verified');

// Grade 7 uses the same ten verified resource entries as Grade 8, not copies of contours.
for(const f of ['grade8-petroleum-areas.js','grade8-coal-areas.js','grade8-coal-supplement.js','grade8-mineral-facts.js'])vm.runInContext(fs.readFileSync('public/globus/'+f,'utf8'),context);
const resources7=raw[7].flatMap(([,rows])=>rows.split(';')).filter(r=>/\|(Нефтегазоносная провинция|Угольный бассейн|Месторождение железных руд)$/.test(r));
const sharedSource=raw[8].find(([g])=>g.startsWith('Мировые минерально-сырьевые районы'))[1].split(';');
assert.equal(resources7.length,10);
for(const row of resources7){
 assert(sharedSource.includes(row));const name=row.split('|')[0];
 for(const lang of ['ru','be','en'])assert(context.window.GLOBE_GRADE8_MINERAL_FACTS.get(name,lang));
}
console.log('Grade 7: 10 documented mineral-resource examples use the existing geography and localized facts');

// Administrative-region density examples are selected-only real contours.
vm.runInContext(fs.readFileSync('public/globus/grade8-density-areas.js','utf8'),context);
const densityShapes=context.window.GLOBE_GRADE8_DENSITY_AREAS;
assert.equal(Object.keys(densityShapes).length,6);
assert(fs.readFileSync('public/sw.js','utf8').includes("'globus/grade8-density-areas.js'"));
for(const row of themed.flatMap(g=>g[1].split(';')).filter(s=>s.includes('SRC:DENSITY:REGION:'))){
 const [name,lat,lon,type,code]=row.split('|'),shape=densityShapes[name];
 assert.equal(type,'Район плотности населения');assert.equal(shape.kind,'density');assert.equal(shape.mapMode,'political');
 assert(shape.rings.length&&shape.rings.every(r=>r.length>=3&&r.every(([y,x])=>Number.isFinite(y)&&Number.isFinite(x)&&Math.abs(y)<=90&&Math.abs(x)<=180)));
 const contains=ring=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((a>+lat)!==(c>+lat)&&+lon<(d-b)*(+lat-a)/(c-a)+b)inside=!inside;}return inside;};
 // Alaska's separate dateline pieces do not contain the mainland anchor.
 assert(shape.rings.filter(contains).length%2===1,name+' anchor must be inside region');
 const areas={get:n=>densityShapes[n]};const selected={rawName:name};
 assert.equal(renderer.activeArea(selected,areas,'political'),shape);
 assert.equal(renderer.activeArea(selected,areas,'physical'),null);
 assert.equal(renderer.activeArea(null,areas,'political'),null);
 const fit=focus.focusFor({...selected,rawType:type,lat:+lat,lon:+lon},areas,null,null,1000,600,650);
 assert(fit&&Number.isFinite(fit.zoom)&&fit.zoom>0,name+' camera');
}
console.log('Grade 8: six population-density contour anchors, political selection isolation, camera and offline cache verified');
