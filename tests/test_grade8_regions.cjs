const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};vm.createContext(context);
for(const n of ['objects','translations','program-nomenclature','grade8-regional-lists'])
 vm.runInContext(fs.readFileSync('public/globus/'+n+'.js','utf8'),context);
const M=context.window.GLOBE_GRADE8_REGIONS, raw=context.window.GLOBE_PROGRAM_NOMENCLATURE[8];
const g=raw.map(([group,items],i)=>({id:i,rawGroup:group.split('|')[0],name:group,objects:items.split(';').map((entry,j)=>{
 const [rawName,,,rawType,infoCode]=entry.split('|');return {id:i+'-'+j,group:i,rawName,rawType,infoCode,rawGroup:group.split('|')[0]};
})}));
const original=g.flatMap(r=>r.objects);
for(const lang of ['ru','be','en']){
 const display=M.display(g,lang),regions=display.filter(x=>x.grade8Regional);
 assert.equal(regions.length,6);
 assert.deepEqual(Array.from(display.flatMap(x=>x.objects).map(o=>o.id).sort()),Array.from(original.map(o=>o.id).sort()));
 for(const region of regions)for(const item of region.objects){
  assert.equal(M.target(item).id,region.id);
  assert(region.regionalSections[M.section(item)]);
  assert.strictEqual(item,original.find(o=>o.id===item.id),'Catalogue object identity/metadata unchanged');
 }
 const expected=[['Килиманджаро',1000,1],['Река Замбези',1000,2],['Остров Мадагаскар',1000,0],['Мыс Альмади',1000,0],['Каир',1000,4],['Канберра',1001,4],['Река Муррей',1001,2],['Станция «Восток»',1002,3],['Аконкагуа',1003,1],['Река Парана',1003,2],['Рио-де-Жанейро',1003,4],['Река Маккензи',1004,2],['Торонто',1004,4],['Аравийский полуостров',1005,0],['Янцзы',1005,2],['Лондон',1005,4],['Токио',1005,4]];
 for(const [name,id,index] of expected){
  const item=original.find(x=>x.rawName===name);
  assert(item,name);assert.equal(M.target(item).id,id,name);assert.equal(M.section(item),index,name);
 }
 for(const item of original.filter(o=>/^(Мировые |Россия|Италия —|Государства|Крупнейшие|Сельское хозяйство|Добыча)/.test(o.rawGroup)))
  assert.equal(M.target(item),null,item.rawGroup);
}
console.log('GRADE8_REGIONS_OK',original.length,'occurrences, six continental groups, 3 locales');
