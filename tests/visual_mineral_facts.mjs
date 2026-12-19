import assert from 'node:assert/strict';

export async function auditMineralFacts(browser,base){
 const locales={
  ru:{countries:'Страны в пределах района',hamersley:'Австралия',iron:'Запасы железной руды',africa:'Страны в изученных частях района'},
  be:{countries:'Краіны ў межах раёна',hamersley:'Аўстралія',iron:'Запасы жалезнай руды',africa:'Краіны ў вывучаных частках раёна'},
  en:{countries:'Countries within the region',hamersley:'Australia',iron:'Iron ore reserves',africa:'Countries in assessed parts of the region'}
 };
 for(const [lang,width] of [['ru',1365],['be',390],['en',390]]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const expected=locales[lang];
  try{
   if(width===390){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/grade8-mineral-facts.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/8');
   const frame=page.frameLocator('iframe#geographyGlobe');
   const stage=frame.locator('#stage');
   await frame.locator('#legendPanel > summary').click();
   const legend=frame.locator('#globalMineralLegend');
   assert.equal(await legend.locator('img').count(),0,'Mineral legend must be absent at default Grade 8 view');
   await frame.locator('#legendPanel > summary').click();
   const marker=async(name,keys)=>{
    await frame.locator('#stage[data-flight="done"][data-global-minerals*="'+name+'"]').waitFor({timeout:20000});
    const marks=JSON.parse(await stage.getAttribute('data-global-minerals'));
    assert.deepEqual(marks[name],keys,name+' marker combination');
   };
   await frame.locator('#grade8Filter').selectOption('resource');
   const pick=async raw=>{
    const translation=await frame.locator('html').evaluate((el,n)=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(n,el.lang),raw);
    await frame.locator('#search').fill(translation);
    const item=frame.locator('button.place').filter({has:frame.getByText(translation,{exact:true})});
    const group=item.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await item.click();
    assert.equal(await frame.locator('#factName').textContent(),translation);
   };
   await pick('Хамерсли');
   await frame.locator('#legendPanel > summary').click();
   assert.equal(await legend.locator('img').count(),6);
   assert.equal(await legend.locator('a').count(),0,'Mineral-symbol source link belongs in documentation');
   assert(await legend.locator('[data-mineral-key="oil"] img').isVisible());
   assert(await legend.locator('[data-mineral-key="gas"] img').isVisible());
   await frame.locator('#legendPanel > summary').click();
   assert(await frame.locator('#factMeta').getByText(expected.countries,{exact:true}).isVisible());
   assert(await frame.locator('#factMeta').getByText(new RegExp('^'+expected.hamersley)).isVisible());
   await marker('Хамерсли',['iron-ore']);
   const metrics=frame.locator('#factMeta');
   assert(await metrics.getByText(expected.iron,{exact:true}).isVisible());
   assert.match(await metrics.innerText(),/2025.*Rio Tinto/);
   assert((await frame.locator('#factMeta a[href]').count())>=1);
   await frame.locator('#factClose').click();
   await pick('Западно-Африканская нефтегазоносная провинция');
   assert(await frame.locator('#factMeta').getByText(expected.africa,{exact:true}).isVisible());
   assert.equal(await metrics.getByText(expected.iron,{exact:true}).count(),0,'A speculative resource figure must not be shown as reserves');
   assert.equal(await frame.locator('#factMeta a[href]').count(),1);
   await marker('Западно-Африканская нефтегазоносная провинция',['oil','gas']);
   if(width===1365){
    await frame.locator('#factClose').click();
    await pick('Урукум');
    await marker('Урукум',['iron-ore','manganese-ore']);
    await frame.locator('#factClose').click();
    await pick('Канско-Ачинский буроугольный бассейн');
    await marker('Канско-Ачинский буроугольный бассейн',['lignite','coal']);
   }
   assert.deepEqual(errors,[]);
   console.log('MINERAL_FACTS_OK',lang,width,width===390?'offline':'online');
  }finally{await context.close();}
 }
}
