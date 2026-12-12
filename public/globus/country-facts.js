/* Country reference data for all sovereign states in the grade 10–11 catalogue.
 * Population: World Bank indicator SP.POP.TOTL, 2025 (rounded to 0.1 million).
 * https://data.worldbank.org/indicator/SP.POP.TOTL
 * Territory: approximate total area in km²; conventional reference figures,
 * not derived from the map's schematic outlines or selected anchor.
 * Government classifications: educational summaries, reviewed October 2026.
 * Niger is described by its current transitional rule, not as an elected republic.
 */
(function(){
'use strict';
const governments={
 presidential:['Президентская республика','Прэзідэнцкая рэспубліка','Presidential republic'],
 parliamentary:['Парламентская республика','Парламенцкая рэспубліка','Parliamentary republic'],
 semipresidential:['Президентско-парламентская республика','Прэзідэнцка-парламенцкая рэспубліка','Semi-presidential republic'],
 constitution:['Конституционная монархия','Канстытуцыйная манархія','Constitutional monarchy'],
 parliamentMonarchy:['Парламентская конституционная монархия','Парламенцкая канстытуцыйная манархія','Parliamentary constitutional monarchy'],
 absoluteMonarchy:['Абсолютная монархия','Абсалютная манархія','Absolute monarchy'],
 socialist:['Социалистическая республика (однопартийная система)','Сацыялістычная рэспубліка (аднапартыйная сістэма)','One-party socialist republic'],
 transition:['Переходное военное правление','Пераходнае ваеннае кіраванне','Military-led transitional government']
};
const structures={
 federal:['Федерация','Федэрацыя','Federation'],
 unitary:['Унитарное государство','Унітарная дзяржава','Unitary state']
};
/* RU catalogue name; area km²; WB 2025 population millions;
   capital RU, BE, EN; government key; administrative structure key. */
const rows=[
 ['Россия',17098246,143.5,'Москва','Масква','Moscow','semipresidential','federal'],
 ['Канада',9984670,41.7,'Оттава','Атава','Ottawa','parliamentMonarchy','federal'],
 ['Китай',9596961,1406.6,'Пекин','Пекін','Beijing','socialist','unitary'],
 ['США',9833517,341.8,'Вашингтон','Вашынгтон','Washington, D.C.','presidential','federal'],
 ['Бразилия',8515767,212.8,'Бразилиа','Бразіліа','Brasília','presidential','federal'],
 ['Индия',3287263,1463.9,'Нью-Дели','Нью-Дэлі','New Delhi','parliamentary','federal'],
 ['Индонезия',1904569,285.7,'Джакарта','Джакарта','Jakarta','presidential','unitary'],
 ['Пакистан',881913,255.2,'Исламабад','Ісламабад','Islamabad','parliamentary','federal'],
 ['Бахрейн',790,1.6,'Манама','Манама','Manama','constitution','unitary'],
 ['Монголия',1564116,3.6,'Улан-Батор','Улан-Батар','Ulaanbaatar','parliamentary','unitary'],
 ['Катар',11586,3.0,'Доха','Доха','Doha','absoluteMonarchy','unitary'],
 ['Папуа — Новая Гвинея',462840,10.8,'Порт-Морсби','Порт-Морсбі','Port Moresby','parliamentMonarchy','unitary'],
 ['Саудовская Аравия',2149690,37.0,'Эр-Рияд','Эр-Рыяд','Riyadh','absoluteMonarchy','unitary'],
 ['Германия',357588,83.5,'Берлин','Берлін','Berlin','parliamentary','federal'],
 ['Япония',377975,123.4,'Токио','Токіа','Tokyo','parliamentMonarchy','unitary'],
 ['Сингапур',744,6.1,'Сингапур','Сінгапур','Singapore','parliamentary','unitary'],
 ['Сомали',637657,19.7,'Могадишо','Магадыша','Mogadishu','parliamentary','federal'],
 ['Нигер',1267000,27.9,'Ниамей','Ніямей','Niamey','transition','unitary'],
 ['Бангладеш',148460,175.7,'Дакка','Дака','Dhaka','parliamentary','unitary'],
 ['Нигерия',923768,237.5,'Абуджа','Абуджа','Abuja','presidential','federal'],
 ['Норвегия',385207,5.6,'Осло','Осла','Oslo','parliamentMonarchy','unitary']
];
const flagCodes={"Россия":"ru","Канада":"ca","Китай":"cn","США":"us","Бразилия":"br","Индия":"in","Индонезия":"id","Пакистан":"pk","Бахрейн":"bh","Монголия":"mn","Катар":"qa","Папуа — Новая Гвинея":"pg","Саудовская Аравия":"sa","Германия":"de","Япония":"jp","Сингапур":"sg","Сомали":"so","Нигер":"ne","Бангладеш":"bd","Нигерия":"ng","Норвегия":"no","Центральноафриканская Республика":"cf","Сан-Марино":"sm","Южная Корея":"kr","Украина":"ua","Монако":"mc","ОАЭ":"ae","Болгария":"bg","Сербия":"rs","Молдова":"md","Маршалловы Острова":"mh","Албания":"al","Венесуэла":"ve","Сирия":"sy","Афганистан":"af","Судан":"sd","Южный Судан":"ss","Бурунди":"bi","Австралия":"au","Филиппины":"ph","Марокко":"ma","Вьетнам":"vn","Великобритания":"gb","Ирландия":"ie","Франция":"fr","Испания":"es","Италия":"it","Чили":"cl","Греция":"gr","Эстония":"ee","Мексика":"mx","Гаити":"ht","Мадагаскар":"mg","Замбия":"zm","Нидерланды":"nl","Турция":"tr","Швеция":"se","Дания":"dk","Финляндия":"fi","Австрия":"at","Бельгия":"be","Хорватия":"hr","Кипр":"cy","Чехия":"cz","Венгрия":"hu","Латвия":"lv","Литва":"lt","Люксембург":"lu","Мальта":"mt","Польша":"pl","Португалия":"pt","Румыния":"ro","Словакия":"sk","Словения":"si","Беларусь":"by","Боливия":"bo","Парагвай":"py","Уругвай":"uy","Ватикан":"va","Чад":"td","Иран":"ir","Демократическая Республика Конго":"cd","Тимор-Лешти":"tl","Черногория":"me","Лесото":"ls"};
const languages={ru:0,be:1,en:2},lookup=Object.create(null);
for(const r of rows)lookup[r[0]]=r;
const populationUnits={ru:'млн чел. (2025)',be:'млн чал. (2025)',en:'million (2025)'};
const areaUnits={ru:'км²',be:'км²',en:'km²'};
const note={
 ru:'Площадь — справочная (округлённая для небольших стран); население — оценка за 2025 г., Всемирный банк / ООН. Государственный строй — учебное обобщение на октябрь 2026 г.',
 be:'Плошча — даведачная (акругленая для невялікіх краін); насельніцтва — ацэнка за 2025 г., Сусветны банк / ААН. Дзяржаўны лад — вучэбнае абагульненне на кастрычнік 2026 г.',
 en:'Area is approximate (rounded for small states); population is a 2025 World Bank / UN estimate. Political system is a teaching summary as of October 2026.'
};
const nation={ru:'Государство',be:'Дзяржава',en:'Country'};
const isoFor=name=>Object.hasOwn(flagCodes,name)?flagCodes[name]:window.GLOBE_GRADE8_DATA?.countries?.[name]?.iso||null;
const flagURL=code=>'../assets/flags/'+code+'.svg';
function get(name,language){
 const r=lookup[name];
 if(!r){
  const code=isoFor(name);if(!code)return null;
  const flagOnlyNote={
   ru:'Для этой страны в номенклатуре показан реальный флаг. Площадь, население и государственно-правовые характеристики в этой карточке не приводятся.',
   be:'Для гэтай краіны ў наменклатуры паказаны сапраўдны сцяг. Плошча, насельніцтва і дзяржаўна-прававыя характарыстыкі ў гэтай картцы не прыводзяцца.',
   en:'The real national flag is shown for this country. Area, population and government details are not provided in this card.'
  };
  return {iso:code,flagUrl:flagURL(code),kind:nation[language]||nation.ru,note:flagOnlyNote[language]||flagOnlyNote.ru,complete:false};
 }
 const i=languages[language]??0,loc=language==='en'?'en-US':language==='be'?'be-BY':'ru-RU';
 const fArea=new Intl.NumberFormat(loc,{maximumFractionDigits:0}).format(r[1]);
 const fPop=new Intl.NumberFormat(loc,{minimumFractionDigits:1,maximumFractionDigits:1}).format(r[2]);
 return {area:fArea+' '+areaUnits[language]||'',capital:r[3+i],
  iso:isoFor(r[0]),flagUrl:flagURL(isoFor(r[0])),
  population:'≈ '+fPop+' '+populationUnits[language],
  government:governments[r[6]][i],structure:structures[r[7]][i],
  kind:nation[language]||nation.ru,note:note[language]||note.ru};
}
// Grade 8 needs a data-light academic profile for every listed state.
 // Do not fill omitted areas, population or government with estimates.
function getGrade8(name,language){
 const catalog=window.GLOBE_GRADE8_DATA,record=catalog?.countries?.[name];
 if(!record)return null;
 return {name,iso:record.iso,flagUrl:flagURL(record.iso),kind:nation[language]||nation.ru,
  cities:record.cities.map(city=>({name:city,role:catalog.cities[city].kind}))};
}
window.GLOBE_COUNTRIES={get,getGrade8,has:name=>Boolean(isoFor(name)),isoFor,names:()=>Object.keys(lookup),source:'https://data.worldbank.org/indicator/SP.POP.TOTL'};
})();