/* Conventional mineral-map glyphs; geometry redrawn after ProfiMiner's reference. */
(function(){
'use strict';
const keys=['oil','gas','coal','lignite','iron-ore','manganese-ore'];
const icons=new Map();
const words={
 ru:{heading:'Полезные ископаемые',oil:'Нефть',gas:'Природный газ',coal:'Каменный уголь',lignite:'Бурый уголь','iron-ore':'Железные руды','manganese-ore':'Марганцевые руды'},
 be:{heading:'Карысныя выкапні',oil:'Нафта',gas:'Прыродны газ',coal:'Каменны вугаль',lignite:'Буры вугаль','iron-ore':'Жалезныя руды','manganese-ore':'Марганцавыя руды'},
 en:{heading:'Minerals',oil:'Oil',gas:'Natural gas',coal:'Hard coal',lignite:'Lignite','iron-ore':'Iron ores','manganese-ore':'Manganese ores'}
};
function kinds(object){
 switch(object?.rawType){
  case 'Нефтегазоносная провинция':return ['oil','gas'];
  case 'Угольный бассейн':return /^Канско-Ачинский/.test(object.rawName)?['lignite','coal']:['coal'];
  case 'Месторождение железных руд':return object.rawName==='Урукум'?['iron-ore','manganese-ore']:['iron-ore'];
  default:return [];
 }
}
const url=key=>'./mineral-symbols/'+key+'.svg';
function draw(ctx,minerals,point,selected,redraw){
 if(!minerals.length||!minerals.every(key=>keys.includes(key)))return false;
 const images=minerals.map(key=>{
  let image=icons.get(key);
  if(!image){
   image=new Image();icons.set(key,image);
   image.decoding='async';image.onload=redraw;image.src=url(key);
  }
  return image;
 });
 if(images.some(image=>!image.complete||!image.naturalWidth))return false;
 const {x,y}=point,width=images.length===1?23:16,gap=2;
 const total=images.length*width+(images.length-1)*gap;
 if(selected){
  ctx.beginPath();ctx.roundRect(x-total/2-3,y-width/2-3,total+6,width+6,5);
  ctx.strokeStyle='#ffe0a3';ctx.lineWidth=2;ctx.stroke();
 }
 images.forEach((image,i)=>ctx.drawImage(image,x-total/2+i*(width+gap),y-width/2,width,width));
 return true;
}
function legend(root,lang){
 const d=words[lang]||words.ru,section=document.createElement('div'),heading=document.createElement('strong');
 section.id='globalMineralLegend';section.className='global-mineral-legend';heading.textContent=d.heading;section.append(heading);
 for(const key of keys){
  const row=document.createElement('div'),image=document.createElement('img'),label=document.createElement('span');
  row.className='legend-row';row.dataset.mineralKey=key;
  image.width=18;image.height=18;image.className='global-mineral-mark';image.src=url(key);image.alt='';
  label.textContent=d[key];row.append(image,label);section.append(row);
 }
 root.append(section);
}
window.GLOBE_MINERAL_MARKERS={kinds,draw,legend};
})();
