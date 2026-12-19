import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';

const builds=process.argv[2]||'dist';
const server=await twoBuildServer(builds,builds);
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
const cities=[['Дели',28.61,77.21],['Джакарта',-6.20,106.82],['Токио',35.68,139.69]];
const sourceText={ru:'Источник',be:'Крыніца',en:'Source'};
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(45000);
  try{
   await context.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:server.base});
   if(offline){
    await page.goto(server.base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/grade10-urban-outlines.js',location.origin))));
    await context.setOffline(true);
   }
   await page.goto(server.base+'/globus/index.html?grade=10');
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   const stage=page.locator('#stage');
   await stage.locator('xpath=self::*[@data-agglomeration-outline=""]').waitFor();
   for(const [name,lat,lon] of cities){
    const localized=await page.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    await page.locator('#search').fill(localized);
    const row=page.locator('#groups button[data-obj]').filter({has:page.getByText(localized,{exact:true})});
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await (mobile?row.tap():row.click());
    await page.locator('#stage[data-flight="done"][data-agglomeration-outline="'+name+'"]').waitFor();
    assert.equal(await page.locator('#factName').textContent(),localized);
    const source=page.locator('#factExtra a');
    assert.equal(await source.count(),1);
    assert.equal(await source.textContent(),sourceText[lang]);
    assert.equal(await source.getAttribute('href'),'https://doi.org/10.2905/1ea967e5-bedc-4cf3-a0b0-3851742ee7e2');
    assert.match(await source.getAttribute('title'),/European Union.*CC BY 4\.0/);
    const draw=await stage.evaluate((el,[name,lat,lon])=>{
     const canvas=el.querySelector('#points'),w=canvas.width,h=canvas.height;
     const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
     let xmin=w,xmax=-1,ymin=h,ymax=-1,count=0;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(pixels[i]<235||pixels[i+1]>137||pixels[i+2]<130||pixels[i+2]>205||pixels[i+3]<225)continue;
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);count++;
     }
     const geom=window.GLOBE_GRADE10_URBAN_OUTLINES[name];
     const bounds=el.getBoundingClientRect();
     const fit=window.GLOBE_WATER_FOCUS.focusFor({lat,lon,rawName:name},{get:()=>geom},null,null,bounds.width,bounds.height);
     return {count,occupy:Math.max((xmax-xmin)/w,(ymax-ymin)/h),inset:xmin>2&&ymin>2&&xmax<w-3&&ymax<h-3,zoom:+el.dataset.zoom,target:Math.max(.55,fit.zoom*.82)};
    },[name,lat,lon]);
    assert(draw.count>200&&draw.inset&&draw.occupy>.49&&draw.occupy<.74,JSON.stringify(draw));
    assert(Math.abs(draw.zoom-draw.target)<.002,JSON.stringify(draw));
    await page.locator('#factClose').click();
    await page.locator('#stage[data-agglomeration-outline=""]').waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('WUP_AGGLOMERATIONS_OK',lang,width,offline?'offline':'online');
  }finally{await context.close();}
 }
}finally{await browser.close();await server.close();}
