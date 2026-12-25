import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const cases=[
 ['Япония','jp','392','Токио'],['Армения','am','051','Ереван'],['Дания','dk','208','Копенгаген'],
 ['Алжир','dz','012'],['Новая Зеландия','nz','554','Веллингтон'],
 ['Мумбаи','in','356'],['Лиссабон','pt','620'],['Сидней','au','036'],['Мельбурн','au','036'],
 ['Александрия','eg','818'],['Кейптаун','za','710'],['Рио-де-Жанейро','br','076'],
 ['Торонто','ca','124'],['Сан-Франциско','us','840'],['Турин','it','380'],['Генуя','it','380'],['Милан','it','380'],
];
// Independent expectation for every explicitly catalogued capital, not a
// re-use of the country link lookup that drives production markers.
const capitals=[
 ['Лондон','gb','826'],['Осло','no','578'],['Стокгольм','se','752'],['Копенгаген','dk','208'],
 ['Хельсинки','fi','246'],['Вильнюс','lt','440'],['Рига','lv','428'],['Таллин','ee','233'],
 ['Берлин','de','276'],['Париж','fr','250'],['Лиссабон','pt','620'],['Мадрид','es','724'],
 ['Рим','it','380'],['Афины','gr','300'],['Варшава','pl','616'],['Киев','ua','804'],
 ['Токио','jp','392'],['Пекин','cn','156'],['Дели','in','356'],['Астана','kz','398'],
 ['Ташкент','uz','860'],['Ашхабад','tm','795'],['Душанбе','tj','762'],['Бишкек','kg','417'],
 ['Тбилиси','ge','268'],['Ереван','am','051'],['Баку','az','031'],
 ['Оттава','ca','124'],['Мехико','mx','484'],['Вашингтон','us','840'],
 ['Буэнос-Айрес','ar','032'],['Бразилиа','br','076'],['Богота','co','170'],['Лима','pe','604'],
 ['Сантьяго','cl','152'],['Канберра','au','036'],['Каир','eg','818'],['Веллингтон','nz','554'],
 ['Претория','za','710'],['Москва','ru','643'],
];
const minsk=[['Минск','by','112']];
async function audit(context,base,mobile,offline,lang,grade,expected){
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(60_000);
 if(offline){
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/world-50m.json',location.href))));
  await context.setOffline(true);
 }
 await page.goto(base+'/globus/index.html?grade='+grade+'&lang='+lang,{waitUntil:'domcontentloaded'});
 await page.locator('.place').first().waitFor({state:'attached'});
 const catalogue=await page.evaluate(([grade,lang])=>{
  const raw=window.GLOBE_CATALOG, program=window.GLOBE_PROGRAM_NOMENCLATURE;
  const groups=program[grade]||raw[grade];
  const objects=groups.flatMap(([,items])=>items.split(';').map(item=>item.split('|')));
  const occurrences=groups.flatMap(([group,items],i)=>items.split(';').map((item,j)=>{
   const [name,,,type]=item.split('|');
   return {name,type,group:group.split('|')[0],id:i+'-'+j};
  }));
  return {occurrences,capitalGrades:[6,7,8,9,10,11].filter(key=>(program[key]||raw[key]||[]).some(([,list])=>list.split(';').some(line=>line.split('|')[3]==='Столица'))),
   capitals:objects.filter(o=>o[3]==='Столица').map(o=>o[0]).sort(),
   labels:Object.fromEntries(objects.map(o=>[o[0],window.GLOBE_TRANSLATIONS.name(o[0],lang)]))};
 },[grade,lang]);
 assert.deepEqual(catalogue.capitalGrades,[8,9]);
 assert.deepEqual(catalogue.capitals,(grade===8?capitals:minsk).map(([name])=>name).sort());

 // Independent containment against the bundled Natural Earth source. Decode
 // topology into GeoJSON directly instead of calling the rendering algorithm.
 const lands=await page.evaluate(async()=>{
  const topology=await (await fetch('./world-50m.json')).json();
  const arcs=topology.arcs.map(arc=>{
   let x=0,y=0;
   return arc.map(([dx,dy])=>[(x+=dx)*topology.transform.scale[0]+topology.transform.translate[0],
    (y+=dy)*topology.transform.scale[1]+topology.transform.translate[1]]);
  });
  const polygon=rings=>rings.map(ids=>ids.flatMap(i=>i<0?arcs[~i].slice().reverse():arcs[i]));
  const countries={};
  for(const g of topology.objects.countries.geometries){
   if(!g.id||!g.arcs)continue;
   (countries[g.id]??={type:'MultiPolygon',coordinates:[]}).coordinates.push(...(g.type==='Polygon'?[g.arcs]:g.arcs).map(polygon));
  }
  return countries;
 });
 const flag=page.locator('#grade8MapFlag');
 assert(!await flag.isVisible());
 const hit=el=>mobile?el.tap():el.click();
 async function select(name){
  // The same country can deliberately appear in several curriculum themes.
  // Country-profile cases target the sovereign-state list; capital and
  // economic-centre cases target their specific object type, not a thematic duplicate.
  const countryCase=cases.slice(0,5).some(([country])=>country===name);
  const candidates=catalogue.occurrences.filter(o=>o.name===name&&
   (countryCase?o.group==='Государства'&&o.type==='Государство':
    o.type==='Столица'||o.type==='Экономический центр'));
  assert.equal(candidates.length,1,'Unique intended catalogue occurrence: '+name);
  const button=page.locator('.place[data-obj="'+candidates[0].id+'"]');
  assert.equal(await button.locator('strong').textContent(),catalogue.labels[name]);
  for(const group of await button.locator('xpath=ancestor::details').all())
   if(await group.getAttribute('open')===null)await hit(group.locator(':scope > summary'));
  await hit(button);
  await page.locator('#stage[data-flight=done]').waitFor();
 }
 for(const [name,iso,id,capital] of expected){
  await select(name);
  await page.waitForFunction(iso=>{
   const flag=document.querySelector('#grade8MapFlag');
   return !flag.hidden&&flag.dataset.iso===iso&&flag.complete&&flag.naturalWidth>0;
  },iso).catch(cause=>{throw new Error('Flag did not render for '+name+' ('+iso+')',{cause});});
  const marker=await flag.evaluate((el,country)=>{
   const a=el.getBoundingClientRect(),hood=document.querySelector('#stage').getBoundingClientRect();
   const b=document.querySelector('#selected').getBoundingClientRect();
   const p=[+el.dataset.lon,+el.dataset.lat];
   // d3's spherical containment expects clockwise shells. Natural Earth data
   // use mixed orientation across distributions, so normalize GeoJSON first.
   const geo=window.GlobeGeodesy;
   const cleaned={...country,coordinates:country.coordinates.map(rings=>{
    const area=geo.geoArea({type:'Polygon',coordinates:rings});
    return area>2*Math.PI?rings.map(r=>r.toReversed()):rings;
   })};
   return {size:[a.width,a.height],inside:geo.geoContains(cleaned,p),coords:p,
    stage:a.left>hood.left&&a.right<hood.right&&a.top>hood.top&&a.bottom<hood.bottom,
    hud:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom,
    labels:JSON.parse(document.querySelector('#stage').dataset.grade8Labels),active:document.querySelector('#stage').dataset.markerLabel};
  },lands[id]);
  assert.deepEqual(marker.size,[28,21],name);
  assert(marker.inside&&marker.stage&&!marker.hud,name+' '+JSON.stringify(marker));
  if(capital){assert.deepEqual(marker.labels,[]);assert(marker.active.startsWith(catalogue.labels[name]),marker.active);}
 }
 await hit(page.locator('#factClose'));
 assert(!await flag.isVisible());
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('Globe flags:',grade,lang,expected.length,mobile?'phone':'desktop',offline?'offline':'online');
}
const dist=process.argv[2]||'dist';
const app=await twoBuildServer(dist,dist),browser=await chromium.launch();
try{
 // The globe decodes a large relief texture even in political view.
 // Run browser contexts serially so CI does not crash Chromium renderers.
 const testCase=process.env.GLOBE_QA_CASE;
 const configs=testCase?[testCase.split('-')]:[['ru','1365','online'],['ru','390','online'],['ru','1365','offline'],['ru','390','offline']];
 for(const [lang,width,network] of configs){
  const mobile=width==='390',offline=network==='offline';
  const context=await browser.newContext({viewport:{width:mobile?390:1365,height:mobile?844:900},isMobile:mobile,
   hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  await context.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:app.base});
  try{
   await audit(context,app.base,mobile,offline,lang,8,capitals);
   await audit(context,app.base,mobile,offline,lang,9,minsk);
   if(lang==='ru')await audit(context,app.base,mobile,offline,lang,8,cases);
  }
  finally{await context.close();}
 }
}finally{await browser.close();await app.close();}
