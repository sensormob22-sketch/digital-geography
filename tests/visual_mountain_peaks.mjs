import assert from 'node:assert/strict';
import path from 'node:path';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';

const names={ru:['Килиманджаро','Гора Дзержинская','Горная вершина'],be:['Кіліманджара','Гара Дзяржынская','Горная вяршыня'],en:['Mount Kilimanjaro','Dzyarzhynskaya Hill','Mountain peak']};
const dist=path.resolve(process.argv[2]||'dist');
const app=await twoBuildServer(dist,dist),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({origin,lang})=>{
    if(location.origin!==origin)return;
    localStorage.setItem('geo_site_lang',lang);
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.volcanoDraws=[];
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(image.src?.endsWith('/volcano-marker.png')){
      const zoom=document.getElementById('stage').dataset.zoom;
      window.volcanoDraws.push([zoom,...args.slice(-2)]);
     }
     return draw.call(this,image,...args);
    };
   },{origin:app.base,lang});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/volcano-marker.png',location.href))));
    await context.setOffline(true);
   }
   for(const [grade,name] of [[7,names[lang][0]],[9,names[lang][1]]]){
    await page.goto(app.base+'/globus/index.html?grade='+grade+'&lang='+lang);
    const press=loc=>mobile?loc.tap():loc.click();
    await page.locator('#search').fill(name);
    const row=page.locator('.place').filter({has:page.getByText(name,{exact:true})}).first();
    const group=page.locator('#groups details.group').filter({has:row}).first();
    if(await group.getAttribute('open')===null)await press(group.locator(':scope > summary'));
    assert.equal(await row.locator('small').textContent(),names[lang][2]);
    await press(row);
    await page.locator('#stage[data-flight="done"]').waitFor({timeout:20000});
    assert.equal(await page.locator('#factKind').textContent(),names[lang][2]);
    assert.equal(await page.locator('#selectedKind').textContent(),names[lang][2]);
    const height=await page.locator('#factMeta dd').last().textContent();
    assert.equal(height.replace(/[^0-9]/g,''),grade===7?'5895':'345');
    assert.equal(await page.locator('#selectedName').textContent(),name+' ('+height+')');
    if(grade===7){
     assert.equal(await page.locator('#stage').getAttribute('data-volcano-markers'),'0','A mountain peak must not get the volcano pictogram');
     assert.deepEqual(await page.evaluate(()=>window.volcanoDraws),[]);
     await page.goto(app.base+'/globus/index.html?grade=6&lang='+lang);
     const volcanoName={ru:'Везувий',be:'Везувій',en:'Mount Vesuvius'}[lang];
     await page.locator('#search').fill(volcanoName);
     const item=page.locator('#groups .place').filter({has:page.getByText(volcanoName,{exact:true})});
     await press(item);
     await page.locator('#stage[data-flight="done"][data-volcano-markers="1"]').waitFor();
     await page.evaluate(()=>window.volcanoDraws.length=0);
     await press(page.locator('#minus'));
     await page.waitForFunction(()=>window.volcanoDraws.length>0);
     const zoom=await page.locator('#stage').getAttribute('data-zoom');
     await press(page.locator('#plus'));
     await page.waitForFunction(previous=>window.volcanoDraws.some(([z])=>z!==previous),zoom);
     assert((await page.evaluate(()=>window.volcanoDraws)).every(([,w,h])=>w===24&&h===24));
    }else{
     assert.match(await page.locator('#factDescription').textContent(),/345/);
     assert.equal(await page.locator('#belarusLayersControls').getAttribute('data-relief'),'true');
    }
   }
   assert.deepEqual(errors,[]);
   console.log('MOUNTAIN_PEAKS_OK',lang,width,offline?'offline':'online');
  }finally{await context.close();}
 }
}finally{await browser.close();await app.close();}
