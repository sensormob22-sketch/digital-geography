/* Regression checks for the globe catalogue and three-language names. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../public/globus'),window={};
const context=vm.createContext({window});
for(const file of ['objects.js','translations.js','program-nomenclature.js','territorial-profile-data.js','territorial-profiles.js','facts.js','country-facts.js','grade8-data.js','grade8-map.js','belarus-cities.js','belarus-regions.js','belarus-view.js','urban-facts.js','climate-belts.js','power-plant-markers.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const program=window.GLOBE_PROGRAM_NOMENCLATURE;
assert(program&&Array.isArray(program[10])&&Array.isArray(program[11]),'Grade 10-11 programme catalogue must execute and register');
assert.equal(program[10].length,64,'Grade 10 must register 64 thematic groups');
assert.equal(program[11].length,17,'Grade 11 must register 17 thematic groups');
const programCount=grade=>program[grade].reduce((n,g)=>n+g[1].split(';').filter(Boolean).length,0);
assert.equal(programCount(10),229,'Grade 10 must register 229 catalogue records');
assert.equal(programCount(11),66,'Grade 11 must register 66 catalogue records');
const territorySuffixes={
 'Гренландия':['Королевство Дания','Каралеўства Данія','Kingdom of Denmark'],
 'Пуэрто-Рико':['США','ЗША','United States'],'Гуам':['США','ЗША','United States'],
 'Бермудские Острова':['Великобритания','Вялікабрытанія','United Kingdom'],
 'Новая Каледония':['Франция','Францыя','France'],
 'Фолклендские Острова':['адм. Великобритания','адм. Вялікабрытанія','UK-administered'],
 'Гибралтар':['адм. Великобритания','адм. Вялікабрытанія','UK-administered']
};
const classifiedTerritories=[];
for(const grade of [6,7,8,9,10,11]){
 for(const [,rows] of program[grade]||window.GLOBE_CATALOG[grade]){
  for(const row of rows.split(';')){
   const [name,,,type]=row.split('|');
   if(type!=='Зависимая территория')continue;
   classifiedTerritories.push([grade,name]);
   for(const [i,lang] of ['ru','be','en'].entries()){
    const entry=program.territory(name,type,lang);
    assert.equal(entry?.suffix,territorySuffixes[name]?.[i],name+' '+lang);
    assert.equal(Boolean(entry?.note),['Фолклендские Острова','Гибралтар'].includes(name));
   }
  }
 }
}
assert.deepEqual(classifiedTerritories,Object.keys(territorySuffixes).map(name=>[10,name]));
assert.equal(program.territory('Гренландия','Остров','en'),null);
assert.equal(program.territory('Гибралтарский пролив','Пролив','ru'),null);
assert.equal(program.territory('Гонконг','Финансовый центр','en'),null);
assert.equal(program.territory('Неизвестная территория','Зависимая территория','ru'),null);
assert.equal(program.territory('Гибралтар','Зависимая территория','en').searchAlias,'United Kingdom');
const territorial=window.GLOBE_TERRITORIAL_PROFILES;
const handledTypes=new Set(['Зависимая территория','Самопровозглашённое государственное образование']);
const handledNames=new Set();
for(const grade of [6,7,8,9,10,11])for(const [,rows] of program[grade]||window.GLOBE_CATALOG[grade]){
 for(const row of rows.split(';')){
  const [name,,,type]=row.split('|');
  const actual=territorial.get(name,type);
  if(!handledTypes.has(type)){assert.equal(actual,null);continue;}
  handledNames.add(name);
  assert(actual&&actual.sources.length>=2,name+' must have a sourced profile');
  assert(Number.isFinite(actual.center.lat)&&Math.abs(actual.center.lat)<=90&&Number.isFinite(actual.center.lon)&&Math.abs(actual.center.lon)<=180);
  assert(Number.isFinite(actual.population.value)&&/^\d{4}(?:-\d{2}){0,2}$/.test(actual.population.asOf));
  for(const lang of ['ru','be','en']){
   for(const field of ['center','government','structure','currency'])assert(actual[field][lang],name+' '+field+' '+lang);
   assert(territorial.population(actual,lang).includes(actual.population.asOf.slice(0,4)));
  }
  for(const flag of actual.flags)assert(fs.existsSync(path.join(root,'../assets/flags',flag+'.svg')),name+' missing local flag');
 }
}
assert.equal(handledNames.size,11);
assert.equal(Object.keys(territorial.data).length,11);
assert.equal(territorial.data['Новая Каледония'].flags.join(','),'fr,nc');

const grade10Groups=new Map(program[10].map(([label,rows])=>[label.split('|')[0],rows.split(';').filter(Boolean).map(row=>row.split('|')[0])]));
// Named examples required by the supplied 2025 programme (No. 135).
assert(grade10Groups.get('География расселения — плотность и урбанизация').includes('Бурунди'));
assert(grade10Groups.get('География расселения — крупнейшие агломерации по программе').includes('Шанхай'));
assert(['Бразилия','Индия','Нигерия'].every(n=>grade10Groups.get('Городские проблемы — страны с трущобным характером расселения').includes(n)));

assert.deepEqual(grade10Groups.get('Морской транспорт — ведущие порты по общему грузообороту (2024)'),['Порт Нинбо-Чжоушань','Порт Таншань (Цаофэйдянь)','Порт Шанхай'],'Grade 10 must include three seaports by total cargo throughput');
const robotGroup='Машиностроение — новые установки промышленных роботов (2025)',robotCode='SRC:IFR:INSTALL:2025';
assert.deepEqual([...grade10Groups.keys()].filter(name=>name.includes('промышленных роботов')),[robotGroup]);
assert.deepEqual(grade10Groups.get(robotGroup),['Китай','США','Япония'],'Order the three countries by comparable annual new installations');
assert(grade10Groups.has('Дополнительная номенклатура — крупнейшие контейнерные порты (2024)'),'Container throughput must remain explicitly supplementary');

const powerMarkers=window.GLOBE_POWER_PLANT_MARKERS;
const powerCatalogue=Object.fromEntries([6,7,8,9,10,11].map(grade=>{
 const types=(program[grade]||window.GLOBE_CATALOG[grade]).flatMap(([,rows])=>rows.split(';').map(r=>r.split('|')[3]));
 const counts={};
 for(const rawType of types){const kind=powerMarkers.kindFor({rawType});if(kind)counts[kind]=(counts[kind]||0)+1;}
 return [grade,counts];
}));
assert.deepEqual(powerCatalogue,{6:{},7:{},8:{hydro:3,nuclear:3,thermal:3},9:{},10:{hydro:3,nuclear:5},11:{}});
for(const [rawType,kind,color] of [
 ['Гидроэлектростанция','hydro','#135db7'],['Атомная электростанция','nuclear','#000000'],
 ['Тепловая электростанция','thermal','#bd1e28'],['Геотермальная электростанция','alternative','#14764a'],
 ['ВЭС','alternative','#14764a'],['Солнечная электростанция','alternative','#14764a']]){
 assert.equal(powerMarkers.kindFor({rawType}),kind);
 const fills=[],circles=[];
 const ctx={save(){},restore(){},translate(){},beginPath(){},arc(x,y,r){circles.push(r);},
  stroke(){},moveTo(){},lineTo(){},closePath(){},fill(){fills.push(this.fillStyle);}};
 assert(powerMarkers.draw(ctx,10,10,kind,true));
 assert.deepEqual(fills,['#fff',color],kind+' bolt keeps its type color when selected');
 assert.deepEqual(circles,[15,9.5],kind+' gets one selection halo and one marker circle');
}
for(const rawType of ['Государство','Гейзер','Геотермальный источник','Территория','Район ветроэнергетики','Тепловая станция (не электростанция)']){
 assert.equal(powerMarkers.kindFor({rawType}),null,'Not a generating plant: '+rawType);
}

const expectedPowerHosts={
 'ГЭС «Три ущелья»':['Китай','Кітай','China'],
 'ГЭС «Байхэтань»':['Китай','Кітай','China'],
 'ГЭС «Итайпу»':['Бразилия и Парагвай','Бразілія і Парагвай','Brazil and Paraguay'],
 'АЭС «Касивадзаки-Карива»':['Япония','Японія','Japan'],
 'АЭС «Тяньвань»':['Китай','Кітай','China'],
 'АЭС «Брюс»':['Канада','Канада','Canada'],
 'АЭС «Кори»':['Южная Корея','Паўднёвая Карэя','South Korea'],
 'АЭС «Хануль»':['Южная Корея','Паўднёвая Карэя','South Korea'],
};
const stations=program[10].flatMap(([,rows])=>rows.split(';').map(r=>r.split('|'))).filter(row=>powerMarkers.kindFor({rawType:row[3]}));
assert.deepEqual(Array.from(stations,station=>station[0]).sort(),Object.keys(expectedPowerHosts).sort());
for(const [rawName,,,rawType] of stations)for(const [i,lang] of ['ru','be','en'].entries()){
 const tr=window.GLOBE_TRANSLATIONS.name;
 const name=tr(rawName,lang),station={rawName,rawType,name};
 assert.equal(powerMarkers.displayName(station,lang,tr),name+' ('+expectedPowerHosts[rawName][i]+')');
 assert.equal(station.name,name,'Display title must not modify the source search name');
 assert.equal(powerMarkers.displayName({...station,rawType:'Государство'},lang,tr),name);
}

const programmeTranslations=window.GLOBE_TRANSLATIONS, technicalCode=/\b(?:SRC|ECO):/;
const migrationGroup='Международная миграция — миграционные коридоры (2024)';
assert.deepEqual(grade10Groups.get(migrationGroup),['Мексика — США','Афганистан — Иран','Сирия — Турция','Украина — Россия','Индия — ОАЭ']);
const migrationContext=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,'migration-map.js'),'utf8'),migrationContext);
const migrationMap=migrationContext.window.GLOBE_MIGRATION_MAP, arrow=[];
const fakeCanvas=new Proxy({translate:(x,y)=>arrow.push([x,y])},{get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
const degree=180/Math.PI;
const routeName='Украина — Россия';
assert(!migrationMap.draw(fakeCanvas,()=>({x:0,y:0,vis:1}),'Россия — Украина'));
migrationMap.draw(fakeCanvas,(lat,lon)=>({x:lon*degree,y:-lat*degree,vis:1}),routeName);
assert.equal(arrow.length,1);
assert(Math.abs(arrow[0][0]-37.62)<1e-8&&Math.abs(arrow[0][1]+55.75)<1e-8,'Migration arrowhead must point to Moscow');
for(const [lang,name] of Object.entries({ru:'Украина — Россия',be:'Украіна — Расія',en:'Ukraine–Russia corridor'})){
 const card=program.card(routeName,'SRC:UNMIG:UA-RU:2024',lang);
 assert.equal(programmeTranslations.name(routeName,lang),name);
 assert.equal(card.value,2872612);
 assert.equal(card.info,'');
 assert.match(card.description,/не число переездов|не колькасць пераездаў|not the number of moves/);
}
let auditedProgramme=0;
for(const grade of [10,11]){
 const labels=new Set();
 for(const [label, rows] of program[grade]){
  const [ru,be]=label.split('|'), names=new Set();
  assert(!labels.has(ru),'Duplicate group '+ru);labels.add(ru);
  assert(ru&&be&&programmeTranslations.group(ru,be,'en')!==ru,ru);
  for(const row of rows.split(';')){
   const [name,lat,lon,type,code]=row.split('|');
   assert(!names.has(name),ru+': '+name);names.add(name);
   assert(lat&&lon&&Number.isFinite(+lat)&&Number.isFinite(+lon)&&Math.abs(+lat)<=90&&Math.abs(+lon)<=180,name);
   assert(type&&technicalCode.test(code),ru+': '+name);
   for(const lang of ['ru','be','en']){
    const detail=programmeTranslations.detail(code,lang), card=program.card(name,code,lang);
    if(code===robotCode||type==='Миграционный коридор')assert.equal(detail,'',name+' must not show explanatory UI notes');
    else assert(detail&&detail===card.info&&!technicalCode.test(detail),name+' missing source translation '+code+' '+lang);
    const display=programmeTranslations.name(name,lang),displayType=programmeTranslations.type(type,lang);
    assert(display&&displayType,name+' missing translation '+lang);
    if(lang==='en')assert(!/\p{Script=Cyrillic}/u.test(display+displayType),name+' missing English name or type');
    if(card.formatted)assert(/^https:\/\//.test(card.url)&&card.formatted.includes(String(card.year))&&card.label,name+' missing source or year');
   }
   auditedProgramme++;
  }
 }
}
assert.equal(auditedProgramme,295);
const included={10:0,11:0};
for(const grade of [10,11])for(const [,rows] of program[grade])for(const row of rows.split(';')){
 const [rawName,,,rawType,infoCode,integrationKey]=row.split('|');
 const occurrence={rawName,rawType,infoCode,integrationKey};
 for(const lang of ['ru','be','en']){
  const metric=program.mapMetric(occurrence,lang);
  const isState=rawType==='Государство'||rawType==='Пространственная форма государства';
  assert.equal(Boolean(metric),isState&&program.card(rawName,infoCode,lang).value!==undefined,rawName+' · '+infoCode+' · '+lang);
  assert(!metric.includes('undefined')&&!/\(20\d{2}\)/.test(metric),'Do not append dates or missing units');
  if(metric&&lang==='ru')included[grade]++;
 }
}
assert.equal(included[10]+included[11],149,'Map metrics for 149 measured country occurrences (added gas and pig iron)');
const thematic=(rawName,infoCode,lang='en',rawType='Государство')=>program.mapMetric({rawName,infoCode,rawType},lang);
assert.equal(thematic('Бразилия','SRC:FAO:CATTLE:2024'),'238.2m head');
assert.match(thematic('Бразилия','SRC:FAO:CATTLE:2024','ru'),/^238,2 млн\. гол\.$/);
assert.match(thematic('Бразилия','SRC:FAO:CATTLE:2024','be'),/^238,2 млн галоў$/);
assert.equal(thematic('Бразилия','SRC:FAO:MEAT:2024'),'29.6 million tonnes');
assert.equal(thematic('Китай','SRC:WORLDSTEEL:CRUDE:2024'),'1,005.1 million tonnes');
assert.equal(thematic('Индия','SRC:WB:POP:2024'),'1,450.9 million people');
assert.equal(thematic('Греция','SRC:EEA:2005-2024'),'30.3 → 21.2 Mtoe');
assert.equal(thematic('Лесото','SRC:CURRICULUM','en','Пространственная форма государства'),'');
assert.equal(thematic('Порт Шанхай','SRC:PORTS:CARGO:2024','en','Морской порт'),'');
assert.equal(thematic('АЭС «Тяньвань»','SRC:PRIS:NET:2026','en','Атомная электростанция'),'');
assert.equal(thematic('США',robotCode,'ru'),'38,4 тыс. ед.');
assert.equal(thematic('США',robotCode),'38.4k units');
assert.equal(thematic('ОАЭ','SRC:WB:DEATH:2024'),'0.972 per 1,000 residents');
const hypothetical={rawType:'Государство',rawName:'Пример',infoCode:'SRC:TEST'};
assert.equal(program.mapMetric.call({card:()=>({value:-0.00087123,unit:'growth',unitLabel:'%'})},hypothetical,'en'),'-0.000871 %');
assert.equal(program.mapMetric.call({card:()=>({value:0,unit:'growth',unitLabel:'%'})},hypothetical,'ru'),'0 %');
const cattleCard=program.card('Бразилия','SRC:FAO:CATTLE:2024','ru');
assert.equal(cattleCard.value,238180757,'Keep exact original count in card data');
assert.equal(cattleCard.formatted,'238\u202f180\u202f757 голов (2024)','Detailed card uses exact head count');
assert.match(program.card('Бразилия','SRC:FAO:CATTLE:2024','be').formatted,/^238\s180\s757 галоў \(2024\)$/);
assert.equal(program.card('Бразилия','SRC:FAO:CATTLE:2024','en').formatted,'238,180,757 head (2024)');
assert.equal(program.card('Бразилия','SRC:FAO:MEAT:2024','en').formatted,'29.64 million tonnes (2024)','Other card units/format are unchanged');

for(const [name,value] of [['Китай',354226],['США',38428],['Япония',36219]])for(const lang of ['ru','be','en']){
 const card=program.card(name,robotCode,lang);
 assert.equal(card.value,value);
 assert.equal(card.year,2025);
 assert.equal(card.unit,'install');
 assert.equal(card.info,'');
 assert.equal(card.description,undefined);
 assert.match(card.url,/^https:\/\/ifr\.org\//);
}
for(const [name,stale] of [['Китай','SRC:IFR:2024'],['Китай','SRC:NBS:2024'],['Япония','SRC:JARA:2024'],['Германия','SRC:IFR:PRODUCTION:2024'],['Германия',robotCode]]){
 assert.equal(program.card(name,stale,'en').value,undefined,'Do not fall back to a production measure or 2024 data');
}
assert.equal(program.card('Порт Шанхай','SRC:PORTS:2024','en').unit,'teu');
const comparableStatistics=[
 ['SRC:WPP:2024',2024,'age60',{'Ватикан':49.65,'Япония':35.91},'WPP2024_POP_F02_1'],
 ['SRC:UNHABITAT:SLUM:2022',2022,'slums',{'Чад':82,'Демократическая Республика Конго':67.9,'Афганистан':71.59},'EN_LND_SLUM'],
 ['SRC:EIA:2024',2024,'crude',{'США':13.2,'Россия':9.9,'Саудовская Аравия':9.2},'id=67844'],
 ['SRC:PORTS:CARGO:2024',2024,'tonnes',{'Порт Нинбо-Чжоушань':1377.09,'Порт Таншань (Цаофэйдянь)':862.16,'Порт Шанхай':861.33},'#page=256'],
 ['SRC:UNTOUR:2024',2024,'tourists',{'Франция':102,'Испания':93.759,'США':72.390},'international-tourism-highlights-2025-edition.pdf'],
];
const statisticRecords=Array.from(program[10]).flatMap(([,rows])=>rows.split(';').map(r=>r.split('|')));
for(const [code,year,unit,values,source] of comparableStatistics){
 assert.deepEqual(statisticRecords.filter(r=>r[4]===code).map(r=>r[0]).sort(),Object.keys(values).sort(),code+' must be used by the expected curriculum records');
 for(const [name,value] of Object.entries(values)){
  const labels=new Set();
  for(const lang of ['ru','be','en']){
   const card=program.card(name,code,lang);
   assert.equal(card.value,value,name+' '+lang);
   assert.equal(card.year,year);
   assert.equal(card.unit,unit);
   assert.equal(card.info,({ru:'Источник',be:'Крыніца',en:'Source'})[lang]);
   assert(card.url.startsWith('https://')&&card.url.includes(source));
   assert(card.formatted.endsWith('('+year+')'));
   labels.add(card.label);
  }
  assert.equal(labels.size,3,'Indicator labels must be translated: '+code);
 }
}
assert.equal(program.card('АЭС «Тяньвань»','SRC:PRIS:NET:2026','en').value,7411);
assert.deepEqual(grade10Groups.get('Энергетика — крупнейшие АЭС: подключённая нетто-мощность (2026)'),['АЭС «Касивадзаки-Карива»','АЭС «Тяньвань»','АЭС «Брюс»']);
assert.equal(program.card('Гаити','SRC:WB:HUNGER:2024','en').value,51.4);
assert.notEqual(programmeTranslations.detail('SRC:WPP:2024','ru'),programmeTranslations.detail('SRC:WB:2024','ru'));
assert.equal(window.GLOBE_TRANSLATIONS.name('Сомалиленд','en'),'Somaliland');
assert.equal(window.GLOBE_TRANSLATIONS.type('Государственная граница','be'),'Дзяржаўная мяжа');
const catalog=window.GLOBE_CATALOG,translations=window.GLOBE_TRANSLATIONS,facts=window.GLOBE_FACTS,countries=window.GLOBE_COUNTRIES,cities=window.GLOBE_BELARUS_CITIES,oblasts=window.GLOBE_BELARUS_REGIONS,view=window.GLOBE_BELARUS_VIEW,urban=window.GLOBE_URBAN_FACTS;
assert(facts&&facts.get,'Object reference descriptions must load');

const checkedSummits=new Set(['Джомолунгма (Эверест)','Килиманджаро','Гора Дзержинская']);
const expectedSummitType={ru:'Горная вершина',be:'Горная вяршыня',en:'Mountain peak'};
const summitGrades=new Set();
for(const grade of [6,7,8,9,10,11])for(const [,items] of program[grade]||catalog[grade])for(const item of items.split(';')){
 const [name,,,type]=item.split('|');
 assert(!['Вершина','Высшая точка Беларуси','Вулкан, вершина'].includes(type),name+' has inconsistent summit type');
 if(!checkedSummits.has(name))continue;
 summitGrades.add(grade);
 assert.equal(type,'Горная вершина',name);
 for(const [language,label] of Object.entries(expectedSummitType))
  assert.equal(translations.type(type,language),label,name+' '+language);
}
assert.deepEqual([...summitGrades],[6,7,8,9]);
assert.deepEqual([...window.GLOBE_VOLCANIC_SUMMITS],['Килиманджаро']);
for(const language of Object.keys(expectedSummitType)) assert.match(facts.get('Гора Дзержинская',language),/345/);
const volcanoIcon=fs.readFileSync(path.join(root,'volcano-marker.png'));
assert.equal(volcanoIcon.readUInt32BE(16),96);
assert.equal(volcanoIcon.readUInt32BE(20),96);

assert(facts.get('Гималаи','en').includes('Himalayas'),'English Himalayas reference missing');
assert(facts.get('Минск','be').includes('Беларусь'),'Belarusian Minsk reference missing');
assert(facts.get('Порт Нинбо-Чжоушань','ru').includes('1,377 млрд'),'Ningbo-Zhoushan total cargo fact missing');
assert(facts.get('Порт Таншань (Цаофэйдянь)','en').includes('862 million tonnes'),'Tangshan total cargo fact missing');
assert(facts.get('Порт Шанхай','be').includes('861 млн тон'),'Shanghai total cargo fact missing');
assert(catalog&&translations,'The globe catalogue and translations must load');
let count=0,names=new Set(),groups=0;
for(const grade of [6,7,8,9,10,11]){
 assert(Array.isArray(catalog[grade])&&catalog[grade].length,'Grade '+grade+' must have nomenclature');
 for(const [label,rows] of catalog[grade]){
  const [ru,be]=label.split('|');groups++;
  for(const lang of ['ru','be','en'])assert(translations.group(ru,be,lang).length,'Group translation '+lang+': '+ru);
  assert(translations.group(ru,be,'en')!==ru||/^(Австралия|Антарктида)$/.test(ru),'Missing English group name: '+ru);
  for(const row of rows.split(';')){
   const [name,lat,lon,type]=row.split('|');count++;names.add(name);
   assert(Number.isFinite(+lat)&&Number.isFinite(+lon),'Invalid coordinates for '+name);
   assert(+lat>=-90&&+lat<=90&&+lon>=-180&&+lon<=180,'Coordinates out of range for '+name);
   for(const lang of ['be','en']){
    assert(Object.hasOwn(translations.names[lang],name),'Missing '+lang+' translation: '+name);
    assert(translations.name(name,lang).length,'Empty '+lang+' name: '+name);
    assert(translations.type(type,lang).length,'Missing '+lang+' type: '+type);
   }
  }
 }
}
assert(names.size>=170,'Unexpected loss of names in catalogue');
const gradeSixNames=new Set(catalog[6].flatMap(([,rows])=>rows.split(';').map(row=>row.split('|')[0])));
const requiredGradeSix=['Везувий','Килиманджаро','Гекла','Ключевская Сопка','Атлас','Большой Водораздельный хребет','Массив Винсон','Лаврентийская возвышенность','Впадина Гхор','Срединно-Атлантический хребет','Марианский желоб','Северо-Восточная котловина','Тихоокеанское вулканическое (огненное) кольцо','Гвинейский залив','Гольфстрим','Течение Западных ветров','Западно-Сибирский артезианский бассейн','Конго','Янцзы','Муррей','Верхнее','Мертвое море','Водопад Анхель','Ледник Федченко','Васюганские болота','Каспийское море'];
for(const name of requiredGradeSix)assert(gradeSixNames.has(name),'Missing grade 6 object from supplied nomenclature: '+name);
assert(!gradeSixNames.has('Каспийское море-озеро'),'Use the supplied grade 6 name Caspian Sea');
assert.equal(gradeSixNames.size,catalog[6].reduce((n,[,rows])=>n+rows.split(';').length,0),'Grade 6 catalogue must not contain duplicate object entries');

assert.equal(translations.name('Тихий океан','en'),'Pacific Ocean');
assert.equal(translations.name('Минск','be'),'Мінск');
assert.equal(translations.name('Токио','en'),'Tokyo');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.includes('id="factPanel"')&&html.includes('id="legendPanel"'),'Reference and legend panels must exist');
assert(html.includes('renderFact()')&&html.includes('id="factDescription"'),'Object card must render on selection');
assert(html.includes('facts.js'),'Fact descriptions need script import');
assert(html.includes('country-facts.js'),'Country profiles need script import');
assert(html.includes('belarus-cities.js')&&html.includes('belarus-regions.js'),'Belarus city and region layers must load');
assert(html.includes('belarus-view.js')&&html.includes('urban-facts.js'),'Belarus camera and urban settlement assets must load');
assert(html.includes('const city9=grade===9&&Boolean(BELARUS_CITIES'),'Only Belarusian cities may use the atlas city focus');
assert(html.includes('const rows=profile?profile.metrics:country8')&&html.includes('[d.urbanPeople,urban.population]')&&html.includes('[d.urbanCenters,urban.centers]'),'Agglomerations and megalopolises must show population and constituent cities');

assert(html.includes('const helpText={')&&html.includes('updateHelp()'),'RU/BE/EN user guidance required');
assert(html.includes('function mapFor(o)')&&html.includes('visibleMap()'),'Map-specific object separation required');
assert(!html.includes('data-area-layer'),'No manual object contour layer toggles');
assert.deepEqual([...html.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)].map(([tag])=>tag.match(/\bid="([^"]+)"/)?.[1]),[],'The Grade 6 graticule must not add static checkboxes');
assert(html.includes('src="./vector-map.js"'),'Local dynamic vector basemap required');
assert(!html.includes('data-lang="ru"'),'Standalone globe language buttons must be removed');
assert(html.includes("localStorage.getItem('geo_site_lang')"),'Globe must inherit global homepage language');
assert(html.includes("grade===9?7:1"),'Grade 9 should keep Europe zoom rather than the whole world');
assert(html.includes('belarus-relief-9.png')&&html.includes('belarusOn')&&html.includes('belarusTexture'),'Separate Belarus physical DEM texture missing');
for(const term of ['relief-nasa-8192.jpg','hydrology-50m.json','WATER_FOCUS.draw','ResizeObserver','function cancelTravel()','dataset.flight=','drawMarkerLabel','id="fullscreen"','globeLayout','geo-disclosure'])assert(html.includes(term),'Missing requested globe feature: '+term);
assert(!html.includes('thumb.wikimedia.org'),'Old blurred third-party live relief must be removed');
assert(!html.includes('o=>markerCategory(o)===category')&&html.includes('const selectedPins=visibleMap()'),'Only the chosen marker is shown, not other category members');
assert(html.includes("const volcanoPoint=o=>o?.rawType==='Вулкан'")&&!html.includes('volcanoGroupActive'),'Volcano art is restricted to the exact Volcano type');
assert(html.includes("const desiredMode=mapFor(o);"),'An object selects its own required basemap');
assert(html.includes('new ResizeObserver(resize)'),'Globe canvas must resize with its parent');
const disclosure=fs.readFileSync(path.resolve(root,'../assets/disclosures.js'),'utf8');
assert(disclosure.includes('geo-disclosure-change'),'Shared disclosure control required');
assert(!html.includes('id="count"')&&!html.includes('class="counter"'),'Object and topic counters must be absent');
assert(!html.includes("$('count')")&&!html.includes('g.objects.length+'), 'No hidden count rendering');
assert(html.includes('const rows=profile?profile.metrics:country8')&&html.includes('[d.territory,country.area]')&&html.includes('[d.structure,country.structure]'),'Country profiles must prefer the six-field common reference');
assert(html.includes(':[[d.type,chosen.type],[d.topic,group],')&&html.includes(':[d.coordinate,coords])'),'Non-country objects should keep their three metadata fields');
const expectedCountries=new Set();
for(const grade of [10,11])for(const [,rows] of catalog[grade])
 for(const item of rows.split(';')){
  const name=item.split('|')[0];
  if(['Россия','Канада','Китай','США','Бразилия','Индия','Индонезия','Пакистан','Бахрейн','Монголия','Катар','Папуа — Новая Гвинея','Саудовская Аравия','Германия','Япония','Сингапур','Сомали','Нигер','Бангладеш','Нигерия','Норвегия'].includes(name))expectedCountries.add(name);
 }
assert.equal(expectedCountries.size,21,'Country name set unexpectedly changed');
assert.deepEqual(Array.from(countries.names()).sort(),Array.from(expectedCountries).sort(),'Legacy fallback list must remain compatible');
for(const name of countries.names())for(const language of ['ru','be','en']){
 const info=countries.get(name,language);
 for(const field of ['area','capital','population','government','structure','kind'])
  assert(info[field]&&String(info[field]).length>2,'Missing '+language+' '+field+' for '+name);
 assert(info.population.includes('2025'),'Population year must be explicit');
}
assert.equal(countries.get('Индия','ru').capital,'Нью-Дели');
assert.match(countries.get('Нигер','ru').government,/переходное военное/i);
assert.equal(countries.get('Германия','be').structure,'Федэрацыя');
assert.equal(countries.get('Канада','en').capital,'Ottawa');
assert.equal(countries.get('Дели','ru'),null,'A city must never be misclassified as a country');
assert(!html.includes('Границы на глобусе'),'Obsolete contour label should be removed from reference');
const gradeNineCities=new Set();
for(const [label,rows] of catalog[9])if(/города|центры/.test(label.toLowerCase()))
 for(const item of rows.split(';'))gradeNineCities.add(item.split('|')[0]);
assert.equal(gradeNineCities.size,18,'Keep fourteen existing city entries and add four');
assert.deepEqual(Array.from(cities.names()).sort(),Array.from(gradeNineCities).sort(),'Every grade 9 city must have a city reference');
for(const name of cities.names())for(const lang of ['ru','be','en']){
 const info=cities.get(name,lang);
 assert(info.region&&info.population&&info.populationYear===2026,'Missing region/population/year '+name);
 assert(info.emblemSource.startsWith('https://commons.wikimedia.org/wiki/File:'),'Real Wikimedia coat of arms required: '+name);
 assert.match(info.emblemUrl,/^\.\.\/assets\/city-arms\/[a-z]+\.png$/);
 const emblem=fs.readFileSync(path.resolve(root,info.emblemUrl));
 assert.equal(emblem.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name+' local coat not PNG');
 assert(fs.readFileSync(path.resolve(root,'../sw.js'),'utf8').includes(info.emblemUrl.slice(3)),name+' local coat not cached');
}
assert.equal(cities.get('Минск','ru').regionKey,'minsk-city','Minsk must be distinct from Minsk Oblast');
assert(cities.get('Бобруйск','ru').region.includes('Могилёв'));
assert(cities.get('Пинск','ru').region.includes('Брест'));
assert(cities.get('Орша','be').region.includes('Віцеб'));
assert.equal(Number(cities.get('Гомель','ru').population.replace(/\D/g,'')),499853);

const mapFn=html.match(/function mapFor\(o\)\{[\s\S]*?\n\}/);
assert(mapFn,'Physical/political classifier not found');
const mapContext={};
const mapFor=vm.runInNewContext('('+mapFn[0]+')',mapContext);
const physicallyTyped=/^(Материк|Часть света|Океан|Горы|Горная система|Горный массив|Горная вершина|Вершина|Высшая точка|Низменность|Равнина|Плоскогорье|Нагорье|Море|Море-озеро|Залив|Пролив|Река|Приток|Озеро|Группа озёр|Впадина|Котловина|Желоб|Хребет|Пустыня|Вулкан(?:, вершина)?|Вулканический пояс|Водопад|Ледник|Болото|Течение|Артезианский бассейн|Остров|Мыс|Полуостров|Гряда|Возвышенность|Водохранилище|Национальный парк|Биосферный заповедник|Заказник|Щит фундамента|Антеклиза|Тектоническая впадина|Тектонический прогиб|Тектоническая седловина|Выступ фундамента|Месторождение нефти|Месторождение калийных солей|Месторождение каменной соли|Месторождение доломитов|Литосферная плита|Тектоническая плита|Складчатый пояс|Платформа|Архипелаг|Канал|Риф|Плато|Подлёдное озеро|Шельфовый ледник|Океаническая котловина|Депрессия|Нефтегазоносная провинция|Месторождение железных руд|Угольный бассейн)/;
let physicalCount=0,politicalCount=0;
for(const grade of [6,7,8,9,10,11])for(const [,rows] of catalog[grade])
 for(const row of rows.split(';')){
  const [name,,,type]=row.split('|');
  mapContext.grade=grade;
  const actual=mapFor({rawName:name,rawType:type});
  const expected=grade===6||grade===9&&['Агломерация','Район экспедиционных исследований'].includes(type)||physicallyTyped.test(type)?'physical':'political';
  assert.equal(actual,expected,'Wrong globe mode for '+name+' ('+type+')');
  if(actual==='physical')physicalCount++;else politicalCount++;
 }
const grade7=require('./fixtures/grade7.json');
const rows7=new Map(),groups7=[];
for(const [label,rows] of catalog[7]){
 const [ru,be]=label.split('|');groups7.push(ru);
 assert(ru&&be&&translations.group(ru,be,'en')!==ru,'Grade 7 group lacks RU/BE/EN: '+ru);
 for(const row of rows.split(';')){
  const [name,lat,lon,type]=row.split('|');
  assert(!rows7.has(name),'Duplicate grade 7 feature: '+name);
  assert(lat?.trim()&&lon?.trim()&&Number.isFinite(+lat)&&Number.isFinite(+lon)&&Math.abs(+lat)<=90&&Math.abs(+lon)<=180,'Invalid coordinate: '+name);
  assert(type&&translations.type(type,'en')!==type,'Untranslated grade 7 type: '+type);
  if(Object.hasOwn(grade7.required,name))
   assert.equal(mapFor({rawName:name,rawType:type}),'physical','Grade 7 physical feature missing from physical globe: '+name);
  rows7.set(name,{row,group:ru});
 }
}
assert.deepEqual(groups7,grade7.groups,'Grade 7 teaching groups changed unexpectedly');
for(const row of grade7.legacy){
 const name=row.split('|')[0];
 assert.equal(rows7.get(name)?.row,row,'Existing grade 7 row changed or lost: '+name);
}
for(const [name,group] of Object.entries(grade7.required))
 assert.equal(rows7.get(name)?.group,group,'Supplied grade 7 feature missing or misgrouped: '+name);
const scope7=new Set([...grade7.legacy.map(row=>row.split('|')[0]),...Object.keys(grade7.required)]);
assert.equal(rows7.size,scope7.size,'Grade 7 must not introduce placeholder or unnamed features');
const tectCtx=vm.createContext({window:{}});
for(const f of ['vendor/globe-geodesy.js','tectonic-layer.js'])
 vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),tectCtx,{filename:f});
const tect=tectCtx.window.GLOBE_TECTONIC,geo=tectCtx.GlobeGeodesy;
const tectRaw=JSON.parse(fs.readFileSync(path.join(root,'tectonic-geometry.json'),'utf8'));
const tectData=tect.decode(tectRaw),[low,mid,high]=tectData.levels;
assert.equal(tectData.source.datasetDoi,'10.5281/zenodo.6586972');
assert.equal(tectData.source.license,'CC BY 4.0');
assert.equal(tectData.source.doi,'10.1016/j.earscirev.2022.104069');
assert(tect.available(7,catalog));
assert(!tect.available(7,{7:[['No structures','Other|0|0|Other']]}));
for(const grade of [6,8,9,10,11])assert(!tect.available(grade,catalog),'Tectonic layer leaked to grade '+grade);
assert(tect.available(9,{9:[['Тектоника','Пример|55|43|Платформа']]}),'Future grades must be data-enabled');
assert(!tect.available(6,{6:[['Тектоника','Пример|55|43|Платформа']]}));
assert(!tect.available(8,{8:[['Тектоника','Пример|55|43|Микроплита']]}));
const labelModel=JSON.parse(fs.readFileSync(path.join(root,'tectonic-labels.json'),'utf8'));
const modelLabels=tect.decodeLabels(labelModel);
assert.equal(labelModel.source.license,'CC BY 4.0');
assert.equal(modelLabels.major.length,16);
assert.equal(modelLabels.micro.length,54);
const allPlateLabels=[...modelLabels.major,...modelLabels.micro];
assert.equal(new Set(allPlateLabels.map(x=>x.id)).size,70);
assert.equal(new Set(allPlateLabels.map(x=>x.name)).size,70);
assert(!allPlateLabels.some(x=>x.type==='deformation zone'));
assert.equal(allPlateLabels.reduce((n,x)=>n+x.points.length,0),152,'Plate label audit expected 152 verified source-derived candidates');
for(const lang of ['ru','be','en'])assert.equal(new Set(allPlateLabels.map(o=>o.labels[lang])).size,70);
const paCaption=modelLabels.major.find(o=>o.name==='Pacific'),axCaption=modelLabels.major.find(o=>o.name==='Antarctic');
const angle=Math.PI/180;
const front=tect.projection(420,420,1,-Math.PI,0),back=tect.projection(420,420,1,0,0);
assert(paCaption.points.some(q=>q[0]>130)&&paCaption.points.some(q=>q[0]<-100));
assert(paCaption.points.some(q=>tect.frontLabel(q,front,420,420,1,-Math.PI,0)));
assert.equal(tect.frontLabel([179.8,0],back,420,420,1,0,0),null,'No label behind the globe');
assert(axCaption.points.some(q=>q[1]<-60));
assert(tect.microMinZoom>1&&tect.microMinZoom<6);
const platformRecords=[...rows7.values()].filter(o=>o.row.split('|')[3]==='Платформа');
assert(platformRecords.some(o=>o.row.startsWith('Западно-Сибирская плита|')),'Preserve West Siberian school object name');
const platformRaw=JSON.parse(fs.readFileSync(path.join(root,'tectonic-platforms.json'),'utf8'));
const contextPlatforms=tect.decodePlatforms(platformRaw);
const platformRefs=tect.platformReferences(platformRaw);
assert.equal(platformRefs.size,8);
const schoolOutlines=tect.decodeSchoolPlatforms(platformRaw);
assert.equal(schoolOutlines.size,8);
const northAmericanPlatform=schoolOutlines.get('Северо-Американская платформа');
assert(geo.geoContains(northAmericanPlatform.geometry,[-110,56]));
assert(geo.geoContains(northAmericanPlatform.geometry,[-42,68]));
assert(geo.geoContains(northAmericanPlatform.geometry,[-45,80]));
assert(!geo.geoContains(northAmericanPlatform.geometry,[-55,64]));
assert(!geo.geoContains(northAmericanPlatform.geometry,[-120,38]));
assert(northAmericanPlatform.source.scopeText.en.includes('includes Greenland'));
for(const [name,outline] of schoolOutlines){
 assert(rows7.has(name)&&platformRefs.has(name));
 assert(outline.points.every(q=>geo.geoContains(outline.geometry,q)));
 assert(tect.platformFocus(name));
}
assert.throws(()=>tect.decodeSchoolPlatforms({...platformRaw,schoolOutlines:{unknown:Object.values(platformRaw.schoolOutlines)[0]}}),/Invalid school platform/);

for(const {row} of platformRecords)assert(platformRefs.get(row.split('|')[0])?.length);
assert.deepEqual(platformRaw.platforms.map(p=>p.sourceId),[171,505]);
for(const [i,p] of [...contextPlatforms].entries()){
 assert(!rows7.has(p.labels.ru),'Context platforms must not change the supplied class list');
 assert(p.points.every(q=>geo.geoContains(p.geometry,q)),'Platform anchor must be within its own geology');
 assert.equal(new Set(Object.values(p.labels)).size,3);
 const [x,y]=p.points[0];
 assert(tect.frontLabel([x,y],tect.projection(420,420,1,x*angle,y*angle),420,420,1,x*angle,y*angle));
 const hidden=tect.projection(420,420,1,(x+180)*angle,-y*angle);
 assert.equal(tect.frontLabel([x,y],hidden,420,420,1,(x+180)*angle,-y*angle),null);
 for(const poly of platformRaw.platforms[i].geometry.coordinates)for(const ring of poly)
  assert.deepEqual(ring[0],ring.at(-1),'Platform ring must be closed');
}
assert.throws(()=>tect.decodePlatforms({...platformRaw,platforms:[{...platformRaw.platforms[0],points:[[0,0]]}]}),/inside/);
assert.throws(()=>tect.decodePlatforms({...platformRaw,platforms:[platformRaw.platforms[0],platformRaw.platforms[0]]}),/Invalid/);

assert(rows7.has('Евразийская литосферная плита')&&rows7.has('Тихоокеанская литосферная плита'));
assert.equal([...rows7.values()].filter(o=>o.row.split('|')[3]==='Платформа').length,8);
const volcano6='Тихоокеанское вулканическое (огненное) кольцо';
assert(gradeSixNames.has(volcano6)&&!tect.has(volcano6),'Grade 6 ring must remain its own object');
for(const [ix,level] of tectData.levels.entries()){
 assert.equal(Object.keys(level.objects).length,5);
 assert.equal(level.boundaries.coordinates.length,575);
 for(const [name,shape] of Object.entries(level.objects)){
  assert(rows7.has(name)&&tect.has(name)&&tect.focus(name),'Tectonic shape has no Grade 7 object: '+name);
  assert(geo.geoArea(shape)>0&&geo.geoArea(shape)<2*Math.PI,'Wrong spherical winding: '+name);
  const piece=level.objects[name].coordinates;
  for(const polygon of piece)for(const ring of polygon){
   assert(ring.length>=4&&ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]);
   for(let j=1;j<ring.length;j++){
    const [lon,lat]=ring[j];assert(Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90);
    assert(Math.abs(lon-ring[j-1][0])<=180,'Spurious jump across the dateline');
   }
  }
  assert.equal(piece.length,low.objects[name].coordinates.length,'LOD must not discard source components');
  assert(translations.name(name,'be')!==translations.name(name,'en'));
 }
 const pa=level.objects['Тихоокеанская литосферная плита'],eu=level.objects['Евразийская литосферная плита'];
 assert(geo.geoContains(pa,[179.8,0])&&geo.geoContains(pa,[-179.8,0]),'Pacific seam missing');
 assert(geo.geoContains(eu,[75,80]),'Arctic piece lost');
 const d=Math.PI/180;
 const near=tect.projection(420,420,1,-180*d,0),far=tect.projection(420,420,1,0,0);
 assert(geo.geoPath(near)(pa)?.length>100&&!geo.geoPath(near)(pa).includes('NaN'));
 assert.equal(geo.geoPath(far)(pa),null,'Hidden hemisphere must be clipped');
 assert.equal(tect.atPoint(0,0,420,420,1,near),null);
 assert(Math.abs(tect.atPoint(210,210,420,420,1,near)[0])>179);
}
const localFile='belarus-tectonics.js';
vm.runInContext(fs.readFileSync(path.join(root,localFile),'utf8'),tectCtx,{filename:localFile});
const local=tectCtx.window.GLOBE_BELARUS_TECTONICS;
const rows9=catalog[9].flatMap(([,rows])=>rows.split(';'));
assert.equal(rows9.length,94);
const named135g9=Object.fromEntries(catalog[9].map(([label,rows])=>[label.split('|')[0],rows.split(';').map(r=>r.split('|')[0])]));
assert.deepEqual(Array.from(named135g9['Соседние страны Беларуси']),['Россия','Украина','Польша','Литва','Латвия']);
assert.equal(named135g9['Административные области Беларуси'].length,6);
assert.equal(named135g9['Свободные экономические зоны Беларуси'].length,6);

assert.equal(new Set(rows9.map(row=>row.split('|')[0])).size,94,'No grade 9 duplicates');
for(const row of require('./fixtures/grade9-base.json').legacy)assert(rows9.includes(row),'Legacy grade 9 row changed: '+row);
const structureNames=['Украинский щит','Белорусская антеклиза','Воронежская антеклиза','Оршанская впадина','Подлясско-Брестская впадина','Припятский прогиб','Жлобинская седловина','Полесская седловина','Микашевичско-Житковичский выступ'];
assert.equal(local.entries.length,9);
assert(local.visible(9,'physical')&&!local.visible(9,'political'));
assert.deepEqual({...local.palette},{positive:'#df393b',negative:'#2672cf',transition:'#78818d'});
assert.equal(local.text('ru').transition,'Переходные структуры (седловины)');
assert.equal(local.text('be').transition,'Пераходныя структуры (седлавіны)');
assert.equal(local.text('en').transition,'Transitional structures (saddles)');
for(const grade of [6,7,8,10,11])assert(!local.visible(grade,'physical'),'Regional Belarus layer leaked to grade '+grade);
for(const name of structureNames){
 const data=local.get(name),row=rows9.find(r=>r.startsWith(name+'|')).split('|');
 assert.deepEqual([data.lat,data.lon],[+row[1],+row[2]]);
 assert(data.lat>51&&data.lat<57&&data.lon>23&&data.lon<33);
 assert.equal(mapFor({rawName:name,rawType:row[3]}),'physical');
 for(const lang of ['ru','be','en']){
  assert.equal(data.names[lang],translations.name(name,lang));
  assert(data.description[lang]&&local.text(lang)[data.kind]);
 }
 assert.equal(local.marker(data,()=>({x:200,y:200,vis:-1}),400,400),null);
}
const localGeometry=JSON.parse(fs.readFileSync(path.join(root,'belarus-tectonic-geometry.json'),'utf8'));
const regionalPolygons=local.decode(localGeometry,geo);
assert.equal(regionalPolygons.size,8,'Eight source atlas outlines required');
for(const [name,rec] of regionalPolygons){
 const a=local.get(name);
 assert(geo.geoContains(rec.geometry,[a.lon,a.lat]));
 assert(rec.metadata.source.startsWith('https://www.arcgis.com/')&&rec.metadata.sourceObjectId>0);
 assert.equal(geo.geoPath(tect.projection(420,420,1,-152*angle,-53*angle))(rec.geometry),null,'No backside outline');
}
assert.equal(localGeometry.features.reduce((n,f)=>n+f.geometry.coordinates.flat().length,0),1983);
const demo={type:'Feature',properties:{name:'Украинский щит',classification:'positive',level:'crystalline basement',source:'TEST',year:2026,scale:'TEST',license:'TEST',dateRetrieved:'2026-12-11'},
 geometry:{type:'Polygon',coordinates:[[[28,51],[29,51],[29,52],[28,52],[28,51]]]}};
const podlasieName='Подлясско-Брестская впадина';
const podlasieData=JSON.parse(fs.readFileSync(path.join(root,'belarus-podlasie-brest.json'),'utf8'));
const podlasie=local.decode(podlasieData,geo).get(podlasieName);
assert.equal(local.get(podlasieName).kind,'negative');
assert.equal(podlasie.metadata.sourceAuthor,'JerzyKundrat');
assert.equal(podlasie.metadata.license,'CC BY-SA 4.0');
assert.equal(local.sourceFor(podlasieName),podlasie.metadata.source);
assert.equal(local.sourceFor('Оршанская впадина'),local.source);
assert.equal(podlasieData.features[0].geometry.coordinates[0].length,56);
for(const [lon,lat] of [[23.6878,52.0975],[24.3564,52.2137],[24.4642,52.5574],[24.24,52.31]])
 assert(geo.geoContains(podlasie.geometry,[lon,lat]));
for(const [lon,lat] of [[24.9748,52.5315],[26.0951,52.1151],[23.8131,53.6694],[23.5812,52.7436],[23.9167,51.4917]])
 assert(!geo.geoContains(podlasie.geometry,[lon,lat]));
const withFeature=features=>({type:'FeatureCollection',features});
assert.equal(local.decode(withFeature([demo]),geo).size,1,'Regional geometry validator should support Polygon');
const multi={...demo,geometry:{type:'MultiPolygon',coordinates:[demo.geometry.coordinates]}};
assert.equal(local.decode(withFeature([multi]),geo).size,1,'Regional geometry validator should support MultiPolygon');
assert.throws(()=>local.decode(withFeature([{...demo,properties:{...demo.properties,license:''}}]),geo),/undocumented/);
assert.throws(()=>local.decode(withFeature([{...demo,geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]}}]),geo),/outside/);

for(const file of ['belarus-deposit-data.js','belarus-deposits.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),tectCtx,{filename:file});
const deposits=tectCtx.window.GLOBE_BELARUS_DEPOSITS;
const expectedDeposits={'Речицкое':'oil','Осташковичское':'oil','Старобинское':'potash','Петриковское':'potash','Мозырское':'rock-salt','Руба':'dolomite'};
assert.deepEqual(Object.keys(deposits.entries).sort(),Object.keys(expectedDeposits).sort());
assert(deposits.inView(9,'physical')&&!deposits.inView(9,'political')&&!deposits.inView(7,'physical'));
for(const [kind,count] of Object.entries({oil:2,potash:2,'rock-salt':1,dolomite:1,all:6}))assert.equal(deposits.filtered(kind).length,count);
for(const [name,kind] of Object.entries(expectedDeposits)){
 const item=deposits.get(name),row=rows9.find(r=>r.startsWith(name+'|')).split('|');
 assert.equal(item.kind,kind);
 assert.deepEqual([item.lat,item.lon],[+row[1],+row[2]]);
 assert(/^https:\/\//.test(item.source));
 assert(item.lat>51&&item.lat<57&&item.lon>23&&item.lon<33);
 assert.equal(mapFor({rawName:name,rawType:row[3]}),'physical');
 for(const lang of ['ru','be','en'])assert(item.description[lang]&&item.region[lang]&&deposits.text(lang)[kind]);
 assert.equal(deposits.mapPoint(item,()=>({x:150,y:150,vis:-1}),300,300),null);
}

// Grade 9 layers are activated exclusively by the selected object.
const fakeDocument={createElement(tag){return {tag,style:{},dataset:{},children:[],events:{},
 get childNodes(){return this.children;},setAttribute(){},append(...nodes){this.children.push(...nodes);},
 replaceChildren(...nodes){this.children=nodes;},addEventListener(key,fn){this.events[key]=fn;}};}};
const depositScope=vm.createContext({window:{},document:fakeDocument,Image:class {constructor(){this.naturalWidth=32;}}});
for(const f of ['belarus-deposit-data.js','belarus-deposits.js','belarus-tectonics.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),depositScope);
const depositModule=depositScope.window.GLOBE_BELARUS_DEPOSITS,tectonicModule=depositScope.window.GLOBE_BELARUS_TECTONICS;
const mode9={grade:9,mode:'physical',lang:'be',depositName:null},state9=()=>mode9;
const draw9={save(){},restore(){},beginPath(){},arc(){},fill(){},stroke(){},roundRect(){},fillText(){},drawImage(){},measureText(s){return {width:s.length*6};}};
const center=()=>({x:400,y:310,vis:1});
const dr=fakeDocument.createElement('div'),tr=fakeDocument.createElement('div');
const dc=depositModule.controls(dr,state9,()=>{},n=>n),tc=tectonicModule.controls(tr,state9,()=>{});
dc.sync();tc.sync();
assert.equal(dc.active(),false);
assert.equal(dr.children.length,0);
for(const [name,kind] of Object.entries(expectedDeposits)){
 mode9.depositName=name;dc.sync();tc.sync();
 const opts=depositModule.focus(name),host=name==='Руба'?'Оршанская впадина':'Припятский прогиб';
 assert.equal(opts.host,host);
 assert.deepEqual([...regionalPolygons].filter(([,p])=>geo.geoContains(p.geometry,[opts.lon,opts.lat])).map(([k])=>k),[host]);
 assert.equal(dr.dataset.filter,kind);
 assert(dr.children.every(n=>n.tag!=='input'));
 assert.deepEqual(dr.children[1].children.filter(row=>!row.hidden).map(row=>row.dataset.mineralKey),[kind]);
 const markers=dc.draw(draw9,center,800,600,name);
 assert(markers.some(r=>r[0]===name)&&markers.every(r=>r[1]===kind));
 assert(!tc.active(),'Deposit label should not enable the regional tectonic polygons');
 assert.deepEqual([...tc.draw(draw9,center,800,600,name,dc.markerBoxes(center,800,600),[],opts)],[]);
 assert(markers.every(r=>!r[2]||r[0]===name));
}
mode9.depositName=null;dc.sync();tc.sync();
assert.equal(dc.active(),false);
assert.equal(dc.draw(draw9,center,800,600,null).length,0);
assert.equal(tc.draw(draw9,center,800,600,null).length,0);
mode9.selected='Припятский прогиб';tc.select();
const independentProject=(lat,lon)=>({x:400+(lon-.46)*1500,y:310-(lat-.92)*1200,vis:1});
assert.deepEqual([...tc.draw(draw9,independentProject,800,600,'Припятский прогиб')],['Припятский прогиб']);
assert.equal(depositModule.focus('Неизвестное'),null);

for(const [kind,file] of Object.entries(deposits.files)){
 const svg=fs.readFileSync(path.join(root,file),'utf8');
 assert(svg.startsWith('<svg')&&svg.includes('viewBox="0 0 32 32"')&&svg.includes('#fff')&&svg.includes('#121619'),kind+' symbol needs a local outline and light halo');
 assert(!/<script|<image|href=/.test(svg),kind+' SVG must be standalone');
}

const depositAreas=deposits.decodeAreas(JSON.parse(fs.readFileSync(path.join(root,'belarus-deposit-areas.json'),'utf8')),geo);
assert.equal(depositAreas.size,2);
assert.equal(depositAreas.get('Петриковское').length,1);
assert.equal(depositAreas.get('Руба').length,42);
const factsFile='belarus-deposit-facts.js';
vm.runInContext(fs.readFileSync(path.join(root,factsFile),'utf8'),tectCtx,{filename:factsFile});
const byFacts=tectCtx.window.GLOBE_BELARUS_DEPOSIT_FACTS;
const latest={'Речицкое':768,'Осташковичское':198,'Старобинское':42720.9,'Петриковское':4431,'Мозырское':606.6,'Руба':2862.65};
for(const name of Object.keys(expectedDeposits)){
 const stats=byFacts.get(name);assert(stats,'Missing deposit facts '+name);
 assert.equal(stats.reserves.length,0,'Undated reserve figures must not be presented as current');
 for(const e of [...Object.values(stats.history),...stats.extra])assert(e.date&&e.source?.startsWith('https://'));
 {
  if(['Речицкое','Осташковичское'].includes(name)){
   for(const r of stats.output)assert.equal(r.measure.ru,'Добыча углеводородов','Combined totals cannot be described as oil-only');
  }
  assert.equal(stats.output.length,5);
  assert.equal(stats.output.find(r=>r.asOf==='2025').value,latest[name]);
  for(const r of stats.output)assert(r.scope==='field'&&r.asOf&&r.value>0&&r.unit.en&&r.measure.en&&r.source.includes('object_view_production'));
 }
}
const rech=byFacts.get('Речицкое').history,petr=byFacts.get('Петриковское').history;
assert.equal(rech.discovered.date,'1964-08-20');
assert.equal(rech.trial.date,'1965-05-01');
assert.equal(rech.industrial.date,'1967');
assert.equal(petr.trial.date,'2019-11');
assert.equal(petr.industrial.date,'2021-08-27');
for(const file of ['belarus-grade9-names.js','belarus-layers.js','belarus-grade9-areas.js'])
 vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),tectCtx,{filename:file});
const byNames=tectCtx.window.GLOBE_GRADE9_NAMES,byAreas=tectCtx.window.GLOBE_GRADE9_AREAS,byLayers=tectCtx.window.GLOBE_BELARUS_LAYERS;
assert.equal(byNames.catalogue.length,18);
for(const [name,lat,lon,t,,url] of byNames.catalogue){
 const row=rows9.find(r=>r.startsWith(name+'|'))?.split('|');
 assert(row&&+row[1]===lat&&+row[2]===lon&&row[3]===t&&url.startsWith('https://'),name+' must have a sourced location');
 assert(byLayers.group({rawType:t}),'Missing layer for '+name);
}
assert.equal(Object.keys(byAreas).length,4);
for(const [name,data] of Object.entries(byAreas)){
 const p=byNames.get(name);
 assert(p&&data.license==='ODbL 1.0'&&data.sourceVersion&&data.source.includes('/relation/'));
 assert(data.rings.every(r=>r.length>=3&&r.every(([y,x])=>y>51&&y<57&&x>23&&x<33)));
}
for(const [city,n] of Object.entries({'Новополоцк':94666,'Лида':102603,'Молодечно':87339,'Жодино':62983}))
 assert.equal(Number(cities.get(city,'ru').population.replace(/\D/g,'')),n);
const beltParts=Object.values(tectData.selection.belts).map(b=>b.components.length);
assert.deepEqual(beltParts.sort((a,b)=>a-b),[8,10,10]);
assert(Object.values(tectData.selection.belts).every(b=>b.components.every(x=>x.sourceType==='orogenic belt')));
assert.deepEqual([1,3,7].map(tect.indexFor),[0,1,2]);
const hole={type:'MultiPolygon',coordinates:[[[-20,-20],[20,-20],[20,20],[-20,20],[-20,-20]].map(q=>q)]};
hole.coordinates=[[hole.coordinates[0],[[-4,-4],[-4,4],[4,4],[4,-4],[-4,-4]]]];
const keptHole=tect.decode({levels:tectRaw.levels.map(l=>({...l,objects:{...l.objects,'Евразийская литосферная плита':hole}}))}).levels[0].objects['Евразийская литосферная плита'];
assert(!geo.geoContains(keptHole,[0,0])&&geo.geoContains(keptHole,[10,0]),'Interior ring hole must be kept');

const climate=window.GLOBE_CLIMATE_BELTS;
const climateGrid=climate.decode(JSON.parse(fs.readFileSync(path.join(root,'climate-belts.json'),'utf8')));
assert.equal(climateGrid.grid.length,64800,'Climate grid should cover both hemispheres');
assert.equal(new Set(climateGrid.grid).size,7,'All climate belt categories must appear');
assert.equal(climate.at(climateGrid,53.9,27.57),5,'Belarus is temperate');
assert.equal(climate.at(climateGrid,89,0),7);
assert.equal(climate.at(climateGrid,-89,0),7);
assert.equal(climate.at(climateGrid,30,-180),climate.at(climateGrid,30,180),'Climate grid must wrap at the antimeridian');
assert(Array.from({length:180},(_,j)=>89.5-j).some(lat=>climate.at(climateGrid,lat,-40)!==climate.at(climateGrid,lat,140)),
 'Climate belt boundaries must not be reduced to parallels');
assert(rows7.has('Станция «Восток»')&&rows7.has('Озеро Восток'),'Station and subglacial lake are distinct');
const g8=require('./fixtures/grade8.json'),v8=window.GLOBE_GRADE8_MAP;
const g8Rows=new Map();
for(const [label,rows] of catalog[8]){
 const group=label.split('|')[0];
 for(const row of rows.split(';')){
  const [name,lat,lon,t]=row.split('|');
  assert(!g8Rows.has(name),'Grade 8 duplicates must not exist: '+name);
  assert(lat&&lon&&Number.isFinite(+lat)&&Number.isFinite(+lon)&&Math.abs(+lat)<=90&&Math.abs(+lon)<=180,'Invalid Grade 8 coordinate: '+name);
  g8Rows.set(name,{row,group,t,lat:+lat,lon:+lon,rawType:t,rawName:name,name});
 }
}
assert.equal(g8Rows.size,166);
assert.equal(Object.keys(g8.required).length,129);
for(const row of g8.legacy)assert.equal(g8Rows.get(row.split('|')[0])?.row,row,'Legacy Grade 8 record must stay unchanged');
for(const [name,expected] of Object.entries(g8.required)){
 const actual=g8Rows.get(name);
 assert(actual&&actual.group===expected.group&&actual.t===expected.type,'Grade 8 required item missing/wrong group: '+name);
 assert(translations.type(actual.t,'en')!==actual.t);
}
const countryRows=[...g8Rows.values()].filter(o=>o.t==='Государство');
assert.deepEqual(countryRows.map(o=>o.rawName),g8.countries);
assert.equal(countryRows.length,42);
assert.deepEqual(countryRows.map(o=>o.rawName).sort((a,b)=>a.localeCompare(b,'ru')),g8.countries,'Country sort must use Russian name order');
assert(countryRows.every(o=>o.group==='Государства'&&mapFor(o)==='political'));
const {countries:g8Countries,cities:g8Cities}=window.GLOBE_GRADE8_DATA;
assert.equal(Object.keys(g8Cities).length,56);
const {economicPopulation:g8Pop,populationReference:g8PopRef}=window.GLOBE_GRADE8_DATA;
const econ8=[...g8Rows.values()].filter(o=>o.t==='Экономический центр').map(o=>o.name).sort();
assert.deepEqual(Object.keys(g8Pop).sort(),econ8,'Grade 8 population must cover only all economic centres');
assert.equal(econ8.length,16);
assert.equal(g8PopRef.year,2025);
assert.match(g8PopRef.source,/^https:\/\/population\.un\.org\/.*F21.*\.xlsx$/);
assert.equal(g8Pop['Мумбаи'],20203056);
assert.equal(g8Pop['Александрия'],7266957);
assert.equal(g8Pop['Торонто'],5494431);
assert(econ8.every(name=>Number.isSafeInteger(g8Pop[name])&&g8Pop[name]>0));

assert.equal(Object.keys(g8Countries).length,42);
const sw8=fs.readFileSync(path.resolve(root,'../sw.js'),'utf8');
for(const [name,state] of Object.entries(g8Countries)){
 assert(g8Rows.has(name)&&g8.flagCodes.includes(state.iso));
 const flag=path.resolve(root,'../assets/flags/',state.iso+'.svg');
 assert(fs.readFileSync(flag,'utf8').includes('<svg')&&sw8.includes('assets/flags/'+state.iso+'.svg'),'Required flag missing/PWA: '+name);
 const card=countries.getGrade8(name,'be');
 assert(card&&card.flagUrl.endsWith('/'+state.iso+'.svg')&&!Object.hasOwn(card,'population'),'No invented country facts: '+name);
 assert.equal(state.cities.filter(c=>g8Cities[c].kind==='capital').length,['Алжир','Нигерия'].includes(name)?0:1);
 assert(state.cities.every(c=>g8Cities[c].country===name&&g8Rows.has(c)));
}
for(const [name,city] of Object.entries(g8Cities)){
 const o=g8Rows.get(name);
 assert(o&&(city.kind==='capital'?o.t==='Столица':o.t==='Экономический центр'));
 assert(g8Countries[city.country].cities.includes(name)&&mapFor(o)==='political');
}
for(const [city,state] of [['Буэнос-Айрес','Аргентина'],['Сантьяго','Чили'],['Богота','Колумбия'],['Лима','Перу']])
 assert.equal(g8Cities[city].country,state);
assert.equal(v8.links(countries.getGrade8('Индия','en'),[...g8Rows.values()],'en')[0].name,'New Delhi');
assert(v8.groupFilter(g8Rows.get('Хамерсли'),'resource')&&mapFor(g8Rows.get('Хамерсли'))==='physical');
assert(v8.groupFilter(g8Rows.get('Казань'),'industry')&&mapFor(g8Rows.get('Казань'))==='political');
assert.equal(g8Rows.get(v8.railway).t,'Железнодорожная магистраль');
const lines8=JSON.parse(fs.readFileSync(path.join(root,'transsib-route.json'),'utf8'));
assert(lines8.length===1&&lines8[0].length>=1800,'Real Trans-Siberian track must not be a point');
const rail8=lines8[0];
assert(rail8.every(([lon,lat])=>lon>=30&&lon<=140&&lat>=42&&lat<=62));
assert(Math.abs(rail8[0][0]-37.65679)<.01&&Math.abs(rail8.at(-1)[0]-131.88171)<.01,'Route must run from Moscow to Vladivostok');
const railGoal=v8.camera(rail8.filter((_,i)=>i%20===0).map(([lon,lat])=>({lon,lat})),390,420,{lon:0,lat:0,zoom:3});
assert(railGoal.zoom>0&&railGoal.zoom<=3&&Number.isFinite(railGoal.lon));
assert(sw8.includes('globus/transsib-route.ODbL.md')&&sw8.includes('globus/transsib-route.json'));
assert.equal(mapFor({rawName:'Гималаи',rawType:'Горная система'}),'physical');
for(const type of ['Горный массив','Хребет','Желоб','Котловина','Вулканический пояс','Течение','Артезианский бассейн','Ледник','Болото','Вулкан, вершина'])
 assert.equal(mapFor({rawName:'test',rawType:type}),'physical','New grade 6 type must be shown on physical globe: '+type);
assert.equal(mapFor({rawName:'Европа',rawType:'Часть света'}),'physical');
assert.equal(mapFor({rawName:'Минск',rawType:'Столица'}),'political');
assert.equal(mapFor({rawName:'Босваш (Приатлантический)',rawType:'Мегалополис · США'}),'political');
const boundData=JSON.parse(fs.readFileSync(path.join(root,'belarus-oblasts.json'),'utf8'));
assert.equal(oblasts.setData(boundData),7,'Six oblasts and Minsk city must be in bundled geometry');
assert.equal(oblasts.legend('ru').length,0,'Oblast key is empty before selection');
assert.equal(oblasts.legend('ru','minsk-city').length,1,'Only the selected city region belongs to the key');
for(const region of boundData.regions)assert(region.rings.every(r=>r.length>=4),'Invalid boundary shape '+region.name);
assert.equal(oblasts.countryLabels.length,5,'Belarus must have five neighbors');
assert(html.includes('loadBelarusOblasts()'),'Administrative shapes loader must be called');
assert(!html.includes('BELARUS_REGIONS.drawNeighbors'),'Neighbor country names must remain hidden');
const fitDesktop=view.fit(960,800,boundData,.75),fitPhone=view.fit(370,410,boundData,.75);
for(const [name,fit] of [['desktop',fitDesktop],['phone',fitPhone]]){
 const max=Math.max(fit.coverageX,fit.coverageY);
 assert(max>.70&&max<.77,'Belarus should fill ~75% of the viewing window on '+name+': '+max);
 assert(fit.zoom>9&&fit.zoom<45,'Belarus full country view should not be a continental or street zoom');
}
// Desktop regression: filling 75% of the FIRST dimension was too small
// vertically when the globe pane is tall. Fit actual projected country
// outlines to 75% of the stage height while retaining the full border.
for(const [width,height] of [[1050,800],[850,800],[760,800],[660,800]]){
 const fitted=view.fit(width,height,boundData,.75,true);
 const horizontal=fitted.coverageX,vertical=fitted.coverageY;
 assert(horizontal<=.931&&vertical<=.751,'Desktop Belarus must not be cropped: '+JSON.stringify({width,height,fitted}));
 assert(Math.max(horizontal,vertical)>.68,'Desktop Belarus must be visually large: '+JSON.stringify({width,height,fitted}));
 if(width>=850)assert(Math.abs(vertical-.75)<.012,'Landscape desktop stage must fill 75% HEIGHT: '+JSON.stringify({width,height,fitted}));
}
assert.equal(view.fit(800,700,boundData,.75,true).mode,'desktop');
assert.equal(view.fit(380,500,boundData,.75,false).mode,'mobile');
const cityRows=catalog[9]
 .filter(([heading])=>/^(Областные центры|Другие города) Беларуси\|/.test(heading))
 .flatMap(([,rows])=>rows.split(';').map(row=>row.split('|')));
assert.equal(cityRows.length,18);
assert.equal(cityRows.filter(row=>row[3]==='Областной центр').length,5);
assert.equal(cityRows.filter(row=>row[3]==='Столица').map(row=>row[0]).join(';'),'Минск');
for(const [name,lat,lon] of cityRows)for(const fitted of [view.fit(960,800,boundData,.75,true),fitPhone,view.fit(390,450,null)]){
 const goal=view.cityTarget({lat:+lat,lon:+lon},fitted);
 assert.equal(goal.zoom,fitted.zoom*3,'City selection must reach 3× its initial atlas view: '+name);
 for(const [axis,deg] of [['lat',lat],['lon',lon]]){
  const coordinate=(+deg)*Math.PI/180;
  const old=coordinate-(fitted[axis]+(coordinate-fitted[axis])*.16);
  assert(Math.abs((3/1.08)*(coordinate-goal[axis])-old)<1e-10,'City marker must retain its framing: '+name);
 }
}
assert(html.includes('const city9=grade===9&&Boolean(BELARUS_CITIES.get?.(o.rawName,lang));'),
 'Only recognised Belarusian cities may use the city zoom');
assert(view.fit(960,800,null,.75).zoom>9,'Fallback Belarus view must work offline');
const allUrban=new Set();
for(const [heading,entries] of catalog[11])if(/агломераци|мегалополис|Москва/i.test(heading)){
 for(const row of entries.split(';'))allUrban.add(row.split('|')[0]);
}
// Grade 10 adds Jakarta as the current UN WUP 2025 largest agglomeration.
allUrban.add('Джакарта');
allUrban.add('Токио');
assert.equal(allUrban.size,27,'Grade 11 shortlist plus Grade 10 Jakarta and Tokyo must have 27 urban profiles');
assert.deepEqual(Array.from(urban.names()).sort(),Array.from(allUrban).sort(),'Urban profiles must cover ALL agglomerations and megalopolises');
for(const name of allUrban)for(const lang of ['ru','be','en']){
 const info=urban.get(name,lang);
 assert(info&&info.population&&info.centers&&info.note,'Urban fact missing for '+name+' '+lang);
 if(info.kind==='metro'&&info.source==='Educational grade 11 catalogue')
  assert(info.centers.split(',').length>=3,'Main constituent urban centres missing: '+name);
 if(info.kind==='metro'&&info.source!=='Educational grade 11 catalogue')
  assert.match(info.note,/World Urbanization Prospects 2025/,'UN urban area needs its method/source note: '+name);
 if(info.kind==='mega')assert(info.source.startsWith('https://')&&info.year,'Megalopolis needs dated population source: '+name);
}
assert(urban.get('Токио','ru')?.centers.includes('Токио'),'Grade 10 Tokyo short name must resolve');
assert.match(urban.get('Босваш (Приатлантический)','ru').population,/51,8/);
assert(urban.get('Дельта Жемчужной реки (Гуандун)','en').population.startsWith('over 88'));
console.log('Belarus responsive geographic 75% fit and all urban profiles validated');
console.log('Map partition validated:',physicalCount,'physical and',politicalCount,'political instances');
console.log('Globe tests passed:',count,'objects,',names.size,'unique names,',groups,'groups; RU/BE/EN coverage complete');