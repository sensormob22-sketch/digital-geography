/* Presentation-only regional hierarchy for Grade 8's All locations list.
   Never change a catalogue occurrence's id, group or thematic metric code. */
(function(){
'use strict';
const regions=[
 ['Африка','Афрыка','Africa'],
 ['Австралия и Океания','Аўстралія і Акіянія','Australia and Oceania'],
 ['Антарктида','Антарктыда','Antarctica'],
 ['Южная Америка','Паўднёвая Амерыка','South America'],
 ['Северная Америка','Паўночная Амерыка','North America'],
 ['Евразия','Еўразія','Eurasia']
];
const names=[
 ['Географическое положение','Геаграфічнае становішча','Geographical position'],
 ['Тектоническое строение и рельеф','Тэктанічная будова і рэльеф','Tectonic structure and relief'],
 ['Внутренние воды','Унутраныя воды','Inland waters'],
 ['Научные станции','Навуковыя станцыі','Research stations'],
 ['Столицы и экономические центры','Сталіцы і эканамічныя цэнтры','Capitals and economic centres']
];
const langIndex=lang=>({ru:0,be:1,en:2})[lang]??0;
const cityGroup='Африка, Австралия и Океания — столицы и экономические центры';
const oceaniaCities=new Set(['Канберра','Сидней','Мельбурн','Веллингтон']);
const africanCities=new Set(['Каир','Александрия','Претория','Кейптаун','Йоханнесбург']);
function regionIndex(o){
 const g=o.rawGroup||'';
 if(g===cityGroup)return oceaniaCities.has(o.rawName)?1:africanCities.has(o.rawName)?0:-1;
 if(g==='Австралия'||g.startsWith('Австралия —'))return 1;
 if(g==='Европа — столицы и экономические центры'||g==='Азия — столицы и экономические центры')return 5;
 return regions.findIndex(([ru],i)=>i!==1&&(g===ru||g.startsWith(ru+' —')));
}
function section(o){
 const t=o.rawType||'';
 if(/станция/i.test(t))return 3;
 if(/^(?:Столица|Экономический центр)$/.test(t))return 4;
 if(/^(Река|Озеро|Группа озёр|Подлёдное озеро|Море-озеро|Водопад|Канал|Ледник|Шельфовый ледник)$/.test(t)||/^Приток/.test(t))return 2;
 if(/^(Материк|Остров|Полуостров|Архипелаг|Мыс|Море|Пролив|Залив|Течение|Риф)$/.test(t))return 0;
 return 1;
}
const BASE=1000;
function target(o){const i=regionIndex(o);return i<0?null:{id:BASE+i,index:section(o)};}
function display(groups,lang){
 const l=langIndex(lang);
 const containers=regions.map((r,i)=>({id:BASE+i,name:r[l],rawGroup:r[0],grade8Regional:true,regionalSections:names.map(n=>n[l]),objects:[]}));
 // Preserve the original order of the non-regional thematic and country lists.
 const remaining=[];
 for(const g of groups){
  const rest=[];
  for(const o of g.objects){const t=target(o);if(t)containers[t.id-BASE].objects.push(o);else rest.push(o);}
  if(rest.length)remaining.push({...g,objects:rest});
 }
 return [...containers.filter(g=>g.objects.length),...remaining];
}
window.GLOBE_GRADE8_REGIONS={display,target,section};
})();
