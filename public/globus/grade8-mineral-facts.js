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
 bt:{ru:'млрд т',be:'млрд т',en:'Gt'},
 bbbl:{ru:'млрд баррелей',be:'млрд барэляў',en:'billion barrels'},
 bcm:{ru:'млрд м³',be:'млрд м³',en:'billion m³'},
 mscm:{ru:'млн ст. м³',be:'млн ст. м³',en:'million Sm³'},
 bscm:{ru:'млрд ст. м³',be:'млрд ст. м³',en:'billion Sm³'}
};
const russianCoalReport='https://rosnedra.gov.ru/upload/iblock/f31/6ov1gjk724zsjqjhxa4xurqcek8ho8zv.pdf#page=130';
const tunguskaReport=russianCoalReport.replace('#page=130','#page=129');
const russianCoalScope={ru:'госбаланс на 1 января, категории А+В+С₁+С₂',
 be:'дзяржаўны баланс на 1 студзеня, катэгорыі А+В+С₁+С₂',
 en:'state balance at 1 January, categories A+B+C₁+C₂'};
const russianFields=(commodity,amount,page,ru,be,en)=>({
 commodity,amount,year:2025,unit:commodity==='oil'?'mt':'bcm',name:'Rosnedra · State report',
 url:russianCoalReport.replace('#page=130','#page='+page),
 scope:{ru:ru+'; на 1 января, А+В₁+С₁+В₂+С₂',be:be+'; на 1 студзеня, А+В₁+С₁+В₂+С₂',
  en:en+'; at 1 January, A+B₁+C₁+B₂+C₂'}
});
const northSeaPartial={ru:'только норвежская часть Северного моря',
 be:'толькі нарвежская частка Паўночнага мора',en:'Norwegian sector of the North Sea only'};
