/* Grade 8 economic catalogue view. The country/city relationships are stored
   separately from catalogue entries, so a city appears only once in the list. */
(function(){
'use strict';
const rad=Math.PI/180;
const railway='Транссибирская железнодорожная магистраль';
const regionalTypes=new Set(['Нефтегазоносная провинция','Угольный бассейн','Металлургическая база']);
const resourceTypes=new Set(['Нефтегазоносная провинция','Угольный бассейн','Месторождение железных руд']);
const sourceLink='https://www.openstreetmap.org/copyright';
const names={
 ru:{all:'Все объекты',filter:'Категория объектов',country:'Государства',city:'Столицы и экономические центры',resource:'Минеральные ресурсы',industry:'Промышленность и транспорт',related:'Столица и экономические центры',capital:'Столица',economic:'Экономический центр',noCities:'В исходном списке города не указаны.',cityCountry:'Государство',point:'Учебный ориентир, не граница района.',rail:'Линия показывает реальный маршрут Москва — Владивосток. Контур упрощён для учебного глобуса.',delhi:'В перечне указан Дели. Местоположение столицы относится к Нью-Дели.',pretoria:'В школьном перечне основной столичный ориентир ЮАР — Претория.',cape:'В перечне город показан как экономический центр; Кейптаун также является законодательной столицей ЮАР.',industryNote:'Город включён в общую группу центров химической и лесной промышленности; отдельная специализация в перечне не указана.',westSiberia:'Объект относится и к мировой, и к российской тематике; в каталоге показан один раз.',countryNote:'Учебная справка: указаны только города из перечня. Площадь, население и государственное устройство здесь не приводятся.'},
 be:{all:'Усе аб’екты',filter:'Катэгорыя аб’ектаў',country:'Дзяржавы',city:'Сталіцы і эканамічныя цэнтры',resource:'Мінеральныя рэсурсы',industry:'Прамысловасць і транспарт',related:'Сталіца і эканамічныя цэнтры',capital:'Сталіца',economic:'Эканамічны цэнтр',noCities:'У зыходным спісе гарады не пазначаны.',cityCountry:'Дзяржава',point:'Вучэбны арыенцір, не мяжа раёна.',rail:'Лінія паказвае рэальны маршрут Масква — Уладзівасток. Контур спрошчаны для вучэбнага глобуса.',delhi:'У пераліку пазначаны Дэлі. Месцазнаходжанне сталіцы адносіцца да Нью-Дэлі.',pretoria:'У школьным пераліку асноўны сталічны арыенцір ПАР — Прэторыя.',cape:'У пераліку горад паказаны як эканамічны цэнтр; Кейптаўн таксама з’яўляецца заканадаўчай сталіцай ПАР.',industryNote:'Горад уключаны ў агульную групу цэнтраў хімічнай і лясной прамысловасці; асобная спецыялізацыя не пазначана.',westSiberia:'Аб’ект адносіцца да сусветнай і расійскай тэматыкі; у каталогу паказаны адзін раз.',countryNote:'Вучэбная даведка: пазначаны толькі гарады з пераліку. Плошча, насельніцтва і дзяржаўны лад не прыводзяцца.'},
 en:{all:'All locations',filter:'Location category',country:'Countries',city:'Capitals and economic centres',resource:'Mineral resources',industry:'Industry and transport',related:'Capital and economic centres',capital:'Capital',economic:'Economic centre',noCities:'The source list does not specify any cities.',cityCountry:'Country',point:'Classroom reference point, not the regional boundary.',rail:'The line follows the actual Moscow–Vladivostok route, simplified for the classroom globe.',delhi:'The list gives Delhi. The national-capital marker is at New Delhi.',pretoria:'The school list uses Pretoria as South Africa’s primary capital reference.',cape:'The list includes Cape Town as an economic centre; it is also South Africa’s legislative capital.',industryNote:'The city belongs to the combined chemical and forest industries group; individual specialisation is not specified in the list.',westSiberia:'This location belongs to both world and Russia themes and is listed only once.',countryNote:'Classroom reference: only cities named in the school list are shown. Area, population and system of government are not included.'},
};
const railAnchors=[{lon:37.65679,lat:55.77754},{lon:104.2598,lat:52.283},{lon:131.88171,lat:43.11172}];
const capitalOverride={name:'Нью-Дели',be:'Нью-Дэлі',en:'New Delhi',lat:28.600023,lon:77.19998};
const wording=lang=>names[lang]||names.ru;
function type(name){
 if(name==='Государство')return 'country';
 if(name==='Столица')return 'capital';
 if(name==='Экономический центр')return 'economic';
 if(name==='Железнодорожная магистраль')return 'rail';
 if(name==='Морской порт')return 'port';
 if(resourceTypes.has(name))return 'resource';
 if(name==='Металлургическая база'||name==='Промышленный центр'||name.startsWith('Центр '))return 'industry';
 return '';
}
function groupFilter(o,filter){
 if(filter==='all')return true;
 const t=type(o.rawType||'');
 return filter==='city'?(t==='capital'||t==='economic'):filter==='industry'?['rail','port','industry'].includes(t):t===filter;
}
const cardFacts={
 ru:{rail:'Железнодорожная магистраль Москва — Владивосток.',delhi:'Столица Индии — Нью-Дели.',pretoria:'Претория — административная столица ЮАР.',cape:'Кейптаун — законодательная столица ЮАР.'},
 be:{rail:'Чыгуначная магістраль Масква — Уладзівасток.',delhi:'Сталіца Індыі — Нью-Дэлі.',pretoria:'Прэторыя — адміністрацыйная сталіца ПАР.',cape:'Кейптаўн — заканадаўчая сталіца ПАР.'},
 en:{rail:'Railway from Moscow to Vladivostok.',delhi:'New Delhi is the capital of India.',pretoria:'Pretoria is South Africa’s administrative capital.',cape:'Cape Town is South Africa’s legislative capital.'}
};
function description(o,lang){
 const d=cardFacts[lang]||cardFacts.ru,n=o.rawName;
 if(n===railway)return d.rail;
 if(n==='Дели')return d.delhi;
 if(n==='Претория')return d.pretoria;
 if(n==='Кейптаун')return d.cape;
 return '';
}
let route=null,pending=null;
function loadRoute(){
 if(route)return Promise.resolve(route);
 if(!pending)pending=fetch('./transsib-route.json').then(r=>{
  if(!r.ok)throw Error('Trans-Siberian layer '+r.status);return r.json();
 }).then(data=>{
  if(!Array.isArray(data)||!data[0]||data[0].length<100)throw Error('Trans-Siberian geometry missing');
  route=data;return route;
 }).catch(e=>{pending=null;throw e;});
 return pending;
}
function railwayPoints(){
 if(!route)return railAnchors;
 return route.flatMap(path=>path.filter((_,i)=>i===path.length-1||i%20===0).map(([lon,lat])=>({lon,lat})));
}
function links(profile,all,lang){
 if(!profile)return [];
 return profile.cities.flatMap(city=>{
  const o=all.find(q=>q.rawName===city.name);if(!o)return [];
  if(city.name==='Дели')return [{...o,role:city.role,name:capitalOverride[lang]||capitalOverride.name,lat:capitalOverride.lat,lon:capitalOverride.lon}];
  return [{...o,role:city.role}];
 });
}
function camera(points,w,h,fallback){
 if(points.length<2||!w||!h)return fallback;
 const sum=[0,0,0];
 for(const p of points){
  const ph=p.lat*rad,lo=p.lon*rad,c=Math.cos(ph);
  sum[0]+=c*Math.cos(lo);sum[1]+=c*Math.sin(lo);sum[2]+=Math.sin(ph);
 }
 const lon=Math.atan2(sum[1],sum[0]),lat=Math.atan2(sum[2],Math.hypot(sum[0],sum[1]));
 let x=0,y=0;
 for(const p of points){
  const phi=p.lat*rad,d=p.lon*rad-lon,c=Math.cos(phi);
  x=Math.max(x,Math.abs(c*Math.sin(d)));
  y=Math.max(y,Math.abs(Math.cos(lat)*Math.sin(phi)-Math.sin(lat)*c*Math.cos(d)));
 }
 const r=Math.min(w,h)*.445;
 return {lat,lon,zoom:Math.min(fallback.zoom,w*.31/(r*Math.max(x,1e-8)),h*.25/(r*Math.max(y,1e-8)))};
}
function drawRoute(ctx,project){
 if(!route)return false;
 ctx.save();ctx.beginPath();
 let drawn=false;
 for(const path of route){
  let started=false;
  for(const [lon,lat] of path){
   const p=project(lat*rad,lon*rad);
   if(p.vis<=.025){started=false;continue;}
   if(started){ctx.lineTo(p.x,p.y);drawn=true;}else{ctx.moveTo(p.x,p.y);started=true;}
  }
 }
 if(drawn){
  ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#20324d';ctx.stroke();
  ctx.lineWidth=3.6;ctx.strokeStyle='#ffd494';ctx.stroke();
 }
 ctx.restore();return drawn;
}
const palette={country:'#ffd38a',capital:'#fff2b0',economic:'#90dcff',rail:'#ffd494',port:'#77dce8',resource:'#b8d985',industry:'#f0b5ff'};
function colors(role){return palette[role]||'#63e8d4';}
function drawLinks(ctx,state,cityPoints,project,w,h){
 const list=[{...state,role:'country'},...cityPoints].sort((a,b)=>
  ['country','capital','economic'].indexOf(a.role)-['country','capital','economic'].indexOf(b.role));
 const points=list.map(o=>({o,p:project(o.lat*rad,o.lon*rad)})).filter(({p})=>p.vis>.04&&p.x>=5&&p.x<=w-5&&p.y>=5&&p.y<=h-5);
 const occupied=[];
 const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 ctx.save();ctx.font='700 12px system-ui,"Segoe UI",sans-serif';ctx.textBaseline='middle';
 for(const {o,p} of points){
  ctx.beginPath();ctx.arc(p.x,p.y,o.role==='country'?7:o.role==='capital'?5.6:4,0,2*Math.PI);
  ctx.fillStyle=colors(o.role);ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#112941';ctx.stroke();
  if(o.role==='capital'){ctx.beginPath();ctx.arc(p.x,p.y,2.1,0,2*Math.PI);ctx.fillStyle='#9e4f0e';ctx.fill();}
 }
 const placed=[];
 for(const {o,p} of points){
  let label=o.name,limit=Math.min(w-20,230);
  while(ctx.measureText(label).width+14>limit&&label.length>4)label=label.slice(0,-2).replace(/…$/,'')+'…';
  const ww=ctx.measureText(label).width+14,hh=23;
  const candidates=[[p.x+10,p.y-hh-5],[p.x+10,p.y+7],[p.x-ww-10,p.y-hh-5],[p.x-ww-10,p.y+7],[p.x-ww/2,p.y-hh-11],[p.x-ww/2,p.y+12]];
  for(const [x,y] of candidates){
   const box={x,y,w:ww,h:hh};
   if(x<3||y<3||x+ww>w-3||y+hh>h-3||occupied.some(b=>overlaps(b,box))
      ||points.some(({p:q})=>q.x>x-4&&q.x<x+ww+4&&q.y>y-4&&q.y<y+hh+4))continue;
   ctx.fillStyle='#092642';ctx.strokeStyle=colors(o.role);ctx.lineWidth=1;
   ctx.beginPath();ctx.roundRect(x,y,ww,hh,5);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillText(label,x+7,y+hh/2);
   occupied.push(box);placed.push(o.name);break;
  }
 }
 ctx.restore();return placed;
}
window.GLOBE_GRADE8_MAP={railway,sourceLink,wording,type,groupFilter,description,loadRoute,railwayPoints,links,camera,colors,drawRoute,drawLinks,regionalTypes};
})();
