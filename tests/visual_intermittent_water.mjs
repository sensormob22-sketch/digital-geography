import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const server=await twoBuildServer('dist','dist');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const cases=[[7,'Река Купер-Крик','Cooper Creek',true],[7,'Озеро Эйр-Норт','Eyre North',true],[7,'Озеро Титикака','Titicaca',false],[8,'Озеро Эйр-Норт','Eyre North',true],[8,'Озеро Титикака','Titicaca',false]];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await p.goto(server.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);assert(await p.evaluate(async()=>!!await caches.match(new URL('/globus/intermittent-water.js',location.origin))));await c.setOffline(true);}
   let prev=0;
   for(const [grade,name,english,dashed] of cases){
    if(prev!==grade){await p.goto(server.base+'/globus/index.html?grade='+grade);await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);}
    prev=grade;
    const local=await p.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    await p.locator('#search').fill(local);
    const button=p.locator('#groups button[data-obj]').filter({has:p.getByText(local,{exact:true})});
    assert.equal(await button.count(),1,name);assert(await button.evaluate(e=>e.classList.contains('has-contour')),name+' contour indicator');
    await (mobile?button.tap():button.click());
    const stage=p.locator('#stage[data-flight="done"][data-water-highlight="visible"][data-active-water="'+english+'"]');await stage.waitFor();
    assert.equal(await p.locator('#factName').textContent(),local);
    const paint=await stage.evaluate((e,{name,grade})=>{
     const row=window.GLOBE_CATALOG[grade].flatMap(([,items])=>items.split(';').map(r=>r.split('|'))).find(r=>r[0]===name);
     const o={rawName:row[0],lat:+row[1],lon:+row[2],rawType:row[3]},box=e.getBoundingClientRect(),D=Math.PI/180,cv=e.querySelector('#focusLayer');
     const fit=window.GLOBE_WATER_FOCUS.focusFor(o,null,null,null,box.width,box.height,650);
     const zoom=Number(e.dataset.zoom),ctx=cv.getContext('2d'),scx=cv.width/box.width,scy=cv.height/box.height;
     const rgba=ctx.getImageData(0,0,cv.width,cv.height).data,r=Math.min(box.width,box.height)*.445*zoom;
     const project=([lon,lat])=>{const phi=lat*D,d=lon*D-fit.lon;
      return [(box.width/2+r*Math.cos(phi)*Math.sin(d))*scx,(box.height/2-r*(Math.cos(fit.lat)*Math.sin(phi)-Math.sin(fit.lat)*Math.cos(phi)*Math.cos(d)))*scy];};
     let valid=0,painted=0,gaps=0;
     for(const path of fit.hydro.f.paths){
      const line=path.map(project);
      for(let i=1;i<line.length;i++){
       const [x0,y0]=line[i-1],[x1,y1]=line[i];const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/(scx*2)));
       for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=Math.round(x0+t*(x1-x0)),y=Math.round(y0+t*(y1-y0));
        if(x<2||y<2||x>=cv.width-2||y>=cv.height-2)continue;
        const a=rgba[(y*cv.width+x)*4+3];valid++;if(a>160)painted++;if(a===0)gaps++;
       }
      }
     }
     return {target:fit.zoom,zoom,valid,painted,gaps,paths:fit.hydro.f.paths.length,intermittent:fit.hydro.f.intermittent,creditOutside:!e.contains(document.getElementById('canalCredit'))};
    },{name,grade});
    console.log('INTERMITTENT_WATER_PAINT',lang,width,grade,name,JSON.stringify(paint));
    if(process.env.WATER_SCREENSHOTS)await stage.screenshot({path:`/tmp/cooper-${lang}-${width}-${grade}-${english.replace(/ /g,'_')}.png`});
    assert(Math.abs(paint.target-paint.zoom)<.01,JSON.stringify(paint));assert(paint.valid>100&&paint.painted>100,JSON.stringify(paint));
    assert.equal(paint.intermittent,dashed);assert(paint.creditOutside);
    if(dashed)assert(paint.gaps>paint.valid*.04,JSON.stringify(paint)); // Real transparent stroke gaps, not just Canvas styling.
    else assert(paint.painted>paint.valid*.95&&paint.gaps===0,JSON.stringify(paint));
    if(english==='Cooper Creek'){
     assert.equal(await stage.getAttribute('data-sourced-global-river'),'Река Купер-Крик');
     assert.equal(await stage.getAttribute('data-sourced-global-river-vertices'),'1661');
     assert(await p.locator('#canalCredit').isVisible());assert.match(await p.locator('#canalCredit').textContent(),/Bureau of Meteorology.*CC BY 4.0/);
    }else assert(await p.locator('#canalCredit').isHidden());
    await p.locator('#factClose').click();await p.locator('#stage[data-water-highlight="none"][data-active-water=""]').waitFor();assert(await p.locator('#canalCredit').isHidden());
   }
   assert.deepEqual(errors,[]);
   console.log('INTERMITTENT_WATER_BROWSER',lang,width,offline?'offline':'online',cases.length);
  }finally{await c.close();}
 }
}finally{await browser.close();await server.close();}
