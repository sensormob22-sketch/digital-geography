const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={}, ctx=vm.createContext({window});
for(const f of ['objects.js','ocean-current-data.js','ocean-currents.js'])
 vm.runInContext(fs.readFileSync('public/globus/'+f,'utf8'),ctx);
const api=window.GLOBE_OCEAN_CURRENTS,data=window.GLOBE_OCEAN_CURRENT_DATA;
const catalogue=Object.values(window.GLOBE_CATALOG).flat().flatMap(([,rows])=>rows.split(';'))
 .map(row=>row.split('|')).filter(row=>row[3]==='Течение').map(([ru])=>ru);
assert.equal(catalogue.length,new Set(catalogue).size);
assert.equal(catalogue.length,13);
assert.deepEqual(Object.keys(data.records).sort(),catalogue.sort());
const cold=['Течение Западных ветров','Бенгельское течение','Лабрадорское течение','Перуанское течение','Калифорнийское течение'];
const sample=(r,lon,lat)=>api.rasterGrid(r)[Math.floor((90-lat)*4)*data.w+Math.floor((lon+180)*4)];
for(const name of catalogue){
 const r=api.get({rawType:'Течение',rawName:name});
 assert.equal(r.kind,cold.includes(name)?'cold':'warm',name);
 assert.equal(api.get({rawType:'Озеро',rawName:name}),null);
 assert(r.paths.length&&r.raster.length>10&&r.paths.every(row=>row.length>1&&row.every(([x,y])=>Math.abs(x)<=180&&Math.abs(y)<67)));
 for(const lang of ['ru','be','en']){
  const f=api.fact(r,lang);assert(f.source.startsWith('https://')&&f.rows.length>=3&&f.rows.every(row=>row.length===2&&row.every(Boolean)),name);
 }
 const raster=api.rasterGrid(r),[start]=r.paths,end=r.paths.at(-1);
 assert(raster.some(x=>x>100)&&raster.some(x=>!x),name);
 assert(start[0][0]!==end.at(-1)[0]||name==='Течение Западных ветров',name);
}
const d=data.records;
assert(sample(d['Северное Пассатное течение'],179.875,12.875)>0);
assert(sample(d['Северное Пассатное течение'],-179.875,12.875)>0);
assert.equal(sample(d['Гольфстрим'],-80.2,25.9),0,'Miami remains on land, not in the colored raster');
assert.equal(sample(d['Течение Западных ветров'],-55,-80),0,'No ACC fill on Antarctica');
function east(name){
 const path=d[name].paths[0],x1=path[0][0],x2=path.at(-1)[0];
 return ((x2-x1+540)%360)-180>0;
}
assert(east('Гольфстрим')&&!east('Северное Пассатное течение')&&!east('Южное Пассатное течение'));
const acc=d['Течение Западных ветров'].paths.flat();
assert(acc.length>500&&acc.some(([x])=>x<-179.7)&&acc.some(([x])=>x>179.4));
console.log('Verified all 13 current rasters and three-language cards, Pacific wrap and thermal colors');
