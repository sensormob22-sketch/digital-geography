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
   await page.locator('#stage[data-flight="done"][data-tectonic-features="1"][data-tectonic-selected="Тихоокеанская литосферная плита"]').waitFor();
   const ready=page.locator('#tectonicControls[data-tectonic-status="ready"]');
   await ready.waitFor({state:'attached'});
   assert(await page.locator('label:has(#tectonic-boundaries)').isHidden(),'Unselected plate boundaries have no overview switch');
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
    const active='Тихоокеанская литосферная плита';
    function frame(zoom,lon,lat,selected=''){
     ctx.clearRect(0,0,w,h);
     const shot=a.draw(ctx,w,h,zoom,lon*rad,lat*rad,selected);
     const description=shot.drawLabels([]);
     const rgba=ctx.getImageData(0,0,w,h).data;
     let pixels=0;for(let i=3;i<rgba.length;i+=4)pixels+=Number(rgba[i]>0);
     return {description,pixels};
    }
    const seen=[];
    for(const zoom of [1.4,3.8,7.4])
     for(const r of groups.micro.slice(0,14)){
      const [lon,lat]=r.points[0],{description:v,pixels}=frame(zoom,lon,lat);
      seen.push({zoom,lod:v.level,n:v.n,pixels,micro:v.records.filter(x=>x.category==='micro'||names.includes(x.text)).map(x=>x.id)});
     }
    const {description,pixels}=frame(1.4,-150,10,active);
    return {seen,total:names.length,selected:{name:description.selected,n:description.n,pixels,micro:description.records.filter(x=>x.category==='micro').length},
     unchangedControl:old.querySelector('label:has(#tectonic-boundaries)').hidden};
   },{lang,width,mobile});
   assert.equal(checked.total,54);
   assert.equal(checked.seen.length,42);
   assert.deepEqual([...new Set(checked.seen.map(v=>v.lod))],['0','1','2']);
   assert(checked.seen.every(v=>v.n===0&&v.pixels===0&&v.micro.length===0),JSON.stringify(checked.seen.filter(v=>v.n||v.pixels||v.micro.length)));
   assert.equal(checked.selected.name,'Тихоокеанская литосферная плита');
   assert.equal(checked.selected.n,1);
   assert.equal(checked.selected.micro,0);
   assert(checked.selected.pixels>20,'The active plate must actually paint its contour');
   assert(checked.unchangedControl,'The all-boundaries control must remain hidden');
   assert.deepEqual(errors,[]);
   console.log('MICROPLATE_CAPTIONS_BROWSER',lang,width,offline?'offline':'online','42 blank views; only the selected plate is outlined and labelled');
  }finally{await context.close();}
 }
}
