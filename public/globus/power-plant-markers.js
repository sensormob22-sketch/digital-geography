/* One renderer for map and legend: a lightning bolt within a white circle. */
(function(){
'use strict';
const kinds={
 hydro:{color:'#135db7',labels:{ru:'Гидроэлектростанции (ГЭС)',be:'Гідраэлектрастанцыі (ГЭС)',en:'Hydroelectric power stations'}},
 nuclear:{color:'#000000',labels:{ru:'Атомные электростанции (АЭС)',be:'Атамныя электрастанцыі (АЭС)',en:'Nuclear power stations'}},
 thermal:{color:'#bd1e28',labels:{ru:'Тепловые электростанции (ТЭС)',be:'Цеплавыя электрастанцыі (ЦЭС)',en:'Thermal power stations'}},
 alternative:{color:'#14764a',labels:{ru:'Электростанции на альтернативных источниках энергии',be:'Электрастанцыі на альтэрнатыўных крыніцах энергіі',en:'Alternative-energy power stations'}}
};
const rawTypes={
 hydro:['ГЭС','ГАЭС','Гидроэлектростанция','Гидроаккумулирующая электростанция'],
 nuclear:['АЭС','Атомная электростанция'],
 thermal:['ТЭС','ТЭЦ','ГРЭС','Тепловая электростанция','Теплоэлектростанция','Теплоэлектроцентраль','Конденсационная электростанция'],
 alternative:['СЭС','ВЭС','ГеоЭС','ПЭС','Альтернативная электростанция','Солнечная электростанция',
  'Ветровая электростанция','Ветроэлектростанция','Геотермальная электростанция','Приливная электростанция',
  'Волновая электростанция','Биоэнергетическая электростанция','Биогазовая электростанция']
};
const byType=new Map(Object.entries(rawTypes).flatMap(([kind,types])=>types.map(type=>[type,kind])));
const kindFor=o=>byType.get(o?.rawType)||null;
// Verified hosts for the existing point catalogue; see docs/POWER_PLANT_MARKERS.md.
const countries={
 'ТЭС «Тэан»':['Южная Корея'],'ТЭС «Токэто»':['Китай'],'ТЭС «Танджин»':['Южная Корея'],
 'ГЭС «Три ущелья»':['Китай'],'ГЭС «Байхэтань»':['Китай'],'ГЭС «Итайпу»':['Бразилия','Парагвай'],
 'АЭС «Касивадзаки-Карива»':['Япония'],'АЭС «Тяньвань»':['Китай'],'АЭС «Брюс»':['Канада'],
 'АЭС «Кори»':['Южная Корея'],'АЭС «Хануль»':['Южная Корея']
};
function displayName(o,lang,translate){
 const raw=o?.rawName;
 if(!kindFor(o)||!Object.hasOwn(countries,raw))return o?.name;
 const separator=({ru:' и ',be:' і ',en:' and '})[lang]||' и ';
 return o.name+' ('+countries[raw].map(country=>translate(country,lang)).join(separator)+')';
}
const color=kind=>Object.hasOwn(kinds,kind)?kinds[kind].color:null;
const size=22;
function draw(ctx,x,y,kind,selected=false){
 const boltColor=color(kind);
 if(!boltColor)return false;
 ctx.save();
 ctx.translate(x,y);
 if(selected){
  ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);
  ctx.strokeStyle='#4b2d16';ctx.lineWidth=3.4;ctx.stroke();
  ctx.strokeStyle='#ffe0a3';ctx.lineWidth=1.8;ctx.stroke();
 }
 ctx.beginPath();ctx.arc(0,0,9.5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
 ctx.strokeStyle='#172839';ctx.lineWidth=1.5;ctx.stroke();
 ctx.beginPath();
 ctx.moveTo(1.6,-7.3);ctx.lineTo(-5.3,1.1);ctx.lineTo(-.8,1.1);ctx.lineTo(-2,7.3);
 ctx.lineTo(5.1,-2);ctx.lineTo(.9,-2);ctx.closePath();
 ctx.fillStyle=boltColor;ctx.fill();
 ctx.restore();
 return true;
}
function appendLegend(target,lang){
 if(!target)return;
 const doc=target.ownerDocument;
 for(const [kind,config] of Object.entries(kinds)){
  const row=doc.createElement('div'),icon=doc.createElement('canvas'),text=doc.createElement('span');
  row.className='legend-row power-plant-legend';row.dataset.powerPlantKind=kind;
  icon.width=icon.height=size*2;icon.setAttribute('aria-hidden','true');
  const ctx=icon.getContext('2d');ctx.scale(2,2);draw(ctx,size/2,size/2,kind);
  text.textContent=config.labels[lang]||config.labels.ru;
  row.append(icon,text);target.append(row);
 }
}
window.GLOBE_POWER_PLANT_MARKERS={kindFor,color,size,draw,appendLegend,displayName};
})();
