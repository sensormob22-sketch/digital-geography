/* Sourced deposit history, reserves and annual extraction. */
(function(){
'use strict';
const checked='2026-12-11';
const event=(date,source,detail)=>({date,source,detail});
const profile=(history,extra=[],reserves=[],output=[])=>({history,extra,reserves,output});
const triple=(ru,be,en)=>({ru,be,en});
const card=id=>'https://mineral-map.belgeocentr.by/ajax/form.php?form_id=object_view&id=field_'+id;
const outputURL=id=>'https://mineral-map.belgeocentr.by/ajax/form.php?form_id=object_view_production&id='+id;
const thousand=triple('тыс. т','тыс. т','thousand t');
const series=(id,measure,values)=>values.map((value,i)=>({asOf:String(2021+i),value,
 unit:thousand,measure,type:null,scope:'field',source:outputURL(id)}));
const potash=triple('Калийные соли','Калійныя солі','Potash salts');
const salt=triple('Каменная соль','Каменная соль','Rock salt');
const dolomite=triple('Доломит','Даламіт','Dolomite');
const oilHistory='https://vunivere.ru/work35089';
const ostashHistory='https://ru.scribd.com/document/499597036/inzhenernaya-praktika-2013-08';
const kaliHistory='https://belaruskali.by/company/history/';
const petrikovHistory='https://belaruskali.by/company/proizvodstvo/petrikovskoe-rudoupravlenie/';
const records={
 'Речицкое':profile({
  discovered:event('1964-08-20','https://t.me/Belorusneft_official/22335'),
  trial:event('1965-05-01',oilHistory),
  industrial:event('1967',oilHistory,triple('По технической хронологии разработки; промысел запустили раньше.',
   'Паводле тэхнічнай храналогіі распрацоўкі; промысел запусцілі раней.',
   'The technical field-development chronology distinguishes this from the earlier commissioning of the oil operation.'))
 }),
 'Осташковичское':profile({
  discovered:event('1965',ostashHistory),
  trial:event('1967',ostashHistory),
  industrial:event('1969',ostashHistory)
 },[event('1968-10-01','https://earthpapers.net/osobennosti-raspredeleniya-ostatochnyh-zapasov-nefti-v-karbonatnyh-kollektorah-mezhsolevyh-otlozheniy-pripyatskogo-progib',
  triple('Дата состояния запасов в архивном разведочном отчёте; это не дата начала разведки.',
   'Дата стану запасаў у архіўнай разведачнай справаздачы; гэта не дата пачатку разведкі.',
   'Reserve date in the historical exploration report; not the date when exploration began.'))]),
 'Старобинское':profile({
  discovered:event('1949-07-09','https://belaruskali.by/company/proizvodstvo/1-rudoupravlenie/'),
  exploration:event('1949-05-11',kaliHistory),
  industrial:event('1961','https://rudmet.net/media/articles/Article_MJ_08_18_pp.4-9.pdf#page=1',
   triple('Начало разработки и выдача первой сырой соли.',
    'Пачатак распрацоўкі і выдача першай сырой солі.',
    'Development started and the first raw salt was brought to the surface.'))
 },[event('1963',kaliHistory,triple('Введена первая очередь комбината; это не дата первой добычи руды.',
  'Уведзена першая чарга камбіната; гэта не дата першай здабычы руды.',
  'First phase of the complex commissioned, distinct from first ore extraction.'))],[],series(5676,potash,[50865,20898,36417,39577,42720.9])),
 'Петриковское':profile({
  discovered:event('1966',petrikovHistory),
  exploration:event('1966–1967',petrikovHistory),
  trial:event('2019-11',kaliHistory,triple('Началась регулярная добыча сильвинитовой руды, до официального запуска ГОКа.',
   'Пачалася рэгулярная здабыча сільвінітавай руды, да афіцыйнага запуску ГАК.',
   'Regular sylvinite extraction began before the complex officially opened.')),
  industrial:event('2021-08-27',kaliHistory,triple('Официальный запуск ГОКа, не дата первой добычи руды.',
   'Афіцыйны запуск ГАК, а не дата першай здабычы руды.',
   'Formal launch of the mining and processing complex, not first ore extraction.'))
 },[event('2018-09-07',petrikovHistory,triple('Первая руда при вскрытии горизонта.',
   'Першая руда пры ўскрыцці гарызонту.','First ore obtained while opening the horizon.')),
  event('2020-01-30',kaliHistory,triple('Первый концентрат хлорида калия, показатель переработки.',
  'Першы канцэнтрат хларыду калію, паказчык перапрацоўкі.',
  'First potassium chloride concentrate, a processing milestone.'))],[],series(1506,potash,[2142,2323,3903,4039,4431])),
 'Мозырское':profile({
  exploration:event('1963','https://files.core.ac.uk/download/74330177.pdf#page=31'),

 },[event('1982-12-21','https://mozyr360.by/virtual-tours/zavody-i-proizvodstva/mozyrsol',
   triple('Первая продукция комбината; это не дата начала добычи.','Першая прадукцыя камбіната; гэта не дата пачатку здабычы.',
    'The plant produced its first product; this is not the start date of extraction.'))],[],series(5088,salt,[559,582.5,585.9,594.5,606.6])),
 'Руба':profile({
  exploration:event('1930','https://dolomit.by/company/history/',triple('Начало геологоразведочных работ.','Пачатак геолагаразведачных работ.','Geological exploration began.'))
 },[event(triple('начало 1970-х','пачатак 1970-х','early 1970s'),'https://dolomit.by/company/history/',triple('В начале 1970-х начато строительство карьера Гралёво, не датировано начало добычи.',
   'На пачатку 1970-х пачалося будаўніцтва кар’ера Гралёва; дата пачатку здабычы не пацверджана.',
   'Construction of the Gralyova quarry began in the early 1970s; the extraction start date is unconfirmed.'))],[],
  series(310,dolomite,[2714,2149.49,1952.24,2421,2862.65]))
};
const archive={
 'Старобинское':{value:2655,asOf:'2000-01-01',category:'A+B+C1',
  unit:triple('млн т руды','млн т руды','million t of ore'),
  source:'https://pubs.usgs.gov/sir/2010/5090/bb/sir20105090bb.pdf#page=67'}
};
const missingReserves=triple(
 'Запасы с подтверждённой датой состояния не опубликованы в доступном источнике.',
 'Запасы з пацверджанай датай стану не апублікаваны ў даступнай крыніцы.',
 'No reserve figures with a confirmed assessment date have been published in an available source.');
const archiveLabel=triple('Архив: запасы руды в недрах','Архіў: запасы руды ў нетрах','Historical in-place ore estimate');
const sourceIds={'Речицкое':15867,'Осташковичское':15859,'Старобинское':5676,'Петриковское':1506,'Мозырское':5088,'Руба':310};
const registerCaveat=triple(
 'В карточке реестра для запасов не указана дата состояния; значения не приведены как текущий баланс.',
 'У картцы рэестра для запасаў не паказана дата стану; значэнні не прыведзены як бягучы баланс.',
 'The register card does not give a reserve assessment date; its figures are not reported here as current balance figures.');
const oilCaveat=triple(
 'Реестр показывает добычу в объединённой категории углеводородов без разбивки на нефть и другие виды сырья.',
 'Рэестр паказвае здабычу ў аб’яднанай катэгорыі вуглевадародаў без падзелу на нафту і іншыя віды сыравіны.',
 'The register gives extraction in a combined hydrocarbon category without identifying the oil-only share.');
const unitCaveat=triple(
 'Это добыча из реестра, а не выпуск готового хлорида калия или пересчёт на K₂O.',
 'Гэта здабыча з рэестра, а не выпуск гатовага хларыду калію ці пералік на K₂O.',
 'This is extraction as entered in the register, not finished potassium chloride production or a K₂O equivalent.');
const saltCaveat=triple(
 'Реестр приводит добычу по месторождению, не выпуск пищевой соли.',
 'Рэестр прыводзіць здабычу па радовішчы, а не выпуск харчовай солі.',
 'The register gives extraction for the deposit, not finished table salt production.');
const dolomiteCaveat=triple(
 'Реестр приводит добычу по месторождению, не выпуск переработанного доломита и не отдельную добычу карьера Гралёво.',
 'Рэестр прыводзіць здабычу па радовішчы, а не выпуск перапрацаванага даламіту ці здабычу асобна па кар’еры Гралёва.',
 'The register gives deposit-wide extraction, not processed dolomite output or a figure for Gralyova quarry alone.');
const locale={
 ru:{history:'История разработки',discovered:'Открытие',exploration:'Начало разведки',trial:'Пробная эксплуатация',industrial:'Промышленная разработка',reserves:'Запасы',output:'Годовая добыча',more:'Уточнение',source:'Источник',asOf:'На дату',year:'Отчётный год',missing:'Данные по отдельному месторождению не опубликованы в доступном источнике.',unknown:'Дата не подтверждена.',checked:'Источники проверены',field:'По месторождению'},
 be:{history:'Гісторыя распрацоўкі',discovered:'Адкрыццё',exploration:'Пачатак разведкі',trial:'Пробная эксплуатацыя',industrial:'Прамысловая распрацоўка',reserves:'Запасы',output:'Гадавая здабыча',more:'Удакладненне',source:'Крыніца',asOf:'На дату',year:'Справаздачны год',missing:'Даныя па асобным радовішчы не апублікаваны ў даступнай крыніцы.',unknown:'Дата не пацверджана.',checked:'Крыніцы правераны',field:'Па радовішчы'},
 en:{history:'Development history',discovered:'Discovery',exploration:'Exploration began',trial:'Trial production',industrial:'Commercial extraction began',reserves:'Reserves',output:'Annual extraction',more:'Context',source:'Source',asOf:'As of',year:'Reporting year',missing:'Deposit-specific data have not been published in an available source.',unknown:'Date unconfirmed.',checked:'Sources checked',field:'Deposit-specific'}
};
const get=name=>Object.hasOwn(records,name)?records[name]:null;
const text=lang=>locale[lang]||locale.ru;
function render(root,name,lang){
 const record=get(name);
 root.replaceChildren();
 if(!record)return;
 const d=text(lang);
 const add=(parent,tag,value)=>{const a=document.createElement(tag);if(value)a.textContent=value;parent.append(a);return a;};
 const cite=(node,url)=>{const a=add(node,'a',d.source);a.href=url;a.target='_blank';a.rel='noopener';return a;};
 const row=(ul,title,value,source)=>{
  const li=add(ul,'li');add(li,'strong',title+' ');li.append(document.createTextNode(value));
  if(source){li.append(document.createTextNode(' '));cite(li,source);}
 };
 const localized=m=>m?.[lang]||m?.ru||'';
 const history=add(root,'section');history.dataset.depositFact='history';
 add(history,'h3',d.history);const dates=add(history,'ul');
 for(const k of ['discovered','exploration','trial','industrial']){
  const e=record.history[k];
  if(e)row(dates,d[k]+':',(typeof e.date==='string'?e.date:localized(e.date))+(e.detail?' · '+localized(e.detail):''),e.source);
  else if(k==='discovered'||k==='industrial')row(dates,d[k]+':',d.unknown);
 }
 for(const e of record.extra)row(dates,d.more+':',(typeof e.date==='string'?e.date:localized(e.date))+' · '+localized(e.detail),e.source);
 const number=x=>new Intl.NumberFormat(lang==='be'?'be-BY':lang==='en'?'en-US':'ru-RU',{maximumFractionDigits:4}).format(x);
 function chart(section,entries){
  const max=Math.max(...entries.map(e=>e.value));
  if(entries.length<2||!max||entries.some(e=>localized(e.unit)!==localized(entries[0].unit)||localized(e.measure)!==localized(entries[0].measure)))return;
  const graph=add(section,'div');graph.className='deposit-trend';graph.setAttribute('aria-hidden','true');
  for(const entry of entries.slice().sort((a,b)=>a.asOf.localeCompare(b.asOf))){
   const barRow=add(graph,'div');add(barRow,'span',entry.asOf);
   const track=add(barRow,'i'),bar=add(track,'b');bar.style.width=(100*entry.value/max).toFixed(2)+'%';
   add(barRow,'span',number(entry.value));
  }
 }
 function metrics(key,entries){
  const section=add(root,'section');section.dataset.depositFact=key;add(section,'h3',d[key]);
  const eligible=entries.filter(e=>e.scope==='field').sort((a,b)=>b.asOf.localeCompare(a.asOf));
  if(!eligible.length){
   add(section,'p',key==='reserves'?localized(missingReserves):d.missing);
   const p=add(section,'p',localized(key==='reserves'?registerCaveat:oilCaveat)+' ');
   cite(p,key==='reserves'?card(sourceIds[name]):outputURL(sourceIds[name]));
   if(key==='reserves'&&archive[name]){
    const a=archive[name];
    row(add(section,'ul'),localized(archiveLabel)+':',
     [number(a.value)+' '+localized(a.unit),a.category,d.asOf+': '+a.asOf].join(' · '),a.source);
   }
   return;
  }
  if(key==='output')chart(section,eligible);
  const values=add(section,'ul');
  for(const entry of eligible){
   const value=number(entry.value);
   const fields=[value+' '+localized(entry.unit),entry.category,entry.type?localized(entry.type):null,
    (key==='reserves'?d.asOf:d.year)+': '+entry.asOf,d.field].filter(Boolean).join(' · ');
   row(values,localized(entry.measure)+':',fields,entry.source);
  }
  if(key==='output'&&['Старобинское','Петриковское','Мозырское','Руба'].includes(name)){
   const hint=['Старобинское','Петриковское'].includes(name)?unitCaveat:name==='Руба'?dolomiteCaveat:saltCaveat;
   add(section,'p',localized(hint));
  }
 }
 metrics('reserves',record.reserves);
 metrics('output',record.output);
 add(root,'p',d.checked+': '+checked).className='map-legend-note';
}
window.GLOBE_BELARUS_DEPOSIT_FACTS={get,text,checked,render};
})();
