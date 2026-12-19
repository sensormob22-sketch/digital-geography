/** Browser acceptance for the seven existing Grade 9 protected-area entries. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
import {chromium} from 'playwright';
const areas=[
 ['Березинский биосферный заповедник','osm'],
 ['Беловежская пуща','osm'],
 ['Браславские озёра (нацпарк)','osm'],
 ['Припятский','atlas','https://nationalatlas.by/'],
 ['Нарочанский','osm'],
 ['Налибокский','osm'],
 ['Ельня','ramsar','https://rsis.ramsar.org/ris/1218'],
];
const assets=['protected-belarus-osm.json','belarus-grade9-areas.js','belarus-yelnia-ramsar.js','belarus-pripyat-atlas.js'];
const out='visual-output';
export async function auditBelarusProtected(browser,base,evidenceDir=out){
 await mkdir(evidenceDir,{recursive:true});
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  const attach=p=>p.on('pageerror',e=>errors.push(e.message));
  context.on('page',attach);attach(page);
  try{
   await context.addInitScript(({locale,origin})=>{
    if(location.origin===origin)localStorage.setItem('geo_site_lang',locale);
   },{locale:lang,origin:new URL(base).origin});
   let globePage=page;
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const f of assets) assert(await page.evaluate(async path=>!!await caches.match(new URL('globus/'+path,location.href)),f));
    await context.setOffline(true);
    await page.close();
    globePage=await context.newPage();
   }
   await globePage.goto(base+'/#nomenclature/9');
   const globe=globePage.frameLocator('iframe#geographyGlobe');
   await globe.locator('html[data-protected-contours="7"]').waitFor({state:'attached'});
   assert.equal(await globe.locator('html').getAttribute('lang'),lang);
   const stage=globe.locator('#stage');
   await stage.evaluate(el=>{
    const win=el.ownerDocument.defaultView;
    const renderer=win.GLOBE_AREA_RENDERER,draw=renderer.draw;
    renderer.draw=function(ctx,items,selection,shapes,project,zoom,mode){
     const result=draw.call(this,ctx,items,selection,shapes,project,zoom,mode);
     const area=renderer.activeArea(selection,shapes,mode);
     if(area&&['settling','done'].includes(el.dataset.flight)){
      // The final viewport is drawn during settling; the public completion
      // state is set after this frame (and retained on subsequent repaints).
      const cv=ctx.canvas;
      const {data}=ctx.getImageData(0,0,cv.width,cv.height);let pixels=0;
      for(let i=0;i<data.length;i+=4) if(data[i]===86&&data[i+1]===245&&data[i+2]===251&&data[i+3]===255)pixels++;
      win.__protectedProbe={name:selection.rawName,quality:area.quality,pixels,zoom:el.dataset.zoom};
      el.dataset.qaProtectedPaint=selection.rawName;
     }
     return result;
    };
   });
   for(const [raw,quality,source] of areas){
    const name=await stage.evaluate((el,{raw,lang})=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(raw==='Браславские озёра (нацпарк)'?'Браславские озёра':raw,lang),{raw,lang});
    // The lake group and national park now intentionally share a localized title.
    const allWithName=globe.locator('#groups button.place').filter({has:globe.getByText(name,{exact:true})});
    if(raw==='Браславские озёра (нацпарк)'){
     assert.equal(await allWithName.count(),2,'Preserve both the national park and the separate lake group');
     assert.equal(await allWithName.locator('small').evaluateAll(nodes=>new Set(nodes.map(n=>n.textContent)).size),2,'The two objects retain different types');
    }
    const button=globe.locator('#groups details.group[data-id="6"] button.place.natural-contour').filter({has:globe.getByText(name,{exact:true})});
    assert.equal(await button.count(),1,'Missing or duplicate catalogue object: '+raw);
    const group=globe.locator('#groups details').filter({has:button});
    if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
    await stage.evaluate(el=>delete el.dataset.qaProtectedPaint);
    if(mobile)await button.tap();else await button.click();
    await globe.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
    assert(await button.evaluate(el=>el.matches('.active.natural-contour')));
    assert.equal(await globe.locator('#factName').textContent(),name);
    assert.equal(await globe.locator('#selectedName').textContent(),name);
    await globe.locator('#stage[data-qa-protected-paint="'+raw+'"]').waitFor({timeout:15000});
    const painted=await stage.evaluate(el=>el.ownerDocument.defaultView.__protectedProbe);
    assert.deepEqual([painted.name,painted.quality],[raw,quality]);
    const cyan=painted.pixels;
    assert(cyan>80,'No substantial active outline drawn: '+JSON.stringify(painted));
    if(source){
     const link=globe.locator('#factExtra a');
     assert.equal(await link.getAttribute('href'),source);
     assert.equal(await link.textContent(),{ru:'Источник',be:'Крыніца',en:'Source'}[lang]);
     assert.deepEqual(await globe.locator('#factExtra').evaluate(el=>{
      const css=getComputedStyle(el);return [css.paddingTop,css.backgroundColor];
     }),['0px','rgba(0, 0, 0, 0)']);
     if(quality==='ramsar') assert.match(await link.getAttribute('title'),/Ramsar Sites Information Service.*CC BY 4.0/);
     assert.equal((await globe.locator('#factFootnote').textContent()).trim(),'');
    }
    if(source)await globePage.locator('#geographyGlobe').screenshot({path:evidenceDir+'/grade9_protected_'+quality+'_'+lang+'_'+width+(offline?'_offline':'')+'.png'});
    await globe.locator('#factClose').click();
    assert.equal(await globe.locator('#groups button.active').count(),0);
    console.log('BELARUS_PROTECTED_OK',raw,quality,lang,width,offline?'offline':'online',cyan);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dist=process.env.GLOBE_QA_DIST||'dist';
 const app=await twoBuildServer(dist,dist);
 let browser;
 try{
  browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
  await auditBelarusProtected(browser,app.base);
  console.log('ISSUE24_PROTECTED_BROWSER_TESTS_PASSED');
 }finally{await browser?.close();await app.close();}
}
