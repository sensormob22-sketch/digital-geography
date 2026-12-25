import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const names=[['Браславские озёра',11],['Ушачские озёра',8]];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);assert(await p.evaluate(async()=>!!await caches.match(new URL('/globus/belarus-lake-groups.js',location.origin))));await c.setOffline(true);}
   await p.goto(a.base+'/globus/index.html?grade=9');await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);
   for(const [name,count] of names){
    const local=await p.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    await p.locator('#search').fill(local);
    const button=p.locator('#groups button[data-obj]').filter({has:p.getByText(local,{exact:true})}).filter({hasText:lang==='ru'?'Группа озёр':lang==='be'?'Група азёр':'Group of lakes'});
    assert.equal(await button.count(),1,name);
    assert(await button.evaluate(e=>e.classList.contains('has-contour')));
    await (mobile?button.tap():button.click());
    const stage=p.locator('#stage[data-flight="done"][data-water-highlight="visible"][data-selected-lake-count="'+count+'"]');await stage.waitFor();
    assert.equal(await p.locator('#factName').textContent(),local);
    const paint=await stage.evaluate((e,name)=>{
     const row=window.GLOBE_CATALOG[9].flatMap(([,items])=>items.split(';').map(r=>r.split('|'))).find(r=>r[0]===name);
     const o={rawName:row[0],lat:+row[1],lon:+row[2],rawType:row[3]},box=e.getBoundingClientRect(),D=Math.PI/180,cv=document.getElementById('focusLayer'),dpr=Math.min(devicePixelRatio||1,2);
     const fit=window.GLOBE_WATER_FOCUS.focusFor(o,null,null,null,box.width,box.height,650);
     const zoom=Number(e.dataset.zoom),r=Math.min(box.width,box.height)*.445*zoom,ctx=cv.getContext('2d');
     const found=fit.hydro.f.lakes.map(l=>{
      const line=l.polygons[0][0];return [line[0],line[Math.floor(line.length/3)],line[Math.floor(line.length*2/3)]].map(([lon,lat])=>{
       const ph=lat*D,d=lon*D-fit.lon,front=Math.sin(fit.lat)*Math.sin(ph)+Math.cos(fit.lat)*Math.cos(ph)*Math.cos(d);
       const x=Math.round((box.width/2+r*Math.cos(ph)*Math.sin(d))*dpr),y=Math.round((box.height/2-r*(Math.cos(fit.lat)*Math.sin(ph)-Math.sin(fit.lat)*Math.cos(ph)*Math.cos(d)))*dpr);
       if(front<=0||x<4||y<4||x>cv.width-5||y>cv.height-5)return false;
       const rgba=ctx.getImageData(x-4,y-4,9,9).data;return Array.from({length:81},(_,i)=>rgba[i*4+3]).some(a=>a>160);
      });
     });return {found,target:fit.zoom,zoom};
    },name);
    assert(Math.abs(paint.target-paint.zoom)<.01,JSON.stringify(paint));assert(paint.found.length===count&&paint.found.flat().every(Boolean),JSON.stringify(paint));
    assert(await p.locator('#canalCredit').isVisible());
    await p.locator('#factClose').click();await p.locator('#stage[data-selected-lake-count="0"][data-water-highlight="none"]').waitFor();assert(await p.locator('#canalCredit').isHidden());
   }
   assert.deepEqual(errors,[]);console.log('BELARUS_LAKE_GROUPS_BROWSER',lang,width,offline?'offline':'online',11,8);
  }finally{await c.close();}
 }
}finally{await browser.close();await a.close();}
