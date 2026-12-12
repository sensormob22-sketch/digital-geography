/* Profile for catalogue territories and de facto administrations, not recognition. */
(function(){
'use strict';
const data=window.GLOBE_TERRITORIAL_PROFILE_DATA||{};
const types=new Set(['Зависимая территория','Самопровозглашённое государственное образование']);
const words={
 ru:{center:'Административный центр',structure:'Административно-территориальное устройство',currency:'Валюта',flag:'Флаг территории: ',unknown:'Нет сопоставимой оценки',flagFrance:'Флаг Франции',flagKanak:'Канакский флаг'},
 be:{center:'Адміністрацыйны цэнтр',structure:'Адміністрацыйна-тэрытарыяльны лад',currency:'Валюта',flag:'Сцяг тэрыторыі: ',unknown:'Няма супастаўнай ацэнкі',flagFrance:'Сцяг Францыі',flagKanak:'Канакскі сцяг'},
 en:{center:'Administrative centre',structure:'Administrative-territorial organization',currency:'Currency',flag:'Territorial flag: ',unknown:'No comparable estimate',flagFrance:'Flag of France',flagKanak:'Kanak flag'}
};
const text=lang=>words[lang]||words.ru;
const get=(name,type)=>types.has(type)&&Object.hasOwn(data,name)?data[name]:null;
const localized=(value,lang)=>typeof value==='string'?value:value?.[lang]||value?.ru||'';
function population(record,lang){
 const p=record?.population;if(!p)return text(lang).unknown;
 const fmt=new Intl.NumberFormat(lang==='en'?'en-US':lang==='be'?'be-BY':'ru-RU');
 const language=lang==='en'?'en-GB':lang==='be'?'be-BY':'ru-RU';
 const day=/^\d{4}-\d{2}-\d{2}$/.test(p.asOf),month=/^\d{4}-\d{2}$/.test(p.asOf);
 const date=day||month?new Intl.DateTimeFormat(language,{year:'numeric',month:'short',...(day?{day:'numeric'}:{}),timeZone:'UTC'})
  .format(new Date(p.asOf+(day?'':'-01')+'T00:00:00Z')):p.asOf;
 const groups=[Number.isFinite(p.value)?(p.approximate?'≈ ':'')+fmt.format(p.value):text(lang).unknown,date,localized(p.qualifier,lang)].filter(Boolean);
 return groups.join(' · ');
}
window.GLOBE_TERRITORIAL_PROFILES={data,get,localized,population,text};
})();
