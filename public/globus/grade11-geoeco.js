/* Grade 11: event-type symbols and selected geographic context. */
(function(){
'use strict';
const categories=Object.freeze({
 'Геоэкологические изменения литосферы':'lithosphere',
 'Геоэкологические изменения гидросферы':'hydrosphere',
 'Геоэкологические изменения биосферы':'biosphere'
});
const label={
 ru:{lithosphere:'Изменения литосферы',hydrosphere:'Изменения гидросферы',biosphere:'Изменения биосферы'},
 be:{lithosphere:'Змены літасферы',hydrosphere:'Змены гідрасферы',biosphere:'Змены біясферы'},
 en:{lithosphere:'Lithosphere changes',hydrosphere:'Hydrosphere changes',biosphere:'Biosphere changes'}
};
const symbols={
 mine:'⚒',industry:'▥',volcano:'⌁',mountain:'⛰',lake:'≈',river:'∿',reef:'♆',waste:'▤',
 anomaly:'~',forest:'♣',basin:'↘',wildlife:'✿',drylands:'☼'
};
const names={
 'Карьер Чукикамата':'mine','Кузнецкий угольный бассейн':'mine','Рурский промышленный район':'industry',
 'Исландская вулканическая зона':'volcano','Гималайский горный пояс':'mountain',
 'Аральское море':'lake','Озеро Чад':'lake','Река Ганг':'river','Большой Барьерный риф':'reef',
 'Большое тихоокеанское мусорное пятно':'waste','Эль-Ниньо — экваториальная часть Тихого океана':'anomaly',
 'Амазонские леса':'forest','Остров Борнео':'forest','Бассейн реки Конго':'basin','Экосистема Серенгети':'wildlife',
 'Мадагаскарские экосистемы':'wildlife','Сахель — опустынивание и деградация земель':'drylands',
 'Амазония — обезлесение и изменение землепользования':'forest','Центральная Азия — деградация почв':'drylands'
};
const palette={lithosphere:'#ff9959',hydrosphere:'#6ee4ff',biosphere:'#9ee784'};
function kind(o){return o?.rawType==='Геоэкологический объект'&&Object.hasOwn(categories,o.rawGroup)?categories[o.rawGroup]:null;}
function marker(o){
 const group=kind(o);
 return group&&Object.hasOwn(names,o.rawName)?{group,symbol:symbols[names[o.rawName]],color:palette[group],id:names[o.rawName]}:null;
}
function drawMarker(ctx,p,o,selected){
 const m=marker(o);if(!m)return false;
 const s=selected?12:9;
 ctx.save();ctx.beginPath();ctx.roundRect(p.x-s,p.y-s,s*2,s*2,4);
 ctx.fillStyle='#15324b';ctx.fill();ctx.strokeStyle=m.color;ctx.lineWidth=selected?2.55:1.55;ctx.stroke();
 ctx.font='700 '+(selected?16:12)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle=m.color;ctx.fillText(m.symbol,p.x,p.y+.5);ctx.restore();
 return true;
}
function legend(root,o,lang){
 const m=marker(o);
 if(!root||!m)return;
 const row=root.ownerDocument.createElement('div'),icon=root.ownerDocument.createElement('i'),text=root.ownerDocument.createElement('span');
 row.className='legend-row';icon.className='legend-mark eco-symbol';
 icon.textContent=m.symbol;icon.style.color=m.color;icon.setAttribute('aria-hidden','true');
 const subtitle=window.GLOBE_GRADE11_GEOECO_AREAS?.[o.rawName]?.subtitle;
 text.textContent=subtitle?.[({ru:0,be:1,en:2})[lang]??0]||(label[lang]||label.ru)[m.group];row.append(icon,text);root.append(row);
}
window.GLOBE_GRADE11_GEOECO={kind,marker,drawMarker,legend};
})();
