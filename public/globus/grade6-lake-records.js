/* Grade 6 lake records. The dated Dead Sea measurement is not a depth. */
(function(){
'use strict';
const titles={
 ru:{record:'Особенность',area:'Площадь водной поверхности',depth:'Максимальная глубина',elevation:'Уровень воды относительно моря'},
 be:{record:'Асаблівасць',area:'Плошча воднай паверхні',depth:'Максімальная глыбіня',elevation:'Узровень вады адносна мора'},
 en:{record:'Distinction',area:'Surface area',depth:'Maximum depth',elevation:'Water level relative to sea level'}
};
const records={
 'Байкал':{
  kind:'depth',value:1642,
  distinction:['Самое глубокое озеро мира','Самае глыбокае возера ў свеце','The world’s deepest lake'],
  source:'https://www.lin.irk.ru/intas_eng/morphometry.htm'
 },
 'Каспийское море':{
  kind:'area',value:371000,approx:true,
  distinction:['Крупнейший по площади бессточный водоём мира','Найбуйнейшы паводле плошчы бяссцёкавы вадаём у свеце','The world’s largest landlocked water body by area'],
  source:'https://science.nasa.gov/earth/earth-observatory/the-caspian-seas-shrinking-coastline/'
 },
 'Виктория':{
  kind:'area',value:68800,
  distinction:['Крупнейшее по площади озеро Африки','Найбуйнейшае паводле плошчы возера Афрыкі','Africa’s largest lake by area'],
  source:'https://www.lvbcom.org/about-us/'
 },
 'Верхнее':{
  kind:'area',value:82100,
  distinction:['Крупнейшее по площади из Великих озёр','Найбуйнейшае паводле плошчы з Вялікіх азёр','The largest of the Great Lakes by area'],
  source:'https://www.michigan.gov/egle/about/organization/water-resources/great-lakes-coordination/lake-superior'
 },
 'Мертвое море':{
  kind:'elevation',value:-439.7,date:['декабрь 2024 г.','снежань 2024 г.','December 2024'],
  distinction:['Самый низкий уровень воды среди озёр Земли','Найніжэйшы ўзровень вады сярод азёр Зямлі','The lowest surface elevation of any lake on Earth'],
  source:'https://www.cbs.gov.il/he/publications/DocLib/isr_in_n/isr_in_n25e.pdf#page=50'
 }
};
function get(name,lang='ru'){
 const r=Object.hasOwn(records,name)?records[name]:null;
 if(!r)return null;
 const locale=Object.hasOwn(titles,lang)?lang:'ru';
 const i=['ru','be','en'].indexOf(locale),labels=titles[locale];
 const [whole,decimal]=String(Math.abs(r.value)).split('.');
 const grouped=whole.replace(/\B(?=(\d{3})+(?!\d))/g,locale==='en'?',':'\u00a0');
 const magnitude=grouped+(decimal?(locale==='en'?'.':',')+decimal:'');
 const unit=r.kind==='area'?(locale==='en'?'km²':'км²'):(locale==='en'?'m':'м');
 return {
  rows:[[labels.record,r.distinction[i]],[labels[r.kind],(r.approx?'≈\u00a0':'')+(r.value<0?'−':'')+magnitude+'\u00a0'+unit+(r.date?' ('+r.date[i]+')':'')]],
  source:r.source
 };
}
window.GLOBE_GRADE6_LAKE_RECORDS={get};
})();