const northSeaReserves='https://www.sodir.no/en/whats-new/publications/reports/resource-accounts/resource-accounts-2025/resource-accounts/';
const regions={
 'Западно-Африканская нефтегазоносная провинция':{
  countries:['CI','GH','TG','BJ','NG','CM'],partial:true,
  scope:{ru:'Два изученных участка побережья Гвинейского залива; перечень не задаёт границы всей школьной провинции.',
   be:'Два вывучаныя ўчасткі ўзбярэжжа Гвінейскага заліва; пералік не вызначае межаў усёй вучэбнай правінцыі.',
   en:'Two assessed Gulf of Guinea coastal sectors, not a boundary or exhaustive list for the textbook region.'},
  sources:[
   {name:'USGS · Gulf of Guinea Province',url:'https://pubs.usgs.gov/dds/dds-069/dds-069-gg/REPORTS/69_GG_CH_4.pdf#page=5'},
   {name:'USGS · Niger Delta Province',url:'https://pubs.usgs.gov/publication/fs20263028/full'}]},
 'Хамерсли':{
  countries:['AU'],sources:[{name:'Geoscience Australia',url:'https://www.ga.gov.au/education/minerals-energy/australian-mineral-facts/iron'}],
  reserves:[{commodity:'ore',amount:1746,unit:'mt',year:2025,name:'Rio Tinto · SEC',
   scope:{ru:'доказанные и вероятные запасы только предприятий Hamersley компании Rio Tinto',
    be:'даказаныя і верагодныя запасы толькі прадпрыемстваў Hamersley кампаніі Rio Tinto',
    en:'proven and probable reserves at Rio Tinto’s Hamersley operations only'},
   url:'https://www.sec.gov/Archives/edgar/data/887028/000162828026009531/ex_961xrtioxtrsx2025xfin.htm'}]},
 'Каражас':{
  countries:['BR'],sources:[{name:'Vale · SEC Form 20-F',url:'https://www.sec.gov/Archives/edgar/data/917851/000129281426001844/valeform20f_2025.htm'}],
  reserves:[{commodity:'ore',amount:5.48,unit:'bt',year:2025,name:'Vale · SEC Form 20-F',
   scope:{ru:'доказанные и вероятные запасы только Северной системы Vale (Серра-Норти, Серра-Сул и Серра-Лести)',
    be:'даказаныя і верагодныя запасы толькі Паўночнай сістэмы Vale (Сера-Норці, Сера-Сул і Сера-Лесці)',
    en:'proven and probable reserves for Vale’s Northern System only (Serra Norte, Serra Sul and Serra Leste)'},
   url:'https://www.sec.gov/Archives/edgar/data/917851/000129281426001844/valeform20f_2025.htm'}]},
 'Урукум':{
  countries:['BR'],scope:{ru:'Месторождение в штате Мату-Гросу-ду-Сул: железная и марганцевая руда.',
   be:'Радовішча ў штаце Мату-Гросу-ду-Сул: жалезная і марганцавая руда.',
   en:'Iron and manganese ores in Mato Grosso do Sul.'},
  sources:[{name:'LHG Mining',url:'https://lhgmining.com.br/en/operations/'}]},
 'Мексиканская нефтегазоносная провинция':{
  countries:['MX','US'],
  scope:{ru:'Нефтегазоносные бассейны мексиканского и американского побережья и шельфа Мексиканского залива; север Кубы учитывается USGS отдельно.',
   be:'Нафтагазаносныя басейны мексіканскага і амерыканскага ўзбярэжжа і шэльфа Мексіканскага заліва; поўнач Кубы USGS улічвае асобна.',
   en:'Mexican and U.S. Gulf of Mexico coastal and offshore basins; USGS assesses northern Cuba separately.'},
  sources:[
   {name:'USGS · Gulf of Mexico geology',url:'https://pubs.usgs.gov/of/1997/ofr-97-470/OF97-470L/ofr97470L.pdf'},
   {name:'USGS · North Cuba',url:'https://pubs.usgs.gov/publication/fs20253029/full'}],
  reserves:['oil','gas'].map((commodity,i)=>({commodity,amount:[6.49,208][i],unit:['bbbl','bcm'][i],year:2024,name:'BOEM · Table 8',
   scope:{ru:'оставшиеся запасы только на федеральном шельфе США',be:'астатнія запасы толькі на федэральным шэльфе ЗША',
    en:'remaining reserves on the U.S. federal outer continental shelf only'},
   url:'https://www.data.boem.gov/Main/HtmlPage.aspx?page=estimated2024'}))},
 'Аппалачский угольный бассейн':{
  countries:['US'],sources:[{name:'USGS · Appalachian Basin',url:'https://pubs.usgs.gov/publication/pp1708D.1'}],
  reserves:[{commodity:'coal',amount:1.63,unit:'bt',year:2024,name:'EIA · Annual Coal Report, table 14',
   scope:{ru:'извлекаемые запасы только на действующих шахтах и разрезах Западной Виргинии',
    be:'здабыўныя запасы толькі на дзейных шахтах і разрэзах Заходняй Вірджыніі',
    en:'recoverable reserves at producing mines in West Virginia only'},
   url:'https://www.eia.gov/coal/annual/pdf/table14.pdf#page=1'}]},
 'Волго-Уральская нефтегазоносная провинция':{
  countries:['RU'],sources:[{name:'USGS · Volga-Ural and Timan-Pechora',url:'https://pubs.usgs.gov/publication/fs20223070'}],
  reserves:[russianFields('oil',451.2,77,'только Ромашкинское месторождение','толькі Рамашкінскае радовішча','Romashkinskoye field only'),
   russianFields('gas',420.7,106,'только Оренбургское месторождение','толькі Арэнбургскае радовішча','Orenburg field only')]},
 'Тимано-Печорская нефтегазоносная провинция':{
  countries:['RU'],sources:[{name:'USGS · Volga-Ural and Timan-Pechora',url:'https://pubs.usgs.gov/publication/fs20223070'}],
  reserves:[russianFields('oil',81.1,78,'только Нижнечутинское месторождение','толькі Ніжнячуцінскае радовішча','Nizhnechutinskoye field only'),
   russianFields('gas',128.8,105,'только Лаявожское месторождение','толькі Лаявожскае радовішча','Layavozhskoye field only')]},
 'Нефтегазоносная провинция Персидского залива':{
  countries:['BH','IR','IQ','KW','QA','SA','AE','OM'],
  scope:{ru:'Прибрежные и шельфовые участки; часть Омана входит в более широкую геологическую провинцию, за пределами её основного участка у залива.',
   be:'Прыбярэжныя і шэльфавыя ўчасткі; частка Амана ўваходзіць у шырэйшую геалагічную правінцыю, па-за яе асноўным участкам каля заліва.',
   en:'Coastal and offshore areas; part of Oman belongs to the wider geological province outside its core Gulf area.'},
  sources:[
   {name:'EIA · Persian Gulf',url:'https://www.eia.gov/tools/glossary/index.php?id=Persian+Gulf'},
   {name:'USGS · Arabian-Persian Gulf core',url:'https://pubs.usgs.gov/publication/b2202H'},
   {name:'MISIS · Geological extent, Fig. 2.3.5',url:'https://misis.ru/files/33991/%D0%9E%D0%B4%D0%B8%D0%BD%D1%86%D0%BE%D0%B2%D0%B0%20%D0%90.%D0%90._%D0%94%D0%98%D0%A1%D0%A1%D0%95%D0%A0%D0%A2%D0%90%D0%A6%D0%98%D0%AF.pdf#page=62'}]},
 'Западно-Сибирская нефтегазоносная провинция':{
  countries:['RU','KZ'],
  scope:{ru:'Основная часть бассейна и шельф Карского моря в России; южное продолжение геологического бассейна в Северном Казахстане.',
   be:'Асноўная частка басейна і шэльф Карскага мора ў Расіі; паўднёвы працяг геалагічнага басейна ў Паўночным Казахстане.',
   en:'Most of the basin and the Kara Sea shelf are in Russia; the geological basin extends into northern Kazakhstan.'},
  sources:[
   {name:'USGS · West Siberian Basin',url:'https://pubs.usgs.gov/publication/b2201G'},
   {name:'USGS · Southern West Siberian Basin',url:'https://data.usgs.gov/datacatalog/data/USGS%3A62b5fb51d34e8f4977cbf05e'}],
  reserves:[russianFields('oil',810,76,'только Самотлорское месторождение','толькі Саматлорскае радовішча','Samotlor field only'),
   russianFields('gas',4055.9,106,'только Уренгойское месторождение','толькі Урэнгойскае радовішча','Urengoy field only')]},
 'Нефтегазоносная провинция Северного моря':{
  countries:['GB','DK','DE','NL','NO'],
  scope:{ru:'Шельфовые участки Североморского грабена по USGS.',
   be:'Шэльфавыя ўчасткі Паўночнаморскага грабена паводле USGS.',
   en:'Offshore parts of the North Sea Graben as mapped by USGS.'},
  sources:[{name:'USGS · North Sea Graben',url:'https://pubs.usgs.gov/publication/b2204C'}],
  reserves:['oil','gas'].map((commodity,i)=>({commodity,amount:[634,822][i],unit:['mscm','bscm'][i],
   year:2025,name:'Norwegian Offshore Directorate',scope:northSeaPartial,url:northSeaReserves}))},
 'Тунгусский угольный бассейн':{
  countries:['RU'],sources:[{name:'Great Russian Encyclopedia',url:'https://old.bigenc.ru/geology/text/4220739'}],
  reserves:[{commodity:'coal',amount:4.5,unit:'bt',year:2025,name:'Rosnedra · Figure 4',url:tunguskaReport,
   scope:{ru:'госбаланс на 1 января, без разбивки по категориям',
    be:'дзяржаўны баланс на 1 студзеня, без падзелу па катэгорыях',
    en:'state balance at 1 January, categories not broken down'}}]},
 'Канско-Ачинский буроугольный бассейн':{
  countries:['RU'],sources:[{name:'Rosnedra · Table 2',url:russianCoalReport}],
  reserves:[{commodity:'coal',amount:117.7,unit:'bt',year:2025,name:'Rosnedra · Table 2',scope:russianCoalScope,url:russianCoalReport}]},
 'Печорский угольный бассейн':{
  countries:['RU'],sources:[{name:'Rosnedra · Table 2',url:russianCoalReport}],
  reserves:[{commodity:'coal',amount:7.3,unit:'bt',year:2025,name:'Rosnedra · Table 2',scope:russianCoalScope,url:russianCoalReport}]},
};
function get(name,lang){
 if(!Object.hasOwn(regions,name))return null;
 const l=Object.hasOwn(terms,lang)?lang:'ru',words=terms[l],record=regions[name];
 const formatter=new Intl.NumberFormat(l,{maximumFractionDigits:2});
 const countryNames=record.countries.map(code=>countryLabels[code][localeIndex[l]]).join(', ');
 const meta=[[record.partial?words.confirmed:words.countries,countryNames]];
 if(record.scope)meta.push([words.extent,record.scope[l]]);
 const stats=(record.reserves||[]).map(r=>[words[r.commodity],
  '≈ '+formatter.format(r.amount)+' '+units[r.unit][l]+' ('+r.year+')'+(r.scope?' · '+r.scope[l]:'')]);
 const links=[...record.sources.map(s=>({url:s.url,label:words.source+' · '+s.name})),
  ...(record.reserves||[]).map(r=>({url:r.url,label:words.reserveSource+' · '+r.name}))];
 return {meta,stats,links:[...new Map(links.map(link=>[link.url,link])).values()]};
}
window.GLOBE_GRADE8_MINERAL_FACTS={get};
})();
