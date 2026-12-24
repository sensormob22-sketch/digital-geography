import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const checks=[
 ['SRC:FAO:WHEAT:2024','Китай'],
 ['SRC:BGS:AL:2024','Китай'],
 ['SRC:USGS:BAUXITE:2025','Китай'],
 ['SRC:USGS:BAUXITE:2025','Гвинея'],
 ['SRC:EI:2024','Россия'],
 ['SRC:HYDRO:2025','ГЭС «Три ущелья»'],
 ['SRC:PRIS:NET:2026','АЭС «Брюс»'],
 ['SRC:UN:DENSITY:2025','Сингапур'],
 ['SRC:PEW:BUDDHIST:2020','Камбоджа'],
 ['SRC:UNESCO:HERITAGE','Мирский замок'],
 ['SRC:INDUSTRIAL:CITY','Дуйсбург'],
 ['SRC:DENSITY:REGION:2020','Префектура Токио'],
 ['SRC:DENSITY:REGION:2011','Бихар'],
 ['SRC:DENSITY:REGION:2020','Нью-Джерси'],
 ['SRC:DENSITY:REGION:2020','Аляска'],
 ['SRC:DENSITY:REGION:2021','Нунавут'],
 ['SRC:DENSITY:REGION:2018','Северная территория']
];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const c=await b.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE_ERROR',e.stack)});
   await c.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   await p.goto(a.base+'/globus/index.html?grade=8&lang='+lang);
   await p.waitForFunction(()=>window.GLOBE_PROGRAM_NOMENCLATURE?.[8]&&document.querySelector('#groups button.place'));
   await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);
   for(const [code,n] of checks){
    console.log('SELECT',lang,code,n);
    const row=await p.evaluate(([code,n,lang])=>{
      const program=window.GLOBE_PROGRAM_NOMENCLATURE;
      for(const [group,[,items]] of program[8].entries())for(const [i,r] of items.split(';').entries()){
       const v=r.split('|');if(v[0]===n&&v[4]===code)return {id:group+'-'+i,card:program.card(n,code,lang),name:window.GLOBE_TRANSLATIONS.name(n,lang),type:v[3]};
      }throw Error('Missing thematic occurrence '+n+' '+code);
    },[code,n,lang]);
    const button=p.locator('#groups button[data-obj="'+row.id+'"]');
    const g=button.locator('xpath=ancestor::details').first();if(await g.getAttribute('open')===null)await g.locator('summary').click();
    await button.click();
    assert((await p.locator('#factName').textContent()).startsWith(row.name));
    if(code==='SRC:UNESCO:HERITAGE'||code==='SRC:INDUSTRIAL:CITY'){
      assert(await p.locator('#factProgram').isHidden());
      assert.equal(await p.locator('#factDescription').textContent(),row.card.description);
      assert.equal(await p.locator('#factExtra a').getAttribute('href'),row.card.url);
    }else{
      assert.equal(await p.locator('#factProgram dt').textContent(),row.card.label);
      assert.equal(await p.locator('#factProgram dd').textContent(),row.card.formatted);
      assert(await p.locator('#factProgram').isVisible());
    }
    try{await p.waitForFunction(()=>document.getElementById('stage').dataset.flight==='done',null,{timeout:30000});}catch(e){console.error(await p.locator('#stage').evaluate(el=>({flight:el.dataset.flight,history:el.dataset.flightHistory,zoom:el.dataset.zoom,geodata:document.documentElement.dataset.geodata,status:document.getElementById('status').textContent})));throw e;}
    assert.equal(await p.locator('#stage').getAttribute('data-catalog-pins'),JSON.stringify([n]));
    if(code.startsWith('SRC:DENSITY:REGION:')){
     assert.equal(await p.locator('#stage').getAttribute('data-density-outline'),n);
     assert.equal(await p.locator('#factExtra a').getAttribute('href'),row.card.url);
     assert(await p.locator('#grade8MapFlag').isHidden());
    }else assert.equal(await p.locator('#stage').getAttribute('data-density-outline'),'');
    if(row.type==='Государство'||code==='SRC:INDUSTRIAL:CITY'){
     assert.equal(await p.locator('#stage').getAttribute('data-grade8-labels'),'[]');
     assert(await p.locator('#grade8MapFlag').isVisible(),n+' national flag missing');
    }
   }
   await p.locator('#grade8Filter').selectOption('density');
   assert.equal(await p.locator('#groups button.place').count(),6);
   await p.locator('#grade8Filter').selectOption('heritage');
   assert.equal(await p.locator('#groups button.place').count(),7);
   assert.deepEqual(errors,[]);
   console.log('CURRICULUM135_GRADE8_OK',lang,width,offline);
  }finally{await c.close()}
 }
}finally{await b.close();await a.close()}
