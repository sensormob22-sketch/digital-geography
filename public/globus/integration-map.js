/* Country highlighting and adaptive labels for selected integration groupings.
   ISO 3166-1 numeric codes match Natural Earth / world-atlas country geometry. */
(function(){
'use strict';
const member=(id,ru,be,en)=>({id:String(id).padStart(3,'0'),ru:ru,be:be,en:en});
const INTEGRATIONS={
eu:{
 key:'eu',color:'#f4b942',focus:{lon:15,lat:50,zoom:2.55},
 name:{ru:'Европейский союз',be:'Еўрапейскі саюз',en:'European Union'},
 members:[
 member('040','Австрия','Аўстрыя','Austria'),member('056','Бельгия','Бельгія','Belgium'),
 member('100','Болгария','Балгарыя','Bulgaria'),member('191','Хорватия','Харватыя','Croatia'),
 member('196','Кипр','Кіпр','Cyprus'),member('203','Чехия','Чэхія','Czechia'),
 member('208','Дания','Данія','Denmark'),member('233','Эстония','Эстонія','Estonia'),
 member('246','Финляндия','Фінляндыя','Finland'),member('250','Франция','Францыя','France'),
 member('276','Германия','Германія','Germany'),member('300','Греция','Грэцыя','Greece'),
 member('348','Венгрия','Венгрыя','Hungary'),member('372','Ирландия','Ірландыя','Ireland'),
 member('380','Италия','Італія','Italy'),member('428','Латвия','Латвія','Latvia'),
 member('440','Литва','Літва','Lithuania'),member('442','Люксембург','Люксембург','Luxembourg'),
 member('470','Мальта','Мальта','Malta'),member('528','Нидерланды','Нідэрланды','Netherlands'),
 member('616','Польша','Польшча','Poland'),member('620','Португалия','Партугалія','Portugal'),
 member('642','Румыния','Румынія','Romania'),member('703','Словакия','Славакія','Slovakia'),
 member('705','Словения','Славенія','Slovenia'),member('724','Испания','Іспанія','Spain'),
 member('752','Швеция','Швецыя','Sweden')
]},
usmca:{
 key:'usmca',color:'#27b6a8',focus:{lon:-102,lat:39,zoom:1.72},
 name:{ru:'ЮСМКА (USMCA)',be:'ЮСМКА (USMCA)',en:'USMCA'},
 members:[
 member('124','Канада','Канада','Canada'),member('484','Мексика','Мексіка','Mexico'),
 member('840','США','ЗША','United States')
]},
asean:{
 key:'asean',color:'#43b0d1',focus:{lon:110,lat:10,zoom:1.55},
 name:{ru:'Ассоциация государств Юго-Восточной Азии (АСЕАН)',be:'Асацыяцыя дзяржаў Паўднёва-Усходняй Азіі (АСЕАН)',en:'Association of Southeast Asian Nations (ASEAN)'},
 members:[
 member('096','Бруней','Бруней','Brunei'),member('116','Камбоджа','Камбоджа','Cambodia'),
 member('360','Индонезия','Інданезія','Indonesia'),member('418','Лаос','Лаос','Laos'),
 member('458','Малайзия','Малайзія','Malaysia'),member('104','Мьянма','М’янма','Myanmar'),
 member('608','Филиппины','Філіпіны','Philippines'),member('702','Сингапур','Сінгапур','Singapore'),
 member('764','Таиланд','Тайланд','Thailand'),member('626','Тимор-Лешти','Усходні Тымор','Timor-Leste'),
 member('704','Вьетнам','В’етнам','Vietnam')
 ]
},
mercosur:{
 key:'mercosur',color:'#e17c45',focus:{lon:-58,lat:-25,zoom:1.95},
 name:{ru:'МЕРКОСУР',be:'МЕРКАСУР','en':'MERCOSUR'},
 members:[
 member('032','Аргентина','Аргенціна','Argentina'),member('068','Боливия','Балівія','Bolivia'),
 member('076','Бразилия','Бразілія','Brazil'),member('600','Парагвай','Парагвай','Paraguay'),
 member('858','Уругвай','Уругвай','Uruguay')
]}
};
window.GLOBE_INTEGRATIONS=INTEGRATIONS;
const idKey=id=>String(id??'').padStart(3,'0');
function signedArea(ring){
 let a=0;for(let i=0,j=ring.length-1;i<ring.length;j=i++){a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1]}
 return a/2;
}
function centroid(ring){
 let a=0,x=0,y=0;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const cross=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  a+=cross;x+=(ring[j][0]+ring[i][0])*cross;y+=(ring[j][1]+ring[i][1])*cross;
 }
 if(Math.abs(a)<1e-10)return [ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length];
 return [x/(3*a),y/(3*a)];
}
function inside(point,ring){
 let hit=false;const x=point[0],y=point[1];
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1]+1e-15)+a[0]))hit=!hit;
 }
 return hit;
}
function anchor(ring){
 let p=centroid(ring);if(inside(p,ring))return p;
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const v of ring){minX=Math.min(minX,v[0]);maxX=Math.max(maxX,v[0]);minY=Math.min(minY,v[1]);maxY=Math.max(maxY,v[1]);}
 let best=null,bestScore=-1;
 for(let iy=1;iy<12;iy++)for(let ix=1;ix<12;ix++){
  const q=[minX+(maxX-minX)*ix/12,minY+(maxY-minY)*iy/12];
  if(!inside(q,ring))continue;
  const d=Math.min(q[0]-minX,maxX-q[0],q[1]-minY,maxY-q[1]);
  if(d>bestScore){best=q;bestScore=d;}
 }
 return best||ring[Math.floor(ring.length/2)];
}
function bounds(ring,project){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,seen=0;
 const step=Math.max(1,Math.floor(ring.length/120));
 for(let i=0;i<ring.length;i+=step){
  const q=ring[i],p=project(q[1]*Math.PI/180,q[0]*Math.PI/180);
  if(p.vis<=0.015)continue;
  minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);seen++;
 }
 return seen?{minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY}:null;
}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function rounded(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);
}
function overlaps(a,b){return !(a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y)}
function draw(ctx,polys,project,zoom,w,h,integration,lang){
 if(!integration||!Array.isArray(polys))return {labels:[],numbers:[]};
 const byId=new Map();
 for(const poly of polys){
  const key=idKey(poly.id);if(!integration.members.some(m=>m.id===key))continue;
  const ring=poly.rings?.[0];if(!ring||ring.length<4)continue;
  const area=Math.abs(signedArea(ring));
  const list=byId.get(key)||[];list.push({poly,ring,area});byId.set(key,list);
 }
 const occupied=[],labels=[],numbers=[];
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i=0;i<integration.members.length;i++){
  const m=integration.members[i],parts=byId.get(m.id)||[];
  let candidate=null,anchorPoint=null,screen=null,box=null;
  for(const part of parts.sort((a,b)=>b.area-a.area)){
   const a=anchor(part.ring),p=project(a[1]*Math.PI/180,a[0]*Math.PI/180);
   if(p.vis>0.015){candidate=part;anchorPoint=a;screen=p;box=bounds(part.ring,project);break;}
  }
  if(!candidate||!screen)continue;
  const label=m[lang]||m.ru;
  const fontSize=Math.max(9,Math.min(12,10+Math.log2(Math.max(1,zoom))*.7));
  ctx.font='600 '+fontSize+'px Arial,sans-serif';
  const textWidth=ctx.measureText(label).width+10;
  const canLabel=zoom>=2.15&&box&&box.width>=textWidth+5&&box.height>=17;
  let placed=false;
  if(canLabel){
   const b={x:screen.x-textWidth/2,y:screen.y-9,w:textWidth,h:18};
   if(b.x>=2&&b.y>=2&&b.x+b.w<=w-2&&b.y+b.h<=h-2&&!occupied.some(o=>overlaps(o,b))){
    rounded(ctx,b.x,b.y,b.w,b.h,5);ctx.fillStyle='rgba(8,28,47,.90)';ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillText(label,screen.x,screen.y+.2);occupied.push(b);
    labels.push({id:m.id,name:label,x:Math.round(screen.x),y:Math.round(screen.y)});placed=true;
   }
  }
  if(!placed){
   const n=String(i+1),r=9,offsets=[[0,0],[12,0],[-12,0],[0,12],[0,-12],[12,12],[-12,-12]];
   for(const off of offsets){
    const x=screen.x+off[0],y=screen.y+off[1],b={x:x-r,y:y-r,w:r*2,h:r*2};
    if(x<r||y<r||x>w-r||y>h-r||occupied.some(o=>overlaps(o,b)))continue;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=integration.color;ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
    ctx.font='700 10px Arial,sans-serif';ctx.fillStyle='#152536';ctx.fillText(n,x,y+.5);
    occupied.push(b);numbers.push({number:i+1,id:m.id,name:label,x:Math.round(x),y:Math.round(y)});placed=true;break;
   }
  }
 }
 ctx.restore();
 return {labels:labels,numbers:numbers};
}
function legendHTML(integration,lang){
 if(!integration)return '';
 const title=integration.name[lang]||integration.name.ru;
 const heading=lang==='be'?'Склад аб’яднання — поўныя ўдзельнікі':lang==='en'?'Full member states':'Состав объединения — полноправные участники';
 const note=lang==='be'?'Нумары на карце выкарыстоўваюцца там, дзе назва краіны не змяшчаецца ў яе контуры. Кандыдаты і асацыяваныя ўдзельнікі не ўключаны.':
  lang==='en'?'Map numbers are used where a country name does not fit inside its outline. Candidates and associate members are excluded.':
  'Номера на карте используются там, где название страны не помещается в её контур. Кандидаты и ассоциированные участники не включены.';
 const rows=integration.members.map((m,i)=>'<li><b>'+String(i+1)+'</b> '+safe(m[lang]||m.ru)+'</li>').join('');
 return '<div class="integration-legend" style="margin-top:10px;padding-top:9px;border-top:1px solid rgba(120,150,180,.45)">'+
  '<div style="display:flex;align-items:center;gap:7px;font-weight:700;margin-bottom:6px"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:'+integration.color+'"></i>'+safe(title)+'</div>'+
  '<div style="font-weight:600;margin-bottom:5px">'+safe(heading)+'</div>'+
  '<ol style="columns:2;column-gap:18px;margin:0;padding-left:22px;font-size:12px;line-height:1.55">'+rows+'</ol>'+
  '<small style="display:block;margin-top:7px;line-height:1.35;opacity:.82">'+safe(note)+'</small></div>';
}
window.GLOBE_INTEGRATION_MAP={draw,legendHTML,idKey};
})();