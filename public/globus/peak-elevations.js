/* Mean sea-level summit heights, in metres; see docs/PEAK_ELEVATIONS.md. */
(function(){
'use strict';
const meters=Object.freeze({
 'Джомолунгма (Эверест)':8848.86,'Килиманджаро':5895,'Гора Косцюшко':2228,
 'Аконкагуа':6960.8,'Денали (Мак-Кинли)':6190,'Монблан':4807.47,'Гора Дзержинская':345
});
const label={ru:'Абсолютная высота',be:'Абсалютная вышыня',en:'Elevation above sea level'};
function value(o,locale){
 if(o?.rawType!=='Горная вершина'||!Object.hasOwn(meters,o.rawName))return '';
 const [whole,fraction]=String(meters[o.rawName]).split('.');
 const en=locale==='en';
 return whole.replace(/\B(?=(\d{3})+(?!\d))/g,en?',':'\u202f')+
  (fraction?(en?'.':',')+fraction:'')+'\u00a0'+(en?'m':'м');
}
window.GLOBE_PEAK_ELEVATIONS={meters,label,value};
})();
