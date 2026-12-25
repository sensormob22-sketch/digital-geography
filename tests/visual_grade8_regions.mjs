import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const names={ru:['Африка','Австралия и Океания','Антарктида','Южная Америка','Северная Америка','Евразия'],be:['Афрыка','Аўстралія і Акіянія','Антарктыда','Паўднёвая Амерыка','Паўночная Амерыка','Еўразія'],en:['Africa','Australia and Oceania','Antarctica','South America','North America','Eurasia']};
const cases=[['Мыс Альмади',1000,0],['Река Муррей',1001,2],['Станция «Восток»',1002,3],['Аконкагуа',1003,1],['Река Маккензи',1004,2],['Лондон',1005,4]];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   // Simulate slow loading of the unrelated Belarus boundaries during a real
   // pointer click on a nested regional list. Rebuilding the list between
   // pointerdown and pointerup loses that click and can leave the row hidden.
   let releaseContours;
   if(!mobile&&!offline){
    const gate=new Promise(resolve=>{releaseContours=resolve});
    await c.route('**/protected-belarus-osm.json',async route=>{await gate;await route.continue()});
   }
   await p.goto(a.base+'/globus/index.html?grade=8');
   await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);
   const idList=await p.evaluate(()=>window.GLOBE_PROGRAM_NOMENCLATURE[8].flatMap(([,items],i)=>items.split(';').map((entry,j)=>i+'-'+j)).sort());
   assert.deepEqual(await p.locator('#groups button[data-obj]').evaluateAll(els=>els.map(e=>e.dataset.obj).sort()),idList,'No lost or duplicated entries');
   const region=p.locator('#groups > details[data-id^="100"]');
   assert.deepEqual(await region.locator(':scope > summary').allTextContents(),names[lang]);
   if(releaseContours){
    const africa=region.first();await africa.locator(':scope > summary').click();
    const firstSection=africa.locator('.regional-section').first();
    const summary=firstSection.locator(':scope > summary');
    await summary.scrollIntoViewIfNeeded();
    const box=await summary.boundingBox();assert(box);
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
    releaseContours();
    await p.waitForFunction(()=>Number(document.documentElement.dataset.protectedContours)>0);
    await p.mouse.up();
    assert(await firstSection.evaluate(e=>e.open),'Late boundary data must preserve a pointer click on a nested section');
    assert(await firstSection.locator('button[data-obj]').first().isVisible());
   }
   for(const [name,id,section] of cases){
    const parent=p.locator('#groups > details[data-id="'+id+'"]');
    assert(await parent.count());
    if(await parent.getAttribute('open')===null)await parent.locator(':scope > summary').click();
    const sub=parent.locator('.regional-section[data-region-section="'+section+'"]');
    assert(await sub.count());if(await sub.getAttribute('open')===null)await sub.locator(':scope > summary').click();
    const local=await p.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    const button=sub.locator('button[data-obj]').filter({has:p.getByText(local,{exact:true})});
    assert.equal(await button.count(),1,name);
    await (mobile?button.tap():button.click());
    await p.locator('#stage[data-flight="done"]').waitFor();assert.equal(await p.locator('#factName').textContent(),local);
    assert(await parent.evaluate(e=>e.open));assert(await sub.evaluate(e=>e.open));
    assert.equal(await p.locator('#groups > details[open]').count(),1);
   }
   await p.locator('#search').fill(await p.evaluate(l=>window.GLOBE_TRANSLATIONS.name('Река Муррей',l),lang));
   const found=p.locator('#groups button[data-obj]');assert.equal(await found.count(),1);
   assert(await found.isVisible());await p.locator('#search').fill('');
   await p.locator('#grade8Filter').selectOption('country');
   assert.equal(await p.locator('#groups button[data-obj]').count(),135);
   assert.equal(await region.count(),0);
   await p.locator('#grade8Filter').selectOption('all');
   assert.equal(await p.locator('#groups button[data-obj]').count(),idList.length);
   assert.equal(await region.count(),6);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4));
   assert.deepEqual(errors,[]);
   console.log('GRADE8_REGIONAL_BROWSER',lang,width,offline?'offline':'online');
  }finally{await c.close();}
 }
}finally{await browser.close();await a.close();}
