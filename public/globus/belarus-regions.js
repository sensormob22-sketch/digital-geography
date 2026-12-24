/* Belarus: six administrative oblasts and the distinct city of Minsk.
 * Source shapes are derived from geoBoundaries gbOpen BLR ADM1 (CC BY 3.0),
 * bundled as belarus-oblasts.json. No guessed ellipse borders.
 * Render only the region associated with the selected city on the grade 9 political map. */
(function(){
'use strict';
const RAD=Math.PI/180;
const palette={
 brest:'#3e9ada',grodno:'#9f83cf',minsk:'#e9c765',
 vitebsk:'#e77dae',mogilev:'#70bd89',gomel:'#f18a7a','minsk-city':'#fef5bf'
};
const translations={
 brest:['Брестская область','Брэсцкая вобласць','Brest Region'],
 grodno:['Гродненская область','Гродзенская вобласць','Grodno Region'],
 minsk:['Минская область','Мінская вобласць','Minsk Region'],
 vitebsk:['Витебская область','Віцебская вобласць','Vitebsk Region'],
 mogilev:['Могилёвская область','Магілёўская вобласць','Mogilev Region'],
 gomel:['Гомельская область','Гомельская вобласць','Gomel Region'],
 'minsk-city':['г. Минск','г. Мінск','Minsk City']
};
const countryLabels=[
 {lat:55.15,lon:32.90,names:['Россия','Расія','Russia']},
 {lat:51.47,lon:28.30,names:['Украина','Украіна','Ukraine']},
 {lat:52.82,lon:22.89,names:['Польша','Польшча','Poland']},
 {lat:54.76,lon:24.87,names:['Литва','Літва','Lithuania']},
 {lat:56.18,lon:26.96,names:['Латвия','Латвія','Latvia']}
];
let regions=[];
function setData(data){
 regions=(data?.regions||[]).filter(v=>Object.hasOwn(palette,v.key)&&Array.isArray(v.rings));
 return regions.length;
}
function languageIndex(lang){return lang==='be'?1:lang==='en'?2:0}
function keyForName(name){return Object.keys(translations).find(key=>translations[key][0]===name)||null;}
function title(key,lang){return translations[key]?.[languageIndex(lang)]||key}
function draw(ctx,project,zoom,mode,lang,chosenRegion){
 const region=regions.find(r=>r.key===chosenRegion);
 if(mode!=='political'||zoom<1.8||!region)return null;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();let visible=false;
 for(const ring of region.rings){
  let started=false,first=null;
  for(const [lon,lat] of ring){
   const p=project(lat*RAD,lon*RAD);
   if(p.vis<=.005){started=false;continue}
   if(!started){ctx.moveTo(p.x,p.y);first=p}else ctx.lineTo(p.x,p.y);
   started=true;visible=true;
  }
  if(started&&first)ctx.closePath();
 }
 if(!visible){ctx.restore();return null;}
 ctx.fillStyle=palette[region.key];ctx.globalAlpha=region.key==='minsk-city'?.95:.94;
 ctx.fill('evenodd');ctx.globalAlpha=1;
 ctx.strokeStyle='#fff8a3';ctx.lineWidth=3.3;ctx.stroke();
 ctx.restore();return region.key;
}

function legend(lang,key){return Object.hasOwn(palette,key)?[{key,color:palette[key],label:title(key,lang)}]:[];}
window.GLOBE_BELARUS_REGIONS={setData,draw,legend,palette,title,keyForName,countryLabels,get count(){return regions.length}};
})();