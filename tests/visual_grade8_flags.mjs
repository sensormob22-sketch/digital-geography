import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const cases=[
 ['Япония','jp','392','Токио'],['Армения','am','051','Ереван'],['Дания','dk','208','Копенгаген'],
 ['Алжир','dz','012'],['Новая Зеландия','nz','554','Веллингтон'],
 ['Мумбаи','in','356'],['Лиссабон','pt','620'],['Сидней','au','036'],['Мельбурн','au','036'],
 ['Александрия','eg','818'],['Кейптаун','za','710'],['Рио-де-Жанейро','br','076'],
 ['Торонто','ca','124'],['Сан-Франциско','us','840'],
];
async function audit(context,base,mobile,offline){
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(60_000);
 if(offline){
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/world-50m.json',location.href))));
  await context.setOffline(true);
 }
 await page.goto(base+'/globus/index.html?grade=8&lang=ru',{waitUntil:'domcontentloaded'});
 await page.locator('.place').first().waitFor({state:'attached'});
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
  const button=page.locator('.place').filter({has:page.getByText(name,{exact:true})});
  const group=button.locator('xpath=ancestor::details[1]');
  if(await group.getAttribute('open')===null)await hit(group.locator('summary'));
  await hit(button);
  await page.locator('#stage[data-flight=done]').waitFor();
 }
 for(const [name,iso,id,capital] of cases){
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
    labels:JSON.parse(document.querySelector('#stage').dataset.grade8Labels)};
  },lands[id]);
  assert.deepEqual(marker.size,[28,21],name);
  assert(marker.inside&&marker.stage&&!marker.hud,name+' '+JSON.stringify(marker));
  if(capital)assert(marker.labels.includes(name)&&marker.labels.includes(capital),marker.labels.join(', '));
 }
 await hit(page.locator('#factClose'));
 assert(!await flag.isVisible());
 assert.deepEqual(errors,[]);
 console.log('Grade 8 sovereign flags:',cases.length,mobile?'phone':'desktop',offline?'offline':'online');
}
const dist=process.argv[2]||'dist';
const app=await twoBuildServer(dist,dist),browser=await chromium.launch();
try{
 const results=await Promise.allSettled([[false,false],[true,false],[false,true],[true,true]].map(async([mobile,offline])=>{
  const context=await browser.newContext({viewport:{width:mobile?390:1365,height:mobile?844:900},isMobile:mobile,
   hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{await audit(context,app.base,mobile,offline);}
  finally{await context.close();}
 }));
 const errors=results.flatMap(r=>r.status==='rejected'?[r.reason]:[]);
 if(errors.length)throw new AggregateError(errors);
}finally{await browser.close();await app.close();}
