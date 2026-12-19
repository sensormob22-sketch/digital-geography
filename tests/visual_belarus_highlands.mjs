import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';

const names=[
 ['Новогрудская возвышенность','Навагрудскае ўзвышша','Navahrudak Upland'],
 ['Витебская возвышенность','Віцебскае ўзвышша','Vitebsk Upland'],
 ['Минская возвышенность','Мінскае ўзвышша','Minsk Upland'],
 ['Ошмянская возвышенность','Ашмянскае ўзвышша','Ashmyany Upland'],
];
const app=await twoBuildServer('dist','dist');
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,langIndex={ru:0,be:1,en:2}[lang];
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),error=[];
   page.on('pageerror',err=>error.push(err.message));
   await ctx.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:app.base});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('/globus/belarus-highland-outlines.js',location.origin)))));
    await ctx.setOffline(true);
   }
   await page.goto(app.base+'/#nomenclature/9',{waitUntil:'domcontentloaded'});
   const g=page.frameLocator('#geographyGlobe');
   const stage=g.locator('#stage');
   await g.locator('#stage[data-belarus-highland-outline=""]').waitFor({state:'attached'});
   let referenceZoom;
   for(const row of names){
    await g.locator('#search').fill(row[langIndex]);
    const item=g.locator('#groups button[data-obj]').filter({has:g.getByText(row[langIndex],{exact:true})});
    if(mobile)await item.tap();else await item.click();
    await g.locator('#stage[data-flight="done"][data-belarus-highland-outline="'+row[0]+'"]').waitFor();
    assert.equal(await g.locator('#factName').textContent(),row[langIndex]);
    assert(await g.locator('#highlandCredit').isVisible());
    const painted=await stage.evaluate(e=>{
     const c=e.ownerDocument.querySelector('#points'),{width:w,height:h}=c;
     const rgba=c.getContext('2d').getImageData(0,0,w,h).data;
     let minX=w,maxX=0,minY=h,maxY=0,n=0;
     for(let i=0;i<rgba.length;i+=4){
      if(rgba[i]<80||rgba[i]>94||rgba[i+1]<235||rgba[i+2]<243||rgba[i+3]<216)continue;
      const x=(i/4)%w,y=Math.floor(i/4/w);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++;
     }
     return {n, widthRatio:(maxX-minX)/w,heightRatio:(maxY-minY)/h,margin:Math.min(minX,minY,w-maxX,h-maxY),zoom:Number(e.dataset.zoom)};
    });
    assert(painted.n>220&&painted.margin>3,row[0]+' '+JSON.stringify(painted));
    assert(Math.max(painted.widthRatio,painted.heightRatio)>.65 && Math.max(painted.widthRatio,painted.heightRatio)<.85,
      'The outline should fill about three quarters of its largest screen dimension: '+row[0]+' '+JSON.stringify(painted));
    if(row===names[0])referenceZoom=painted.zoom;
    if(row===names[1])assert(painted.zoom>=referenceZoom*.95,'Vitebsk focus must be at least as close as the Navahrudak reference');
    console.log('BELARUS_HIGHLAND_OUTLINE_OK',lang,width,offline?'offline':'online',row[0],JSON.stringify(painted));
   }
   await g.locator('#factClose').click();
   await g.locator('#stage[data-belarus-highland-outline=""]').waitFor({state:'attached'});
   assert(!(await g.locator('#highlandCredit').isVisible()));
   assert.deepEqual(error,[]);
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await app.close();}
