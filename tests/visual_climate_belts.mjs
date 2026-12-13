import assert from 'node:assert/strict';
import path from 'node:path';

export async function auditClimateBelts(browser,base,out){
 const ids=['1',...[2,3,4,5,6,7].flatMap(n=>[n+'n',n+'s'])];
 for(const [lang,width,offline] of [['ru',1365,false],['be',390,false],['en',390,true]]){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,
   hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
   await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const f of ['climate-belts.json','climate-belts.js','climate-belt-facts.js'])
     assert(await page.evaluate(async p=>Boolean(await caches.match(new URL('globus/'+p,location.href))),f),f);
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/7');
   const globe=page.frameLocator('iframe#geographyGlobe'),panel=globe.locator('#climateBeltsPanel');
   const stage=globe.locator('#stage'),toggle=globe.locator('#climateBeltsToggle'),fact=globe.locator('#factPanel');
   await panel.waitFor();assert(!await toggle.isChecked());
   await panel.locator('summary').click();await toggle.check();
   const enabled=globe.locator('#climateBeltsControls[data-active="true"]');
   await enabled.waitFor();
   assert.equal(await enabled.locator('button[data-climate-belt]').count(),13);
   for(const id of ids){
    const button=enabled.locator('button[data-climate-belt="'+id+'"]');
    const name=(await button.innerText()).trim();
    await button.click();
    const selected=globe.locator('#stage[data-selected-climate-belt="'+id+'"][data-flight="done"]');
    await selected.waitFor();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal((await fact.locator('#factName').innerText()).trim(),name);
    assert.equal(await selected.getAttribute('data-marker-label'),name);
    const card=await fact.locator('#factMeta').innerText();
    assert(card.length>100,'Missing climate characteristics');
    assert.match(await fact.locator('#factExtra a').getAttribute('href'),/#page=\d+$/);
    if(id==='5s'&&out)await page.screenshot({path:path.join(out,'grade7_climate_'+lang+'.png')});
    await fact.locator('#factClose').click();
    await globe.locator('#stage[data-selected-climate-belt=""]').waitFor();
    const box=await stage.boundingBox();
    if(mobile)await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    else await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await selected.waitFor();
    assert.equal((await fact.locator('#factName').innerText()).trim(),name);
    assert.equal(await fact.locator('#factMeta').innerText(),card);
    console.log('CLIMATE_BELT_SELECTION_OK',id,lang,width,offline?'offline':'online');
   }
   await toggle.uncheck();
   await globe.locator('#stage[data-selected-climate-belt=""]').waitFor();
   assert(!await fact.isVisible());
   await toggle.check();await enabled.waitFor();
   await globe.locator('#gradeButtons [data-grade="10"]').click();
   assert(!await panel.isVisible(),'Hide climate controls on the political globe');
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
}
