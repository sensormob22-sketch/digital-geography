import assert from 'node:assert/strict';

export async function auditCountryProfiles(browser,base){
 for(const [lang,width,capital,currency] of [['ru',1365,'Токио','JPY'],['be',390,'Токіа','JPY'],['en',390,'Tokyo','JPY']]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  try{
   if(width===390){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/country-profile-data.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/8');
   const frame=page.frameLocator('iframe#geographyGlobe');
   async function pick(name,search=true){
    const show=await frame.locator('html').evaluate((el,n)=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(n,el.lang),name);
    if(search)await frame.locator('#search').fill(show);
    const item=frame.locator('button.place').filter({has:frame.getByText(show,{exact:true})}).first();
    const group=item.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await item.click();
    assert.equal(await frame.locator('#factName').textContent(),show);
   }
   async function titleOnTop(){
    const t=await frame.locator('#selected').evaluate(el=>{
     const view=el.ownerDocument.defaultView,style=view.getComputedStyle(el);
     const stack=[...el.parentElement.querySelectorAll('canvas,.zoom')].map(t=>Number(view.getComputedStyle(t).zIndex)||0);
     return {max:Math.max(...stack),z:Number(style.zIndex),pointerEvents:style.pointerEvents};
    });
    assert(t.z>t.max&&t.pointerEvents==='none','Selected title card must stay above all map layers and permit gestures');
   }
   await frame.locator('#grade8Filter').selectOption('country');
   await pick('Япония');
   const rows=frame.locator('#factMeta dd');
   assert.equal(await rows.count(),6);
   assert.equal(await rows.nth(0).textContent(),capital);
   assert.match(await rows.nth(1).textContent(),/(?:км²|km²)/);
   assert.match(await rows.nth(2).textContent(),/2025/);
   assert.match(await rows.nth(5).textContent(),new RegExp(currency));
   assert(await frame.locator('#factExtra [data-g8-linked="Токио"]').count(),'Grade 8 capital link must remain');
   assert.equal(await frame.locator('#factPanel a[href]').count(),0);
   await titleOnTop();
   if(lang==='en'){
    await page.goto(base+'/#nomenclature/10');
    await page.locator('iframe#geographyGlobe[src*="grade=10"]').waitFor({state:'attached'});
    await pick('Лесото');
    await frame.locator('#factIcon img[src$="/ls.svg"]').evaluate(img=>img.decode());
    assert.match(await frame.locator('#factKind').textContent(),/Spatial form of a state/);
    assert.deepEqual(await rows.allTextContents(),['Maseru','30,355 km²','2,363,325 (2025)','Parliamentary monarchy','Unitary state','Lesotho Loti (LSL), South African Rand (ZAR)']);
    assert(!/Sources/.test(await frame.locator('#factFootnote').textContent()));
    assert.equal(await frame.locator('#factPanel [href*="worldbank"], #factPanel [href*="centralbank"]').count(),0);
    await frame.locator('#countryMapFlag[data-iso="ls"]:not([hidden]) img').evaluate(img=>img.decode());
    await pick('Ватикан');
    assert.equal(await rows.count(),6);
    assert.equal(await rows.nth(1).textContent(),'0.44 km²');
    assert.match(await rows.nth(5).textContent(),/EUR/);
    await titleOnTop();
   }
   if(lang==='ru'){
    await page.goto(base+'/#nomenclature/7');
    await page.locator('iframe#geographyGlobe[src*="grade=7"]').waitFor({state:'attached'});
    await pick('Килиманджаро');
    assert.equal(await frame.locator('#factExtra .country-profile-sources').count(),0);
    await titleOnTop();
   }
   assert.deepEqual(errors,[]);
   console.log('COUNTRY_PROFILE_OK',lang,width,width===390?'offline':'online');
  }finally{await context.close();}
 }
}
