import assert from 'node:assert/strict';

export async function auditDepositFocus(browser,base){
 for(const [width,lang] of [[1365,'ru'],[390,'be'],[390,'en']]){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile});
  await context.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
  const page=await context.newPage();
  try{
   if(mobile){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/belarus-deposits.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/9');
   const globe=page.frameLocator('iframe#geographyGlobe');
   const stage=globe.locator('#stage'),filter=globe.locator('#belarusDepositsFilter');
   const names=await stage.evaluate((el,lang)=>{
    const tr=el.ownerDocument.defaultView.GLOBE_TRANSLATIONS;
    return Object.fromEntries(['Речицкое','Старобинское','Руба'].map(name=>[name,tr.name(name,lang)]));
   },lang);
   const checkMap=async (name,kind,host)=>{
    await stage.evaluate((el,{name,kind,host})=>new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(new Error('Deposit map did not settle: '+name)),18000);
     function check(){
      const labels=JSON.parse(el.dataset.belarusTectonicLabels||'[]');
      const items=JSON.parse(el.dataset.belarusDeposits||'[]');
      if(el.dataset.flight==='done'&&labels.length===1&&labels[0]===host&&
       items.some(row=>row[0]===name)&&items.every(row=>row[1]===kind)){
       clearTimeout(timeout);resolve();return;
      }
      el.ownerDocument.defaultView.requestAnimationFrame(check);
     }
     check();
    }),{name,kind,host});
    assert.equal(await filter.inputValue(),kind);
   };
   async function choose(raw){
    await globe.locator('#search').fill(names[raw]);
    const row=globe.locator('#groups button.place').filter({has:globe.getByText(names[raw],{exact:true})});
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await row.click();
    assert.equal(await globe.locator('#factName').textContent(),names[raw]);
   }
   // Selecting a deposit activates exactly its commodity even with all layers off.
   await choose('Речицкое');
   await checkMap('Речицкое','oil','Припятский прогиб');
   await choose('Старобинское');
   await checkMap('Старобинское','potash','Припятский прогиб');
   // Even with the geological layer enabled, show only the selected host name.
   const legend=globe.locator('#legendPanel');
   if(await legend.getAttribute('open')===null)await legend.locator('summary').click();
   await globe.locator('#belarusTectonicToggle').check();
   await choose('Руба');
   await checkMap('Руба','dolomite','Оршанская впадина');
   assert.deepEqual(await filter.locator('option').evaluateAll(options=>options.map(x=>x.value)),['oil','potash','rock-salt','dolomite']);
   await filter.selectOption('rock-salt');
   assert(await globe.locator('#factPanel').evaluate(el=>el.hidden));
   assert.equal(await filter.inputValue(),'rock-salt');
   console.log('DEPOSIT_FOCUS_OK',lang,mobile?'offline mobile':'desktop');
  }finally{await context.close();}
 }
}
