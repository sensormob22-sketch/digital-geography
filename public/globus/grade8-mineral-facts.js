/* Grade 8: geographical scope and explicitly scoped mineral reserves.
   The catalogue's markers illustrate locations; the coverage comes from cited sources. */
(function(){
'use strict';
const terms={
 ru:{countries:'Страны в пределах района',confirmed:'Страны в изученных частях района',extent:'Охват справки',source:'Источник по району',reserveSource:'Источник оценки запасов',
  coal:'Запасы угля',ore:'Запасы железной руды',oil:'Запасы нефти',gas:'Запасы природного газа'},
 be:{countries:'Краіны ў межах раёна',confirmed:'Краіны ў вывучаных частках раёна',extent:'Ахоп даведкі',source:'Крыніца звестак пра раён',reserveSource:'Крыніца ацэнкі запасаў',
  coal:'Запасы вугалю',ore:'Запасы жалезнай руды',oil:'Запасы нафты',gas:'Запасы прыроднага газу'},
 en:{countries:'Countries within the region',confirmed:'Countries in assessed parts of the region',extent:'Coverage of this note',source:'Region source',reserveSource:'Reserve estimate source',
  coal:'Coal reserves',ore:'Iron ore reserves',oil:'Oil reserves',gas:'Natural gas reserves'}
};
const countryLabels={
 CI:['Кот-д’Ивуар','Кот-д’Івуар','Côte d’Ivoire'],
 GH:['Гана','Гана','Ghana'],TG:['Того','Тога','Togo'],BJ:['Бенин','Бенін','Benin'],
 NG:['Нигерия','Нігерыя','Nigeria'],CM:['Камерун','Камерун','Cameroon'],
 AU:['Австралия','Аўстралія','Australia'],BR:['Бразилия','Бразілія','Brazil'],
 MX:['Мексика','Мексіка','Mexico'],US:['США','ЗША','United States'],
 RU:['Россия','Расія','Russia'],KZ:['Казахстан','Казахстан','Kazakhstan'],
 BH:['Бахрейн','Бахрэйн','Bahrain'],IR:['Иран','Іран','Iran'],IQ:['Ирак','Ірак','Iraq'],
 KW:['Кувейт','Кувейт','Kuwait'],QA:['Катар','Катар','Qatar'],
 SA:['Саудовская Аравия','Саудаўская Аравія','Saudi Arabia'],
 AE:['Объединённые Арабские Эмираты','Аб’яднаныя Арабскія Эміраты','United Arab Emirates'],
 OM:['Оман','Аман','Oman'],
 GB:['Великобритания','Вялікабрытанія','United Kingdom'],DK:['Дания','Данія','Denmark'],
 DE:['Германия','Германія','Germany'],NL:['Нидерланды','Нідэрланды','Netherlands'],NO:['Норвегия','Нарвегія','Norway']
};
const localeIndex={ru:0,be:1,en:2};
const units={
 mt:{ru:'млн т',be:'млн т',en:'Mt'},
 mst:{ru:'млн коротких т',be:'млн кароткіх т',en:'million short tons'},
 bt:{ru:'млрд т',be:'млрд т',en:'Gt'},
 bbbl:{ru:'млрд баррелей',be:'млрд барэляў',en:'billion barrels'},
 bcm:{ru:'млрд м³',be:'млрд м³',en:'billion m³'},
 mscm:{ru:'млн ст. м³',be:'млн ст. м³',en:'million Sm³'},
 bscm:{ru:'млрд ст. м³',be:'млрд ст. м³',en:'billion Sm³'}
};
const russianCoalReport='https://rosnedra.gov.ru/upload/iblock/f31/6ov1gjk724zsjqjhxa4xurqcek8ho8zv.pdf#page=130';
const tunguskaReport=russianCoalReport.replace('#page=130','#page=129');
const russianCoalScope={ru:'госбаланс: А+В+С₁+С₂',
 be:'дзяржаўны баланс: А+В+С₁+С₂',
 en:'state balance: A+B+C₁+C₂'};
const russianFields=(commodity,amount,page,ru,be,en)=>({
 commodity,amount,date:'01.01.2025',unit:commodity==='oil'?'mt':'bcm',name:'Rosnedra · State report',
 url:russianCoalReport.replace('#page=130','#page='+page),
 scope:{ru:ru+'; А+В₁+С₁+В₂+С₂',be:be+'; А+В₁+С₁+В₂+С₂',
  en:en+'; A+B₁+C₁+B₂+C₂'}
});
const northSeaPartial={ru:'только норвежская часть Северного моря',
 be:'толькі нарвежская частка Паўночнага мора',en:'Norwegian sector of the North Sea only'};
const northSeaReserves='https://www.sodir.no/492395/globalassets/1-sodir/publikasjoner/rapporter/ressursregnskap/2025/publiserte-tabeller-ressursregnskap-2025.xlsx';
const regions={
 'Западно-Африканская нефтегазоносная провинция':{
  countries:['CI','GH','TG','BJ','NG','CM'],partial:true,
  sources:[
   {name:'USGS · Gulf of Guinea Province',url:'https://pubs.usgs.gov/dds/dds-069/dds-069-gg/REPORTS/69_GG_CH_4.pdf#page=5'},
   {name:'USGS · Niger Delta Province',url:'https://pubs.usgs.gov/publication/fs20263028/full'}]},
 'Хамерсли':{
  countries:['AU'],sources:[{name:'Geoscience Australia',url:'https://www.ga.gov.au/education/minerals-energy/australian-mineral-facts/iron'}],
  reserves:[{commodity:'ore',amount:1746,unit:'mt',date:'31.12.2025',name:'Rio Tinto · SEC',
   scope:{ru:'доказанные и вероятные запасы только предприятий Hamersley компании Rio Tinto',
    be:'даказаныя і верагодныя запасы толькі прадпрыемстваў Hamersley кампаніі Rio Tinto',
    en:'proven and probable reserves at Rio Tinto’s Hamersley operations only'},
   url:'https://www.sec.gov/Archives/edgar/data/887028/000162828026009531/ex_961xrtioxtrsx2025xfin.htm'}]},
 'Каражас':{
  countries:['BR'],sources:[{name:'Vale · SEC Form 20-F',url:'https://www.sec.gov/Archives/edgar/data/917851/000129281426001844/valeform20f_2025.htm'}],
  reserves:[{commodity:'ore',amount:5479.4,unit:'mt',date:'31.12.2025',name:'Vale · SEC Form 20-F',
   scope:{ru:'доказанные и вероятные запасы только Северной системы Vale (Серра-Норти, Серра-Сул и Серра-Лести)',
    be:'даказаныя і верагодныя запасы толькі Паўночнай сістэмы Vale (Сера-Норці, Сера-Сул і Сера-Лесці)',
    en:'proven and probable reserves for Vale’s Northern System only (Serra Norte, Serra Sul and Serra Leste)'},
   url:'https://www.sec.gov/Archives/edgar/data/917851/000129281426001844/valeform20f_2025.htm'}]},
 'Урукум':{
  countries:['BR'],
  sources:[{name:'LHG Mining',url:'https://lhgmining.com.br/en/operations/'}]},
 'Мексиканская нефтегазоносная провинция':{
  countries:['MX'],sources:[
   {name:'USGS · Mexican Gulf petroleum provinces',url:'https://pubs.usgs.gov/of/1997/ofr-97-470/OF97-470L/ofr97470L.pdf'}
  ]},
 'Аппалачский угольный бассейн':{
  countries:['US'],sources:[{name:'USGS · Appalachian Basin',url:'https://doi.org/10.3133/ofr20121205'}],
  reserves:[{commodity:'coal',amount:1797,unit:'mst',year:2024,name:'EIA · Annual Coal Report, table 14',
   scope:{ru:'извлекаемые запасы только на действующих шахтах и разрезах Западной Виргинии',
    be:'здабыўныя запасы толькі на дзейных шахтах і разрэзах Заходняй Вірджыніі',
    en:'recoverable reserves at producing mines in West Virginia only'},
   url:'https://www.eia.gov/coal/annual/pdf/table14.pdf#page=1'}]},
 'Волго-Уральская нефтегазоносная провинция':{
  countries:['RU'],sources:[{name:'USGS · Volga-Ural and Timan-Pechora',url:'https://pubs.usgs.gov/fs/2022/3070/fs20223070.pdf'}],
  reserves:[russianFields('oil',451.2,77,'только Ромашкинское месторождение','толькі Рамашкінскае радовішча','Romashkinskoye field only'),
   russianFields('gas',420.7,106,'только Оренбургское месторождение','толькі Арэнбургскае радовішча','Orenburg field only')]},
 'Тимано-Печорская нефтегазоносная провинция':{
  countries:['RU'],sources:[{name:'USGS · Volga-Ural and Timan-Pechora',url:'https://pubs.usgs.gov/fs/2022/3070/fs20223070.pdf'}],
  reserves:[russianFields('oil',81.1,78,'только Нижнечутинское месторождение','толькі Ніжнячуцінскае радовішча','Nizhnechutinskoye field only'),
   russianFields('gas',128.8,105,'только Лаявожское месторождение','толькі Лаявожскае радовішча','Layavozhskoye field only')]},
 'Нефтегазоносная провинция Персидского залива':{
  countries:['BH','IR','IQ','KW','QA','SA','AE'],
  sources:[
   {name:'EIA · Persian Gulf',url:'https://www.eia.gov/tools/glossary/index.php?id=Persian+Gulf'},
   {name:'USGS · Arabian-Persian Gulf core',url:'https://pubs.usgs.gov/publication/b2202H'},
   {name:'MISIS · Geological extent, Fig. 2.3.5',url:'https://misis.ru/files/33991/%D0%9E%D0%B4%D0%B8%D0%BD%D1%86%D0%BE%D0%B2%D0%B0%20%D0%90.%D0%90._%D0%94%D0%98%D0%A1%D0%A1%D0%95%D0%A0%D0%A2%D0%90%D0%A6%D0%98%D0%AF.pdf#page=62'}]},
 'Западно-Сибирская нефтегазоносная провинция':{
  countries:['RU','KZ'],
  sources:[
   {name:'USGS · West Siberian Basin',url:'https://pubs.usgs.gov/publication/b2201G'},
   {name:'USGS · Southern West Siberian Basin',url:'https://data.usgs.gov/datacatalog/data/USGS%3A62b5fb51d34e8f4977cbf05e'}],
  reserves:[russianFields('oil',810,76,'только Самотлорское месторождение','толькі Саматлорскае радовішча','Samotlor field only'),
   russianFields('gas',4055.9,106,'только Уренгойское месторождение','толькі Урэнгойскае радовішча','Urengoy field only')]},
 'Нефтегазоносная провинция Северного моря':{
  countries:['GB','DK','DE','NL','NO'],
  sources:[{name:'USGS · North Sea Graben',url:'https://pubs.usgs.gov/publication/b2204C'}],
  reserves:['oil','gas'].map((commodity,i)=>({commodity,amount:[633.92,822.04][i],unit:['mscm','bscm'][i],
   date:'31.12.2025',name:'Norwegian Offshore Directorate',scope:northSeaPartial,url:northSeaReserves}))},
 'Тунгусский угольный бассейн':{
  countries:['RU'],sources:[{name:'Rosnedra · Figure 4',url:tunguskaReport}],
  reserves:[{commodity:'coal',amount:4.5,unit:'bt',date:'01.01.2025',name:'Rosnedra · Figure 4',url:tunguskaReport,
   scope:{ru:'предварительный госбаланс',
    be:'папярэдні дзяржаўны баланс',
    en:'preliminary state balance'}}]},
 'Канско-Ачинский буроугольный бассейн':{
  countries:['RU'],sources:[{name:'Rosnedra · Table 2',url:russianCoalReport}],
  reserves:[{commodity:'coal',amount:117.7,unit:'bt',date:'01.01.2025',name:'Rosnedra · Table 2',scope:russianCoalScope,url:russianCoalReport}]},
 'Печорский угольный бассейн':{
  countries:['RU'],sources:[{name:'Rosnedra · Table 2',url:russianCoalReport}],
  reserves:[{commodity:'coal',amount:7.3,unit:'bt',date:'01.01.2025',name:'Rosnedra · Table 2',scope:russianCoalScope,url:russianCoalReport}]},
};
function get(name,lang){
 if(!Object.hasOwn(regions,name))return null;
 const l=Object.hasOwn(terms,lang)?lang:'ru',words=terms[l],record=regions[name];
 const formatter=new Intl.NumberFormat(l,{maximumFractionDigits:2});
 const countryNames=record.countries.map(code=>countryLabels[code][localeIndex[l]]).join(', ');
 const meta=[[record.partial?words.confirmed:words.countries,countryNames]];
 const stats=(record.reserves||[]).map(r=>[words[r.commodity],
  formatter.format(r.amount)+' '+units[r.unit][l]+' ('+(r.date||r.year)+')'+(r.scope?' · '+r.scope[l]:'')]);
 const links=[...(record.sources[0]?[{url:record.sources[0].url,label:record.sources[0].name}]:[]),
  ...(record.reserves||[]).map((r,stat)=>({url:r.url,label:r.name,stat}))];
 return {meta,stats,links};
}
window.GLOBE_GRADE8_MINERAL_FACTS={get};
})();
