import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const app=await twoBuildServer('dist','dist');
const cases=[['ru',1365,false],['be',390,false],['en',390,true]];
const name='Индо-Гангская низменность';
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,offline] of cases){
  const mobile=width===390;
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),error=[];page.setDefaultTimeout(30000);page.on('pageerror',err=>{error.push(err.message);console.error(err.message);});
   await ctx.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:app.base});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('/globus/grade7-areas.js',location.origin)))));
    await ctx.setOffline(true);
   }
   await page.goto(app.base+'/#nomenclature/7',{waitUntil:'domcontentloaded'});
   const g=page.frameLocator('#geographyGlobe');
   const stage=g.locator('#stage');
   await g.locator('#stage[data-natural-zones-status="ready"][data-indo-landform-outline=""]').waitFor();
   const localized=await stage.evaluate((el,n)=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(n,el.ownerDocument.documentElement.lang),name);
   await g.locator('#search').fill(localized);
   const row=g.locator('#groups button[data-obj]').filter({has:g.getByText(localized,{exact:true})});
   if(mobile)await row.tap();else await row.click();
   await g.locator(`#stage[data-flight="done"][data-indo-landform-outline="${name}"]`).waitFor({timeout:30000});
   assert.equal(await g.locator('#factName').textContent(),localized);
   assert(await g.locator('#indoLandformCredit').isVisible());
   assert.equal(await g.locator('#stage #indoLandformCredit').count(),0,'Source credit stays outside the globe');
   const painted=await stage.evaluate(e=>{
    const c=e.ownerDocument.querySelector('#points'),{width:w,height:h}=c;
    const rgba=c.getContext('2d').getImageData(0,0,w,h).data;
    let minX=w,maxX=0,minY=h,maxY=0,n=0;
    for(let i=0;i<rgba.length;i+=4){
     if(rgba[i]<80||rgba[i]>94||rgba[i+1]<235||rgba[i+2]<243||rgba[i+3]<216)continue;
     const x=(i/4)%w,y=Math.floor(i/4/w);
     minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++;
    }
    return {n,widthRatio:(maxX-minX)/w,heightRatio:(maxY-minY)/h,margin:Math.min(minX,minY,w-maxX,h-maxY),zoom:Number(e.dataset.zoom)};
   });
   assert(painted.n>220&&painted.margin>3,JSON.stringify(painted));
   assert(Math.max(painted.widthRatio,painted.heightRatio)>.65&&Math.max(painted.widthRatio,painted.heightRatio)<.85,JSON.stringify(painted));
   await g.locator('#factClose').click();
   await g.locator('#stage[data-indo-landform-outline=""]').waitFor({state:'attached'});
   assert(!(await g.locator('#indoLandformCredit').isVisible()));
   assert.deepEqual(error,[]);
   console.log('INDO_GANGETIC_OK',lang,width,offline?'offline':'online',JSON.stringify(painted));
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await app.close();}
