import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const dir=process.argv[2]||'dist';
const app=await twoBuildServer(dir,dir);
const f=JSON.parse(readFileSync('public/globus/belarus-rivers-osm.json')).rivers[0];
const route=f.paths[0],cut=f.focusToIndex;
const probes=[route[0],route[Math.floor(cut/3)],route[Math.floor(cut*2/3)],route[cut]];
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try{
   const page=await ctx.newPage(),error=[];
   page.on('pageerror',err=>error.push(err.message));
   await ctx.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:app.base});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('/globus/belarus-rivers-osm.json',location.origin)))));
    await ctx.setOffline(true);
   }
   await page.goto(app.base+'/#nomenclature/9',{waitUntil:'domcontentloaded'});
   const g=page.frameLocator('#geographyGlobe');
   const stage=g.locator('#stage');
   await stage.waitFor({state:'attached'});
   const label=await stage.evaluate(e=>e.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name('Неман',e.ownerDocument.documentElement.lang));
   await g.locator('#search').fill(label);
   const item=g.locator('#groups button[data-obj]').filter({has:g.getByText(label,{exact:true})});
   if(mobile)await item.tap();else await item.click();
   await g.locator('#stage[data-flight="done"][data-active-water="Neman"][data-water-highlight="visible"]').waitFor();
   const painted=await stage.evaluate((e,{points,river})=>{
    const w=e.ownerDocument.defaultView, cv=e.ownerDocument.getElementById('focusLayer');
    const box=e.getBoundingClientRect(),dpr=Math.min(w.devicePixelRatio||1,2);
    const focus=w.GLOBE_WATER_FOCUS.focusFor({rawName:'Неман',rawType:'Река',lon:25.8,lat:53.82},null,null,{sourcedRivers:[river]},box.width,box.height,650);
    const zoom=Number(e.dataset.zoom);
    if(Math.abs(focus.zoom-zoom)>.005)return ['incorrect camera',focus.zoom,zoom];
    const c=cv.getContext('2d'), r=Math.min(box.width,box.height)*.445*zoom;
    return points.map(([lon,lat])=>{
     const d=lon*Math.PI/180-focus.lon,p=lat*Math.PI/180;
     const x=Math.round((box.width/2+r*Math.cos(p)*Math.sin(d))*dpr);
     const y=Math.round((box.height/2-r*(Math.cos(focus.lat)*Math.sin(p)-Math.sin(focus.lat)*Math.cos(p)*Math.cos(d)))*dpr);
     if(x<3||x>cv.width-4||y<3||y>cv.height-4)return false;
     const rgba=c.getImageData(x-3,y-3,7,7).data;
     return Array.from({length:49},(_,i)=>rgba[i*4+3]).some(a=>a>160);
    });
   },{points:probes,river:f});
   assert.deepEqual(painted,[true,true,true,true], 'Neman highlight missing a Belarus probe: '+JSON.stringify(painted));
   assert(Number(await stage.getAttribute('data-zoom'))>30,'Grade 9 camera should fit Belarus reach, not entire transboundary river');
   await g.locator('#factClose').click();
   await g.locator('#stage[data-active-water=""][data-water-highlight="none"]').waitFor();
   assert.deepEqual(error,[]);
   console.log('GRADE9_NEMAN_COMPLETE_BROWSER_OK',lang,width,offline?'offline':'online');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await app.close();}
