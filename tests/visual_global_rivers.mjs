import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const cases=[[6,'Конго'],[6,'Янцзы'],[6,'Муррей'],[6,'Амазонка'],[7,'Река Ориноко'],[7,'Янцзы'],[7,'Река Муррей'],[8,'Янцзы'],[8,'Река Муррей']];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);assert(await p.evaluate(async()=>!!await caches.match(new URL('/globus/global-river-routes.js',location.origin))));await c.setOffline(true);}
   let prev=0;
   for(const [grade,name] of cases){
    if(prev!==grade){await p.goto(a.base+'/globus/index.html?grade='+grade);await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);}
    prev=grade;
    const local=await p.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    await p.locator('#search').fill(local);
    const button=p.locator('#groups button[data-obj]').filter({has:p.getByText(local,{exact:true})});
    assert.equal(await button.count(),1,name);
    await (mobile?button.tap():button.click());
    const canonical=name==='Река Муррей'?'Муррей':name;
    const stage=p.locator('#stage[data-flight="done"][data-water-highlight="visible"][data-sourced-global-river="'+canonical+'"]');
    await stage.waitFor();
    assert.equal(await p.locator('#factName').textContent(),local);
    const paint=await stage.evaluate((e,{name,grade})=>{
     const list=window.GLOBE_PROGRAM_NOMENCLATURE[grade]||window.GLOBE_CATALOG[grade];
     const row=list.flatMap(([,items])=>items.split(';').map(r=>r.split('|'))).find(r=>r[0]===name);
     const o={rawName:row[0],lat:+row[1],lon:+row[2],rawType:row[3]};
     const box=e.getBoundingClientRect(),D=Math.PI/180,cv=document.getElementById('focusLayer'),dpr=Math.min(devicePixelRatio||1,2);
     const fit=window.GLOBE_WATER_FOCUS.focusFor(o,null,null,null,box.width,box.height,650);
     const zoom=Number(e.dataset.zoom),line=fit.hydro.f.paths[0],probes=[line[0],line[Math.floor(line.length/3)],line[Math.floor(line.length*2/3)],line.at(-1)];
     const r=Math.min(box.width,box.height)*.445*zoom;
     const c=cv.getContext('2d');
     const found=probes.map(([lon,lat])=>{
      const ph=lat*D,d=lon*D-fit.lon;
      const front=Math.sin(fit.lat)*Math.sin(ph)+Math.cos(fit.lat)*Math.cos(ph)*Math.cos(d);
      const x=Math.round((box.width/2+r*Math.cos(ph)*Math.sin(d))*dpr);
      const y=Math.round((box.height/2-r*(Math.cos(fit.lat)*Math.sin(ph)-Math.sin(fit.lat)*Math.cos(ph)*Math.cos(d)))*dpr);
      if(front<=0||x<4||y<4||x>cv.width-5||y>cv.height-5)return false;
      const rgba=c.getImageData(x-4,y-4,9,9).data;
      return Array.from({length:81},(_,i)=>rgba[i*4+3]).some(a=>a>160);
     });
     return {found,target:fit.zoom,zoom,n:line.length,source:fit.hydro.f.attribution||fit.hydro.f.sourceLabel};
    },{name,grade});
    assert(Math.abs(paint.target-paint.zoom)<.01,JSON.stringify(paint));
    assert.deepEqual(paint.found,[true,true,true,true],name+' source/midstream/mouth pixel coverage '+JSON.stringify(paint));
    assert.equal(Number(await stage.getAttribute('data-sourced-global-river-vertices')),paint.n);
    assert(await p.locator('#canalCredit').isVisible());assert.equal(await p.locator('#canalCredit').textContent(),paint.source);
    await p.locator('#factClose').click();
    await p.locator('#stage[data-sourced-global-river=""][data-water-highlight="none"]').waitFor();assert(await p.locator('#canalCredit').isHidden());
   }
   // Negative control: the Grade 11 Congo basin is a geographical area, not the river mainstem.
   await p.goto(a.base+'/globus/index.html?grade=11');
   const name=await p.evaluate(l=>window.GLOBE_TRANSLATIONS.name('Бассейн реки Конго',l),lang);
   await p.locator('#search').fill(name);
   await p.locator('#groups button[data-obj]').filter({has:p.getByText(name,{exact:true})}).click();
   await p.locator('#stage[data-flight="done"][data-geoeco-geometry="area"][data-sourced-global-river=""]').waitFor();
   assert.deepEqual(errors,[]);
   console.log('GLOBAL_RIVER_BROWSER',lang,width,offline?'offline':'online',cases.length);
  }finally{await c.close();}
 }
}finally{await browser.close();await a.close();}
