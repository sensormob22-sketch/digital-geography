import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const dir=process.argv[2]||'dist',server=await twoBuildServer(dir,dir);
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const cases=[['ru',1365,false],['be',390,false],['en',390,true]];
const features=[[6,'Северо-Восточная котловина'],[7,'Канадская котловина'],[7,'Чилийский жёлоб']];
try{
 for(const [lang,width,offline] of cases){
  const mobile=width<600,context=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});context.setDefaultTimeout(60000);
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await context.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await page.goto(server.base+'/');await page.waitForFunction(()=>navigator.serviceWorker.controller);assert(await page.evaluate(async()=>!!await caches.match(new URL('/globus/pacific-areas.js',location.origin))));await context.setOffline(true);}
   for(const [grade,name] of features){
    await page.goto(server.base+'/globus/index.html?grade='+grade);
    await page.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);
    const local=await page.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    assert(await page.locator('#stage').getAttribute('data-pacific-outline')==='','No seafloor outline before selection');
    await page.locator('#search').fill(local);
    const button=page.locator('#groups button[data-obj]').filter({has:page.getByText(local,{exact:true})});assert.equal(await button.count(),1,name);
    assert(await button.evaluate(e=>e.classList.contains('has-contour')),name+' missing contour indicator');
    await (mobile?button.tap():button.click());
    const stage=page.locator('#stage[data-flight="done"]');await stage.waitFor();
    assert.equal(await stage.getAttribute('data-pacific-outline'),name);
    assert.equal(await page.locator('#factName').textContent(),local);
    // Verify actual outline paint at many geographic edge positions; do not
    // rely only on a data attribute reporting selection.
    const result=await stage.evaluate((e,name)=>{
     const shape=window.GLOBE_PACIFIC_AREAS[name],row=window.GLOBE_CATALOG[shape.grade].flatMap(([,items])=>items.split(';').map(r=>r.split('|'))).find(r=>r[0]===name);
     const o={rawName:row[0],lat:+row[1],lon:+row[2],rawType:row[3]},box=e.getBoundingClientRect(),D=Math.PI/180,cv=document.getElementById('points'),dpr=cv.width/box.width;
     const fit=window.GLOBE_WATER_FOCUS.focusFor(o,{get:()=>shape},null,null,box.width,box.height,650);
     const zoom=Number(e.dataset.zoom),r=Math.min(box.width,box.height)*.445*zoom,ctx=cv.getContext('2d');
     const probes=shape.rings[0].filter((_,i)=>i%Math.max(1,Math.floor(shape.rings[0].length/12))===0).map(([lat,lon])=>{
      const ph=lat*D,d=lon*D-fit.lon,front=Math.sin(fit.lat)*Math.sin(ph)+Math.cos(fit.lat)*Math.cos(ph)*Math.cos(d);
      const x=Math.round((box.width/2+r*Math.cos(ph)*Math.sin(d))*dpr),y=Math.round((box.height/2-r*(Math.cos(fit.lat)*Math.sin(ph)-Math.sin(fit.lat)*Math.cos(ph)*Math.cos(d)))*dpr);
      if(front<=0||x<4||y<4||x>cv.width-5||y>cv.height-5)return false;
      const rgba=ctx.getImageData(x-4,y-4,9,9).data;
      // Natural outlines use the specific cyan #56f5fb stroke, not grid or marker.
      return Array.from({length:81},(_,i)=>i*4).some(i=>rgba[i]>35&&rgba[i]<180&&rgba[i+1]>210&&rgba[i+2]>210&&rgba[i+3]>160);
     });
     const credit=document.getElementById('pacificCredit'),label=e.querySelector('#labelLayer');
     return {probes,zoom,target:fit.zoom,credit:credit&&!e.contains(credit)&&!credit.hidden,above:Number(getComputedStyle(label).zIndex)>Number(getComputedStyle(cv).zIndex)};
    },name);
    assert(Math.abs(result.zoom-result.target)<.01,JSON.stringify(result));assert(result.probes.every(Boolean),name+' missing rendered source edge '+JSON.stringify(result));
    assert(result.credit&&result.above,name+' source attribution or label stacking incorrect');
    await page.locator('#factClose').click();await page.locator('#stage[data-pacific-outline=""]').waitFor();assert(await page.locator('#pacificCredit').isHidden());
    console.log('OCEAN_FLOOR',lang,width,offline?'offline':'online',name,result.probes.length,'painted edge samples');
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
}finally{await browser.close();await server.close();}
