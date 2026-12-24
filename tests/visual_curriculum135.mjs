import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const grades={
 7:['Западно-Африканская нефтегазоносная провинция','Хамерсли','Каражас','Аппалачский угольный бассейн','Тунгусский угольный бассейн'],
 8:['Россия','Москва','Турин','Генуя','Милан'],
 9:['Брестская область','Витебская область','Гомельская область','Гродненская область','Минская область','Могилёвская область','СЭЗ «Минск»','СЭЗ «Гомель-Ратон»','СЭЗ «Витебск»','СЭЗ «Могилев»','СЭЗ «Гродноинвест»','СЭЗ «Брест»','Россия','Украина','Польша','Литва','Латвия','Автомагистраль М1 (Е30)','Автомагистраль М8 (Е95)','Восточная Беларусь — экспедиция И. И. Лепёхина','Полесье — Западная экспедиция И. И. Жилинского'],
 10:['Шанхай','Бурунди','Бразилия','Индия','Нигерия']
};
const regions={'Брестская область':'brest','Витебская область':'vitebsk','Гомельская область':'gomel','Гродненская область':'grodno','Минская область':'minsk','Могилёвская область':'mogilev'};
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const c=await b.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   for(const [grade,items] of Object.entries(grades)){
    await p.goto(a.base+'/globus/index.html?grade='+grade+'&lang='+lang);
    await p.waitForFunction(()=>window.GLOBE_PROGRAM_NOMENCLATURE&&document.querySelector('#groups button.place'));
    const names=await p.evaluate(([items,lang])=>Object.fromEntries(items.map(n=>[n,window.GLOBE_TRANSLATIONS.name(n,lang)])),[items,lang]);
    for(const n of items){
     let scope=p.locator('#groups');
     if(+grade===10&&['Бразилия','Индия','Нигерия'].includes(n)){
       const g=await p.evaluate(lang=>{const k='Городские проблемы — страны с трущобным характером расселения';return window.GLOBE_TRANSLATIONS.group(k,'',lang)},lang);
       scope=scope.locator('details.group').filter({has:p.getByText(g,{exact:true})});
     }
     const row=scope.locator('button[data-obj]').filter({has:p.getByText(names[n],{exact:true})}).first();
     const parents=row.locator('xpath=ancestor::details');
     for(const g of await parents.all())if(await g.getAttribute('open')===null)await g.locator(':scope > summary').click();
     await row.click();
     assert.equal(await p.locator('#factName').textContent(),names[n]);
     if(+grade===7){
      await p.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
      assert.equal(await p.locator('#stage').getAttribute('data-catalog-pins'),JSON.stringify([n]));
      const marks=JSON.parse(await p.locator('#stage').getAttribute('data-global-minerals'));
      assert.deepEqual(Object.keys(marks),[n]);
      if(n.endsWith('угольный бассейн'))assert.equal(await p.locator('#stage').getAttribute('data-resource-outline'),n);
     }
     if(n.startsWith('Автомагистраль')){
      await p.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
      assert.equal(await p.locator('#stage').getAttribute('data-belarus-transport'),n);
      assert(await p.locator('#canalCredit').isVisible());
      assert.match(await p.locator('#factExtra a').getAttribute('href'),/openstreetmap\.org\/relation\/(78041|214493)$/);
     }else if(n.includes('экспедиция')){
      // Card text is synchronous; the globe paints on requestAnimationFrame.
      // Check the completed selection, not the previous object's frame.
      await p.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
      assert.equal(await p.locator('#stage').getAttribute('data-catalog-pins'),JSON.stringify([n]));
      assert.equal(await p.locator('#stage').getAttribute('data-belarus-transport'),'');
      assert.match(await p.locator('#factExtra a').getAttribute('href'),/ras\.ru|geoportal\.rgo\.ru/);
     }
     if(regions[n]){
      await p.locator('#stage[data-flight="done"]').waitFor({timeout:20000});
      assert.equal(await p.locator('#stage').getAttribute('data-belarus-region'),regions[n]);
     }
    }
   }
   assert.deepEqual(errors,[]);
   console.log('CURRICULUM135_BROWSER_OK',lang,width,offline);
  }finally{await c.close()}
 }
}finally{await b.close();await a.close()}
