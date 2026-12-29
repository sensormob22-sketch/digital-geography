/* Static geometry and unit tests for the school-globe contour layer. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','public','globus'),window={};
const sandbox=vm.createContext({window});
for(const file of ['objects.js','areas.js','grade7-areas.js','belarus-grade9-areas.js','belarus-yelnia-ramsar.js','grade10-urban-outlines.js','area-renderer.js','belarus-lake-groups.js','intermittent-water.js','water-focus.js','vector-map.js','vendor/globe-geodesy.js','belarus-province-facts.js','belarus-provinces-layer.js','archipelago-islands.js','archipelago-labels.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox,{filename:file});
const data=window.GLOBE_AREAS,render=window.GLOBE_AREA_RENDERER,vector=window.GLOBE_VECTOR_MAP,cat=window.GLOBE_CATALOG;
assert(vector&&vector.draw&&vector.hashHue,'Vector map module required');
assert(data?.get&&render?.draw&&render?.nearContour,'Area catalogue and renderer must load');
const names=new Set();
for(const grade of [6,7,8,9,10,11])for(const [,rows] of cat[grade])
 for(const entry of rows.split(';'))names.add(entry.split('|')[0]);
const contours=data.entries();
let natural=0,urban=0,nodes=0;
const existing=new Set();
for(const [name,shape] of contours){
 assert(names.has(name),'Area has no corresponding nomenclature object: '+name);
 assert(!existing.has(name),'Duplicate contour '+name);existing.add(name);
 assert(['natural','urban'].includes(shape.kind),'Invalid area kind '+name);
 assert(['schematic','natural-earth','map-traced'].includes(shape.quality),'Contours must not claim survey accuracy');
 if(shape.kind==='urban')urban++;else natural++;
 for(const ring of shape.rings){
  assert(ring.length>=3,'Insufficient polygon vertices: '+name);
  for(const pt of ring){
   assert(pt.length===2&&Number.isFinite(pt[0])&&Number.isFinite(pt[1]),'Non-numeric coordinates: '+name);
   assert(Math.abs(pt[0])<=90&&Math.abs(pt[1])<=180,'Out-of-bounds coordinates: '+name);
   nodes++;
  }
 }
}
assert(natural>=66&&urban>=25,'Unexpected missing contour geometries');
// New reference points without a verified dedicated outline. Legacy outline
// requirements stay strict; these rows must not be shown as drawn boundaries.
const orientationOnly=new Set(['Лаврентийская возвышенность','Впадина Гхор']);
const grade7=require('./fixtures/grade7.json');
const referenceOnly7=new Set(grade7.referenceOnlyForAreaTest);
const grade7Areas=window.GLOBE_GRADE7_AREAS;
assert.deepEqual(Object.keys(grade7Areas).sort(),grade7.dedicatedGrade7Outlines,'Grade 7 contour fixture mismatch');
for(const [name,shape] of Object.entries(grade7Areas)){
 assert(Object.hasOwn(grade7.required,name)&&!data.get(name),'New outline must supplement, not replace existing contours: '+name);
 assert.equal(shape.quality,name==='Индо-Гангская низменность'?'named-landforms':'schematic','Classroom simplifications are not survey boundaries');
 assert(shape.rings.length&&shape.rings.every(r=>r.length>=3&&r.every(([lat,lon])=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180)),'Invalid Grade 7 outline: '+name);
}

const indo=grade7Areas['Индо-Гангская низменность'];
assert.equal(indo.sourceID,'NLWv2/1/35');assert.equal(indo.license,'CC BY 4.0');
assert.equal(indo.rings.length,22,'Every polygon component and hole must be kept');
assert.equal(indo.rings.reduce((n,r)=>n+r.length,0),2507);
function insideIndo(lat,lon){
 let hits=0;
 for(const ring of indo.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,x]=ring[i],[b,y]=ring[j];
  if((a>lat)!==(b>lat)&&lon<(y-x)*(lat-a)/(b-a)+x)hits++;
 }
 return hits%2===1;
}
for(const [lat,lon] of [[26.022,84.341],[31.55,74.34],[28.61,77.21],[25.61,85.14],[23.8,90.4],[24.2,67.5]])
 assert(insideIndo(lat,lon),'Named plains must encompass the Punjab, Ganges and Indus delta');
for(const [lat,lon] of [[27.71,85.32],[29.65,91.1],[21.14,79.08],[18,80]])
 assert(!insideIndo(lat,lon),'Named plains must not include the mountains or southern plateau');

for(const name of referenceOnly7)assert(Object.hasOwn(grade7.required,name)&&!data.get(name),
 'Grade 7 reference-only feature must be approved and must not hide a real outline: '+name);
for(const name of orientationOnly)assert(names.has(name)&&!data.get(name),'Invalid orientation-only feature: '+name);
const grade9Areas=window.GLOBE_GRADE9_AREAS;
const referenceOnly9=new Set(['Браславские гряды','Витебская возвышенность','Мозырская гряда',
 'Нарочано-Вилейская равнина','Лидская равнина','Полоцкая низменность','Ельня','Минская агломерация']);
for(const name of referenceOnly9)assert(names.has(name)&&!grade9Areas[name]&&!data.get(name),
 'Reference point must not invent an outline for '+name);
for(const [name,shape] of Object.entries(grade9Areas)){
 assert(names.has(name)&&!data.get(name)&&shape.quality==='osm'&&shape.license==='ODbL 1.0');
 assert(shape.rings.length&&shape.rings.every(r=>r.length>=3&&r.every(([lat,lon])=>lat>51&&lat<57&&lon>23&&lon<33)));
}
const areaType=/Материк|Часть света|Океан|Горы|Горная система|Равнина|Низменность|Плоскогорье|Нагорье|Море|Залив|Озеро|Группа озёр|Пустыня|Впадина|Полуостров|Возвышенность|Гряда|Национальный парк/;
for(const grade of [6,7,8,9,10,11])for(const [,rows] of cat[grade])for(const entry of rows.split(';')){
 const [name,lat,lon,type]=entry.split('|');
 const lakeCounts={'Браславские озёра':11,'Ушачские озёра':8};
 if(grade===9&&type==='Группа озёр'&&Object.hasOwn(lakeCounts,name)){
  const match=window.GLOBE_WATER_FOCUS.matching({rawName:name,rawType:type,lat:+lat,lon:+lon},null,null);
  assert(match?.lakeGroup&&match.f.lakes.length===lakeCounts[name]&&match.f.paths.length>=lakeCounts[name]&&!data.get(name),'Separate sourced water surfaces expected, never a schematic oval: '+name);
  continue;
 }
 if(['Озеро Титикака','Озеро Эйр-Норт'].includes(name)){
  const match=window.GLOBE_WATER_FOCUS.matching({rawName:name,rawType:type,lat:+lat,lon:+lon},null,null);
  assert(match?.f.paths[0].length>=250&&!data.get(name),'Exact source shoreline expected: '+name);
  continue;
 }
 if(areaType.test(type)&&!orientationOnly.has(name)&&!(grade===7&&referenceOnly7.has(name))&&!(grade===9&&referenceOnly9.has(name)))assert(data.get(name)||(grade===7&&grade7Areas[name])||(grade===9&&grade9Areas[name]),'Missing areal outline for '+name+' ('+type+')');
}
assert(data.get('Гималаи').kind==='natural','Himalayas should be natural');
assert(data.get('Босваш (Приатлантический)').kind==='urban','BosWash should be urban');
assert(data.get('Токио').kind==='urban','Tokyo alias should be urban');
assert(!data.get('Минск'),'Individual cities must remain markers');
assert(Math.abs(render.wrappedDiff(179,-179)-2)<.00001,'Antimeridian should use short path');
assert(Math.abs(render.wrappedDiff(-179,179)+2)<.00001,'Reverse antimeridian should use short path');
let operations={line:0,stroke:0,fill:0};
const fake={
 save(){},restore(){},beginPath(){},moveTo(){},lineTo(){operations.line++},closePath(){},
 stroke(){operations.stroke++},fill(){operations.fill++},setLineDash(){}
};
const centerLat=29,centerLon=86,deg=Math.PI/180;
const projection=(lat,lon)=>({x:400+(lon/deg-centerLon)*12,y:300-(lat/deg-centerLat)*12,vis:1});
const him={id:'1-1',rawName:'Гималаи'};
render.draw(fake,[him],him,data,projection,3,'physical');
assert(operations.stroke>=3&&operations.fill>=1,'Selected region should render outline and fill');
const ring=data.get('Гималаи').rings[0];
const hit=render.nearContour(400+(ring[0][1]-centerLon)*12,300-(ring[0][0]-centerLat)*12,[him],data,projection,3,'physical',him);
assert(hit&&hit.id===him.id,'Contour should be clickable near its edge');
const empty=render.nearContour(0,0,[him],data,projection,3,'political',him);
assert(!empty,'Natural area outline is not selectable on political globe');
assert(!render.activeArea(him,data,'political'),'Natural selected object hidden in political mode');
assert(render.activeArea(him,data,'physical'),'Natural selected object shown in physical mode');
const statistical10=window.GLOBE_GRADE10_URBAN_OUTLINES;
const sourceIDs={'Дели':8364,'Джакарта':5590,'Токио':6030,'Дакка':6249,'Сан-Паулу':7303,'Мехико':5439,'Каир':4435,'Пекин':9020,
 'Мумбаи (Бомбей)':7945,'Осака — Кобе — Киото':4490,'Нью-Йорк':8354,'Карачи':2578,'Чунцин':8833,'Стамбул':2626,'Киншаса':1854,'Москва':2485};
assert.deepEqual(Object.keys(statistical10).sort(),Object.keys(sourceIDs).sort());
for(const [name,shape] of Object.entries(statistical10)){
 assert.equal(shape.year,2025);assert.equal(shape.kind,'urban');assert.equal(shape.quality,'statistical');
 assert.equal(shape.sourceID,sourceIDs[name]+'_2025');assert.match(shape.source,/doi\.org\/10\.2905\//);
 assert.equal(shape.license,'https://creativecommons.org/licenses/by/4.0/');
 assert(shape.rings.length&&shape.rings.every(r=>r.length>=3&&r.every(([lat,lon])=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180)));
 const selected={rawName:name,rawType:'Городская агломерация',lat:shape.rings[0][0][0],lon:shape.rings[0][0][1]};
 const resolve={get(key,object){return key===name&&object===selected?shape:null;}};
 assert.equal(render.activeArea(selected,resolve,'political'),shape,'Resolver must receive selected record, not only its name');
 assert.equal(window.GLOBE_WATER_FOCUS.focusFor(selected,resolve,null,null,600,500)?.area,shape,'Camera must use the exact same resolved contour');
}
const boswash={id:'2-1',rawName:'Босваш (Приатлантический)'};
assert(render.activeArea(boswash,data,'political'),'Urban contour shown in political mode');
assert(!render.activeArea(boswash,data,'physical'),'Urban contour hidden in physical mode');
const country={id:'110',rings:[[[-77,38],[-70,38],[-70,45],[-77,45]]]};
const strokesBefore=operations.stroke;
fake.rect=()=>{};fake.clip=()=>{};
vector.draw(fake,[country],projection,8,'political',900,700);
assert(operations.stroke>strokesBefore,'Political country vector lines drawn at screen resolution');
assert.notEqual(vector.hashHue('12'),vector.hashHue('13'),'Country fills have distinct colors');
const arch=window.GLOBE_ARCHIPELAGO_LABELS,archData=window.GLOBE_ARCHIPELAGO_ISLANDS;
const expectedCounts={'Гавайские острова':3,'Новая Зеландия':3,'Большие Зондские острова':3,'Японские острова':3,'Канадский Арктический архипелаг':3};
const archipelagoes=cat[7].flatMap(([,rows])=>rows.split(';').map(r=>r.split('|'))).filter(row=>row[3]==='Архипелаг');
assert.deepEqual(Array.from(archipelagoes,r=>r[0]).sort(),Object.keys(expectedCounts).sort());
assert.deepEqual(Object.keys(archData).sort(),Object.keys(expectedCounts).sort());
for(const [rawName,lat,lon,rawType] of archipelagoes){
 const selected={rawName,lat:+lat,lon:+lon,rawType},rows=arch.islands(selected);
 assert.equal(rows.length,expectedCounts[rawName]);
 assert(rows.every((r,i)=>r.areaKm2>0&&(i===0||rows[i-1].areaKm2>=r.areaKm2)));
 assert(archData[rawName].filter(r=>r.areaKm2).length>=3);
 if(rawName==='Гавайские острова')assert.deepEqual(Array.from(rows,r=>r.ru),['Гавайи','Мауи','Оаху']);
 assert.equal(arch.islands({...selected,rawType:'Государство'}).length,0,'Homonymous countries do not get island labels');
 assert.equal(new Set(Array.from(rows,r=>r.lat+'|'+r.lon)).size,rows.length);
 for(const l of ['ru','be','en'])assert.equal(new Set(Array.from(rows,r=>r[l])).size,rows.length);
 assert(rows.every(r=>Number.isFinite(r.lon)&&Number.isFinite(r.lat)&&Math.abs(r.lat)<=90&&Math.abs(r.lon)<=180&&r.ru&&r.be&&r.en));
 const knownArea=data.get(rawName)||grade7Areas[rawName];
 assert(knownArea?.rings.length,'Existing archipelago contour must remain available: '+rawName);
 const frozen=JSON.stringify(knownArea);
 for(const [w,h] of [[390,450],[980,750]]){
  const fit=arch.focus(selected,knownArea,w,h,650);assert(fit&&fit.zoom>0);
  const c=Math.cos(fit.lat),s=Math.sin(fit.lat),r=.445*Math.min(w,h)*fit.zoom;
  const project=(lat,lon)=>{
   const d=lon-fit.lon,u=Math.cos(lat),v=Math.sin(lat);
   return {x:w/2+r*u*Math.sin(d),y:h/2-r*(c*v-s*u*Math.cos(d)),vis:s*v+c*u*Math.cos(d)};
  };
  for(const [phi,lambda] of knownArea.rings.flat()){
   const p=project(phi*deg,lambda*deg);
   assert(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h&&p.vis>0,'Existing outline must fit the focused map: '+rawName);
  }
  const pad={headers:[{x:10,y:15,w:138,h:55}],controls:{x:w-53,y:10,w:43,h:182},bottom:[{x:10,y:h-130,w:120,h:15},{x:8,y:h-97,w:Math.min(w-16,470),h:85}]};
  const ctx={save(){},restore(){},measureText(s){return {width:s.length*6};}};
  for(const language of ['ru','be','en']){
   const placed=arch.layout(ctx,selected,language,project,w,h,pad);
   assert.equal(placed.length,rows.length,'All label anchors must be visible and fit: '+rawName+' '+language);
   assert.equal(arch.layout(ctx,selected,language,(lat,lon)=>({...project(lat,lon),vis:-.25}),w,h,pad).length,0,'Rear hemisphere cannot display labels');
  }
 }
 assert.equal(JSON.stringify(knownArea),frozen,'Island labels must not modify existing contours');
}
const provinces=window.GLOBE_BELARUS_PROVINCES,provinceGeo=sandbox.GlobeGeodesy;
const atlasPayload=JSON.parse(fs.readFileSync(path.join(root,'belarus-provinces.json'),'utf8'));
const atlas=provinces.decode(atlasPayload,provinceGeo);
const provinceIDs=['842','843','844','845','846'];
assert.deepEqual(Array.from(atlas.keys()).sort(),provinceIDs);
assert(provinces.visible(9,'physical')&&!provinces.visible(9,'political')&&!provinces.visible(7,'physical'));
for(const locale of ['ru','be','en']){
 const group=provinces.group(99,locale);
 assert.equal(group.name,provinces.text(locale).group);
 assert.deepEqual(Array.from(group.objects,o=>o.provinceId),provinceIDs);
 for(const o of group.objects){
  assert(o.name&&o.group===99&&o.type&&provinces.localized(provinces.get(o.provinceId).summary,locale).length>80);
  const shape=atlas.get(o.provinceId);
  assert(shape.interior&&provinceGeo.geoContains(shape.sphere,shape.interior),'Atlas province must have an interior label anchor: '+o.provinceId);
 }
}
assert.throws(()=>provinces.decode({...atlasPayload,features:atlasPayload.features.slice(0,-1)},provinceGeo),/five/);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const file of ['areas.js','area-renderer.js','vector-map.js'])assert(html.includes('src="./'+file+'"'),'Missing globe import '+file);
assert(html.includes('AREA_RENDER.draw')&&html.includes('AREA_RENDER.nearContour'),'Renderer must be used for drawing and hit-testing');
assert(!html.includes('data-area-layer')&&!html.includes('legend-controls'),'Manual outline toggles must be absent');
console.log('Contour tests passed:',natural,'natural areas,',urban,'urban zones,',nodes,'vertices; antimeridian, selection, projection, visibility and local imports OK');

const yelnia=window.GLOBE_GRADE9_RAMSAR_AREAS['Ельня'];
assert(yelnia&&yelnia.quality==='ramsar'&&yelnia.license==='CC BY 4.0'&&yelnia.rsisId===27723514);
assert.equal(yelnia.rings.length,1);
assert.equal(yelnia.rings[0].length,744);
assert.equal(yelnia.source,'https://rsis.ramsar.org/ris/1218');
const item=cat[9].flatMap(([,rows])=>rows.split(';')).find(row=>row.startsWith('Ельня|'));
assert(item,'Keep the existing nomenclature record');
const [,lat,lon]=item.split('|');
let inside=false;
for(let i=0,j=yelnia.rings[0].length-1;i<yelnia.rings[0].length;j=i++){
 const [a,b]=yelnia.rings[0][i],[c,d]=yelnia.rings[0][j];
 if((a>+lat)!==(c>+lat)&&+lon<(d-b)*(+lat-a)/(c-a)+b)inside=!inside;
}
assert(inside,'Yelnia catalogue anchor must remain inside the verified boundary');
assert.equal(window.GLOBE_GRADE9_AREAS['Налибокский'].quality,'osm','Keep the OSM registry separate');
assert.equal(render.activeArea({rawName:'Ельня'},{get:()=>yelnia},'physical'),yelnia);
assert.equal(render.activeArea({rawName:'Ельня'},{get:()=>yelnia},'political'),null);
