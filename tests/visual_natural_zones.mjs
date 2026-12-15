import assert from 'node:assert/strict';
import path from 'node:path';

export async function auditNaturalZones(browser,base,out){
 const cases=[
  ['ru',1365,false,'Природные зоны мира','Влажные экваториальные леса','Физический глобус'],
  ['be',390,false,'Прыродныя зоны свету','Вільготныя экватарыяльныя лясы','Фізічны глобус'],
  ['en',390,true,'Natural zones of the world','Equatorial rainforests','Physical globe']
 ];
 for(const [lang,width,offline,heading,rainforest,basemap] of cases){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const page=await context.newPage(),error=[];
   page.on('pageerror',e=>error.push(e.message));
   await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const file of ['natural-zones.json','natural-zones.js'])assert(await page.evaluate(async file=>!!await caches.match(new URL('globus/'+file,location.href)),file));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/7');
   const frame=page.frameLocator('#geographyGlobe'),stage=frame.locator('#stage');
   await frame.locator('#stage[data-natural-zones-status="ready"]').waitFor();
   const idle=()=>frame.locator('#stage[data-natural-zone-visible="false"][data-selected-natural-zone=""][data-tectonic-features="0"]').waitFor();
   await idle();
   assert.equal(await frame.locator('#mapMode').textContent(),basemap);
   const group=frame.locator('#groups details').filter({has:frame.getByText(heading,{exact:true})});
   await group.locator('summary').click();
   await idle();
   assert.equal(await group.locator('button[data-obj^="natural-zone-"]').count(),11);
   for(const id of [1,11]){
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await group.locator('[data-obj="natural-zone-'+id+'"]').click();
    await frame.locator('#stage[data-flight="done"][data-natural-zone-visible="true"][data-tectonic-features="0"][data-selected-natural-zone="'+id+'"]').waitFor();
    assert.equal(await frame.locator('#mapMode').textContent(),basemap);
    assert.equal(await frame.locator('#factMeta dd').count(),5);
    assert(await frame.locator('#selectedCoords').evaluate(node=>node.hidden));
    assert.equal(await stage.getAttribute('data-marker-label'),await frame.locator('#factName').textContent());
    if(id===1){
     assert.equal(await frame.locator('#factName').textContent(),rainforest);
     if(out)await page.locator('#geographyGlobe').screenshot({path:path.join(out,'grade7_natural_zone_'+lang+'_'+width+(offline?'_offline':'')+'.png')});
     await frame.locator('#factClose').click();
    }else{
     await frame.locator('#reset').click();
    }
    await idle();
    await frame.locator('#factPanel[hidden]').waitFor({state:'attached'});
   }
   assert.deepEqual(error,[]);
   console.log('GRADE7_NATURAL_ZONES_OK',lang,width,offline?'offline':'online');
  }finally{await context.close();}
 }
}
