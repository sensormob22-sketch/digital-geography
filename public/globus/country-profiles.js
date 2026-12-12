/* Country facts used by all school grades. Data dates and coverage stay attached. */
(function(){
'use strict';
const data=window.GLOBE_COUNTRY_PROFILE_DATA||{};
const fallbackPopulation='https://data.worldbank.org/indicator/SP.POP.TOTL';
const fallbackArea='https://data.worldbank.org/indicator/AG.SRF.TOTL.K2';
const currencySource='https://www.six-group.com/en/products-services/financial-information/data-standards.html';
const labels={
 ru:['Столица','Общая площадь','Население','Форма правления','Административно-территориальное устройство','Валюта','Источники','Источники: площадь, население, столица, устройство и валюта. Население — оценка за указанный год.','км²','Территория','Население','Столица','Государственное устройство','Валюта'],
 be:['Сталіца','Агульная плошча','Насельніцтва','Форма кіравання','Адміністрацыйна-тэрытарыяльны лад','Валюта','Крыніцы','Крыніцы: плошча, насельніцтва, сталіца, лад і валюта. Насельніцтва — ацэнка за пазначаны год.','км²','Тэрыторыя','Насельніцтва','Сталіца','Дзяржаўны лад','Валюта'],
 en:['Capital','Total area','Population','Form of government','Administrative-territorial organization','Currency','Sources','Sources cover area, population, the capital, government, and currency. Population is an estimate for the stated year.','km²','Area','Population','Capital','Government','Currency']
};
const forms={
 presidential:['Президентская республика','Прэзідэнцкая рэспубліка','Presidential republic'],
 parliamentary:['Парламентская республика','Парламенцкая рэспубліка','Parliamentary republic'],
 semipresidential:['Смешанная (полупрезидентская) республика','Змешаная (паўпрэзідэнцкая) рэспубліка','Semi-presidential republic'],
 constitution:['Конституционная монархия','Канстытуцыйная манархія','Constitutional monarchy'],
 parliamentMonarchy:['Парламентская монархия','Парламенцкая манархія','Parliamentary monarchy'],
 absoluteMonarchy:['Абсолютная монархия','Абсалютная манархія','Absolute monarchy'],
 socialist:['Социалистическая республика с руководящей ролью одной партии','Сацыялістычная рэспубліка з кіруючай роляй адной партыі','Socialist republic led by one party'],
 transition:['Переходное управление','Пераходнае кіраванне','Transitional government'],
 militaryTransition:['Военное переходное управление','Ваеннае пераходнае кіраванне','Military-led transitional government'],
 caretaker:['Переходное правительство','Пераходны ўрад','Transitional caretaker government'],
 islamicRepublic:['Исламская республика','Ісламская рэспубліка','Islamic republic'],
 electiveMonarchy:['Выборная монархия','Выбарная манархія','Elective monarchy'],
 directorial:['Директорская республика','Дырэктарская рэспубліка','Directorial republic'],
 hereditaryEmirate:['Наследственный эмират','Спадчынны эмірат','Hereditary emirate'],
 electiveTheocraticMonarchy:['Выборная абсолютная теократическая монархия','Выбарная абсалютная тэакратычная манархія','Elective absolute theocratic monarchy'],
 federationOfMonarchies:['Федерация наследственных эмиратов','Федэрацыя спадчынных эміратаў','Federation of hereditary emirates'],
 islamicRepublicHybrid:['Исламская республика с верховным религиозным руководством','Ісламская рэспубліка з вярхоўным рэлігійным кіраўніцтвам','Islamic republic with a supreme religious leader'],
 transitionalPresidential:['Переходное президентское управление','Пераходнае прэзідэнцкае кіраванне','Transitional presidential government'],
 deFactoEmirate:['Исламский эмират де-факто','Ісламскі эмірат дэ-факта','De facto Islamic emirate']
};
const systems={
 federal:['Федеративное государство','Федэратыўная дзяржава','Federal state'],
 unitary:['Унитарное государство','Унітарная дзяржава','Unitary state'],
 decentralized:['Децентрализованное государство','Дэцэнтралізаваная дзяржава','Decentralized state'],
 devolved:['Унитарное государство с территориальной автономией','Унітарная дзяржава з тэрытарыяльнай аўтаноміяй','Unitary state with territorial autonomy'],
 special:['Унитарный город-государство','Унітарны горад-дзяржава','Unitary city-state'],
 centralizedDeFacto:['Централизованное устройство де-факто','Цэнтралізаваны лад дэ-факта','Centralized administration in practice']
};
const locales={ru:0,be:1,en:2};
const capitalRoles={
 'seat-of-government':['место работы правительства','месца працы ўрада','seat of government'],
 'administrative-capital':['административная','адміністрацыйная','administrative'],
 'legislative-capital':['законодательная','заканадаўчая','legislative'],
 'judicial-capital':['судебная','судовая','judicial']
};
const lookup=(record,lang,index)=>typeof record==='string'?record:Array.isArray(record)?record[index]||record[0]:record?.[lang]||record?.ru;
function get(iso,language){
 if(!Object.hasOwn(data.profiles||{},iso))return null;
 const lang=Object.hasOwn(locales,language)?language:'ru',i=locales[lang],d=labels[lang],p=data.profiles[iso];
 const locale=Intl.NumberFormat.supportedLocalesOf(lang).length?lang:(lang==='be'?'ru':lang);
 const number=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const role0=capitalRoles[p.capitalType];
 const capital=[lookup(p.capital,lang,i)+(role0?' ('+role0[i]+')':'')];
 for(const item of p.relatedCapitals||[]){
  const role=capitalRoles[item.type];if(role)capital.push(lookup(item.name,lang,i)+' ('+role[i]+')');
 }
 const popDate=p.populationDate?new Intl.DateTimeFormat(locale,{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'UTC'}).format(new Date(p.populationDate)):String(p.populationYear);
 const metrics=[
  [d[0],capital.join('; ')],
  [d[1],number.format(p.area)+' '+d[8]],
  [d[2],number.format(p.population)+' ('+popDate+')'],
  [d[3],lookup(forms[p.government]||p.government,lang,i)],
  [d[4],lookup(systems[p.structure]||p.structure,lang,i)],
  [d[5],p.currencies.map(c=>lookup(data.currencyNames[c],lang,i)+' ('+c+')').join(', ')]
 ];
 const sourceURLs=[p.areaSource||fallbackArea,p.populationSource||fallbackPopulation,p.capitalSource,p.governmentSource,p.currencySource||currencySource];
  const sources=[...new Map([...sourceURLs.map((url,k)=>[url,{url,label:d[9+k]}]),...(p.relatedCapitals||[]).filter(item=>capitalRoles[item.type]).map(({source:url,type})=>[url,{url,label:capitalRoles[type][i]}])].filter(([url])=>url)).values()];
 const note=lookup(p.note,lang,i);
 return {metrics,sources,sourceTitle:d[6],note:d[7]+(note?' '+note:'')};
}
window.GLOBE_COUNTRY_PROFILES={get};
})();
