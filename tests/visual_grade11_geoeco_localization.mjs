import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const words={
 ru:{groups:['Геоэкологические изменения литосферы','Геоэкологические изменения гидросферы','Геоэкологические изменения биосферы'],type:'Геоэкологический объект',basin:'Бассейн реки Конго',physical:'Физический глобус',political:'Политический глобус'},
 be:{groups:['Геаэкалагічныя змены літасферы','Геаэкалагічныя змены гідрасферы','Геаэкалагічныя змены біясферы'],type:'Геаэкалагічны аб’ект',basin:'Басейн ракі Конга',physical:'Фізічны глобус',political:'Палітычны глобус'},
 en:{groups:['Geoecological changes in the lithosphere','Geoecological changes in the hydrosphere','Geoecological changes in the biosphere'],type:'Geoecological feature',basin:'Congo River Basin',physical:'Physical globe',political:'Political globe'}
};
const app=await twoBuildServer('dist','dist');
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,w=words[lang];
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),error=[];
   page.on('pageerror',err=>error.push(err.message));
   await ctx.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:app.base});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('/globus/grade11-geoeco-areas.js',location.origin)))));
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('/globus/program-nomenclature.js',location.origin)))));
    await ctx.setOffline(true);
   }
   await page.goto(app.base+'/#nomenclature/11',{waitUntil:'domcontentloaded'});
   const g=page.frameLocator('#geographyGlobe');
   await g.locator('#stage[data-geoeco-layer=""]').waitFor({state:'attached'});
   const headings=await g.locator('#groups summary').allTextContents();
   for(const name of w.groups)assert.equal(headings.filter(heading=>heading===name).length,1,name);
   assert.equal(await g.locator('#groups details[open]').count(),0);
   assert.equal(await g.locator('#mapMode').textContent(),w.political);
   await g.locator('#search').fill(w.basin);
   const item=g.locator('#groups button[data-obj]').filter({has:g.getByText(w.basin,{exact:true})});
   if(mobile)await item.tap();else await item.click();
   await g.locator('#stage[data-flight="done"][data-geoeco-layer="biosphere"][data-geoeco-outline="Бассейн реки Конго"]').waitFor();
   assert.equal(await g.locator('#factName').textContent(),w.basin);
   assert.equal(await g.locator('#factMeta dd').first().textContent(),w.type);
   assert.equal(await g.locator('#mapMode').textContent(),w.physical);
   await g.locator('#factClose').click();
   await g.locator('#stage[data-geoeco-layer=""][data-geoeco-outline=""]').waitFor({state:'attached'});
   assert.equal(await g.locator('#mapMode').textContent(),w.political);
   assert.deepEqual(error,[]);
   console.log('GRADE11_GEOECO_LOCALIZATION_OK',lang,width,offline?'offline':'online');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await app.close();}
