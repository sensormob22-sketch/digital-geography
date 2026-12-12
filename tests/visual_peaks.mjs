import assert from 'node:assert/strict';

export async function auditMountainPeaks(browser,base){
 const cases=[
  {width:1365,grade:6,lang:'ru',peak:'Джомолунгма (Эверест)',type:'Горная вершина'},
  {width:390,grade:9,lang:'be',peak:'Гара Дзяржынская',type:'Горная вяршыня'},
  {width:390,grade:9,lang:'en',peak:'Dzyarzhynskaya Hill',type:'Mountain peak'}
 ];
 for(const {width,grade,lang,peak,type} of cases){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile});
  await context.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
  const page=await context.newPage();
  try{
   if(mobile){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/objects.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/'+grade);
   const globe=page.frameLocator('iframe#geographyGlobe');
   await globe.locator('#search').fill(peak);
   const row=globe.locator('#groups button.place').filter({has:globe.getByText(peak,{exact:true})});
   const group=row.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   assert.equal(await row.locator('small').textContent(),type);
   if(grade===9){
    const legend=globe.locator('#legendPanel'),summary=legend.locator('summary');
    if(await legend.getAttribute('open')===null)await summary.click();
    await globe.locator('#byLayer-relief').uncheck();
    await summary.click();
   }
   await row.click();
   assert.equal(await globe.locator('#factName').textContent(),peak);
   assert.equal(await globe.locator('#factKind').textContent(),type);
   assert.equal(await globe.locator('#selectedKind').textContent(),type);
   await globe.locator('#stage[data-flight="done"]').waitFor({timeout:20000});
   if(grade===9){
    assert(await globe.locator('#byLayer-relief').isChecked());
    assert.match(await globe.locator('#factDescription').textContent(),/345/);
   }
   console.log('MOUNTAIN_PEAK_OK',grade,lang,mobile?'offline mobile':'desktop');
  }finally{await context.close();}
 }
}
