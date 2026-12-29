import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
/* Test the Grade 9 layer through the real embedded globe on the Astro home route. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const translations={
 ru:['Физико-географические провинции Беларуси','Белорусская Поозерская','Физико-географическая провинция'],
 be:['Фізіка-геаграфічныя правінцыі Беларусі','Беларуская Паазерская','Фізіка-геаграфічная правінцыя'],
 en:['Physical-geographical provinces of Belarus','Belarusian Lake District','Physical-geographical province']
};
export async function auditBelarusProvinces(browser,base,only=null){
 const evidenceDir=path.resolve('visual-output');
 await mkdir(evidenceDir,{recursive:true});
 const matrix=globeBrowserMatrix();
 assert(!only||matrix.some(([lang])=>lang===only),'Unknown province test locale');
 for(const [lang,width,offline] of matrix.filter(([lang])=>!only||lang===only)){
  const mobile=width===390,[group,name,kind]=translations[lang];
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await context.addInitScript(locale=>{
    localStorage.setItem('geo_site_lang',locale);
    const trace=[];
    window.__provincePointerTrace=trace;
    for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture']){
     addEventListener(type,event=>{
      const stage=document.getElementById('stage');
      if(!stage)return;
      const rect=stage.getBoundingClientRect();
      trace.push({type,target:event.target.id,x:event.clientX-rect.left,y:event.clientY-rect.top,
       width:rect.width,height:rect.height,zoom:stage.dataset.zoom,selected:stage.dataset.selectedProvince,
       flight:stage.dataset.flight,frameScrollY:scrollY,parentScrollY:parent.scrollY});
      if(trace.length>16)trace.shift();
     },{capture:true,passive:true});
    }
   },lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const f of ['belarus-provinces.json','belarus-province-facts.js','belarus-provinces-layer.js'])
     assert(await page.evaluate(async path=>!!await caches.match(new URL('globus/'+path,location.href)),f));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/9');
   const globe=page.frameLocator('iframe#geographyGlobe'),stage=globe.locator('#stage');
   await globe.locator('#belarusProvincesControls[data-province-status="ready"]').waitFor({state:'attached'});
   await globe.locator('#stage[data-province-outlines="0"]').waitFor();
   const legend=globe.locator('#legendPanel');
   if(await legend.getAttribute('open')===null)await legend.locator(':scope > summary').click();
   assert.equal(await legend.locator('input[type=checkbox]').count(),0);
   assert.equal(await globe.locator('#belarusTectonicControls').getAttribute('data-active'),'false');
   await legend.locator(':scope > summary').click();

   const section=globe.locator('#groups details').filter({has:globe.getByText(group,{exact:true})});
   assert.equal(await section.locator('button.place').count(),5);
   for(const [index,code] of ['842','843','844','845','846'].entries()){
    const provinceName=await stage.evaluate((el,{code,lang})=>{
     const layer=el.ownerDocument.defaultView.GLOBE_BELARUS_PROVINCES;
     return layer.localized(layer.get(code).names,lang);
    },{code,lang});
    if(code==='842')assert.equal(provinceName,name);
    if(await section.getAttribute('open')===null)await section.locator(':scope > summary').click();
    await section.locator('button.place').nth(index).click();
    await globe.locator('#stage[data-flight="done"][data-province-outlines="1"][data-selected-province="'+code+'"]').waitFor({timeout:30000});
    assert.equal(await globe.locator('#factName').textContent(),provinceName);
    assert.equal(await globe.locator('#factKind').textContent(),kind);
    assert.equal(await globe.locator('#factExtra a').getAttribute('href'),'https://nationalatlas.by/');
    assert((await globe.locator('#factDescription').textContent()).length>80);
    const fields=await globe.locator('#factMeta dd').allTextContents();
    assert.equal(fields.length,3);
    const annual={842:'600–700',843:'650–700',844:'600–650',845:'550–650'};
    if(annual[code])assert(fields[1].includes(annual[code])&&/(?:мм|mm)/.test(fields[1]));
    else assert.match(fields[1],/кантыненталь|континенталь|continental/i);
    assert(fields[2].length>55);
    assert.equal(await globe.locator('#selectedName').textContent(),provinceName);
    assert.equal(await globe.locator('#selectedCoords,#selectedKind').count(),0,'A polygon is not presented as a fixed coordinate');
    const stack=await globe.locator('#selected').evaluate(node=>{
     const stage=node.closest('#stage');
     return [node,stage.querySelector('.caption'),stage.querySelector('#mapMode')]
      .map(layer=>Number(getComputedStyle(layer).zIndex));
    });
    assert.equal(stack[0],10,'Selected province card has the shared foreground z-index');
    assert(stack.slice(1).every(z=>z>0&&stack[0]>z),'Selected province card stays above both map captions');
    await stage.evaluate(el=>new Promise(resolve=>el.ownerDocument.defaultView.requestAnimationFrame(resolve)));

    // Capture the actual physical province and open card, not the oblast map.
    if(code==='842'){
     await globe.locator('#factPanel').waitFor({state:'visible'});
     await page.locator('#geographyGlobe').screenshot({
      path:path.join(evidenceDir,`grade9_physical_province_${code}_${lang}_${width}${offline?'_offline':''}.png`)
     });
    }

    // Choose an interior test point far from all catalogue pins. Compute it
    // independently from the loaded source geometry and the expected focus.
    const candidate=await stage.evaluate(async (el,code)=>{
     const win=el.ownerDocument.defaultView;
     const payload=await win.fetch('./belarus-provinces.json').then(r=>r.json());
     const lib=win.GLOBE_BELARUS_PROVINCES,geo=win.GlobeGeodesy;
     const shape=lib.decode(payload,geo).get(code);
     const [west,south,east,north]=shape.bounds;
     const rect=el.getBoundingClientRect(),width=rect.width,height=rect.height,r=Math.PI/180;
     const zoom=Number(el.dataset.zoom);
     const lat=(north+south)*r/2;
     const expected=Math.min(150,Math.max(1,.69*Math.min(width/Math.max(.002,(east-west)*r*Math.cos(lat)),height/Math.max(.002,(north-south)*r))/(.445*Math.min(width,height))));
     const projection=geo.geoOrthographic().translate([width/2,height/2]).scale(.445*Math.min(width,height)*zoom)
      .rotate([-(east+west)/2,-(south+north)/2]).clipAngle(90);
     // Only markers in the painted selection can obscure a province tap.
     // Unselected catalogue points are deliberately hidden by the map.
     const activePins=new Set(JSON.parse(el.dataset.catalogPins||'[]'));
     const raw=win.GLOBE_CATALOG[9].flatMap(([,rows])=>rows.split(';').map(s=>s.split('|'))).filter(row=>activePins.has(row[0])).map(row=>projection([+row[2],+row[1]]));
     const hud=Array.from(el.querySelectorAll('.zoom,.caption,#mapMode,#hint,#selected')).map(h=>h.getBoundingClientRect()).filter(h=>h.width&&h.height);
     for(let i=2;i<15;i++)for(let j=2;j<15;j++){
      const coord=[west+(east-west)*i/16,south+(north-south)*j/16];
      if(!geo.geoContains(shape.sphere,coord))continue;
      const [x,y]=projection(coord);
      if(x<12||x>width-12||y<85||y>height-126||raw.some(([px,py])=>Math.hypot(x-px,y-py)<28))continue;
      if(hud.some(h=>x+rect.left>h.left&&x+rect.left<h.right&&y+rect.top>h.top&&y+rect.top<h.bottom))continue;
      return {x,y,fit:Math.abs(expected-zoom)};
     }
     return null;
    },code);
    assert(candidate&&candidate.fit<.004,'Atlas outline was not fitted or has no clickable visible interior');
    // Province overlays are selection-scoped. Check a real tap while preview
    // is active and require a fresh selection flight, not the existing card.
    await stage.evaluate(el=>{
     const v=el.ownerDocument.defaultView;v.__freshProvinceFlight=false;
     const o=new v.MutationObserver(records=>{
      if(records.some(r=>r.oldValue==='idle'||r.oldValue==='out')){v.__freshProvinceFlight=true;o.disconnect();}
     });o.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['data-flight']});
    });
    const gesture=globe.locator('#gesture'),pos={position:{x:candidate.x,y:candidate.y}};
    if(mobile)await gesture.tap(pos);else await gesture.click(pos);
    try{
     await stage.evaluate(el=>new Promise((resolve,reject)=>{const v=el.ownerDocument.defaultView,t=v.performance.now()+7000;const wait=()=>v.__freshProvinceFlight?resolve():v.performance.now()>t?reject(Error('Tap did not start a fresh focus')):v.requestAnimationFrame(wait);wait();}));
     await globe.locator('#stage[data-selected-province="'+code+'"]').waitFor();
    }catch(error){
     const hit=await stage.evaluate((el,p)=>{
      const doc=el.ownerDocument,v=doc.defaultView;
      const rect=el.getBoundingClientRect(),target=doc.elementFromPoint(rect.left+p.x,rect.top+p.y);
      return {candidateTarget:target?.id||target?.tagName||null,stage:rect.toJSON(),zoom:el.dataset.zoom,
       fact:doc.getElementById('factPanel').hidden?null:doc.getElementById('factName').textContent,
       selected:el.dataset.selectedProvince,flight:el.dataset.flight,viewport:v.visualViewport?.height,
       pointerTrace:v.__provincePointerTrace};
     },candidate).catch(e=>({captureError:String(e)}));
     console.error('BELARUS_PROVINCE_TAP_FAILED',JSON.stringify({code,lang,width,offline,candidate,hit}));
     await page.screenshot({path:path.join(evidenceDir,`failed-province-${code}-${lang}-${width}.png`),timeout:5000}).catch(()=>{});
     throw error;
    }
    assert.equal(await globe.locator('#factName').textContent(),provinceName,'Map click must open the selected province: '+code);
    console.log('BELARUS_PROVINCE_SELECTION_OK',code,lang,width,offline?'offline':'online');
   }

   await globe.locator('#factClose').click();
   await globe.locator('#stage[data-province-outlines="0"][data-selected-province=""]').waitFor();
   if(lang==='ru'){
    await page.goto(base+'/#nomenclature/8');
    await page.locator('iframe#geographyGlobe[src*="grade=8"]').waitFor();
    await globe.locator('#stage[data-province-outlines="0"]').waitFor();
    assert.equal(await globe.locator('#groups summary').filter({hasText:group}).count(),0);
    assert(await globe.locator('#belarusProvincesControls').evaluate(node=>node.hidden));
   }
   assert.deepEqual(errors,[]);
   console.log('BELARUS_PROVINCES_OK',lang,width,offline?'offline':'online');
  }finally{await context.close();}
 }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const base=process.argv[2];assert(base,'A local build URL is required');
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 try{await auditBelarusProvinces(browser,base,process.env.PROVINCE_TEST_LANG);}finally{await browser.close();}
}
