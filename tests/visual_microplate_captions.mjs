import assert from 'node:assert/strict';
import path from 'node:path';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';

export async function auditMicroplateCaptions(browser,base,out){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:base});
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const f of ['tectonic-layer.js','tectonic-labels.json','tectonic-geometry.json'])
     assert(await page.evaluate(async f=>!!await caches.match(new URL('globus/'+f,location.href)),f));
    await context.setOffline(true);
   }
   await page.goto(base+'/globus/index.html?grade=7&lang='+lang);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   await page.locator('#stage[data-tectonic-features="0"]').waitFor();
   const name={ru:'Тихоокеанская литосферная плита',be:'Ціхаакіянская літасферная пліта',en:'Pacific Plate'}[lang];
   // Use actual catalogue grouping and a stable object ID, not translated group names.
   const plate=page.locator('#groups button[data-obj]').filter({hasText:name}).first();
   const group=plate.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   if(mobile)await plate.tap();else await plate.click();
   await page.locator('#stage[data-flight="done"][data-tectonic-features="5"][data-tectonic-selected="Тихоокеанская литосферная плита"]').waitFor();
   const ready=page.locator('#tectonicControls[data-tectonic-status="ready"]');
   await ready.waitFor({state:'attached'});
   assert(await page.locator('#tectonic-boundaries').isChecked());
   const stage=page.locator('#stage');
   await page.locator('#stage:not([data-tectonic-major-labels="0"])').waitFor();
   const selectedRecords=JSON.parse(await stage.getAttribute('data-tectonic-context-labels'));
   assert.equal(selectedRecords.length,1,'Grade 7 should show only the selected structure label');
   await stage.screenshot({path:path.join(out,'tectonic-labels-'+lang+'-'+width+'-'+Number(offline)+'.png')});

   // Aim the real renderer directly at known microplate anchors, regardless
   // of the camera's initial meridian or collisions with catalogue markers.
   const checked=await page.evaluate(async({lang,width,mobile})=>{
    const t=window.GLOBE_TECTONIC;
    const groups=t.decodeLabels(await fetch('./tectonic-labels.json').then(r=>r.json()));
    const names=groups.micro.map(r=>r.labels[lang]);
    const root=document.createElement('div'),c=document.createElement('canvas');
    const w=mobile?Math.min(width,360):1000,h=mobile?440:650;
    c.width=w;c.height=h;const ctx=c.getContext('2d');
    const old=document.querySelector('#tectonicControls');
    // Keep the isolated renderer's checkbox IDs out of the application's DOM.
    const a=await new Promise((resolve,reject)=>{
     const controls=t.controls(root,()=>({lang,allowed:true,mode:'physical'}),()=>{
      if(root.dataset.tectonicStatus==='ready')resolve(controls);
      if(root.dataset.tectonicStatus==='error')reject(Error('Renderer data failed'));
     },n=>n);
     setTimeout(()=>reject(Error('Renderer fixture timeout')),8000);controls.sync();
    });
    const rad=Math.PI/180;
    function frame(zoom,lon,lat,noLabels=false){
     ctx.clearRect(0,0,w,h);
     const shot=a.draw(ctx,w,h,zoom,lon*rad,lat*rad,'');
     if(!noLabels)return shot.drawLabels([]);
     return ctx.getImageData(0,0,w,h).data;
    }
    const seen=[];
    for(const zoom of [1.4,3.8,7.4])
     for(const r of groups.micro.slice(0,14)){
      const [lon,lat]=r.points[0],v=frame(zoom,lon,lat);
      seen.push({zoom,lod:v.level,n:v.n,micro:v.records.filter(x=>x.category==='micro'||names.includes(x.text)).map(x=>x.id)});
     }
    const colors=(data)=>{let n=0;for(let i=0;i<data.length;i+=4)
     if(data[i]>=244&&data[i+1]>=190&&data[i+1]<=198&&data[i+2]>=162&&data[i+2]<=174&&data[i+3]>=210)n++;
     return n;
    };
    const [lon,lat]=groups.micro[0].points[0],pixelsOn=colors(frame(3.8,lon,lat,true));
    const checkbox=root.querySelector('#tectonic-boundaries');
    checkbox.checked=false;checkbox.dispatchEvent(new Event('change'));
    const pixelsOff=colors(frame(3.8,lon,lat,true));
    const major=frame(1,10,5).records.filter(x=>x.category==='major').length;
    return {seen,pixelsOn,pixelsOff,major,total:names.length,unchangedControl:old.querySelector('#tectonic-boundaries').checked};
   },{lang,width,mobile});
   assert.equal(checked.total,54);
   assert.equal(checked.seen.length,42);
   assert.deepEqual([...new Set(checked.seen.map(v=>v.lod))],['0','1','2']);
   assert(checked.seen.every(v=>v.n===5&&v.micro.length===0),JSON.stringify(checked.seen.filter(v=>v.n!==5||v.micro.length)));
   assert(checked.pixelsOn>checked.pixelsOff+20,JSON.stringify({on:checked.pixelsOn,off:checked.pixelsOff}));
   assert.equal(checked.major,0,'With no selected object the renderer must not paint background plate names');
   assert(checked.unchangedControl,'The layer control must remain intact');
   assert.deepEqual(errors,[]);
   console.log('MICROPLATE_CAPTIONS_BROWSER',lang,width,offline?'offline':'online','42 views; boundaries visible; only the selected plate is labelled');
  }finally{await context.close();}
 }
}
