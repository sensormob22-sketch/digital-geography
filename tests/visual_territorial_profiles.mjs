import assert from 'node:assert/strict';
import {devices} from 'playwright';
import {localizedGlobe} from './globe_browser_matrix.mjs';

export async function auditTerritorialProfiles(browser,base){
 for(const [lang,mobile] of [['ru',false],['be',true],['en',true]]){
  const context=await browser.newContext({...mobile?{...devices['Pixel 7']}:{viewport:{width:1365,height:900}},reducedMotion:'reduce'});
  await context.addInitScript(lang=>{
   localStorage.setItem('geo_site_lang',lang);
   window.territorialCanvasText=[];
   const fillText=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,...args){
    if(this.canvas.id==='labelLayer'){
     window.territorialCanvasText.push(String(text));
     if(window.territorialCanvasText.length>100)window.territorialCanvasText.shift();
    }
    return fillText.call(this,text,...args);
   };
  },lang);
  const page=await context.newPage();
  try{
   if(mobile){
    await page.goto(base+'/');
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/territorial-profile-data.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/10',{waitUntil:'domcontentloaded'});
   // The static stage may appear before program-nomenclature.js extends the translations.
   const g=await localizedGlobe(page,10,lang),stage=g.locator('#stage');
   await stage.waitFor();
   const cases=await stage.evaluate((el,{lang,mobile})=>{
    const win=el.ownerDocument.defaultView;
    const records=win.GLOBE_TERRITORIAL_PROFILES.data;
    const selected=mobile?['Гренландия','Новая Каледония','Косово','Северный Кипр','Сомалиленд','Приднестровье']:Object.keys(records);
    return selected.map(raw=>{
     const x=records[raw];
     return {name:win.GLOBE_TRANSLATIONS.name(raw,lang),center:x.center[lang],flags:x.flags};
    });
   },{lang,mobile});
   for(const {name,center,flags} of cases){
    await g.locator('#search').fill(name);
    const row=g.locator('#groups button.place').filter({has:g.getByText(name,{exact:true})})
     .or(g.locator('#groups button.place').filter({has:g.getByText(name+' (',{exact:false})}));
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await stage.evaluate(el=>el.ownerDocument.defaultView.territorialCanvasText.length=0);
    await row.click();
    assert((await g.locator('#factName').textContent()).startsWith(name));
    await stage.scrollIntoViewIfNeeded();
    await stage.evaluate((el,{center,name})=>new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(new Error('Administrative centre not rendered: '+center+' ('+el.dataset.flight+', '+el.dataset.administrativeCenter+', zoom '+el.dataset.zoom+')')),42000);
     function check(){
      const canvas=el.ownerDocument.defaultView.territorialCanvasText;
      if(el.dataset.flight==='done'&&el.dataset.administrativeCenterMarker==='1'&&!el.dataset.administrativeCenter&&(center===name||!canvas.includes(center))){
       clearTimeout(timeout);resolve();return;
      }
      el.ownerDocument.defaultView.requestAnimationFrame(check);
     }
     check();
    }),{center,name});
    const rows=await g.locator('#factMeta dd').allTextContents();
    assert.equal(rows.length,6);
    assert.equal(rows[1],center);
    assert(rows.slice(2).every(Boolean));
    const mark=g.locator('#factIcon img');
    assert.equal(await mark.count(),flags.length);
    for(const [i,flag] of flags.entries()){
     await mark.nth(i).evaluate(img=>img.decode());
     assert.equal(await mark.nth(i).getAttribute('src'),'../assets/flags/'+flag+'.svg');
    }
    assert.equal(await g.locator('#factPanel a[href]').count(),0);
   }
   console.log('TERRITORIAL_PROFILES_OK',lang,mobile?'offline mobile':'desktop',cases.length);
  }finally{await context.close();}
 }
}
